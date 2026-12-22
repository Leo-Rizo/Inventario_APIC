// Service worker mínimo de la PWA. Requisito de instalación en Chrome/Android.
// No guarda caché de respuestas: toda petición va a la red, así que no se almacenan
// datos de inventario ni sesiones. V1 no admite escrituras sin conexión.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request));
});
