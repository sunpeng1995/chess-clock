const CACHE_NAME = "chess-clock-v9";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css?v=9",
  "./vendor-nosleep.min.js?v=9",
  "./script.js?v=9",
  "./manifest.webmanifest",
  "./icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))),
  );
  event.waitUntil(
    self.clients.claim().then(() =>
      self.clients
        .matchAll({ type: "window" })
        .then((clients) => clients.forEach((client) => client.navigate(client.url))),
    ),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request)),
  );
});
