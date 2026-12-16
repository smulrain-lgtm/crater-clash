/* Offline support (ROADMAP 4.3). Keeps a copy of the game on the device so the Home Screen version starts with no signal.
   The page itself is fetched network-first (with a short timeout), so a new version shows as soon as you are online;
   when offline, or the network is slow, the stored copy is used. Icons and fonts are served from the store and
   refreshed in the background. Bump VERSION to discard old stored copies. */
const VERSION = 'cc-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function store(req, res) {
  if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPage = req.mode === 'navigate' || (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname));
  if (isPage) {
    /* Network first, give up after 3 s and use the stored page. */
    e.respondWith(new Promise(resolve => {
      let done = false;
      const fallback = () => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')).then(r => { if (!done && r) { done = true; resolve(r); } });
      const t = setTimeout(fallback, 3000);
      fetch(req).then(res => { clearTimeout(t); store(req, res); if (!done) { done = true; resolve(res); } })
        .catch(() => { clearTimeout(t); fallback().then(() => { if (!done) { done = true; resolve(Response.error()); } }); });
    }));
    return;
  }
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    /* Stored copy first, refreshed in the background. */
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(res => store(req, res)).catch(() => hit);
      return hit || net;
    }));
  }
});
