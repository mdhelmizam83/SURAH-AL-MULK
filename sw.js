// Tukar nombor versi ini setiap kali fail app dikemas kini, supaya telefon ambil versi baharu.
const VERSI = 'hafaz-mulk-v2';
const FAIL = [
  './', './index.html', './pantau.html', './config.js', './pwa.js',
  './manifest.json', './manifest-pantau.json',
  './icons/anak-192.png', './icons/anak-512.png', './icons/anak-180.png',
  './icons/pantau-192.png', './icons/pantau-512.png', './icons/pantau-180.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(FAIL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n !== VERSI).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Data kemajuan (Apps Script) dan audio qari sentiasa terus dari internet, tidak disimpan.
  if (url.hostname.endsWith('google.com') || url.hostname.endsWith('googleusercontent.com') || url.hostname.endsWith('islamic.network')) return;

  // Font Google: guna simpanan dahulu, kemas kini di belakang.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(VERSI).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }

  // Fail app sendiri: cuba internet dahulu (supaya sentiasa terkini), jika tiada guna simpanan.
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(VERSI).then(c => c.put(req, cp)); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))));
  }
});
