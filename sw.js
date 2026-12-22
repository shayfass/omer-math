/* Offline support: cache the app shell, network-first so updates arrive */
const CACHE = 'numi-math-v13';
const FILES = ['./', 'index.html', 'css/style.css', 'js/pronounce.js', 'js/core.js', 'js/visuals.js', 'js/lessons.js', 'js/practice.js',
  'js/games.js', 'js/games2.js', 'js/economy.js', 'js/house.js', 'js/adventure.js', 'js/topics.js', 'js/duel.js', 'js/wordproblems.js', 'js/progress.js', 'js/prep.js', 'js/niqqud.js', 'js/creative.js', 'js/rewards.js', 'js/parents.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    const copy = r.clone();
    if (r.ok && new URL(e.request.url).origin === location.origin) caches.open(CACHE).then(c => c.put(e.request, copy));
    return r;
  }).catch(() => caches.match(e.request).then(m => m || caches.match('index.html'))));
});
