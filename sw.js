// Offline support: answer from cache at once and refresh in the background
const CACHE = 'receptboken-v1';
const FILES = ['./', 'manifest.webmanifest', 'book-192.png', 'book-512.png', 'book-mask.png'];
let newer = Promise.resolve(false); // did the last page load fetch a newer page?
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const page = e.request.mode === 'navigate', key = page ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(key), copy = page && hit?.clone();
    const fresh = fetch(url.href, {cache: 'no-cache'}).then(async r => { if (r.ok) await c.put(key, r.clone()); return r; });
    if (!hit) return fresh;
    e.waitUntil(fresh.catch(() => {})); // offline is fine
    if (page) newer = fresh.then(async r => r.ok && await r.clone().text() !== await copy.text()).catch(() => false);
    return hit;
  }));
});
// The page asks when it is ready to listen
self.addEventListener('message', e => { if (e.data === 'ny version?') e.waitUntil(newer.then(yes => { if (yes) e.source.postMessage('ny version'); })); });
