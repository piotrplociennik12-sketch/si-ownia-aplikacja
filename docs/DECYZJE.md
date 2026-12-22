# Rejestr decyzji projektu

Każda sesja pracy z kodem zaczyna się od zera i nie pamięta poprzednich rozmów. Ten plik jest pamięcią projektu: zapisuje, co zostało ustalone, kiedy i dlaczego.

## Decyzje właściciela z 15.12.2026

| Nr | Temat | Decyzja |
|---|---|---|
| 1 | Wariant startowy | Codzienny; podstawowy zostaje planem powrotu. |
| 2 | Start planu | Pierwsza wizyta w środę 16.12.2026 (zadanie zero i Sesja A), bez czekania na aplikację. Środa–niedziela to rozruch, tydzień 1 liczy się od poniedziałku 21.12.2026. Potwierdzone 17.12.2026. |
| 3 | Powtórka tygodnia po fladze | Kalendarzowo: flaga w tygodniu N oznacza, że tydzień N+1 powtarza poziom N. |
| 4 | Flaga w wariancie codziennym | Wizyty lekkie skrócone przez 4 dni i powtórka tygodnia; wariant zmienia się tylko ręcznie. |
| 5 | Tydzień ukończony i awans | Licznik „tygodni ukończonych”: podstawowy co najmniej 2 z 3 ciężkich sesji, codzienny co najmniej 2 ciężkie i 5 z 7 wizyt. Awans na kolejny poziom planu: wszystkie ciężkie sesje i brak flagi. Potwierdzone 17.12.2026. |
| 6 | Wersja skrócona na żądanie (wcześniej nazywana trybem minimum) | Limit 2 dni w tygodniu. |
| 7 | Obwód ramienia i klatki | Co 4 tygodnie. |
| 8 | Cele w aplikacji | Cel procesowy „10 z 12 tygodni ukończonych” i trend w T01, T03, T04, T09. Masa i obwody tylko jako wykresy. |
| 9 | Przypomnienia o kreatynie i białku | Nie. |
| 10 | Zdjęcia | Maszyny w aplikacji; sylwetka w galerii telefonu. |
| 11 | Przypomnienia w MVP | Brak; od razu osobny etap z Web Push. |
| 12 | Paleta marki | Właściciel ustawia ją sam w panelu design mapy i dośle materiał źródłowy. Po wyborze kierunku A (17.12) paleta marki nie jest używana w tej aplikacji. |
| 13 | Repozytorium | `piotrplociennik12-sketch/si-ownia-aplikacja`. |
| 14 | Dokument przekazania w repo | Tylko wersja okrojona (`docs/SPEC.md`). |
| 15 | Hosting | GitHub Pages; jawność repozytorium nie przeszkadza. |
| 16 | Dostęp sieciowy środowiska | Konkretna lista hostów (YouTube, PubMed, dokumentacja platform). |
| 17 | Forma design mapy | Strona HTML ze składanym podglądem i kodem wyboru, projektowana według zasad Claude Design. Po kodzie wyboru: system projektowy jako strona-galeria w repozytorium, bez osobnej kanwy w Claude Design (założenie z planu etapu 2, bez sprzeciwu). |

## Kod wyboru: komplet 20 decyzji (17.12.2026)

```
1A 2C 3C 4A 5D 6C 7D 8B 9C 10A 11D 12A 13B 14B 15B 16C 17B 18B 19A 20B P#9F1239
```

To jest opis aplikacji, którą budujemy w etapie 2. Litera P niesie odcień akcentu.

| Nr | Decyzja | Wariant | Jak zapadła |
|---|---|---|---|
| 1 | Kierunek wizualny | A. Nocna siłownia, akcent bordo `#9F1239` | 15.12 „pewnie” A; 16.12 wybór bordo w panelu odcieni („ten zostaje”). *Odczytanie: wskazanie odcienia w panelu kierunku A potwierdza kierunek.* |
| 2 | Tryb kolorów | C. Jak w telefonie | 17.12 „Tryb auto”, po planszy pokazującej bordo w trybie ciemnym i jasnym. |
| 3 | Typografia | C. Tablica wyników (Barlow Condensed i Barlow) | 17.12 „Rekomendacje wszędzie”. |
| 4 | Ekran „Dziś” | A. Karta wizyty | jw. |
| 5 | Siatka aktywności | D. Stos 12 tygodni | jw. |
| 6 | Prowadzenie sesji | C. Hybryda | jw. |
| 7 | Zapis serii | D. Hybryda | jw. |
| 8 | Dostęp do filmu | B. Arkusz od dołu | jw. |
| 9 | Timer przerwy | C. W miejscu przycisku | jw. |
| 10 | Ton komunikatów | A. Rzeczowy trener | jw. |
| 11 | Informacja po wizycie | D. Kratka i dowód | jw. |
| 12 | Nawigacja | A. Pasek czterech kart | jw. |
| 13 | Animacja i haptyka | B. Umiarkowana | jw. |
| 14 | Mechanika passy | B. Nigdy dwa razy z rzędu | jw. |
| 15 | Ocena poranna | B. Jedenaście przycisków | jw. |
| 16 | Wyjście z domu | C. Odliczanie i lista | jw. |
| 17 | Maszyna zajęta | B. Zajęta? | jw. |
| 18 | Skala w trakcie sesji | B. Większa w sesji | jw. |
| 19 | Ekran powrotu | A. Pełny ekran | jw. |
| 20 | Wersja skrócona na żądanie | B. „Nie mam dziś siły” | jw. |

Decyzje 3–20 właściciel przyjął jednym zdaniem „Rekomendacje wszędzie” 17.12.2026, po otrzymaniu pliku z planszami (każda decyzja na stronie, warianty obok siebie w jego wyglądzie) i tabeli rekomendacji. Wcześniej, 15 i 16.12, dwa razy nie odpowiedział na pytanie o przyjęcie rekomendacji bez plansz.

Ustalenia są też w kodzie: `USTALONE` w `etap-1/src/app.js`. Design mapa i prototyp startują od nich, a mapa opisuje je słowem „ustalone” i służy już tylko do porównań. Zmiana ustalenia wymaga decyzji właściciela i wpisu w obu miejscach.

Co wynika z pomiaru dla bordo. Na jasnym tle bordo spełnia wszystkie progi bez poprawek (biały napis na przycisku 8,0:1, przycisk do karty 8,0:1). Na granatowej czerni trybu ciemnego jest za ciemne: 2,5:1 do tła i 2,2:1 do karty, a kontrolka potrzebuje 3:1. Dlatego w trybie ciemnym:

- główny przycisk zostaje bordowy i dostaje obrys w kolorze tekstu;
- kratki siatki, paski postępu i łuk timera mają jaśniejszą czerwień tej samej barwy, `#C53D56` (3,2:1 do pustej kratki);
- tekst w kolorze akcentu ma `#E85E73` (4,6:1 na przycisku).

Rekomendacją był karmin `#E11D48`, który w trybie ciemnym obywa się bez tych poprawek; właściciel wybrał bordo, znając tę różnicę z opisu w panelu. Wybór zapadł na podglądzie w trybie jasnym, dlatego 16.12 dostał planszę z oboma trybami; dzień później wybrał tryb „jak w telefonie”, więc wygląd ciemny zobaczy wieczorem, jeśli iPhone przełącza wygląd sam. Ostrzeżenia w kierunku A są bursztynowe, żeby nie myliły się z akcentem.

Dane do projektu: iPhone 17 Pro Max, iPad Pro M4, bez zegarka; słuchawki z muzyką i YouTube Premium; zasięg na sali dobry; wyjście 21:50, na miejscu 22:10; zdanie celu na ekran powrotu ma przypominać o sylwetce do zdjęć i modelingu.

## Etap 2: plan zaakceptowany (17.12.2026)

Właściciel zaakceptował `docs/etap-2/PLAN.md` słowami „Akceptuję plan”. Zgodnie z treścią pytania oznaczało to też odpowiedź A w siedmiu pytaniach z planu. Budowa idzie punktami kontrolnymi 2A, 2B i 2C; postęp jest w `docs/etap-2/POSTEP.md`.

| Nr | Pytanie | Decyzja (A) |
|---|---|---|
| 1 | Od kiedy liczą się tygodnie planu | Tydzień z 16.12.2026 to rozruch i nie wchodzi do 12 tygodni. Tydzień 1 to 21–27.12.2026. |
| 2 | Awans a tydzień ukończony | Dwa progi. Awans na kolejny poziom: wszystkie ciężkie sesje tygodnia i brak flagi. Tydzień ukończony (cel „10 z 12”): w codziennym co najmniej 2 ciężkie i 5 z 7 wizyt, w podstawowym co najmniej 2 z 3 ciężkich. |
| 3 | Filmy | Lista zweryfikowana w etapie 1 (`data/filmy.json`). W karcie ćwiczenia da się podmienić film na własny odnośnik. |
| 4 | Zamienniki | Ta sama funkcja mięśnia. Serie i RIR z pozycji planu, zakres powtórzeń i przerwa z wiersza zamiennika. Suwnicę zastępuje para prostowanie i uginanie nóg po 1 serii. |
| 5 | Nowy sprzęt domowy | Dom D zostaje jak w planie do końca 4. tygodnia. |
| 6 | Wizyty sprzed aplikacji | Prosty wpis wsteczny: dzień i rodzaj wizyty (pełna, skrócona, opuszczona), bez serii. Ostatnie ciężary wpisuje się przy pierwszej sesji w aplikacji. |
| 7 | Gałąź główna | Etap 1 scalony do `main` 17.12.2026. Kolejne scalenia po odbiorze punktów kontrolnych. |

Założenia, którym właściciel się nie sprzeciwił: iOS 26 albo nowszy; system projektowy jako strona-galeria w repozytorium (bez osobnej kanwy w Claude Design); przewidywany czas wizyty 65 minut do czasu trzech własnych wizyt; zdanie celu i godzina wyjścia jako ustawienia; aplikacja sama pobiera nową wersję; praca na gałęzi `claude/etap-2-aplikacja`.

Strona projektu działa od 18.12.2026: właściciel upublicznił repozytorium i włączył GitHub Pages z gałęzi `gh-pages`. Narzędzia sesji nie mają dostępu do tych ustawień, więc każdą ich zmianę robi właściciel.

Sprawdzenie przed zmianą widoczności na publiczną (18.12.2026): pliki repozytorium nie zawierają danych osobowych ani zdrowotnych, ale pierwszy commit („Initial commit” z 15.12.2026, utworzony na GitHubie przy zakładaniu repozytorium) ma w polu autora prywatny adres e-mail właściciela. Decyzja właściciela z 18.12.2026: adres zostaje, historii nie przepisujemy. Nie wracaj do tego tematu bez jego prośby.

## Decyzje z budowy: punkt kontrolny 2A (18.12.2026)

Reguły, których plan ani specyfikacja nie rozstrzygały. Właściciel potwierdził 18.12.2026 wszystkie ustawienia, z którymi aplikacja została zbudowana („Zostają rekomendacje”). Zmiana którejkolwiek wymaga jego decyzji.

| Nr | Pytanie | Ustalenie | Odrzucona alternatywa |
|---|---|---|---|
| B1 | Ciężka sesja przerwana w trakcie | Przerwana przed połową serii wraca na następny ciężki dzień; po połowie kolejka idzie dalej. | Każda niepełna sesja wraca albo żadna nie wraca. |
| B2 | Zaokrąglenie bazy oceny porannej | Średnia z 4 ocen zaokrąglona do całości, połówki w dół (2,5 daje 2), czyli korekta włącza się wcześniej. | Połówki w górę albo baza z jednym miejscem po przecinku. |
| B3 | „4 dni po objawach” | Dzień z flagą jest pierwszym z czterech. | Cztery dni po dniu z flagą. |
| B4 | Dom D zrobiony zamiast ciężkiej sesji | Liczy się do kolejki i awansu. Wybór Dom D w aplikacji dochodzi w 2B. | Nie liczy się. |
| B5 | Druga wizyta tego samego dnia | Aplikacja prowadzi jedną wizytę dziennie. | Osobny wpis walking padu obok wizyty. |
| B6 | Numer alarmowy w zasadach bezpieczeństwa | Aplikacja pokazuje teksty z planu i dopisek „Objawy z tej listy zgłoś lekarzowi”. | Dopisek o numerze 112. |
| B7 | Nazwa na ekranie głównym i ikona | „Siłownia”, ikona ze schodami z kratek siatki. | Inna nazwa albo znak. |
| B8 | Punkt odniesienia dla podpowiedzi „ciężar o jeden poziom wyżej” | Ostatnia wizyta tej samej sesji (A z A, L1 z L1). Warunek „górna granica we wszystkich seriach” liczy serie, które były wtedy w planie. | Ostatnia wizyta z tym ćwiczeniem, jakakolwiek była; albo tyle serii, ile ma plan na dziś. |
| B9 | Ćwiczenie bez dokładanego ciężaru po górnej granicy we wszystkich seriach | Bez podpowiedzi. Aplikacja pokazuje ostatni wynik i nie zmienia liczby powtórzeń. | Tekst podany przez właściciela. |

Do wiadomości: seria pamięta, czy RIR został wpisany, czy jest domyślny z planu (pole `rirWpisany`), żeby wykresy mogły to później rozróżnić. Doszło ustawienie „Najbliższa ciężka sesja” (A albo B), bo pierwsze wizyty odbyły się bez aplikacji; działa do pierwszej zapisanej ciężkiej sesji. Korekty z oceny porannej (plan miał je w kroku B2) działają już w 2A, bo silnik planu liczy je razem z resztą; przycisk „Nie mam dziś siły” dojdzie w 2B.

## Ustalenia z 22.12.2026

Właściciel używa aplikacji na iPhonie (zrzut z wtorku tygodnia 1). Jego wiadomość z tego dnia zawiera jedną zasadę stałą, jedną prośbę o funkcję i jedno pytanie.

- **Zasada stała: jeden plik „Pod ręką”.** Po każdej dłuższej sesji i po każdym zamkniętym wątku właściciel dostaje jeden plik, w którym jest wszystko, do czego ma się odnieść, zapoznać się albo podjąć decyzję: bez odsyłania do podfolderów i wcześniejszych rozmów, razem z adresami i dostępami. Realizacja: prywatny artefakt „Siłownia: pod ręką” składany z `pod-reka/tresc.mjs` (zasady w `CLAUDE.md`).
- **Prośba: wybór planu danej wizyty** (dom albo siłownia, różna długość). Projekt i pytania czekają na odpowiedź właściciela; nic nie jest zbudowane.
- **Pytanie: czy krótki plan wizyty L1 to błąd.** Nie: wtorek w wariancie codziennym jest dniem lekkim. Źródła (dokument przekazania i oba dokumenty planu) nie zawierają listy równoważnych planów jednej wizyty z wyborem długości albo trudności; zawierają wersję skróconą, korekty z oceny porannej i odpowiedniki domowe (Dom D, walking pad z dead bugiem).

Decyzja robocza Claude (do odwołania przez właściciela): raport z telefonu po punkcie 2A przestaje być warunkiem dalszej budowy, bo właściciel używa aplikacji i prosi o kolejną funkcję. Punkt 2B rusza po jego odpowiedzi na decyzję o wyborze planu.

## Pytania, które wyszły w budowie

Tu trafiają nowe reguły, których plan ani specyfikacja nie rozstrzygają. Aplikacja ma dla każdej ostrożne ustawienie domyślne, a lista idzie do właściciela przy odbiorze punktu kontrolnego. Po potwierdzeniu pytanie przechodzi do tabeli decyzji.

Stan na 22.12.2026: cztery decyzje czekają na właściciela w pliku „Pod ręką” (treść i opcje w `pod-reka/tresc.mjs`).

| Nr w pliku | Pytanie | Rekomendacja | Bez odpowiedzi |
|---|---|---|---|
| D1 | Czy budować wybór planu na dziś z tego, co plan już definiuje | Tak, teraz; nowe plany dojdą do listy później | Wybór planu nie powstaje, reszta 2B czeka |
| D2 | Czy właściciel dopisuje nowe plany wizyt (np. dłuższą wizytę lekką) | Na razie nie; powrót przy przeglądzie po 2 tygodniach | Plan bez zmian |
| D3 | Godzina końca wizyty po planowej godzinie wyjścia | Liczyć od bieżącej chwili | Zostają planowe godziny |
| D4 | Przesunięcie gałęzi głównej na aktualny stan | Zgoda | Gałąź główna bez zmian |

Do tego dwie informacje z telefonu: wersja iOS i wiersz „Ekran” z Ustawień aplikacji (diagnoza pustego pasa pod dolnym paskiem).

## Czeka na potwierdzenie właściciela

Stan na 17.12.2026: wszystkie pozycje z etapu 1 zostały potwierdzone odpowiedziami na pytania z planu etapu 2 albo przyjęte jako założenia. Do obejrzenia przez właściciela zostaje 14 filmów ze średnią pewnością (`docs/etap-1/04-filmy.md`); może je podmieniać w aplikacji.

## Założenia przyjęte bez sprzeciwu (15.12.2026)

1. Ciężkie sesje idą kolejką A, B, A…; wizyty lekkie są przypisane do dni tygodnia i ich się nie nadrabia.
2. Doba kończy się o 4:00. Osobno liczony jest tydzień kalendarzowy i poziom planu 1–4. Po poziomie 4 przegląd i powtarzanie poziomu 4.
3. Baza oceny porannej to średnia z pierwszych 4 ocen, stała, z ręcznym „ustal od nowa”. Bez bazy lub wpisu plan idzie bez korekt.
4. „−1 seria” nie schodzi poniżej jednej. Wersja skrócona to bieżnia 15–20 min i 1 seria pierwszego ćwiczenia brzucha z dzisiejszej wizyty. Odpoczynek wynikający z reguły zalicza dzień.
5. Obciążenie w kg albo jako numer otworu, powtórzenia albo sekundy, RIR domyślnie z planu. Ustawienie maszyny (numer otworu) i zdjęcie maszyny wchodzą do MVP.
6. Warianty sprzętowe tego samego ćwiczenia mają osobną historię i progresję; film dobierany do wariantu.
7. Podpowiedź progresji brzmi „o jeden poziom”. Dom D: tygodnie 1–2 dolna liczba serii i RIR 3, tygodnie 3–4 górna i RIR 2.
8. Seria rozgrzewkowa to nieliczony krok przed pierwszym ćwiczeniem sesji oraz klatki, pleców i nóg.
9. Plan podstawowy: wtorek w tygodniach 3–4 domyślnie Dom D (jeśli tygodnie 1–2 bez flagi); niedziela bez wpisu to dzień wolny.
10. Masa wpisywana przy ocenie porannej; check-in sam liczy średnią, wizyty i najwyższą ocenę.
11. Powolne wstawanie przypominane po T12, T09 na wyciągu, T15, T18, T19; schłodzenie po każdej bieżni.
12. Mechanika passy, kodowanie stanów dnia i moment pokazania ekranu powrotu są decyzjami w design mapie.
13. iPad dostaje ten sam układ, bez synchronizacji.

## Słownik

Jedna rzecz ma jedną nazwę w interfejsie, w kodzie i w dokumentach.

| Słowo | Znaczenie |
|---|---|
| wizyta | Jedno wyjście na siłownię albo trening w domu. Przyciski mówią „Zaczynam wizytę” i „Zakończ wizytę”. |
| Sesja A, Sesja B, Wizyta L1, Wizyta L2, Dom D | Nazwy własne zestawów ćwiczeń z planu. |
| wersja skrócona | Bieżnia 15–20 min i 1 seria pierwszego ćwiczenia brzucha. Uruchamia ją reguła oceny porannej albo właściciel (na żądanie, z rezerwą 2 dni w tygodniu). |
| seria | Seria ćwiczenia. Ciąg zaliczonych dni to passa, nigdy „seria”. |
| ustawienie maszyny | Numer otworu albo pozycji, zapisywany przy pierwszej wizycie. Obejmuje siedzisko, ale też wyciąg, który siedziska nie ma. |
| poziom planu | Wiersz progresji 1–4. Tydzień kalendarzowy liczy się osobno, a wiersz 0 siatki to rozruch. |

## Decyzje techniczne etapu 1

| Decyzja | Uzasadnienie |
|---|---|
| Design mapa i prototyp korzystają z jednego silnika makiety (`etap-1/src/app.js`). | Podgląd w mapie i prototyp nie mogą się rozjechać; wybrany zestaw wariantów od razu staje się klikalny. |
| Strony etapu 1 są budowane skryptem do pojedynczych plików HTML. | Jeden plik da się otworzyć z dysku, wysłać i opublikować gdziekolwiek. |
| Bez frameworka i bez zależności w etapie 1. | Mniej rzeczy do zrozumienia i utrzymania; wybór technologii aplikacji zapadnie w etapie 2. |
| Kroje pisma są wbudowane w strony (`etap-1/src/kroje/`, przygotowuje je `tools/kroje.py`). | Strona nie pobiera niczego z sieci poza filmem po dotknięciu, więc wygląda tak samo bez zasięgu. Licencje: `etap-1/src/kroje/LICENCJE.md`. |
| Kolory jako tokeny z automatycznym testem kontrastu (`tools/kontrast.mjs`). | Dostępność jest sprawdzana skryptem, a nie oceniana na oko. |
| Stany dnia w siatce różnią się kształtem, nie samą barwą; każda kontrolka z wypełnieniem ma obrys. | Wymóg WCAG 1.4.1 i 1.4.11, potwierdzony pomiarem w recenzji. |
| Odcienie akcentu (napis na przycisku, tekst, wypełnienia, obrys) wylicza z jednego koloru funkcja `Paleta.akcent` w `etap-1/src/paleta.js`. | Właściciel wybiera jeden kolor, a normy kontrastu są spełnione z konstrukcji w obu trybach; test sprawdza wszystkie odcienie z panelu. |
| Jaśniejszy albo ciemniejszy odcień akcentu powstaje przez zmianę jasności w przestrzeni OKLCH, przy tej samej barwie i nasyceniu. | Mieszanie z kolorem tekstu dawało z bordo przygaszony róż; teraz wychodzi jaśniejsza czerwień tej samej barwy. Odporność sprawdza `tools/test-paleta.cjs` (13 akcentów × 12 teł). |
| Tokeny akcentu kierunku A w `tokens.css` są wynikiem `Paleta.akcent` dla bordo, a test regresji porównuje jedno z drugim. | Prototyp otwarty bez kodu i podgląd w mapie nie mogą pokazać różnych odcieni. |
| Stan wyjściowy mapy i prototypu to rekomendacje z nałożonymi ustaleniami właściciela (`USTALONE` w `etap-1/src/app.js`). Nowe ustalenie nadpisuje wybór zapisany wcześniej w przeglądarce. | Mapa ma pokazywać to, co już zdecydowano, a prototyp otwarty bez kodu ma wyglądać tak, jak wybrał właściciel. |
| Plansze decyzji (wszystkie warianty jednej decyzji obok siebie) generuje `tools/plansze-decyzji.cjs`. | Właściciel decyduje szybciej z obrazu w rozmowie niż z przeklikiwania mapy; plansze da się odtworzyć po każdej zmianie makiety. |
| Zapis wizyty jest trzymany per pozycja planu, a każda seria pamięta swoje ćwiczenie, wariant, ciężar, powtórzenia i RIR. | To zalążek płaskiej tabeli serii pod eksport do arkusza; zamiana ćwiczenia w trakcie nie gubi ani nie dubluje serii. |
| Po ostatniej serii ćwiczenia ekran od razu należy do następnego, a przerwa biegnie dalej. | „Zajęta?”, film i ustawienie mają dotyczyć maszyny, do której się idzie. |
| Wizytę kończy świadomy krok „Zakończ wizytę”; stan „zrobione” liczy się z zapisanych serii, nie z pozycji na liście. | Niepełna wizyta nie może zostać pokazana jako zrobiona. |
| Działanie, które kasuje zapis wizyty, wymaga drugiego dotknięcia; skończona wizyta zostawia tekstową kopię zapisu w pamięci telefonu. | To jedyne działania, których „Cofnij” nie odwróci. |
| Test regresji w przeglądarce bez interfejsu (`tools/test-etap1.cjs`). | Zachowania wyłapane przez recenzję są sprawdzane automatycznie przy każdej zmianie. |
| Karty ćwiczeń generowane skryptem z dokumentu planu. | Tekst kart nie jest przepisywany ręcznie, więc nie powstają różnice względem planu. |
| Praca na gałęzi `claude/etap-1-design-mapa`. | Gałąź główna zmienia się dopiero po akceptacji właściciela. |

## Recenzja etapu 1 (15.12.2026)

Niezależna recenzja znalazła 7 problemów wysokiej wagi i kilkadziesiąt mniejszych. Opis, pomiary i lista poprawek są w `docs/etap-1/06-recenzja.md`, a pełny raport recenzenta w `docs/etap-1/zrodla-recenzja.md`.
