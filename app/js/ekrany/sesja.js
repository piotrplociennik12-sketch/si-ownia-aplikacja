// Ekran wizyty (decyzje 6C, 7D, 8B, 9C, 17B, 18B): jedno ćwiczenie na ekranie i pasek postępu, który otwiera listę;
// ciężar gotowy, przy powtórzeniach minus i plus, jeden duży przycisk; przerwa jako pierścień w miejscu przycisku.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, teraz, idz, otworzArkusz } from '../stan.js';
import { dane } from '../baza/magazyn.js';
import * as W from '../wizyta.js';
import { liczba, mmss, przerwaTxt, zakres, wielka, mala } from '../logika/tekst.js';
import { nazwa, nazwaWariantu, NAZWY, maMaszyne, WOLNE_WSTAWANIE_516, krokiWariantu, zNazwami } from '../logika/nazwy.js';
import { komunikatCwiczenia, sprzetPrzedSeria, bezpieczenstwoPrzedTreningiem, wstawanieDomowe } from '../logika/dom14.js';
import { planowa } from '../logika/zamienniki.js';
import { nazwaSesji } from '../logika/plan516.js';
import { ikona } from '../komponenty/ikony.js';
import { cel, maszyna } from '../komponenty/wspolne.js';

const OBWOD = 276.5;      // obwód pierścienia timera w jednostkach rysunku (2π · 44)

function stanK(w, k) { return W.zrobiona(w, w.kolej[k]) ? 'done' : (k === w.roboczy.i ? 'cur' : ''); }
function naglowekSesji(w, zPaskiem) {
  const gdzie = 'Ćwiczenie ' + (w.roboczy.i + 1) + ' z ' + w.kolej.length, nazwaS = w.tryb === 'skrot' ? 'Wersja skrócona' : w.nazwa;
  const srodek = zPaskiem
    ? html`<button class="prog" aria-label=${gdzie + '. Pokaż listę ćwiczeń'} @click=${() => otworzArkusz({ typ: 'lista' })}><span class="prog-bars">${w.kolej.map((_, k) => html`<i class=${stanK(w, k)}></i>`)}</span><small>${gdzie}, dotknij, aby zobaczyć listę</small></button>`
    : html`<div class="prog"><small>${nazwaS}, ${w.pozycje.length ? 'rozgrzewka' : 'bez ćwiczeń siłowych'}</small></div>`;
  return html`<header class="sess-head"><button class="icon-btn" aria-label="Wróć do ekranu Dziś" @click=${() => idz('dzis')}>${ikona('x')}</button>${srodek}</header>`;
}

// ---------- bieżnia ----------
function bieznia(w) {
  const r = w.rozgrzewka, sek = Math.max(0, (teraz() - r.start) / 1000), walking = r.co === 'Walking pad', b = stan.plan.bezpieczenstwo;
  // Zadanie zero (zdjęcia i ustawienia maszyn) dotyczy siłowni; w domu nie ma czego fotografować.
  const pierwszyRaz = !dane.maszyny.length && w.pozycje.length > 0 && w.miejsce !== 'dom' && w.rodzaj !== 'dom';
  // W domu: sprzęt, który dokument wersji domowych każe sprawdzić przed treningiem (wieża), o ile dzisiejsze ćwiczenia go używają.
  const sprzet = w.miejsce === 'dom' && stan.plan.dom ? bezpieczenstwoPrzedTreningiem(stan.plan, w.kolej.map((i) => w.pozycje[i])) : [];
  return html`<section class="view view-sesja">${naglowekSesji(w, false)}
    <div class="ex-title"><h1 class="t-h2">${r.co}</h1><p class="t-sub">${zakres(r.minuty)} min${r.predkosc ? ', ' + liczba(r.predkosc[0]) + '–' + liczba(r.predkosc[1]) + ' km/h' : ''}. Tempo, przy którym możesz swobodnie rozmawiać.</p></div>
    <div class="timer"><div class="ring"><svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="44"/><circle class="arc" cx="50" cy="50" r="44" stroke-dasharray=${OBWOD} stroke-dashoffset=${OBWOD * (1 - Math.min(1, sek / (r.minuty[1] * 60)))}/></svg>
      <div class="ring-in"><span class="tval num" data-fit>${mmss(sek)}</span><span class="tsub">cel: ${zakres(r.minuty)} min</span></div></div></div>
    ${pierwszyRaz ? html`<div class="hint first">${ikona('cam')}<span>Zadanie zero: po bieżni obejdź strefę maszyn. Przy każdym ćwiczeniu przypomnę o zdjęciu maszyny i zapisaniu ustawienia.</span></div>` : nothing}
    <div class="hint">${ikona('warn')}<span>${walking ? 'Na koniec zwolnij na 1–2 min, zamiast schodzić od razu.' : w.schlodzenie ? 'Zwolnij do marszu na ' + W.schlodzenieMin(w) + ' min, zamiast schodzić od razu.' : b.poBiezni} ${b.bieznia}</span></div>
    ${sprzet.length ? html`<div class="hint sprzet">${ikona('info')}<span>${sprzet.join(' ')}</span></div>` : nothing}
    <button class="btn btn-primary" @click=${() => W.biezniaZrobiona()}>${walking ? 'Walking pad zrobiony' : 'Bieżnia zrobiona'}</button>
    <button class="btn-quiet" @click=${() => W.bieznieOdNowa()}>${ikona('timer', 18)}<u>Dopiero zaczynam: licz od teraz</u></button>
    <p class="t-cap">${b.przerwijNatychmiast}</p>
  </section>`;
}

// ---------- zapis serii ----------
/** Dopisek, gdy punkt odniesienia pochodzi z innej sesji niż dzisiejsza, np. „ (Sesja A)” w wizycie lekkiej. */
function innaSesja(w, o) {
  if (o.taSamaSesja !== false || !o.sesja) return '';
  const n = nazwaSesji(stan.plan, stan.plan516, o.sesja);
  return n ? ' (' + n + ')' : '';
}
function stepper(pole, wartosc, jednostka) {
  return html`<div class="stepper"><button aria-label="Mniej" @click=${() => W.krok(pole, -1)}>${ikona('minus')}</button><span class="val num" data-fit>${wartosc}${jednostka ? html`<small>${jednostka}</small>` : nothing}</span><button aria-label="Więcej" @click=${() => W.krok(pole, 1)}>${ikona('plus')}</button></div>`;
}
/** Główny przycisk serii. Jest etykietą ukrytego systemowego przełącznika, bo tylko tak iOS daje stuknięcie przy dotknięciu. */
function przyciskSerii(w, ostatniaWizyty) {
  const zapisz = () => { if (W.zapiszSerie() === 'brak-ciezaru') otworzArkusz({ typ: 'korekta', zapis: true }); };
  return html`<label class="btn btn-primary setbtn hapl" role="button" tabindex="0" @keydown=${(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zapisz(); } }}>
    <input type="checkbox" switch class="hapi" tabindex="-1" aria-hidden="true" @change=${zapisz}>Zrobione<small>${ostatniaWizyty ? 'to ostatnia seria wizyty' : 'przerwa ' + przerwaTxt(W.przerwaPoSerii(w)) + ' ruszy sama'}</small></label>`;
}
function seriaTxt(s) {
  const ileTxt = s.sekundy != null ? s.sekundy + ' s' : '× ' + s.powtorzenia;
  if (s.jednostka === 'brak') return s.sekundy != null ? s.sekundy + ' s' : '× ' + s.powtorzenia;
  return (s.jednostka === 'otwor' ? 'nr ' : '') + liczba(s.obciazenie) + ' ' + ileTxt;
}
function cofnijBtn() { return html`<button class="btn-quiet" @click=${() => W.cofnijSerie()}>${ikona('undo', 18)}<u>Cofnij zapis serii</u></button>`; }
/** RIR dotyczy ostatnio zapisanej serii; w przerwie przed następną maszyną jest to seria poprzedniego ćwiczenia. */
function rirBlok(w) {
  const o = w.roboczy.ost; if (!o) return nothing;
  const s = dane.serie.find((x) => x.id === o.seriaId); if (!s || w.pozycje[o.pozycja].rir == null) return nothing;
  const inne = o.pozycja !== W.biezacyIdx(w);
  return html`<div class="rir"><span class="t-label">Ile zostało w zapasie?${inne ? ' Ostatnia seria: ' + mala(nazwa({ id: s.cwiczenie, wariant: s.wariant })) + '.' : ''}</span>
    <div class="rir-opts">${[1, 2, 3, 4, 5].map((n) => html`<button class="num" aria-pressed=${s.rir === n} aria-label=${'RIR ' + n + (n === 5 ? ' lub więcej' : '')} @click=${() => W.ustawRir(n)}>${n}${n === 5 ? '+' : ''}</button>`)}</div></div>`;
}
/** Co zrobić po osiągnięciu górnej granicy we wszystkich seriach. Na siłowni ciężar idzie poziom wyżej. W domu kolejność
 *  kroków podaje dokument wersji domowych: w planie 1–4 każda pozycja ma własną (pierwszy krok, powtórzenia, jest już
 *  zrobiony), w planie 5–16 obowiązuje kolejność ogólna (decyzja 3 dokumentu). */
function progresja(w, c) {
  const od = 'od ' + (c.czas ? c.czas[0] + ' s' : c.powt[0] + ' powtórzeń');
  if (c.dom && c.progresja) {
    const kroki = c.progresja.split('→').map((x) => zNazwami(x.trim())).filter(Boolean);
    if (kroki.length < 2) return 'Z planu: ' + kroki.join('') + '.';
    return 'Kolejny krok z planu: ' + kroki[1] + (kroki.length > 2 ? ' (potem: ' + kroki.slice(2).join(', ') + ')' : '') + '.';
  }
  const wDomu = c.slot && w.miejsce === 'dom' && stan.plan.dom ? stan.plan.dom.progresja : null;
  return wDomu ? 'W domu plan podaje kolejność: ' + wDomu.slice(1, 4).join('; potem ') + '.' : 'Dziś ciężar o jeden poziom wyżej, ' + od + '.';
}
function kontrolkaSerii(w, c, v) {
  const idx = W.biezacyIdx(w), zrobione = W.seriePozycji(w, idx).length, ost = w.roboczy.ost;
  if (zrobione >= c.serie) {
    const k = W.nastepnyK(w), nx = k >= 0 ? w.pozycje[w.kolej[k]] : null, moje = ost && ost.pozycja === idx;
    return html`<div class="target"><p class="t-h3">${nx ? 'To ćwiczenie jest zrobione.' : 'Wszystkie serie zrobione.'}</p>${moje ? rirBlok(w) : nothing}
      <button class="btn btn-primary" @click=${() => (nx ? W.dalej() : W.zakoncz())}>${nx ? 'Dalej: ' + nazwa(nx) : 'Zakończ wizytę'}</button>${moje ? cofnijBtn() : nothing}</div>`;
  }
  const o = v.ostatnie;
  let podpis;
  if (o) podpis = 'Ostatnio' + innaSesja(w, o) + ': ' + (c.bezObc ? '' : (o.serie[0].jednostka === 'otwor' ? 'otwór nr ' + liczba(o.serie[0].obciazenie) : liczba(o.serie[0].obciazenie) + ' kg') + ' × ') + o.serie.map((s) => (s.sekundy != null ? s.sekundy + ' s' : s.powtorzenia)).join(', ');
  else if (zrobione) podpis = '';
  else if (c.bezObc) podpis = c.czas ? 'Bez ciężaru: zapisujesz sekundy utrzymania.' : 'Bez dokładanego ciężaru: zapisujesz powtórzenia.';
  else podpis = 'Pierwszy raz: dobierz ciężar, przy którym ' + (c.powt ? zakres(c.powt) + ' powtórzeń' : zakres(c.czas) + ' s') + (c.rir != null ? ' zostawia zapas ' + c.rirTxt : ' robisz bez pośpiechu') + '.';
  const etykieta = 'Seria ' + (zrobione + 1) + ' z ' + c.serie + (c.naStrone ? ' na stronę' : '') + ', cel ' + cel(c) + (c.rirTxt ? ', RIR ' + c.rirTxt : '');
  const ileEtykieta = c.czas ? 'sekundy' : 'powtórzenia';
  let cialo;
  if (c.bezObc) cialo = html`<div class="steprow"><span class="t-label">${wielka(ileEtykieta)}</span>${stepper('ile', v.ile, c.czas ? 's' : '')}</div>`;
  else {
    const otwor = v.jednostka === 'otwor', brak = v.obciazenie == null, opis = (otwor ? 'Numer otworu' : 'Ciężar') + ': ' + (brak ? 'brak' : liczba(v.obciazenie) + (otwor ? '' : ' kg')) + '. Dotknij, aby zmienić';
    cialo = html`<div class="nums">
      <button class="numbox ${brak ? 'brak' : ''}" aria-label=${opis} @click=${() => otworzArkusz({ typ: 'korekta' })}><span class="lab">${otwor ? 'numer otworu' : 'ciężar'}</span><span class="val num" data-fit>${liczba(v.obciazenie)}${otwor ? nothing : html`<small>kg</small>`}</span></button>
      <div class="steprow"><span class="t-label">${ileEtykieta}</span>${stepper('ile', v.ile, c.czas ? 's' : '')}</div></div>`;
  }
  return html`<div class="target"><div class="target-top"><span class="t-label">${etykieta}</span></div>${cialo}${przyciskSerii(w, zrobione + 1 >= c.serie && w.kolej.every((x, k) => k === w.roboczy.i || W.zrobiona(w, x)))}
    ${v.podnies ? html`<p class="t-sub"><b class="accent">Ostatnio górna granica we wszystkich seriach.</b> ${progresja(w, c)}</p>` : nothing}
    ${podpis ? html`<p class="t-cap">${podpis}</p>` : nothing}</div>`;
}

// ---------- przerwa ----------
function pierscienPrzerwy(w, c) {
  const p = w.roboczy.przerwa, zostalo = Math.max(0, (p.do - teraz()) / 1000), n = W.seriePozycji(w, W.biezacyIdx(w)).length;
  const potem = n < c.serie ? 'potem seria ' + (n + 1) + ' z ' + c.serie : 'potem koniec';
  return html`<div class="timer"><div class="ring"><svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="44"/><circle class="arc" cx="50" cy="50" r="44" stroke-dasharray=${OBWOD} stroke-dashoffset=${OBWOD * (1 - zostalo / p.razem)}/></svg>
    <div class="ring-in"><span class="tval num" data-fit>${mmss(zostalo)}</span><span class="tsub">${potem}</span></div></div>
    ${rirBlok(w)}
    <div class="timer-actions"><button class="btn btn-second" @click=${() => W.plus15()}>+15 s</button><button class="btn btn-second" @click=${() => W.pominPrzerwe()}>${ikona('skip', 20)}Pomiń</button></div>
    ${cofnijBtn()}</div>`;
}

// ---------- ćwiczenie ----------
/** Przypomnienie o powolnym wstawaniu: po poprzednim ćwiczeniu (właśnie z niego wstajesz), po bieżącym albo po obu.
 *  Jedno pole, żeby to samo zdanie nie stało na ekranie dwa razy. */
function powolneWstawanie(c, poprz, l) {
  // „Najpierw usiądź” dotyczy ćwiczeń w leżeniu i klęku; po przysiadach stoi się już na nogach.
  const teraz_ = !!poprz && wolneWstawanie(poprz) && !poPrzysiadzie(poprz) && !l.length, potem = wolneWstawanie(c), tekst = stan.plan.bezpieczenstwo.wolneWstawanie.tekst;
  if (!teraz_ && !potem) return nothing;
  const zdanie = teraz_ ? tekst + (!potem ? '' : poPrzysiadzie(c) ? ' Po tej serii też wstawaj powoli.' : ' Tak samo po tej serii.')
    : c.id === 'T12' ? 'Po serii wstawaj powoli; po suwnicy zawroty są najbardziej prawdopodobne.'
      : poPrzysiadzie(c) ? 'Po serii wstawaj powoli.' : 'Po serii wstawaj powoli: najpierw usiądź na 3–5 s.';
  return html`<div class="hint">${ikona('warn')}<span>${zdanie}</span></div>`;
}
/** Wskazówki nad przyciskiem serii, w jednym polu, żeby główny przycisk został na ekranie bez przewijania także
 *  pierwszego dnia. Przed pierwszą serią pozycji: zadanie zero (pierwszy raz na maszynie) i seria rozgrzewkowa.
 *  Przed pierwszą serią tym ćwiczeniem (`lTego` jest puste także po zamianie w trakcie pozycji): uwagi z planu.
 *  Przed każdą serią: własne tempo i warunek końca serii, bo bez nich ćwiczenia nie da się zrobić zgodnie z planem. */
function wskazowki(c, m, v, l, lTego, przerwa) {
  if (przerwa) return nothing;
  const pierwszyRaz = !l.length && !m && maMaszyne(c) && !v.ostatnie, zdania = [];
  const domowa = !!c.dom;
  if (pierwszyRaz) zdania.push('Pierwszy raz na tej maszynie: dotknij „Ustawienie”, zrób zdjęcie z tabliczką i zapisz numer otworu.');
  if (!l.length && c.rozgrzewkowa) zdania.push('Najpierw seria rozgrzewkowa z ok. połową ciężaru; jej nie zapisujesz.');
  const pierwszaTym = !lTego.length;
  // Uwagi z planu 5–16: do tej pozycji sesji (np. „wariant lżejszy niż w A/C”) i do wariantu ćwiczenia („łokieć do biodra”).
  // Sama informacja o wariancie domyślnym i o superserii nie jest wskazówką: pierwszą widać po ćwiczeniu, drugą w podtytule.
  const zSesji = c.uwagaSesji && !/^superseria/.test(c.uwagaSesji) && !/^domyślnie T\d\d$/.test(c.uwagaSesji) ? c.uwagaSesji.replace(/T\d\d/g, (id) => (NAZWY[id] ? mala(NAZWY[id]) : id)) : null;
  // Uwaga zamiennika domowego jest warunkiem wyboru („gdy podciąganie wychodzi na mniej niż 3 powtórzenia”) i stoi
  // w arkuszu zamiany; tutaj idzie tylko uwaga wersji z planu, o ile nie powtarza komunikatu bezpieczeństwa.
  const zBezp = c.id in ((stan.plan.dom && stan.plan.dom.bezpieczenstwo.cwiczenia) || {}) ? stan.plan.dom.bezpieczenstwo.cwiczenia[c.id].toLowerCase() : '';
  const uwagaW = c.uwagaWariantu && !(domowa && (!c.glowna || zBezp.includes(c.uwagaWariantu.toLowerCase()))) ? zNazwami(c.uwagaWariantu) : null;
  for (const u of pierwszaTym ? [zSesji, uwagaW] : []) if (u) zdania.push('Z planu: ' + u + '.');
  // Ćwiczenie z własnym tempem albo warunkiem końca serii (negatywne podciąganie, deska bokiem w domu).
  const jakKonczyc = [c.tempo ? 'każde powtórzenie to ' + c.tempo : null, c.koniec ? c.koniec.replace(' < ', ' krótsze niż ') : null].filter(Boolean);
  if (jakKonczyc.length) zdania.push('Z planu: ' + jakKonczyc.join('; ') + '.');
  // Wersja domowa planu 1–4 od poziomu 3: ostatnia seria do upadku tam, gdzie tabela autora planu to przewiduje.
  if (pierwszaTym && domowa && c.ostatniaSeria) zdania.push('Z planu domowego: ostatnia seria do upadku (RIR ' + c.ostatniaSeria + ')' + (c.serie > 1 ? ', wcześniejsze z zapasem ' + c.rir : '') + '.');
  // Blok 3: ostatnia seria może zejść do RIR 0–1, ale tylko pod warunkiem z planu. Warunek stoi tu dosłownie.
  // Reguła dotyczy pozycji planu 5–16 (mają slot); wersja domowa planu 1–4 ma własne zdanie wyżej.
  const upadek = pierwszaTym && c.ostatniaSeria && c.slot && stan.plan516 ? stan.plan516.rules.find((r) => r.regula === 'Upadek mięśniowy') : null;
  if (upadek) zdania.push('Z planu: upadek mięśniowy ' + upadek.opis + '.');
  return zdania.length ? html`<div class="hint first">${ikona(pierwszyRaz ? 'cam' : 'info')}<span>${zdania.join(' ')}</span></div>` : nothing;
}
/** Czy pozycja jest na liście (po numerze karty albo po karcie z wariantem). */
function naLiscie(lista, c) { return !!lista && (lista.includes(c.id) || lista.includes(c.id + ':' + c.wariant)); }
/** Przysiady i wykroki: dokument wersji domowych każe po nich wstawać powoli, ale nie ma z czego „najpierw usiąść”. */
function poPrzysiadzie(c) { return wstawanieDomowe(stan.plan, c) === 'przysiady'; }
function wolneWstawanie(c) {
  return naLiscie(stan.plan.bezpieczenstwo.wolneWstawanie.po, c) || WOLNE_WSTAWANIE_516.has(c.id)
    || !!wstawanieDomowe(stan.plan, c);
}
/** Komunikat bezpieczeństwa ćwiczenia robionego w domu (dokument wersji domowych), nad przyciskiem serii, przed
 *  pierwszą serią tym ćwiczeniem. W ciężkiej sesji dochodzi „bez upadku” tam, gdzie plan tak każe. */
function bezpieczenstwoCwiczenia(w, c, lTego, przerwa) {
  if (lTego.length || przerwa || w.miejsce !== 'dom' || !stan.plan.dom) return nothing;
  const zdania = [komunikatCwiczenia(stan.plan, c)].filter(Boolean);
  // „Bez upadku” ma sens przy serii liczonej w powtórzeniach z RIR; ćwiczenie na czas i negatywy mają własny warunek końca.
  if (c.bezUpadku && c.rir != null && w.rodzaj !== 'lekka' && !zdania.some((z) => /^Bez upadku/.test(z))) zdania.unshift('Bez upadku: zostaw zapas.');
  return zdania.length ? html`<div class="hint bezp">${ikona('warn')}<span>${zdania.join(' ')}</span></div>` : nothing;
}
/** Komunikat sprzętu sprawdzanego przed serią (hantle, kettlebell, guma), raz na wizytę: przy pierwszym ćwiczeniu, które
 *  go używa, przed pierwszą serią pozycji. Stoi pod przyciskiem serii, żeby go nie spychać z pierwszego ekranu. */
function sprzetDomowy(w, idx, l, przerwa) {
  if (l.length || przerwa || w.miejsce !== 'dom' || !stan.plan.dom) return nothing;
  const zdania = sprzetPrzedSeria(stan.plan, w.pozycje, w.kolej, idx);
  return zdania.length ? html`<div class="hint sprzet">${ikona('info')}<span>${zdania.join(' ')}</span></div>` : nothing;
}
function cwiczenie(w) {
  const idx = W.biezacyIdx(w), c = W.biezaca(w), v = W.wartosci(w), l = W.seriePozycji(w, idx), karta = stan.karty[c.id], wn = nazwaWariantu(stan.plan, c.id, c.wariant);
  const m = maszyna(c.id, c.wariant), ost = w.roboczy.ost, poprz = ost && ost.pozycja !== idx ? w.pozycje[ost.pozycja] : null, przerwa = w.roboczy.przerwa;
  const arg = { id: c.id, wariant: c.wariant };
  // Serie zrobione tym ćwiczeniem: po zamianie w trakcie pozycji uwagi nowego ćwiczenia pokazują się od początku.
  const lTego = l.filter((s) => s.cwiczenie === c.id && (s.wariant || null) === (c.wariant || null));
  // Superseria (plan 5–16, sesja C): serie dwóch ćwiczeń idą na zmianę, dopóki drugie ma serie do zrobienia.
  const para = c.superseria && !w.roboczy.bezSuperserii ? w.pozycje[c.superseria.z] : null;
  return html`<section class="view view-sesja">${naglowekSesji(w, true)}
    <div class="ex-title"><h1 class="t-h2">${nazwa(c)}</h1><p class="t-sub">${wn ? wn + ', ' : ''}${karta ? karta.muscles.join(', ').toLowerCase() : ''}${planowa(c) ? '' : '. Zamiast: ' + mala(NAZWY[c.plan.id])}${para ? '. Superseria: serie na zmianę z: ' + mala(nazwa(para)) : ''}</p></div>
    <div class="chips">
      <button class="chip chip-film" @click=${() => otworzArkusz({ typ: 'film', ...arg, auto: true })}>${ikona('play', 18)}Film</button>
      ${!maMaszyne(c) ? nothing : html`<button class="chip chip-setting ${m && m.ustawienie ? '' : 'todo'}" @click=${() => otworzArkusz({ typ: 'ustaw', ...arg })}><i class="badge">${ikona('seat', 16)}</i>${m && m.ustawienie ? 'Ustawienie ' + m.ustawienie : 'Ustawienie'}</button>`}
      <button class="chip" @click=${() => otworzArkusz({ typ: 'zamien' })}>${ikona('swap', 18)}${w.miejsce !== 'dom' ? 'Zajęta?' : c.slot ? 'Inny wariant' : 'Zamień'}</button>
    </div>
    ${wskazowki(c, m, v, l, lTego, przerwa)}
    ${bezpieczenstwoCwiczenia(w, c, lTego, przerwa)}
    <div class="sets">${Array.from({ length: c.serie }, (_, i) => { const s = l[i]; return html`<span class="setpill ${s ? 'done' : i === l.length ? 'cur' : ''}">${s ? html`${ikona('check', 14)}${seriaTxt(s)}` : 'seria ' + (i + 1)}</span>`; })}</div>
    ${przerwa ? pierscienPrzerwy(w, c) : kontrolkaSerii(w, c, v)}
    ${sprzetDomowy(w, idx, l, przerwa)}
    ${powolneWstawanie(c, poprz, l)}
    ${karta ? html`<ol class="cues">${krokiWariantu(karta, c.wariant).map((s) => html`<li>${wielka(s)}</li>`)}</ol>` : nothing}
  </section>`;
}

export function ekranSesja() {
  const w = W.aktywna();
  if (!w) {
    const dzisiejsza = W.doPodsumowania();
    return html`<section class="view view-sesja"><div class="ex-title"><h1 class="t-h2">${dzisiejsza ? 'Wizyta jest zakończona' : 'Nie ma rozpoczętej wizyty'}</h1><p class="t-sub">${dzisiejsza ? 'Zapis jest na tym telefonie.' : 'Wizytę zaczynasz z ekranu Dziś.'}</p></div>
      <button class="btn btn-primary" @click=${() => idz(dzisiejsza ? 'po' : 'dzis')}>${dzisiejsza ? 'Podsumowanie wizyty' : 'Wróć na ekran Dziś'}</button></section>`;
  }
  if (w.roboczy.faza === 'bieznia') return bieznia(w);
  // Wizyta bez ćwiczeń (sama bieżnia albo walking pad), która nie zdążyła się zamknąć: zostaje tylko jej zakończenie.
  if (!w.kolej.length) {
    return html`<section class="view view-sesja">${naglowekSesji(w, false)}<div class="ex-title"><h1 class="t-h2">${w.nazwa}</h1><p class="t-sub">W tej wizycie nie ma ćwiczeń do zapisania.</p></div>
      <button class="btn btn-primary" @click=${() => W.zakoncz()}>Zakończ wizytę</button></section>`;
  }
  return cwiczenie(w);
}
