// ICT Club service worker: cache-first for same-origin assets so the
// site opens offline after the first visit. Push notifications need
// the backend (see docs/PWA-PUSH.md).
const CACHE = "ict-club-v1";
const CORE = ["./", "./index.html", "./assets/css/app.css",
  "./assets/css/tailwind.css", "./assets/css/fonts.css",
  "./assets/js/app.js", "./assets/js/layout.js", "./assets/js/demo-data.js"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(location.origin)) return;
  e.respondWith(caches.match(e.request).then((hit) =>
    hit || fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match("./index.html"))));
});
