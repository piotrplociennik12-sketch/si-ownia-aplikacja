// Plik wygenerowany przez tools/build-app.mjs. Nie edytuj go ręcznie.
// Service worker: trzyma komplet plików aplikacji w pamięci telefonu, żeby działała bez sieci.
// Dane właściciela (wizyty, serie) leżą w IndexedDB i ten plik ich nie dotyka.
const WERSJA = "2A.1-cfd88562";
const PAMIEC = 'silownia-' + WERSJA;
const PLIKI = ["./","css/komponenty.css","css/kroje.css","css/powloka.css","css/tokens.css","dane/cwiczenia.json","dane/filmy.json","dane/plan.json","ikony/ikona-180.png","ikony/ikona-192.png","ikony/ikona-512.png","ikony/ikona-maska-512.png","js/baza/kopia.js","js/baza/magazyn.js","js/ekrany/cwiczenia.js","js/ekrany/dzis.js","js/ekrany/instalacja.js","js/ekrany/po.js","js/ekrany/postep.js","js/ekrany/regularnosc.js","js/ekrany/sesja.js","js/ekrany/start.js","js/ekrany/ustawienia.js","js/komponenty/arkusze.js","js/komponenty/ikony.js","js/komponenty/wspolne.js","js/logika/czas.js","js/logika/harmonogram.js","js/logika/korekty.js","js/logika/nazwy.js","js/logika/progresja.js","js/logika/regularnosc.js","js/logika/sesja.js","js/logika/tekst.js","js/logika/zamienniki.js","js/main.js","js/maszyny.js","js/platforma/aktualizacja.js","js/platforma/bledy.js","js/platforma/urzadzenie.js","js/platforma/zdjecie.js","js/stan.js","js/wizyta.js","kroje/barlow-400-latin-ext.woff2","kroje/barlow-400-latin.woff2","kroje/barlow-600-latin-ext.woff2","kroje/barlow-600-latin.woff2","kroje/barlow-condensed-600-latin-ext.woff2","kroje/barlow-condensed-600-latin.woff2","manifest.webmanifest","vendor/lit-html/directive-helpers.js","vendor/lit-html/directive.js","vendor/lit-html/directives/class-map.js","vendor/lit-html/directives/if-defined.js","vendor/lit-html/directives/keyed.js","vendor/lit-html/directives/live.js","vendor/lit-html/directives/repeat.js","vendor/lit-html/directives/style-map.js","vendor/lit-html/directives/unsafe-html.js","vendor/lit-html/directives/unsafe-svg.js","vendor/lit-html/lit-html.js","index.html","wersja.json"];
const ZAKRES = new URL('./', self.location).pathname;

self.addEventListener('install', (e) => {
  // 'reload' omija pamięć podręczną przeglądarki, żeby nowa wersja nie dostała starych plików.
  e.waitUntil(caches.open(PAMIEC).then((c) => c.addAll(PLIKI.map((p) => new Request(p, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('silownia-') && k !== PAMIEC) await caches.delete(k);
    await self.clients.claim();
  })());
});
// Aplikacja prosi o włączenie nowej wersji dopiero po dotknięciu paska „Jest nowa wersja”.
self.addEventListener('message', (e) => { if (e.data === 'aktywuj') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  // Filmy i wszystko spoza aplikacji idzie zwykłą drogą przez sieć.
  if (r.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(ZAKRES)) return;
  e.respondWith((async () => {
    const pamiec = await caches.open(PAMIEC);
    const klucz = r.mode === 'navigate' ? ZAKRES + 'index.html' : u.pathname;
    const zPamieci = await pamiec.match(klucz, { ignoreSearch: true });
    if (zPamieci) return zPamieci;
    try { return await fetch(r); } catch (blad) {
      if (r.mode === 'navigate') { const strona = await pamiec.match(ZAKRES + 'index.html'); if (strona) return strona; }
      return Response.error();
    }
  })());
});
