// Offline support for the land map: keeps the app and saved map tiles on the phone.
const SHELL = 'landmap-shell-v7', TILES = 'landmap-tiles';
const APP = ['./', 'index.html', '3d.html', 'manifest.json', './apple-touch-icon.png',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', 'https://unpkg.com/suncalc@1.9.0/suncalc.js',
  'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css', 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(APP.map(u => c.add(u).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('landmap-shell') && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const isTile = u => !/arcgisonline\.com/.test(u) && /\/tile\/\d+\/\d+\/\d+|\/export\?bbox=|elevation-tiles-prod/.test(u);
self.addEventListener('fetch', e => {
  const r = e.request, u = r.url;
  if (r.method !== 'GET') return;
  if (isTile(u)) {               // map tiles: saved copy first, then network (and keep it)
    e.respondWith(caches.open(TILES).then(async c => {
      const hit = await c.match(u);
      if (hit) return hit;
      try { const res = await fetch(r); if (res.ok || res.type === 'opaque') c.put(u, res.clone()); return res; }
      catch (_) { return new Response('', { status: 504 }); }
    }));
    return;
  }
  if (r.mode === 'navigate' || APP.some(a => u.endsWith(a.replace('./', '')) && a !== './')) { // app files: network first, saved copy if offline
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(SHELL).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
  }
});
