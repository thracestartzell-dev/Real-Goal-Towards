/* GOAL TOWARDS service worker — keeps the whole notebook, fonts included, available offline.
   (Service workers only run when the app is opened from a web address, e.g. once it's hosted.) */
const CACHE = 'goal-towards-v39';
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./css/notebook.css", "./js/bank.js", "./js/care.js", "./js/core-cover.js", "./js/core-photos.js", "./js/core.js", "./js/edit.js", "./js/features.js", "./js/hand.js", "./js/pages.js", "./js/progress.js", "./js/sketches.js", "./js/stickers.js", "./js/store.js", "./js/tapes.js", "./img/basquiat-laligne.png", "./img/eagle-sketch.png", "./img/fibers.svg", "./img/grain.svg", "./img/heart-sticker.png", "./img/icon-180.png", "./img/icon-192.png", "./img/icon-512.png", "./img/icon.svg", "./img/moon-ink.png", "./img/mural.jpg"];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Nanum+Pen+Script&family=Reenie+Beanie&family=Annie+Use+Your+Telescope&family=Permanent+Marker&family=Rock+Salt&family=Special+Elite&display=swap';
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(ASSETS.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok && c.put(u, r)).catch(() => {})));
    try {                                   // fetch the font stylesheet and every font file it points to
      const res = await fetch(FONT_CSS, { mode: 'cors' }); await c.put(FONT_CSS, res.clone());
      const css = await res.text(), urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
      await Promise.all(urls.map(u => fetch(u, { mode: 'cors' }).then(r => c.put(u, r)).catch(() => {})));
    } catch (err) { /* offline at install — fonts get cached on the next online visit */ }
  })());
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url;
  if (/fonts\.(googleapis|gstatic)\.com/.test(url)) {      // fonts: cache first, they never change
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })));
    return;
  }
  const fresh = url.startsWith(self.location.origin) ? new Request(e.request, { cache: 'no-store' }) : e.request;
  e.respondWith(fetch(fresh).then(r => {               // app files: always fresh when online, saved copy when offline
    if (r.ok && url.startsWith(self.location.origin)) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html'))));
});
