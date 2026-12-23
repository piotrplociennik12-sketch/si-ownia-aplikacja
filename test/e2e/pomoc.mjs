// Pomocniki testów w przeglądarce (Playwright, Chromium bez okna).
// Każdy test dostaje osobny kontekst przeglądarki, czyli czystą „instalację” z własną bazą danych,
// i zegar ustawiony na konkretną chwilę, żeby dało się sprawdzić konkretny dzień planu i przerwy między seriami.
import { createRequire } from 'node:module';
import { uruchomSerwer } from '../../tools/serwer.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

let serwer = null, przegladarka = null;
export async function srodowisko() {
  if (!serwer) { serwer = await uruchomSerwer({ prefiks: 'si-ownia-aplikacja' }); przegladarka = await chromium.launch(); }
  return { serwer, przegladarka };
}
export async function zamknijSrodowisko() {
  if (przegladarka) await przegladarka.close();
  if (serwer) await serwer.zamknij();
  serwer = null; przegladarka = null;
}

export const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';

/** Otwiera aplikację. `czas` to chwila w czasie warszawskim, np. '2026-12-21T21:15:00+01:00' (poniedziałek tygodnia 1, wieczór). */
export async function otworz({ czas = '2026-12-21T21:15:00+01:00', motyw = 'dark', szer = 440, wys = 956, skonfiguruj = true, wariant = 'codzienny', userAgent, skala = 1, podmien = null } = {}) {
  const { serwer: s, przegladarka: p } = await srodowisko();
  const kontekst = await p.newContext({
    viewport: { width: szer, height: wys }, deviceScaleFactor: skala, colorScheme: motyw, locale: 'pl-PL', timezoneId: 'Europe/Warsaw', hasTouch: true,
    acceptDownloads: true, ...(userAgent ? { userAgent } : {}),
    // Podmiana pliku aplikacji działa tylko bez service workera (jego żądań przeglądarka testowa nie przechwytuje).
    ...(podmien ? { serviceWorkers: 'block' } : {}),
  });
  // `podmien`: { 'js/logika/regularnosc.js': (zrodlo) => zmienione źródło }. Służy do wstrzyknięcia awarii w jednym module,
  // żeby sprawdzić, że błąd w nim nie odcina reszty aplikacji.
  for (const [sciezka, zmiana] of Object.entries(podmien || {})) {
    await kontekst.route('**/app/' + sciezka, async (trasa) => {
      const odp = await trasa.fetch(), zrodlo = await odp.text(), nowe = zmiana(zrodlo);
      if (nowe === zrodlo) throw new Error('podmiana niczego nie zmieniła w ' + sciezka);
      await trasa.fulfill({ response: odp, body: nowe });
    });
  }
  // Testy nie łączą się z YouTube: wystarczy sprawdzić, że ramka filmu dostała właściwy adres.
  await kontekst.route(/youtube|ytimg|youtu\.be/, (r) => r.abort());
  const strona = await kontekst.newPage(), bledy = [];
  strona.on('console', (m) => { if (m.type() === 'error' && !/youtube|ERR_FAILED|ERR_INTERNET_DISCONNECTED/.test(m.text())) bledy.push(m.text()); });
  strona.on('pageerror', (e) => bledy.push(String(e.stack || e)));
  await strona.clock.install({ time: new Date(czas) });
  await strona.goto(s.adres + 'app/');
  await strona.locator('.scr').waitFor();
  if (skonfiguruj) {
    if (wariant === 'podstawowy') await strona.getByRole('button', { name: /^Podstawowy/ }).click();
    await strona.getByRole('button', { name: 'Gotowe, pokaż dzisiejszy dzień' }).click();
    await strona.locator('.scr[data-screen="dzis"]').waitFor();
  }
  return { strona, kontekst, bledy, adres: s.adres + 'app/' };
}

/** Czeka, aż aplikacja pokaże ekran o podanej nazwie (dzis, sesja, po, regularnosc, postep, cwiczenia, ustawienia). */
export async function naEkran(strona, nazwa) { await strona.locator('.scr[data-screen="' + nazwa + '"]').waitFor(); }
/** Dotyka karty w dolnym pasku i czeka na jej ekran. */
export async function karta(strona, etykieta) {
  const ekran = { 'Dziś': 'dzis', 'Regularność': 'regularnosc', 'Postęp': 'postep', 'Ćwiczenia': 'cwiczenia' }[etykieta];
  await strona.getByRole('link', { name: etykieta, exact: true }).click();
  await naEkran(strona, ekran);
}
/** Przestawia zegar na podaną chwilę i daje aplikacji czas na odświeżenie ekranu. */
export async function ustawCzas(strona, czas) {
  await strona.clock.setSystemTime(new Date(czas));
  await strona.clock.runFor(1200);
  await strona.waitForTimeout(60);
}
/** Gdy po przestawieniu zegara o kilka dni aplikacja pokazuje ekran powrotu (co najmniej dwa opuszczone dni z rzędu),
 *  test, który sprawdza coś innego, przechodzi przez niego tak jak właściciel: jednym przyciskiem. Przed planową godziną
 *  startu przycisk prowadzi na ekran Dziś. Zwraca true, jeśli ekran powrotu był. */
export async function przezPowrot(strona) {
  if (!(await strona.locator('.scr[data-screen="powrot"]').count())) return false;
  await strona.locator('.view-powrot .btn-primary').click();
  await strona.locator('.scr[data-screen="dzis"]').waitFor();
  return true;
}
/** Przesuwa zegar o podaną liczbę sekund (zegar przerwy liczy się z czasu, nie z tyknięć). */
export async function minelo(strona, sekundy) {
  await strona.clock.fastForward(sekundy * 1000);
  await strona.clock.runFor(1200);
  await strona.waitForTimeout(60);
}

/** Pomija przerwę. Aplikacja ignoruje dotknięcia przycisków przerwy przez pierwsze 0,65 s (ochrona przed drugim
 *  stuknięciem w „Zrobione”) i tak samo „Zrobione” tuż po pominięciu, więc test odczekuje sekundę tak, jak zrobiłby to człowiek. */
export async function pomin(strona) {
  await minelo(strona, 1);
  await strona.getByRole('button', { name: 'Pomiń' }).click();
  await minelo(strona, 1);                // po pominięciu „Zrobione” też jest przez chwilę nieczynne
}
/** Wpisuje ciężar własną klawiaturą arkusza, np. '37,5'. */
export async function wpiszCiezar(strona, tekst) {
  for (const z of tekst) await strona.locator('.klaw button', { hasText: new RegExp('^' + (z === ',' ? ',' : z) + '$') }).click();
}
/** Jedno dotknięcie „Zrobione”; gdy aplikacja prosi o ciężar (pierwszy raz na maszynie), wpisuje go i zapisuje serię. */
export async function zrobione(strona, ciezar = '40') {
  await strona.locator('.setbtn').click();
  if (await strona.locator('.sheet[data-typ="korekta"]').count()) {
    await wpiszCiezar(strona, ciezar);
    await strona.getByRole('button', { name: 'Zapisz serię' }).click();
  }
}
/** Dokańcza wizytę od bieżącego miejsca: zapisuje wszystkie serie, pomijając przerwy. Zatrzymuje się na przycisku „Zakończ wizytę”. */
export async function dokonczSerie(strona, { ciezar = '40', rir = null } = {}) {
  for (let i = 0; i < 200; i++) {
    if (await strona.getByRole('button', { name: 'Zakończ wizytę', exact: true }).count()) return;
    const dalej = strona.getByRole('button', { name: /^Dalej: / });
    if (await dalej.count()) { await dalej.click(); continue; }
    if (await strona.getByRole('button', { name: 'Pomiń' }).count()) {
      if (rir && await strona.locator('.rir-opts button').count()) await strona.locator('.rir-opts button').nth(rir - 1).click();
      await pomin(strona); continue;
    }
    await zrobione(strona, ciezar);
  }
  throw new Error('Wizyta nie doszła do końca w 200 krokach');
}
/** Cała wizyta: start, bieżnia (albo walking pad), wszystkie serie, zakończenie. */
export async function calaWizyta(strona, opcje = {}) {
  await strona.getByRole('button', { name: /^Zaczynam/ }).click();
  await strona.locator('.scr[data-screen="sesja"]').waitFor();
  const bieznia = strona.getByRole('button', { name: /zrobion[ay]$/ }).filter({ hasText: /Bieżnia|Walking pad/ });
  if (await bieznia.count()) {
    await minelo(strona, 11 * 60); await bieznia.click();
    await strona.locator('.scr[data-screen="po"], .sess-head .prog-bars').first().waitFor();
  }
  if (await strona.locator('.scr[data-screen="po"]').count()) return;
  await dokonczSerie(strona, opcje);
  await strona.getByRole('button', { name: 'Zakończ wizytę', exact: true }).click();
  await strona.locator('.scr[data-screen="po"]').waitFor();
}

/** Wpisuje rekordy prosto do bazy aplikacji i otwiera ją ponownie: { ustawienia: { klucz: wartość }, wizyty: [...], serie: [...] }.
 *  Służy do ustawienia sytuacji, do której na ekranie dochodzi się tygodniami (np. trzecia sesja kolejki planu 5–16). */
export async function wpiszDoBazy(strona, rekordy) {
  await strona.evaluate((r) => new Promise((ok, zle) => {
    const q = indexedDB.open('silownia');
    q.onerror = () => zle(q.error);
    q.onsuccess = () => {
      const db = q.result, nazwy = Object.keys(r), t = db.transaction(nazwy, 'readwrite');
      for (const n of nazwy) {
        const lista = n === 'ustawienia' ? Object.entries(r[n]).map(([klucz, wartosc]) => ({ klucz, wartosc })) : r[n];
        for (const x of lista) t.objectStore(n).put(x);
      }
      t.oncomplete = () => { db.close(); ok(null); };
      t.onerror = () => zle(t.error);
    };
  }), rekordy);
  await strona.reload();
  await strona.locator('.scr').waitFor();
}
/** Skończona wizyta do wpisania prosto do bazy (bez serii): tyle pól, ile potrzebują kolejka, siatka i lista wizyt. */
export function gotowaWizyta(dzien, pola = {}) {
  const start = new Date(dzien + 'T22:10:00+01:00').getTime();
  return { id: 'test-' + dzien + '-' + (pola.sesja || ''), dzien, nazwa: 'Sesja A', rodzaj: 'ciezka', kolejka: 0, stan: 'pelna', tryb: 'pelna', korekta: 'brak', zReguly: false, naZadanie: false,
    start, koniec: start + 60 * 60000, rozgrzewka: null, schlodzenie: null, pozycje: [], kolej: [], zr: 17, ws: 17,
    roboczy: { faza: 'koniec', i: 0, edycja: {}, przerwa: null, ost: null, blysk: false }, ...pola };
}

/** Zawartość bazy danych aplikacji (IndexedDB), czytana tak, jak zrobiłby to eksport. */
export function zBazy(strona) {
  return strona.evaluate(() => new Promise((ok, zle) => {
    const r = indexedDB.open('silownia');
    r.onerror = () => zle(r.error);
    r.onsuccess = () => {
      const db = r.result, wynik = {}, nazwy = [...db.objectStoreNames].filter((n) => n !== 'zdjecia'), t = db.transaction(nazwy, 'readonly');
      nazwy.forEach((n) => { const q = t.objectStore(n).getAll(); q.onsuccess = () => { wynik[n] = q.result; }; });
      t.oncomplete = () => { db.close(); ok(wynik); };
    };
  }));
}
/** Elementy dotykowe mniejsze niż 44 × 44 px oraz to, czy ekran przewija się w poziomie. */
export function uklad(strona) {
  return strona.evaluate(() => {
    const scr = document.querySelector('.sheet') || document.querySelector('.scr');
    const male = [...document.querySelectorAll('.app button, .app a, .app label.btn, .app input:not(.hapi):not(.plik), .app textarea')].filter((el) => {
      if (el.closest('[inert]') || el.disabled) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && (r.width < 43.5 || r.height < 43.5);
    }).map((el) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40) + ' ' + Math.round(el.getBoundingClientRect().width) + '×' + Math.round(el.getBoundingClientRect().height));
    const zaSzerokie = [...document.querySelectorAll('.app [data-fit]')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent);
    return { male, zaSzerokie, przewijaniePoziome: scr.scrollWidth > scr.clientWidth + 1 };
  });
}
