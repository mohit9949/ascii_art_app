/* Keeps a copy of the app on the device so it opens without internet.
   Each open shows the saved copy at once and fetches any newer one for next time. */
const CACHE = 'ascii-scenes-6';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'thumb-fireworks.jpg', 'thumb-pond.jpg', 'thumb-record.jpg', 'thumb-summer.jpg', 'thumb-autumn.jpg', 'thumb-winter.jpg', 'private-eyes.mp4', 'private-eyes-thumb.jpg', 'private-snow.jpg', 'private-snow.mp3', 'private-snow-thumb.jpg'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.add('./').then(() => Promise.allSettled(FILES.slice(1).map(f => c.add(f))))));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('ascii-scenes-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  /* a photo shared to the app from the phone's gallery */
  if (e.request.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      const photo = (await e.request.formData()).get('photo');
      if (photo) await (await caches.open('shared')).put('shared-photo', new Response(photo, { headers: { 'X-Name': encodeURIComponent(photo.name || 'photo') } }));
      return Response.redirect('./#create', 303);
    })());
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(async c => {
    const saved = await c.match(key);
    const fresh = fetch(e.request).then(r => { if (r.status === 200) c.put(key, r.clone()); return r; });
    if (saved) { e.waitUntil(fresh.catch(() => {})); return saved; }
    return fresh;
  }));
});
