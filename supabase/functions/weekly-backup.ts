// Tank You: backup semanal + limpeza da lixeira de fotos. (versão várias contas: inclui lembretes e links; fotos ficam em {conta}/p/...)
// Edge Function "weekly-backup" (verify_jwt false). Chamada pelo pg_cron com o header x-backup-key.
// A chave fica só no Vault (tankyou_backup_key) e é conferida pela função public.backup_key_ok, que só o service_role executa.
//
// O que faz, nesta ordem:
// 1. Salva tanks, corals, tests, reminders, shares e photo_trash (todas as contas) em backups/db/AAAA-MM-DD.json (bucket privado). Guarda as últimas 12 semanas.
// 2. Copia para backups/photos/ toda foto do bucket photos que ainda não tem cópia. A cópia nunca é apagada.
// 3. Lixeira: para cada foto em photo_trash há mais de 30 dias que não está em uso em nenhum aquário ou habitante,
//    confere que a cópia existe, apaga do bucket photos (junto com a miniatura <nome>.t.jpg) e tira da lixeira.
// v1.225: miniaturas (<nome>.t.jpg) não entram no backup; dá para refazer a partir da foto (função miniaturas).
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const KEEP_SNAPSHOTS = 12;
const TRASH_DAYS = 30;
const SRC = "photos";
const DST = "backups";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const got = req.headers.get("x-backup-key") ?? "";
  const sb = createClient(SB_URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
  if (!got) return new Response("Forbidden", { status: 403 });
  const ok = await sb.rpc("backup_key_ok", { k: got });
  if (ok.error || ok.data !== true) return new Response("Forbidden", { status: 403 });
  const report: Record<string, unknown> = {};

  async function all(table: string) {
    const out: unknown[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from(table).select("*").range(from, from + 999);
      if (error) throw new Error(`${table}: ${error.message}`);
      out.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    return out;
  }

  async function listAll(bucket: string, prefix: string): Promise<string[]> {
    const files: string[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await sb.storage.from(bucket).list(prefix, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
      if (error) throw new Error(`list ${bucket}/${prefix}: ${error.message}`);
      for (const it of data ?? []) {
        const p = prefix ? `${prefix}/${it.name}` : it.name;
        if (it.id === null) files.push(...(await listAll(bucket, p)));
        else if (it.name !== ".emptyFolderPlaceholder") files.push(p);
      }
      if (!data || data.length < 1000) break;
    }
    return files;
  }

  async function mirror(path: string) {
    const to = `photos/${path}`;
    const { error } = await sb.storage.from(SRC).copy(path, to, { destinationBucket: DST });
    if (!error) return;
    const dl = await sb.storage.from(SRC).download(path);
    if (dl.error || !dl.data) throw new Error(`download ${path}: ${dl.error?.message}`);
    const up = await sb.storage.from(DST).upload(to, dl.data, { contentType: dl.data.type || "image/jpeg", upsert: true });
    if (up.error) throw new Error(`upload ${to}: ${up.error.message}`);
  }

  try {
    // 1. banco
    const [tanks, corals, tests, reminders, shares, photo_trash] = await Promise.all(["tanks", "corals", "tests", "reminders", "shares", "photo_trash"].map(all));
    const day = new Date().toISOString().slice(0, 10);
    const snap = JSON.stringify({ exportedAt: new Date().toISOString(), tanks, corals, tests, reminders, shares, photo_trash });
    const up = await sb.storage.from(DST).upload(`db/${day}.json`, new Blob([snap], { type: "application/json" }), { contentType: "application/json", upsert: true });
    if (up.error) throw new Error(`snapshot: ${up.error.message}`);
    const snaps = (await listAll(DST, "db")).filter((p) => p.endsWith(".json")).sort();
    const old = snaps.slice(0, Math.max(0, snaps.length - KEEP_SNAPSHOTS));
    if (old.length) await sb.storage.from(DST).remove(old);
    report.snapshot = { file: `db/${day}.json`, tanks: tanks.length, corals: corals.length, tests: tests.length, reminders: reminders.length, shares: shares.length, kept: snaps.length - old.length };

    // 2. fotos
    const src = await listAll(SRC, "");
    const have = new Set((await listAll(DST, "photos")).map((p) => p.slice("photos/".length)));
    let copied = 0;
    const failed: string[] = [];
    for (const p of src) {
      if (have.has(p) || /\.t\.jpg$/i.test(p)) continue;
      try { await mirror(p); have.add(p); copied++; } catch (_) { failed.push(p); }
    }
    report.photos = { total: src.filter((p) => !/\.t\.jpg$/i.test(p)).length, copied, failed: failed.length };

    // 3. lixeira
    const cutoff = Date.now() - TRASH_DAYS * 86400000;
    const used = JSON.stringify([tanks, corals]);
    let purged = 0, keptInUse = 0, skipped = 0;
    for (const row of photo_trash as { path: string; trashed_at: string; user_id?: string }[]) {
      if (new Date(row.trashed_at).getTime() > cutoff) continue;
      // várias contas: só apaga foto da pasta da própria conta (ou da pasta antiga p/, que é do dono)
      const top = row.path.split("/")[0];
      if (row.user_id && top !== row.user_id && top !== "p") { skipped++; continue; }
      if (used.includes(JSON.stringify(row.path))) {
        await sb.from("photo_trash").delete().eq("path", row.path); keptInUse++; continue;
      }
      if (!have.has(row.path)) {
        try { await mirror(row.path); have.add(row.path); } catch (_) {
          if (src.includes(row.path)) { skipped++; continue; }
        }
      }
      const rm = await sb.storage.from(SRC).remove([row.path, row.path.replace(/\.jpg$/i, ".t.jpg")]);
      if (rm.error) { skipped++; continue; }
      await sb.from("photo_trash").delete().eq("path", row.path);
      purged++;
    }
    report.trash = { purged, keptInUse, skipped };

    return new Response(JSON.stringify({ ok: true, ...report }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String((e as Error).message ?? e), ...report }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});
