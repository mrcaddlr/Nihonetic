/* Persist Kuromoji's immutable dictionary files between visits. */
"use strict";

const CACHE_NAME = "nihonetic-kuromoji-dictionary-v1";
const DICTIONARY_PREFIX = "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/";

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith("nihonetic-kuromoji-dictionary-") && name !== CACHE_NAME).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(DICTIONARY_PREFIX)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && (response.type === "cors" || response.type === "basic")) await cache.put(request, response.clone());
    return response;
  })());
});
