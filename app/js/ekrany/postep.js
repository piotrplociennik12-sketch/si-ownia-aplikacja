// Karta Postęp: niedzielny check-in i wykresy ze specyfikacji (sekcja 5). Kolejność od tego, co jest celem w aplikacji
// (trend w czterech głównych ćwiczeniach), przez serie na partię i ocenę poranną, po masę i obwody, które są tylko
// wykresami (decyzja 8 z 15.12.2026). Reguły i liczby są w logika/checkin.js i logika/wykresy.js.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, ustawUi, otworzArkusz } from '../stan.js';
import { dane } from '../baza/magazyn.js';
import * as W from '../wizyta.js';
import * as C from '../checkin.js';
import { liczba } from '../logika/tekst.js';
import { nazwa, NAZWY } from '../logika/nazwy.js';
import { ostatnieSerie } from '../logika/progresja.js';
import { dodajDni, poniedzialek, dzienTygodnia } from '../logika/czas.js';
import { ustawieniaDnia, miejsceZ } from '../logika/historia.js';
import { aktywny516 } from '../logika/plan516.js';
import { zakresDni, historiaCwiczenia, serieNaPartie, miejsceTygodnia, kluczoweDla, ZAKRESY_WYKRESOW } from '../logika/wykresy.js';
import { listaCheckinow, opisPomiarow, zakresTygodnia } from '../logika/checkin.js';
import { miary, kartaBezWykresu } from '../komponenty/wykres.js';
import { wykresOcen, wykresMasy, wykresTalii, wykresPomiaru, punktyPomiaru, wykresCwiczenia, wynikSesji, dzienSlownie, tydzienOd } from '../komponenty/wykresy-postepu.js';
import { ikona } from '../komponenty/ikony.js';
import { dataSlownie } from './dzis.js';
import { przypomnienieOKopii } from './po.js';

const ETYKIETY_ZAKRESU = { 4: '4 tygodnie', 12: '12 tygodni', all: 'Całość' };
const OD_POCZATKU = '0000-01-01';
/** Ile tygodni wstecz pokazuje lista check-inów (starsze zostają na liście tylko wtedy, gdy mają zapisany check-in). */
const TYGODNI_NA_LISCIE = 16;
const tytulTygodnia = (numer) => (numer >= 1 ? 'Tydzień ' + numer : 'Rozruch');
const zakresWykresow = () => (ZAKRESY_WYKRESOW.includes(stan.ui.zakres) ? stan.ui.zakres : '12');

// ---------- check-in ----------
/** Przypomnienie o przeglądzie: stoi w karcie check-inu, gdy ten check-in kończy tydzień 2 albo 4 planu. */
function przypomnieniePrzegladu() {
  const ile = C.przegladDzis();
  if (!ile) return nothing;
  return html`<div class="hint kop-przyp" data-przeglad-karta>${ikona('chart', 20)}<span class="grow">Koniec tygodnia ${ile}: czas na przegląd po ${ile} tygodniach.</span>
    <button class="chip" @click=${() => C.otworzPrzeglad(ile)}>Otwórz przegląd</button></div>`;
}
/** Karta na górze: check-in czeka (niedziela i trzy dni zapasu) albo jest już zapisany. Poza tym oknem karty nie ma. */
function kartaCheckinu() {
  const s = C.stanDzis();
  if (!s.tydzien || (!s.doZrobienia && !s.zapisany)) return nothing;
  const tytul = s.numer >= 1 ? 'Check-in tygodnia ' + s.numer : 'Check-in z rozruchu';
  if (s.zapisany) {
    return html`<section class="card ci-karta" data-checkin-karta><div class="stack" style="gap:4px"><h2 class="t-h3">${tytul} zapisany</h2><p class="t-sub">${opisPomiarow(C.zapisany(s.tydzien))}</p></div>
      <div class="chips"><button class="chip" @click=${() => C.kopiuj(s.tydzien)}>Kopiuj do rozmowy</button><button class="chip" @click=${() => C.otworz(s.tydzien)}>Zmień</button></div>
      ${przypomnieniePrzegladu()}${przypomnienieOKopii()}</section>`;
  }
  const p = C.pomiary(s.tydzien), obwody = p.ramie.teraz || p.klatka.teraz;
  const opis = s.zalegly ? 'Za miniony tydzień jeszcze go nie ma. Liczby tygodnia są policzone, ' + (p.talia.teraz ? 'zostaje talia i uwagi.' : 'zostają uwagi.')
    : (p.talia.teraz ? 'Talia, uwagi i liczby tygodnia w jednym miejscu.' : 'Uwagi i liczby tygodnia w jednym miejscu.') + (obwody ? ' W tym tygodniu także ramię i klatka.' : '');
  return html`<section class="card ci-karta" data-checkin-karta><div class="stack" style="gap:4px"><h2 class="t-h3">${tytul}</h2><p class="t-sub">${opis}</p></div>
    <button class="btn btn-primary" @click=${() => C.otworz(s.tydzien)}>Zrób check-in</button>${przypomnieniePrzegladu()}</section>`;
}
/** Lista tygodni planu od bieżącego wstecz: każdy otwiera swój check-in (do zrobienia, do zmiany albo do uzupełnienia).
 *  Tydzień rozruchu i tygodnie starsze niż limit są na liście tylko wtedy, gdy mają zapisany check-in. */
function listaCheckinowTygodni() {
  const d = W.dzis(), biezacy = poniedzialek(d), s = C.stanDzis(), zapisane = listaCheckinow(dane).map((c) => c.tydzien);
  const pierwszy = poniedzialek(W.pierwszyDzien() || d), tygodnie = new Set(zapisane);
  for (let t = biezacy, n = 0; t >= pierwszy && n < TYGODNI_NA_LISCIE; t = dodajDni(t, -7), n++) if (C.numer(t) >= 1) tygodnie.add(t);
  const stanTygodnia = (t) => {
    const c = C.zapisany(t);
    if (c) return 'zapisany, ' + opisPomiarow(c);
    if (t === biezacy) return dzienTygodnia(d) === 6 ? 'do zrobienia dziś' : 'trwa, check-in w niedzielę';
    return s.tydzien === t && s.doZrobienia ? 'brak, do zrobienia do środy' : 'brak';
  };
  const wiersze = [...tygodnie].sort().reverse();
  return html`<section class="stack" style="gap:4px" data-checkiny><h2 class="t-h3">Check-iny</h2>
    ${wiersze.length ? html`<div class="proofs">${wiersze.map((t) => html`<button class="proof proof-btn ci-wiersz" @click=${() => C.otworz(t)}>
      <span>${tytulTygodnia(C.numer(t))}</span><span class="t-cap">${zakresTygodnia(t, dodajDni(t, 6))}</span><small>${stanTygodnia(t)}</small></button>`)}</div>`
      : html`<p class="t-sub">Pierwszy check-in wypada w niedzielę tygodnia 1.</p>`}
    ${C.przegladDostepny() ? html`<button class="btn btn-second" style="margin-top:10px" data-przeglad-wejscie @click=${() => C.otworzPrzeglad()}>Przegląd po 2 i 4 tygodniach</button>` : nothing}</section>`;
}

// ---------- ćwiczenia ----------
function sekcjaCwiczen(z) {
  // Ćwiczenia idą po miejscu treningu: w domu wersje domowe czterech głównych; ćwiczenia z drugiego miejsca zostają
  // na liście, gdy mają zapisane serie (historia z siłowni nie znika po przejściu do domu i odwrotnie).
  const kluczowe = kluczoweDla(stan.plan, miejsceZ(W.ustawieniaPlanu()), dane), nazwaK = (x) => (x.wariant ? nazwa(x) : NAZWY[x.id]);
  const tytul = kluczowe.length === 4 ? 'Cztery główne ćwiczenia' : 'Główne ćwiczenia';
  const lista = kluczowe.map((k) => ({ id: k.id, nazwa: nazwaK(k), h: historiaCwiczenia(stan.plan, dane, k.id, z.od, z.do), calosc: historiaCwiczenia(stan.plan, dane, k.id, OD_POCZATKU, z.do) }));
  if (lista.every((x) => !x.calosc)) {
    return html`<section class="stack" style="gap:10px" data-sekcja="cwiczenia"><h2 class="t-h3">${tytul}</h2>
      <p class="empty">Wykres ciężaru i powtórzeń pojawia się po drugiej wizycie z danym ćwiczeniem: ${lista.map((x) => x.nazwa).join(', ')}.</p></section>`;
  }
  const zWykresem = lista.filter((x) => x.h && x.h.sesje.length >= 2), reszta = lista.filter((x) => !zWykresem.includes(x));
  // Zdanie przy ćwiczeniu bez wykresu mówi, czego brakuje: wizyt w ogóle, wizyt w wybranym zakresie albo drugiej wizyty.
  const stanBez = (x) => {
    if (!x.calosc) return 'brak zapisanych serii';
    if (!x.h || !x.h.sesje.length) return 'brak wizyt w tym zakresie';
    const jedna = 'jedna wizyta: ' + wynikSesji(x.h, x.h.sesje[0]) + ', ' + dzienSlownie(x.h.sesje[0].dzien) + '.';
    if (x.calosc.sesje.length >= 2) return 'w tym zakresie ' + jedna + ' Szerszy zakres pokaże wykres.';
    return jedna + (x.calosc.pominiete ? ' Pozostałe wizyty są zapisane w innej jednostce.' : ' Wykres po drugiej.');
  };
  return html`<section class="stack" style="gap:10px" data-sekcja="cwiczenia"><h2 class="t-h3">${tytul}</h2>
    ${zWykresem.map((x) => wykresCwiczenia(x.h, 'cw-' + x.id))}
    ${reszta.length ? html`<div class="proofs">${reszta.map((x) => html`<div class="proof"><span>${x.h ? x.h.nazwa : x.nazwa}</span><span class="v num"></span><small>${stanBez(x)}</small></div>`)}</div>` : nothing}
  </section>`;
}

// ---------- serie na partię ----------
function sekcjaPartii() {
  const d = W.dzis(), u = W.ustawieniaPlanu(), pierwszy = W.pierwszyDzien(), opcje = { p516: stan.plan516, od: pierwszy }, ten = poniedzialek(d);
  // Poprzedni tydzień ma sens tylko wtedy, gdy aplikacja wtedy działała: inaczej plan byłby porównany z niczym.
  const maPoprzedni = serieNaPartie(stan.plan, u, dane, dodajDni(ten, -7), opcje).length > 0;
  const poprzedni = maPoprzedni && stan.ui.partie === 'poprzedni', tydz = dodajDni(ten, poprzedni ? -7 : 0);
  const wiersze = serieNaPartie(stan.plan, u, dane, tydz, opcje), uTygodnia = ustawieniaDnia(u, dodajDni(tydz, 6)), numer = C.numer(tydz);
  const nowy = !!stan.plan516 && aktywny516(uTygodnia, tydz);
  // W domu to te same sesje w wersjach domowych, z tą samą liczbą serii na partię; podpis mówi, że plan jest ten sam.
  const gdzie = nowy ? 'silownia' : miejsceTygodnia(u, tydz, pierwszy), codzienny = uTygodnia.wariant === 'codzienny';
  const zHarmonogramu = codzienny ? 'ciężkie sesje i wizyty lekkie z harmonogramu' : 'ciężkie sesje z harmonogramu';
  const skad = nowy ? 'objętość z planu na tygodnie 5–16'
    : gdzie === 'dom' ? zHarmonogramu + ', w wersji domowej (tyle samo serii co na siłowni)'
      : gdzie === 'oba' ? zHarmonogramu + '; wersja domowa ma tyle samo serii co siłowniana' : zHarmonogramu;
  // Plan 1–4 liczy się od dnia instalacji; tabela objętości planu 5–16 jest na cały tydzień, więc tam dopisku nie ma.
  const odInstalacji = !nowy && pierwszy && pierwszy > tydz && pierwszy <= dodajDni(tydz, 6) ? ' od dnia instalacji aplikacji (' + dzienSlownie(pierwszy) + ')' : '';
  const wybor = (klucz, etykieta) => html`<button aria-pressed=${poprzedni === (klucz === 'poprzedni')} @click=${() => ustawUi({ partie: klucz })}>${etykieta}</button>`;
  return html`<section class="wykres" data-wykres="partie">
    <div class="wyk-glowa"><h3 class="t-h3">Serie na partię</h3></div>
    ${maPoprzedni ? html`<div class="seg" role="group" aria-label="Tydzień">${wybor('ten', 'Ten tydzień')}${wybor('poprzedni', 'Poprzedni')}</div>` : nothing}
    ${wiersze.length ? miary(wiersze) : html`<p class="t-sub">Na ten tydzień plan nie ma serii.</p>`}
    <p class="t-cap">${numer >= 1 ? 'Plan tygodnia ' + numer : 'Plan rozruchu'}${odInstalacji}: ${skad}.</p>
  </section>`;
}

// ---------- ramię i klatka ----------
/** Ramię i klatka są mierzone co cztery tygodnie, więc ich wykres nie zależy od przełącznika zakresu: zawsze idzie od
 *  pierwszego pomiaru. W czterech tygodniach zmieściłby się najwyżej jeden punkt. */
function sekcjaObwodow(z) {
  const caly = { od: OD_POCZATKU, do: z.do };
  const pola = [['ramie', 'Ramię'], ['klatka', 'Klatka']].map(([klucz, tytul]) => ({ klucz, tytul, ...punktyPomiaru(dane, caly, klucz) }));
  const wykresy = pola.filter((p) => p.m.length >= 2), kafle = pola.filter((p) => p.m.length < 2);
  const kafel = (p) => html`<div class="wyk-kafel"><span class="t-label">${p.tytul}</span>
    ${p.m.length ? html`<b class="num">${liczba(p.m[0].wartosc)} cm</b><small>${tydzienOd(p.m[0].tydzien)}</small>` : html`<small>brak pomiaru</small>`}</div>`;
  return html`${wykresy.map((p) => wykresPomiaru(p.m, p.klucz, p.tytul))}
    ${!kafle.length ? nothing : kafle.length === 2 && kafle.every((p) => !p.m.length)
      ? kartaBezWykresu({ id: 'obwody', tytul: 'Ramię i klatka', tekst: 'Wpisujesz je w check-inie co 4 tygodnie. Wykres pojawi się po drugim pomiarze.' })
      : html`<section class="wykres" data-wykres="obwody"><div class="wyk-glowa"><h3 class="t-h3">${kafle.length === 2 ? 'Ramię i klatka' : kafle[0].tytul}</h3></div>
        <div class="wyk-kafle">${kafle.map(kafel)}</div><p class="t-cap">Co 4 tygodnie, w check-inie. Wykres pojawi się po drugim pomiarze.</p></section>`}`;
}

// ---------- ostatnie wyniki ----------
function ostatnieWyniki() {
  const klucze = [...new Set(dane.serie.map((s) => s.cwiczenie + ':' + s.wariant))];
  return klucze.map((k) => { const [id, wariant] = k.split(':'); return { id, wariant, o: ostatnieSerie(dane, id, wariant, null) }; })
    .filter((x) => x.o).sort((a, b) => (a.o.dzien < b.o.dzien ? 1 : a.o.dzien > b.o.dzien ? -1 : a.id < b.id ? -1 : 1));
}
function wynik(o) {
  const s0 = o.serie[0], ile = o.serie.map((s) => (s.sekundy != null ? s.sekundy + ' s' : s.powtorzenia)).join(', ');
  if (s0.jednostka === 'brak' || s0.obciazenie == null) return { v: ile, pod: '' };
  return { v: (s0.jednostka === 'otwor' ? 'nr ' + liczba(s0.obciazenie) : liczba(s0.obciazenie) + ' kg'), pod: ', powtórzenia: ' + ile };
}

export function ekranPostep() {
  const wyniki = ostatnieWyniki(), zakres = zakresWykresow(), z = zakresDni(dane, W.dzis(), zakres);
  // Przełącznik zakresu pojawia się razem z pierwszymi danymi: wcześniej nie ma czego zawężać.
  const saDane = dane.oceny.length + dane.serie.length + listaCheckinow(dane).length > 0;
  return html`<section class="view view-postep">
    <header class="pagehead"><h1 class="t-title">Postęp</h1></header>
    ${kartaCheckinu()}
    ${saDane ? html`<div class="seg" data-zakres role="group" aria-label="Zakres wykresów">${ZAKRESY_WYKRESOW.map((k) => html`<button aria-pressed=${zakres === k} @click=${() => ustawUi({ zakres: k, wyk: {} })}>${ETYKIETY_ZAKRESU[k]}</button>`)}</div>` : nothing}
    ${sekcjaCwiczen(z)}
    ${sekcjaPartii()}
    ${wykresOcen(stan.plan, dane, z)}
    ${wykresMasy(dane, z)}
    ${wykresTalii(dane, z)}
    ${sekcjaObwodow(z)}
    ${listaCheckinowTygodni()}
    <section class="stack" style="gap:4px" data-wyniki><h2 class="t-h3">Ostatni wynik w każdym ćwiczeniu</h2>
      ${wyniki.length ? html`<div class="proofs">${wyniki.map((x) => { const w = wynik(x.o); return html`<button class="proof proof-btn" @click=${() => otworzArkusz({ typ: 'historia', id: x.id, wariant: x.wariant })}><span>${nazwa(x)}</span><span class="v num">${w.v}</span><small>${dataSlownie(x.o.dzien)}${w.pod}</small></button>`; })}</div>
        <p class="t-cap">Dotknij ćwiczenia, żeby zobaczyć jego historię.</p>`
        : html`<p class="empty">Wyniki pojawią się po pierwszej wizycie z zapisanymi seriami. Od drugiej wizyty aplikacja podpowiada te same ciężary.</p>`}
    </section>
  </section>`;
}
