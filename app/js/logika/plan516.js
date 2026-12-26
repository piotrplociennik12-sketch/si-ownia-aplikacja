// Plan na tygodnie 5–16: tydzień i blok, sesja dnia, pozycje sesji dla siłowni i domu.
// Czyste funkcje. Liczby pochodzą z dane/plan-5-16.json (generowanego z dokumentu planu); ten plik niczego do planu nie dodaje.
//
// Plan ma trzy warstwy: slot (klasa równoważnych ćwiczeń z wariantami na siłownię i do domu), sesja (lista slotów
// z kategorią) i tryb (rozkład sesji w tygodniu: 3×, 4× albo codziennie). Kategoria, blok i tydzień bloku dają serie,
// powtórzenia, RIR i przerwę.

import { DNI_KLUCZ, dzienTygodnia, dodajDni, roznicaDni } from './czas.js';
import { NA_STRONE, bezObciazenia, wykluczone } from './nazwy.js';
import { przesuwaKolejke } from './harmonogram.js';
import { wierszPlanu } from './zamienniki.js';
import { opcjaDomowa } from './dom14.js';

export const TRYBY = ['3x', '4x', 'codzienny'];
/** Sesje rdzenia w kolejności kolejki. */
export const RDZEN = ['A', 'B', 'C'];
/** Zakres powtórzeń w domu: reguła równoważności dopuszcza 8–30 (przy tej samej liczbie serii i tym samym RIR). */
export const DOM_POWT = [8, 30];

const PREFIKS = '516_';
/** Identyfikator sesji w zapisie wizyty i serii (np. „516_A”), żeby sesja A planu 5–16 nie mieszała się z sesją A planu 1–4. */
export function idSesji516(sesja) { return PREFIKS + sesja; }
/** Litera sesji planu 5–16 z identyfikatora w zapisie albo null, gdy to sesja planu 1–4. */
export function sesja516ZId(id) { return typeof id === 'string' && id.startsWith(PREFIKS) ? id.slice(PREFIKS.length) : null; }

/** Czy w danym dniu obowiązuje plan 5–16: właściciel ustawił poniedziałek tygodnia 5 i wybrał tryb. */
export function aktywny516(u, dzien) {
  return !!(u && u.plan516Start && TRYBY.includes(u.plan516Tryb) && dzien >= u.plan516Start);
}

/** Tydzień planu (5, 6, …), blok (1–3) i tydzień bloku (1–3, czwarty to deload).
 *  Po tygodniu 16 plan milczy: aplikacja powtarza blok 3 w tym samym rytmie (trzy tygodnie robocze i deload), żeby deload
 *  nie zniknął, i ustawia znacznik `poPlanie`. Nowy plan ustala właściciel. */
export function tydzien516(dzien, start) {
  const n = Math.floor(roznicaDni(start, dzien) / 7), tydzien = 5 + n, tb = (n % 4) + 1;
  return { tydzien, blok: blokTygodnia(tydzien), tb, deload: tb === 4, poPlanie: tydzien > 16 };
}
/** Blok dla numeru tygodnia planu; po tygodniu 16 zostaje blok 3. */
function blokTygodnia(tydzien) { return Math.min(3, Math.floor((tydzien - 5) / 4) + 1); }

/** Tryb tygodnia obowiązujący danego dnia. Zmiana trybu działa od dnia, w którym właściciel ją ustawił (historia w
 *  u.plan516Tryby: [{ od, tryb }]), więc dni wcześniejsze zostają przy trybie, który wtedy obowiązywał. Dzień sprzed
 *  pierwszego wpisu bierze tryb, od którego historia się zaczyna; bez historii obowiązuje bieżące ustawienie. */
export function trybDnia(u, dzien) {
  let przed = null, pierwszy = null;
  for (const z of u.plan516Tryby || []) {
    if (!z || !TRYBY.includes(z.tryb) || typeof z.od !== 'string') continue;
    if (z.od <= dzien && (!przed || z.od > przed.od)) przed = z;
    if (!pierwszy || z.od < pierwszy.od) pierwszy = z;
  }
  return przed ? przed.tryb : pierwszy ? pierwszy.tryb : u.plan516Tryb;
}

// ---------- sesja dnia ----------
/** Sesja, którą tryb obowiązujący danego dnia przypisuje do jego dnia tygodnia (litera albo null). */
export function zTrybu(p516, u, dzien) { return p516.modes[trybDnia(u, dzien)].dni[DNI_KLUCZ[dzienTygodnia(dzien)]] || null; }
const wizyty516 = (dane) => (dane.wizyty || []).filter((w) => w.plan === '5-16');
const cosZrobiono = (w) => w.zr > 0 || !!(w.rozgrzewka && w.rozgrzewka.zrobioneMin);

/** Pozycja w kolejce A → B → C sesji rdzenia, która przypada na dany dzień, licząc wizyty planu 5–16 sprzed tego dnia.
 *  `od` to data startu tygodnia 5: wizyty sprzed niej (np. z wcześniejszej próby planu) się nie liczą, więc plan
 *  włączony z nową datą zaczyna od sesji A. */
export function kolejkaRdzenia(dane, dzien, od = null) {
  let ost = null;
  for (const w of wizyty516(dane)) if (w.dzien < dzien && (!od || w.dzien >= od) && przesuwaKolejke(w) && (!ost || w.dzien > ost.dzien)) ost = w;
  return ost ? (ost.kolejka + 1) % RDZEN.length : 0;
}
/** Czy danego dnia zrobiono sesję rdzenia (w całości albo co najmniej w połowie serii). */
export function rdzenWDniu(dane, dzien) { return wizyty516(dane).some((w) => w.dzien === dzien && przesuwaKolejke(w)); }
function zrobionaSesja(dane, dzien, sesja) {
  return wizyty516(dane).some((w) => w.dzien === dzien && w.sesja === idSesji516(sesja) && w.stan !== 'w-toku' && cosZrobiono(w));
}

/** Sesja, która przypada na dzień z trybu tygodnia i kolejki rdzenia.
 *  typ: 'rdzen' (A, B, C), 'dodatek' (D), 'lekka' (L1–L4), 'brak' (dzień bez sesji).
 *  Z harmonogramu między sesjami rdzenia jest co najmniej dzień przerwy albo lekka wizyta. Gdy wczoraj była sesja
 *  rdzenia, dzień rdzenia staje się dniem wczorajszego, niezrobionego dodatku, a gdy takiego nie było, dniem bez sesji
 *  (`zamiastRdzenia`). `planowany` to litera sesji z samego trybu, bez tych poprawek.
 *  To jest plan z harmonogramu: sesję rdzenia właściciel może wybrać każdego dnia, także dzień po poprzedniej
 *  (jego decyzja z 24.12.2026, pozycja „ciężka” w logika/sesja.js). */
export function sesjaDnia516(p516, u, dane, dzien) {
  const planowany = zTrybu(p516, u, dzien);
  const wynik = (typ, sesjaId, kolejka, zamiastRdzenia) => ({ typ, sesjaId, kolejka, zamiastRdzenia, planowany });
  if (!planowany) return wynik('brak', null, null, false);
  if (!RDZEN.includes(planowany)) return wynik(p516.sessions[planowany].rodzaj, planowany, null, false);
  const wczoraj = dodajDni(dzien, -1);
  if (!rdzenWDniu(dane, wczoraj)) { const k = kolejkaRdzenia(dane, dzien, u.plan516Start); return wynik('rdzen', RDZEN[k], k, false); }
  const zWczoraj = wczoraj >= u.plan516Start ? zTrybu(p516, u, wczoraj) : null;
  if (zWczoraj && !RDZEN.includes(zWczoraj) && !zrobionaSesja(dane, wczoraj, zWczoraj)) return wynik(p516.sessions[zWczoraj].rodzaj, zWczoraj, null, true);
  return wynik('brak', null, null, true);
}

/** Czy sesja rdzenia z danego dnia została zrobiona dzień później, w dniu, na który tryb nie przewiduje żadnej sesji.
 *  Taki dzień nie jest opuszczony: plan pozwala przesuwać dni sesji. Gdy następny dzień ma własną sesję (dodatek albo
 *  wizytę lekką), przesunięcie ją zabiera, więc dzień zostaje opuszczony. */
export function rdzenDzienPozniej(p516, u, dane, dzien) {
  const jutro = dodajDni(dzien, 1);
  return RDZEN.includes(zTrybu(p516, u, dzien)) && !zTrybu(p516, u, jutro) && rdzenWDniu(dane, jutro);
}

// ---------- pozycje sesji ----------
/** Do których modułów planu 1–4 należy partia (reszta aplikacji rozpoznaje brzuch po module M6). */
const MODUL = { 'klatka': 'M1', 'plecy': 'M2', 'tył barków': 'M3', 'bok barków': 'M4', 'przód barków': 'M4', 'biceps': 'M5', 'triceps': 'M5',
  'brzuch': 'M6', 'brzuch – stabilizacja': 'M6', 'nogi przód': 'M7', 'nogi tył': 'M7' };
/** Partie, przed których pierwszym ćwiczeniem idzie seria rozgrzewkowa (jak w planie 1–4: klatka, plecy, nogi). */
const Z_ROZGRZEWKA = { 'klatka': 'klatka', 'plecy': 'plecy', 'nogi przód': 'nogi', 'nogi tył': 'nogi' };

/** Warianty slotu do wyboru w danym miejscu, w kolejności preferencji. Na siłowni po wariantach siłownianych idą domowe
 *  (reguła równoważności: wolno wziąć wariant domowy pojedynczego slotu, gdy sprzęt jest zajęty); w domu tylko domowe. */
export function wariantySlotu(p516, slot, miejsce) {
  // Ćwiczeń wykluczonych przez właściciela (np. z asystą) nie ma na liście, więc nie są też domyślne ani zapamiętane.
  const s = p516.slots[slot], z = (lista, m) => lista.filter((w) => !wykluczone(w.id)).map((w) => ({ ...w, miejsce: m }));
  if (miejsce === 'dom') return z(s.dom, 'dom');
  // Wariant, który slot wymienia i na siłowni, i w domu (np. deska bokiem), pokazuje się raz, jako siłowniany.
  const silownia = z(s.silownia, 'silownia'), sa = new Set(silownia.map((w) => w.id + ':' + w.wariant));
  return [...silownia, ...z(s.dom, 'dom').filter((w) => !sa.has(w.id + ':' + w.wariant))];
}
/** Wariant dla slotu w sesji: zapamiętany wybór właściciela, potem wariant wskazany w uwadze sesji, potem pierwszy z listy. */
function wariantSlotu(p516, sesja, slot, miejsce, pamiec) {
  const lista = wariantySlotu(p516, slot, miejsce), po = (k) => lista.find((w) => w.id + ':' + w.wariant === k) || null;
  const wSesji = p516.domyslne[sesja] && p516.domyslne[sesja][slot] ? p516.domyslne[sesja][slot][miejsce] : null;
  return (pamiec && pamiec[slot] && po(pamiec[slot])) || (wSesji && po(wSesji)) || lista[0];
}

/** Pozycje sesji w kształcie, którego używa reszta aplikacji (jak w planie 1–4), z dodatkowymi polami planu 5–16:
 *  slot, kategoria, partia, miejsce, uwaga, superseria.
 *  `kiedy` to wynik tydzien516 (blok i tydzień bloku), `pamiec` to zapamiętane warianty: { [slot]: 'Txx:wariant' }. */
export function pozycje516(p516, plan, sesja, kiedy, miejsce, pamiec = {}) {
  const kat = p516.categories[String(kiedy.blok)], t = kiedy.tb - 1, byly = new Set();
  const lista = p516.sessions[sesja].pozycje.map((p, i) => {
    const slot = p516.slots[p.slot], k = kat[p.kategoria], w = wariantSlotu(p516, sesja, p.slot, miejsce, pamiec), klucz = w.id + ':' + w.wariant;
    let powt = k.powt || null, czas = null, naStrone = NA_STRONE.has(klucz);
    if (k.wg) {
      // Stabilizacja: zakres zależy od ćwiczenia. Dla ćwiczenia, którego tabela kategorii nie wymienia, zostaje zakres
      // z wersji domowych (spacer z kettlebellem) albo z jego wiersza w planie 1–4 (dead bug).
      const wg = k.wg[w.id] || opcjaDomowa(plan, w.id, w.wariant) || wierszPlanu(plan, w.id, 'codzienny') || {};
      powt = wg.powt || null; czas = wg.czasSek || null; naStrone = naStrone || !!wg.naStrone;
    // Zakres domowy (do 30) ma sesja robiona w domu oraz wariant domowy bez dokładanego ciężaru wzięty na siłowni:
    // pompek ani odwrotnych spięć nie da się „dociążyć”, więc zakres siłowniany byłby dla nich nie do utrzymania.
    } else if (miejsce === 'dom' || (w.miejsce === 'dom' && bezObciazenia(w.id, w.wariant))) powt = [Math.max(DOM_POWT[0], powt[0]), DOM_POWT[1]];
    // Ćwiczenie, któremu dokument wersji domowych podaje własny zakres (podciąganie 3–10, negatywy 3–5 opuszczeń),
    // bierze go także tutaj: ogólny zakres domowy 8–30 jest dla niego nie do zrobienia. Negatywy nie mają RIR, tylko
    // warunek końca serii.
    // Dotyczy też wariantu domowego wziętego na siłowni: zakres należy do ćwiczenia, a nie do miejsca.
    const wlasna = (miejsce === 'dom' || w.miejsce === 'dom') && !k.wg ? opcjaDomowa(plan, w.id, w.wariant) : null, zWlasnym = wlasna && wlasna.wlasnyZakres ? wlasna : null;
    if (zWlasnym) { powt = zWlasnym.powt || null; czas = zWlasnym.czasSek || null; }
    const bezObc = bezObciazenia(w.id, w.wariant), rir = k.rir && !czas && !(zWlasnym && zWlasnym.koniec) ? k.rir[t] : null;
    // W domu ćwiczenia, w których upadek grozi utratą techniki albo kontroli ciężaru, nigdy nie idą do upadku
    // (lista z dokumentu wersji domowych): znika dopisek o ostatniej serii bliżej upadku.
    const bezUpadku = miejsce === 'dom' && !!plan.dom && plan.dom.bezUpadku.includes(w.id);
    const ostatnia = k.ostatniaSeria && rir != null && !bezUpadku ? k.ostatniaSeria[t] : null;
    const partia = Z_ROZGRZEWKA[slot.partia] || null, pierwsza = i === 0 || (partia && !byly.has(partia));
    if (partia) byly.add(partia);
    return {
      id: w.id, wariant: w.wariant, modul: MODUL[slot.partia], serie: k.serie[t], powt, czas, rir,
      rirTxt: rir == null ? null : String(rir) + (ostatnia ? ', w ostatniej serii ' + ostatnia : ''),
      // Blok 3, tydzień 3: w ostatniej serii plan dopuszcza zejście do RIR 0–1 (pod warunkiem z reguły „Upadek mięśniowy”).
      ostatniaSeria: ostatnia || null, bezUpadku, tempo: zWlasnym ? zWlasnym.tempo || null : null, koniec: zWlasnym ? zWlasnym.koniec || null : null,
      przerwa: k.przerwaSek[1], naStrone, bezObc, opcja: false, rozgrzewkowa: !!pierwsza && !bezObc, plan: null,
      slot: p.slot, kategoria: p.kategoria, partia: slot.partia, miejsce, uwaga: [p.uwaga, w.uwaga].filter(Boolean).join('; '),
      // Uwaga sesji dotyczy doboru wariantu („inny wariant niż w A”), uwaga wariantu samego ćwiczenia („łokieć do biodra”).
      uwagaSesji: p.uwaga || null, uwagaWariantu: w.uwaga || null,
    };
  });
  // Superseria (sesja C): po serii pierwszego ćwiczenia pary idzie seria drugiego, z przerwami z planu.
  const ss = p516.superseria;
  if (ss && ss.sesja === sesja) {
    const a = lista.findIndex((c) => c.slot === ss.sloty[0]), b = lista.findIndex((c) => c.slot === ss.sloty[1]);
    if (a >= 0 && b >= 0) {
      lista[a].superseria = { z: b, pierwsza: true, przerwa: ss.przerwySek[0] };
      lista[b].superseria = { z: a, pierwsza: false, przerwa: ss.przerwySek[1] };
    }
  }
  return lista;
}

/** Pozycja po zamianie wariantu w slocie (gdy sprzęt jest zajęty albo właściciel woli inny wariant).
 *  Nowe ćwiczenie bierze własny zakres, stronność, uwagę i zapas z planu tego tygodnia (ćwiczenie na czas i negatywy
 *  go nie mają, ćwiczenie „bez upadku” nie ma dopisku o ostatniej serii), a liczbę serii zostawia z bieżącej wizyty.
 *  `opcje.tryb` to tryb wizyty: po korekcie z oceny porannej („mniej”) zapas jest o 1 większy i znika dopisek
 *  o ostatniej serii, w wersji skróconej znika sam dopisek; tak samo jak w `mniejSerii` i `wersjaSkrocona`.
 *  Zwraca null, gdy wariant nie należy do slotu w tym miejscu albo jest już wybrany. */
export function pozycjaWariantu(p516, plan, sesja, kiedy, miejsce, obecna, klucz, opcje = {}) {
  if (!obecna || !obecna.slot || obecna.id + ':' + obecna.wariant === klucz) return null;
  if (!wariantySlotu(p516, obecna.slot, miejsce).some((w) => w.id + ':' + w.wariant === klucz)) return null;
  const nowa = pozycje516(p516, plan, sesja, kiedy, miejsce, { [obecna.slot]: klucz }).find((c) => c.slot === obecna.slot);
  if (!nowa) return null;
  const lzej = opcje.tryb === 'mniej', rir = nowa.rir == null ? null : nowa.rir + (lzej ? 1 : 0), ostatnia = lzej || opcje.tryb === 'skrot' ? null : nowa.ostatniaSeria;
  return { ...nowa, serie: obecna.serie, rir, rirTxt: rir == null ? null : String(rir) + (ostatnia ? ', w ostatniej serii ' + ostatnia : ''), ostatniaSeria: ostatnia || null };
}

/** Superseria: dokąd przejść po zapisaniu serii pozycji `idx` i ile trwa przerwa przed serią drugiego ćwiczenia pary.
 *  `zrobione(i)` podaje liczbę zapisanych serii pozycji `i` (razem z tą zapisaną przed chwilą).
 *  Zwraca { idx, przerwa } albo null: pozycja nie ma pary, para ma już komplet serii albo superserię wyłączono na tę wizytę
 *  (po „Zrób później”, żeby aplikacja nie odsyłała do zajętego sprzętu). */
export function superseriaPoSerii(pozycje, idx, zrobione, wylaczona = false) {
  const c = pozycje[idx], ss = c ? c.superseria : null;
  if (!ss || wylaczona) return null;
  const para = pozycje[ss.z];
  return para && zrobione(ss.z) < para.serie ? { idx: ss.z, przerwa: ss.przerwa } : null;
}

/** Nazwa sesji z identyfikatora w zapisie wizyty albo serii: „516_A” (plan 5–16) albo „CODZ_A” (plan 1–4). Nieznany: null. */
export function nazwaSesji(plan, p516, id) {
  const lit = sesja516ZId(id);
  if (lit) return p516 && p516.sessions[lit] ? p516.sessions[lit].nazwa : null;
  const s = plan.sesje.find((x) => x.id === id);
  return s ? s.nazwa : null;
}

/** Najbliższy dzień po podanym, na który tryb tygodnia przewiduje sesję rdzenia (do tekstu „wraca do kolejki na czwartek”). */
export function nastepnyDzienRdzenia(p516, u, dzien) {
  for (let k = 1; k <= 7; k++) { const d = dodajDni(dzien, k); if (RDZEN.includes(zTrybu(p516, u, d))) return d; }
  return null;
}

/** Serie robocze na partię w tygodniu planu (5–16) dla trybu: to samo, co dokument podaje w tabelach objętości. */
export function objetoscTygodnia(p516, tryb, tydzien) {
  const n = tydzien - 5, kat = p516.categories[String(blokTygodnia(tydzien))], t = n % 4, suma = {};
  for (const sesja of Object.values(p516.modes[tryb].dni)) {
    if (!sesja) continue;
    for (const p of p516.sessions[sesja].pozycje) { const partia = p516.slots[p.slot].partia; suma[partia] = (suma[partia] || 0) + kat[p.kategoria].serie[t]; }
  }
  return suma;
}
