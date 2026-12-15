// Edge Function fetch-image (v3, várias contas). Igual à v2 implantada, menos a checagem de login:
// antes só aceitava quem conseguia ler corals (só o dono); agora aceita qualquer conta logada (confere em /auth/v1/user).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const ALLOWED_ORIGINS = ["https://tankyoureef.github.io", "https://alvarodsz.github.io", "http://localhost:8765"];
const MAX_BYTES = 10 * 1024 * 1024;

function cors(origin: string | null) {
  const o = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": o,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Vary": "Origin",
  };
}

function isBlockedHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".internal") || h.endsWith(".local")) return true;
  if (h === "::1" || h.startsWith("fc") || h.startsWith("fd") || h.startsWith("fe80")) return h.includes(":");
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

function json(status: number, body: unknown, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });
}

// Detecta o tipo pelos primeiros bytes (alguns CDNs mandam application/octet-stream).
function sniff(b: Uint8Array): string {
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return "image/gif";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return "image/avif";
  return "";
}

async function get(target: URL, referer: string | null): Promise<Response | null> {
  let res: Response | null = null;
  // Segue até 4 redirecionamentos, conferindo cada salto.
  for (let hop = 0; hop < 5; hop++) {
    if (!["http:", "https:"].includes(target.protocol) || isBlockedHost(target.hostname)) return null;
    const headers: Record<string, string> = {
      "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36",
      "Accept": "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8,*/*;q=0.5",
      "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
    };
    if (referer) headers["Referer"] = referer;
    res = await fetch(target.toString(), { redirect: "manual", headers });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      target = new URL(res.headers.get("location")!, target);
      continue;
    }
    break;
  }
  return res;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" }, origin);

  // Qualquer conta logada: o token precisa ser aceito pelo Auth do próprio projeto.
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return json(401, { error: "login_required" }, origin);
  const sbUrl = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const check = await fetch(`${sbUrl}/auth/v1/user`, { headers: { apikey: anon, Authorization: auth } });
  if (!check.ok) return json(401, { error: "invalid_session" }, origin);
  const user = await check.json().catch(() => null);
  if (!user || !user.id) return json(401, { error: "invalid_session" }, origin);

  let target: URL;
  try {
    const { url } = await req.json();
    target = new URL(String(url || "").trim());
  } catch {
    return json(400, { error: "invalid_url" }, origin);
  }
  if (!["http:", "https:"].includes(target.protocol) || isBlockedHost(target.hostname)) return json(400, { error: "blocked_url" }, origin);

  // 1ª tentativa sem Referer; se o site recusar (hotlink), 2ª com o próprio site como Referer.
  let res: Response | null = null;
  try {
    res = await get(new URL(target.toString()), null);
    if (res && (res.status === 401 || res.status === 403 || res.status === 429)) {
      try { await res.body?.cancel(); } catch (_) { /* ignore */ }
      res = await get(new URL(target.toString()), target.origin + "/");
    }
  } catch {
    return json(502, { error: "fetch_failed", status: 0 }, origin);
  }
  if (!res) return json(400, { error: "blocked_url" }, origin);
  if (!res.ok) return json(502, { error: "fetch_failed", status: res.status }, origin);

  const len = Number(res.headers.get("content-length") || 0);
  if (len > MAX_BYTES) return json(413, { error: "too_large" }, origin);

  const reader = res.body!.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) { try { reader.cancel(); } catch (_) { /* ignore */ } return json(413, { error: "too_large" }, origin); }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { body.set(c, off); off += c.byteLength; }

  let type = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const sn = sniff(body);
  if (sn) type = sn; // confia nos bytes, não no cabeçalho
  if (!type.startsWith("image/") || type === "image/svg+xml") return json(415, { error: "not_an_image", type }, origin);
  return new Response(body, { status: 200, headers: { ...cors(origin), "Content-Type": type, "Cache-Control": "no-store" } });
});
