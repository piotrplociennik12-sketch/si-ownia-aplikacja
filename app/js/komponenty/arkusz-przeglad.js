// Arkusz „Przegląd po 2 i 4 tygodniach”: liczby z okresu obok reguł z dokumentów planu (plan na tygodnie 1–4).
// Aplikacja niczego tu nie zmienia w planie. Przy regule stoi „dotyczy” albo „nie dotyczy” tylko wtedy, gdy warunek da
// się sprawdzić z samych liczb (objawy po wysiłku, liczba wizyt albo sesji); pozostałe reguły ocenia właściciel,
// a liczby potrzebne do tej oceny są wyżej w tym samym arkuszu. Reguły i ich sprawdzenie: logika/przeglad.js.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { otworzArkusz, zamknijArkusz } from '../stan.js';
import * as C from '../checkin.js';
import { ile, wielka, TYDZIEN } from '../logika/tekst.js';
import { zakresTygodnia } from '../logika/checkin.js';
import { nazwaOkresu, zdanieTygodnia, zdanieCwiczenia, zdaniePomiaru, dopiskiTygodnia } from '../logika/przeglad.js';
import { glowaArkusza } from './wspolne.js';
import { ikona } from './ikony.js';

const DLUGOSCI = [2, 4];

function wybor(a) {
  return html`<div class="seg" data-przeglad-ile role="group" aria-label="Długość okresu">${DLUGOSCI.map((n) => html`<button aria-pressed=${a.ile === n} @click=${() => otworzArkusz({ ...a, ile: n })}>${n} tygodnie</button>`)}</div>`;
}
/** Liczby tygodnia: wizyty dużą liczbą (to one są celem numer jeden), reszta jednym zdaniem. */
function wierszTygodnia(t) {
  const zdanie = zdanieTygodnia(t), reszta = zdanie.slice(zdanie.indexOf(', ') + 2), dopiski = dopiskiTygodnia(t).map((d) => d + '; ').join('');
  return html`<div class="proof"><span>Tydzień ${t.numer}</span><span class="v num">${t.wizyty.zaliczone} z ${t.wizyty.planowe}</span><small>${dopiski}${reszta}</small></div>`;
}
function regula(r) {
  const stan = r.stan === 'dotyczy' ? html`<b>Według liczb: dotyczy.</b> ${r.zDanych}` : r.stan === 'nie-dotyczy' ? html`Według liczb: nie dotyczy. ${r.zDanych}`
    : r.stan === 'brak-danych' ? html`Nierozstrzygnięte. ${r.zDanych}` : 'Do Twojej oceny: liczby są powyżej.';
  return html`<div class="reg" data-stan=${r.stan || 'ocena'}><b>${r.obserwacja}</b><span class="reg-co">Co wtedy: ${r.dzialanie}</span>
    <span class="reg-stan">${ikona(r.stan === 'dotyczy' ? 'warn' : r.stan === 'nie-dotyczy' ? 'check' : 'info', 18)}<span>${stan}</span></span>
    ${r.uwaga ? html`<span class="reg-uwaga">${r.uwaga}</span>` : nothing}</div>`;
}

export function arkuszPrzegladu(a) {
  const p = C.przeglad(a.ile), tytul = 'Przegląd po ' + a.ile + ' tygodniach';
  if (p.brak) {
    return html`${glowaArkusza(tytul)}
      <p class="t-sub">${p.brak === 'plan-5-16' ? 'Przegląd po 2 i 4 tygodniach należy do planu na tygodnie 1–4. W planie na tygodnie 5–16 go nie ma.'
        : 'Przegląd obejmuje zakończone tygodnie planu. Pierwszy będzie możliwy w niedzielę tygodnia 1.'}</p>
      <button class="btn btn-primary" @click=${zamknijArkusz}>Gotowe</button>`;
  }
  return html`${glowaArkusza(tytul, wielka(nazwaOkresu(p)) + ', ' + zakresTygodnia(p.okres.od, p.okres.do))}
    ${wybor(a)}
    <p class="t-sub">Liczby z okresu obok reguł z Twojego planu. Aplikacja niczego w planie nie zmienia: decyzja należy do Ciebie.${p.poPlanie ? ' To ostatnie tygodnie planu na tygodnie 1–4; plan na tygodnie 5–16 takiego przeglądu nie ma.' : p.niepelny ? ' Okres obejmuje na razie ' + ile(p.tygodnie.length, TYDZIEN) + ' planu.' : ''}</p>
    <section class="stack" style="gap:4px"><h3 class="t-h3">Tydzień po tygodniu</h3><div class="proofs">${p.tygodnie.map(wierszTygodnia)}</div>
      <p class="t-cap">Duża liczba to zaliczone dni na tle dni, w które plan przewidywał wizytę. Ciężka sesja liczy się, gdy zrobiłeś ją co najmniej w połowie albo dopisałeś wstecznie.</p></section>
    <section class="stack" style="gap:4px"><h3 class="t-h3">Ćwiczenia: pierwsza i ostatnia wizyta w okresie</h3>
      <div class="proofs">${p.cwiczenia.map((c) => html`<div class="proof"><span>${c.nazwa}</span><span class="v num"></span><small>${zdanieCwiczenia(c)}</small></div>`)}</div></section>
    <section class="stack" style="gap:4px"><h3 class="t-h3">Masa i talia</h3><div class="proofs">
      <div class="proof"><span>Masa, średnia tygodniowa</span><span class="v num"></span><small>${zdaniePomiaru(p.masa, 'srednia', 'kg')}</small></div>
      <div class="proof"><span>Talia</span><span class="v num"></span><small>${zdaniePomiaru(p.talia, 'wartosc', 'cm')}</small></div></div></section>
    <section class="stack" style="gap:10px"><h3 class="t-h3">Reguły z planu</h3><div class="reg-lista">${p.reguly.map(regula)}</div></section>
    <button class="btn btn-second" @click=${() => C.kopiujPrzeglad(a.ile)}>${ikona('share', 20)}Kopiuj przegląd do rozmowy</button>
    <button class="btn btn-primary" @click=${zamknijArkusz}>Gotowe</button>`;
}
