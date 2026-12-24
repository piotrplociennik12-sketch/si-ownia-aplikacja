// Check-in tygodnia: otwarcie arkusza, zapis, usunięcie i tekst do skopiowania. Reguły (który tydzień, które pomiary,
// liczby tygodnia) są w logika/checkin.js; ten plik tylko je woła i zapisuje rekord w magazynie `checkiny`.

import { stan, zmiana, toast, teraz, otworzArkusz, zamknijArkusz } from './stan.js';
import { dane, zapisz, usun } from './baza/magazyn.js';
import * as W from './wizyta.js';
import { stanCheckinu, liczbyTygodnia, pomiaryTygodnia, czytajPomiar, tekstCheckinu, checkinTygodnia, pomiarZ, POLA_POMIAROW, UWAGI_MAKS } from './logika/checkin.js';
import { przegladOkresu, przegladWypada, tekstPrzegladu, tydzienOdniesienia } from './logika/przeglad.js';
import { tydzienPlanu } from './logika/czas.js';

const opcje = () => ({ p516: stan.plan516 });

/** Stan check-inu na dziś: który tydzień jest w oknie, czy czeka, czy jest zapisany. */
export function stanDzis() { return stanCheckinu(W.ustawieniaPlanu(), dane, W.dzis(), W.pierwszyDzien()); }
/** Czy check-in czeka (kropka przy karcie Postęp, linia po wizycie, odnośnik w porannej ocenie). */
export function czeka() { return stanDzis().doZrobienia; }
/** Liczby tygodnia liczone z danych: średnia masy, wizyty, najwyższa ocena, spięcia brzucha. */
export function liczby(tydzien) { return liczbyTygodnia(stan.plan, W.ustawieniaPlanu(), dane, tydzien, W.dzis(), W.pierwszyDzien(), opcje()); }
/** Które pomiary wypadają w tym tygodniu. */
export function pomiary(tydzien) { return pomiaryTygodnia(W.ustawieniaPlanu(), dane, tydzien); }
export function zapisany(tydzien) { return checkinTygodnia(dane, tydzien); }

/** Otwiera arkusz check-inu dla tygodnia (poniedziałek „RRRR-MM-DD”). Drobny stan arkusza zaczyna się od zapisu. */
export function otworz(tydzien) {
  const c = zapisany(tydzien);
  stan.ui = { ...stan.ui, ci: { tydzien, zdjecia: !!(c && c.zdjecia), obwody: false, bledy: {}, usun: false } };
  otworzArkusz({ typ: 'checkin', tydzien });
}
/** Zmienia drobny stan arkusza (przełącznik zdjęć, pokazane pola obwodów, pytanie o usunięcie). */
export function ustawArkusz(pola) { stan.ui = { ...stan.ui, ci: { ...(stan.ui.ci || {}), ...pola } }; zmiana(); }

/** Zapisuje check-in. `pola`: teksty z pól arkusza ({ talia, ramie, klatka, uwagi }) i przełącznik zdjęć. Pole, którego
 *  w arkuszu nie było (undefined), zostaje takie, jak w zapisie. Zły wpis niczego nie zapisuje: komunikat trafia przy pole. */
export function zapiszCheckin(tydzien, pola) {
  const stary = zapisany(tydzien), bledy = {}, rekord = { tydzien };
  for (const pole of POLA_POMIAROW) {
    if (pola[pole] === undefined) { rekord[pole] = pomiarZ(stary, pole); continue; }
    const w = czytajPomiar(pola[pole], pole);
    if (w.ok) rekord[pole] = w.wartosc; else bledy[pole] = w.blad;
  }
  if (Object.keys(bledy).length) { ustawArkusz({ bledy }); return false; }
  zapisz('checkiny', { ...rekord, uwagi: String(pola.uwagi ?? '').trim().slice(0, UWAGI_MAKS), zdjecia: pola.zdjecia === true, zapisano: teraz() });
  zamknijArkusz();
  toast('Check-in zapisany');
  return true;
}
export function usunCheckin(tydzien) {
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
  const domyslnie = przegladDzis() || (tydzienPlanu(tydzienOdniesienia(W.dzis()), W.ustawieniaPlanu().dataStartu) >= 4 ? 4 : 2);
  otworzArkusz({ typ: 'przeglad', ile: ile || domyslnie });
}
export function kopiujPrzeglad(ile) {
  const p = przeglad(ile);
  return p.brak ? Promise.resolve() : skopiuj(tekstPrzegladu(p), { udalo: 'Przegląd skopiowany', tytul: 'Przegląd do skopiowania' });
}
