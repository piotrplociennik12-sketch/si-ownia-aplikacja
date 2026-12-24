// Przegląd po 2 i 4 tygodniach (plan na tygodnie 1–4): liczby z okresu obok reguł z dokumentów planu.
//
// Reguły leżą w danych planu (plan.reguly.przeglad). Aplikacja niczego na ich podstawie nie zmienia: pokazuje liczby
// i mówi „dotyczy” albo „nie dotyczy” tylko tam, gdzie warunek da się sprawdzić z samych liczb bez interpretacji
// (objawy po wysiłku co najmniej raz; za mało wizyt albo sesji przez dwa tygodnie z rzędu). Reguły o masie, talii
// i o tym, czy ciężary „rosną” albo „stoją”, zostają do oceny właściciela: masa i obwody są w aplikacji tylko
// liczbami i wykresami (decyzja 8 z 15.12.2026).
// Czyste funkcje, niczego nie zapisują.

import { dodajDni, dzienTygodnia, poniedzialek, tydzienPlanu, czesci } from './czas.js';
import { ustawieniaDnia } from './historia.js';
import { aktywny516 } from './plan516.js';
import { kodDnia } from './regularnosc.js';
import { DNI_PO_FLADZE } from './korekty.js';
import { liczbyTygodnia, checkinTygodnia, pomiarZ, tydzienCheckinu, zakresTygodnia } from './checkin.js';
import { historiaCwiczenia, masaTygodniowo, pomiary, wynikSesji, KLUCZOWE } from './wykresy.js';
import { NAZWY } from './nazwy.js';
import { liczba, odm } from './tekst.js';

/** Ćwiczenia pokazywane w przeglądzie: cztery główne i unoszenie kolan, o które pyta reguła o brzuchu. */
const CWICZENIA = [...KLUCZOWE, 'T10'];
const DNI_ZALICZONE = ['zaliczony dzień', 'zaliczone dni', 'zaliczonych dni'];
const SESJE_CIEZKIE = ['ciężka sesja', 'ciężkie sesje', 'ciężkich sesji'];
const STAN_SLOWNIE = { dotyczy: 'dotyczy', 'nie-dotyczy': 'nie dotyczy', 'brak-danych': 'nierozstrzygnięte' };
const dwa = (n) => String(n).padStart(2, '0');
const dzienKrotko = (d) => { const c = czesci(d); return c.dzien + '.' + dwa(c.miesiac); };
/** „3 i 4”, „4, 7, 4 i 7”. */
const wylicz = (lista) => (lista.length <= 1 ? lista.join('') : lista.slice(0, -1).join(', ') + ' i ' + lista[lista.length - 1]);

/** Tydzień, na którym kończy się przegląd: w niedzielę bieżący, w pozostałe dni ostatni zakończony. */
export function tydzienOdniesienia(dzis) { return dzienTygodnia(dzis) === 6 ? poniedzialek(dzis) : dodajDni(poniedzialek(dzis), -7); }

function wPlanie516(ustawienia, tydzien, opcje) { return !!opcje.p516 && aktywny516(ustawieniaDnia(ustawienia, dodajDni(tydzien, 6)), tydzien); }

/** Czy dziś wypada przegląd: zwraca 2 albo 4, gdy check-in, który jest dziś w oknie (niedziela i trzy dni zapasu),
 *  kończy tydzień 2 albo 4 planu na tygodnie 1–4; inaczej null. Przegląd da się otworzyć zawsze, to tylko przypomnienie. */
export function przegladWypada(plan, ustawienia, dzis, opcje = {}) {
  const t = tydzienCheckinu(dzis);
  if (!t || wPlanie516(ustawienia, t, opcje)) return null;
  const numer = tydzienPlanu(t, ustawienia.dataStartu);
  return plan.reguly.przeglad.poTygodniach.includes(numer) ? numer : null;
}

function ocenRegule(r, tygodnie, dane, od, do_, wariant) {
  if (r.warunek === 'flaga') {
    const dni = (dane.oceny || []).filter((o) => o.flaga === true && o.dzien >= od && o.dzien <= do_).map((o) => o.dzien).sort();
    if (!dni.length) return { stan: 'nie-dotyczy', zDanych: 'W tym okresie nie zaznaczono objawów po wysiłku.' };
    return { stan: 'dotyczy', zDanych: 'Dni z objawami po wysiłku w tym okresie: ' + dni.length + ' (' + dni.map(dzienKrotko).join(', ') + ').',
      // Reguła z dokumentu mówi, co zmienić; aplikacja ma po objawach własną, węższą reakcję i nie wolno ich pomylić.
      uwaga: wariant === 'codzienny' ? 'W aplikacji po objawach wizyty lekkie są skrócone przez ' + DNI_PO_FLADZE + ' dni, a kolejny tydzień powtarza poziom planu.'
        : 'W aplikacji po objawach kolejny tydzień powtarza poziom planu.' };
  }
  if (r.warunek === 'wizyty' || r.warunek === 'ciezkie') {
    const formy = r.warunek === 'wizyty' ? DNI_ZALICZONE : SESJE_CIEZKIE, ile = (t) => (r.warunek === 'wizyty' ? t.wizyty.zaliczone : t.ciezkie.zrobione);
    if (tygodnie.length < r.tygodni) return { stan: 'brak-danych', zDanych: 'Za wcześnie: ta reguła potrzebuje ' + r.tygodni + ' tygodni planu.' };
    // Tydzień jest „pewnie poniżej progu”, gdy nawet dni, które jeszcze przed nami, nie dadzą progu.
    const pewnie = (t) => ile(t) + t.otwarte < r.prog, moze = (t) => ile(t) < r.prog;
    let para = null, otwarty = null;
    for (let i = 1; i < tygodnie.length; i++) {
      const a = tygodnie[i - 1], b = tygodnie[i];
      if (pewnie(a) && pewnie(b)) para = [a, b];
      else if (moze(a) && moze(b)) otwarty = b.otwarte ? b : a;
    }
    if (para) return { stan: 'dotyczy', zDanych: 'Tygodnie ' + para[0].numer + ' i ' + para[1].numer + ' miały mniej niż ' + r.prog + ' ' + odm(r.prog, formy) + ' (' + ile(para[0]) + ' i ' + ile(para[1]) + ').' };
    if (otwarty) return { stan: 'brak-danych', zDanych: 'Rozstrzygnie się po dzisiejszym dniu: w tym tygodniu jest ' + ile(otwarty) + ', a próg to ' + r.prog + '.' };
    return { stan: 'nie-dotyczy', zDanych: 'Nie było dwóch tygodni z rzędu poniżej ' + r.prog + ' ' + formy[2] + ' (było: ' + wylicz(tygodnie.map(ile)) + ').' };
  }
  return { stan: null, zDanych: null };
}

/** Przegląd ostatnich `ile` tygodni planu, kończący się na tygodniu odniesienia.
 *  Wynik: { ile, okres: { od, do, numery }, niepelny, wariant, tygodnie, cwiczenia, masa, talia, reguly }
 *  albo { brak: 'za-wczesnie' | 'plan-5-16' }.
 *  - tygodnie: [{ numer, od, do, wizyty, ciezkie, ocena, masa, talia, otwarte }], te same liczby co w check-inie;
 *    `otwarte` to dni tygodnia od dziś, w których jeszcze nic nie zapisano;
 *  - cwiczenia: [{ id, nazwa, sesji, pierwsza: { dzien, wynik }, ostatnia }] bez oceny, czy „rośnie”;
 *  - masa, talia: { od, do } (pierwszy i ostatni tydzień z pomiarem) albo null;
 *  - reguly: [{ obserwacja, dzialanie, stan: 'dotyczy' | 'nie-dotyczy' | 'brak-danych' | null, zDanych, uwaga }].
 *  Okres nie sięga przed tydzień 1 planu ani przed pierwszy dzień aplikacji (`niepelny`, gdy jest krótszy niż `ile`). */
export function przegladOkresu(plan, ustawienia, dane, ile, dzis, pierwszyDzien, opcje = {}) {
  const ref = tydzienOdniesienia(dzis);
  if (wPlanie516(ustawienia, ref, opcje)) return { brak: 'plan-5-16' };
  const poczatki = [];
  for (let k = ile - 1; k >= 0; k--) {
    const t = dodajDni(ref, -7 * k);
    if (tydzienPlanu(t, ustawienia.dataStartu) >= 1 && !(pierwszyDzien && dodajDni(t, 6) < pierwszyDzien)) poczatki.push(t);
  }
  if (!poczatki.length) return { brak: 'za-wczesnie' };
  const od = poczatki[0], do_ = dodajDni(ref, 6), wariant = ustawieniaDnia(ustawienia, do_ < dzis ? do_ : dzis).wariant;
  const tygodnie = poczatki.map((t) => {
    const l = liczbyTygodnia(plan, ustawienia, dane, t, dzis, pierwszyDzien, opcje);
    let otwarte = 0;
    for (let i = 0; i < 7; i++) {
      const d = dodajDni(t, i), kod = d >= dzis ? kodDnia(plan, ustawienia, dane, d, dzis, pierwszyDzien, opcje) : null;
      if (kod === '' || kod === 'R') otwarte++;
    }
    return { numer: l.numer, od: l.od, do: l.do, wizyty: l.wizyty, ciezkie: l.ciezkie, ocena: l.ocena, masa: l.masa, talia: pomiarZ(checkinTygodnia(dane, t), 'talia'), otwarte };
  });
  const cwiczenia = CWICZENIA.map((id) => {
    const h = historiaCwiczenia(plan, dane, id, od, do_), sesje = h ? h.sesje : [];
    const punkt = (s) => (s ? { dzien: s.dzien, wynik: wynikSesji(h, s) } : null);
    return { id, nazwa: h ? h.nazwa : NAZWY[id], sesji: sesje.length, pierwsza: punkt(sesje[0]), ostatnia: punkt(sesje[sesje.length - 1]) };
  });
  const konce = (lista, pole) => (lista.length ? { od: { tydzien: lista[0].tydzien, [pole]: lista[0][pole] }, do: { tydzien: lista[lista.length - 1].tydzien, [pole]: lista[lista.length - 1][pole] } } : null);
  const reguly = (plan.reguly.przeglad[wariant] || []).map((r) => ({ obserwacja: r.obserwacja, dzialanie: r.dzialanie, ...ocenRegule(r, tygodnie, dane, od, do_, wariant) }));
  return { ile, okres: { od, do: do_, numery: tygodnie.map((t) => t.numer) }, niepelny: tygodnie.length < ile, wariant, tygodnie, cwiczenia,
    masa: konce(masaTygodniowo(dane, od, do_), 'srednia'), talia: konce(pomiary(dane, 'talia', od, do_), 'wartosc'), reguly };
}

/** Które tygodnie obejmuje przegląd: „tygodnie 1–2” albo „tydzień 1”. */
export function nazwaOkresu(p) { const n = p.okres.numery; return n.length === 1 ? 'tydzień ' + n[0] : 'tygodnie ' + n[0] + '–' + n[n.length - 1]; }
/** Liczby jednego tygodnia jednym zdaniem (bez numeru tygodnia). */
export function zdanieTygodnia(t) {
  return 'wizyty ' + t.wizyty.zaliczone + ' z ' + t.wizyty.planowe + ', ciężkie sesje ' + t.ciezkie.zrobione + ' z ' + t.ciezkie.plan
    + ', najwyższa ocena ' + (t.ocena.najwyzsza == null ? 'brak' : t.ocena.najwyzsza + (t.ocena.baza != null ? ' (baza ' + t.ocena.baza + ')' : '')) + ', dni z objawami ' + t.ocena.flagi
    + ', średnia masa ' + (t.masa.srednia == null ? 'brak' : liczba(t.masa.srednia) + ' kg') + ', talia ' + (t.talia == null ? 'brak' : liczba(t.talia) + ' cm');
}
/** Pierwsza i ostatnia wizyta ćwiczenia w okresie: „37,5 kg × 10, 9 (21.12) → 40 kg × 12, 12 (1.01)”. */
export function zdanieCwiczenia(c) {
  if (!c.sesji) return 'brak wizyt';
  const punkt = (x) => x.wynik + ' (' + dzienKrotko(x.dzien) + ')';
  return c.sesji === 1 ? punkt(c.pierwsza) + ', jedna wizyta' : punkt(c.pierwsza) + ' → ' + punkt(c.ostatnia);
}
/** Pierwszy i ostatni pomiar w okresie: „72,4 kg → 71,9 kg”, „80,5 cm (jeden pomiar)”, „brak pomiarów”. */
export function zdaniePomiaru(x, pole, jednostka) {
  if (!x) return 'brak pomiarów';
  const v = (k) => liczba(k[pole]) + ' ' + jednostka;
  return x.od.tydzien === x.do.tydzien ? v(x.od) + ' (jeden pomiar)' : v(x.od) + ' → ' + v(x.do);
}
export function stanSlownie(stan) { return STAN_SLOWNIE[stan] || ''; }

/** Tekst przeglądu do wklejenia w rozmowę: liczby i te reguły, które aplikacja sprawdziła z liczb. */
export function tekstPrzegladu(p) {
  const sprawdzone = p.reguly.filter((r) => r.stan != null);
  return [
    'Przegląd po ' + p.ile + ' tygodniach: ' + nazwaOkresu(p) + ' (' + zakresTygodnia(p.okres.od, p.okres.do) + ')',
    ...p.tygodnie.map((t) => 'Tydzień ' + t.numer + ': ' + zdanieTygodnia(t)),
    'Ćwiczenia (pierwsza i ostatnia wizyta w okresie):',
    ...p.cwiczenia.map((c) => '- ' + c.nazwa + ': ' + zdanieCwiczenia(c)),
    'Masa, średnia tygodniowa: ' + zdaniePomiaru(p.masa, 'srednia', 'kg'),
    'Talia: ' + zdaniePomiaru(p.talia, 'wartosc', 'cm'),
    ...(sprawdzone.length ? ['Reguły sprawdzone z liczb:', ...sprawdzone.map((r) => '- ' + r.obserwacja + ': ' + stanSlownie(r.stan) + '. ' + r.zDanych)] : []),
  ].join('\n');
}
