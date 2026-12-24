// Arkusz „Poziom planu”: dlaczego poziom jest taki, jaki jest, i czego trzeba do awansu. Reguł nie zmienia ani nie
// liczy: bierze opis z logika/poziom.js, czyli z tych samych faktów co silnik planu. Otwiera się z nagłówka ekranu Dziś
// i z karty Regularność.
//
// Ton: plan powtarza poziom po tygodniu bez kompletu ciężkich sesji albo z objawami pogorszenia po wysiłku. To reguła
// planu i zabezpieczenie, więc arkusz mówi o niej rzeczowo i zachęca do zaznaczania objawów, a nie do ich pomijania.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { zamknijArkusz } from '../stan.js';
import * as W from '../wizyta.js';
import { DNI_PELNE } from '../logika/tekst.js';
import { dzienTygodnia } from '../logika/czas.js';
import { glowaArkusza } from './wspolne.js';

const OBJAWY = 'objawy pogorszenia po wysiłku';
const dni = (lista) => lista.map((d) => DNI_PELNE[dzienTygodnia(d)].toLowerCase()).join(', ');
/** „1 ciężkiej sesji”, „2 ciężkich sesji” (po „brakuje”). */
const ileSesji = (n) => (n === 1 ? '1 ciężkiej sesji' : n + ' ciężkich sesji');
/** Komplet możliwy tylko z ciężką sesją z własnego wyboru: ile brakuje, co zostało w harmonogramie i gdzie wybrać resztę.
 *  Gdy dzisiejszą sesję z harmonogramu skróciła reguła oceny porannej, zdanie nie twierdzi, że harmonogram jej nie
 *  przewiduje, i nie wskazuje dzisiejszego dnia: mówi tylko, że sesję da się wybrać. */
function zWyboru(b) {
  const reszta = b.brakuje - b.pozostale.length, jedna = b.brakuje === 1, gdzie = ' w „Inny plan na dziś”, do niedzieli.';
  if (b.pozostale.length) return 'Do kompletu brakuje ' + ileSesji(b.brakuje) + '; w harmonogramie: ' + dni(b.pozostale) + '. ' + (reszta === 1 ? 'Pozostałą' : 'Pozostałe') + ' możesz wybrać' + gdzie;
  const zReguly = b.zamkniete.some((z) => z.powod === 'regula');
  return 'Do kompletu brakuje ' + ileSesji(b.brakuje) + (zReguly ? '. ' : ', a harmonogram tego tygodnia już ' + (jedna ? 'jej' : 'ich') + ' nie przewiduje. ') + 'Możesz ' + (jedna ? 'ją' : 'je') + ' wybrać' + gdzie;
}
/** Komplet możliwy tylko z treningiem w dniu zaplanowanym jako wolny: zdanie mówi, ile brakuje i że wizyta w takim dniu
 *  liczy się normalnie. Nie namawia: stwierdza, co jest możliwe. */
function zWolnymi(b) {
  return 'Do kompletu brakuje ' + ileSesji(b.brakuje) + ', a poza zaplanowanymi dniami wolnymi zostaje na to za mało dni. Wizyta w dniu wolnym liczy się normalnie, więc komplet jest jeszcze możliwy, jeśli w takim dniu wybierzesz ciężką sesję.';
}

/** Jedno zdanie o tygodniu, który już minął. */
function oTygodniu(h, maks) {
  const kto = 'Tydzień ' + h.tydzien + ': ', zostal = ' Poziom ' + h.poziom + ' został.';
  if (h.awans) return kto + 'komplet, awans na poziom ' + (h.poziom + 1) + '.';
  if (h.poziom >= maks) return kto + 'poziom ' + maks + ', najwyższy.';
  if (h.sprzedAplikacji === 'caly') return kto + 'przed instalacją aplikacji, bez zapisanych sesji.' + zostal;
  const brak = h.ciezkieZrobione < h.ciezkiePlan, sesje = h.ciezkieZrobione + ' z ' + h.ciezkiePlan + ' ciężkich sesji';
  const powod = brak && h.flaga ? sesje + ' i ' + OBJAWY : h.flaga ? OBJAWY : sesje;
  return kto + powod + '.' + zostal + (h.sprzedAplikacji === 'czesc' ? ' Część tego tygodnia wypadła przed instalacją aplikacji.' : '');
}

export function arkuszPoziomu() {
  const o = W.opisPoziomuNa();
  if (!o) return html`${glowaArkusza('Poziom planu')}<p class="t-sub">Ten etap planu nie ma poziomów.</p><button class="btn btn-primary" @click=${zamknijArkusz}>Gotowe</button>`;
  const b = o.biezacy, nast = o.poziom + 1, zostaje = 'więc poziom ' + o.poziom + ' zostaje na kolejny tydzień.';
  const zdanie = b.stan === 'ostatni' ? 'To ostatni tydzień tego planu: od poniedziałku zaczyna się plan na tygodnie 5–16, który nie ma poziomów.'
    : b.stan === 'najwyzszy' ? 'To najwyższy poziom tego planu.'
    : b.stan === 'flaga' ? 'W tym tygodniu zaznaczone są ' + OBJAWY + ', ' + zostaje
    : b.stan === 'komplet' ? 'Komplet. Od poniedziałku poziom ' + nast + ', chyba że w tym tygodniu pojawią się ' + OBJAWY + ': wtedy plan powtarza poziom.'
    : b.stan === 'mozliwy' ? 'Do zrobienia: ' + dni(b.pozostale) + '. Komplet to warunek awansu na poziom ' + nast + '.'
    : b.stan === 'z-wyboru' ? zWyboru(b) + ' Komplet to warunek awansu na poziom ' + nast + '.'
    : b.stan === 'z-wolnymi' ? zWolnymi(b) + ' Komplet to warunek awansu na poziom ' + nast + '.'
    : 'Kompletu w tym tygodniu już nie będzie, ' + zostaje;
  // Szczegóły dni pokazują się tam, gdzie zdanie ich nie wymienia: gdy kompletu nie będzie albo gdy awans zamykają objawy.
  const zPowodem = (powod) => b.zamkniete.filter((z) => z.powod === powod).map((z) => z.dzien);
  const minely = zPowodem('minal'), wolne = zPowodem('wolny'), sprzed = zPowodem('sprzed');
  const szczegoly = b.stan === 'z-wolnymi' ? [
    b.pozostale.length ? 'W harmonogramie: ' + dni(b.pozostale) + '.' : null,
    'Zaplanowane dni wolne: ' + dni(b.wolneDoWyboru) + '.',
  ].filter(Boolean) : b.stan === 'brak-sesji' || b.stan === 'flaga' ? [
    b.pozostale.length ? 'Do zrobienia: ' + dni(b.pozostale) + '.' : null,
    zPowodem('regula').length ? 'Dziś plan z harmonogramu jest skrócony regułą oceny porannej: ciężka sesja wraca do kolejki.' : null,
    minely.length ? 'Bez pełnej ciężkiej sesji: ' + dni(minely) + '.' : null,
    sprzed.length ? 'Przed instalacją aplikacji: ' + dni(sprzed) + '.' : null,
    wolne.length ? 'Dzień wolny: ' + dni(wolne) + '. Sesja zrobiona mimo to liczy się normalnie.' : null,
  ].filter(Boolean) : [];
  const historia = [...o.historia].reverse().slice(0, 8);
  return html`${glowaArkusza('Poziom planu', 'Tydzień ' + o.tydzien + ' planu, poziom ' + o.poziom + ' z ' + o.maks + '.')}
    <p class="t-sub">Poziom ustala liczbę serii i zapas powtórzeń (RIR) w ćwiczeniach. Rośnie co tydzień, jeśli poprzedni tydzień miał komplet ciężkich sesji zrobionych w całości i był bez objawów pogorszenia po wysiłku. Inaczej plan powtarza poziom.</p>
    <section class="stack" style="gap:6px"><h3 class="t-h3">Ten tydzień</h3>
      <p class="poz-zdanie">Ciężkie sesje w tym tygodniu: <b>${b.ciezkieZrobione} z ${b.ciezkiePlan}</b>. ${zdanie}</p>
      ${szczegoly.length ? html`<ul class="poz-lista">${szczegoly.map((s) => html`<li>${s}</li>`)}</ul>` : nothing}
    </section>
    ${historia.length ? html`<section class="stack" style="gap:6px"><h3 class="t-h3">Poprzednie tygodnie</h3>
      <ul class="poz-lista">${historia.map((h) => html`<li>${oTygodniu(h, o.maks)}</li>`)}</ul></section>` : nothing}
    <p class="t-cap">Liczą się ciężkie sesje zrobione w całości i zapisane w aplikacji, także w innym dniu niż w harmonogramie; sesja przerwana i wpis wsteczny nie. Objawy zaznaczaj zawsze, gdy są: powtórka poziomu to zabezpieczenie z planu, nie kara.</p>
    <button class="btn btn-primary" @click=${zamknijArkusz}>Gotowe</button>`;
}
