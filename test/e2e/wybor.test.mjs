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

// ---------------------------------------------------------------------------------------------------------------------
// Interfejs: odnośnik „Inny plan na dziś”, arkusz wyboru, ustawienia planu 5–16, warianty slotu
// ---------------------------------------------------------------------------------------------------------------------
const h1 = (strona) => strona.locator('.hero h1').innerText();
async function otworzWybor(strona) {
  await strona.getByRole('button', { name: 'Inny plan na dziś' }).click();
  const arkusz = strona.locator('.sheet[data-typ="plan"]');
  await arkusz.waitFor();
  return arkusz;
}
const opcje = (arkusz) => arkusz.locator('.opt b').allInnerTexts();
const wybrana = (arkusz) => arkusz.locator('.opt[aria-pressed="true"] b').innerText();
const miejsce = (arkusz, nazwa) => arkusz.locator('.seg button', { hasText: new RegExp('^' + nazwa) });
const gotowe = async (strona, arkusz) => { await arkusz.getByRole('button', { name: 'Gotowe' }).click(); await arkusz.waitFor({ state: 'detached' }); };
/** Ocena poranna: cztery oceny dające bazę 2 i dzisiejsza. */
const oceny = (dzis, wartosc) => ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'].map((dzien) => ({ dzien, ocena: 2, flaga: false, masa: null }))
  .concat([{ dzien: dzis, ocena: wartosc, flaga: false, masa: null }]);
const naDzis = async (strona) => { await strona.evaluate(() => { location.hash = '#/dzis'; }); await naEkran(strona, 'dzis'); };
const kratkaDnia = (strona, n) => strona.locator('.weekstrip .wday').nth(n).locator('.cell').getAttribute('class');

test('dzień lekki: wybór domu jednym arkuszem, wizyta domowa daje kratkę „dom”, „Jak w planie” cofa wybór', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-22T18:00:00+01:00' });
  assert.equal(await h1(strona), 'Wizyta L1');
  const arkusz = await otworzWybor(strona);
  assert.match(await arkusz.innerText(), /Plan na dziś/); assert.match(await arkusz.innerText(), /Wybór dotyczy tylko dzisiejszego dnia/);
  assert.deepEqual(await opcje(arkusz), ['Wizyta L1', 'Wersja skrócona']);
  assert.equal(await wybrana(arkusz), 'Wizyta L1');
  assert.equal(await miejsce(arkusz, 'Siłownia').getAttribute('aria-pressed'), 'true');
  assert.equal(await arkusz.getByRole('button', { name: 'Jak w planie' }).count(), 0, 'nie ma czego cofać');
  await dobryUklad(strona, 'arkusz planu na dziś');
  // Dom: plan podaje walking pad i dead bug jako zamiennik wizyty L.
  await miejsce(arkusz, 'Dom').click();
  assert.equal(await miejsce(arkusz, 'Dom').getAttribute('aria-pressed'), 'true');
  assert.match(await arkusz.innerText(), /W domu zamiast wizyty L1: walking pad 20–40 min, potem 1 ćwiczenie, 1 seria/);
  assert.match(await arkusz.innerText(), /Dead bug/);
  // Zdania w opisie wyboru są rozdzielone kropką, a po skrócie dnia nie ma drugiej kropki.
  assert.match(await arkusz.innerText(), /Ok\. 30 min\. Dzień zaliczony jako wizyta w domu\./);
  assert.match(await arkusz.innerText(), /Ciężkie sesje w tym planie: pon\., śr\. i pt\. Wybór możesz zmieniać do startu wizyty\./);
  assert.doesNotMatch(await arkusz.innerText(), /\.\./);
  assert.equal(await h1(strona), 'Walking pad i dead bug');
  // „Jak w planie” wraca do wizyty z harmonogramu; drugi wybór zostaje.
  await arkusz.getByRole('button', { name: 'Jak w planie' }).click();
  assert.equal(await h1(strona), 'Wizyta L1');
  assert.equal(await miejsce(arkusz, 'Siłownia').getAttribute('aria-pressed'), 'true');
  await miejsce(arkusz, 'Dom').click();
  await dobryUklad(strona, 'arkusz planu po wyborze domu');
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Walking pad i dead bug');
  assert.match(await tekst(strona), /W domu zamiast wizyty L1/);
  assert.doesNotMatch(await tekst(strona, '.hero'), /do wyjścia|Koniec ok\./, 'wizyta w domu nie ma odliczania do wyjścia');
  assert.deepEqual(await strona.locator('.exlist .exrow-t b').allInnerTexts(), ['Dead bug']);
  await dobryUklad(strona, 'Dziś po wyborze domu');
  // Wizyta: walking pad, jedna seria dead buga, koniec.
  await calaWizyta(strona);
  const b = await zBazy(strona), w = b.wizyty[0];
  assert.deepEqual([w.sesja, w.nazwa, w.rodzaj, w.miejsce, w.zamiast, w.kolejka, w.stan, w.plan, w.zr, w.ws], ['DOM_L', 'Walking pad i dead bug', 'dom', 'dom', 'Wizyta L1', null, 'pelna', '1-4', 1, 1]);
  assert.deepEqual(b.ustawienia.find((x) => x.klucz === 'wybor:2026-12-22').wartosc, { co: 'plan', gdzie: 'dom' });
  await strona.getByRole('button', { name: 'Zobacz regularność' }).click(); await naEkran(strona, 'regularnosc');
  assert.match(await kratkaDnia(strona, 1), /s-W/);
  // Po wizycie wyboru już nie ma: działa do startu.
  await karta(strona, 'Dziś');
  assert.equal(await strona.getByRole('button', { name: 'Inny plan na dziś' }).count(), 0);
  // Następnego dnia plan wraca do harmonogramu.
  await ustawCzas(strona, '2026-12-23T18:00:00+01:00');
  assert.equal(await h1(strona), 'Sesja A');
  bezBledow(bledy); await kontekst.close();
});

test('dzień ciężki w domu: Dom D zamiast Sesji A liczy się jak sesja z kolejki', async () => {
  const { strona, kontekst, bledy } = await otworz();
  const arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Sesja A', 'Wersja skrócona']);
  await miejsce(arkusz, 'Dom').click();
  assert.match(await arkusz.innerText(), /W domu zamiast Sesji A: 8 ćwiczeń, 16 serii, ok\. 30 min/);
  assert.match(await arkusz.innerText(), /liczy się jak sesja z kolejki/);
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Dom D');
  assert.equal(await strona.locator('.exlist .exrow-t b').first().innerText(), 'Dead bug');
  assert.doesNotMatch(await tekst(strona), /zadanie zero/);
  await calaWizyta(strona, { ciezar: '8' });
  const b = await zBazy(strona), w = b.wizyty[0];
  assert.deepEqual([w.sesja, w.rodzaj, w.miejsce, w.zamiast, w.kolejka, w.stan, w.zr, w.ws], ['DOM_D', 'dom', 'dom', 'Sesja A', 0, 'pelna', 16, 16]);
  // Środa: kolejka poszła dalej.
  await ustawCzas(strona, '2026-12-23T18:00:00+01:00'); await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja B');
  bezBledow(bledy); await kontekst.close();
});

test('wersja skrócona na żądanie: zapis, powrót sesji do kolejki i rezerwa 2 dni w tygodniu', async () => {
  const { strona, kontekst, bledy } = await otworz();
  const arkusz = await otworzWybor(strona);
  await arkusz.locator('.opt[data-co="skrot"]').click();
  assert.equal(await wybrana(arkusz), 'Wersja skrócona');
  assert.match(await arkusz.innerText(), /Rezerwa: wykorzystane 0 z 2 w tym tygodniu/);
  assert.match(await arkusz.innerText(), /Sesja A wraca do kolejki/);
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Wersja skrócona');
  assert.match(await tekst(strona), /Zamiast Sesji A: bieżnia 15–20 min i 1 seria/);
  await calaWizyta(strona);
  assert.match(await tekst(strona), /Sesja A wraca do kolejki na środę\./);
  let b = await zBazy(strona);
  assert.deepEqual([b.wizyty[0].stan, b.wizyty[0].tryb, b.wizyty[0].naZadanie, b.wizyty[0].zReguly, b.wizyty[0].kolejka, b.wizyty[0].zr], ['skrocona', 'skrot', true, false, null, 1]);
  // Wtorek: druga wersja skrócona wpisana prosto do bazy. Środa: rezerwa wykorzystana, a Sesja A wróciła do kolejki.
  await ustawCzas(strona, '2026-12-23T18:00:00+01:00');
  await wpiszDoBazy(strona, { wizyty: [gotowaWizyta('2026-12-22', { sesja: 'CODZ_L1', nazwa: 'Wizyta L1', rodzaj: 'lekka', kolejka: null, stan: 'skrocona', tryb: 'skrot', naZadanie: true, zr: 1, ws: 1, plan: '1-4', miejsce: 'silownia' })] });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  const sr = await otworzWybor(strona), skrot = sr.locator('.opt[data-co="skrot"]');
  assert.equal(await skrot.isDisabled(), true);
  assert.match(await skrot.innerText(), /Rezerwa wersji skróconej na ten tydzień jest wykorzystana \(2 z 2\)/);
  assert.equal(await wybrana(sr), 'Sesja A');
  // Następny poniedziałek: rezerwa jest nowa.
  await gotowe(strona, sr);
  await ustawCzas(strona, '2026-12-28T18:00:00+01:00');
  const pon = await otworzWybor(strona);
  assert.equal(await pon.locator('.opt[data-co="skrot"]').isDisabled(), false);
  bezBledow(bledy); await kontekst.close();
});

test('ocena poranna ma pierwszeństwo: przy bazie + 3 arkusz pokazuje tylko to, co z niej wynika', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-22T18:00:00+01:00' });
  await wpiszDoBazy(strona, { oceny: oceny('2026-12-22', 5), ustawienia: { 'wybor:2026-12-22': { co: 'skrot', gdzie: 'silownia' } } });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sama bieżnia');
  const arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Sama bieżnia']);
  assert.match(await arkusz.innerText(), /Ocena poranna skraca dziś wizytę/);
  await miejsce(arkusz, 'Dom').click();
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Walking pad');
  assert.match(await tekst(strona), /Możesz też odpocząć/);
  bezBledow(bledy); await kontekst.close();
});

test('plan podstawowy: wtorek od poziomu 3 to Dom D albo walking pad, bez wyboru miejsca', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-05T18:00:00+01:00', wariant: 'podstawowy' });
  const ciezkie = [];
  for (const pon of ['2026-12-21', '2026-12-28']) for (const [d, k] of [[0, 0], [3, 1], [5, 0]]) {
    const dzien = new Date(Date.parse(pon + 'T12:00:00Z') + d * 864e5).toISOString().slice(0, 10);
    ciezkie.push(gotowaWizyta(dzien, { sesja: k ? 'PODST_B' : 'PODST_A', kolejka: k, plan: '1-4', miejsce: 'silownia', zr: 12, ws: 12 }));
  }
  await wpiszDoBazy(strona, { wizyty: ciezkie });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Dom D');
  const arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Dom D', 'Wersja skrócona', 'Walking pad']);
  assert.equal(await arkusz.locator('.seg').count(), 0, 'jedno miejsce: nie ma czego wybierać');
  await arkusz.locator('.opt[data-co="chod"]').click();
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Walking pad');
  assert.match(await tekst(strona), /20–40 min/);
  // Środa wolna: nie ma odnośnika.
  await ustawCzas(strona, '2027-01-06T18:00:00+01:00');
  assert.equal(await h1(strona), 'Dziś wolne');
  assert.equal(await strona.getByRole('button', { name: 'Inny plan na dziś' }).count(), 0);
  bezBledow(bledy); await kontekst.close();
});

test('Ustawienia: plan 5–16 włącza się datą poniedziałku i trybem, a wyłącza jednym przyciskiem', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await strona.getByRole('button', { name: 'Ustawienia' }).click(); await naEkran(strona, 'ustawienia');
  const dzial = strona.locator('section[data-dzial="plan516"]');
  assert.match(await dzial.innerText(), /Plan 5–16/); assert.match(await dzial.innerText(), /Wyłączony/);
  assert.match(await dzial.innerText(), /Według kalendarza planu 1–4 tydzień 5 zaczyna się 18 stycznia 2027/);
  const data = dzial.locator('input[type="date"]');
  assert.equal(await data.inputValue(), '');
  // Środa zamienia się na poniedziałek tego tygodnia.
  await data.fill('2027-01-20'); await data.blur();
  assert.equal(await data.inputValue(), '2027-01-18');
  assert.match(await dzial.innerText(), /Wybierz tryb tygodnia/);
  await dzial.locator('.seg button', { hasText: /^3×/ }).click();
  assert.match(await dzial.innerText(), /Zacznie działać 18 stycznia 2027/);
  await dobryUklad(strona, 'ustawienia planu 5–16');
  let b = await zBazy(strona);
  assert.equal(b.ustawienia.find((x) => x.klucz === 'plan516Start').wartosc, '2027-01-18');
  assert.equal(b.ustawienia.find((x) => x.klucz === 'plan516Tryb').wartosc, '3x');
  // Do dnia startu działa plan 1–4.
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click(); await naEkran(strona, 'dzis');
  assert.equal(await h1(strona), 'Sesja A'); assert.match(await tekst(strona), /Tydzień 1 planu/);
  // W dniu startu: tydzień 5, blok 1.
  await ustawCzas(strona, '2027-01-18T18:00:00+01:00');
  assert.match(await tekst(strona), /Tydzień 5 planu, blok 1/);
  assert.match(await tekst(strona), /6 ćwiczeń, 17 serii/);
  await strona.getByRole('button', { name: 'Ustawienia' }).click(); await naEkran(strona, 'ustawienia');
  assert.match(await dzial.innerText(), /Działa: tydzień 5, blok 1, tryb 3×/);
  // Zmiana trybu nie zmienia tygodnia; wyłączenie wraca do planu 1–4.
  await dzial.locator('.seg button', { hasText: /^Codzienny/ }).click();
  assert.match(await dzial.innerText(), /Działa: tydzień 5, blok 1, tryb codzienny/);
  await dzial.getByRole('button', { name: 'Wyłącz plan 5–16' }).click();
  assert.match(await dzial.innerText(), /Wyłączony/);
  b = await zBazy(strona);
  assert.equal(b.ustawienia.some((x) => x.klucz === 'plan516Start' || x.klucz === 'plan516Tryb'), false);
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click(); await naEkran(strona, 'dzis');
  assert.match(await tekst(strona), /Tydzień 5 planu/); assert.doesNotMatch(await tekst(strona), /blok/);
  bezBledow(bledy); await kontekst.close();
});

test('plan 5–16 w domu: warianty domowe, zamiana wariantu w slocie i zapamiętanie go dla sesji', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: START516 + 'T18:00:00+01:00' });
  await wpiszDoBazy(strona, plan516('3x'));
  await naDzis(strona);
  const arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Sesja A', 'Wersja skrócona']);
  await miejsce(arkusz, 'Dom').click();
  assert.match(await arkusz.innerText(), /W domu: 6 ćwiczeń, 17 serii, ok\. 53 min/);
  assert.match(await arkusz.innerText(), /ta sama sesja z wariantami domowymi/);
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Sesja A');
  assert.deepEqual(await strona.locator('.exlist .exrow-t b').allInnerTexts(), ['Spięcia brzucha z hantlem', 'Pompki na podłodze', 'Pullover z hantlem', 'Wznosy bokiem', 'Prostowanie ramienia nad głową', 'Przysiad z hantlem']);
  assert.match(await strona.locator('.exlist .exrow').nth(1).innerText(), /3 serie, 8–30 powt\., RIR 2/);
  await strona.getByRole('button', { name: 'Zaczynam' }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60); await strona.getByRole('button', { name: 'Walking pad zrobiony' }).click();
  // Ćwiczenie w leżeniu z planu 5–16 też ma przypomnienie o powolnym wstawaniu.
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Spięcia brzucha z hantlem');
  assert.match(await tekst(strona), /wstawaj powoli/);
  for (let i = 0; i < 3; i++) { await zrobione(strona, '6'); if (await strona.getByRole('button', { name: 'Pomiń' }).count()) await pomin(strona); }
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Pompki na podłodze');
  assert.match(await tekst(strona), /potem nogi na podwyższeniu/);
  // Inny wariant ze slotu: wyciskanie hantli na podłodze. Zostaje liczba serii i RIR, zakres do 30.
  await strona.getByRole('button', { name: 'Inny wariant' }).click();
  const zamiana = strona.locator('.sheet[data-typ="zamien"]'); await zamiana.waitFor();
  assert.deepEqual(await zamiana.locator('.opt b').allInnerTexts(), ['Zrób później', 'Wyciskanie hantli na podłodze']);
  await dobryUklad(strona, 'arkusz wariantów slotu');
  await zamiana.locator('.opt', { hasText: 'Wyciskanie hantli na podłodze' }).click();
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Wyciskanie hantli na podłodze');
  assert.match(await tekst(strona), /Seria 1 z 3, cel 8–30 powt\., RIR 2/);
  // Zamiana jest na dziś; „Zapamiętaj” robi z niej stały wariant tej sesji w domu.
  let b = await zBazy(strona);
  assert.equal(b.ustawienia.some((x) => x.klucz.startsWith('w516:')), false);
  await strona.getByRole('button', { name: 'Inny wariant' }).click(); await zamiana.waitFor();
  await zamiana.getByRole('button', { name: /Zapamiętaj ten wariant/ }).click();
  b = await zBazy(strona);
  assert.equal(b.ustawienia.find((x) => x.klucz === 'w516:A:KL_PRESS:dom').wartosc, 'T31:wyciskanie');
  await zamiana.getByRole('button', { name: 'Zamknij' }).click();
  await dokonczSerie(strona, { ciezar: '8' });
  await strona.getByRole('button', { name: 'Zakończ wizytę', exact: true }).click(); await naEkran(strona, 'po');
  b = await zBazy(strona);
  const w = b.wizyty[0];
  assert.deepEqual([w.sesja, w.rodzaj, w.miejsce, w.kolejka, w.stan, w.zr, w.ws], ['516_A', 'ciezka', 'dom', 0, 'pelna', 17, 17]);
  assert.deepEqual(b.serie.filter((s) => s.slot === 'KL_PRESS').map((s) => s.cwiczenie + ':' + s.wariant), ['T31:wyciskanie', 'T31:wyciskanie', 'T31:wyciskanie']);
  await strona.getByRole('button', { name: 'Zobacz regularność' }).click(); await naEkran(strona, 'regularnosc');
  assert.match(await kratkaDnia(strona, 0), /s-W/);
  assert.match(await tekst(strona), /Tydzień jest ukończony od 2 sesji rdzenia/);
  // Za tydzień w domu ten sam wariant jest już w planie sesji A (po B i C z kolejki wypada znowu A).
  await ustawCzas(strona, '2027-01-27T18:00:00+01:00');
  await wpiszDoBazy(strona, { wizyty: [gotowaWizyta('2027-01-21', { plan: '5-16', sesja: '516_B', nazwa: 'Sesja B', kolejka: 1 }), gotowaWizyta('2027-01-23', { plan: '5-16', sesja: '516_C', nazwa: 'Sesja C', kolejka: 2 })],
    ustawienia: { 'wybor:2027-01-27': { co: 'rdzen', gdzie: 'dom' } } });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  assert.equal(await strona.locator('.exlist .exrow-t b').nth(1).innerText(), 'Wyciskanie hantli na podłodze');
  bezBledow(bledy); await kontekst.close();
});

test('plan 5–16: sesja rdzenia przesunięta na dzień bez sesji, deload i koniec planu', async () => {
  // Wtorek tygodnia 5 w trybie 3×: poniedziałkowa sesja A przepadła.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-19T18:00:00+01:00' });
  await wpiszDoBazy(strona, plan516('3x'));
  await naDzis(strona);
  assert.equal(await h1(strona), 'Walking pad');
  assert.match(await tekst(strona), /Dziś możesz też mieć wolne/);
  const arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Walking pad', 'Sesja A dziś']);
  assert.equal(await arkusz.locator('.seg').count(), 0, 'walking pad jest tylko w domu');
  await arkusz.locator('.opt[data-co="rdzen"]').click();
  assert.equal(await miejsce(arkusz, 'Siłownia').getAttribute('aria-pressed'), 'true');
  assert.match(await arkusz.innerText(), /Sesja rdzenia przesunięta na dziś: 6 ćwiczeń, 17 serii/);
  assert.match(await arkusz.innerText(), /Tryb 3×: sesje rdzenia w pon\., czw\. i sob\. Następna z kolejki: Sesja A\./);
  assert.match(await arkusz.innerText(), /ok\. 68 min\. Jutro nie wypadnie druga sesja rdzenia pod rząd\./);
  assert.doesNotMatch(await arkusz.innerText(), /\.\./);
  await dobryUklad(strona, 'arkusz planu: przesunięta sesja rdzenia');
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Sesja A');
  assert.match(await tekst(strona, '.hero'), /wyjście z domu|do wyjścia|Wyjście/, 'sesja na siłowni ma godziny wyjścia');
  // Deload: tydzień 8, sesja A ma 12 serii zamiast 17.
  await ustawCzas(strona, '2027-02-08T18:00:00+01:00');
  assert.match(await tekst(strona), /Tydzień 8 planu, blok 1, deload/);
  assert.match(await tekst(strona), /6 ćwiczeń, 12 serii/);
  assert.match(await tekst(strona), /Deload: mniej serii i RIR 4, ciężary bez zmian/);
  // Pierwszy tydzień bloku 2: karta mówi, co się zmienia.
  await ustawCzas(strona, '2027-02-15T18:00:00+01:00');
  assert.match(await tekst(strona), /Tydzień 9 planu, blok 2/);
  assert.match(await tekst(strona), /Blok 2: więcej serii/);
  // Po tygodniu 16 aplikacja prowadzi dalej i mówi, że plan się skończył.
  await ustawCzas(strona, '2027-04-12T18:00:00+01:00');
  assert.match(await tekst(strona), /Plan 5–16 ukończony/);
  assert.equal(await h1(strona), 'Sesja A');
  assert.match(await tekst(strona), /następny plan jest do ustalenia/);
  bezBledow(bledy); await kontekst.close();
});

test('plan 5–16 na siłowni: „Zajęta?” pokazuje warianty slotu, najpierw siłowniane, potem domowe', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: START516 + 'T21:15:00+01:00' });
  await wpiszDoBazy(strona, plan516('codzienny'));
  await naDzis(strona);
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60); await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  for (let i = 0; i < 3; i++) { await zrobione(strona, '30'); if (await strona.getByRole('button', { name: 'Pomiń' }).count()) await pomin(strona); }
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Wyciskanie na maszynie');
  await strona.getByRole('button', { name: 'Zajęta?' }).click();
  const zamiana = strona.locator('.sheet[data-typ="zamien"]'); await zamiana.waitFor();
  assert.deepEqual(await zamiana.locator('.opt b').allInnerTexts(), ['Zrób później', 'Wyciskanie hantli na skosie', 'Wyciskanie na maszynie na talerze', 'Pompki na podłodze', 'Wyciskanie hantli na podłodze']);
  assert.match(await zamiana.locator('.opt', { hasText: 'Pompki na podłodze' }).innerText(), /wariant domowy/);
  // Uwaga z planu mówi nazwą ćwiczenia, nie numerem karty.
  assert.match(await zamiana.innerText(), /Uwaga z planu: domyślnie wyciskanie na maszynie\./);
  await zamiana.locator('.opt', { hasText: 'Wyciskanie hantli na skosie' }).click();
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Wyciskanie hantli na skosie');
  assert.match(await tekst(strona), /Seria 1 z 3, cel 8–12 powt\., RIR 2/);
  // Powrót do wariantu z planu jest na tej samej liście.
  await strona.getByRole('button', { name: 'Zajęta?' }).click(); await zamiana.waitFor();
  assert.equal((await zamiana.locator('.opt b').allInnerTexts())[1], 'Wyciskanie na maszynie');
  await zamiana.getByRole('button', { name: 'Zamknij' }).click();
  // Wtorek w trybie codziennym: wizyta lekka z planu 5–16 mówi, kiedy są sesje rdzenia.
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click(); await naEkran(strona, 'dzis');
  await strona.getByRole('button', { name: 'Usuń zapis tej wizyty' }).click();
  await minelo(strona, 1); await strona.getByRole('button', { name: 'Usuń zapis', exact: true }).click(); await naEkran(strona, 'dzis');
  await ustawCzas(strona, '2027-01-19T18:00:00+01:00');
  assert.equal(await h1(strona), 'Wizyta L1');
  assert.match(await tekst(strona), /Dzień lekki z planu: 2 ćwiczenia, 4 serie, ok\. 53 min\. Sesje rdzenia są w pon\., śr\. i pt\./);
  const arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Wizyta L1', 'Wersja skrócona', 'Sesja A dziś']);
  bezBledow(bledy); await kontekst.close();
});

test('plan 5–16: wersja skrócona zamiast sesji rdzenia zalicza dzień, a sesja wraca na najbliższy dzień rdzenia', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: START516 + 'T21:15:00+01:00' });
  await wpiszDoBazy(strona, plan516('3x'));
  await naDzis(strona);
  const arkusz = await otworzWybor(strona);
  await arkusz.locator('.opt[data-co="skrot"]').click();
  assert.match(await arkusz.innerText(), /Sesja A wraca do kolejki, dzień zaliczony\. Rezerwa: wykorzystane 0 z 2 w tym tygodniu\./);
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Wersja skrócona');
  assert.match(await tekst(strona), /Zamiast Sesji A: bieżnia 15–20 min i 1 seria, spięcia brzucha\. Ok\. 25 min\./);
  await calaWizyta(strona);
  assert.match(await tekst(strona), /Wersja skrócona zaliczona/);
  assert.match(await tekst(strona), /Sesja A wraca do kolejki na czwartek\./);
  const b = await zBazy(strona), w = b.wizyty[0];
  assert.deepEqual([w.plan, w.sesja, w.sesja516, w.stan, w.tryb, w.naZadanie, w.kolejka, w.zr, w.ws], ['5-16', '516_A', 'A', 'skrocona', 'skrot', true, null, 1, 1]);
  await strona.getByRole('button', { name: 'Zobacz regularność' }).click(); await naEkran(strona, 'regularnosc');
  assert.match(await kratkaDnia(strona, 0), /s-S/);
  // Czwartek: z kolejki nadal wypada sesja A.
  await ustawCzas(strona, '2027-01-21T18:00:00+01:00'); await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  bezBledow(bledy); await kontekst.close();
});
