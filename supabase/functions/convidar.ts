import { createClient } from "npm:@supabase/supabase-js@2";
// Tank You: convidar aquarista (Edge Function "convidar", verify_jwt true).
// O app chama com o login de quem convida:
//   {mode:"invite", owner, email, nome, all, tanks, site}  cria o convite (regras na função member_invite do banco)
//                                                         e manda o e-mail "Convite" da Supabase, pelo Gmail do app.
//   {mode:"resend", id, site}                             manda o e-mail de novo (convite ainda não aceito).
// Se a pessoa já tem conta no Tank You, não sai e-mail: o convite aparece no app dela ao abrir.
// O modelo do e-mail (Auth > Email Templates > Invite user) usa {{ .Data.convidado_por }} e {{ .Data.aquarios }} (já com "o aquário" ou "os aquários" na frente).
const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
// endereços para onde o link do e-mail pode voltar (os dois endereços do app durante a troca)
const SITES = ["https://alvarodsz.github.io/TankYou/", "https://tankyoureef.github.io/"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
// v1.228: o e-mail sai no idioma em que a pessoa que convida está usando o app (lang_convite; sem idioma, português).
// Não grava "lang" no convidado: o app dele escolhe o idioma pelo celular no primeiro acesso.
const L: Record<string, { and: string; one: string; many: string; tank: string; someone: string }> = {
  pt: { and: " e ", one: "o aquário ", many: "os aquários", tank: "Aquário", someone: "Um aquarista" },
  en: { and: " and ", one: "the tank ", many: "the tanks", tank: "Tank", someone: "A reefer" },
  es: { and: " y ", one: "el acuario ", many: "los acuarios", tank: "Acuario", someone: "Un acuarista" },
};
const lista = (xs: string[], and: string) => xs.length <= 1 ? (xs[0] ?? "") : xs.slice(0, -1).join(", ") + and + xs[xs.length - 1];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const authz = req.headers.get("Authorization") ?? "";
  if (!authz.startsWith("Bearer ")) return json({ error: "Entre na sua conta." }, 401);
  const user = createClient(SB_URL, ANON, { global: { headers: { Authorization: authz } }, auth: { persistSession: false, autoRefreshToken: false } });
  const admin = createClient(SB_URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: u, error: ue } = await user.auth.getUser(authz.slice(7));
  if (ue || !u?.user) return json({ error: "Entre na sua conta." }, 401);
  let b: any = {}; try { b = await req.json(); } catch (_) { /* vazio */ }
  const site = SITES.includes(b.site) ? b.site : undefined;
  const lg = L[b.lang] ? b.lang : (L[u.user.user_metadata?.lang] ? u.user.user_metadata.lang : "pt");
  const T = L[lg];
  const quem = String(u.user.user_metadata?.nome || "").trim() || u.user.email || T.someone;

  async function send(email: string, aquarios: string[], dono: string) {
    const { error } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo: site,
      data: { convidado_por: quem.slice(0, 60), aquarios: (aquarios.length === 1 ? T.one : aquarios.length ? T.many + " " : T.many) + lista(aquarios, T.and).slice(0, 200), dono: dono.slice(0, 60), lang_convite: lg },
    });
    return error;
  }

  if (b.mode === "invite") {
    const { data, error } = await user.rpc("member_invite", { p_owner: b.owner, p_email: String(b.email || ""), p_nome: b.nome ?? null, p_all: !!b.all, p_tanks: Array.isArray(b.tanks) ? b.tanks : [] });
    if (error) return json({ error: error.message }, 400);
    if (data.existing) return json({ id: data.id, sent: false, existing: true });
    const err = await send(String(b.email).trim().toLowerCase(), data.tanks ?? [], data.owner_label ?? "");
    if (err) { await admin.from("members").delete().eq("id", data.id); return json({ error: "Não consegui mandar o e-mail agora. Tente de novo." }, 502); }
    return json({ id: data.id, sent: true });
  }

  if (b.mode === "resend") {
    // só quem pode mexer no convite (o dono ou quem convidou); o select já passa pelas regras do banco
    const { data: m } = await user.from("members").select("id,owner_id,invited_by,email,status,all_tanks,tank_ids,owner_label").eq("id", b.id).maybeSingle();
    if (!m || m.status !== "enviado" || (m.owner_id !== u.user.id && m.invited_by !== u.user.id)) return json({ error: "Convite não encontrado." }, 404);
    const { data: ex } = await admin.rpc("ty_user_exists", { p_email: m.email });
    if (ex === true) return json({ sent: false, existing: true });
    let q = admin.from("tanks").select("data,position").eq("user_id", m.owner_id).order("position");
    if (!m.all_tanks) q = q.in("id", m.tank_ids);
    const { data: ts } = await q;
    const err = await send(m.email, (ts ?? []).map((t: any) => t.data?.name || T.tank), m.owner_label ?? "");
    if (err) return json({ error: "Não consegui mandar o e-mail agora. Tente de novo." }, 502);
    await admin.from("members").update({ sent_at: new Date().toISOString() }).eq("id", m.id);
    return json({ sent: true });
  }
  return json({ error: "Bad request" }, 400);
});
