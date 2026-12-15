/* Endereço antigo: substitui o app guardado. Apaga o que estava salvo, se desliga e recarrega as telas abertas,
   que então abrem o aviso de mudança (index.html desta pasta). */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k)));
    await self.registration.unregister();
    const cs = await self.clients.matchAll({ type: "window" });
    cs.forEach(c => { try { c.navigate(c.url); } catch (_) {} });
  })());
});
