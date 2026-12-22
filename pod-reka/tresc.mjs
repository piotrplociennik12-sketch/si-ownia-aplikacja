// Treść pliku „Pod ręką”: jedyne miejsce, w którym właściciel ma wszystko, do czego ma się odnieść.
// Zasada (CLAUDE.md): po każdym zamkniętym wątku pracy zaktualizuj ten plik i wgraj nowe wydanie pod tym samym adresem.
//
// Jak pisać:
// - Plik ma być samowystarczalny. Nie odsyłaj do innych plików ani do wcześniejszych rozmów: to, czego właściciel potrzebuje,
//   żeby odpowiedzieć albo coś zrobić (lista kroków, szablon, adres), ma być tutaj w całości.
// - Pola opisane jako HTML mogą zawierać znaczniki; pozostałe są zwykłym tekstem.
// - Identyfikator pozycji (id) jest kluczem, pod którym telefon właściciela pamięta zaznaczoną odpowiedź.
//   Pytanie o nowym znaczeniu dostaje nowy identyfikator; rozstrzygnięte pozycje usuwa się z pliku.
// - Każda decyzja ma dokładnie jedną rekomendację, jej uzasadnienie i zdanie „jeśli nie odpowiesz”.
// - Żadnych danych zdrowotnych ani adresu e-mail: źródło leży w publicznym repozytorium. Hasła i tokeny, gdyby się pojawiły,
//   dopisuje się wyłącznie w prywatnym artefakcie, nigdy tutaj.
// - Zrzuty ekranu robi `node tools/zrzuty-pod-reka.mjs` (do pod-reka/obrazy/); po zmianie wyglądu ekranów zrób je od nowa.
import { nazwa, wariantyRazem, nazwaWariantu } from '../app/js/logika/nazwy.js';
import { dodajDni, czesci } from '../app/js/logika/czas.js';
import { MIESIACE_D } from '../app/js/logika/tekst.js';

const STRONA = 'https://piotrplociennik12-sketch.github.io/si-ownia-aplikacja/';
const REPO = 'https://github.com/piotrplociennik12-sketch/si-ownia-aplikacja';
/** Adres tego pliku w Claude (prywatny artefakt właściciela). */
const TEN_PLIK = 'https://claude.ai/artifact/KLrMUQK3u4vfnPMZBuqcqw';
/** Poniedziałek tygodnia 1 planu 1–4 (decyzja z 17.12.2026; ta sama data jest domyślna w aplikacji). */
const START_TYGODNIA_1 = '2026-12-21';

export default function tresc({ plan, plan516, cwiczenia, wersja, e, obraz }) {
  const tab = (naglowki, wiersze, klasa = '') => `<div class="tab${klasa ? ' ' + klasa : ''}"><table><thead><tr>${naglowki.map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${wiersze.map((w) => `<tr>${w.map((k) => `<td>${k}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const zakres = (z) => (z[0] === z[1] ? String(z[0]) : z[0] + '–' + z[1]);
  const DNI = [['pon', 'Pon.'], ['wt', 'Wt.'], ['sr', 'Śr.'], ['czw', 'Czw.'], ['pt', 'Pt.'], ['sob', 'Sob.'], ['nd', 'Niedz.']];
  const TRYB = { '3x': '3×', '4x': '4×', codzienny: 'Codzienny' };

  // ---------- plan 5–16 prosto z danych, z których korzysta aplikacja ----------
  const spis = { warianty: wariantyRazem(plan.warianty, plan516.warianty) };
  const wariant = (w) => e(nazwa(w)) + (nazwaWariantu(spis, w.id, w.wariant) ? ' <span class="maly">(' + e(nazwaWariantu(spis, w.id, w.wariant)) + ')</span>' : '');
  const tryby = tab(['Tryb', ...DNI.map((d) => d[1])], Object.entries(plan516.modes).map(([k, m]) => [TRYB[k], ...DNI.map((d) => m.dni[d[0]] || '–')]), 'ciasna');
  const bloki = tab(['Blok', 'Tygodnie', 'Deload', 'Co się zmienia'], plan516.blocks.map((b) => ['Blok ' + b.nr, zakres(b.tygodnie), 'tydzień ' + b.deload, e(b.zmiana)]));
  const sesje = Object.values(plan516.sessions).map((s) => `<div class="blok"><h4>${e(s.nazwa)}: ${e(s.akcent)}</h4><dl>
      <dt>Czas</dt><dd>siłownia ${zakres(s.czasMin.silownia)} min, dom ${zakres(s.czasMin.dom)} min</dd>
      <dt>Po kolei</dt><dd>${s.pozycje.map((p) => e(plan516.slots[p.slot].nazwa.toLowerCase())).join(', ')}</dd></dl></div>`).join('');
  const sloty = tab(['Slot', 'Na siłowni, w kolejności z planu', 'W domu'], Object.values(plan516.slots).map((s) => [e(s.nazwa), s.silownia.map(wariant).join('; '), s.dom.map(wariant).join('; ')]));
  const rirKat = (c) => (c.rirTxt ? c.rirTxt.map((r, i) => r + (c.ostatniaSeria && c.ostatniaSeria[i] ? ' (ostatnia seria ' + c.ostatniaSeria[i] + ')' : '')).join(' / ') : 'bez RIR');
  const powtKat = (c) => (c.powt ? zakres(c.powt) : Object.entries(c.wg).map(([id, w]) => e(nazwa({ id })) + ': ' + (w.czasSek ? zakres(w.czasSek) + ' s' : zakres(w.powt) + (w.naStrone ? ' na stronę' : ''))).join('; '));
  const przerwaKat = (c) => (c.przerwaSek[1] >= 120 ? zakres(c.przerwaSek.map((s) => s / 60)) + ' min' : zakres(c.przerwaSek) + ' s');
  const kategorie = plan516.blocks.map((b) => `<details class="zwin"><summary>Blok ${b.nr} (tygodnie ${zakres(b.tygodnie)})</summary><div class="srodek">${
    tab(['Kategoria', 'Serie w tyg. 1 / 2 / 3 / deload', 'Powtórzenia', 'RIR w tyg. 1 / 2 / 3 / deload', 'Przerwa'], Object.values(plan516.categories[String(b.nr)]).map((c) => [e(c.opis), c.serie.join(' / '), powtKat(c), rirKat(c), przerwaKat(c)]))}</div></details>`).join('');
  const biblioteka = tab(['Nr', 'Ćwiczenie', 'Gdzie w planie'], cwiczenia.map((c) => [c.id, e(c.name), e(c.place.replace(/\.$/, ''))]));
  // Kalendarzowy początek tygodnia 5: cztery tygodnie po starcie planu 1–4. To podpowiedź, nie ustawienie.
  const t5 = czesci(dodajDni(START_TYGODNIA_1, 28)), tydzien5 = t5.dzien + ' ' + MIESIACE_D[t5.miesiac - 1] + ' ' + t5.rok;

  const ZALOZENIA = [
    ['Z1', 'Ocena poranna w planie 5–16 działa jak w planach 1–4.', 'decyzja D1'],
    ['Z2', 'Wersja skrócona w planie 5–16: bieżnia (w domu walking pad) 15–20 min i 1 seria pierwszego ćwiczenia brzucha.', 'definicja z planu 1–4'],
    ['Z3', 'Dzień bez sesji w planie 5–16: opcjonalny walking pad 20–40 min, 4–5,5 km/h.', 'plan mówi tylko „walking pad opcjonalnie”'],
    ['Z4', 'Dead bug w kategorii stabilizacji: 8–10 powtórzeń na stronę.', 'tabela kategorii podaje tylko Pallof press i deskę bokiem'],
    ['Z5', 'Zakres powtórzeń w domu: od dolnej granicy kategorii (nie mniej niż 8) do 30. Ten sam zakres ma wariant domowy bez ciężaru (pompki, odwrotne spięcia) wzięty na siłowni.', 'decyzja D2'],
    ['Z6', 'Sesja C w domu bierze inne warianty niż sesja A tam, gdzie slot ma dwa.', 'decyzja D3'],
    ['Z7', 'Po tygodniu 16 aplikacja mówi, że plan jest ukończony, i powtarza blok 3 w tym samym rytmie: trzy tygodnie robocze i deload.', 'plan po tygodniu 16 jest otwarty'],
    ['Z8', 'Tydzień planu 5–16 jest ukończony od 2 sesji rdzenia (na razie zdanie na ekranie Regularność).', '„tydzień minimalny” z planu'],
    ['Z9', 'Przypomnienie o powolnym wstawaniu także po nowych ćwiczeniach w leżeniu i w podporze; marsz na koniec bieżni w wizytach L.', 'zasady bezpieczeństwa z planów 1–4'],
    ['Z10', 'Superseria: 60 s przerwy po serii bicepsa, 90 s po serii tricepsa.', 'decyzja D4'],
    ['Z11', 'Dane planu 5–16 powstały z dokumentu, bo pliku JSON wspomnianego w dokumencie nie było wśród przysłanych. Zgodność sprawdzają tabele objętości z dokumentu: 3 tryby, 12 tygodni, 11 partii.', 'brak pliku'],
    ['Z12', 'Blok 3, tydzień 3, ćwiczenia izolowane i brzuch: serie przed ostatnią mają RIR 1, ostatnia 0–1. Przy ćwiczeniu stoi warunek z planu (tylko na maszynie lub z bezpiecznym odłożeniem ciężaru); w wersji skróconej dopisku nie ma.', 'tabela podaje tylko „0–1 w ostatniej serii”'],
    ['Z13', 'Wizyta L w domu (plany 1–4): walking pad 20–40 min i dead bug, 1 seria teraz, 2 serie od poziomu 3.', 'decyzja D5'],
    ['Z14', 'Siatka: sesja rdzenia zrobiona dzień później, w dniu bez sesji, nie zostawia dnia opuszczonego.', 'plan pozwala przesuwać dni sesji'],
    ['Z15', 'Dzień sesji rdzenia po rdzeniu zrobionym dzień wcześniej przejmuje wczorajszą wizytę lekką albo dodatek.', 'decyzja D6'],
    ['Z16', 'Sesja zrobiona w domu ma w siatce stan „dom, walking pad”, a do kolejki liczy się jak sesja ciężka.', 'tak dotąd działał Dom D'],
    ['Z17', 'Zamiana wariantu działa na bieżącą wizytę; stały wariant ustawia przełącznik.', 'decyzja D7'],
    ['Z18', 'Rezerwa wersji skróconej: 2 dni w tygodniu liczonym od poniedziałku; wersja skrócona z reguły oceny porannej jej nie zużywa.', 'plan etapu 2 podaje samą liczbę'],
    ['Z19', 'Sesję rdzenia można przesunąć na dzień, na który nie wypada, tylko gdy ani wczoraj, ani dziś jej nie było.', 'reguła z planu: dzień przerwy albo wizyta lekka między sesjami rdzenia'],
    ['Z20', 'Seria rozgrzewkowa w planie 5–16: przed pierwszym ćwiczeniem sesji oraz pierwszym ćwiczeniem klatki, pleców i nóg.', 'tak jak w planach 1–4'],
    ['Z21', 'Czas wizyty to środek przedziału z planu (osobno siłownia i dom), potem średnia z Twoich wizyt. Tydzień deload nie skraca tego szacunku.', 'tak jak w planach 1–4'],
    ['Z22', 'W sesji C bok barków i triceps mają ten sam wariant co w sesji A.', 'decyzja D8'],
    ['Z23', 'Slot „plecy – wiosłowanie” ma na siłowni oba ustawienia karty T04: maszynę i wyciąg dolny.', 'dokument wymienia „T04”, a karta opisuje oba ustawienia'],
    ['Z24', 'Zmiana trybu tygodnia działa od dnia zmiany; wcześniejsze dni zostają przy trybie, który wtedy obowiązywał.', 'plan: zmiana trybu od dowolnego tygodnia, reszta zostaje'],
    ['Z25', 'Plan 5–16 włączony ponownie z nową datą zaczyna kolejkę od sesji A.', 'próba planu nie powinna przestawiać jego pierwszego tygodnia'],
    ['Z26', 'Kolejka A, B, C jest ciągła między tygodniami; „tydzień minimalny” (dwie sesje rdzenia) to próg ukończenia tygodnia, a nie zerowanie kolejki.', 'dokument zawiera obie reguły'],
    ['Z27', '„Zrób później” na ćwiczeniu z superserii wyłącza naprzemienność do końca wizyty: biceps i triceps idą wtedy zwykłymi seriami z przerwą 90 s.', 'inaczej aplikacja po każdej serii odsyłałaby do zajętego sprzętu'],
    ['Z28', 'Plan 5–16 jest w aplikacji, choć jego dokument ma status „propozycja do akceptacji”. Nie działa, dopóki nie ustawisz daty i trybu; status widać w Ustawieniach.', 'Twoje polecenie: najpierw przetrawić, potem budować'],
  ];

  const zbudowane = 'Zostaje to, co zbudowałem (A).';
  return {
    tytulStrony: 'Siłownia: pod ręką',
    opisDoWyszukiwania: 'Plik zbiorczy właściciela aplikacji treningowej Siłownia. W jednym miejscu są: stan projektu, decyzje do podjęcia z odpowiedzią do skopiowania, kroki do wykonania, adresy i dostępy. Jedna kolumna tekstu z kartami decyzji, zrzutami ekranu i przyciskami wyboru, w kolorach aplikacji.',
    nadtytul: 'Siłownia',
    tytul: 'Pod ręką',
    wydanie: '22.12.2026 (2)',
    stanNa: 'Drugie wydanie z 22 grudnia 2026, późny wieczór. Aplikacja w wersji ' + wersja.wersja + '.',
    skrot: [
      '<b>Wersja 2B.1 jest gotowa: możesz wybrać plan na dziś.</b> Pod „Zaczynam wizytę” jest odnośnik „Inny plan na dziś”: gdzie ćwiczysz (siłownia albo dom) i co robisz (plan z harmonogramu albo wersja skrócona). Start wizyty z planu to nadal jedno dotknięcie.',
      '<b>Aplikacja zna plan 5–16.</b> Włączasz go w Ustawieniach, podając poniedziałek tygodnia 5 i tryb tygodnia. Do tego dnia nic się nie zmienia: prowadzi plan 1–4.',
      '<b>Plany 1–4 w przysłanych plikach są takie same jak te, z których powstała aplikacja.</b> Ich danych nie zmieniałem.',
      '<b>Do poprawek masz 8 założeń z opcjami</b> (dział „Odpowiedz”) i 20 mniejszych do wglądu (dział „Założenia”). Jeśli nie odpowiesz, zostaje to, co zbudowałem.',
      '<b>Nadal czekam na dwie informacje z telefonu:</b> wersję iOS i linię „Ekran” z Ustawień aplikacji (pusty pas pod dolnym paskiem).',
    ],

    odpowiedz: {
      wstep: 'Zaznacz odpowiedzi i dotknij „Kopiuj odpowiedź” (jest też w pasku na dole ekranu), a potem wklej tekst w rozmowie. Przycisk „Zaznacz rekomendacje” zostawia wszystko tak, jak zbudowałem. Możesz też odpowiedzieć głosem, podając numery, na przykład „D2 B, reszta zostaje”.',
      grupy: [
        { tytul: 'Poprawki po zbudowaniu', wstep: 'W tych miejscach dokumenty planu nie rozstrzygają sprawy, a aplikacja musiała coś zrobić. Opcja A to zawsze to, co działa teraz.', pozycje: [
          { id: 'z1-ocena-poranna-516', rodzaj: 'decyzja', tytul: 'Ocena poranna w planie 5–16', skrot: 'ocena poranna w planie 5–16', etykietaRekomendacji: 'zbudowane',
            opis: '<p>Dokument planu 5–16 pomija uwagi zdrowotne, więc nie mówi, co robi ocena poranna. Aplikacja musi coś zrobić, gdy ocena jest o 2 albo o 3 wyższa niż baza.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Tak jak w planach 1–4', opis: 'O 2 wyżej: o serię mniej i RIR + 1 w sesjach A, B, C i D, wersja skrócona w wizytach L. O 3 wyżej albo objawy: w trybie codziennym wersja skrócona, w trybach 3× i 4× walking pad 15–20 min albo odpoczynek; w wizytach L sama bieżnia albo odpoczynek.' },
              { k: 'B', nazwa: 'Przy ocenie o 3 wyższej zawsze wersja skrócona', opis: 'Także w trybach 3× i 4×, bez walking padu.' },
              { k: 'C', nazwa: 'Plan 5–16 bez korekt z oceny porannej', opis: 'Aplikacja tylko zapisuje ocenę. O zmianie wizyty decydujesz sam, przez „Inny plan na dziś”.' },
            ],
            dlaczego: 'Plany 1–4 traktują tę korektę jako automatyczną i nic w dokumencie 5–16 jej nie odwołuje. Jej wyłączenie (C) to decyzja o planie, a nie o aplikacji, więc należy do Ciebie.',
            bezOdpowiedzi: zbudowane },
          { id: 'z5-zakres-w-domu', rodzaj: 'decyzja', tytul: 'Zakres powtórzeń w domu', skrot: 'zakres powtórzeń w domu', etykietaRekomendacji: 'zbudowane',
            opis: '<p>Plan mówi, że w domu zostają te same serie i RIR, a zakres powtórzeń może sięgać 8–30, bo hantle są lżejsze. Nie mówi, od ilu powtórzeń zaczynać w konkretnej kategorii.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Od dolnej granicy kategorii do 30', opis: 'W bloku 1: ćwiczenia wielostawowe 8–30, izolowane i brzuch 10–30. Podpowiedź „ciężar wyżej” pojawia się po 30 powtórzeniach we wszystkich seriach.' },
              { k: 'B', nazwa: 'Zawsze 8–30', opis: 'Bez względu na kategorię ćwiczenia.' },
              { k: 'C', nazwa: 'Zakres jak na siłowni', opis: 'Na przykład 8–12. Górną granicę przekraczasz wtedy, gdy ciężar jest za lekki.' },
            ],
            dlaczego: 'Dolna granica kategorii zachowuje różnicę między ćwiczeniem wielostawowym a izolowanym, a górna 30 pochodzi wprost z planu.',
            bezOdpowiedzi: zbudowane },
          { id: 'z6-sesja-c-w-domu', rodzaj: 'decyzja', tytul: 'Sesja C w domu', skrot: 'sesja C w domu', etykietaRekomendacji: 'zbudowane',
            opis: '<p>Plan każe w sesji C użyć innego wariantu niż w sesji A. W domu nie każdy slot ma dwa warianty.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Inne warianty tam, gdzie się da', opis: 'Klatka: wyciskanie hantli na podłodze (w sesji A pompki). Plecy: wiosłowanie hantlem (w sesji A pullover). Brzuch ma w domu jeden wariant, więc zostaje ten sam.' },
              { k: 'B', nazwa: 'Te same ćwiczenia co w sesji A' },
            ],
            dlaczego: 'Tak czytam zdanie „inny wariant niż w A”. Wariant zmienisz też sam w trakcie wizyty, przyciskiem „Inny wariant”.',
            bezOdpowiedzi: zbudowane },
          { id: 'z10-superseria-przerwa', rodzaj: 'decyzja', tytul: 'Przerwa w superserii', skrot: 'przerwa w superserii', etykietaRekomendacji: 'zbudowane',
            opis: '<p>Plan: „seria bicepsa, 30–60 s przerwy, seria tricepsa, 90 s przerwy”. Aplikacja odlicza jedną liczbę.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: '60 s po serii bicepsa', opis: 'Górna granica z planu, jak przy wszystkich przerwach w aplikacji.' },
              { k: 'B', nazwa: '45 s' },
              { k: 'C', nazwa: '30 s' },
            ],
            dlaczego: 'Aplikacja wszędzie bierze górną granicę przerwy, a przycisk „Pomiń” skraca ją jednym dotknięciem.',
            bezOdpowiedzi: zbudowane },
          { id: 'z13-dead-bug-w-domu', rodzaj: 'decyzja', tytul: 'Wizyta L w domu: ile serii dead buga', skrot: 'dead bug w wizycie L w domu', etykietaRekomendacji: 'zbudowane',
            opis: '<p>Plan 1–4: „Zamiennik wizyty L w domu: walking pad 20–40 min i T18 dead bug, 1–2 serie”. To dotyczy Cię już teraz, w dni lekkie.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: '1 seria teraz, 2 serie od poziomu 3 planu', opis: 'Tak samo aplikacja czyta zakresy serii w Dom D: dolna liczba na poziomach 1–2, górna na poziomach 3–4.' },
              { k: 'B', nazwa: 'Zawsze 2 serie' },
              { k: 'C', nazwa: 'Zawsze 1 seria' },
            ],
            dlaczego: 'Jedna zasada czytania zakresów w całej aplikacji.',
            bezOdpowiedzi: zbudowane },
          { id: 'z15-po-przesunieciu', rodzaj: 'decyzja', tytul: 'Dzień sesji rdzenia, gdy zrobiłeś ją dzień wcześniej', skrot: 'dzień po przesuniętej sesji rdzenia', etykietaRekomendacji: 'zbudowane',
            opis: '<p>Plan 5–16 pozwala przesuwać dni sesji, jeśli między sesjami rdzenia jest dzień przerwy albo wizyta lekka. Przykład w trybie codziennym: sesję B robisz we wtorek zamiast w środę. Co aplikacja ma pokazać w środę?</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Wtorkową wizytę lekką', opis: 'Dni zamieniają się miejscami. Gdy wczoraj nie było czego zamieniać (tryb 3×), środa jest dniem bez sesji.' },
              { k: 'B', nazwa: 'Zawsze dzień bez sesji', opis: 'Walking pad opcjonalnie.' },
            ],
            dlaczego: 'Tydzień zachowuje wszystkie wizyty, a sesje rdzenia nadal nie wypadają dzień po dniu.',
            bezOdpowiedzi: zbudowane },
          { id: 'z17-zamiana-wariantu', rodzaj: 'decyzja', tytul: 'Zamiana wariantu ćwiczenia', skrot: 'zamiana wariantu ćwiczenia', etykietaRekomendacji: 'zbudowane',
            opis: '<p>W planie 5–16 „Zajęta?” pokazuje inne warianty tego samego slotu. Plan mówi też, że w obrębie bloku wariant ma zostać ten sam, żeby dało się porównać ciężary.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Zamiana działa dziś, stały wariant ustawiasz przełącznikiem', opis: 'Jednorazowa zamiana z powodu zajętej maszyny nie przestawia planu. Przełącznik „Zapamiętaj ten wariant” jest w tym samym arkuszu.' },
              { k: 'B', nazwa: 'Każda zamiana od razu staje się stałym wariantem tej sesji' },
            ],
            dlaczego: 'Zajęta maszyna zdarza się częściej niż zmiana decyzji o wariancie na cały blok.',
            bezOdpowiedzi: zbudowane },
          { id: 'z22-warianty-w-sesji-c', rodzaj: 'decyzja', tytul: 'Sesja C na siłowni: bok barków i triceps', skrot: 'warianty w sesji C', etykietaRekomendacji: 'zbudowane',
            opis: '<p>Plan ma regułę: sesje A i C używają różnych wariantów tego samego slotu. Tabela sesji C zaznacza zmianę przy brzuchu, klatce i plecach, ale nie przy boku barków i tricepsie.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Ten sam wariant co w A tam, gdzie tabela nie zaznacza zmiany', opis: 'Bok barków: wznosy na maszynie. Triceps: prostowanie ramion na wyciągu. Inny wariant wybierzesz sam przez „Zajęta?” i przełącznik „Zapamiętaj ten wariant”.' },
              { k: 'B', nazwa: 'W sesji C drugi wariant z listy slotu', opis: 'Bok barków: wznosy na wyciągu jednorącz. Triceps: dipy z asystą.' },
            ],
            dlaczego: 'Trzymam się tabeli sesji, bo to ona rozpisuje dokument ćwiczenie po ćwiczeniu. Reguła ogólna przemawia za B, więc to Twoja decyzja.',
            bezOdpowiedzi: zbudowane },
        ] },
        { tytul: 'Decyzje z poprzedniego wydania', pozycje: [
          { id: 'koniec-od-biezacej-chwili', rodzaj: 'decyzja', tytul: 'Godzina końca przy późniejszym wyjściu', skrot: 'koniec wizyty przy późniejszym wyjściu',
            opis: '<p>Po planowej godzinie wyjścia karta nadal pokazuje planowy start i koniec. Gdy wychodzisz później, „Koniec ok.” jest zaniżony.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Licz od bieżącej chwili', opis: 'Po godzinie wyjścia karta pokazuje, o której skończysz, jeśli wyjdziesz teraz.' },
              { k: 'B', nazwa: 'Zostaw planowe godziny' },
            ],
            dlaczego: 'W zarysie aplikacji chciałeś widzieć przewidywany koniec wizyty („skończysz ok. 22:50”). Planowa godzina przestaje być prawdziwa, gdy wychodzisz później.',
            bezOdpowiedzi: 'Zostają planowe godziny.' },
          { id: 'galaz-glowna', rodzaj: 'decyzja', tytul: 'Gałąź główna repozytorium', skrot: 'gałąź główna',
            opis: '<p>Strona repozytorium na GitHubie pokazuje gałąź główną, a w niej jest stan sprzed budowy aplikacji. Aplikacja na telefonie idzie z innej gałęzi, więc ta zmiana niczego w niej nie rusza.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Zgoda, przesuń gałąź główną na aktualny stan' },
              { k: 'B', nazwa: 'Później' },
            ],
            dlaczego: 'Porządek: kto otworzy repozytorium, zobaczy aktualny kod i dokumenty. Bez ryzyka dla aplikacji.',
            bezOdpowiedzi: 'Gałąź główna zostaje jak jest.' },
        ] },
        { tytul: 'Informacje od Ciebie', pozycje: [
          { id: 'wersja-ios', rodzaj: 'tekst', tytul: 'Wersja iOS', skrot: 'wersja iOS', podpowiedz: 'np. 26.2',
            jak: 'Na iPhonie: Ustawienia, Ogólne, To urządzenie, wiersz „Wersja iOS”.',
            poCo: 'Od niej zależy, czy pusty pas pod dolnym paskiem zniknie po aktualizacji systemu, czy muszę go obejść w aplikacji.' },
          { id: 'wymiary-ekranu', rodzaj: 'tekst', wielowierszowe: true, tytul: 'Wymiary ekranu z aplikacji', skrot: 'wymiary ekranu', podpowiedz: 'Ekran: ekran 440×956, okno …',
            jak: 'W aplikacji: ikona ustawień, dział „Aplikacja”, wiersz „Ekran”, przycisk „Kopiuj”. Wklej tutaj albo od razu w rozmowie.',
            poCo: 'Te liczby mówią, czy telefon oddaje aplikacji cały ekran.' },
          { id: 'filmy-do-nowych-kart', rodzaj: 'tekst', wielowierszowe: true, opcjonalne: true, tytul: 'Filmy do pięciu nowych ćwiczeń', skrot: 'filmy do nowych ćwiczeń', podpowiedz: 'T23: https://youtu.be/…',
            opis: '<p>Plan 5–16 zostawia film otwarty przy pięciu kartach: T23 pullover z hantlem, T24 odwrotne spięcia brzucha, T25 spięcia brzucha z hantlem, T26 pompki wąskie, T31 wyciskanie hantli na podłodze. Do tego czasu karta pokazuje opis i punkty kluczowe i mówi wprost, że filmu jeszcze nie ma.</p>',
            jak: 'Wklej tu odnośniki z YouTube albo ustaw film sam: w aplikacji karta Ćwiczenia, wybrane ćwiczenie, „Inny film do tego ćwiczenia”.',
            poCo: 'Film jednym dotknięciem ma działać przy każdym ćwiczeniu; sam nie dobieram filmów do planu, który ich nie podaje.' },
          { id: 'uwagi', rodzaj: 'tekst', wielowierszowe: true, opcjonalne: true, tytul: 'Poprawki własnymi słowami', skrot: 'poprawki', podpowiedz: 'Co zmienić w wyborze planu, w planie 5–16 albo w założeniach Z1–Z28',
            opis: '<p>Pole nieobowiązkowe. Wszystko, czego nie ma w opcjach: inna kolejność, inne nazwy, błąd w liczbach, numer założenia z działu „Założenia”.</p>' },
        ] },
        { tytul: 'Raport z telefonu, opcjonalny', zwinieta: true, licznik: '<span data-ile-spr>0 z 20</span>',
          wstep: 'Raport nie blokuje dalszej pracy. Z nowej wersji najbardziej przydadzą mi się punkty 1–4. Zaznacz tylko to, co sprawdziłeś.',
          przyciski: '<div class="rzad"><button class="btn maly" type="button" data-wszystko-dziala>Zaznacz „działa” w pozostałych</button></div>',
          pozycje: [
            ['odbior-inny-plan', '„Inny plan na dziś”', 'Odnośnik pod „Zaczynam wizytę” otwiera arkusz. Po wyborze „Dom” karta zmienia tytuł, a „Jak w planie” wraca do planu.'],
            ['odbior-arkusz-planu', 'Arkusz mieści się na ekranie', 'Przycisk „Gotowe” jest widoczny bez przewijania, a napisy nie wychodzą poza ekran.'],
            ['odbior-ustawienia-516', 'Ustawienia planu 5–16', 'Pole daty otwiera systemowy wybór daty, a po wyborze trybu ramka mówi, kiedy plan zacznie działać.'],
            ['odbior-kratka-dom', 'Wizyta w domu', 'Po wizycie w domu kratka dnia w karcie Regularność ma stan „dom, walking pad”.'],
            ['odbior-film', 'Film jednym dotknięciem', 'Na ekranie Dziś dotknij przycisku ▶ przy ćwiczeniu. Film rusza sam, bez dźwięku, a muzyka w słuchawkach gra dalej.'],
            ['odbior-stukniecie', 'Stuknięcie przy „Zrobione”', 'Przy zapisie serii czuć krótkie stuknięcie telefonu.'],
            ['odbior-sygnal', 'Sygnał końca przerwy', 'Dwa krótkie tony w słuchawkach przy grającej muzyce.'],
            ['odbior-ekran-nie-gasnie', 'Ekran nie gaśnie w trakcie wizyty', 'Stan widać też w Ustawieniach aplikacji, pod działem „Aplikacja”.'],
            ['odbior-powrot', 'Powrót z innej aplikacji', 'W przerwie przejdź do muzyki i wróć: to samo ćwiczenie, przerwa liczy się dalej.'],
            ['odbior-gora-dol', 'Góra i dół ekranu', 'Zegar i bateria są czytelne, a główny przycisk jest nad kreską ekranu głównego.'],
            ['odbior-klawiatura', 'Wpisywanie ciężaru', 'Pierwsze „Zrobione” na nowej maszynie otwiera klawiaturę liczb, a „Zapisz serię” działa od razu.'],
            ['odbior-zdjecie', 'Ustawienie i zdjęcie maszyny', '„Ustawienie”, numer, „Zrób zdjęcie”: otwiera się aparat, a zdjęcie widać w arkuszu.'],
            ['odbior-zajeta', '„Zajęta?” i „Zrób później”', 'Odłożone ćwiczenie wraca na końcu wizyty.'],
            ['odbior-podsumowanie', 'Podsumowanie wizyty', 'Po „Zakończ wizytę” zapala się kratka, a w karcie Regularność dzień jest zaliczony.'],
            ['odbior-zapis-po-przerwie', 'Zapis po długiej przerwie', 'Po kilkunastu minutach w innej aplikacji zapis serii działa bez ostrzeżenia „Zapis na telefonie się nie udaje”.'],
            ['odbior-pola-tekstowe', 'Uwagi do maszyny', 'Tekst zapisuje się po „Gotowe”, a ekran wraca na miejsce po schowaniu klawiatury.'],
            ['odbior-po-zdjeciu', 'Po zrobieniu zdjęcia', 'Aplikacja jest na tym samym arkuszu i zdjęcie jest widoczne.'],
            ['odbior-ekran-po-wizycie', 'Ekran po wizycie', 'Po „Zakończ wizytę” ekran znów gaśnie sam.'],
            ['odbior-kopia', 'Kopia danych', 'Ustawienia, „Zrób kopię danych”, „Zachowaj w Plikach”: plik silownia-kopia-…json jest w aplikacji Pliki.'],
            ['odbior-nastepny-dzien', 'Następnego dnia', 'Wczorajsza wizyta jest w karcie Regularność, a ciężary w karcie Postęp.'],
          ].map(([id, tytul, jak]) => ({ id, rodzaj: 'sprawdzenie', tytul, skrot: tytul, jak })) },
      ],
    },

    kroki: {
      wstep: 'Trzy nowe rzeczy na telefonie i trzy z poprzedniego wydania. Żadna nie blokuje dzisiejszej wizyty.',
      pozycje: [
        { tytul: 'Włącz wersję 2B.1 aplikacji', kiedy: 'Przy najbliższym otwarciu aplikacji z włączoną siecią.',
          kroki: ['Otwórz aplikację z ikony.', 'Gdy na ekranie Dziś pojawi się pasek „Jest nowa wersja aplikacji”, dotknij go. Aplikacja uruchomi się ponownie, a dane zostają.', 'Jeśli paska nie ma: ikona ustawień w prawym górnym rogu, dział „Aplikacja”, przycisk „Sprawdź”.', 'W wierszu „Wersja” ma być 2B.1.'],
          poCo: 'Ta wersja ma wybór planu na dziś i plan 5–16. Zapisane wizyty i ustawienia zostają bez zmian.' },
        { tytul: 'Wypróbuj „Inny plan na dziś”', kiedy: 'Przed wizytą, na ekranie Dziś.',
          kroki: ['Pod przyciskiem „Zaczynam wizytę” dotknij „Inny plan na dziś”.', 'W części „Co robisz” wybierz plan albo wersję skróconą, w części „Gdzie” siłownię albo dom. Pod spodem widać, co wybrałeś i ile to potrwa.', '„Gotowe” zamyka arkusz. „Jak w planie” cofa wybór.', 'Wybór dotyczy tylko dziś i działa do startu wizyty.'],
          poCo: 'Gdy siłownia odpada albo nie masz siły, dzień nadal da się zaliczyć: w domu albo wersją skróconą.' },
        { tytul: 'Włącz plan 5–16, gdy zdecydujesz o dacie i trybie', kiedy: 'W dowolnej chwili przed startem tygodnia 5. Do tego czasu działa plan 1–4.',
          kroki: ['W aplikacji: ikona ustawień, dział „Plan 5–16”.', 'W polu „Poniedziałek tygodnia 5” wybierz datę. Inny dzień tygodnia zamieni się na poniedziałek tego samego tygodnia. Według kalendarza planu 1–4 tydzień 5 zaczyna się ' + tydzien5 + '.', 'Wybierz tryb tygodnia: 3×, 4× albo codzienny. Ramka nad polami powie, od kiedy plan działa.', 'Tryb możesz zmieniać w trakcie planu. „Wyłącz plan 5–16” wraca do planu 1–4.'],
          poCo: 'Dokument planu zostawia datę startu i tryb startowy otwarte, więc aplikacja nie ustawia ich za Ciebie.' },
        { tytul: 'Skopiuj wymiary ekranu', kiedy: 'Raz, w dowolnej chwili.',
          kroki: ['W aplikacji: ikona ustawień, dział „Aplikacja”, wiersz „Ekran”.', 'Dotknij „Kopiuj”.', 'Wklej w polu I2 w tym pliku albo od razu w rozmowie.'],
          poCo: 'Od tych liczb zależy, jak usunę pusty pas pod dolnym paskiem.' },
        { tytul: 'Sprawdź wersję iOS', kiedy: 'W dowolnej chwili.',
          kroki: ['Na iPhonie: Ustawienia, Ogólne, To urządzenie, wiersz „Wersja iOS”.', 'Wpisz ją w polu I1.', 'Jeśli jest niższa niż 26.1, rozważ aktualizację: Ustawienia, Ogólne, Uaktualnienia.'],
          poCo: 'Apple podaje w informacjach o wydaniu Safari 26.1 poprawkę: <a href="https://developer.apple.com/documentation/safari-release-notes/safari-26_1-release-notes">„Fixed a bottom gap appearing on layouts with viewport-sized fixed containers on iOS”</a>. Aplikacja ma taki układ, a pusty pas na Twoim zrzucie ma wysokość wcięcia pod zegar. To dopasowanie objawu do opisu, a nie pomiar na Twoim telefonie. Aktualizacja systemu jest Twoją decyzją; aplikacja działa także bez niej.' },
        { tytul: 'Zrób kopię danych', kiedy: 'Raz w tygodniu, na przykład w niedzielę.',
          kroki: ['W aplikacji: ikona ustawień, „Zrób kopię danych”.', 'W arkuszu udostępniania wybierz „Zachowaj w Plikach”.', 'Sprawdź w aplikacji Pliki, czy jest plik silownia-kopia-…json.'],
          poCo: 'Przywracanie z pliku dojdzie w punkcie 2C. Do tego czasu usunięcie ikony aplikacji kasuje zapisane wizyty, a kopia jest jedynym zabezpieczeniem.' },
      ],
    },

    sekcje: [
      { id: 'co-nowego', tytul: 'Co nowego', html: `
        <p>Wersja 2B.1 dodaje dwie rzeczy: wybór planu na dziś i plan na tygodnie 5–16. Zrzuty pochodzą z aplikacji uruchomionej na komputerze, w szerokości Twojego telefonu.</p>
        <h3>Wybór planu na dziś</h3>
        <div class="zrzuty">
          ${obraz('dzis-inny-plan.jpg', 'Ekran Dziś w dniu lekkim: karta Wizyta L1, przycisk Zaczynam wizytę, a pod nim odnośnik Inny plan na dziś', 'Odnośnik jest pod głównym przyciskiem. Kto go nie dotknie, zaczyna wizytę jak dotąd.')}
          ${obraz('arkusz-plan-dom.jpg', 'Arkusz Plan na dziś: wybrana Wizyta L1, miejsce Dom, pod spodem opis: walking pad 20–40 minut i dead bug', 'Arkusz „Plan na dziś” po wyborze domu w dniu lekkim.')}
        </div>
        <ul>
          <li><b>Co robisz:</b> plan z harmonogramu albo wersja skrócona (bieżnia 15–20 min i 1 seria brzucha). W planie 5–16 dochodzi sesja rdzenia przesunięta na dziś, a we wtorek planu podstawowego walking pad zamiast Dom D.</li>
          <li><b>Gdzie:</b> siłownia albo dom. W planach 1–4 dom oznacza Dom D zamiast sesji A lub B oraz walking pad z dead bugiem zamiast wizyty L. W planie 5–16 to ta sama sesja z wariantami domowymi.</li>
          <li>Wybór dotyczy tylko dzisiejszego dnia i działa do startu wizyty. „Jak w planie” cofa go jednym dotknięciem.</li>
          <li>Wersja skrócona na żądanie ma rezerwę 2 dni w tygodniu. Dzień jest zaliczony, a sesja A, B albo C wraca do kolejki.</li>
          <li>Reguła oceny porannej ma pierwszeństwo. Gdy skraca dzień, lista pokazuje tylko to, co z niej wynika.</li>
          <li>Wizyta w domu zapala kratkę „dom, walking pad”. Dom D i sesja rdzenia zrobiona w domu przesuwają kolejkę tak jak na siłowni.</li>
          <li>Gdy plan na dziś jest Twoim wyborem, karta mówi to wprost: „Twój wybór na dziś (plan z harmonogramu: Sesja A)”.</li>
        </ul>
        <h3>Plan 5–16</h3>
        <div class="zrzuty">
          ${obraz('ustawienia-plan-516.jpg', 'Ustawienia, dział Plan 5–16: ramka ze stanem planu, pole Poniedziałek tygodnia 5 i trzy tryby tygodnia: 3 razy, 4 razy, Codzienny', 'Ustawienia: data startu tygodnia 5 i tryb tygodnia.')}
          ${obraz('arkusz-warianty.jpg', 'Arkusz Maszyna zajęta w planie 5–16: Zrób później, cztery warianty tego samego slotu i przełącznik Zapamiętaj ten wariant dla tej sesji', '„Zajęta?” w planie 5–16: warianty tego samego slotu.')}
        </div>
        <ul>
          <li>Sesje rdzenia A, B, C idą kolejką. Opuszczona wraca jako następna i nigdy nie wypadają dwie dzień po dniu.</li>
          <li>Czwarty tydzień każdego bloku to deload: aplikacja sama zmniejsza liczbę serii i podaje RIR 4.</li>
          <li>„Zajęta?” pokazuje warianty tego samego slotu, na przykład hantle na skosie zamiast maszyny. Zamiana działa dziś; przełącznik „Zapamiętaj ten wariant” robi z niej stały wybór dla tej sesji.</li>
          <li>W sesji C biceps i triceps idą superserią: po serii jednego aplikacja sama przechodzi do drugiego.</li>
          <li>Biblioteka ma 31 kart. Cztery nowe mają film z Twojego dokumentu, pięć czeka na film (pozycja I3 w dziale „Odpowiedz”).</li>
          <li>Tryb tygodnia możesz zmieniać w trakcie planu. Zmiana działa od dnia zmiany, więc wcześniejsze dni w siatce zostają takie, jakie były.</li>
          <li>Od piątego tygodnia planu 1–4 ekran Dziś przypomina o planie 5–16, dopóki go nie włączysz.</li>
          <li>Każda zapisana seria pamięta plan, miejsce, slot, blok i tryb. To przygotowanie pod eksport do arkusza.</li>
        </ul>` },

      { id: 'plan', tytul: 'Plan 5–16', html: `
        <p>Tak aplikacja czyta Twój dokument „Plan treningowy — tygodnie 5–16”. Liczby pochodzą z jego tabel; generator danych sam porównuje sumy serii na partię z tabelami objętości z dokumentu i zatrzymuje się przy pierwszej różnicy.</p>
        <h3>Bloki</h3>
        ${bloki}
        <h3>Tryby tygodnia</h3>
        ${tryby}
        <p class="maly">A, B, C to sesje rdzenia, D to dodatek, L1–L4 to wizyty lekkie. Kreska oznacza dzień bez sesji z opcjonalnym walking padem.</p>
        <h3>Sesje</h3>
        ${sesje}
        <h3>Serie, powtórzenia i RIR</h3>
        ${kategorie}
        <h3>Sloty i warianty</h3>
        <p class="maly">Pierwszy wariant na liście jest domyślny, chyba że uwaga przy sesji C mówi inaczej.</p>
        ${sloty}
        <h3>Czego plan nie rozstrzyga</h3>
        <ul>
          <li>Daty startu tygodnia 5 i trybu startowego. Ustawiasz je w aplikacji.</li>
          <li>Filmów do pięciu nowych kart (I3).</li>
          <li>Maszyny do wyciskania nad głowę: plan odsyła do zadania zero. Do tego czasu slot ma wyciskanie hantli siedząc.</li>
          <li>Marszobiegu zamiast chodu w rozgrzewce. Aplikacja zostaje przy chodzie.</li>
          <li>Planu po tygodniu 16. Aplikacja powie wtedy, że plan jest ukończony, i będzie powtarzać blok 3 razem z deloadem, dopóki nie ustalisz następnego.</li>
        </ul>
        <p class="maly">W dokumencie plan ma status „${e(plan516.meta.status)}” (stan na ${e(plan516.meta.stanNa)}). Aplikacja pokazuje ten status w Ustawieniach.</p>
        <details class="zwin"><summary>Biblioteka ćwiczeń T01–T31</summary><div class="srodek">${biblioteka}</div></details>` },

      { id: 'zalozenia', tytul: 'Założenia', html: `
        <p>Wszystko, co przyjąłem tam, gdzie dokumenty milczą. Osiem pozycji ma opcje w dziale „Odpowiedz”; do pozostałych możesz się odnieść własnymi słowami, podając numer (pole „Poprawki własnymi słowami”).</p>
        ${tab(['Nr', 'Założenie', 'Skąd'], ZALOZENIA.map((z) => [z[0], e(z[1]), e(z[2])]))}` },

      { id: 'stan', tytul: 'Stan projektu', html: `
        <h3>Zrobione</h3>
        <ul>
          <li><b>Etap 1</b>: badanie, design mapa, komplet 20 decyzji projektowych (kierunek „Nocna siłownia”, akcent bordo, tryb kolorów jak w telefonie).</li>
          <li><b>Punkt 2A, wersja na siłownię</b>: ekran Dziś, prowadzenie przez wizytę, zapis serii, przerwy, film i karta do każdego ćwiczenia, ustawienie i zdjęcie maszyny, kopia danych. Działa bez sieci.</li>
          <li><b>Wersja 2B.1 z 22.12</b>: wybór planu na dziś (siłownia albo dom, wersja skrócona z rezerwą), plan 5–16 z trybami, blokami i wariantami, 9 nowych kart ćwiczeń.</li>
        </ul>
        <h3>Następne</h3>
        <ul>
          <li><b>Poprawki z Twojej odpowiedzi</b> do tej wersji.</li>
          <li><b>Reszta punktu 2B</b>: siatka 12 tygodni, passa „nigdy dwa razy z rzędu”, ekran powrotu po przerwie, wpis wsteczny wizyt sprzed aplikacji.</li>
          <li><b>Punkt 2C</b>: niedzielny check-in, wykresy postępu, przywracanie danych z kopii, instrukcja.</li>
          <li><b>Etap 3</b>: powiadomienia.</li>
        </ul>
        <h3>Znane ograniczenia</h3>
        <ul>
          <li>Pusty pas pod dolnym paskiem na Twoim iPhonie. Przyczyna do potwierdzenia (I1, I2).</li>
          <li>Jedna wizyta dziennie (Twoja decyzja B5). Dlatego wybór planu działa do startu wizyty.</li>
          <li>Kopia danych to na razie tylko eksport; przywracanie dojdzie w 2C.</li>
          <li>Plan 5–16 nie ma jeszcze passy ani ukończenia tygodnia w siatce; licznik „ten tydzień” liczy dni planowe z trybu.</li>
        </ul>
        <h3>Odłożone drobiazgi z przeglądu kodu</h3>
        <p class="maly">Żaden nie zmienia treningu. Napisz numer w „Poprawkach własnymi słowami”, jeśli któryś ma wejść wcześniej.</p>
        <ol>
          <li>„Wyłącz plan 5–16” działa od razu, bez pytania o potwierdzenie. Datę i tryb da się wpisać ponownie.</li>
          <li>Nie da się zapisać RIR 0: przyciski mają 1–5+. Przyda się dopiero w tygodniu 15, przy ostatniej serii 0–1.</li>
          <li>Wskazówka o „tabliczce i numerze otworu” pojawia się także przy ławce.</li>
          <li>Szacunek czasu wizyty w planie 5–16 nie zależy od liczby serii, dopóki nie masz trzech własnych wizyt danej sesji.</li>
          <li>Jeśli po próbie planu 5–16 przesuniesz jego start na późniejszą datę, wizyty z tej próby mogą policzyć się do awansu poziomu w planie 1–4.</li>
          <li>Dwie sprawy czysto techniczne: porządek w plikach z tekstami planu dnia i dodatkowe testy superserii (cofnięcie serii, „Zrób później”, wznowienie wizyty).</li>
        </ol>
        <h3>Jak to sprawdziłem</h3>
        <ul>
          <li>${e(SPRAWDZENIA.testy)}</li>
          <li>${e(SPRAWDZENIA.kryteria)}</li>
          <li>${e(SPRAWDZENIA.przeglad)}</li>
          <li>${e(SPRAWDZENIA.strona)}</li>
          <li>Nowe ekrany obejrzałem na zrzutach w trybie ciemnym i jasnym, w szerokości 440 i 375 punktów oraz na szerokim ekranie.</li>
        </ul>
        <h3>Czego nie zweryfikowałem</h3>
        <ul>
          <li>Niczego na iPhonie: nowego arkusza w Safari, systemowego wyboru daty w Ustawieniach, stuknięcia, dźwięku, niegasnącego ekranu, filmu. Testy przechodzą w przeglądarce Chromium na komputerze.</li>
          <li>Treści czterech nowych filmów. Sprawdziłem, że istnieją i jak się nazywają; nie oglądałem ich.</li>
          <li>Samego planu 5–16 jako planu treningowego. Aplikacja wykonuje to, co jest w dokumencie, i nie ocenia doboru ćwiczeń ani objętości.</li>
        </ul>` },

      { id: 'pomoc', tytul: 'Gdy coś nie działa', html: `
        <ul>
          <li><b>Aplikacja nie rusza.</b> Po 15 sekundach pokaże przycisk „Napraw aplikację”. Naprawa pobiera pliki od nowa, a dane zostają.</li>
          <li><b>Ostrzeżenie „Zapis na telefonie się nie udaje”.</b> Dotknij „Ponów teraz”. Jeśli nie znika, dotknij „Zrób kopię danych” i napisz mi o tym.</li>
          <li><b>Ramka „Aplikacja zapisała błąd” w Ustawieniach.</b> Dotknij „Kopiuj opis” i wklej go w rozmowie. Opis zawiera tylko tekst błędu.</li>
          <li><b>Plan na dziś wygląda inaczej, niż chcesz.</b> „Inny plan na dziś”, potem „Jak w planie”. Jeśli po włączeniu planu 5–16 coś się nie zgadza, „Wyłącz plan 5–16” w Ustawieniach wraca do planu 1–4; zapisane wizyty zostają.</li>
          <li><b>Zniknęła ikona albo zmieniasz telefon.</b> Otwórz adres aplikacji w Safari, dotknij „Udostępnij”, potem „Do ekranu początkowego”. Uwaga: nowa ikona zaczyna od pustych danych.</li>
          <li><b>Chcesz zobaczyć aplikację bez telefonu.</b> Otwórz „Podgląd aplikacji” z działu „Adresy”. Podgląd ma własne, osobne dane, więc możesz w nim bez ryzyka włączyć plan 5–16 i przejść wizytę.</li>
        </ul>
        <p><b>Gdzie są dane.</b> Wizyty, serie, oceny i zdjęcia maszyn leżą tylko w pamięci aplikacji na telefonie. Nie ma ich w repozytorium ani na żadnym serwerze.</p>` },
    ],

    adresyWstep: 'Każdy adres możesz otworzyć albo skopiować przyciskiem.',
    adresy: [
      { tytul: 'Aplikacja', pozycje: [
        { nazwa: 'Aplikacja', adres: STRONA + 'app/', opis: 'Do instalacji na ekranie głównym (w Safari) i do podglądu w przeglądarce. Aktualizacje przychodzą same.' },
        { nazwa: 'Strona projektu', adres: STRONA, opis: 'Wejście do aplikacji, design mapy, prototypu i raportu z etapu 1.' },
        { nazwa: 'System projektowy aplikacji', adres: STRONA + 'app/system/', opis: 'Kolory, kroje i komponenty.' },
      ] },
      { tytul: 'Plan treningowy, dokumenty źródłowe', pozycje: [
        { nazwa: 'Plan, wariant codzienny (brzuch)', adres: 'https://claude.ai/artifact/Gm5SgAcGebG6u4FESsh1Uu', opis: 'Dokument w Claude. Tygodnie 1–4, plan codzienny.' },
        { nazwa: 'Plan podstawowy', adres: 'https://claude.ai/artifact/MopY5G3EDWWvpXR3ijgE2p', opis: 'Dokument w Claude. Tygodnie 1–4, plan powrotu: 3 wizyty w tygodniu.' },
      ] },
      { tytul: 'W Claude', pozycje: [
        ...(TEN_PLIK.length > 'https://claude.ai/artifact/'.length ? [{ nazwa: 'Ten plik', adres: TEN_PLIK, opis: 'Adres jest stały. Po każdym zamkniętym wątku pojawia się tu nowe wydanie.' }] : []),
        { nazwa: 'Podgląd aplikacji', adres: 'https://claude.ai/artifact/YCGt6cFX3GZwoVTAehDmjo', opis: 'Aplikacja w oknie Claude, z osobnymi danymi. Bez filmu, aparatu i pracy bez sieci.' },
        { nazwa: 'System projektowy', adres: 'https://claude.ai/artifact/Uqp6mCohTo3otDFTjVmZNp' },
        { nazwa: 'Design mapa z etapu 1', adres: 'https://claude.ai/artifact/4qKKyr4CdtWcQTZsXXLW2x', opis: '20 decyzji projektowych z wariantami.' },
      ] },
      { tytul: 'GitHub', pozycje: [
        { nazwa: 'Repozytorium', adres: REPO, opis: 'Kod, dane planu i dziennik decyzji. Publiczne.' },
        { nazwa: 'Ustawienia strony', adres: REPO + '/settings/pages', opis: 'Tu włączona jest strona projektu: gałąź gh-pages, katalog główny. Nie trzeba nic zmieniać.' },
        { nazwa: 'Ustawienia repozytorium', adres: REPO + '/settings', opis: 'Na dole, w „Danger Zone”, jest widoczność repozytorium. Zmiana na prywatne wyłączy stronę, a więc i aktualizacje aplikacji.' },
      ] },
    ],

    dostepy: `
      <p><b>Ten projekt nie ma haseł, kluczy ani tokenów.</b> Aplikacja nie ma konta ani serwera, a dane leżą tylko na telefonie.</p>
      <ul>
        <li><b>GitHub</b>: konto <code>piotrplociennik12-sketch</code>. Logowanie jest potrzebne tylko do zmiany ustawień strony. Do korzystania z aplikacji nie jest potrzebne.</li>
        <li><b>Claude</b>: ten plik, podglądy i dokumenty planu otwierają się po zalogowaniu na Twoje konto. Są prywatne, nikt poza Tobą ich nie otworzy.</li>
        <li><b>YouTube</b>: filmy w aplikacji działają bez logowania.</li>
      </ul>
      <p>Dokument planu 5–16 przysłałeś jako plik w rozmowie; nie ma go w repozytorium, bo zawiera dane osobowe. Do repozytorium trafiły tylko dane pochodne: liczby planu i karty ćwiczeń.</p>
      <p>Gdy pojawi się coś do logowania albo token (możliwe przy powiadomieniach w etapie 3), trafi do tego działu z opisem: do czego służy, gdzie go wkleić i jak go wymienić. Tokenów nie zapisuję w repozytorium, bo jest publiczne; ten plik jest prywatny.</p>`,

    wydania: [
      { kiedy: '22.12.2026, wydanie 2', co: 'Wersja 2B.1: wybór planu na dziś i plan 5–16. Założenia Z1–Z28 do Twoich poprawek. Zamknięte dwie decyzje z pierwszego wydania: wybór planu jest zbudowany, a odpowiedzią na pytanie o nowe plany wizyt jest plan 5–16.' },
      { kiedy: '22.12.2026, wydanie 1', co: 'Odpowiedź w sprawie krótkiego planu wizyty L1 (to dzień lekki, nie błąd), projekt wyboru planu na dziś, dwie usterki ekranu z Twojego zrzutu, wersja 2A.3 aplikacji.' },
    ],
    stopka: 'Ten plik aktualizuję po każdym zamkniętym wątku pracy. Adres zostaje ten sam, a poprzednie wydanie zastępuje nowe.',
  };
}

/** Zdania o tym, jak wersja została sprawdzona. Liczby uzupełnia się przy wydaniu, po ostatnim przebiegu `npm run sprawdz`. */
const SPRAWDZENIA = {
  testy: 'Komplet testów przechodzi: 94 testy reguł planu, 320 sprawdzeń kolorów i 60 scenariuszy w przeglądarce, w tym 19 nowych dla wyboru planu i planu 5–16.',
  kryteria: 'Cztery kryteria akceptacji z dokumentu planu 5–16 są testami: zmiana trybu nie zmienia tygodnia ani sesji rdzenia, sesja w domu ma te same serie i RIR, tygodnie 8, 12 i 16 to deload, objętość tygodniowa zgadza się z tabelami.',
  przeglad: 'Kod przeszedł niezależny przegląd przed wydaniem. Recenzent nie znalazł błędów krytycznych, potwierdził zgodność danych z dokumentem i brak danych osobowych w repozytorium. Cztery ważne i dziesięć mniejszych ustaleń poprawiłem, każde z testem, który je wykrywa; odłożone drobiazgi są na liście wyżej.',
  strona: 'Strona projektu podaje wersję 2B.1: wszystkie 67 plików aplikacji zgadza się z wykazem, a przebieg pod prawdziwym adresem (pierwsze uruchomienie, praca bez sieci, sprawdzenie wersji, instrukcja instalacji) przeszedł 20 z 20 sprawdzeń.',
};
