// Wykresy ze specyfikacji (sekcja 5): ocena poranna z bazą i progami, średnia tygodniowa masy, obwody z check-inów,
// ciężar i powtórzenia w ćwiczeniu. Każda funkcja bierze dane, liczy serię (logika/wykresy.js) i oddaje gotową kartę.
// Gdy punktów jest mniej niż dwa, zamiast wykresu stoi liczba i zdanie, kiedy wykres się pojawi.

import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { ile, liczba, mala, zakres as zakresTxt, WIZYTA, MIESIACE_D } from '../logika/tekst.js';
import { czesci } from '../logika/czas.js';
import { seriaOcen, masaTygodniowo, pomiary, skala, wynikSesji } from '../logika/wykresy.js';
import { karta, kartaBezWykresu, pole, osDni, wybrany, dzienPelny } from './wykres.js';
import { dataSlownie } from '../ekrany/dzis.js';

const DNI_Z_WPISEM = ['dzień z wpisem', 'dni z wpisem', 'dni z wpisem'];
const TYG_Z_POMIAREM = ['tydzień z pomiarem', 'tygodnie z pomiarem', 'tygodni z pomiarem'];
const POMIAR = ['pomiar', 'pomiary', 'pomiarów'];
/** Od początku danych: do sprawdzenia, czy punktów brakuje w ogóle, czy tylko w wybranym zakresie. */
const OD_POCZATKU = '0000-01-01';
/** Mała zmiana masy albo obwodu nie wypełnia całej wysokości wykresu: oś ma co najmniej taką rozpiętość. */
const MIN_ROZPIETOSC = 4;

export const dzienSlownie = (d) => mala(dataSlownie(d));
export const tydzienOd = (t) => { const c = czesci(t); return 'tydzień od ' + c.dzien + ' ' + MIESIACE_D[c.miesiac - 1]; };
/** Zdanie pod kartą bez wykresu: czy punktów nie ma w ogóle, czy tylko w wybranym zakresie. */
function zaMalo(wZakresie, wCalosci, kiedy) {
  if (wCalosci >= 2 && wZakresie < 2) return 'W tym zakresie ' + (wZakresie ? 'jest jeden punkt' : 'nie ma danych') + '. Wybierz szerszy zakres.';
  return kiedy;
}

/** Ocena poranna dzień po dniu z linią bazy i progami, od których reguła zmniejsza plan dnia. */
export function wykresOcen(plan, dane, z) {
  const id = 'ocena', tytul = 'Ocena poranna', s = seriaOcen(plan, dane, z.od, z.do), zOcena = s.punkty.filter((p) => p.ocena != null);
  if (s.punkty.length < 2) {
    return kartaBezWykresu({ id, tytul, odczyt: zOcena.length ? { v: String(zOcena[0].ocena), pod: dzienSlownie(zOcena[0].dzien) } : null,
      tekst: zaMalo(s.punkty.length, seriaOcen(plan, dane, OD_POCZATKU, z.do).punkty.length, 'Wykres pojawi się po drugiej ocenie porannej.') });
  }
  const x = osDni(s.punkty.map((p) => p.dzien)), punkty = s.punkty.map((p, i) => ({ fx: x.fx[i], y: p.ocena, znacznik: p.flaga }));
  const p = s.punkty[wybrany(id, punkty.length) ?? punkty.length - 1], ost = zOcena[zOcena.length - 1];
  const linie = s.baza == null ? [] : [{ y: s.baza, nazwa: 'baza ' + liczba(s.baza) }, ...s.progi.map((pr) => ({ y: pr.y, nazwa: '+' + liczba(pr.y - s.baza) }))];
  return karta({ id, tytul, pod: '0 świetnie, 10 nie da się funkcjonować',
    opis: tytul + ': ' + ile(s.punkty.length, DNI_Z_WPISEM) + ', ' + (ost ? 'ostatnia ocena ' + ost.ocena + ' (' + dzienSlownie(ost.dzien) + ')' : 'bez ocen') + '. ' + (s.baza == null ? 'Baza jeszcze nie powstała.' : 'Baza ' + liczba(s.baza) + '.'),
    odczyt: { v: p.ocena == null ? '–' : String(p.ocena), pod: dzienSlownie(p.dzien) + (p.flaga ? ', objawy po wysiłku' + (p.ocena == null ? ', bez oceny' : '') : '') },
    tresc: html`${pole({ id, punkty, skala: skala(zOcena.map((q) => q.ocena), { od0: true, calkowite: true, takze: [s.baza, ...s.progi.map((pr) => pr.y)] }), linie, wys: 150, os: x.os, prawe: linie.length > 0, opis: 'Ocena poranna dzień po dniu' })}
      ${s.punkty.some((q) => q.flaga) ? html`<p class="wyk-legenda"><i class="wyk-znak" aria-hidden="true"></i>dzień z objawami po wysiłku</p>` : nothing}`,
    stopka: linie.length ? 'Linie: baza oraz progi, od których plan dnia się zmniejsza (' + s.progi[0].nazwa + ') i skraca (' + s.progi[1].nazwa + ').' : 'Linie bazy i progów pojawią się, gdy z pierwszych ocen powstanie baza.',
    tabela: { naglowki: ['Dzień', 'Ocena', 'Uwagi'], wiersze: s.punkty.map((q) => [dzienPelny(q.dzien), q.ocena == null ? 'bez oceny' : String(q.ocena), q.flaga ? 'objawy po wysiłku' : '']) } });
}

/** Średnia masy z porannych pomiarów, tydzień po tygodniu. */
export function wykresMasy(dane, z) {
  const id = 'masa', tytul = 'Masa ciała', m = masaTygodniowo(dane, z.od, z.do), opisPunktu = (q) => tydzienOd(q.tydzien) + ', ' + ile(q.pomiary, POMIAR);
  if (m.length < 2) {
    return kartaBezWykresu({ id, tytul, odczyt: m.length ? { v: liczba(m[0].srednia) + ' kg', pod: opisPunktu(m[0]) } : null,
      tekst: zaMalo(m.length, masaTygodniowo(dane, OD_POCZATKU, z.do).length, (m.length ? '' : 'Masę wpisujesz rano przy ocenie. ') + 'Wykres średniej tygodniowej pojawi się po drugim tygodniu z pomiarem.') });
  }
  const x = osDni(m.map((q) => q.tydzien)), q = m[wybrany(id, m.length) ?? m.length - 1];
  return karta({ id, tytul, pod: 'średnia tygodniowa z porannych pomiarów',
    opis: tytul + ', średnia tygodniowa: ' + ile(m.length, TYG_Z_POMIAREM) + ', ostatnio ' + liczba(m[m.length - 1].srednia) + ' kg.',
    odczyt: { v: liczba(q.srednia) + ' kg', pod: opisPunktu(q) },
    tresc: pole({ id, punkty: m.map((r, i) => ({ fx: x.fx[i], y: r.srednia })), skala: skala(m.map((r) => r.srednia), { minRozpietosc: MIN_ROZPIETOSC }), wys: 130, os: x.os, opis: 'Średnia masa tydzień po tygodniu' }),
    tabela: { naglowki: ['Tydzień od', 'Średnia', 'Pomiary'], wiersze: m.map((r) => [dzienPelny(r.tydzien), liczba(r.srednia) + ' kg', String(r.pomiary)]) } });
}

/** Punkty pomiaru z check-inów w zakresie i liczba wszystkich pomiarów (do zdania „wybierz szerszy zakres”). */
export function punktyPomiaru(dane, z, polePomiaru) {
  return { m: pomiary(dane, polePomiaru, z.od, z.do), wszystkie: pomiary(dane, polePomiaru, OD_POCZATKU, z.do).length };
}
/** Wykres jednego obwodu z check-inów (talia, ramię albo klatka); potrzebuje co najmniej dwóch pomiarów. */
export function wykresPomiaru(m, id, tytul) {
  const x = osDni(m.map((q) => q.tydzien)), q = m[wybrany(id, m.length) ?? m.length - 1];
  return karta({ id, tytul, pod: 'z niedzielnych check-inów',
    opis: tytul + ': ' + ile(m.length, POMIAR) + ', ostatnio ' + liczba(m[m.length - 1].wartosc) + ' cm.',
    odczyt: { v: liczba(q.wartosc) + ' cm', pod: tydzienOd(q.tydzien) },
    tresc: pole({ id, punkty: m.map((r, i) => ({ fx: x.fx[i], y: r.wartosc })), skala: skala(m.map((r) => r.wartosc), { minRozpietosc: MIN_ROZPIETOSC }), wys: 130, os: x.os, opis: tytul + ' tydzień po tygodniu' }),
    tabela: { naglowki: ['Tydzień od', tytul], wiersze: m.map((r) => [dzienPelny(r.tydzien), liczba(r.wartosc) + ' cm']) } });
}
/** Talia: wykres od drugiego pomiaru, wcześniej liczba i zdanie. */
export function wykresTalii(dane, z) {
  const { m, wszystkie } = punktyPomiaru(dane, z, 'talia');
  if (m.length >= 2) return wykresPomiaru(m, 'talia', 'Talia');
  return kartaBezWykresu({ id: 'talia', tytul: 'Talia', odczyt: m.length ? { v: liczba(m[0].wartosc) + ' cm', pod: tydzienOd(m[0].tydzien) } : null,
    tekst: zaMalo(m.length, wszystkie, (m.length ? '' : 'Talię wpisujesz w niedzielnym check-inie. ') + 'Wykres pojawi się po drugim pomiarze.') });
}

export { wynikSesji };

/** Ćwiczenie sesja po sesji: dwa pola o wspólnej osi czasu (ciężar albo numer otworu; powtórzenia albo sekundy średnio na
 *  serię z pasmem zakresu z planu). `h` to wynik historiaCwiczenia z co najmniej dwiema wizytami. */
export function wykresCwiczenia(h, id, opcje = {}) {
  const n = h.sesje.length, x = osDni(h.sesje.map((s) => s.dzien)), s = h.sesje[wybrany(id, n) ?? n - 1], ost = h.sesje[n - 1];
  const zObc = h.jednostka !== 'brak', otwor = h.jednostka === 'otwor', naCzas = ost.sekundy, pasmo = ost.zakres;
  const obc = h.sesje.map((q) => q.obciazenie), srednio = h.sesje.map((q) => q.srednio);
  const ob = (v) => (otwor ? 'nr ' + liczba(v) : liczba(v) + ' kg'), miaraObc = otwor ? 'Numer otworu' : 'Ciężar, kg', miaraIle = (naCzas ? 'Sekundy' : 'Powtórzenia') + ', średnio na serię';
  const stopka = [pasmo ? 'Pasmo: zakres ' + (naCzas ? 'sekund' : 'powtórzeń') + ' z planu, ' + zakresTxt(pasmo) + '.' : '',
    h.pominiete ? 'Wizyty zapisane w innej jednostce, pominięte na wykresie: ' + h.pominiete + '.' : ''].filter(Boolean).join(' ');
  // RIR (zapas powtórzeń) jest w odczycie i w tabeli; na wykres nie trafia, bo trzecia miara zaciemniałaby dwie pierwsze.
  const rir = (q) => [...new Set(q.rir || [])].join(', '), maRir = h.sesje.some((q) => (q.rir || []).length > 0);
  return karta({ id, tytul: h.nazwa, pod: h.sprzet, wArkuszu: opcje.wArkuszu === true,
    opis: h.nazwa + ': ' + ile(n, WIZYTA) + (zObc ? ', od ' + ob(Math.min(...obc)) + ' do ' + ob(Math.max(...obc)) : '') + '.',
    odczyt: { v: wynikSesji(h, s), pod: dzienSlownie(s.dzien) + (rir(s) ? ', RIR ' + rir(s) : '') },
    tresc: html`${zObc ? html`<span class="wyk-miara t-cap">${miaraObc}</span>
        ${pole({ id, punkty: h.sesje.map((q, i) => ({ fx: x.fx[i], y: q.obciazenie })), skala: skala(obc, { calkowite: otwor }), wys: 92, os: null, prawe: !!pasmo, opis: h.nazwa + ': ' + mala(miaraObc) })}` : nothing}
      <span class="wyk-miara t-cap">${miaraIle}</span>
      ${pole({ id, punkty: h.sesje.map((q, i) => ({ fx: x.fx[i], y: q.srednio })), skala: skala(srednio, { calkowite: true, takze: pasmo || [] }), pasmo, wys: 92, os: x.os, prawe: !!pasmo, opis: h.nazwa + ': ' + mala(miaraIle) })}`,
    stopka,
    tabela: { naglowki: ['Dzień', ...(zObc ? [otwor ? 'Otwór' : 'Ciężar'] : []), naCzas ? 'Sekundy' : 'Powtórzenia', ...(maRir ? ['RIR'] : [])],
      wiersze: h.sesje.map((q) => [dzienPelny(q.dzien), ...(zObc ? [ob(q.obciazenie)] : []), q.powtorzenia.join(', '), ...(maRir ? [rir(q)] : [])]) } });
}
