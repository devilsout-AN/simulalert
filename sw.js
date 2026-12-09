const CACHE_VERSION = "myanimealert-v8";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const POSTER_CACHE = `${CACHE_VERSION}-posters`;
const API_CACHE = `${CACHE_VERSION}-api`;

const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./sync.js",
  "./fallback-api.js",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  const validCaches = new Set([STATIC_CACHE, POSTER_CACHE, API_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => !validCaches.has(key)).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function isPosterRequest(request, url) {
  if (request.destination === "image") return true;
  return /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(url.pathname);
}

function isApiRequest(url) {
  return (
    url.hostname.includes("anilist.co") ||
    url.hostname.includes("jikan.moe") ||
    url.hostname.includes("kitsu.io") ||
    url.hostname.includes("rss2json.com")
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Cache-first for anime posters, banners & image assets
  if (request.method === "GET" && isPosterRequest(request, url)) {
    event.respondWith(
      caches.open(POSTER_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const networkRes = await fetch(request);
          if (networkRes && (networkRes.ok || networkRes.type === "opaque")) {
            cache.put(request, networkRes.clone());
          }
          return networkRes;
        } catch (err) {
          return cached || new Response("", { status: 504, statusText: "Offline Poster Unavailable" });
        }
      })
    );
    return;
  }

  // Network-first with cache fallback for APIs & RSS feeds
  if (isApiRequest(url)) {
    const cacheKey = request.method === "POST"
      ? new Request(`${url.origin}${url.pathname}?post=${encodeURIComponent(request.headers.get("x-cache-key") || "")}`)
      : request;

    event.respondWith(
      caches.open(API_CACHE).then(async (cache) => {
        try {
          const networkRes = await fetch(request);
          if (networkRes && networkRes.ok && request.method === "GET") {
            cache.put(cacheKey, networkRes.clone());
          }
          return networkRes;
        } catch (err) {
          const cached = await cache.match(cacheKey) || await cache.match(request);
          if (cached) return cached;
          return new Response(JSON.stringify({ offline: true, data: [] }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        }
      })
    );
    return;
  }

  // Stale-while-revalidate for static HTML/CSS/JS
  if (request.method === "GET" && url.origin === self.location.origin) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((res) => {
            if (res && res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => cached);

        return cached || networkPromise || cache.match("./index.html");
      })
    );
  }
});
