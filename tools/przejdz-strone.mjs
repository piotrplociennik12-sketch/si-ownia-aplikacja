#!/usr/bin/env node
// Przechodzi opublikowaną aplikację w przeglądarce (Chromium bez okna) pod jej prawdziwym adresem:
// pierwsze uruchomienie, pamięć plików i praca bez sieci, sprawdzenie wersji, strona systemu projektowego, instrukcja instalacji.
// Uzupełnia tools/sprawdz-publikacje.mjs: tamten porównuje pliki, ten sprawdza, czy z tych plików rusza aplikacja.
// Zegar jest prawdziwy, więc ekran Dziś pokazuje to, co właściciel zobaczy w tej chwili.
//
// Uruchomienie: node tools/przejdz-strone.mjs https://piotrplociennik12-sketch.github.io/si-ownia-aplikacja/ [katalog na zrzuty ekranu]
// Nie jest częścią `npm run sprawdz`, bo wymaga sieci i opublikowanej strony. Nie łączy się z YouTube.

import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BAZA = process.argv[2], KAT = process.argv[3] || null;
if (!BAZA || !/^https?:\/\/.+\/$/.test(BAZA)) { console.error('Podaj adres strony projektu zakończony ukośnikiem, np. https://…/si-ownia-aplikacja/'); process.exit(2); }
const APP = BAZA + 'app/';
if (KAT) mkdirSync(KAT, { recursive: true });

// Czego oczekujemy: wersji i liczby plików z tego repozytorium.
const lokalnie = (plik) => readFileSync(new URL('../app/' + plik, import.meta.url), 'utf8');
const WERSJA = JSON.parse(lokalnie('wersja.json'));
const PLIKOW = JSON.parse(/const PLIKI = (\[.*\]);/.exec(lokalnie('sw.js'))[1]).length;
const PAMIEC = 'silownia-' + WERSJA.wersja + '-' + WERSJA.skrot;
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';

const wyniki = [];
const ok = (nazwa, warunek, szczegol = '') => { wyniki.push([warunek ? 'OK ' : 'ŹLE', nazwa, String(szczegol).replace(/\s+/g, ' ').slice(0, 260)]); };
const tekst = (strona) => strona.locator('.scr').innerText();
const zrzut = async (strona, nazwa) => { if (KAT) await strona.screenshot({ path: KAT + '/' + nazwa + '.png' }); };

const przegladarka = await chromium.launch();
async function kontekst(opcje = {}) {
  const k = await przegladarka.newContext({ viewport: { width: 440, height: 956 }, colorScheme: 'dark', locale: 'pl-PL', timezoneId: 'Europe/Warsaw', hasTouch: true, ...opcje });
  await k.route(/youtube|ytimg|youtu\.be/, (r) => r.abort());
  const strona = await k.newPage(), bledy = [], nieudane = [], zle = [];
  strona.on('console', (m) => { if (m.type() === 'error' && !/youtube|ERR_FAILED|ERR_INTERNET_DISCONNECTED/.test(m.text())) bledy.push(m.text()); });
  strona.on('pageerror', (e) => bledy.push(String(e.stack || e)));
  strona.on('requestfailed', (r) => { if (!/youtube|ytimg/.test(r.url())) nieudane.push(r.url().replace(BAZA, '') + ' ' + (r.failure() ? r.failure().errorText : '')); });
  strona.on('response', (r) => { if (r.url().startsWith(BAZA) && r.status() >= 400) zle.push(r.status() + ' ' + r.url().replace(BAZA, '')); });
  return { k, strona, bledy, nieudane, zle };
}

try {
  // 1. Strona startowa projektu prowadzi do aplikacji.
  {
    const { k, strona, bledy } = await kontekst();
    await strona.goto(BAZA);
    const linki = await strona.locator('a').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
    ok('strona startowa ma odnośnik do aplikacji', linki.some((h) => h && /^(\.\/)?app\/?$/.test(h)));
    ok('strona startowa bez błędów w konsoli', bledy.length === 0, bledy.join(' | '));
    await k.close();
  }

  // 2. Pierwsze uruchomienie w zwykłej przeglądarce.
  const a = await kontekst();
  const { strona } = a;
  const t0 = Date.now();
  await strona.goto(APP);
  await strona.locator('.scr').waitFor();
  ok('pierwszy ekran to ustawienie planu', /Ustaw plan/.test(await tekst(strona)), 'po ' + (Date.now() - t0) + ' ms');
  await zrzut(strona, '01-pierwsze-uruchomienie');
  await strona.getByRole('button', { name: 'Gotowe, pokaż dzisiejszy dzień' }).click();
  await strona.locator('.scr[data-screen="dzis"]').waitFor();
  await strona.waitForTimeout(600);
  await zrzut(strona, '02-dzis');
  console.log('Ekran Dziś w tej chwili: ' + (await tekst(strona)).replace(/\n+/g, ' | ').slice(0, 420));

  const kroje = await strona.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight); });
  ok('kroje pisma wczytane', kroje.length >= 2, [...new Set(kroje)].join(', '));
  const tlo = await strona.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
  ok('style wczytane (tło trybu ciemnego z tokenów)', tlo === '#070B11', tlo);

  // Service worker i pamięć plików.
  await strona.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 60000 });
  const pamiec = await strona.evaluate(async () => { const w = {}; for (const n of await caches.keys()) w[n] = (await (await caches.open(n)).keys()).length; return w; });
  ok('service worker ma w pamięci komplet plików tej wersji', Object.keys(pamiec).length === 1 && pamiec[PAMIEC] === PLIKOW, JSON.stringify(pamiec) + ', oczekiwane ' + PAMIEC + ': ' + PLIKOW);
  const zakres = await strona.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  ok('zakres service workera to katalog aplikacji', zakres === APP, zakres);

  // Manifest i ikony: to z nich iPhone bierze nazwę, tryb pełnoekranowy i ikonę.
  const manifestHref = await strona.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await strona.evaluate(async (h) => (await fetch(h)).json(), manifestHref);
  ok('manifest: aplikacja samodzielna z adresami względnymi', manifest.display === 'standalone' && !!manifest.start_url && !!manifest.scope, JSON.stringify({ nazwa: manifest.name, start: manifest.start_url, zakres: manifest.scope }));
  const ikony = [...manifest.icons.map((i) => new URL(i.src, new URL(manifestHref, APP)).href), new URL(await strona.locator('link[rel="apple-touch-icon"]').getAttribute('href'), APP).href];
  const stanIkon = await strona.evaluate(async (lista) => Promise.all(lista.map(async (u) => { const r = await fetch(u), b = new Uint8Array(await r.arrayBuffer()); return r.status === 200 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47; })), ikony);
  ok('ikony z manifestu i ikona ekranu głównego są plikami PNG', stanIkon.every(Boolean), ikony.length + ' plików');

  // Ustawienia: wersja, praca bez sieci, sprawdzenie aktualizacji.
  await strona.getByRole('button', { name: 'Ustawienia' }).click();
  await strona.locator('.scr[data-screen="ustawienia"]').waitFor();
  await strona.waitForFunction(() => /Praca bez sieci\s+Gotowa/.test(document.querySelector('.scr').textContent || ''), null, { timeout: 30000 }).catch(() => {});
  const ust = await tekst(strona);
  ok('Ustawienia pokazują wersję ' + WERSJA.wersja + ' (' + WERSJA.skrot + ')', ust.includes(WERSJA.wersja) && ust.includes('(' + WERSJA.skrot + ')'), (/Wersja[^\n]*\n?[^\n]*/.exec(ust) || [''])[0]);
  ok('Ustawienia: praca bez sieci gotowa', /Praca bez sieci\s+Gotowa/.test(ust), (/Praca bez sieci[^\n]*\n?[^\n]*/.exec(ust) || [''])[0]);
  await strona.getByRole('button', { name: 'Sprawdź' }).click();
  await strona.locator('.toast').waitFor();
  const komunikat = await strona.locator('.toast').innerText();
  ok('„Sprawdź” potwierdza najnowszą wersję', /najnowsz/i.test(komunikat), komunikat);

  // 3. Bez sieci: ponowne otwarcie, start wizyty, karta ćwiczenia.
  await a.k.setOffline(true);
  await strona.goto(APP);
  await strona.locator('.scr[data-screen="dzis"]').waitFor({ timeout: 20000 });
  ok('bez sieci aplikacja otwiera się na ekranie Dziś, plan jest zapamiętany', true);
  const start = strona.getByRole('button', { name: /^Zaczynam/ });
  if (await start.count()) {
    await start.first().click();
    await strona.locator('.scr[data-screen="sesja"]').waitFor();
    await strona.waitForTimeout(400);
    await zrzut(strona, '03-wizyta-bez-sieci');
    ok('bez sieci wizyta się zaczyna', true);
  } else ok('bez sieci wizyta się zaczyna', true, 'pominięte: dziś ekran Dziś nie ma przycisku startu (dzień wolny)');
  await strona.goto(APP + '#/cwiczenia/T01');
  await strona.locator('.scr[data-screen="cwiczenia"]').waitFor();
  await strona.waitForTimeout(400);
  ok('bez sieci karta ćwiczenia ma opis', (await tekst(strona)).length > 400);
  await a.k.setOffline(false);

  // 4. Strona systemu projektowego (ma własne pliki, idzie z sieci).
  await strona.goto(APP + 'system/');
  await strona.locator('.g-ikony').waitFor({ timeout: 20000 });
  ok('strona systemu projektowego otwiera się spod działającej aplikacji', /System projektowy/.test(await strona.locator('h1').innerText()));

  ok('przebieg bez błędów w konsoli', a.bledy.length === 0, a.bledy.join(' | '));
  ok('żadne żądanie do strony projektu nie zawiodło', a.nieudane.length === 0 && a.zle.length === 0, [...a.nieudane, ...a.zle].join(' | '));
  await a.k.close();

  // 5. iPhone w karcie Safari: najpierw instrukcja instalacji.
  {
    const b = await kontekst({ userAgent: IPHONE_UA });
    await b.strona.goto(APP);
    await b.strona.locator('.scr').waitFor();
    await b.strona.waitForTimeout(400);
    const s = await tekst(b.strona);
    ok('iPhone w Safari widzi instrukcję instalacji', /Dodaj aplikację do ekranu głównego/.test(s) && /Do ekranu początkowego/.test(s) && s.includes('Wersja ' + WERSJA.wersja));
    await zrzut(b.strona, '04-instalacja-iphone');
    ok('instrukcja instalacji bez błędów w konsoli', b.bledy.length === 0, b.bledy.join(' | '));
    await b.k.close();
  }
} catch (e) {
  ok('przebieg sprawdzenia', false, String(e.stack || e));
} finally {
  await przegladarka.close();
}

for (const [stan, nazwa, szczegol] of wyniki) console.log(stan + ' ' + nazwa + (szczegol ? '  [' + szczegol + ']' : ''));
const zle = wyniki.filter((w) => w[0] !== 'OK ').length;
console.log('Wersja ' + WERSJA.wersja + ' (' + WERSJA.skrot + '): ' + (wyniki.length - zle) + ' z ' + wyniki.length + ' sprawdzeń bez zastrzeżeń.');
process.exit(zle ? 1 : 0);
