// Service Worker pour l'application SSL Evaluation
const CACHE_NAME = 'ssl-eval-v17'; // Incrémente ce numéro à chaque mise à jour
const urlsToCache = [
  './',
  './index.html'
];

// Installation du service worker
self.addEventListener('install', function(event) {
  console.log('Service Worker: Installation en cours...');

  // Force l'activation immédiate
  self.skipWaiting();

  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      console.log('Service Worker: Mise en cache des fichiers');
      return Promise.all(
        urlsToCache.map(function(url) {
          return cache.add(new Request(url, { cache: 'reload' })).catch(function(err) {
            console.error('Erreur cache pour:', url, err);
          });
        })
      );
    })
  );
});

// Activation du service worker
self.addEventListener('activate', function(event) {
  console.log('Service Worker: Activation');

  event.waitUntil(
    caches.keys().then(function(cacheNames) {
      return Promise.all(
        cacheNames.map(function(cacheName) {
          if (cacheName !== CACHE_NAME) {
            console.log('Service Worker: Suppression ancien cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(function() {
      // Prend le contrôle immédiatement
      return self.clients.claim();
    })
  );
});

// Interception des requêtes - STRATÉGIE NETWORK FIRST
self.addEventListener('fetch', function(event) {
  if (!event.request.url.startsWith('http') || event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then(function(response) {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function(cache) { cache.put(event.request, copy); });
        }
        return response;
      })
      .catch(function() {
        return caches.match(event.request).then(function(cached) {
          return cached || caches.match('./index.html');
        });
      })
  );
});