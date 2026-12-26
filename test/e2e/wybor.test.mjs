// Testy w przeglądarce: wybór planu na dziś (siłownia albo dom, ciężka sesja z kolejki, wersja skrócona) i plan 5–16.
// Uruchomienie: node tools/build-app.mjs && node --test "test/e2e/*.test.mjs"
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { otworz, zamknijSrodowisko, ustawCzas, minelo, zrobione, dokonczSerie, calaWizyta, zBazy, uklad, naEkran, karta, pomin, wpiszDoBazy, gotowaWizyta, przezPowrot } from './pomoc.mjs';

after(zamknijSrodowisko);

const tekst = (strona, sel = '.scr') => strona.locator(sel).innerText();
const norm = (t) => t.replace(/\s+/g, ' ').trim();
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

test('dzień lekki: wybór domu jednym arkuszem daje wizytę L1 w wersji domowej z kratką wizyty, „Jak w planie” cofa wybór', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-22T18:00:00+01:00' });
  assert.equal(await h1(strona), 'Wizyta L1');
  const arkusz = await otworzWybor(strona);
  assert.match(await arkusz.innerText(), /Plan na dziś/); assert.match(await arkusz.innerText(), /Wybór dotyczy tylko dzisiejszego dnia/);
  assert.deepEqual(await opcje(arkusz), ['Wizyta L1', 'Sesja A', 'Wersja skrócona']);
  assert.equal(await wybrana(arkusz), 'Wizyta L1');
  assert.equal(await miejsce(arkusz, 'Siłownia').getAttribute('aria-pressed'), 'true');
  assert.equal(await arkusz.getByRole('button', { name: 'Jak w planie' }).count(), 0, 'nie ma czego cofać');
  await dobryUklad(strona, 'arkusz planu na dziś');
  // Dom: ta sama wizyta L1 na sprzęcie domowym (dokument autora planu z 26.12.2026).
  await miejsce(arkusz, 'Dom').click();
  assert.equal(await miejsce(arkusz, 'Dom').getAttribute('aria-pressed'), 'true');
  assert.match(await arkusz.innerText(), /Dzień lekki z planu, w domu: 3 ćwiczenia, 4 serie, ok\. 55 min\. Ciężkie sesje są w pon\., śr\. i pt\./);
  assert.match(await arkusz.innerText(), /Spięcia brzucha z obciążeniem, Deska bokiem, Wznosy bokiem z hantlami\./);
  assert.match(await arkusz.innerText(), /Ciężkie sesje w tym planie: pon\., śr\. i pt\. Wybór możesz zmieniać do startu wizyty\./);
  assert.doesNotMatch(await arkusz.innerText(), /\.\./);
  assert.equal(await h1(strona), 'Wizyta L1');
  // „Jak w planie” wraca do wizyty z harmonogramu; drugi wybór zostaje.
  await arkusz.getByRole('button', { name: 'Jak w planie' }).click();
  assert.equal(await miejsce(arkusz, 'Siłownia').getAttribute('aria-pressed'), 'true');
  await miejsce(arkusz, 'Dom').click();
  await dobryUklad(strona, 'arkusz planu po wyborze domu');
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Wizyta L1');
  assert.match(await tekst(strona, '.hero'), /Dzień lekki z planu, w domu/);
  assert.match(await tekst(strona, '.hero'), /Twój wybór na dziś \(plan z harmonogramu: Wizyta L1 na siłowni\)/);
  assert.doesNotMatch(await tekst(strona, '.hero'), /do wyjścia|Wyjście/, 'wizyta w domu nie ma odliczania do wyjścia');
  assert.match(await tekst(strona, '.hero'), /start w domu, za 3 h 50 min/, 'w domu jest godzina startu (bez dojścia)');
  assert.match(await tekst(strona, '.hero'), /Koniec ok\./);
  assert.deepEqual(await strona.locator('.exlist .exrow-t b').allInnerTexts(), ['Spięcia brzucha z obciążeniem', 'Deska bokiem', 'Wznosy bokiem z hantlami']);
  await dobryUklad(strona, 'Dziś po wyborze domu');
  // Wizyta: walking pad i trzy ćwiczenia; zapis to wizyta L1 zrobiona w domu.
  await calaWizyta(strona);
  const b = await zBazy(strona), w = b.wizyty[0];
  assert.deepEqual([w.sesja, w.nazwa, w.rodzaj, w.miejsce, w.zamiast, w.kolejka, w.stan, w.plan, w.zr, w.ws], ['CODZ_L1', 'Wizyta L1', 'lekka', 'dom', null, null, 'pelna', '1-4', 4, 4]);
  assert.deepEqual(b.ustawienia.find((x) => x.klucz === 'wybor:2026-12-22').wartosc, { co: 'plan', gdzie: 'dom' });
  assert.equal(w.zaplanowana, 'CODZ_L1', 'zapis pamięta sesję z harmonogramu');
  assert.deepEqual([...new Set(b.serie.map((s) => s.cwiczenie + ':' + s.wariant))].sort(), ['T06:hantle', 'T19:mata', 'T25:hantel']);
  assert.equal(b.serie.length, 4);
  await strona.getByRole('button', { name: 'Zobacz regularność' }).click(); await naEkran(strona, 'regularnosc');
  assert.match(await kratkaDnia(strona, 1), /s-F/, 'wizyta lekka zrobiona w domu ma kratkę wizyty');
  // Po wizycie wyboru już nie ma: działa do startu.
  await karta(strona, 'Dziś');
  assert.equal(await strona.getByRole('button', { name: 'Inny plan na dziś' }).count(), 0);
  // Następnego dnia plan wraca do harmonogramu.
  await ustawCzas(strona, '2026-12-23T18:00:00+01:00');
  assert.equal(await h1(strona), 'Sesja A');
  bezBledow(bledy); await kontekst.close();
});

test('dzień ciężki w domu: ta sama Sesja A w wersji domowej liczy się jak sesja z kolejki', async () => {
  const { strona, kontekst, bledy } = await otworz();
  const arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Sesja A', 'Dom D, krótka sesja', 'Wersja skrócona']);
  await miejsce(arkusz, 'Dom').click();
  assert.match(await arkusz.innerText(), /W domu: 6 ćwiczeń, 12 serii, ok\. 65 min\. To ta sama sesja w wersji domowej: ta sama liczba serii i przerwy, ćwiczenia i zakresy z planu domowego\./);
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Sesja A');
  assert.deepEqual(await strona.locator('.exlist .exrow-t b').allInnerTexts(), ['Spięcia brzucha z obciążeniem', 'Pompki na podłodze', 'Podciąganie na drążku', 'Wznosy bokiem z hantlami', 'Prostowanie ramion leżąc', 'Przysiad z kettlebellem']);
  assert.doesNotMatch(await tekst(strona), /zadanie zero/);
  await calaWizyta(strona, { ciezar: '8' });
  const b = await zBazy(strona), w = b.wizyty[0];
  assert.deepEqual([w.sesja, w.rodzaj, w.miejsce, w.zamiast, w.kolejka, w.stan, w.zr, w.ws, w.zaplanowana, w.awaryjna], ['CODZ_A', 'ciezka', 'dom', null, 0, 'pelna', 12, 12, 'CODZ_A', undefined]);
  // Ćwiczenia z masą ciała zapisują same powtórzenia, pozostałe ciężar w kilogramach.
  const seria = (id) => b.serie.find((s) => s.cwiczenie === id);
  assert.deepEqual([seria('T15').jednostka, seria('T32').jednostka, seria('T25').jednostka, seria('T25').obciazenie, seria('T20').wariant], ['brak', 'brak', 'kg', 8, 'kettlebell']);
  await strona.getByRole('button', { name: 'Zobacz regularność' }).click(); await naEkran(strona, 'regularnosc');
  assert.match(await kratkaDnia(strona, 0), /s-F/);
  // Środa: kolejka poszła dalej.
  await ustawCzas(strona, '2026-12-23T18:00:00+01:00'); await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja B');
  bezBledow(bledy); await kontekst.close();
});

test('„Dom D” jako krótka sesja na dzień bez czasu: dzień zaliczony, a Sesja A zostaje następna w kolejce', async () => {
  const { strona, kontekst, bledy } = await otworz();
  const arkusz = await otworzWybor(strona);
  await arkusz.locator('.opt[data-co="domd"]').click();
  assert.equal(await wybrana(arkusz), 'Dom D, krótka sesja');
  assert.match(norm(await arkusz.locator('.opt[data-co="domd"]').innerText()), /Ok\. 30 min w domu, na dzień bez czasu\. Sesja A zostaje następna w kolejce\./);
  assert.equal(await arkusz.locator('.seg').count(), 0, '„Dom D” jest zawsze w domu, więc nie ma wyboru miejsca');
  assert.match(await arkusz.innerText(), /W domu zamiast Sesji A: 8 ćwiczeń, 16 serii, ok\. 30 min\. Krótka sesja na dzień bez czasu: dzień zaliczony\. Sesja A zostaje następna w kolejce, a Dom D nie liczy się do poziomu planu ani do ciężkich sesji tygodnia\./);
  await dobryUklad(strona, 'arkusz planu z krótką sesją Dom D');
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Dom D');
  assert.equal(await strona.locator('.exlist .exrow-t b').first().innerText(), 'Dead bug');
  assert.match(await tekst(strona, '.hero'), /Twój wybór na dziś \(plan z harmonogramu: Sesja A\)/);
  assert.doesNotMatch(await tekst(strona, '.hero'), /do wyjścia|Wyjście/);
  await calaWizyta(strona, { ciezar: '8' });
  assert.match(await tekst(strona), /Sesja A wraca do kolejki na środę\./);
  const b = await zBazy(strona), w = b.wizyty[0];
  assert.deepEqual([w.sesja, w.rodzaj, w.miejsce, w.zamiast, w.kolejka, w.awaryjna, w.stan, w.zr, w.ws, w.zaplanowana], ['DOM_D', 'dom', 'dom', 'Sesja A', null, true, 'pelna', 16, 16, 'CODZ_A']);
  await strona.getByRole('button', { name: 'Zobacz regularność' }).click(); await naEkran(strona, 'regularnosc');
  assert.match(await kratkaDnia(strona, 0), /s-F/, 'dzień jest zaliczony');
  // Środa: Sesja A nadal jest następna.
  await ustawCzas(strona, '2026-12-23T18:00:00+01:00'); await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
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
  assert.equal(await przezPowrot(strona), true, 'po czterech dniach bez wizyty aplikacja zaczyna od ekranu powrotu');
  const pon = await otworzWybor(strona);
  assert.equal(await pon.locator('.opt[data-co="skrot"]').isDisabled(), false);
  bezBledow(bledy); await kontekst.close();
});

test('ocena poranna przy bazie + 3: z harmonogramu zostaje to, co z niej wynika, a wersji skróconej na żądanie nie ma', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-22T18:00:00+01:00' });
  await wpiszDoBazy(strona, { oceny: oceny('2026-12-22', 5), ustawienia: { 'wybor:2026-12-22': { co: 'skrot', gdzie: 'silownia' } } });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sama bieżnia');
  const arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Sama bieżnia', 'Sesja A']);
  assert.match(await arkusz.innerText(), /Ocena poranna skraca dziś plan z harmonogramu\. Ciężka sesja wybrana z listy jest w całości\./);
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
  assert.deepEqual(await opcje(arkusz), ['Dom D', 'Sesja B', 'Wersja skrócona', 'Walking pad']);
  assert.equal(await arkusz.locator('.seg').count(), 0, 'Dom D ma jedno miejsce: nie ma czego wybierać');
  await arkusz.locator('.opt[data-co="chod"]').click();
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Walking pad');
  assert.match(await tekst(strona), /20–40 min/);
  assert.match(await tekst(strona, '.hero'), /Twój wybór na dziś \(plan z harmonogramu: Dom D\)/);
  // Środa wolna z planu: dzień wolny zostaje domyślny, a odnośnik prowadzi do ciężkiej sesji z kolejki
  // (decyzja właściciela z 24.12.2026: ciężką sesję da się wybrać każdego dnia).
  await ustawCzas(strona, '2027-01-06T18:00:00+01:00');
  assert.equal(await h1(strona), 'Dziś wolne');
  assert.match(await tekst(strona, '.hero'), /Dzień wolny jest częścią planu\. Nic nie nadrabiasz\./);
  await dobryUklad(strona, 'Dziś w dniu wolnym z planu');
  const wolny = await otworzWybor(strona);
  assert.deepEqual(await opcje(wolny), ['Dziś wolne', 'Sesja B']);
  assert.equal(await wybrana(wolny), 'Dziś wolne');
  assert.equal(await wolny.locator('.seg').count(), 0, 'dzień wolny nie ma miejsca');
  await wolny.locator('.opt[data-co="ciezka"]').click();
  assert.equal(await miejsce(wolny, 'Siłownia').getAttribute('aria-pressed'), 'true');
  assert.match(await wolny.innerText(), /Sesja B\s+\d+ ćwicze(ń|nia), \d+ serii, ok\. \d+ min\./);
  await dobryUklad(strona, 'arkusz planu w dniu wolnym');
  await gotowe(strona, wolny);
  assert.equal(await h1(strona), 'Sesja B');
  assert.match(await tekst(strona, '.hero'), /Twój wybór na dziś \(plan z harmonogramu: Dziś wolne\)/);
  assert.equal(await strona.getByRole('button', { name: 'Zaczynam wizytę' }).count(), 1);
  // „Jak w planie” wraca do dnia wolnego.
  const znow = await otworzWybor(strona);
  await znow.getByRole('button', { name: 'Jak w planie' }).click();
  await gotowe(strona, znow);
  assert.equal(await h1(strona), 'Dziś wolne');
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
  assert.doesNotMatch(await tekst(strona), /Plan 5–16 włączysz/, 'w tygodniach 1–4 nie ma przypomnienia');
  // W dniu startu: tydzień 5, blok 1.
  await ustawCzas(strona, '2027-01-18T18:00:00+01:00');
  await przezPowrot(strona);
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
  // Plan 1–4 ma cztery tygodnie: od piątego ekran Dziś przypomina o planie 5–16, dopóki nie jest włączony.
  assert.match(await tekst(strona), /Plan 1–4 ma cztery tygodnie\. Plan 5–16 włączysz w Ustawieniach/);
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
  assert.deepEqual(await strona.locator('.exlist .exrow-t b').allInnerTexts(), ['Spięcia brzucha z obciążeniem', 'Pompki na podłodze', 'Podciąganie na drążku', 'Wznosy bokiem z hantlami', 'Prostowanie ramion leżąc', 'Przysiad z kettlebellem']);
  // Podciąganie ma własny zakres z dokumentu wersji domowych, a nie ogólny zakres domowy 8–30.
  assert.match(await strona.locator('.exlist .exrow').nth(2).innerText(), /3 serie, 3–10 powt\., RIR 2/);
  assert.match(await strona.locator('.exlist .exrow').nth(1).innerText(), /3 serie, 8–30 powt\., RIR 2/);
  await strona.getByRole('button', { name: 'Zaczynam' }).click(); await naEkran(strona, 'sesja');
  assert.doesNotMatch(await tekst(strona), /Zadanie zero/, 'w domu nie ma maszyn do sfotografowania');
  await minelo(strona, 11 * 60); await strona.getByRole('button', { name: 'Walking pad zrobiony' }).click();
  // Ćwiczenie w leżeniu z planu 5–16 też ma przypomnienie o powolnym wstawaniu.
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Spięcia brzucha z obciążeniem');
  assert.match(await tekst(strona), /wstawaj powoli/);
  assert.match(await tekst(strona), /Kettlebell: przed każdą serią sprawdź blokadę talerzy/);
  for (let i = 0; i < 3; i++) { await zrobione(strona, '6'); if (await strona.getByRole('button', { name: 'Pomiń' }).count()) await pomin(strona); }
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Pompki na podłodze');
  assert.match(await tekst(strona), /nogi na krześle, gdy wychodzi ponad 20 powtórzeń/);
  // Inny wariant ze slotu: wyciskanie hantli na podłodze. Zostaje liczba serii i RIR, zakres do 30.
  await strona.getByRole('button', { name: 'Inny wariant' }).click();
  const zamiana = strona.locator('.sheet[data-typ="zamien"]'); await zamiana.waitFor();
  assert.deepEqual(await zamiana.locator('.opt b').allInnerTexts(), ['Zrób później', 'Dipy na poręczach', 'Wyciskanie hantli na podłodze']);
  assert.match(norm(await zamiana.locator('.opt', { hasText: 'Dipy na poręczach' }).innerText()), /poręcze wieży/);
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
  assert.match(await kratkaDnia(strona, 0), /s-F/, 'sesja rdzenia zrobiona w domu ma kratkę pełnej wizyty');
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
  assert.deepEqual(await opcje(arkusz), ['Walking pad', 'Sesja A']);
  assert.equal(await arkusz.locator('.seg').count(), 0, 'walking pad jest tylko w domu');
  assert.match(await arkusz.locator('.opt[data-co="ciezka"]').innerText(), /Następna ciężka sesja z kolejki, w całości\./);
  await arkusz.locator('.opt[data-co="ciezka"]').click();
  assert.equal(await miejsce(arkusz, 'Siłownia').getAttribute('aria-pressed'), 'true');
  assert.match(await arkusz.innerText(), /Sesja rdzenia przesunięta na dziś: 6 ćwiczeń, 17 serii, ok\. 68 min\./);
  assert.match(await arkusz.innerText(), /Tryb 3×: sesje rdzenia w pon\., czw\. i sob\. Następna z kolejki: Sesja A\./);
  assert.doesNotMatch(await arkusz.innerText(), /Jutro/, 'środa trybu 3× i tak nie ma sesji: o jutrze nie ma nic do powiedzenia');
  assert.doesNotMatch(await arkusz.innerText(), /\.\./);
  await dobryUklad(strona, 'arkusz planu: przesunięta sesja rdzenia');
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Sesja A');
  assert.match(await tekst(strona, '.hero'), /wyjście z domu|do wyjścia|Wyjście/, 'sesja na siłowni ma godziny wyjścia');
  // Deload: tydzień 8, sesja A ma 12 serii zamiast 17.
  await ustawCzas(strona, '2027-02-08T18:00:00+01:00'); await przezPowrot(strona);
  assert.match(await tekst(strona), /Tydzień 8 planu, blok 1, deload/);
  assert.match(await tekst(strona), /6 ćwiczeń, 12 serii/);
  assert.match(await tekst(strona), /Deload: mniej serii i RIR 4, ciężary bez zmian/);
  // Pierwszy tydzień bloku 2: karta mówi, co się zmienia.
  await ustawCzas(strona, '2027-02-15T18:00:00+01:00'); await przezPowrot(strona);
  assert.match(await tekst(strona), /Tydzień 9 planu, blok 2/);
  assert.match(await tekst(strona), /Blok 2: więcej serii/);
  // Po tygodniu 16 aplikacja prowadzi dalej i mówi, że plan się skończył.
  await ustawCzas(strona, '2027-04-12T18:00:00+01:00'); await przezPowrot(strona);
  assert.match(await tekst(strona), /Plan 5–16 ukończony/);
  assert.equal(await h1(strona), 'Sesja A');
  assert.match(await tekst(strona), /aplikacja powtarza jego blok 3, a następny plan jest do ustalenia/);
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
  assert.doesNotMatch(await tekst(strona), /Z planu: domyślnie/, 'sama informacja o wariancie domyślnym nie jest wskazówką');
  await strona.getByRole('button', { name: 'Zajęta?' }).click();
  const zamiana = strona.locator('.sheet[data-typ="zamien"]'); await zamiana.waitFor();
  assert.deepEqual(await zamiana.locator('.opt b').allInnerTexts(), ['Zrób później', 'Wyciskanie hantli na skosie', 'Wyciskanie na maszynie na talerze', 'Pompki na podłodze', 'Dipy na poręczach', 'Wyciskanie hantli na podłodze']);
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
  assert.equal(await strona.getByRole('button', { name: 'Inny plan na dziś' }).count(), 0, 'w trakcie wizyty wyboru już nie ma');
  await strona.getByRole('button', { name: 'Usuń zapis tej wizyty' }).click();
  await minelo(strona, 1); await strona.getByRole('button', { name: 'Usuń zapis', exact: true }).click(); await naEkran(strona, 'dzis');
  await ustawCzas(strona, '2027-01-19T18:00:00+01:00');
  assert.equal(await h1(strona), 'Wizyta L1');
  assert.match(await tekst(strona), /Dzień lekki z planu: 2 ćwiczenia, 4 serie, ok\. 53 min\. Sesje rdzenia są w pon\., śr\. i pt\./);
  const arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Wizyta L1', 'Sesja A', 'Wersja skrócona']);
  await gotowe(strona, arkusz);
  // Uwaga z planu do tej wizyty („wariant lżejszy niż w A/C”) stoi przy pierwszej serii.
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 21 * 60); await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Spięcia brzucha');
  assert.match(await tekst(strona), /Z planu: wariant lżejszy niż w A\/C\./);
  bezBledow(bledy); await kontekst.close();
});

test('plan 5–16: wersja skrócona zamiast sesji rdzenia zalicza dzień, a sesja wraca na najbliższy dzień rdzenia', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: START516 + 'T21:15:00+01:00' });
  await wpiszDoBazy(strona, plan516('3x'));
  await naDzis(strona);
  const arkusz = await otworzWybor(strona);
  await arkusz.locator('.opt[data-co="skrot"]').click();
  assert.match(await arkusz.innerText(), /Sesja A wraca do kolejki, dzień zaliczony\. Rezerwa: wykorzystane 0 z 2 w tym tygodniu, dzisiejszy dzień będzie kolejnym\./);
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

// ---------------------------------------------------------------------------------------------------------------------
// Po niezależnym przeglądzie 2B.1
// ---------------------------------------------------------------------------------------------------------------------
test('dzień ciężki skrócony przez ocenę poranną: arkusz i pasek oceny mówią, że sesja wraca do kolejki, także przy wyborze domu', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  await wpiszDoBazy(strona, { oceny: oceny('2026-12-23', 5) });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Wersja skrócona');
  assert.match(await strona.locator('.status').innerText(), /Ocena poranna 5, baza 2: wersja skrócona, dzień zaliczony/);
  const arkusz = await otworzWybor(strona);
  await miejsce(arkusz, 'Dom').click();
  const t = await arkusz.innerText();
  assert.match(t, /Zamiast Sesji A: walking pad 15–20 min i 1 seria, spięcia brzucha z obciążeniem\. Ok\. 25 min\. Sesja A wraca do kolejki, dzień zaliczony\./);
  assert.doesNotMatch(t, /ta sama sesja w wersji domowej|Rezerwa|Dom D/);
  await gotowe(strona, arkusz);
  await calaWizyta(strona);
  assert.match(await tekst(strona), /Sesja A wraca do kolejki na piątek\./);
  assert.doesNotMatch(await tekst(strona), /Rezerwa na ten tydzień/, 'wersja skrócona z reguły nie zużywa rezerwy i nie pokazuje jej stanu');
  const w = (await zBazy(strona)).wizyty[0];
  assert.deepEqual([w.sesja, w.zaplanowana, w.kolejka, w.stan, w.zReguly, w.naZadanie], ['CODZ_A', 'CODZ_A', null, 'skrocona', true, false]);
  bezBledow(bledy); await kontekst.close();
});

test('wersja skrócona na żądanie nie jest przypisywana ocenie porannej', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await wpiszDoBazy(strona, { oceny: oceny('2026-12-21', 2) });
  await naDzis(strona);
  const arkusz = await otworzWybor(strona);
  await arkusz.locator('.opt[data-co="skrot"]').click();
  assert.match(await arkusz.innerText(), /Rezerwa: wykorzystane 0 z 2 w tym tygodniu, dzisiejszy dzień będzie kolejnym\./);
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Wersja skrócona');
  // Ocena jest w granicach bazy, więc pasek oceny mówi „plan bez zmian”; o skróceniu mówi karta: to wybór właściciela.
  assert.match(await strona.locator('.status').innerText(), /Ocena poranna 2, baza 2: plan bez zmian/);
  assert.match(await tekst(strona, '.hero'), /Twój wybór na dziś \(plan z harmonogramu: Sesja A\)/);
  bezBledow(bledy); await kontekst.close();
});

test('zmiana trybu w trakcie planu 5–16 nie przepisuje wcześniejszych dni tygodnia', async () => {
  // Czwartek tygodnia 5: tryb 3× od początku, sesja A zrobiona w poniedziałek.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-21T18:00:00+01:00' });
  // Aplikacja jest na telefonie od dawna (dni sprzed pierwszego uruchomienia mają w siatce osobny stan i nie są oceniane).
  await wpiszDoBazy(strona, { ustawienia: { plan516Start: START516, plan516Tryb: '3x', plan516Tryby: [{ od: '2027-01-10', tryb: '3x' }], pierwszyDzien: '2026-12-18' },
    wizyty: [gotowaWizyta('2027-01-18', { plan: '5-16', sesja: '516_A', kolejka: 0, miejsce: 'silownia' })] });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja B');
  await karta(strona, 'Regularność');
  assert.match(await kratkaDnia(strona, 1), /s-R/); assert.match(await kratkaDnia(strona, 2), /s-R/);
  assert.match(await strona.locator('.tile').first().innerText(), /1\s*z 3/, 'w trybie 3× planowe są trzy dni');
  // Zmiana na tryb codzienny: od dziś wizyta L2, a wtorek i środa zostają dniami bez sesji.
  await karta(strona, 'Dziś');
  await strona.getByRole('button', { name: 'Ustawienia' }).click(); await naEkran(strona, 'ustawienia');
  await strona.locator('section[data-dzial="plan516"] .seg button', { hasText: /^Codzienny/ }).click();
  const b = await zBazy(strona);
  assert.deepEqual(b.ustawienia.find((x) => x.klucz === 'plan516Tryby').wartosc, [{ od: '2027-01-10', tryb: '3x' }, { od: '2027-01-21', tryb: 'codzienny' }]);
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click(); await naEkran(strona, 'dzis');
  assert.equal(await h1(strona), 'Wizyta L2');
  await karta(strona, 'Regularność');
  assert.match(await kratkaDnia(strona, 1), /s-R/); assert.match(await kratkaDnia(strona, 2), /s-R/);
  assert.match(await strona.locator('.tile').first().innerText(), /1\s*z 5/, 'poniedziałek i cztery dni trybu codziennego');
  bezBledow(bledy); await kontekst.close();
});

test('rozpiętki na podłodze mają własne punkty kluczowe, a blok 3 pokazuje warunek z planu przy ostatniej serii', async () => {
  // Poniedziałek tygodnia 15 (blok 3, tydzień 3), tryb codzienny.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-03-29T21:15:00+02:00' });
  await wpiszDoBazy(strona, plan516('codzienny'));
  await strona.evaluate(() => { location.hash = '#/cwiczenia/T31'; });
  await strona.locator('.pagehead .t-sub', { hasText: 'T31' }).waitFor();
  assert.equal(await strona.locator('.cues li').count(), 3);
  assert.match(await strona.locator('.cues li').first().innerText(), /aż ramię lekko dotknie podłogi/);
  await strona.locator('.chips button', { hasText: 'Rozpiętki na podłodze' }).click();
  assert.equal(await strona.locator('.cues li').count(), 1);
  assert.match(await strona.locator('.cues li').first().innerText(), /ramiona prowadzisz łukiem w bok/);
  assert.equal(await strona.locator('.kv .t-label', { hasText: 'Wykonanie (rozpiętki)' }).count(), 0, 'opis rozpiętek jest punktem kluczowym, nie powtarza się w uwagach');
  await strona.locator('.chips button', { hasText: 'Wyciskanie na podłodze' }).click();
  assert.equal(await strona.locator('.kv .t-label', { hasText: 'Wykonanie (rozpiętki)' }).count(), 1, 'przy wyciskaniu uwaga o drugim ruchu zostaje');
  await strona.locator('.chips button', { hasText: 'Rozpiętki na podłodze' }).click();
  // Wizyta: pierwsze ćwiczenie (brzuch) ma cel z dopiskiem o ostatniej serii i warunek z planu.
  await naDzis(strona);
  assert.match(await tekst(strona), /Tydzień 15 planu, blok 3/);
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60); await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  assert.match(await tekst(strona), /Seria 1 z 4, cel 10–20 powt\., RIR 1, w ostatniej serii 0–1/);
  assert.match(await tekst(strona), /Z planu: upadek mięśniowy tylko w bloku 3, tylko w ostatniej serii ćwiczeń izolowanych \(ISO, ABS\) i tylko na maszynie lub z bezpiecznym odłożeniem ciężaru\./);
  await dobryUklad(strona, 'ćwiczenie z warunkiem ostatniej serii');
  bezBledow(bledy); await kontekst.close();
});

test('plan 5–16 w domu po górnej granicy powtórzeń: aplikacja podaje kolejność kroków z planu domowego, a nie „ciężar o poziom wyżej”', async () => {
  // Poprzednia sesja A w domu: spięcia brzucha z hantlem 3 × 30 z zapasem 2. Potem B i C, więc dziś znowu A.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-25T18:00:00+01:00' });
  const poprzednia = gotowaWizyta('2027-01-18', { plan: '5-16', sesja: '516_A', kolejka: 0, miejsce: 'dom',
    pozycje: [{ id: 'T25', wariant: 'hantel', serie: 3, rir: 2, powt: [10, 30], slot: 'BRZ_ZGIECIE' }], kolej: [0], zr: 3, ws: 3 });
  const serie = [1, 2, 3].map((nr) => ({ id: 'ser-' + nr, wizytaId: poprzednia.id, dzien: '2027-01-18', sesja: '516_A', pozycja: 0, cwiczenie: 'T25', wariant: 'hantel', nr,
    obciazenie: 6, jednostka: 'kg', powtorzenia: 30, sekundy: null, rir: 2, rirWpisany: true, czas: poprzednia.start + nr * 120000 }));
  await wpiszDoBazy(strona, { ...plan516('3x'), serie, wizyty: [poprzednia,
    gotowaWizyta('2027-01-21', { plan: '5-16', sesja: '516_B', nazwa: 'Sesja B', kolejka: 1 }), gotowaWizyta('2027-01-23', { plan: '5-16', sesja: '516_C', nazwa: 'Sesja C', kolejka: 2 })] });
  await wpiszDoBazy(strona, { ustawienia: { 'wybor:2027-01-25': { co: 'plan', gdzie: 'dom' } } });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  await strona.getByRole('button', { name: 'Zaczynam' }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60); await strona.getByRole('button', { name: 'Walking pad zrobiony' }).click();
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Spięcia brzucha z obciążeniem');
  const t = norm(await tekst(strona));
  assert.match(t, /Ostatnio górna granica we wszystkich seriach\. W domu plan podaje kolejność: większy ciężar, jeśli sprzęt pozwala \(hantle do 10 kg, kettlebell do 18 kg\); potem tempo 3 s w dół i pauza 1–2 s w najtrudniejszym punkcie; potem trudniejszy wariant \(dłuższa dźwignia, jednorącz lub jednonóż, podwyższenie\)\./);
  assert.doesNotMatch(t, /ciężar o jeden poziom wyżej/);
  bezBledow(bledy); await kontekst.close();
});

test('zapisy sprzed wersji 2B.1 (bez pól planu i miejsca) działają na wszystkich ekranach, także po włączeniu planu 5–16', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: START516 + 'T21:15:00+01:00' });
  // Wizyty i serie w kształcie z wersji 2A: bez plan, miejsce, slot, zaplanowana jako sesja z harmonogramu.
  const stara = (dzien, sesja, nazwa, kolejka) => { const w = gotowaWizyta(dzien, { sesja, nazwa, kolejka, zaplanowana: sesja, tydzien: 4, poziom: 4, zr: 3, ws: 3,
    pozycje: [{ id: 'T01', wariant: 'maszyna', modul: 'M1', serie: 3, powt: [8, 12], czas: null, rir: 3, rirTxt: '3', przerwa: 120, naStrone: false, bezObc: false, opcja: false, rozgrzewkowa: true, plan: null }], kolej: [0] }); return w; };
  const w1 = stara('2027-01-13', 'CODZ_A', 'Sesja A', 0), w2 = stara('2027-01-15', 'CODZ_B', 'Sesja B', 1);
  const serie = [w1, w2].flatMap((w) => [1, 2, 3].map((nr) => ({ id: w.id + '-' + nr, wizytaId: w.id, dzien: w.dzien, sesja: w.sesja, tydzien: 4, poziom: 4, pozycja: 0, cwiczenie: 'T01', wariant: 'maszyna', zamiennikZa: null, nr,
    obciazenie: 42.5, jednostka: 'kg', powtorzenia: 10, sekundy: null, rir: 3, rirWpisany: true, czas: w.start + nr * 120000 })));
  await wpiszDoBazy(strona, { ...plan516('3x'), wizyty: [w1, w2, gotowaWizyta('2027-01-16', { sesja: 'CODZ_L1', nazwa: 'Wizyta L1', rodzaj: 'lekka', kolejka: null, zr: 4, ws: 4 })], serie });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  assert.match(await tekst(strona), /Tydzień 5 planu, blok 1/);
  await karta(strona, 'Regularność');
  assert.match(await tekst(strona), /Sesja B zrobiona/); assert.match(await tekst(strona), /Wizyta L1 zrobiona/);
  await karta(strona, 'Postęp');
  assert.match(await tekst(strona), /Wyciskanie na maszynie/); assert.match(await tekst(strona), /42,5 kg/);
  await karta(strona, 'Dziś');
  // Pierwsza sesja planu 5–16 podpowiada ciężar z planu 1–4 i mówi, skąd go ma.
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60); await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  for (let i = 0; i < 3; i++) { await zrobione(strona, '30'); if (await strona.getByRole('button', { name: 'Pomiń' }).count()) await pomin(strona); }
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Wyciskanie na maszynie');
  assert.match(await tekst(strona), /42,5/); assert.match(await tekst(strona), /Ostatnio \(Sesja B\): 42,5 kg × 10, 10, 10/);
  await strona.locator('.prog').click(); await strona.locator('.sheet[data-typ="lista"]').waitFor();
  await strona.keyboard.press('Escape');
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click(); await naEkran(strona, 'dzis');
  await strona.getByRole('button', { name: 'Ustawienia' }).click(); await naEkran(strona, 'ustawienia');
  assert.match(await strona.locator('section[data-dzial="plan516"]').innerText(), /Działa: tydzień 5, blok 1, tryb 3×/);
  bezBledow(bledy); await kontekst.close();
});

// ---------------------------------------------------------------------------------------------------------------------
// Poprawki właściciela z 23.12.2026
// ---------------------------------------------------------------------------------------------------------------------
test('dzień po sesji zrobionej dzień wcześniej: w arkuszu jest „Dzień bez sesji”, a wybrany nie zostaje dniem opuszczonym', async () => {
  // Środa tygodnia 5, tryb codzienny: sesja A w poniedziałek, sesja B zrobiona we wtorek zamiast w środę.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-20T18:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { plan516Start: START516, plan516Tryb: 'codzienny', pierwszyDzien: '2026-12-18' }, wizyty: [
    gotowaWizyta('2027-01-18', { plan: '5-16', sesja: '516_A', kolejka: 0 }),
    gotowaWizyta('2027-01-19', { plan: '5-16', sesja: '516_B', nazwa: 'Sesja B', kolejka: 1 }),
  ] });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Wizyta L1');
  let arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Wizyta L1', 'Sesja C', 'Wersja skrócona', 'Dzień bez sesji']);
  assert.match(await arkusz.locator('.opt[data-co="wolne"]').innerText(), /Walking pad 20–40 min albo wolne, zamiast wizyty L1\./);
  await arkusz.locator('.opt[data-co="wolne"]').click();
  assert.equal(await wybrana(arkusz), 'Dzień bez sesji');
  assert.match(await arkusz.innerText(), /Wizyta L1 przepada: plan nie każe jej nadrabiać\. Dzień nie będzie oznaczony jako opuszczony\./);
  assert.equal(await arkusz.locator('.seg').count(), 0, 'dzień bez sesji nie ma wyboru miejsca');
  await dobryUklad(strona, 'arkusz z dniem bez sesji');
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Walking pad');
  assert.match(await tekst(strona, '.hero'), /Twój wybór na dziś \(plan z harmonogramu: Wizyta L1\)/);
  assert.match(await tekst(strona), /Dziś możesz też mieć wolne/);
  let b = await zBazy(strona);
  assert.deepEqual(b.ustawienia.find((x) => x.klucz === 'dniBezSesji').wartosc, ['2027-01-20']);
  // „Jak w planie” cofa wybór razem z wpisem o dniu bez sesji.
  arkusz = await otworzWybor(strona);
  await arkusz.getByRole('button', { name: 'Jak w planie' }).click();
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Wizyta L1');
  b = await zBazy(strona);
  assert.equal(b.ustawienia.some((x) => x.klucz === 'dniBezSesji'), false);
  // Zmiana na inną pozycję listy też zdejmuje wpis.
  arkusz = await otworzWybor(strona);
  await arkusz.locator('.opt[data-co="wolne"]').click();
  await arkusz.locator('.opt[data-co="skrot"]').click();
  b = await zBazy(strona);
  assert.equal(b.ustawienia.some((x) => x.klucz === 'dniBezSesji'), false);
  await arkusz.locator('.opt[data-co="wolne"]').click();
  await gotowe(strona, arkusz);
  // Następnego dnia środa jest w siatce dniem wolnym, a licznik tygodnia jej nie liczy.
  await ustawCzas(strona, '2027-01-21T18:00:00+01:00');
  await karta(strona, 'Regularność');
  assert.match(await kratkaDnia(strona, 2), /s-R/);
  assert.match(await strona.locator('.tile').first().innerText(), /2\s*z 6/);
  bezBledow(bledy); await kontekst.close();
});

test('żadnych ćwiczeń z asystą: dipów nie ma w zamiennikach, w karcie ani w bibliotece, a zamiennikiem tricepsa jest hantel', async () => {
  const { strona, kontekst, bledy } = await otworz();
  // Biblioteka: 41 kart, bez dipów z asystą; dipy na poręczach bez asysty (wersje domowe) to inne ćwiczenie i są.
  // Karta prostowania ramion nie ma uwagi „Zamiennik”.
  await karta(strona, 'Ćwiczenia');
  assert.equal(await strona.locator('.exlist .exrow').count(), 41);
  assert.doesNotMatch(await tekst(strona), /Dipy z asystą/);
  assert.match(await tekst(strona), /Dipy na poręczach/);
  await strona.evaluate(() => { location.hash = '#/cwiczenia/T07'; });
  await strona.locator('.pagehead .t-sub', { hasText: 'T07' }).waitFor();
  assert.equal(await strona.locator('.kv .t-label', { hasText: 'Zamiennik' }).count(), 0);
  assert.doesNotMatch(await tekst(strona), /Dipy|T22/);
  // Karta dipów bez asysty nie mówi o asyście jako o sposobie wykonania.
  await strona.evaluate(() => { location.hash = '#/cwiczenia/T34'; });
  await strona.locator('.pagehead .t-sub', { hasText: 'T34' }).waitFor();
  assert.match(await tekst(strona), /Bezpieczeństwo \(sprzęt domowy\)/);
  assert.match(await tekst(strona), /Bez upadku\. Zakres do granicy komfortu barków/);
  // Sesja A planu 1–4: przy prostowaniu ramion „Zajęta?” podaje prostowanie ramienia nad głową z hantlem (decyzja
  // właściciela z 23.12.2026), a nie dipy z asystą.
  await karta(strona, 'Dziś');
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60); await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  for (let i = 0; i < 200 && !/^Prostowanie ramion/.test(await strona.locator('.ex-title h1').innerText()); i++) {
    const dalej = strona.getByRole('button', { name: /^Dalej: / });
    if (await dalej.count()) await dalej.click();
    else if (await strona.getByRole('button', { name: 'Pomiń' }).count()) await pomin(strona);
    else await zrobione(strona, '30');
  }
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Prostowanie ramion na wyciągu');
  await strona.getByRole('button', { name: 'Zajęta?' }).click();
  const zam = strona.locator('.sheet[data-typ="zamien"]'); await zam.waitFor();
  const t = await zam.innerText();
  assert.doesNotMatch(t, /Dipy/);
  assert.match(t, /Zrób później/);
  assert.deepEqual(await zam.locator('.opt:not(.first) b').allInnerTexts(), ['Prostowanie ramienia nad głową']);
  assert.match(await zam.locator('.opt:not(.first)').innerText(), /hantel ciężki, 2 serie, 10–15 powt\., RIR 3/);
  await zam.locator('.opt:not(.first)').click();
  await zam.waitFor({ state: 'detached' });
  assert.equal(await strona.locator('.ex-title h1').innerText(), 'Prostowanie ramienia nad głową');
  assert.match(await tekst(strona), /hantel ciężki, triceps.*Zamiast: prostowanie ramion na wyciągu/);
  // Zamiana przyszła w trakcie przerwy po poprzednim ćwiczeniu; po przerwie ekran podaje cel zamiennika.
  if (await strona.getByRole('button', { name: 'Pomiń' }).count()) await pomin(strona);
  assert.match(await tekst(strona), /Seria 1 z 2, cel 10–15 powt\., RIR 3/);
  // Z zamiennika da się wrócić do ćwiczenia z planu.
  await strona.getByRole('button', { name: 'Zajęta?' }).click();
  const znowu = strona.locator('.sheet[data-typ="zamien"]'); await znowu.waitFor();
  assert.match(await znowu.innerText(), /Wróć do planu: Prostowanie ramion na wyciągu/);
  await dobryUklad(strona, 'arkusz zamiennika z hantlem');
  bezBledow(bledy); await kontekst.close();
});

// ---------------------------------------------------------------------------------------------------------------------
// Ciężka sesja z wyboru właściciela (decyzja z 24.12.2026): każdego dnia, w całości, niezależnie od oceny porannej
// ---------------------------------------------------------------------------------------------------------------------
const ciezkaZrobiona = (dzien, kolejka) => gotowaWizyta(dzien, { sesja: kolejka ? 'CODZ_B' : 'CODZ_A', nazwa: kolejka ? 'Sesja B' : 'Sesja A', kolejka, plan: '1-4', miejsce: 'silownia', zr: 12, ws: 12 });

test('dzień lekki: ciężka sesja z kolejki z arkusza jest zwykłą sesją, a następnego dnia wypada wczorajsza wizyta lekka', async () => {
  // Czwartek 24.12 (Wizyta L2), poniedziałkowa sesja A i środowa B są zrobione: z kolejki wypada sesja A.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-24T18:00:00+01:00' });
  await wpiszDoBazy(strona, { wizyty: [ciezkaZrobiona('2026-12-21', 0), ciezkaZrobiona('2026-12-23', 1)] });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Wizyta L2');
  let arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Wizyta L2', 'Sesja A', 'Wersja skrócona']);
  assert.match(await arkusz.locator('.opt[data-co="ciezka"]').innerText(), /Następna ciężka sesja z kolejki, w całości\./);
  await dobryUklad(strona, 'arkusz planu z ciężką sesją na liście');
  await arkusz.locator('.opt[data-co="ciezka"]').click();
  assert.equal(await wybrana(arkusz), 'Sesja A');
  assert.equal(await miejsce(arkusz, 'Siłownia').getAttribute('aria-pressed'), 'true');
  const t = await arkusz.innerText();
  assert.match(t, /Sesja A\s+6 ćwiczeń, 12 serii, ok\. \d+ min\. Jutro będzie Wizyta L2 zamiast ciężkiej sesji; ciężką możesz wtedy znów wybrać sam\./);
  assert.doesNotMatch(t, /\.\.|ocena poranna/i);
  await dobryUklad(strona, 'arkusz planu po wyborze ciężkiej sesji');
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Sesja A');
  assert.match(await tekst(strona, '.hero'), /Twój wybór na dziś \(plan z harmonogramu: Wizyta L2\)/);
  assert.match(await tekst(strona, '.hero'), /do wyjścia|Wyjście|wyjście z domu/, 'sesja na siłowni ma godziny wyjścia');
  assert.equal((await strona.locator('.exlist .exrow-t b').allInnerTexts()).length, 6);
  await dobryUklad(strona, 'Dziś z ciężką sesją z wyboru');
  // Wizyta zapisuje się jak każda ciężka sesja z kolejki, ze znacznikiem wyboru.
  await calaWizyta(strona);
  const b = await zBazy(strona), w = b.wizyty.find((x) => x.dzien === '2026-12-24');
  assert.deepEqual([w.sesja, w.nazwa, w.rodzaj, w.kolejka, w.tryb, w.stan, w.reczna, w.zaplanowana, w.zReguly, w.naZadanie, w.miejsce, w.zr, w.ws],
    ['CODZ_A', 'Sesja A', 'ciezka', 0, 'pelna', 'pelna', true, 'CODZ_L2', false, false, 'silownia', 12, 12]);
  assert.deepEqual(b.ustawienia.find((x) => x.klucz === 'wybor:2026-12-24').wartosc, { co: 'ciezka', gdzie: 'silownia' });
  // Komplet ciężkich sesji tygodnia: mówi to ekran po wizycie i arkusz poziomu.
  assert.match(await tekst(strona), /Komplet ciężkich sesji w tym tygodniu/);
  await strona.getByRole('button', { name: 'Zobacz regularność' }).click(); await naEkran(strona, 'regularnosc');
  assert.match(await kratkaDnia(strona, 3), /s-F/);
  assert.match(await strona.locator('[data-poziom-wiersz]').innerText(), /komplet ciężkich sesji w tym tygodniu/);
  // Piątek: z harmonogramu wypada czwartkowa wizyta lekka, karta mówi dlaczego, a ciężka sesja B jest do wyboru.
  await ustawCzas(strona, '2026-12-25T18:00:00+01:00'); await naDzis(strona);
  assert.equal(await h1(strona), 'Wizyta L2');
  assert.match(await tekst(strona, '.hero'), /Wizyta lekka po wczorajszej ciężkiej sesji: 3 ćwiczenia, 4 serie, ok\. 55 min/);
  assert.doesNotMatch(await tekst(strona, '.hero'), /Twój wybór na dziś|Ciężkie sesje są w/);
  await dobryUklad(strona, 'Dziś dzień po ciężkiej sesji z wyboru');
  arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Wizyta L2', 'Sesja B', 'Wersja skrócona']);
  assert.match(await arkusz.locator('.opt[data-co="plan"]').innerText(), /Po wczorajszej ciężkiej sesji\./, 'kalendarz ma tu ciężką sesję, więc pozycja nie mówi „z harmonogramu”');
  await arkusz.locator('.opt[data-co="ciezka"]').click();
  assert.doesNotMatch(await arkusz.innerText(), /Jutro/, 'sobota i tak jest dniem lekkim');
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Sesja B');
  // Sobota bez piątkowej wizyty: zwykły dzień lekki z harmonogramu.
  await ustawCzas(strona, '2026-12-26T18:00:00+01:00'); await naDzis(strona);
  assert.equal(await h1(strona), 'Wizyta L1');
  assert.doesNotMatch(await tekst(strona, '.hero'), /po wczorajszej ciężkiej sesji/);
  bezBledow(bledy); await kontekst.close();
});

test('gorsza ocena poranna w dniu ciężkim: sesja „w całości” z arkusza, pasek oceny mówi o wyborze', async () => {
  // Środa 23.12, ocena o 3 wyższa niż baza: z harmonogramu wersja skrócona.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  await wpiszDoBazy(strona, { oceny: oceny('2026-12-23', 5) });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Wersja skrócona');
  const arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Wersja skrócona', 'Sesja A w całości']);
  assert.match(await arkusz.locator('.opt[data-co="plan"]').innerText(), /Z harmonogramu, po korekcie z oceny porannej\./);
  assert.match(await arkusz.locator('.opt[data-co="ciezka"]').innerText(), /Wszystkie serie z planu, bez korekty z oceny porannej\./);
  assert.match(await arkusz.innerText(), /Ocena poranna skraca dziś plan z harmonogramu\. Ciężka sesja wybrana z listy jest w całości\./);
  await arkusz.locator('.opt[data-co="ciezka"]').click();
  assert.match(await arkusz.innerText(), /Sesja A\s+6 ćwiczeń, 12 serii, ok\. \d+ min\. Sesja jest w całości: ocena poranna jej nie zmienia\./);
  await dobryUklad(strona, 'arkusz planu: sesja w całości mimo korekty');
  await gotowe(strona, arkusz);
  assert.equal(await h1(strona), 'Sesja A');
  assert.match(await strona.locator('.status').innerText(), /Ocena poranna 5, baza 2: ciężka sesja z Twojego wyboru, w całości/);
  assert.equal(await strona.getByRole('button', { name: 'Odpoczywam dziś' }).count(), 0);
  await dobryUklad(strona, 'Dziś z sesją w całości mimo korekty');
  await calaWizyta(strona);
  const w = (await zBazy(strona)).wizyty[0];
  assert.deepEqual([w.sesja, w.kolejka, w.tryb, w.korekta, w.zReguly, w.reczna, w.stan, w.zr, w.ws], ['CODZ_A', 0, 'pelna', 'skrot', false, true, 'pelna', 12, 12]);
  bezBledow(bledy); await kontekst.close();
});

test('baza + 2 w dniu ciężkim: plan z harmonogramu ma o serię mniej, a na liście jest ta sama sesja w całości', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  await wpiszDoBazy(strona, { oceny: oceny('2026-12-23', 4) });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  assert.match(await strona.locator('.status').innerText(), /o 1 serię mniej w każdym ćwiczeniu, RIR \+1/);
  const arkusz = await otworzWybor(strona);
  assert.deepEqual(await opcje(arkusz), ['Sesja A', 'Sesja A w całości', 'Dom D, krótka sesja', 'Wersja skrócona']);
  assert.match(await arkusz.locator('.opt[data-co="plan"]').innerText(), /Z harmonogramu, o serię mniej po ocenie porannej\./);
  await arkusz.locator('.opt[data-co="ciezka"]').click();
  assert.equal(await wybrana(arkusz), 'Sesja A w całości');
  await gotowe(strona, arkusz);
  assert.match(await tekst(strona, '.hero'), /6 ćwiczeń, 12 serii/);
  assert.match(await strona.locator('.status').innerText(), /Ocena poranna 4, baza 2: ciężka sesja z Twojego wyboru, w całości/);
  // Stary zapis wyboru z planu 5–16 („rdzen”) czyta się jako ciężka sesja z wyboru.
  await wpiszDoBazy(strona, { ustawienia: { 'wybor:2026-12-23': { co: 'rdzen', gdzie: 'silownia' } } });
  await naDzis(strona);
  assert.match(await tekst(strona, '.hero'), /6 ćwiczeń, 12 serii/);
  bezBledow(bledy); await kontekst.close();
});

test('baza + 2 w domu: zamiennik wzięty w trakcie wizyty zostaje przy zapasie o 1 większym', async () => {
  // Reguła oceny porannej zmniejsza dziś trening: o serię mniej i RIR o 1 wyżej. Zamiana ćwiczenia nie może tego cofnąć.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { miejsce: 'dom' }, oceny: oceny('2026-12-23', 4) });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  await strona.getByRole('button', { name: /^Zaczynam/ }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60);
  await strona.getByRole('button', { name: /zrobion[ay]$/ }).filter({ hasText: /Walking pad/ }).click();
  await strona.locator('.sess-head .prog-bars').first().waitFor();
  const etykieta = async () => (await strona.locator('.target-top .t-label').innerText()).replace(/\s+/g, ' ').trim();
  assert.equal(await etykieta(), 'Seria 1 z 1, cel 10–20 powt., RIR 4');
  await strona.locator('.chips .chip', { hasText: 'Zamień' }).click();
  const zamiana = strona.locator('.sheet[data-typ="zamien"]'); await zamiana.waitFor();
  await zamiana.locator('.opt', { hasText: 'nogi na krześle' }).click(); await zamiana.waitFor({ state: 'detached' });
  assert.equal((await strona.locator('.ex-title h1').innerText()).trim(), 'Spięcia brzucha, nogi na krześle');
  assert.equal(await etykieta(), 'Seria 1 z 1, cel 10–20 powt., RIR 4', 'zamiennik bierze zapas dzisiejszej wizyty, a nie pełnej sesji');
  bezBledow(bledy); await kontekst.close();
});

test('baza + 2 w planie 5–16 w domu: inny wariant wzięty w trakcie wizyty zostaje przy zapasie o 1 większym', async () => {
  // Poniedziałek 18.01.2027, start planu 5–16, Sesja A w domu. Ocena poranna zmniejsza dziś trening: 2 serie zamiast 3
  // i RIR 3 zamiast 2. Zamiana wariantu nie może przywrócić zapasu z pełnej sesji.
  const { strona, kontekst, bledy } = await otworz({ czas: '2027-01-18T18:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { plan516Start: '2027-01-18', plan516Tryb: '3x', miejsce: 'dom' }, oceny: oceny('2027-01-18', 4) });
  await naDzis(strona);
  assert.equal(await h1(strona), 'Sesja A');
  await strona.getByRole('button', { name: /^Zaczynam/ }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60);
  await strona.getByRole('button', { name: /zrobion[ay]$/ }).filter({ hasText: /Walking pad/ }).click();
  await strona.locator('.sess-head .prog-bars').first().waitFor();
  const etykieta = async () => (await strona.locator('.target-top .t-label').innerText()).replace(/\s+/g, ' ').trim();
  assert.equal((await strona.locator('.ex-title h1').innerText()).trim(), 'Spięcia brzucha z obciążeniem');
  assert.equal(await etykieta(), 'Seria 1 z 2, cel 10–30 powt., RIR 3');
  await strona.locator('.chips .chip', { hasText: 'Inny wariant' }).click();
  const zamiana = strona.locator('.sheet[data-typ="zamien"]'); await zamiana.waitFor();
  assert.match((await zamiana.locator('.opt', { hasText: 'nogi na krześle' }).innerText()).replace(/\s+/g, ' '), /2 serie, 10–30 powt\., RIR 3/, 'arkusz zapowiada ten sam zapas, który będzie po zamianie');
  await zamiana.locator('.opt', { hasText: 'nogi na krześle' }).click(); await zamiana.waitFor({ state: 'detached' });
  assert.equal((await strona.locator('.ex-title h1').innerText()).trim(), 'Spięcia brzucha, nogi na krześle');
  assert.equal(await etykieta(), 'Seria 1 z 2, cel 10–30 powt., RIR 3', 'zamieniony wariant bierze zapas dzisiejszej wizyty, a nie pełnej sesji');
  bezBledow(bledy); await kontekst.close();
});

test('plan podstawowy: dzień po ciężkiej sesji z wyboru ma walking pad albo dzień wolny z poprzedniego dnia i mówi dlaczego', async () => {
  const ciezkaP = (dzien) => gotowaWizyta(dzien, { sesja: 'PODST_A', kolejka: 0, plan: '1-4', miejsce: 'silownia', zr: 12, ws: 12 });
  // Sobota po ciężkiej sesji zrobionej w piątek (dzień walking padu): sobota bierze piątkowy walking pad. To zwykły dzień
  // planu, nie dzień przerwy, więc zdanie nie obiecuje wolnego.
  const a = await otworz({ czas: '2026-12-26T18:00:00+01:00', wariant: 'podstawowy' });
  await wpiszDoBazy(a.strona, { ustawienia: { pierwszyDzien: '2026-12-21', 'powrot:2026-12-26': true }, wizyty: [ciezkaP('2026-12-25')] });
  await naDzis(a.strona);
  assert.equal(await h1(a.strona), 'Walking pad');
  assert.match(await tekst(a.strona, '.hero'), /20–40 min, tempo swobodnej rozmowy\. Wczoraj była ciężka sesja, więc dziś wypada wczorajszy walking pad\./);
  assert.doesNotMatch(await tekst(a.strona, '.hero'), /dzień przerwy|możesz też mieć wolne/);
  const lista = await otworzWybor(a.strona);
  assert.deepEqual(await opcje(lista), ['Walking pad', 'Sesja B']);
  assert.match(await lista.locator('.opt[data-co="plan"]').innerText(), /Po wczorajszej ciężkiej sesji\./);
  await gotowe(a.strona, lista);
  bezBledow(a.bledy); await a.kontekst.close();
  // Czwartek po ciężkiej sesji zrobionej w środę (dzień wolny z planu): czwartek bierze środowy dzień wolny.
  const b = await otworz({ czas: '2026-12-24T18:00:00+01:00', wariant: 'podstawowy' });
  await wpiszDoBazy(b.strona, { ustawienia: { pierwszyDzien: '2026-12-21', 'powrot:2026-12-24': true }, wizyty: [ciezkaP('2026-12-23')] });
  await naDzis(b.strona);
  assert.equal(await h1(b.strona), 'Dziś wolne');
  assert.match(await tekst(b.strona, '.hero'), /Wczoraj była ciężka sesja, więc dziś wypada wczorajszy dzień wolny\./);
  const wolny = await otworzWybor(b.strona);
  assert.deepEqual(await opcje(wolny), ['Dziś wolne', 'Sesja B']);
  await gotowe(b.strona, wolny);
  // Dzień, który po przesunięciu stał się wolny, nie jest potem w siatce dniem opuszczonym.
  await ustawCzas(b.strona, '2026-12-25T18:00:00+01:00'); await przezPowrot(b.strona);
  await karta(b.strona, 'Regularność');
  assert.match(await kratkaDnia(b.strona, 3), /s-R/);
  bezBledow(b.bledy); await b.kontekst.close();
});
