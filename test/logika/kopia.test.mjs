// Odczyt i sprawdzenie pliku kopii przed przywróceniem danych: zły plik ma zostać odrzucony ze zwykłym zdaniem,
// a starsza kopia nie może po cichu nadpisać nowszych danych w telefonie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { puste, ciezka, lekka, ocena } from './pomoc.mjs';
import { odczytajKopie, podsumowanie, porownaj, bajtyZDataUrl, opisPowodu, FORMAT_KOPII } from '../../app/js/logika/kopia.js';

const seria = (id, dzien) => ({ id, wizytaId: 'w', dzien, cwiczenie: 'T01', wariant: 'maszyna', nr: 1, kg: 40, powt: 10, rir: 3 });
const wst = (dzien, stan) => ({ id: 'wst-' + dzien, dzien, wsteczny: true, stan, nazwa: 'Wpis wsteczny', rodzaj: 'wsteczny', kolejka: null, plan: null, zr: 0, ws: 0, start: null, koniec: null, pozycje: [], kolej: [] });
/** Dane jak z telefonu po kilku dniach używania. */
function przyklad() {
  return { ustawienia: { wariant: 'codzienny', dataStartu: '2026-12-21', skonfigurowano: true, pierwszyDzien: '2026-12-21', dniWolne: ['2026-12-25'] },
    wizyty: [ciezka('2026-12-21', 0, { id: 'a' }), lekka('2026-12-22', 'CODZ_L1', { id: 'b' }), wst('2026-12-20', 'pelna')],
    serie: [seria('s1', '2026-12-21'), seria('s2', '2026-12-21'), seria('s3', '2026-12-22')],
    oceny: [ocena('2026-12-22', 4), ocena('2026-12-23', 3)], checkiny: [], maszyny: [{ klucz: 'T01:maszyna', ustawienie: '4', uwagi: '', zdjecie: true, czas: 1 }], dziennik: [] };
}
const plik = (zmiana = {}, dane = przyklad()) => JSON.stringify({ format: FORMAT_KOPII, wersjaSchematu: 1, utworzono: '2026-12-23T20:40:00.000Z', aplikacja: '2B.5', dane, zdjecia: null, ...zmiana });

test('poprawna kopia: dane wracają bez zmian, razem z datą i wersją', () => {
  const w = odczytajKopie(plik(), 1);
  assert.equal(w.ok, true);
  assert.deepEqual(w.kopia.dane, przyklad());
  assert.deepEqual([w.kopia.utworzono, w.kopia.aplikacja, w.kopia.wersjaSchematu, w.kopia.zdjecia], [Date.parse('2026-12-23T20:40:00.000Z'), '2B.5', 1, null]);
  // Zdjęcia: lista { klucz, dane } z adresami data:.
  const zeZdjeciem = odczytajKopie(plik({ zdjecia: [{ klucz: 'T01:maszyna', dane: 'data:image/jpeg;base64,AAEC' }] }), 1);
  assert.deepEqual(zeZdjeciem.kopia.zdjecia, [{ klucz: 'T01:maszyna', dane: 'data:image/jpeg;base64,AAEC' }]);
  // Nieznane magazyny są pomijane, a brak daty utworzenia nie odrzuca pliku.
  const dodatki = odczytajKopie(plik({ utworzono: 'kiedyś' }, { ...przyklad(), cosNowego: [1, 2] }), 1);
  assert.equal(dodatki.ok, true);
  assert.equal(dodatki.kopia.utworzono, null);
  assert.equal('cosNowego' in dodatki.kopia.dane, false);
});

test('plik, który nie jest kopią, jest odrzucany z powodem', () => {
  assert.deepEqual(odczytajKopie('to nie jest JSON', 1), { ok: false, powod: 'nie-json', szczegol: null });
  assert.deepEqual(odczytajKopie('', 1).powod, 'nie-json');
  assert.deepEqual(odczytajKopie(null, 1).powod, 'nie-json');
  assert.equal(odczytajKopie('[1, 2, 3]', 1).powod, 'nie-kopia');
  assert.equal(odczytajKopie(JSON.stringify({ format: 'inna-aplikacja', dane: {} }), 1).powod, 'nie-kopia');
  assert.equal(odczytajKopie(plik({ wersjaSchematu: 2 }), 1).powod, 'nowsza-wersja');
  assert.equal(odczytajKopie(plik({ wersjaSchematu: 2 }), 2).ok, true, 'ta sama wersja schematu przechodzi');
  assert.equal(odczytajKopie(plik({ wersjaSchematu: 'jeden' }), 1).powod, 'uszkodzona');
});

test('uszkodzona kopia: brak magazynu, rekord bez klucza, zła data, powtórzony klucz, złe zdjęcia', () => {
  const zle = (dane, zmiana) => odczytajKopie(plik(zmiana, dane), 1);
  const bez = przyklad(); delete bez.serie;
  assert.deepEqual([zle(bez).powod, zle(bez).szczegol], ['uszkodzona', 'brak listy „serie”']);
  assert.equal(zle({ ...przyklad(), ustawienia: [] }).szczegol, 'brak ustawień');
  assert.equal(zle({ ...przyklad(), wizyty: 'dużo' }).szczegol, 'brak listy „wizyty”');
  assert.equal(zle({ ...przyklad(), wizyty: [{ dzien: '2026-12-21' }] }).szczegol, 'wpis bez identyfikatora na liście „wizyty”');
  assert.equal(zle({ ...przyklad(), wizyty: [null] }).szczegol, 'wpis bez identyfikatora na liście „wizyty”');
  assert.equal(zle({ ...przyklad(), oceny: [{ dzien: '23 grudnia', ocena: 3 }] }).szczegol, 'zła data na liście „oceny”');
  assert.equal(zle({ ...przyklad(), serie: [seria('s1', '2026-12-21'), seria('s1', '2026-12-22')] }).szczegol, 'powtórzony wpis na liście „serie”');
  assert.equal(zle({ ...przyklad(), maszyny: [{ ustawienie: '4' }] }).szczegol, 'wpis bez identyfikatora na liście „maszyny”');
  assert.equal(zle(przyklad(), { zdjecia: 'tak' }).szczegol, 'zły zapis zdjęć');
  assert.equal(zle(przyklad(), { zdjecia: [{ klucz: 'T01:maszyna', dane: 'http://przyklad' }] }).szczegol, 'zły zapis zdjęć');
  assert.equal(zle(null).szczegol, 'brak danych');
  // Tydzień check-inu jest liczbą: to poprawny klucz.
  assert.equal(zle({ ...przyklad(), checkiny: [{ tydzien: 1, masa: null }] }).ok, true);
});

test('podsumowanie mówi, ile jest wizyt i serii i kiedy był ostatni wpis', () => {
  assert.deepEqual(podsumowanie(przyklad()), { wizyty: 2, wsteczne: 1, serie: 3, ostatniaWizyta: '2026-12-22', ostatniDzien: '2026-12-23' });
  assert.deepEqual(podsumowanie(puste()), { wizyty: 0, wsteczne: 0, serie: 0, ostatniaWizyta: null, ostatniDzien: null });
  // Wizyta w toku nie jest jeszcze wizytą do policzenia.
  const wToku = { ...przyklad(), wizyty: [ciezka('2026-12-23', 1, { id: 'c', stan: 'w-toku' })] };
  assert.equal(podsumowanie(wToku).wizyty, 0);
});

test('porównanie z telefonem: pusty telefon nie ma czego stracić, nowsze dane wymagają zgody', () => {
  const kopia = odczytajKopie(plik(), 1).kopia;
  const NIC = { wizyty: 0, serie: 0, inne: 0 };
  assert.deepEqual(porownaj(kopia, puste()), { wKopii: podsumowanie(przyklad()), wTelefonie: podsumowanie(puste()), telefonPusty: true, telefonMaNowsze: false, doStraty: NIC });
  // Telefon z tymi samymi danymi co kopia: nic nie ginie.
  const taSama = porownaj(kopia, przyklad());
  assert.deepEqual([taSama.telefonPusty, taSama.telefonMaNowsze, taSama.doStraty], [false, false, NIC]);
  // Wizyta, której w kopii nie ma.
  const pozniej = { ...przyklad(), wizyty: [...przyklad().wizyty, ciezka('2026-12-25', 1, { id: 'c' })] };
  assert.deepEqual([porownaj(kopia, pozniej).telefonMaNowsze, porownaj(kopia, pozniej).doStraty], [true, { wizyty: 1, serie: 0, inne: 0 }]);
  // Ten sam ostatni dzień, ale w telefonie jest więcej serii (kopia zrobiona przed wieczorną wizytą).
  const wiecejSerii = { ...przyklad(), serie: [...przyklad().serie, seria('s4', '2026-12-22')] };
  assert.deepEqual(porownaj(kopia, wiecejSerii).doStraty, { wizyty: 0, serie: 1, inne: 0 });
  // Nowsza ocena poranna i zmienione ustawienie maszyny też są danymi do stracenia.
  const ocenaPozniej = { ...przyklad(), oceny: [...przyklad().oceny, ocena('2026-12-24', 2)], maszyny: [{ klucz: 'T01:maszyna', ustawienie: '5', uwagi: '', zdjecie: true, czas: 2 }] };
  assert.deepEqual([porownaj(kopia, ocenaPozniej).telefonMaNowsze, porownaj(kopia, ocenaPozniej).doStraty], [true, { wizyty: 0, serie: 0, inne: 2 }]);
  // Wizyta o tym samym identyfikatorze, ale dokończona po zrobieniu kopii, też się liczy.
  const dokonczona = { ...przyklad(), wizyty: przyklad().wizyty.map((w) => (w.id === 'b' ? { ...w, zr: 5, ws: 5 } : w)) };
  assert.deepEqual(porownaj(kopia, dokonczona).doStraty, { wizyty: 1, serie: 0, inne: 0 });
  // Telefon ze starszymi danymi niż kopia: nic nie ginie.
  const starszy = { ...puste(), wizyty: [ciezka('2026-12-21', 0, { id: 'a' })], serie: [seria('s1', '2026-12-21')] };
  assert.deepEqual([porownaj(kopia, starszy).telefonPusty, porownaj(kopia, starszy).telefonMaNowsze], [false, false]);
});

test('zdjęcie z kopii: adres data: zamienia się w bajty, a zepsuty daje null', () => {
  const z = bajtyZDataUrl('data:image/jpeg;base64,AAEC/w==');
  assert.equal(z.typ, 'image/jpeg');
  assert.deepEqual([...z.bajty], [0, 1, 2, 255]);
  assert.equal(bajtyZDataUrl('data:;base64,AAEC').typ, 'image/jpeg', 'bez rodzaju przyjmuje JPEG');
  assert.equal(bajtyZDataUrl('data:image/png;base64,!!!'), null);
  assert.equal(bajtyZDataUrl('data:text/plain,abc'), null);
  assert.equal(bajtyZDataUrl(42), null);
});

test('każdy powód odrzucenia ma zwykłe zdanie, które mówi, że dane zostają', () => {
  for (const powod of ['nie-json', 'nie-kopia', 'nowsza-wersja', 'uszkodzona']) {
    const zdanie = opisPowodu(powod, 'brak listy „serie”');
    assert.match(zdanie, /Dane w telefonie zostają bez zmian\.$/, powod);
    assert.ok(zdanie.length < 220, powod);
  }
  assert.match(opisPowodu('uszkodzona', 'brak listy „serie”'), /brak listy „serie”/);
  assert.match(opisPowodu('nowsza-wersja'), /nowszej wersji aplikacji/);
  assert.match(opisPowodu('cos-innego'), /Dane w telefonie zostają bez zmian\.$/);
});
