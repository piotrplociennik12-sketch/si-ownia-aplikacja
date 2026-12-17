#!/usr/bin/env node
// Składa dwie kopie do podglądu w aplikacji Claude (artefakty): samą aplikację i stronę systemu projektowego.
// Podgląd nie zastępuje aplikacji z ikony: w ramce artefaktu nie działają osadzony film, aparat, pobieranie plików
// ani praca bez sieci, a dane mogą zniknąć. Aplikacja wie, że jest podglądem, po znaczniku window.__PODGLAD.
//
// Uruchomienie: node tools/build-app.mjs && node tools/build-podglad.mjs <katalog wyjściowy>
// Wynik: <katalog>/aplikacja i <katalog>/system oraz obok nich pliki *.lista.json z wykazem plików do publikacji.

import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..'), APP = join(REPO, 'app');
const cel = process.argv[2];
if (!cel) { console.error('Podaj katalog wyjściowy.'); process.exit(1); }

const POMIJANE = [/^sw\.js$/, /^system\//, /\.md$/i, /\.d\.ts$/, /(^|\/)LICENSE$/, /(^|\/)\./, /^manifest\.webmanifest$/];
function pliki(katalog, baza = katalog) {
  return readdirSync(katalog).flatMap((n) => { const p = join(katalog, n); return statSync(p).isDirectory() ? pliki(p, baza) : [relative(baza, p).split(sep).join('/')]; });
}
/** Wykaz plików do publikacji leży obok katalogu, nie w nim, żeby sam nie trafił do artefaktu. */
function zapiszListe(katalog) {
  const lista = pliki(katalog).sort();
  writeFileSync(katalog + '.lista.json', JSON.stringify(lista.map((p) => ({ as: p, path: join(katalog, p) })), null, 1));
  return lista.length;
}
const OPIS_APLIKACJI = 'Podgląd aplikacji treningowej na telefon. Ekran Dziś pokazuje zaplanowaną wizytę na siłowni, a po jej rozpoczęciu aplikacja prowadzi przez ćwiczenia, zapisuje serie i odlicza przerwy. Ciemny albo jasny wygląd z bordowym akcentem, cztery karty na dole: Dziś, Regularność, Postęp, Ćwiczenia. Dziennik treningowy, tracker siłowni.';
const OPIS_SYSTEMU = 'System projektowy aplikacji treningowej: galeria kolorów z wartościami kontrastu, krojów pisma, przycisków, kontrolek zapisu serii, pierścienia przerwy, kratek dni i ikon. Strona do przeglądania, w wyglądzie ciemnym albo jasnym, z bordowym akcentem. Design system, style guide, biblioteka komponentów.';
const meta = (opis) => `<meta name="claude:search" content="${opis}">`;

// ---------- aplikacja ----------
const a = join(cel, 'aplikacja');
rmSync(a, { recursive: true, force: true }); mkdirSync(a, { recursive: true });
for (const p of pliki(APP).filter((x) => !POMIJANE.some((r) => r.test(x)))) { mkdirSync(dirname(join(a, p)), { recursive: true }); cpSync(join(APP, p), join(a, p)); }
let strona = readFileSync(join(APP, 'index.html'), 'utf8');
const przed = strona;
strona = strona
  .replace(/<title>[^<]*<\/title>/, (t) => '<title>Siłownia: podgląd aplikacji</title>\n' + meta(OPIS_APLIKACJI))
  .replace(/<!-- Skrypty i style tylko z tej strony\.[^\n]*\n<meta http-equiv="Content-Security-Policy"[^\n]*\n/, '')   // ramka artefaktu ma własną politykę treści
  .replace(/<link rel="manifest"[^\n]*\n/, '')
  .replace('<script type="module" src="js/main.js"></script>', '<script>window.__PODGLAD = true;</script>\n<script type="module" src="js/main.js"></script>');
if (strona === przed || /Content-Security-Policy/.test(strona) || !/__PODGLAD/.test(strona) || !/claude:search/.test(strona)) { console.error('Nie udało się przerobić index.html na wersję podglądu.'); process.exit(1); }
writeFileSync(join(a, 'index.html'), strona.replace(/^<!doctype html>/i, '<!DOCTYPE html>'));

// ---------- system projektowy ----------
const s = join(cel, 'system');
rmSync(s, { recursive: true, force: true }); mkdirSync(s, { recursive: true });
for (const k of ['css', 'kroje', 'vendor']) cpSync(join(APP, k), join(s, k), { recursive: true, filter: (zr) => !/\.d\.ts$|\.md$|LICENSE$|powloka\.css$/.test(zr) });
mkdirSync(join(s, 'js/komponenty'), { recursive: true });
cpSync(join(APP, 'js/komponenty/ikony.js'), join(s, 'js/komponenty/ikony.js'));
let galeria = readFileSync(join(APP, 'system/index.html'), 'utf8')
  .replace(/<title>[^<]*<\/title>/, (t) => t + '\n' + meta(OPIS_SYSTEMU))
  .replaceAll('href="../css/', 'href="css/').replace(/<link rel="icon"[^\n]*\n/, '');
let skrypt = readFileSync(join(APP, 'system/galeria.js'), 'utf8')
  .replace("from '../vendor/lit-html/lit-html.js'", "from './vendor/lit-html/lit-html.js'").replace("from '../js/komponenty/ikony.js'", "from './js/komponenty/ikony.js'")
  .replace('<a class="chip" href="../">${ikona(\'left\', 18)}Aplikacja</a>', '');      // w podglądzie nie ma dokąd wracać
if (/\.\.\//.test(galeria) || /from '\.\.\//.test(skrypt) || /href="\.\.\/"/.test(skrypt)) { console.error('W kopii systemu projektowego zostały ścieżki do katalogu wyżej.'); process.exit(1); }
writeFileSync(join(s, 'index.html'), galeria.replace(/^<!doctype html>/i, '<!DOCTYPE html>')); writeFileSync(join(s, 'galeria.js'), skrypt);

console.log('Podgląd aplikacji: ' + zapiszListe(a) + ' plików w ' + a);
console.log('Podgląd systemu projektowego: ' + zapiszListe(s) + ' plików w ' + s);
