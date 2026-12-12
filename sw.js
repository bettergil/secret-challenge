// The game keeps its files on the device: it opens at once and works without internet.
// Raise VERSION after every change to index.html, so players get the new version.
const VERSION = 'escape-v1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // the game's own files: the saved copy at once, and a fresh copy in the background for next time
    e.respondWith(caches.open(VERSION).then(c => c.match(r, { ignoreSearch: true }).then(m => {
      const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; });
      return m || net.catch(() => c.match('index.html'));
    })));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    // fonts: saved copy first; with no internet the game just uses system fonts
    e.respondWith(caches.open(VERSION + '-fonts').then(c => c.match(r).then(m => m || fetch(r).then(res => { c.put(r, res.clone()); return res; }))));
  }
});
