// Niedzielny check-in: do którego tygodnia należy, kiedy jest do zrobienia, które pomiary wypadają w danym tygodniu,
// jakie liczby aplikacja liczy sama i jak brzmi tekst do wklejenia w rozmowę. Czyste funkcje, niczego nie zapisują.
//
// Rekord w magazynie `checkiny`: { tydzien (poniedziałek tygodnia, „RRRR-MM-DD”), talia, ramie, klatka (centymetry albo
// null), uwagi, zdjecia (czy zdjęcia sylwetki zostały zrobione; same zdjęcia są w galerii telefonu), zapisano }.
// Kluczem jest data poniedziałku, a nie numer tygodnia planu: zmiana daty startu planu nie przestawia zapisanych check-inów.
// Średnia masy, wizyty, najwyższa ocena i wynik spięć brzucha nie są zapisywane: liczą się z danych przy każdym otwarciu
// (założenie 10 z 15.12.2026), więc zawsze zgadzają się z kartą Regularność.

import { dodajDni, dzienTygodnia, poniedzialek, tydzienPlanu, roznicaDni, czesci, czyDzien } from './czas.js';
import { kodDnia, dzienPlanowy, licznikTygodnia, ciezkaDoProgu } from './regularnosc.js';
import { ciezkieWTygodniu } from './harmonogram.js';
import { bazaOceny } from './korekty.js';
import { aktywny516, trybDnia, tydzien516, RDZEN } from './plan516.js';
import { wariantGlowny, serieHistorii } from './progresja.js';
import { nazwa, nazwaWariantu } from './nazwy.js';
import { ustawieniaDnia, miejsceZ } from './historia.js';
import { odpowiednikDomowy } from './dom14.js';
import { ile, liczba } from './tekst.js';

/** Dopuszczalne wartości pomiarów w centymetrach: szerokie, mają tylko wyłapać pomyłkę przy wpisywaniu. */
export const ZAKRESY = { talia: [40, 200], ramie: [15, 70], klatka: [50, 200] };
/** Co ile tygodni wypada pomiar: ramię i klatka co 4 (decyzja 7 z 15.12.2026), talia co tydzień w planie codziennym
 *  i co 2 tygodnie w podstawowym (dokumenty planu). */
const CO_ILE = { talia: { codzienny: 1, podstawowy: 2 }, ramie: 4, klatka: 4 };
export const POLA_POMIAROW = ['talia', 'ramie', 'klatka'];
/** Najdłuższe uwagi w check-inie. */
export const UWAGI_MAKS = 500;
/** Ile dni po niedzieli check-in minionego tygodnia jest jeszcze „do zrobienia” (poniedziałek, wtorek, środa). */
const DNI_ZAPASU = 3;
const POMIAR = ['pomiar', 'pomiary', 'pomiarów'];

/** Zapisane check-iny. Wpis bez poprawnej daty poniedziałku (stara kopia, ręcznie zmieniony plik) jest pomijany. */
export function listaCheckinow(dane) {
  return dane && Array.isArray(dane.checkiny) ? dane.checkiny.filter((c) => !!c && typeof c === 'object' && czyDzien(c.tydzien)) : [];
}
const checkiny = listaCheckinow;
/** Pomiar z rekordu check-inu: liczba albo null (także wtedy, gdy w polu jest coś, co liczbą nie jest). */
export function pomiarZ(c, pole) { return c && typeof c[pole] === 'number' && Number.isFinite(c[pole]) ? c[pole] : null; }
export function checkinTygodnia(dane, tydzien) { return checkiny(dane).find((c) => c.tydzien === tydzien) || null; }
const NAZWY_POMIAROW = { talia: 'talia', ramie: 'ramię', klatka: 'klatka' };
/** Zapisane pomiary jednym zdaniem: „talia 80,5 cm, ramię 31 cm” albo „bez pomiarów”. */
export function opisPomiarow(c) {
  const czesciOpisu = POLA_POMIAROW.filter((p) => pomiarZ(c, p) != null).map((p) => NAZWY_POMIAROW[p] + ' ' + liczba(pomiarZ(c, p)) + ' cm');
  return czesciOpisu.length ? czesciOpisu.join(', ') : 'bez pomiarów';
}

/** Poniedziałek tygodnia, którego check-in jest dziś do zrobienia: w niedzielę bieżący, od poniedziałku do środy miniony
 *  (zapas na pomiar rano), od czwartku do soboty żaden. */
export function tydzienCheckinu(dzis) {
  const dt = dzienTygodnia(dzis);
  if (dt === 6) return poniedzialek(dzis);
  return dt < DNI_ZAPASU ? dodajDni(poniedzialek(dzis), -7) : null;
}

/** Numer tygodnia, taki sam jak na ekranie Dziś: w planie 5–16 liczony od jego startu (tydzień 5, 6, …), poza nim od
 *  poniedziałku tygodnia 1 planu na tygodnie 1–4 (0 to rozruch). */
export function numerTygodnia(ustawienia, tydzien, opcje = {}) {
  const u = ustawieniaDnia(ustawienia, dodajDni(tydzien, 6));
  return opcje.p516 && aktywny516(u, tydzien) ? tydzien516(tydzien, u.plan516Start).tydzien : tydzienPlanu(tydzien, ustawienia.dataStartu);
}

/** Stan check-inu na dziś: { tydzien, numer, doZrobienia, zalegly, zapisany }.
 *  `doZrobienia` steruje przypomnieniami: tydzień jest w oknie, nie ma zapisu, należy do planu (rozruch check-inu nie ma)
 *  i aplikacja już wtedy działała. `zalegly` znaczy: niedziela minęła, trwają dni zapasu. */
export function stanCheckinu(ustawienia, dane, dzis, pierwszyDzien, opcje = {}) {
  const tydzien = tydzienCheckinu(dzis);
  if (!tydzien) return { tydzien: null, numer: null, doZrobienia: false, zalegly: false, zapisany: false };
  const numer = numerTygodnia(ustawienia, tydzien, opcje), zapisany = !!checkinTygodnia(dane, tydzien);
  const byla = !pierwszyDzien || dodajDni(tydzien, 6) >= pierwszyDzien;
  const doZrobienia = !zapisany && numer >= 1 && byla;
  return { tydzien, numer, doZrobienia, zalegly: doZrobienia && dzienTygodnia(dzis) !== 6, zapisany };
}

/** Które pomiary wypadają w danym tygodniu: { talia: { teraz, za }, ramie: { teraz, za }, klatka: { teraz, za } }.
 *  `teraz`: pomiaru nie było nigdy albo od ostatniego (sprzed tego tygodnia) minęło tyle tygodni, ile przewiduje plan;
 *  `za`: ile tygodni zostało do następnego. Pola da się wypełnić także poza kolejnością; to tylko podpowiedź.
 *  Częstość talii bierze się z wariantu planu, który obowiązywał w tym tygodniu. */
export function pomiaryTygodnia(ustawienia, dane, tydzien) {
  const wynik = {}, wariant = ustawieniaDnia(ustawienia, dodajDni(tydzien, 6)).wariant;
  for (const pole of POLA_POMIAROW) {
    const co = typeof CO_ILE[pole] === 'number' ? CO_ILE[pole] : (CO_ILE[pole][wariant] || 1);
    let ostatni = null;
    for (const c of checkiny(dane)) if (c.tydzien < tydzien && pomiarZ(c, pole) != null && (!ostatni || c.tydzien > ostatni)) ostatni = c.tydzien;
    const minelo = ostatni ? Math.round(roznicaDni(ostatni, tydzien) / 7) : null;
    const za = minelo == null ? 0 : Math.max(0, co - minelo);
    wynik[pole] = { teraz: za === 0, za };
  }
  return wynik;
}

/** Dopisek przy liczbie ciężkich sesji: „(w domu: 2)”, a gdy w tygodniu była krótka sesja „Dom D” zamiast ciężkiej,
 *  także „do tego krótka sesja „Dom D”: 1” (nie liczy się do ciężkich sesji, ale autor planu ma o niej wiedzieć).
 *  Bez żadnej z tych rzeczy: pusty tekst. */
export function wDomuDopisek(ciezkie) {
  const czesci = [ciezkie && ciezkie.wDomu ? 'w domu: ' + ciezkie.wDomu : null, ciezkie && ciezkie.awaryjne ? 'do tego krótka sesja „Dom D”: ' + ciezkie.awaryjne : null].filter(Boolean);
  return czesci.length ? ' (' + czesci.join('; ') + ')' : '';
}

/** Ostatni wynik spięć brzucha w tygodniu. Na siłowni to T09, w domu jego wersja domowa (spięcia z obciążeniem): liczy
 *  się ćwiczenie z miejsca, które obowiązywało na koniec tygodnia, a gdy go w tym tygodniu nie było, to z drugiego
 *  miejsca (liczba nie znika po zmianie miejsca w środku tygodnia). Wzór check-inu pyta o wariant z ciężkiej sesji,
 *  więc pierwszeństwo ma wariant główny ćwiczenia, ten sam co na wykresie i w przeglądzie; gdy w tym tygodniu go nie
 *  było, liczy się inny wariant (np. wyciąg z wizyty lekkiej). */
function spieciaBrzucha(plan, dane, od, do_, miejsce) {
  const domowe = odpowiednikDomowy(plan, 'T09'), kolejnosc = miejsce === 'dom' ? [domowe && domowe.id, 'T09'] : ['T09', domowe && domowe.id];
  const wTygodniuDla = (id) => (dane.serie || []).filter((s) => s.cwiczenie === id && s.dzien >= od && s.dzien <= do_);
  const id = kolejnosc.filter(Boolean).find((x) => wTygodniuDla(x).length), wTygodniu = id ? wTygodniuDla(id) : [];
  if (!wTygodniu.length) return null;
  // Wariant główny i jego ciężkie sesje (ta sama zasada co na wykresie); gdy w tym tygodniu ich nie było, liczy się to, co było.
  const glowny = wariantGlowny(dane, id), historia = new Set(serieHistorii(dane, id, glowny).map((s) => s.id));
  const zHistorii = wTygodniu.filter((s) => historia.has(s.id)), zGlownego = zHistorii.length ? zHistorii : wTygodniu.filter((s) => s.wariant === glowny), kandydaci = zGlownego.length ? zGlownego : wTygodniu;
  const ost = kandydaci.reduce((a, s) => (!a || s.dzien > a.dzien || (s.dzien === a.dzien && (s.czas || 0) > (a.czas || 0)) ? s : a), null);
  const serie = kandydaci.filter((s) => s.wizytaId === ost.wizytaId && s.wariant === ost.wariant).sort((a, b) => a.nr - b.nr);
  const obciazenia = serie.map((s) => s.obciazenie).filter((x) => x != null);
  return { id, wariant: ost.wariant, nazwa: nazwa({ id, wariant: ost.wariant }), sprzet: nazwaWariantu(plan, id, ost.wariant),
    obciazenie: obciazenia.length ? Math.max(...obciazenia) : null, jednostka: ost.jednostka || 'kg',
    powtorzenia: serie.map((s) => (s.sekundy != null ? s.sekundy : s.powtorzenia)) };
}

/** Liczby tygodnia, które check-in pokazuje i kopiuje. `tydzien` to poniedziałek, `dzis` bieżący dzień planu.
 *  Wynik: { numer, od, do, plan516, stan, odDnia, masa: { srednia, pomiary }, wizyty: { zaliczone, planowe },
 *  ciezkie: { zrobione, plan, wDomu?, awaryjne? }, ocena: { najwyzsza, baza, flagi }, t09 }.
 *  - `wizyty` to ten sam licznik zaliczonych dni co w karcie Regularność;
 *  - `ciezkie.zrobione` liczy się jak do tygodnia ukończonego (sesja z kolejki zrobiona co najmniej w połowie, także
 *    pełna wizyta dopisana wstecznie w dniu ciężkim), po datach, więc mówi o obecności; awans poziomu ma własne,
 *    ostrzejsze liczenie i własny arkusz;
 *  - `stan`: 'trwa' (tydzień się nie skończył), 'dzis-otwarty' (jest niedziela tego tygodnia i dzisiejszy dzień nie ma
 *    jeszcze zapisu, więc liczby mogą się zmienić), 'zamkniety';
 *  - `odDnia`: dzień pierwszego uruchomienia aplikacji, dopóki tydzień ma nieuzupełnione dni sprzed niego. Takich dni
 *    check-in nie liczy (aplikacja nie wie, co się wtedy działo, więc nie poda ich jako „zaplanowane i niezrobione”);
 *    karta Regularność trzyma je w swoim liczniku, bo tam da się je uzupełnić, a uzupełnione liczą się także tutaj. */
export function liczbyTygodnia(plan, ustawienia, dane, tydzien, dzis, pierwszyDzien, opcje = {}) {
  const od = tydzien, do_ = dodajDni(tydzien, 6), numer = numerTygodnia(ustawienia, tydzien, opcje);
  // Plan tygodnia bierze się z ustawień, które obowiązywały na jego koniec (w bieżącym tygodniu: dziś).
  const u = ustawieniaDnia(ustawienia, do_ < dzis ? do_ : dzis), plan516 = !!opcje.p516 && aktywny516(u, od);
  const oceny = (dane.oceny || []).filter((o) => o.dzien >= od && o.dzien <= do_);
  const masy = oceny.map((o) => o.masa).filter((m) => typeof m === 'number' && Number.isFinite(m));
  const zOcena = oceny.filter((o) => o.ocena != null);
  const dni = Array.from({ length: 7 }, (_, i) => {
    const d = dodajDni(tydzien, i);
    return { dzien: d, kod: kodDnia(plan, ustawienia, dane, d, dzis, pierwszyDzien, opcje), planowy: dzienPlanowy(plan, ustawienia, dane, d, opcje) };
  });
  const ciezkieWizyty = (dane.wizyty || []).filter((w) => w.dzien >= od && w.dzien <= do_ && ciezkaDoProgu(plan, ustawienia, w, opcje));
  const ciezkieDni = new Set(ciezkieWizyty.map((w) => w.dzien));
  // Ile z nich było w domu: tekst check-inu trafia do autora planu, więc nie może przemilczać miejsca. Pole jest tylko
  // wtedy, gdy liczba jest większa od zera.
  const ciezkieWDomu = new Set(ciezkieWizyty.filter((w) => w.miejsce === 'dom').map((w) => w.dzien)).size;
  // Krótka sesja „Dom D” wybrana zamiast ciężkiej: dzień zaliczony, ale ciężką sesją nie jest.
  const awaryjne = (dane.wizyty || []).filter((w) => w.dzien >= od && w.dzien <= do_ && w.awaryjna === true).length;
  const ciezkiePlan = plan516 ? Object.values(opcje.p516.modes[trybDnia(u, do_)].dni).filter((s) => RDZEN.includes(s)).length : ciezkieWTygodniu(plan, u.wariant);
  const dzisWTygodniu = dni.find((x) => x.dzien === dzis), liczone = dni.filter((x) => x.kod !== 'pre');
  return {
    numer, od, do: do_, plan516,
    stan: dzis < do_ ? 'trwa' : dzis === do_ && dzisWTygodniu.kod === '' ? 'dzis-otwarty' : 'zamkniety',
    odDnia: liczone.length < dni.length && pierwszyDzien <= do_ ? pierwszyDzien : null,
    masa: { srednia: masy.length ? Math.round((masy.reduce((a, b) => a + b, 0) / masy.length) * 10) / 10 : null, pomiary: masy.length },
    wizyty: licznikTygodnia(liczone),
    ciezkie: { zrobione: ciezkieDni.size, plan: ciezkiePlan, ...(ciezkieWDomu ? { wDomu: ciezkieWDomu } : {}), ...(awaryjne ? { awaryjne } : {}) },
    ocena: { najwyzsza: zOcena.length ? Math.max(...zOcena.map((o) => o.ocena)) : null, baza: zOcena.length ? bazaOceny(plan, dane).wartosc : null, flagi: oceny.filter((o) => o.flaga === true).length },
    t09: spieciaBrzucha(plan, dane, od, do_, miejsceZ(u)),
  };
}

/** Czyta pomiar wpisany w pole tekstowe. Puste pole to brak pomiaru (wartosc: null). Przyjmuje przecinek i kropkę,
 *  zaokrągla do jednego miejsca po przecinku i pilnuje zakresu. Wynik: { ok: true, wartosc } albo { ok: false, blad }. */
export function czytajPomiar(tekst, pole) {
  const t = String(tekst ?? '').trim(), [min, max] = ZAKRESY[pole], blad = 'Wpisz liczbę od ' + min + ' do ' + max + ' cm albo zostaw pole puste.';
  if (!t) return { ok: true, wartosc: null };
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(t)) return { ok: false, blad };
  const v = Math.round(parseFloat(t.replace(',', '.')) * 10) / 10;
  return v >= min && v <= max ? { ok: true, wartosc: v } : { ok: false, blad };
}

const dwa = (n) => String(n).padStart(2, '0');
/** „24.12”: dzień w dopiskach. */
export function dzienKrotko(dzien) { const c = czesci(dzien); return c.dzien + '.' + dwa(c.miesiac); }
/** Zakres dni tygodnia do nagłówka: „21–27.12.2026”, „30.03–5.04.2027”, „28.12.2026–3.01.2027”. */
export function zakresTygodnia(od, do_) {
  const a = czesci(od), b = czesci(do_), koniec = b.dzien + '.' + dwa(b.miesiac) + '.' + b.rok;
  if (a.rok !== b.rok) return a.dzien + '.' + dwa(a.miesiac) + '.' + a.rok + '–' + koniec;
  return a.miesiac === b.miesiac ? a.dzien + '–' + koniec : a.dzien + '.' + dwa(a.miesiac) + '–' + koniec;
}
/** „tydzień 3” albo „rozruch” (tydzień przed startem planu). */
export function nazwaTygodnia(numer) { return numer >= 1 ? 'tydzień ' + numer : 'rozruch'; }
/** Obciążenie i powtórzenia jednym napisem: „30 kg × 15, 14”, „nr 5 × 12”, a bez obciążenia same powtórzenia. */
export function wynikSerii(t) {
  const powt = t.powtorzenia.join(', ');
  if (t.obciazenie == null || t.jednostka === 'brak') return powt;
  return (t.jednostka === 'otwor' ? 'nr ' + liczba(t.obciazenie) : liczba(t.obciazenie) + ' kg') + ' × ' + powt;
}

/** Tekst check-inu do wklejenia w rozmowę, we wzorze z dokumentu planu. `liczby` to wynik `liczbyTygodnia`,
 *  `checkin` to zapisany rekord (albo null, gdy check-inu jeszcze nie ma). */
export function tekstCheckinu(liczby, checkin) {
  const c = checkin || {}, l = liczby, o = l.ocena, talia = pomiarZ(c, 'talia'), ramie = pomiarZ(c, 'ramie'), klatka = pomiarZ(c, 'klatka');
  const ocena = o.najwyzsza == null ? 'brak ocen' : o.najwyzsza + ' (' + (o.baza == null ? 'baza jeszcze nie powstała' : 'baza ' + o.baza) + ')';
  const obwody = [ramie != null ? 'ramię: ' + liczba(ramie) + ' cm' : null, klatka != null ? 'klatka: ' + liczba(klatka) + ' cm' : null].filter(Boolean).join('; ');
  const uwagi = String(c.uwagi ?? '').trim();
  return [
    'Check-in, ' + nazwaTygodnia(l.numer) + ' (' + zakresTygodnia(l.od, l.do) + ')',
    '1. Średnia masa ciała: ' + (l.masa.srednia == null ? 'brak pomiarów' : liczba(l.masa.srednia) + ' kg (' + ile(l.masa.pomiary, POMIAR) + ')'),
    // Dopiski mówią, gdy liczby nie są ostateczne (tydzień trwa, dzisiejsza wizyta przed nami) albo nie obejmują całego tygodnia.
    '2. Zaliczone dni: ' + l.wizyty.zaliczone + ' z ' + l.wizyty.planowe + (l.stan === 'dzis-otwarty' ? ' (przed dzisiejszą wizytą)' : l.stan === 'trwa' ? ' (tydzień jeszcze trwa)' : '')
      + '; ' + (l.plan516 ? 'sesje rdzenia' : 'ciężkie sesje') + ': ' + l.ciezkie.zrobione + ' z ' + l.ciezkie.plan + wDomuDopisek(l.ciezkie) + (l.odDnia ? ' (aplikacja liczy od ' + dzienKrotko(l.odDnia) + ')' : ''),
    '3. Najwyższa ocena poranna: ' + ocena + '; dni z objawami: ' + o.flagi,
    'Talia: ' + (talia != null ? liczba(talia) + ' cm' : 'brak pomiaru'),
    obwody ? obwody.charAt(0).toUpperCase() + obwody.slice(1) : null,
    l.t09 ? l.t09.nazwa + (l.t09.sprzet ? ' (' + l.t09.sprzet + ')' : '') + ': ' + wynikSerii(l.t09) : null,
    'Zdjęcia: ' + (c.zdjecia ? 'zrobione' : 'niezrobione'),
    'Uwagi: ' + (uwagi || 'brak'),
  ].filter((x) => x != null).join('\n');
}
