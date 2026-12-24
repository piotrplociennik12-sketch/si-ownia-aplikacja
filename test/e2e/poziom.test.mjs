// Testy w przeglądarce: wyjaśnienie poziomu planu (arkusz „Poziom planu”, wejście z nagłówka ekranu Dziś i z karty
// Regularność, zdanie po wizycie przy komplecie ciężkich sesji).
// Uruchomienie: node tools/build-app.mjs && node --test "test/e2e/*.test.mjs"
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { otworz, zamknijSrodowisko, calaWizyta, uklad, naEkran, karta, wpiszDoBazy, gotowaWizyta, ustawCzas } from './pomoc.mjs';

after(zamknijSrodowisko);

const tekst = (strona, sel = '.scr') => strona.locator(sel).innerText();
const bezBledow = (bledy) => assert.deepEqual(bledy, [], 'konsola przeglądarki bez błędów');
async function dobryUklad(strona, gdzie) {
  assert.deepEqual(await uklad(strona), { male: [], zaSzerokie: [], przewijaniePoziome: false }, 'układ: ' + gdzie);
}
const lekka = (dzien, sesja = 'CODZ_L1') => gotowaWizyta(dzien, { sesja, nazwa: sesja === 'CODZ_L1' ? 'Wizyta L1' : 'Wizyta L2', rodzaj: 'lekka', kolejka: null, zr: 4, ws: 4 });
const A = (dzien) => gotowaWizyta(dzien, { sesja: 'CODZ_A', kolejka: 0 });
const B = (dzien) => gotowaWizyta(dzien, { sesja: 'CODZ_B', nazwa: 'Sesja B', kolejka: 1 });
/** Ustawienia wspólne: aplikacja działa od poniedziałku tygodnia 1, informacja o nowościach schowana, ekran powrotu już był. */
const ust = (dzis, inne = {}) => ({ pierwszyDzien: '2026-12-21', 'nowosci:regularnosc': { ukryte: true }, ['powrot:' + dzis]: true, ...inne });
async function arkuszPoziomu(strona) {
  await strona.locator('[data-poziom]').click();
  const a = strona.locator('.sheet[data-typ="poziom"]'); await a.waitFor();
  return a;
}
const zamknij = async (strona) => { await strona.locator('.sheet').getByRole('button', { name: 'Gotowe' }).click(); await strona.locator('.sheet').waitFor({ state: 'detached' }); };

test('nagłówek ekranu Dziś otwiera arkusz poziomu i nie zabiera miejsca; tydzień 1 bez historii', async () => {
  const { strona, kontekst, bledy } = await otworz();
  const przycisk = strona.locator('[data-poziom]');
  assert.equal(await przycisk.evaluate((el) => el.tagName), 'BUTTON');
  assert.match(await przycisk.innerText(), /Poniedziałek, 21 grudnia\s+Tydzień 1 planu/);
  assert.match(await przycisk.getAttribute('aria-label'), /Tydzień 1 planu.*poziom/i);
  const ramka = await przycisk.boundingBox();
  assert.ok(ramka.height >= 44, 'cel dotyku nagłówka ma co najmniej 44 px');
  const film = await strona.locator('.exrow .icon-btn.film').first().boundingBox(), pasek = await strona.locator('.tabbar').boundingBox();
  assert.ok(film.y + film.height <= pasek.y, 'film pierwszego ćwiczenia zostaje nad paskiem kart');
  await dobryUklad(strona, 'ekran Dziś z przyciskiem poziomu');
  const a = await arkuszPoziomu(strona), t = (await a.innerText()).replace(/\s+/g, ' ');
  assert.match(t, /Poziom planu Tydzień 1 planu, poziom 1 z 4\./);
  assert.match(t, /Poziom ustala liczbę serii i zapas powtórzeń \(RIR\) w ćwiczeniach\./);
  assert.match(t, /Ciężkie sesje w tym tygodniu: 0 z 3\. Do zrobienia: poniedziałek, środa, piątek\. Komplet to warunek awansu na poziom 2\./);
  assert.match(t, /Rośnie co tydzień, jeśli poprzedni tydzień miał komplet ciężkich sesji zrobionych w całości i był bez objawów pogorszenia po wysiłku\./);
  assert.doesNotMatch(t, /nie zaznaczysz/, 'warunkiem awansu jest brak objawów, a nie ich niezaznaczenie');
  assert.doesNotMatch(t, /Poprzednie tygodnie/);
  assert.match(t, /Liczą się ciężkie sesje zrobione w całości i zapisane w aplikacji, także w innym dniu niż w harmonogramie; sesja przerwana i wpis wsteczny nie\./);
  assert.match(t, /Objawy zaznaczaj zawsze, gdy są/);
  await dobryUklad(strona, 'arkusz poziomu');
  await zamknij(strona);
  bezBledow(bledy); await kontekst.close();
});

test('tydzień po brakującej sesji i tydzień po objawach: arkusz mówi, dlaczego poziom został', async () => {
  const pon = '2026-12-28';
  const a = await otworz({ czas: pon + 'T18:00:00+01:00' });
  await wpiszDoBazy(a.strona, { ustawienia: ust(pon), wizyty: [A('2026-12-21'), lekka('2026-12-22'), B('2026-12-23')] });
  await naEkran(a.strona, 'dzis');
  assert.match(await a.strona.locator('[data-poziom]').innerText(), /Tydzień 2 planu, poziom 1/);
  let t = (await (await arkuszPoziomu(a.strona)).innerText()).replace(/\s+/g, ' ');
  assert.match(t, /Tydzień 2 planu, poziom 1 z 4\./);
  assert.match(t, /Poprzednie tygodnie Tydzień 1: 2 z 3 ciężkich sesji\. Poziom 1 został\./);
  bezBledow(a.bledy); await a.kontekst.close();
  // Komplet sesji, ale w tygodniu zaznaczone objawy pogorszenia po wysiłku.
  const b = await otworz({ czas: pon + 'T18:00:00+01:00' });
  await wpiszDoBazy(b.strona, { ustawienia: ust(pon), wizyty: [A('2026-12-21'), B('2026-12-23'), A('2026-12-25')], oceny: [{ dzien: '2026-12-24', ocena: 4, flaga: true, masa: null }] });
  await naEkran(b.strona, 'dzis');
  t = (await (await arkuszPoziomu(b.strona)).innerText()).replace(/\s+/g, ' ');
  assert.match(t, /Tydzień 1: objawy pogorszenia po wysiłku\. Poziom 1 został\./);
  bezBledow(b.bledy); await b.kontekst.close();
  // Komplet bez objawów: poziom 2 i wpis o awansie.
  const c = await otworz({ czas: pon + 'T18:00:00+01:00' });
  await wpiszDoBazy(c.strona, { ustawienia: ust(pon), wizyty: [A('2026-12-21'), B('2026-12-23'), A('2026-12-25')] });
  await naEkran(c.strona, 'dzis');
  assert.match(await c.strona.locator('[data-poziom]').innerText(), /Tydzień 2 planu$/);
  t = (await (await arkuszPoziomu(c.strona)).innerText()).replace(/\s+/g, ' ');
  assert.match(t, /Tydzień 2 planu, poziom 2 z 4\./);
  assert.match(t, /Tydzień 1: komplet, awans na poziom 2\./);
  bezBledow(c.bledy); await c.kontekst.close();
});

test('dni wolne w dniach ciężkich sesji: komplet zostaje możliwy z sesją z wyboru, także w dniu wolnym; karta Regularność otwiera ten sam arkusz', async () => {
  // Środa: poniedziałek zrobiony, czwartek, piątek i sobota zaplanowane jako wolne. Zostają środa (z harmonogramu)
  // i niedziela (z własnego wyboru: ciężką sesję da się wybrać każdego dnia, decyzja właściciela z 24.12.2026).
  const sr = '2026-12-23';
  const { strona, kontekst, bledy } = await otworz({ czas: sr + 'T18:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: ust(sr, { dniWolne: ['2026-12-24', '2026-12-25', '2026-12-26'] }), wizyty: [A('2026-12-21'), lekka('2026-12-22')] });
  await naEkran(strona, 'dzis');
  const t = (await (await arkuszPoziomu(strona)).innerText()).replace(/\s+/g, ' ');
  assert.match(t, /Ciężkie sesje w tym tygodniu: 1 z 3\. Do kompletu brakuje 2 ciężkich sesji; w harmonogramie: środa\. Pozostałą możesz wybrać w „Inny plan na dziś”, do niedzieli\. Komplet to warunek awansu na poziom 2\./);
  assert.doesNotMatch(t, /Kompletu w tym tygodniu już nie będzie/);
  await dobryUklad(strona, 'arkusz poziomu: komplet tylko z sesją z wyboru');
  await zamknij(strona);
  await karta(strona, 'Regularność');
  const wiersz = strona.locator('[data-poziom-wiersz]');
  assert.match((await wiersz.innerText()).replace(/\s+/g, ' '), /Poziom planu 1 z 4 ciężkie sesje w tym tygodniu: 1 z 3/);
  await dobryUklad(strona, 'karta Regularność z wierszem poziomu');
  await wiersz.click();
  await strona.locator('.sheet[data-typ="poziom"]').waitFor();
  await zamknij(strona);
  // Czwartek (dzień wolny), środa minęła bez sesji: poza dniami wolnymi zostaje sama niedziela, a brakuje dwóch sesji.
  // Arkusz nie mówi, że komplet jest stracony: w dniu wolnym ciężką sesję da się wybrać, a wizyta liczy się normalnie.
  await ustawCzas(strona, '2026-12-24T18:00:00+01:00');
  await karta(strona, 'Dziś');
  assert.match(await tekst(strona), /Dziś zaplanowany dzień wolny/);
  const czw = (await (await arkuszPoziomu(strona)).innerText()).replace(/\s+/g, ' ');
  assert.match(czw, /Ciężkie sesje w tym tygodniu: 1 z 3\. Do kompletu brakuje 2 ciężkich sesji, a poza zaplanowanymi dniami wolnymi zostaje na to za mało dni\. Wizyta w dniu wolnym liczy się normalnie, więc komplet jest jeszcze możliwy, jeśli w takim dniu wybierzesz ciężką sesję\. Komplet to warunek awansu na poziom 2\./);
  assert.match(czw, /Zaplanowane dni wolne: czwartek, piątek, sobota\./);
  assert.doesNotMatch(czw, /Kompletu w tym tygodniu już nie będzie/);
  await dobryUklad(strona, 'arkusz poziomu: komplet tylko z treningiem w dniu wolnym');
  await zamknij(strona);
  // To samo mówi lista „Plan na dziś”: w dniu wolnym jest na niej ciężka sesja z kolejki.
  await strona.getByRole('button', { name: 'Inny plan na dziś' }).click();
  const planDnia = strona.locator('.sheet[data-typ="plan"]'); await planDnia.waitFor();
  assert.deepEqual(await planDnia.locator('.opt b').allInnerTexts(), ['Wizyta L2', 'Sesja B', 'Wersja skrócona']);
  await planDnia.getByRole('button', { name: 'Gotowe' }).click(); await planDnia.waitFor({ state: 'detached' });
  await karta(strona, 'Regularność');
  assert.match((await wiersz.innerText()).replace(/\s+/g, ' '), /Poziom planu 1 z 4 ciężkie sesje w tym tygodniu: 1 z 3/);
  bezBledow(bledy); await kontekst.close();
});

test('do kompletu brakuje jednej sesji: zdanie w liczbie pojedynczej, także gdy dzisiejszą sesję skróciła ocena poranna', async () => {
  // Sobota: poniedziałek i środa zrobione, piątek minął bez sesji. Harmonogram tygodnia już jej nie przewiduje.
  const sob = '2026-12-26';
  const { strona, kontekst, bledy } = await otworz({ czas: sob + 'T18:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: ust(sob), wizyty: [A('2026-12-21'), lekka('2026-12-22'), B('2026-12-23'), lekka('2026-12-24', 'CODZ_L2')] });
  await naEkran(strona, 'dzis');
  const t = (await (await arkuszPoziomu(strona)).innerText()).replace(/\s+/g, ' ');
  assert.match(t, /Ciężkie sesje w tym tygodniu: 2 z 3\. Do kompletu brakuje 1 ciężkiej sesji, a harmonogram tego tygodnia już jej nie przewiduje\. Możesz ją wybrać w „Inny plan na dziś”, do niedzieli\. Komplet to warunek awansu na poziom 2\./);
  await zamknij(strona);
  await kontekst.close();
  // Piątek, ocena o 3 wyższa niż baza: plan z harmonogramu jest skrócony. Arkusz nie twierdzi, że harmonogram sesji
  // nie przewiduje, i nie wskazuje dzisiejszego dnia: mówi tylko, że sesję da się wybrać.
  const pt = '2026-12-25', b = await otworz({ czas: pt + 'T18:00:00+01:00' });
  const oceny = ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'].map((dzien) => ({ dzien, ocena: 2, flaga: false, masa: null })).concat([{ dzien: pt, ocena: 5, flaga: false, masa: null }]);
  await wpiszDoBazy(b.strona, { ustawienia: ust(pt), oceny, wizyty: [A('2026-12-21'), lekka('2026-12-22'), B('2026-12-23'), lekka('2026-12-24', 'CODZ_L2')] });
  await naEkran(b.strona, 'dzis');
  assert.equal(await b.strona.locator('.hero h1').innerText(), 'Wersja skrócona');
  const u = (await (await arkuszPoziomu(b.strona)).innerText()).replace(/\s+/g, ' ');
  assert.match(u, /Ciężkie sesje w tym tygodniu: 2 z 3\. Do kompletu brakuje 1 ciężkiej sesji\. Możesz ją wybrać w „Inny plan na dziś”, do niedzieli\. Komplet to warunek awansu na poziom 2\./);
  assert.doesNotMatch(u, /harmonogram tego tygodnia już jej nie przewiduje|dziś możesz/i);
  bezBledow(bledy); bezBledow(b.bledy); await b.kontekst.close();
});

test('komplet po trzeciej ciężkiej sesji: zdanie po wizycie, wiersz w karcie Regularność i arkusz', async () => {
  // Druga ciężka sesja tygodnia kompletu nie daje.
  const a = await otworz({ czas: '2026-12-23T21:15:00+01:00' });
  await wpiszDoBazy(a.strona, { ustawienia: ust('2026-12-23'), wizyty: [A('2026-12-21'), lekka('2026-12-22')] });
  await naEkran(a.strona, 'dzis');
  await calaWizyta(a.strona);
  assert.doesNotMatch(await tekst(a.strona), /Komplet ciężkich sesji/);
  bezBledow(a.bledy); await a.kontekst.close();
  // Trzecia daje.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-25T21:15:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: ust('2026-12-25'), wizyty: [A('2026-12-21'), lekka('2026-12-22'), B('2026-12-23'), lekka('2026-12-24', 'CODZ_L2')] });
  await naEkran(strona, 'dzis');
  await calaWizyta(strona);
  assert.match((await tekst(strona)).replace(/\s+/g, ' '), /Komplet ciężkich sesji w tym tygodniu: to warunek awansu na poziom 2\./);
  await dobryUklad(strona, 'ekran po wizycie z kompletem');
  await strona.getByRole('button', { name: 'Zobacz regularność' }).click(); await naEkran(strona, 'regularnosc');
  assert.match((await strona.locator('[data-poziom-wiersz]').innerText()).replace(/\s+/g, ' '), /Poziom planu 1 z 4 komplet ciężkich sesji w tym tygodniu/);
  await strona.locator('[data-poziom-wiersz]').click();
  const t = (await strona.locator('.sheet[data-typ="poziom"]').innerText()).replace(/\s+/g, ' ');
  assert.match(t, /Ciężkie sesje w tym tygodniu: 3 z 3\. Komplet\. Od poniedziałku poziom 2, chyba że w tym tygodniu pojawią się objawy pogorszenia po wysiłku: wtedy plan powtarza poziom\./);
  bezBledow(bledy); await kontekst.close();
});

test('bez poziomów nagłówek nie jest przyciskiem: rozruch i plan 5–16; mały ekran w trybie jasnym', async () => {
  // Rozruch: plan zaczyna się za tydzień.
  const a = await otworz();
  await wpiszDoBazy(a.strona, { ustawienia: { dataStartu: '2026-12-28', 'nowosci:regularnosc': { ukryte: true } } });
  await naEkran(a.strona, 'dzis');
  assert.match(await tekst(a.strona), /Rozruch przed tygodniem 1/);
  assert.equal(await a.strona.locator('[data-poziom]').count(), 0);
  await karta(a.strona, 'Regularność');
  assert.equal(await a.strona.locator('[data-poziom-wiersz]').count(), 0);
  bezBledow(a.bledy); await a.kontekst.close();
  // Plan 5–16 ma bloki, nie poziomy.
  const b = await otworz();
  await wpiszDoBazy(b.strona, { ustawienia: { plan516Start: '2026-12-21', plan516Tryb: '3x', 'nowosci:regularnosc': { ukryte: true } } });
  await naEkran(b.strona, 'dzis');
  assert.match(await tekst(b.strona), /blok 1/);
  assert.equal(await b.strona.locator('[data-poziom]').count(), 0);
  bezBledow(b.bledy); await b.kontekst.close();
  // Mały ekran, tryb jasny: nagłówek i arkusz mieszczą się bez przewijania w poziomie.
  const c = await otworz({ czas: '2026-12-28T18:00:00+01:00', szer: 375, wys: 667, motyw: 'light' });
  await wpiszDoBazy(c.strona, { ustawienia: ust('2026-12-28'), wizyty: [A('2026-12-21'), B('2026-12-23')], oceny: [{ dzien: '2026-12-24', ocena: 4, flaga: true, masa: null }] });
  await naEkran(c.strona, 'dzis');
  await dobryUklad(c.strona, 'ekran Dziś 375 px');
  const t = (await (await arkuszPoziomu(c.strona)).innerText()).replace(/\s+/g, ' ');
  assert.match(t, /Tydzień 1: 2 z 3 ciężkich sesji i objawy pogorszenia po wysiłku\. Poziom 1 został\./);
  await dobryUklad(c.strona, 'arkusz poziomu 375 px');
  bezBledow(c.bledy); await c.kontekst.close();
});

test('błąd w liczeniu poziomu nie odcina ekranu Dziś', async () => {
  const POCZATEK = 'export function opisPoziomu(plan, ustawienia, dane, dzis, opcje = {}) {';
  const { strona, kontekst } = await otworz({ podmien: { 'js/logika/poziom.js': (z) => z.replace(POCZATEK, POCZATEK + ' throw new Error("test: awaria poziomu");') } });
  await naEkran(strona, 'dzis');
  assert.equal(await strona.getByRole('button', { name: 'Zaczynam wizytę' }).count(), 1);
  assert.equal(await strona.locator('[data-poziom]').count(), 0, 'bez opisu poziomu nagłówek jest zwykłym tekstem');
  assert.match(await tekst(strona), /Tydzień 1 planu/);
  await kontekst.close();
});

test('sesja przerwana dziś nie zamyka awansu; ostatni tydzień przed planem 5–16 nie obiecuje poziomu', async () => {
  // Poniedziałek: ciężka sesja zakończona za wcześnie. Da się do niej wrócić, więc arkusz i wiersz nie mówią „poziom zostaje”.
  const a = await otworz();
  await wpiszDoBazy(a.strona, { ustawienia: ust('2026-12-21'), wizyty: [gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', kolejka: 0, stan: 'niepelna', zr: 6, ws: 12 })] });
  await naEkran(a.strona, 'dzis');
  await karta(a.strona, 'Regularność');
  assert.match((await a.strona.locator('[data-poziom-wiersz]').innerText()).replace(/\s+/g, ' '), /Poziom planu 1 z 4 ciężkie sesje w tym tygodniu: 0 z 3$/);
  await a.strona.locator('[data-poziom-wiersz]').click();
  const t = (await a.strona.locator('.sheet[data-typ="poziom"]').innerText()).replace(/\s+/g, ' ');
  assert.match(t, /Do zrobienia: poniedziałek, środa, piątek\./);
  assert.doesNotMatch(t, /Kompletu w tym tygodniu już nie będzie/);
  bezBledow(a.bledy); await a.kontekst.close();
  // Plan 5–16 zaczyna się w najbliższy poniedziałek: komplet nie zapowiada poziomu 2.
  const pt = '2026-12-25';
  const b = await otworz({ czas: pt + 'T21:15:00+01:00' });
  await wpiszDoBazy(b.strona, { ustawienia: ust(pt, { plan516Start: '2026-12-28', plan516Tryb: '3x' }), wizyty: [A('2026-12-21'), lekka('2026-12-22'), B('2026-12-23'), lekka('2026-12-24', 'CODZ_L2')] });
  await naEkran(b.strona, 'dzis');
  const tb = (await (await arkuszPoziomu(b.strona)).innerText()).replace(/\s+/g, ' ');
  assert.match(tb, /To ostatni tydzień tego planu: od poniedziałku zaczyna się plan na tygodnie 5–16, który nie ma poziomów\./);
  assert.doesNotMatch(tb, /poziom 2/);
  await zamknij(b.strona);
  await calaWizyta(b.strona);
  assert.doesNotMatch(await tekst(b.strona), /Komplet ciężkich sesji/);
  bezBledow(b.bledy); await b.kontekst.close();
});

test('komplet możliwy tylko z ciężką sesją z własnego wyboru: arkusz mówi, ile brakuje i gdzie ją wybrać', async () => {
  // Sobota tygodnia 1: zrobiona tylko poniedziałkowa sesja, środa i piątek minęły. Zostały sobota i niedziela.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-26T18:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21' }, wizyty: [
    gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', kolejka: 0, plan: '1-4', miejsce: 'silownia', zr: 12, ws: 12 }),
    gotowaWizyta('2026-12-25', { sesja: 'CODZ_L2', nazwa: 'Wizyta L2', rodzaj: 'lekka', kolejka: null, plan: '1-4', miejsce: 'silownia', zr: 4, ws: 4 }),
  ] });
  await strona.evaluate(() => { location.hash = '#/dzis'; }); await naEkran(strona, 'dzis');
  await strona.locator('[data-poziom]').click();
  const arkusz = strona.locator('.sheet[data-typ="poziom"]');
  await arkusz.waitFor();
  const t = await arkusz.innerText();
  assert.match(t, /Ciężkie sesje w tym tygodniu: 1 z 3\. Do kompletu brakuje 2 ciężkich sesji, a harmonogram tego tygodnia już ich nie przewiduje\. Możesz je wybrać w „Inny plan na dziś”, do niedzieli\. Komplet to warunek awansu na poziom 2\./);
  assert.doesNotMatch(t, /Kompletu w tym tygodniu już nie będzie/);
  assert.match(t, /także w innym dniu niż w harmonogramie/);
  await arkusz.getByRole('button', { name: 'Gotowe' }).click();
  // W niedzielę jeden dzień to za mało na dwie sesje.
  await ustawCzas(strona, '2026-12-27T18:00:00+01:00');
  await strona.evaluate(() => { location.hash = '#/dzis'; }); await naEkran(strona, 'dzis');
  await strona.locator('[data-poziom]').click();
  await arkusz.waitFor();
  assert.match(await arkusz.innerText(), /Kompletu w tym tygodniu już nie będzie, więc poziom 1 zostaje na kolejny tydzień\./);
  assert.deepEqual(bledy, []);
  await kontekst.close();
});
