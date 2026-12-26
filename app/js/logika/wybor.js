// Wybór planu na dziś: gdzie (siłownia albo dom) i co (plan z harmonogramu, następna ciężka sesja z kolejki, wersja
// skrócona, walking pad zamiast Dom D, a w planie 5–16 dzień bez sesji po sesji zrobionej dzień wcześniej). Czyste funkcje.
//
// Lista powstaje wyłącznie z tego, co definiują plany: aplikacja nie układa własnych wizyt. Wybór dotyczy jednego dnia.
// Plan z harmonogramu, wersja skrócona i dzień bez sesji nie obchodzą reguły oceny porannej: gdy reguła skraca dzień,
// na liście zostaje to, co z niej wynika. Wyjątkiem jest ciężka sesja wybrana ręcznie (decyzja właściciela
// z 24.12.2026): jest do wyboru każdego dnia i zawsze w całości.

import { poniedzialek, dodajDni } from './czas.js';
import { miejsceZ } from './historia.js';
import { planWizyty } from './sesja.js';
import { cosZrobiono } from './regularnosc.js';

/** Ile dni w tygodniu można wziąć wersję skróconą na żądanie (rezerwa; plan etapu 2, zaakceptowany 17.12.2026). */
export const LIMIT_SKROTU = 2;
export const MIEJSCA = ['silownia', 'dom'];

/** Rezerwa wersji skróconej na żądanie w tygodniu (poniedziałek–niedziela), w którym leży `dzien`: ile dni już zużyto.
 *  Liczą się dni sprzed `dzien`, w których taką wizytę zaczęto i coś w niej zrobiono. Wersja skrócona z reguły oceny
 *  porannej rezerwy nie zużywa. */
export function rezerwaSkrotu(dane, dzien) {
  const od = poniedzialek(dzien), dni = new Set();
  for (const w of dane.wizyty || []) if (w.naZadanie === true && w.dzien >= od && w.dzien < dzien && cosZrobiono(w)) dni.add(w.dzien);
  return { limit: LIMIT_SKROTU, uzyte: dni.size };
}

/** Co plan dnia zmienia poza samą listą ćwiczeń: kolejka sesji, zaliczenie dnia, rezerwa, jutrzejszy dzień. Jedno, dwa
 *  zdania albo pusty napis. Najpierw patrzy na to, czym dzień faktycznie jest (wersja skrócona, sama bieżnia), a dopiero
 *  potem na miejsce: gdy reguła oceny porannej skróciła dzień, wizyta w domu nie jest już „sesją z kolejki”.
 *  `jutro` to nazwa tego, co po dzisiejszej ciężkiej sesji z wyboru wypadnie jutro z harmonogramu zamiast ciężkiej sesji
 *  (albo null, gdy jutro nic się nie zmienia); liczy ją `opcjeDnia`. */
export function skutekPlanu(p, rezerwa, jutro = null) {
  const zdania = [], zKolejki = p.kolejka != null ? (p.zamiast || p.nazwa) : null;
  if (p.reczna && p.bezKorekty) zdania.push('Sesja jest w całości: ocena poranna jej nie zmienia');
  if (p.tryb === 'skrot') {
    // Do kolejki wraca tylko sesja, która z niej pochodzi (A, B, w planie 5–16 także C); wizyty lekkiej i dodatku się nie nadrabia.
    zdania.push(zKolejki ? zKolejki + ' wraca do kolejki, dzień zaliczony' : 'Dzień zaliczony');
    if (p.naZadanie) zdania.push('Rezerwa: wykorzystane ' + rezerwa.uzyte + ' z ' + rezerwa.limit + ' w tym tygodniu, dzisiejszy dzień będzie kolejnym');
  } else if (p.tryb === 'bieznia') {
    if (zKolejki) zdania.push(zKolejki + ' wraca do kolejki');
  } else if (p.pominieta) {
    // Dzień bez sesji wybrany zamiast wizyty lekkiej, która przeszła z wczoraj: plan nie każe jej nadrabiać.
    zdania.push(p.pominieta + ' przepada: plan nie każe jej nadrabiać', 'Dzień nie będzie oznaczony jako opuszczony');
  } else if (p.tryb === 'pelna' || p.tryb === 'mniej') {
    if (p.awaryjna) {
      // „Dom D” jako krótka sesja awaryjna: dzień jest zaliczony, ale ciężka sesja z kolejki nie jest zrobiona.
      zdania.push('Krótka sesja na dzień bez czasu: dzień zaliczony', p.zamiast + ' zostaje następna w kolejce, a ' + p.nazwa + ' nie liczy się do poziomu planu ani do ciężkich sesji tygodnia');
    } else if (p.generacja === '1-4' && p.miejsce === 'dom' && p.kolejka != null) {
      zdania.push('To ta sama sesja w wersji domowej: ta sama liczba serii i przerwy, ćwiczenia i zakresy z planu domowego');
    } else if (p.generacja === '5-16') {
      if (p.miejsce === 'dom') zdania.push('To ta sama sesja z wariantami domowymi: te same serie i RIR, powtórzenia do 30');
    }
    if (p.reczna && jutro) zdania.push('Jutro będzie ' + jutro + ' zamiast ciężkiej sesji; ciężką możesz wtedy znów wybrać sam');
  }
  return zdania.length ? zdania.join('. ') + '.' : '';
}

/** Jak nazwać plan dnia w środku zdania: „Wizyta L2”, „Sesja D”, „walking pad”, „dzień bez sesji”, „dzień wolny”,
 *  a gdy reguła oceny porannej go skraca (okno po objawach): „wersja skrócona”, „sama bieżnia”. */
function wZdaniu(p) {
  if (p.tryb === 'wolne') return 'dzień wolny';
  if (p.tryb === 'skrot') return 'wersja skrócona';
  if (p.tryb === 'bieznia') return p.rozgrzewka && p.rozgrzewka.co === 'Walking pad' ? 'sam walking pad' : 'sama bieżnia';
  if (p.opcjonalna) return 'dzień bez sesji';
  return /^(Sesja|Wizyta|Dom) /.test(p.nazwa) ? p.nazwa : p.nazwa.charAt(0).toLowerCase() + p.nazwa.slice(1);
}

/** Co można dziś wybrać.
 *  `opcje`: { p516, pamiec, pamiecDom, wybor } jak w planWizyty; `wybor` to zapis właściciela na ten dzień (albo brak).
 *  Wynik:
 *    co        lista planów na dziś: [{ id: 'plan' | 'ciezka' | 'domd' | 'skrot' | 'chod' | 'wolne', dostepna, powod }]; pozycja niedostępna ma powód;
 *    miejsca   miejsca, między którymi dziś jest jakikolwiek wybór (w dniu wolnym z planu ma je tylko ciężka sesja);
 *    miejscaDla(co)  miejsca dla jednej pozycji listy (walking pad jest tylko w domu, sesję można zrobić tu i tu);
 *    wybrane   { co, gdzie }: zapis właściciela sprowadzony do tego, co dziś jest dostępne (domyślnie plan z harmonogramu
 *              w miejscu z ustawień);
 *    domyslne  miejsce planu z harmonogramu, gdy właściciel niczego nie wybrał ('silownia', 'dom' albo null w dniu wolnym);
 *    zmieniony czy wybrane różni się od planu z harmonogramu w miejscu domyślnym (do napisu „plan zmieniony na dziś”);
 *    rezerwa   { limit, uzyte } wersji skróconej na żądanie;
 *    plan(co, gdzie)  plan dnia dla pary z listy (ten sam kształt co planWizyty);
 *    skutek(co, gdzie)  co ta para zmienia poza listą ćwiczeń (zdania z `skutekPlanu`, razem z jutrzejszym dniem). */
export function opcjeDnia(plan, u, dane, dzien, opcje = {}) {
  const gotowe = new Map();
  const zrob = (co, gdzie) => {
    const k = co + '|' + gdzie;
    if (!gotowe.has(k)) gotowe.set(k, planWizyty(plan, u, dane, dzien, { p516: opcje.p516, pamiec: opcje.pamiec, pamiecDom: opcje.pamiecDom, wybor: { co, gdzie } }));
    return gotowe.get(k);
  };
  const zPlanu = zrob('plan', 'silownia'), rezerwa = rezerwaSkrotu(dane, dzien);
  // Co po dzisiejszej ciężkiej sesji z wyboru wypadnie jutro z harmonogramu zamiast ciężkiej sesji. Liczy to ten sam
  // silnik, który jutro ułoży dzień: plan jutra bez dzisiejszej sesji i z nią (udawany zapis wizyty) porównane nazwą.
  const jutroPo = (p) => {
    if (!p.reczna || p.kolejka == null) return null;
    const jutro = dodajDni(dzien, 1), o = { p516: opcje.p516, pamiec: opcje.pamiec, pamiecDom: opcje.pamiecDom };
    const dzisiejsza = { id: '~dzis', dzien, plan: p.generacja, sesja: p.sesjaId, kolejka: p.kolejka, stan: 'pelna', zr: 1, ws: 1 };
    const bez = planWizyty(plan, u, dane, jutro, o), po = planWizyty(plan, u, { ...dane, wizyty: [...dane.wizyty, dzisiejsza] }, jutro, o);
    return bez.kolejka != null && po.kolejka == null ? wZdaniu(po) : null;
  };
  const skutek = (co, gdzie) => { const p = zrob(co, gdzie); return skutekPlanu(p, rezerwa, jutroPo(p)); };
  // Następna ciężka sesja z kolejki, w całości (decyzja właściciela z 24.12.2026): jest na liście każdego dnia, w którym
  // plan z harmonogramu sam nie jest pełną ciężką sesją, także w dniu wolnym i przy korekcie z oceny porannej.
  const ciezka = zrob('ciezka', 'silownia').reczna === true;
  // Zabezpieczenie: dzień wolny bez kolejki ciężkich sesji (dziś nie występuje, bo każdy wariant planu ma kolejkę).
  if (zPlanu.tryb === 'wolne' && !ciezka) return { co: [], miejsca: [], miejscaDla: () => [], wybrane: { co: 'plan', gdzie: null }, domyslne: null, zmieniony: false, rezerwa, plan: zrob, skutek };

  // Reguła oceny porannej już skróciła dzień: nie ma czego skracać na żądanie.
  const regulaSkraca = zPlanu.zReguly && (zPlanu.tryb === 'skrot' || zPlanu.tryb === 'bieznia');
  const zCwiczeniami = zPlanu.typ === 'ciezka' || zPlanu.typ === 'lekka' || zPlanu.typ === 'dom';
  const co = [{ id: 'plan', dostepna: true, powod: null }];
  if (ciezka) co.push({ id: 'ciezka', dostepna: true, powod: null });
  // „Dom D” jako krótka sesja awaryjna (dokument wersji domowych, decyzja 4): w dniu ciężkim planu 1–4, zawsze w domu.
  // Gdy reguła oceny porannej już skróciła dzień, nie ma czego zastępować krótszą sesją.
  if (!regulaSkraca && zrob('domd', 'dom').awaryjna === true) co.push({ id: 'domd', dostepna: true, powod: null });
  if (zCwiczeniami && !regulaSkraca) {
    const jest = rezerwa.uzyte < rezerwa.limit;
    co.push({ id: 'skrot', dostepna: jest, powod: jest ? null : 'Rezerwa wersji skróconej na ten tydzień jest wykorzystana (' + rezerwa.uzyte + ' z ' + rezerwa.limit + ').' });
  }
  // Wtorek planu podstawowego od poziomu 3: plan podaje „walking pad lub Dom D”, domyślnie Dom D.
  if (zPlanu.generacja === '1-4' && zPlanu.typ === 'dom' && !regulaSkraca) co.push({ id: 'chod', dostepna: true, powod: null });
  // Plan 5–16: po sesji rdzenia zrobionej dzień wcześniej dzisiaj wypada wczorajsza wizyta lekka albo dodatek.
  // Właściciel może ją zamienić na dzień bez sesji (jego decyzja z 23.12.2026: domyślnie wizyta, ręcznie dzień wolny).
  if (!regulaSkraca && zPlanu.generacja === '5-16' && zPlanu.zamiastRdzenia && zPlanu.sesja516) co.push({ id: 'wolne', dostepna: true, powod: null });

  const miejscaDla = (id) => MIEJSCA.filter((m) => MIEJSCA.some((gdzie) => zrob(id, gdzie).miejsce === m));
  const dostepne = co.filter((x) => x.dostepna).map((x) => x.id);
  const miejsca = MIEJSCA.filter((m) => dostepne.some((id) => miejscaDla(id).includes(m)));
  const zapis = opcje.wybor || {}, wybraneCo = dostepne.includes(zapis.co) ? zapis.co : 'plan', tu = miejscaDla(wybraneCo);
  // Miejsce bez wyboru na dziś pochodzi z ustawień („Gdzie trenujesz”), o ile pozycja je ma: walking pad jest tylko w domu.
  const zUstawien = miejsceZ(u), wMiejscu = (lista) => (lista.includes(zUstawien) ? zUstawien : (lista[0] || null));
  // Dzień wolny z planu nie ma miejsca (null); miejsce ma wtedy dopiero ciężka sesja z wyboru.
  const wybrane = { co: wybraneCo, gdzie: tu.includes(zapis.gdzie) ? zapis.gdzie : wMiejscu(tu) };
  const domyslne = wMiejscu(miejscaDla('plan'));
  return { co, miejsca, miejscaDla, wybrane, domyslne, zmieniony: wybrane.co !== 'plan' || wybrane.gdzie !== domyslne, rezerwa, plan: zrob, skutek };
}
