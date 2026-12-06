// Fonctionnement hors connexion : tout le jeu est mis en cache à l'installation.
const CACHE = 'mineur-v12';
const FILES = [
  './', 'index.html', 'style.css', 'manifest.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'images/asteroide.png', 'images/meteorite.png', 'images/comete.png', 'images/fond.webp',
  ...Array.from({ length: 10 }, (_, k) => `images/gen${k + 1}.png`),
  ...['lune', 'glace', 'lave', 'diamant', 'donut', 'cube', 'trouver'].map(id => `images/skin-${id}.png`),
  ...['nebuleuse', 'aurore', 'spirale', 'ciel-rouge'].map(id => `images/fond-${id}.webp`),
  ...['gem', 'crystal', 'dust', 'dark', 'turbo', 'warp', 'magnet', 'pickaxe', 'flask', 'anvil', 'trophy', 'gift', 'target', 'portal', 'laser', 'lock'].map(id => `images/ui/${id}.png`),
  'js/config.js', 'js/economy.js', 'js/state.js', 'js/game.js', 'js/events.js', 'js/achievements.js',
  'js/daily.js', 'js/shop.js', 'js/cloud.js', 'js/format.js', 'js/audio.js', 'js/debug.js', 'js/main.js',
  'js/ui/dom.js', 'js/ui/topbar.js', 'js/ui/scene.js', 'js/ui/panels.js', 'js/ui/modals.js', 'js/ui/tutorial.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Réseau d'abord (pour recevoir les mises à jour), cache si pas de connexion
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    // no-cache : on redemande toujours au serveur s'il y a plus récent (GitHub Pages garde 10 min en cache)
    fetch(e.request, { cache: 'no-cache' })
      .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
