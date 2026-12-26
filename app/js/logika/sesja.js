// Wizyta na dany dzień: pozycje z liczbą serii, zakresem, RIR i przerwą, po korektach z oceny porannej i po wyborze
// właściciela (gdzie ćwiczy i co robi). Czyste funkcje. Liczby pochodzą wprost z plan.json i plan-5-16.json; ten plik
// niczego do planu nie dodaje.
//
// Dwie generacje planu: tygodnie 1–4 (poziomy 1–4, sesje A i B, wizyty L) i tygodnie 5–16 (bloki, sesje rdzenia A, B, C,
// dodatek D, wizyty L1–L4). Plan 5–16 obowiązuje od dnia, który właściciel ustawi jako poniedziałek tygodnia 5.

import { bezObciazenia, MODULY_Z_ROZGRZEWKA } from './nazwy.js';
import { maWersjeDomowe, pozycjeDomowe } from './dom14.js';
import { miejsceZ } from './historia.js';
import { dzienWPlanie, pozycjaWKolejce, kolejka as kolejkaSesji } from './harmonogram.js';
import { korektaDnia } from './korekty.js';
import { aktywny516, tydzien516, sesjaDnia516, pozycje516, kolejkaRdzenia, idSesji516, trybDnia, RDZEN } from './plan516.js';

/** Czas wersji skróconej i samej bieżni przy korekcie (plan: „Bieżnia 15–20 min i 1 seria ćwiczenia nr 1”). */
export const BIEZNIA_SKROCONA = [15, 20];
/** Przyjęty czas pracy w jednej serii, używany tylko do szacowania długości wizyty po zdjęciu serii. */
const SEK_NA_SERIE = 45;

export function sesjaPoId(plan, id) { return plan.sesje.find((s) => s.id === id) || null; }

/** Jedna pozycja planu przeliczona na poziom (1–4).
 *  Serie: tablica na poziomy albo zakres (Dom D: poziomy 1–2 dolna liczba, 3–4 górna).
 *  RIR: tablica na poziomy, zakres „od–do” (poziomy 1–2 i 3–4), stały przedział (wizyty lekkie) albo brak (ćwiczenia na czas). */
export function pozycja(p, poziom, wariantPlanu) {
  const t = poziom - 1, pozniej = poziom >= 3 ? 1 : 0;
  const zakresSerii = wariantPlanu === 'codzienny' && p.serieZakresCodzienny ? p.serieZakresCodzienny : p.serieZakres;
  const serie = p.serie ? p.serie[t] : zakresSerii[pozniej];
  let rir = null, rirTxt = null;
  if (p.rir) rir = p.rir[t];
  else if (p.rirOdDo) rir = p.rirOdDo[pozniej];
  else if (p.rirZakres) { rir = p.rirZakres[0]; rirTxt = p.rirZakres[0] + '–' + p.rirZakres[1]; }
  if (rir != null && rirTxt == null) rirTxt = String(rir);
  return {
    id: p.cwiczenie, wariant: p.wariant, modul: p.modul, serie,
    powt: p.powt || null, czas: p.czasSek || null, rir, rirTxt,
    przerwa: p.przerwaSek[1], naStrone: !!p.naStrone, bezObc: bezObciazenia(p.cwiczenie, p.wariant), opcja: !!p.opcja,
    rozgrzewkowa: false, plan: null,
  };
}

/** Pozycje sesji dla poziomu. W Dom D w wariancie codziennym brzuch idzie pierwszy (uwaga z planu). */
export function pozycjeSesji(plan, sesja, poziom, wariantPlanu) {
  let lista = (sesja.pozycje || []).map((p) => pozycja(p, poziom, wariantPlanu));
  if (sesja.id === 'DOM_D' && wariantPlanu === 'codzienny') lista = [...lista.filter((c) => c.modul === 'M6'), ...lista.filter((c) => c.modul !== 'M6')];
  return oznaczRozgrzewkowe(lista);
}
/** Seria rozgrzewkowa (nieliczona, ok. połowa ciężaru) idzie przed pierwszym ćwiczeniem sesji oraz przed pierwszym
 *  ćwiczeniem klatki, pleców i nóg. Ćwiczeń bez ciężaru nie dotyczy. */
export function oznaczRozgrzewkowe(lista) {
  const byly = new Set();
  return lista.map((c, i) => {
    const partia = c.modul === 'M2' || c.modul === 'M3' ? 'plecy' : c.modul;
    const pierwsza = i === 0 || (MODULY_Z_ROZGRZEWKA.has(c.modul) && !byly.has(partia));
    byly.add(partia);
    return { ...c, rozgrzewkowa: pierwsza && !c.bezObc };
  });
}
export function sumaSerii(lista) { return lista.reduce((a, c) => a + c.serie, 0); }

/** Korekta „baza + 2”: o jedną serię mniej w każdym ćwiczeniu (nie mniej niż jedna) i RIR o 1 wyżej. */
export function mniejSerii(lista) {
  return lista.map((c) => ({ ...c, serie: Math.max(1, c.serie - 1), rir: c.rir == null ? null : c.rir + 1, rirTxt: c.rir == null ? null : String(c.rir + 1), ...(c.ostatniaSeria ? { ostatniaSeria: null } : {}) }));
}
/** Wersja skrócona: jedna seria pierwszego ćwiczenia brzucha z dzisiejszej wizyty (gdy brzucha nie ma, pierwszego ćwiczenia).
 *  Dopisek planu 5–16 o ostatniej serii bliżej upadku znika: wersja skrócona jest na dni, w których robi się mniej. */
export function wersjaSkrocona(lista) {
  const c = lista.find((x) => x.modul === 'M6') || lista[0];
  if (!c) return [];
  return [{ ...c, serie: 1, rozgrzewkowa: false, ...(c.ostatniaSeria ? { ostatniaSeria: null, rirTxt: String(c.rir) } : {}) }];
}

/** Szacunek czasu wizyty w minutach. Dopóki nie ma trzech własnych pełnych wizyt tego rodzaju, jest to środek przedziału
 *  z planu, pomniejszony o zdjęte serie; potem średnia z własnych wizyt, zaokrąglona do 5 minut. */
export function czasWizyty(sesja, pw, dane) {
  if (pw.tryb === 'skrot') return 25;
  if (pw.tryb === 'bieznia') return 20;
  const srodek = sesja && sesja.czasMin ? (sesja.czasMin[0] + sesja.czasMin[1]) / 2 : 60;
  if (pw.tryb === 'mniej') {
    let sek = 0;
    pw.pelne.forEach((c, i) => { sek += (c.serie - pw.pozycje[i].serie) * (c.przerwa + SEK_NA_SERIE); });
    return Math.round((srodek - sek / 60) / 5) * 5;
  }
  // Własne wizyty tej samej sesji w tym samym miejscu (sesja planu 5–16 w domu trwa krócej niż na siłowni).
  const tuSamo = (w) => !pw.miejsce || !w.miejsce || w.miejsce === pw.miejsce;
  const wlasne = ((dane && dane.wizyty) || []).filter((w) => sesja && w.sesja === sesja.id && w.stan === 'pelna' && w.tryb === 'pelna' && w.start && w.koniec && tuSamo(w))
    .map((w) => (w.koniec - w.start) / 60000).filter((m) => m >= 10 && m <= 240);
  if (wlasne.length >= 3) return Math.round(wlasne.reduce((a, b) => a + b, 0) / wlasne.length / 5) * 5;
  return Math.round(srodek);
}

/** Czy reguła oceny porannej zmieniłaby dziś ciężką sesję: o serię mniej (baza + 2) albo wersja skrócona (baza + 3, objawy). */
const korektaZmienia = (kor) => kor.rodzaj === 'mniej' || kor.rodzaj === 'skrot';

/** Dzień planu 1–4 po wyborze właściciela: która sesja, czym ją zastąpiono i którą regułą oceny porannej idzie.
 *  W domu sesja z harmonogramu zostaje sobą (A, B, L1, L2: ta sama kolejka, poziom, liczba serii i przerwy), a jej pozycje
 *  to wersje domowe z dokumentu autora planu (`plan.dom`); rozgrzewka idzie na walking padzie. `pamiecDom` to zamienniki
 *  domowe zapamiętane przez właściciela. Wybór „domd” w dniu ciężkim daje „Dom D” jako krótką sesję awaryjną: dzień jest
 *  wtedy w domu, a sesja z kolejki zostaje następna (`awaryjna`, bez miejsca w kolejce).
 *  We wtorek planu podstawowego od poziomu 3 zamiast Dom D można wybrać walking pad (plan: „walking pad lub Dom D”).
 *  Wybór „ciężka” (decyzja właściciela z 24.12.2026) daje następną sesję z kolejki w każdym dniu, w całości. `reczna`
 *  mówi, że ten wybór coś zmienia: dzień nie jest ciężki z harmonogramu albo ocena poranna zmieniłaby jego sesję. */
function dzien14(plan, u, dane, dzien, co, wDomu, kor, pamiecDom) {
  const d = dzienWPlanie(plan, u, dane, dzien), reczna = co === 'ciezka' && (d.typ !== 'ciezka' || korektaZmienia(kor));
  let sesja = d.sesjaId ? sesjaPoId(plan, d.sesjaId) : null, typ = d.typ, zamiast = null, kolejka = d.kolejka;
  if (reczna && typ !== 'ciezka') {
    kolejka = pozycjaWKolejce(plan, u.wariant, dane, dzien, u.pierwszaCiezka);
    sesja = sesjaPoId(plan, kolejkaSesji(plan, u.wariant)[kolejka]); typ = 'ciezka';
  }
  const lekka = typ === 'lekka';
  // Plan podstawowy przy bazie + 3 zamienia sesję ciężką na walking pad albo odpoczynek. To już jest w domu, więc wybór
  // „dom” niczego nie zmienia i sesja z harmonogramu zostaje sobą (w zapisie to nadal Sesja A, nie Dom D).
  const samPad = !reczna && typ === 'ciezka' && kor.rodzaj === 'skrot' && u.wariant === 'podstawowy';
  let domowa = false, awaryjna = false;
  const domD = co === 'domd' && !reczna && typ === 'ciezka' && !samPad ? sesjaPoId(plan, 'DOM_D') : null;
  if (typ === 'dom' && co === 'chod') { typ = 'chod'; sesja = sesjaPoId(plan, 'WALKING_PAD'); }
  else if (domD) { zamiast = sesja.nazwa; sesja = domD; typ = 'dom'; kolejka = null; awaryjna = true; }
  else if (wDomu && !samPad && (typ === 'ciezka' || lekka) && maWersjeDomowe(plan, sesja)) domowa = true;
  // Rozgrzewka w domu: ten sam czas co w sesji, na walking padzie i z jego prędkością z planu (nie bieżni z siłowni).
  const pad = sesjaPoId(plan, 'WALKING_PAD');
  const wDomowej = domowa && sesja.rozgrzewka ? { ...sesja, rozgrzewka: { ...sesja.rozgrzewka, co: 'Walking pad', predkoscKmh: pad && pad.predkoscKmh ? pad.predkoscKmh : sesja.rozgrzewka.predkoscKmh } } : sesja;
  return {
    pola: { ...d, typ, sesjaId: sesja ? sesja.id : null, kolejka, generacja: '1-4', zamiast, zaplanowana: d.sesjaId, awaryjna },
    sesja: wDomowej, lekka, miejsce: domowa ? 'dom' : 'silownia', reczna, poCiezkiej: d.poCiezkiej,
    pozycje: () => (domowa
      ? oznaczRozgrzewkowe(pozycjeDomowe(plan, sesja, d.poziom, (p) => pozycja(p, d.poziom, u.wariant), pamiecDom))
      : pozycjeSesji(plan, sesja, d.poziom, u.wariant)),
    // Baza + 3 albo objawy w dniu ciężkim: plan podstawowy podaje walking pad albo odpoczynek, plan codzienny wersję skróconą.
    ciezkaPoSkrocie: u.wariant === 'podstawowy' ? 'pad' : 'skrot',
  };
}

/** Dzień planu 5–16 po wyborze właściciela. Sesje rdzenia i dodatek idą regułą sesji ciężkiej, wizyty L regułą wizyty lekkiej.
 *  `pamiec` to zapamiętane warianty: { 'sesja:slot:miejsce': 'Txx:wariant' }.
 *  Wybór „ciężka” (decyzja właściciela z 24.12.2026) daje następną sesję rdzenia z kolejki w każdym dniu, także dzień po
 *  poprzedniej, w całości; `przesuniety` znaczy, że z harmonogramu sesja rdzenia na ten dzień nie wypadała. */
function dzien516(plan, p516, u, dane, dzien, co, wDomu, pamiec, kor) {
  const kiedy = tydzien516(dzien, u.plan516Start), s = sesjaDnia516(p516, u, dane, dzien), tryb = trybDnia(u, dzien);
  const reczna = co === 'ciezka' && (s.typ !== 'rdzen' || korektaZmienia(kor));
  let lit = s.sesjaId, kolejka = s.kolejka, przesuniety = false, pominieta = null;
  if (reczna && s.typ !== 'rdzen') { kolejka = kolejkaRdzenia(dane, dzien, u.plan516Start); lit = RDZEN[kolejka]; przesuniety = true; }
  // Sesję rdzenia zrobiono dzień wcześniej, więc dzisiaj wypada wczorajsza wizyta lekka albo dodatek. Właściciel może
  // zamiast niej wybrać dzień bez sesji (decyzja z 23.12.2026); plan nie każe nadrabiać opuszczonego dodatku.
  else if (co === 'wolne' && s.zamiastRdzenia && lit) { pominieta = p516.sessions[lit].nazwa; lit = null; }
  const wspolne = {
    dzien, tydzien: kiedy.tydzien, poziom: null, generacja: '5-16', blok: kiedy.blok, tb: kiedy.tb, deload: kiedy.deload, poPlanie: kiedy.poPlanie,
    trybTygodnia: tryb, zamiast: null, zamiastRdzenia: s.zamiastRdzenia, przesuniety, planowany: s.planowany, pominieta,
    // Sesja, która wypadała dziś z trybu i kolejki, zanim właściciel cokolwiek wybrał.
    zaplanowana: s.sesjaId ? idSesji516(s.sesjaId) : 'WALKING_PAD',
  };
  // Dzień bez sesji: walking pad opcjonalnie, z parametrami walking padu z planu 1–4 (plan 5–16 mówi tylko „opcjonalnie”).
  if (!lit) return { pola: { ...wspolne, typ: 'chod-lub-wolne', sesjaId: 'WALKING_PAD', sesja516: null, kolejka: null }, sesja: sesjaPoId(plan, 'WALKING_PAD'), lekka: false, miejsce: 'dom', reczna: false, poCiezkiej: s.zamiastRdzenia, pozycje: () => [], ciezkaPoSkrocie: 'pad' };
  const ses = p516.sessions[lit], miejsce = wDomu ? 'dom' : 'silownia', lekka = ses.rodzaj === 'lekka', pamiecSlotow = {};
  for (const [k, v] of Object.entries(pamiec || {})) { const [sesja, slot, gdzie] = k.split(':'); if (sesja === lit && gdzie === miejsce) pamiecSlotow[slot] = v; }
  // Schłodzenie po długiej bieżni (wizyty lekkie) zostaje takie jak w wizytach L planu 1–4: plan 5–16 pomija uwagi o bezpieczeństwie.
  const wzorLekkiej = plan.sesje.find((x) => x.rodzaj === 'lekka' && x.schlodzenie);
  return {
    pola: { ...wspolne, typ: lekka ? 'lekka' : 'ciezka', sesjaId: idSesji516(lit), sesja516: lit, kolejka },
    sesja: {
      id: idSesji516(lit), nazwa: ses.nazwa, czasMin: ses.czasMin[miejsce],
      rozgrzewka: ses.rozgrzewka ? { co: wDomu ? 'Walking pad' : 'Bieżnia', minuty: ses.rozgrzewka.minuty, predkoscKmh: ses.rozgrzewka.predkoscKmh } : null,
      schlodzenie: lekka && wzorLekkiej ? wzorLekkiej.schlodzenie : null,
    },
    lekka, miejsce, reczna, poCiezkiej: s.zamiastRdzenia,
    pozycje: () => pozycje516(p516, plan, lit, kiedy, miejsce, pamiecSlotow),
    // Jak w planach 1–4: tryb codzienny zamienia sesję na wersję skróconą, tryby z dniami wolnymi na walking pad albo odpoczynek.
    ciezkaPoSkrocie: tryb === 'codzienny' ? 'skrot' : 'pad',
  };
}

/** Plan wizyty na dzień, po wyborze właściciela i po korektach z oceny porannej. Reguła oceny ma pierwszeństwo przed
 *  planem z harmonogramu, wersją skróconą i dniem bez sesji; ciężkiej sesji wybranej ręcznie nie zmienia.
 *  tryb: 'pelna', 'mniej' (o serię mniej), 'skrot' (bieżnia 15–20 min i 1 seria), 'bieznia' (sama bieżnia albo walking pad
 *        15–20 min, z możliwością odpoczynku), 'chod' (walking pad według planu), 'wolne'.
 *  opcje.wybor: { co, gdzie }. `gdzie`: 'silownia' albo 'dom'; puste znaczy miejsce z ustawień (`ustawienia.miejsce`). `co`: 'plan' (domyślnie), 'skrot' (wersja skrócona
 *        na żądanie), 'chod' (walking pad zamiast Dom D we wtorek planu podstawowego), 'ciezka' (następna ciężka sesja
 *        z kolejki, każdego dnia i w całości: reguła oceny porannej jej nie zmienia; decyzja właściciela z 24.12.2026),
 *        'wolne' (plan 5–16: dzień bez sesji zamiast wizyty lekkiej, która przeszła z wczoraj po sesji rdzenia zrobionej
 *        dzień wcześniej; wynik ma wtedy pole `pominieta` z nazwą tej wizyty), 'domd' (plan 1–4, dzień ciężki: „Dom D”
 *        jako krótka sesja awaryjna w domu; sesja z kolejki zostaje następna, wynik ma `awaryjna: true`).
 *        Wybór, który danego dnia nie ma zastosowania, jest pomijany.
 *  opcje.p516: dane planu 5–16; bez nich każdy dzień liczy się z planu 1–4.
 *  opcje.pamiec: zapamiętane warianty slotów planu 5–16.
 *  opcje.pamiecDom: zapamiętane zamienniki domowe planu 1–4: { 'A:T03': 'T33:drazek' }.
 *  opcje.naZadanie: starszy zapis wyboru wersji skróconej (to samo co wybor.co = 'skrot').
 *  Wynik ma m.in.: generacja ('1-4' albo '5-16'), miejsce ('silownia', 'dom' albo null w dniu wolnym), zamiast (nazwa sesji
 *  zastąpionej wersją domową), zaplanowana (sesja z harmonogramu sprzed wyboru właściciela), reczna (ciężka sesja z wyboru
 *  właściciela, gdy ten wybór coś zmienia), bezKorekty (ocena poranna zmieniłaby taką sesję, a nie zmienia), poCiezkiej
 *  (dzień po ciężkiej sesji zrobionej dzień przed terminem: z harmonogramu wypada to, co było wczoraj), a w planie 5–16
 *  także sesja516, blok, tb (tydzień bloku), deload, poPlanie, trybTygodnia (tryb obowiązujący tego dnia). */
export function planWizyty(plan, ustawienia, dane, dzien, opcje = {}) {
  // Miejsce: wybór właściciela na ten jeden dzień, a bez niego miejsce z ustawień („Gdzie trenujesz”).
  const wybor = opcje.wybor || {}, co = opcje.naZadanie ? 'skrot' : wybor.co, wDomu = (wybor.gdzie || miejsceZ(ustawienia)) === 'dom';
  const kor = korektaDnia(plan, dane, dzien);
  const dz = opcje.p516 && aktywny516(ustawienia, dzien)
    ? dzien516(plan, opcje.p516, ustawienia, dane, dzien, co, wDomu, opcje.pamiec, kor)
    : dzien14(plan, ustawienia, dane, dzien, co, wDomu, kor, opcje.pamiecDom);
  const sesja = dz.sesja, typ = dz.pola.typ, wDomuZTypu = typ === 'chod' || typ === 'chod-lub-wolne' || typ === 'dom';
  const reczna = dz.reczna === true;
  const wynik = {
    ...dz.pola, nazwa: sesja ? sesja.nazwa : 'Dzień wolny', korekta: kor, tryb: 'pelna', zReguly: false, naZadanie: false,
    // `poCiezkiej` opisuje plan z harmonogramu: po ręcznym wyborze ciężkiej sesji dzień nie jest już „wczorajszą wizytą”.
    reczna, bezKorekty: reczna && korektaZmienia(kor), poCiezkiej: !reczna && dz.poCiezkiej === true,
    miejsce: wDomuZTypu ? 'dom' : dz.miejsce,
    rozgrzewka: sesja && sesja.rozgrzewka ? { co: sesja.rozgrzewka.co, minuty: sesja.rozgrzewka.minuty, predkosc: sesja.rozgrzewka.predkoscKmh } : null,
    schlodzenie: sesja && sesja.schlodzenie ? sesja.schlodzenie : null,
    pozycje: [], pelne: [], odpoczynekDozwolony: false, opcjonalna: typ === 'chod-lub-wolne', czasMin: 0,
  };
  if (typ === 'wolne' || !sesja) return { ...wynik, tryb: 'wolne', miejsce: null };

  if (typ === 'chod' || typ === 'chod-lub-wolne') {
    wynik.tryb = 'chod';
    wynik.rozgrzewka = { co: 'Walking pad', minuty: sesja.czasMin, predkosc: sesja.predkoscKmh };
    if (kor.rodzaj === 'skrot') { wynik.tryb = 'bieznia'; wynik.zReguly = true; wynik.odpoczynekDozwolony = true; wynik.rozgrzewka = { ...wynik.rozgrzewka, minuty: BIEZNIA_SKROCONA }; }
    return { ...wynik, czasMin: wynik.tryb === 'bieznia' ? 20 : Math.round((sesja.czasMin[0] + sesja.czasMin[1]) / 2) };
  }

  const pelne = dz.pozycje();
  wynik.pelne = pelne; wynik.pozycje = pelne;
  const skrot = () => { wynik.tryb = 'skrot'; wynik.pozycje = wersjaSkrocona(pelne); wynik.rozgrzewka = { ...wynik.rozgrzewka, minuty: BIEZNIA_SKROCONA }; };
  const samaBieznia = (naCzym) => {
    wynik.tryb = 'bieznia'; wynik.pozycje = []; wynik.odpoczynekDozwolony = true;
    const pad = sesjaPoId(plan, 'WALKING_PAD');
    // Walking pad ma w planie własną prędkość (4–5,5 km/h); prędkość bieżni z rozgrzewki ciężkiej sesji go nie dotyczy.
    if (naCzym === 'Walking pad') { wynik.miejsce = 'dom'; wynik.rozgrzewka = { co: naCzym, minuty: BIEZNIA_SKROCONA, predkosc: pad && pad.predkoscKmh ? pad.predkoscKmh : [4, 5.5] }; }
    else wynik.rozgrzewka = { ...(wynik.rozgrzewka || { predkosc: [5, 6] }), co: wynik.rozgrzewka ? wynik.rozgrzewka.co : 'Bieżnia', minuty: BIEZNIA_SKROCONA };
  };

  if (dz.lekka) {
    // Wizyta lekka (także jej zamiennik w domu): baza + 2 albo okno po fladze dają wersję skróconą; baza + 3 albo objawy
    // dają samą bieżnię (w domu walking pad) albo odpoczynek.
    if (kor.rodzaj === 'skrot') { samaBieznia(); wynik.zReguly = true; }
    else if (kor.rodzaj === 'mniej' || kor.poFladze) { skrot(); wynik.zReguly = true; }
    else if (co === 'skrot') { skrot(); wynik.naZadanie = true; }
  } else if (!reczna) {
    // Sesja ciężka: A, B, Dom D, a w planie 5–16 sesje rdzenia i dodatek.
    if (kor.rodzaj === 'skrot') {
      wynik.zReguly = true;
      if (dz.ciezkaPoSkrocie === 'pad') samaBieznia('Walking pad');
      else skrot();
    } else if (co === 'skrot') { skrot(); wynik.naZadanie = true; }
    else if (kor.rodzaj === 'mniej') { wynik.tryb = 'mniej'; wynik.pozycje = mniejSerii(pelne); wynik.zReguly = true; }
  }
  // Ciężka sesja z wyboru właściciela (`reczna`) zostaje w całości: reguła oceny porannej jej nie zmienia (decyzja z 24.12.2026).
  wynik.czasMin = czasWizyty(sesja, wynik, dane);
  return wynik;
}
