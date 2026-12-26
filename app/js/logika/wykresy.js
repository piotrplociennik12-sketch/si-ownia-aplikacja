// Dane do wykresów w karcie Postęp (specyfikacja, sekcja 5): ocena poranna z bazą i progami, średnia tygodniowa masy,
// obwody z check-inów, historia ćwiczenia sesja po sesji, serie na partię względem planu oraz skala osi.
// Czyste funkcje: same liczby, bez rysowania. Rysuje komponenty/wykres.js.

import { dodajDni, poniedzialek, tydzienPlanu, roznicaDni } from './czas.js';
import { ustawieniaDnia, miejsceZ } from './historia.js';
import { bazaOceny } from './korekty.js';
import { typDnia, pozycjaWKolejce, kolejka, poziomTygodnia, wtorekDomD } from './harmonogram.js';
import { wariantGlowny, serieHistorii } from './progresja.js';
import { pozycjeSesji, sesjaPoId } from './sesja.js';
import { aktywny516, objetoscTygodnia, trybDnia, tydzien516 } from './plan516.js';
import { nazwa, nazwaWariantu } from './nazwy.js';
import { odpowiednikDomowy } from './dom14.js';
import { wielka } from './tekst.js';
import { listaCheckinow, pomiarZ, wynikSerii } from './checkin.js';

/** Ćwiczenia, których trend jest celem w aplikacji (decyzja 8 z 15.12.2026). */
export const KLUCZOWE = ['T01', 'T03', 'T04', 'T09'];
/** Ćwiczenia kluczowe dla miejsca treningu: [{ id, wariant }]. Na siłowni to lista z planu (`wariant: null`, czyli wariant
 *  główny z historii). W domu to wersje domowe tych samych pozycji sesji A i B (dokument wersji domowych, 26.12.2026).
 *  Zapamiętany zamiennik pozycji (negatywy zamiast podciągania) zastępuje na liście wersję z planu.
 *  Ćwiczenia z drugiego miejsca, które mają już zapisane serie, zostają na końcu listy, żeby ich historia nie znikała
 *  z ekranu po zmianie miejsca. `silowniane` to lista wyjściowa (przegląd dokłada do niej unoszenie kolan). */
export function kluczoweDla(plan, miejsce, dane, silowniane = KLUCZOWE) {
  // Zapamiętane zamienniki domowe (ustawienia „wdom:A:T03”): wykres idzie po tym, co właściciel faktycznie ćwiczy.
  const pamiec = {};
  for (const [k, v] of Object.entries((dane && dane.ustawienia) || {})) if (k.startsWith('wdom:') && typeof v === 'string') pamiec[k.slice(5)] = v;
  const naSilowni = silowniane.map((id) => ({ id, wariant: null })), wDomu = silowniane.map((id) => odpowiednikDomowy(plan, id, pamiec)).filter(Boolean);
  const [glowne, drugie] = miejsce === 'dom' ? [wDomu, naSilowni] : [naSilowni, wDomu];
  const zSeriami = new Set(lista(dane, 'serie').map((s) => s.cwiczenie)), wynik = [];
  for (const c of [...glowne, ...drugie.filter((x) => zSeriami.has(x.id))]) if (!wynik.some((x) => x.id === c.id)) wynik.push(c);
  return wynik;
}
export const ZAKRESY_WYKRESOW = ['4', '12', 'all'];

const zaokr1 = (x) => Math.round(x * 10) / 10;
const lista = (dane, nazwaListy) => (dane && Array.isArray(dane[nazwaListy]) ? dane[nazwaListy] : []);

/** Zakres dni wykresów: '4' i '12' to tyle tygodni wstecz razem z dzisiejszym dniem, 'all' zaczyna się od najwcześniejszego
 *  zapisu (oceny, wizyty albo check-inu). Nieznany zakres to 12 tygodni. */
export function zakresDni(dane, dzis, zakres) {
  if (zakres === 'all') {
    let od = dzis;
    for (const o of lista(dane, 'oceny')) if (o.dzien < od) od = o.dzien;
    for (const w of lista(dane, 'wizyty')) if (w.dzien < od) od = w.dzien;
    for (const c of listaCheckinow(dane)) if (c.tydzien < od) od = c.tydzien;
    return { od, do: dzis };
  }
  return { od: dodajDni(dzis, -((zakres === '4' ? 4 : 12) * 7 - 1)), do: dzis };
}

/** Ocena poranna dzień po dniu: { punkty: [{ dzien, ocena, flaga }], baza, progi: [{ y, nazwa }] }.
 *  Dzień z zaznaczonymi objawami, ale bez liczby, też jest punktem (ocena: null). Baza i progi to bieżące wartości
 *  z reguły oceny porannej; zanim baza powstanie, progów nie ma. */
export function seriaOcen(plan, dane, od, do_) {
  const punkty = lista(dane, 'oceny').filter((o) => o.dzien >= od && o.dzien <= do_ && (o.ocena != null || o.flaga === true))
    .sort((a, b) => (a.dzien < b.dzien ? -1 : 1)).map((o) => ({ dzien: o.dzien, ocena: o.ocena ?? null, flaga: o.flaga === true }));
  const r = plan.reguly.ocenaPoranna, baza = bazaOceny(plan, { ...dane, oceny: lista(dane, 'oceny') }).wartosc;
  return { punkty, baza, progi: baza == null ? [] : [{ y: baza + r.progRedukcji, nazwa: 'baza + ' + r.progRedukcji }, { y: baza + r.progSkrocenia, nazwa: 'baza + ' + r.progSkrocenia }] };
}

/** Średnia masy z porannych pomiarów, tydzień po tygodniu: [{ tydzien (poniedziałek), srednia, pomiary }].
 *  Tydzień, w którym zaczyna się albo kończy zakres, wchodzi w całości: jego średnia nie zależy od tego, skąd patrzymy. */
export function masaTygodniowo(dane, od, do_) {
  const start = poniedzialek(od), koniec = dodajDni(poniedzialek(do_), 6), grupy = new Map();
  for (const o of lista(dane, 'oceny')) {
    if (typeof o.masa !== 'number' || !Number.isFinite(o.masa) || o.dzien < start || o.dzien > koniec) continue;
    const t = poniedzialek(o.dzien);
    grupy.set(t, [...(grupy.get(t) || []), o.masa]);
  }
  return [...grupy.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([tydzien, m]) => ({ tydzien, srednia: zaokr1(m.reduce((a, b) => a + b, 0) / m.length), pomiary: m.length }));
}

/** Pomiary z check-inów (talia, ramie albo klatka): [{ tydzien, wartosc }], tylko tygodnie z wpisaną wartością. */
export function pomiary(dane, pole, od, do_) {
  const start = poniedzialek(od);
  return listaCheckinow(dane).filter((c) => pomiarZ(c, pole) != null && c.tydzien >= start && c.tydzien <= do_)
    .sort((a, b) => (a.tydzien < b.tydzien ? -1 : 1)).map((c) => ({ tydzien: c.tydzien, wartosc: pomiarZ(c, pole) }));
}

/** Historia ćwiczenia sesja po sesji, w podanym wariancie sprzętu albo w wariancie głównym ćwiczenia (`wariantGlowny`:
 *  ten z ciężkich sesji, a gdy ćwiczenia w nich nie ma, ten z największą liczbą wizyt):
 *  { id, wariant, nazwa, sprzet, jednostka, pominiete, sesje: [{ dzien, obciazenie, powtorzenia, srednio, sekundy, zakres, rir }] }.
 *  `obciazenie` to największe obciążenie w sesji (null bez obciążenia), `srednio` to powtórzenia albo sekundy średnio na
 *  serię, `zakres` to zakres z planu tamtej wizyty. Sesje w innej jednostce niż ostatnia (numer otworu zamiast kilogramów)
 *  nie dają się porównać na jednej osi: są pomijane i policzone w `pominiete`. Bez zapisanych serii: null. */
export function historiaCwiczenia(plan, dane, id, od, do_, wybrany = null) {
  const wszystkie = lista(dane, 'serie').filter((s) => s.cwiczenie === id && (wybrany == null || s.wariant === wybrany));
  if (!wszystkie.length) return null;
  const wariant = wybrany != null ? wybrany : wariantGlowny({ wizyty: lista(dane, 'wizyty'), serie: wszystkie }, id);
  const wizyty = new Map(lista(dane, 'wizyty').map((w) => [w.id, w])), grupy = new Map();
  // Ćwiczenie z ciężkiej sesji i z lżejszej wizyty L pod tym samym kluczem: historia idzie po ciężkich sesjach.
  for (const s of serieHistorii({ wizyty: lista(dane, 'wizyty'), serie: wszystkie }, id, wariant)) grupy.set(s.wizytaId, [...(grupy.get(s.wizytaId) || []), s]);
  const sesje = [...grupy.values()].map((serie) => {
    serie.sort((a, b) => a.nr - b.nr);
    const s0 = serie[0], obc = serie.map((s) => s.obciazenie).filter((x) => x != null), naCzas = serie.some((s) => s.sekundy != null);
    const powt = serie.map((s) => (s.sekundy != null ? s.sekundy : s.powtorzenia)).filter((x) => x != null);
    const w = wizyty.get(s0.wizytaId), poz = w && Array.isArray(w.pozycje) ? w.pozycje[s0.pozycja] : null, taSama = poz && poz.id === id && poz.wariant === wariant;
    return { dzien: s0.dzien, czas: Math.max(...serie.map((s) => s.czas || 0)), jednostka: obc.length ? (s0.jednostka || 'kg') : 'brak',
      obciazenie: obc.length ? Math.max(...obc) : null, powtorzenia: powt, srednio: powt.length ? zaokr1(powt.reduce((a, b) => a + b, 0) / powt.length) : null,
      sekundy: naCzas, zakres: taSama ? (poz.czas || poz.powt || null) : null, rir: serie.map((s) => s.rir).filter((x) => x != null) };
  }).sort((a, b) => (a.dzien < b.dzien ? -1 : a.dzien > b.dzien ? 1 : a.czas - b.czas));
  const jednostka = sesje[sesje.length - 1].jednostka, wZakresie = sesje.filter((s) => s.dzien >= od && s.dzien <= do_), zgodne = wZakresie.filter((s) => s.jednostka === jednostka);
  return { id, wariant, nazwa: nazwa({ id, wariant }), sprzet: nazwaWariantu(plan, id, wariant), jednostka, pominiete: wZakresie.length - zgodne.length,
    sesje: zgodne.map((s) => ({ dzien: s.dzien, obciazenie: s.obciazenie, powtorzenia: s.powtorzenia, srednio: s.srednio, sekundy: s.sekundy, zakres: s.zakres, rir: s.rir })) };
}

/** Partia ćwiczenia według planu 1–4 (dla serii, której rekord wizyty zniknął). */
function modulZPlanu(plan, idCwiczenia) {
  for (const s of plan.sesje) for (const p of s.pozycje || []) if (p.cwiczenie === idCwiczenia) return p.modul;
  return null;
}

/** Serie na partię w tygodniu (poniedziałek `tydzien`): [{ id, nazwa, zrobione, plan }].
 *  Zrobione to zapisane serie z tego tygodnia, przypisane do partii pozycji z wizyty. Plan w tygodniach 1–4 to tydzień
 *  z harmonogramu na jego poziomie: ciężkie sesje po kolei z kolejki, wizyty lekkie i domyślny Dom D we wtorek planu
 *  podstawowego od poziomu 3 (bez pozycji opcjonalnych), a w dniach, w których miejscem treningu był dom, ich zamienniki
 *  domowe; w planie 5–16 tabela objętości z planu dla trybu tygodnia.
 *  `opcje.od` to dzień pierwszego uruchomienia aplikacji: plan liczy się od niego, a tydzień, który skończył się
 *  wcześniej, nie ma ani planu, ani wierszy. */
export function serieNaPartie(plan, ustawieniaDzis, dane, tydzien, opcje = {}) {
  // Plan tygodnia bierze się z ustawień, które obowiązywały na jego koniec.
  const do_ = dodajDni(tydzien, 6), ustawienia = ustawieniaDnia(ustawieniaDzis, do_), wizyty = new Map(lista(dane, 'wizyty').map((w) => [w.id, w]));
  const odDnia = opcje.od && opcje.od > tydzien ? opcje.od : tydzien;
  if (odDnia > do_) return [];
  const wTygodniu = lista(dane, 'serie').filter((s) => s.dzien >= tydzien && s.dzien <= do_), zrobione = {};
  const pozycja = (s) => { const w = wizyty.get(s.wizytaId), p = w && Array.isArray(w.pozycje) ? w.pozycje[s.pozycja] : null; return p && p.id === s.cwiczenie ? p : null; };
  if (opcje.p516 && aktywny516(ustawienia, tydzien)) {
    const p516 = opcje.p516, tabela = objetoscTygodnia(p516, trybDnia(ustawienia, do_), tydzien516(tydzien, ustawienia.plan516Start).tydzien);
    for (const s of wTygodniu) {
      const p = pozycja(s), partia = (p && p.partia) || (s.slot && p516.slots[s.slot] ? p516.slots[s.slot].partia : null);
      if (partia) zrobione[partia] = (zrobione[partia] || 0) + 1;
    }
    const partie = [...Object.keys(tabela), ...Object.keys(zrobione).filter((k) => !(k in tabela))];
    return partie.map((k) => ({ id: k, nazwa: wielka(k), zrobione: zrobione[k] || 0, plan: tabela[k] || 0 }));
  }
  const wariant = ustawienia.wariant, poziom = poziomTygodnia(plan, ustawienia, { ...dane, wizyty: lista(dane, 'wizyty'), oceny: lista(dane, 'oceny') }, tydzienPlanu(tydzien, ustawienia.dataStartu));
  const kol = kolejka(plan, wariant), planowe = {};
  let poz = pozycjaWKolejce(plan, wariant, { wizyty: lista(dane, 'wizyty') }, odDnia, ustawienia.pierwszaCiezka);
  for (let i = 0; i < 7; i++) {
    const d = dodajDni(tydzien, i);
    if (d < odDnia) continue;
    const typ = typDnia(plan, wariant, d);
    // W domu to te same sesje w wersjach domowych: każda pozycja ma tyle samo serii co na siłowni, więc plan serii na
    // partię nie zależy od miejsca (dokument wersji domowych, 26.12.2026).
    const sesjaId = typ === 'ciezka' ? kol[poz++ % kol.length] : /_L\d$/.test(typ) ? typ : typ === 'chod' && wtorekDomD(wariant, d, poziom) ? 'DOM_D' : null;
    if (!sesjaId) continue;
    for (const c of pozycjeSesji(plan, sesjaPoId(plan, sesjaId), poziom, wariant)) if (!c.opcja) planowe[c.modul] = (planowe[c.modul] || 0) + c.serie;
  }
  for (const s of wTygodniu) {
    const p = pozycja(s), modul = (p && p.modul) || modulZPlanu(plan, s.cwiczenie);
    if (modul) zrobione[modul] = (zrobione[modul] || 0) + 1;
  }
  return plan.moduly.filter((m) => m.id !== 'M0' && (planowe[m.id] || zrobione[m.id])).map((m) => ({ id: m.id, nazwa: m.nazwa, zrobione: zrobione[m.id] || 0, plan: planowe[m.id] || 0 }));
}

/** Gdzie właściciel trenował w tygodniu według ustawień z każdego dnia: 'silownia', 'dom' albo 'oba' (zmiana w środku
 *  tygodnia). `odDnia`: dni sprzed pierwszego dnia aplikacji nie liczą się do planu tygodnia, więc i tutaj. */
export function miejsceTygodnia(ustawieniaDzis, tydzien, odDnia = null) {
  const miejsca = new Set();
  for (let i = 0; i < 7; i++) { const d = dodajDni(tydzien, i); if (!odDnia || d >= odDnia) miejsca.add(miejsceZ(ustawieniaDnia(ustawieniaDzis, d))); }
  return miejsca.size > 1 ? 'oba' : miejsca.has('dom') ? 'dom' : 'silownia';
}

/** Najmniejszy „czysty” krok osi (1, 2 albo 5 razy potęga dziesiątki) nie mniejszy od podanego. */
function ladnyKrok(surowy, calkowite) {
  const k = Math.pow(10, Math.floor(Math.log10(surowy)));
  const krok = [1, 2, 5, 10].map((m) => m * k).find((x) => x >= surowy * (1 - 1e-9));
  return calkowite ? Math.max(1, krok) : krok;
}
const czysto = (x) => Math.round(x * 1e6) / 1e6;

/** Skala osi wartości: { min, max, znaczniki }. Zakres obejmuje dane (i wartości `opcje.takze`, np. linie odniesienia),
 *  kończy się na czystych liczbach i ma najwyżej sześć znaczników. `od0` zaczyna oś od zera, `calkowite` nie schodzi
 *  poniżej kroku 1. Jeden punkt albo same równe wartości dostają zapas z obu stron. `minRozpietosc` poszerza oś wokół
 *  środka danych, żeby mała zmiana (np. 0,5 kg masy) nie wypełniała całej wysokości wykresu. */
export function skala(wartosci, opcje = {}) {
  const w = [...wartosci, ...(opcje.takze || [])].filter((x) => typeof x === 'number' && Number.isFinite(x));
  if (!w.length) return { min: 0, max: 1, znaczniki: [0, 1] };
  let lo = Math.min(...w), hi = Math.max(...w);
  if (opcje.od0) lo = Math.min(0, lo);
  const minR = opcje.minRozpietosc || 0;
  if (minR && hi - lo < minR) {
    const srodek = Math.round((lo + hi) / 2);
    lo = Math.min(lo, srodek - minR / 2); hi = Math.max(hi, srodek + minR / 2);
    if (opcje.od0 && lo < 0) { hi -= lo; lo = 0; }
  }
  if (lo === hi) {
    let min = Math.floor(lo), max = Math.ceil(hi);
    if (min === max) { min -= 1; max += 1; }
    if (opcje.od0 && min < 0) min = 0;
    const znaczniki = []; for (let x = min; x <= max; x++) znaczniki.push(x);
    return { min, max, znaczniki };
  }
  // Krok nie mniejszy niż ćwierć rozpiętości daje najwyżej pięć odcinków, czyli sześć znaczników.
  const krok = ladnyKrok((hi - lo) / 4, opcje.calkowite);
  const min = czysto(Math.floor(lo / krok + 1e-9) * krok), max = czysto(Math.ceil(hi / krok - 1e-9) * krok), ile = Math.round((max - min) / krok) + 1;
  return { min, max, znaczniki: Array.from({ length: ile }, (_, i) => czysto(min + i * krok)) };
}

/** Położenie dnia na osi czasu od `od` do `do_`: 0 to lewy brzeg, 1 prawy. Zakres jednego dnia stoi na środku. */
export function pozycjaX(dzien, od, do_) {
  const rozpietosc = roznicaDni(od, do_);
  return rozpietosc > 0 ? roznicaDni(od, dzien) / rozpietosc : 0.5;
}
/** Znaczniki osi czasu: poniedziałki z zakresu, przerzedzone do najwyżej `maks` (ostatni poniedziałek jest zawsze opisany).
 *  Gdy w zakresie nie ma dwóch poniedziałków, opisany jest pierwszy i ostatni dzień. Wynik: [{ dzien, x }]. */
export function osCzasu(od, do_, maks = 5) {
  if (roznicaDni(od, do_) <= 0) return [{ dzien: od, x: 0.5 }];
  const pon = [];
  for (let d = poniedzialek(od) === od ? od : dodajDni(poniedzialek(od), 7); d <= do_; d = dodajDni(d, 7)) pon.push(d);
  if (pon.length < 2) return [{ dzien: od, x: 0 }, { dzien: do_, x: 1 }];
  const co = Math.ceil(pon.length / maks);
  return pon.filter((_, i) => (pon.length - 1 - i) % co === 0).map((dzien) => ({ dzien, x: pozycjaX(dzien, od, do_) }));
}

/** Wynik jednej wizyty z historii ćwiczenia: „40 kg × 12, 11”, „nr 5 × 10”, „30, 35 s”. */
export function wynikSesji(h, s) { return wynikSerii({ obciazenie: s.obciazenie, jednostka: h.jednostka, powtorzenia: s.powtorzenia }) + (s.sekundy ? ' s' : ''); }
