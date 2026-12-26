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
import { readFileSync } from 'node:fs';

/** Prośba do autora planu o wersje domowe (26.12.2026). Właściciel kopiuje ją z tego pliku i wkleja w rozmowie z planem. */
const PROSBA = readFileSync(new URL('./prosba-wersje-domowe.md', import.meta.url), 'utf8').trim();

const STRONA = 'https://piotrplociennik12-sketch.github.io/si-ownia-aplikacja/';
const REPO = 'https://github.com/piotrplociennik12-sketch/si-ownia-aplikacja';
/** Adres tego pliku w Claude (prywatny artefakt właściciela). */
const TEN_PLIK = 'https://claude.ai/artifact/KLrMUQK3u4vfnPMZBuqcqw';
/** Poniedziałek tygodnia 1 planu 1–4 (decyzja z 17.12.2026; ta sama data jest domyślna w aplikacji). */
const START_TYGODNIA_1 = '2026-12-21';

export default function tresc({ plan, plan516, cwiczenia, wersja, e, obraz }) {
  const tab = (naglowki, wiersze, klasa = '') => `<div class="tab${klasa ? ' ' + klasa : ''}"><table><thead><tr>${naglowki.map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${wiersze.map((w) => `<tr>${w.map((k) => `<td>${k}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const zakres = (z) => (z[0] === z[1] ? String(z[0]) : z[0] + '–' + z[1]);
  /** Bloki zamiast szerokiej tabeli: [[tytuł (HTML), [[etykieta, treść (HTML)], …]], …]. Czytelne w szerokości telefonu. */
  const karty = (pozycje) => pozycje.map(([tytul, pary]) => `<div class="blok"><h4>${tytul}</h4><dl>${pary.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div>`).join('');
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
    ['Z15', 'Dzień po ciężkiej sesji zrobionej dzień wcześniej dostaje lekką wizytę albo dodatek z poprzedniego dnia. Możesz ją sam zamienić na dzień bez sesji albo na kolejną ciężką sesję („Inny plan na dziś”).', 'potwierdziłeś 23.12 i poprosiłeś o ręczną zmianę; ciężka sesja doszła 24.12'],
    ['Z16', 'Sesja zrobiona w domu ma w siatce stan „dom, walking pad”, a do kolejki liczy się jak sesja ciężka.', 'tak dotąd działał Dom D'],
    ['Z17', 'Zamiana wariantu działa na bieżącą wizytę; stały wariant ustawia przełącznik.', 'potwierdziłeś 23.12'],
    ['Z18', 'Rezerwa wersji skróconej: 2 dni w tygodniu liczonym od poniedziałku; wersja skrócona z reguły oceny porannej jej nie zużywa.', 'plan etapu 2 podaje samą liczbę'],
    ['Z19', 'Nieaktualne od 24.12: sesję rdzenia możesz wybrać każdego dnia, także dzień po poprzedniej (Z63–Z67). Wcześniej było to możliwe tylko wtedy, gdy ani wczoraj, ani dziś jej nie było.', 'Twoja decyzja z 24.12 zmienia regułę z planu'],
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
    ['Z38', 'Uzupełniany dzień może dostać jeden z czterech stanów: pełna wizyta, wersja skrócona, walking pad, wizyty nie było. Uzupełnić można dni sprzed aplikacji i dni bez zapisu, do 28 dni wstecz i nie dalej niż do tygodnia rozruchu. Wpis liczy się do siatki, passy, licznika tygodnia i tygodni ukończonych. Nie zmienia kolejki sesji, poziomu planu ani podpowiedzi ciężaru.', 'Twoja decyzja z 17 grudnia podaje trzy stany; „dom” dochodzi, bo siatka go rozróżnia'],
    ['Z39', 'Dowody postępu w karcie Regularność: przyrost ciężaru od pierwszej wizyty w czterech ćwiczeniach z Twojej decyzji (pokazany, gdy są co najmniej dwie wizyty z ciężarem w kilogramach i ciężar wzrósł), tygodnie ukończone i zaliczone dni od początku.', 'Twoja decyzja z 15 grudnia o celach w aplikacji'],
    ['Z40', 'Zmiana wariantu planu albo planu 5–16 w Ustawieniach działa od dnia zmiany. Wcześniejsze dni zostają w siatce takie, jakie były. Wyjątek: przesunięcie poniedziałku tygodnia 1 przenumerowuje tygodnie, więc tydzień, który stał się rozruchem, przestaje liczyć się do tygodni ukończonych.', 'ustalenie z przeglądu kodu: jedno dotknięcie w Ustawieniach nie może przepisać historii'],
    ['Z41', 'Ekran powrotu mówi „nie odbyła się” o każdym dniu z planu, którego aplikacja nie ma zapisanego. Jeśli trenowałeś bez telefonu, uzupełnij ten dzień, a zniknie z przerwy. Podczas dłuższej nieobecności ekran wraca codziennie, raz dziennie.', 'aplikacja wie tylko o tym, co zapisała albo co uzupełniłeś'],
    ['Z42', 'Dzień, w którym odpoczywasz zgodnie z regułą oceny porannej, może dostać znacznik powrotu, jeśli dzień wcześniej wizyta wypadła. „Ostatnia wizyta” na ekranie powrotu to zawsze dzień z wizytą, nie dzień odpoczynku.', 'odpoczynek potwierdzony w aplikacji jest powrotem do planu, ale nie jest wizytą'],
    ['Z43', 'Przycisk „Zaplanuj dzień wolny” jest w karcie Regularność, nie na ekranie Dziś. Arkusz pokazuje dziś i 13 kolejnych dni.', 'Twoje „jako formę przycisku”; odpuszczenie treningu nie powinno być o jedno dotknięcie od startu wizyty'],
    ['Z44', 'Limit 3 dni wolnych w tygodniu liczonym od poniedziałku. Zaznaczyć można tylko dziś i dni przyszłe, tylko dzień, na który plan przewiduje wizytę, i tylko dzień bez zapisu. Dzisiejszy dzień da się zaznaczyć o każdej porze, dopóki nie ma w nim wizyty.', 'propozycja, którą zaakceptowałeś; pora zaznaczania dzisiejszego dnia to mój wybór'],
    ['Z45', 'Dzień wolny ma w siatce własną kratkę ze znakiem pauzy, inną niż „wolne z planu”. Widać dzięki temu, ile dni wolnych sam wziąłeś.', 'zasada projektu: stan nie samym kolorem'],
    ['Z46', 'Wizyta zrobiona w dniu wolnym liczy się normalnie, a taki dzień nie zużywa limitu. Wizyta dopiero zaczęta miejsca nie zwalnia.', 'wizyta jest faktem, zaznaczenie zamiarem'],
    ['Z47', 'Dni wolne nie obniżają progu tygodnia ukończonego ani nie dają awansu poziomu planu. Arkusz mówi wprost, kiedy zaznaczone dni sprawiają, że tydzień nie będzie ukończony.', 'Twoja decyzja z 23 grudnia: próg tygodnia zostaje'],
    ['Z48', 'W dniu wolnym ekran powrotu się nie pojawia, a ekran Dziś pokazuje plan jak zwykle, z jednym zdaniem o dniu wolnym. To zdanie nie jest przyciskiem.', 'w dniu, który sam wyłączyłeś, aplikacja nie powinna namawiać do powrotu'],
    ['Z49', 'Kolejka sesji stoi w miejscu: ciężka sesja z dnia wolnego jest następna w kolejności, tak jak po dniu opuszczonym.', 'reguła planu o kolejności ciężkich sesji'],
    ['Z50', 'Dzień wolny, który minął, da się uzupełnić wizytą, ale nie pozycją „Nie było”: dzień wolny mówi to samo, a taki wpis robiłby z niego dzień opuszczony.', 'zaznaczenie nie może blokować prawdziwego zapisu; ustalenie z przeglądu kodu'],
    ['Z51', 'Limit liczy się osobno w każdym tygodniu, więc na przełomie dwóch tygodni da się zaznaczyć do sześciu dni z rzędu (3 + 3).', 'wynika z zasady „najwyżej 3 w tygodniu”'],
    ['Z52', 'Ramka z nowościami stoi w karcie Regularność, a nie na ekranie Dziś, żeby nie spychać głównego przycisku ani filmu pierwszego ćwiczenia.', 'film jednym dotknięciem to jedno z głównych założeń aplikacji'],
    ['Z53', 'Do arkusza „Poziom planu” prowadzą: data i tydzień na górze ekranu Dziś oraz wiersz w karcie Regularność. Na ekranie Dziś nie ma nowego baneru.', 'ekran Dziś ma zostać bez dodatków, które spychają film pierwszego ćwiczenia'],
    ['Z54', 'Wyjaśnienie poziomu dotyczy planu na tygodnie 1–4. Plan 5–16 ma bloki, nie poziomy, więc tam nagłówek zostaje zwykłym tekstem.', 'dokument planu 5–16'],
    ['Z55', 'Do awansu liczą się ciężkie sesje zrobione w całości i zapisane w aplikacji. Sesja przerwana i wpis wsteczny się nie liczą. To reguła sprzed tej wersji; teraz jest wypisana w arkuszu.', 'pytam o to w pierwszym pytaniu'],
    ['Z56', 'Zdanie po wizycie mówi „komplet ciężkich sesji to warunek awansu”, a nie obiecuje awansu. Awans zależy jeszcze od objawów po wysiłku, a aplikacja nie powinna zachęcać do ich pomijania.', 'ton: bez obietnic bez pokrycia; reguła bezpieczeństwa z planu'],
    ['Z57', 'Przywrócenie zastępuje wszystkie dane w telefonie zawartością pliku. Kopii i telefonu nie da się połączyć.', 'dwie różne historie wizyt nie mają jednoznacznego wyniku łączenia'],
    ['Z58', 'Arkusz liczy dokładnie te wpisy z telefonu, których w kopii nie ma albo które się od niej różnią, wymienia też zmienione ustawienia (dni wolne, plan, zdanie celu) i wymaga osobnej zgody, zanim to zniknie.', 'najgroźniejsza pomyłka to wczytanie starego pliku; ustawienia doszły po przeglądzie kodu'],
    ['Z59', 'Zdjęcia maszyn wracają, gdy kopia je zawiera. Gdy nie zawiera, zdjęcia w telefonie zostają, a karta maszyny bez zdjęcia nie udaje, że je ma.', 'pusta ramka zamiast zdjęcia wprowadzałaby w błąd'],
    ['Z60', 'Po przywróceniu aplikacja wczytuje się od nowa, a „Ostatnia kopia” pokazuje datę wczytanego pliku.', 'każdy ekran liczy się wtedy z tego, co naprawdę jest w telefonie'],
    ['Z61', 'Przywracanie jest wyłączone w trakcie wizyty i w podglądzie w aplikacji Claude.', 'wizyta w toku zapisuje serie'],
    ['Z62', 'Przypomnienie o kopii stoi tylko na ekranie po wizycie i pojawia się po 7 dniach bez kopii.', 'po wizycie telefon jest w ręku; ekran Dziś zostaje czysty'],
    ['Z63', 'Ciężka sesja jest na liście „Co robisz” każdego dnia, w którym plan z kalendarza sam nie jest pełną ciężką sesją: w dniu lekkim, w dniu z walking padem, w dniu wolnym z planu, dzień po ciężkiej sesji i w zaplanowanym dniu wolnym.', 'Twoje „niezależnie od dnia”'],
    ['Z64', 'Jest to zawsze następna sesja z kolejki (teraz A albo B, w planie 5–16 A, B albo C), z seriami i zapasem powtórzeń bieżącego poziomu. W domu: Dom D, a w planie 5–16 warianty domowe. Kolejka idzie po niej dalej jak po każdej sesji.', 'kolejka jest w planie jedynym źródłem następnej sesji'],
    ['Z65', 'Ocena poranna nie zmienia sesji, którą wybrałeś sam, także wtedy, gdy zaznaczysz objawy po wysiłku. Zapis wizyty pamięta, że sesja była z wyboru i co tego dnia wynikało z oceny, żeby dało się później sprawdzić, jak takie dni się kończyły.', 'Twoje „to ma być normalny, standardowy dzień ciężki”'],
    ['Z66', 'W dniu ciężkim, w którym ocena poranna zmniejsza albo skraca plan z kalendarza, na liście jest ta sama sesja z dopiskiem „w całości”.', 'Twoje „nie chcę widzieć kolejnej okrojonej wersji”'],
    ['Z67', 'Dzień po ciężkiej sesji zrobionej dzień przed terminem aplikacja domyślnie pokazuje to, co kalendarz miał poprzedniego dnia (wizytę lekką, walking pad albo dzień wolny). Ciężką możesz wtedy wybrać tak samo. Skutek uboczny: po sesji dołożonej w niedzielę poniedziałek jest domyślnie lekki.', 'sesja została przesunięta, nie dołożona; dwa ciężkie dni pod rząd są tylko z Twojego wyboru; tak już działał plan 5–16'],
    ['Z68', 'Sesja z wyboru liczy się do awansu poziomu i do tygodnia ukończonego jak każda ciężka sesja. Reguły awansu się nie zmieniły.', 'bez zmian w regułach, o które nie prosiłeś'],
    ['Z69', 'Arkusz „Poziom planu” rozróżnia sesje, które wypadają z kalendarza, i dni, w które ciężką sesję możesz jeszcze wybrać. „Kompletu już nie będzie” pojawia się dopiero, gdy do niedzieli zabraknie dni, licząc także dni zaplanowane jako wolne.', 'wcześniejsze zdanie byłoby teraz nieprawdą'],
    ['Z70', 'Zdanie w arkuszu dni wolnych o tym, że tydzień nie będzie ukończony, liczy każdy otwarty dzień jako możliwy dzień ciężkiej sesji.', 'to samo co Z69'],
    ['Z71', 'Bez zmian zostały: limit wersji skróconej (2 w tygodniu), pozycja „Dzień bez sesji” i jedna wizyta dziennie. W dniu ciężkim nie ma na liście wizyty lekkiej.', 'poza zakresem Twojego zgłoszenia; napisz, jeśli ma dojść'],
    ['Z72', 'Dzień zaplanowany jako wolny nie zamyka kompletu tygodnia ostatecznie. Gdy komplet jest możliwy tylko z treningiem w takim dniu, arkusz „Poziom planu” mówi to wprost i wymienia zaplanowane dni wolne.', 'wizyta w dniu wolnym liczy się normalnie; poprawka po przeglądzie kodu'],
    ['Z73', 'Check-in należy do tygodnia od poniedziałku do niedzieli. Zmiana daty startu planu nie przestawia zapisanych check-inów.', 'check-in opisuje tydzień kalendarzowy'],
    ['Z74', 'Check-in jest „do zrobienia” w niedzielę, a potem jeszcze od poniedziałku do środy za miniony tydzień. Tydzień rozruchu i tygodnie sprzed instalacji aplikacji nie przypominają.', 'plan podaje niedzielę; trzy dni zapasu na poranny pomiar to mój wybór'],
    ['Z75', 'O check-inie przypominają: kropka przy karcie „Postęp”, ramka na górze tej karty, linia po zakończonej wizycie i odnośnik obok „Gotowe” przy porannej ocenie. Ekran Dziś w zwykłym stanie się nie zmienia.', 'ekran Dziś ma zostać bez dodatków, które spychają główny przycisk'],
    ['Z76', 'Pola: talia (40–200 cm), ramię (15–70 cm), klatka (50–200 cm), z dokładnością do jednego miejsca po przecinku, przełącznik zdjęć i uwagi do 500 znaków. Wszystkie nieobowiązkowe; pusty check-in też się zapisuje.', 'lepszy check-in niepełny niż żaden; zakresy mają tylko wyłapać pomyłkę'],
    ['Z77', 'Ramię i klatka wypadają, gdy nie było ich nigdy albo od ostatniego pomiaru minęły co najmniej 4 tygodnie. Talia w planie podstawowym co 2 tygodnie. Pola da się wypełnić także wcześniej.', 'Twoja decyzja z 15 grudnia i dokumenty planu'],
    ['Z78', 'Liczby tygodnia (średnia masy, zaliczone dni, ciężkie sesje, najwyższa ocena, dni z objawami) liczą się przy każdym otwarciu z tego, co jest w telefonie. Wynik spięć brzucha pochodzi ze sprzętu z ciężkiej sesji (u Ciebie maszyna); gdy w danym tygodniu jej nie było, z wyciągu.', 'Twoje założenie z 15 grudnia: masa przy ocenie porannej, resztę liczy check-in'],
    ['Z79', 'Z listy da się otworzyć każdy tydzień planu od instalacji aplikacji (do 16 wstecz) i każdy tydzień z zapisanym check-inem: do zrobienia, do zmiany, do usunięcia. Bieżący tydzień także przed niedzielą; arkusz mówi wtedy, że tydzień jeszcze trwa.', 'pomyłkę ma się dać poprawić; bez okrojonych wersji'],
    ['Z80', 'Gdy telefon nie pozwoli aplikacji użyć schowka, tekst check-inu albo przeglądu otwiera się w arkuszu do zaznaczenia ręcznie.', 'schowek bywa niedostępny; na Twoim iPhonie tego nie sprawdziłem'],
    ['Z81', 'Po zapisaniu check-inu ramka przypomina o kopii danych, jeśli nie było jej od 7 dni.', 'plan etapu 2: przypomnienie o kopii przy check-inie'],
    ['Z82', 'Jeden przełącznik zakresu dla wszystkich wykresów: 4 tygodnie, 12 tygodni, całość. Domyślnie 12. Pojawia się razem z pierwszymi danymi.', 'jeden zakres zamiast osobnego przy każdym wykresie'],
    ['Z83', 'Wykres ćwiczenia to dwa pola o wspólnej osi czasu: ciężar (albo numer otworu) i powtórzenia średnio na serię, z pasmem obecnego zakresu z planu. Wykres idzie po sprzęcie z ciężkiej sesji; ćwiczenie, którego w ciężkich sesjach nie ma, po sprzęcie z największą liczbą wizyt. Wizyty zapisane w innej jednostce niż ostatnia są pominięte i policzone w podpisie. RIR jest przy wyniku i w tabeli.', 'ciężar i powtórzenia na jednej osi wprowadzałyby w błąd; postęp niesie ciężka sesja'],
    ['Z84', 'Wykres pojawia się od dwóch punktów; wcześniej stoi liczba i zdanie, kiedy wykres będzie. Każdy wykres ma tabelę z liczbami. Odczyt nad wykresem pokazuje ostatni punkt albo punkt wybrany dotknięciem.', 'liczby nie mogą zależeć od trafienia palcem w punkt'],
    ['Z85', 'Oś masy i obwodów ma co najmniej 4 kg albo 4 cm rozpiętości, więc zmiana o pół kilograma nie wygląda jak przepaść.', 'mój wybór; mała zmiana nie powinna wypełniać całej wysokości wykresu'],
    ['Z86', 'Dzień z objawami po wysiłku ma na wykresie oceny romb w osobnym pasie pod wykresem i legendę. Linie bazy i progów mają podpisy.', 'romb przy zerze wyglądałby jak ocena 0; stan nie samym kolorem'],
    ['Z87', '„Serie na partię” pokazuje bieżący albo poprzedni tydzień na tle planu tygodnia: ciężkie sesje po kolei z kolejki i wizyty lekkie z kalendarza (w planie podstawowym także wtorkowa sesja w domu od trzeciego poziomu), bez pozycji opcjonalnych. Ciężka sesja dołożona z własnego wyboru nie podnosi planu, więc zrobionych serii może być więcej niż planowych.', 'specyfikacja: słupki względem planu'],
    ['Z88', 'Dodatek ode mnie, ponad plan tej części: każde ćwiczenie ma wykres historii. Dotknij wiersza na liście „Ostatni wynik w każdym ćwiczeniu”.', 'uznałem, że wykres tylko dla czterech ćwiczeń byłby wersją okrojoną; jeśli wolisz bez tego, napisz'],
    ['Z89', 'Przegląd kończy się na ostatnim zakończonym tygodniu, a w niedzielę na bieżącym. Nie sięga przed tydzień 1 ani przed instalację aplikacji; gdy okres jest krótszy, arkusz to mówi. Po starcie planu 5–16 przegląd zostaje i pokazuje ostatnie tygodnie planu 1–4.', 'przegląd robi się razem z check-inem'],
    ['Z90', 'Aplikacja sama sprawdza tylko dwie reguły przeglądu: objawy po wysiłku co najmniej raz i za mało zaliczonych dni (w planie podstawowym: ciężkich sesji) przez dwa tygodnie z rzędu. Pisze „nierozstrzygnięte”, gdy liczby nie pozwalają tego uczciwie ocenić: rozstrzyga dzisiejszy dzień, w okresie zmienił się wariant planu albo tydzień ma dni sprzed instalacji aplikacji. Reguły o masie, talii i o tym, czy ciężary rosną, oceniasz sam.', 'dokument planu: aplikacja pokazuje reguły i dane do decyzji; pierwsze pytanie w tym pliku'],
    ['Z91', 'Przy regule o objawach stoi zdanie o tym, co aplikacja robi po objawach sama: wizyty lekkie skrócone przez 4 dni i powtórka poziomu.', 'reguła z dokumentu mówi „przez tydzień”; to dwie różne rzeczy i nie wolno ich pomylić'],
    ['Z92', 'Reguła o spadającej masie ma w aplikacji brzmienie krótsze o jedno słowo niż w Twoim dokumencie: „Masa spada”. Jeśli wolisz dokładne brzmienie z dokumentu, napisz.', 'kod aplikacji i ten opis leżą w publicznym miejscu, a pominięte słowo mówi o Twojej historii'],
    ['Z93', 'Reguły przeglądu po 2 i 4 tygodniach dotyczą tylko planu na tygodnie 1–4. Wykresy opisane w planie 5–16 (ciężar osobno dla domu i siłowni, porównanie końca bloków) czekają na jego start.', 'dokument planu 5–16 nie ma reguł takiego przeglądu'],
    ['Z94', 'Arkusz nie mówi, jak mierzyć ramię i klatkę; podpowiada tylko, żeby mierzyć zawsze tak samo.', 'dokumenty planu tego nie opisują; pytam o to w dziale „Informacje od Ciebie”'],
    ['Z95', 'Liczby tygodnia mówią, gdy nie są ostateczne. W niedzielę przed zapisaną wizytą arkusz pisze „Dzisiejszy dzień jest jeszcze otwarty”, a tekst do skopiowania ma dopisek „przed dzisiejszą wizytą”. Przegląd dopisuje wtedy przy bieżącym tygodniu „dzisiejszy dzień jeszcze otwarty”.', 'trenujesz wieczorem, a check-in bywa robiony rano; poprawka po przeglądzie kodu'],
    ['Z96', 'Check-in i przegląd nie liczą dni sprzed instalacji aplikacji, których nie uzupełniłeś, i mówią, od którego dnia liczą. Karta Regularność trzyma je w swoim liczniku, bo tam da się je uzupełnić; po uzupełnieniu liczby są wszędzie takie same.', 'aplikacja nie wie, co działo się przed instalacją; poprawka po przeglądzie kodu'],
    ['Z97', 'Ciężka sesja liczy się w check-inie i w przeglądzie, gdy zrobiłeś ją co najmniej w połowie albo dopisałeś wstecznie jako pełną wizytę w dniu ciężkim. To ta sama miara co „tydzień ukończony” w karcie Regularność. Awans poziomu liczy się osobno i ostrzej.', 'check-in mówi o obecności, nie o awansie; poprawka po przeglądzie kodu'],
    ['Z98', 'Numer tygodnia w check-inie jest taki sam jak na ekranie Dziś. W planie 5–16 ciężkie sesje nazywają się w nim sesjami rdzenia.', 'jedna rzecz ma jedną nazwę'],
    ['Z99', 'Arkusz check-inu ma dwa przyciski: „Zapisz check-in” i „Zapisz i skopiuj do rozmowy”.', 'check-in zrobiony po czasie też ma się dać od razu wkleić w rozmowę; poprawka po przeglądzie kodu'],
    ['Z100', 'Niezapisany wpis w arkuszu check-inu wraca przy następnym otwarciu, także po ponownym uruchomieniu aplikacji. Arkusz mówi, że wpisy wróciły, i ma przycisk „Odrzuć”. Taki szkic jest jeden i nie trafia do kopii danych.', 'arkusz zamyka dotknięcie tła, a telefon potrafi przeładować aplikację po powrocie z galerii zdjęć'],
    ['Z101', 'Wykres ramienia i klatki nie zależy od przełącznika zakresu: zawsze idzie od pierwszego pomiaru.', 'pomiar jest co 4 tygodnie, więc w czterech tygodniach zmieściłby się jeden punkt'],
    ['Z102', 'Gdyby reguły check-inu miały błąd, przypomnienie po prostu się nie pokaże, a reszta aplikacji działa dalej. Opis błędu trafia do Ustawień.', 'dolny pasek jest na każdym ekranie, także na ekranie Dziś; poprawka po przeglądzie kodu'],
    ['Z103', 'Przełącznik „Gdzie trenujesz” jest w Ustawieniach, nie na ekranie Dziś. Zmiana działa od dziś; wcześniejsze dni zostają w siatce tak, jak były.', 'ekran Dziś ma zostać bez dodatkowych decyzji'],
    ['Z104', 'Wybór miejsca w „Inny plan na dziś” dotyczy tylko jednego dnia. Następnego dnia wraca miejsce z Ustawień.', 'arkusz mówi to od początku'],
    ['Z105', 'W domu godzina z Ustawień jest godziną startu treningu (domyślnie 21:50, czyli dawna godzina wyjścia). Dojście nie jest doliczane.', 'Twoje „pasuje” z 26.12; godzinę zmienisz w Ustawieniach'],
    ['Z106', 'Lista rzeczy przed startem w domu: woda, słuchawki, ręcznik, sprzęt. Bez torby.', 'dopuściłeś kilka minut przygotowania sprzętu'],
    ['Z107', 'Kratkę wizyty (pełna, niepełna, skrócona) dostaje każda sesja z ćwiczeniami zrobiona w domu, także ta zapisana przed tą zmianą. Własną kratkę mają sam walking pad i lekki zamiennik „walking pad i dead bug”.', 'Twoja decyzja z 26.12'],
    ['Z108', 'W uzupełnianiu dni czwarty przycisk nazywa się „Walking pad” i nie liczy się jak ciężka sesja. Trening w domu zrobiony bez telefonu wpisujesz jako „Pełna” albo „Skrócona”.', 'wynika z Z107'],
    ['Z109', '„Serie na partię” w karcie Postęp liczą plan tygodnia z miejscem, które obowiązywało danego dnia.', 'plan ma odpowiadać temu, co aplikacja wtedy proponowała'],
    ['Z110', 'Karta z godziną startu i końca jest w domu przy każdej sesji, także przy samym walking padzie.', 'przewidywana godzina końca była jedną z barier w specyfikacji'],
    ['Z111', 'Do czasu dokumentu od autora planu ciężki dzień w domu to nadal „Dom D”, a lekki „walking pad i dead bug”.', 'planu nie zmieniam na własną rękę'],
    ['Z112', 'Starsze wpisy „W domu” z uzupełniania dni zostają bez zmian: mają kratkę walking padu, a w dniu ciężkim nadal liczą się do ciężkich sesji tygodnia.', 'nie wiem, czy to był trening, czy walking pad, więc niczego nie odbieram; poprawisz je jednym dotknięciem „Pełna”'],
    ['Z113', 'Opisy wariantów planu w Ustawieniach nie mówią o siłowni, gdy wybrany jest dom.', 'napis „siłownia 7 dni” przeczyłby wyborowi'],
    ['Z114', 'Kopia danych zrobiona przed tą wersją nie pamięta miejsca treningu. Po jej przywróceniu aplikacja układa dni na siłowni, dopóki znów nie wybierzesz „Dom”; arkusz przywracania mówi o tej różnicy.', 'tak czytane są wszystkie starsze zapisy'],
    ['Z115', 'Check-in i przegląd dopisują przy ciężkich sesjach, ile z nich było w domu, na przykład „ciężkie sesje: 3 z 3 (w domu: 2)”. Sesja dopisana w uzupełnianiu dni nie ma miejsca i do dopisku się nie liczy.', 'tekst check-inu wklejasz autorowi planu; bez dopisku wyglądałoby to na sesje z siłowni (uwaga z przeglądu kodu)'],
    ['Z116', 'Karta dnia ma przy lekkim dniu w domu krótki opis („W domu zamiast wizyty L1, ok. 30 min”). Pełny opis zostaje w arkuszu „Plan na dziś”.', 'dłuższe zdanie spychało film pierwszego ćwiczenia pod dolny pasek'],
    ['Z117', 'Pozycja „Sprzęt” na liście rzeczy jest tylko przy sesji z ćwiczeniami. Sam walking pad ma wodę, słuchawki i ręcznik.', 'walking padu się nie rozkłada'],
    ['Z118', 'W sesji prowadzonej w domu przycisk zamiany nazywa się „Zamień”, a arkusz „Zamień ćwiczenie”. Na siłowni zostaje „Zajęta?” i „Maszyna zajęta”.', 'w domu nie ma zajętych maszyn (uwaga z przeglądu kodu)'],
    ['Z119', 'Ekran powrotu po przerwie nazywa opuszczony dzień tak, jak aplikacja go wtedy proponowała (w domu „Dom D” i „walking pad i dead bug”), a godzinę startu liczy w domu bez dojścia.', 'poprawka po przeglądzie kodu'],
    ['Z120', 'Zdania o dniu wolnym mówią „trening zrobiony dziś liczy się normalnie” zamiast „jeśli pójdziesz”.', 'w domu nigdzie się nie idzie'],
  ];

  return {
    tytulStrony: 'Siłownia: pod ręką',
    opisDoWyszukiwania: 'Plik zbiorczy właściciela aplikacji treningowej Siłownia. W jednym miejscu są: stan projektu, decyzje do podjęcia z odpowiedzią do skopiowania, kroki do wykonania, adresy i dostępy. Jedna kolumna tekstu z kartami decyzji, zrzutami ekranu i przyciskami wyboru, w kolorach aplikacji.',
    nadtytul: 'Siłownia',
    tytul: 'Pod ręką',
    wydanie: '26.12.2026',
    stanNa: 'Dwunaste wydanie, z 26 grudnia 2026. Aplikacja w wersji ' + wersja.wersja + '.',
    skrot: [
      '<b>Aplikacja ma przełącznik „Gdzie trenujesz”.</b> Po wybraniu „Dom” każdy dzień od razu ma wersję domową z Twojego planu i nie trzeba wybierać miejsca co dzień. Pojedynczy dzień na siłowni ustawisz w „Inny plan na dziś”.',
      '<b>W domu ekran Dziś pokazuje godzinę startu i końca</b> zamiast wyjścia i dojścia, a lista rzeczy to woda, słuchawki, ręcznik i sprzęt. Sesja z ćwiczeniami zrobiona w domu ma w siatce taką samą kratkę jak wizyta na siłowni; walking pad ma własną.',
      '<b>Ciężki dzień w domu to na razie nadal „Dom D”</b> (8 ćwiczeń, ok. 30 minut), bo tak mówią obecne dokumenty planu. Pełne domowe wersje sesji A, B, L1 i L2 wejdą, gdy autor planu odpowie na prośbę. Jest w tym pliku, gotowa do skopiowania.',
      '<b>Na telefonie:</b> włącz nową wersję, w Ustawieniach wybierz „Dom”, prośbę wklej w rozmowie z planem i wgraj mi odpowiedź. W niedzielę 27 grudnia czeka pierwszy check-in tygodnia.',
      '<b>W dziale „Trening w domu”</b> są też odpowiedzi na Twoje dwa pytania: o serie do upadku (ze źródłami) i o zakupy. Pięć starszych pytań i dwie informacje z telefonu nadal czekają; żadne nie blokuje treningu.',
    ],

    odpowiedz: {
      wstep: 'Zaznacz odpowiedzi i dotknij „Kopiuj odpowiedź” (jest też w pasku na dole ekranu), a potem wklej tekst w rozmowie. Przycisk „Zaznacz rekomendacje” zaznacza to, co sam bym wybrał. Możesz też odpowiedzieć własnymi słowami.',
      grupy: [
        { tytul: 'Pięć pytań', wstep: 'Żadne nie jest nowe: wszystkie czekają od poprzednich wydań. Trening w domu nie dołożył pytań; moje wybory z tej zmiany są w dziale „Moje wybory” (Z103–Z120).', pozycje: [
          { id: 'przeglad-talia', rodzaj: 'decyzja', tytul: 'Reguła o talii w przeglądzie po 2 i 4 tygodniach', skrot: 'reguła o talii w przeglądzie',
            opis: '<p>Twój plan ma regułę: „Talia rośnie szybciej niż 1 cm w miesiąc: korekta jedzenia przed zwiększaniem objętości”. W przeglądzie aplikacja pokazuje tę regułę, a obok pierwszy i ostatni pomiar talii z okresu, ale sama nie pisze przy niej „dotyczy”. Sama sprawdza tylko dwie reguły, w których nie ma czego interpretować: objawy po wysiłku co najmniej raz oraz za mało zaliczonych dni przez dwa tygodnie z rzędu.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Zostaw do mojej oceny', opis: 'Przegląd pokazuje pomiary talii obok reguły, a wniosek wyciągasz sam albo w rozmowie.' },
              { k: 'B', nazwa: 'Niech aplikacja liczy tempo', opis: 'Przy regule pojawi się „dotyczy”, gdy między pierwszym a ostatnim pomiarem, odległymi o co najmniej trzy tygodnie, talia rośnie szybciej niż 1 cm na miesiąc.' },
            ],
            dlaczego: 'Dwa powody. Pierwszy: 15 grudnia ustaliliśmy, że masa i obwody są w aplikacji tylko wykresami, a celem jest regularność i ciężary. Drugi: sam pomiar. Według przeglądu literatury z PubMed (<a href="https://doi.org/10.1017/S1368980012002741">Verweij i in., 2013, Public Health Nutrition</a>) błąd pomiaru obwodu talii w badaniach wynosił od 0,7 do 15 cm, a autorzy piszą, że u pojedynczej osoby trudno odróżnić istotną zmianę od błędu pomiaru; zalecają jednolity sposób mierzenia i pomiary powtarzane. To przegląd badań o bardzo różnych wynikach, ale nawet dolna granica jest bliska progowi z reguły. Automatyczne „dotyczy” po trzech tygodniach często byłoby więc samym błędem pomiaru. Opcja B ma sens, jeśli mimo to wolisz, żeby przegląd sam podsuwał ten wniosek.',
            bezOdpowiedzi: 'Zostaje do Twojej oceny: przegląd pokazuje pomiary talii bez werdyktu.' },
          { id: 'wpis-wsteczny-a-awans', rodzaj: 'decyzja', tytul: 'Trening bez telefonu a awans poziomu planu', skrot: 'trening bez telefonu a awans',
            opis: '<p>Poziom planu rośnie po tygodniu, w którym aplikacja ma zapisany komplet ciężkich sesji, każdą zrobioną w całości. Jeśli jedną z nich zrobisz bez telefonu i potem dopiszesz ją przez „Uzupełnij wcześniejsze dni”, kratka w siatce się zapali, ale do awansu ta sesja się nie liczy. Tak było od początku; teraz arkusz „Poziom planu” mówi to wprost.</p><p>Skutek: tydzień, w którym jedną ciężką sesję zrobiłeś bez telefonu, powtarza poziom, czyli następny tydzień ma tyle samo serii co ten.</p>',
            opcje: [
              { k: 'A', rekomendacja: true, nazwa: 'Zostaw jak jest', opis: 'Do awansu liczą się tylko ciężkie sesje poprowadzone w aplikacji, seria po serii.' },
              { k: 'B', nazwa: 'Wpis wsteczny też się liczy', opis: 'Pełna wizyta (albo wizyta w domu) dopisana wstecznie w dniu ciężkiej sesji liczy się do awansu tak jak sesja z aplikacji.' },
            ],
            dlaczego: 'Wyższy poziom to więcej serii, a plan podnosi go ostrożnie. Wpis wsteczny to jedno dotknięcie: aplikacja nie wie z niego, którą sesję zrobiłeś ani ile serii. Wolę, żeby awans opierał się na tym, co zostało zapisane w trakcie wizyty. Koszt jest mały: jeden powtórzony tydzień. Opcja B ma sens, jeśli często trenujesz bez telefonu.',
            bezOdpowiedzi: 'Zostaje jak jest: wpis wsteczny zapala kratkę, ale nie liczy się do awansu.' },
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
          { id: 'pomiar-ramienia-i-klatki', rodzaj: 'tekst', wielowierszowe: true, opcjonalne: true, tytul: 'Jak mierzysz ramię i klatkę', skrot: 'sposób pomiaru ramienia i klatki', podpowiedz: 'np. ramię: prawe, napięte, w najszerszym miejscu; klatka: na wysokości sutków, na wydechu',
            opis: '<p>Plan mówi, jak mierzyć talię (na wysokości pępka, na wydechu, rano), ale o ramieniu i klatce mówi tylko „co 4 tygodnie”. Arkusz check-inu podpowiada więc jedynie: „mierz zawsze w tym samym miejscu i o tej samej porze dnia”.</p>',
            jak: 'Jeśli masz swój sposób, wpisz go tutaj. Wstawię go jako podpowiedź pod polami, tak jak przy talii.',
            poCo: 'Wykres ma sens tylko wtedy, gdy każdy pomiar jest zrobiony tak samo. Sam sposobu nie wymyślam, bo dokumenty planu go nie podają.' },
          { id: 'uwagi', rodzaj: 'tekst', wielowierszowe: true, opcjonalne: true, tytul: 'Poprawki własnymi słowami', skrot: 'poprawki', podpowiedz: 'Co zmienić w aplikacji albo w liście moich wyborów',
            opis: '<p>Pole nieobowiązkowe. Wszystko, czego nie ma w pytaniach wyżej: inna kolejność, inne nazwy, błąd w liczbach, numer z działu „Moje wybory”.</p>' },
        ] },
        { tytul: 'Raport z telefonu, opcjonalny', zwinieta: true, licznik: '<span data-ile-spr>0 z 33</span>',
          wstep: 'Raport nie blokuje dalszej pracy. Najbardziej przydadzą mi się trzy pierwsze punkty, bo są nowe, i dziesięć kolejnych z poprzednich wydań. Zaznacz tylko to, co sprawdziłeś.',
          przyciski: '<div class="rzad"><button class="btn maly" type="button" data-wszystko-dziala>Zaznacz „działa” w pozostałych</button></div>',
          pozycje: [
            ['odbior-gdzie-trenujesz', 'Przełącznik „Gdzie trenujesz”', 'Ustawienia, na górze działu „Plan”. Po dotknięciu „Dom” pole „Wyjście z domu” zmienia nazwę na „Start treningu”, a ekran Dziś od razu pokazuje wersję domową.'],
            ['odbior-dzis-w-domu', 'Ekran Dziś w domu', 'Wieczorem karta ma odliczanie „do startu”, godzinę startu i końca oraz cztery pozycje: Woda, Słuchawki, Ręcznik, Sprzęt. Przycisk „Zaczynam” widać bez przewijania.'],
            ['odbior-kratka-sesja-w-domu', 'Kratka sesji w domu', 'Po sesji z ćwiczeniami w domu kratka dnia w karcie Regularność jest taka jak po wizycie na siłowni (pełna albo niepełna). Sam walking pad ma osobną kratkę „walking pad”.'],
            ['odbior-checkin', 'Arkusz check-inu', 'Karta „Postęp”, „Zrób check-in” (w niedzielę) albo wiersz tygodnia na liście „Check-iny”. Pole talii otwiera klawiaturę z cyframi i przecinkiem, klawiatura nie zasłania pola, w którym piszesz, a po przypadkowym zamknięciu arkusza wpisy wracają przy ponownym otwarciu.'],
            ['odbior-kopiowanie', 'Zapis i kopiowanie do rozmowy', '„Zapisz i skopiuj do rozmowy” zamyka arkusz i pokazuje „Check-in zapisany i skopiowany”, a tekst da się wkleić w rozmowie. Jeśli zamiast tego otwiera się arkusz z tekstem do zaznaczenia, napisz mi o tym.'],
            ['odbior-wykresy', 'Wykresy w karcie Postęp', 'Linie i punkty są ostre, podpisy osi się nie nakładają. Dotknięcie wykresu zmienia liczby nad nim, a przesuwanie palcem w górę i w dół nadal przewija ekran.'],
            ['odbior-ciezka', 'Ciężka sesja z arkusza', '„Inny plan na dziś” ma na liście „Co robisz” pozycję z ciężką sesją, na przykład „Sesja A”. Po jej wyborze i „Gotowe” karta ma tytuł tej sesji i pełną listę ćwiczeń, a „Zaczynam wizytę” prowadzi przez nią jak zwykle. Arkusz mieści się na ekranie razem z przyciskiem „Gotowe”.'],
            ['odbior-poziom', 'Poziom planu', 'Dotknięcie daty i tygodnia na górze ekranu Dziś otwiera arkusz „Poziom planu”. Ekran Dziś wygląda poza tym jak wcześniej: przycisk „Zaczynam wizytę” i film pierwszego ćwiczenia są tam, gdzie były.'],
            ['odbior-przywracanie', 'Przywracanie kopii na próbę', 'Ustawienia, „Przywróć dane z kopii”: otwiera się wybór pliku, po wybraniu świeżej kopii arkusz pisze „Wszystko, co jest teraz w telefonie, jest też w tej kopii”, a po „Zastąp dane w telefonie” aplikacja wczytuje się od nowa z tymi samymi danymi.'],
            ['odbior-regularnosc-siatka', 'Karta Regularność', 'Widać dwa kafle (tydzień i passa), pasek bieżącego tygodnia i siatkę z 13 wierszami. Bieżący tydzień ma znacznik z prawej strony.'],
            ['odbior-uzupelnianie-dni', 'Uzupełnianie wcześniejszych dni', 'Przycisk „Uzupełnij wcześniejsze dni” otwiera arkusz. Cztery przyciski mieszczą się w jednym wierszu, a kratka w siatce zmienia się zaraz po wyborze.'],
            ['odbior-dni-wolne', 'Planowanie dni wolnych', 'Przycisk „Zaplanuj dzień wolny” otwiera arkusz z przełącznikami. Zaznaczony dzień dostaje w siatce kratkę ze znakiem pauzy, a licznik przy tygodniu rośnie.'],
            ['odbior-ekran-powrotu', 'Ekran powrotu, jeśli go zobaczysz', 'Pojawia się po dwóch opuszczonych dniach z rzędu. Tekst mieści się na ekranie bez przewijania, a przycisk prowadzi dalej.'],
            ['odbior-inny-plan', '„Inny plan na dziś”', 'Odnośnik pod głównym przyciskiem otwiera arkusz. Po wyborze innego miejsca niż zwykle (przy ustawieniu „Dom” będzie to „Siłownia”) karta zmienia tytuł, a „Jak w planie” wraca do planu.'],
            ['odbior-arkusz-planu', 'Arkusz mieści się na ekranie', 'Przycisk „Gotowe” jest widoczny bez przewijania, a napisy nie wychodzą poza ekran.'],
            ['odbior-ustawienia-516', 'Ustawienia planu 5–16', 'Pole daty otwiera systemowy wybór daty, a po wyborze trybu ramka mówi, kiedy plan zacznie działać.'],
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
      wstep: 'Trzy pierwsze kroki dotyczą tego wydania: aktualizacja, przełącznik „Dom” i prośba do autora planu. Czwarty to niedzielny check-in. Pozostałe czekają od poprzednich wydań. Żaden nie blokuje dzisiejszego treningu.',
      pozycje: [
        { tytul: 'Włącz nową wersję aplikacji', kiedy: 'Przy najbliższym otwarciu aplikacji z włączoną siecią.',
          kroki: ['Otwórz aplikację z ikony.', 'Gdy na ekranie Dziś pojawi się pasek „Jest nowa wersja aplikacji”, dotknij go. Aplikacja uruchomi się ponownie, a dane zostają.', 'Jeśli paska nie ma: ikona ustawień w prawym górnym rogu, dział „Aplikacja”, przycisk „Sprawdź”.', 'W wierszu „Wersja” ma być ' + wersja.wersja + '.'],
          poCo: 'Ta wersja dokłada przełącznik „Gdzie trenujesz”, godzinę startu i końca na ekranie Dziś w domu oraz nową kratkę sesji zrobionej w domu. Zapisane wizyty i ustawienia zostają bez zmian. Jeśli w ostatnich dniach aplikacja nie zapisała dwóch wizyt z rzędu, po aktualizacji zobaczysz najpierw ekran powrotu: dotknij przycisku i przejdź dalej.' },
        { tytul: 'Przełącz aplikację na trening w domu', kiedy: 'Raz, po włączeniu nowej wersji.',
          kroki: ['Na ekranie Dziś dotknij ikony ustawień w prawym górnym rogu.', 'Na górze działu „Plan” jest „Gdzie trenujesz”. Dotknij „Dom”.', 'Pole „Wyjście z domu” zmienia nazwę na „Start treningu”. Jeśli w domu zaczynasz o innej porze niż dotąd wychodziłeś, ustaw ją tutaj.', 'Wróć na ekran Dziś krzyżykiem. Karta dnia ma teraz wersję domową oraz godzinę startu i końca.', 'Dzień na siłowni: „Inny plan na dziś”, w części „Gdzie” dotknij „Siłownia”. Ten wybór dotyczy tylko jednego dnia.'],
          poCo: 'Bez tego przełącznika miejsce trzeba było wybierać każdego dnia od nowa. Zmiana działa od dziś: wcześniejsze dni zostają w siatce bez zmian. Powrót na siłownię to ten sam przełącznik.' },
        { tytul: 'Wklej prośbę w rozmowie z planem i wgraj mi odpowiedź', kiedy: 'Kiedy chcesz. Od tej odpowiedzi zależy, kiedy ciężki dzień w domu przestanie być skróconą sesją „Dom D”.',
          kroki: ['W dziale „Trening w domu” tego pliku dotknij „Kopiuj prośbę”. Ten sam tekst dostałeś ode mnie jako plik w naszej rozmowie.', 'Otwórz w Claude projekt „Trening, glow-up i zdrowie”, rozmowę „wywiad treningowy i plan”, i wklej tekst jako wiadomość.', 'Odpowiedź ma być jednym plikiem o nazwie PLAN_wersje_domowe.md. Jeśli przyjdzie w kilku częściach, poproś o złożenie w jeden plik.', 'Wgraj ten plik w naszej rozmowie, tak jak poprzednie plany.'],
          poCo: 'Planu nie zmieniam na własną rękę. Z tego dokumentu aplikacja wczyta domowe wersje sesji A, B, L1 i L2, decyzję o seriach do upadku dla każdego ćwiczenia i ocenę zakupów. Narzędzie, którym mógłbym sam napisać do tamtej rozmowy, odmawia, dopóki nasza rozmowa ma włączony link udostępniania, dlatego proszę o wklejenie.' },
        { tytul: 'Zrób pierwszy check-in w niedzielę 27 grudnia', kiedy: 'W niedzielę rano, po pomiarach. Jeśli nie zdążysz, aplikacja czeka z nim do środy, a potem check-in da się zrobić z listy tygodni.',
          kroki: ['Do soboty: rano, przy ocenie porannej, wpisz masę w polu „Masa rano w kg”. Z tych pomiarów aplikacja policzy średnią tygodnia. Dwa lub trzy pomiary wystarczą na początek.', 'W niedzielę rano zmierz talię: na wysokości pępka, na wydechu. W pierwszym check-inie także ramię i klatkę; potem aplikacja przypomni o nich co cztery tygodnie.', 'Zrób zdjęcia jak zwykle: przód i bok, brzuch w napięciu i rozluźniony, to samo światło i odległość. Zostają w galerii telefonu.', 'W aplikacji dotknij karty „Postęp” (w niedzielę ma kropkę), a potem „Zrób check-in”. To samo otwiera odnośnik „Check-in tygodnia” obok „Gotowe” po wpisaniu porannej oceny.', 'Wpisz pomiary (przecinek albo kropka), zaznacz „Zdjęcia zrobione”, dopisz uwagi: co poszło dobrze, co przeszkodziło. Niżej widać liczby tygodnia policzone przez aplikację. Rano, przed wizytą, arkusz napisze, że dzisiejszy dzień jest jeszcze otwarty: po treningu liczby się zmienią.', 'Dotknij „Zapisz i skopiuj do rozmowy” i wklej tekst w rozmowie ze mną. Samo „Zapisz check-in” zapisuje bez kopiowania; „Kopiuj do rozmowy” jest potem także na karcie.'],
          poCo: 'Check-in to kilka liczb i zdjęcia, z których po 2 i 4 tygodniach podejmuje się decyzje o planie na danych, a nie na nastroju. Wszystkie pola są nieobowiązkowe: check-in z samymi uwagami też się zapisuje. Gdy arkusz zamknie się przez przypadek, wpisy wrócą po ponownym otwarciu. Pomyłkę poprawisz, dotykając tygodnia na liście „Check-iny” na dole karty.' },
        { tytul: 'Zajrzyj do przeglądu po dwóch tygodniach', kiedy: 'W niedzielę 3 stycznia, po check-inie tygodnia 2. Potem jeszcze raz po tygodniu 4.',
          kroki: ['W karcie „Postęp”, w ramce check-inu, pojawi się „Koniec tygodnia 2: czas na przegląd po 2 tygodniach”. Dotknij „Otwórz przegląd”. W inne dni przegląd otwiera przycisk „Przegląd po 2 i 4 tygodniach” pod listą check-inów.', 'Na górze są liczby tydzień po tygodniu, pierwsza i ostatnia wizyta w głównych ćwiczeniach, masa i talia.', 'Niżej są reguły z Twojego planu. Przy dwóch aplikacja sama pisze „dotyczy”, „nie dotyczy” albo „nierozstrzygnięte” (objawy po wysiłku; za mało zaliczonych dni przez dwa tygodnie z rzędu). Pozostałe oceniasz sam na podstawie liczb powyżej.', '„Kopiuj przegląd do rozmowy” wkłada całość do schowka.'],
          poCo: 'To jest miejsce na decyzję „co zmieniamy w planie”. Aplikacja tylko zbiera liczby i przypomina reguły; planu sama nie zmienia.' },
        { tytul: 'Wybierz ciężką sesję w dniu, w którym kalendarz jej nie ma', kiedy: 'Kiedy chcesz, przed wizytą. Działa każdego dnia.',
          kroki: ['Na ekranie Dziś, pod przyciskiem „Zaczynam wizytę”, dotknij „Inny plan na dziś”. W dniu wolnym z planu ten odnośnik jest pod napisem „Dziś wolne”.', 'W części „Co robisz” dotknij pozycji z nazwą sesji, na przykład „Sesja A”. Pod nazwą stoi „Następna ciężka sesja z kolejki, w całości”.', 'W części „Gdzie” wybierz siłownię albo dom. Niżej widać listę ćwiczeń, czas i to, co wybór zmienia jutro.', '„Gotowe” zamyka arkusz. Karta na ekranie Dziś ma teraz tytuł tej sesji; „Zaczynam wizytę” prowadzi przez nią jak zwykle.', 'Pomyłkę cofa „Jak w planie” w tym samym arkuszu. Wybór działa do startu wizyty i dotyczy tylko dzisiejszego dnia.'],
          poCo: 'To zwykła, pełna ciężka sesja, niezależnie od dnia tygodnia i od oceny porannej. Liczy się do kolejki, do awansu poziomu i do tygodnia jak każda inna. Następnego dnia aplikacja domyślnie pokaże wizytę lekką z dzisiaj, a ciężką wybierzesz znów tak samo, jeśli zechcesz.' },
        { tytul: 'Uzupełnij dni sprzed aplikacji', kiedy: 'Raz, po włączeniu nowej wersji. Potem tylko wtedy, gdy trenowałeś bez telefonu.',
          kroki: ['W dolnym pasku przy karcie „Regularność” jest kropka. Dotknij tej karty.', 'Na górze jest ramka „Nowe w tej karcie”. Dotknij „Uzupełnij dni”. Ten sam arkusz otwiera przycisk „Uzupełnij wcześniejsze dni” pod siatką.', 'Lista zaczyna się od najnowszego dnia. Przy każdym dniu, w którym trenowałeś, dotknij: „Pełna”, „Skrócona” albo „Walking pad”. Trening w domu to „Pełna” albo „Skrócona”, tak samo jak wizyta na siłowni. Dzień, w którym wizyty nie było, możesz oznaczyć „Nie było” albo zostawić bez wpisu.', 'Pomyłkę poprawisz drugim dotknięciem tej samej pozycji: wpis znika.', '„Gotowe” zamyka arkusz. Siatka, passa i tygodnie ukończone zmieniają się od razu.'],
          poCo: 'Aplikacja zna tylko dni, które sama zapisała. Po uzupełnieniu passa i tygodnie ukończone liczą się od początku planu, a nie od dnia instalacji. Kolejka sesji i podpowiedzi ciężaru się nie zmieniają.' },
        { tytul: 'Zaplanuj dzień wolny, gdy wiesz, że nie będziesz trenować', kiedy: 'Przed pierwszym dniem, w który nie trenujesz. Dzisiejszy dzień też da się zaznaczyć, dopóki nie ma w nim wizyty.',
          kroki: ['W karcie „Regularność” dotknij „Zaplanuj dni wolne” w ramce na górze albo „Zaplanuj dzień wolny” pod siatką.', 'Przy każdym dniu, w który nie trenujesz, przesuń przełącznik. Licznik przy tygodniu pokazuje, ile dni wolnych już zaznaczyłeś (najwyżej 3 w tygodniu).', 'Pomyłkę cofniesz tym samym przełącznikiem. Dnia, który już minął, zmienić się nie da.', '„Gotowe” zamyka arkusz. Zaznaczone dni mają w siatce kratkę ze znakiem pauzy.'],
          poCo: 'Dzień zaznaczony z góry nie przerywa passy i nie wywołuje ekranu powrotu. Jeśli jednak pójdziesz na trening, wizyta liczy się normalnie. W jednym tygodniu możesz zaznaczyć najwyżej trzy dni. Z trzema dniami wolnymi tydzień nie będzie „ukończony”; arkusz powie to od razu. Cel „10 z 12 tygodni” ma na to zapas dwóch tygodni.' },
        { tytul: 'Wypróbuj „Inny plan na dziś”', kiedy: 'Przed wizytą, na ekranie Dziś.',
          kroki: ['Pod przyciskiem „Zaczynam wizytę” dotknij „Inny plan na dziś”.', 'W części „Co robisz” wybierz plan, ciężką sesję albo wersję skróconą, w części „Gdzie” siłownię albo dom. Pod spodem widać, co wybrałeś i ile to potrwa.', '„Gotowe” zamyka arkusz. „Jak w planie” cofa wybór.', 'Wybór dotyczy tylko dziś i działa do startu wizyty.'],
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
        { tytul: 'Zrób kopię danych', kiedy: 'Teraz, po włączeniu nowej wersji. Potem raz w tygodniu; po wizycie aplikacja sama o tym przypomni.',
          kroki: ['W aplikacji: ikona ustawień, „Zrób kopię danych”. Po wizycie wystarczy przycisk „Zrób kopię” na dole podsumowania.', 'W arkuszu udostępniania wybierz „Zachowaj w Plikach”.', 'Sprawdź w aplikacji Pliki, czy jest plik silownia-kopia-…json.'],
          poCo: 'Dane są tylko w telefonie. Usunięcie ikony aplikacji kasuje zapisane wizyty, a kopia jest jedynym zabezpieczeniem. Od tej wersji kopię da się wczytać z powrotem.' },
        { tytul: 'Wypróbuj przywracanie na próbę', kiedy: 'Raz, zaraz po zrobieniu świeżej kopii. Niczego to nie zmienia, a pokaże, czy wybór pliku działa na Twoim iPhonie.',
          kroki: ['Zrób kopię danych (krok wyżej).', 'W Ustawieniach dotknij „Przywróć dane z kopii” i wybierz w Plikach plik, który przed chwilą zapisałeś.', 'Arkusz pokaże porównanie. Przy świeżej kopii pisze: „Wszystko, co jest teraz w telefonie, jest też w tej kopii”.', 'Dotknij „Zastąp dane w telefonie”. Aplikacja wczyta się od nowa i pokaże to samo co przed chwilą.', 'Jeśli na którymś kroku coś pójdzie inaczej, dotknij „Anuluj” i napisz mi, co widzisz.'],
          poCo: 'Przywracanie sprawdziłem tylko w przeglądarce na komputerze. Wybór pliku na iPhonie to jedyne miejsce, którego nie mogłem zobaczyć, a lepiej wiedzieć o kłopocie teraz niż w dniu, w którym kopia będzie potrzebna.' },
        { tytul: 'Przywróć dane po utracie albo na nowym telefonie', kiedy: 'Tylko wtedy, gdy dane zniknęły albo instalujesz aplikację od nowa.',
          kroki: ['Zainstaluj aplikację z adresu z działu „Adresy”. Na ekranie „Pierwsze uruchomienie” dotknij „Mam kopię danych: przywróć” pod głównym przyciskiem.', 'Wybierz w Plikach najnowszy plik silownia-kopia-…json.', 'Arkusz pokaże, co jest w kopii: datę, liczbę wizyt i serii. Dotknij „Zastąp dane w telefonie”.', 'Aplikacja wczyta się od nowa z wizytami, ustawieniami i siatką z kopii.'],
          poCo: 'Wraca wszystko, co było w telefonie w chwili robienia kopii: wizyty, serie, oceny poranne, ustawienia maszyn, dni wolne i ustawienia planu. Zdjęcia maszyn wracają, jeśli kopia była zrobiona przyciskiem „Kopia razem ze zdjęciami maszyn”.' },
      ],
    },

    sekcje: [
      { id: 'co-nowego', tytul: 'Co nowego', html: `
        <p>Najpierw to, co doszło teraz. Potem check-in i wykresy, ciężka sesja z wyboru, poziom planu, kopia, dni wolne i karta Regularność z poprzednich wydań, a po rozwinięciu to, co weszło wcześniej. Zrzuty pochodzą z aplikacji uruchomionej na komputerze, w szerokości Twojego telefonu, z danymi przykładowymi (żadna liczba na nich nie jest Twoja).</p>
        <h3>Teraz: trening w domu jako miejsce domyślne</h3>
        <div class="zrzuty">
          ${obraz('ustawienia-gdzie-trenujesz.jpg', 'Ustawienia, dział Plan: na górze przełącznik Gdzie trenujesz z zaznaczonym Dom, wersje domowe z planu, i zdaniem, że każdy dzień ma od razu wersję domową, pojedynczy dzień zmienia się w Inny plan na dziś, a zmiana działa od dziś; niżej wariant planu Codzienny: 7 dni, 3 ciężkie sesje', 'Ustawienia: „Gdzie trenujesz”.')}
          ${obraz('dzis-w-domu.jpg', 'Ekran Dziś wieczorem w domu: karta Dom D, w domu zamiast Sesji A, 8 ćwiczeń, 16 serii, ok. 30 min; odliczanie 35 min do startu o 21:50, Start 21:50, Koniec ok. 22:20; cztery pozycje do odhaczenia: Woda, Słuchawki, Ręcznik, Sprzęt; przycisk Zaczynam i odnośnik Inny plan na dziś; niżej plan wizyty z filmem przy każdym ćwiczeniu', 'Ekran Dziś w domu, 35 minut przed startem.')}
          ${obraz('arkusz-plan-w-domu.jpg', 'Arkusz Plan na dziś przy ustawieniu Dom: w części Gdzie zaznaczony Dom, ok. 30 min, obok Siłownia, ok. 65 min, pod spodem zdanie: Na co dzień trenujesz w domu, zmienisz to w Ustawieniach; wybrane: Dom D, w domu zamiast Sesji A', '„Inny plan na dziś”: siłownia na jeden dzień.')}
          ${obraz('regularnosc-w-domu.jpg', 'Karta Regularność w środę: kafel Tydzień 1 z liczbą 2 z 7 zaliczonych dni i kafel Passa 2 dni; w pasku tygodnia poniedziałek ma pełną kratkę po sesji Dom D, a wtorek kratkę walking padu', 'Poniedziałek: sesja w domu. Wtorek: walking pad.')}
        </div>
        <ul>
          <li><b>Jeden przełącznik zamiast codziennego wyboru.</b> „Gdzie trenujesz” jest w Ustawieniach, na górze działu „Plan”. Przy „Dom” każdy dzień od razu ma wersję domową z planu. Zmiana działa od dziś, a wcześniejsze dni zostają w siatce bez zmian.</li>
          <li><b>Siłownia na jeden dzień:</b> „Inny plan na dziś”, część „Gdzie”. Karta dnia pisze wtedy, że to Twój wybór, i podaje, co wypadało z planu. Następnego dnia wraca dom.</li>
          <li><b>Godziny w domu:</b> start o godzinie z Ustawień (dotąd była to godzina wyjścia), bez doliczania dojścia, i przewidywany koniec. Wieczorem karta odlicza do startu, tak jak dotąd do wyjścia.</li>
          <li><b>Lista rzeczy</b> w domu: woda, słuchawki, ręcznik i sprzęt zamiast torby. W dniu samego walking padu pozycji „Sprzęt” nie ma.</li>
          <li><b>W trakcie sesji w domu</b> przycisk zamiany ćwiczenia nazywa się „Zamień” (na siłowni „Zajęta?”), a aplikacja nie pisze o maszynie tam, gdzie jej nie ma.</li>
          <li><b>Check-in i przegląd</b> dopisują, ile ciężkich sesji było w domu, na przykład „ciężkie sesje: 2 z 3 (w domu: 2)”. Tekst check-inu wklejasz autorowi planu, więc nie powinien udawać sesji z siłowni.</li>
          <li><b>Ekran powrotu po przerwie</b> nazywa opuszczone dni tak, jak aplikacja je w domu proponowała, a godzinę startu liczy bez dojścia.</li>
          <li><b>Kratka:</b> sesja z ćwiczeniami zrobiona w domu ma kratkę pełnej albo niepełnej wizyty, także ta sprzed tej wersji. Osobną kratkę ma sam walking pad i lekki zamiennik „walking pad i dead bug”. Liczniki tygodnia, passa i tygodnie ukończone liczą się tak samo jak dotąd.</li>
          <li><b>Uzupełnianie dni:</b> czwarty przycisk nazywa się teraz „Walking pad”. Trening w domu zrobiony bez telefonu wpisujesz jako „Pełna” albo „Skrócona”. Starsze wpisy „W domu” zostają bez zmian.</li>
          <li><b>Czego ta wersja jeszcze nie robi:</b> nie zmienia ćwiczeń. Ciężki dzień w domu to nadal „Dom D”, a lekki „walking pad i dead bug”, dopóki autor planu nie poda domowych wersji sesji. Szczegóły i prośba do skopiowania są w dziale „Trening w domu”.</li>
        </ul>
        <h3>Z 25 grudnia: check-in tygodnia, wykresy i przegląd</h3>
        <div class="zrzuty">
          ${obraz('postep-checkin.jpg', 'Karta Postęp w niedzielę: ramka Check-in tygodnia 4 z przyciskiem Zrób check-in i przypomnieniem o przeglądzie po 4 tygodniach, niżej przełącznik zakresu i wykres wyciskania na maszynie z ciężarem i powtórzeniami; w dolnym pasku kropka przy karcie Postęp', 'Niedziela: karta „Postęp” z check-inem do zrobienia.')}
          ${obraz('arkusz-checkin.jpg', 'Arkusz Check-in: tydzień 4 w całości: zdanie, że dzisiejszy dzień jest jeszcze otwarty, pole Talia w cm z wpisaną liczbą, odnośnik do ramienia i klatki, przełącznik Zdjęcia zrobione, pole uwag, liczby tygodnia (średnia masa, zaliczone dni i ciężkie sesje, najwyższa ocena poranna, spięcia brzucha na maszynie) i dwa przyciski: Zapisz check-in oraz Zapisz i skopiuj do rozmowy', 'Arkusz check-inu w całości: pola, liczby tygodnia i dwa przyciski zapisu.')}
        </div>
        <ul>
          <li><b>Kiedy:</b> w niedzielę, a gdy nie zdążysz, jeszcze do środy. Przypomina kropka przy karcie „Postęp”, ramka na górze tej karty, linia po zakończonej wizycie i odnośnik obok „Gotowe” przy porannej ocenie. Ekran Dziś wygląda poza tym jak dotąd.</li>
          <li><b>Co wpisujesz:</b> talię co tydzień, ramię i klatkę co cztery tygodnie (pierwszy raz od razu), przełącznik „Zdjęcia zrobione” i uwagi. Wszystko nieobowiązkowe.</li>
          <li><b>Co liczy aplikacja:</b> średnią masy z porannych pomiarów, zaliczone dni na tle planowych, ciężkie sesje, najwyższą ocenę poranną z bazą, dni z objawami i ostatni wynik spięć brzucha na maszynie. Dni i sesje liczy tak samo jak karta Regularność.</li>
          <li><b>Rano przed wizytą</b> arkusz mówi, że dzisiejszy dzień jest jeszcze otwarty, a tekst do skopiowania ma dopisek „przed dzisiejszą wizytą”. Po treningu liczby są już pełne.</li>
          <li><b>Zapisz i skopiuj do rozmowy:</b> jeden przycisk zapisuje check-in i składa go w tekst według wzoru z Twojego planu. Samo „Kopiuj do rozmowy” jest też na karcie.</li>
          <li><b>Niezapisany wpis nie przepada:</b> gdy arkusz zamknie się przez przypadek albo telefon przeładuje aplikację, wpisy wracają przy następnym otwarciu.</li>
          <li><b>Poprawki:</b> lista „Check-iny” na dole karty otwiera każdy tydzień planu od instalacji aplikacji. Check-in da się zmienić, uzupełnić po czasie albo usunąć (usunięcie pyta drugi raz).</li>
          <li><b>Zły wpis</b> (na przykład talia 20 cm) niczego nie zapisuje: arkusz wraca do pola i mówi, jaki zakres przyjmuje.</li>
          <li><b>Zdjęcia sylwetki</b> zostają w galerii telefonu, tak jak ustaliliśmy. Aplikacja pamięta tylko, czy je zrobiłeś.</li>
        </ul>
        <div class="zrzuty">
          ${obraz('wykres-cwiczenie.jpg', 'Wykres Wyciskanie na maszynie: nad wykresem ostatni wynik z datą i RIR, pierwsze pole z ciężarem w kilogramach, drugie z powtórzeniami średnio na serię i szarym pasmem zakresu z planu, wspólna oś czasu z datami poniedziałków', 'Ćwiczenie: ciężar i powtórzenia na wspólnej osi czasu.')}
          ${obraz('wykres-ocena.jpg', 'Wykres Ocena poranna: linia ocen dzień po dniu, przerywane linie bazy i dwóch progów z podpisami po prawej, żółty romb pod wykresem w dniu z objawami po wysiłku i legenda', 'Ocena poranna z bazą, progami i dniem z objawami.')}
        </div>
        <ul>
          <li><b>Cztery główne ćwiczenia</b> (wyciskanie na maszynie, ściąganie drążka, wiosłowanie siedząc, spięcia brzucha): ciężar i powtórzenia to dwa pola o wspólnej osi czasu, a szare pasmo to zakres powtórzeń z planu. Gdy powtórzenia dochodzą do górnej granicy pasma, czas na większy ciężar.</li>
          <li><b>Sprzęt:</b> wykres idzie po sprzęcie z ciężkiej sesji (spięcia brzucha: maszyna). Wizyty lekkie na innym sprzęcie mają własną historię.</li>
          <li><b>Dodatek ode mnie, ponad plan tej części:</b> każde inne ćwiczenie ma taki sam wykres. Dotknij go na liście „Ostatni wynik w każdym ćwiczeniu”.</li>
          <li><b>Serie na partię:</b> ile serii zrobiłeś w tym albo poprzednim tygodniu na tle planu tygodnia.</li>
          <li><b>Ocena poranna:</b> linia bazy i dwa progi, od których plan dnia się zmniejsza i skraca. Dzień z objawami po wysiłku ma romb pod wykresem.</li>
          <li><b>Masa i talia</b> są tylko wykresami, bez ocen i celów, tak jak ustaliliśmy 15 grudnia. Masa to średnia tygodnia z porannych pomiarów.</li>
          <li><b>Liczby zawsze pod ręką:</b> dotknięcie wykresu pokazuje wynik z wybranego dnia (z RIR), a „Pokaż liczby” otwiera tabelę. Wykres pojawia się od dwóch punktów; wcześniej stoi sama liczba.</li>
          <li><b>Zakres:</b> 4 tygodnie, 12 tygodni albo całość, jednym przełącznikiem dla wszystkich wykresów.</li>
        </ul>
        <div class="zrzuty">
          ${obraz('arkusz-przeglad.jpg', 'Arkusz Przegląd po 4 tygodniach: przełącznik 2 albo 4 tygodnie, liczby tydzień po tygodniu z zaliczonymi dniami, ciężkimi sesjami, najwyższą oceną, średnią masą i talią, przy bieżącym tygodniu dopisek, że dzisiejszy dzień jest jeszcze otwarty, niżej pierwsza i ostatnia wizyta w wyciskaniu na maszynie', 'Przegląd: liczby z czterech tygodni w jednym miejscu.')}
          ${obraz('arkusz-przeglad-reguly.jpg', 'Arkusz przeglądu, część z regułami z planu: przy regule o pogorszeniu po wysiłku ramka z napisem Według liczb: dotyczy i datą, przy regule o wizytach Według liczb: nie dotyczy, pozostałe reguły z dopiskiem Do Twojej oceny', 'Reguły z planu: dwie sprawdzone z liczb, reszta do Twojej oceny.')}
        </div>
        <ul>
          <li><b>Przegląd po 2 i 4 tygodniach</b> to reguły „Decyzje po 2 i 4 tygodniach” z Twojego planu, pokazane obok liczb z okresu.</li>
          <li><b>Aplikacja niczego nie zmienia w planie.</b> Przy dwóch regułach sama pisze „dotyczy” albo „nie dotyczy”: objawy po wysiłku co najmniej raz i za mało zaliczonych dni przez dwa tygodnie z rzędu. Gdy liczby nie pozwalają tego uczciwie ocenić (na przykład rozstrzyga dzisiejszy dzień), pisze „nierozstrzygnięte”. Pozostałe reguły oceniasz sam (pierwsze pytanie w dziale „Twoja odpowiedź” dotyczy reguły o talii).</li>
          <li><b>Kiedy:</b> przypomnienie stoi w ramce check-inu po tygodniu 2 i 4. Przycisk „Przegląd po 2 i 4 tygodniach” pod listą check-inów działa od pierwszej niedzieli planu, także po starcie planu 5–16 (pokazuje wtedy ostatnie tygodnie planu 1–4).</li>
          <li><b>Kopiuj przegląd do rozmowy</b> wkłada do schowka liczby i wynik dwóch sprawdzonych reguł.</li>
          <li><b>Jedno słowo mniej niż w Twoim dokumencie:</b> reguła o spadającej masie brzmi w aplikacji „Masa spada”. Kod aplikacji leży w publicznym miejscu, a pominięte słowo mówi o Twojej historii. Jeśli wolisz brzmienie z dokumentu, napisz.</li>
        </ul>
        <h3>Z poprzedniego wydania: ciężka sesja do wyboru każdego dnia</h3>
        <div class="zrzuty">
          ${obraz('arkusz-ciezka.jpg', 'Arkusz Plan na dziś w czwartek: na liście Wizyta L2 z harmonogramu, zaznaczona Sesja A z dopiskiem Następna ciężka sesja z kolejki, w całości, oraz Wersja skrócona; niżej wybór miejsca, lista sześciu ćwiczeń i zdanie o jutrzejszym dniu', 'Czwartek, dzień lekki: na liście jest Sesja A z kolejki.')}
          ${obraz('dzis-ciezka.jpg', 'Ekran Dziś po wyborze: karta Sesja A z dopiskiem Twój wybór na dziś, plan z harmonogramu Wizyta L2, sześć ćwiczeń, dwanaście serii, godziny wyjścia i przycisk Zaczynam wizytę', 'Ekran Dziś po wyborze: zwykła ciężka sesja.')}
        </div>
        <ul>
          <li><b>Gdzie:</b> „Inny plan na dziś” pod przyciskiem „Zaczynam wizytę”, część „Co robisz”. Pozycja nazywa się tak jak sesja, na przykład „Sesja A”.</li>
          <li><b>Kiedy:</b> każdego dnia, w którym kalendarz sam nie daje pełnej ciężkiej sesji. W dniu lekkim, w dniu wolnym z planu, dzień po innej ciężkiej sesji i w dniu, który zaznaczyłeś jako wolny.</li>
          <li><b>Która sesja:</b> zawsze następna z kolejki. Po sesji A jest B, po B znowu A, niezależnie od dnia tygodnia.</li>
          <li><b>W całości:</b> te same ćwiczenia, serie i zapas powtórzeń co w dniu ciężkim z kalendarza. Ocena poranna jej nie zmniejsza ani nie skraca, także przy zaznaczonych objawach. Pasek oceny na ekranie Dziś mówi wtedy „ciężka sesja z Twojego wyboru, w całości”.</li>
          <li><b>Gorszy dzień w dniu ciężkim:</b> gdy ocena poranna zmniejsza albo skraca plan z kalendarza, na liście jest ta sama sesja z dopiskiem „w całości”.</li>
          <li><b>Plan z kalendarza się nie zmienił.</b> Kto nie dotknie „Inny plan na dziś”, dostaje to samo co dotąd, razem z korektą z oceny porannej.</li>
          <li><b>Dzień po:</b> jeśli sesję zrobisz dzień przed jej terminem, w dniu terminu aplikacja pokaże wizytę lekką z poprzedniego dnia i napisze dlaczego. Ciężką wybierzesz wtedy tak samo.</li>
          <li><b>W domu:</b> „Dom” w części „Gdzie” daje Dom D, który liczy się jak sesja z kolejki.</li>
          <li><b>Poziom planu:</b> sesja z wyboru liczy się do kompletu tygodnia. Opuszczony dzień ciężki nie zamyka już awansu, dopóki do niedzieli zostają dni; arkusz „Poziom planu” mówi, ile sesji brakuje. Dzień zaznaczony jako wolny też go nie zamyka: arkusz pisze wtedy, że komplet jest możliwy, jeśli w takim dniu wybierzesz ciężką sesję.</li>
          <li><b>Bez zmian:</b> jedna wizyta dziennie, limit wersji skróconej, reguły awansu.</li>
        </ul>
        <p><b>Zmieniona zasada planu.</b> Napisałeś, żeby zmienić zasady z dokumentów planu, jeśli mówią co innego. Mówiły: plan 5–16 pozwalał przesuwać sesję rdzenia tylko wtedy, gdy między sesjami jest dzień przerwy albo wizyta lekka, a plan 1–4 nie przewidywał ciężkiej sesji poza poniedziałkiem, środą i piątkiem. W aplikacji i w jej dokumentach obowiązuje teraz nowa zasada. Twoich plików z planami nie mam jak zmienić (są u Ciebie), więc jeśli chcesz mieć w nich to samo, wklej to zdanie:</p>
        <blockquote>Zmiana z 24.12.2026: ciężką sesję (A albo B, w planie na tygodnie 5–16 A, B albo C) można zrobić w dowolnym dniu tygodnia, także dzień po poprzedniej i niezależnie od oceny porannej. Jest to zawsze następna sesja z kolejki, w pełnej wersji. Rozkład tygodnia z planu zostaje rozkładem domyślnym.</blockquote>
        <h3>Z poprzedniego wydania: poziom planu i przywracanie kopii</h3>
        <div class="zrzuty">
          ${obraz('arkusz-poziom.jpg', 'Arkusz Poziom planu: tydzień 2 planu, poziom 1 z 4, ciężkie sesje w tym tygodniu 1 z 3, do kompletu brakuje 2 ciężkich sesji, w harmonogramie środa, pozostałą można wybrać w Inny plan na dziś; w poprzednim tygodniu 2 z 3 ciężkich sesji', 'Arkusz „Poziom planu”: jedna brakująca sesja jest w kalendarzu, drugą można wybrać.')}
          ${obraz('arkusz-przywracanie.jpg', 'Arkusz Przywróć dane z kopii: w kopii 3 wizyty i 38 serii, w telefonie 5 wizyt i 59 serii, ostrzeżenie o wpisach, których nie ma w kopii, przełącznik zgody i wyłączony przycisk Zastąp dane w telefonie', 'Przywracanie: starsza kopia wymaga osobnej zgody.')}
        </div>
        <ul>
          <li><b>Poziom planu pod ręką.</b> Data i tydzień na górze ekranu Dziś są przyciskiem (znak › obok). Ekran nie dostał ani jednej linii więcej.</li>
          <li><b>Arkusz „Poziom planu”</b> mówi, co ustala poziom (liczbę serii i zapas powtórzeń), ile ciężkich sesji jest w tym tygodniu i czy awans jest jeszcze możliwy. Wymienia też tygodnie, po których poziom został, razem z powodem.</li>
          <li><b>Dzień wolny w dniu ciężkiej sesji:</b> sesja czeka w kolejce. Możesz ją wybrać innego dnia, a arkusz mówi, ile sesji brakuje do kompletu. Sesja zrobiona mimo dnia wolnego liczy się normalnie.</li>
          <li><b>Objawy po wysiłku</b> nadal powtarzają poziom. Arkusz nazywa to zabezpieczeniem z planu, a nie karą, i prosi, żeby zaznaczać je zawsze, gdy są.</li>
          <li><b>Po wizycie</b>, która domyka komplet ciężkich sesji tygodnia, podsumowanie mówi, że to warunek awansu.</li>
          <li><b>Reguły awansu się nie zmieniły.</b> Zmieniło się tylko to, że aplikacja je tłumaczy.</li>
          <li><b>Przywracanie kopii:</b> „Przywróć dane z kopii” w Ustawieniach i „Mam kopię danych” na ekranie pierwszego uruchomienia.</li>
          <li><b>Najpierw porównanie.</b> Arkusz pokazuje, co jest w kopii, a co w telefonie. Jeśli telefon ma wpisy albo ustawienia, których w kopii nie ma (na przykład dni wolne zaplanowane po jej zrobieniu), wymienia je i wymaga osobnego przełącznika.</li>
          <li><b>Zły plik niczego nie zmienia.</b> Aplikacja odrzuca plik, który nie jest jej kopią, jest uszkodzony albo pochodzi z nowszej wersji, i mówi dlaczego.</li>
          <li><b>Przypomnienie o kopii</b> stoi na dole podsumowania wizyty, gdy kopii nie było od 7 dni albo nigdy. Na ekranie Dziś go nie ma.</li>
        </ul>
        <h3>Wcześniej: planowany dzień wolny</h3>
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
        <h3>Wcześniej: regularność, passa i powrót po przerwie</h3>
        <div class="zrzuty">
          ${obraz('regularnosc-stos.jpg', 'Karta Regularność po siedmiu tygodniach: kafel tygodnia, kafel passy, pasek bieżącego tygodnia i siatka 12 tygodni z kratkami o różnych kształtach', 'Karta Regularność po siedmiu tygodniach (dane przykładowe).')}
          ${obraz('ekran-powrotu.jpg', 'Ekran powrotu: zdanie Cel się nie zmienił, informacja, że ostatnia wizyta była 3 dni temu, dwa opuszczone dni i przycisk Wracam do najbliższej wizyty', 'Ekran powrotu po dwóch opuszczonych dniach.')}
        </div>
        <ul>
          <li><b>Siatka 12 tygodni.</b> Każdy wiersz to tydzień planu, każda kratka to dzień. Wiersz „0” to rozruch przed tygodniem 1. Bieżący tydzień ma znacznik z prawej strony. Po tygodniu 12 zaczyna się następna siatka.</li>
          <li><b>Osiem stanów dnia.</b> Każdy ma inny kształt, nie tylko kolor: pełna wizyta, niepełna, wersja skrócona, walking pad, odpoczynek z reguły oceny porannej, dzień opuszczony, wolne z planu i dzień wolny zaplanowany przez Ciebie.</li>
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
          ${obraz('arkusz-dzien-bez-sesji.jpg', 'Arkusz Plan na dziś w dniu po przesuniętym treningu: Wizyta L1, Sesja C, Wersja skrócona i zaznaczona pozycja Dzień bez sesji', 'Pozycja „Dzień bez sesji” w arkuszu „Plan na dziś”.')}
        </div>
        <ul>
          <li><b>Dzień wolny po przesuniętym treningu.</b> Pozycja „Dzień bez sesji” dotyczy planu na tygodnie 5–16. Gdy ciężki trening zrobisz dzień wcześniej, niż wypadał, następnego dnia aplikacja pokaże lekki trening z poprzedniego dnia. Jeśli wolisz mieć wolne, dotknij „Inny plan na dziś” i wybierz „Dzień bez sesji”. Taki dzień ma w siatce kratkę „wolne z planu”.</li>
          <li><b>Bez asyst.</b> Dipy z asystą zniknęły z zamienników, z ćwiczeń na triceps w planie 5–16 i z listy ćwiczeń.</li>
          <li>Gdy wyciąg do tricepsa jest zajęty, „Zajęta?” proponuje prostowanie ramienia nad głową z hantlem. Wznosy na wyciągu jedną ręką są alternatywą dla barków w sesji C.</li>
        </ul>
        <h3>Wybór planu na dziś (22 grudnia)</h3>
        <div class="zrzuty">
          ${obraz('dzis-inny-plan.jpg', 'Ekran Dziś w dniu lekkim: karta Wizyta L1, przycisk Zaczynam wizytę, a pod nim odnośnik Inny plan na dziś', 'Odnośnik jest pod głównym przyciskiem. Kto go nie dotknie, zaczyna wizytę jak dotąd.')}
          ${obraz('arkusz-plan-dom.jpg', 'Arkusz Plan na dziś: wybrana Wizyta L1, miejsce Dom, pod spodem opis: walking pad 20–40 minut i dead bug', 'Arkusz „Plan na dziś” po wyborze domu w dniu lekkim.')}
        </div>
        <ul>
          <li><b>Co robisz:</b> plan z harmonogramu, następna ciężka sesja z kolejki (od 24.12, każdego dnia) albo wersja skrócona (bieżnia 15–20 min i 1 seria brzucha). We wtorek planu podstawowego dochodzi walking pad zamiast Dom D.</li>
          <li><b>Gdzie:</b> siłownia albo dom. W planach 1–4 dom oznacza Dom D zamiast sesji A lub B oraz walking pad z dead bugiem zamiast wizyty L. W planie 5–16 to ta sama sesja z wariantami domowymi.</li>
          <li>Wybór dotyczy tylko dzisiejszego dnia i działa do startu wizyty. „Jak w planie” cofa go jednym dotknięciem.</li>
          <li>Wersja skrócona na żądanie ma rezerwę 2 dni w tygodniu. Dzień jest zaliczony, a sesja A, B albo C wraca do kolejki.</li>
          <li>Reguła oceny porannej ma pierwszeństwo przed planem z harmonogramu i wersją skróconą. Ciężka sesja, którą wybierzesz sam, jest zawsze w całości.</li>
        </ul>
        <h3>Plan na tygodnie 5–16 (22 grudnia)</h3>
        <div class="zrzuty">
          ${obraz('ustawienia-plan-516.jpg', 'Ustawienia, dział Plan 5–16: ramka ze stanem planu, pole Poniedziałek tygodnia 5 i trzy tryby tygodnia: 3 razy, 4 razy, Codzienny', 'Ustawienia: data startu tygodnia 5 i tryb tygodnia.')}
          ${obraz('arkusz-warianty.jpg', 'Arkusz Maszyna zajęta w planie 5–16: Zrób później, cztery warianty tego samego slotu i przełącznik Zapamiętaj ten wariant dla tej sesji', '„Zajęta?” w planie 5–16: warianty tego samego slotu.')}
        </div>
        <ul>
          <li>Sesje rdzenia A, B, C idą kolejką. Opuszczona wraca jako następna, a z kalendarza nigdy nie wypadają dwie dzień po dniu. Sam możesz wybrać sesję rdzenia każdego dnia.</li>
          <li>Czwarty tydzień każdego bloku to deload: aplikacja sama zmniejsza liczbę serii i podaje RIR 4.</li>
          <li>„Zajęta?” pokazuje warianty tego samego slotu, na przykład hantle na skosie zamiast maszyny. Przełącznik „Zapamiętaj ten wariant” robi z zamiany stały wybór dla tej sesji.</li>
          <li>W sesji C biceps i triceps idą superserią: po serii jednego aplikacja sama przechodzi do drugiego.</li>
          <li>Lista ćwiczeń ma 30 kart. Cztery nowe mają film z Twojego dokumentu, pięć czeka na film (pozycja I3 w dziale „Odpowiedz”).</li>
          <li>Tryb tygodnia możesz zmieniać w trakcie planu. Od piątego tygodnia planu 1–4 ekran Dziś przypomina o planie 5–16, dopóki go nie włączysz.</li>
        </ul>
        </div></details>` },

      { id: 'dom', tytul: 'Trening w domu', html: `
        <p>Od 26 grudnia trenujesz w domu i chcesz, żeby dom był równoważny siłowni, łącznie z ciężkimi dniami. Tu jest wszystko w tej sprawie: co już działa, czego jeszcze nie ma, prośba do autora planu i odpowiedzi na Twoje dwa pytania.</p>
        <h3>Gdzie jesteśmy</h3>
        <p>„Dom docelowo” znaczy: po odpowiedzi autora planu na prośbę, która jest niżej.</p>
        ${karty([
          ['Dzień ciężki (sesja A albo B)', [['Siłownia', 'pełna sesja, ok. 65 min'], ['Dom dziś', '„Dom D”: 8 ćwiczeń, ok. 30 min; liczy się do kolejki A, B i do awansu poziomu'], ['Dom docelowo', 'domowa wersja każdej pozycji sesji A i B, z tą samą liczbą serii na partię']]],
          ['Dzień lekki (wizyta L1 albo L2)', [['Siłownia', 'bieżnia i 3 ćwiczenia'], ['Dom dziś', 'walking pad 20–40 min i dead bug'], ['Dom docelowo', 'domowa wersja L1 i L2']]],
          ['Plan 5–16', [['Siłownia', 'warianty na maszynach'], ['Dom dziś', 'każdy slot ma już wariant domowy, z tą samą liczbą serii'], ['Dom docelowo', 'warianty dobrane do sprzętu, który faktycznie masz']]],
        ])}
        <p>Sposób, który wybrałem: przełącznik wewnątrz ćwiczenia, tak jak w planie 5–16. Sesje, kolejka, poziomy, passa i wykresy zostają te same, a każda pozycja ma wersję na siłownię i do domu. Osobny plan domowy dublowałby kalendarz i rozcinał historię na dwie.</p>
        <h3>Prośba do autora planu</h3>
        <p>Planu nie zmieniam na własną rękę, a dobór ćwiczeń domowych musi uwzględnić sprzęt, który masz (dokumenty planu zakładały brak kettlebella i hantle ustawiane raz przed sesją). Prośba zawiera listę sprzętu, Twoje decyzje z 26 grudnia, dziesięć pytań i format odpowiedzi, z którego aplikacja wczyta plan.</p>
        <div class="rzad"><button class="btn glowny" type="button" data-kopiuj="prosba-do-autora">Kopiuj prośbę</button></div>
        <details class="zwin"><summary>Pokaż treść prośby</summary><div class="srodek"><pre class="zawin" id="prosba-do-autora">${e(PROSBA)}</pre></div></details>
        <h3>Serie do upadku: odpowiedź na Twoje pytanie</h3>
        <p><b>Krótko:</b> przy lekkim sprzęcie praca blisko upadku ma znaczenie, ale badania nie pokazują, że upadek w każdej serii daje więcej niż zatrzymanie się jedno albo dwa powtórzenia wcześniej, a upadek wydłuża regenerację. Twoje życzenie przekazałem autorowi planu razem ze źródłami; o zapasie w każdym ćwiczeniu zdecyduje on, a aplikacja wykona to, co będzie w dokumencie.</p>
        <p>Pięć źródeł, według PubMed (sprawdzone 26.12.2026):</p>
        ${karty([
          ['<a href="https://doi.org/10.1519/JSC.0000000000002200">Schoenfeld i in., 2017</a>: metaanaliza 21 badań', [['Kto i jak długo', 'dorośli bez schorzeń ograniczających trening, co najmniej 6 tygodni, wszystkie serie do upadku'], ['Wynik', 'przyrost mięśni podobny przy obciążeniu do 60% i powyżej 60% maksymalnego; siła maksymalna rosła bardziej przy dużym obciążeniu'], ['Ograniczenie', 'porównuje obciążenia, a nie upadek z zapasem']]],
          ['<a href="https://doi.org/10.1519/JSC.0000000000003454">Lasevicius i in., 2022</a>', [['Kto i jak długo', '25 niewytrenowanych mężczyzn, 8 tygodni, prostowanie nogi'], ['Wynik', 'przy lekkim ciężarze (30% maksymalnego) serie kończone daleko od upadku dały 2,8% przyrostu przekroju mięśnia, a do upadku 7,8%; przy ciężkim (80%) różnicy nie było: 7,7% i 8,1%'], ['Ograniczenie', 'małe badanie, jedno ćwiczenie; „daleko od upadku” znaczyło kilkanaście powtórzeń zapasu, czyli dużo więcej niż 3–4 z Twojego planu']]],
          ['<a href="https://doi.org/10.1007/s40279-022-01784-y">Refalo i in., 2023</a>: metaanaliza 15 badań', [['Kto', 'zdrowi dorośli'], ['Wynik', 'brak przewagi upadku mięśniowego nad seriami kończonymi przed nim (wielkość efektu 0,12; 95% CI od −0,13 do 0,37)'], ['Ograniczenie', 'badania różnie definiują upadek']]],
          ['<a href="https://doi.org/10.1007/s40279-024-02069-2">Robinson i in., 2024</a>: metaregresje', [['Co porównano', 'badania z różnym zapasem powtórzeń'], ['Wynik', 'przyrost mięśni rośnie, im bliżej upadku kończy się seria; dla siły zależność jest pomijalna'], ['Ograniczenie', 'analiza eksploracyjna, zapas szacowany z opisów badań']]],
          ['<a href="https://doi.org/10.1007/s00421-017-3725-7">Morán-Navarro i in., 2017</a>', [['Kto', '10 wytrenowanych mężczyzn, wyciskanie i przysiad'], ['Wynik', 'serie do upadku wydłużały regenerację do 24–48 godzin względem tej samej pracy bez upadku'], ['Ograniczenie', 'mała próba, ciężkie ćwiczenia wielostawowe']]],
        ])}
        <p><b>Co z tego wynika (moja interpretacja, nie zalecenie):</b></p>
        <ul>
          <li>Twoja intuicja jest trafna w jednym punkcie: z lekkim ciężarem nie wolno kończyć serii bardzo wcześnie. Badanie Laseviciusa nie mówi jednak, że zapas 3–4 powtórzeń z Twojego planu jest za duży, bo porównywało upadek z zapasem kilkunastu powtórzeń.</li>
          <li>„Wszystko do upadku” nie ma oparcia w danych: zysk względem zapasu jednego albo dwóch powtórzeń jest mały albo żaden, a koszt (wolniejsza regeneracja) jest udokumentowany. Ty ćwiczysz codziennie, więc ten koszt wraca następnego dnia.</li>
          <li>Twój plan ma regułę oceny porannej i flagę pogorszenia po wysiłku. To one są powodem, dla którego decyzji o upadku nie podejmuję ani ja, ani aplikacja: rozstrzyga autor planu, dla każdego ćwiczenia osobno.</li>
          <li>Siły maksymalnej lekki sprzęt nie zbuduje tak jak ciężki. Tu pomagają zakupy, nie upadek.</li>
        </ul>
        <h3>Zakupy: moja ocena</h3>
        <p>To moja ocena z układu planu, a nie rekomendacja autora planu. Cen i modeli nie sprawdzałem. Ostateczną kolejność poda dokument, o który prosisz (punkt 8 prośby). Od najbardziej przydatnego:</p>
        ${karty([
          ['1. Wyciąg mocowany do drążka wieży albo długie gumy z uchwytami', [['Co daje', 'ruchy, których w domu nie ma: ściąganie z góry, prostowanie ramion, spięcia brzucha klęcząc, Pallof press, przyciąganie do twarzy, wiosłowanie siedząc'], ['Wyciąg czy gumy', 'wyciąg (linka z bloczkiem i trzpieniem na talerze) daje ciężar w kilogramach, czyli ten sam zapis co na siłowni; gumy są tańsze, ale ich opór rośnie w trakcie ruchu i trudniej go zapisać'], ['Ćwiczenia z planu', 'T03, T04, T07, T09, T11, T21']]],
          ['2. Ławka regulowana', [['Co daje', 'wyciskanie i rozpiętki z hantlami w pełnym zakresie ruchu, wiosłowanie z podparciem, przysiad bułgarski'], ['Ćwiczenia z planu', 'T01 i T29, T02, T16, T28']]],
          ['3. Dodatkowe talerze do hantli', [['Co dają', 'dalszy postęp, gdy w wiosłowaniu albo przysiadzie przekroczysz górną granicę powtórzeń z planu'], ['Kiedy', 'później, gdy pojawi się taki sygnał']]],
          ['4. Uchwyty do pompek', [['Co dają', 'wygodę nadgarstków i nieco głębszy ruch (T15, T26)'], ['Kiedy', 'na końcu']]],
          ['Sztanga z talerzami: nie teraz', [['Dlaczego', 'wieża ma pod nią uchwyty, ale to największy zakup i jedyny, przy którym ćwiczenie w pojedynkę wymaga zabezpieczeń']]],
        ])}
        <p>Źródło do gum: według PubMed metaanaliza 8 badań (<a href="https://doi.org/10.1177/2050312119831116">Lopes i in., 2019</a>, z <a href="https://doi.org/10.1177/2050312120961220">korektą z 2020</a>) nie wykazała różnicy w przyroście siły między oporem elastycznym a klasycznym: dla nóg różnica −0,11 (95% CI od −0,40 do 0,19), dla rąk 0,09 (od −0,18 do 0,35). Ograniczenia: wynik dotyczy siły, a nie masy mięśni, a badania obejmowały różne grupy, w tym osoby starsze i w rehabilitacji. Pozostałe pozycje to moje wnioskowanie z listy ćwiczeń, bez badań.</p>` },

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
        <p>Lista wszystkiego, co wybrałem sam, bo dokumenty planu albo wcześniejsze decyzje tego nie rozstrzygają. Osiem pozycji potwierdziłeś 23 grudnia. Pozycje Z31–Z42 dotyczą regularności, Z43–Z52 planowanych dni wolnych, Z53–Z62 poziomu planu i kopii danych, Z63–Z72 ciężkiej sesji do wyboru każdego dnia, Z73–Z102 check-inu, wykresów i przeglądu (Z95–Z102 doszły po przeglądzie kodu), a Z103–Z120 treningu w domu (Z115–Z120 doszły po przeglądzie kodu). Jeśli coś ma działać inaczej, napisz mi numer i jak ma być.</p>
        ${tab(['Nr', 'Co wybrałem', 'Skąd'], ZALOZENIA.map((z) => [z[0], e(z[1]), e(z[2])]))}` },

      { id: 'stan', tytul: 'Stan projektu', html: `
        <h3>Zrobione</h3>
        <ul>
          <li><b>Etap 1</b>: badanie, design mapa, komplet 20 decyzji projektowych (kierunek „Nocna siłownia”, akcent bordo, tryb kolorów jak w telefonie).</li>
          <li><b>Punkt 2A, wersja na siłownię</b>: ekran Dziś, prowadzenie przez wizytę, zapis serii, przerwy, film i karta do każdego ćwiczenia, ustawienie i zdjęcie maszyny, kopia danych. Działa bez sieci.</li>
          <li><b>Wersja 2B.1 z 22.12</b>: wybór planu na dziś (siłownia albo dom, wersja skrócona z rezerwą), plan 5–16 z trybami, blokami i wariantami, 9 nowych kart ćwiczeń.</li>
          <li><b>Poprawki z 23.12</b>: dzień bez sesji na życzenie, bez dipów z asystą, hantel jako zamiennik przy zajętym wyciągu do tricepsa.</li>
          <li><b>Regularność z 23.12</b>: karta z siatką 12 tygodni, passa, tygodnie ukończone, ekran powrotu po przerwie, uzupełnianie dni sprzed aplikacji.</li>
          <li><b>Dni wolne z 23.12</b>: planowany dzień wolny i ramka z nowościami w karcie Regularność.</li>
          <li><b>Wersja 2B.6 z 24.12</b>: wyjaśnienie poziomu planu, przywracanie danych z kopii i przypomnienie o kopii po wizycie.</li>
          <li><b>Wersja 2B.8 z 24.12</b>: ciężka sesja z kolejki do wyboru każdego dnia, w całości.</li>
          <li><b>Wersja 2C.1 z 25.12</b>: niedzielny check-in, wykresy w karcie Postęp i przegląd po 2 i 4 tygodniach.</li>
          <li><b>Wersja ${e(wersja.wersja)} z 26.12</b>: trening w domu jako miejsce domyślne, godzina startu i końca w domu, kratka sesji zrobionej w domu.</li>
        </ul>
        <h3>Następne</h3>
        <ul>
          <li><b>Domowe wersje sesji A, B, L1 i L2</b>, wykresy liczone po sprzęcie z miejsca, w którym trenujesz, oraz karty i filmy do nowych ćwiczeń. Czeka na odpowiedź autora planu na prośbę z działu „Trening w domu”.</li>
          <li><b>Twoje uwagi z telefonu</b> do tego, co doszło teraz (przełącznik, ekran Dziś w domu, kratka) i do niedzielnego check-inu.</li>
          <li><b>Przegląd całości i odbiór</b> tego etapu: ostatni krok planu budowy.</li>
          <li><b>Etap 3</b>: powiadomienia.</li>
        </ul>
        <h3>Znane ograniczenia</h3>
        <ul>
          <li>Ciężki dzień w domu to na razie „Dom D” (ok. 30 minut zamiast ok. 65), a lekki to walking pad i dead bug. Równoważność z siłownią wejdzie z dokumentem od autora planu.</li>
          <li>Cztery wykresy ćwiczeń w karcie Postęp dotyczą ćwiczeń z siłowni. Historię każdego ćwiczenia domowego otwiera dotknięcie jego wiersza na liście wyników pod wykresami.</li>
          <li>Pusty pas pod dolnym paskiem na Twoim iPhonie. Przyczyna do potwierdzenia (I1, I2).</li>
          <li>Jedna wizyta dziennie (Twoja decyzja B5). Dlatego wybór planu działa do startu wizyty.</li>
          <li>Dni wolnych jest najwyżej 3 w tygodniu. Tygodniowy wyjazd bez treningu zapisze się więc częściowo jako dni opuszczone, a po dwóch z rzędu zobaczysz ekran powrotu.</li>
          <li>Dzień, w którym ocena poranna pozwala odpocząć, jest zaliczony dopiero po dotknięciu „Odpoczywam dziś”. Bez tego jest opuszczony i nie da się go potem uzupełnić jako odpoczynku.</li>
          <li>Uzupełnić można najwyżej 28 ostatnich dni i tylko te, których aplikacja sama nie zapisała.</li>
          <li>Przegląd po 2 i 4 tygodniach obejmuje tylko tygodnie planu 1–4, a reguł o masie, talii i ciężarach aplikacja nie rozstrzyga sama (pierwsze pytanie w tym pliku).</li>
          <li>Wykresów opisanych w planie 5–16 (ciężar osobno dla domu i siłowni, porównanie końca bloków) jeszcze nie ma. Zaproponuję je, gdy ustawisz start tego planu.</li>
          <li>Po 12. tygodniu siatka zaczyna się od nowa i ukończonych 12 tygodni nie da się już obejrzeć. Do tego czasu zaproponuję, gdzie je pokazać.</li>
          <li>Karta Regularność liczy tygodnie od startu planu 1–4, a ekran Dziś w planie 5–16 od startu planu 5–16. Jeśli plan 5–16 zaczniesz później niż po czterech tygodniach, numery tygodni na tych dwóch ekranach się rozjadą.</li>
        </ul>
        <h3>Odłożone drobiazgi z przeglądu kodu</h3>
        <p class="maly">Drobne rzeczy, które zauważył niezależny sprawdzający przy kolejnych wersjach. Żadna nie zmienia treningu. Napisz numer, jeśli któraś ma wejść wcześniej. Pięć ostatnich doszło w tym wydaniu; jedną wcześniejszą (wiersz dowodu postępu dla spięć brzucha) poprawiłem przy okazji wykresów.</p>
        <ol>
          <li>„Wyłącz plan 5–16” działa od razu, bez pytania o potwierdzenie. Datę i tryb da się wpisać ponownie, a wcześniejsze dni w siatce zostają bez zmian.</li>
          <li>Nie da się zapisać RIR 0: przyciski mają 1–5+. Przyda się dopiero w tygodniu 15, przy ostatniej serii 0–1.</li>
          <li>Wskazówka o „tabliczce i numerze otworu” pojawia się także przy ławce.</li>
          <li>Szacunek czasu wizyty w planie 5–16 nie zależy od liczby serii, dopóki nie masz trzech własnych wizyt danej sesji.</li>
          <li>Jeśli po próbie planu 5–16 przesuniesz jego start na późniejszą datę, wizyty z tej próby mogą policzyć się do awansu poziomu w planie 1–4.</li>
          <li>Dwie sprawy czysto techniczne: porządek w plikach z tekstami planu dnia i dodatkowe testy superserii (cofnięcie serii, „Zrób później”, wznowienie wizyty).</li>
          <li>Wizyta, która trwa jeszcze po 4:00 rano, pokazuje swój dzień jako opuszczony, dopóki jej nie zakończysz.</li>
          <li>Jeśli ustawisz start planu na dzień odległy o dwa tygodnie albo więcej, passa i siatka są puste aż do tej daty.</li>
          <li>Zdanie celu zakończone znakiem zapytania albo napisane wielkimi literami wygląda na ekranie powrotu nieładnie.</li>
          <li>Liczba wizyt w Ustawieniach („Na tym telefonie”) liczy także dni uzupełnione ręcznie.</li>
          <li>Ekran powrotu nie ma nagłówka dla czytnika ekranu.</li>
          <li>W bazie bez zapisanego pierwszego dnia aplikacji wpis „nie było” mógłby stać się pierwszym dniem liczenia. Twoja baza ma ten zapis od pierwszej wersji, więc Ciebie to nie dotyczy.</li>
          <li>Ekran powrotu podaje sam dzień tygodnia także wtedy, gdy opuszczone dni były ponad tydzień temu (możliwe, gdy po nich były dni wolne). Czytelniejsza byłaby data.</li>
          <li>Arkusz dni wolnych nie ma testu w przeglądarce dla planu na tygodnie 5–16; jego reguły dla tego planu są sprawdzone testami reguł.</li>
          <li>Odmowa zapisu „Nie było” w dniu wolnym nie ma własnego testu po stronie zapisu. Tej pozycji nie ma w arkuszu, a siatka i tak zostawia taki dzień wolnym.</li>
          <li>Gdyby zapis przy przywracaniu nigdy się nie skończył, arkusz zostałby na „Przywracam…” do ponownego otwarcia aplikacji. Nie ma limitu czasu.</li>
          <li>Przywracanie przy zerwanym połączeniu z bazą danych i przy zaległym zapisie jest zabezpieczone w kodzie, ale nie ma własnego testu w przeglądarce.</li>
          <li>Kopia zrobiona w trakcie wizyty i przywrócona później nie ma własnego testu (wizyta w toku z kopii jest domykana jak każda inna).</li>
          <li>Arkusz przywracania nie porównuje numeru wersji aplikacji z kopii z wersją w telefonie; liczy się tylko wersja zapisu danych.</li>
          <li>Po dołożonej ciężkiej sesji arkusz „Poziom planu” pisze „4 z 3”. Liczba jest prawdziwa, tylko wygląda dziwnie.</li>
          <li>W planie podstawowym zdanie „Do zrobienia” w arkuszu poziomu może wymienić więcej dni, niż brakuje sesji.</li>
          <li>Arkusz „Poziom planu” nie widzi ciężkiej sesji wybranej na dziś, dopóki jej nie zrobisz: przez ten czas wymienia jeszcze następny dzień z kalendarza.</li>
          <li>Jeśli w ostatnią niedzielę planu na tygodnie 1–4 wybierzesz ciężką sesję, pierwszy poniedziałek planu 5–16 pokaże mimo to sesję A.</li>
          <li>W dniu, w którym zmienisz wariant planu (codzienny na podstawowy albo odwrotnie), „dzień po ciężkiej sesji” może zostać policzony według nowego wariantu.</li>
          <li>W dniu wolnym z planu, po wyborze ciężkiej sesji, karta pisze „plan z harmonogramu: Dziś wolne”. Zgrabniej byłoby „dzień wolny”.</li>
          <li>Tydzień starszy niż 16 tygodni, który nie ma zapisanego check-inu, nie ma wiersza na liście check-inów. Zapisane są na niej zawsze.</li>
          <li>Dopisek „aplikacja liczy od…” w check-inie jest nieścisły, gdy uzupełnisz tylko część dni sprzed instalacji: uzupełnione dni są liczone, a dopisek dalej podaje dzień instalacji.</li>
          <li>Szkic niezapisanego check-inu jest jeden. Wpis zaczęty w arkuszu innego tygodnia zastępuje poprzedni szkic.</li>
          <li>W planie 5–16 „Serie na partię” w tygodniu instalacji aplikacji pokazują plan na cały tydzień, a nie od dnia instalacji. Ciebie to nie dotyczy: aplikację masz od grudnia.</li>
          <li>Ciężka sesja dołożona z własnego wyboru nie podnosi planu w „Seriach na partię”, więc może tam stać na przykład „4 z 2”. Liczba jest prawdziwa.</li>
          <li>Starsza wersja aplikacji przyjęłaby kopię danych z nowym wpisem „Walking pad” i pokazała te dni jako opuszczone. Dotyczy tylko kopii zrobionej w nowej wersji i wczytanej na urządzeniu, które jeszcze się nie zaktualizowało; u Ciebie takiej sytuacji nie ma.</li>
          <li>Starszy wpis „W domu” z uzupełniania dni ma w siatce opis „walking pad”. Arkusz uzupełniania i lista wizyt piszą przy nim „w domu albo walking pad, starszy wpis”.</li>
          <li>Przegląd po 2 i 4 tygodniach wymienia ćwiczenia z siłowni jako „brak wizyt” w tygodniach domowych. To prawda; zmieni się razem z domowymi wersjami sesji.</li>
          <li>Wykresy czterech głównych ćwiczeń i wynik spięć brzucha w check-inie dotyczą ćwiczeń z siłowni. W domu check-in po prostu pomija wiersz o spięciach brzucha.</li>
          <li>Opisy w galerii systemu projektowego nie mają testu.</li>
        </ol>
        <h3>Jak to sprawdziłem</h3>
        <ul>
          <li>${e(SPRAWDZENIA.testy)}</li>
          <li>${e(SPRAWDZENIA.kryteria)}</li>
          <li>${e(SPRAWDZENIA.przeglad)}</li>
          ${SPRAWDZENIA.strona ? '<li>' + e(SPRAWDZENIA.strona) + '</li>' : ''}
          <li>Nowe i zmienione ekrany obejrzałem na zrzutach w trybie ciemnym i jasnym, w szerokości 440 i 375 punktów: Ustawienia z przełącznikiem, ekran Dziś w domu wieczorem i rano, dzień lekki z banerem dnia wolnego, dzień samego walking padu, arkusz „Plan na dziś”, ekran powrotu, sesję w domu z arkuszem „Zamień ćwiczenie”, kartę Regularność i arkusz uzupełniania dni. Na zrzutach wyłapałem trzy rzeczy, których testy nie widziały: opis wariantu planu „siłownia 7 dni” przy wybranym domu, puste miejsce po czwartej pozycji listy rzeczy w dniu walking padu i za ciasne tabele w tym pliku. Poprawiłem je.</li>
          <li>Kontrast napisów na dziesięciu ekranach trybu domowego zmierzyłem w obu trybach: 822 napisy, żaden poniżej progu czytelności.</li>
        </ul>
        <h3>Czego nie zweryfikowałem</h3>
        <ul>
          <li>Niczego na iPhonie. Z nowych rzeczy: przełącznika „Gdzie trenujesz”, ekranu Dziś w domu (czy przycisk i film pierwszego ćwiczenia mieszczą się nad dolnym paskiem), arkusza „Zamień ćwiczenie” i kratki sesji domowej. Z wcześniejszych: check-inu z klawiaturą i schowkiem, wykresów pod palcem, arkusza „Plan na dziś” z ciężką sesją, karty Regularność, ekranu powrotu, arkusza uzupełniania dni, arkusza dni wolnych i wyboru pliku przy przywracaniu kopii.</li>
          <li>Twojego sprzętu. Znam go z opisu i ze zdjęć ze sklepów; ocena zakupów i dobór ćwiczeń domowych wymagają oceny autora planu i Twojej próby.</li>
          <li>Tego, czy „Dom D” (ok. 30 minut) jest dla Ciebie wystarczającym ciężkim dniem na czas czekania na odpowiedź autora planu. Aplikacja liczy go do kolejki i do poziomu planu tak, jak mówią dokumenty; o to, czy tak ma zostać, pyta prośba.</li>
          <li>Liczb check-inu na Twoich prawdziwych danych. Testy używają danych przykładowych; pierwszy check-in pokaże, czy średnia masy, zaliczone dni i ciężkie sesje zgadzają się z tym, co pamiętasz. Jeśli nie, napisz, co się różni.</li>
          <li>Tego, czy wykresy pomagają Ci w decyzjach. Ich dobór pochodzi ze specyfikacji; ocenisz go po kilku tygodniach danych.</li>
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
          <li><b>Przycisk „Przywróć dane z kopii” jest wyłączony.</b> Pod nim stoi powód: trwa wizyta (dokończ ją albo usuń jej zapis) albo aplikacja działa bez zapisu danych po kłopocie z bazą (zamknij ją i otwórz ponownie).</li>
          <li><b>Aplikacja odrzuca plik kopii.</b> Pod przyciskiem stoi powód. „To nie jest plik kopii z tej aplikacji” znaczy, że wybrałeś inny plik: szukaj nazwy silownia-kopia-…json. „Kopia pochodzi z nowszej wersji” znaczy, że najpierw trzeba włączyć nową wersję aplikacji. Odrzucony plik niczego nie zmienia.</li>
          <li><b>Po „Przywróć dane z kopii” nie otwiera się wybór pliku.</b> Napisz mi, co się dzieje po dotknięciu. Tego miejsca nie mogłem sprawdzić na iPhonie.</li>
          <li><b>Przywróciłeś nie tę kopię.</b> Jeśli przed przywróceniem zrobiłeś kopię obecnych danych, przywróć ją tak samo. Bez niej wpisów, o których ostrzegał arkusz, nie da się odzyskać.</li>
          <li><b>Poziom planu wydaje się za niski.</b> Dotknij daty i tygodnia na górze ekranu Dziś: arkusz wymienia tygodnie, po których poziom został, i powód każdego.</li>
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
      { kiedy: '25.12.2026, wydanie 11', co: 'Twoje „Zacznij check-in”: niedzielny check-in tygodnia, wykresy w karcie Postęp i przegląd po 2 i 4 tygodniach. Nowe pytanie o regułę talii w przeglądzie; razem pięć. Lista moich wyborów Z73–Z102.' },
      { kiedy: '24.12.2026, wydanie 10', co: 'Poprawki po niezależnym przeglądzie kodu ciężkiej sesji z wyboru: arkusz „Poziom planu” nie pisze już, że kompletu nie będzie, gdy zamykają go tylko dni zaplanowane jako wolne; arkusz dni wolnych liczy dzień wolny z planu jako dzień, w który da się wybrać ciężką sesję; zdanie o jutrze zgadza się z tym, co aplikacja pokaże po zaznaczeniu objawów. Sześć drobiazgów odłożonych.' },
      { kiedy: '24.12.2026, wydanie 9', co: 'Twoje zgłoszenie ze zrzutem arkusza „Plan na dziś”: ciężką sesję z kolejki da się wybrać każdego dnia, także niezgodnie z kalendarzem, i jest wtedy zawsze w całości, niezależnie od oceny porannej. Zmieniona zasada przesuwania sesji z planu 5–16. Lista moich wyborów Z63–Z71.' },
      { kiedy: '24.12.2026, wydanie 8', co: 'Twoje „Poziom i kopia”: arkusz „Poziom planu” z wejściem z nagłówka ekranu Dziś i z karty Regularność, przywracanie danych z pliku kopii, przypomnienie o kopii po wizycie. Nowe pytanie o trening bez telefonu a awans; razem cztery.' },
      { kiedy: '23.12.2026, wydanie 7', co: 'Twoje „Zostaw próg tygodnia”: dzień wolny nie obniża progu tygodnia ukończonego, więc tydzień z trzema dniami wolnymi nie wchodzi do celu „10 z 12”. Pytanie zamknięte; zostały trzy.' },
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
  testy: 'Komplet testów przechodzi: 221 testów reguł planu, 320 sprawdzeń kolorów i 149 scenariuszy w przeglądarce. Treningu w domu pilnuje 15 testów reguł i 12 scenariuszy. Testy sprawdziłem też 83 celowymi usterkami w kodzie. Pierwsze podejście wykryło 80; do dwóch dopisałem brakujące sprawdzenia, a trzecia siedzi w zabezpieczeniu, które przy obecnych planach nie może zadziałać.',
  kryteria: 'Nowe zachowania mają testy: ustawienie miejsca i jego historia, plan dnia w obu planach, kratka sesji w domu, ekran powrotu, check-in z dopiskiem o sesjach w domu i przywrócenie kopii zrobionej przed tą wersją.',
  przeglad: 'Niezależny sprawdzający przejrzał zmianę przed wydaniem. Nie znalazł nic krytycznego. Jedną rzecz ważną poprawiłem, z testem, który najpierw nie przechodził: ekran powrotu po przerwie nazywał w domu sesje z siłowni („Sesja A nie odbyła się”) i gubił zdanie, z którego dnia wraca sesja. Poprawiłem też kilkanaście drobnych rzeczy, głównie zdań, które w domu mówiły o maszynie, wychodzeniu albo siłowni, i dopisałem testy tam, gdzie ich brakowało. Pięć drobiazgów odłożyłem; są na końcu listy wyżej. Sprawdzający porównał stary i nowy kod na 400 losowych zestawach danych: liczniki tygodnia, passa i tygodnie ukończone wyszły identycznie, zmieniły się tylko kratki sesji domowych. Poprawek po przeglądzie nikt niezależny nie czytał drugi raz; pilnują ich testy.',
  // Uzupełnia się po publikacji, wynikiem `tools/sprawdz-publikacje.mjs` i `tools/przejdz-strone.mjs`; puste zdanie nie trafia do pliku.
  strona: 'Strona projektu podaje wersję 2C.2: wszystkie 84 pliki aplikacji zgadzają się z wykazem, a przebieg pod prawdziwym adresem (pierwsze uruchomienie, praca bez sieci, sprawdzenie wersji, instrukcja instalacji) przeszedł 20 z 20 sprawdzeń.',
};
