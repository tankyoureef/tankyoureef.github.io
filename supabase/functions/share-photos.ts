// Edge Function share-photos (v1.255, TY-001). verify_jwt false: o visitante do link compartilhado não tem login.
// Recebe {token} do link (?s=), lê o que o link mostra pela própria share_view e devolve links assinados
// só das fotos que aparecem ali (foto inteira e miniatura). Link vencido ou revogado: 404, nada assinado.
// Validade dos links: até 1 hora, nunca além do vencimento do link compartilhado.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = ["https://tankyoureef.github.io", "https://alvarodsz.github.io", "http://localhost:8765"];
const RE = /"((?:[0-9a-f-]{36}\/)?p\/[\w.-]+?)(?:\.t)?\.jpg"/gi;

function cors(origin: string | null) {
  const o = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return { "Access-Control-Allow-Origin": o, "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Vary": "Origin" };
}
function json(status: number, body: unknown, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" }, origin);
  let token = "";
  try { token = String((await req.json()).token || ""); } catch { return json(400, { error: "bad_request" }, origin); }
  if (token.length < 24 || token.length > 64) return json(404, { error: "not_found" }, origin);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data, error } = await admin.rpc("share_view", { p_token: token });
  if (error) return json(500, { error: "share_view_failed" }, origin);
  if (!data) return json(404, { error: "not_found" }, origin);

  let ttl = 3600;
  if (data.expires_at) ttl = Math.min(ttl, Math.floor((Date.parse(data.expires_at) - Date.now()) / 1000));
  if (ttl < 30) return json(404, { error: "not_found" }, origin);

  const base = new Set<string>(); const s = JSON.stringify(data); let m: RegExpExecArray | null;
  while ((m = RE.exec(s))) base.add(m[1]);
  const paths = [...base].flatMap((b) => [b + ".jpg", b + ".t.jpg"]);
  const urls: Record<string, string> = {};
  for (let i = 0; i < paths.length; i += 300) {
    const { data: signed } = await admin.storage.from("photos").createSignedUrls(paths.slice(i, i + 300), ttl);
    (signed || []).forEach((x) => { if (x && x.path && x.signedUrl && !x.error) urls[x.path] = x.signedUrl; });
  }
  return json(200, { urls, expires: new Date(Date.now() + ttl * 1000 - 60000).toISOString() }, origin);
});
