// ═══════════════════════════════════════════════════════
//  DOSIS ÉQUIPEMENTS — Service Worker PWA
//  Version: 1.0.0
// ═══════════════════════════════════════════════════════

const CACHE_NAME = 'dosis-v1';
const OFFLINE_URL = '/offline.html';

// Fichiers à mettre en cache immédiatement
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.json',
  '/assets/css/style.css',
  '/assets/js/app.js',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',
];

// ── Installation : précache les assets essentiels
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('[SW] Précache des assets...');
      return cache.addAll(PRECACHE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// ── Activation : supprime les anciens caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => {
          console.log('[SW] Suppression ancien cache:', k);
          return caches.delete(k);
        })
      )
    ).then(() => self.clients.claim())
  );
});

// ── Fetch : stratégie "Network First" avec fallback cache
self.addEventListener('fetch', event => {
  // Ignorer les requêtes non-GET et les APIs externes
  if (event.request.method !== 'GET') return;
  if (event.request.url.includes('wa.me')) return;
  if (event.request.url.includes('maps.google')) return;

  event.respondWith(
    fetch(event.request)
      .then(networkResponse => {
        // Réponse réseau OK → mettre en cache et retourner
        if (networkResponse && networkResponse.status === 200) {
          const cloned = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, cloned));
        }
        return networkResponse;
      })
      .catch(() => {
        // Pas de réseau → chercher dans le cache
        return caches.match(event.request).then(cached => {
          if (cached) return cached;
          // Page HTML non trouvée → page offline
          if (event.request.headers.get('Accept').includes('text/html')) {
            return caches.match(OFFLINE_URL);
          }
        });
      })
  );
});

// ── Message : forcer la mise à jour
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
