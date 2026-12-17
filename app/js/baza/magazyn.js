// Dane aplikacji na telefonie: IndexedDB i jej kopia w pamięci.
//
// Jak to działa: przy starcie wszystkie rekordy (poza zdjęciami) są wczytywane do obiektu `dane`. Ekrany i funkcje planu
// czytają tylko z niego, więc nie muszą czekać na bazę. Każda zmiana najpierw trafia do `dane`, a zaraz potem do IndexedDB.
// Danych jest mało (rok to kilkaset wizyt i kilka tysięcy serii), więc trzymanie ich w pamięci nic nie kosztuje.
//
// Gdy przeglądarka nie daje dostępu do IndexedDB (podgląd, tryb prywatny), aplikacja działa na samej pamięci
// i mówi o tym wprost: `trwale` jest wtedy fałszem.
//
// Magazyny (model danych opisuje docs/etap-2/PLAN.md, sekcja 4):
//   ustawienia { klucz, wartosc }      wizyty { id, dzien, … }        serie { id, wizytaId, dzien, … }
//   oceny { dzien, ocena, flaga, masa } checkiny { tydzien, … }       maszyny { klucz, ustawienie, … }
//   zdjecia { klucz, typ, bufor }      dziennik { id, dzien, typ, … }

const NAZWA = 'silownia', WERSJA_SCHEMATU = 1;
const SCHEMAT = { ustawienia: 'klucz', wizyty: 'id', serie: 'id', oceny: 'dzien', checkiny: 'tydzien', maszyny: 'klucz', zdjecia: 'klucz', dziennik: 'id' };
/** Magazyny trzymane w pamięci jako listy. Zdjęcia są czytane z bazy dopiero wtedy, gdy trzeba je pokazać. */
const LISTY = ['wizyty', 'serie', 'oceny', 'checkiny', 'maszyny', 'dziennik'];

export const dane = { ustawienia: {}, wizyty: [], serie: [], oceny: [], checkiny: [], maszyny: [], dziennik: [] };
export const stanBazy = { trwale: true, chronione: null, blad: null, wersjaSchematu: WERSJA_SCHEMATU };

let db = null, zdjeciaWPamieci = new Map();
/** @type {(blad?: unknown) => void} */
let naBlad = () => {};
/** Funkcja wołana, gdy zapis do bazy się nie uda (aplikacja pokazuje wtedy ostrzeżenie). */
export function ustawObslugeBledu(fn) { naBlad = fn; }

const prosba = (req) => new Promise((ok, zle) => { req.onsuccess = () => ok(req.result); req.onerror = () => zle(req.error); });
function otworz() {
  return new Promise((ok, zle) => {
    let req;
    try { req = indexedDB.open(NAZWA, WERSJA_SCHEMATU); } catch (e) { zle(e); return; }
    req.onupgradeneeded = () => {
      const baza = req.result;
      for (const [nazwa, klucz] of Object.entries(SCHEMAT)) if (!baza.objectStoreNames.contains(nazwa)) baza.createObjectStore(nazwa, { keyPath: klucz });
    };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => zle(req.error);
    req.onblocked = () => zle(new Error('Baza jest zajęta przez inną kartę'));
  });
}

/** Otwiera bazę i wczytuje dane do pamięci. Prosi też telefon o trwałe przechowywanie, żeby system nie usunął danych przy braku miejsca. */
export async function start() {
  try {
    if (typeof indexedDB === 'undefined') throw new Error('Brak IndexedDB');
    db = await otworz();
    const t = db.transaction(Object.keys(SCHEMAT).filter((m) => m !== 'zdjecia'), 'readonly');
    const [ust, ...listy] = await Promise.all([prosba(t.objectStore('ustawienia').getAll()), ...LISTY.map((m) => prosba(t.objectStore(m).getAll()))]);
    dane.ustawienia = Object.fromEntries(ust.map((u) => [u.klucz, u.wartosc]));
    LISTY.forEach((m, i) => { dane[m] = listy[i]; });
    stanBazy.trwale = true;
  } catch (e) {
    db = null; stanBazy.trwale = false; stanBazy.blad = String((e && e.message) || e);
  }
  try { if (stanBazy.trwale && navigator.storage && navigator.storage.persist) stanBazy.chronione = await navigator.storage.persist(); } catch (e) { stanBazy.chronione = null; }
  return stanBazy;
}

/** Zapis ma trafić na dysk, zanim transakcja zgłosi koniec: po dotknięciu „Zrobione” telefon może od razu uśpić aplikację. */
const TRWALE = { durability: 'strict' };
function doBazy(magazyn, operacja) {
  if (!db) return Promise.resolve();
  return new Promise((ok) => {
    try {
      const t = db.transaction(magazyn, 'readwrite', TRWALE);
      operacja(t.objectStore(magazyn));
      t.oncomplete = () => ok();
      t.onerror = t.onabort = () => { naBlad(t.error); ok(); };
    } catch (e) { naBlad(e); ok(); }
  });
}
const kluczRekordu = (magazyn, r) => r[SCHEMAT[magazyn]];

/** Wstawia albo zastępuje rekord (po kluczu magazynu). Zwraca obietnicę zapisu w bazie; pamięć jest zmieniona od razu. */
export function zapisz(magazyn, rekord) {
  const lista = dane[magazyn], k = kluczRekordu(magazyn, rekord), i = lista.findIndex((r) => kluczRekordu(magazyn, r) === k);
  if (i >= 0) lista[i] = rekord; else lista.push(rekord);
  return doBazy(magazyn, (s) => s.put(rekord));
}
/** Zmienia pola istniejącego rekordu. */
export function zmien(magazyn, klucz, zmiana) {
  const lista = dane[magazyn], i = lista.findIndex((r) => kluczRekordu(magazyn, r) === klucz);
  if (i < 0) return Promise.resolve(null);
  lista[i] = { ...lista[i], ...zmiana };
  const rekord = lista[i];
  return doBazy(magazyn, (s) => s.put(rekord)).then(() => rekord);
}
export function usun(magazyn, klucz) {
  dane[magazyn] = dane[magazyn].filter((r) => kluczRekordu(magazyn, r) !== klucz);
  return doBazy(magazyn, (s) => s.delete(klucz));
}
export function znajdz(magazyn, klucz) { return dane[magazyn].find((r) => kluczRekordu(magazyn, r) === klucz) || null; }

export function ustawienie(klucz, domyslna = null) { return klucz in dane.ustawienia ? dane.ustawienia[klucz] : domyslna; }
export function zapiszUstawienie(klucz, wartosc) {
  dane.ustawienia = { ...dane.ustawienia, [klucz]: wartosc };
  return doBazy('ustawienia', (s) => s.put({ klucz, wartosc }));
}
export function usunUstawienie(klucz) {
  const { [klucz]: _, ...reszta } = dane.ustawienia; dane.ustawienia = reszta;
  return doBazy('ustawienia', (s) => s.delete(klucz));
}

/** Usuwa wizytę razem z jej seriami. */
export function usunWizyte(id) {
  const serie = dane.serie.filter((s) => s.wizytaId === id).map((s) => s.id);
  dane.serie = dane.serie.filter((s) => s.wizytaId !== id);
  dane.wizyty = dane.wizyty.filter((w) => w.id !== id);
  if (!db) return Promise.resolve();
  return new Promise((ok) => {
    try {
      const t = db.transaction(['wizyty', 'serie'], 'readwrite', TRWALE);
      t.objectStore('wizyty').delete(id); serie.forEach((s) => t.objectStore('serie').delete(s));
      t.oncomplete = () => ok(); t.onerror = t.onabort = () => { naBlad(t.error); ok(); };
    } catch (e) { naBlad(e); ok(); }
  });
}

/** Zdjęcie maszyny pod kluczem „ćwiczenie:wariant”. W bazie leży jako bajty i typ pliku, a nie jako Blob:
 *  Safari miewało kłopoty z odczytem Blobów z IndexedDB po ponownym uruchomieniu aplikacji, a bajty czyta zawsze. */
export async function zapiszZdjecie(klucz, blob) {
  zdjeciaWPamieci.set(klucz, blob);
  const bufor = await blob.arrayBuffer();
  return doBazy('zdjecia', (s) => s.put({ klucz, typ: blob.type || 'image/jpeg', bufor, czas: Date.now() }));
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
export function usunZdjecie(klucz) { zdjeciaWPamieci.set(klucz, null); return doBazy('zdjecia', (s) => s.delete(klucz)); }
/** Wszystkie zdjęcia jako lista { klucz, blob } (do kopii zapasowej). */
export async function wszystkieZdjecia() {
  if (!db) return [...zdjeciaWPamieci].filter(([, b]) => b).map(([klucz, blob]) => ({ klucz, blob }));
  try { return (await prosba(db.transaction('zdjecia', 'readonly').objectStore('zdjecia').getAll())).map((r) => ({ klucz: r.klucz, blob: naBlob(r) })).filter((z) => z.blob); } catch (e) { return []; }
}

/** Nowy identyfikator rekordu. */
export function noweId() {
  try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* starsza przeglądarka */ }
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

/** Zastępuje wszystkie dane (odtwarzanie z kopii). Zdjęcia: lista { klucz, blob } albo null, gdy kopia ich nie zawiera. */
export async function zastapWszystko(nowe, zdjecia) {
  dane.ustawienia = { ...(nowe.ustawienia || {}) };
  LISTY.forEach((m) => { dane[m] = Array.isArray(nowe[m]) ? nowe[m].slice() : []; });
  if (zdjecia) zdjeciaWPamieci = new Map(zdjecia.map((z) => [z.klucz, z.blob]));
  if (!db) return;
  // Bajty zdjęć trzeba przygotować przed otwarciem transakcji: transakcja IndexedDB zamyka się, gdy kod na coś czeka.
  const rekordyZdjec = zdjecia ? await Promise.all(zdjecia.map(async (z) => ({ klucz: z.klucz, typ: z.blob.type || 'image/jpeg', bufor: await z.blob.arrayBuffer(), czas: Date.now() }))) : null;
  await new Promise((ok, zle) => {
    const magazyny = Object.keys(SCHEMAT).filter((m) => rekordyZdjec || m !== 'zdjecia'), t = db.transaction(magazyny, 'readwrite');
    magazyny.forEach((m) => t.objectStore(m).clear());
    Object.entries(dane.ustawienia).forEach(([klucz, wartosc]) => t.objectStore('ustawienia').put({ klucz, wartosc }));
    LISTY.forEach((m) => dane[m].forEach((r) => t.objectStore(m).put(r)));
    if (rekordyZdjec) rekordyZdjec.forEach((r) => t.objectStore('zdjecia').put(r));
    t.oncomplete = () => ok(); t.onerror = t.onabort = () => zle(t.error);
  });
}
