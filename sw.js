// Fenceline offline support. Serves the app and any map tiles you chose to download.
// It no longer saves every tile you look at (that filled iPhone memory and crashed Safari).
const SHELL = 'landmap-shell-v8', OFFLINE = 'landmap-offline';
const APP = ['./', 'index.html', '3d.html', 'manifest.json', './apple-touch-icon.png',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', 'https://unpkg.com/suncalc@1.9.0/suncalc.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(APP.map(u => c.add(u).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('landmap-shell') && k !== SHELL) || k === 'landmap-tiles').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const isTile = u => /\/tile\/\d+\/\d+\/\d+|\/export\?bbox=/.test(u);
self.addEventListener('fetch', e => {
  const r = e.request, u = r.url;
  if (r.method !== 'GET') return;
  if (isTile(u)) { // downloaded tile if we have it, otherwise the network
    e.respondWith(caches.open(OFFLINE).then(c => c.match(u)).then(hit => hit || fetch(r).catch(() => new Response('', { status: 504 }))));
    return;
  }
  if (r.mode === 'navigate') { // always try for the newest app first
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(SHELL).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
  }
});
