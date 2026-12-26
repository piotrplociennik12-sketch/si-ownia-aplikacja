// Testy w przeglądarce: niedzielny check-in (kropka przy karcie Postęp, arkusz, zapis, zmiana, usunięcie, tekst do
// skopiowania, wejście z ekranu po wizycie i z porannej oceny). Wartości masy i obwodów są przykładowe.
// Uruchomienie: node tools/build-app.mjs && node --test "test/e2e/*.test.mjs"
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { otworz, zamknijSrodowisko, calaWizyta, uklad, naEkran, karta, wpiszDoBazy, gotowaWizyta, zBazy, ustawCzas } from './pomoc.mjs';

after(zamknijSrodowisko);

const norm = (t) => t.replace(/\s+/g, ' ').trim();
const tekst = async (strona, sel = '.scr') => norm(await strona.locator(sel).innerText());
const bezBledow = (bledy) => assert.deepEqual(bledy, [], 'konsola przeglądarki bez błędów');
async function dobryUklad(strona, gdzie) {
  assert.deepEqual(await uklad(strona), { male: [], zaSzerokie: [], przewijaniePoziome: false }, 'układ: ' + gdzie);
}
/** Ustawienia wspólne: aplikacja działa od poniedziałku tygodnia 1, informacja o nowościach schowana, ekran powrotu już był. */
const ust = (dzis, inne = {}) => ({ pierwszyDzien: '2026-12-21', 'nowosci:regularnosc': { ukryte: true }, ['powrot:' + dzis]: true, ...inne });
const ocena = (dzien, o, masa = null, flaga = false) => ({ dzien, ocena: o, flaga, masa, czas: 1 });
const POZ_A = [{ id: 'T09', wariant: 'maszyna', modul: 'M6', serie: 2, powt: [10, 15], rir: 3 }, { id: 'T01', wariant: 'maszyna', modul: 'M1', serie: 2, powt: [8, 12], rir: 4 }];
const A = (dzien) => gotowaWizyta(dzien, { sesja: 'CODZ_A', kolejka: 0, pozycje: POZ_A });
const B = (dzien) => gotowaWizyta(dzien, { sesja: 'CODZ_B', nazwa: 'Sesja B', kolejka: 1 });
const L = (dzien, sesja = 'CODZ_L1') => gotowaWizyta(dzien, { sesja, nazwa: sesja === 'CODZ_L1' ? 'Wizyta L1' : 'Wizyta L2', rodzaj: 'lekka', kolejka: null, zr: 4, ws: 4 });
const seria = (w, pozycja, nr, obciazenie, powtorzenia) => ({ id: w.id + ':' + pozycja + ':' + nr, wizytaId: w.id, dzien: w.dzien, sesja: w.sesja, tydzien: 1, poziom: 1, pozycja,
  cwiczenie: w.pozycje[pozycja].id, wariant: w.pozycje[pozycja].wariant, zamiennikZa: null, nr, obciazenie, jednostka: 'kg', powtorzenia, sekundy: null, rir: 3, rirWpisany: false, czas: w.start + nr * 1000, plan: '1-4', miejsce: null, slot: null });
/** Tydzień 1 planu codziennego: pięć zaliczonych dni (piątek opuszczony), masa z trzech poranków, najwyższa ocena 4 przy bazie 2. */
function tydzien1(dzis, inne = {}) {
  const pon = A('2026-12-21');
  return { ustawienia: ust(dzis), wizyty: [pon, L('2026-12-22'), B('2026-12-23'), L('2026-12-24', 'CODZ_L2'), L('2026-12-26')],
    serie: [seria(pon, 0, 1, 30, 14), seria(pon, 0, 2, 30, 13), seria(pon, 1, 1, 37.5, 10), seria(pon, 1, 2, 37.5, 9)],
    oceny: [ocena('2026-12-17', 2), ocena('2026-12-18', 2), ocena('2026-12-19', 2), ocena('2026-12-20', 2), ocena('2026-12-21', 3, 72), ocena('2026-12-23', 4, 72.4), ocena('2026-12-24', 2), ocena('2026-12-25', 2, 72.8)], ...inne };
}
const arkusz = (strona) => strona.locator('.sheet[data-typ="checkin"]');
const kropka = (strona) => strona.getByRole('link', { name: 'Postęp', exact: true }).locator('.nowe').count();
async function zapiszArkusz(strona) {
  await arkusz(strona).getByRole('button', { name: 'Zapisz check-in' }).click();
  await arkusz(strona).waitFor({ state: 'detached' });
}

test('niedziela: kropka przy karcie Postęp, arkusz z liczbami tygodnia, zły wpis, zapis i tekst do skopiowania', async () => {
  const nd = '2026-12-27';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T15:00:00+01:00' });
  await kontekst.grantPermissions(['clipboard-read', 'clipboard-write']);
  await wpiszDoBazy(strona, tydzien1(nd));
  await naEkran(strona, 'dzis');
  // Ekran Dziś zostaje bez dodatków: o check-inie przypomina kropka przy karcie Postęp.
  assert.doesNotMatch(await tekst(strona), /check-in/i);
  assert.equal(await kropka(strona), 1, 'kropka przy karcie Postęp');
  await karta(strona, 'Postęp');
  const k = strona.locator('[data-checkin-karta]');
  assert.match(norm(await k.innerText()), /^Check-in tygodnia 1 Talia, uwagi i liczby tygodnia w jednym miejscu\. W tym tygodniu także ramię i klatka\. Zrób check-in$/);
  await k.getByRole('button', { name: 'Zrób check-in' }).click();
  const a = arkusz(strona); await a.waitFor();
  let t = norm(await a.innerText());
  assert.match(t, /^Check-in: tydzień 1 21–27\.12\.2026/);
  assert.doesNotMatch(t, /Tydzień jeszcze trwa/, 'w niedzielę tydzień jest do podsumowania');
  // Niedzielna wizyta jest jeszcze przed nami (trening wieczorem), więc arkusz mówi, że liczby się zmienią.
  assert.match(t, /Dzisiejszy dzień jest jeszcze otwarty: po wizycie liczby poniżej się zmienią\./);
  assert.match(t, /Talia w cm Na wysokości pępka, na wydechu, rano\./);
  assert.match(t, /Ramię w cm Klatka w cm Co 4 tygodnie\. Mierz zawsze w tym samym miejscu i o tej samej porze dnia\./);
  assert.match(t, /Zdjęcia zrobione Przód i bok, brzuch w napięciu i rozluźniony; rano, to samo światło i odległość\. Zostają w galerii telefonu\./);
  assert.match(t, /Liczby tygodnia Średnia masa 72,4 kg 3 pomiary Zaliczone dni 5 z 7 ciężkie sesje: 2 z 3 Najwyższa ocena poranna 4 baza 2, dni z objawami: 0 Spięcia brzucha 30 kg × 14, 13 maszyna/);
  await dobryUklad(strona, 'arkusz check-inu');
  // Zły wpis: arkusz zostaje, komunikat stoi przy polu, w bazie nic nie ma.
  await a.locator('input[name="talia"]').fill('20');
  await a.getByRole('button', { name: 'Zapisz check-in' }).click();
  assert.match(norm(await a.locator('.pole-blad').innerText()), /^Wpisz liczbę od 40 do 200 cm albo zostaw pole puste\.$/);
  assert.equal(await a.locator('input[name="talia"]').getAttribute('aria-invalid'), 'true');
  // Przycisk zapisu jest na dole arkusza, a pole na górze: po złym wpisie arkusz wraca do pola i ustawia w nim kursor.
  assert.equal(await a.locator('input[name="talia"]').evaluate((el) => el === document.activeElement), true, 'kursor wraca do pola ze złym wpisem');
  assert.equal(await a.locator('.pole-blad').evaluate((el) => { const r = el.getBoundingClientRect(), s = el.closest('.sheet').getBoundingClientRect(); return r.top >= s.top && r.bottom <= Math.min(s.bottom, window.innerHeight); }), true, 'komunikat o złym wpisie widać bez przewijania');
  assert.deepEqual((await zBazy(strona)).checkiny, []);
  // Poprawny wpis: przecinek, wszystkie pola, zdjęcia i uwagi.
  await a.locator('input[name="talia"]').fill('80,5');
  await a.locator('input[name="ramie"]').fill('31');
  await a.locator('input[name="klatka"]').fill('96');
  await a.getByRole('button', { name: /^Zdjęcia zrobione/ }).click();
  assert.equal(await a.getByRole('button', { name: /^Zdjęcia zrobione/ }).getAttribute('aria-pressed'), 'true');
  await a.locator('textarea[name="uwagi"]').fill('  Dobrze poszły wizyty lekkie.  ');
  await zapiszArkusz(strona);
  assert.match(norm(await strona.locator('.toast').innerText()), /^Check-in zapisany$/);
  const zapis = (await zBazy(strona)).checkiny;
  assert.equal(zapis.length, 1);
  assert.equal(typeof zapis[0].zapisano, 'number');
  assert.deepEqual({ ...zapis[0], zapisano: 0 }, { tydzien: '2026-12-21', talia: 80.5, ramie: 31, klatka: 96, uwagi: 'Dobrze poszły wizyty lekkie.', zdjecia: true, zapisano: 0 });
  // Po zapisie: kropka znika, karta mówi, co jest zapisane, i przypomina o kopii danych (żadnej jeszcze nie było).
  assert.equal(await kropka(strona), 0);
  t = norm(await k.innerText());
  assert.match(t, /^Check-in tygodnia 1 zapisany talia 80,5 cm, ramię 31 cm, klatka 96 cm/);
  assert.equal(await strona.locator('[data-przypomnienie-kopii]').count(), 1, 'przypomnienie o kopii przy check-inie');
  await k.getByRole('button', { name: 'Kopiuj do rozmowy' }).click();
  assert.equal(await strona.evaluate(() => navigator.clipboard.readText()), [
    'Check-in, tydzień 1 (21–27.12.2026)',
    '1. Średnia masa ciała: 72,4 kg (3 pomiary)',
    '2. Zaliczone dni: 5 z 7 (przed dzisiejszą wizytą); ciężkie sesje: 2 z 3',
    '3. Najwyższa ocena poranna: 4 (baza 2); dni z objawami: 0',
    'Talia: 80,5 cm',
    'Ramię: 31 cm; klatka: 96 cm',
    'Spięcia brzucha (maszyna): 30 kg × 14, 13',
    'Zdjęcia: zrobione',
    'Uwagi: Dobrze poszły wizyty lekkie.',
  ].join('\n'));
  assert.match(norm(await strona.locator('.toast').innerText()), /^Check-in skopiowany$/);
  // Jeden pomiar talii to jeszcze nie wykres: liczba i zdanie, kiedy wykres się pojawi.
  assert.match(await tekst(strona, '[data-wykres="talia"]'), /Talia 80,5 cm tydzień od 21 grudnia Wykres pojawi się po drugim pomiarze\./);
  await dobryUklad(strona, 'karta Postęp po check-inie');
  bezBledow(bledy); await kontekst.close();
});

test('dni zapasu i lista tygodni: check-in za miniony tydzień do środy, potem z listy; pusty check-in też się zapisuje', async () => {
  const pon = '2026-12-28';
  const a1 = await otworz({ czas: pon + 'T12:00:00+01:00' });
  await wpiszDoBazy(a1.strona, tydzien1(pon));
  await naEkran(a1.strona, 'dzis');
  assert.equal(await kropka(a1.strona), 1, 'w poniedziałek check-in minionego tygodnia jeszcze czeka');
  await karta(a1.strona, 'Postęp');
  assert.match(norm(await a1.strona.locator('[data-checkin-karta]').innerText()), /^Check-in tygodnia 1 Za miniony tydzień jeszcze go nie ma\. Liczby tygodnia są policzone, zostaje talia i uwagi\./);
  bezBledow(a1.bledy); await a1.kontekst.close();

  const czw = '2026-12-31';
  const { strona, kontekst, bledy } = await otworz({ czas: czw + 'T12:00:00+01:00' });
  await wpiszDoBazy(strona, tydzien1(czw));
  await naEkran(strona, 'dzis');
  assert.equal(await kropka(strona), 0, 'od czwartku nic nie czeka');
  await karta(strona, 'Postęp');
  assert.equal(await strona.locator('[data-checkin-karta]').count(), 0);
  const lista = strona.locator('[data-checkiny]');
  assert.match(norm(await lista.innerText()), /^Check-iny Tydzień 2 28\.12\.2026–3\.01\.2027 trwa, check-in w niedzielę Tydzień 1 21–27\.12\.2026 brak/);
  await lista.getByRole('button', { name: /^Tydzień 1/ }).click();
  const a = arkusz(strona); await a.waitFor();
  assert.match(norm(await a.innerText()), /^Check-in: tydzień 1 21–27\.12\.2026/);
  await zapiszArkusz(strona);
  const zapis = (await zBazy(strona)).checkiny;
  assert.deepEqual({ ...zapis[0], zapisano: 0 }, { tydzien: '2026-12-21', talia: null, ramie: null, klatka: null, uwagi: '', zdjecia: false, zapisano: 0 });
  assert.match(norm(await lista.innerText()), /Tydzień 1 21–27\.12\.2026 zapisany, bez pomiarów/);
  // Check-in zrobiony po czasie też da się skopiować do rozmowy: drugi przycisk arkusza zapisuje i kopiuje.
  await kontekst.grantPermissions(['clipboard-read', 'clipboard-write']);
  await lista.getByRole('button', { name: /^Tydzień 1/ }).click();
  await a.waitFor();
  await a.locator('input[name="talia"]').fill('80,5');
  await a.getByRole('button', { name: 'Zapisz i skopiuj do rozmowy' }).click();
  await a.waitFor({ state: 'detached' });
  await strona.locator('.toast', { hasText: 'skopiowany' }).waitFor();
  assert.match(norm(await strona.locator('.toast').innerText()), /^Check-in zapisany i skopiowany$/);
  const skopiowany = await strona.evaluate(() => navigator.clipboard.readText());
  assert.match(skopiowany, /^Check-in, tydzień 1 \(21–27\.12\.2026\)\n/);
  assert.match(skopiowany, /\n2\. Zaliczone dni: 5 z 7; ciężkie sesje: 2 z 3\nTalia: 80,5 cm$|\n2\. Zaliczone dni: 5 z 7; ciężkie sesje: 2 z 3\n3\. /);
  assert.match(skopiowany, /\nTalia: 80,5 cm\n/);
  assert.equal((await zBazy(strona)).checkiny[0].talia, 80.5);
  // Bieżący tydzień też da się otworzyć przed niedzielą: arkusz mówi, że tydzień jeszcze trwa.
  await lista.getByRole('button', { name: /^Tydzień 2/ }).click();
  await a.waitFor();
  assert.match(norm(await a.innerText()), /Tydzień jeszcze trwa: liczby poniżej obejmują dni do dziś\./);
  bezBledow(bledy); await kontekst.close();
});

test('drugi check-in: ramię i klatka dopiero za trzy tygodnie, wykres talii z dwóch punktów, zmiana i usunięcie', async () => {
  const nd = '2027-01-03';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T15:00:00+01:00' });
  await wpiszDoBazy(strona, tydzien1(nd, { checkiny: [{ tydzien: '2026-12-21', talia: 80.5, ramie: 31, klatka: 96, uwagi: '', zdjecia: true, zapisano: 1 }] }));
  await karta(strona, 'Postęp');
  const k = strona.locator('[data-checkin-karta]');
  // To niedziela tygodnia 2, więc w karcie stoi też przypomnienie o przeglądzie po 2 tygodniach.
  assert.match(norm(await k.innerText()), /^Check-in tygodnia 2 Talia, uwagi i liczby tygodnia w jednym miejscu\. Zrób check-in Koniec tygodnia 2: czas na przegląd po 2 tygodniach\. Otwórz przegląd$/);
  await k.getByRole('button', { name: 'Zrób check-in' }).click();
  const a = arkusz(strona); await a.waitFor();
  assert.equal(await a.locator('input[name="ramie"]').count(), 0, 'ramię i klatka nie wypadają w tym tygodniu');
  assert.match(norm(await a.innerText()), /Ramię i klatka: najbliższy pomiar za 3 tygodnie\. Wpisz teraz/);
  await a.getByRole('button', { name: /Wpisz teraz/ }).click();
  assert.equal(await a.locator('input[name="ramie"]').count(), 1);
  assert.equal(await a.locator('input[name="klatka"]').count(), 1);
  await a.locator('input[name="talia"]').fill('80');
  await a.locator('textarea[name="uwagi"]').fill('Święta, dwa dni bez siłowni.');
  await a.getByRole('button', { name: /^Zdjęcia zrobione/ }).click();
  await zapiszArkusz(strona);
  // Dwa pomiary: wykres z dwoma punktami, odczyt ostatniego i tabela z liczbami.
  const w = strona.locator('[data-wykres="talia"]');
  assert.equal(await w.locator('.wyk-pt').count(), 2);
  assert.match(norm(await w.locator('.wyk-odczyt').innerText()), /^80 cm tydzień od 28 grudnia$/);
  await w.locator('summary').click();
  assert.deepEqual((await w.locator('tbody tr').allInnerTexts()).map(norm), ['21.12.2026 80,5 cm', '28.12.2026 80 cm']);
  // Zmiana zapisanego check-inu z listy tygodni: pola są wypełnione tym, co zapisano.
  const lista = strona.locator('[data-checkiny]');
  assert.match(norm(await lista.innerText()), /Tydzień 2 28\.12\.2026–3\.01\.2027 zapisany, talia 80 cm Tydzień 1 21–27\.12\.2026 zapisany, talia 80,5 cm, ramię 31 cm, klatka 96 cm/);
  await lista.getByRole('button', { name: /^Tydzień 2/ }).click();
  await a.waitFor();
  assert.equal(await a.locator('input[name="talia"]').inputValue(), '80');
  assert.equal(await a.locator('textarea[name="uwagi"]').inputValue(), 'Święta, dwa dni bez siłowni.', 'uwagi wracają do arkusza');
  assert.equal(await a.getByRole('button', { name: /^Zdjęcia zrobione/ }).getAttribute('aria-pressed'), 'true', 'przełącznik zdjęć pamięta zapis');
  await a.locator('input[name="talia"]').fill('79.5');
  await zapiszArkusz(strona);
  let baza = (await zBazy(strona)).checkiny.sort((x, y) => (x.tydzien < y.tydzien ? -1 : 1));
  assert.deepEqual(baza.map((c) => [c.tydzien, c.talia]), [['2026-12-21', 80.5], ['2026-12-28', 79.5]]);
  assert.match(norm(await w.locator('.wyk-odczyt').innerText()), /^79,5 cm/);
  // Usunięcie wymaga drugiego dotknięcia; pierwsze tylko pyta.
  await lista.getByRole('button', { name: /^Tydzień 2/ }).click();
  await a.waitFor();
  await a.getByRole('button', { name: 'Usuń ten check-in' }).click();
  assert.equal((await zBazy(strona)).checkiny.length, 2, 'pierwsze dotknięcie niczego nie usuwa');
  await a.getByRole('button', { name: 'Tak, usuń check-in' }).click();
  await a.waitFor({ state: 'detached' });
  baza = (await zBazy(strona)).checkiny;
  assert.deepEqual(baza.map((c) => c.tydzien), ['2026-12-21']);
  assert.equal(await w.locator('.wyk-pt').count(), 0, 'po usunięciu zostaje jeden pomiar, czyli liczba bez wykresu');
  assert.equal(await kropka(strona), 1, 'check-in tygodnia znowu czeka');
  bezBledow(bledy); await kontekst.close();
});

test('wejścia do check-inu w niedzielę: z porannej oceny i z ekranu po wizycie; w trakcie tygodnia ich nie ma', async () => {
  const nd = '2026-12-27';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T09:00:00+01:00' });
  await wpiszDoBazy(strona, tydzien1(nd));
  await naEkran(strona, 'dzis');
  // Rano blok oceny jest otwarty. Odnośnik do check-inu stoi w wierszu z „Gotowe”, więc pojawia się po wpisaniu oceny.
  assert.equal(await strona.getByRole('button', { name: 'Check-in tygodnia' }).count(), 0);
  await strona.getByRole('button', { name: 'Ocena 2', exact: true }).click();
  await strona.getByRole('button', { name: 'Check-in tygodnia' }).click();
  const a = arkusz(strona); await a.waitFor();
  assert.match(norm(await a.innerText()), /^Check-in: tydzień 1/);
  await a.getByRole('button', { name: 'Zamknij' }).click();
  await a.waitFor({ state: 'detached' });
  await strona.getByRole('button', { name: 'Gotowe', exact: true }).click();
  // Po wizycie: cicha linia z przyciskiem; po zapisaniu check-inu znika.
  await calaWizyta(strona);
  const linia = strona.locator('[data-checkin-po]');
  assert.match(norm(await linia.innerText()), /^Niedziela: check-in tygodnia 1 jeszcze przed Tobą\. Zrób check-in$/);
  await linia.getByRole('button', { name: 'Zrób check-in' }).click();
  await a.waitFor();
  await dobryUklad(strona, 'arkusz check-inu na ekranie po wizycie');
  await zapiszArkusz(strona);
  await naEkran(strona, 'po');
  assert.equal(await linia.count(), 0);
  bezBledow(bledy); await kontekst.close();

  // Środa: żadnego z tych wejść.
  const sr = '2026-12-23';
  const b = await otworz({ czas: sr + 'T09:00:00+01:00' });
  await b.strona.getByRole('button', { name: 'Ocena 2', exact: true }).click();
  assert.equal(await b.strona.getByRole('button', { name: 'Check-in tygodnia' }).count(), 0);
  assert.equal(await kropka(b.strona), 0);
  bezBledow(b.bledy); await b.kontekst.close();
});

test('arkusz check-inu na małym ekranie w trybie jasnym; plan podstawowy mówi, kiedy wypada talia', async () => {
  const nd = '2027-01-03';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T15:00:00+01:00', motyw: 'light', szer: 375, wys: 667, wariant: 'podstawowy' });
  await wpiszDoBazy(strona, { ustawienia: ust(nd), checkiny: [{ tydzien: '2026-12-21', talia: 80.5, ramie: null, klatka: null, uwagi: '', zdjecia: false, zapisano: 1 }] });
  await karta(strona, 'Postęp');
  await dobryUklad(strona, 'karta Postęp, 375 px, tryb jasny');
  await strona.locator('[data-checkin-karta]').getByRole('button', { name: 'Zrób check-in' }).click();
  const a = arkusz(strona); await a.waitFor();
  const t = norm(await a.innerText());
  assert.match(t, /Talia w cm W planie podstawowym co 2 tygodnie: następny pomiar za tydzień\. Możesz wpisać także teraz\./);
  assert.equal(await a.locator('input[name="ramie"]').count(), 1, 'ramienia jeszcze nie mierzono, więc pole jest od razu');
  assert.match(t, /Średnia masa brak pomiarów Masę wpisujesz rano przy ocenie\./);
  assert.match(t, /Najwyższa ocena poranna brak ocen/);
  assert.doesNotMatch(t, /Spięcia brzucha/);
  await dobryUklad(strona, 'arkusz check-inu, 375 px, tryb jasny');
  bezBledow(bledy); await kontekst.close();
});

test('gdy telefon nie pozwala użyć schowka, tekst check-inu otwiera się w arkuszu do skopiowania ręcznie', async () => {
  const nd = '2026-12-27';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T15:00:00+01:00' });
  await wpiszDoBazy(strona, tydzien1(nd, { checkiny: [{ tydzien: '2026-12-21', talia: 80.5, ramie: null, klatka: null, uwagi: '', zdjecia: false, zapisano: 1 }] }));
  // Schowek odmawia (tak bywa w przeglądarce wbudowanej w inną aplikację).
  await strona.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('odmowa')); });
  await karta(strona, 'Postęp');
  await strona.locator('[data-checkin-karta]').getByRole('button', { name: 'Kopiuj do rozmowy' }).click();
  const a = strona.locator('.sheet[data-typ="tekst"]'); await a.waitFor();
  assert.match(norm(await a.innerText()), /^Check-in do skopiowania Telefon nie pozwolił skopiować od razu\./);
  const wartosc = await a.locator('textarea').inputValue();
  assert.match(wartosc, /^Check-in, tydzień 1 \(21–27\.12\.2026\)\n1\. Średnia masa ciała: 72,4 kg \(3 pomiary\)\n2\. Zaliczone dni: 5 z 7 \(przed dzisiejszą wizytą\)/);
  assert.match(wartosc, /\nTalia: 80,5 cm\n/);
  assert.equal(await a.locator('textarea').getAttribute('readonly'), '', 'tekstu nie da się przypadkiem zmienić');
  assert.ok(parseFloat(await a.locator('textarea').evaluate((el) => getComputedStyle(el).fontSize)) >= 16, 'krój pola co najmniej 16 px: mniejszy powiększa stronę na iPhonie');
  await dobryUklad(strona, 'arkusz z tekstem do skopiowania');
  // Druga próba z arkusza: nadal odmowa, arkusz zostaje i mówi, co zrobić.
  await a.getByRole('button', { name: 'Kopiuj', exact: true }).click();
  assert.match(norm(await strona.locator('.toast').innerText()), /^Zaznacz tekst i skopiuj go ręcznie$/);
  assert.equal(await a.count(), 1);
  bezBledow(bledy); await kontekst.close();
});

test('niezapisany wpis nie przepada: wraca po przypadkowym zamknięciu arkusza i po ponownym uruchomieniu aplikacji', async () => {
  const nd = '2026-12-27';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T15:00:00+01:00' });
  await wpiszDoBazy(strona, tydzien1(nd));
  await karta(strona, 'Postęp');
  const otworzArkusz = async () => { await strona.locator('[data-checkin-karta]').getByRole('button', { name: 'Zrób check-in' }).click(); await arkusz(strona).waitFor(); };
  await otworzArkusz();
  const a = arkusz(strona);
  assert.equal(await a.locator('[data-szkic]').count(), 0, 'nowy arkusz nie ma szkicu');
  await a.locator('input[name="talia"]').fill('81');
  await a.locator('textarea[name="uwagi"]').fill('Długa notatka, której szkoda byłoby stracić.');
  // Dotknięcie przyciemnionego tła zamyka arkusz bez zapisu. Sam wpis w polach (bez przełącznika) już jest w szkicu.
  await strona.locator('.scrim').click({ position: { x: 20, y: 20 } });
  await a.waitFor({ state: 'detached' });
  assert.deepEqual((await zBazy(strona)).checkiny, [], 'zamknięcie arkusza niczego nie zapisuje');
  await otworzArkusz();
  assert.equal(await a.locator('input[name="talia"]').inputValue(), '81');
  assert.equal(await a.locator('textarea[name="uwagi"]').inputValue(), 'Długa notatka, której szkoda byłoby stracić.');
  assert.equal(await a.getByRole('button', { name: /^Zdjęcia zrobione/ }).getAttribute('aria-pressed'), 'false');
  await a.getByRole('button', { name: /^Zdjęcia zrobione/ }).click();
  await strona.locator('.scrim').click({ position: { x: 20, y: 20 } });
  await a.waitFor({ state: 'detached' });
  await otworzArkusz();
  assert.match(norm(await a.locator('[data-szkic]').innerText()), /^Wróciły niezapisane wpisy z tego arkusza\. Odrzuć$/);
  assert.equal(await a.locator('input[name="talia"]').inputValue(), '81');
  assert.equal(await a.locator('textarea[name="uwagi"]').inputValue(), 'Długa notatka, której szkoda byłoby stracić.');
  assert.equal(await a.getByRole('button', { name: /^Zdjęcia zrobione/ }).getAttribute('aria-pressed'), 'true');
  // Ponowne uruchomienie aplikacji (telefon potrafi ją przeładować po powrocie z galerii zdjęć).
  await strona.reload();
  await strona.locator('.scr').waitFor();
  await karta(strona, 'Postęp');
  await otworzArkusz();
  assert.equal(await a.locator('textarea[name="uwagi"]').inputValue(), 'Długa notatka, której szkoda byłoby stracić.');
  // „Odrzuć” wraca do tego, co zapisane (tu: do pustego arkusza).
  await a.locator('[data-szkic]').getByRole('button', { name: 'Odrzuć' }).click();
  assert.equal(await a.locator('input[name="talia"]').inputValue(), '');
  assert.equal(await a.locator('textarea[name="uwagi"]').inputValue(), '');
  assert.equal(await a.locator('[data-szkic]').count(), 0);
  // Po zapisie szkic znika: ponownie otwarty arkusz pokazuje zapis, bez ramki o niezapisanych wpisach.
  await a.locator('input[name="talia"]').fill('80');
  await zapiszArkusz(strona);
  await strona.locator('[data-checkin-karta]').getByRole('button', { name: 'Zmień' }).click();
  await a.waitFor();
  assert.equal(await a.locator('input[name="talia"]').inputValue(), '80');
  assert.equal(await a.locator('[data-szkic]').count(), 0);
  bezBledow(bledy); await kontekst.close();
});

test('granica doby i pierwszy dzień aplikacji: check-in po północy należy do kończącego się tygodnia; instalacja w niedzielę nie liczy dni sprzed niej', async () => {
  // Poniedziałek 28.12, 1:30 w nocy: dla aplikacji trwa jeszcze niedziela 27.12.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-28T01:30:00+01:00' });
  await wpiszDoBazy(strona, tydzien1('2026-12-27'));
  await naEkran(strona, 'dzis');
  assert.equal(await kropka(strona), 1);
  await karta(strona, 'Postęp');
  assert.match(norm(await strona.locator('[data-checkin-karta]').innerText()), /^Check-in tygodnia 1 Talia, uwagi i liczby tygodnia w jednym miejscu\./, 'to nadal niedzielny check-in, nie zaległy');
  await strona.locator('[data-checkin-karta]').getByRole('button', { name: 'Zrób check-in' }).click();
  await arkusz(strona).waitFor();
  await zapiszArkusz(strona);
  assert.deepEqual((await zBazy(strona)).checkiny.map((c) => c.tydzien), ['2026-12-21']);
  // O 4:30 zaczyna się poniedziałek: check-in tygodnia 1 jest zapisany, więc nic nie czeka.
  await ustawCzas(strona, '2026-12-28T04:30:00+01:00');
  assert.equal(await kropka(strona), 0);
  bezBledow(bledy); await kontekst.close();

  // Instalacja w niedzielę: tydzień ma dla aplikacji jeden dzień i arkusz mówi to wprost.
  const b = await otworz({ czas: '2026-12-27T15:00:00+01:00' });
  await karta(b.strona, 'Postęp');
  await b.strona.locator('[data-checkin-karta]').getByRole('button', { name: 'Zrób check-in' }).click();
  await arkusz(b.strona).waitFor();
  const t = norm(await arkusz(b.strona).innerText());
  assert.match(t, /Aplikacja liczy ten tydzień od dnia instalacji: niedziela, 27 grudnia\./);
  assert.match(t, /Zaliczone dni 0 z 1 ciężkie sesje: 0 z 3/);
  assert.doesNotMatch(t, /0 z 7/);
  bezBledow(b.bledy); await b.kontekst.close();

  // Instalacja w rozruchu (piątek przed tygodniem 1): lista nie ma jeszcze żadnego tygodnia do check-inu.
  const c = await otworz({ czas: '2026-12-18T18:00:00+01:00' });
  await karta(c.strona, 'Postęp');
  assert.match(norm(await c.strona.locator('[data-checkiny]').innerText()), /^Check-iny Pierwszy check-in wypada w niedzielę tygodnia 1\.$/);
  assert.equal(await c.strona.locator('[data-checkiny] .ci-wiersz').count(), 0);
  bezBledow(c.bledy); await c.kontekst.close();
});

test('błąd w regułach check-inu nie odcina ekranu Dziś; przycisk „Gotowe” przy ocenie porannej ma pełną szerokość', async () => {
  const POCZATEK = 'export function stanCheckinu(ustawienia, dane, dzis, pierwszyDzien, opcje = {}) {';
  const { strona, kontekst } = await otworz({ czas: '2026-12-27T15:00:00+01:00', podmien: { 'js/logika/checkin.js': (z) => z.replace(POCZATEK, POCZATEK + ' throw new Error("test: awaria check-inu");') } });
  assert.equal(await strona.getByRole('button', { name: /^Zaczynam/ }).count(), 1, 'ekran Dziś działa mimo błędu');
  assert.equal(await kropka(strona), 0, 'przypomnienia po prostu nie ma');
  await karta(strona, 'Postęp');
  assert.match(await tekst(strona), /^Postęp/);
  assert.equal(await strona.locator('[data-checkin-karta]').count(), 0);
  await kontekst.close();

  // Zwykły dzień rano: wiersz pod oceną ma tylko „Gotowe”, na całą szerokość karty, jak przed check-inem.
  const b = await otworz({ czas: '2026-12-23T09:00:00+01:00' });
  await b.strona.getByRole('button', { name: 'Ocena 2', exact: true }).click();
  const gotowe = await b.strona.getByRole('button', { name: 'Gotowe', exact: true }).boundingBox();
  assert.ok(gotowe.width >= 300, 'szerokość „Gotowe”: ' + gotowe.width);
  bezBledow(b.bledy); await b.kontekst.close();
});

test('szkic należy do jednego tygodnia; podpowiedzi o pomiarach: najbliższy z dwóch i talia tylko wtedy, gdy wypada', async () => {
  // Niedziela tygodnia 3. Ramię zmierzone w tygodniu 1, klatka w tygodniu 2: najbliższy pomiar (ramię) za 2 tygodnie.
  const nd = '2027-01-10';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T15:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: ust(nd), wizyty: [A('2027-01-04'), L('2027-01-05'), B('2027-01-06')], checkiny: [
    { tydzien: '2026-12-21', talia: 80.5, ramie: 31, klatka: null, uwagi: '', zdjecia: false, zapisano: 1 }, { tydzien: '2026-12-28', talia: 80, ramie: null, klatka: 96, uwagi: 'zapisane uwagi', zdjecia: false, zapisano: 2 }] });
  await karta(strona, 'Postęp');
  await strona.locator('[data-checkin-karta]').getByRole('button', { name: 'Zrób check-in' }).click();
  const a = arkusz(strona); await a.waitFor();
  assert.match(norm(await a.innerText()), /Ramię i klatka: najbliższy pomiar za 2 tygodnie\. Wpisz teraz/);
  // Szkic zaczęty w arkuszu tygodnia 3 nie pojawia się w arkuszu tygodnia 2.
  await a.locator('textarea[name="uwagi"]').fill('szkic tygodnia trzeciego');
  await strona.locator('.scrim').click({ position: { x: 20, y: 20 } });
  await a.waitFor({ state: 'detached' });
  await strona.locator('[data-checkiny]').getByRole('button', { name: /^Tydzień 2/ }).click();
  await a.waitFor();
  assert.equal(await a.locator('[data-szkic]').count(), 0, 'szkic innego tygodnia nie wraca');
  assert.equal(await a.locator('textarea[name="uwagi"]').inputValue(), 'zapisane uwagi');
  assert.equal(await a.locator('input[name="talia"]').inputValue(), '80');
  await a.getByRole('button', { name: 'Zamknij' }).click();
  await a.waitFor({ state: 'detached' });
  bezBledow(bledy); await kontekst.close();

  // Plan podstawowy, poniedziałek po tygodniu 2: talia była tydzień wcześniej (wypada co 2 tygodnie), więc zostają uwagi.
  const pon = '2027-01-04';
  const b = await otworz({ czas: pon + 'T12:00:00+01:00', wariant: 'podstawowy' });
  await wpiszDoBazy(b.strona, { ustawienia: ust(pon), wizyty: [A('2026-12-28'), B('2026-12-30')], checkiny: [{ tydzien: '2026-12-21', talia: 80.5, ramie: 31, klatka: 96, uwagi: '', zdjecia: false, zapisano: 1 }] });
  await karta(b.strona, 'Postęp');
  assert.match(norm(await b.strona.locator('[data-checkin-karta]').innerText()), /^Check-in tygodnia 2 Za miniony tydzień jeszcze go nie ma\. Liczby tygodnia są policzone, zostają uwagi\. Zrób check-in/);
  bezBledow(b.bledy); await b.kontekst.close();

  // Plan codzienny, ten sam dzień: talia wypada co tydzień, więc karta o niej mówi.
  const c = await otworz({ czas: pon + 'T12:00:00+01:00' });
  await wpiszDoBazy(c.strona, { ustawienia: ust(pon), wizyty: [A('2026-12-28'), B('2026-12-30')], checkiny: [{ tydzien: '2026-12-21', talia: 80.5, ramie: 31, klatka: 96, uwagi: '', zdjecia: false, zapisano: 1 }] });
  await karta(c.strona, 'Postęp');
  assert.match(norm(await c.strona.locator('[data-checkin-karta]').innerText()), /Liczby tygodnia są policzone, zostaje talia i uwagi\./);
  bezBledow(c.bledy); await c.kontekst.close();
});

test('plan 5–16: karta, arkusz i lista check-inów numerują tydzień tak samo jak ekran Dziś', async () => {
  // Plan 1–4 od 21.12, plan 5–16 od 25.01 (tydzień później niż kalendarzowy tydzień 5). Niedziela 31.01 kończy jego pierwszy tydzień.
  const nd = '2027-01-31';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T15:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: ust(nd, { plan516Start: '2027-01-25', plan516Tryb: '3x' }) });
  await naEkran(strona, 'dzis');
  assert.match(await tekst(strona), /Tydzień 5 planu/);
  await karta(strona, 'Postęp');
  assert.match(norm(await strona.locator('[data-checkin-karta]').innerText()), /^Check-in tygodnia 5 /);
  assert.match(norm(await strona.locator('[data-checkiny] .ci-wiersz').first().innerText()), /^Tydzień 5 25–31\.01\.2027 do zrobienia dziś$/);
  await strona.locator('[data-checkin-karta]').getByRole('button', { name: 'Zrób check-in' }).click();
  await arkusz(strona).waitFor();
  const t = norm(await arkusz(strona).innerText());
  assert.match(t, /^Check-in: tydzień 5 25–31\.01\.2027/);
  assert.match(t, /Zaliczone dni 0 z \d sesje rdzenia: 0 z 3/);
  bezBledow(bledy); await kontekst.close();
});
