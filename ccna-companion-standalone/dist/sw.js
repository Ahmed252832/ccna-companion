// Offline support for the web app: network first (so updates arrive immediately), cache as fallback.
// Only same-origin GET requests are cached; Supabase and video requests always go to the network.
const CACHE = 'ccna-companion-v3.17';
const CORE = ['./', 'index.html', 'style.css', 'web.css', 'app.js', 'tools.js', 'labs.js', 'review.js', 'ready.js', 'gamify.js', 'ux.js', 'landing.js', 'web.js', 'cloud-bridge.js', 'cloud-config.js',
  'topics.js', 'videos.js', 'practice.js', 'flashcards.js', 'v2_flashcards.js', 'mock.js', 'mock_scenarios.js',
  'mock_variants.js', 'icon.svg', 'manifest.webmanifest'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request).then(response => {
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
    }
    return response;
  }).catch(() => caches.match(request, {ignoreSearch: true})
    .then(hit => hit || (request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
