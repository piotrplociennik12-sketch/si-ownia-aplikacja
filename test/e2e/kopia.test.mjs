// Testy w przeglądarce: przywracanie danych z pliku kopii (kryterium 10: eksport i import na czystej instalacji odtwarzają
// wszystkie dane) i przypomnienie o kopii na ekranie po wizycie.
// Uruchomienie: node tools/build-app.mjs && node --test "test/e2e/*.test.mjs"
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { otworz, zamknijSrodowisko, calaWizyta, zBazy, uklad, naEkran, wpiszDoBazy, gotowaWizyta, karta } from './pomoc.mjs';

after(zamknijSrodowisko);

const tekst = (strona, sel = '.scr') => strona.locator(sel).innerText();
const bezBledow = (bledy) => assert.deepEqual(bledy, [], 'konsola przeglądarki bez błędów');
async function dobryUklad(strona, gdzie) {
  assert.deepEqual(await uklad(strona), { male: [], zaSzerokie: [], przewijaniePoziome: false }, 'układ: ' + gdzie);
}
const seria = (id, dzien) => ({ id, wizytaId: 'test-' + dzien + '-CODZ_A', dzien, cwiczenie: 'T01', wariant: 'maszyna', nr: 1, kg: 40, powt: 10, rir: 3 });
const wst = (dzien, stan) => ({ id: 'wst-' + dzien, dzien, wsteczny: true, stan, nazwa: 'Wpis wsteczny', rodzaj: 'wsteczny', kolejka: null, plan: null, zr: 0, ws: 0, start: null, koniec: null, pozycje: [], kolej: [] });
/** Telefon po kilku dniach używania: każdy magazyn ma wpisy, a ustawienia niosą to, od czego zależy regularność. */
const PELNE = () => ({
  ustawienia: { pierwszyDzien: '2026-12-21', 'nowosci:regularnosc': { ukryte: true }, 'powrot:2026-12-23': true, dniWolne: ['2026-12-25'], cel: 'Sylwetka do zdjęć',
    historiaPlanu: [{ od: '2026-12-22', wariant: 'codzienny', plan516Start: null, plan516Tryb: null, plan516Tryby: [] }] },
  wizyty: [gotowaWizyta('2026-12-21', { sesja: 'CODZ_A', kolejka: 0 }), gotowaWizyta('2026-12-22', { sesja: 'CODZ_L1', nazwa: 'Wizyta L1', rodzaj: 'lekka', kolejka: null, zr: 4, ws: 4 }), wst('2026-12-20', 'pelna')],
  serie: [seria('s1', '2026-12-21'), seria('s2', '2026-12-21'), seria('s3', '2026-12-21')],
  oceny: [{ dzien: '2026-12-22', ocena: 4, flaga: false, masa: null }, { dzien: '2026-12-23', ocena: 3, flaga: true, masa: null }],
  checkiny: [{ tydzien: '2026-12-14', talia: 80.5, ramie: 31, klatka: null, uwagi: 'przykład', zdjecia: true, zapisano: 1 }],
  maszyny: [{ klucz: 'T01:maszyna', ustawienie: '4', uwagi: 'siedzisko nisko', zdjecie: false, czas: 1 }],
  dziennik: [{ id: 'd1', dzien: '2026-12-21', typ: 'test' }],
});
async function doUstawien(strona) {
  await strona.getByRole('button', { name: 'Ustawienia' }).click();
  await naEkran(strona, 'ustawienia');
}
/** Robi kopię przyciskiem z Ustawień i zwraca plik tak, jak dostałby go telefon. */
async function zrobKopie(strona, przycisk = 'Zrób kopię danych') {
  const [pobranie] = await Promise.all([strona.waitForEvent('download'), strona.getByRole('button', { name: przycisk }).click()]);
  return { name: pobranie.suggestedFilename(), mimeType: 'application/json', buffer: readFileSync(await pobranie.path()) };
}
async function wybierzPlik(strona, plik) {
  await strona.locator('[data-plik-kopii]').setInputFiles(plik);
}
const arkusz = (strona) => strona.locator('.sheet[data-typ="przywroc"]');
/** Wstawia zdjęcie maszyny prosto do bazy (bajty nie przechodzą przez `wpiszDoBazy`). */
function wstawZdjecie(strona, klucz, bajty) {
  return strona.evaluate(([k, b]) => new Promise((ok, zle) => {
    const q = indexedDB.open('silownia');
    q.onsuccess = () => { const db = q.result, t = db.transaction('zdjecia', 'readwrite'); t.objectStore('zdjecia').put({ klucz: k, typ: 'image/jpeg', bufor: new Uint8Array(b).buffer, czas: 1 }); t.oncomplete = () => { db.close(); ok(null); }; t.onerror = () => zle(t.error); };
    q.onerror = () => zle(q.error);
  }), [klucz, bajty]);
}
function zdjeciaZBazy(strona) {
  return strona.evaluate(() => new Promise((ok, zle) => {
    const q = indexedDB.open('silownia');
    q.onsuccess = () => { const db = q.result, r = db.transaction('zdjecia', 'readonly').objectStore('zdjecia').getAll(); r.onsuccess = () => { db.close(); ok(r.result.map((z) => ({ klucz: z.klucz, typ: z.typ, bajty: Array.from(new Uint8Array(z.bufor)) }))); }; r.onerror = () => zle(r.error); };
    q.onerror = () => zle(q.error);
  }));
}

test('kopia z używanego telefonu wczytana na czystej instalacji odtwarza wszystkie dane', async () => {
  const a = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  await wpiszDoBazy(a.strona, PELNE());
  await naEkran(a.strona, 'dzis'); await doUstawien(a.strona);
  const plik = await zrobKopie(a.strona);
  await a.strona.locator('.toast', { hasText: 'Kopia pobrana jako plik' }).waitFor();
  const przed = await zBazy(a.strona);
  bezBledow(a.bledy); await a.kontekst.close();

  // Czysta instalacja: ekran pierwszego uruchomienia ma odnośnik dla kogoś, kto ma kopię.
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-24T09:00:00+01:00', skonfiguruj: false });
  assert.match(await tekst(strona), /Pierwsze uruchomienie/);
  // Odnośnik jest etykietą pola wyboru pliku (jak przy zdjęciu maszyny), więc dotknięcie otwiera wybór pliku bez skryptu.
  assert.equal(await strona.locator('label.plik-l', { hasText: 'Mam kopię danych: przywróć' }).count(), 1);
  await dobryUklad(strona, 'pierwsze uruchomienie z odnośnikiem do kopii');
  await wybierzPlik(strona, plik);
  await arkusz(strona).waitFor();
  const t = (await arkusz(strona).innerText()).replace(/\s+/g, ' ');
  assert.match(t, /Przywróć dane z kopii Plik: silownia-kopia-2026-12-23\.json/);
  assert.match(t, /W kopii z 23 grudnia, 18:00 2 wizyty, 3 serie, ostatnia wizyta 22 grudnia, 1 wpis wsteczny bez zdjęć maszyn/);
  assert.match(t, /W telefonie teraz brak danych/);
  assert.doesNotMatch(t, /których nie ma w tej kopii/);
  assert.doesNotMatch(t, /jest też w tej kopii/, 'na pustym telefonie nie ma czego porównywać');
  await dobryUklad(strona, 'arkusz przywracania');
  await arkusz(strona).getByRole('button', { name: 'Zastąp dane w telefonie' }).click();
  // Aplikacja wczytuje się od nowa, już skonfigurowana, i mówi, co zrobiła.
  await naEkran(strona, 'dzis');
  await strona.locator('.toast', { hasText: 'Dane przywrócone z kopii z 23 grudnia, 18:00.' }).waitFor();
  assert.match(await tekst(strona), /Czwartek, 24 grudnia/);
  assert.deepEqual(await zBazy(strona), przed, 'każdy magazyn i każde ustawienie takie jak przed kopią');
  await doUstawien(strona);
  assert.match(await tekst(strona), /Ostatnia kopia: 23 grudnia, 18:00/);
  assert.match(await tekst(strona), /Na tym telefonie: 2 wizyty, 1 wpis wsteczny, 3 serie/);
  // Check-in wraca razem z resztą: widać go na liście tygodni i jako pomiar talii w karcie Postęp.
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click();
  await naEkran(strona, 'dzis');
  await karta(strona, 'Postęp');
  const postep = (await tekst(strona)).replace(/\s+/g, ' ');
  assert.match(postep, /Rozruch 14–20\.12\.2026 zapisany, talia 80,5 cm, ramię 31 cm/);
  assert.match(postep, /Talia 80,5 cm tydzień od 14 grudnia/);
  bezBledow(bledy); await kontekst.close();
});

test('zdjęcia maszyn wracają z kopii ze zdjęciami; kopia bez zdjęć nie zostawia pustych ramek', async () => {
  const BAJTY = [255, 216, 255, 224, 1, 2, 3, 4, 255, 217];
  const a = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  const dane = PELNE(); dane.maszyny = [{ klucz: 'T01:maszyna', ustawienie: '4', uwagi: '', zdjecie: true, czas: 1 }];
  await wpiszDoBazy(a.strona, dane);
  await wstawZdjecie(a.strona, 'T01:maszyna', BAJTY);
  await a.strona.reload(); await naEkran(a.strona, 'dzis'); await doUstawien(a.strona);
  const zeZdjeciami = await zrobKopie(a.strona, 'Kopia razem ze zdjęciami maszyn (większy plik)');
  await a.strona.locator('.toast', { hasText: 'Kopia pobrana jako plik' }).waitFor();
  await a.strona.locator('.toast').waitFor({ state: 'detached' });
  const bezZdjec = await zrobKopie(a.strona);
  bezBledow(a.bledy); await a.kontekst.close();

  const b = await otworz({ czas: '2026-12-24T09:00:00+01:00', skonfiguruj: false });
  await wybierzPlik(b.strona, zeZdjeciami);
  assert.match((await arkusz(b.strona).innerText()).replace(/\s+/g, ' '), /zdjęcia maszyn: 1/);
  await arkusz(b.strona).getByRole('button', { name: 'Zastąp dane w telefonie' }).click();
  await naEkran(b.strona, 'dzis');
  assert.deepEqual(await zdjeciaZBazy(b.strona), [{ klucz: 'T01:maszyna', typ: 'image/jpeg', bajty: BAJTY }]);
  assert.equal((await zBazy(b.strona)).maszyny[0].zdjecie, true);
  bezBledow(b.bledy); await b.kontekst.close();

  const c = await otworz({ czas: '2026-12-24T09:00:00+01:00', skonfiguruj: false });
  await wybierzPlik(c.strona, bezZdjec);
  assert.match((await arkusz(c.strona).innerText()).replace(/\s+/g, ' '), /bez zdjęć maszyn/);
  await arkusz(c.strona).getByRole('button', { name: 'Zastąp dane w telefonie' }).click();
  await naEkran(c.strona, 'dzis');
  assert.deepEqual(await zdjeciaZBazy(c.strona), []);
  assert.equal((await zBazy(c.strona)).maszyny[0].zdjecie, false, 'bez zdjęcia w telefonie rekord maszyny nie udaje, że je ma');
  assert.equal((await zBazy(c.strona)).maszyny[0].ustawienie, '4', 'ustawienie maszyny zostaje');
  bezBledow(c.bledy); await c.kontekst.close();
});

test('zły plik niczego nie zmienia; starsza kopia wymaga osobnej zgody', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  await wpiszDoBazy(strona, PELNE());
  await naEkran(strona, 'dzis'); await doUstawien(strona);
  const plik = await zrobKopie(strona);
  await strona.locator('.toast', { hasText: 'Kopia pobrana jako plik' }).waitFor();
  const przed = await zBazy(strona);
  // Plik, który nie jest kopią, i kopia z nowszej wersji aplikacji.
  await wybierzPlik(strona, { name: 'notatki.txt', mimeType: 'text/plain', buffer: Buffer.from('to nie jest kopia') });
  assert.equal(await strona.locator('[data-blad-kopii]').innerText(), 'To nie jest plik kopii z tej aplikacji. Dane w telefonie zostają bez zmian.');
  assert.equal(await arkusz(strona).count(), 0);
  const nowsza = JSON.parse(plik.buffer.toString('utf8')); nowsza.wersjaSchematu = 99;
  await wybierzPlik(strona, { name: 'nowsza.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(nowsza)) });
  await strona.locator('[data-blad-kopii]', { hasText: 'Ta kopia pochodzi z nowszej wersji aplikacji.' }).waitFor();
  const uszkodzona = JSON.parse(plik.buffer.toString('utf8')); delete uszkodzona.dane.serie;
  await wybierzPlik(strona, { name: 'uszkodzona.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(uszkodzona)) });
  await strona.locator('[data-blad-kopii]', { hasText: 'Plik kopii jest uszkodzony (brak listy „serie”).' }).waitFor();
  assert.deepEqual(await zBazy(strona), przed, 'odrzucone pliki niczego nie zmieniły');
  await dobryUklad(strona, 'ustawienia z komunikatem o złym pliku');
  // Dobry plik czyści komunikat; telefon ma dokładnie to, co kopia, więc arkusz nie ma przed czym ostrzegać.
  await wybierzPlik(strona, plik);
  await arkusz(strona).waitFor();
  assert.equal(await strona.locator('[data-blad-kopii]').count(), 0);
  assert.match((await arkusz(strona).innerText()).replace(/\s+/g, ' '), /Wszystko, co jest teraz w telefonie, jest też w tej kopii\./);
  assert.equal(await arkusz(strona).getByRole('button', { name: 'Zastąp dane w telefonie' }).isDisabled(), false);
  await arkusz(strona).getByRole('button', { name: 'Anuluj' }).click();
  await arkusz(strona).waitFor({ state: 'detached' });

  // Po kopii dochodzi wizyta: telefon ma dane, których w kopii nie ma.
  await wpiszDoBazy(strona, { wizyty: [gotowaWizyta('2026-12-23', { sesja: 'CODZ_B', nazwa: 'Sesja B', kolejka: 1 })], serie: [seria('s4', '2026-12-23')] });
  await naEkran(strona, 'ustawienia');                    // po ponownym wczytaniu aplikacja zostaje na tym samym ekranie
  await wybierzPlik(strona, plik);
  await arkusz(strona).waitFor();
  const t = (await arkusz(strona).innerText()).replace(/\s+/g, ' ');
  assert.match(t, /W telefonie teraz 3 wizyty, 4 serie, ostatnia wizyta 23 grudnia, 1 wpis wsteczny/);
  assert.match(t, /W telefonie są wpisy, których nie ma w tej kopii albo które zmieniły się od jej zrobienia: 1 wizyta, 1 seria\. Po przywróceniu telefon będzie miał to, co jest w kopii\./);
  assert.doesNotMatch(t, /Różnią się też ustawienia/);
  const zastap = arkusz(strona).getByRole('button', { name: 'Zastąp dane w telefonie' });
  assert.equal(await zastap.isDisabled(), true, 'bez zgody przycisk jest wyłączony');
  await dobryUklad(strona, 'arkusz przywracania z ostrzeżeniem');
  // „Anuluj” zamyka arkusz i niczego nie rusza.
  await arkusz(strona).getByRole('button', { name: 'Anuluj' }).click();
  await arkusz(strona).waitFor({ state: 'detached' });
  assert.equal((await zBazy(strona)).wizyty.length, 4);
  // Z osobną zgodą dane wracają do stanu z kopii.
  await wybierzPlik(strona, plik);
  const zgoda = arkusz(strona).getByRole('button', { name: 'Usuń te wpisy z telefonu' });
  assert.equal(await zgoda.getAttribute('aria-pressed'), 'false', 'zgoda nie przenosi się z poprzedniego otwarcia arkusza');
  await zgoda.click();
  assert.equal(await zastap.isDisabled(), false);
  await zastap.click();
  await naEkran(strona, 'dzis');
  assert.deepEqual(await zBazy(strona), przed);
  bezBledow(bledy); await kontekst.close();
});

test('przywracanie jest wyłączone w trakcie wizyty', async () => {
  const { strona, kontekst, bledy } = await otworz();
  await strona.getByRole('button', { name: 'Zaczynam wizytę' }).click(); await naEkran(strona, 'sesja');
  await strona.getByRole('button', { name: 'Wróć do ekranu Dziś' }).click(); await naEkran(strona, 'dzis');
  await doUstawien(strona);
  assert.equal(await strona.getByRole('button', { name: 'Przywróć dane z kopii' }).isDisabled(), true);
  assert.match(await tekst(strona), /Przywracanie jest dostępne po zakończeniu wizyty\./);
  bezBledow(bledy); await kontekst.close();
});

test('przypomnienie o kopii po wizycie: gdy kopii nie było albo minął tydzień; znika po zrobieniu kopii', async () => {
  // Kopii jeszcze nie było.
  const { strona, kontekst, bledy } = await otworz();
  await calaWizyta(strona);
  const linia = strona.locator('[data-przypomnienie-kopii]');
  assert.match(await linia.innerText(), /Kopii danych jeszcze nie było\./);
  await dobryUklad(strona, 'ekran po wizycie z przypomnieniem o kopii');
  const [pobranie] = await Promise.all([strona.waitForEvent('download'), linia.getByRole('button', { name: 'Zrób kopię' }).click()]);
  assert.match(pobranie.suggestedFilename(), /^silownia-kopia-2026-12-21\.json$/);
  await linia.waitFor({ state: 'detached' });
  bezBledow(bledy); await kontekst.close();
  // Kopia sprzed trzech dni: bez przypomnienia. Sprzed ośmiu: z liczbą dni.
  for (const [dni, widac] of [[3, false], [8, true]]) {
    const x = await otworz();
    await wpiszDoBazy(x.strona, { ustawienia: { ostatniaKopia: new Date('2026-12-21T21:15:00+01:00').getTime() - dni * 86400000 } });
    await naEkran(x.strona, 'dzis');
    await calaWizyta(x.strona);
    assert.equal(await x.strona.locator('[data-przypomnienie-kopii]').count(), widac ? 1 : 0, 'kopia sprzed ' + dni + ' dni');
    if (widac) assert.match(await x.strona.locator('[data-przypomnienie-kopii]').innerText(), /Ostatnia kopia danych: 8 dni temu\./);
    bezBledow(x.bledy); await x.kontekst.close();
  }
});

test('arkusz przywracania na małym ekranie w trybie jasnym', async () => {
  const a = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  await wpiszDoBazy(a.strona, PELNE());
  await naEkran(a.strona, 'dzis'); await doUstawien(a.strona);
  const plik = await zrobKopie(a.strona);
  await a.kontekst.close();
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-26T18:00:00+01:00', szer: 375, wys: 667, motyw: 'light' });
  await wpiszDoBazy(strona, { ustawienia: { 'powrot:2026-12-26': true }, wizyty: [gotowaWizyta('2026-12-25', { sesja: 'CODZ_A', kolejka: 0 })] });
  await naEkran(strona, 'dzis'); await doUstawien(strona);
  await wybierzPlik(strona, plik);
  await arkusz(strona).waitFor();
  assert.match((await arkusz(strona).innerText()).replace(/\s+/g, ' '), /zmieniły się od jej zrobienia: 1 wizyta\. Różnią się też ustawienia: /);
  await dobryUklad(strona, 'arkusz przywracania 375 px');
  bezBledow(bledy); await kontekst.close();
});

test('nieudany zapis przy przywracaniu niczego nie zmienia, a aplikacja mówi o tym wprost', async () => {
  // Awaria w połowie układania zapisu: magazyny są już wyczyszczone w transakcji, a pierwszy zapis rzuca wyjątek.
  // Bez przerwania transakcji przeglądarka zatwierdziłaby wyczyszczone magazyny.
  const LINIA = "Object.entries(ustawienia).forEach(([klucz, wartosc]) => t.objectStore('ustawienia').put({ klucz, wartosc }));";
  const { strona, kontekst } = await otworz({ czas: '2026-12-23T18:00:00+01:00', podmien: { 'js/baza/magazyn.js': (z) => z.replace(LINIA, 'throw new Error("test: awaria zapisu");') } });
  await wpiszDoBazy(strona, PELNE());
  await naEkran(strona, 'dzis'); await doUstawien(strona);
  const przed = await zBazy(strona);
  // Najpierw sama funkcja zapisu: po błędzie pamięć ma dotychczasowe dane (dysk przed pamięcią), a baza jest nietknięta.
  const wPamieci = await strona.evaluate(async () => {
    const m = await import('./js/baza/magazyn.js');
    let blad = null;
    try { await m.zastapWszystko({ ustawienia: { wariant: 'podstawowy' }, wizyty: [] }, null); } catch (e) { blad = String((e && e.message) || e); }
    return { blad, wizyty: m.dane.wizyty.length, wariant: m.dane.ustawienia.wariant };
  });
  assert.deepEqual(wPamieci, { blad: 'test: awaria zapisu', wizyty: 3, wariant: 'codzienny' });
  assert.deepEqual(await zBazy(strona), przed, 'przerwana transakcja niczego nie wyczyściła');
  const inna = { format: 'silownia-kopia', wersjaSchematu: 1, utworzono: '2026-12-20T10:00:00.000Z', aplikacja: 'test',
    dane: { ustawienia: { wariant: 'podstawowy', skonfigurowano: true }, wizyty: [], serie: [], oceny: [], checkiny: [], maszyny: [], dziennik: [] }, zdjecia: null };
  await wybierzPlik(strona, { name: 'inna.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(inna)) });
  await arkusz(strona).getByRole('button', { name: 'Usuń te wpisy z telefonu' }).click();
  await arkusz(strona).getByRole('button', { name: 'Zastąp dane w telefonie' }).click();
  await naEkran(strona, 'dzis');
  await strona.locator('.toast', { hasText: 'Przywracanie się nie udało. Dane w telefonie zostały bez zmian.' }).waitFor();
  const po = await zBazy(strona);
  for (const m of ['ustawienia', 'wizyty', 'serie', 'oceny', 'checkiny', 'maszyny']) assert.deepEqual(po[m], przed[m], 'magazyn ' + m + ' bez zmian');
  assert.equal(po.dziennik.filter((d) => d.typ === 'blad' && d.rodzaj === 'przywracanie kopii').length, 1, 'błąd trafił do dziennika po ponownym wczytaniu');
  assert.match(await tekst(strona), /Tydzień 1 planu/, 'ekran Dziś liczy się z dotychczasowych danych');
  await kontekst.close();
});

test('ustawienia zmienione po zrobieniu kopii też wymagają zgody: dni wolne nie znikają po cichu', async () => {
  const { strona, kontekst, bledy } = await otworz({ czas: '2026-12-23T18:00:00+01:00' });
  await wpiszDoBazy(strona, PELNE());
  await naEkran(strona, 'dzis'); await doUstawien(strona);
  const plik = await zrobKopie(strona);
  await strona.locator('.toast', { hasText: 'Kopia pobrana jako plik' }).waitFor();
  // Po kopii właściciel planuje dwa dni wolne i zmienia zdanie celu. Wizyt nie przybywa.
  await wpiszDoBazy(strona, { ustawienia: { dniWolne: ['2026-12-25', '2026-12-26', '2026-12-27'], cel: 'Nowe zdanie celu' } });
  await naEkran(strona, 'ustawienia');
  await wybierzPlik(strona, plik);
  await arkusz(strona).waitFor();
  const t = (await arkusz(strona).innerText()).replace(/\s+/g, ' ');
  assert.doesNotMatch(t, /Wszystko, co jest teraz w telefonie, jest też w tej kopii/);
  assert.match(t, /Ustawienia w telefonie różnią się od tych w kopii: zaplanowane dni wolne, zdanie celu\. Po przywróceniu telefon będzie miał to, co jest w kopii\./);
  assert.equal(await arkusz(strona).getByRole('button', { name: 'Zastąp dane w telefonie' }).isDisabled(), true);
  await dobryUklad(strona, 'arkusz przywracania z różnicą w ustawieniach');
  await arkusz(strona).getByRole('button', { name: 'Anuluj' }).click();
  assert.deepEqual((await zBazy(strona)).ustawienia.find((x) => x.klucz === 'dniWolne').wartosc, ['2026-12-25', '2026-12-26', '2026-12-27']);
  bezBledow(bledy); await kontekst.close();

  // Telefon skonfigurowany od nowa, bez wizyt: to nie jest „brak danych”, bo jego ustawienia też zostaną zastąpione.
  const b = await otworz({ czas: '2026-12-29T18:00:00+01:00', wariant: 'podstawowy' });
  await b.strona.getByRole('button', { name: 'Ustawienia' }).click(); await naEkran(b.strona, 'ustawienia');
  await wybierzPlik(b.strona, plik);
  await arkusz(b.strona).waitFor();
  const tb = (await arkusz(b.strona).innerText()).replace(/\s+/g, ' ');
  assert.match(tb, /W telefonie teraz same ustawienia, bez wizyt/);
  assert.match(tb, /Ustawienia w telefonie różnią się od tych w kopii: /);
  assert.match(tb, /ustawienia planu/);
  assert.equal(await arkusz(b.strona).getByRole('button', { name: 'Zastąp dane w telefonie' }).isDisabled(), true);
  bezBledow(b.bledy); await b.kontekst.close();
});

test('bez zapisu danych przywracanie jest wyłączone i mówi dlaczego; komunikat o złym pliku nie zostaje po zmianie ekranu', async () => {
  // Tryb „bez zapisu” (po kłopocie z bazą): przywrócenie niczego by nie zapisało, więc nie może udawać sukcesu.
  const a = await otworz({ skonfiguruj: false });
  await a.strona.evaluate(() => sessionStorage.setItem('silownia-bez-zapisu', '1'));
  await a.strona.reload(); await a.strona.locator('.scr').waitFor();
  assert.equal(await a.strona.locator('[data-plik-kopii]').count(), 0);
  assert.equal(await a.strona.getByRole('button', { name: 'Mam kopię danych: przywróć' }).isDisabled(), true);
  assert.match(await tekst(a.strona), /Aplikacja działa teraz bez zapisu danych, więc przywracanie jest wyłączone\./);
  await a.kontekst.close();
  // Komunikat o odrzuconym pliku znika po wyjściu z Ustawień.
  const { strona, kontekst, bledy } = await otworz();
  await doUstawien(strona);
  await wybierzPlik(strona, { name: 'notatki.txt', mimeType: 'text/plain', buffer: Buffer.from('to nie jest kopia') });
  await strona.locator('[data-blad-kopii]').waitFor();
  await strona.evaluate(() => { location.hash = '#/dzis'; }); await naEkran(strona, 'dzis');
  await doUstawien(strona);
  assert.equal(await strona.locator('[data-blad-kopii]').count(), 0);
  // Etykieta wyboru pliku działa też z klawiatury.
  const etykieta = strona.locator('label.plik-l', { hasText: 'Przywróć dane z kopii' });
  const [wybor] = await Promise.all([strona.waitForEvent('filechooser'), etykieta.press('Enter')]);
  assert.equal(wybor.isMultiple(), false);
  bezBledow(bledy); await kontekst.close();
});
