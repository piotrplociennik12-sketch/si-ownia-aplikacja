// Wizyta na dany dzień: pozycje z liczbą serii, zakresem, RIR i przerwą dla poziomu planu, po korektach z oceny porannej.
// Czyste funkcje. Liczby pochodzą wprost z plan.json; ten plik niczego do planu nie dodaje.

import { BEZ_OBCIAZENIA, MODULY_Z_ROZGRZEWKA } from './nazwy.js';
import { dzienWPlanie } from './harmonogram.js';
import { korektaDnia } from './korekty.js';

/** Czas wersji skróconej i samej bieżni przy korekcie (plan: „Bieżnia 15–20 min i 1 seria ćwiczenia nr 1”). */
export const BIEZNIA_SKROCONA = [15, 20];
/** Przyjęty czas pracy w jednej serii, używany tylko do szacowania długości wizyty po zdjęciu serii. */
const SEK_NA_SERIE = 45;

export function sesjaPoId(plan, id) { return plan.sesje.find((s) => s.id === id) || null; }

/** Jedna pozycja planu przeliczona na poziom (1–4).
 *  Serie: tablica na poziomy albo zakres (Dom D: poziomy 1–2 dolna liczba, 3–4 górna).
 *  RIR: tablica na poziomy, zakres „od–do” (poziomy 1–2 i 3–4), stały przedział (wizyty lekkie) albo brak (ćwiczenia na czas). */
export function pozycja(p, poziom, wariantPlanu) {
  const t = poziom - 1, pozniej = poziom >= 3 ? 1 : 0;
  const zakresSerii = wariantPlanu === 'codzienny' && p.serieZakresCodzienny ? p.serieZakresCodzienny : p.serieZakres;
  const serie = p.serie ? p.serie[t] : zakresSerii[pozniej];
  let rir = null, rirTxt = null;
  if (p.rir) rir = p.rir[t];
  else if (p.rirOdDo) rir = p.rirOdDo[pozniej];
  else if (p.rirZakres) { rir = p.rirZakres[0]; rirTxt = p.rirZakres[0] + '–' + p.rirZakres[1]; }
  if (rir != null && rirTxt == null) rirTxt = String(rir);
  return {
    id: p.cwiczenie, wariant: p.wariant, modul: p.modul, serie,
    powt: p.powt || null, czas: p.czasSek || null, rir, rirTxt,
    przerwa: p.przerwaSek[1], naStrone: !!p.naStrone, bezObc: BEZ_OBCIAZENIA.has(p.cwiczenie), opcja: !!p.opcja,
    rozgrzewkowa: false, plan: null,
  };
}

/** Pozycje sesji dla poziomu. W Dom D w wariancie codziennym brzuch idzie pierwszy (uwaga z planu). */
export function pozycjeSesji(plan, sesja, poziom, wariantPlanu) {
  let lista = (sesja.pozycje || []).map((p) => pozycja(p, poziom, wariantPlanu));
  if (sesja.id === 'DOM_D' && wariantPlanu === 'codzienny') lista = [...lista.filter((c) => c.modul === 'M6'), ...lista.filter((c) => c.modul !== 'M6')];
  return oznaczRozgrzewkowe(lista);
}
/** Seria rozgrzewkowa (nieliczona, ok. połowa ciężaru) idzie przed pierwszym ćwiczeniem sesji oraz przed pierwszym
 *  ćwiczeniem klatki, pleców i nóg. Ćwiczeń bez ciężaru nie dotyczy. */
export function oznaczRozgrzewkowe(lista) {
  const byly = new Set();
  return lista.map((c, i) => {
    const partia = c.modul === 'M2' || c.modul === 'M3' ? 'plecy' : c.modul;
    const pierwsza = i === 0 || (MODULY_Z_ROZGRZEWKA.has(c.modul) && !byly.has(partia));
    byly.add(partia);
    return { ...c, rozgrzewkowa: pierwsza && !c.bezObc };
  });
}
export function sumaSerii(lista) { return lista.reduce((a, c) => a + c.serie, 0); }

/** Korekta „baza + 2”: o jedną serię mniej w każdym ćwiczeniu (nie mniej niż jedna) i RIR o 1 wyżej. */
export function mniejSerii(lista) {
  return lista.map((c) => ({ ...c, serie: Math.max(1, c.serie - 1), rir: c.rir == null ? null : c.rir + 1, rirTxt: c.rir == null ? null : String(c.rir + 1) }));
}
/** Wersja skrócona: jedna seria pierwszego ćwiczenia brzucha z dzisiejszej wizyty (gdy brzucha nie ma, pierwszego ćwiczenia). */
export function wersjaSkrocona(lista) {
  const c = lista.find((x) => x.modul === 'M6') || lista[0];
  return c ? [{ ...c, serie: 1, rozgrzewkowa: false }] : [];
}

/** Szacunek czasu wizyty w minutach. Dopóki nie ma trzech własnych pełnych wizyt tego rodzaju, jest to środek przedziału
 *  z planu, pomniejszony o zdjęte serie; potem średnia z własnych wizyt, zaokrąglona do 5 minut. */
export function czasWizyty(sesja, pw, dane) {
  if (pw.tryb === 'skrot') return 25;
  if (pw.tryb === 'bieznia') return 20;
  const srodek = sesja && sesja.czasMin ? (sesja.czasMin[0] + sesja.czasMin[1]) / 2 : 60;
  if (pw.tryb === 'mniej') {
    let sek = 0;
    pw.pelne.forEach((c, i) => { sek += (c.serie - pw.pozycje[i].serie) * (c.przerwa + SEK_NA_SERIE); });
    return Math.round((srodek - sek / 60) / 5) * 5;
  }
  const wlasne = ((dane && dane.wizyty) || []).filter((w) => sesja && w.sesja === sesja.id && w.stan === 'pelna' && w.tryb === 'pelna' && w.start && w.koniec)
    .map((w) => (w.koniec - w.start) / 60000).filter((m) => m >= 10 && m <= 240);
  if (wlasne.length >= 3) return Math.round(wlasne.reduce((a, b) => a + b, 0) / wlasne.length / 5) * 5;
  return Math.round(srodek);
}

/** Plan wizyty na dzień, po korektach.
 *  tryb: 'pelna', 'mniej' (o serię mniej), 'skrot' (bieżnia 15–20 min i 1 seria), 'bieznia' (sama bieżnia albo walking pad
 *        15–20 min, z możliwością odpoczynku), 'chod' (walking pad według planu), 'wolne'.
 *  opcje.naZadanie: właściciel sam wybrał wersję skróconą na dziś. */
export function planWizyty(plan, ustawienia, dane, dzien, opcje = {}) {
  const d = dzienWPlanie(plan, ustawienia, dane, dzien), kor = korektaDnia(plan, dane, dzien), wariant = ustawienia.wariant;
  const sesja = d.sesjaId ? sesjaPoId(plan, d.sesjaId) : null;
  const wynik = {
    ...d, nazwa: sesja ? sesja.nazwa : 'Dzień wolny', korekta: kor, tryb: 'pelna', zReguly: false, naZadanie: false,
    rozgrzewka: sesja && sesja.rozgrzewka ? { co: sesja.rozgrzewka.co, minuty: sesja.rozgrzewka.minuty, predkosc: sesja.rozgrzewka.predkoscKmh } : null,
    schlodzenie: sesja && sesja.schlodzenie ? sesja.schlodzenie : null,
    pozycje: [], pelne: [], odpoczynekDozwolony: false, opcjonalna: d.typ === 'chod-lub-wolne', czasMin: 0,
  };
  if (d.typ === 'wolne' || !sesja) return { ...wynik, tryb: 'wolne' };

  if (d.typ === 'chod' || d.typ === 'chod-lub-wolne') {
    wynik.tryb = 'chod';
    wynik.rozgrzewka = { co: 'Walking pad', minuty: sesja.czasMin, predkosc: sesja.predkoscKmh };
    if (kor.rodzaj === 'skrot') { wynik.tryb = 'bieznia'; wynik.zReguly = true; wynik.odpoczynekDozwolony = true; wynik.rozgrzewka = { ...wynik.rozgrzewka, minuty: BIEZNIA_SKROCONA }; }
    return { ...wynik, czasMin: wynik.tryb === 'bieznia' ? 20 : Math.round((sesja.czasMin[0] + sesja.czasMin[1]) / 2) };
  }

  const pelne = pozycjeSesji(plan, sesja, d.poziom, wariant);
  wynik.pelne = pelne; wynik.pozycje = pelne;
  const skrot = () => { wynik.tryb = 'skrot'; wynik.pozycje = wersjaSkrocona(pelne); wynik.rozgrzewka = { ...wynik.rozgrzewka, minuty: BIEZNIA_SKROCONA }; };
  const samaBieznia = (co) => {
    wynik.tryb = 'bieznia'; wynik.pozycje = []; wynik.odpoczynekDozwolony = true;
    const pad = sesjaPoId(plan, 'WALKING_PAD');
    // Walking pad ma w planie własną prędkość (4–5,5 km/h); prędkość bieżni z rozgrzewki ciężkiej sesji go nie dotyczy.
    if (co === 'Walking pad') wynik.rozgrzewka = { co, minuty: BIEZNIA_SKROCONA, predkosc: pad && pad.predkoscKmh ? pad.predkoscKmh : [4, 5.5] };
    else wynik.rozgrzewka = { ...(wynik.rozgrzewka || { predkosc: [5, 6] }), co: wynik.rozgrzewka ? wynik.rozgrzewka.co : 'Bieżnia', minuty: BIEZNIA_SKROCONA };
  };

  if (d.typ === 'lekka') {
    // Wizyta lekka: baza + 2 albo okno po fladze dają wersję skróconą; baza + 3 albo objawy dają samą bieżnię albo odpoczynek.
    if (kor.rodzaj === 'skrot') { samaBieznia(); wynik.zReguly = true; }
    else if (kor.rodzaj === 'mniej' || kor.poFladze) { skrot(); wynik.zReguly = true; }
    else if (opcje.naZadanie) { skrot(); wynik.naZadanie = true; }
  } else {
    // Ciężka sesja (A, B albo Dom D).
    if (kor.rodzaj === 'skrot') {
      wynik.zReguly = true;
      if (wariant === 'podstawowy') samaBieznia('Walking pad');   // plan podstawowy: 15–20 min walking padu albo odpoczynek
      else skrot();                                                // plan codzienny: zamiana na wersję skróconą
    } else if (opcje.naZadanie) { skrot(); wynik.naZadanie = true; }
    else if (kor.rodzaj === 'mniej') { wynik.tryb = 'mniej'; wynik.pozycje = mniejSerii(pelne); wynik.zReguly = true; }
  }
  wynik.czasMin = czasWizyty(sesja, wynik, dane);
  return wynik;
}
