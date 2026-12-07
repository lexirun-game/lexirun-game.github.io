// LEXIRUN's offline helper: keeps the game on the phone so it opens without internet.
// Online, the newest game is fetched (and kept); if the network takes longer than 4 s, or there is none, the kept
// one opens, and the new one is still kept for next time. Other sites' requests are not touched.
const CACHE = 'lexirun-20261207023734';
const WAIT_MS = 4000;
const FILES = ['./', './index.html', './manifest.webmanifest', './privacy.html', './NOTICES.txt', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const fresh = fetch(e.request).then((r) => {
    if (r.ok) {
      const copy = r.clone();
      return caches.open(CACHE).then((c) => c.put(e.request, copy)).then(() => r, () => r);
    }
    return r;
  });
  // (the kept copy is still brought up to date after the page was answered from it)
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(
    caches.match(e.request).then((kept) => {
      if (!kept) return fresh.catch(() => caches.match('./index.html'));
      const late = new Promise((res) => setTimeout(() => res(kept), WAIT_MS));
      return Promise.race([fresh.then((r) => (r.ok ? r : kept)), late]).catch(() => kept);
    }),
  );
});
