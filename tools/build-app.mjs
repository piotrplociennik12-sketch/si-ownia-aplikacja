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
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Etykieta wersji dla ludzi: punkt kontrolny i numer wydania. Zmieniaj przy publikacji; skrót plików liczy się sam. */
const WERSJA = '2C.2';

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
// Wersje domowe sesji (data/plan-dom.json, z dokumentu autora planu) idą do aplikacji jako klucz `dom` planu 1–4.
zapisz(join(APP, 'dane/plan.json'), JSON.stringify({ ...json('data/plan.json'), dom: json('data/plan-dom.json') }));
zapisz(join(APP, 'dane/cwiczenia.json'), JSON.stringify(json('data/cwiczenia.json')));
// Plan na tygodnie 5–16 jest osobnym plikiem: aplikacja używa go od dnia, który właściciel ustawi jako start tygodnia 5.
zapisz(join(APP, 'dane/plan-5-16.json'), JSON.stringify(json('data/plan-5-16.json')));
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

// 3. service worker
// Każdy plik ma na liście swój skrót (SHA-256). Instalacja sprawdza go po pobraniu, więc telefon nigdy nie zapisze mieszanki
// starych i nowych plików (serwer strony przez kilka minut po publikacji potrafi podawać jedne i drugie): albo ma komplet
// tej wersji, albo zostaje przy poprzedniej i próbuje ponownie przy następnym sprawdzeniu.
const skrotPliku = (tresc) => createHash('sha256').update(tresc).digest('hex');
const trescWersji = JSON.stringify({ wersja: WERSJA, skrot }) + '\n';
const doPamieci = [...lista.map((p) => [p, skrotPliku(readFileSync(join(APP, p)))]), ['wersja.json', skrotPliku(trescWersji)]];
zapisz(join(APP, 'wersja.json'), trescWersji);
const sw = `// Plik wygenerowany przez tools/build-app.mjs. Nie edytuj go ręcznie.
// Service worker: trzyma komplet plików aplikacji w pamięci telefonu, żeby działała bez sieci.
// Dane właściciela (wizyty, serie) leżą w IndexedDB i ten plik ich nie dotyka.
const WERSJA = ${JSON.stringify(WERSJA + '-' + skrot)};
const PAMIEC = 'silownia-' + WERSJA;
// [ścieżka, skrót SHA-256 zawartości]
const PLIKI = ${JSON.stringify(doPamieci)};
const ZAKRES = new URL('./', self.location).pathname;

async function pobierz(pamiec, sciezka, skrot) {
  // 'reload' omija pamięć podręczną przeglądarki, żeby nowa wersja nie dostała starych plików.
  const odpowiedz = await fetch(new Request(sciezka, { cache: 'reload' }));
  if (!odpowiedz.ok) throw new Error('Brak pliku ' + sciezka + ' (' + odpowiedz.status + ')');
  const bajty = await odpowiedz.clone().arrayBuffer();
  const mam = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bajty)), (b) => b.toString(16).padStart(2, '0')).join('');
  if (mam !== skrot) throw new Error('Plik ' + sciezka + ' nie należy do wersji ' + WERSJA);
  await pamiec.put(new URL(sciezka, self.location).href, odpowiedz);
}
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const pamiec = await caches.open(PAMIEC);
    try { await Promise.all(PLIKI.map(([sciezka, skrot]) => pobierz(pamiec, sciezka, skrot))); }
    catch (blad) { await caches.delete(PAMIEC); throw blad; }     // niepełna pamięć nie może zostać: instalacja ponowi się później
  })());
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
  // Stroną aplikacji jest tylko jej adres główny. Inne strony w tym katalogu (np. system/) mają własne pliki i idą z sieci.
  const stronaAplikacji = r.mode === 'navigate' && (u.pathname === ZAKRES || u.pathname === ZAKRES + 'index.html');
  e.respondWith((async () => {
    const pamiec = await caches.open(PAMIEC);
    const zPamieci = await pamiec.match(stronaAplikacji ? ZAKRES + 'index.html' : u.pathname, { ignoreSearch: true });
    if (zPamieci) return zPamieci;
    try { return await fetch(r); } catch (blad) { return Response.error(); }
  })());
});
`;
zapisz(join(APP, 'sw.js'), sw);

// 4. pliki z listy muszą być w repozytorium: plik, którego nie ma na serwerze, zatrzymałby instalację na każdym telefonie
let poza = [];
if (SPRAWDZ && !process.env.SILOWNIA_APP && existsSync(join(REPO, '.git'))) {
  const sledzone = new Set(execFileSync('git', ['ls-files', 'app'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter(Boolean).map((p) => p.replace(/^app\//, '')));
  poza = doPamieci.map(([p]) => p).filter((p) => !sledzone.has(p));
}

if (SPRAWDZ) {
  if (nieaktualne.length) console.error('Nieaktualne pliki (uruchom: node tools/build-app.mjs): ' + nieaktualne.join(', '));
  if (poza.length) console.error('Pliki z listy pracy bez sieci, których nie ma w repozytorium (git add): ' + poza.join(', '));
  if (nieaktualne.length || poza.length) process.exit(1);
  console.log('Aplikacja jest zbudowana: wersja ' + WERSJA + ' (' + skrot + '), plików do pracy bez sieci: ' + doPamieci.length);
} else {
  console.log('Zbudowano aplikację: wersja ' + WERSJA + ' (' + skrot + '), plików do pracy bez sieci: ' + doPamieci.length);
}
