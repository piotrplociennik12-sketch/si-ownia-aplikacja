// Ekran po wizycie (decyzja 11D): zapalona kratka dnia i jeden dowód postępu.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, idz, teraz } from '../stan.js';
import { dane, ustawienie } from '../baza/magazyn.js';
import * as W from '../wizyta.js';
import { ile, odm, SERIA, MINUTA, CWICZENIE, DZIEN, liczba, DNI_NA } from '../logika/tekst.js';
import { nazwa } from '../logika/nazwy.js';
import { dowodPostepu, maHistorie } from '../logika/progresja.js';
import { kodWizyty, tydzienSiatki, ZALICZONE, cosZrobiono, dniOdOstatniejWizyty } from '../logika/regularnosc.js';
import { LIMIT_SKROTU } from '../logika/wybor.js';
import { nastepnyDzienCiezki, ciezkaZrobiona } from '../logika/harmonogram.js';
import { RDZEN, nastepnyDzienRdzenia, aktywny516, sesja516ZId, nazwaSesji } from '../logika/plan516.js';
import { dzienTygodnia, poniedzialek, dodajDni } from '../logika/czas.js';
import { ikona } from '../komponenty/ikony.js';
import { dataSlownie, tytulSkonczonej } from './dzis.js';
import { zrobKopie } from './ustawienia.js';
import * as C from '../checkin.js';

function kratka(w, kod, przerwa, pierwsza) {
  const powrot = przerwa.length > 0;
  const u = W.ustawieniaPlanu(), tydz = tydzienSiatki(stan.plan, u, dane, w.dzien, W.pierwszyDzien(), { p516: stan.plan516 }), zal = tydz.filter((d) => ZALICZONE.has(d.kod)).length;
  const gdzie = pierwsza ? 'To pierwsza kratka w siatce.' : 'To ' + zal + '. zaliczony dzień w tym tygodniu.';
  // Ostatnia ciężka sesja tygodnia: komplet jest warunkiem awansu poziomu. Zdanie mówi tylko tyle; czy awans będzie,
  // zależy jeszcze od objawów po wysiłku, a tego nie wolno przedstawiać jako ceny za ich zaznaczenie.
  const poz = ciezkaZrobiona(w) ? W.opisPoziomuNa(w.dzien) : null;
  const komplet = poz && poz.biezacy.stan === 'komplet' ? ' Komplet ciężkich sesji w tym tygodniu: to warunek awansu na poziom ' + (poz.poziom + 1) + '.' : '';
  return html`<div class="lit"><i class="cell s-${kod} ${powrot ? 'ret' : ''} pop" aria-hidden="true"></i><div class="stack" style="gap:4px"><span class="t-h3">${kod === 'P' ? 'Kratka zapalona w połowie' : 'Kratka zapalona'}</span>
    <span class="t-sub">${gdzie}${komplet}${kod === 'P' ? ' Niepełna wizyta też się liczy.' : ''}${przerwa.length === 1 ? ' Kratka ma znacznik powrotu po jednym opuszczonym dniu.' : ''}</span></div></div>`;
}
/** Rezerwa wersji skróconej na żądanie po tej wizycie: ile dni zostało w tygodniu wizyty. */
function rezerwaPo(w) {
  const od = poniedzialek(w.dzien), do_ = dodajDni(od, 6);
  const uzyte = new Set(dane.wizyty.filter((x) => x.naZadanie === true && x.dzien >= od && x.dzien <= do_ && cosZrobiono(x)).map((x) => x.dzien)).size;
  return Math.max(0, LIMIT_SKROTU - uzyte);
}
/** Jedna linia pod kratką. Kolejność: powrót po przerwie, po której był ekran powrotu (co najmniej dwa opuszczone dni),
 *  jest ważniejszy niż wszystko inne; po wersji skróconej na żądanie stoi stan rezerwy; w pozostałych przypadkach dowód
 *  postępu albo zapisany punkt odniesienia. Po jednym opuszczonym dniu wystarcza znacznik na kratce: w planie codziennym
 *  pojedynczy dzień wypada często i nie może za każdym razem zasłaniać dowodu postępu. */
function dowod(w, kod, przerwa) {
  if (przerwa.length >= 2) {
    // Długość przerwy to dni kalendarzowe bez wizyty, a nie liczba dni, które wypadły z planu: w planie z dniami wolnymi
    // „2 dni” po tygodniu nieobecności mówiłoby nieprawdę.
    const od = dniOdOstatniejWizyty(dane, w.dzien), n = od != null ? od - 1 : przerwa.length;
    return html`<div class="proofline"><span class="t-label">Powrót po przerwie</span><span class="v num">${ile(n, DZIEN)}</span><span class="t-sub">bez wizyty ${odm(n, ['zakończony', 'zakończone', 'zakończonych'])} tą wizytą. Ta kratka dostaje znacznik powrotu.</span></div>`;
  }
  if (kod === 'S' && w.naZadanie) {
    return html`<div class="proofline"><span class="t-label">Rezerwa na ten tydzień</span><span class="v num">${rezerwaPo(w)} z ${LIMIT_SKROTU} dni</span><span class="t-sub">Wersja skrócona na żądanie jest na dni, w których inaczej nie byłoby wizyty.</span></div>`;
  }
  const l = { zr: w.zr, ws: w.ws };
  if (!l.ws) {
    const r = w.rozgrzewka;
    return r && r.zrobioneMin ? html`<div class="proofline"><span class="t-label">${r.co}</span><span class="v num">${ile(r.zrobioneMin, MINUTA)}</span><span class="t-sub">Zapisane na tym telefonie.</span></div>` : nothing;
  }
  if (kod === 'S') return nothing;
  const d = dowodPostepu(dane, w);
  if (d) {
    // Ćwiczenie bez dokładanego ciężaru (pompki, podciąganie, deska) ma dowód w powtórzeniach albo sekundach, bez kilogramów.
    const sek = d.rodzaj === 'sek', v = d.rodzaj === 'kg' ? '+' + liczba(d.roznica) + ' kg' : '+' + d.roznica + (sek ? ' s' : ' powt.');
    const sub = d.rodzaj === 'kg' ? nazwa(d.pozycja) + ': ' + liczba(d.dzis) + ' kg, ostatnio ' + liczba(d.ostatnio) + ' kg'
      : nazwa(d.pozycja) + (d.dzis != null ? ', ' + liczba(d.dzis) + ' kg' : '') + ': ' + d.powtDzis.join(', ') + (sek ? ' s' : '') + ' (ostatnio ' + d.powtOstatnio.join(', ') + ')';
    return html`<div class="proofline"><span class="t-label">Dowód postępu</span><span class="v num">${v}</span><span class="t-sub">${sub}</span></div>`;
  }
  const tekst = maHistorie(dane, w) ? 'Bez przyrostu względem ostatniego razu. Dowód pojawi się, gdy dojdzie powtórzenie albo ciężar.' : 'Od następnej wizyty z tymi ćwiczeniami zobaczysz tu różnicę względem dziś.';
  return html`<div class="proofline"><span class="t-label">Punkt odniesienia zapisany</span><span class="v num">${ile(l.zr, SERIA)}</span><span class="t-sub">${tekst}</span></div>`;
}

/** Po ilu dniach bez kopii ekran po wizycie o niej przypomina (w Ustawieniach stoi rada: kopia po każdym tygodniu). */
const DNI_DO_KOPII = 7;
/** Przypomnienie o kopii danych: cicha linia, gdy kopii nie było od tygodnia albo nigdy. Stoi tu, bo po wizycie telefon
 *  jest w ręku, a ekran Dziś ma zostać bez dodatków. */
export function przypomnienieOKopii() {
  if (stan.podglad) return nothing;
  const ost = ustawienie('ostatniaKopia', null), dni = typeof ost === 'number' && Number.isFinite(ost) ? Math.floor((teraz() - ost) / 86400000) : null;
  if (dni != null && dni < DNI_DO_KOPII) return nothing;
  return html`<div class="hint kop-przyp" data-przypomnienie-kopii>${ikona('share', 20)}<span class="grow">${dni == null ? 'Kopii danych jeszcze nie było.' : 'Ostatnia kopia danych: ' + ile(dni, DZIEN) + ' temu.'} Dane są tylko w tym telefonie.</span>
    <button class="chip" ?disabled=${!!stan.ui.kopiaWToku} @click=${() => zrobKopie(false)}>Zrób kopię</button></div>`;
}

/** Check-in tygodnia, gdy czeka (niedziela i trzy dni zapasu): cicha linia z przyciskiem. Po wizycie telefon jest w ręku. */
function liniaCheckinu() {
  const s = C.stanDzis();
  if (!s.doZrobienia) return nothing;
  return html`<div class="hint kop-przyp" data-checkin-po>${ikona('chart', 20)}<span class="grow">${s.zalegly ? 'Check-in' : 'Niedziela: check-in'} tygodnia ${s.numer} jeszcze przed Tobą.</span>
    <button class="chip" @click=${() => C.otworz(s.tydzien)}>Zrób check-in</button></div>`;
}

export function ekranPo() {
  const w = W.doPodsumowania(), kod = w ? kodWizyty(w) : null;
  if (!w || !kod) { queueMicrotask(() => idz(W.aktywna() ? 'sesja' : 'dzis', { zastap: true })); return nothing; }
  const min = Math.max(1, Math.round((w.koniec - w.start) / 60000)), cwiczen = w.kolej.filter((i) => W.seriePozycji(w, i).length).length;
  // Pierwsza kratka: przed tą wizytą nie ma żadnego zaliczonego dnia (dzień wpisany wstecznie jako opuszczony nim nie jest).
  const pierwsza = !dane.wizyty.some((x) => x.id !== w.id && ZALICZONE.has(kodWizyty(x)));
  // Opuszczone dni bezpośrednio przed tą wizytą: wizyta po przerwie dostaje znacznik i własną linię. Pierwsza kratka
  // w siatce powrotem nie jest, nawet po pustych dniach od instalacji: nie było do czego wracać.
  const przerwa = pierwsza ? [] : W.przerwaPrzedDniem(w.dzien);
  // Wersja skrócona zamiast sesji z kolejki: sesja wraca na najbliższy dzień, na który plan ją przewiduje.
  // O tym, czy dzień miał sesję z kolejki, mówi zapis wizyty (pole `zaplanowana`), a nie dzisiejsze ustawienia.
  const u = W.ustawieniaPlanu(), nowy = w.plan === '5-16', zKolejki14 = Object.values(stan.plan.harmonogramy).flatMap((h) => h.kolejkaStart);
  // To samo dotyczy „Dom D” wybranego jako krótka sesja awaryjna: dzień jest zaliczony, a sesja z kolejki zostaje następna.
  const zamiastCiezkiej = (kod === 'S' || w.awaryjna === true) && (nowy ? RDZEN.includes(sesja516ZId(w.zaplanowana)) : zKolejki14.includes(w.zaplanowana));
  const wraca = !zamiastCiezkiej ? null : !nowy ? nastepnyDzienCiezki(stan.plan, u.wariant, w.dzien)
    : stan.plan516 && aktywny516(u, w.dzien) ? nastepnyDzienRdzenia(stan.plan516, u, w.dzien) : null;
  const wracajaca = wraca ? nazwaSesji(stan.plan, stan.plan516, w.zaplanowana) || w.nazwa : null;
  return html`<section class="view view-po">
    <div class="stack" style="gap:8px"><span class="t-label">${dataSlownie(w.dzien)}</span><h1 class="t-title">${tytulSkonczonej(w)}</h1>
      <p class="t-sub">${w.ws ? w.zr + ' z ' + ile(w.ws, SERIA) + ', ' + ile(cwiczen, CWICZENIE) + ', ' : ''}${ile(min, MINUTA)}${wraca ? '. ' + wracajaca + ' wraca do kolejki na ' + DNI_NA[dzienTygodnia(wraca)] + '.' : ''}</p></div>
    ${kratka(w, kod, przerwa, pierwsza)}
    ${dowod(w, kod, przerwa)}
    <div class="hint">${ikona('warn')}<span>Wstań powoli i wypij wodę. Jutro rano wpisz ocenę poranną.</span></div>
    <div class="stack" style="gap:6px"><button class="btn btn-primary" @click=${() => idz('regularnosc')}>Zobacz regularność</button>
      ${kod === 'P' ? html`<button class="btn btn-second" @click=${() => W.wznow()}>Wróć do wizyty</button>` : nothing}
      <button class="btn-quiet" @click=${() => idz('dzis')}><u>Wróć do ekranu Dziś</u></button></div>
    ${liniaCheckinu()}
    ${przypomnienieOKopii()}
  </section>`;
}
