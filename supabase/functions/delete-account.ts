import { createClient } from "npm:@supabase/supabase-js@2";
// Tank You: excluir a conta (Edge Function "delete-account", verify_jwt true). v1.231.
// O app chama com o login da pessoa e {password, confirm:true}. A senha é conferida aqui de novo.
// O que apaga, nesta ordem (se algum passo de arquivo falhar, a conta fica como está e o app mostra o erro):
// 1. Fotos da pessoa no bucket photos: a pasta <uid>/ inteira e as fotos antigas da pasta p/ que aparecem nos dados dela
//    (aquários, habitantes, testes, lembretes e lixeira de fotos), com as miniaturas .t.jpg.
// 2. As cópias dessas fotos em backups/photos/.
// 3. Os backups semanais (backups/db/*.json) são regravados sem as linhas dela.
// 4. Os prints dos reportes dela (bucket reports, pasta <uid>/).
// 5. O login (auth.admin.deleteUser). O banco apaga o resto sozinho (ON DELETE CASCADE): aquários, testes, habitantes,
//    lembretes, links, convites (como dono e como convidada), histórico, lixeira, avisos, reportes e leituras de notificação.
// O que fica: estatísticas de uso (só um código aleatório por aparelho, sem conta) e, se ela era convidada,
// o que cadastrou nos aquários de outra pessoa, que pertence ao dono do aquário.
const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const PHOTO = /^(?:p|[0-9a-f-]{36}\/p)\/[\w.-]+\.jpg$/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const authz = req.headers.get("Authorization") ?? "";
  if (!authz.startsWith("Bearer ")) return json({ error: "login" }, 401);
  const userSb = createClient(SB_URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const admin = createClient(SB_URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: u, error: ue } = await userSb.auth.getUser(authz.slice(7));
  if (ue || !u?.user?.email) return json({ error: "login" }, 401);
  const uid = u.user.id, email = u.user.email;
  let b: any = {}; try { b = await req.json(); } catch (_) { /* vazio */ }
  if (b.confirm !== true || typeof b.password !== "string" || !b.password) return json({ error: "confirm" }, 400);

  // senha de novo: um login só para conferir (a sessão criada aqui não é usada)
  const chk = await createClient(SB_URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } }).auth.signInWithPassword({ email, password: b.password });
  if (chk.error || chk.data.user?.id !== uid) return json({ error: "password" }, 403);

  async function listAll(bucket: string, prefix: string): Promise<string[]> {
    const files: string[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
      if (error) throw new Error(`list ${bucket}/${prefix}: ${error.message}`);
      for (const it of data ?? []) {
        const p = prefix ? `${prefix}/${it.name}` : it.name;
        if (it.id === null) files.push(...(await listAll(bucket, p)));
        else files.push(p);
      }
      if (!data || data.length < 1000) break;
    }
    return files;
  }
  async function removeAll(bucket: string, paths: string[]) {
    for (let i = 0; i < paths.length; i += 500) {
      const { error } = await admin.storage.from(bucket).remove(paths.slice(i, i + 500));
      if (error) throw new Error(`remove ${bucket}: ${error.message}`);
    }
  }
  function strings(v: unknown, out: Set<string>) {
    if (typeof v === "string") { if (PHOTO.test(v)) out.add(v); }
    else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
    else if (v && typeof v === "object") Object.values(v).forEach((x) => strings(x, out));
  }

  const report: Record<string, number> = {};
  try {
    // fotos que aparecem nos dados dela
    const refs = new Set<string>();
    for (const t of ["tanks", "corals", "tests", "reminders"]) {
      const { data, error } = await admin.from(t).select("data").eq("user_id", uid);
      if (error) throw new Error(`${t}: ${error.message}`);
      (data ?? []).forEach((r: any) => strings(r.data, refs));
    }
    const { data: tr, error: te } = await admin.from("photo_trash").select("path").eq("user_id", uid);
    if (te) throw new Error(`photo_trash: ${te.message}`);
    (tr ?? []).forEach((r: any) => strings(r.path, refs));
    // só a pasta dela e a pasta antiga p/; foto na pasta de outra pessoa (aquário em que ela é convidada) fica com o dono
    const mine = [...refs].filter((p) => p.startsWith("p/") || p.startsWith(uid + "/"));
    const withThumbs = (xs: string[]) => [...new Set(xs.flatMap((p) => [p, p.replace(/\.jpg$/i, ".t.jpg")]))];

    const photos = [...new Set([...withThumbs(mine), ...(await listAll("photos", uid))])];
    await removeAll("photos", photos);
    report.fotos = photos.length;

    const bk = [...new Set([...withThumbs(mine).map((p) => `photos/${p}`), ...(await listAll("backups", `photos/${uid}`))])];
    await removeAll("backups", bk);
    report.copias = bk.length;

    // backups semanais sem as linhas dela
    let snaps = 0;
    for (const f of (await listAll("backups", "db")).filter((p) => p.endsWith(".json"))) {
      const dl = await admin.storage.from("backups").download(f);
      if (dl.error || !dl.data) throw new Error(`download ${f}: ${dl.error?.message}`);
      const s = JSON.parse(await dl.data.text());
      let changed = false;
      for (const k of ["tanks", "corals", "tests", "photo_trash"]) {
        if (!Array.isArray(s[k])) continue;
        const n = s[k].length; s[k] = s[k].filter((r: any) => r?.user_id !== uid); if (s[k].length !== n) changed = true;
      }
      if (!changed) continue;
      const up = await admin.storage.from("backups").upload(f, new Blob([JSON.stringify(s)], { type: "application/json" }), { contentType: "application/json", upsert: true });
      if (up.error) throw new Error(`upload ${f}: ${up.error.message}`);
      snaps++;
    }
    report.backups = snaps;

    const rp = await listAll("reports", uid);
    await removeAll("reports", rp);
    report.prints = rp.length;
  } catch (e) {
    console.error("delete-account files", uid, e);
    return json({ error: "files" }, 500);
  }

  const del = await admin.auth.admin.deleteUser(uid);
  if (del.error) { console.error("delete-account user", uid, del.error); return json({ error: "user" }, 500); }
  console.log("delete-account ok", report);
  return json({ ok: true, ...report });
});
