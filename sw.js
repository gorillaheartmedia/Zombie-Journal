const CACHE_NAME = "zombie-journal-v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./app.js",
  "./theme.css",
  "./manifest.webmanifest",
  "./icon.svg",
  "./budget.html",
  "./checkin.html",
  "./contacts.html",
  "./coping.html",
  "./crisis.html",
  "./esteem.html",
  "./events.html",
  "./goals.html",
  "./inventory.html",
  "./journal.html",
  "./meals.html",
  "./quotes.html",
  "./saved-entries.html",
  "./skills.html",
  "./todos.html",
  "./triggers.html",
  "./values.html",
  "./wheel.html"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (!response || response.status !== 200 || response.type === "error") {
          return response;
        }
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        return response;
      }).catch(() => {
        if (event.request.mode === "navigate") {
          return caches.match("./index.html");
        }
        return Response.error();
      });
    })
  );
});
