// Karta Regularność (decyzje 5D i 14B): licznik tygodnia z progiem, passa „nigdy dwa razy z rzędu”, stos 12 tygodni,
// dowody postępu i lista zapisanych wizyt. Wszystkie liczby pochodzą z logika/regularnosc.js, czyli z tych samych
// kodów dni co ekran powrotu i podsumowanie wizyty.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, otworzArkusz, zmiana } from '../stan.js';
import { dane, ustawienie, zapiszUstawienie } from '../baza/magazyn.js';
import * as W from '../wizyta.js';
import { DNI_KROTKIE, DNI_PELNE, ile, odm, liczba, SERIA, MINUTA, DZIEN } from '../logika/tekst.js';
import { tydzienPlanu } from '../logika/czas.js';
import { nazwa } from '../logika/nazwy.js';
import { kodWizyty, tydzienSiatki, licznikTygodnia, siatka, ciagDni, passa, ukonczoneTygodnie, tydzienUkonczony, dniDoUzupelnienia, ZALICZONE, TYGODNI_W_STOSIE } from '../logika/regularnosc.js';
import { przyrostOdStartu, przyrostPowtorzenOdStartu } from '../logika/progresja.js';
import { kluczoweDla } from '../logika/wykresy.js';
import { miejsceZ } from '../logika/historia.js';
import { aktywny516 } from '../logika/plan516.js';
import { dataSlownie, tytulSkonczonej } from './dzis.js';
import { ikona } from '../komponenty/ikony.js';

const LEGENDA = [['F', 'pełna'], ['P', 'niepełna'], ['S', 'skrócona'], ['W', 'walking pad'], ['Z', 'odpoczynek z reguły'], ['M', 'opuszczona'], ['R', 'wolne z planu'], ['U', 'wolne zaplanowane']];
const OPIS = Object.fromEntries(LEGENDA);
/** Kafel passy. Po przerwie (passa przerwana, ale są już zaliczone dni) nie pokazuje zera: stoi w nim licznik zaliczonych
 *  dni od początku, który nie maleje, i zdanie, że nowa passa zaczyna się od najbliższej wizyty. Wniosek 5 z badań etapu 1
 *  (docs/etap-1/zrodla-badania.md): nie eksponować zerwania ani zera, bo to chwila największego ryzyka rezygnacji. */
function kafelPassy(p, zaliczone) {
  if (!p && zaliczone) return html`<div class="tile"><span class="t-label">Zaliczone dni</span><span class="big num">${zaliczone}<small> ${odm(zaliczone, DZIEN)}</small></span><span class="t-cap">nowa passa zaczyna się od najbliższej wizyty</span></div>`;
  return html`<div class="tile"><span class="t-label">Passa</span><span class="big num">${p}<small> ${odm(p, DZIEN)}</small></span><span class="t-cap">${p ? 'znosi jedno potknięcie' : 'zaczyna się od pierwszej wizyty'}</span></div>`;
}
/** Nazwy stanów wpisu wstecznego na liście wizyt. */
const WSTECZNY = { pelna: 'Pełna wizyta', skrocona: 'Wersja skrócona', chod: 'Walking pad', dom: 'Dom albo walking pad' };

/** Jednorazowa informacja o nowościach po aktualizacji: dwie rzeczy, które właściciel robi sam (uzupełnienie dni sprzed
 *  aplikacji i zaplanowanie dni wolnych). Stoi na górze karty Regularność, a w dolnym pasku zapowiada ją kropka przy tej
 *  karcie; ekranu Dziś nie zajmuje, żeby nie spychać głównego przycisku ani filmu pierwszego ćwiczenia. Znika po „Ukryj”
 *  albo gdy oba arkusze były otwarte (z niej albo stałymi przyciskami pod siatką), i nie pokazuje się w trakcie wizyty.
 *  Wynik: { wsteczny, wolne, zapis } (które przyciski pokazać) albo null. */
const NOWOSCI = 'nowosci:regularnosc';
/** O czym informacja jeszcze przypomina. Kropkę w dolnym pasku rysuje się razem z każdym ekranem, także z ekranem Dziś,
 *  więc błąd w regułach nie może ich odciąć: wtedy informacji po prostu nie ma. */
function pozostaleNowosci(zapis) {
  try {
    const wsteczny = !zapis.wsteczny && dniDoUzupelnienia(stan.plan, W.ustawieniaPlanu(), dane, W.dzis(), W.pierwszyDzien(), { p516: stan.plan516 }).length > 0;
    return { wsteczny, wolne: !zapis.wolne };
  } catch (e) { return null; }
}
export function nowosci() {
  const zapis = ustawienie(NOWOSCI, null) || {};
  if (zapis.ukryte || W.aktywna()) return null;
  const p = pozostaleNowosci(zapis);
  return p && (p.wsteczny || p.wolne) ? { ...p, zapis } : null;
}
/** Otwiera arkusz dni wolnych albo uzupełniania dni i odnotowuje, że właściciel go widział. Gdy nie ma już o czym
 *  przypominać, informacja znika na stałe: nie wróci, kiedy lista dni do uzupełnienia zapełni się później. */
function otworzZKarty(typ) {
  const zapis = ustawienie(NOWOSCI, null) || {};
  if (!zapis.ukryte && !zapis[typ]) {
    const nowy = { ...zapis, [typ]: true }, p = pozostaleNowosci(nowy);
    zapiszUstawienie(NOWOSCI, p && !p.wsteczny && !p.wolne ? { ...nowy, ukryte: true } : nowy);
  }
  otworzArkusz({ typ });
}
function kartaNowosci() {
  const n = nowosci();
  if (!n) return nothing;
  const oDniach = n.wsteczny ? 'Uzupełnij dni, w których trenowałeś bez aplikacji.' : '';
  const oWolnych = !n.wolne ? '' : n.wsteczny ? ' Możesz też z góry zaplanować dni wolne, na przykład święta.' : 'Możesz z góry zaplanować dni wolne, na przykład święta.';
  return html`<div class="baner info" data-nowosci>${ikona('info')}<span class="grow stack" style="gap:8px">
    <span><b>Nowe w tej karcie.</b> ${oDniach}${oWolnych}</span>
    <span class="chips">${n.wsteczny ? html`<button class="chip" @click=${() => otworzZKarty('wsteczny')}>Uzupełnij dni</button>` : nothing}
      ${n.wolne ? html`<button class="chip" @click=${() => otworzZKarty('wolne')}>Zaplanuj dni wolne</button>` : nothing}
      <button class="chip" @click=${() => { zapiszUstawienie(NOWOSCI, { ...n.zapis, ukryte: true }); zmiana(); }}>Ukryj</button></span></span></div>`;
}

/** Kratka dnia. Z opisem (np. „Poniedziałek”) jest obrazkiem z nazwą dla czytnika ekranu; bez opisu jest ozdobą obok napisu.
 *  `powrot` dokłada znacznik pierwszej wizyty po opuszczonym dniu. */
export function komorka(kod, dzis, opis, powrot = false) {
  const stan_ = kod === 'pre' ? 'przed instalacją aplikacji' : OPIS[kod] || 'przed nami';
  const klasa = 'cell' + (kod ? ' s-' + kod : '') + (powrot ? ' ret' : '') + (dzis ? ' is-today' : '');
  return opis ? html`<i class=${klasa} role="img" aria-label=${opis + ': ' + stan_ + (powrot ? ', powrót po przerwie' : '') + (dzis ? ', dziś' : '')}></i>`
    : html`<i class=${klasa} aria-hidden="true"></i>`;
}

function stos(s) {
  return html`<div class="g-stack"><span></span>${DNI_KROTKIE.map((x) => html`<span class="lab" aria-hidden="true">${x}</span>`)}<span></span>
    ${s.wiersze.map((w) => html`<span class="wk ${w.biezacy ? 'cur' : ''}">${w.etykieta}</span>${w.dni.map((x, i) => komorka(x.kod, x.dzis,
      (w.tydzien === 0 ? 'Rozruch' : 'Tydzień ' + w.tydzien) + ', ' + DNI_PELNE[i].toLowerCase(), x.powrot))}<i class="pin ${w.biezacy ? 'cur' : ''}"></i>`)}
  </div>`;
}

function dowody(uk, tydzien, zaliczone) {
  const wiersze = [];
  // Ćwiczenia główne z miejsca, w którym teraz trenujesz, i te z drugiego miejsca, które mają zapisane serie. Ćwiczenie
  // bez dokładanego ciężaru (pompki, podciąganie) ma dowód w powtórzeniach.
  for (const { id } of kluczoweDla(stan.plan, miejsceZ(W.ustawieniaPlanu()), dane)) {
    const p = przyrostOdStartu(dane, id), r = p ? null : przyrostPowtorzenOdStartu(dane, id);
    if (p) wiersze.push({ t: nazwa({ id, wariant: p.wariant }), v: liczba(p.od) + ' → ' + liczba(p.do) + ' kg', d: '+' + liczba(p.roznica) + ' kg od pierwszej wizyty' });
    else if (r) wiersze.push({ t: nazwa({ id, wariant: r.wariant }), v: r.od + ' → ' + r.do + ' powt.', d: '+' + r.roznica + ' powt. w najlepszej serii od pierwszej wizyty' });
  }
  if (tydzien >= 1) wiersze.push({ t: 'Tygodnie ukończone', v: String(uk.ukonczone), d: 'cel: ' + uk.cel + ' z ' + uk.z + ' tygodni' });
  if (zaliczone) wiersze.push({ t: 'Zaliczone dni od początku', v: String(zaliczone), d: 'ten licznik nie maleje' });
  if (!zaliczone) return html`<p class="empty">Pierwsza kratka zapali się po dzisiejszej wizycie. Dowody postępu pojawią się, gdy to samo ćwiczenie zrobisz drugi raz.</p>`;
  return html`<div class="proofs">${wiersze.map((d) => html`<div class="proof"><span>${d.t}</span><span class="v num">${d.v}</span><small>${d.d}</small></div>`)}</div>`;
}

/** Wiersz „Poziom planu” (tylko plan 1–4): poziom, jedno zdanie o bieżącym tygodniu i wejście do arkusza z wyjaśnieniem. */
function wierszPoziomu() {
  const o = W.opisPoziomuNa();
  if (!o) return nothing;
  const b = o.biezacy, pod = b.stan === 'ostatni' ? 'ostatni tydzień tego planu' : b.stan === 'najwyzszy' ? 'najwyższy poziom planu'
    : b.stan === 'komplet' ? 'komplet ciężkich sesji w tym tygodniu'
    : b.stan === 'mozliwy' || b.stan === 'z-wyboru' || b.stan === 'z-wolnymi' ? 'ciężkie sesje w tym tygodniu: ' + b.ciezkieZrobione + ' z ' + b.ciezkiePlan : 'poziom zostaje na kolejny tydzień';
  return html`<button class="proof proof-btn" data-poziom-wiersz @click=${() => otworzArkusz({ typ: 'poziom' })}><span>Poziom planu</span><span class="v num">${o.poziom} z ${o.maks}</span><small>${pod}</small></button>`;
}

function wierszWizyty(w) {
  if (w.wsteczny) return html`<div class="proof"><span>${WSTECZNY[w.stan]}, wpis wsteczny</span><span class="v num"></span><small>${dataSlownie(w.dzien)}</small></div>`;
  const min = Math.max(1, Math.round((w.koniec - w.start) / 60000));
  return html`<div class="proof"><span>${tytulSkonczonej(w)}</span><span class="v num">${w.ws ? w.zr + '/' + w.ws : w.stan === 'odpoczynek' ? '' : ile(min, MINUTA)}</span><small>${dataSlownie(w.dzien)}${w.ws ? ', ' + ile(w.zr, SERIA) + ', ' + ile(min, MINUTA) : ''}</small></div>`;
}

export function ekranRegularnosc() {
  const u = W.ustawieniaPlanu(), d = W.dzis(), pierwszy = W.pierwszyDzien(), o = { p516: stan.plan516 };
  const tydz = tydzienSiatki(stan.plan, u, dane, d, pierwszy, o), licz = licznikTygodnia(tydz);
  const s = siatka(stan.plan, u, dane, d, pierwszy, o), p = passa(ciagDni(stan.plan, u, dane, d, pierwszy, o));
  const uk = ukonczoneTygodnie(stan.plan, u, dane, d, pierwszy, o), tydzien = tydzienPlanu(d, u.dataStartu);
  const nowy = !!stan.plan516 && aktywny516(u, d), powroty = new Map(s.wiersze.flatMap((w) => w.dni.map((x) => [x.dzien, x.powrot])));
  // Wizyty z kratką zaliczoną, od najnowszej; wpis „opuszczona” nie jest wizytą.
  const wizyty = dane.wizyty.filter((w) => ZALICZONE.has(kodWizyty(w))).sort((a, b) => (a.dzien < b.dzien ? 1 : a.dzien > b.dzien ? -1 : (b.start || 0) - (a.start || 0)));
  const zaliczone = new Set(wizyty.map((w) => w.dzien)).size;
  // Próg tygodnia jednym zdaniem pod stosem i w skrócie na kaflu.
  const prog = nowy ? 'Tydzień jest ukończony od 2 sesji rdzenia, w domu albo na siłowni.'
    : u.wariant === 'codzienny' ? 'Tydzień jest ukończony od 5 zaliczonych dni, w tym 2 ciężkich sesji.' : 'Tydzień jest ukończony od 2 ciężkich sesji.';
  const progKrotko = tydzien < 1 ? 'zaliczonych dni, rozruch przed tygodniem 1'
    : tydzienUkonczony(stan.plan, u, dane, tydzien, d, pierwszy, o) ? 'zaliczonych dni, tydzień ukończony'
      : nowy ? 'zaliczonych dni, próg: 2 sesje rdzenia' : u.wariant === 'codzienny' ? 'zaliczonych dni, próg tygodnia: 5' : 'zaliczonych dni, próg: 2 ciężkie sesje';
  const doUzupelnienia = dniDoUzupelnienia(stan.plan, u, dane, d, pierwszy, o).length > 0;
  const od = s.stos * TYGODNI_W_STOSIE + 1;
  return html`<section class="view">
    <header class="pagehead"><h1 class="t-title">Regularność</h1></header>
    ${kartaNowosci()}
    <div class="tiles">
      <div class="tile"><span class="t-label">${tydzien < 1 ? 'Rozruch' : 'Tydzień ' + tydzien}</span><span class="big num">${licz.zaliczone}<small> z ${licz.planowe}</small></span><span class="t-cap">${progKrotko}</span></div>
      ${kafelPassy(p, zaliczone)}
    </div>
    <div class="weekstrip">${tydz.map((x, i) => html`<div class="wday ${x.dzien === d ? 'today' : ''}">${komorka(x.kod, x.dzien === d, DNI_PELNE[i], !!powroty.get(x.dzien))}<span aria-hidden="true">${DNI_KROTKIE[i]}</span></div>`)}</div>
    <section class="gridwrap">
      <div class="listhead"><h2 class="t-h3">${s.stos === 0 ? '12 tygodni planu' : 'Tygodnie ' + od + '–' + (od + TYGODNI_W_STOSIE - 1)}</h2><span class="t-cap">ukończone: ${uk.ukonczone}, cel: ${uk.cel} z ${uk.z}</span></div>
      ${stos(s)}
      <div class="legend">${LEGENDA.map(([k, t]) => html`<span>${komorka(k)}${t}</span>`)}<span>${komorka('F', false, null, true)}powrót po przerwie</span></div>
      <p class="t-cap">Passa liczy zaliczone dni. Jedno potknięcie jej nie przerywa; przerywają dopiero dwa opuszczone dni z rzędu. Dzień wolny, z planu albo zaplanowany przez Ciebie, nie jest przerwą. ${s.stos === 0 ? 'Wiersz 0 to rozruch przed tygodniem 1. ' : ''}${prog}</p>
      <div class="stack" style="gap:10px">
        <button class="btn btn-second" @click=${() => otworzZKarty('wolne')}>Zaplanuj dzień wolny</button>
        ${doUzupelnienia ? html`<button class="btn btn-second" @click=${() => otworzZKarty('wsteczny')}>Uzupełnij wcześniejsze dni</button>` : nothing}
      </div>
    </section>
    <section class="stack" style="gap:4px"><h2 class="t-h3">Dowody postępu</h2>${wierszPoziomu()}${dowody(uk, tydzien, zaliczone)}</section>
    <section class="stack" style="gap:4px"><h2 class="t-h3">Zapisane wizyty</h2>
      ${wizyty.length ? html`<div class="proofs">${wizyty.slice(0, 30).map(wierszWizyty)}</div>` : html`<p class="empty">Tu pojawi się lista wizyt z liczbą serii i czasem.</p>`}
    </section>
  </section>`;
}
