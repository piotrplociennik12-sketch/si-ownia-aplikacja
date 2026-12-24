#!/usr/bin/env node
// Robi zrzuty ekranu aplikacji do pliku „Pod ręką” (pod-reka/obrazy/*.jpg). Właściciel widzi na nich to, co doszło
// w bieżącym wydaniu, bez otwierania aplikacji. Zrzuty pochodzą z aplikacji uruchomionej w przeglądarce bez okna,
// z danymi testowymi; nie ma na nich żadnych danych właściciela.
//
// Uruchomienie: node tools/build-app.mjs && node tools/zrzuty-pod-reka.mjs
// Po zmianie wyglądu ekranów zrób zrzuty od nowa, a potem zbuduj plik: node tools/build-pod-reka.mjs <katalog>.

import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { otworz, zamknijSrodowisko, wpiszDoBazy, minelo, zrobione, pomin, naEkran, gotowaWizyta, dokonczSerie } from '../test/e2e/pomoc.mjs';

const KAT = join(dirname(fileURLToPath(import.meta.url)), '..', 'pod-reka', 'obrazy');
mkdirSync(KAT, { recursive: true });
const SZER = 440, START516 = '2027-01-18';
/** Zrzut górnej części ekranu o podanej wysokości (w punktach), w podwójnej gęstości, żeby był ostry na telefonie. */
async function zrzut(strona, nazwa, wys, odGory = 0) {
  await strona.waitForTimeout(400);
  await strona.screenshot({ path: join(KAT, nazwa + '.jpg'), type: 'jpeg', quality: 78, clip: { x: 0, y: odGory, width: SZER, height: wys } });
  console.log('zrzut: pod-reka/obrazy/' + nazwa + '.jpg');
}
const otworzCiemny = (czas) => otworz({ czas, motyw: 'dark', szer: SZER, wys: 956, skala: 2 });

// 1. Dzień lekki planu 1–4: karta z odnośnikiem „Inny plan na dziś” i arkusz po wyborze domu.
{
  const { strona, kontekst } = await otworzCiemny('2026-12-22T18:00:00+01:00');
  await zrzut(strona, 'dzis-inny-plan', 650);
  await strona.getByRole('button', { name: 'Inny plan na dziś' }).click();
  const arkusz = strona.locator('.sheet[data-typ="plan"]'); await arkusz.waitFor();
  await arkusz.locator('.seg button', { hasText: /^Dom/ }).click();
  const gora = Math.max(0, Math.floor((await arkusz.boundingBox()).y) - 12);
  await zrzut(strona, 'arkusz-plan-dom', 956 - gora, gora);
  await kontekst.close();
}
// 1b. Plan 5–16, dzień po sesji rdzenia zrobionej dzień wcześniej: arkusz z pozycją „Dzień bez sesji”.
{
  const { strona, kontekst } = await otworzCiemny('2027-01-20T18:00:00+01:00');
  await wpiszDoBazy(strona, { ustawienia: { plan516Start: START516, plan516Tryb: 'codzienny' }, wizyty: [
    gotowaWizyta('2027-01-18', { plan: '5-16', sesja: '516_A', kolejka: 0 }),
    gotowaWizyta('2027-01-19', { plan: '5-16', sesja: '516_B', nazwa: 'Sesja B', kolejka: 1 }),
  ] });
  await strona.evaluate(() => { location.hash = '#/dzis'; }); await naEkran(strona, 'dzis');
  await strona.getByRole('button', { name: 'Inny plan na dziś' }).click();
  const arkusz = strona.locator('.sheet[data-typ="plan"]'); await arkusz.waitFor();
  await arkusz.locator('.opt[data-co="wolne"]').click();
  const gora = Math.max(0, Math.floor((await arkusz.boundingBox()).y) - 12);
  await zrzut(strona, 'arkusz-dzien-bez-sesji', 956 - gora, gora);
  await kontekst.close();
}
// 2. Ustawienia: plan 5–16 z datą i trybem, przed dniem startu.
{
  const { strona, kontekst } = await otworzCiemny('2026-12-22T18:00:00+01:00');
  await wpiszDoBazy(strona, { ustawienia: { plan516Start: START516, plan516Tryb: '3x' } });
  await strona.evaluate(() => { location.hash = '#/ustawienia'; }); await naEkran(strona, 'ustawienia');
  await strona.locator('section[data-dzial="plan516"] h2').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await strona.waitForTimeout(200);
  const dzial = await strona.locator('section[data-dzial="plan516"]').boundingBox();
  await zrzut(strona, 'ustawienia-plan-516', Math.min(956, Math.ceil(dzial.height) + 28), Math.max(0, Math.floor(dzial.y) - 14));
  await kontekst.close();
}
// 3. Plan 5–16 na siłowni: arkusz „Zajęta?” z wariantami slotu.
{
  const { strona, kontekst } = await otworzCiemny(START516 + 'T21:15:00+01:00');
  await wpiszDoBazy(strona, { ustawienia: { plan516Start: START516, plan516Tryb: '3x' } });
  await strona.evaluate(() => { location.hash = '#/dzis'; }); await naEkran(strona, 'dzis');
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click(); await naEkran(strona, 'sesja');
  await minelo(strona, 11 * 60); await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
  for (let i = 0; i < 3; i++) { await zrobione(strona, '30'); if (await strona.getByRole('button', { name: 'Pomiń' }).count()) await pomin(strona); }
  await strona.getByRole('button', { name: 'Zajęta?' }).click();
  const arkusz = strona.locator('.sheet[data-typ="zamien"]'); await arkusz.waitFor();
  const gora = Math.max(0, Math.floor((await arkusz.boundingBox()).y) - 12);
  await zrzut(strona, 'arkusz-warianty', 956 - gora, gora);
  await kontekst.close();
}
// 4. Regularność (krok B1): stos 12 tygodni, ekran powrotu, wizyta po przerwie i arkusz uzupełniania dni.
{
  const dzien = (pon, n) => new Date(Date.parse(pon + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  /** Wizyty z zapisu tygodni (plan codzienny): F pełna, P niepełna, S skrócona, W walking pad, Z odpoczynek z reguły, M i kreska: nic. */
  const zTygodni = (tygodnie, pon0 = '2026-12-14') => {
    const wizyty = [];
    let k = 0;
    const lekka = { sesja: 'CODZ_L1', nazwa: 'Wizyta L1', rodzaj: 'lekka', kolejka: null, zr: 4, ws: 4 };
    tygodnie.forEach((t, ti) => t.split('').forEach((s, di) => {
      const d = dzien(pon0, ti * 7 + di), ciezki = di === 0 || di === 2 || di === 4;
      const ciezka = (pola = {}) => { const w = gotowaWizyta(d, { sesja: k ? 'CODZ_B' : 'CODZ_A', nazwa: k ? 'Sesja B' : 'Sesja A', kolejka: k, ...pola }); k = (k + 1) % 2; return w; };
      if (s === 'F') wizyty.push(ciezki ? ciezka() : gotowaWizyta(d, lekka));
      else if (s === 'P') wizyty.push(ciezki ? ciezka({ stan: 'niepelna', zr: 6, ws: 12 }) : gotowaWizyta(d, { ...lekka, stan: 'niepelna', zr: 2 }));
      else if (s === 'S') wizyty.push(gotowaWizyta(d, { ...lekka, stan: 'skrocona', tryb: 'skrot', zr: 1, ws: 1 }));
      else if (s === 'W') wizyty.push(gotowaWizyta(d, { sesja: 'WALKING_PAD', nazwa: 'Walking pad', rodzaj: 'chod', kolejka: null, zr: 0, ws: 0, rozgrzewka: { co: 'Walking pad', minuty: [20, 40], zrobioneMin: 30 } }));
      else if (s === 'Z') wizyty.push(gotowaWizyta(d, { sesja: 'CODZ_L2', nazwa: 'Wizyta L2', rodzaj: 'odpoczynek', stan: 'odpoczynek', kolejka: null, zr: 0, ws: 0 }));
    }));
    return wizyty;
  };
  const TRZY = ['--FSFWF', 'FFPMWFZ', 'FWFFWFS'], SIEDEM = [...TRZY, 'FFFWFMM', 'FWFSFFW', 'MFFWFFF', 'FWPFWFS'];
  const doKarty = async (strona) => { await strona.getByRole('link', { name: 'Regularność', exact: true }).click(); await naEkran(strona, 'regularnosc'); };
  // 4a. Stos po siedmiu tygodniach: wtorek tygodnia 7, od kafli do końca legendy.
  {
    const { strona, kontekst } = await otworzCiemny('2027-02-02T18:00:00+01:00');
    await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-16', 'powrot:2027-02-02': true, 'nowosci:regularnosc': { ukryte: true } }, wizyty: zTygodni(SIEDEM) });
    await naEkran(strona, 'dzis'); await doKarty(strona);
    const legenda = await strona.locator('.gridwrap .legend').boundingBox();
    await zrzut(strona, 'regularnosc-stos', Math.min(956, Math.ceil(legenda.y + legenda.height) + 14));
    await kontekst.close();
  }
  // 4b. Ekran powrotu: środa tygodnia 3 po dwóch opuszczonych dniach, przed godziną startu.
  {
    const { strona, kontekst } = await otworzCiemny('2027-01-06T18:00:00+01:00');
    await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-16' }, wizyty: zTygodni(TRZY) });
    await naEkran(strona, 'powrot');
    const cel = await strona.locator('.back-goal').boundingBox(), przycisk = await strona.locator('.view-powrot .btn-primary').boundingBox();
    const gora = Math.max(0, Math.floor(cel.y) - 28);
    await zrzut(strona, 'ekran-powrotu', Math.ceil(przycisk.y + przycisk.height) + 28 - gora, gora);
    await kontekst.close();
  }
  // 4c. Podsumowanie wizyty po przerwie: ten sam dzień po godzinie startu.
  {
    const { strona, kontekst } = await otworzCiemny('2027-01-06T22:30:00+01:00');
    await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-16' }, wizyty: zTygodni(TRZY) });
    await naEkran(strona, 'powrot');
    await strona.getByRole('button', { name: 'Wracam: zaczynam wizytę' }).click(); await naEkran(strona, 'sesja');
    await minelo(strona, 11 * 60); await strona.getByRole('button', { name: 'Bieżnia zrobiona' }).click();
    await dokonczSerie(strona);
    await strona.getByRole('button', { name: 'Zakończ wizytę', exact: true }).click(); await naEkran(strona, 'po');
    await strona.waitForTimeout(900);
    const glowa = await strona.locator('.view h1').first().boundingBox(), linia = await strona.locator('.proofline').boundingBox();
    const gora = Math.max(0, Math.floor(glowa.y) - 48);
    await zrzut(strona, 'po-wizycie-powrot', Math.ceil(linia.y + linia.height) + 24 - gora, gora);
    await kontekst.close();
  }
  // 4d. Arkusz „Uzupełnij wcześniejsze dni”: środa tygodnia 1, aplikacja od soboty, trzy dni już wpisane.
  {
    const { strona, kontekst } = await otworzCiemny('2026-12-23T18:00:00+01:00');
    await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-19', 'powrot:2026-12-23': true, 'nowosci:regularnosc': { ukryte: true } }, wizyty: [gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', kolejka: 0 })] });
    await naEkran(strona, 'dzis'); await doKarty(strona);
    await strona.getByRole('button', { name: 'Uzupełnij wcześniejsze dni' }).click();
    const arkusz = strona.locator('.sheet[data-typ="wsteczny"]'); await arkusz.waitFor();
    const wiersz = (nazwa) => arkusz.locator('.wst-dzien', { hasText: nazwa });
    await wiersz('Niedziela, 20 grudnia').getByRole('button', { name: 'W domu' }).click();
    await wiersz('Sobota, 19 grudnia').getByRole('button', { name: 'Nie było' }).click();
    await wiersz('Piątek, 18 grudnia').getByRole('button', { name: 'Pełna' }).click();
    const gora = Math.max(0, Math.floor((await arkusz.boundingBox()).y) - 12);
    await zrzut(strona, 'arkusz-wsteczny', 956 - gora, gora);
    await kontekst.close();
  }
}
// 5. Planowany dzień wolny: karta Regularność zaraz po aktualizacji (ramka z nowościami i kropka) oraz arkusz ze świętami.
{
  const { strona, kontekst } = await otworzCiemny('2026-12-23T18:00:00+01:00');
  const lekka = { sesja: 'CODZ_L1', nazwa: 'Wizyta L1', rodzaj: 'lekka', kolejka: null, zr: 4, ws: 4 };
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-19', 'powrot:2026-12-23': true }, wizyty: [gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', kolejka: 0 }), gotowaWizyta('2026-12-22', lekka)] });
  await naEkran(strona, 'dzis');
  await strona.getByRole('link', { name: 'Regularność', exact: true }).click(); await naEkran(strona, 'regularnosc');
  await zrzut(strona, 'regularnosc-nowosci', 956);
  await strona.locator('[data-nowosci]').getByRole('button', { name: 'Zaplanuj dni wolne' }).click();
  const arkusz = strona.locator('.sheet[data-typ="wolne"]'); await arkusz.waitFor();
  for (const d of ['Czwartek, 24 grudnia', 'Piątek, 25 grudnia', 'Sobota, 26 grudnia']) await arkusz.locator('.toggle', { hasText: d }).click();
  // Dotknięcie przełącznika przewija arkusz; zrzut ma pokazać jego górę: opis, licznik limitu i zdanie o tygodniu.
  await strona.evaluate(() => document.querySelectorAll('.sheet, .sheet *').forEach((el) => { if (el.scrollTop) el.scrollTop = 0; }));
  await strona.waitForTimeout(200);
  const gora = Math.max(0, Math.floor((await arkusz.boundingBox()).y) - 12);
  await zrzut(strona, 'arkusz-dni-wolne', 956 - gora, gora);
  await kontekst.close();
}
// 7. Ciężka sesja z wyboru (decyzja właściciela z 24.12.2026): czwartek, dzień lekki, po sesjach A i B. Arkusz „Plan na
//    dziś” z zaznaczoną sesją A z kolejki i ekran Dziś po wyborze.
{
  const ciezka = (d, k) => gotowaWizyta(d, { sesja: k ? 'CODZ_B' : 'CODZ_A', nazwa: k ? 'Sesja B' : 'Sesja A', kolejka: k, plan: '1-4', miejsce: 'silownia', zr: 12, ws: 12 });
  const { strona, kontekst } = await otworzCiemny('2026-12-24T20:13:00+01:00');
  await wpiszDoBazy(strona, { ustawienia: { pierwszyDzien: '2026-12-21', 'nowosci:regularnosc': { ukryte: true } }, wizyty: [ciezka('2026-12-21', 0), ciezka('2026-12-23', 1)],
    maszyny: [{ klucz: 'T01:maszyna', ustawienie: '4', uwagi: '', zdjecie: false, czas: 1 }] });
  await strona.evaluate(() => { location.hash = '#/dzis'; }); await naEkran(strona, 'dzis');
  await strona.getByRole('button', { name: 'Inny plan na dziś' }).click();
  const arkusz = strona.locator('.sheet[data-typ="plan"]'); await arkusz.waitFor();
  await arkusz.locator('.opt[data-co="ciezka"]').click();
  const gora = Math.max(0, Math.floor((await arkusz.boundingBox()).y) - 12);
  await zrzut(strona, 'arkusz-ciezka', 956 - gora, gora);
  await arkusz.getByRole('button', { name: 'Gotowe' }).click(); await arkusz.waitFor({ state: 'detached' });
  await zrzut(strona, 'dzis-ciezka', 700);
  await kontekst.close();
}
// 6. Poziom planu i przywracanie kopii: arkusz „Poziom planu” w tygodniu po tygodniu bez kompletu oraz arkusz
//    przywracania, gdy telefon ma wpisy, których w kopii nie ma.
{
  const lekka = (d) => gotowaWizyta(d, { sesja: 'CODZ_L1', nazwa: 'Wizyta L1', rodzaj: 'lekka', kolejka: null, zr: 4, ws: 4 });
  const A = (d) => gotowaWizyta(d, { sesja: 'CODZ_A', kolejka: 0 }), B = (d) => gotowaWizyta(d, { sesja: 'CODZ_B', nazwa: 'Sesja B', kolejka: 1 });
  const seria = (id, dzien) => ({ id, wizytaId: 'x', dzien, cwiczenie: 'T01', wariant: 'maszyna', nr: 1, kg: 40, powt: 10, rir: 3 });
  const serie = (ile, dzien, p) => Array.from({ length: ile }, (_, i) => seria(p + i, dzien));
  const schowane = { pierwszyDzien: '2026-12-21', 'nowosci:regularnosc': { ukryte: true } };
  // Poziom: tydzień 2 po tygodniu z dwiema ciężkimi sesjami; w tym tygodniu piątek jest dniem wolnym.
  const a = await otworzCiemny('2026-12-30T18:00:00+01:00');
  await wpiszDoBazy(a.strona, { ustawienia: { ...schowane, 'powrot:2026-12-30': true, dniWolne: ['2027-01-01'] }, wizyty: [A('2026-12-21'), lekka('2026-12-22'), B('2026-12-23'), A('2026-12-28'), lekka('2026-12-29')] });
  await naEkran(a.strona, 'dzis');
  await a.strona.locator('[data-poziom]').click();
  const poziom = a.strona.locator('.sheet[data-typ="poziom"]'); await poziom.waitFor();
  let gora = Math.max(0, Math.floor((await poziom.boundingBox()).y) - 150);
  await zrzut(a.strona, 'arkusz-poziom', 956 - gora, gora);
  await a.kontekst.close();
  // Kopia z telefonu po trzech wizytach.
  const b = await otworzCiemny('2026-12-23T23:10:00+01:00');
  const dane = { ustawienia: schowane, wizyty: [A('2026-12-21'), lekka('2026-12-22'), B('2026-12-23')], serie: [...serie(17, '2026-12-21', 'a'), ...serie(4, '2026-12-22', 'b'), ...serie(17, '2026-12-23', 'c')] };
  await wpiszDoBazy(b.strona, dane); await naEkran(b.strona, 'dzis');
  await b.strona.getByRole('button', { name: 'Ustawienia' }).click(); await naEkran(b.strona, 'ustawienia');
  const [pobranie] = await Promise.all([b.strona.waitForEvent('download'), b.strona.getByRole('button', { name: 'Zrób kopię danych' }).click()]);
  const plik = { name: pobranie.suggestedFilename(), mimeType: 'application/json', buffer: readFileSync(await pobranie.path()) };
  await b.kontekst.close();
  // Ten sam telefon cztery dni później: doszły dwie wizyty, a właściciel wybiera starą kopię.
  const c = await otworzCiemny('2026-12-27T10:00:00+01:00');
  await wpiszDoBazy(c.strona, { ustawienia: { ...schowane, 'powrot:2026-12-27': true }, wizyty: [...dane.wizyty, lekka('2026-12-24'), A('2026-12-25')], serie: [...dane.serie, ...serie(4, '2026-12-24', 'd'), ...serie(17, '2026-12-25', 'e')] });
  await naEkran(c.strona, 'dzis');
  await c.strona.getByRole('button', { name: 'Ustawienia' }).click(); await naEkran(c.strona, 'ustawienia');
  await c.strona.locator('[data-plik-kopii]').setInputFiles(plik);
  const przywroc = c.strona.locator('.sheet[data-typ="przywroc"]'); await przywroc.waitFor();
  gora = Math.max(0, Math.floor((await przywroc.boundingBox()).y) - 12);
  await zrzut(c.strona, 'arkusz-przywracanie', 956 - gora, gora);
  await c.kontekst.close();
}
await zamknijSrodowisko();
