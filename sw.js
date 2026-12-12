// The game keeps its files on the device: it opens at once and works without internet.
// The game checks version.json itself and offers players an update, so VERSION only needs raising when this file or the file list changes.
const VERSION = 'escape-v5';
const FILES = ['./', 'index.html', 'version.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'greek-alphabet.jpg', 'yummi.jpg'];
// install: files come straight from the site, never from the browser's own short-term memory
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== VERSION + '-fonts').map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin && u.searchParams.has('t')) return;   // version checks always go to the network
  if (u.origin === location.origin) {
    // the game's own files: the saved copy at once, and a fresh copy in the background for next time
    e.respondWith(caches.open(VERSION).then(c => c.match(r, { ignoreSearch: true }).then(m => {
      const net = fetch(r.url, { cache: 'no-cache' }).then(res => { if (res.ok) c.put(r, res.clone()); return res; });
      return m || net.catch(() => c.match('index.html'));
    })));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    // fonts: saved copy first; with no internet the game just uses system fonts
    e.respondWith(caches.open(VERSION + '-fonts').then(c => c.match(r).then(m => m || fetch(r).then(res => { c.put(r, res.clone()); return res; }))));
  }
});
