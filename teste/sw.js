const CACHE = "tankyou-teste-v1.223";
const SHELL = ["./", "index.html", "../supabase.js", "readonly.js", "../icons/icon-v3-192.png", "../icons/icon-v3-512.png", "../icons/apple-touch-icon-v3.png", "../icons/mark.png", "../icons/favicon-v3-32.png", "../icons/y-coral.png", "../especies.js?v=47", "../fotos.js?v=4", "../origens.js?v=1", "../uso.js?v=9", "../css/app.css?v=1", "js/nucleo.js?v=1", "js/painel.js?v=1", "js/habitantes.js?v=1", "js/conta.js?v=1", "js/inicio.js?v=1", "js/biblioteca.js?v=1", "js/icp.js?v=1", "js/tour.js?v=1", "../fonts/dmsans-latin.woff2", "../fonts/dmsans-latin-ext.woff2", "../fonts/nunito-latin.woff2", "../fonts/nunito-latin-ext.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("tankyou-teste-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
/* página: rede primeiro; sem internet, ou se a rede não responder em 4 s, abre a cópia guardada (v1.162: modo offline) */
function page(e) {
  const net = fetch(e.request, { cache: "no-cache" }).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put("index.html", cp)); } return r; });
  e.waitUntil(net.then(() => {}, () => {}));
  return new Promise(res => {
    let done = false; const fin = r => { if (!done && r) { done = true; res(r); } };
    const t = setTimeout(() => caches.match("index.html").then(fin), 4000);
    net.then(r => { clearTimeout(t); fin(r); }, () => { clearTimeout(t); caches.match("index.html").then(h => { fin(h || Response.error()); }); });
  });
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
    body: d.body || "", tag: d.tag || "ty-rm", renotify: true, icon: "../icons/icon-v3-192.png", badge: "../icons/favicon-v3-32.png", lang: "pt-BR",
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
