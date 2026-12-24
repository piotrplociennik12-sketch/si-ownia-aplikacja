// Odczyt i sprawdzenie pliku kopii przed przywróceniem danych. Czyste funkcje: niczego nie zapisują i nie dotykają bazy.
//
// Zasada: plik zły, obcy albo z nowszej wersji aplikacji jest odrzucany w całości, ze zwykłym zdaniem, a dane w telefonie
// zostają bez zmian. Kopia, która przeszła sprawdzenie, ma wszystkie listy i każdy wpis ma swój klucz, więc zapis do bazy
// nie przerwie się w połowie. Samo zapisanie robi `przywrocKopie` w baza/kopia.js.

export const FORMAT_KOPII = 'silownia-kopia';
/** Listy danych w kopii i pole, które jest kluczem wpisu (tak jak w bazie: baza/magazyn.js). */
const LISTY = { wizyty: 'id', serie: 'id', oceny: 'dzien', checkiny: 'tydzien', maszyny: 'klucz', dziennik: 'id' };
/** Listy, których wpisy mają dzień w zapisie RRRR-MM-DD. */
const Z_DNIEM = ['wizyty', 'serie', 'oceny'];
const DATA = /^\d{4}-\d{2}-\d{2}$/;
/** Zdjęcie w kopii: adres data: z zawartością w base64. */
const ADRES_DANYCH = /^data:([^;,]*);base64,([A-Za-z0-9+/]*={0,2})$/;
/** Ustawienia, które nie są danymi właściciela: zmieniają się same i ich utrata niczego nie kosztuje. */
const ULOTNE = /^(ostatniaKopia|skonfigurowano|nowosci:.*|powrot:.*|pre:.*)$/;
const obiekt = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const dobryKlucz = (k) => (typeof k === 'string' && k !== '') || (typeof k === 'number' && Number.isFinite(k));

/** Czyta tekst pliku kopii. `wersjaSchematu` to wersja zapisu danych w tej aplikacji: nowszej kopii nie da się wczytać.
 *  Wynik: { ok: true, kopia: { wersjaSchematu, utworzono (milisekundy albo null), aplikacja, dane, zdjecia } }
 *  albo { ok: false, powod: 'nie-json' | 'nie-kopia' | 'nowsza-wersja' | 'uszkodzona', szczegol }. */
export function odczytajKopie(tekst, wersjaSchematu) {
  const zle = (powod, szczegol = null) => ({ ok: false, powod, szczegol });
  let k;
  try { k = JSON.parse(typeof tekst === 'string' ? tekst : ''); } catch (e) { return zle('nie-json'); }
  if (!obiekt(k) || k.format !== FORMAT_KOPII) return zle('nie-kopia');
  if (!Number.isInteger(k.wersjaSchematu) || k.wersjaSchematu < 1) return zle('uszkodzona', 'zła wersja zapisu');
  if (k.wersjaSchematu > wersjaSchematu) return zle('nowsza-wersja');
  if (!obiekt(k.dane)) return zle('uszkodzona', 'brak danych');
  if (!obiekt(k.dane.ustawienia)) return zle('uszkodzona', 'brak ustawień');
  const dane = { ustawienia: k.dane.ustawienia };
  for (const [lista, klucz] of Object.entries(LISTY)) {
    const wpisy = k.dane[lista], nazwa = ' na liście „' + lista + '”';
    if (!Array.isArray(wpisy)) return zle('uszkodzona', 'brak listy „' + lista + '”');
    const widziane = new Set();
    for (const w of wpisy) {
      if (!obiekt(w) || !dobryKlucz(w[klucz])) return zle('uszkodzona', 'wpis bez identyfikatora' + nazwa);
      if (Z_DNIEM.includes(lista) && !(typeof w.dzien === 'string' && DATA.test(w.dzien))) return zle('uszkodzona', 'zła data' + nazwa);
      // Wizyta w toku jest domykana przy starcie aplikacji: bez listy ćwiczeń zatrzymałaby ją przy każdym uruchomieniu.
      if (lista === 'wizyty' && w.stan === 'w-toku' && !(Array.isArray(w.pozycje) && Array.isArray(w.kolej) && obiekt(w.roboczy))) return zle('uszkodzona', 'niepełny zapis wizyty w toku');
      if (widziane.has(w[klucz])) return zle('uszkodzona', 'powtórzony wpis' + nazwa);
      widziane.add(w[klucz]);
    }
    dane[lista] = wpisy;
  }
  let zdjecia = null;
  if (k.zdjecia != null) {
    if (!Array.isArray(k.zdjecia) || !k.zdjecia.every((z) => obiekt(z) && dobryKlucz(z.klucz) && typeof z.dane === 'string' && ADRES_DANYCH.test(z.dane))) return zle('uszkodzona', 'zły zapis zdjęć');
    zdjecia = k.zdjecia.map((z) => ({ klucz: z.klucz, dane: z.dane }));
  }
  const kiedy = typeof k.utworzono === 'string' ? Date.parse(k.utworzono) : NaN;
  return { ok: true, kopia: { wersjaSchematu: k.wersjaSchematu, utworzono: Number.isNaN(kiedy) ? null : kiedy, aplikacja: typeof k.aplikacja === 'string' ? k.aplikacja : null, dane, zdjecia } };
}

const lista = (dane, nazwa) => (dane && Array.isArray(dane[nazwa]) ? dane[nazwa] : []);
const najpozniejszy = (dni) => dni.reduce((a, d) => (a == null || d > a ? d : a), null);

/** Ile jest w danych: wizyty skończone (bez wpisów wstecznych i wizyty w toku), wpisy wsteczne, serie, dzień ostatniej
 *  wizyty i dzień ostatniego wpisu jakiegokolwiek rodzaju. */
export function podsumowanie(dane) {
  const wizyty = lista(dane, 'wizyty'), skonczone = wizyty.filter((w) => !w.wsteczny && w.stan !== 'w-toku');
  return { wizyty: skonczone.length, wsteczne: wizyty.filter((w) => w.wsteczny).length, serie: lista(dane, 'serie').length,
    ostatniaWizyta: najpozniejszy(skonczone.map((w) => w.dzien)),
    ostatniDzien: najpozniejszy([...wizyty, ...lista(dane, 'serie'), ...lista(dane, 'oceny')].map((x) => x.dzien)) };
}

/** Porównanie kopii z danymi w telefonie: co zniknie albo zmieni się po przywróceniu.
 *  `doStraty` liczy wpisy z telefonu, których w kopii nie ma albo które różnią się od zapisanych w kopii, oraz zdjęcia
 *  maszyn, których nie ma w kopii ze zdjęciami. `ustawienia` to nazwy ustawień z telefonu, których kopia nie ma albo ma
 *  inaczej (dni wolne, plan, zdanie celu…); pomijane są tylko ustawienia ulotne, które zmieniają się same.
 *  `telefonPusty`: w telefonie nie ma ani wpisów, ani ustawień właściciela (świeża instalacja przed pierwszym „Gotowe”). */
export function porownaj(kopia, daneTelefonu) {
  const doStraty = { wizyty: 0, wsteczne: 0, serie: 0, oceny: 0, maszyny: 0, checkiny: 0, zdjecia: 0 };
  let wszystkich = 0;
  for (const [nazwa, klucz] of Object.entries(LISTY)) {
    if (nazwa === 'dziennik') continue;                                  // dziennik zdarzeń jest pomocniczy
    const wKopii = new Map(lista(kopia.dane, nazwa).map((w) => [w[klucz], JSON.stringify(w)]));
    for (const w of lista(daneTelefonu, nazwa)) {
      wszystkich++;
      if (wKopii.get(w[klucz]) !== JSON.stringify(w)) doStraty[nazwa === 'wizyty' && w.wsteczny ? 'wsteczne' : nazwa]++;
    }
  }
  // Kopia ze zdjęciami zastępuje zdjęcia w telefonie: zdjęcie, którego w niej nie ma, zniknie. Kopia bez zdjęć ich nie rusza.
  if (kopia.zdjecia) {
    const wKopii = new Set(kopia.zdjecia.map((z) => z.klucz));
    doStraty.zdjecia = lista(daneTelefonu, 'maszyny').filter((m) => m.zdjecie && !wKopii.has(m.klucz)).length;
  }
  const uTelefonu = (daneTelefonu && daneTelefonu.ustawienia) || {}, uKopii = kopia.dane.ustawienia || {};
  const wlasne = Object.keys(uTelefonu).filter((k) => !ULOTNE.test(k));
  const ustawienia = wlasne.filter((k) => JSON.stringify(uTelefonu[k]) !== JSON.stringify(uKopii[k])).sort();
  return { wKopii: podsumowanie(kopia.dane), wTelefonie: podsumowanie(daneTelefonu), telefonPusty: wszystkich === 0 && wlasne.length === 0,
    telefonMaNowsze: Object.values(doStraty).some((n) => n > 0) || ustawienia.length > 0, doStraty, ustawienia };
}

/** Zdjęcie z kopii (adres data: z base64) jako rodzaj pliku i bajty. Zepsuty zapis daje null. */
export function bajtyZDataUrl(url) {
  const m = typeof url === 'string' ? ADRES_DANYCH.exec(url) : null;
  if (!m) return null;
  try {
    const znaki = atob(m[2]), bajty = new Uint8Array(znaki.length);
    for (let i = 0; i < znaki.length; i++) bajty[i] = znaki.charCodeAt(i);
    return { typ: m[1] || 'image/jpeg', bajty };
  } catch (e) { return null; }
}

/** Zwykłe zdanie o tym, dlaczego plik został odrzucony. */
export function opisPowodu(powod, szczegol = null) {
  const koniec = ' Dane w telefonie zostają bez zmian.';
  if (powod === 'nowsza-wersja') return 'Ta kopia pochodzi z nowszej wersji aplikacji. Najpierw włącz nową wersję aplikacji, potem przywróć kopię.' + koniec;
  if (powod === 'uszkodzona') return 'Plik kopii jest uszkodzony' + (szczegol ? ' (' + szczegol + ')' : '') + '.' + koniec;
  if (powod === 'nie-kopia' || powod === 'nie-json') return 'To nie jest plik kopii z tej aplikacji.' + koniec;
  return 'Nie udało się odczytać pliku kopii.' + koniec;
}
