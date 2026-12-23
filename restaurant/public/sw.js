const CACHE = 'cay-phuong-v3';
const SHELL = ['/', '/style.css', '/app.js', '/hero.svg', '/dishes.svg', '/icon.svg',
  '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/api/menu',
  '/figma.css', '/rooms', '/rooms.js', '/rooms.svg', '/home-rooms.js', '/room', '/room.js', '/api/rooms', '/admin.css'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('cay-phuong-') && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok && SHELL.includes(new URL(event.request.url).pathname)) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => caches.match(event.request)));
});

