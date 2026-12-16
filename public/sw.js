const CACHE_NAME = "tasty-pasty-apps-v1";
const PRECACHE_URLS = [
  "/",
  "/pos.html",
  "/kitchen.html",
  "/manifest-pos.webmanifest",
  "/manifest-pos-standalone.webmanifest",
  "/manifest-kitchen.webmanifest",
  "/icons/pos-192.png",
  "/icons/pos-512.png",
  "/icons/pos-apple-180.png",
  "/icons/kitchen-192.png",
  "/icons/kitchen-512.png",
  "/icons/kitchen-apple-180.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url)));
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never cache Firebase Realtime DB or external API requests
  if (url.origin !== self.location.origin) {
    return;
  }

  // Network-first for HTML pages so POS (/ or /pos.html) and Kitchen (/kitchen.html) stay distinct
  if (
    request.mode === "navigate" ||
    url.pathname === "/" ||
    url.pathname.endsWith(".html")
  ) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Cache-first for static assets, icons, JS, CSS, images
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
