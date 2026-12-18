const CACHE = "tankyou-teste-v1.235";
const SHELL = ["./", "index.html", "../supabase.js", "readonly.js", "../icons/icon-v4-192.png", "../icons/icon-v4-512.png", "../icons/apple-touch-icon-v4.png", "../icons/mark.png", "../icons/favicon-v4-32.png", "../icons/logo-escuro.svg", "../icons/logo-claro.svg", "../especies.js?v=47", "../fotos.js?v=4", "../origens.js?v=1", "../uso.js?v=14", "../css/app.css?v=10", "js/idioma.js?v=10", "../i18n/en.js?v=11", "../i18n/es.js?v=11", "../i18n/especies-en.js?v=1", "../i18n/especies-es.js?v=1", "js/nucleo.js?v=15", "js/painel.js?v=7", "js/habitantes.js?v=7", "js/conta.js?v=10", "js/inicio.js?v=6", "js/biblioteca.js?v=4", "js/icp.js?v=2", "js/tour.js?v=2", "js/reportar.js?v=2", "js/legal.js?v=1", "js/importar.js?v=2", "../fonts/dmsans-latin.woff2", "../fonts/dmsans-latin-ext.woff2", "../fonts/nunito-latin.woff2", "../fonts/nunito-latin-ext.woff2"];
/* v1.224: instala pedindo os arquivos ao servidor (cache: "reload"), para a cópia nova nunca sair de um arquivo velho guardado pelo navegador */
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("tankyou-teste-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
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
