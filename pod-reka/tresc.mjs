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
import { nazwa, wariantyRazem, nazwaWariantu, wykluczone } from '../app/js/logika/nazwy.js';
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
  const sloty = tab(['Slot', 'Na siłowni, w kolejności z planu', 'W domu'], Object.values(plan516.slots).map((s) => [e(s.nazwa), s.silownia.filter((w) => !wykluczone(w.id)).map(wariant).join('; '), s.dom.filter((w) => !wykluczone(w.id)).map(wariant).join('; ')]));
  const rirKat = (c) => (c.rirTxt ? c.rirTxt.map((r, i) => r + (c.ostatniaSeria && c.ostatniaSeria[i] ? ' (ostatnia seria ' + c.ostatniaSeria[i] + ')' : '')).join(' / ') : 'bez RIR');
  const powtKat = (c) => (c.powt ? zakres(c.powt) : Object.entries(c.wg).map(([id, w]) => e(nazwa({ id })) + ': ' + (w.czasSek ? zakres(w.czasSek) + ' s' : zakres(w.powt) + (w.naStrone ? ' na stronę' : ''))).join('; '));
  const przerwaKat = (c) => (c.przerwaSek[1] >= 120 ? zakres(c.przerwaSek.map((s) => s / 60)) + ' min' : zakres(c.przerwaSek) + ' s');
  const kategorie = plan516.blocks.map((b) => `<details class="zwin"><summary>Blok ${b.nr} (tygodnie ${zakres(b.tygodnie)})</summary><div class="srodek">${
    tab(['Kategoria', 'Serie w tyg. 1 / 2 / 3 / deload', 'Powtórzenia', 'RIR w tyg. 1 / 2 / 3 / deload', 'Przerwa'], Object.values(plan516.categories[String(b.nr)]).map((c) => [e(c.opis), c.serie.join(' / '), powtKat(c), rirKat(c), przerwaKat(c)]))}</div></details>`).join('');
  const biblioteka = tab(['Nr', 'Ćwiczenie', 'Gdzie w planie'], cwiczenia.map((c) => [c.id, e(c.name) + (wykluczone(c.id) ? ' <span class="maly">(wyłączone na Twoją prośbę)</span>' : ''), e(c.place.replace(/\.$/, ''))]));
  // Kalendarzowy początek tygodnia 5: cztery tygodnie po starcie planu 1–4. To podpowiedź, nie ustawienie.
  const t5 = czesci(dodajDni(START_TYGODNIA_1, 28)), tydzien5 = t5.dzien + ' ' + MIESIACE_D[t5.miesiac - 1] + ' ' + t5.rok;

  const ZALOZENIA = [
    ['Z1', 'Ocena poranna w planie 5–16 działa jak w planach 1–4.', 'potwierdziłeś 23.12'],
    ['Z2', 'Wersja skrócona w planie 5–16: bieżnia (w domu walking pad) 15–20 min i 1 seria pierwszego ćwiczenia brzucha.', 'definicja z planu 1–4'],
    ['Z3', 'Dzień bez sesji w planie 5–16: opcjonalny walking pad 20–40 min, 4–5,5 km/h.', 'plan mówi tylko „walking pad opcjonalnie”'],
    ['Z4', 'Dead bug w kategorii stabilizacji: 8–10 powtórzeń na stronę.', 'tabela kategorii podaje tylko Pallof press i deskę bokiem'],
    ['Z5', 'Zakres powtórzeń w domu: od dolnej granicy kategorii (nie mniej niż 8) do 30. Ten sam zakres ma wariant domowy bez ciężaru (pompki, odwrotne spięcia) wzięty na siłowni.', 'potwierdziłeś 23.12'],
    ['Z6', 'Sesja C w domu bierze inne warianty niż sesja A tam, gdzie slot ma dwa.', 'potwierdziłeś 23.12'],
    ['Z7', 'Po tygodniu 16 aplikacja mówi, że plan jest ukończony, i powtarza blok 3 w tym samym rytmie: trzy tygodnie robocze i deload.', 'plan po tygodniu 16 jest otwarty'],
    ['Z8', 'Tydzień planu 5–16 jest ukończony od 2 sesji rdzenia, zrobionych w domu albo na siłowni.', '„tydzień minimalny” z planu'],
    ['Z9', 'Przypomnienie o powolnym wstawaniu także po nowych ćwiczeniach w leżeniu i w podporze; marsz na koniec bieżni w wizytach L.', 'zasady bezpieczeństwa z planów 1–4'],
    ['Z10', 'Superseria: 60 s przerwy po serii bicepsa, 90 s po serii tricepsa.', 'potwierdziłeś 23.12'],
    ['Z11', 'Dane planu 5–16 powstały z dokumentu, bo pliku JSON wspomnianego w dokumencie nie było wśród przysłanych. Zgodność sprawdzają tabele objętości z dokumentu: 3 tryby, 12 tygodni, 11 partii.', 'brak pliku'],
    ['Z12', 'Blok 3, tydzień 3, ćwiczenia izolowane i brzuch: serie przed ostatnią mają RIR 1, ostatnia 0–1. Przy ćwiczeniu stoi warunek z planu (tylko na maszynie lub z bezpiecznym odłożeniem ciężaru); w wersji skróconej dopisku nie ma.', 'tabela podaje tylko „0–1 w ostatniej serii”'],
    ['Z13', 'Wizyta L w domu (plany 1–4): walking pad 20–40 min i dead bug, 1 seria teraz, 2 serie od poziomu 3.', 'potwierdziłeś 23.12'],
    ['Z14', 'Siatka: sesja rdzenia zrobiona dzień później, w dniu bez sesji, nie zostawia dnia opuszczonego.', 'plan pozwala przesuwać dni sesji'],
    ['Z15', 'Dzień po ciężkiej sesji zrobionej dzień wcześniej dostaje lekką wizytę albo dodatek z poprzedniego dnia. Możesz ją sam zamienić na dzień bez sesji („Inny plan na dziś”).', 'potwierdziłeś 23.12 i poprosiłeś o ręczną zmianę'],
    ['Z16', 'Sesja zrobiona w domu ma w siatce stan „dom, walking pad”, a do kolejki liczy się jak sesja ciężka.', 'tak dotąd działał Dom D'],
    ['Z17', 'Zamiana wariantu działa na bieżącą wizytę; stały wariant ustawia przełącznik.', 'potwierdziłeś 23.12'],
    ['Z18', 'Rezerwa wersji skróconej: 2 dni w tygodniu liczonym od poniedziałku; wersja skrócona z reguły oceny porannej jej nie zużywa.', 'plan etapu 2 podaje samą liczbę'],
    ['Z19', 'Sesję rdzenia można przesunąć na dzień, na który nie wypada, tylko gdy ani wczoraj, ani dziś jej nie było.', 'reguła z planu: dzień przerwy albo wizyta lekka między sesjami rdzenia'],
    ['Z20', 'Seria rozgrzewkowa w planie 5–16: przed pierwszym ćwiczeniem sesji oraz pierwszym ćwiczeniem klatki, pleców i nóg.', 'tak jak w planach 1–4'],
    ['Z21', 'Czas wizyty to środek przedziału z planu (osobno siłownia i dom), potem średnia z Twoich wizyt. Tydzień deload nie skraca tego szacunku.', 'tak jak w planach 1–4'],
    ['Z22', 'W sesji C bok barków i triceps mają to samo ćwiczenie co w sesji A. Wznosy na wyciągu jedną ręką są alternatywą pod „Zajęta?”.', 'potwierdziłeś 23.12'],
    ['Z23', 'Slot „plecy – wiosłowanie” ma na siłowni oba ustawienia karty T04: maszynę i wyciąg dolny.', 'dokument wymienia „T04”, a karta opisuje oba ustawienia'],
    ['Z24', 'Zmiana trybu tygodnia działa od dnia zmiany; wcześniejsze dni zostają przy trybie, który wtedy obowiązywał.', 'plan: zmiana trybu od dowolnego tygodnia, reszta zostaje'],
    ['Z25', 'Plan 5–16 włączony ponownie z nową datą zaczyna kolejkę od sesji A.', 'próba planu nie powinna przestawiać jego pierwszego tygodnia'],
    ['Z26', 'Kolejka A, B, C jest ciągła między tygodniami; „tydzień minimalny” (dwie sesje rdzenia) to próg ukończenia tygodnia, a nie zerowanie kolejki.', 'dokument zawiera obie reguły'],
    ['Z27', '„Zrób później” na ćwiczeniu z superserii wyłącza naprzemienność do końca wizyty: biceps i triceps idą wtedy zwykłymi seriami z przerwą 90 s.', 'inaczej aplikacja po każdej serii odsyłałaby do zajętego sprzętu'],
    ['Z28', 'Plan 5–16 jest w aplikacji, choć jego dokument ma status „propozycja do akceptacji”. Nie działa, dopóki nie ustawisz daty i trybu; status widać w Ustawieniach.', 'Twoje polecenie: najpierw przetrawić, potem budować'],
    ['Z29', 'Dipy z asystą są wyłączone w całej aplikacji, nie tylko w sesji C: nie ma ich wśród zamienników, wśród ćwiczeń na triceps w planie 5–16 ani na liście ćwiczeń. Zamiennikiem prostowania ramion na wyciągu jest prostowanie ramienia nad głową z hantlem.', 'Twoje „żadnych asyst” i „Dodaj hantel”; to, że wyłączenie dotyczy obu planów i listy ćwiczeń, jest moim wyborem'],
    ['Z30', 'Dzień bez sesji wybrany ręcznie jest w karcie Regularność dniem wolnym, a nie opuszczonym, i nie wchodzi do licznika tygodnia. Lekka wizyta z poprzedniego dnia wtedy przepada.', 'plan nie każe nadrabiać opuszczonej lekkiej wizyty'],
    ['Z31', 'Ekran powrotu pojawia się, gdy bezpośrednio przed dzisiejszym dniem wypadły co najmniej dwie wizyty z rzędu. Dni wolne z planu się nie liczą. Po jednym opuszczonym dniu ekranu nie ma. W trybach 3× i 4× planu 5–16 oznacza to dwie opuszczone sesje, czyli nawet około sześciu dni.', 'Twój zarys: „opuściłem już dwa dni”; ta sama granica co w passie'],
    ['Z32', 'Ekran powrotu pokazuje się raz dziennie. Po dotknięciu przycisku wraca dopiero następnego dnia, jeśli wizyty nadal nie było.', 'jeden wyraźny gest zamiast bramki przy każdym otwarciu'],
    ['Z33', 'Przycisk na ekranie powrotu od razu zaczyna wizytę, gdy minęła godzina, o której zwykle jesteś na siłowni (wyjście plus dojście). Wcześniej prowadzi na ekran Dziś. Na Dziś prowadzi też w dniu wolnym, w dniu z samym opcjonalnym walking padem i wtedy, gdy ocena poranna pozwala odpocząć. Napis na przycisku mówi, co się stanie. O ocenę poranną przycisk nie pyta.', 'Twoja decyzja o ekranie powrotu; start wizyty uruchamia stoper bieżni, więc nie może ruszyć w domu (drugie pytanie w dziale „Odpowiedz”)'],
    ['Z34', 'Wizyta po jednym opuszczonym dniu dostaje znacznik powrotu na kratce. Osobna linia „Powrót po przerwie” w podsumowaniu pojawia się od dwóch opuszczonych dni i podaje, ile dni kalendarzowych byłeś bez wizyty. Pierwsza kratka w siatce nie jest powrotem.', 'w planie codziennym pojedynczy dzień wypada często i zasłaniałby dowód postępu'],
    ['Z35', 'Po przerwie kafel passy nie pokazuje zera. Stoi w nim liczba zaliczonych dni od początku, która nie maleje, i zdanie, że nowa passa zaczyna się od najbliższej wizyty. Nigdzie nie ma komunikatu o stracie.', 'wniosek z badań etapu 1: nie eksponować zerwania ani zera'],
    ['Z36', 'Tydzień jest ukończony: w planie codziennym od 5 zaliczonych dni, w tym 2 ciężkich sesji; w podstawowym od 2 ciężkich sesji. Ciężka sesja liczy się, gdy zrobiłeś ją w całości albo co najmniej w połowie. Tydzień liczy się od chwili spełnienia progu, także bieżący. Wiersz rozruchu się nie liczy.', 'progi to Twoje decyzje z 15 i 18 grudnia; moment zaliczenia i rozruch to mój wybór'],
    ['Z37', 'Siatka ma wiersz rozruchu („0”) i tygodnie 1–12 liczone kalendarzowo od startu planu. Po tygodniu 12 zaczyna się następna siatka, z tygodniami 13–24. Dni rozruchu liczą się do passy tak samo jak pozostałe.', 'cel 12 tygodni to pełna siatka, a plan sięga tygodnia 16'],
    ['Z38', 'Uzupełniany dzień może dostać jeden z czterech stanów: pełna wizyta, wersja skrócona, dom albo walking pad, wizyty nie było. Uzupełnić można dni sprzed aplikacji i dni bez zapisu, do 28 dni wstecz i nie dalej niż do tygodnia rozruchu. Wpis liczy się do siatki, passy, licznika tygodnia i tygodni ukończonych. Nie zmienia kolejki sesji, poziomu planu ani podpowiedzi ciężaru.', 'Twoja decyzja z 17 grudnia podaje trzy stany; „dom” dochodzi, bo siatka go rozróżnia'],
    ['Z39', 'Dowody postępu w karcie Regularność: przyrost ciężaru od pierwszej wizyty w czterech ćwiczeniach z Twojej decyzji (pokazany, gdy są co najmniej dwie wizyty z ciężarem w kilogramach i ciężar wzrósł), tygodnie ukończone i zaliczone dni od początku.', 'Twoja decyzja z 15 grudnia o celach w aplikacji'],
    ['Z40', 'Zmiana wariantu planu albo planu 5–16 w Ustawieniach działa od dnia zmiany. Wcześniejsze dni zostają w siatce takie, jakie były. Wyjątek: przesunięcie poniedziałku tygodnia 1 przenumerowuje tygodnie, więc tydzień, który stał się rozruchem, przestaje liczyć się do tygodni ukończonych.', 'ustalenie z przeglądu kodu: jedno dotknięcie w Ustawieniach nie może przepisać historii'],
    ['Z41', 'Ekran powrotu mówi „nie odbyła się” o każdym dniu z planu, którego aplikacja nie ma zapisanego. Jeśli trenowałeś bez telefonu, uzupełnij ten dzień, a zniknie z przerwy. Podczas dłuższej nieobecności ekran wraca codziennie, raz dziennie.', 'aplikacja wie tylko o tym, co zapisała albo co uzupełniłeś'],
    ['Z42', 'Dzień, w którym odpoczywasz zgodnie z regułą oceny porannej, może dostać znacznik powrotu, jeśli dzień wcześniej wizyta wypadła. „Ostatnia wizyta” na ekranie powrotu to zawsze dzień z wizytą, nie dzień odpoczynku.', 'odpoczynek potwierdzony w aplikacji jest powrotem do planu, ale nie jest wizytą'],
    ['Z43', 'Przycisk „Zaplanuj dzień wolny” jest w karcie Regularność, nie na ekranie Dziś. Arkusz pokazuje dziś i 13 kolejnych dni.', 'Twoje „jako formę przycisku”; odpuszczenie treningu nie powinno być o jedno dotknięcie od startu wizyty'],
    ['Z44', 'Limit 3 dni wolnych w tygodniu liczonym od poniedziałku. Zaznaczyć można tylko dziś i dni przyszłe, tylko dzień, na który plan przewiduje wizytę, i tylko dzień bez zapisu. Dzisiejszy dzień da się zaznaczyć o każdej porze, dopóki nie ma w nim wizyty.', 'propozycja, którą zaakceptowałeś; pora zaznaczania dzisiejszego dnia to mój wybór'],
    ['Z45', 'Dzień wolny ma w siatce własną kratkę ze znakiem pauzy, inną niż „wolne z planu”. Widać dzięki temu, ile dni wolnych sam wziąłeś.', 'zasada projektu: stan nie samym kolorem'],
    ['Z46', 'Wizyta zrobiona w dniu wolnym liczy się normalnie, a taki dzień nie zużywa limitu. Wizyta dopiero zaczęta miejsca nie zwalnia.', 'wizyta jest faktem, zaznaczenie zamiarem'],
    ['Z47', 'Dni wolne nie obniżają progu tygodnia ukończonego ani nie dają awansu poziomu planu. Arkusz mówi wprost, kiedy zaznaczone dni sprawiają, że tydzień nie będzie ukończony.', 'próg to Twoja decyzja z 15 grudnia; pytam o to w pierwszym pytaniu'],
    ['Z48', 'W dniu wolnym ekran powrotu się nie pojawia, a ekran Dziś pokazuje plan jak zwykle, z jednym zdaniem o dniu wolnym. To zdanie nie jest przyciskiem.', 'w dniu, który sam wyłączyłeś, aplikacja nie powinna namawiać do powrotu'],
    ['Z49', 'Kolejka sesji stoi w miejscu: ciężka sesja z dnia wolnego jest następna w kolejności, tak jak po dniu opuszczonym.', 'reguła planu o kolejności ciężkich sesji'],
    ['Z50', 'Dzień wolny, który minął, da się uzupełnić wizytą, ale nie pozycją „Nie było”: dzień wolny mówi to samo, a taki wpis robiłby z niego dzień opuszczony.', 'zaznaczenie nie może blokować prawdziwego zapisu; ustalenie z przeglądu kodu'],
    ['Z51', 'Limit liczy się osobno w każdym tygodniu, więc na przełomie dwóch tygodni da się zaznaczyć do sześciu dni z rzędu (3 + 3).', 'wynika z zasady „najwyżej 3 w tygodniu”'],
    ['Z52', 'Ramka z nowościami stoi w karcie Regularność, a nie na ekranie Dziś, żeby nie spychać głównego przycisku ani filmu pierwszego ćwiczenia.', 'film jednym dotknięciem to jedno z głównych założeń aplikacji'],
  ];

  return {
    tytulStrony: 'Siłownia: pod ręką',
    opisDoWyszukiwania: 'Plik zbiorczy właściciela aplikacji treningowej Siłownia. W jednym miejscu są: stan projektu, decyzje do podjęcia z odpowiedzią do skopiowania, kroki do wykonania, adresy i dostępy. Jedna kolumna tekstu z kartami decyzji, zrzutami ekranu i przyciskami wyboru, w kolorach aplikacji.',
    nadtytul: 'Siłownia',
    tytul: 'Pod ręką',
    wydanie: '23.12.2026 (4)',
    stanNa: 'Szóste wydanie, z 23 grudnia 2026. Aplikacja w wersji ' + wersja.wersja + '.',
    skrot: [
      '<b>Planowany dzień wolny jest dodany.</b> W karcie Regularność jest przycisk „Zaplanuj dzień wolny”. Zaznaczony dzień ma w siatce własną kratkę, nie przerywa passy i nie wywołuje ekranu powrotu. Najwyżej 3 w tygodniu, tylko dziś i dni przyszłe.',
      '<b>Dzień wolny chroni passę, ale nie jest dniem zaliczonym.</b> Z trzema dniami wolnymi tydzień świąteczny nie będzie „ukończony”; arkusz mówi to od razu przy zaznaczaniu. Czy tak ma zostać, pytam w pierwszym pytaniu niżej.',
      '<b>Na telefonie masz trzy krótkie kroki</b>, opisane niżej: włączyć nową wersję, uzupełnić dni sprzed aplikacji i zaznaczyć dni wolne na święta. Nie mogę zrobić ich za Ciebie, bo dane aplikacji są tylko na Twoim iPhonie.',
      '<b>Aplikacja sama Cię przez nie poprowadzi.</b> Po aktualizacji przy karcie Regularność w dolnym pasku pojawi się kropka, a na górze tej karty ramka z dwoma przyciskami: „Uzupełnij dni” i „Zaplanuj dni wolne”.',
      '<b>Czekają cztery pytania i dwie informacje z telefonu.</b> Żadne nie blokuje treningu.',
    ],

    odpowiedz: {
      wstep: 'Zaznacz odpowiedzi i dotknij „Kopiuj odpowiedź” (jest też w pasku na dole ekranu), a potem wklej tekst w rozmowie. Przycisk „Zaznacz rekomendacje” zaznacza to, co sam bym wybrał. Możesz też odpowiedzieć własnymi słowami.',
      grupy: [
        { tytul: 'Cztery pytania', wstep: 'Pytanie o planowane dni wolne jest zamknięte: funkcja jest dodana. Pierwsze pytanie niżej jest nowe i z niej wynika. Trzy pozostałe czekają od wcześniejszych wydań.', pozycje: [
          { id: 'dni-wolne-a-cel-tygodni', rodzaj: 'decyzja', tytul: 'Tydzień z dniami wolnymi a cel „10 z 12 tygodni”', skrot: 'tydzień z dniami wolnymi',
            opis: '<p>Karta Regularność liczy tygodnie ukończone. W planie codziennym to tydzień z co najmniej 5 zaliczonymi dniami, w tym 2 ciężkimi sesjami. Twój cel to 10 takich tygodni z 12.</p><p>Dzień wolny chroni passę, ale poza tym działa jak dzień bez treningu: nie jest zaliczony. Jeśli zaznaczysz 24, 25 i 26 grudnia, w tygodniu świątecznym zostaną najwyżej 4 dni do zaliczenia, więc ten tydzień nie będzie ukończony. Arkusz dni wolnych mówi to od razu przy zaznaczaniu.</p><p>Z tego samego powodu w tygodniu świątecznym nie będzie awansu na wyższy poziom planu: plan wymaga do niego wszystkich ciężkich sesji tygodnia, a piątkowa wypada w dzień wolny i czeka w kolejce.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Zostaw jak jest', opis: 'Tydzień z trzema dniami wolnymi nie liczy się do celu. Cel ma na to zapas: dwa tygodnie z dwunastu mogą być nieukończone.' },
              { k: 'B', nazwa: 'Dzień wolny obniża próg tygodnia', opis: 'Każdy zaplanowany dzień wolny zmniejsza wymaganą liczbę zaliczonych dni o jeden. Z trzema dniami wolnymi wystarczą wtedy 2 zaliczone dni, nadal z 2 ciężkimi sesjami, i tydzień świąteczny może wejść do celu.' },
            ],
            dlaczego: 'Próg tygodnia to Twoja decyzja z 15 grudnia, a cel „10 z 12” ma już zapas na takie tygodnie jak świąteczny. Gdyby dni wolne obniżały próg, cel dałoby się spełnić, trenując dwa razy w tygodniu przez cały plan. Awansu poziomu nie proponuję zmieniać w żadnej opcji: to reguła planu treningowego, nie aplikacji.',
            bezOdpowiedzi: 'Zostaje jak jest: tydzień z trzema dniami wolnymi nie wejdzie do celu „10 z 12”.' },
          { id: 'powrot-start-bez-oceny', rodzaj: 'decyzja', tytul: 'Wieczorny przycisk na ekranie powrotu a ocena poranna', skrot: 'wieczorny przycisk powrotu',
            opis: '<p>Ustaliliśmy, że wieczorem przycisk na ekranie powrotu od razu zaczyna wizytę. Tak działa: od godziny, o której zwykle jesteś na siłowni (wyjście plus dojście), jedno dotknięcie uruchamia wizytę. Skutek uboczny: przycisk nie pyta o ocenę poranną. Jeśli jej tego dnia nie wpisałeś, trening nie zostanie zmniejszony, nawet gdyby ocena tego wymagała. Ocenę wpisuje się na ekranie Dziś, a wieczorem go omijasz.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Zostaw: jedno dotknięcie do wizyty', opis: 'Tak jak ustaliliśmy. Wizytę bez oceny porannej da się zacząć także z ekranu Dziś, więc to niczego nie osłabia.' },
              { k: 'B', nazwa: 'Najpierw ekran Dziś', opis: 'Przycisk zawsze prowadzi na ekran Dziś. Widzisz tam przypomnienie o ocenie porannej i dopiero stamtąd zaczynasz wizytę. Jedno dotknięcie więcej.' },
            ],
            dlaczego: 'Po przerwie liczy się to, żeby wizyta w ogóle się zaczęła, a każdy dodatkowy krok to okazja do rezygnacji. Jeśli wolisz, żeby ocena poranna zawsze miała szansę zadziałać, wybierz B.',
            bezOdpowiedzi: 'Zostaje jedno dotknięcie do wizyty.' },
          { id: 'koniec-od-biezacej-chwili', rodzaj: 'decyzja', tytul: 'Godzina końca treningu, gdy wychodzisz później', skrot: 'godzina końca przy późniejszym wyjściu',
            opis: '<p>Karta na ekranie Dziś pokazuje, o której zaczniesz i o której skończysz, licząc od zaplanowanej godziny wyjścia. Gdy wyjdziesz później, pokazana godzina końca jest za wczesna.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Licz od teraz', opis: 'Po zaplanowanej godzinie wyjścia karta pokazuje, o której skończysz, jeśli wyjdziesz w tej chwili.' },
              { k: 'B', nazwa: 'Zostaw zaplanowane godziny' },
            ],
            dlaczego: 'Chciałeś widzieć, o której skończysz („skończysz ok. 22:50”). Zaplanowana godzina przestaje być prawdziwa, gdy wychodzisz później.',
            bezOdpowiedzi: 'Zostają zaplanowane godziny.' },
          { id: 'galaz-glowna', rodzaj: 'decyzja', tytul: 'Porządek na GitHubie', skrot: 'porządek na GitHubie',
            opis: '<p>Kod aplikacji leży na GitHubie w kilku kopiach. Ta, którą widzi każdy, kto otworzy tam projekt, jest jeszcze sprzed budowy aplikacji. Mogę ją zaktualizować. Aplikacja na telefonie korzysta z innej kopii, więc nic się w niej nie zmieni.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Tak, zaktualizuj' },
              { k: 'B', nazwa: 'Później' },
            ],
            dlaczego: 'To sam porządek: kto otworzy projekt na GitHubie, zobaczy aktualny kod i dokumenty. Bez ryzyka dla aplikacji.',
            bezOdpowiedzi: 'Zostaje jak jest.' },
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
          { id: 'uwagi', rodzaj: 'tekst', wielowierszowe: true, opcjonalne: true, tytul: 'Poprawki własnymi słowami', skrot: 'poprawki', podpowiedz: 'Co zmienić w aplikacji albo w liście moich wyborów',
            opis: '<p>Pole nieobowiązkowe. Wszystko, czego nie ma w pytaniach wyżej: inna kolejność, inne nazwy, błąd w liczbach, numer z działu „Moje wybory”.</p>' },
        ] },
        { tytul: 'Raport z telefonu, opcjonalny', zwinieta: true, licznik: '<span data-ile-spr>0 z 25</span>',
          wstep: 'Raport nie blokuje dalszej pracy. Najbardziej przydadzą mi się cztery pierwsze punkty, bo są nowe. Zaznacz tylko to, co sprawdziłeś.',
          przyciski: '<div class="rzad"><button class="btn maly" type="button" data-wszystko-dziala>Zaznacz „działa” w pozostałych</button></div>',
          pozycje: [
            ['odbior-regularnosc-siatka', 'Karta Regularność', 'Widać dwa kafle (tydzień i passa), pasek bieżącego tygodnia i siatkę z 13 wierszami. Bieżący tydzień ma znacznik z prawej strony.'],
            ['odbior-uzupelnianie-dni', 'Uzupełnianie wcześniejszych dni', 'Przycisk „Uzupełnij wcześniejsze dni” otwiera arkusz. Cztery przyciski mieszczą się w jednym wierszu, a kratka w siatce zmienia się zaraz po wyborze.'],
            ['odbior-dni-wolne', 'Planowanie dni wolnych', 'Przycisk „Zaplanuj dzień wolny” otwiera arkusz z przełącznikami. Zaznaczony dzień dostaje w siatce kratkę ze znakiem pauzy, a licznik przy tygodniu rośnie.'],
            ['odbior-ekran-powrotu', 'Ekran powrotu, jeśli go zobaczysz', 'Pojawia się po dwóch opuszczonych dniach z rzędu. Tekst mieści się na ekranie bez przewijania, a przycisk prowadzi dalej.'],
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
            ['odbior-bez-asyst', 'Bez dipów z asystą', 'Przy prostowaniu ramion na wyciągu „Zajęta?” proponuje prostowanie ramienia nad głową z hantlem, a nie dipy z asystą. Karta Ćwiczenia dipów nie wymienia.'],
          ].map(([id, tytul, jak]) => ({ id, rodzaj: 'sprawdzenie', tytul, skrot: tytul, jak })) },
      ],
    },

    kroki: {
      wstep: 'Trzy pierwsze kroki to całe „po aktualizacji”: razem kilka minut. Pozostałe czekają od poprzednich wydań. Żaden nie blokuje dzisiejszego treningu.',
      pozycje: [
        { tytul: 'Włącz nową wersję aplikacji', kiedy: 'Przy najbliższym otwarciu aplikacji z włączoną siecią.',
          kroki: ['Otwórz aplikację z ikony.', 'Gdy na ekranie Dziś pojawi się pasek „Jest nowa wersja aplikacji”, dotknij go. Aplikacja uruchomi się ponownie, a dane zostają.', 'Jeśli paska nie ma: ikona ustawień w prawym górnym rogu, dział „Aplikacja”, przycisk „Sprawdź”.', 'W wierszu „Wersja” ma być ' + wersja.wersja + '.'],
          poCo: 'Ta wersja ma kartę Regularność, passę, ekran powrotu, uzupełnianie dni i planowane dni wolne. Zapisane wizyty i ustawienia zostają bez zmian. Jeśli w ostatnich dniach aplikacja nie zapisała dwóch wizyt z rzędu, po aktualizacji zobaczysz najpierw ekran powrotu: dotknij przycisku i przejdź do następnego kroku.' },
        { tytul: 'Uzupełnij dni sprzed aplikacji', kiedy: 'Raz, po włączeniu nowej wersji. Potem tylko wtedy, gdy trenowałeś bez telefonu.',
          kroki: ['W dolnym pasku przy karcie „Regularność” jest kropka. Dotknij tej karty.', 'Na górze jest ramka „Nowe w tej karcie”. Dotknij „Uzupełnij dni”. Ten sam arkusz otwiera przycisk „Uzupełnij wcześniejsze dni” pod siatką.', 'Lista zaczyna się od najnowszego dnia. Przy każdym dniu, w którym trenowałeś, dotknij: „Pełna”, „Skrócona” albo „W domu”. Dzień, w którym wizyty nie było, możesz oznaczyć „Nie było” albo zostawić bez wpisu.', 'Pomyłkę poprawisz drugim dotknięciem tej samej pozycji: wpis znika.', '„Gotowe” zamyka arkusz. Siatka, passa i tygodnie ukończone zmieniają się od razu.'],
          poCo: 'Aplikacja zna tylko dni, które sama zapisała. Po uzupełnieniu passa i tygodnie ukończone liczą się od początku planu, a nie od dnia instalacji. Kolejka sesji i podpowiedzi ciężaru się nie zmieniają.' },
        { tytul: 'Zaznacz dni wolne na święta', kiedy: 'Przed pierwszym dniem, w który nie trenujesz. Dzisiejszy dzień też da się zaznaczyć, dopóki nie ma w nim wizyty.',
          kroki: ['W karcie „Regularność” dotknij „Zaplanuj dni wolne” w ramce na górze albo „Zaplanuj dzień wolny” pod siatką.', 'Przy każdym dniu, w który nie trenujesz, przesuń przełącznik. Licznik przy tygodniu pokazuje, ile dni wolnych już zaznaczyłeś (najwyżej 3 w tygodniu).', 'Pomyłkę cofniesz tym samym przełącznikiem. Dnia, który już minął, zmienić się nie da.', '„Gotowe” zamyka arkusz. Zaznaczone dni mają w siatce kratkę ze znakiem pauzy.'],
          poCo: 'Dzień zaznaczony z góry nie przerywa passy i nie wywołuje ekranu powrotu. Jeśli jednak pójdziesz na trening, wizyta liczy się normalnie. Na ten tydzień: 24, 25 i 26 grudnia to trzy dni, czyli cały limit, więc niedziela 27 grudnia zostaje zwykłym dniem planu. Z trzema dniami wolnymi tydzień nie będzie „ukończony”; arkusz powie to od razu, a pierwsze pytanie w dziale „Odpowiedz” dotyczy właśnie tego.' },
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
        <p>Najpierw to, co doszło teraz. Potem karta Regularność z poprzedniego wydania, a po rozwinięciu to, co weszło wcześniej. Zrzuty pochodzą z aplikacji uruchomionej na komputerze, w szerokości Twojego telefonu, z danymi przykładowymi.</p>
        <h3>Teraz: planowany dzień wolny</h3>
        <div class="zrzuty">
          ${obraz('regularnosc-nowosci.jpg', 'Karta Regularność po aktualizacji: na górze ramka Nowe w tej karcie z przyciskami Uzupełnij dni, Zaplanuj dni wolne i Ukryj, w dolnym pasku kropka przy karcie Regularność', 'Po aktualizacji: ramka na górze karty i kropka w dolnym pasku.')}
          ${obraz('arkusz-dni-wolne.jpg', 'Arkusz Zaplanuj dzień wolny: tydzień z licznikiem dni wolne 3 z 3, zaznaczone przełączniki przy 24, 25 i 26 grudnia, dzień dzisiejszy i niedziela niedostępne z powodu limitu', 'Arkusz „Zaplanuj dzień wolny” z zaznaczonymi świętami.')}
        </div>
        <ul>
          <li><b>Przycisk „Zaplanuj dzień wolny”</b> jest w karcie Regularność, pod siatką. Arkusz pokazuje dziś i 13 kolejnych dni, każdy z przełącznikiem.</li>
          <li><b>Limit:</b> najwyżej 3 dni wolne w tygodniu liczonym od poniedziałku. Licznik stoi przy każdym tygodniu. Na przełomie dwóch tygodni da się więc zaznaczyć do sześciu dni z rzędu.</li>
          <li><b>Tylko dziś i dni przyszłe.</b> Dnia, który już minął, nie da się ani zaznaczyć, ani zdjąć, więc dzień wolny nie zakryje dnia opuszczonego.</li>
          <li><b>W siatce</b> dzień wolny ma kratkę ze znakiem pauzy, widoczną z wyprzedzeniem. Nie liczy się do passy, do przerwy ani do dni planowych tygodnia.</li>
          <li><b>Nie jest dniem zaliczonym.</b> Nie liczy się do progu tygodnia, a ciężka sesja z takiego dnia czeka w kolejce. Gdy zaznaczone dni sprawiają, że tydzień nie będzie ukończony, arkusz mówi to od razu pod nazwą tygodnia.</li>
          <li><b>Jeśli jednak pójdziesz na trening</b>, wizyta liczy się normalnie, a dzień nie zużywa limitu.</li>
          <li><b>W dniu wolnym</b> ekran Dziś pokazuje plan jak zwykle i jedno zdanie o dniu wolnym. Ekran powrotu w taki dzień się nie pojawia. Jeśli przed dniami wolnymi wypadły dwa dni z rzędu, zobaczysz go w pierwszy zwykły dzień.</li>
          <li><b>Uzupełnianie dni:</b> przy dniu, który był zaplanowany jako wolny, nie ma pozycji „Nie było”, bo dzień wolny mówi to samo. Jeśli jednak trenowałeś, wpisujesz wizytę jak w każdym innym dniu.</li>
          <li><b>Przycisku nie ma na ekranie Dziś</b> celowo: odpuszczenie treningu nie powinno być o jedno dotknięcie od „Zaczynam wizytę”.</li>
          <li><b>Ramka „Nowe w tej karcie”</b> i kropka przy karcie znikają, gdy otworzysz oba arkusze albo dotkniesz „Ukryj”.</li>
        </ul>
        <h3>Z poprzedniego wydania: regularność, passa i powrót po przerwie</h3>
        <div class="zrzuty">
          ${obraz('regularnosc-stos.jpg', 'Karta Regularność po siedmiu tygodniach: kafel tygodnia, kafel passy, pasek bieżącego tygodnia i siatka 12 tygodni z kratkami o różnych kształtach', 'Karta Regularność po siedmiu tygodniach (dane przykładowe).')}
          ${obraz('ekran-powrotu.jpg', 'Ekran powrotu: zdanie Cel się nie zmienił, informacja, że ostatnia wizyta była 3 dni temu, dwa opuszczone dni i przycisk Wracam do najbliższej wizyty', 'Ekran powrotu po dwóch opuszczonych dniach.')}
        </div>
        <ul>
          <li><b>Siatka 12 tygodni.</b> Każdy wiersz to tydzień planu, każda kratka to dzień. Wiersz „0” to rozruch przed tygodniem 1. Bieżący tydzień ma znacznik z prawej strony. Po tygodniu 12 zaczyna się następna siatka.</li>
          <li><b>Osiem stanów dnia.</b> Każdy ma inny kształt, nie tylko kolor: pełna wizyta, niepełna, wersja skrócona, dom albo walking pad, odpoczynek z reguły oceny porannej, dzień opuszczony, wolne z planu i dzień wolny zaplanowany przez Ciebie.</li>
          <li><b>Passa</b> liczy zaliczone dni. Jeden opuszczony dzień jej nie przerywa; przerywają dopiero dwa z rzędu. Dzień wolny z planu nie jest przerwą. Po przerwie kafel nie pokazuje zera: stoi w nim liczba zaliczonych dni od początku, która nie maleje, i zdanie, że nowa passa zaczyna się od najbliższej wizyty.</li>
          <li><b>Tygodnie ukończone</b> (cel: 10 z 12). W planie codziennym tydzień jest ukończony od 5 zaliczonych dni, w tym 2 ciężkich sesji, i liczy się od chwili spełnienia progu.</li>
          <li><b>Dowody postępu</b> pod siatką: o ile wzrósł ciężar od pierwszej wizyty w czterech ćwiczeniach (${['T01', 'T03', 'T04', 'T09'].map((id) => e(nazwa({ id }).toLowerCase())).join(', ')}), tygodnie ukończone i zaliczone dni od początku.</li>
          <li><b>Ekran powrotu.</b> Gdy bezpośrednio przed dzisiejszym dniem wypadły co najmniej dwie wizyty z rzędu, aplikacja zaczyna od ekranu z Twoim zdaniem celu, listą tego, co wypadło (najwyżej trzy ostatnie dni), i jednym przyciskiem. Pokazuje się raz dziennie. Zdanie celu zmienisz w Ustawieniach aplikacji.</li>
          <li>Przed godziną, o której zwykle jesteś na siłowni, przycisk prowadzi na ekran Dziś. Później od razu zaczyna wizytę. W dniu wolnym i w dniu z samym opcjonalnym walking padem ekran mówi to wprost i niczego nie zaczyna.</li>
        </ul>
        <div class="zrzuty">
          ${obraz('po-wizycie-powrot.jpg', 'Podsumowanie wizyty po przerwie: Sesja A zrobiona, kratka zapalona ze znacznikiem powrotu i linia Powrót po przerwie: 2 dni bez wizyty', 'Podsumowanie wizyty, która zakończyła przerwę.')}
          ${obraz('arkusz-wsteczny.jpg', 'Arkusz Uzupełnij wcześniejsze dni: lista dni, przy każdym cztery przyciski: Pełna, Skrócona, W domu, Nie było; trzy dni mają już zaznaczony stan', 'Arkusz „Uzupełnij wcześniejsze dni”.')}
        </div>
        <ul>
          <li><b>Wizyta po przerwie</b> dostaje znacznik na kratce, a podsumowanie mówi, ile dni byłeś bez wizyty. Po jednym opuszczonym dniu jest sam znacznik, bez osobnej linii.</li>
          <li><b>Uzupełnianie dni.</b> Dni sprzed aplikacji i dni bez zapisu dostają jeden z czterech stanów. Uzupełnione dni liczą się do siatki, passy i tygodni ukończonych. Nie zmieniają kolejki sesji ani podpowiedzi ciężaru, bo nie mają serii.</li>
          <li><b>Zmiana planu działa od dziś.</b> Gdy w Ustawieniach zmienisz wariant planu albo włączysz czy wyłączysz plan 5–16, wcześniejsze dni zostają w siatce takie, jakie były. Wolna środa planu podstawowego nie stanie się po zmianie dniem opuszczonym.</li>
          <li>Po wersji skróconej na żądanie podsumowanie pokazuje, ile dni rezerwy zostało w tym tygodniu.</li>
        </ul>
        <details class="zwin"><summary>Wcześniej: 22 i 23 grudnia</summary><div class="srodek">
        <h3>Poprawki z Twoich odpowiedzi (23 grudnia)</h3>
        <div class="zrzuty">
          ${obraz('arkusz-dzien-bez-sesji.jpg', 'Arkusz Plan na dziś w dniu po przesuniętym treningu: Wizyta L1, Wersja skrócona i zaznaczona nowa pozycja Dzień bez sesji', 'Pozycja „Dzień bez sesji” w arkuszu „Plan na dziś”.')}
        </div>
        <ul>
          <li><b>Dzień wolny po przesuniętym treningu.</b> Dotyczy planu na tygodnie 5–16. Gdy ciężki trening zrobisz dzień wcześniej, niż wypadał, następnego dnia aplikacja pokaże lekki trening z poprzedniego dnia. Jeśli wolisz mieć wolne, dotknij „Inny plan na dziś” i wybierz „Dzień bez sesji”. Taki dzień ma w siatce kratkę „wolne z planu”.</li>
          <li><b>Bez asyst.</b> Dipy z asystą zniknęły z zamienników, z ćwiczeń na triceps w planie 5–16 i z listy ćwiczeń.</li>
          <li>Gdy wyciąg do tricepsa jest zajęty, „Zajęta?” proponuje prostowanie ramienia nad głową z hantlem. Wznosy na wyciągu jedną ręką są alternatywą dla barków w sesji C.</li>
        </ul>
        <h3>Wybór planu na dziś (22 grudnia)</h3>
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
        </ul>
        <h3>Plan na tygodnie 5–16 (22 grudnia)</h3>
        <div class="zrzuty">
          ${obraz('ustawienia-plan-516.jpg', 'Ustawienia, dział Plan 5–16: ramka ze stanem planu, pole Poniedziałek tygodnia 5 i trzy tryby tygodnia: 3 razy, 4 razy, Codzienny', 'Ustawienia: data startu tygodnia 5 i tryb tygodnia.')}
          ${obraz('arkusz-warianty.jpg', 'Arkusz Maszyna zajęta w planie 5–16: Zrób później, cztery warianty tego samego slotu i przełącznik Zapamiętaj ten wariant dla tej sesji', '„Zajęta?” w planie 5–16: warianty tego samego slotu.')}
        </div>
        <ul>
          <li>Sesje rdzenia A, B, C idą kolejką. Opuszczona wraca jako następna i nigdy nie wypadają dwie dzień po dniu.</li>
          <li>Czwarty tydzień każdego bloku to deload: aplikacja sama zmniejsza liczbę serii i podaje RIR 4.</li>
          <li>„Zajęta?” pokazuje warianty tego samego slotu, na przykład hantle na skosie zamiast maszyny. Przełącznik „Zapamiętaj ten wariant” robi z zamiany stały wybór dla tej sesji.</li>
          <li>W sesji C biceps i triceps idą superserią: po serii jednego aplikacja sama przechodzi do drugiego.</li>
          <li>Lista ćwiczeń ma 30 kart. Cztery nowe mają film z Twojego dokumentu, pięć czeka na film (pozycja I3 w dziale „Odpowiedz”).</li>
          <li>Tryb tygodnia możesz zmieniać w trakcie planu. Od piątego tygodnia planu 1–4 ekran Dziś przypomina o planie 5–16, dopóki go nie włączysz.</li>
        </ul>
        </div></details>` },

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
        <p class="maly">Pierwszy wariant na liście jest domyślny, chyba że uwaga przy sesji C mówi inaczej. Dipów z asystą tu nie ma: są wyłączone na Twoją prośbę.</p>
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

      { id: 'zalozenia', tytul: 'Moje wybory', html: `
        <p>Lista wszystkiego, co wybrałem sam, bo dokumenty planu albo wcześniejsze decyzje tego nie rozstrzygają. Osiem pozycji potwierdziłeś 23 grudnia. Pozycje Z31–Z42 dotyczą regularności, a Z43–Z52 planowanych dni wolnych. Jeśli coś ma działać inaczej, napisz mi numer i jak ma być.</p>
        ${tab(['Nr', 'Co wybrałem', 'Skąd'], ZALOZENIA.map((z) => [z[0], e(z[1]), e(z[2])]))}` },

      { id: 'stan', tytul: 'Stan projektu', html: `
        <h3>Zrobione</h3>
        <ul>
          <li><b>Etap 1</b>: badanie, design mapa, komplet 20 decyzji projektowych (kierunek „Nocna siłownia”, akcent bordo, tryb kolorów jak w telefonie).</li>
          <li><b>Punkt 2A, wersja na siłownię</b>: ekran Dziś, prowadzenie przez wizytę, zapis serii, przerwy, film i karta do każdego ćwiczenia, ustawienie i zdjęcie maszyny, kopia danych. Działa bez sieci.</li>
          <li><b>Wersja 2B.1 z 22.12</b>: wybór planu na dziś (siłownia albo dom, wersja skrócona z rezerwą), plan 5–16 z trybami, blokami i wariantami, 9 nowych kart ćwiczeń.</li>
          <li><b>Poprawki z 23.12</b>: dzień bez sesji na życzenie, bez dipów z asystą, hantel jako zamiennik przy zajętym wyciągu do tricepsa.</li>
          <li><b>Regularność z 23.12</b>: karta z siatką 12 tygodni, passa, tygodnie ukończone, ekran powrotu po przerwie, uzupełnianie dni sprzed aplikacji.</li>
          <li><b>Wersja ${e(wersja.wersja)} z 23.12</b>: planowany dzień wolny i ramka z nowościami w karcie Regularność.</li>
        </ul>
        <h3>Następne</h3>
        <ul>
          <li><b>Reszta punktu 2B</b>: oznaczenie pogorszenia po wysiłku i powtórka tygodnia na ekranach. Potem Twoje sprawdzenie na telefonie.</li>
          <li><b>Punkt 2C</b>: niedzielny check-in, wykresy postępu, przywracanie danych z kopii, instrukcja.</li>
          <li><b>Etap 3</b>: powiadomienia.</li>
        </ul>
        <h3>Znane ograniczenia</h3>
        <ul>
          <li>Pusty pas pod dolnym paskiem na Twoim iPhonie. Przyczyna do potwierdzenia (I1, I2).</li>
          <li>Jedna wizyta dziennie (Twoja decyzja B5). Dlatego wybór planu działa do startu wizyty.</li>
          <li>Kopia danych to na razie tylko eksport; przywracanie dojdzie w 2C.</li>
          <li>Dni wolnych jest najwyżej 3 w tygodniu. Tygodniowy wyjazd bez treningu zapisze się więc częściowo jako dni opuszczone, a po dwóch z rzędu zobaczysz ekran powrotu.</li>
          <li>Dzień, w którym ocena poranna pozwala odpocząć, jest zaliczony dopiero po dotknięciu „Odpoczywam dziś”. Bez tego jest opuszczony i nie da się go potem uzupełnić jako odpoczynku.</li>
          <li>Uzupełnić można najwyżej 28 ostatnich dni i tylko te, których aplikacja sama nie zapisała.</li>
          <li>Po 12. tygodniu siatka zaczyna się od nowa i ukończonych 12 tygodni nie da się już obejrzeć. Do tego czasu zaproponuję, gdzie je pokazać.</li>
          <li>Karta Regularność liczy tygodnie od startu planu 1–4, a ekran Dziś w planie 5–16 od startu planu 5–16. Jeśli plan 5–16 zaczniesz później niż po czterech tygodniach, numery tygodni na tych dwóch ekranach się rozjadą.</li>
        </ul>
        <h3>Odłożone drobiazgi z przeglądu kodu</h3>
        <p class="maly">Drobne rzeczy, które zauważył niezależny sprawdzający przy kolejnych wersjach. Żadna nie zmienia treningu. Napisz numer, jeśli któraś ma wejść wcześniej.</p>
        <ol>
          <li>„Wyłącz plan 5–16” działa od razu, bez pytania o potwierdzenie. Datę i tryb da się wpisać ponownie, a wcześniejsze dni w siatce zostają bez zmian.</li>
          <li>Nie da się zapisać RIR 0: przyciski mają 1–5+. Przyda się dopiero w tygodniu 15, przy ostatniej serii 0–1.</li>
          <li>Wskazówka o „tabliczce i numerze otworu” pojawia się także przy ławce.</li>
          <li>Szacunek czasu wizyty w planie 5–16 nie zależy od liczby serii, dopóki nie masz trzech własnych wizyt danej sesji.</li>
          <li>Jeśli po próbie planu 5–16 przesuniesz jego start na późniejszą datę, wizyty z tej próby mogą policzyć się do awansu poziomu w planie 1–4.</li>
          <li>Dwie sprawy czysto techniczne: porządek w plikach z tekstami planu dnia i dodatkowe testy superserii (cofnięcie serii, „Zrób później”, wznowienie wizyty).</li>
          <li>Wizyta, która trwa jeszcze po 4:00 rano, pokazuje swój dzień jako opuszczony, dopóki jej nie zakończysz.</li>
          <li>Jeśli ustawisz start planu na dzień odległy o dwa tygodnie albo więcej, passa i siatka są puste aż do tej daty.</li>
          <li>Dowód postępu dla spięć brzucha bierze sprzęt z ostatniej wizyty (maszyna w sesji A, wyciąg w wizycie lekkiej), więc ten wiersz może się zmieniać z dnia na dzień.</li>
          <li>Zdanie celu zakończone znakiem zapytania albo napisane wielkimi literami wygląda na ekranie powrotu nieładnie.</li>
          <li>Liczba wizyt w Ustawieniach („Na tym telefonie”) liczy także dni uzupełnione ręcznie.</li>
          <li>Ekran powrotu nie ma nagłówka dla czytnika ekranu.</li>
          <li>W bazie bez zapisanego pierwszego dnia aplikacji wpis „nie było” mógłby stać się pierwszym dniem liczenia. Twoja baza ma ten zapis od pierwszej wersji, więc Ciebie to nie dotyczy.</li>
          <li>Ekran powrotu podaje sam dzień tygodnia także wtedy, gdy opuszczone dni były ponad tydzień temu (możliwe, gdy po nich były dni wolne). Czytelniejsza byłaby data.</li>
          <li>Arkusz dni wolnych nie ma testu w przeglądarce dla planu na tygodnie 5–16; jego reguły dla tego planu są sprawdzone testami reguł.</li>
          <li>Odmowa zapisu „Nie było” w dniu wolnym nie ma własnego testu po stronie zapisu. Tej pozycji nie ma w arkuszu, a siatka i tak zostawia taki dzień wolnym.</li>
        </ol>
        <h3>Jak to sprawdziłem</h3>
        <ul>
          <li>${e(SPRAWDZENIA.testy)}</li>
          <li>${e(SPRAWDZENIA.kryteria)}</li>
          <li>${e(SPRAWDZENIA.przeglad)}</li>
          ${SPRAWDZENIA.strona ? '<li>' + e(SPRAWDZENIA.strona) + '</li>' : ''}
          <li>Nowe ekrany obejrzałem na zrzutach w trybie ciemnym i jasnym, w szerokości 440 i 375 punktów: arkusz dni wolnych pusty i z limitem, siatkę z dniami wolnymi, ramkę z nowościami i ekran Dziś w dniu wolnym, a wcześniej kartę Regularność, ekran powrotu, arkusz uzupełniania dni i podsumowanie wizyty po przerwie.</li>
          <li>Kontrast napisów na nowych ekranach zmierzyłem w obu trybach: 426 napisów, żaden poniżej progu czytelności.</li>
        </ul>
        <h3>Czego nie zweryfikowałem</h3>
        <ul>
          <li>Niczego na iPhonie: nowej karty Regularność, ekranu powrotu, arkusza uzupełniania dni i arkusza dni wolnych w Safari, systemowego wyboru daty w Ustawieniach, stuknięcia, dźwięku, niegasnącego ekranu, filmu. Testy przechodzą w przeglądarce Chromium na komputerze.</li>
          <li>Tego, jak ekran powrotu działa na Ciebie. To, że rzeczowy ton i jeden przycisk pomagają wrócić, jest wnioskiem z badań z etapu 1, a nie pomiarem. Rozstrzygnie pierwsza prawdziwa przerwa.</li>
          <li>Treści czterech nowych filmów. Sprawdziłem, że istnieją i jak się nazywają; nie oglądałem ich.</li>
          <li>Samego planu 5–16 jako planu treningowego. Aplikacja wykonuje to, co jest w dokumencie, i nie ocenia doboru ćwiczeń ani objętości.</li>
        </ul>` },

      { id: 'pomoc', tytul: 'Gdy coś nie działa', html: `
        <ul>
          <li><b>Aplikacja nie rusza.</b> Po 15 sekundach pokaże przycisk „Napraw aplikację”. Naprawa pobiera pliki od nowa, a dane zostają.</li>
          <li><b>Ostrzeżenie „Zapis na telefonie się nie udaje”.</b> Dotknij „Ponów teraz”. Jeśli nie znika, dotknij „Zrób kopię danych” i napisz mi o tym.</li>
          <li><b>Ramka „Aplikacja zapisała błąd” w Ustawieniach.</b> Dotknij „Kopiuj opis” i wklej go w rozmowie. Opis zawiera tylko tekst błędu.</li>
          <li><b>Siatka pokazuje dzień jako opuszczony, a trenowałeś.</b> Karta Regularność, „Uzupełnij wcześniejsze dni”, przy tym dniu dotknij właściwego stanu. Dotyczy dni, których aplikacja sama nie zapisała.</li>
          <li><b>Dnia nie da się zaznaczyć jako wolnego.</b> Pod datą stoi powód: limit 3 dni w tym tygodniu, dzień wolny z planu albo dzień, który ma już zapis. Dnia, który minął, nie ma na liście.</li>
          <li><b>Zaznaczyłeś dzień wolny przez pomyłkę.</b> Ten sam przełącznik go zdejmuje, dopóki dzień nie minął.</li>
          <li><b>Ekran powrotu pojawił się, choć nie było przerwy.</b> Dotknij przycisku: ekran zniknie do następnego dnia. Potem uzupełnij dni, w których trenowałeś bez telefonu, a przerwa zniknie z siatki.</li>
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
      { kiedy: '23.12.2026, wydanie 6', co: 'Twoje „możesz dodać planowany dzień wolny”: przycisk i arkusz w karcie Regularność, własna kratka w siatce, limit 3 dni w tygodniu. Ramka z nowościami prowadzi przez uzupełnienie dni i zaznaczenie świąt. Pytanie o dni wolne zamknięte; zostały trzy.' },
      { kiedy: '23.12.2026, wydanie 5', co: 'Karta Regularność z siatką 12 tygodni, passa odporna na jedno potknięcie, tygodnie ukończone, ekran powrotu po dwóch opuszczonych dniach, uzupełnianie dni sprzed aplikacji. Dwa nowe pytania (święta i planowane dni wolne, wieczorny przycisk powrotu) i lista moich wyborów Z31–Z42.' },
      { kiedy: '23.12.2026, wydanie 4', co: 'Twoje „Dodaj hantel”: przy zajętym wyciągu do tricepsa „Zajęta?” proponuje prostowanie ramienia nad głową z hantlem. Zostały dwa pytania.' },
      { kiedy: '23.12.2026, wydanie 3', co: 'Twoje odpowiedzi na osiem pytań: sześć spraw bez zmian, do tego dzień bez sesji na życzenie po przesuniętym treningu i wyłączenie dipów z asystą. Nowe pytanie o zamiennik tricepsa w obecnym planie. Plik napisany prostszym językiem.' },
      { kiedy: '22.12.2026, wydanie 2', co: 'Wersja 2B.1: wybór planu na dziś i plan 5–16. Założenia Z1–Z28 do Twoich poprawek. Zamknięte dwie decyzje z pierwszego wydania: wybór planu jest zbudowany, a odpowiedzią na pytanie o nowe plany wizyt jest plan 5–16.' },
      { kiedy: '22.12.2026, wydanie 1', co: 'Odpowiedź w sprawie krótkiego planu wizyty L1 (to dzień lekki, nie błąd), projekt wyboru planu na dziś, dwie usterki ekranu z Twojego zrzutu, wersja 2A.3 aplikacji.' },
    ],
    stopka: 'Ten plik aktualizuję po każdym zamkniętym wątku pracy. Adres zostaje ten sam, a poprzednie wydanie zastępuje nowe.',
  };
}

/** Zdania o tym, jak wersja została sprawdzona. Liczby uzupełnia się przy wydaniu, po ostatnim przebiegu `npm run sprawdz`. */
const SPRAWDZENIA = {
  testy: "Komplet testów przechodzi: 132 testy reguł planu, 320 sprawdzeń kolorów i 93 scenariusze w przeglądarce. Samych dni wolnych pilnuje 13 testów reguł i 7 scenariuszy.",
  kryteria: 'Cztery kryteria akceptacji z dokumentu planu 5–16 są testami: zmiana trybu nie zmienia tygodnia ani sesji rdzenia, sesja w domu ma te same serie i RIR, tygodnie 8, 12 i 16 to deload, objętość tygodniowa zgadza się z tabelami.',
  przeglad: "Tę część przejrzał przed wydaniem niezależny sprawdzający. Błędów krytycznych nie znalazł. Znalazł trzy ważne rzeczy i wszystkie poprawiłem przed wydaniem: wpis „Nie było” w dniu wolnym robił z niego dzień opuszczony, zdanie „nic nie przepada” nie było prawdą, a błąd w liczeniu kratek mógł zablokować ekran Dziś. Poprawiłem też cztery mniejsze, między innymi sposób na czwarty dzień wolny w tygodniu. Każda poprawka ma test, który najpierw nie przechodził. Osobno cofałem poprawki jedna po drugiej, żeby sprawdzić same testy: wyłapały 25 z 25 takich cofnięć. Sprawdzający puścił też losową symulację (96 tysięcy kroków w obu planach) bez ani jednego naruszenia reguł.",
  // Uzupełnia się po publikacji, wynikiem `tools/sprawdz-publikacje.mjs` i `tools/przejdz-strone.mjs`; puste zdanie nie trafia do pliku.
  strona: 'Strona projektu podaje wersję 2B.5: wszystkie 72 pliki aplikacji zgadzają się z wykazem, a przebieg pod prawdziwym adresem (pierwsze uruchomienie, praca bez sieci, sprawdzenie wersji, instrukcja instalacji) przeszedł 20 z 20 sprawdzeń.',
};
