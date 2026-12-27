const CACHE_NAME = 'workout-partner-v1.3.1';

const APP_FILES = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {await cache.addAll(APP_FILES);const r=await fetch('./audio/manifest.json',{cache:'reload'});if(!r.ok)throw Error('audio manifest');const map=await r.clone().json();await cache.put('./audio/manifest.json',r);const files=[...new Set(Object.values(map))];for(let i=0;i<files.length;i+=12)await cache.addAll(files.slice(i,i+12).map(f=>'./audio/'+f));})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key =>
          key.startsWith('workout-partner-') &&
          key !== CACHE_NAME
        ).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (new URL(event.request.url).origin !== self.location.origin) return;

  if(new URL(event.request.url).pathname.includes('/audio/')){event.respondWith(caches.open(CACHE_NAME).then(async c=>{const hit=await c.match(event.request);if(hit)return hit;return fetch(event.request)}));return;}
  event.respondWith(
    fetch(event.request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(
          caches.open(CACHE_NAME)
            .then(cache => cache.put(event.request, copy))
        );
      }
      return response;
    }).catch(async () => {
      const cached = await caches.match(event.request);
      if (cached) return cached;

      if (event.request.mode === 'navigate') {
        const page = await caches.match('./index.html');
        if (page) return page;
      }

      return Response.error();
    })
  );
});
