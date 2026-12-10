// MyAnimeAlert Service Worker — Offline Shell, Posters & Cached API Fallback
const CACHE_NAME = "myanimealert-v1.2.2";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./sync.js",
  "./fallback-api.js",
  "./manifest.json",
  "./wallpapers/aot.jpg",
  "./wallpapers/black-clover.jpg",
  "./wallpapers/chainsaw-man.jpg",
  "./wallpapers/dandadan.jpg",
  "./wallpapers/demon-slayer.jpg",
  "./wallpapers/dungeon-meshi.jpg",
  "./wallpapers/evangelion.jpg",
  "./wallpapers/fmab.jpg",
  "./wallpapers/frieren.jpg",
  "./wallpapers/jjk.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isImage =
    request.destination === "image" ||
    /\.(png|jpg|jpeg|webp|gif|svg)(\?.*)?$/i.test(url.pathname);

  if (isSameOrigin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
    return;
  }

  if (isImage) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => new Response("", { status: 504, statusText: "Offline Image" }));
      })
    );
  }
});
