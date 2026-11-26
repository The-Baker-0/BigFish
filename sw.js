// Tryb offline: zapisuje pliki aplikacji w pamięci telefonu. Po każdej zmianie plików podnieść wersję.
const V = 'bigfish-v19';
// Dodając nowe pliki dźwięków, dopisz je tutaj (brakujący plik na liście blokuje instalację trybu offline).
const FILES = ['./', 'index.html', 'style.css', 'data.js', 'bot.js', 'game.js', 'store.js', 'ui.js', 'voice.js', 'play.js', 'chaos.js', 'tournament.js',
  'manifest.json', 'icon-192.png', 'icon-512.png', 'sounds/anthem.mp3',
  'sounds/game_on.mp3', 'sounds/game_shot.mp3', 'sounds/game_shot_set.mp3', 'sounds/game_shot_match.mp3'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => { e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))); });
