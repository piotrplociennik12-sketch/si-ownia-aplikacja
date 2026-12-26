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
const WSTECZNY = ['wpis wsteczny', 'wpisy wsteczne', 'wpisów wstecznych'];
/** Nazwy tego, co liczy `porownaj` w polu doStraty, w kolejności, w jakiej stoją w zdaniu. */
const WPISY = [['wizyty', WIZYTA], ['wsteczne', WSTECZNY], ['serie', SERIA], ['oceny', ['ocena poranna', 'oceny poranne', 'ocen porannych']],
  ['maszyny', ['ustawienie maszyny', 'ustawienia maszyn', 'ustawień maszyn']], ['checkiny', ['check-in', 'check-iny', 'check-inów']],
  ['zdjecia', ['zdjęcie maszyny', 'zdjęcia maszyn', 'zdjęć maszyn']]];
/** Zwykłe nazwy grup ustawień, w kolejności od najważniejszych. Ustawienie spoza listy trafia do „inne ustawienia”.
 *  @type {[RegExp, string][]} */
const GRUPY = [[/^dniWolne$/, 'zaplanowane dni wolne'], [/^(wariant|dataStartu|pierwszaCiezka|plan516Start|plan516Tryb|plan516Tryby|historiaPlanu|dniBezSesji)$/, 'ustawienia planu'],
  [/^pierwszyDzien$/, 'dzień, od którego aplikacja liczy regularność'], [/^(godzinaWyjscia|czasDojscia)$/, 'godzina wyjścia'], [/^miejsce$/, 'miejsce treningu'], [/^cel$/, 'zdanie celu'],
  [/^(wybor|skrot):/, 'wybór planu na dany dzień'], [/^film:/, 'Twoje odnośniki do filmów'], [/^w516:/, 'zapamiętane warianty ćwiczeń']];
function grupyUstawien(klucze) {
  const nazwy = GRUPY.filter(([wzor]) => klucze.some((k) => wzor.test(k))).map(([, nazwa]) => nazwa);
  return klucze.some((k) => !GRUPY.some(([wzor]) => wzor.test(k))) ? [...nazwy, 'inne ustawienia'] : nazwy;
}
const dwa = (n) => String(n).padStart(2, '0');
const chwila = (ms) => { const d = new Date(ms); return d.getDate() + ' ' + MIESIACE_D[d.getMonth()] + ', ' + d.getHours() + ':' + dwa(d.getMinutes()); };
const dzienMiesiaca = (dzien) => { const c = czesci(dzien); return c.dzien + ' ' + MIESIACE_D[c.miesiac - 1]; };

/** „2 wizyty, 3 serie, ostatnia wizyta 22 grudnia, 1 wpis wsteczny”, „same ustawienia, bez wizyt” albo „brak danych”. */
function ileCzego(p, pusto) {
  if (pusto) return 'brak danych';
  if (!p.wizyty && !p.wsteczne && !p.serie) return 'same ustawienia, bez wizyt';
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
  // Bez trwałego zapisu (tryb „bez zapisu” po kłopocie z bazą) przywrócenie zostałoby tylko w pamięci i zniknęło po zamknięciu.
  const dlaczegoNie = stan.podglad ? 'W podglądzie przywracanie jest wyłączone.' : !stanBazy.trwale ? 'Aplikacja działa teraz bez zapisu danych, więc przywracanie jest wyłączone.'
    : zajete ? 'Przywracanie jest dostępne po zakończeniu wizyty.' : null;
  // Etykieta z rolą przycisku ma działać także z klawiatury: Enter i spacja otwierają wybór pliku.
  const klawisz = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.querySelector('input').click(); } };
  return html`${dlaczegoNie
    ? html`<button class=${klasa} disabled>${srodek}</button>`
    : html`<label class="${klasa} plik-l" role="button" tabindex="0" @keydown=${klawisz}>${srodek}<input class="plik" type="file" data-plik-kopii accept=".json,application/json,text/plain" tabindex="-1" @change=${wybrano}></label>`}
    ${dlaczegoNie ? html`<p class="t-cap">${dlaczegoNie}</p>` : nothing}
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
  const wpisy = WPISY.filter(([pole]) => d[pole]).map(([pole, formy]) => ile(d[pole], formy)).join(', '), ust = grupyUstawien(p.ustawienia).join(', ');
  const potem = ' Po przywróceniu telefon będzie miał to, co jest w kopii.';
  const ostrzezenie = wpisy ? 'W telefonie są wpisy, których nie ma w tej kopii albo które zmieniły się od jej zrobienia: ' + wpisy + '.' + (ust ? ' Różnią się też ustawienia: ' + ust + '.' : '') + potem
    : 'Ustawienia w telefonie różnią się od tych w kopii: ' + ust + '.' + potem;
  const zdjeciaWTelefonie = dane.maszyny.some((m) => m.zdjecie);
  const zgoda = () => { stan.arkusz = { ...stan.arkusz, zgoda: !a.zgoda }; zmiana(); };
  return html`${glowaArkusza('Przywróć dane z kopii', 'Plik: ' + a.nazwa)}
    <div class="kop-porownanie">
      <div class="kop-strona"><h3 class="t-h3">W kopii</h3><b>${a.kopia.utworzono ? 'z ' + chwila(a.kopia.utworzono) : 'data kopii nieznana'}</b>
        <span>${ileCzego(p.wKopii, false)}</span><span>${a.kopia.zdjecia ? 'zdjęcia maszyn: ' + a.kopia.zdjecia.length : 'bez zdjęć maszyn'}</span></div>
      <div class="kop-strona"><h3 class="t-h3">W telefonie teraz</h3><span>${ileCzego(p.wTelefonie, p.telefonPusty)}</span></div>
    </div>
    <p class="t-sub">Przywrócenie zastępuje wszystko, co jest w telefonie, zawartością tej kopii. Aplikacja wczyta się potem od nowa.</p>
    ${stan.wPrzegladarce ? html`<p class="baner info">${ikona('info')}<span>Aplikacja jest teraz otwarta w Safari, a nie z ikony na ekranie głównym. Dane przywrócone tutaj nie trafią do aplikacji z ikony: tam trzeba je przywrócić osobno.</span></p>` : nothing}
    ${!a.kopia.zdjecia && zdjeciaWTelefonie ? html`<p class="t-cap">Ta kopia nie zawiera zdjęć maszyn. Zdjęcia, które są teraz w telefonie, zostają.</p>` : nothing}
    ${p.telefonMaNowsze ? html`<div class="baner" role="alert">${ikona('warn')}<span class="grow stack" style="gap:10px">
        <span>${ostrzezenie}</span>
        <button class="toggle zwykly" aria-pressed=${a.zgoda ? 'true' : 'false'} @click=${zgoda}><span>${wpisy ? 'Usuń te wpisy z telefonu' : 'Zastąp ustawienia tymi z kopii'}</span><i class="sw"></i></button>
        <span class="t-cap">Jeśli nie masz pewności, zamknij ten arkusz i zrób najpierw kopię obecnych danych.</span></span></div>`
      : p.telefonPusty ? nothing : html`<p class="t-cap">Wszystko, co jest teraz w telefonie, jest też w tej kopii.</p>`}
    <button class="btn btn-primary" ?disabled=${wToku || (p.telefonMaNowsze && !a.zgoda)} @click=${() => przywroc(a)}>${wToku ? 'Przywracam…' : 'Zastąp dane w telefonie'}</button>
    <button class="btn-quiet" ?disabled=${wToku} @click=${zamknijArkusz}><u>Anuluj</u></button>`;
}
