// Instrukcja instalacji na ekranie głównym. Na iPhonie dane wpisane w karcie Safari są oddzielone od danych aplikacji
// uruchamianej z ikony, dlatego przy pierwszym uruchomieniu w przeglądarce aplikacja pokazuje najpierw ten ekran.
// Źródła: docs/etap-1/03-platforma-ios.md.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, idz, ustawUi } from '../stan.js';
import { ustawienie } from '../baza/magazyn.js';
import { ikona } from '../komponenty/ikony.js';
import { czyIOS, zEkranuGlownego } from '../platforma/urzadzenie.js';

export function ekranInstalacja() {
  const zIkony = zEkranuGlownego(), ios = czyIOS(), skonfigurowano = ustawienie('skonfigurowano', false) === true;
  const dalej = () => { ustawUi({ podglad: true }); idz(skonfigurowano ? 'dzis' : 'start', { zastap: true }); };
  if (zIkony) {
    return html`<section class="view">
      <header class="pagehead"><h1 class="t-title">Aplikacja jest zainstalowana</h1><button class="icon-btn" aria-label="Wróć" @click=${() => idz('dzis')}>${ikona('x')}</button></header>
      <p>Działa z ikony na ekranie głównym, także bez sieci. Dane są zapisywane na tym telefonie.</p>
      <p class="t-sub">Usunięcie ikony usuwa także dane. Przed usunięciem zrób kopię w ustawieniach.</p>
      <button class="btn btn-primary" @click=${() => idz('dzis')}>Wróć do ekranu Dziś</button>
    </section>`;
  }
  return html`<section class="view">
    <header class="stack" style="gap:6px"><span class="t-sub">${ios ? 'iPhone i iPad' : 'Instalacja'}</span><h1 class="t-title">Dodaj aplikację do ekranu głównego</h1>
      <p class="t-sub">Z ikony aplikacja działa na pełnym ekranie i bez sieci. Dane wpisane tutaj, w przeglądarce, <b style="color:var(--text)">nie przejdą</b> do ikony, więc wizyty zapisuj dopiero po instalacji.</p></header>
    ${ios ? html`<ol class="kroki">
      <li><div><b>Otwórz tę stronę w Safari</b><span>Jeśli czytasz to w innej przeglądarce, skopiuj adres i wklej go w Safari.</span></div></li>
      <li><div><b>Dotknij „Udostępnij”</b><span>To kwadrat ze strzałką w górę. Jeśli go nie widać, dotknij „···” przy pasku adresu i wybierz „Udostępnij”.</span></div></li>
      <li><div><b>Wybierz „Do ekranu początkowego”</b><span>Pozycja jest niżej na liście. Jeśli pojawi się przełącznik otwierania jako aplikacji, zostaw go włączony i dotknij „Dodaj”.</span></div></li>
      <li><div><b>Otwórz aplikację z nowej ikony</b><span>Ustaw plan i od tej chwili korzystaj tylko z ikony.</span></div></li>
    </ol>` : html`<ol class="kroki">
      <li><div><b>Otwórz menu przeglądarki</b><span>W Chrome i Edge to trzy kropki przy pasku adresu.</span></div></li>
      <li><div><b>Wybierz „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”</b><span>Na komputerze ikona instalacji bywa też w pasku adresu.</span></div></li>
      <li><div><b>Otwórz aplikację z nowej ikony</b><span>Dane z karty przeglądarki zostają w tej przeglądarce.</span></div></li>
    </ol>`}
    <p class="t-cap">Aplikacja nie ma konta ani serwera. ${stan.wersja ? 'Wersja ' + stan.wersja.wersja + '.' : ''}</p>
    <button class="btn btn-second" @click=${dalej}>${skonfigurowano ? 'Wróć do aplikacji w przeglądarce' : 'Na razie tylko oglądam w przeglądarce'}</button>
    ${skonfigurowano ? nothing : html`<p class="t-cap">Podgląd w przeglądarce działa w pełni, ale jego dane są osobne.</p>`}
  </section>`;
}
