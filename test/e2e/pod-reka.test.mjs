// Plik „Pod ręką” (tools/build-pod-reka.mjs): strona składa się z treści bez błędów, zaznaczone odpowiedzi trafiają
// do tekstu do skopiowania, zostają po ponownym otwarciu i mieszczą się na ekranie telefonu.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { uruchomSerwer } from '../../tools/serwer.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const REPO = new URL('../../', import.meta.url).pathname;
const kat = mkdtempSync(join(tmpdir(), 'pod-reka-'));
let serwer = null, przegladarka = null;
after(async () => { if (przegladarka) await przegladarka.close(); if (serwer) await serwer.zamknij(); rmSync(kat, { recursive: true, force: true }); });

test('plik „Pod ręką”: odpowiedzi składają się w tekst do skopiowania i zostają po ponownym otwarciu', async () => {
  const wynik = execFileSync('node', [join(REPO, 'tools/build-pod-reka.mjs'), kat], { encoding: 'utf8' });
  assert.match(wynik, /pozycji do odpowiedzi/);
  const html = readFileSync(join(kat, 'index.html'), 'utf8');
  // Strona jest samowystarczalna: żadnych plików z zewnątrz (odnośniki do kliknięcia są dozwolone, a zrzuty ekranu
  // są wpisane w stronę w całości).
  assert.doesNotMatch(html, /<link\b|<script[^>]+src=|url\(\s*["']?https?:|<img\b(?![^>]*\bsrc="data:image\/jpeg;base64,)|<iframe\b/);
  assert.equal((html.match(/<img\b/g) || []).length, 4, 'cztery zrzuty ekranu');
  assert.match(html, /<meta name="claude:search" content="[^"]{40,600}">/);

  serwer = await uruchomSerwer({ katalog: kat });
  przegladarka = await chromium.launch();
  const kontekst = await przegladarka.newContext({ viewport: { width: 390, height: 844 }, locale: 'pl-PL', hasTouch: true, colorScheme: 'light' });
  await kontekst.grantPermissions(['clipboard-read', 'clipboard-write']);
  const strona = await kontekst.newPage(), bledy = [];
  strona.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text()); });
  strona.on('pageerror', (e) => bledy.push(String(e.stack || e)));
  await strona.goto(serwer.adres + 'index.html');

  const odpowiedz = () => strona.locator('#gotowa-odpowiedz').inputValue();
  const ile = () => strona.locator('.pasek [data-ile]').innerText();
  assert.equal(await strona.locator('h1').innerText(), 'Pod ręką');
  // Wydanie 2 z 22.12.2026: 10 decyzji (8 poprawek po zbudowaniu i 2 starsze) oraz 2 wymagane informacje z telefonu.
  assert.equal(await ile(), '0 z 12');
  assert.match(await odpowiedz(), /^Odpowiedź do pliku „Pod ręką”, wydanie \d\d\.\d\d\.\d{4} \(\d\)\nBez odpowiedzi: D1, D2, D3, D4, D5, D6, D7, D8, D9, D10, I1, I2$/);

  // Jedna odpowiedź ręcznie, reszta decyzji przyciskiem rekomendacji; ręczny wybór zostaje.
  await strona.locator('label.opcja', { has: strona.locator('#z5-zakres-w-domu-B') }).click();
  assert.match(await odpowiedz(), /D2 \(zakres powtórzeń w domu\): B/);
  await strona.getByRole('button', { name: 'Zaznacz rekomendacje' }).click();
  const poRek = await odpowiedz();
  assert.match(poRek, /D1 \(ocena poranna w planie 5–16\): A\nD2 \(zakres powtórzeń w domu\): B\nD3 \(sesja C w domu\): A\nD4 \(przerwa w superserii\): A\nD5 \(dead bug w wizycie L w domu\): A\nD6 \(dzień po przesuniętej sesji rdzenia\): A\nD7 \(zamiana wariantu ćwiczenia\): A\nD8 \(warianty w sesji C\): A\nD9 \(koniec wizyty przy późniejszym wyjściu\): A\nD10 \(gałąź główna\): A/);
  assert.equal(await ile(), '10 z 12');

  await strona.locator('#wersja-ios-pole').fill('26.2');
  assert.match(await odpowiedz(), /I1 \(wersja iOS\): 26\.2/);
  assert.match(await odpowiedz(), /Bez odpowiedzi: I2$/);
  // Pola nieobowiązkowe (filmy, poprawki własnymi słowami) nie są na liście braków, ale wpisane trafiają do odpowiedzi.
  await strona.locator('#uwagi-pole').fill('Z12: w seriach przed ostatnią RIR 2');
  assert.match(await odpowiedz(), /I4 \(poprawki\): Z12: w seriach przed ostatnią RIR 2/);

  // Raport z telefonu: dwa punkty ręcznie, reszta jednym przyciskiem.
  await strona.locator('details.zwin:has([data-poz]) > summary').click();
  await strona.locator('label', { has: strona.locator('#odbior-inny-plan-ok') }).click();
  await strona.locator('label', { has: strona.locator('#odbior-ustawienia-516-zle') }).click();
  assert.match(await odpowiedz(), /Raport z telefonu: działa 1; nie działa 3; bez odpowiedzi 2, 4–20/);
  await strona.getByRole('button', { name: 'Zaznacz „działa” w pozostałych' }).click();
  assert.match(await odpowiedz(), /Raport z telefonu: działa 1–2, 4–20; nie działa 3\n/);
  assert.equal(await strona.locator('summary [data-ile-spr]').innerText(), '20 z 20');

  // Kopiowanie z paska na dole.
  await strona.locator('.pasek').getByRole('button', { name: 'Kopiuj odpowiedź' }).click();
  await strona.locator('[data-stan-kopii]', { hasText: 'Skopiowano' }).waitFor();
  assert.equal(await strona.evaluate(() => navigator.clipboard.readText()), await odpowiedz());

  // Po ponownym otwarciu zaznaczenia zostają (pamięć przeglądarki).
  const przed = await odpowiedz();
  await strona.reload();
  assert.equal(await odpowiedz(), przed);
  assert.equal(await strona.locator('#z5-zakres-w-domu-B').isChecked(), true);

  // Układ na telefonie: bez przewijania w poziomie, cele dotyku co najmniej 44 px.
  const uklad = await strona.evaluate(() => {
    const male = [...document.querySelectorAll('button, .spis a, label.opcja, .trzy label, summary')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.height < 43.5;
    }).map((el) => el.textContent.trim().slice(0, 30) + ' ' + Math.round(el.getBoundingClientRect().height));
    return { male, poziom: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
  });
  assert.deepEqual(uklad.male, [], 'cele dotyku');
  assert.equal(uklad.poziom, false, 'strona nie przewija się w poziomie');

  await strona.getByRole('button', { name: 'Wyczyść odpowiedzi' }).click();
  assert.equal(await ile(), '0 z 12');
  assert.deepEqual(bledy, [], 'konsola bez błędów');
  await kontekst.close();
});
