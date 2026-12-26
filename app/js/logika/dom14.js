// Domowe wersje sesji planu 1–4 (dokument autora planu z 26.12.2026, dane w `plan.dom`). Zasada: sesja, kolejka, poziom,
// liczba serii i przerwa zostają takie jak na siłowni; z dokumentu pochodzi ćwiczenie, sprzęt, zakres powtórzeń i RIR.
// Każda pozycja ma wersję domową i zamiennik domowy; właściciel może zamiennik zapamiętać dla danej sesji.
// Czyste funkcje: niczego do planu nie dodają.

import { NA_STRONE, bezObciazenia, wykluczone } from './nazwy.js';

/** Sesje planu siłownianego, które mają wersję domową, i litera, pod którą dokument je opisuje. */
const LITERY = { CODZ_A: 'A', CODZ_B: 'B', CODZ_L1: 'L1', CODZ_L2: 'L2', PODST_A: 'A', PODST_B: 'B' };
export function literaSesji(sesjaId) { return LITERY[sesjaId] || null; }

function wiersze(plan, litera) { return (plan.dom && plan.dom.sesje && plan.dom.sesje[litera]) || []; }
/** Wiersz dokumentu dla pozycji sesji: po ćwiczeniu, które zastępuje (w planie podstawowym kolejność jest inna). */
export function wierszDomowy(plan, sesjaId, cwiczenie) {
  const litera = literaSesji(sesjaId);
  return (litera && wiersze(plan, litera).find((w) => w.zamiast === cwiczenie)) || null;
}
/** Czy sesja ma komplet wersji domowych (wtedy w domu zostaje sobą, zamiast ustępować „Dom D”). */
export function maWersjeDomowe(plan, sesja) {
  return !!sesja && !!literaSesji(sesja.id) && (sesja.pozycje || []).every((p) => wierszDomowy(plan, sesja.id, p.cwiczenie));
}
function wierszPozycji(plan, c) { return c && c.dom ? wiersze(plan, c.dom.sesja).find((w) => w.zamiast === c.dom.zamiast) || null : null; }
/** Klucz zapamiętanego zamiennika: sesja i ćwiczenie siłowniane, które pozycja zastępuje („A:T03”). */
export function kluczPamieci(c) { return c.dom.sesja + ':' + c.dom.zamiast; }

/** Pozycja z jednej opcji wiersza. `wzor` niesie to, co zostaje z siłowni: moduł, liczbę serii i przerwę.
 *  `tryb` wizyty: przy „o serię mniej” RIR jest o 1 wyżej, a w wersji skróconej i przy „o serię mniej” nie ma serii do upadku. */
function zOpcji(wiersz, o, wzor, poziom, litera, tryb = 'pelna') {
  const t = poziom - 1, czas = o.czasSek || null, lzej = tryb === 'mniej', bezOstatniej = lzej || tryb === 'skrot';
  let rir = null, rirTxt = null;
  if (!czas && o.rir) rir = o.rir[t] + (lzej ? 1 : 0);
  else if (!czas && o.rirZakres) { rir = o.rirZakres[0] + (lzej ? 1 : 0); rirTxt = lzej ? String(rir) : o.rirZakres[0] + '–' + o.rirZakres[1]; }
  const ostatnia = rir != null && o.ostatnia && !bezOstatniej ? o.ostatnia[t] : null;
  if (rir != null && rirTxt == null) rirTxt = String(rir) + (ostatnia ? ', w ostatniej serii ' + ostatnia : '');
  return {
    id: o.id, wariant: o.wariant, modul: wzor.modul, serie: wzor.serie,
    powt: czas ? null : o.powt, czas, rir, rirTxt, przerwa: wzor.przerwa,
    naStrone: !!o.naStrone || NA_STRONE.has(o.id + ':' + o.wariant), bezObc: bezObciazenia(o.id, o.wariant), opcja: false,
    rozgrzewkowa: false, plan: null,
    // Którą pozycję siłownianą zastępuje: po tym aplikacja znajduje zamiennik domowy i zapamiętany wybór. `glowna` mówi,
    // że to wersja z planu, a nie zamiennik (uwaga zamiennika jest warunkiem wyboru i stoi w arkuszu zamiany).
    dom: { sesja: litera, zamiast: wiersz.zamiast }, miejsce: 'dom', glowna: wiersz.opcje[0] === o,
    ostatniaSeria: ostatnia || null, bezUpadku: !!o.bezUpadku, uwagaWariantu: o.uwaga || null,
    tempo: o.tempo || null, koniec: o.koniec || null, progresja: wiersz.progresja || null,
  };
}

/** Pozycje sesji w wersji domowej dla poziomu. `pamiec`: { 'A:T03': 'T33:drazek' } to zamienniki zapamiętane przez
 *  właściciela; wpis, którego nie ma już w danych, jest pomijany i wraca wersja z planu. Pozycja bez wiersza w dokumencie
 *  zostaje siłowniana (dane mają komplet, pilnuje tego test). */
export function pozycjeDomowe(plan, sesja, poziom, pozycjaSilowni, pamiec = {}) {
  const litera = literaSesji(sesja.id);
  return (sesja.pozycje || []).map((p) => {
    const wzor = pozycjaSilowni(p), wiersz = wierszDomowy(plan, sesja.id, p.cwiczenie);
    if (!wiersz) return wzor;
    const dostepne = wiersz.opcje.filter((o) => !wykluczone(o.id)), zapamietany = pamiec[litera + ':' + wiersz.zamiast];
    const o = dostepne.find((x) => x.id + ':' + x.wariant === zapamietany) || dostepne[0];
    return o ? zOpcji(wiersz, o, wzor, poziom, litera) : wzor;
  });
}

/** Wersja domowa ćwiczenia siłownianego: { id, wariant } z pozycji, którą to ćwiczenie zajmuje w ciężkiej sesji (A, potem B),
 *  albo null. Po niej idą w domu wykresy, dowody postępu, wynik brzucha w check-inie i lista w przeglądzie.
 *  `pamiec` to zapamiętane zamienniki domowe ({ 'A:T03': 'T33:drazek' }): mają pierwszeństwo przed wersją z planu. */
export function odpowiednikDomowy(plan, id, pamiec = {}) {
  for (const litera of ['A', 'B']) {
    const w = wiersze(plan, litera).find((x) => x.zamiast === id);
    if (!w) continue;
    // Zapamiętany zamiennik tej pozycji (np. negatywy zamiast podciągania) jest tym, co właściciel faktycznie ćwiczy.
    const dozwolone = w.opcje.filter((x) => !wykluczone(x.id)), o = dozwolone.find((x) => x.id + ':' + x.wariant === pamiec[litera + ':' + id]) || dozwolone[0];
    if (o) return { id: o.id, wariant: o.wariant };
  }
  return null;
}
/** Opcja wersji domowych o danym kluczu, z dowolnego wiersza: stąd plan 5–16 bierze cel ćwiczenia na czas, którego
 *  jego własna tabela nie wymienia (spacer z kettlebellem). */
export function opcjaDomowa(plan, id, wariant) {
  for (const lista of Object.values((plan.dom && plan.dom.sesje) || {})) for (const w of lista) {
    const o = w.opcje.find((x) => x.id === id && x.wariant === wariant);
    if (o) return o;
  }
  return null;
}
/** Dead bug, który plan dopuszcza zamiast pierwszego ćwiczenia w wersji skróconej wizyty L w domu. */
function deadBug(plan) {
  for (const lista of Object.values((plan.dom && plan.dom.sesje) || {})) for (const w of lista) {
    const o = w.opcje.find((x) => x.id === 'T18');
    if (o) return o;
  }
  return null;
}
/** Wersja domowa i zamienniki do wyboru dla pozycji, w kolejności z dokumentu. `opcje.skroconaL`: wersja skrócona wizyty
 *  lekkiej, w której plan dopuszcza też dead bug. */
export function opcjeDomowe(plan, c, opcje = {}) {
  const wiersz = wierszPozycji(plan, c);
  if (!wiersz) return [];
  const lista = wiersz.opcje.filter((o) => !wykluczone(o.id)), db = opcje.skroconaL ? deadBug(plan) : null;
  return db && !lista.some((o) => o.id === db.id) ? [...lista, db] : lista;
}
/** Czy bieżące ćwiczenie pozycji da się zapamiętać dla tej sesji w domu: tylko opcja z wiersza planu. Dead bug dokładany
 *  w wersji skróconej wizyty lekkiej nią nie jest: następna wizyta i tak zaczęłaby od wersji z planu. */
export function daSieZapamietac(plan, c) {
  return opcjeDomowe(plan, c).some((o) => o.id === c.id && o.wariant === c.wariant);
}
/** Pozycja po zamianie na inną opcję tego samego wiersza („T33:drazek”); liczba serii i przerwa zostają. Zwraca null, gdy
 *  klucz nie jest inną opcją tej pozycji. `opcje.tryb` to tryb wizyty, `opcje.skroconaL` jak w `opcjeDomowe`. */
export function pozycjaZamiennikaDomowego(plan, c, klucz, poziom, opcje = {}) {
  const wiersz = wierszPozycji(plan, c);
  if (!wiersz || c.id + ':' + c.wariant === klucz) return null;
  const o = opcjeDomowe(plan, c, opcje).find((x) => x.id + ':' + x.wariant === klucz);
  if (!o) return null;
  const n = zOpcji(wiersz, o, { modul: c.modul, serie: c.serie, przerwa: c.przerwa }, poziom, c.dom.sesja, opcje.tryb);
  return { ...n, rozgrzewkowa: !!c.rozgrzewkowa && !n.bezObc };
}

/** Nazwy sprzętu domowego do komunikatów bezpieczeństwa. */
const SPRZET = { hantle: 'Hantle', kettlebell: 'Kettlebell', wieza: 'Wieża', guma: 'Guma' };
/** Komunikaty bezpieczeństwa z dokumentu wersji domowych dla ćwiczenia w wariancie domowym: tekst dla samego ćwiczenia
 *  (albo null) i teksty dla sprzętu, którego ten wariant używa (hantle na zakrętki, kettlebell, wieża, krótka guma).
 *  Komunikat sprzętu zaczyna się od jego nazwy (ćwiczenie „kettlebell lub hantel” pokazuje dwa) i ma pole `kiedy`:
 *  'trening' dla sprawdzenia przed treningiem (wieża), 'seria' dla sprawdzenia przed serią.
 *  Wariant, którego dokument nie zna, nie ma komunikatów (null). */
export function bezpieczenstwoDomowe(plan, id, wariant) {
  const d = plan.dom, tagi = d && d.sprzet ? d.sprzet[id + ':' + wariant] : null;
  if (!tagi) return null;
  const sprzet = tagi.filter((t) => d.bezpieczenstwo.sprzet[t]).map((t) => {
    const tekst = d.bezpieczenstwo.sprzet[t];
    return { id: t, kiedy: /^Przed treningiem/.test(tekst) ? 'trening' : 'seria', tekst: SPRZET[t] + ': ' + tekst.charAt(0).toLowerCase() + tekst.slice(1) };
  });
  return { cwiczenie: d.bezpieczenstwo.cwiczenia[id] || null, sprzet };
}
/** Komunikat bezpieczeństwa samego ćwiczenia robionego w domu (albo null). Na ekranie stoi nad przyciskiem serii,
 *  przed pierwszą serią tego ćwiczenia. */
export function komunikatCwiczenia(plan, c) {
  const b = bezpieczenstwoDomowe(plan, c.id, c.wariant);
  return b ? b.cwiczenie : null;
}
/** Komunikaty sprzętu sprawdzanego przed serią (hantle, kettlebell, guma) dla pozycji `idx` wizyty w domu: tylko przy
 *  pierwszym ćwiczeniu wizyty (w kolejności wykonywania), które tego sprzętu używa. Na ekranie stoją pod przyciskiem
 *  serii, żeby go nie spychać. Lista zdań, może być pusta. */
export function sprzetPrzedSeria(plan, pozycje, kolej, idx) {
  const b = bezpieczenstwoDomowe(plan, pozycje[idx].id, pozycje[idx].wariant);
  if (!b) return [];
  const uzywa = (i, tag) => { const x = bezpieczenstwoDomowe(plan, pozycje[i].id, pozycje[i].wariant); return !!x && x.sprzet.some((s) => s.id === tag); };
  const pierwszy = (tag) => kolej.find((i) => uzywa(i, tag)) === idx;
  return b.sprzet.filter((s) => s.kiedy === 'seria' && pierwszy(s.id)).map((s) => s.tekst);
}
/** Powolne wstawanie po ćwiczeniu domowym (dział 6 dokumentu wersji domowych): 'lezenie' po ćwiczeniu w leżeniu albo
 *  klęku (najpierw usiądź), 'przysiady' po przysiadach i wykrokach (stoi się już na nogach), null w pozostałych. */
export function wstawanieDomowe(plan, c) {
  const w = plan.dom && plan.dom.wolneWstawanie;
  if (!w) return null;
  const na = (lista) => Array.isArray(lista) && (lista.includes(c.id) || lista.includes(c.id + ':' + c.wariant));
  return na(w.lezenie) ? 'lezenie' : na(w.przysiady) ? 'przysiady' : null;
}
/** Sprzęt do sprawdzenia przed treningiem (wieża), jeśli któreś ćwiczenie wizyty go używa: lista zdań na ekran rozgrzewki. */
export function bezpieczenstwoPrzedTreningiem(plan, pozycje) {
  const zdania = [];
  for (const c of pozycje) {
    const b = bezpieczenstwoDomowe(plan, c.id, c.wariant);
    for (const s of b ? b.sprzet : []) if (s.kiedy === 'trening' && !zdania.includes(s.tekst)) zdania.push(s.tekst);
  }
  return zdania;
}
