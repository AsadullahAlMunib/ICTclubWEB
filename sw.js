// ICT Club service worker: network-first for pages (always fresh when
// online), cache-first for static assets, offline fallback to cache.
const CACHE = "ict-club-v2";
const CORE = ["./", "./index.html", "./assets/css/app.css",
  "./assets/css/tailwind.css", "./assets/css/fonts.css",
  "./assets/js/app.js", "./assets/js/layout.js", "./assets/js/demo-data.js",
  "./assets/js/dashboard.js", "./assets/js/p2.js", "./assets/js/p3.js",
  "./assets/js/crud.js", "./assets/js/forms.js", "./assets/js/i18n.js"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(location.origin)) return;
  const isPage = e.request.mode === "navigate" || e.request.url.endsWith(".html");
  if (isPage) {
    e.respondWith(fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then((hit) => hit || caches.match("./index.html"))));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) =>
    hit || fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    })));
});
