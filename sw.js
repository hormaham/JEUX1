// يعمل التطبيق فوراً دون إنترنت ومع الإنترنت الضعيف (Cache-First / Stale-While-Revalidate)
// يفتح التطبيق من الذاكرة المحلية في أجزاء من الثانية، ويحدّث الملفات في الخلفية عند توفر الشبكة.
const CACHE = "hisab-v19";
const FILES = [
  "./", "index.html", "style.css", "skills.js", "bank.js", "logic.js", "app.js",
  "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png",
  "noto-ar-regular.woff2", "noto-ar-bold.woff2"
];
self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())
));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith("hisab-") && k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim())
));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(e.request, { ignoreSearch: true }).then(cached => {
        const net = fetch(e.request).then(res => {
          if (res && res.ok) cache.put(e.request, res.clone());
          return res;
        }).catch(() => cached || cache.match("index.html"));
        return cached || net;
      })
    )
  );
});
