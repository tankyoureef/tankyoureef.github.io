// Tank You v1.224: gera as miniaturas (<nome>.t.jpg, lado maior até 480 px) das fotos que ainda não têm.
// Uso único, na publicação da v1.224 (fotos novas já sobem com miniatura pelo app). Pode ser apagada depois.
// Edge Function "miniaturas" (verify_jwt false). Mesma chave do backup: header x-backup-key, conferida por public.backup_key_ok.
// Cada chamada faz até LOTE fotos (limite de CPU da função), em ordem de nome, depois de {"depois": "<caminho>"} do corpo,
// e responde quantas fez, quantas faltam e o último caminho tentado; chamar de novo com esse caminho até faltar 0.
import { createClient } from "npm:@supabase/supabase-js@2";
import jpeg from "npm:jpeg-js@0.4.4";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SRC = "photos";
const MAXPX = 480;
const LOTE = 1; // uma foto por chamada: fotos grandes passam do limite de CPU com 3

// redução por média de área (sem serrilhado)
export function reduzir(img: { width: number; height: number; data: Uint8Array }, max: number) {
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
  const out = new Uint8Array(w * h * 4);
  const sx = img.width / w, sy = img.height / h;
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y * sy), y1 = Math.max(y0 + 1, Math.floor((y + 1) * sy));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * sx), x1 = Math.max(x0 + 1, Math.floor((x + 1) * sx));
      let r = 0, g = 0, b = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) {
        let i = (yy * img.width + x0) * 4;
        for (let xx = x0; xx < x1; xx++, i += 4) { r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2]; n++; }
      }
      const o = (y * w + x) * 4;
      out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
    }
  }
  return { width: w, height: h, data: out };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const got = req.headers.get("x-backup-key") ?? "";
  if (!got) return new Response("Forbidden", { status: 403 });
  const sb = createClient(SB_URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
  const ok = await sb.rpc("backup_key_ok", { k: got });
  if (ok.error || ok.data !== true) return new Response("Forbidden", { status: 403 });

  async function listAll(prefix: string): Promise<string[]> {
    const files: string[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await sb.storage.from(SRC).list(prefix, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
      if (error) throw new Error(`list ${prefix}: ${error.message}`);
      for (const it of data ?? []) {
        const p = prefix ? `${prefix}/${it.name}` : it.name;
        if (it.id === null) files.push(...(await listAll(p)));
        else if (it.name !== ".emptyFolderPlaceholder") files.push(p);
      }
      if (!data || data.length < 1000) break;
    }
    return files;
  }

  try {
    let depois = "";
    try { const b = await req.json(); if (b && typeof b.depois === "string") depois = b.depois; } catch (_) { /* sem corpo */ }
    const all = (await listAll("")).sort();
    const have = new Set(all);
    const todo = all.filter((p) => /\.jpg$/i.test(p) && !/\.t\.jpg$/i.test(p) && !have.has(p.replace(/\.jpg$/i, ".t.jpg")) && p > depois);
    let feitas = 0;
    const falhas: string[] = [];
    const lote = todo.slice(0, LOTE);
    for (const p of lote) {
      try {
        const dl = await sb.storage.from(SRC).download(p);
        if (dl.error || !dl.data) throw new Error(dl.error?.message ?? "download");
        const img = jpeg.decode(new Uint8Array(await dl.data.arrayBuffer()), { useTArray: true, formatAsRGBA: true });
        const t = jpeg.encode(reduzir(img, MAXPX), 74);
        const up = await sb.storage.from(SRC).upload(p.replace(/\.jpg$/i, ".t.jpg"), new Blob([t.data], { type: "image/jpeg" }), { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
        if (up.error) throw new Error(up.error.message);
        feitas++;
      } catch (e) { falhas.push(`${p}: ${String((e as Error).message ?? e)}`); }
    }
    return new Response(JSON.stringify({ ok: true, feitas, faltam: todo.length - lote.length, ultimo: lote.length ? lote[lote.length - 1] : depois, falhas }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String((e as Error).message ?? e) }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});
