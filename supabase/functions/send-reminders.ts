import { createClient } from "npm:@supabase/supabase-js@2";
// ---- Web Push (RFC 8291 aes128gcm + RFC 8292 VAPID) só com Web Crypto ----
// Web Push (RFC 8291 aes128gcm + RFC 8292 VAPID) só com Web Crypto. Funciona igual no Deno e no Node 20+.
const enc = new TextEncoder();
const b64u = (b) => { let s = ""; const a = new Uint8Array(b); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const ub64u = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const bin = atob(s); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; };
const cat = (...xs) => { const n = xs.reduce((s, x) => s + x.length, 0); const o = new Uint8Array(n); let p = 0; for (const x of xs) { o.set(x, p); p += x.length; } return o; };
async function hmac(key, data) { const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return new Uint8Array(await crypto.subtle.sign("HMAC", k, data)); }

async function newVapid() {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
  return { jwk, pub: b64u(cat(new Uint8Array([4]), ub64u(jwk.x), ub64u(jwk.y))) };
}

async function vapidAuth(endpoint, jwk, pub, subject) {
  const aud = new URL(endpoint).origin;
  const h = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const c = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const key = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y, d: jwk.d, ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(h + "." + c)));
  return `vapid t=${h}.${c}.${b64u(sig)}, k=${pub}`;
}

async function encrypt(p256dh, auth, payload) {
  const uaPub = ub64u(p256dh), secret = ub64u(auth);
  const as = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256));
  const prkKey = await hmac(secret, shared);
  const ikm = await hmac(prkKey, cat(enc.encode("WebPush: info\0"), uaPub, asPub, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(enc.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(enc.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, cat(enc.encode(payload), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}

// sub: {endpoint, p256dh, auth}. Devolve o status HTTP do serviço de push (201 ok; 404/410 inscrição morta).
async function sendPush(sub, payload, vapid, subject, ttl = 86400) {
  const body = await encrypt(sub.p256dh, sub.auth, payload);
  const r = await fetch(sub.endpoint, { method: "POST", body, headers: {
    "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: String(ttl), Urgency: "high",
    Authorization: await vapidAuth(sub.endpoint, vapid.jwk, vapid.pub, subject) } });
  const txt = r.ok ? "" : (await r.text().catch(() => "")).slice(0, 200);
  return { status: r.status, txt };
}

// Tank You: avisos de lembrete no celular (v1.188).
// Edge Function "send-reminders" (verify_jwt false; a função confere quem chama).
// - pg_cron a cada 5 min chama com o header x-push-key (chave só no Vault, conferida por public.push_key_ok).
//   Envia um aviso para cada lembrete que venceu (sem hora marcada = 09:00, horário de Brasília) e ainda não foi avisado.
//   Vários de uma vez viram um aviso só. Cada lembrete é avisado uma vez por dia (tabela push_sent); se continuar atrasado,
//   o aviso volta no dia seguinte na mesma hora, com "Atrasado N dias" (pedido de 13/12).
// - O app chama com o login da conta e {mode:"test", endpoint} para mandar um aviso de teste a este aparelho.
// Várias contas (multiusuario.sql): cada conta recebe os próprios lembretes, nos aparelhos dela (push_subs.user_id).
// Convidados (convidados.sql): o convidado ativo também recebe os lembretes dos aquários do dono que ele cuida.
// As chaves de envio (VAPID) são criadas aqui no primeiro uso e ficam em push_vapid, que só o servidor lê.

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUBJECT = "https://tankyoureef.github.io/";
const TZ = "America/Sao_Paulo";
const DEFAULT_TIME = "09:00";
// v1.228: textos do aviso no idioma salvo na conta (user_metadata.lang; sem idioma, português)
const TXT: Record<string, Record<string, string>> = {
  pt: { late1: "Atrasado 1 dia", lateN: "Atrasado {n} dias", todayAt: "Hoje às {h}", today: "Hoje", many: "{n} lembretes para fazer", and: " e ", more: " e mais {n}", last: " (última vez)", tank: "Aquário", rem: "Lembrete", testOn: "Os avisos de lembrete estão ligados neste aparelho.", notSub: "Este aparelho não está inscrito." },
  en: { late1: "1 day late", lateN: "{n} days late", todayAt: "Today at {h}", today: "Today", many: "{n} reminders to do", and: " and ", more: " and {n} more", last: " (last time)", tank: "Tank", rem: "Reminder", testOn: "Reminder notifications are on for this device.", notSub: "This device isn't subscribed." },
  es: { late1: "1 día de retraso", lateN: "{n} días de retraso", todayAt: "Hoy a las {h}", today: "Hoy", many: "{n} recordatorios pendientes", and: " y ", more: " y {n} más", last: " (última vez)", tank: "Acuario", rem: "Recordatorio", testOn: "Los avisos de recordatorio están activados en este dispositivo.", notSub: "Este dispositivo no está suscrito." },
};
const langOf = (u: any) => { const l = u?.user_metadata?.lang; return l && TXT[l] ? l : "pt"; };
const tx = (l: string, k: string, v: Record<string, string | number> = {}) => (TXT[l] ?? TXT.pt)[k].replace(/\{(\w+)\}/g, (_, x) => String(v[x] ?? ""));
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

function nowSP() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
const diffDays = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);

async function vapidKeys(sb: any) {
  const { data } = await sb.from("push_vapid").select("jwk,pub").eq("id", 1).maybeSingle();
  if (data) return data;
  const v = await newVapid();
  const ins = await sb.from("push_vapid").insert({ id: 1, jwk: v.jwk, pub: v.pub }).select("jwk,pub").maybeSingle();
  if (ins.data) return ins.data;
  const again = await sb.from("push_vapid").select("jwk,pub").eq("id", 1).single();
  return again.data;
}

async function sendAll(sb: any, subs: any[], payload: string, vapid: any) {
  let ok = 0; const res: unknown[] = [];
  for (const s of subs) {
    let r: { status: number; txt: string };
    try { r = await sendPush(s, payload, vapid, SUBJECT); } catch (e) { r = { status: 0, txt: String(e).slice(0, 200) }; }
    res.push({ device: s.device, status: r.status });
    if (r.status >= 200 && r.status < 300) { ok++; await sb.from("push_subs").update({ last_ok: new Date().toISOString(), last_err: null }).eq("endpoint", s.endpoint); }
    else if (r.status === 404 || r.status === 410) await sb.from("push_subs").delete().eq("endpoint", s.endpoint);
    else await sb.from("push_subs").update({ last_err: `${r.status} ${r.txt}`.slice(0, 300) }).eq("endpoint", s.endpoint);
  }
  return { ok, res };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const sb = createClient(SB_URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
  const key = req.headers.get("x-push-key") ?? "";
  let body: any = {}; try { body = await req.json(); } catch (_) { /* vazio */ }

  if (!key) {
    // aviso de teste, pedido pelo app com o login de qualquer conta, só para um aparelho dessa conta
    const authz = req.headers.get("Authorization") ?? "";
    if (!authz.startsWith("Bearer ")) return json({ error: "Forbidden" }, 403);
    const user = createClient(SB_URL, ANON, { global: { headers: { Authorization: authz } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data: u, error: ue } = await user.auth.getUser(authz.slice(7));
    if (ue || !u?.user?.id) return json({ error: "Forbidden" }, 403);
    const vapid = await vapidKeys(sb);
    if (body.mode === "key") return json({ pub: vapid.pub });
    if (body.mode !== "test" || !body.endpoint) return json({ error: "Bad request" }, 400);
    const { data: subs } = await sb.from("push_subs").select("*").eq("endpoint", body.endpoint).eq("user_id", u.user.id);
    const lg = langOf(u.user);
    if (!subs?.length) return json({ error: tx(lg, "notSub") }, 404);
    const payload = JSON.stringify({ title: "Tank You", body: tx(lg, "testOn"), tag: "ty-test", url: "./#lembretes" });
    return json(await sendAll(sb, subs, payload, vapid));
  }

  const ok = await sb.rpc("push_key_ok", { k: key });
  if (ok.error || ok.data !== true) return json({ error: "Forbidden" }, 403);
  const vapid = await vapidKeys(sb);
  const { data: allSubs } = await sb.from("push_subs").select("*");
  if (!allSubs?.length) return json({ subs: 0, due: 0 });
  const subsBy = new Map<string, any[]>();
  for (const s of allSubs) { const l = subsBy.get(s.user_id) ?? []; l.push(s); subsBy.set(s.user_id, l); }

  const now = nowSP();
  // só contas com aparelho inscrito, e os donos dos aquários que essas contas cuidam como convidadas (convidados.sql)
  const subUsers = [...subsBy.keys()];
  const { data: mems } = await sb.from("members").select("owner_id,member_id,all_tanks,tank_ids").eq("status", "ativo").in("member_id", subUsers);
  const memsBy = new Map<string, any[]>();
  for (const m of mems ?? []) { const l = memsBy.get(m.owner_id) ?? []; l.push(m); memsBy.set(m.owner_id, l); }
  const users = [...new Set([...subUsers, ...memsBy.keys()])];
  const [{ data: rems, error: e1 }, { data: tanks }] = await Promise.all([
    sb.from("reminders").select("id,tank_id,user_id,data").in("user_id", users),
    sb.from("tanks").select("id,user_id,data").in("user_id", users),
  ]);
  if (e1) return json({ error: e1.message }, 500);
  const tankName = new Map((tanks ?? []).map((t: any) => [t.user_id + "|" + t.id, t.data?.name || ""]));
  // v1.222: a vez que está tocando é a última? (mesma conta do app: só "feito" conta, a partir de end.since)
  const addDays = (iso: string, n: number) => { const x = new Date(iso + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const nextAfter = (d: any, from: string) => {
    if (d.mode === "dias") { const ds: number[] = (d.days ?? []).length ? d.days : [new Date(from + "T12:00:00Z").getUTCDay()];
      for (let i = 1; i <= 7; i++) { const x = addDays(from, i); if (ds.includes(new Date(x + "T12:00:00Z").getUTCDay())) return x; } return addDays(from, 7); }
    return addDays(from, Math.max(1, +d.every || 1)); };
  const isLast = (d: any) => { const e = d.end; if (!e) return false;
    if (e.k === "count") { const s = e.since || ""; const n = (d.log ?? []).filter((x: any) => x.k === "done" && (x.s || x.d + "T" + (x.t || "00:00")) >= s).length; return (+e.n || 1) - n === 1; }
    if (e.k === "date" && e.date) return nextAfter(d, d.next) > e.date; return false; };
  const dueBy = new Map<string, any[]>();
  let dueCount = 0;
  for (const r of rems ?? []) {
    const d = r.data || {};
    if (d.paused || !d.next || !/^\d{4}-\d\d-\d\d$/.test(d.next)) continue;
    // v1.222: lembrete com fim. Encerrado (ou passou do último dia) não avisa mais.
    if (d.ended || (d.end?.k === "date" && d.end.date && d.end.date < now.date)) continue;
    const t = /^\d\d:\d\d$/.test(d.time || "") ? d.time : DEFAULT_TIME;
    // vence no dia e na hora; se continuar atrasado, avisa de novo todo dia na mesma hora (um aviso por lembrete por dia)
    if (d.next > now.date || t > now.time) continue;
    // quem recebe: o dono (se tem aparelho) e cada convidado ativo com acesso a este aquário
    const to = (subsBy.has(r.user_id) ? [r.user_id] : []).concat((memsBy.get(r.user_id) ?? []).filter((m) => m.all_tanks || (m.tank_ids ?? []).includes(r.tank_id)).map((m) => m.member_id));
    const base = `${r.id}|${d.next}|${t}|${now.date}`;
    for (const uid of new Set(to)) {
      const l = dueBy.get(uid) ?? [];
      // a chave do dono continua igual à de antes (não repete aviso já mandado hoje); a do convidado leva o id dele
      l.push({ id: r.id, tank: r.tank_id, tname: tankName.get(r.user_id + "|" + r.tank_id) || "", name: d.name || "", last: isLast(d), next: d.next, time: d.time || "", key: uid === r.user_id ? base : base + "|" + uid });
      dueBy.set(uid, l); dueCount++;
    }
  }
  if (!dueCount) return json({ subs: allSubs.length, due: 0 });
  const allKeys = [...dueBy.values()].flat().map((x) => x.key);
  const { data: sent } = await sb.from("push_sent").select("key").in("key", allKeys);
  const done = new Set((sent ?? []).map((x: any) => x.key));

  let freshCount = 0, okCount = 0; const res: unknown[] = [];
  for (const [uid, due] of dueBy) {
    const fresh = due.filter((x) => !done.has(x.key)).sort((a, b) => (a.next + a.time < b.next + b.time ? -1 : 1));
    if (!fresh.length) continue;
    freshCount += fresh.length;
    // idioma de quem recebe (cada conta tem o seu)
    let lg = "pt"; try { const { data: au } = await sb.auth.admin.getUserById(uid); lg = langOf(au?.user); } catch (_) { /* fica em português */ }
    for (const x of fresh) { x.tname = x.tname || tx(lg, "tank"); x.name = (x.name || tx(lg, "rem")) + (x.last ? tx(lg, "last") : ""); }
    const multiTank = new Set(fresh.map((x) => x.tank)).size > 1;
    let payload: string;
    if (fresh.length === 1) {
      const x = fresh[0]; const n = diffDays(x.next, now.date);
      const when = n > 0 ? (n === 1 ? tx(lg, "late1") : tx(lg, "lateN", { n })) : (x.time ? tx(lg, "todayAt", { h: x.time }) : tx(lg, "today"));
      payload = JSON.stringify({ title: x.name, body: `${x.tname} · ${when}`, tag: "rm-" + x.id, url: "./#lembretes/" + encodeURIComponent(x.tank) });
    } else {
      const names = fresh.map((x) => x.name + (multiTank ? ` (${x.tname})` : ""));
      const list = names.length <= 4 ? names.slice(0, -1).join(", ") + tx(lg, "and") + names[names.length - 1] : names.slice(0, 3).join(", ") + tx(lg, "more", { n: names.length - 3 });
      const one = multiTank ? null : fresh[0].tank;
      payload = JSON.stringify({ title: tx(lg, "many", { n: fresh.length }), body: list, tag: "ty-rm", url: "./#lembretes" + (one ? "/" + encodeURIComponent(one) : "") });
    }
    const out = await sendAll(sb, subsBy.get(uid) ?? [], payload, vapid);
    okCount += out.ok; res.push(...out.res);
    if (out.ok > 0) await sb.from("push_sent").upsert(fresh.map((x) => ({ key: x.key })), { onConflict: "key", ignoreDuplicates: true });
  }
  if (okCount > 0) await sb.from("push_sent").delete().lt("sent_at", new Date(Date.now() - 90 * 864e5).toISOString());
  return json({ subs: allSubs.length, due: dueCount, fresh: freshCount, ok: okCount, res });
});
