const CACHE = "tankyou-teste-v1.261";
const SHELL = ["./", "index.html", "../supabase.js", "readonly.js", "../icons/icon-v4-192.png", "../icons/icon-v4-512.png", "../icons/apple-touch-icon-v4.png", "../icons/mark.png", "../icons/favicon-v4-32.png", "../especies.js?v=48", "../fotos.js?v=4", "../origens.js?v=1", "../uso.js?v=22", "../css/app.css?v=29", "js/idioma.js?v=24", "../i18n/en.js?v=25", "../i18n/es.js?v=25", "../i18n/especies-en.js?v=1", "../i18n/especies-es.js?v=1", "js/nucleo.js?v=35", "js/painel.js?v=19", "js/habitantes.js?v=11", "js/conta.js?v=18", "js/inicio.js?v=11", "js/biblioteca.js?v=6", "js/icp.js?v=3", "js/tour.js?v=3", "js/reportar.js?v=4", "js/legal.js?v=1", "js/importar.js?v=3", "js/beta.js?v=4", "js/seguranca.js?v=1", "../fonts/dmsans-latin.woff2", "../fonts/nunito-latin.woff2"];
/* v1.261 (TY-035): a instalação guarda só o que abre o app. O resto do SHELL entra depois, sem disputar a internet com os dados e as fotos da primeira visita:
   - dicionários de idioma (i18n/): a página pede só os do idioma dela (mensagem "warm" em inicio.js); antes cada aparelho baixava os dois idiomas que não usa;
   - partes carregadas só quando usadas (OD_FILES em nucleo.js, mais origens.js): a página pede uns segundos depois de abrir (mensagem "extras").
   Ao trocar de versão, o que já estava guardado com o mesmo endereço (mesmo ?v=) passa para o cache novo.
   As fontes com acentos raros (latin-ext) saíram da lista: o navegador só pede se aparecer uma letra dessas, e aí ela fica guardada pela regra de baixo.
   Continua valendo: ao mudar um arquivo, aumente o ?v= dele aqui no SHELL. */
const isLang = u => u.includes("../i18n/");
const isLater = u => /(^|\/)(fotos|origens)\.js|js\/(biblioteca|icp|tour|reportar|legal|importar|beta|seguranca)\.js/.test(u);
const CORE = SHELL.filter(u => !isLang(u) && !isLater(u));
/* só estes vão direto ao servidor na instalação (cache: "reload"), porque o nome não muda quando o conteúdo muda. Os outros têm ?v= ou versão no nome:
   se o navegador acabou de baixar o mesmo arquivo para abrir a página, a instalação usa essa cópia em vez de baixar tudo de novo. */
const RELOAD = ["./", "index.html", "../supabase.js", "readonly.js"];
const abs = u => new URL(u, self.registration.scope).href;
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: RELOAD.includes(u) ? "reload" : "default" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(async ks => {
  const old = ks.filter(k => k.startsWith("tankyou-teste-") && k !== CACHE); const cur = await caches.open(CACHE); const keep = SHELL.filter(u => isLang(u) || isLater(u)).map(abs);
  for (const k of old) { try { const c = await caches.open(k); for (const u of keep) { if (await cur.match(u)) continue; const hit = await c.match(u); if (hit) await cur.put(u, hit); } } catch (_) {} }
  return Promise.all(old.map(k => caches.delete(k)));
}).then(() => self.clients.claim())); });
function warm(urls) { return caches.open(CACHE).then(c => Promise.all(urls.map(u => c.match(u).then(hit => hit || c.add(u)).catch(() => {})))); }
self.addEventListener("message", e => {
  const d = e.data || {};
  if (d.ty === "warm" && Array.isArray(d.urls)) { const ok = SHELL.filter(isLang).map(abs); e.waitUntil(warm(d.urls.map(String).filter(u => ok.includes(u)))); }
  else if (d.ty === "extras") e.waitUntil(warm(SHELL.filter(isLater).map(abs)));
});
/* página: v1.224 abre na hora a cópia guardada e atualiza a cópia pela rede por trás (antes esperava a rede até 4 s).
   Versão nova do app: o navegador confere o sw.js a cada abertura; a versão nova entra na abertura seguinte (ou na hora, puxando a tela para atualizar).
   Sem cópia guardada (primeira visita), vai à rede. */
function page(e) {
  const net = fetch(e.request, { cache: "no-cache" }).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put("index.html", cp)); } return r; });
  e.waitUntil(net.then(() => {}, () => {}));
  return caches.match("index.html").then(hit => hit || net.catch(() => Response.error()));
}
self.addEventListener("fetch", e => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return; // Supabase vai direto à rede (as fontes agora são do próprio app)
  const isManifest = url.pathname.endsWith("manifest.webmanifest");
  const isPage = req.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("index.html");
  if (isManifest) {
    e.respondWith(fetch(req, { cache: "no-cache" }).catch(() => caches.match(req)));
  } else if (isPage) {
    e.respondWith(page(e));
  } else {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return r; })));
  }
});

/* v1.188: avisos de lembrete. O servidor manda {title, body, tag, url}; tocar no aviso abre o app nos Lembretes. */
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : "" }; }
  const title = d.title || "Tank You";
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || "", tag: d.tag || "ty-rm", renotify: true, icon: "../icons/icon-v4-192.png", badge: "../icons/favicon-v4-32.png", lang: "pt-BR",
    data: { url: d.url || "./#lembretes" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./#lembretes", self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    const w = ws.find(c => c.url.startsWith(self.registration.scope));
    if (w) return w.focus().then(c => (c || w).navigate ? (c || w).navigate(url) : null).catch(() => clients.openWindow(url));
    return clients.openWindow(url);
  }));
});
