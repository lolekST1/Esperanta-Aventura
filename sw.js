// Service worker — gra działa w pełni offline po pierwszym otwarciu.
//
// Kod (HTML/JS/CSS) idzie strategią "najpierw sieć": gdy jest internet,
// zawsze bierzemy najświeższą wersję i dokładamy do cache; offline —
// spadamy na to, co jest w cache. Bez tego stara wersja gry potrafiła
// zostać w PWA nawet po wdrożeniu poprawki, dopóki ktoś nie zamknął
// i nie otworzył aplikacji kilka razy (mylące przy debugowaniu na żywo).
const CACHE = "esperanta-aventuro-v32";
const ASSETS = [
  ".",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "js/main.js",
  "js/game.js",
  "js/map.js",
  "js/story.js",
  "js/art.js",
  "js/characters.js",
  "js/paint.js",
  "js/scenes.js",
  "js/mapArt.js",
  "js/catch.js",
  "js/echo.js",
  "js/wardrobe.js",
  "js/garden.js",
  "js/album.js",
  "js/objArt.js",
  "js/audio.js",
  "js/data/content.js",
  "js/data/i18n.js",
  "js/data/zones.js",
  "js/data/zones.pl.js",
  "js/data/zones.en.js",
  "js/data/story.js",
  "js/data/story.pl.js",
  "js/data/story.en.js",
  "js/data/audioManifest.js",
  "assets/icon.svg",
  "assets/fonts/baloo-2-latin-wght-normal.woff2",
  "assets/fonts/baloo-2-latin-ext-wght-normal.woff2",
  "assets/audio/_unlock.mp3",
];

const CODE_PATTERN = /\.(js|css|html)$/;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Nagrania mp3 (assets/audio/*) CELOWO nie są w ASSETS — może ich być
// grubo ponad sto, co rozdęłoby pierwsze pobranie. Trafiają do cache leniwie,
// przy pierwszym realnym odtworzeniu, przez gałąź "else" niżej (ta sama
// strategia co dla innych zasobów niekodowych, np. ikony).
// Klon musi powstać OD RAZU — po oddaniu odpowiedzi stronie jej treść jest
// już zużyta. Fragmentów (206) i błędów nie zapisujemy.
function keep(request, res) {
  if (res.status !== 200) return;
  const copy = res.clone();
  caches.open(CACHE).then((c) => c.put(request, copy));
}

self.addEventListener("fetch", (e) => {
  const isCode = e.request.mode === "navigate" || CODE_PATTERN.test(new URL(e.request.url).pathname);

  if (isCode) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          keep(e.request, res);
          return res;
        })
        .catch(() => caches.match(e.request))
    );
  } else {
    e.respondWith(
      caches.match(e.request).then(
        (cached) =>
          cached ||
          fetch(e.request).then((res) => {
            keep(e.request, res);
            return res;
          })
      )
    );
  }
});
