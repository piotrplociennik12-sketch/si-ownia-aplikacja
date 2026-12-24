// Dane aplikacji na telefonie: IndexedDB i jej kopia w pamięci.
//
// Jak to działa: przy starcie wszystkie rekordy (poza zdjęciami) są wczytywane do obiektu `dane`. Ekrany i funkcje planu
// czytają tylko z niego, więc nie muszą czekać na bazę. Każda zmiana najpierw trafia do `dane`, a zaraz potem do IndexedDB.
// Danych jest mało (rok to kilkaset wizyt i kilka tysięcy serii), więc trzymanie ich w pamięci nic nie kosztuje.
//
// Gdy zapis się nie uda (na iPhonie połączenie z bazą potrafi zniknąć po dłuższym pobycie aplikacji w tle), pamięć ma
// więcej niż dysk. Wtedy `stanBazy.zalegle` jest prawdą, a `napraw()` otwiera bazę od nowa i zapisuje do niej całą
// migawkę z pamięci jedną transakcją. Naprawa ponawia się przy każdym kolejnym zapisie, po powrocie do aplikacji i co
// kilka sekund, aż się uda. Dopóki aplikacja nie zostanie zamknięta, nic nie ginie.
//
// Tryb pamięci (`trwale` fałszem) jest tylko dla podglądu albo po świadomym wyborze „otwórz bez zapisu”: błąd otwarcia
// bazy przy starcie nie może wyglądać jak pusta, nowa aplikacja, więc `start()` zgłasza go wyjątkiem.
//
// Magazyny (model danych opisuje docs/etap-2/PLAN.md, sekcja 4):
//   ustawienia { klucz, wartosc }      wizyty { id, dzien, … }        serie { id, wizytaId, dzien, … }
//   oceny { dzien, ocena, flaga, masa } checkiny { tydzien, … }       maszyny { klucz, ustawienie, … }
//   zdjecia { klucz, typ, bufor }      dziennik { id, dzien, typ, … }

const NAZWA = 'silownia', WERSJA_SCHEMATU = 1;
const SCHEMAT = { ustawienia: 'klucz', wizyty: 'id', serie: 'id', oceny: 'dzien', checkiny: 'tydzien', maszyny: 'klucz', zdjecia: 'klucz', dziennik: 'id' };
/** Magazyny trzymane w pamięci jako listy. Zdjęcia są czytane z bazy dopiero wtedy, gdy trzeba je pokazać. */
const LISTY = ['wizyty', 'serie', 'oceny', 'checkiny', 'maszyny', 'dziennik'];
/** Zapis ma trafić na dysk, zanim transakcja zgłosi koniec: po dotknięciu „Zrobione” telefon może od razu uśpić aplikację. */
const TRWALE = { durability: 'strict' };
const LIMIT_OTWARCIA_MS = 4000, ODSTEP_NAPRAW_MS = 2000;

export const dane = { ustawienia: {}, wizyty: [], serie: [], oceny: [], checkiny: [], maszyny: [], dziennik: [] };
export const stanBazy = {
  trwale: true,          // dane zapisują się w IndexedDB; fałsz oznacza tryb pamięci
  wczytano: false,       // start wczytał dane z bazy: tylko wtedy wolno nadpisać bazę migawką z pamięci
  zalegle: false,        // ostatni zapis się nie udał: pamięć ma więcej niż dysk i czeka na naprawę
  chronione: null,       // telefon obiecał nie usuwać danych przy braku miejsca
  blad: null, wersjaSchematu: WERSJA_SCHEMATU,
};

let db = null, zdjeciaWPamieci = new Map(), naprawa = null, ostatniaProbaNaprawy = 0;
/** Trwa zastępowanie wszystkich danych (przywracanie kopii): naprawa zapisu w tym czasie nie rusza. */
let zastepowanie = false;
/** Zdjęcia, których zapis albo usunięcie nie dotarły jeszcze na dysk: klucz → rekord albo null (usunięcie). */
const zdjeciaDoZapisu = new Map();
/** @type {(blad?: unknown) => void} */
let naBlad = () => {};
/** Funkcja wołana z błędem, gdy zapis się nie uda, i bez argumentu, gdy naprawa się powiedzie. */
export function ustawObslugeBledu(fn) { naBlad = fn; }

const prosba = (req) => new Promise((ok, zle) => { req.onsuccess = () => ok(req.result); req.onerror = () => zle(req.error); });
const opis = (e) => String((e && e.message) || e || 'nieznany błąd');

function otworz(limitMs = LIMIT_OTWARCIA_MS) {
  return new Promise((ok, zle) => {
    let koniec = false, req;
    // Otwarcie, które nie odpowiada, też jest błędem; bez limitu aplikacja wisiałaby na ekranie startowym.
    const czas = setTimeout(() => { if (!koniec) { koniec = true; zle(new Error('Baza danych nie odpowiada')); } }, limitMs);
    const zakoncz = (fn, wartosc) => {
      if (koniec) { if (fn === ok) try { wartosc.close(); } catch (e) { /* spóźnione połączenie nie jest potrzebne */ } return; }
      koniec = true; clearTimeout(czas); fn(wartosc);
    };
    try { req = indexedDB.open(NAZWA, WERSJA_SCHEMATU); } catch (e) { zakoncz(zle, e); return; }
    req.onupgradeneeded = () => {
      const baza = req.result;
      for (const [nazwa, klucz] of Object.entries(SCHEMAT)) if (!baza.objectStoreNames.contains(nazwa)) baza.createObjectStore(nazwa, { keyPath: klucz });
    };
    req.onsuccess = () => zakoncz(ok, req.result);
    req.onerror = () => zakoncz(zle, req.error || new Error('Nie udało się otworzyć bazy danych'));
    req.onblocked = () => zakoncz(zle, new Error('Baza jest zajęta przez inną kartę'));
  });
}
async function otworzZPonowieniem(proby = 3) {
  let blad = null;
  for (let i = 0; i < proby; i++) {
    try { return await otworz(); } catch (e) { blad = e; await new Promise((r) => setTimeout(r, 250 * (i + 1))); }
  }
  throw blad;
}
/** Zapamiętuje połączenie i pilnuje chwili, w której system je zamknie. */
function podlacz(baza) {
  db = baza;
  baza.onclose = () => { if (db === baza) db = null; };
  baza.onversionchange = () => { try { baza.close(); } catch (e) { /* już zamknięta */ } if (db === baza) db = null; };
}

/** Otwiera bazę i wczytuje dane do pamięci. Prosi też telefon o trwałe przechowywanie, żeby system nie usunął danych przy
 *  braku miejsca. `pamiec: true` uruchamia tryb bez bazy (podgląd). Błąd otwarcia albo odczytu kończy się wyjątkiem. */
export async function start({ pamiec = false } = {}) {
  if (pamiec || typeof indexedDB === 'undefined') {
    db = null; stanBazy.trwale = false; stanBazy.wczytano = false; stanBazy.blad = pamiec ? null : 'Ta przeglądarka nie ma bazy IndexedDB';
    return stanBazy;
  }
  podlacz(await otworzZPonowieniem());
  const t = db.transaction(Object.keys(SCHEMAT).filter((m) => m !== 'zdjecia'), 'readonly');
  const [ust, ...listy] = await Promise.all([prosba(t.objectStore('ustawienia').getAll()), ...LISTY.map((m) => prosba(t.objectStore(m).getAll()))]);
  dane.ustawienia = Object.fromEntries(ust.map((u) => [u.klucz, u.wartosc]));
  LISTY.forEach((m, i) => { dane[m] = listy[i]; });
  stanBazy.trwale = true; stanBazy.wczytano = true; stanBazy.zalegle = false; stanBazy.blad = null;
  try { if (navigator.storage && navigator.storage.persist) stanBazy.chronione = await navigator.storage.persist(); } catch (e) { stanBazy.chronione = null; }
  return stanBazy;
}

function zglosBlad(e) {
  stanBazy.zalegle = true; stanBazy.blad = opis(e);
  try { naBlad(e || new Error('Brak połączenia z bazą danych')); } catch (x) { /* obsługa błędu nie może zatrzymać zapisu */ }
}
/** Cała migawka z pamięci do bazy w jednej transakcji: albo zapisze się wszystko, albo nic się nie zmieni. */
function zapiszMigawke() {
  return new Promise((ok, zle) => {
    const magazyny = Object.keys(SCHEMAT).filter((m) => m !== 'zdjecia' || zdjeciaDoZapisu.size);
    const t = db.transaction(magazyny, 'readwrite', TRWALE);
    for (const m of magazyny) if (m !== 'zdjecia') t.objectStore(m).clear();
    Object.entries(dane.ustawienia).forEach(([klucz, wartosc]) => t.objectStore('ustawienia').put({ klucz, wartosc }));
    LISTY.forEach((m) => dane[m].forEach((r) => t.objectStore(m).put(r)));
    for (const [klucz, rekord] of zdjeciaDoZapisu) { if (rekord) t.objectStore('zdjecia').put(rekord); else t.objectStore('zdjecia').delete(klucz); }
    t.oncomplete = () => { zdjeciaDoZapisu.clear(); ok(); };
    t.onerror = t.onabort = () => zle(t.error || new Error('Zapis został przerwany'));
  });
}
/** Otwiera bazę od nowa i zapisuje do niej wszystko, co jest w pamięci. Pamięć jest prawdą: zawiera to, co wczytano przy
 *  starcie, i każdą późniejszą zmianę. Zwraca true, gdy dysk znów zgadza się z pamięcią. `odRazu` pomija odstęp między próbami. */
export function napraw({ odRazu = false } = {}) {
  if (!stanBazy.trwale || !stanBazy.wczytano) return Promise.resolve(false);
  // W trakcie zastępowania danych (przywracanie kopii) naprawa czeka: zapisałaby do bazy starą migawkę z pamięci.
  if (zastepowanie) return Promise.resolve(false);
  if (naprawa) return naprawa;
  if (!odRazu && Date.now() - ostatniaProbaNaprawy < ODSTEP_NAPRAW_MS) return Promise.resolve(false);
  ostatniaProbaNaprawy = Date.now();
  naprawa = (async () => {
    try {
      try { if (db) db.close(); } catch (e) { /* połączenie i tak jest do wymiany */ }
      db = null;
      podlacz(await otworz());
      await zapiszMigawke();
      stanBazy.zalegle = false; stanBazy.blad = null;
      try { naBlad(); } catch (x) { /* jw. */ }
      return true;
    } catch (e) {
      stanBazy.zalegle = true; stanBazy.blad = opis(e);
      return false;
    } finally { naprawa = null; }
  })();
  return naprawa;
}
/** Sprawdza po powrocie do aplikacji, czy połączenie z bazą żyje, i naprawia je, zanim będzie potrzebne do zapisu serii. */
export function sprawdzPolaczenie() {
  if (!stanBazy.trwale || !stanBazy.wczytano) return Promise.resolve(false);
  if (stanBazy.zalegle || !db) return napraw({ odRazu: true });
  try { db.transaction('ustawienia', 'readonly'); return Promise.resolve(true); } catch (e) { zglosBlad(e); return napraw({ odRazu: true }); }
}

/** Jedna zmiana w bazie. Zwraca obietnicę z prawdą, gdy zmiana jest na dysku. Po błędzie rusza naprawa, a ta zapisuje
 *  całą migawkę, więc nieudana zmiana i tak trafi na dysk razem z resztą. */
function doBazy(magazyny, operacja) {
  if (!stanBazy.trwale) return Promise.resolve(false);
  if (!db || stanBazy.zalegle) { if (!stanBazy.zalegle) zglosBlad(null); return napraw(); }
  return new Promise((ok) => {
    let zglos = true;
    const blad = (e) => { if (!zglos) return; zglos = false; zglosBlad(e); napraw({ odRazu: true }).then(ok); };
    try {
      const t = db.transaction(magazyny, 'readwrite', TRWALE);
      operacja(t);
      t.oncomplete = () => ok(true);
      t.onerror = t.onabort = () => blad(t.error);
    } catch (e) { blad(e); }
  });
}
const kluczRekordu = (magazyn, r) => r[SCHEMAT[magazyn]];

/** Wstawia albo zastępuje rekord (po kluczu magazynu). Zwraca obietnicę zapisu w bazie; pamięć jest zmieniona od razu. */
export function zapisz(magazyn, rekord) {
  const lista = dane[magazyn], k = kluczRekordu(magazyn, rekord), i = lista.findIndex((r) => kluczRekordu(magazyn, r) === k);
  if (i >= 0) lista[i] = rekord; else lista.push(rekord);
  return doBazy(magazyn, (t) => t.objectStore(magazyn).put(rekord));
}
/** Zmienia pola istniejącego rekordu. */
export function zmien(magazyn, klucz, zmiana) {
  const lista = dane[magazyn], i = lista.findIndex((r) => kluczRekordu(magazyn, r) === klucz);
  if (i < 0) return Promise.resolve(null);
  lista[i] = { ...lista[i], ...zmiana };
  const rekord = lista[i];
  return doBazy(magazyn, (t) => t.objectStore(magazyn).put(rekord)).then(() => rekord);
}
export function usun(magazyn, klucz) {
  dane[magazyn] = dane[magazyn].filter((r) => kluczRekordu(magazyn, r) !== klucz);
  return doBazy(magazyn, (t) => t.objectStore(magazyn).delete(klucz));
}
export function znajdz(magazyn, klucz) { return dane[magazyn].find((r) => kluczRekordu(magazyn, r) === klucz) || null; }

export function ustawienie(klucz, domyslna = null) { return klucz in dane.ustawienia ? dane.ustawienia[klucz] : domyslna; }
export function zapiszUstawienie(klucz, wartosc) {
  dane.ustawienia = { ...dane.ustawienia, [klucz]: wartosc };
  return doBazy('ustawienia', (t) => t.objectStore('ustawienia').put({ klucz, wartosc }));
}
export function usunUstawienie(klucz) {
  const { [klucz]: _, ...reszta } = dane.ustawienia; dane.ustawienia = reszta;
  return doBazy('ustawienia', (t) => t.objectStore('ustawienia').delete(klucz));
}

/** Usuwa wizytę razem z jej seriami, w jednej transakcji. */
export function usunWizyte(id) {
  const serie = dane.serie.filter((s) => s.wizytaId === id).map((s) => s.id);
  dane.serie = dane.serie.filter((s) => s.wizytaId !== id);
  dane.wizyty = dane.wizyty.filter((w) => w.id !== id);
  return doBazy(['wizyty', 'serie'], (t) => { t.objectStore('wizyty').delete(id); serie.forEach((s) => t.objectStore('serie').delete(s)); });
}

/** Zdjęcie maszyny pod kluczem „ćwiczenie:wariant”. W bazie leży jako bajty i typ pliku, a nie jako Blob:
 *  Safari miewało kłopoty z odczytem Blobów z IndexedDB po ponownym uruchomieniu aplikacji, a bajty czyta zawsze. */
export async function zapiszZdjecie(klucz, blob) {
  zdjeciaWPamieci.set(klucz, blob);
  const rekord = { klucz, typ: blob.type || 'image/jpeg', bufor: await blob.arrayBuffer(), czas: Date.now() };
  zdjeciaDoZapisu.set(klucz, rekord);
  if (await doBazy('zdjecia', (t) => t.objectStore('zdjecia').put(rekord)) && zdjeciaDoZapisu.get(klucz) === rekord) zdjeciaDoZapisu.delete(klucz);
}
const naBlob = (r) => (r && r.bufor ? new Blob([r.bufor], { type: r.typ || 'image/jpeg' }) : null);
export async function wczytajZdjecie(klucz) {
  if (zdjeciaWPamieci.has(klucz)) return zdjeciaWPamieci.get(klucz);
  if (!db) return null;
  try {
    const blob = naBlob(await prosba(db.transaction('zdjecia', 'readonly').objectStore('zdjecia').get(klucz)));
    zdjeciaWPamieci.set(klucz, blob); return blob;
  } catch (e) { return null; }
}
export async function usunZdjecie(klucz) {
  zdjeciaWPamieci.set(klucz, null);
  zdjeciaDoZapisu.set(klucz, null);
  if (await doBazy('zdjecia', (t) => t.objectStore('zdjecia').delete(klucz)) && zdjeciaDoZapisu.get(klucz) === null) zdjeciaDoZapisu.delete(klucz);
}
/** Wszystkie zdjęcia jako lista { klucz, blob } (do kopii zapasowej). */
export async function wszystkieZdjecia() {
  const zPamieci = () => [...zdjeciaWPamieci].filter(([, b]) => b).map(([klucz, blob]) => ({ klucz, blob }));
  if (!db) return zPamieci();
  try {
    const zBazy = (await prosba(db.transaction('zdjecia', 'readonly').objectStore('zdjecia').getAll())).map((r) => ({ klucz: r.klucz, blob: naBlob(r) })).filter((z) => z.blob);
    // Zdjęcie dodane albo usunięte przed chwilą może jeszcze nie być na dysku: pamięć ma pierwszeństwo.
    const wynik = new Map(zBazy.map((z) => [z.klucz, z]));
    for (const [klucz, blob] of zdjeciaWPamieci) { if (blob) wynik.set(klucz, { klucz, blob }); else wynik.delete(klucz); }
    return [...wynik.values()];
  } catch (e) { return zPamieci(); }
}

/** Nowy identyfikator rekordu. */
export function noweId() {
  try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* starsza przeglądarka */ }
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

/** Zastępuje wszystkie dane (odtwarzanie z kopii albo stan podglądu). Zdjęcia: lista { klucz, blob } albo null, gdy kopia ich nie zawiera.
 *  Najpierw dysk, potem pamięć: cały zapis to jedna transakcja, a gdy się nie uda, funkcja zgłasza błąd i zostawia w pamięci
 *  dotychczasowe dane, zgodne z bazą. Nieudane przywracanie kopii niczego więc nie zmienia. */
export async function zastapWszystko(nowe, zdjecia) {
  const ustawienia = { ...(nowe.ustawienia || {}) }, listy = Object.fromEntries(LISTY.map((m) => [m, Array.isArray(nowe[m]) ? nowe[m].slice() : []]));
  if (stanBazy.trwale) {
    // Trwający zapis naprawczy kończy się przed zastąpieniem, a nowy nie ruszy, dopóki ono trwa.
    if (naprawa) await naprawa;
    // Bez połączenia z bazą nie wolno udawać, że dane się zapisały: zostałyby tylko w pamięci, do pierwszego zamknięcia aplikacji.
    if (!db) throw new Error('Brak połączenia z bazą danych');
    zastepowanie = true;
    try {
      // Bajty zdjęć trzeba przygotować przed otwarciem transakcji: transakcja IndexedDB zamyka się, gdy kod na coś czeka.
      const rekordyZdjec = zdjecia ? await Promise.all(zdjecia.map(async (z) => ({ klucz: z.klucz, typ: z.blob.type || 'image/jpeg', bufor: await z.blob.arrayBuffer(), czas: Date.now() }))) : null;
      await new Promise((ok, zle) => {
        const magazyny = Object.keys(SCHEMAT).filter((m) => rekordyZdjec || m !== 'zdjecia'), t = db.transaction(magazyny, 'readwrite', TRWALE);
        t.oncomplete = () => ok(); t.onerror = t.onabort = () => zle(t.error || new Error('Zapis danych został przerwany'));
        try {
          magazyny.forEach((m) => t.objectStore(m).clear());
          Object.entries(ustawienia).forEach(([klucz, wartosc]) => t.objectStore('ustawienia').put({ klucz, wartosc }));
          LISTY.forEach((m) => listy[m].forEach((r) => t.objectStore(m).put(r)));
          if (rekordyZdjec) rekordyZdjec.forEach((r) => t.objectStore('zdjecia').put(r));
        } catch (e) {
          // Wyjątek w trakcie układania zapisu: bez przerwania transakcja zatwierdziłaby to, co już w niej jest,
          // czyli wyczyszczone magazyny. Przerwana nie zmienia niczego.
          try { t.abort(); } catch (x) { /* transakcja już nie przyjmuje poleceń */ }
          zle(e);
        }
      });
      // Dysk ma teraz dokładnie nowe dane: nie ma zaległości do dopisania ani zdjęć czekających na zapis.
      stanBazy.zalegle = false; stanBazy.blad = null;
      if (zdjecia) zdjeciaDoZapisu.clear();
    } finally { zastepowanie = false; }
  }
  dane.ustawienia = ustawienia;
  LISTY.forEach((m) => { dane[m] = listy[m]; });
  if (zdjecia) zdjeciaWPamieci = new Map(zdjecia.map((z) => [z.klucz, z.blob]));
}
