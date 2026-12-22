// Testy w przeglądarce: wybór planu na dziś (siłownia albo dom, wersja skrócona, sesja rdzenia) i plan 5–16.
// Uruchomienie: node tools/build-app.mjs && node --test "test/e2e/*.test.mjs"
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { otworz, zamknijSrodowisko, ustawCzas, minelo, zrobione, dokonczSerie, calaWizyta, zBazy, uklad, naEkran, karta, pomin, wpiszDoBazy, gotowaWizyta } from './pomoc.mjs';

after(zamknijSrodowisko);

const tekst = (strona, sel = '.scr') => strona.locator(sel).innerText();
const bezBledow = (bledy) => assert.deepEqual(bledy, [], 'konsola przeglądarki bez błędów');
async function dobryUklad(strona, gdzie) {
  const u = await uklad(strona);
  assert.deepEqual(u, { male: [], zaSzerokie: [], przewijaniePoziome: false }, 'układ: ' + gdzie);
}
/** Poniedziałek tygodnia 5 w testach planu 5–16. */
const START516 = '2027-01-18';
const plan516 = (tryb) => ({ ustawienia: { plan516Start: START516, plan516Tryb: tryb } });
const poKolei = (serie) => serie.slice().sort((a, b) => a.czas - b.czas);

test('zapis wizyty planu 1–4 ma pola planu i miejsca w rekordzie wizyty i w każdej serii', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await calaWizyta(strona);
  const b = await zBazy(strona), w = b.wizyty[0];
  assert.deepEqual([w.plan, w.miejsce, w.sesja, w.kolejka, w.stan], ['1-4', 'silownia', 'CODZ_A', 0, 'pelna']);
  assert.equal(b.serie.length, 12);
  for (const s of b.serie) assert.deepEqual([s.plan, s.miejsce, s.slot], ['1-4', 'silownia', null], s.cwiczenie);
  bezBledow(bledy);
  await kontekst.close();
});

test('plan 5–16 w trybie 3×: sesja A z kolejki, zapis z blokiem i slotem, wtorek bez sesji, czwartek sesja B', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: START516 + 'T21:15:00+01:00' });
  await wpiszDoBazy(strona, plan516('3x'));
  await naEkran(strona, 'dzis');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja A');
  assert.match(await tekst(strona), /6 ćwiczeń, 17 serii, ok\. 68 min/);
  // Lista: warianty siłowniane slotów w kolejności sesji A.
  assert.deepEqual(await strona.locator('.exlist .exrow-t b').allInnerTexts(), ['Spięcia brzucha', 'Wyciskanie na maszynie', 'Ściąganie drążka', 'Wznosy bokiem', 'Prostowanie ramion na wyciągu', 'Suwnica']);
  await calaWizyta(strona);
  const b = await zBazy(strona), w = b.wizyty[0];
  assert.deepEqual([w.plan, w.sesja, w.nazwa, w.rodzaj, w.kolejka, w.miejsce, w.blok, w.tydzienBloku, w.trybTygodnia, w.tydzien, w.stan, w.zr, w.ws],
    ['5-16', '516_A', 'Sesja A', 'ciezka', 0, 'silownia', 1, 1, '3x', 5, 'pelna', 17, 17]);
  assert.deepEqual(poKolei(b.serie).map((s) => s.slot).filter((x, i, a) => a.indexOf(x) === i), ['BRZ_ZGIECIE', 'KL_PRESS', 'PL_VERT', 'BARK_BOK', 'TRICEPS', 'NOGI_PRZOD']);
  for (const s of b.serie) assert.deepEqual([s.plan, s.miejsce, s.sesja, s.blok, s.tydzienBloku, s.trybTygodnia], ['5-16', 'silownia', '516_A', 1, 1, '3x'], s.cwiczenie);
  assert.deepEqual(b.serie.filter((s) => s.slot === 'KL_PRESS').map((s) => s.kategoria), ['COMP', 'COMP', 'COMP']);
  // Wtorek: tryb 3× nie ma sesji, walking pad jest opcjonalny.
  await ustawCzas(strona, '2027-01-19T18:00:00+01:00');
  await strona.goto(strona.url().replace(/#.*$/, '') + '#/dzis'); await naEkran(strona, 'dzis');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Walking pad');
  assert.match(await tekst(strona), /Dziś możesz też mieć wolne/);
  // Czwartek: następna sesja rdzenia z kolejki.
  await ustawCzas(strona, '2027-01-21T18:00:00+01:00');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja B');
  bezBledow(bledy);
  await kontekst.close();
});

test('superseria w sesji C: serie bicepsa i tricepsa idą na zmianę, z przerwami 60 s i 90 s', async () => {
  // Sobota tygodnia 5: sesje A i B są zrobione, więc z kolejki wypada C.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-23T21:15:00+01:00' });
  await wpiszDoBazy(strona, { ...plan516('3x'), wizyty: [
    gotowaWizyta('2027-01-18', { plan: '5-16', sesja: '516_A', kolejka: 0 }),
    gotowaWizyta('2027-01-21', { plan: '5-16', sesja: '516_B', nazwa: 'Sesja B', kolejka: 1 }),
  ] });
  await naEkran(strona, 'dzis');
  assert.equal(await strona.locator('.hero h1').innerText(), 'Sesja C');
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60); await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  // Pięć pierwszych ćwiczeń po kolei, aż ekran dojdzie do bicepsa.
  for (let i = 0; i < 200 && !/^Uginanie ramion/.test(await strona.locator('.ex-title h1').innerText()); i++) {
    const dalej = strona.getByRole('button', { name: /^Dalej: / });
    if (await dalej.count()) await dalej.click();
    else if (await strona.getByRole('button', { name: 'Pomiń' }).count()) await pomin(strona);
    else await zrobione(strona, '40');
  }
  // Ekran należy już do bicepsa, ale trwa jeszcze przerwa po poprzednim ćwiczeniu.
  assert.match(await tekst(strona), /potem seria 1 z 3/);
  await pomin(strona);
  assert.match(await tekst(strona), /Seria 1 z 3/);
  // Seria bicepsa: ekran przechodzi do tricepsa, przerwa trwa 60 s.
  await zrobione(strona, '20');
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Prostowanie ramion na wyciągu');
  assert.equal(await strona.locator('.ring .tval').innerText(), '1:00');
  await pomin(strona);
  // Seria tricepsa: powrót do bicepsa, przerwa 90 s i druga seria.
  await zrobione(strona, '25');
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Uginanie ramion');
  assert.equal(await strona.locator('.ring .tval').innerText(), '1:30');
  assert.match(await tekst(strona), /potem seria 2 z 3/);
  await pomin(strona);
  await dokonczSerie(strona);
  await strona.getByRole('button', { name: 'Zakończ wizytę', exact: true }).click(); await naEkran(strona, 'po');
  const b = await zBazy(strona), ramiona = poKolei(b.serie).filter((s) => s.slot === 'BICEPS' || s.slot === 'TRICEPS');
  assert.deepEqual(ramiona.map((s) => s.slot + ' ' + s.nr), ['BICEPS 1', 'TRICEPS 1', 'BICEPS 2', 'TRICEPS 2', 'BICEPS 3', 'TRICEPS 3']);
  const w = b.wizyty.find((x) => x.sesja === '516_C');
  assert.deepEqual([w.stan, w.kolejka, w.zr, w.ws], ['pelna', 2, 21, 21]);
  bezBledow(bledy);
  await kontekst.close();
});
