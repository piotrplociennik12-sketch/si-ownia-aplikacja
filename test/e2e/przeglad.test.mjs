// Testy w przeglądarce: przegląd po 2 i 4 tygodniach (przypomnienie przy check-inie tygodnia 2 i 4, arkusz z liczbami
// okresu i regułami z planu, tekst do skopiowania). Wartości masy i obwodów są przykładowe.
// Uruchomienie: node tools/build-app.mjs && node --test "test/e2e/*.test.mjs"
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { otworz, zamknijSrodowisko, uklad, naEkran, karta, wpiszDoBazy, gotowaWizyta } from './pomoc.mjs';

after(zamknijSrodowisko);

const norm = (t) => t.replace(/\s+/g, ' ').trim();
const bezBledow = (bledy) => assert.deepEqual(bledy, [], 'konsola przeglądarki bez błędów');
async function dobryUklad(strona, gdzie) {
  assert.deepEqual(await uklad(strona), { male: [], zaSzerokie: [], przewijaniePoziome: false }, 'układ: ' + gdzie);
}
const ust = (dzis, inne = {}) => ({ pierwszyDzien: '2026-12-21', 'nowosci:regularnosc': { ukryte: true }, ['powrot:' + dzis]: true, ...inne });
const ocena = (dzien, o, masa = null, flaga = false) => ({ dzien, ocena: o, flaga, masa, czas: 1 });
const POZ_A = [{ id: 'T09', wariant: 'maszyna', modul: 'M6', serie: 2, powt: [10, 15], rir: 3 }, { id: 'T01', wariant: 'maszyna', modul: 'M1', serie: 2, powt: [8, 12], rir: 4 }];
const A = (dzien) => gotowaWizyta(dzien, { sesja: 'CODZ_A', kolejka: 0, pozycje: POZ_A });
const B = (dzien) => gotowaWizyta(dzien, { sesja: 'CODZ_B', nazwa: 'Sesja B', kolejka: 1 });
const L = (dzien, sesja = 'CODZ_L1') => gotowaWizyta(dzien, { sesja, nazwa: sesja === 'CODZ_L1' ? 'Wizyta L1' : 'Wizyta L2', rodzaj: 'lekka', kolejka: null, zr: 4, ws: 4 });
const seria = (w, pozycja, nr, obciazenie, powtorzenia) => ({ id: w.id + ':' + pozycja + ':' + nr, wizytaId: w.id, dzien: w.dzien, sesja: w.sesja, tydzien: 1, poziom: 1, pozycja,
  cwiczenie: w.pozycje[pozycja].id, wariant: w.pozycje[pozycja].wariant, zamiennikZa: null, nr, obciazenie, jednostka: 'kg', powtorzenia, sekundy: null, rir: 3, rirWpisany: false, czas: w.start + nr * 1000, plan: '1-4', miejsce: null, slot: null });
/** Dwa tygodnie planu codziennego do niedzieli 3.01: tydzień 1 ma 5 zaliczonych dni, tydzień 2 sześć (niedziela jeszcze otwarta),
 *  jeden dzień z objawami (29.12), dwie Sesje A z wyciskaniem, check-in tygodnia 1 z talią. */
function dwaTygodnie(dzis, inne = {}) {
  const a1 = A('2026-12-21'), a2 = A('2026-12-28');
  return { ustawienia: ust(dzis), wizyty: [a1, L('2026-12-22'), B('2026-12-23'), L('2026-12-24', 'CODZ_L2'), L('2026-12-26'),
    a2, L('2026-12-29'), B('2026-12-30'), L('2026-12-31', 'CODZ_L2'), A('2027-01-01'), L('2027-01-02')],
    serie: [seria(a1, 1, 1, 37.5, 10), seria(a1, 1, 2, 37.5, 9), seria(a2, 1, 1, 40, 12), seria(a2, 1, 2, 40, 11), seria(a1, 0, 1, 30, 14)],
    oceny: [ocena('2026-12-17', 2), ocena('2026-12-18', 2), ocena('2026-12-19', 2), ocena('2026-12-20', 2), ocena('2026-12-21', 3, 72), ocena('2026-12-23', 4, 72.4), ocena('2026-12-25', 2, 72.8),
      ocena('2026-12-29', 5, null, true), ocena('2026-12-30', 3, 71.9)],
    checkiny: [{ tydzien: '2026-12-21', talia: 80.5, ramie: 31, klatka: 96, uwagi: '', zdjecia: true, zapisano: 1 }], ...inne };
}
const arkusz = (strona) => strona.locator('.sheet[data-typ="przeglad"]');

test('niedziela tygodnia 2: karta check-inu przypomina o przeglądzie; arkusz pokazuje liczby okresu i reguły z planu', async () => {
  const nd = '2027-01-03';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T15:00:00+01:00' });
  await kontekst.grantPermissions(['clipboard-read', 'clipboard-write']);
  await wpiszDoBazy(strona, dwaTygodnie(nd));
  await karta(strona, 'Postęp');
  const przyp = strona.locator('[data-przeglad-karta]');
  assert.match(norm(await przyp.innerText()), /^Koniec tygodnia 2: czas na przegląd po 2 tygodniach\. Otwórz przegląd$/);
  await przyp.getByRole('button', { name: 'Otwórz przegląd' }).click();
  const a = arkusz(strona); await a.waitFor();
  let t = norm(await a.innerText());
  assert.match(t, /^Przegląd po 2 tygodniach Tygodnie 1–2, 21\.12\.2026–3\.01\.2027/);
  assert.equal(await a.locator('[data-przeglad-ile]').getByRole('button', { name: '2 tygodnie' }).getAttribute('aria-pressed'), 'true');
  assert.match(t, /Liczby z okresu obok reguł z Twojego planu\. Aplikacja niczego w planie nie zmienia: decyzja należy do Ciebie\./);
  assert.match(t, /Tydzień 1 5 z 7 ciężkie sesje 2 z 3, najwyższa ocena 4 \(baza 2\), dni z objawami 0, średnia masa 72,4 kg, talia 80,5 cm/);
  // Niedziela 15:00, przed zapisem dnia: wiersz bieżącego tygodnia mówi, że dzień jest jeszcze otwarty.
  assert.match(t, /Tydzień 2 6 z 7 dzisiejszy dzień jeszcze otwarty; ciężkie sesje 3 z 3, najwyższa ocena 5 \(baza 2\), dni z objawami 1, średnia masa 71,9 kg, talia brak/);
  assert.match(t, /Tydzień 1 5 z 7 ciężkie sesje 2 z 3, /);
  assert.match(t, /Wyciskanie na maszynie 37,5 kg × 10, 9 \(21\.12\) → 40 kg × 12, 11 \(28\.12\)/);
  assert.match(t, /Spięcia brzucha 30 kg × 14 \(21\.12\), jedna wizyta/);
  assert.match(t, /Ściąganie drążka brak wizyt/);
  assert.match(t, /Masa, średnia tygodniowa 72,4 kg → 71,9 kg Talia 80,5 cm \(jeden pomiar\)/);
  // Reguły: siedem z dokumentu planu; dwie sprawdzone z liczb, reszta do oceny właściciela.
  assert.equal(await a.locator('.reg').count(), 7);
  assert.equal(await a.locator('.reg[data-stan="dotyczy"]').count(), 1);
  assert.match(t, /Pogorszenie po wysiłku co najmniej raz Co wtedy: Wizyty L w wersji skróconej przez tydzień; przy powtórce powrót do planu podstawowego \(3 wizyty\) Według liczb: dotyczy\. Dni z objawami po wysiłku w tym okresie: 1 \(29\.12\)\. W aplikacji po objawach wizyty lekkie są skrócone przez 4 dni, a kolejny tydzień powtarza poziom planu\./);
  assert.match(t, /Zrobione mniej niż 5 z 7 wizyt przez 2 tygodnie Co wtedy: Szukamy przeszkody \(pora, dojazd, długość wizyty L\); rozważamy plan podstawowy Według liczb: nie dotyczy\. Nie było dwóch tygodni z rzędu poniżej 5 zaliczonych dni \(było: 5 i 6\)\./);
  assert.match(t, /Masa spada Co wtedy: Rozmowa z lekarzem i korekta jedzenia Do Twojej oceny: liczby są powyżej\./);
  await dobryUklad(strona, 'arkusz przeglądu');
  // Cztery tygodnie: okres jest na razie krótszy i arkusz mówi to wprost.
  await a.locator('[data-przeglad-ile]').getByRole('button', { name: '4 tygodnie' }).click();
  t = norm(await a.innerText());
  assert.match(t, /^Przegląd po 4 tygodniach Tygodnie 1–2, 21\.12\.2026–3\.01\.2027/);
  assert.match(t, /Okres obejmuje na razie 2 tygodnie planu\./);
  await a.getByRole('button', { name: 'Kopiuj przegląd do rozmowy' }).click();
  const skopiowany = await strona.evaluate(() => navigator.clipboard.readText());
  assert.match(skopiowany, /^Przegląd po 4 tygodniach: tygodnie 1–2 \(21\.12\.2026–3\.01\.2027\)\nTydzień 1: zaliczone dni 5 z 7, ciężkie sesje 2 z 3, najwyższa ocena 4 \(baza 2\), dni z objawami 0, średnia masa 72,4 kg, talia 80,5 cm\n/);
  assert.match(skopiowany, /\n- Pogorszenie po wysiłku co najmniej raz: dotyczy\. Dni z objawami po wysiłku w tym okresie: 1 \(29\.12\)\.\n/);
  assert.match(norm(await strona.locator('.toast').innerText()), /^Przegląd skopiowany$/);
  await a.getByRole('button', { name: 'Gotowe' }).click();
  await a.waitFor({ state: 'detached' });
  bezBledow(bledy); await kontekst.close();
});

test('wejście do przeglądu z listy check-inów: jest po pierwszej niedzieli planu, nie ma go pierwszego dnia ani w planie 5–16', async () => {
  // Pierwszy dzień: za wcześnie na przegląd, więc przycisku nie ma.
  const a1 = await otworz();
  await karta(a1.strona, 'Postęp');
  assert.equal(await a1.strona.locator('[data-przeglad-wejscie]').count(), 0);
  assert.equal(await a1.strona.locator('[data-przeglad-karta]').count(), 0);
  bezBledow(a1.bledy); await a1.kontekst.close();

  // Czwartek tygodnia 2: przypomnienia nie ma (to nie koniec tygodnia 2), ale przegląd da się otworzyć z listy.
  const czw = '2026-12-31';
  const { strona, kontekst, bledy } = await otworz({ czas: czw + 'T12:00:00+01:00' });
  const doCzwartku = dwaTygodnie(czw);
  doCzwartku.wizyty = doCzwartku.wizyty.filter((w) => w.dzien <= czw);
  await wpiszDoBazy(strona, doCzwartku);
  await karta(strona, 'Postęp');
  assert.equal(await strona.locator('[data-przeglad-karta]').count(), 0);
  await strona.locator('[data-przeglad-wejscie]').click();
  const a = arkusz(strona); await a.waitFor();
  const t = norm(await a.innerText());
  assert.match(t, /^Przegląd po 2 tygodniach Tydzień 1, 21–27\.12\.2026/);
  assert.match(t, /Okres obejmuje na razie 1 tydzień planu\./);
  assert.match(t, /Zrobione mniej niż 5 z 7 wizyt przez 2 tygodnie .* Nierozstrzygnięte\. Za wcześnie: ta reguła potrzebuje 2 tygodni planu\./);
  bezBledow(bledy); await kontekst.close();

  // Plan 5–16 od 18.01: przegląd nie znika, tylko zostaje przy ostatnich tygodniach planu na tygodnie 1–4 i mówi to.
  const pon = '2027-02-01';
  const b = await otworz({ czas: pon + 'T12:00:00+01:00' });
  await wpiszDoBazy(b.strona, { ustawienia: ust(pon, { plan516Start: '2027-01-18', plan516Tryb: '3x' }) });
  await karta(b.strona, 'Postęp');
  await b.strona.locator('[data-przeglad-wejscie]').click();
  await arkusz(b.strona).waitFor();
  const tb = norm(await arkusz(b.strona).innerText());
  assert.match(tb, /^Przegląd po 4 tygodniach Tygodnie 1–4, 21\.12\.2026–17\.01\.2027/);
  assert.match(tb, /To ostatnie tygodnie planu na tygodnie 1–4; plan na tygodnie 5–16 takiego przeglądu nie ma\./);
  bezBledow(b.bledy); await b.kontekst.close();

  // Plan 5–16 od pierwszego tygodnia: planu 1–4 nie było, więc wejścia nie ma.
  const c = await otworz({ czas: pon + 'T12:00:00+01:00' });
  await wpiszDoBazy(c.strona, { ustawienia: ust(pon, { plan516Start: '2026-12-21', plan516Tryb: '3x' }) });
  await karta(c.strona, 'Postęp');
  assert.equal(await c.strona.locator('[data-przeglad-wejscie]').count(), 0);
  bezBledow(c.bledy); await c.kontekst.close();
});

test('plan podstawowy na małym ekranie w trybie jasnym: sześć reguł, sesje zamiast wizyt', async () => {
  const pon = '2027-01-04';
  const { strona, kontekst, bledy } = await otworz({ czas: pon + 'T12:00:00+01:00', motyw: 'light', szer: 375, wys: 667, wariant: 'podstawowy' });
  await wpiszDoBazy(strona, { ustawienia: ust(pon), wizyty: [gotowaWizyta('2026-12-21', { sesja: 'PODST_A', kolejka: 0 }), gotowaWizyta('2026-12-31', { sesja: 'PODST_B', nazwa: 'Sesja B', kolejka: 1 })] });
  await naEkran(strona, 'dzis');
  await karta(strona, 'Postęp');
  // Na wąskim ekranie tekst przypomnienia ma całą szerokość karty, a przycisk schodzi pod niego (nie ściska tekstu w kolumnę).
  const szerTekstu = await strona.locator('[data-przeglad-karta] .grow').evaluate((el) => el.getBoundingClientRect().width);
  assert.ok(szerTekstu >= 170, 'tekst przypomnienia ma miejsce: ' + szerTekstu);
  await strona.locator('[data-przeglad-karta]').getByRole('button', { name: 'Otwórz przegląd' }).click();
  const a = arkusz(strona); await a.waitFor();
  const t = norm(await a.innerText());
  assert.equal(await a.locator('.reg').count(), 6);
  assert.match(t, /Zrobione mniej niż 2 z 3 sesji przez 2 tygodnie Co wtedy: Szukamy przeszkody \(pora, dojazd, długość sesji\), a nie „więcej motywacji”\. Upraszczamy plan Według liczb: dotyczy\. Tygodnie 1 i 2 miały mniej niż 2 ciężkie sesje \(1 i 1\)\./);
  assert.match(t, /Pogorszenie po wysiłku co najmniej raz .* Według liczb: nie dotyczy\. W tym okresie nie zaznaczono objawów po wysiłku\./);
  await dobryUklad(strona, 'arkusz przeglądu, 375 px, tryb jasny');
  bezBledow(bledy); await kontekst.close();
});

test('tydzień, który aplikacja liczy od dnia instalacji, ma w przeglądzie dopisek, a reguła o obecności zostaje nierozstrzygnięta', async () => {
  // Aplikacja zainstalowana w czwartek 24.12; niedziela tygodnia 2.
  const nd = '2027-01-03';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T15:00:00+01:00' });
  const d = dwaTygodnie(nd);
  d.ustawienia = ust(nd, { pierwszyDzien: '2026-12-24' });
  d.wizyty = d.wizyty.filter((w) => w.dzien >= '2026-12-24');
  d.serie = d.serie.filter((s) => s.dzien >= '2026-12-24');
  await wpiszDoBazy(strona, d);
  await karta(strona, 'Postęp');
  await strona.locator('[data-przeglad-wejscie]').click();
  await arkusz(strona).waitFor();
  const t = norm(await arkusz(strona).innerText());
  assert.match(t, /Tydzień 1 2 z 4 aplikacja liczy od 24\.12; /);
  assert.match(t, /Nierozstrzygnięte\. Tydzień 1 aplikacja liczy dopiero od 24\.12, więc tej reguły nie da się sprawdzić z samych liczb\./);
  bezBledow(bledy); await kontekst.close();
});
