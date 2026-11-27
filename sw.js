'use strict';
const PREFIX = 'cofrinho-' + self.registration.scope + '-';
const CACHE = PREFIX + 'v3';
const ASSETS = ['./', './index.html', './style.css', './script.js', './pwa.js', './manifest.webmanifest', './favicon.ico', './icon-180.png', './icon-192.png', './icon-512.png'];
const urls = new Set(ASSETS.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(path => new Request(new URL(path, self.registration.scope), {cache: 'reload'})))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try { return await fetch(request); }
      catch { return await (await caches.open(CACHE)).match('./index.html'); }
    })());
  } else if (urls.has(request.url)) {
    event.respondWith((async () => {
      try { return await fetch(request); }
      catch { return await (await caches.open(CACHE)).match(request); }
    })());
  }
});
