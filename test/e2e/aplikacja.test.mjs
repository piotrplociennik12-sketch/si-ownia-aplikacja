// Testy aplikacji w przeglądarce: to, co właściciel zrobi na telefonie w punkcie kontrolnym 2A.
// Uruchomienie: node tools/build-app.mjs && node --test "test/e2e/*.test.mjs"
// Numery kryteriów odnoszą się do docs/SPEC.md, sekcja 7.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { otworz, zamknijSrodowisko, ustawCzas, minelo, wpiszCiezar, zrobione, dokonczSerie, calaWizyta, zBazy, uklad, naEkran, karta, pomin, IPHONE_UA } from './pomoc.mjs';

after(zamknijSrodowisko);

const tekst = (strona, sel = '.scr') => strona.locator(sel).innerText();
const bezBledow = (bledy) => assert.deepEqual(bledy, [], 'konsola przeglądarki bez błędów');
async function dobryUklad(strona, gdzie) {
  const u = await uklad(strona);
  assert.deepEqual(u, { male: [], zaSzerokie: [], przewijaniePoziome: false }, 'układ: ' + gdzie);
}

test('pierwsze uruchomienie i ekran Dziś: poniedziałek tygodnia 1 to Sesja A z liczbami z planu (kryteria 2 i 3)', async () => {
  const { strona, kontekst, bledy } = await otworz({ skonfiguruj: false });
  assert.match(await tekst(strona), /Ustaw plan/);
  assert.equal(await strona.locator('input[type="date"]').inputValue(), '2026-12-21');
  await dobryUklad(strona, 'pierwsze uruchomienie');
  await strona.getByRole('button', { name: 'Gotowe, pokaż dzisiejszy dzień' }).click();
  await strona.locator('.scr[data-screen="dzis"]').waitFor();
  const t = await tekst(strona);
  assert.match(t, /Poniedziałek, 21 grudnia/); assert.match(t, /Tydzień 1 planu/);
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja A');
  assert.match(t, /6 ćwiczeń, 12 serii, ok\. 65 min/);
  assert.match(t, /zadanie zero/);
  assert.match(t, /35 min\s+do wyjścia o 21:50/); assert.match(t, /Start\s+22:10/); assert.match(t, /Koniec ok\.\s+23:15/);
  const wiersze = await strona.locator('.exlist .exrow').allInnerTexts();
  assert.equal(wiersze.length, 6);
  assert.match(wiersze[0], /Spięcia brzucha\s+2 serie, 10–15 powt\., RIR 3/);
  assert.match(wiersze[1], /Wyciskanie na maszynie\s+2 serie, 8–12 powt\., RIR 4/);
  assert.equal(await strona.locator('.tabbar .tab').count(), 4);
  // Przycisk filmu pierwszego ćwiczenia jest widoczny bez przewijania (ekran 440 × 956, jak iPhone Pro Max).
  const film = await strona.locator('.exrow .icon-btn.film').first().boundingBox(), pasek = await strona.locator('.tabbar').boundingBox();
  assert.ok(film.y + film.height <= pasek.y, 'film pierwszego ćwiczenia nad paskiem kart');
  await dobryUklad(strona, 'Dziś');
  // Ustawienia przetrwały: po ponownym otwarciu od razu ekran Dziś.
  await strona.reload(); await strona.locator('.scr[data-screen="dzis"]').waitFor();
  bezBledow(bledy); await kontekst.close();
});

test('odliczanie do wyjścia w ciągu doby planu: po północy nie liczy do następnego wieczoru', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-21T12:00:00+01:00' });
  const karta = () => tekst(strona, '.hero');
  assert.match(await karta(), /21:50\s+wyjście z domu, za 9 h 50 min/);
  await ustawCzas(strona, '2026-12-21T20:15:00+01:00');
  assert.match(await karta(), /21:50\s+wyjście z domu, za 1 h 35 min/);
  await ustawCzas(strona, '2026-12-21T21:15:00+01:00');
  assert.match(await karta(), /35 min\s+do wyjścia o 21:50/);
  await ustawCzas(strona, '2026-12-21T22:00:00+01:00');
  assert.match(await karta(), /21:50\s+czas wychodzić/);
  await ustawCzas(strona, '2026-12-21T23:00:00+01:00');
  assert.match(await karta(), /21:50\s+planowa godzina wyjścia/);
  // Po północy trwa jeszcze poniedziałek planu: ta sama wizyta, godzina wyjścia już minęła.
  for (const chwila of ['2026-12-22T00:30:00+01:00', '2026-12-22T03:01:00+01:00']) {
    await ustawCzas(strona, chwila);
    assert.match(await tekst(strona), /Poniedziałek, 21 grudnia/, chwila);
    assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja A');
    assert.match(await karta(), /21:50\s+planowa godzina wyjścia/, chwila);
    assert.doesNotMatch(await karta(), /za \d+ h/, chwila);
  }
  // O 4:00 zaczyna się wtorek planu; rano karta pokazuje trzy godziny bez odliczania, od południa znów odlicza.
  await ustawCzas(strona, '2026-12-22T04:00:00+01:00');
  assert.match(await tekst(strona), /Wtorek, 22 grudnia/);
  assert.match(await karta(), /Wyjście\s+21:50\s+Start\s+22:10/);
  assert.doesNotMatch(await karta(), /za \d+ h|do wyjścia/);
  await ustawCzas(strona, '2026-12-22T12:00:00+01:00');
  assert.match(await karta(), /21:50\s+wyjście z domu, za 9 h 50 min/);

  // Wyjście ustawione po północy (0:30) należy do końca doby planu.
  await strona.getByRole('button', { name: 'Ustawienia' }).click();
  await naEkran(strona, 'ustawienia');
  await strona.locator('input[type="time"]').fill('00:30');
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click();
  await naEkran(strona, 'dzis');
  assert.match(await karta(), /0:30\s+wyjście z domu, za 12 h 30 min/);
  assert.match(await karta(), /Start\s+0:50/);
  await ustawCzas(strona, '2026-12-22T23:00:00+01:00');
  assert.match(await karta(), /90 min\s+do wyjścia o 0:30/);
  await ustawCzas(strona, '2026-12-23T00:10:00+01:00');
  assert.match(await tekst(strona), /Wtorek, 22 grudnia/);
  assert.match(await karta(), /20 min\s+do wyjścia o 0:30/);
  await ustawCzas(strona, '2026-12-23T00:45:00+01:00');
  assert.match(await karta(), /0:30\s+czas wychodzić/);
  await ustawCzas(strona, '2026-12-23T02:00:00+01:00');
  assert.match(await karta(), /0:30\s+planowa godzina wyjścia/);
  bezBledow(bledy); await kontekst.close();
});

test('wizyta lekka mówi, że to dzień lekki z planu; Ustawienia pokazują wymiary ekranu do diagnozy układu', async () => {
  // Wtorek tygodnia 1, godzina ze zrzutu właściciela: krótki plan wizyty L1 wyglądał na błąd, bo ekran nie mówił, że to dzień lekki.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-22T20:29:00+01:00' });
  assert.equal(await strona.locator('.hero h1').innerText(), 'Wizyta L1');
  assert.match(await tekst(strona, '.hero'), /Dzień lekki z planu: 3 ćwiczenia, 4 serie, ok\. 55 min\. Ciężkie sesje są w pon\., śr\. i pt\./);
  await dobryUklad(strona, 'Dziś, wizyta lekka');
  // Ciężka sesja nie dostaje dopisku (w czystej instalacji kolejka zaczyna od Sesji A, bo poniedziałkowa nie została zapisana).
  await ustawCzas(strona, '2026-12-23T20:29:00+01:00');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja A');
  assert.doesNotMatch(await tekst(strona, '.hero'), /Dzień lekki/);

  await strona.getByRole('button', { name: 'Ustawienia' }).click();
  await naEkran(strona, 'ustawienia');
  const ekran = await strona.locator('[data-ekran]').innerText();
  assert.match(ekran, /^ekran \d+×\d+, okno 440×956, strona 440×956/);
  assert.match(ekran, /aplikacja 0–956, wcięcia 0\/0\/0\/0, w przeglądarce, pion, gęstość 1$/);
  await kontekst.grantPermissions(['clipboard-read', 'clipboard-write']);
  await strona.getByRole('button', { name: 'Kopiuj', exact: true }).click();
  await strona.locator('.toast', { hasText: 'Wymiary ekranu skopiowane' }).waitFor();
  assert.match(await strona.evaluate(() => navigator.clipboard.readText()), /^Ekran: ekran .* gęstość 1\. Wersja 2[A-C]\.\d+ [0-9a-f]{8}\.$/);
  await dobryUklad(strona, 'Ustawienia z wierszem Ekran');
  bezBledow(bledy); await kontekst.close();
});

test('plan podstawowy: środa wolna, wtorek walking pad, ciężka sesja ma 6 ćwiczeń (kryterium 2)', async () => {
  const { strona, kontekst, bledy } = await otworz({ wariant: 'podstawowy', czas: '2026-12-23T18:00:00+01:00' });
  assert.match(await tekst(strona), /Dziś wolne/);
  assert.equal(await strona.getByRole('button', { name: /^Zaczynam/ }).count(), 0);
  await ustawCzas(strona, '2026-12-22T18:00:00+01:00');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Walking pad');
  await calaWizyta(strona);
  assert.match(await tekst(strona), /Walking pad zrobiony/);
  const b = await zBazy(strona);
  assert.deepEqual(b.wizyty.map((w) => [w.rodzaj, w.stan, w.rozgrzewka.zrobioneMin]), [['chod', 'pelna', 11]]);
  bezBledow(bledy); await kontekst.close();
});

test('film jednym dotknięciem z listy; bez sieci zostają punkty kluczowe (cel 2, kryterium 7)', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await strona.locator('.exrow .icon-btn.film').nth(1).click();          // Wyciskanie na maszynie
  const arkusz = strona.locator('.sheet');
  await arkusz.waitFor();
  assert.match(await arkusz.locator('iframe').getAttribute('src'), /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}\?autoplay=1&playsinline=1&rel=0&mute=1&start=\d+$/);
  assert.ok(await arkusz.locator('.cues li').count() >= 2, 'punkty kluczowe pod filmem');
  assert.match(await arkusz.getByRole('link', { name: /Otwórz w aplikacji YouTube/ }).getAttribute('href'), /^https:\/\/youtu\.be\/[\w-]{11}/);
  await dobryUklad(strona, 'arkusz filmu');
  await strona.keyboard.press('Escape');
  await arkusz.waitFor({ state: 'detached' });
  await kontekst.setOffline(true);
  await strona.locator('.exrow .icon-btn.film').nth(1).click();
  await arkusz.waitFor();
  assert.equal(await arkusz.locator('iframe').count(), 0);
  assert.match(await arkusz.innerText(), /Brak połączenia/);
  assert.ok(await arkusz.locator('.cues li').count() >= 2);
  bezBledow(bledy); await kontekst.close();
});

test('30 kart ćwiczeń w bibliotece (bez wykluczonych dipów z asystą): każda ma punkty kluczowe i pełny opis, film mają wszystkie poza pięcioma do ustalenia; własny film da się wskazać i cofnąć (kryterium 7)', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await karta(strona, 'Ćwiczenia');
  assert.equal(await strona.locator('.exlist .exrow').count(), 30);
  // Plan 5–16 zostawia film do ustalenia przy pięciu nowych kartach; reszta ma film jednym dotknięciem.
  const bezFilmu = new Set(['T23', 'T24', 'T25', 'T26', 'T31']);
  for (let i = 1; i <= 31; i++) {
    const id = 'T' + String(i).padStart(2, '0');
    if (id === 'T22') continue;      // dipy z asystą: wykluczone decyzją właściciela z 23.12.2026
    await strona.evaluate((x) => { location.hash = '#/cwiczenia/' + x; }, id);
    await strona.locator('.pagehead .t-sub', { hasText: id }).waitFor();
    if (bezFilmu.has(id)) assert.match(await strona.locator('.photo-slot').first().innerText(), /nie ma jeszcze filmu/, id + ': brak filmu jest powiedziany wprost');
    else assert.equal(await strona.locator('.player .player-poster').count(), 1, id + ': film');
    assert.ok(await strona.locator('.cues li').count() >= 1, id + ': punkty kluczowe');
    assert.ok(await strona.locator('.kv').count() >= 3, id + ': ustawienie, „dobrze, jeśli”, błędy');
  }
  // własny film dla T01
  await strona.evaluate(() => { location.hash = '#/cwiczenia/T01'; });
  await strona.locator('.pagehead .t-sub', { hasText: 'T01' }).waitFor();
  await strona.locator('input[type="url"]').fill('to nie jest odnośnik');
  await strona.getByRole('button', { name: 'Użyj tego filmu' }).click();
  assert.match(await strona.locator('.toast').innerText(), /To nie jest odnośnik/);
  await strona.locator('input[type="url"]').fill('https://www.youtube.com/watch?v=abcdefghijk&t=1m5s');
  await strona.getByRole('button', { name: 'Użyj tego filmu' }).click();
  await strona.locator('.player-poster').click();
  assert.match(await strona.locator('.player iframe').getAttribute('src'), /embed\/abcdefghijk\?.*start=65$/);
  await strona.getByRole('button', { name: 'Wróć do filmu z listy' }).click();
  await strona.locator('.player-poster').click();
  assert.doesNotMatch(await strona.locator('.player iframe').getAttribute('src'), /abcdefghijk/);
  await dobryUklad(strona, 'karta ćwiczenia');
  bezBledow(bledy); await kontekst.close();
});

test('pełna wizyta, a potem następne: zapis serii, przerwa z planu, zamiana, podsumowanie, poprzedni wynik i podpowiedź progresji (kryteria 2, 3, 6, 7)', async (t) => {
  const { strona, kontekst, bledy } = await otworz();
  const naglowek = () => strona.locator('.ex-title h1').innerText();
  const pierscien = () => strona.locator('.ring .tval').innerText();

  await t.test('start, bieżnia i komunikat bezpieczeństwa', async () => {
    await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click();
    await strona.locator('.scr[data-screen="sesja"]').waitFor();
    const s = await tekst(strona);
    assert.match(s, /Bieżnia\s+10–15 min, 5–6 km\/h/);
    assert.match(s, /Świszczący oddech, kaszel albo ucisk w klatce przy bieżni: przerwij i zgłoś to lekarzowi/);
    assert.match(s, /Zadanie zero/);
    await minelo(strona, 12 * 60);
    assert.match(await pierscien(), /^12:0\d$/);
    await dobryUklad(strona, 'bieżnia');
    await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
    assert.match(await strona.locator('.toast').innerText(), /Zwolnij do marszu/);
  });

  await t.test('pierwsza seria: wskazówki dnia pierwszego, ciężar z klawiatury, przerwa 90 s liczona z zegara', async () => {
    assert.equal(await naglowek(), 'Spięcia brzucha');
    const s = await tekst(strona);
    assert.match(s, /Seria 1 z 2, cel 10–15 powt\., RIR 3/);
    assert.match(s, /Pierwszy raz na tej maszynie/); assert.match(s, /seria rozgrzewkowa/);
    await dobryUklad(strona, 'pierwsze ćwiczenie dnia pierwszego');
    const przycisk = await strona.locator('.setbtn').boundingBox();
    assert.ok(przycisk.y + przycisk.height < 956 - 34 - 52, 'przycisk „Zrobione” mieści się z zapasem na wcięcia ekranu iPhone’a');
    await strona.locator('.setbtn').click();                               // brak ciężaru: otwiera się klawiatura
    await strona.locator('.sheet[data-typ="korekta"]').waitFor();
    await wpiszCiezar(strona, '37,5');
    assert.match(await strona.locator('.sheet .stepper .val').innerText(), /^37,5\s*kg$/);
    await dobryUklad(strona, 'arkusz ciężaru');
    await strona.getByRole('button', { name: 'Zapisz serię' }).click();
    assert.equal(await pierscien(), '1:30');
    assert.match(await tekst(strona), /potem seria 2 z 2/);
    await strona.locator('.rir-opts button').nth(1).click();               // RIR 2 zamiast domyślnego z planu
    await strona.getByRole('button', { name: '+15 s' }).click();
    assert.equal(await pierscien(), '1:30', 'dotknięcie w pierwszej chwili przerwy jest ignorowane: to mogło być drugie stuknięcie w „Zrobione”');
    await minelo(strona, 2);
    await strona.getByRole('button', { name: '+15 s' }).click();
    assert.match(await pierscien(), /^1:4[1-3]$/);
    await minelo(strona, 60);
    assert.match(await pierscien(), /^0:4[0-2]$/, 'po minucie w tle zostaje ok. 40 s: czas liczy się z zegara');
    await dobryUklad(strona, 'przerwa');
    await minelo(strona, 50);
    assert.equal(await strona.locator('.ring').count(), 0, 'po czasie przerwy wraca kontrolka serii');
    assert.match(await strona.locator('.toast').innerText(), /Koniec przerwy/);
    assert.match(await tekst(strona), /Seria 2 z 2/);
    assert.match(await strona.locator('.numbox .val').innerText(), /^37,5\s*kg$/, 'ciężar z poprzedniej serii jest już wpisany');
  });

  await t.test('ostatnia seria ćwiczenia przenosi ekran do następnej maszyny, a przerwa trwa', async () => {
    await zrobione(strona);
    assert.equal(await naglowek(), 'Wyciskanie na maszynie');
    assert.equal(await pierscien(), '1:30');
    assert.match(await tekst(strona), /Ostatnia seria: spięcia brzucha/);
    await pomin(strona);
    assert.match(await tekst(strona), /Seria 1 z 2, cel 8–12 powt\., RIR 4/);
  });

  await t.test('ustawienie maszyny, górna granica powtórzeń i ciężar 102,5 kg w polu', async () => {
    await strona.locator('.chip-setting').click();
    await strona.locator('.sheet[data-typ="ustaw"]').waitFor();
    await strona.locator('.sheet .score-grid button').nth(3).click();
    await strona.locator('.sheet input[type="text"]').fill('oparcie 3');
    await strona.locator('.sheet input[type="text"]').dispatchEvent('change');
    await dobryUklad(strona, 'arkusz ustawienia maszyny');
    await strona.locator('.sheet').getByRole('button', { name: 'Gotowe' }).click();
    assert.equal((await strona.locator('.chip-setting').innerText()).trim(), 'Ustawienie 4');
    for (let i = 0; i < 4; i++) await strona.getByRole('button', { name: 'Więcej' }).click();   // 8 → 12 powtórzeń
    await strona.locator('.setbtn').click();
    await wpiszCiezar(strona, '102,5');
    await strona.getByRole('button', { name: 'Zapisz serię' }).click();
    assert.equal(await pierscien(), '2:00', 'T01: przerwa 2 min');
    await pomin(strona);
    assert.match(await strona.locator('.numbox .val').innerText(), /^102,5\s*kg$/);
    await dobryUklad(strona, 'ciężar 102,5 kg');
    for (let i = 0; i < 4; i++) await strona.getByRole('button', { name: 'Więcej' }).click();
    await zrobione(strona);
    assert.equal(await naglowek(), 'Ściąganie drążka');
    await pomin(strona);
  });

  await t.test('„Zajęta?”: zrób później i zamiennik z tego samego modułu', async () => {
    await strona.getByRole('button', { name: 'Zajęta?' }).click();
    const opcje = await strona.locator('.sheet .opt').allInnerTexts();
    assert.match(opcje[0], /Zrób później/); assert.match(opcje[1], /Ściąganie na maszynie na talerze/);
    await dobryUklad(strona, 'arkusz „Zajęta?”');
    await strona.locator('.sheet .opt').first().click();
    assert.equal(await naglowek(), 'Wznosy bokiem');
    await strona.getByRole('button', { name: 'Zajęta?' }).click();
    assert.deepEqual((await strona.locator('.sheet .opt b').allInnerTexts()).slice(1), ['Wznosy bokiem na wyciągu', 'Wznosy bokiem z hantlami']);
    await strona.locator('.sheet .opt').nth(1).click();
    assert.equal(await naglowek(), 'Wznosy bokiem na wyciągu');
    assert.match(await tekst(strona), /Zamiast: wznosy bokiem/);
    assert.match(await tekst(strona), /Seria 1 z 2, cel 12–15 powt\., RIR 3/);
    await zrobione(strona, '5');
    await strona.getByRole('button', { name: 'Cofnij zapis serii' }).click();
    assert.match(await tekst(strona), /Seria 1 z 2/, 'cofnięcie wraca do tej samej serii');
    assert.match(await strona.locator('.numbox .val').innerText(), /^5\s*kg$/);
  });

  await t.test('lista ćwiczeń, dokończenie i podsumowanie z zapaloną kratką', async () => {
    await strona.locator('.prog').click();
    const lista = await strona.locator('.sheet .exrow').allInnerTexts();
    assert.equal(lista.length, 6);
    assert.match(lista[0], /zrobione/); assert.match(lista[5], /Ściąganie drążka/, 'przesunięte ćwiczenie jest na końcu');
    await dobryUklad(strona, 'lista ćwiczeń');
    await strona.keyboard.press('Escape');
    await dokonczSerie(strona, { ciezar: '20', rir: 3 });
    assert.match(await tekst(strona), /Wszystkie serie zrobione/);
    await strona.getByRole('button', { name: 'Zakończ wizytę', exact: true }).click();
    await strona.locator('.scr[data-screen="po"]').waitFor();
    const s = await tekst(strona);
    assert.match(s, /Sesja A zrobiona/); assert.match(s, /12 z 12 serii, 6 ćwiczeń/);
    assert.match(s, /Kratka zapalona\s+To pierwsza kratka w siatce/); assert.match(s, /Punkt odniesienia zapisany/);
    assert.equal(await strona.locator('.lit .cell.s-F').count(), 1);
    await dobryUklad(strona, 'po wizycie');
  });

  await t.test('zapis w bazie: płaska tabela serii, wizyta pełna, ustawienie maszyny', async () => {
    const b = await zBazy(strona);
    assert.equal(b.wizyty.length, 1);
    const w = b.wizyty[0];
    assert.deepEqual([w.dzien, w.sesja, w.stan, w.zr, w.ws, w.kolejka, w.tydzien, w.poziom], ['2026-12-21', 'CODZ_A', 'pelna', 12, 12, 0, 1, 1]);
    assert.equal(b.serie.length, 12);
    for (const s of b.serie) for (const pole of ['id', 'wizytaId', 'dzien', 'sesja', 'tydzien', 'poziom', 'cwiczenie', 'wariant', 'nr', 'obciazenie', 'jednostka', 'powtorzenia', 'rir', 'czas']) assert.ok(pole in s, 'seria ma pole ' + pole);
    const t09 = b.serie.filter((s) => s.cwiczenie === 'T09').sort((a, c) => a.nr - c.nr);
    assert.deepEqual(t09.map((s) => [s.obciazenie, s.powtorzenia, s.rir]), [[37.5, 10, 2], [37.5, 10, 3]]);
    const t01 = b.serie.filter((s) => s.cwiczenie === 'T01');
    assert.deepEqual(t01.map((s) => [s.obciazenie, s.powtorzenia, s.rir]), [[102.5, 12, 4], [102.5, 12, 4]]);
    const zamiennik = b.serie.filter((s) => s.cwiczenie === 'T06');
    assert.deepEqual(zamiennik.map((s) => [s.wariant, s.zamiennikZa]), [['wyciag', 'T06'], ['wyciag', 'T06']], 'zamiennik pamięta, co zastąpił');
    assert.deepEqual(b.maszyny.map((m) => [m.klucz, m.ustawienie, m.uwagi]), [['T01:maszyna', '4', 'oparcie 3']]);
    assert.ok(!JSON.stringify(b).match(/rozpoznan|lek[iów]/i), 'baza nie ma pól na rozpoznania ani leki');
  });

  await t.test('regularność i ekran Dziś po wizycie', async () => {
    await strona.getByRole('button', { name: 'Zobacz regularność' }).click();
    await naEkran(strona, 'regularnosc');
    assert.equal(await strona.locator('.weekstrip .cell.s-F').count(), 1);
    assert.match(await tekst(strona), /Tydzień 1\s+1\s*z 7/);
    assert.match(await tekst(strona), /Passa\s+1 dzień/);
    await dobryUklad(strona, 'regularność');
    await karta(strona, 'Dziś');
    assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja A zrobiona');
  });

  await t.test('wtorek: wizyta lekka L1, środa: Sesja B (przykład z kryterium 2)', async () => {
    await ustawCzas(strona, '2026-12-22T21:15:00+01:00');
    assert.equal(await strona.locator('.hero h1').innerText(), 'Wizyta L1');
    await ustawCzas(strona, '2026-12-23T21:15:00+01:00');
    assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja B');
    assert.match(await tekst(strona), /Środa, 23 grudnia/);
    await calaWizyta(strona, { ciezar: '30' });
    assert.match(await tekst(strona), /Sesja B zrobiona/);
    assert.match(await tekst(strona), /To 2\. zaliczony dzień w tym tygodniu/);
  });

  await t.test('piątek: znów Sesja A, z poprzednim wynikiem i podpowiedzią podniesienia ciężaru (kryterium 6)', async () => {
    await ustawCzas(strona, '2026-12-25T21:15:00+01:00');
    assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja A');
    assert.doesNotMatch(await tekst(strona), /zadanie zero/, 'zadanie zero jest tylko do pierwszego zapisanego ustawienia');
    await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click();
    await naEkran(strona, 'sesja');
    await minelo(strona, 11 * 60);
    await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
    assert.equal(await naglowek(), 'Spięcia brzucha');
    assert.match(await tekst(strona), /Ostatnio: 37,5 kg × 10, 10/);
    assert.match(await strona.locator('.numbox .val').innerText(), /^37,5\s*kg$/, 'ciężar z poprzedniej sesji wstawiony z góry');
    assert.doesNotMatch(await tekst(strona), /górna granica/);
    await zrobione(strona); await pomin(strona);
    await zrobione(strona); await pomin(strona);
    assert.equal(await naglowek(), 'Wyciskanie na maszynie');
    const s = await tekst(strona);
    assert.match(s, /Ostatnio górna granica we wszystkich seriach\. Dziś ciężar o jeden poziom wyżej, od 8 powtórzeń/);
    assert.match(s, /Ostatnio: 102,5 kg × 12, 12/);
    assert.match(await strona.locator('.steprow .stepper .val').innerText(), /^8$/, 'powtórzenia startują od dolnej granicy');
    assert.equal((await strona.locator('.chip-setting').innerText()).trim(), 'Ustawienie 4', 'ustawienie maszyny z pierwszej wizyty');
    await strona.getByRole('button', { name: 'Więcej', exact: true }).first().click();     // 9 powtórzeń
    await strona.locator('.numbox').click();                                 // ciężar w górę o jeden krok
    await strona.locator('.sheet').getByRole('button', { name: 'Więcej' }).click();
    assert.match(await strona.locator('.sheet .stepper .val').innerText(), /^105\s*kg$/);
    await strona.locator('.sheet').getByRole('button', { name: 'Gotowe' }).click();
    await dokonczSerie(strona);
    await strona.getByRole('button', { name: 'Zakończ wizytę', exact: true }).click();
    await naEkran(strona, 'po');
    const po = await tekst(strona);
    assert.match(po, /Dowód postępu\s+\+2,5 kg\s+Wyciskanie na maszynie: 105 kg, ostatnio 102,5 kg/);
    await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click();
    await naEkran(strona, 'dzis');
    await karta(strona, 'Postęp');
    assert.match(await tekst(strona), /Wyciskanie na maszynie\s+105 kg/);
  });

  bezBledow(bledy); await kontekst.close();
});

test('zapis przetrwa przeładowanie w trakcie wizyty; przerwa liczy się dalej (kryterium 11)', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click();
  await naEkran(strona, 'sesja');
  await minelo(strona, 600);
  await strona.reload(); await strona.locator('.scr[data-screen="sesja"]').waitFor();
  assert.match(await tekst(strona), /Bieżnia/, 'po przeładowaniu aplikacja wraca prosto do wizyty');
  assert.match(await strona.locator('.ring .tval').innerText(), /^10:\d\d$/);
  await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  await zrobione(strona, '25');
  assert.equal(await strona.locator('.ring .tval').innerText(), '1:30');
  await minelo(strona, 30);
  await strona.reload(); await strona.locator('.scr[data-screen="sesja"]').waitFor();
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Spięcia brzucha');
  assert.match(await strona.locator('.ring .tval').innerText(), /^0:5\d$/, 'przerwa nie zaczyna się od nowa');
  assert.match(await strona.locator('.setpill.done').innerText(), /25 × 10/);
  // Zamknięcie i ponowne otwarcie aplikacji: nowa karta w tej samej „instalacji”.
  const druga = await kontekst.newPage();
  await druga.goto(strona.url().replace(/#.*$/, ''));
  await druga.locator('.scr[data-screen="sesja"]').waitFor();
  assert.equal((await zBazy(druga)).serie.length, 1);
  // Wizyta przerwana i zostawiona: następnego dnia jest domknięta jako niepełna, a kolejka A, B się nie przesuwa.
  await druga.close();
  await ustawCzas(strona, '2026-12-23T10:00:00+01:00');
  await strona.reload(); await strona.locator('.scr[data-screen="dzis"]').waitFor();
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja A', 'sesja przerwana po 1 z 12 serii wraca do kolejki');
  const b = await zBazy(strona);
  assert.deepEqual(b.wizyty.map((w) => [w.stan, w.zr, w.ws]), [['niepelna', 1, 12]]);
  bezBledow(bledy); await kontekst.close();
});

test('usunięcie zapisu wizyty wymaga potwierdzenia; niepełną wizytę da się zakończyć i wznowić', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click();
  await naEkran(strona, 'sesja');
  await minelo(strona, 600);
  await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  await zrobione(strona, '25');
  await strona.locator('.prog').click();
  await strona.getByRole('button', { name: 'Zakończ wizytę teraz' }).click();
  await strona.locator('.scr[data-screen="po"]').waitFor();
  assert.match(await tekst(strona), /Sesja A: 1 z 12 serii/); assert.match(await tekst(strona), /Kratka zapalona w połowie/);
  await strona.getByRole('button', { name: 'Wróć do wizyty' }).click();
  await strona.locator('.scr[data-screen="sesja"]').waitFor();
  assert.match(await tekst(strona), /Seria 2 z 2/);
  await strona.locator('.prog').click();
  await strona.getByRole('button', { name: /Usuń zapis tej wizyty/ }).click();
  assert.match(await strona.locator('.sheet').innerText(), /Zniknie 1 seria/);
  await strona.getByRole('button', { name: 'Zostawiam zapis' }).click();
  assert.equal((await zBazy(strona)).serie.length, 1);
  await strona.locator('.prog').click();
  await strona.getByRole('button', { name: /Usuń zapis tej wizyty/ }).click();
  await minelo(strona, 1);                                         // potwierdzenie działa dopiero po chwili (ochrona przed podwójnym dotknięciem)
  await strona.getByRole('button', { name: 'Usuń zapis', exact: true }).click();
  await strona.locator('.scr[data-screen="dzis"]').waitFor();
  const b = await zBazy(strona);
  assert.deepEqual([b.wizyty.length, b.serie.length], [0, 0]);
  assert.equal(await strona.getByRole('button', { name: 'Zaczynam wizytę' }).count(), 1);
  bezBledow(bledy); await kontekst.close();
});

test('ocena poranna zapisuje się, a masa jest opcjonalna; bez bazy plan zostaje bez zmian', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-21T08:00:00+01:00' });
  assert.match(await tekst(strona), /Jak się czujesz dziś rano\?/);
  await dobryUklad(strona, 'ocena poranna');
  await strona.getByRole('button', { name: 'Ocena 3' }).click();
  await strona.locator('.score input').fill('72,4');
  await strona.locator('.score input').dispatchEvent('change');
  await strona.getByRole('button', { name: 'Gotowe' }).click();
  assert.match(await tekst(strona), /Ocena poranna 3 zapisana\. Plan bez zmian: baza powstanie z pierwszych 4 ocen \(jest 1\)/);
  assert.deepEqual((await zBazy(strona)).oceny.map((o) => [o.dzien, o.ocena, o.flaga, o.masa]), [['2026-12-21', 3, false, 72.4]]);
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja A');
  bezBledow(bledy); await kontekst.close();
});

test('aplikacja działa bez sieci po pierwszym otwarciu (kryterium 1) i nie odwołuje się do obcych serwerów', async () => {
  const { strona, kontekst, bledy } = await otworz();
  const obce = [];
  strona.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== '127.0.0.1' && !/youtube/.test(u.hostname)) obce.push(r.url()); });
  await strona.evaluate(() => navigator.serviceWorker.ready);
  await strona.waitForFunction(() => !!navigator.serviceWorker.controller);
  await kontekst.setOffline(true);
  await strona.reload();
  await strona.locator('.scr[data-screen="dzis"]').waitFor();
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja A');
  assert.equal(await strona.evaluate(async () => { await document.fonts.ready; return getComputedStyle(document.querySelector('.hero h1')).fontFamily.includes('Barlow Condensed') && document.fonts.check('600 40px "Barlow Condensed"'); }), true, 'kroje są w pamięci aplikacji');
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click();
  await naEkran(strona, 'sesja');
  await minelo(strona, 600);
  await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  await zrobione(strona, '25');
  assert.equal((await zBazy(strona)).serie.length, 1, 'seria zapisana bez sieci');
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click();
  await naEkran(strona, 'dzis');
  await karta(strona, 'Ćwiczenia');
  assert.equal(await strona.locator('.exlist .exrow').count(), 30);
  assert.deepEqual(obce, []);
  bezBledow(bledy); await kontekst.close();
});

test('kopia danych: plik zawiera wszystkie wizyty i serie (eksport; import dochodzi w kroku C2)', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await calaWizyta(strona, { ciezar: '30' });
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click();
  await naEkran(strona, 'dzis');
  await strona.getByRole('button', { name: 'Ustawienia' }).click();
  await naEkran(strona, 'ustawienia');
  assert.match(await tekst(strona), /Na tym telefonie: 1 wizyta, 12 serii/); assert.match(await tekst(strona), /Kopii jeszcze nie było/);
  await dobryUklad(strona, 'ustawienia');
  const [pobranie] = await Promise.all([strona.waitForEvent('download'), strona.getByRole('button', { name: 'Zrób kopię danych' }).click()]);
  assert.match(pobranie.suggestedFilename(), /^silownia-kopia-2026-12-21\.json$/);
  const kopia = JSON.parse(readFileSync(await pobranie.path(), 'utf8'));
  assert.deepEqual([kopia.format, kopia.wersjaSchematu, kopia.dane.wizyty.length, kopia.dane.serie.length, kopia.zdjecia], ['silownia-kopia', 1, 1, 12, null]);
  assert.equal(kopia.dane.ustawienia.wariant, 'codzienny');
  await strona.locator('.toast', { hasText: 'Kopia pobrana jako plik' }).waitFor();
  assert.match(await tekst(strona), /Ostatnia kopia: 21 grudnia/);
  bezBledow(bledy); await kontekst.close();
});

test('zdjęcie maszyny: zmniejszone, zapisane w bazie i widoczne po ponownym otwarciu', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await karta(strona, 'Ćwiczenia');
  await strona.locator('.exrow-main').first().click();
  await strona.locator('.photo-slot').click();
  await strona.locator('.sheet[data-typ="ustaw"]').waitFor();
  // Obrazek 3000 × 2000 px wygenerowany w przeglądarce, podany jak plik z aparatu.
  const dane = await strona.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 3000; c.height = 2000;
    const x = c.getContext('2d'); x.fillStyle = '#336699'; x.fillRect(0, 0, 3000, 2000); x.fillStyle = '#ffcc00'; x.fillRect(200, 200, 900, 600);
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .9));
    return Array.from(new Uint8Array(await b.arrayBuffer()));
  });
  await strona.locator('.sheet input.plik').first().setInputFiles({ name: 'maszyna.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(dane) });
  await strona.locator('.sheet img.photo').waitFor();
  const wymiary = await strona.locator('.sheet img.photo').evaluate((img) => img.decode().then(() => [img.naturalWidth, img.naturalHeight]));
  assert.deepEqual(wymiary, [1600, 1067], 'dłuższy bok zmniejszony do 1600 px');
  await strona.locator('.sheet').getByRole('button', { name: 'Gotowe' }).click();
  await strona.reload();
  await strona.locator('img.photo').waitFor();
  assert.deepEqual((await zBazy(strona)).maszyny.map((m) => [m.klucz, m.zdjecie]), [['T01:maszyna', true]]);
  bezBledow(bledy); await kontekst.close();
});

test('iPhone w karcie Safari: najpierw instrukcja instalacji, dane dopiero po wyborze podglądu', async () => {
  const { strona, kontekst, bledy } = await otworz({ skonfiguruj: false, userAgent: IPHONE_UA });
  const s = await tekst(strona);
  assert.match(s, /Dodaj aplikację do ekranu głównego/); assert.match(s, /Do ekranu początkowego/); assert.match(s, /nie przejdą/);
  await dobryUklad(strona, 'instrukcja instalacji');
  await strona.getByRole('button', { name: 'Na razie tylko oglądam w przeglądarce' }).click();
  await naEkran(strona, 'start');
  assert.match(await tekst(strona), /Ustaw plan/);
  await strona.getByRole('button', { name: 'Gotowe, pokaż dzisiejszy dzień' }).click();
  await naEkran(strona, 'dzis');
  assert.match(await tekst(strona), /Aplikacja jest otwarta w przeglądarce/);
  bezBledow(bledy); await kontekst.close();
});

test('tryb jasny i wąski ekran: układ trzyma się na 375 px, kolory idą za ustawieniem telefonu', async () => {
  const { strona, kontekst, bledy } = await otworz({ motyw: 'light', szer: 375, wys: 667 });
  assert.equal(await strona.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()), '#ECEDEF');
  await dobryUklad(strona, 'Dziś, 375 px');
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click();
  await naEkran(strona, 'sesja');
  await minelo(strona, 600);
  await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  await dobryUklad(strona, 'ćwiczenie, 375 px');
  await strona.locator('.setbtn').click();
  await wpiszCiezar(strona, '102,5');
  await dobryUklad(strona, 'arkusz ciężaru, 375 px');
  await strona.getByRole('button', { name: 'Zapisz serię' }).click();
  await pomin(strona);
  await dobryUklad(strona, 'ciężar 102,5 kg, 375 px');
  bezBledow(bledy); await kontekst.close();
});

test('ochrona przed przypadkowym dotknięciem: tuż po końcu przerwy „Zrobione” nie zapisuje serii', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click();
  await naEkran(strona, 'sesja');
  // Wizyta zaczęta jeszcze w domu: zegar bieżni da się wyzerować.
  await minelo(strona, 25 * 60);
  assert.match(await strona.locator('.ring .tval').innerText(), /^25:0\d$/);
  await strona.getByRole('button', { name: /licz od teraz/ }).click();
  assert.match(await strona.locator('.ring .tval').innerText(), /^0:0\d$/);
  await minelo(strona, 600);
  await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  await zrobione(strona, '25');
  assert.equal((await zBazy(strona)).serie.length, 1);
  // Przerwa 90 s kończy się sama; palec wymierzony w „Pomiń” trafia w przycisk „Zrobione”, który wskoczył w to miejsce.
  await strona.clock.fastForward(89_800);
  await strona.clock.runFor(700);
  await strona.locator('.setbtn').click();
  assert.equal((await zBazy(strona)).serie.length, 1, 'dotknięcie w pierwszej chwili po końcu przerwy jest ignorowane');
  await minelo(strona, 1);
  await strona.locator('.setbtn').click();
  assert.equal((await zBazy(strona)).serie.length, 2, 'sekundę później seria zapisuje się normalnie');
  bezBledow(bledy); await kontekst.close();
});

test('suwnica zajęta: para prostowanie i uginanie nóg po 1 serii, z powrotem do planu (decyzja 4A)', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click();
  await naEkran(strona, 'sesja');
  await minelo(strona, 600);
  await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  await strona.locator('.prog').click();
  await strona.locator('.sheet .exrow-main').nth(5).click();                 // Suwnica
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Suwnica');
  await strona.getByRole('button', { name: 'Zajęta?' }).click();
  assert.match(await strona.locator('.sheet .opt').nth(1).innerText(), /Prostowanie nóg i Uginanie nóg\s+para z planu/);
  await strona.locator('.sheet .opt').nth(1).click();
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Prostowanie nóg');
  assert.match(await tekst(strona), /Seria 1 z 1/);
  await strona.locator('.prog').click();
  assert.equal(await strona.locator('.sheet .exrow').count(), 7);
  assert.match(await strona.locator('.sheet .sheet-head').innerText(), /0 z 12 serii/, 'para po 1 serii zastępuje 2 serie suwnicy');
  await strona.keyboard.press('Escape');
  await strona.getByRole('button', { name: 'Zajęta?' }).click();
  await strona.getByRole('button', { name: /Wróć do planu: Suwnica/ }).click();
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Suwnica');
  await strona.locator('.prog').click();
  assert.equal(await strona.locator('.sheet .exrow').count(), 6);
  bezBledow(bledy); await kontekst.close();
});

test('wizyta zostawiona wczoraj nie blokuje dzisiejszej, także gdy aplikacja była cały czas otwarta', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-21T23:00:00+01:00' });
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click();
  await naEkran(strona, 'sesja');
  await ustawCzas(strona, '2026-12-22T12:00:00+01:00');
  await strona.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await naEkran(strona, 'dzis');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Wizyta L1');
  assert.equal(await strona.getByRole('button', { name: 'Zaczynam wizytę' }).count(), 1);
  const b = await zBazy(strona);
  assert.deepEqual(b.wizyty.map((w) => [w.dzien, w.stan]), [['2026-12-21', 'niepelna']]);
  await karta(strona, 'Regularność');
  assert.equal(await strona.locator('.weekstrip .cell.s-M').count(), 1, 'poniedziałek bez zrobionej serii to dzień opuszczony, nie zaliczony');
  bezBledow(bledy); await kontekst.close();
});
