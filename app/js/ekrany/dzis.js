// Ekran „Dziś” (decyzje 4A, 15B, 16C): jedna karta wizyty z jednym przyciskiem, odliczanie do wyjścia z listą rzeczy,
// ocena poranna jako jedenaście przycisków, a pod spodem plan wizyty z filmem przy każdym ćwiczeniu.
// Plan z harmonogramu zaczyna się jednym dotknięciem; odnośnik „Inny plan na dziś” otwiera wybór miejsca i wersji.
import { html, nothing } from '../../vendor/lit-html/lit-html.js';
import { stan, teraz, idz, ustawUi, otworzArkusz } from '../stan.js';
import { wlaczNowaWersje } from '../platforma/aktualizacja.js';
import { dane, stanBazy, ustawienie, zapiszUstawienie } from '../baza/magazyn.js';
import * as W from '../wizyta.js';
import * as C from '../checkin.js';
import { DNI_KLUCZ, czesci, dzienTygodnia, minutyDnia, minutyDniaPlanu } from '../logika/czas.js';
import { DNI_PELNE, MIESIACE_D, ile, SERIA, CWICZENIE, MINUTA, mala, godzina, minutyZ, zakres, liczba } from '../logika/tekst.js';
import { nazwa } from '../logika/nazwy.js';
import { sumaSerii } from '../logika/sesja.js';
import { RDZEN, TRYBY } from '../logika/plan516.js';
import { ikona } from '../komponenty/ikony.js';
import { opisPozycji, przyciskFilmu } from '../komponenty/wspolne.js';

export function dataSlownie(dzien) { const c = czesci(dzien); return DNI_PELNE[dzienTygodnia(dzien)] + ', ' + c.dzien + ' ' + MIESIACE_D[c.miesiac - 1]; }
export function etykietaTygodnia(p) {
  if (p.generacja === '5-16') return p.poPlanie ? 'Plan 5–16 ukończony, tydzień ' + p.tydzien : 'Tydzień ' + p.tydzien + ' planu, blok ' + p.blok + (p.deload ? ', deload' : '');
  if (p.tydzien === 0) return 'Rozruch przed tygodniem 1';
  return 'Tydzień ' + p.tydzien + ' planu' + (p.poziom !== Math.min(p.tydzien, 4) ? ', poziom ' + p.poziom : '');
}
/** „Zamiast Sesji A”, „zamiast wizyty L1”. */
export function wDopelniaczu(n) { return n.replace(/^Sesja /, 'Sesji ').replace(/^Wizyta /, 'wizyty '); }
/** Skutek oceny porannej jednym zdaniem. Wersja skrócona, którą właściciel wybrał sam, nie jest skutkiem oceny:
 *  pasek oceny mówi wtedy „plan bez zmian”, a o wyborze mówi karta wizyty. Gdy ocena zmieniłaby ciężką sesję, a właściciel
 *  wybrał ją w całości (jego decyzja z 24.12.2026), pasek mówi to wprost: „plan bez zmian” byłoby nieprawdą. */
function skutek(p) {
  if (p.reczna && p.bezKorekty) return 'ciężka sesja z Twojego wyboru, w całości';
  if (!p.zReguly) return 'plan bez zmian';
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
    ${!(wpis && (wpis.ocena != null || wpis.flaga)) ? nothing
      // W zwykły dzień wiersz ma samo „Gotowe” na całą szerokość karty; odnośnik do check-inu dochodzi tylko wtedy, gdy check-in czeka.
      : !C.czeka() ? html`<button class="btn-quiet" @click=${() => ustawUi({ ocenaEdycja: false, ocenaZamknieta: W.dzis() })}><u>Gotowe</u></button>`
      : html`<div class="score-koniec"><button class="btn-quiet grow" @click=${() => ustawUi({ ocenaEdycja: false, ocenaZamknieta: W.dzis() })}><u>Gotowe</u></button>
        <button class="btn-quiet" @click=${() => C.otworz(C.stanDzis().tydzien)}><u>Check-in tygodnia</u></button></div>`}
  </section>`;
}
function ocenaStatus(p, wpis) {
  const k = p.korekta, otworz = () => ustawUi({ ocenaEdycja: true });
  if (!wpis || (wpis.ocena == null && !wpis.flaga)) {
    if (k.poFladze && p.tryb === 'skrot' && p.zReguly) return html`<button class="status" aria-label="Wpisz ocenę poranną" @click=${otworz}><span class="dot">${ikona('warn', 18)}</span><span>Kilka dni po objawach: <b>wizyta lekka w wersji skróconej</b>. Ocena poranna jeszcze niewpisana.</span></button>`;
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
/** W domu nie ma torby; jest sprzęt do rozłożenia (właściciel dopuścił kilka minut przygotowania, 26.12.2026).
 *  Sam walking pad niczego do rozkładania nie ma, więc pozycja „Sprzęt” jest tylko przy sesji z ćwiczeniami. */
const SPRZET = ['sprzet', 'hantel', 'Sprzęt'];
function listaRzeczy(wDomu = false, zCwiczeniami = true) {
  const k = 'pre:' + W.dzis(), pre = ustawienie(k, {});
  const rzeczy = !wDomu ? RZECZY : zCwiczeniami ? [...RZECZY.slice(1), SPRZET] : RZECZY.slice(1);
  return html`<div class="checks ${rzeczy.length === 3 ? 'trzy' : ''}">${rzeczy.map(([id, ik, etykieta]) => html`<button class="check" aria-pressed=${!!pre[id]} @click=${() => { zapiszUstawienie(k, { ...pre, [id]: !pre[id] }); ustawUi({}); }}>${ikona(pre[id] ? 'check' : ik, 22)}<span>${etykieta}</span></button>`)}</div>`;
}
/** Odliczanie do wyjścia: duża liczba i jedno zdanie. Wizyta o innej porze liczy się tak samo, więc po czasie nic nie straszy. */
export function doWyjscia(wyjscieMin, terazMin) {
  const m = wyjscieMin - terazMin, g = godzina(wyjscieMin);
  if (m > 90) return { v: g, t: 'wyjście z domu, za ' + Math.floor(m / 60) + ' h ' + (m % 60) + ' min' };
  if (m > 0) return { v: m + ' min', t: 'do wyjścia o ' + g };
  return { v: g, t: m > -30 ? 'czas wychodzić' : 'planowa godzina wyjścia' };
}
/** To samo odliczanie w domu: do startu, bez wychodzenia. Godzina startu to godzina z Ustawień (na siłowni: wyjścia). */
export function doStartu(startMin, terazMin) {
  const m = startMin - terazMin, g = godzina(startMin);
  if (m > 90) return { v: g, t: 'start w domu, za ' + Math.floor(m / 60) + ' h ' + (m % 60) + ' min' };
  if (m > 0) return { v: m + ' min', t: 'do startu o ' + g };
  return { v: g, t: m > -30 ? 'czas zaczynać' : 'planowa godzina startu' };
}
function czasy(u, p) {
  // Godziny liczą się w dobie planu (4:00–4:00): wyjście ustawione np. na 0:30 należy do końca dnia, a nie do jego początku.
  // W domu dojścia nie ma: trening zaczyna się o godzinie z Ustawień.
  const wyj = minutyDniaPlanu(minutyZ(u.godzinaWyjscia) ?? 21 * 60 + 50), start = wyj + (p.miejsce === 'dom' ? 0 : u.czasDojscia);
  return { wyj, start, koniec: start + p.czasMin };
}
function wyjscieKarta(u, p) {
  // Po północy trwa jeszcze poprzedni dzień planu, więc jego godzina wyjścia już minęła; karta nie odlicza do następnego wieczoru.
  const c = czasy(u, p), wDomu = p.miejsce === 'dom', terazMin = minutyDniaPlanu(minutyDnia(teraz()));
  const w = wDomu ? doStartu(c.start, terazMin) : doWyjscia(c.wyj, terazMin);
  return html`<div class="leave"><div class="pre-count"><span class="num" data-fit>${w.v}</span><span class="t-sub">${w.t}</span></div>
    <dl class="facts two"><div><dt>Start</dt><dd class="num">${godzina(c.start)}</dd></div><div><dt>Koniec ok.</dt><dd class="num">${godzina(c.koniec)}</dd></div></dl></div>${listaRzeczy(wDomu, p.pozycje.length > 0)}`;
}
function trzyGodziny(u, p) {
  const c = czasy(u, p);
  if (p.miejsce === 'dom') return html`<dl class="facts two"><div><dt>Start</dt><dd class="num">${godzina(c.start)}</dd></div><div><dt>Koniec ok.</dt><dd class="num">${godzina(c.koniec)}</dd></div></dl>`;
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
      <button class="exrow-main" @click=${() => otworzArkusz({ typ: 'karta', id: c.id, wariant: c.wariant })}><span class="exrow-n num">${i + 1}</span><span class="exrow-t"><b>${nazwa(c)}</b><small>${opisPozycji(c)}${c.opcja ? ', opcjonalnie' : ''}${c.superseria ? ', superseria' : ''}</small></span></button>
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

const SKROTY_DNI = { pon: 'pon.', wt: 'wt.', sr: 'śr.', czw: 'czw.', pt: 'pt.', sob: 'sob.', nd: 'niedz.' };
function wyliczDni(klucze) {
  const lista = klucze.map((k) => SKROTY_DNI[k]);
  return lista.length > 1 ? lista.slice(0, -1).join(', ') + ' i ' + lista[lista.length - 1] : lista.join('');
}
/** Dni tygodnia z ciężką sesją w harmonogramie wariantu planu 1–4, np. „pon., śr. i pt.”. */
export function dniCiezkie(wariant) { const dni = stan.plan.harmonogramy[wariant].dni; return wyliczDni(DNI_KLUCZ.filter((k) => dni[k] === 'ciezka')); }
/** Dni tygodnia z sesją rdzenia w trybie planu 5–16, np. „pon., czw. i sob.”. */
export function dniRdzenia(tryb) { const dni = stan.plan516.modes[tryb].dni; return wyliczDni(DNI_KLUCZ.filter((k) => RDZEN.includes(dni[k]))); }
export const NAZWA_TRYBU = { '3x': '3×', '4x': '4×', codzienny: 'codzienny' };

/** Tytuł planu na dziś: nazwa sesji albo to, w co zamieniła ją korekta lub wybór. */
export function tytulPlanu(p) {
  if (p.tryb === 'wolne') return 'Dziś wolne';
  if (p.tryb === 'skrot') return 'Wersja skrócona';
  if (p.tryb === 'bieznia') return p.rozgrzewka.co === 'Walking pad' ? 'Walking pad' : 'Sama bieżnia';
  return p.nazwa;
}
/** Jedno, dwa zdania o planie na dziś: co w nim jest, ile trwa i dlaczego wygląda tak, a nie inaczej.
 *  Ten sam tekst stoi w karcie na ekranie Dziś i w arkuszu „Plan na dziś”. */
export function opisPlanu(p, u, opcje = {}) {
  const zamiast = wDopelniaczu(p.zamiast || p.nazwa), pad = !!p.rozgrzewka && p.rozgrzewka.co === 'Walking pad';
  // Dzień po ciężkiej sesji zrobionej dzień przed terminem: z harmonogramu wypada to, co było wczoraj.
  const wczorajsza = p.generacja === '5-16' ? 'sesja rdzenia' : 'ciężka sesja';
  if (p.tryb === 'wolne') return p.poCiezkiej ? 'Wczoraj była ' + wczorajsza + ', więc dziś wypada wczorajszy dzień wolny.' : 'Dzień wolny jest częścią planu. Nic nie nadrabiasz.';
  if (p.tryb === 'skrot') return 'Zamiast ' + zamiast + ': ' + (pad ? 'walking pad' : 'bieżnia') + ' 15–20 min i 1 seria, ' + mala(nazwa(p.pozycje[0])) + '. Ok. ' + p.czasMin + ' min.';
  if (p.tryb === 'bieznia') return 'Zamiast ' + zamiast + ': 15–20 min w spokojnym tempie. Możesz też odpocząć, dzień będzie zaliczony.';
  if (p.tryb === 'chod') {
    return zakres(p.rozgrzewka.minuty) + ' min, tempo swobodnej rozmowy.' + (p.opcjonalna ? ' Dziś możesz też mieć wolne.' : '')
      // Dzień bez sesji (walking pad do wyboru) jest dniem przerwy; walking pad z planu, który przeszedł z wczoraj, nie.
      + (!p.poCiezkiej ? '' : p.opcjonalna ? ' Wczoraj była ' + wczorajsza + ', więc dziś jest od niej dzień przerwy.' : ' Wczoraj była ' + wczorajsza + ', więc dziś wypada wczorajszy walking pad.');
  }
  const ileCzego = ile(p.pozycje.length, CWICZENIE) + ', ' + ile(sumaSerii(p.pozycje), SERIA) + (p.tryb === 'mniej' ? ' (o 1 mniej w każdym)' : '');
  const liczby = ileCzego + ', ok. ' + p.czasMin + ' min', nowy = p.generacja === '5-16', zdania = [];
  // Wersja domowa sesji planu 1–4 (te same sesje co na siłowni, ćwiczenia z planu domowego).
  const domowa14 = !nowy && p.miejsce === 'dom' && !p.zamiast && (p.typ === 'ciezka' || p.typ === 'lekka');
  if (p.miejsce === 'dom' && p.zamiast) {
    // Sesja domowa zamiast sesji z harmonogramu: „Dom D” jako krótka sesja awaryjna, a w starszych zapisach zamiennik
    // domowy. Gdy główną częścią jest walking pad, stoi on na początku zdania. Na karcie dnia (`opcje.krotko`) zdanie
    // o walking padzie mieści się w jednym wierszu: szczegóły są niżej, w planie wizyty.
    const zPadem = pad && p.rozgrzewka.minuty[1] >= 20;
    zdania.push(zPadem && opcje.krotko ? 'W domu zamiast ' + zamiast + ', ok. ' + p.czasMin + ' min'
      : 'W domu zamiast ' + zamiast + ': ' + (zPadem ? 'walking pad ' + zakres(p.rozgrzewka.minuty) + ' min, potem ' + ileCzego + '. Ok. ' + p.czasMin + ' min' : liczby));
  // „Przesunięta na dziś” mówi się o sesji wybranej w dniu, w którym tryb jej nie przewiduje. Sesja wybrana w dniu rdzenia
  // (dzień po poprzedniej albo w całości mimo korekty) ma zwykły opis.
  } else if (nowy && p.przesuniety && !RDZEN.includes(p.planowany)) zdania.push('Sesja rdzenia przesunięta na dziś' + (p.miejsce === 'dom' ? ', w domu' : '') + ': ' + liczby);
  else if (nowy && p.miejsce === 'dom') zdania.push('W domu: ' + liczby);
  // Wizyta lekka w dniu po ciężkiej sesji zrobionej dzień przed terminem: jedno zdanie mówi, skąd się wzięła.
  else if (p.typ === 'lekka' && p.tryb === 'pelna' && p.poCiezkiej) zdania.push('Wizyta lekka po wczorajszej ' + (nowy ? 'sesji rdzenia' : 'ciężkiej sesji') + (domowa14 ? ', w domu' : '') + ': ' + liczby);
  // Wizyta lekka jest krótka celowo: plan przedziela nią ciężkie sesje. Napis ma to powiedzieć, żeby krótki plan nie wyglądał na błąd.
  else if (p.typ === 'lekka' && p.tryb === 'pelna') zdania.push('Dzień lekki z planu' + (domowa14 ? ', w domu' : '') + ': ' + liczby + '. ' + (nowy ? 'Sesje rdzenia są w ' + dniRdzenia(p.trybTygodnia) : 'Ciężkie sesje są w ' + dniCiezkie(u.wariant)));
  else if (domowa14) zdania.push('W domu: ' + liczby);
  else zdania.push(liczby);
  // Dodatek (sesja D) albo zamiennik domowy, który po ciężkiej sesji przeszedł z wczoraj: osobne zdanie.
  if (p.poCiezkiej && !(p.typ === 'lekka' && p.tryb === 'pelna')) zdania.push('Wczoraj była ' + wczorajsza + ', więc dziś wypada wczorajsza wizyta zamiast niej');
  if (nowy && p.deload) zdania.push('Deload: mniej serii i RIR 4, ciężary bez zmian');
  if (nowy && p.poPlanie) zdania.push('Plan 5–16 jest ukończony: aplikacja powtarza jego blok 3, a następny plan jest do ustalenia');
  // Jedno zdanie zostaje bez kropki (jak dotąd w karcie); kilka zdań łączy kropka i kropka kończy całość.
  return zdania.length > 1 ? zdania.map((z) => z.replace(/\.$/, '')).join('. ') + '.' : zdania[0];
}

function kartaWizyty(u, p, o) {
  // Wizyta w toku ma pierwszeństwo, także gdy zaczęła się przed 4:00 i należy do poprzedniego dnia planu.
  const w = W.aktywna() || W.wizytaDnia(), skonczona = w && w.stan !== 'w-toku', wToku = w && w.stan === 'w-toku';
  if (p.tryb === 'wolne' && !w) {
    // Dzień wolny zostaje domyślny. Odnośnik prowadzi do ciężkiej sesji z kolejki, którą da się wybrać każdego dnia.
    return html`<section class="card hero"><div class="hero-name"><h1 class="t-title">Dziś wolne</h1><p class="t-sub">${opisPlanu(p, u)}</p></div>
      ${o.co.length > 1 ? html`<div class="hero-actions"><button class="btn-quiet" @click=${() => otworzArkusz({ typ: 'plan' })}><u>Inny plan na dziś</u></button></div>` : nothing}</section>`;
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
    const domowa = p.miejsce === 'dom', zCwiczeniami = p.tryb === 'pelna' || p.tryb === 'mniej';
    const przed = minutyDnia(teraz()) >= 12 * 60 || minutyDnia(teraz()) < 4 * 60;
    tytul = tytulPlanu(p); meta = opisPlanu(p, u, { krotko: true });
    // Pierwszy tydzień bloku planu 5–16: karta mówi, co się w tym bloku zmienia (tekst z planu).
    const blok = p.generacja === '5-16' && p.tb === 1 && !p.poPlanie && p.typ === 'ciezka' && zCwiczeniami ? stan.plan516.blocks.find((x) => x.nr === p.blok) : null;
    // Gdy plan na dziś jest wyborem właściciela, karta mówi to wprost i podaje, co było w harmonogramie.
    // Plan z harmonogramu to plan w miejscu z Ustawień: przy domyślnym domu jednodniowa siłownia jest wyborem.
    // Gdy sesja nazywa się tak samo w obu miejscach (plan 5–16, wersja skrócona), zdanie dopowiada miejsce.
    const zPlanu = o.zmieniony ? o.plan('plan', o.domyslne) : null;
    const zHarmonogramu = !zPlanu ? null : tytulPlanu(zPlanu) + (tytulPlanu(zPlanu) === tytulPlanu(p) && zPlanu.miejsce && zPlanu.miejsce !== p.miejsce ? (zPlanu.miejsce === 'dom' ? ' w domu' : ' na siłowni') : '');
    dodatek = html`${zHarmonogramu ? html`<p class="t-sub">Twój wybór na dziś (plan z harmonogramu: ${zHarmonogramu}).</p>` : nothing}
      ${!dane.maszyny.length && zCwiczeniami && !domowa ? html`<p class="t-sub">oraz zadanie zero: zdjęcia i ustawienia maszyn</p>` : nothing}
      ${blok ? html`<p class="t-sub">Blok ${p.blok}: ${blok.zmiana}.</p>` : nothing}`;
    // Godziny są także w domu (start i koniec zamiast wyjścia): przewidywana godzina końca była jedną z barier.
    srodek = wToku ? nothing : przed ? wyjscieKarta(u, p) : trzyGodziny(u, p);
    // Wybór innego planu działa do startu wizyty. Odnośnik jest wtedy, gdy plan daje dziś cokolwiek do wyboru.
    const jestWybor = !wToku && (o.co.length > 1 || o.miejsca.length > 1);
    przyciski = html`<button class="btn btn-primary" @click=${() => W.zacznij()}>${wToku ? 'Wracam do wizyty' : (domowa ? 'Zaczynam' : 'Zaczynam wizytę')}</button>
      ${jestWybor ? html`<button class="btn-quiet" @click=${() => otworzArkusz({ typ: 'plan' })}><u>Inny plan na dziś</u></button>` : nothing}
      ${!wToku && p.odpoczynekDozwolony ? html`<button class="btn-quiet" @click=${() => W.odpoczynekZReguly()}><u>Odpoczywam dziś</u></button>` : nothing}
      ${wToku ? html`<button class="btn-quiet" @click=${() => otworzArkusz({ typ: 'usun' })}><u>Usuń zapis tej wizyty</u></button>` : nothing}`;
  }
  return html`<section class="card hero">
    <div class="hero-name"><h1 class="t-title">${tytul}</h1>${dodatek}<p class="t-sub">${meta}</p></div>
    ${srodek}<div class="hero-actions">${przyciski}</div></section>`;
}

function banery(p, u) {
  const b = [];
  if (stan.podglad) b.push(html`<div class="baner info">${ikona('info')}<span>To podgląd w aplikacji Claude: bez filmu w oknie, aparatu i kopii do pliku, a wpisane dane mogą zniknąć. Do treningu służy aplikacja z ikony na ekranie głównym.</span></div>`);
  else if (!stanBazy.trwale) b.push(html`<div class="baner">${ikona('warn')}<span>Aplikacja działa bez zapisu danych: po jej zamknięciu wszystko, co wpiszesz, zniknie. To tylko podgląd.</span></div>`);
  else if (stan.wPrzegladarce) b.push(html`<a class="baner info" href="#/instalacja" style="text-decoration:none">${ikona('info')}<span>Aplikacja jest otwarta w przeglądarce. Dane z przeglądarki nie przejdą do ikony na ekranie głównym. <u>Jak zainstalować</u></span></a>`);
  // Plan 1–4 ma cztery tygodnie. Od piątego ekran przypomina o planie 5–16, dopóki właściciel nie ustawi jego startu i trybu.
  if (p.generacja === '1-4' && p.tydzien >= 5 && stan.plan516 && !(u.plan516Start && TRYBY.includes(u.plan516Tryb))) {
    b.push(html`<a class="baner info" href="#/ustawienia" style="text-decoration:none">${ikona('info')}<span>Plan 1–4 ma cztery tygodnie. Plan 5–16 włączysz w Ustawieniach, podając poniedziałek startu i tryb tygodnia. <u>Otwórz Ustawienia</u></span></a>`);
  }
  // Planowany dzień wolny: plan dnia zostaje taki jak zwykle, a zdanie mówi tylko to, co jest prawdą (dzień nie przerywa
  // passy; zaliczony nie jest). Nie jest przyciskiem: planowanie dni wolnych jest w karcie Regularność, nie o jedno
  // dotknięcie od startu wizyty. Dwie linie na ekranie właściciela: dłuższe zdanie spycha film pierwszego ćwiczenia pod
  // pasek kart (pilnuje tego test w test/e2e/wolne.test.mjs).
  if (W.dzisWolny()) b.push(html`<div class="baner info" data-dzien-wolny>${ikona('info')}<span>Dziś zaplanowany dzień wolny: nie przerywa passy. Trening zrobiony dziś liczy się normalnie.</span></div>`);
  if (stan.nowaWersja) b.push(html`<button class="baner info" @click=${() => wlaczNowaWersje()}>${ikona('info')}<span>Jest nowa wersja aplikacji. <u>Włącz ją teraz</u> (dane zostają).</span></button>`);
  return b;
}

/** Data i tydzień planu. W planie 1–4 to przycisk do arkusza „Poziom planu”: wyjaśnienie poziomu jest pod ręką, a ekran
 *  nie dostaje ani jednej linii więcej (główny przycisk i film pierwszego ćwiczenia zostają tam, gdzie były). */
function naglowekDnia(p) {
  const data = dataSlownie(p.dzien), tydzien = etykietaTygodnia(p);
  const srodek = html`<span class="t-sub">${data}</span><span class="t-h3">${tydzien}</span>`;
  if (!W.opisPoziomuNa(p.dzien)) return html`<div class="stack">${srodek}</div>`;
  return html`<button class="stack headbtn" data-poziom aria-label=${data + ', ' + tydzien + '. Pokaż, od czego zależy poziom planu'} @click=${() => otworzArkusz({ typ: 'poziom' })}>${srodek}</button>`;
}

export function ekranDzis() {
  const u = W.ustawieniaPlanu(), o = W.opcjeNaDzis(), p = o.plan(o.wybrane.co, o.wybrane.gdzie), w = W.aktywna() || W.wizytaDnia();
  return html`<section class="view view-dzis">
    <header class="pagehead">${naglowekDnia(p)}
      <button class="icon-btn" aria-label="Ustawienia" @click=${() => idz('ustawienia')}>${ikona('gear')}</button></header>
    ${banery(p, u)}
    ${ocena(p)}
    ${kartaWizyty(u, p, o)}
    ${w && w.stan !== 'w-toku' ? nothing : listaCwiczen(p)}
  </section>`;
}
