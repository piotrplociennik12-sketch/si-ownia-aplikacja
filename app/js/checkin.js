// Check-in tygodnia: otwarcie arkusza, zapis, usunięcie i tekst do skopiowania. Reguły (który tydzień, które pomiary,
// liczby tygodnia) są w logika/checkin.js; ten plik tylko je woła i zapisuje rekord w magazynie `checkiny`.

import { stan, zmiana, toast, teraz, otworzArkusz, zamknijArkusz } from './stan.js';
import { dane, zapisz, usun } from './baza/magazyn.js';
import * as W from './wizyta.js';
import { stanCheckinu, liczbyTygodnia, pomiaryTygodnia, czytajPomiar, tekstCheckinu, checkinTygodnia, pomiarZ, numerTygodnia, POLA_POMIAROW, UWAGI_MAKS } from './logika/checkin.js';
import { zapiszBlad } from './platforma/bledy.js';
import { przegladOkresu, przegladWypada, tekstPrzegladu } from './logika/przeglad.js';

const opcje = () => ({ p516: stan.plan516 });

const BRAK = { tydzien: null, numer: null, doZrobienia: false, zalegly: false, zapisany: false };
let bladZgloszony = false;
/** Stan check-inu na dziś: który tydzień jest w oknie, czy czeka, czy jest zapisany.
 *  Czyta go dolny pasek na każdym ekranie, także na ekranie Dziś, więc błąd w regułach check-inu nie może ich odciąć:
 *  wtedy przypomnienia po prostu nie ma, a błąd trafia raz do dziennika w Ustawieniach. */
export function stanDzis() {
  try { return stanCheckinu(W.ustawieniaPlanu(), dane, W.dzis(), W.pierwszyDzien(), opcje()); }
  catch (e) {
    if (!bladZgloszony) { bladZgloszony = true; zapiszBlad('check-in', e); }
    return BRAK;
  }
}
/** Numer tygodnia do tytułów, taki sam jak na ekranie Dziś. */
export function numer(tydzien) { return numerTygodnia(W.ustawieniaPlanu(), tydzien, opcje()); }
/** Czy check-in czeka (kropka przy karcie Postęp, linia po wizycie, odnośnik w porannej ocenie). */
export function czeka() { return stanDzis().doZrobienia; }
/** Liczby tygodnia liczone z danych: średnia masy, wizyty, najwyższa ocena, spięcia brzucha. */
export function liczby(tydzien) { return liczbyTygodnia(stan.plan, W.ustawieniaPlanu(), dane, tydzien, W.dzis(), W.pierwszyDzien(), opcje()); }
/** Które pomiary wypadają w tym tygodniu. */
export function pomiary(tydzien) { return pomiaryTygodnia(W.ustawieniaPlanu(), dane, tydzien); }
export function zapisany(tydzien) { return checkinTygodnia(dane, tydzien); }

// ---------- szkic: niezapisane wpisy z arkusza ----------
// Arkusz ma pięć pól, a zamyka go dotknięcie tła, gest cofania albo przeładowanie aplikacji po powrocie z galerii zdjęć.
// Dlatego każda zmiana w arkuszu trafia do pamięci przeglądarki (jeden szkic, dla jednego tygodnia) i wraca przy
// następnym otwarciu. Szkic nie jest częścią danych aplikacji: nie trafia do kopii i znika po zapisie albo usunięciu.
const SZKIC = 'silownia-szkic-checkin';
export function szkic(tydzien) {
  try { const s = JSON.parse(localStorage.getItem(SZKIC) || 'null'); return s && typeof s === 'object' && s.tydzien === tydzien ? s : null; }
  catch (e) { return null; }
}
export function zapiszSzkic(tydzien, pola) {
  try { localStorage.setItem(SZKIC, JSON.stringify({ tydzien, ...pola })); } catch (e) { /* bez pamięci przeglądarki szkicu po prostu nie ma */ }
}
function usunSzkic() { try { localStorage.removeItem(SZKIC); } catch (e) { /* jak wyżej */ } }
/** Odrzuca szkic: arkusz wraca do tego, co zapisane. */
export function odrzucSzkic(tydzien) {
  usunSzkic();
  const c = zapisany(tydzien), ui = stan.ui.ci || {};
  ustawArkusz({ zdjecia: !!(c && c.zdjecia), bledy: {}, zeSzkicu: false, wersja: (ui.wersja || 0) + 1 });
}

/** Otwiera arkusz check-inu dla tygodnia (poniedziałek „RRRR-MM-DD”). Drobny stan arkusza zaczyna się od szkicu, jeśli
 *  jest, a inaczej od zapisu. */
export function otworz(tydzien) {
  const c = zapisany(tydzien), sz = szkic(tydzien);
  stan.ui = { ...stan.ui, ci: { tydzien, zdjecia: sz ? sz.zdjecia === true : !!(c && c.zdjecia), obwody: false, bledy: {}, usun: false, zeSzkicu: !!sz, wersja: 0 } };
  otworzArkusz({ typ: 'checkin', tydzien });
}
/** Zmienia drobny stan arkusza (przełącznik zdjęć, pokazane pola obwodów, pytanie o usunięcie). */
export function ustawArkusz(pola) { stan.ui = { ...stan.ui, ci: { ...(stan.ui.ci || {}), ...pola } }; zmiana(); }

/** Zapisuje check-in. `pola`: teksty z pól arkusza ({ talia, ramie, klatka, uwagi }) i przełącznik zdjęć. Pole, którego
 *  w arkuszu nie było (undefined), zostaje takie, jak w zapisie. Zły wpis niczego nie zapisuje: komunikat trafia przy pole.
 *  Z `kopiuj` zapisany check-in od razu trafia do schowka (check-in zrobiony po czasie też ma się dać wkleić w rozmowę). */
export function zapiszCheckin(tydzien, pola, { kopiuj: zKopia = false } = {}) {
  const stary = zapisany(tydzien), bledy = {}, rekord = { tydzien };
  for (const pole of POLA_POMIAROW) {
    if (pola[pole] === undefined) { rekord[pole] = pomiarZ(stary, pole); continue; }
    const w = czytajPomiar(pola[pole], pole);
    if (w.ok) rekord[pole] = w.wartosc; else bledy[pole] = w.blad;
  }
  if (Object.keys(bledy).length) { ustawArkusz({ bledy }); return false; }
  zapisz('checkiny', { ...rekord, uwagi: String(pola.uwagi ?? '').trim().slice(0, UWAGI_MAKS), zdjecia: pola.zdjecia === true, zapisano: teraz() });
  usunSzkic();
  zamknijArkusz();
  if (zKopia) skopiuj(tekst(tydzien), { udalo: 'Check-in zapisany i skopiowany', tytul: 'Check-in zapisany. Tekst do skopiowania' });
  else toast('Check-in zapisany');
  return true;
}
export function usunCheckin(tydzien) {
  usunSzkic();
  usun('checkiny', tydzien);
  zamknijArkusz();
  toast('Check-in usunięty');
}

/** Tekst check-inu we wzorze z planu, do wklejenia w rozmowę. */
export function tekst(tydzien) { return tekstCheckinu(liczby(tydzien), zapisany(tydzien)); }

/** Kopiuje tekst do schowka. Gdy telefon na to nie pozwala, otwiera arkusz z tekstem do zaznaczenia ręcznie. */
export async function skopiuj(tresc, { udalo = 'Skopiowano', tytul = 'Tekst do skopiowania' } = {}) {
  try {
    await navigator.clipboard.writeText(tresc);
    toast(udalo);
  } catch (e) {
    otworzArkusz({ typ: 'tekst', tytul, tekst: tresc });
  }
}
export function kopiuj(tydzien) { return skopiuj(tekst(tydzien), { udalo: 'Check-in skopiowany', tytul: 'Check-in do skopiowania' }); }

// ---------- przegląd po 2 i 4 tygodniach ----------
/** Przegląd ostatnich `ile` tygodni planu (2 albo 4) albo { brak } (za wcześnie, plan 5–16). */
export function przeglad(ile) { return przegladOkresu(stan.plan, W.ustawieniaPlanu(), dane, ile, W.dzis(), W.pierwszyDzien(), opcje()); }
/** 2 albo 4, gdy dzisiejszy check-in kończy tydzień 2 albo 4 planu na tygodnie 1–4; inaczej null. */
export function przegladDzis() { return przegladWypada(stan.plan, W.ustawieniaPlanu(), W.dzis(), opcje()); }
/** Czy przegląd da się już otworzyć (jest co najmniej jeden zakończony tydzień planu na tygodnie 1–4). */
export function przegladDostepny() { return !przeglad(2).brak; }
/** Otwiera arkusz przeglądu; bez podanej długości bierze tę, która wypada dziś, a poza tym 4 od końca tygodnia 4 i 2 wcześniej. */
export function otworzPrzeglad(ile = null) {
  const cztery = przeglad(4), domyslnie = przegladDzis() || (!cztery.brak && cztery.okres.numery.length >= 4 ? 4 : 2);
  otworzArkusz({ typ: 'przeglad', ile: ile || domyslnie });
}
export function kopiujPrzeglad(ile) {
  const p = przeglad(ile);
  return p.brak ? Promise.resolve() : skopiuj(tekstPrzegladu(p), { udalo: 'Przegląd skopiowany', tytul: 'Przegląd do skopiowania' });
}
