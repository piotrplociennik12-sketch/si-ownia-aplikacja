#!/usr/bin/env node
// Przygotowuje aplikację (app/) do publikacji. Kod aplikacji nie wymaga kompilacji; ten skrypt robi trzy rzeczy:
//   1. kopiuje dane planu z data/ do app/dane/ (lista filmów bez pól potrzebnych tylko przy weryfikacji),
//   2. liczy skrót wszystkich plików aplikacji i zapisuje app/wersja.json,
//   3. generuje app/sw.js: service worker z listą plików do pracy bez sieci.
// Wynik jest powtarzalny: te same pliki dają ten sam skrót, więc niezmieniona aplikacja nie udaje nowej wersji.
//
// Uruchomienie: node tools/build-app.mjs            (buduje)
//               node tools/build-app.mjs --sprawdz  (kończy się błędem, gdy zapisany wynik jest nieaktualny)

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Etykieta wersji dla ludzi: punkt kontrolny i numer wydania. Zmieniaj przy publikacji; skrót plików liczy się sam. */
const WERSJA = '2A.1';

// SILOWNIA_APP pozwala zbudować kopię aplikacji w innym katalogu (test aktualizacji buduje w ten sposób „nową wersję”).
const REPO = join(dirname(fileURLToPath(import.meta.url)), '..'), APP = process.env.SILOWNIA_APP || join(REPO, 'app');
const SPRAWDZ = process.argv.includes('--sprawdz');
let nieaktualne = [];

function zapisz(sciezka, tresc) {
  const jest = existsSync(sciezka) ? readFileSync(sciezka, 'utf8') : null;
  if (jest === tresc) return;
  if (SPRAWDZ) { nieaktualne.push(relative(REPO, sciezka)); return; }
  mkdirSync(dirname(sciezka), { recursive: true });
  writeFileSync(sciezka, tresc);
}

// 1. dane planu
const json = (p) => JSON.parse(readFileSync(join(REPO, p), 'utf8'));
zapisz(join(APP, 'dane/plan.json'), JSON.stringify(json('data/plan.json')));
zapisz(join(APP, 'dane/cwiczenia.json'), JSON.stringify(json('data/cwiczenia.json')));
const filmy = Object.fromEntries(Object.entries(json('data/filmy.json')).map(([k, f]) => [k, { videoId: f.videoId, start: f.start || 0, title: f.title, kanal: f.kanal }]));
zapisz(join(APP, 'dane/filmy.json'), JSON.stringify(filmy));

// 2. lista plików aplikacji
const POMIJANE = [/^sw\.js$/, /^wersja\.json$/, /^system\//, /\.md$/i, /\.d\.ts$/, /(^|\/)LICENSE$/, /(^|\/)\./];
function pliki(katalog) {
  return readdirSync(katalog).flatMap((n) => {
    const p = join(katalog, n);
    return statSync(p).isDirectory() ? pliki(p) : [relative(APP, p).split(sep).join('/')];
  });
}
// Przy sprawdzaniu pliki danych mogą być nieaktualne, ale istnieją; lista jest więc taka sama jak po budowie.
const lista = pliki(APP).filter((p) => !POMIJANE.some((r) => r.test(p))).sort();
const skrotPlikow = createHash('sha256');
for (const p of lista) { skrotPlikow.update(p + '\0'); skrotPlikow.update(readFileSync(join(APP, p))); skrotPlikow.update('\0'); }
const skrot = skrotPlikow.digest('hex').slice(0, 8);
zapisz(join(APP, 'wersja.json'), JSON.stringify({ wersja: WERSJA, skrot }) + '\n');

// 3. service worker
const doPamieci = ['./', ...lista.filter((p) => p !== 'index.html'), 'index.html', 'wersja.json'];
const sw = `// Plik wygenerowany przez tools/build-app.mjs. Nie edytuj go ręcznie.
// Service worker: trzyma komplet plików aplikacji w pamięci telefonu, żeby działała bez sieci.
// Dane właściciela (wizyty, serie) leżą w IndexedDB i ten plik ich nie dotyka.
const WERSJA = ${JSON.stringify(WERSJA + '-' + skrot)};
const PAMIEC = 'silownia-' + WERSJA;
const PLIKI = ${JSON.stringify(doPamieci)};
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
`;
zapisz(join(APP, 'sw.js'), sw);

if (SPRAWDZ) {
  if (nieaktualne.length) { console.error('Nieaktualne pliki (uruchom: node tools/build-app.mjs): ' + nieaktualne.join(', ')); process.exit(1); }
  console.log('Aplikacja jest zbudowana: wersja ' + WERSJA + ' (' + skrot + '), plików do pracy bez sieci: ' + doPamieci.length);
} else {
  console.log('Zbudowano aplikację: wersja ' + WERSJA + ' (' + skrot + '), plików do pracy bez sieci: ' + doPamieci.length);
}
