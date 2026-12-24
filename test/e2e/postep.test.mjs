// Testy w przeglądarce: karta Postęp z wykresami (ocena poranna z bazą i progami, cztery główne ćwiczenia, serie na
// partię, masa, talia, ramię i klatka) oraz historia dowolnego ćwiczenia w arkuszu. Wartości masy i obwodów są przykładowe.
// Uruchomienie: node tools/build-app.mjs && node --test "test/e2e/*.test.mjs"
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { otworz, zamknijSrodowisko, uklad, naEkran, karta, wpiszDoBazy, gotowaWizyta } from './pomoc.mjs';

after(zamknijSrodowisko);

const norm = (t) => t.replace(/\s+/g, ' ').trim();
const tekst = async (strona, sel = '.scr') => norm(await strona.locator(sel).innerText());
const bezBledow = (bledy) => assert.deepEqual(bledy, [], 'konsola przeglądarki bez błędów');
async function dobryUklad(strona, gdzie) {
  assert.deepEqual(await uklad(strona), { male: [], zaSzerokie: [], przewijaniePoziome: false }, 'układ: ' + gdzie);
}
const ust = (dzis, inne = {}) => ({ pierwszyDzien: '2026-12-21', 'nowosci:regularnosc': { ukryte: true }, ['powrot:' + dzis]: true, ...inne });
const ocena = (dzien, o, masa = null, flaga = false) => ({ dzien, ocena: o, flaga, masa, czas: 1 });
const kolejne = (od, n) => Array.from({ length: n }, (_, i) => new Date(new Date(od + 'T12:00:00Z').getTime() + i * 864e5).toISOString().slice(0, 10));
const POZ_A = [{ id: 'T09', wariant: 'maszyna', modul: 'M6', serie: 2, powt: [10, 15], rir: 3 }, { id: 'T01', wariant: 'maszyna', modul: 'M1', serie: 2, powt: [8, 12], rir: 4 },
  { id: 'T03', wariant: 'wyciag', modul: 'M2', serie: 1, powt: [8, 12], rir: 4 }];
const POZ_L = [{ id: 'T19', wariant: 'mata', modul: 'M6', serie: 2, czas: [20, 40], rir: null }];
const A = (dzien) => gotowaWizyta(dzien, { sesja: 'CODZ_A', kolejka: 0, pozycje: POZ_A });
const L = (dzien) => gotowaWizyta(dzien, { sesja: 'CODZ_L1', nazwa: 'Wizyta L1', rodzaj: 'lekka', kolejka: null, zr: 2, ws: 2, pozycje: POZ_L });
function seria(w, pozycja, nr, obciazenie, ile, jednostka = 'kg') {
  const c = w.pozycje[pozycja];
  return { id: w.id + ':' + pozycja + ':' + nr, wizytaId: w.id, dzien: w.dzien, sesja: w.sesja, tydzien: 1, poziom: 1, pozycja, cwiczenie: c.id, wariant: c.wariant, zamiennikZa: null, nr,
    obciazenie, jednostka, powtorzenia: c.czas ? null : ile, sekundy: c.czas ? ile : null, rir: c.rir, rirWpisany: false, czas: w.start + nr * 1000, plan: '1-4', miejsce: null, slot: null };
}
/** Cztery tygodnie danych: oceny codziennie od 17.12 (dwa dni z objawami), masa co drugi dzień, cztery Sesje A, dwie wizyty
 *  lekkie z deską, trzy check-iny. */
function czteryTygodnie(dzis) {
  const a = ['2026-12-21', '2026-12-25', '2027-01-02', '2027-01-08'].map(A), l = ['2026-12-22', '2026-12-26'].map(L);
  const t01 = [[37.5, [10, 9]], [40, [12, 11]], [40, [12, 12]], [102.5, [8, 8]]], t03 = [[5, 10], [6, 9], [6, 10], [7, 8]], deska = [[25, 30], [30, 35]];
  const serie = [];
  a.forEach((w, i) => { t01[i][1].forEach((p, n) => serie.push(seria(w, 1, n + 1, t01[i][0], p))); serie.push(seria(w, 2, 1, t03[i][0], t03[i][1], 'otwor')); });
  l.forEach((w, i) => deska[i].forEach((s, n) => serie.push(seria(w, 0, n + 1, null, s, 'brak'))));
  const oceny = kolejne('2026-12-17', 32).map((d, i) => (d === '2027-01-05' ? ocena(d, 6, null, true) : d === '2027-01-07' ? ocena(d, null, null, true)
    : ocena(d, i < 4 ? 2 : 2 + (i % 3 === 0 ? 1 : 0), i % 2 === 0 ? 72 + ((i % 5) - 2) / 10 : null)));
  const checkiny = [['2026-12-21', 80.5, 31], ['2026-12-28', 80, null], ['2027-01-04', 79.5, null]].map(([tydzien, talia, ramie]) => ({ tydzien, talia, ramie, klatka: null, uwagi: '', zdjecia: false, zapisano: 1 }));
  return { ustawienia: ust(dzis), wizyty: [...a, ...l], serie, oceny, checkiny };
}
const wykres = (strona, id) => strona.locator('[data-wykres="' + id + '"]');
const wiersze = async (w) => { if (!(await w.locator('details').getAttribute('open') != null)) await w.locator('summary').click(); return (await w.locator('tbody tr').allInnerTexts()).map(norm); };

test('pierwszy dzień bez danych: karta Postęp mówi, skąd wezmą się wykresy, i pokazuje plan serii tygodnia', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await karta(strona, 'Postęp');
  const t = await tekst(strona);
  assert.match(t, /^Postęp Cztery główne ćwiczenia/);
  assert.equal(await strona.locator('[data-zakres]').count(), 0, 'bez danych nie ma czego zawężać, więc przełącznika zakresu nie ma');
  assert.match(t, /Cztery główne ćwiczenia Wykres ciężaru i powtórzeń pojawia się po drugiej wizycie z danym ćwiczeniem: Wyciskanie na maszynie, Ściąganie drążka, Wiosłowanie siedząc, Spięcia brzucha\./);
  assert.match(t, /Ocena poranna Wykres pojawi się po drugiej ocenie porannej\./);
  assert.match(t, /Masa ciała Masę wpisujesz rano przy ocenie\. Wykres średniej tygodniowej pojawi się po drugim tygodniu z pomiarem\./);
  assert.match(t, /Talia Talię wpisujesz w niedzielnym check-inie\. Wykres pojawi się po drugim pomiarze\./);
  assert.match(t, /Ramię i klatka Wpisujesz je w check-inie co 4 tygodnie\./);
  assert.match(t, /Check-iny Tydzień 1 21–27\.12\.2026 trwa, check-in w niedzielę/);
  assert.equal(await strona.locator('[data-checkin-karta]').count(), 0, 'w poniedziałek check-in nie czeka');
  // Serie na partię: plan tygodnia jest znany od pierwszego dnia.
  const p = wykres(strona, 'partie');
  // Pierwszego dnia poprzedni tydzień jest w całości sprzed aplikacji, więc przełącznika „Ten tydzień / Poprzedni” nie ma.
  assert.match(norm(await p.innerText()), /^Serie na partię Klatka 0 z \d+ Najszerszy grzbietu 0 z \d+/);
  assert.equal(await p.locator('.seg').count(), 0);
  assert.match(norm(await p.innerText()), /Plan tygodnia 1: ciężkie sesje i wizyty lekkie z harmonogramu\.$/);
  assert.equal(await p.locator('.miara').count(), 7);
  assert.match(await p.locator('.miara').first().getAttribute('aria-label'), /^Klatka: 0 z \d+ serii$/);
  await dobryUklad(strona, 'karta Postęp bez danych');
  bezBledow(bledy); await kontekst.close();
});

test('cztery tygodnie danych: ocena z bazą i progami, odczyt po dotknięciu i z klawiatury, zakres, tabele z liczbami', async () => {
  const nd = '2027-01-17';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T16:00:00+01:00' });
  await wpiszDoBazy(strona, czteryTygodnie(nd));
  await karta(strona, 'Postęp');
  const o = wykres(strona, 'ocena');
  assert.match(await o.getAttribute('aria-label'), /^Ocena poranna: 32 dni z wpisem, ostatnia ocena 2 \(niedziela, 17 stycznia\)\. Baza 2\.$/);
  // Linie odniesienia mają podpisy; dni z objawami mają własny znacznik i legendę (nie sam kolor).
  assert.deepEqual((await o.locator('.wyk-prawe span').allInnerTexts()).map(norm), ['baza 2', '+2', '+3']);
  assert.equal(await o.locator('.wyk-pt.flaga').count(), 2);
  assert.equal(await o.locator('.wyk-pt:not(.flaga)').count(), 1, 'przy 32 punktach zostaje linia i znacznik ostatniego punktu');
  assert.match(norm(await o.innerText()), /dzień z objawami po wysiłku/);
  assert.match(norm(await o.innerText()), /Linie: baza oraz progi, od których plan dnia się zmniejsza \(baza \+ 2\) i skraca \(baza \+ 3\)\./);
  assert.match(norm(await o.locator('.wyk-odczyt').innerText()), /^2 niedziela, 17 stycznia$/);
  // Dotknięcie lewego brzegu wybiera pierwszy punkt; strzałki przechodzą po kolejnych.
  const pole = o.locator('.wyk-pole'), ramka = await pole.boundingBox();
  assert.ok(ramka.height >= 120 && ramka.width >= 180, 'pole wykresu jest dużym celem dotyku: ' + JSON.stringify(ramka));
  // Znaczniki objawów stoją w pasie pod polem wykresu: romb na linii zera wyglądałby jak ocena 0.
  const znaki = await o.locator('.wyk-pt.flaga').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
  assert.ok(znaki.every((y) => y >= ramka.y + ramka.height), 'znaczniki pod polem: ' + znaki.join(', ') + ' wobec ' + (ramka.y + ramka.height));
  await pole.click({ position: { x: 2, y: 40 } });
  assert.match(norm(await o.locator('.wyk-odczyt').innerText()), /^2 czwartek, 17 grudnia$/);
  assert.equal(await o.locator('.wyk-pt.wybrany').count(), 1);
  await pole.press('ArrowRight');
  assert.match(norm(await o.locator('.wyk-odczyt').innerText()), /^2 piątek, 18 grudnia$/);
  // Dotknięcie wybiera najbliższy punkt: prawy brzeg to ostatni dzień, a środek pola to środek okresu
  // (środek 31 dni wypada między 1 a 2 stycznia, więc trafia w jeden z tych dwóch dni).
  await pole.click({ position: { x: ramka.width - 2, y: 40 } });
  assert.match(norm(await o.locator('.wyk-odczyt').innerText()), /^2 niedziela, 17 stycznia$/);
  await pole.click({ position: { x: ramka.width / 2, y: 40 } });
  assert.match(norm(await o.locator('.wyk-odczyt').innerText()), /^\d (piątek, 1|sobota, 2) stycznia$/);
  await pole.click({ position: { x: 2, y: 40 } });
  await pole.press('ArrowRight');
  await pole.press('End');
  assert.match(norm(await o.locator('.wyk-odczyt').innerText()), /^2 niedziela, 17 stycznia$/);
  await pole.press('ArrowLeft');
  await pole.press('Home');
  assert.match(norm(await o.locator('.wyk-odczyt').innerText()), /^2 czwartek, 17 grudnia$/);
  // Dzień z objawami: z oceną i bez oceny.
  let w = await wiersze(o);
  assert.equal(w.length, 32);
  assert.ok(w.includes('5.01.2027 6 objawy po wysiłku') && w.includes('7.01.2027 bez oceny objawy po wysiłku'), w.join(' | '));
  // Zakres: 4 tygodnie obcinają cztery pierwsze dni; wybór jest zaznaczony stanem przycisku.
  const zakres = strona.locator('[data-zakres]');
  assert.equal(await zakres.getByRole('button', { name: '12 tygodni' }).getAttribute('aria-pressed'), 'true');
  await zakres.getByRole('button', { name: '4 tygodnie' }).click();
  assert.equal(await zakres.getByRole('button', { name: '4 tygodnie' }).getAttribute('aria-pressed'), 'true');
  w = await wiersze(o);
  assert.deepEqual([w.length, w[0]], [28, '21.12.2026 2']);
  assert.match(norm(await o.locator('.wyk-odczyt').innerText()), /^2 niedziela, 17 stycznia$/, 'po zmianie zakresu odczyt wraca do ostatniego punktu');
  await zakres.getByRole('button', { name: 'Całość' }).click();
  assert.equal((await wiersze(o)).length, 32);
  // Masa: średnia tygodniowa; talia: trzy pomiary; ramię: jeden pomiar to liczba bez wykresu.
  const m = wykres(strona, 'masa');
  assert.match(await m.getAttribute('aria-label'), /^Masa ciała, średnia tygodniowa: 5 tygodni z pomiarem/);
  assert.equal(await m.locator('.wyk-pt').count(), 5);
  assert.match(norm(await m.locator('.wyk-odczyt').innerText()), /^7\d(,\d)? kg tydzień od 11 stycznia, \d pomiar/);
  assert.equal((await wiersze(m)).length, 5);
  const tl = wykres(strona, 'talia');
  assert.equal(await tl.locator('.wyk-pt').count(), 3);
  assert.match(norm(await tl.locator('.wyk-odczyt').innerText()), /^79,5 cm tydzień od 4 stycznia$/);
  assert.deepEqual(await wiersze(tl), ['21.12.2026 80,5 cm', '28.12.2026 80 cm', '4.01.2027 79,5 cm']);
  assert.match(await tekst(strona, '[data-wykres="obwody"]'), /^Ramię i klatka Ramię 31 cm tydzień od 21 grudnia Klatka brak pomiaru/);
  await dobryUklad(strona, 'karta Postęp z danymi');
  bezBledow(bledy); await kontekst.close();
});

test('ćwiczenia: ciężar i powtórzenia na wspólnej osi czasu, pasmo zakresu z planu, 102,5 kg, numer otworu, serie na partię', async () => {
  const nd = '2027-01-17';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T16:00:00+01:00' });
  await wpiszDoBazy(strona, czteryTygodnie(nd));
  await karta(strona, 'Postęp');
  const c = wykres(strona, 'cw-T01');
  assert.match(await c.getAttribute('aria-label'), /^Wyciskanie na maszynie: 4 wizyty, od 37,5 kg do 102,5 kg\.$/);
  assert.equal(await c.locator('.wyk-pole').count(), 2, 'dwa wykresy: ciężar i powtórzenia');
  assert.match(norm(await c.locator('.wyk-odczyt').innerText()), /^102,5 kg × 8, 8 piątek, 8 stycznia, RIR 4$/);
  assert.match(norm(await c.innerText()), /Ciężar, kg/);
  assert.match(norm(await c.innerText()), /Powtórzenia, średnio na serię/);
  assert.match(norm(await c.innerText()), /Pasmo: zakres powtórzeń z planu, 8–12\./);
  assert.deepEqual(await wiersze(c), ['21.12.2026 37,5 kg 10, 9 4', '25.12.2026 40 kg 12, 11 4', '2.01.2027 40 kg 12, 12 4', '8.01.2027 102,5 kg 8, 8 4']);
  assert.deepEqual((await c.locator('thead th').allInnerTexts()).map(norm), ['Dzień', 'Ciężar', 'Powtórzenia', 'RIR']);
  // Wybór punktu działa na obu wykresach naraz.
  await c.locator('.wyk-pole').nth(1).click({ position: { x: 2, y: 30 } });
  assert.match(norm(await c.locator('.wyk-odczyt').innerText()), /^37,5 kg × 10, 9 poniedziałek, 21 grudnia, RIR 4$/);
  assert.equal(await c.locator('.wyk-pt.wybrany').count(), 2);
  // Numer otworu zamiast kilogramów.
  const d = wykres(strona, 'cw-T03');
  assert.match(norm(await d.locator('.wyk-odczyt').innerText()), /^nr 7 × 8 piątek, 8 stycznia, RIR 4$/);
  // Numery otworów są całkowite, więc oś nie pokazuje połówek.
  const os = (await d.locator('.wyk-uklad').first().locator('.wyk-osy span').allInnerTexts()).map(norm);
  assert.ok(os.length >= 2 && os.every((x) => /^\d+$/.test(x)), 'oś numeru otworu: ' + os.join(' '));
  assert.match(norm(await d.innerText()), /Numer otworu/);
  // Ćwiczenia bez danych i z jedną wizytą stoją jako wiersze, nie jako puste wykresy.
  assert.match(await tekst(strona, '[data-sekcja="cwiczenia"]'), /Wiosłowanie siedząc brak zapisanych serii/);
  assert.match(await tekst(strona, '[data-sekcja="cwiczenia"]'), /Spięcia brzucha brak zapisanych serii/);
  // Serie na partię: bieżący tydzień jest pusty, w poprzednim była jedna Sesja A (2 serie klatki, 1 seria grzbietu).
  const p = wykres(strona, 'partie');
  assert.match(norm(await p.innerText()), /Klatka 0 z \d+/);
  await p.getByRole('button', { name: 'Poprzedni' }).click();
  assert.match(norm(await p.innerText()), /Klatka 2 z \d+ Najszerszy grzbietu 1 z \d+/);
  assert.match(norm(await p.innerText()), /Plan tygodnia 3: ciężkie sesje i wizyty lekkie z harmonogramu\.$/);
  const tor = await p.locator('.miara').first().locator('.miara-tor i').evaluate((el) => el.getBoundingClientRect().width / el.parentElement.getBoundingClientRect().width);
  assert.ok(tor > 0.05 && tor < 0.9, 'pasek pokazuje część planu: ' + tor);
  // Historia dowolnego ćwiczenia: wiersz „Ostatni wynik” otwiera arkusz z wykresem; deska bokiem ma jeden wykres (sekundy).
  const wynik = strona.locator('[data-wyniki]');
  await wynik.getByRole('button', { name: /^Deska bokiem/ }).click();
  const a = strona.locator('.sheet[data-typ="historia"]'); await a.waitFor();
  assert.match(norm(await a.innerText()), /^Deska bokiem mata/);
  assert.equal(norm(await a.innerText()).match(/Deska bokiem/g).length, 1, 'nazwa ćwiczenia stoi w arkuszu raz');
  assert.equal(await a.locator('.wyk-pole').count(), 1);
  assert.match(norm(await a.locator('.wyk-odczyt').innerText()), /^30, 35 s sobota, 26 grudnia$/);
  assert.match(norm(await a.innerText()), /Sekundy, średnio na serię/);
  await dobryUklad(strona, 'arkusz historii ćwiczenia');
  await a.getByRole('button', { name: 'Zamknij' }).click();
  await a.waitFor({ state: 'detached' });
  await dobryUklad(strona, 'karta Postęp z ćwiczeniami');
  bezBledow(bledy); await kontekst.close();
});

test('wykresy na małym ekranie w trybie jasnym: nic nie wychodzi poza ekran, podpisy osi się nie nakładają', async () => {
  const nd = '2027-01-17';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T16:00:00+01:00', motyw: 'light', szer: 375, wys: 667 });
  await wpiszDoBazy(strona, czteryTygodnie(nd));
  await karta(strona, 'Postęp');
  await dobryUklad(strona, 'karta Postęp, 375 px, tryb jasny');
  // Podpisy osi czasu i osi wartości nie zachodzą na siebie, a wykres mieści się w swojej karcie.
  const kolizje = await strona.evaluate(() => {
    const zle = [];
    for (const f of document.querySelectorAll('.wykres')) {
      const karta = f.getBoundingClientRect();
      for (const grupa of ['.wyk-osx', '.wyk-osy', '.wyk-prawe']) for (const os of f.querySelectorAll(grupa)) {
        const r = [...os.querySelectorAll('span')].map((s) => s.getBoundingClientRect()).filter((x) => x.width > 0);
        r.forEach((x) => { if (x.left < karta.left - 0.5 || x.right > karta.right + 0.5) zle.push(f.dataset.wykres + ' ' + grupa + ' poza kartą'); });
        const poz = grupa === '.wyk-osx';
        r.sort((p, q) => (poz ? p.left - q.left : p.top - q.top));
        for (let i = 1; i < r.length; i++) if (poz ? r[i].left < r[i - 1].right - 0.5 : r[i].top < r[i - 1].bottom - 0.5) zle.push(f.dataset.wykres + ' ' + grupa + ' podpisy się nakładają');
      }
    }
    return zle;
  });
  assert.deepEqual(kolizje, []);
  bezBledow(bledy); await kontekst.close();
});

test('oceny poniżej progów: linie bazy i progów mieszczą się w polu wykresu, a oś sięga do najwyższego progu', async () => {
  const sr = '2026-12-23';
  const { strona, kontekst, bledy } = await otworz({ czas: sr + 'T16:00:00+01:00' });
  await wpiszDoBazy(strona, { ustawienia: ust(sr), oceny: kolejne('2026-12-17', 7).map((d, i) => ocena(d, 2 + (i % 2))) });
  await karta(strona, 'Postęp');
  const o = wykres(strona, 'ocena');
  assert.deepEqual((await o.locator('.wyk-prawe span').allInnerTexts()).map(norm), ['baza 2', '+2', '+3']);
  assert.deepEqual((await o.locator('.wyk-osy span').allInnerTexts()).map(norm), ['0', '2', '4', '6']);
  const wPolu = await o.evaluate((f) => { const p = f.querySelector('.wyk-pole').getBoundingClientRect(); return [...f.querySelectorAll('.wyk-prawe span')].map((s) => { const r = s.getBoundingClientRect(), y = (r.top + r.bottom) / 2; return y >= p.top - 0.5 && y <= p.bottom + 0.5; }); });
  assert.deepEqual(wPolu, [true, true, true]);
  assert.equal(await o.locator('.wyk-pt').count(), 7, 'przy siedmiu punktach każdy ma znacznik');
  bezBledow(bledy); await kontekst.close();
});

test('wykres spięć brzucha idzie po wariancie z ciężkiej sesji, choć wizyt lekkich z wyciągiem jest więcej; serie na partię liczą od dnia instalacji', async () => {
  const nd = '2027-01-03';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T16:00:00+01:00' });
  const POZ_L1 = [{ id: 'T09', wariant: 'wyciag-kleczac', modul: 'M6', serie: 1, powt: [10, 15], rir: 3 }];
  const a = ['2026-12-23', '2026-12-28'].map(A), l = ['2026-12-22', '2026-12-26', '2026-12-29'].map((d) => gotowaWizyta(d, { sesja: 'CODZ_L1', nazwa: 'Wizyta L1', rodzaj: 'lekka', kolejka: null, zr: 1, ws: 1, pozycje: POZ_L1 }));
  // Aplikacja zainstalowana we wtorek 22.12: poniedziałek tygodnia 1 jest dniem sprzed aplikacji.
  await wpiszDoBazy(strona, { ustawienia: ust(nd, { pierwszyDzien: '2026-12-22' }), wizyty: [...a, ...l],
    serie: [seria(a[0], 0, 1, 30, 14), seria(a[1], 0, 1, 32.5, 12), ...l.map((w, i) => seria(w, 0, 1, 20, 12 + i))] });
  await karta(strona, 'Postęp');
  const c = wykres(strona, 'cw-T09');
  assert.match(norm(await c.locator('.wyk-glowa').innerText()), /^Spięcia brzucha maszyna$/);
  assert.equal(await c.locator('.wyk-pole').first().locator('.wyk-pt').count(), 2);
  assert.match(norm(await c.locator('.wyk-odczyt').innerText()), /^32,5 kg × 12 poniedziałek, 28 grudnia, RIR 3$/);
  // Wyciąg z wizyt lekkich ma własną historię pod „Ostatni wynik”.
  await strona.locator('[data-wyniki]').getByRole('button', { name: /^Spięcia brzucha na wyciągu/ }).click();
  const arkusz = strona.locator('.sheet[data-typ="historia"]'); await arkusz.waitFor();
  assert.equal(await arkusz.locator('.wyk-pole').first().locator('.wyk-pt').count(), 3);
  await arkusz.getByRole('button', { name: 'Gotowe' }).click();
  await arkusz.waitFor({ state: 'detached' });
  // Serie na partię: poprzedni tydzień (tydzień 1) aplikacja liczy od wtorku i mówi to w podpisie.
  const p = wykres(strona, 'partie');
  await p.getByRole('button', { name: 'Poprzedni' }).click();
  assert.match(norm(await p.innerText()), /Plan tygodnia 1 od dnia instalacji aplikacji \(wtorek, 22 grudnia\): ciężkie sesje i wizyty lekkie z harmonogramu\.$/);
  bezBledow(bledy); await kontekst.close();

  // Pierwszy tydzień z aplikacją: poprzedni tydzień jest w całości sprzed instalacji, więc przełącznika nie ma.
  const b = await otworz({ czas: '2026-12-22T18:00:00+01:00' });
  await karta(b.strona, 'Postęp');
  const pb = wykres(b.strona, 'partie');
  assert.equal(await pb.getByRole('button', { name: 'Poprzedni' }).count(), 0);
  assert.match(norm(await pb.innerText()), /Plan tygodnia 1 od dnia instalacji aplikacji \(wtorek, 22 grudnia\)/);
  bezBledow(b.bledy); await b.kontekst.close();
});

test('zakres 4 tygodnie: ramię i klatka zostają z całej historii, a ćwiczenie z jedną wizytą w zakresie mówi, że szerszy zakres pokaże wykres', async () => {
  // Niedziela tygodnia 5. Ramię zmierzone w tygodniu 1 i 5; wyciskanie 21.12 (poza zakresem 4 tygodni) i 13.01.
  const nd = '2027-01-24';
  const { strona, kontekst, bledy } = await otworz({ czas: nd + 'T16:00:00+01:00' });
  const a = ['2026-12-21', '2027-01-13'].map(A);
  await wpiszDoBazy(strona, { ustawienia: ust(nd), wizyty: a, serie: [seria(a[0], 1, 1, 37.5, 10), seria(a[0], 1, 2, 37.5, 9), seria(a[1], 1, 1, 40, 10), seria(a[1], 1, 2, 40, 9)],
    checkiny: [['2026-12-21', 31], ['2027-01-18', 31.5]].map(([tydzien, ramie]) => ({ tydzien, talia: null, ramie, klatka: null, uwagi: '', zdjecia: false, zapisano: 1 })) });
  await karta(strona, 'Postęp');
  assert.equal(await wykres(strona, 'cw-T01').locator('.wyk-pole').first().locator('.wyk-pt').count(), 2, 'w 12 tygodniach wyciskanie ma wykres');
  await strona.locator('[data-zakres]').getByRole('button', { name: '4 tygodnie' }).click();
  // Ramię: dwa pomiary odległe o 4 tygodnie nadal tworzą wykres.
  const r = wykres(strona, 'ramie');
  assert.equal(await r.locator('.wyk-pole').count(), 1, 'ramię ma wykres także w zakresie 4 tygodni');
  assert.match(norm(await r.locator('.wyk-glowa').innerText()), /^Ramię/);
  assert.equal(await r.locator('.wyk-pole').first().locator('.wyk-pt').count(), 2);
  // Wyciskanie: w zakresie jest jedna wizyta, ale poza nim druga, więc nie „wykres po drugiej”.
  const c = norm(await strona.locator('[data-sekcja="cwiczenia"]').innerText());
  assert.match(c, /Wyciskanie na maszynie w tym zakresie jedna wizyta: 40 kg × 10, 9, środa, 13 stycznia\. Szerszy zakres pokaże wykres\./);
  assert.doesNotMatch(c, /Wykres po drugiej/);
  bezBledow(bledy); await kontekst.close();
});
