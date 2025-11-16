const CACHE_NAME = 'ejercicios-andres-definitivo-v1';
const ASSETS = ['/', '/index.html', '/styles.css', '/app_full.js', '/spotify_pkce.js', '/config.js', '/manifest.json',
                '/audio/start_beep.wav', '/audio/end_beep.wav', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))); });
