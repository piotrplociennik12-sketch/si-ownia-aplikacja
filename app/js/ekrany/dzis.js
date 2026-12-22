// Ekran „Dziś” (decyzje 4A, 15B, 16C): jedna karta wizyty z jednym przyciskiem, odliczanie do wyjścia z listą rzeczy,
// ocena poranna jako jedenaście przycisków, a pod spodem plan wizyty z filmem przy każdym ćwiczeniu.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, teraz, idz, ustawUi, otworzArkusz } from '../stan.js';
import { wlaczNowaWersje } from '../platforma/aktualizacja.js';
import { dane, stanBazy, ustawienie, zapiszUstawienie } from '../baza/magazyn.js';
import * as W from '../wizyta.js';
import { DNI_KLUCZ, czesci, dzienTygodnia, minutyDnia, minutyDniaPlanu } from '../logika/czas.js';
import { DNI_PELNE, MIESIACE_D, ile, SERIA, CWICZENIE, MINUTA, mala, godzina, minutyZ, zakres, liczba } from '../logika/tekst.js';
import { nazwa } from '../logika/nazwy.js';
import { sumaSerii } from '../logika/sesja.js';
import { ikona } from '../komponenty/ikony.js';
import { opisPozycji, przyciskFilmu } from '../komponenty/wspolne.js';

export function dataSlownie(dzien) { const c = czesci(dzien); return DNI_PELNE[dzienTygodnia(dzien)] + ', ' + c.dzien + ' ' + MIESIACE_D[c.miesiac - 1]; }
export function etykietaTygodnia(p) {
  if (p.tydzien === 0) return 'Rozruch przed tygodniem 1';
  return 'Tydzień ' + p.tydzien + ' planu' + (p.poziom !== Math.min(p.tydzien, 4) ? ', poziom ' + p.poziom : '');
}
/** „Zamiast Sesji A”, „zamiast wizyty L1”. */
function wDopelniaczu(n) { return n.replace(/^Sesja /, 'Sesji ').replace(/^Wizyta /, 'wizyty '); }
/** Skutek korekty jednym zdaniem, takim samym na pasku oceny i w karcie wizyty. */
function skutek(p) {
  if (p.tryb === 'mniej') return 'o 1 serię mniej w każdym ćwiczeniu, RIR +1';
  if (p.tryb === 'skrot') return 'wersja skrócona, dzień zaliczony';
  if (p.tryb === 'bieznia') return '15–20 min ' + (p.rozgrzewka.co === 'Walking pad' ? 'walking padu' : 'bieżni') + ' albo odpoczynek, dzień zaliczony';
  return 'plan bez zmian';
}

// ---------- ocena poranna ----------
function przelacznikObjawow(wpis) {
  const wl = !!(wpis && wpis.flaga);
  return html`<button class="toggle" aria-pressed=${wl} @click=${() => W.zapiszOcene({ flaga: !wl })}><span>Mam objawy pogorszenia po wysiłku</span><i class="sw"></i></button>`;
}
function ocenaBlok(wpis) {
  const masa = (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); W.zapiszOcene({ masa: v >= 30 && v <= 250 ? Math.round(v * 10) / 10 : null }); };
  return html`<section class="card score">
    <div class="stack" style="gap:4px"><h2 class="t-h3">Jak się czujesz dziś rano?</h2><p class="t-sub">Ogólne zmęczenie i ból w jednej liczbie.</p></div>
    <div class="score-grid">${Array.from({ length: 11 }, (_, i) => html`<button class="num" aria-pressed=${!!wpis && wpis.ocena === i} aria-label=${'Ocena ' + i} @click=${() => { W.zapiszOcene({ ocena: i }); ustawUi({ ocenaEdycja: true }); }}>${i}</button>`)}</div>
    <div class="score-ends"><span class="t-cap">0 świetnie</span><span class="t-cap">10 nie da się funkcjonować</span></div>
    ${przelacznikObjawow(wpis)}
    <label class="pole"><span>Masa rano w kg (opcjonalnie)</span><input type="text" inputmode="decimal" autocomplete="off" placeholder="np. 72,4" .value=${wpis && wpis.masa != null ? liczba(wpis.masa) : ''} @change=${masa}></label>
    ${wpis && (wpis.ocena != null || wpis.flaga) ? html`<button class="btn-quiet" @click=${() => ustawUi({ ocenaEdycja: false, ocenaZamknieta: W.dzis() })}><u>Gotowe</u></button>` : nothing}
  </section>`;
}
function ocenaStatus(p, wpis) {
  const k = p.korekta, otworz = () => ustawUi({ ocenaEdycja: true });
  if (!wpis || (wpis.ocena == null && !wpis.flaga)) {
    if (k.poFladze && p.tryb === 'skrot') return html`<button class="status" aria-label="Wpisz ocenę poranną" @click=${otworz}><span class="dot">${ikona('warn', 18)}</span><span>Kilka dni po objawach: <b>wizyta lekka w wersji skróconej</b>. Ocena poranna jeszcze niewpisana.</span></button>`;
    return html`<button class="status" @click=${otworz}><span class="dot">${ikona('info', 18)}</span><span>Ocena poranna jeszcze niewpisana. <b>Wpisz</b></span></button>`;
  }
  const pocz = wpis.ocena == null ? 'Bez oceny porannej' : 'Ocena poranna ' + wpis.ocena + (k.baza != null ? ', baza ' + k.baza : '');
  let tresc;
  if (k.flaga) tresc = html`Objawy pogorszenia po wysiłku: <b>${skutek(p)}</b>`;
  else if (k.rodzaj === 'bezbazy') tresc = html`${pocz} zapisana. <b>Plan bez zmian</b>: baza powstanie z pierwszych ${k.bazaPotrzeba} ocen (jest ${k.bazaZ}).`;
  else tresc = html`${pocz}: <b>${skutek(p)}</b>`;
  return html`<button class="status" aria-label="Zmień ocenę poranną" @click=${otworz}><span class="dot num">${wpis.ocena == null ? ikona('warn', 18) : wpis.ocena}</span><span>${tresc}</span></button>`;
}
function ocena(p) {
  const wpis = W.ocenaDnia(), rano = minutyDnia(teraz()) < 14 * 60 && minutyDnia(teraz()) >= 4 * 60;
  const brak = !wpis || (wpis.ocena == null && !wpis.flaga);
  if (stan.ui.ocenaEdycja || (rano && brak && stan.ui.ocenaZamknieta !== W.dzis())) return ocenaBlok(wpis);
  return ocenaStatus(p, wpis);
}

// ---------- wyjście z domu ----------
const RZECZY = [['torba', 'bag', 'Torba'], ['woda', 'drop', 'Woda'], ['sluchawki', 'phones', 'Słuchawki'], ['recznik', 'towel', 'Ręcznik']];
function listaRzeczy() {
  const k = 'pre:' + W.dzis(), pre = ustawienie(k, {});
  return html`<div class="checks">${RZECZY.map(([id, ik, etykieta]) => html`<button class="check" aria-pressed=${!!pre[id]} @click=${() => { zapiszUstawienie(k, { ...pre, [id]: !pre[id] }); ustawUi({}); }}>${ikona(pre[id] ? 'check' : ik, 22)}<span>${etykieta}</span></button>`)}</div>`;
}
/** Odliczanie do wyjścia: duża liczba i jedno zdanie. Wizyta o innej porze liczy się tak samo, więc po czasie nic nie straszy. */
export function doWyjscia(wyjscieMin, terazMin) {
  const m = wyjscieMin - terazMin, g = godzina(wyjscieMin);
  if (m > 90) return { v: g, t: 'wyjście z domu, za ' + Math.floor(m / 60) + ' h ' + (m % 60) + ' min' };
  if (m > 0) return { v: m + ' min', t: 'do wyjścia o ' + g };
  return { v: g, t: m > -30 ? 'czas wychodzić' : 'planowa godzina wyjścia' };
}
function czasy(u, p) {
  // Godziny liczą się w dobie planu (4:00–4:00): wyjście ustawione np. na 0:30 należy do końca dnia, a nie do jego początku.
  const wyj = minutyDniaPlanu(minutyZ(u.godzinaWyjscia) ?? 21 * 60 + 50), start = wyj + u.czasDojscia;
  return { wyj, start, koniec: start + p.czasMin };
}
function wyjscieKarta(u, p) {
  // Po północy trwa jeszcze poprzedni dzień planu, więc jego godzina wyjścia już minęła; karta nie odlicza do następnego wieczoru.
  const c = czasy(u, p), w = doWyjscia(c.wyj, minutyDniaPlanu(minutyDnia(teraz())));
  return html`<div class="leave"><div class="pre-count"><span class="num" data-fit>${w.v}</span><span class="t-sub">${w.t}</span></div>
    <dl class="facts two"><div><dt>Start</dt><dd class="num">${godzina(c.start)}</dd></div><div><dt>Koniec ok.</dt><dd class="num">${godzina(c.koniec)}</dd></div></dl></div>${listaRzeczy()}`;
}
function trzyGodziny(u, p) {
  const c = czasy(u, p);
  return html`<dl class="facts"><div><dt>Wyjście</dt><dd class="num">${godzina(c.wyj)}</dd></div><div><dt>Start</dt><dd class="num">${godzina(c.start)}</dd></div><div><dt>Koniec ok.</dt><dd class="num">${godzina(c.koniec)}</dd></div></dl>`;
}

// ---------- plan wizyty ----------
function listaCwiczen(p) {
  if (!p.pozycje.length) return nothing;
  const r = p.rozgrzewka;
  return html`<section class="stack" style="gap:6px">
    <div class="listhead"><h2 class="t-h3">Plan wizyty</h2><span class="t-cap">film jednym dotknięciem</span></div>
    ${r ? html`<p class="t-sub">Najpierw ${r.co === 'Walking pad' ? 'walking pad' : 'bieżnia'} ${zakres(r.minuty)} min${r.predkosc ? ', ' + liczba(r.predkosc[0]) + '–' + liczba(r.predkosc[1]) + ' km/h' : ''}, tempo rozmowy.</p>` : nothing}
    <ol class="exlist">${p.pozycje.map((c, i) => html`<li class="exrow">
      <button class="exrow-main" @click=${() => otworzArkusz({ typ: 'karta', id: c.id, wariant: c.wariant })}><span class="exrow-n num">${i + 1}</span><span class="exrow-t"><b>${nazwa(c)}</b><small>${opisPozycji(c)}${c.opcja ? ', opcjonalnie' : ''}</small></span></button>
      ${przyciskFilmu(c.id, c.wariant)}</li>`)}</ol>
  </section>`;
}

function tytulSkonczonej(w) {
  if (w.stan === 'odpoczynek') return 'Odpoczynek, dzień zaliczony';
  if (w.stan === 'skrocona') return w.pozycje.length ? 'Wersja skrócona zaliczona' : (w.rozgrzewka && w.rozgrzewka.co === 'Walking pad' ? 'Walking pad zaliczony' : 'Bieżnia zaliczona');
  if (w.stan === 'niepelna') return w.nazwa + ': ' + w.zr + ' z ' + w.ws + ' serii';
  return w.nazwa + (/^Sesja|^Wizyta/.test(w.nazwa) ? ' zrobiona' : ' zrobiony');
}
export { tytulSkonczonej };

/** Dni tygodnia z ciężką sesją w harmonogramie wariantu, np. „pon., śr. i pt.”. */
const SKROTY_DNI = { pon: 'pon.', wt: 'wt.', sr: 'śr.', czw: 'czw.', pt: 'pt.', sob: 'sob.', nd: 'niedz.' };
export function dniCiezkie(wariant) {
  const dni = stan.plan.harmonogramy[wariant].dni, lista = DNI_KLUCZ.filter((k) => dni[k] === 'ciezka').map((k) => SKROTY_DNI[k]);
  return lista.length > 1 ? lista.slice(0, -1).join(', ') + ' i ' + lista[lista.length - 1] : lista.join('');
}

function kartaWizyty(u, p) {
  // Wizyta w toku ma pierwszeństwo, także gdy zaczęła się przed 4:00 i należy do poprzedniego dnia planu.
  const w = W.aktywna() || W.wizytaDnia(), skonczona = w && w.stan !== 'w-toku', wToku = w && w.stan === 'w-toku';
  if (p.tryb === 'wolne' && !w) {
    return html`<section class="card hero"><div class="hero-name"><h1 class="t-title">Dziś wolne</h1><p class="t-sub">Dzień wolny jest częścią planu. Nic nie nadrabiasz.</p></div></section>`;
  }
  /** @type {unknown} */
  let dodatek = nothing;
  /** @type {unknown} */
  let srodek = nothing;
  let tytul, meta, przyciski;
  if (skonczona) {
    const min = Math.max(1, Math.round((w.koniec - w.start) / 60000));
    tytul = tytulSkonczonej(w);
    meta = w.stan === 'odpoczynek' ? 'Reguła oceny porannej pozwala dziś odpocząć. Jutro to, co jest w planie.'
      : (w.ws ? w.zr + ' z ' + w.ws + ' serii, ' : (w.rozgrzewka && w.rozgrzewka.zrobioneMin ? w.rozgrzewka.co + ': ' + ile(w.rozgrzewka.zrobioneMin, MINUTA) + ', ' : '')) + 'razem ' + ile(min, MINUTA) + '. Zapis jest na tym telefonie.';
    przyciski = w.stan === 'odpoczynek' ? html`<button class="btn-quiet" @click=${() => W.cofnijOdpoczynek()}>${ikona('undo', 18)}<u>Cofnij odpoczynek</u></button>`
      : html`<button class="btn btn-primary" @click=${() => idz('po')}>Podsumowanie wizyty</button>`;
  } else {
    const domowa = p.typ === 'chod' || p.typ === 'chod-lub-wolne' || p.typ === 'dom' || (p.tryb === 'bieznia' && p.rozgrzewka.co === 'Walking pad');
    const przed = minutyDnia(teraz()) >= 12 * 60 || minutyDnia(teraz()) < 4 * 60;
    tytul = p.tryb === 'skrot' ? 'Wersja skrócona' : p.tryb === 'bieznia' ? (p.rozgrzewka.co === 'Walking pad' ? 'Walking pad' : 'Sama bieżnia') : p.nazwa;
    if (p.tryb === 'skrot') meta = 'Zamiast ' + wDopelniaczu(p.nazwa) + ': bieżnia 15–20 min i 1 seria, ' + mala(nazwa(p.pozycje[0])) + '. Ok. ' + p.czasMin + ' min.';
    else if (p.tryb === 'bieznia') meta = 'Zamiast ' + wDopelniaczu(p.nazwa) + ': 15–20 min w spokojnym tempie. Możesz też odpocząć, dzień będzie zaliczony.';
    else if (p.tryb === 'chod') meta = zakres(p.rozgrzewka.minuty) + ' min, tempo swobodnej rozmowy.' + (p.opcjonalna ? ' Dziś możesz też mieć wolne.' : '');
    else {
      meta = ile(p.pozycje.length, CWICZENIE) + ', ' + ile(sumaSerii(p.pozycje), SERIA) + (p.tryb === 'mniej' ? ' (o 1 mniej w każdym)' : '') + ', ok. ' + p.czasMin + ' min';
      // Wizyta lekka jest krótka celowo: plan przedziela nią ciężkie sesje. Napis ma to powiedzieć, żeby krótki plan nie wyglądał na błąd.
      if (p.typ === 'lekka' && p.tryb === 'pelna') meta = 'Dzień lekki z planu: ' + meta + '. Ciężkie sesje są w ' + dniCiezkie(u.wariant);
    }
    if (!dane.maszyny.length && (p.tryb === 'pelna' || p.tryb === 'mniej') && !domowa) dodatek = html`<p class="t-sub">oraz zadanie zero: zdjęcia i ustawienia maszyn</p>`;
    srodek = wToku || domowa ? nothing : przed ? wyjscieKarta(u, p) : trzyGodziny(u, p);
    przyciski = html`<button class="btn btn-primary" @click=${() => W.zacznij()}>${wToku ? 'Wracam do wizyty' : (domowa ? 'Zaczynam' : 'Zaczynam wizytę')}</button>
      ${!wToku && p.odpoczynekDozwolony ? html`<button class="btn-quiet" @click=${() => W.odpoczynekZReguly()}><u>Odpoczywam dziś</u></button>` : nothing}
      ${wToku ? html`<button class="btn-quiet" @click=${() => otworzArkusz({ typ: 'usun' })}><u>Usuń zapis tej wizyty</u></button>` : nothing}`;
  }
  return html`<section class="card hero">
    <div class="hero-name"><h1 class="t-title">${tytul}</h1>${dodatek}<p class="t-sub">${meta}</p></div>
    ${srodek}<div class="hero-actions">${przyciski}</div></section>`;
}

function banery() {
  const b = [];
  if (stan.podglad) b.push(html`<div class="baner info">${ikona('info')}<span>To podgląd w aplikacji Claude: bez filmu w oknie, aparatu i kopii do pliku, a wpisane dane mogą zniknąć. Do treningu służy aplikacja z ikony na ekranie głównym.</span></div>`);
  else if (!stanBazy.trwale) b.push(html`<div class="baner">${ikona('warn')}<span>Aplikacja działa bez zapisu danych: po jej zamknięciu wszystko, co wpiszesz, zniknie. To tylko podgląd.</span></div>`);
  else if (stan.wPrzegladarce) b.push(html`<a class="baner info" href="#/instalacja" style="text-decoration:none">${ikona('info')}<span>Aplikacja jest otwarta w przeglądarce. Dane z przeglądarki nie przejdą do ikony na ekranie głównym. <u>Jak zainstalować</u></span></a>`);
  if (stan.nowaWersja) b.push(html`<button class="baner info" @click=${() => wlaczNowaWersje()}>${ikona('info')}<span>Jest nowa wersja aplikacji. <u>Włącz ją teraz</u> (dane zostają).</span></button>`);
  return b;
}

export function ekranDzis() {
  const u = W.ustawieniaPlanu(), p = W.planNaDzis(), w = W.aktywna() || W.wizytaDnia();
  return html`<section class="view view-dzis">
    <header class="pagehead"><div class="stack"><span class="t-sub">${dataSlownie(p.dzien)}</span><span class="t-h3">${etykietaTygodnia(p)}</span></div>
      <button class="icon-btn" aria-label="Ustawienia" @click=${() => idz('ustawienia')}>${ikona('gear')}</button></header>
    ${banery()}
    ${ocena(p)}
    ${kartaWizyty(u, p)}
    ${w && w.stan !== 'w-toku' ? nothing : listaCwiczen(p)}
  </section>`;
}
