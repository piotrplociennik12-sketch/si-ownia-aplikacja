// Regularność: jaki stan ma dzień w siatce, a z tych stanów stos 12 tygodni, passa „nigdy dwa razy z rzędu”, przerwa
// przed dzisiejszym dniem (ekran powrotu), znacznik powrotu i tygodnie ukończone. Nic z tego nie jest zapisywane:
// wszystko liczy się z wizyt, więc poprawka reguły nie wymaga przerabiania danych na telefonie.
//
// Kody kratki (te same litery co klasy .cell.s-… w stylach):
//   F wizyta pełna (na siłowni albo w domu), P niepełna, S wersja skrócona, W walking pad i lekki zamiennik domowy,
//   Z odpoczynek z reguły,
//   M dzień opuszczony, R wolne z planu, U wolne zaplanowane przez właściciela (logika/wolne.js),
//   'pre' dzień sprzed pierwszego uruchomienia aplikacji, '' dzień przed nami.

import { typDnia, typDniaPoSesji, dzienWPlanie, przesuwaKolejke } from './harmonogram.js';
import { poniedzialek, dodajDni, roznicaDni, tydzienPlanu, poczatekTygodnia } from './czas.js';
import { aktywny516, sesjaDnia516, rdzenDzienPozniej, zTrybu, RDZEN } from './plan516.js';
import { ustawieniaDnia, miejsceZ } from './historia.js';

export const ZALICZONE = new Set(['F', 'P', 'S', 'W', 'Z']);
/** Kratki dni neutralnych: wolne z planu i wolne zaplanowane przez właściciela. Nie wchodzą do passy, przerwy, znacznika
 *  powrotu ani do dni planowych tygodnia. */
export const NEUTRALNE = new Set(['R', 'U']);
/** Czy właściciel zaznaczył ten dzień jako planowany dzień wolny (ustawienie dniWolne). */
export function dzienWolny(ustawienia, dzien) { return Array.isArray(ustawienia.dniWolne) && ustawienia.dniWolne.includes(dzien); }

/** Czy w czasie wizyty cokolwiek zrobiono: choć jedna seria albo potwierdzona bieżnia czy walking pad. */
export function cosZrobiono(w) { return w.zr > 0 || !!(w.rozgrzewka && w.rozgrzewka.zrobioneMin); }

/** Kod kratki dla wizyty. Wizyta w toku i wizyta, w której nic nie zrobiono, nie dają kratki. */
export function kodWizyty(w) {
  if (!w || w.stan === 'w-toku') return null;
  // Wpis wsteczny (dzień uzupełniony przez właściciela, bez serii) niesie swój stan wprost.
  if (w.wsteczny) return STAN_WSTECZNY[w.stan] || null;
  if (w.stan === 'odpoczynek') return 'Z';
  if (!cosZrobiono(w)) return null;
  if (w.stan === 'niepelna') return 'P';
  if (w.stan === 'skrocona') return 'S';
  // Własny stan mają walking pad i lekki zamiennik domowy „walking pad i dead bug”. Sesja z ćwiczeniami zrobiona w domu
  // (Dom D, sesja planu 5–16 z wariantami domowymi) liczy się jak wizyta (decyzja właściciela z 26.12.2026).
  if (w.rodzaj === 'chod' || SESJE_WALKING_PADU.has(w.sesja)) return 'W';
  return 'F';
}
/** Sesje, których kratka to „walking pad”: sam walking pad i lekki zamiennik domowy z planu 1–4. */
const SESJE_WALKING_PADU = new Set(['WALKING_PAD', 'DOM_L']);
/** Stany wpisu wstecznego i ich kratki: pełna wizyta, wersja skrócona, walking pad (`chod`), dzień opuszczony.
 *  `dom` to starszy wpis „W domu” (sprzed 26.12.2026: trening w domu albo walking pad, bez rozróżnienia). Aplikacja już go
 *  nie tworzy, ale czyta go po staremu: kratka walking padu, a w dniu ciężkim liczy się do ciężkich sesji tygodnia, żeby
 *  zmiana nazwy niczego właścicielowi nie odebrała. Nowy wpis „Walking pad” ciężką sesją nie jest. */
export const STAN_WSTECZNY = { pelna: 'F', skrocona: 'S', chod: 'W', dom: 'W', opuszczona: 'M' };
const WAGA = { F: 5, W: 4, S: 3, P: 2, Z: 1, M: 0 };
/** Wizyta, która daje dniowi kratkę (gdy danego dnia jest kilka zapisów, wygrywa pełniejszy). */
export function wizytaDniaDoSiatki(dane, dzien) {
  let naj = null, kod = null;
  for (const w of dane.wizyty) {
    if (w.dzien !== dzien) continue;
    const k = kodWizyty(w);
    if (k && (!kod || WAGA[k] > WAGA[kod])) { naj = w; kod = k; }
  }
  return naj ? { wizyta: naj, kod } : null;
}
/** Stan dnia w siatce. `dzis` to bieżący dzień planu, `pierwszyDzien` to dzień pierwszego uruchomienia aplikacji,
 *  `opcje.p516` to dane planu 5–16 (bez nich każdy dzień liczy się z planu 1–4). */
export function kodDnia(plan, ustawieniaDzis, dane, dzien, dzis, pierwszyDzien, opcje = {}) {
  const z = wizytaDniaDoSiatki(dane, dzien);
  if (z && z.kod !== 'M') return z.kod;
  const kod = kodBezZapisu(plan, ustawieniaDzis, dane, dzien, dzis, pierwszyDzien, opcje);
  // Wpis wsteczny „nie było” w dniu, który właściciel zaplanował jako wolny, mówi to samo co zaznaczenie: dzień zostaje
  // wolny i nie jest przerwą. W każdym innym dniu taki wpis znaczy dzień opuszczony.
  return z && kod !== 'U' ? 'M' : kod;
}
/** Stan dnia z samego planu i zaznaczeń właściciela, bez zapisanych wizyt (te same kody co `kodDnia`). */
export function kodBezZapisu(plan, ustawieniaDzis, dane, dzien, dzis, pierwszyDzien, opcje = {}) {
  if (pierwszyDzien && dzien < pierwszyDzien) return 'pre';
  // Dzień czyta się ustawieniami, które wtedy obowiązywały: zmiana wariantu albo planu 5–16 nie przepisuje siatki wstecz.
  const ustawienia = ustawieniaDnia(ustawieniaDzis, dzien);
  // Planowany dzień wolny liczy się tylko tam, gdzie plan przewiduje wizytę, i jest widoczny także z wyprzedzeniem.
  // Dnia już opuszczonego nie zakryje: zaznaczyć można tylko dziś i dni przyszłe (logika/wolne.js).
  const wolny = dzienWolny(ustawieniaDzis, dzien);
  if (opcje.p516 && aktywny516(ustawienia, dzien)) {
    // Plan 5–16: dzień bez sesji ma opcjonalny walking pad (jak niedziela planu podstawowego). Dzień sesji rdzenia jest
    // dniem przerwy, gdy rdzeń zrobiono dzień wcześniej, i nie jest opuszczony, gdy zrobiono go dzień później w dniu bez sesji.
    const bez = bezSesji516(opcje.p516, ustawienia, dane, dzien);
    if (dzien >= dzis) return wolny && !bez ? 'U' : '';
    if (bez || rdzenDzienPozniej(opcje.p516, ustawienia, dane, dzien)) return 'R';
    return wolny ? 'U' : 'M';
  }
  // Dzień ciężkiej sesji zrobionej dzień wcześniej bierze z harmonogramu to, co wypadało wczoraj (także dzień wolny).
  const typ = typDniaPoSesji(plan, ustawienia.wariant, dane, dzien).typ;
  if (typ === 'wolne') return 'R';
  if (dzien >= dzis) return wolny && typ !== 'chod-lub-wolne' ? 'U' : '';
  if (typ === 'chod-lub-wolne') return 'R';
  return wolny ? 'U' : 'M';
}
/** Dzień planu 5–16 bez sesji: z trybu tygodnia, po sesji rdzenia zrobionej dzień wcześniej (gdy nie było czego przejąć
 *  z poprzedniego dnia) albo z wyboru właściciela. Wybór (ustawienia.dniBezSesji) liczy się tylko w dniu, na który po
 *  wcześniejszej sesji rdzenia przeszła wczorajsza wizyta lekka albo dodatek; inaczej wpis niczego nie zmienia. */
function bezSesji516(p516, ustawienia, dane, dzien) {
  const s = sesjaDnia516(p516, ustawienia, dane, dzien);
  return s.typ === 'brak' || (s.zamiastRdzenia && (ustawienia.dniBezSesji || []).includes(dzien));
}
/** Czy plan przewiduje na ten dzień wizytę (sesję, wizytę lekką albo walking pad). Dzień wolny i dzień „do wyboru”
 *  (niedziela planu podstawowego, dzień bez sesji w planie 5–16) nie są planowe: liczą się dopiero, gdy coś w nich zrobiono. */
export function dzienPlanowy(plan, ustawieniaDzis, dane, dzien, opcje = {}) {
  const ustawienia = ustawieniaDnia(ustawieniaDzis, dzien);
  if (opcje.p516 && aktywny516(ustawienia, dzien)) return !bezSesji516(opcje.p516, ustawienia, dane, dzien);
  const typ = typDniaPoSesji(plan, ustawienia.wariant, dane, dzien).typ;
  return typ !== 'wolne' && typ !== 'chod-lub-wolne';
}
/** Licznik „ten tydzień”: ile dni zaliczono i na ile dni plan przewiduje wizytę. Do planowych dochodzi dzień „do wyboru”,
 *  w którym coś zrobiono, a odpada dzień, który po przesunięciu sesji stał się wolny (kratka „wolne z planu”).
 *  Karta Regularność podaje tu cały tydzień planu, także dni sprzed pierwszego uruchomienia aplikacji ('pre'), bo da się
 *  je uzupełnić. Check-in i przegląd takich nieuzupełnionych dni nie liczą: odfiltrowują je, zanim zawołają tę funkcję. */
export function licznikTygodnia(tydz) {
  return { zaliczone: tydz.filter((x) => ZALICZONE.has(x.kod)).length, planowe: tydz.filter((x) => ZALICZONE.has(x.kod) || (x.planowy && !NEUTRALNE.has(x.kod))).length };
}
/** Siedem dni tygodnia (poniedziałek–niedziela), w którym leży `dzis`: [{ dzien, kod, planowy }].
 *  Tydzień planu zaczyna się w poniedziałek, więc tydzień kalendarzowy i tydzień planu to te same dni. */
export function tydzienSiatki(plan, ustawienia, dane, dzis, pierwszyDzien, opcje = {}) {
  const pon = poniedzialek(dzis);
  return Array.from({ length: 7 }, (_, i) => {
    const d = dodajDni(pon, i);
    return { dzien: d, kod: kodDnia(plan, ustawienia, dane, d, dzis, pierwszyDzien, opcje), planowy: dzienPlanowy(plan, ustawienia, dane, d, opcje) };
  });
}

// ---------- krok B1: ciąg dni, passa, przerwa, stos, tygodnie ukończone ----------
export const TYGODNI_W_STOSIE = 12;
/** Cel procesowy właściciela (decyzja 8 z 15.12.2026): 10 z 12 tygodni ukończonych. */
export const CEL_TYGODNI = 10;

/** Dzień, od którego aplikacja ocenia dni: zapisany przy pierwszym uruchomieniu, a w starszych bazach dzień pierwszej
 *  wizyty z kratką albo dziś. Dni wcześniejsze są „sprzed aplikacji”, nie opuszczone. */
export function pierwszyDzienZ(dane, ustawiony, dzis) {
  if (ustawiony) return ustawiony;
  let naj = null;
  for (const w of dane.wizyty) if (kodWizyty(w) && (!naj || w.dzien < naj)) naj = w.dzien;
  return naj || dzis;
}

/** Dni z kratką, po kolei, od poniedziałku wiersza rozruchu do dziś: [{ dzien, kod }]. Nie ma w nim dni sprzed aplikacji,
 *  dni przed nami ani dzisiejszego dnia, dopóki nie ma w nim wizyty (dzisiejszy dzień nie jest opuszczony). */
export function ciagDni(plan, ustawienia, dane, dzis, pierwszyDzien, opcje = {}) {
  const wynik = [];
  for (let d = poczatekTygodnia(0, ustawienia.dataStartu); d <= dzis; d = dodajDni(d, 1)) {
    const kod = kodDnia(plan, ustawienia, dane, d, dzis, pierwszyDzien, opcje);
    if (kod && kod !== 'pre') wynik.push({ dzien: d, kod });
  }
  return wynik;
}

/** Passa „nigdy dwa razy z rzędu” (decyzja 14B): liczba zaliczonych dni liczona od końca. Dzień wolny z planu jest
 *  neutralny, pojedynczy dzień opuszczony nie przerywa, dwa opuszczone z rzędu kończą liczenie. */
export function passa(ciag) {
  const d = ciag.filter((x) => !NEUTRALNE.has(x.kod));
  let n = 0;
  for (let i = d.length - 1; i >= 0; i--) {
    if (d[i].kod !== 'M') n++;
    else if (i > 0 && d[i - 1].kod === 'M') break;
  }
  return n;
}

/** Dni zaliczone, które kończą przerwę: przed nimi (z pominięciem dni wolnych z planu) był dzień opuszczony, a jeszcze
 *  wcześniej jakiś dzień zaliczony. Pierwsza kratka w siatce nie jest powrotem, nawet po pustych dniach od instalacji. */
export function dniPowrotu(ciag) {
  const wynik = new Set();
  let poOpuszczonym = false, bylZaliczony = false;
  for (const x of ciag) {
    if (x.kod === 'M') poOpuszczonym = true;
    else if (!NEUTRALNE.has(x.kod)) { if (poOpuszczonym && bylZaliczony) wynik.add(x.dzien); poOpuszczonym = false; bylZaliczony = true; }
  }
  return wynik;
}

/** Co wypadło w opuszczonym dniu: { co } z nazwą „Sesja A”, „wizyta L1”, „walking pad”. Liczone z planu i kolejki
 *  z tamtego dnia. Gdy miejscem treningu był wtedy dom (plan 1–4), `co` to zamiennik domowy, który aplikacja proponowała
 *  („Dom D”, „walking pad i dead bug”), a `zamiast` to sesja z harmonogramu: po niej ekran powrotu poznaje, która sesja
 *  z kolejki dziś wraca. W planie 5–16 sesja nazywa się w domu tak samo jak na siłowni. */
function coWypadlo(plan, ustawieniaDzis, dane, dzien, opcje) {
  const ustawienia = ustawieniaDnia(ustawieniaDzis, dzien);
  const zwykla = (n) => (/^(Sesja|Dom) /.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1));
  let nazwa = null, domowa = null;
  if (opcje.p516 && aktywny516(ustawienia, dzien)) {
    const s = sesjaDnia516(opcje.p516, ustawienia, dane, dzien);
    nazwa = s.sesjaId ? opcje.p516.sessions[s.sesjaId].nazwa : 'Walking pad';
  } else {
    const d = dzienWPlanie(plan, ustawienia, dane, dzien), ses = d.sesjaId ? plan.sesje.find((x) => x.id === d.sesjaId) : null;
    nazwa = ses ? ses.nazwa : null;
    const zamiennik = ses && miejsceZ(ustawienia) === 'dom' ? (d.typ === 'ciezka' ? 'DOM_D' : d.typ === 'lekka' ? 'DOM_L' : null) : null;
    if (zamiennik) domowa = plan.sesje.find((x) => x.id === zamiennik).nazwa;
  }
  if (!nazwa) return { co: 'wizyta' };
  return domowa ? { co: zwykla(domowa), zamiast: zwykla(nazwa) } : { co: zwykla(nazwa) };
}

/** Opuszczone dni bezpośrednio przed podanym dniem, od najstarszego: [{ dzien, co, zamiast? }]. Dni wolne z planu są pomijane.
 *  Dla dzisiejszego dnia to przerwa, po której aplikacja pokazuje ekran powrotu (od dwóch dni); dla dnia z wizytą
 *  to przerwa, którą ta wizyta zakończyła. */
export function przerwaPrzed(plan, ustawienia, dane, dzien, dzis, pierwszyDzien, opcje = {}) {
  const c = ciagDni(plan, ustawienia, dane, dzis, pierwszyDzien, opcje).filter((x) => x.dzien < dzien && !NEUTRALNE.has(x.kod)), wynik = [];
  for (let i = c.length - 1; i >= 0 && c[i].kod === 'M'; i--) wynik.unshift({ dzien: c[i].dzien, ...coWypadlo(plan, ustawienia, dane, c[i].dzien, opcje) });
  return wynik;
}

/** Wpis przerwy z sesją z kolejki, która dziś wraca, albo null. Porównuje sesję z harmonogramu, a nie nazwę zamiennika:
 *  w domu każda ciężka sesja nazywa się „Dom D”, a wtorkowy Dom D planu podstawowego nie jest sesją z kolejki. */
export function wracaZ(przerwa, plan) {
  if (!plan || plan.kolejka == null) return null;
  return przerwa.find((x) => (x.zamiast || x.co) === (plan.zamiast || plan.nazwa)) || null;
}

/** Kratki dni, w których była wizyta: na siłowni albo w domu, także skrócona i niepełna. Odpoczynek z reguły nią nie jest. */
const WIZYTA = new Set(['F', 'P', 'S', 'W']);
/** Ile dni minęło od ostatniej wizyty sprzed podanego dnia (do zdania „ostatnia wizyta była N dni temu”) albo null.
 *  Liczy się dzień z wizytą, także uzupełniony wstecznie; odpoczynek z reguły i wpis „nie było” wizytą nie są. */
export function dniOdOstatniejWizyty(dane, dzis) {
  let ost = null;
  for (const w of dane.wizyty) if (w.dzien < dzis && WIZYTA.has(kodWizyty(w)) && (!ost || w.dzien > ost)) ost = w.dzien;
  return ost ? roznicaDni(ost, dzis) : null;
}

/** Stos 12 tygodni (decyzja 5D): wiersz rozruchu „0” i tygodnie 1–12 liczone kalendarzowo od daty startu planu.
 *  Po tygodniu 12 zaczyna się następny stos (13–24), już bez rozruchu.
 *  Wynik: { stos, wiersze: [{ tydzien, etykieta, biezacy, dni: [{ dzien, kod, dzis, powrot }] }] }. */
export function siatka(plan, ustawienia, dane, dzis, pierwszyDzien, opcje = {}) {
  const tydzien = tydzienPlanu(dzis, ustawienia.dataStartu), stos = Math.floor((Math.max(tydzien, 1) - 1) / TYGODNI_W_STOSIE);
  const numery = (stos === 0 ? [0] : []).concat(Array.from({ length: TYGODNI_W_STOSIE }, (_, i) => stos * TYGODNI_W_STOSIE + 1 + i));
  const powroty = dniPowrotu(ciagDni(plan, ustawienia, dane, dzis, pierwszyDzien, opcje));
  const wiersze = numery.map((t) => {
    const pon = poczatekTygodnia(t, ustawienia.dataStartu);
    return { tydzien: t, etykieta: String(t), biezacy: t === tydzien, dni: Array.from({ length: 7 }, (_, i) => {
      const d = dodajDni(pon, i);
      return { dzien: d, kod: kodDnia(plan, ustawienia, dane, d, dzis, pierwszyDzien, opcje), dzis: d === dzis, powrot: powroty.has(d) };
    }) };
  });
  return { stos, wiersze };
}

/** Czy wizyta jest ciężką sesją do progu tygodnia: sesja z kolejki zrobiona w całości albo co najmniej w połowie,
 *  a z wpisów wstecznych pełna wizyta (także w domu) w dniu, na który plan przewiduje ciężką sesję. */
export function ciezkaDoProgu(plan, ustawieniaDzis, w, opcje = {}) {
  if (w.wsteczny) {
    if (w.stan !== 'pelna' && w.stan !== 'dom') return false;
    const u = ustawieniaDnia(ustawieniaDzis, w.dzien);
    return opcje.p516 && aktywny516(u, w.dzien) ? RDZEN.includes(zTrybu(opcje.p516, u, w.dzien)) : typDnia(plan, u.wariant, w.dzien) === 'ciezka';
  }
  // Sesja z kolejki liczy się niezależnie od tego, którego planu była: próg dotyczy obecności, nie progresji.
  return przesuwaKolejke(w);
}
/** Tydzień ukończony (cel „10 z 12”): plan codzienny co najmniej 5 zaliczonych dni i 2 ciężkie sesje, plan podstawowy
 *  2 ciężkie sesje, plan 5–16 dwie sesje rdzenia („tydzień minimalny”). Rozruch się nie liczy. Tydzień liczy się od chwili
 *  spełnienia progu, także bieżący. */
export function tydzienUkonczony(plan, ustawienia, dane, tydzien, dzis, pierwszyDzien, opcje = {}) {
  if (tydzien < 1) return false;
  const od = poczatekTygodnia(tydzien, ustawienia.dataStartu), do_ = dodajDni(od, 6);
  // Próg bierze się z planu, który obowiązywał na koniec tego tygodnia (w bieżącym tygodniu: dziś).
  const u = ustawieniaDnia(ustawienia, do_ < dzis ? do_ : dzis);
  const nowy = !!opcje.p516 && aktywny516(u, od);
  const ciezkie = new Set(dane.wizyty.filter((w) => w.dzien >= od && w.dzien <= do_ && ciezkaDoProgu(plan, ustawienia, w, opcje)).map((w) => w.dzien)).size;
  if (ciezkie < 2) return false;
  if (nowy || u.wariant !== 'codzienny') return true;
  let zaliczone = 0;
  for (let i = 0; i < 7; i++) if (ZALICZONE.has(kodDnia(plan, ustawienia, dane, dodajDni(od, i), dzis, pierwszyDzien, opcje))) zaliczone++;
  return zaliczone >= 5;
}
/** Czy tydzień może jeszcze zostać ukończony: do tego, co już zaliczone, dochodzą dni, które są jeszcze przed nami i nie
 *  są zaplanowane jako wolne. Z `opcje.gdybyBezWolnych` zaplanowane dni wolne liczą się tak, jakby właściciel w nich
 *  trenował; różnica między oboma wynikami mówi, czy to dni wolne zamykają tydzień (logika/wolne.js).
 *  Liczy się to, na co aplikacja pozwala: ciężką sesję (w planie 5–16 sesję rdzenia) można wybrać w każdym dniu, jedną
 *  dziennie (decyzja właściciela z 24.12.2026). Rozruch nie wchodzi do celu, więc nie ma w nim czego stracić. */
export function tydzienOsiagalny(plan, ustawienia, dane, tydzien, dzis, pierwszyDzien, opcje = {}) {
  if (tydzien < 1) return true;
  const od = poczatekTygodnia(tydzien, ustawienia.dataStartu), do_ = dodajDni(od, 6);
  const u = ustawieniaDnia(ustawienia, do_ < dzis ? do_ : dzis);
  const nowy = !!opcje.p516 && aktywny516(u, od);
  const ciezkie = new Set(dane.wizyty.filter((w) => w.dzien >= od && w.dzien <= do_ && ciezkaDoProgu(plan, ustawienia, w, opcje)).map((w) => w.dzien)).size;
  let zaliczone = 0;
  const otwarte = [];
  for (let i = 0; i < 7; i++) {
    const d = dodajDni(od, i), kod = kodDnia(plan, ustawienia, dane, d, dzis, pierwszyDzien, opcje);
    if (ZALICZONE.has(kod)) zaliczone++;
    // Otwarty jest dzień przed nami bez zapisu, także dzień wolny z planu (kratka „R” od dziś w przód): ciężką sesję
    // da się w nim wybrać. Zaplanowany dzień wolny liczy się tylko w wariancie „gdyby bez wolnych”.
    else if (kod === 'U' ? !!opcje.gdybyBezWolnych : (kod === '' || (kod === 'R' && d >= dzis))) otwarte.push(d);
  }
  if (ciezkie + otwarte.length < 2) return false;
  if (nowy || u.wariant !== 'codzienny') return true;
  return zaliczone + otwarte.length >= 5;
}
/** Tygodnie ukończone w bieżącym stosie, do bieżącego tygodnia włącznie: { ukonczone, cel: 10, z: 12 }. */
export function ukonczoneTygodnie(plan, ustawienia, dane, dzis, pierwszyDzien, opcje = {}) {
  const tydzien = tydzienPlanu(dzis, ustawienia.dataStartu), stos = Math.floor((Math.max(tydzien, 1) - 1) / TYGODNI_W_STOSIE);
  let ukonczone = 0;
  for (let t = stos * TYGODNI_W_STOSIE + 1; t <= tydzien; t++) if (tydzienUkonczony(plan, ustawienia, dane, t, dzis, pierwszyDzien, opcje)) ukonczone++;
  return { ukonczone, cel: CEL_TYGODNI, z: TYGODNI_W_STOSIE };
}

/** Dni, które właściciel może uzupełnić wpisem wstecznym: przeszłe dni sprzed aplikacji i dni opuszczone, a także dni
 *  już uzupełnione (żeby wpis dało się zmienić albo usunąć). Od najnowszego, najwyżej 28:
 *  [{ dzien, kod, wsteczny, wolny }]. `wolny` znaczy zaplanowany dzień wolny: tam wpis „nie było” niczego nie wnosi. */
export function dniDoUzupelnienia(plan, ustawienia, dane, dzis, pierwszyDzien, opcje = {}) {
  const od = poczatekTygodnia(0, ustawienia.dataStartu), wynik = [];
  for (let d = dodajDni(dzis, -1); d >= od && wynik.length < 28; d = dodajDni(d, -1)) {
    const z = wizytaDniaDoSiatki(dane, d), wsteczny = !!(z && z.wizyta.wsteczny);
    if (z && !wsteczny) continue;                        // dzień ma zapis z aplikacji
    const kod = kodDnia(plan, ustawienia, dane, d, dzis, pierwszyDzien, opcje);
    const wolny = kodBezZapisu(plan, ustawienia, dane, d, dzis, pierwszyDzien, opcje) === 'U';
    // Dzień wolny, który minął, też da się uzupełnić: zaznaczenie nie może blokować prawdziwego zapisu.
    if (wsteczny || kod === 'pre' || kod === 'M' || kod === 'U') wynik.push({ dzien: d, kod, wsteczny, wolny });
  }
  return wynik;
}
