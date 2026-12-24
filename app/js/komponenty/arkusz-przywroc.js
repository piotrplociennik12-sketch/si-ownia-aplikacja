// Przywracanie danych z pliku kopii: wybór pliku (w Ustawieniach i przy pierwszym uruchomieniu) oraz arkusz, który
// pokazuje, co jest w kopii, a co w telefonie, zanim cokolwiek zostanie zastąpione.
//
// Zasady: plik zły albo obcy dostaje zwykłe zdanie i niczego nie zmienia; wpisy z telefonu, których w kopii nie ma, są
// policzone i znikną dopiero po osobnej zgodzie; po zapisie aplikacja wczytuje się od nowa, żeby każdy ekran policzył
// się z tego, co naprawdę jest w bazie. Sprawdzanie pliku: logika/kopia.js, zapis: baza/kopia.js.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, ustawUi, otworzArkusz, zamknijArkusz, toast, zmiana } from '../stan.js';
import { dane, stanBazy } from '../baza/magazyn.js';
import { przywrocKopie } from '../baza/kopia.js';
import * as W from '../wizyta.js';
import { odczytajKopie, porownaj, opisPowodu } from '../logika/kopia.js';
import { ile, SERIA, WIZYTA, MIESIACE_D } from '../logika/tekst.js';
import { czesci } from '../logika/czas.js';
import { zapiszBlad } from '../platforma/bledy.js';
import { glowaArkusza } from './wspolne.js';
import { ikona } from './ikony.js';

/** Wynik przywracania czeka w pamięci sesji na ponowne wczytanie aplikacji. */
const WYNIK = 'silownia:przywracanie';
/** Kopia ze zdjęciami maszyn ma kilka megabajtów; plik wielokrotnie większy na pewno nią nie jest. */
const LIMIT_PLIKU = 60 * 1024 * 1024;
const WPIS = ['inny wpis', 'inne wpisy', 'innych wpisów'], WSTECZNY = ['wpis wsteczny', 'wpisy wsteczne', 'wpisów wstecznych'];
const dwa = (n) => String(n).padStart(2, '0');
const chwila = (ms) => { const d = new Date(ms); return d.getDate() + ' ' + MIESIACE_D[d.getMonth()] + ', ' + d.getHours() + ':' + dwa(d.getMinutes()); };
const dzienMiesiaca = (dzien) => { const c = czesci(dzien); return c.dzien + ' ' + MIESIACE_D[c.miesiac - 1]; };

/** „2 wizyty, 3 serie, ostatnia wizyta 22 grudnia, 1 wpis wsteczny” albo „brak danych”. */
function ileCzego(p, pusto) {
  if (pusto) return 'brak danych';
  return [ile(p.wizyty, WIZYTA), ile(p.serie, SERIA), p.ostatniaWizyta ? 'ostatnia wizyta ' + dzienMiesiaca(p.ostatniaWizyta) : null, p.wsteczne ? ile(p.wsteczne, WSTECZNY) : null].filter(Boolean).join(', ');
}

async function wybrano(e) {
  const pole = e.currentTarget, plik = pole.files && pole.files[0];
  pole.value = '';                                     // ten sam plik da się potem wybrać jeszcze raz
  if (!plik || W.aktywna()) return;
  let w;
  try { w = plik.size > LIMIT_PLIKU ? { ok: false, powod: 'nie-kopia', szczegol: null } : odczytajKopie(await plik.text(), stanBazy.wersjaSchematu); }
  catch (err) { w = { ok: false, powod: 'odczyt', szczegol: null }; }
  if (!w.ok) { ustawUi({ kopiaBlad: opisPowodu(w.powod, w.szczegol) }); return; }
  stan.ui = { ...stan.ui, kopiaBlad: null };
  otworzArkusz({ typ: 'przywroc', kopia: w.kopia, nazwa: plik.name, zgoda: false });
}

/** Przycisk wyboru pliku kopii. `cichy`: odnośnik na ekranie pierwszego uruchomienia; inaczej przycisk w Ustawieniach.
 *  Pole pliku siedzi w etykiecie, tak jak przy zdjęciu maszyny: dotknięcie etykiety otwiera wybór pliku bez pomocy skryptu. */
export function wejsciePrzywracania({ cichy = false } = {}) {
  const zajete = !!W.aktywna(), nazwa = cichy ? 'Mam kopię danych: przywróć' : 'Przywróć dane z kopii';
  const srodek = cichy ? html`<u>${nazwa}</u>` : html`${ikona('undo', 20)}${nazwa}`, klasa = cichy ? 'btn-quiet' : 'btn btn-second';
  return html`${stan.podglad || zajete
    ? html`<button class=${klasa} disabled>${srodek}</button>`
    : html`<label class="${klasa} plik-l" role="button" tabindex="0">${srodek}<input class="plik" type="file" data-plik-kopii accept=".json,application/json,text/plain" tabindex="-1" @change=${wybrano}></label>`}
    ${zajete ? html`<p class="t-cap">Przywracanie jest dostępne po zakończeniu wizyty.</p>` : nothing}
    ${stan.ui.kopiaBlad ? html`<p class="baner kop-blad" role="alert" data-blad-kopii>${stan.ui.kopiaBlad}</p>` : nothing}`;
}

async function przywroc(a) {
  if (stan.ui.przywracanie) return;
  ustawUi({ przywracanie: true });
  let wynik;
  try { await przywrocKopie(a.kopia); wynik = { ok: true, kiedy: a.kopia.utworzono }; }
  catch (e) { wynik = { ok: false, blad: String((e && e.message) || e) }; }
  // Błąd zapisuje się do dziennika dopiero po ponownym wczytaniu, kiedy pamięć znów zgadza się z bazą.
  try { sessionStorage.setItem(WYNIK, JSON.stringify(wynik)); } catch (e) { /* bez pamięci sesji zostaje samo wczytanie od nowa */ }
  location.hash = '#/dzis';
  location.reload();
}

/** Po ponownym wczytaniu aplikacji: jedno zdanie o tym, jak skończyło się przywracanie. */
export function komunikatPoPrzywroceniu() {
  let w = null;
  try { w = JSON.parse(sessionStorage.getItem(WYNIK) || 'null'); sessionStorage.removeItem(WYNIK); } catch (e) { return; }
  if (!w) return;
  if (!w.ok) zapiszBlad('przywracanie kopii', w.blad);
  toast(w.ok ? 'Dane przywrócone z kopii' + (w.kiedy ? ' z ' + chwila(w.kiedy) : '') + '.' : 'Przywracanie się nie udało. Dane w telefonie zostały bez zmian.', 6000);
}

export function arkuszPrzywroc(a) {
  const p = porownaj(a.kopia, dane), d = p.doStraty, wToku = !!stan.ui.przywracanie;
  const znikna = [d.wizyty ? ile(d.wizyty, WIZYTA) : null, d.serie ? ile(d.serie, SERIA) : null, d.inne ? ile(d.inne, WPIS) : null].filter(Boolean).join(', ');
  const zdjeciaWTelefonie = dane.maszyny.some((m) => m.zdjecie);
  const zgoda = () => { stan.arkusz = { ...stan.arkusz, zgoda: !a.zgoda }; zmiana(); };
  return html`${glowaArkusza('Przywróć dane z kopii', 'Plik: ' + a.nazwa)}
    <div class="kop-porownanie">
      <div class="kop-strona"><h3 class="t-h3">W kopii</h3><b>${a.kopia.utworzono ? 'z ' + chwila(a.kopia.utworzono) : 'data kopii nieznana'}</b>
        <span>${ileCzego(p.wKopii, false)}</span><span>${a.kopia.zdjecia ? 'zdjęcia maszyn: ' + a.kopia.zdjecia.length : 'bez zdjęć maszyn'}</span></div>
      <div class="kop-strona"><h3 class="t-h3">W telefonie teraz</h3><span>${ileCzego(p.wTelefonie, p.telefonPusty)}</span></div>
    </div>
    <p class="t-sub">Przywrócenie zastępuje wszystko, co jest w telefonie, zawartością tej kopii. Aplikacja wczyta się potem od nowa.</p>
    ${!a.kopia.zdjecia && zdjeciaWTelefonie ? html`<p class="t-cap">Ta kopia nie zawiera zdjęć maszyn. Zdjęcia, które są teraz w telefonie, zostają.</p>` : nothing}
    ${p.telefonMaNowsze ? html`<div class="baner" role="alert">${ikona('warn')}<span class="grow stack" style="gap:10px">
        <span>W telefonie są wpisy, których nie ma w tej kopii: ${znikna}. Po przywróceniu znikną.</span>
        <button class="toggle zwykly" aria-pressed=${a.zgoda ? 'true' : 'false'} @click=${zgoda}><span>Usuń te wpisy z telefonu</span><i class="sw"></i></button>
        <span class="t-cap">Jeśli nie masz pewności, zamknij ten arkusz i zrób najpierw kopię obecnych danych.</span></span></div>`
      : p.telefonPusty ? nothing : html`<p class="t-cap">Wszystko, co jest teraz w telefonie, jest też w tej kopii.</p>`}
    <button class="btn btn-primary" ?disabled=${wToku || (p.telefonMaNowsze && !a.zgoda)} @click=${() => przywroc(a)}>${wToku ? 'Przywracam…' : 'Zastąp dane w telefonie'}</button>
    <button class="btn-quiet" ?disabled=${wToku} @click=${zamknijArkusz}><u>Anuluj</u></button>`;
}
