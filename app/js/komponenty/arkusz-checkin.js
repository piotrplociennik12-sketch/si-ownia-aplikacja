// Arkusze karty Postęp: niedzielny check-in, historia jednego ćwiczenia i tekst do ręcznego skopiowania.
//
// Check-in: pola są na górze (klawiatura telefonu zasłania dół ekranu), liczby tygodnia na dole. Wszystkie pola są
// nieobowiązkowe: check-in z samymi uwagami albo pusty też się zapisuje, bo liczby tygodnia aplikacja liczy sama.
// Wartości pól czyta się przy zapisie prosto z arkusza; w stanie jest tylko to, co nie jest tekstem pola (przełącznik
// zdjęć, pokazane pola obwodów, komunikaty o złym wpisie, pytanie o usunięcie).
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, zamknijArkusz, toast } from '../stan.js';
import { dane } from '../baza/magazyn.js';
import * as W from '../wizyta.js';
import * as C from '../checkin.js';
import { ile, liczba, TYDZIEN } from '../logika/tekst.js';
import { dodajDni } from '../logika/czas.js';
import { nazwaTygodnia, zakresTygodnia, wynikSerii, pomiarZ, UWAGI_MAKS } from '../logika/checkin.js';
import { historiaCwiczenia } from '../logika/wykresy.js';
import { nazwa, nazwaWariantu } from '../logika/nazwy.js';
import { glowaArkusza } from './wspolne.js';
import { wykresCwiczenia, wynikSesji, dzienSlownie } from './wykresy-postepu.js';

const POMIAR = ['pomiar', 'pomiary', 'pomiarów'];
const zaIle = (n) => (n === 1 ? 'za tydzień' : 'za ' + ile(n, TYDZIEN));

function polePomiaru(nazwaPola, etykieta, wartosc, blad, podpowiedz) {
  return html`<label class="pole"><span>${etykieta}</span>
    <input type="text" name=${nazwaPola} inputmode="decimal" autocomplete="off" enterkeyhint="done" maxlength="6" placeholder="cm" aria-invalid=${blad ? 'true' : nothing} .value=${wartosc != null ? liczba(wartosc) : ''}>
    ${blad ? html`<small class="pole-blad" role="alert">${blad}</small>` : podpowiedz ? html`<small>${podpowiedz}</small>` : nothing}</label>`;
}

/** Liczby tygodnia, które aplikacja policzyła sama: te same, które trafiają do tekstu do skopiowania. */
function liczbyTygodnia(l) {
  const o = l.ocena;
  const wiersz = (tytul, v, pod, slownie = false) => html`<div class="proof"><span>${tytul}</span><span class="v ${slownie ? 'slownie' : 'num'}">${v}</span>${pod ? html`<small>${pod}</small>` : nothing}</div>`;
  return html`<section class="stack" style="gap:4px"><h3 class="t-h3">Liczby tygodnia</h3><div class="proofs">
    ${l.masa.srednia == null ? wiersz('Średnia masa', 'brak pomiarów', 'Masę wpisujesz rano przy ocenie.', true) : wiersz('Średnia masa', liczba(l.masa.srednia) + ' kg', ile(l.masa.pomiary, POMIAR))}
    ${wiersz('Wizyty', l.wizyty.zaliczone + ' z ' + l.wizyty.planowe, 'ciężkie sesje: ' + l.ciezkie.zrobione + ' z ' + l.ciezkie.plan)}
    ${o.najwyzsza == null ? wiersz('Najwyższa ocena poranna', 'brak ocen', 'dni z objawami: ' + o.flagi, true)
      : wiersz('Najwyższa ocena poranna', String(o.najwyzsza), (o.baza == null ? 'baza jeszcze nie powstała' : 'baza ' + o.baza) + ', dni z objawami: ' + o.flagi)}
    ${l.t09 ? wiersz(l.t09.nazwa, wynikSerii(l.t09), l.t09.sprzet) : nothing}
  </div><p class="t-cap">Aplikacja liczy je sama z ocen porannych i zapisanych wizyt.</p></section>`;
}

export function arkuszCheckinu(a) {
  const t = a.tydzien, ui = stan.ui.ci && stan.ui.ci.tydzien === t ? stan.ui.ci : { zdjecia: false, obwody: false, bledy: {}, usun: false };
  const c = C.zapisany(t), l = C.liczby(t), p = C.pomiary(t), bledy = ui.bledy || {}, u = W.ustawieniaPlanu();
  const trwa = W.dzis() < dodajDni(t, 6);
  // Ramię i klatka: pola są od razu, gdy pomiar wypada w tym tygodniu, gdy coś już zapisano albo gdy właściciel chce je wpisać.
  const obwody = p.ramie.teraz || p.klatka.teraz || ui.obwody || pomiarZ(c, 'ramie') != null || pomiarZ(c, 'klatka') != null;
  const talia = p.talia.teraz ? 'Na wysokości pępka, na wydechu, rano.'
    : (u.wariant === 'podstawowy' ? 'W planie podstawowym co 2 tygodnie: następny pomiar ' : 'Następny pomiar ') + zaIle(p.talia.za) + '. Możesz wpisać także teraz.';
  const zapisz = (e) => {
    const arkusz = e.currentTarget.closest('.sheet'), v = (n) => { const el = /** @type {HTMLInputElement | null} */ (arkusz.querySelector('[name="' + n + '"]')); return el ? el.value : undefined; };
    if (C.zapiszCheckin(t, { talia: v('talia'), ramie: v('ramie'), klatka: v('klatka'), uwagi: v('uwagi') ?? '', zdjecia: ui.zdjecia })) return;
    // Przycisk zapisu jest na dole arkusza, a pola na górze: po złym wpisie arkusz wraca do pierwszego takiego pola.
    requestAnimationFrame(() => {
      const zle = /** @type {HTMLInputElement | null} */ (arkusz.querySelector('input[aria-invalid="true"]'));
      if (!zle) return;
      zle.closest('.pole').scrollIntoView({ block: 'center' });
      zle.focus({ preventScroll: true });
    });
  };
  return html`${glowaArkusza('Check-in: ' + nazwaTygodnia(l.numer), zakresTygodnia(l.od, l.do))}
    ${trwa ? html`<p class="t-sub">Tydzień jeszcze trwa: liczby poniżej obejmują dni do dziś.</p>` : nothing}
    ${polePomiaru('talia', 'Talia w cm', pomiarZ(c, 'talia'), bledy.talia, talia)}
    ${obwody ? html`<div class="stack" style="gap:6px"><div class="dwa-pola">${polePomiaru('ramie', 'Ramię w cm', pomiarZ(c, 'ramie'), bledy.ramie)}${polePomiaru('klatka', 'Klatka w cm', pomiarZ(c, 'klatka'), bledy.klatka)}</div>
        <p class="t-cap">Co 4 tygodnie. Mierz zawsze w tym samym miejscu i o tej samej porze dnia.</p></div>`
      : html`<button class="btn-quiet ci-obwody" @click=${() => C.ustawArkusz({ obwody: true })}><span>Ramię i klatka: następny pomiar ${zaIle(Math.max(p.ramie.za, p.klatka.za))}. <u>Wpisz teraz</u></span></button>`}
    <button class="toggle zwykly ci-zdjecia" aria-pressed=${ui.zdjecia === true} @click=${() => C.ustawArkusz({ zdjecia: !ui.zdjecia })}>
      <span class="stack" style="gap:2px"><b>Zdjęcia zrobione</b><small>Przód i bok, brzuch w napięciu i rozluźniony; rano, to samo światło i odległość. Zostają w galerii telefonu.</small></span><i class="sw"></i></button>
    <label class="pole"><span>Uwagi (opcjonalnie)</span><textarea name="uwagi" maxlength=${UWAGI_MAKS} autocomplete="off" placeholder="Co poszło dobrze, co przeszkodziło" .value=${c && typeof c.uwagi === 'string' ? c.uwagi : ''}></textarea></label>
    ${liczbyTygodnia(l)}
    <button class="btn btn-primary" @click=${zapisz}>Zapisz check-in</button>
    ${!c ? nothing : ui.usun ? html`<div class="stack" style="gap:8px"><p class="t-sub">Usunąć check-in tego tygodnia? Znikną pomiary i uwagi. Liczby tygodnia zostają, bo są liczone z wizyt i ocen.</p>
        <button class="btn btn-second" @click=${() => C.usunCheckin(t)}>Tak, usuń check-in</button><button class="btn-quiet" @click=${() => C.ustawArkusz({ usun: false })}><u>Zostawiam</u></button></div>`
      : html`<button class="btn-quiet" @click=${() => C.ustawArkusz({ usun: true })}><u>Usuń ten check-in</u></button>`}`;
}

/** Historia jednego ćwiczenia w wariancie sprzętu, od pierwszego zapisu: te same dwa pola co w karcie Postęp. */
export function arkuszHistorii(a) {
  const h = historiaCwiczenia(stan.plan, dane, a.id, '0000-01-01', W.dzis(), a.wariant);
  if (!h) return null;
  const jedna = h.sesje.length === 1 ? h.sesje[0] : null;
  return html`${glowaArkusza(nazwa(a), nazwaWariantu(stan.plan, a.id, a.wariant))}
    ${h.sesje.length >= 2 ? wykresCwiczenia(h, 'hist-' + a.id + ':' + a.wariant, { wArkuszu: true })
      : html`<p class="t-sub">${jedna ? 'Jedna wizyta: ' + wynikSesji(h, jedna) + ', ' + dzienSlownie(jedna.dzien) + '. Wykres pojawi się po drugiej.' : 'Wizyty z tym ćwiczeniem są zapisane w innej jednostce niż ostatnia, więc nie da się ich pokazać na jednej osi.'}</p>`}
    <button class="btn btn-primary" @click=${zamknijArkusz}>Gotowe</button>`;
}

/** Tekst do skopiowania ręcznie: zapas na wypadek, gdy telefon nie pozwoli aplikacji użyć schowka. */
export function arkuszTekstu(a) {
  const kopiuj = async () => { try { await navigator.clipboard.writeText(a.tekst); toast('Skopiowano'); zamknijArkusz(); } catch (e) { toast('Zaznacz tekst i skopiuj go ręcznie'); } };
  return html`${glowaArkusza(a.tytul || 'Tekst do skopiowania', 'Telefon nie pozwolił skopiować od razu. Zaznacz tekst albo spróbuj jeszcze raz.')}
    <label class="pole"><span>Tekst</span><textarea class="tekst-kopia" readonly rows="10" .value=${a.tekst}></textarea></label>
    <button class="btn btn-primary" @click=${kopiuj}>Kopiuj</button>`;
}
