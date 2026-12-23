// Wybór planu na dziś: gdzie (siłownia albo dom) i co (plan z harmonogramu, wersja skrócona, walking pad zamiast Dom D,
// a w planie 5–16 sesja rdzenia przesunięta na dziś albo dzień bez sesji po sesji zrobionej dzień wcześniej). Czyste funkcje.
//
// Lista powstaje wyłącznie z tego, co definiują plany: aplikacja nie układa własnych wizyt. Wybór dotyczy jednego dnia
// i nie obchodzi reguły oceny porannej: gdy reguła skraca dzień, na liście zostaje to, co z niej wynika.

import { poniedzialek } from './czas.js';
import { planWizyty } from './sesja.js';
import { aktywny516, rdzenMozliwy } from './plan516.js';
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

/** Co plan dnia zmienia poza samą listą ćwiczeń: kolejka sesji, zaliczenie dnia, rezerwa. Jedno, dwa zdania albo pusty
 *  napis. Najpierw patrzy na to, czym dzień faktycznie jest (wersja skrócona, sama bieżnia), a dopiero potem na miejsce:
 *  gdy reguła oceny porannej skróciła dzień, wizyta w domu nie jest już „sesją z kolejki”. */
export function skutekPlanu(p, rezerwa) {
  const zdania = [], zKolejki = p.kolejka != null ? (p.zamiast || p.nazwa) : null;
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
    if (p.generacja === '1-4' && p.miejsce === 'dom' && p.zamiast) {
      zdania.push(p.kolejka != null ? p.nazwa + ' liczy się jak sesja z kolejki: następna ciężka sesja będzie kolejną w kolejności' : 'Dzień zaliczony jako wizyta w domu');
    } else if (p.generacja === '5-16') {
      if (p.przesuniety) zdania.push('Jutro nie wypadnie druga sesja rdzenia pod rząd');
      if (p.miejsce === 'dom') zdania.push('To ta sama sesja z wariantami domowymi: te same serie i RIR, powtórzenia do 30');
    }
  }
  return zdania.length ? zdania.join('. ') + '.' : '';
}

/** Co można dziś wybrać.
 *  `opcje`: { p516, pamiec, wybor } jak w planWizyty; `wybor` to zapis właściciela na ten dzień (albo brak).
 *  Wynik:
 *    co        lista planów na dziś: [{ id: 'plan' | 'skrot' | 'chod' | 'rdzen' | 'wolne', dostepna, powod }]; pozycja niedostępna ma powód;
 *    miejsca   miejsca, między którymi dziś jest jakikolwiek wybór (pusta lista w dniu wolnym);
 *    miejscaDla(co)  miejsca dla jednej pozycji listy (walking pad jest tylko w domu, sesję można zrobić tu i tu);
 *    wybrane   { co, gdzie }: zapis właściciela sprowadzony do tego, co dziś jest dostępne (domyślnie plan z harmonogramu);
 *    zmieniony czy wybrane różni się od planu z harmonogramu (do napisu „plan zmieniony na dziś”);
 *    rezerwa   { limit, uzyte } wersji skróconej na żądanie;
 *    plan(co, gdzie)  plan dnia dla pary z listy (ten sam kształt co planWizyty). */
export function opcjeDnia(plan, u, dane, dzien, opcje = {}) {
  const gotowe = new Map();
  const zrob = (co, gdzie) => {
    const k = co + '|' + gdzie;
    if (!gotowe.has(k)) gotowe.set(k, planWizyty(plan, u, dane, dzien, { p516: opcje.p516, pamiec: opcje.pamiec, wybor: { co, gdzie } }));
    return gotowe.get(k);
  };
  const zPlanu = zrob('plan', 'silownia'), rezerwa = rezerwaSkrotu(dane, dzien);
  if (zPlanu.tryb === 'wolne') return { co: [], miejsca: [], miejscaDla: () => [], wybrane: { co: 'plan', gdzie: null }, zmieniony: false, rezerwa, plan: zrob };

  // Reguła oceny porannej już skróciła dzień: nie ma czego skracać na żądanie ani sensu dokładać sesji.
  const regulaSkraca = zPlanu.zReguly && (zPlanu.tryb === 'skrot' || zPlanu.tryb === 'bieznia');
  const zCwiczeniami = zPlanu.typ === 'ciezka' || zPlanu.typ === 'lekka' || zPlanu.typ === 'dom';
  const co = [{ id: 'plan', dostepna: true, powod: null }];
  if (zCwiczeniami && !regulaSkraca) {
    const jest = rezerwa.uzyte < rezerwa.limit;
    co.push({ id: 'skrot', dostepna: jest, powod: jest ? null : 'Rezerwa wersji skróconej na ten tydzień jest wykorzystana (' + rezerwa.uzyte + ' z ' + rezerwa.limit + ').' });
  }
  // Wtorek planu podstawowego od poziomu 3: plan podaje „walking pad lub Dom D”, domyślnie Dom D.
  if (zPlanu.generacja === '1-4' && zPlanu.typ === 'dom' && !regulaSkraca) co.push({ id: 'chod', dostepna: true, powod: null });
  // Plan 5–16: sesję rdzenia z kolejki można zrobić w dniu, na który nie wypada, jeśli wczoraj jej nie było.
  if (!regulaSkraca && opcje.p516 && aktywny516(u, dzien) && rdzenMozliwy(opcje.p516, u, dane, dzien)) co.push({ id: 'rdzen', dostepna: true, powod: null });
  // Plan 5–16: po sesji rdzenia zrobionej dzień wcześniej dzisiaj wypada wczorajsza wizyta lekka albo dodatek.
  // Właściciel może ją zamienić na dzień bez sesji (jego decyzja z 23.12.2026: domyślnie wizyta, ręcznie dzień wolny).
  if (!regulaSkraca && zPlanu.generacja === '5-16' && zPlanu.zamiastRdzenia && zPlanu.sesja516) co.push({ id: 'wolne', dostepna: true, powod: null });

  const miejscaDla = (id) => MIEJSCA.filter((m) => MIEJSCA.some((gdzie) => zrob(id, gdzie).miejsce === m));
  const dostepne = co.filter((x) => x.dostepna).map((x) => x.id);
  const miejsca = MIEJSCA.filter((m) => dostepne.some((id) => miejscaDla(id).includes(m)));
  const zapis = opcje.wybor || {}, wybraneCo = dostepne.includes(zapis.co) ? zapis.co : 'plan', tu = miejscaDla(wybraneCo);
  const wybrane = { co: wybraneCo, gdzie: tu.includes(zapis.gdzie) ? zapis.gdzie : tu[0] };
  return { co, miejsca, miejscaDla, wybrane, zmieniony: wybrane.co !== 'plan' || wybrane.gdzie !== miejscaDla('plan')[0], rezerwa, plan: zrob };
}
