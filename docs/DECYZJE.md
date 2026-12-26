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
| 7 | Gałąź główna | Etap 1 scalony do `main` 17.12.2026. Kolejne scalenia po odbiorze punktów kontrolnych. Za zgodą właściciela z 26.12.2026 („Porządek na GitHubie: tak, zaktualizuj”) `main` przesunięta na stan gałęzi roboczej z wersją 2C.3; dalsze zmiany `main` nadal tylko za jego zgodą. |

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
- **Prośba: wybór planu danej wizyty** (dom albo siłownia, różna długość). Zbudowany tego samego dnia w wersji 2B.1; opis w dziale „Plan 5–16 i wybór planu na dziś”.
- **Pytanie: czy krótki plan wizyty L1 to błąd.** Nie: wtorek w wariancie codziennym jest dniem lekkim. Źródła (dokument przekazania i oba dokumenty planu) nie zawierają listy równoważnych planów jednej wizyty z wyborem długości albo trudności; zawierają wersję skróconą, korekty z oceny porannej i odpowiedniki domowe (Dom D, walking pad z dead bugiem).

Decyzja robocza Claude (do odwołania przez właściciela): raport z telefonu po punkcie 2A przestaje być warunkiem dalszej budowy, bo właściciel używa aplikacji i prosi o kolejną funkcję.

## Plan 5–16 i wybór planu na dziś (22.12.2026, wieczorem)

Właściciel przysłał trzy dokumenty: „Plan treningowy — tygodnie 5–16 (plany właściwe)” (najnowszy, status w dokumencie: propozycja do akceptacji) oraz oba plany tygodni 1–4. Jego polecenie: „Najpierw je przetraw, następnie buduj. Poprawki po zbudowaniu”. To zamyka dwie decyzje z pierwszego wydania pliku „Pod ręką”:

- **D1 (wybór planu na dziś): zbudowany**, bez czekania na osobną odpowiedź. Wersja 2B.1.
- **D2 (nowe plany wizyt): odpowiedzią jest plan 5–16.** Plany 1–4 w przysłanych plikach są identyczne z kopią, z której powstały dane aplikacji (różni się tylko nagłówek z datą), więc ich dane zostają bez zmian.

Dokumenty źródłowe nie są częścią repozytorium (zawierają dane osobowe). Do repozytorium trafiają tylko dane pochodne: `data/plan-5-16.json` (generuje `tools/plan-5-16-z-dokumentu.py`) i karty T23–T31 w `data/cwiczenia.json` (generuje `tools/karty-z-planu.py --dopisz`).

### Co zostało zbudowane

- **Wybór „Plan na dziś”.** Pod przyciskiem „Zaczynam wizytę” jest odnośnik „Inny plan na dziś”. Arkusz ma dwie kontrolki: *co robisz* (plan z harmonogramu, wersja skrócona, a zależnie od dnia walking pad zamiast Dom D albo sesja rdzenia przesunięta na dziś) i *gdzie* (siłownia albo dom). Wybór dotyczy jednego dnia, działa do startu wizyty i da się go cofnąć („Jak w planie”). Start wizyty z harmonogramu to nadal jedno dotknięcie.
- **Dom w planach 1–4.** Sesję ciężką zastępuje Dom D (zachowuje miejsce w kolejce), wizytę lekką walking pad 20–40 min i dead bug. Oba zamienniki są w dokumentach planu.
- **Plan 5–16.** Trzy bloki po 4 tygodnie z tygodniem deload, sesje rdzenia A, B, C w kolejce, dodatek D, wizyty lekkie L1–L4, tryby 3×, 4× i codzienny, 14 slotów z wariantami na siłownię i do domu, superseria w sesji C. Działa od poniedziałku, który właściciel ustawi w Ustawieniach jako start tygodnia 5, w wybranym przez niego trybie; bez tych dwóch ustawień aplikacja prowadzi planem 1–4.
- **Pierwszeństwo reguły oceny porannej.** Gdy reguła skraca dzień, lista wyboru pokazuje tylko to, co z niej wynika.
- **Zapis.** Wizyta i każda seria mają pola `plan` i `miejsce`, a w planie 5–16 także `slot`, `kategoria`, `blok`, `tydzienBloku`, `trybTygodnia` (pod płaską tabelę eksportu).

### Otwarte w samym planie 5–16

Dokument oznacza te rzeczy jako nieustalone i aplikacja ich nie uzupełnia: data startu tygodnia 5 i tryb startowy (ustawia je właściciel w aplikacji), filmy do kart T23, T24, T25, T26 i T31, maszyna do wyciskania nad głowę (po zadaniu zero), marszobieg w rozgrzewce, plan po tygodniu 16.

### Założenia przyjęte przy budowie, do poprawek właściciela

Rzeczy, których dokumenty nie rozstrzygają, a aplikacja musi coś zrobić. Każde jest w jednym miejscu kodu i ma test. Właściciel dostaje je w pliku „Pod ręką”; po jego odpowiedzi przechodzą do tabeli decyzji albo są poprawiane.

| Nr | Założenie | Skąd |
|---|---|---|
| Z1 | Ocena poranna w planie 5–16 działa jak w planach 1–4. Sesje rdzenia i dodatek D idą regułą sesji ciężkiej: baza + 2 to o serię mniej i RIR + 1; baza + 3 albo objawy to w trybie codziennym wersja skrócona, a w trybach 3× i 4× walking pad 15–20 min albo odpoczynek. Wizyty L idą regułą wizyty lekkiej. | Dokument 5–16 pomija uwagi zdrowotne; zdjęcie ochrony byłoby zmianą na gorsze. Rozróżnienie trybów odpowiada planom codziennemu i podstawowemu. |
| Z2 | Wersja skrócona w planie 5–16: bieżnia (w domu walking pad) 15–20 min i 1 seria pierwszego ćwiczenia brzucha. | Definicja z planu 1–4; każda sesja 5–16 zaczyna się od brzucha. |
| Z3 | Dzień bez sesji w planie 5–16: opcjonalny walking pad 20–40 min, 4–5,5 km/h. | Dokument mówi tylko „walking pad opcjonalnie”; parametry z planu 1–4. |
| Z4 | Dead bug (T18) w kategorii stabilizacji: 8–10 powtórzeń na stronę. | Tabela kategorii podaje tylko T11 i T19; wartość z planu 1–4. |
| Z5 | Zakres powtórzeń w domu: od dolnej granicy kategorii (nie mniej niż 8) do 30. Dotyczy sesji robionej w domu oraz wariantu domowego bez dokładanego ciężaru (pompki, odwrotne spięcia) wziętego na siłowni; wariant domowy z hantlem wzięty na siłowni zostaje przy zakresie siłownianym. | Reguła równoważności: „dopuszczalne 8–30”. |
| Z6 | Sesja C w domu bierze drugi wariant slotu tam, gdzie A bierze pierwszy: wyciskanie hantli na podłodze zamiast pompek, wiosłowanie hantlem zamiast pullovera. | „Inny wariant niż w A”. |
| Z7 | Po tygodniu 16 aplikacja mówi, że plan jest ukończony, i powtarza blok 3 w tym samym rytmie: trzy tygodnie robocze i deload. (Pierwsza wersja powtarzała bez końca tydzień 15; zmienione po przeglądzie, żeby deload nie zniknął.) | Plan po tygodniu 16 jest otwarty. |
| Z8 | Tydzień planu 5–16 jest ukończony od 2 sesji rdzenia (na razie napis w Regularności; passa dojdzie w kroku B1). | „Tydzień minimalny”. |
| Z9 | Przypomnienie o powolnym wstawaniu także po T23, T24, T25, T26, T29 i T31; schłodzenie po bieżni w wizytach L jak w planie 1–4. | Zasada z planów 1–4: „z ławki, maszyny i podłogi wstawaj powoli”. |
| Z10 | Superseria: przerwa po serii bicepsa 60 s (plan: 30–60 s), po serii tricepsa 90 s. | Aplikacja wszędzie bierze górną granicę przerwy. |
| Z11 | Dane planu 5–16 powstały z dokumentu, bo pliku JSON wspomnianego w dokumencie nie było wśród przysłanych. Zgodność sprawdzają tabele objętości z dokumentu: 3 tryby × 12 tygodni × 11 partii. | — |
| Z12 | Blok 3, tydzień 3, kategorie ISO i ABS: serie przed ostatnią mają RIR 1, ostatnia 0–1. Przy ćwiczeniu stoi dosłownie warunek z planu („tylko na maszynie lub z bezpiecznym odłożeniem ciężaru”); w wersji skróconej i po korekcie „o serię mniej” dopisku nie ma. | Tabela podaje tylko „0–1 w ostatniej serii”; warunek jest w regułach planu. |
| Z13 | Zamiennik wizyty L w domu (plany 1–4): walking pad 20–40 min i dead bug, 1 seria na poziomach 1–2, 2 serie na poziomach 3–4. | Plan: „walking pad 20–40 min i T18 dead bug, 1–2 serie”. |
| Z14 | Siatka: sesja rdzenia zrobiona dzień później, w dniu bez sesji, nie zostawia dnia opuszczonego. | Plan pozwala przesuwać dni sesji. |
| Z15 | Po sesji rdzenia zrobionej dzień wcześniej dzień rdzenia przejmuje wczorajszą, niezrobioną wizytę lekką albo dodatek, a gdy takiej nie było, jest dniem bez sesji. Od 23.12.2026 właściciel może przejętą wizytę zamienić ręcznie na dzień bez sesji. | „Między sesjami rdzenia co najmniej 1 dzień przerwy albo lekka wizyta L”. |
| Z16 | Sesja zrobiona w domu ma w siatce stan „dom, walking pad”; do kolejki liczy się jak sesja ciężka. | Tak dotąd działał Dom D. |
| Z17 | Zamiana wariantu w slocie działa na bieżącą wizytę; stałym wariantem sesji robi go przełącznik „Zapamiętaj ten wariant”. | Jednorazowa zamiana (zajęta maszyna) nie powinna przestawiać planu na kolejne tygodnie, a plan każe trzymać wariant w obrębie bloku. |
| Z18 | Rezerwa wersji skróconej na żądanie: 2 dni w tygodniu liczonym od poniedziałku. Wersja skrócona z reguły oceny porannej rezerwy nie zużywa. | Plan etapu 2 (17.12.2026) podaje samą liczbę. |
| Z19 | Sesję rdzenia można przesunąć na dzień, na który nie wypada, tylko gdy ani wczoraj, ani dziś jej nie było. **Uchylone 24.12.2026:** sesję rdzenia można wybrać każdego dnia (Z63–Z67). | Reguła przełączania z planu. |
| Z20 | Seria rozgrzewkowa w planie 5–16: przed pierwszym ćwiczeniem sesji oraz pierwszym ćwiczeniem klatki, pleców i nóg. | Jak założenie 8 z 15.12.2026. |
| Z21 | Czas wizyty to środek przedziału z planu (osobno siłownia i dom), potem średnia z własnych wizyt. Tydzień deload nie skraca tego szacunku. | Jak w planach 1–4. |
| Z22 | W sesji C bok barków i triceps mają ten sam wariant domyślny co w sesji A (potwierdzone 23.12.2026; wznosy na wyciągu zostają jako alternatywa, dipy z asystą są wyłączone). | Tabela sesji C zaznacza „inny wariant niż w A” tylko przy brzuchu, klatce i plecach; reguła ogólna planu mówi o różnych wariantach A i C. Do decyzji właściciela. |
| Z23 | Slot „plecy – wiosłowanie” ma na siłowni oba ustawienia karty T04: maszynę i wyciąg dolny. | Dokument wymienia „T04”, a karta T04 opisuje oba ustawienia. |
| Z24 | Zmiana trybu tygodnia działa od dnia zmiany. Wcześniejsze dni zostają przy trybie, który wtedy obowiązywał (historia trybów w ustawieniu `plan516Tryby`). | Plan: „zmiana trybu od dowolnego tygodnia; numer tygodnia, blok i parametry zostają”. |
| Z25 | Plan 5–16 włączony ponownie z nową datą zaczyna kolejkę od sesji A: liczą się wizyty od daty startu. | Wcześniejsza próba planu nie powinna przestawiać jego pierwszego tygodnia. |
| Z26 | Kolejka A, B, C jest ciągła między tygodniami; „tydzień minimalny” (dwie sesje rdzenia) jest progiem ukończenia tygodnia, nie zerowaniem kolejki. | Dokument zawiera obie reguły: kolejkę i tydzień minimalny. |
| Z27 | „Zrób później” na ćwiczeniu z superserii wyłącza naprzemienność do końca wizyty: para idzie zwykłymi seriami z przerwą 90 s. | Inaczej aplikacja po każdej serii odsyłałaby do zajętego sprzętu. |
| Z28 | Plan 5–16 jest w aplikacji mimo statusu „propozycja do akceptacji” w dokumencie. Nie działa, dopóki właściciel nie ustawi daty i trybu; status jest pokazany w Ustawieniach. | Polecenie właściciela: „przetraw, następnie buduj”. |

### Odpowiedzi właściciela na osiem pytań (23.12.2026)

Osiem założeń, które miały opcje do wyboru, właściciel rozstrzygnął w rozmowie. Pytanie w pierwszej wersji było napisane skrótami projektu i właściciel go nie zrozumiał („nie po polsku; nic nie rozumiem”); odpowiedział po zadaniu go od nowa zwykłym językiem. Stąd zasada w `CLAUDE.md` o pytaniach bez skrótów.

| Założenie | Odpowiedź właściciela | Co to znaczy dla aplikacji |
|---|---|---|
| Z1. Ocena poranna w planie 5–16 jak w planach 1–4 | „okej” | Bez zmian. |
| Z5. Zakres powtórzeń w domu do 30 | „oki” | Bez zmian. |
| Z6. Sesja C w domu z innymi wariantami niż A | „oki” | Bez zmian. |
| Z10. Przerwa 60 s po serii bicepsa w superserii | „okej” | Bez zmian. |
| Z13. Wizyta L w domu: 1 seria dead buga, 2 od poziomu 3 | „okej” | Bez zmian. |
| Z15. Dzień po sesji rdzenia zrobionej dzień wcześniej dostaje wczorajszą wizytę lekką | „dobrze, natomiast proszę o możliwość ręcznej zmiany (jeśli będę sam chciał, abym mógł zmienić)” | Domyślne zachowanie zostaje. W arkuszu „Plan na dziś” doszła pozycja „Dzień bez sesji” (opis niżej). |
| Z17. Zamiana wariantu działa tylko tego dnia | „jasne” | Bez zmian. |
| Z22. Bok barków i triceps w sesji C jak w sesji A | „tak, niech będą; te wznosy możesz dać jako ewentualną alternatywę, ale domyślnie zostaw to, co jest” oraz, o dipach z asystą, „żadnych asyst” | Domyślne warianty zostają. Wznosy na wyciągu jednorącz są na liście „Zajęta?”. Dipy z asystą są wyłączone (opis niżej). |

**Dzień bez sesji na życzenie.** W dniu, na który po sesji rdzenia zrobionej dzień wcześniej przeszła wczorajsza wizyta lekka albo dodatek, lista „Plan na dziś” ma pozycję „Dzień bez sesji” (`co: 'wolne'` w `planWizyty` i `opcjeDnia`): walking pad 20–40 min albo wolne. Moje rozstrzygnięcia przy budowie:

- Pozycja jest tylko w takim dniu. W zwykły dzień lekki jej nie ma: właściciel prosił o zmianę w tej jednej sytuacji, a cel numer jeden aplikacji to wizyta, która dochodzi do skutku.
- Wybrany dzień bez sesji jest w siatce dniem wolnym („wolne z planu”), a nie opuszczonym, i nie wchodzi do licznika tygodnia. Podstawa: plan nie każe nadrabiać opuszczonego dodatku (D lub L), a brief wymaga, żeby dzień wolny zgodny z planem nie wyglądał jak porażka.
- Żeby siatka wiedziała o tym po czasie, wybór zostaje w ustawieniu `dniBezSesji` (lista dni). Wpis działa tylko dla dnia, który rzeczywiście był dniem po przesuniętej sesji; „Jak w planie” albo inny wybór tego samego dnia go usuwa.
- Reguła oceny porannej ma pierwszeństwo: gdy już skróciła dzień, pozycji nie ma.
- Przy okazji licznik „ten tydzień” przestał liczyć dzień, który po przesunięciu sesji stał się wolny (wcześniej w trybie 3× tydzień z trzema zrobionymi sesjami pokazywał „3 z 4”). Liczy go `licznikTygodnia` w `logika/regularnosc.js`.

**Żadnych asyst.** Dipy na maszynie z asystą (karta T22) to jedyne ćwiczenie z asystą w obu planach. Moje rozstrzygnięcia przy budowie:

- Wyłączenie dotyczy całej aplikacji, nie tylko sesji C: w planie 1–4 dipy były zamiennikiem prostowania ramion, w planie 5–16 drugim wariantem tricepsa na siłowni. Znikają też z biblioteki ćwiczeń i z uwagi „Zamiennik” w karcie prostowania ramion.
- Dane planów zostają takie jak w dokumentach. Wyłączone karty są na liście `WYKLUCZONE` w `app/js/logika/nazwy.js`; korzystają z niej zamienniki planu 1–4, warianty slotów planu 5–16, biblioteka i uwagi kart. Zapisane wcześniej serie zostają w historii.
- Skutek w planie 1–4: po wyłączeniu dipów prostowanie ramion na wyciągu nie miało innego zamiennika na siłowni. Zapytany o to właściciel zdecydował tego samego dnia („Dodaj hantel”): zamiennikiem jest prostowanie ramienia nad głową z hantlem (T17, w planie podane w module „Ramiona” jako wersja domowa). Jest dopisane w `ZAMIENNIKI_WLASCICIELA` w `app/js/logika/zamienniki.js`, a dane planu zostają bez zmian. Jak każdy zamiennik bierze liczbę serii i RIR z pozycji, którą zastępuje, a zakres powtórzeń (10–15) i przerwę (60 s) z własnego wiersza w planie.

### Niezależny przegląd kodu 2B.1 (22.12.2026)

Przed wydaniem kod przejrzał recenzent w świeżym kontekście. Potwierdził zgodność danych z dokumentem (oba generatory odtwarzają pliki bajt w bajt, tabele kategorii, sesji i trybów zgadzają się z dokumentem) i brak danych osobowych w zakresie zmian. Uruchomił własne symulacje: 300 przebiegów 17 tygodni planu 5–16 i 400 przebiegów 6 tygodni planu 1–4 z losowymi wyborami, bez naruszenia kolejki, odstępu sesji rdzenia, rezerwy ani pierwszeństwa reguły oceny.

Werdykt: do wydania po poprawkach. Bez błędów krytycznych; cztery ustalenia ważne i dziesięć mniejszych zostały poprawione przed wydaniem, każde z testem, który je wykrywa:

- arkusz podawał nieprawdziwy skutek wyboru, gdy reguła oceny porannej już skróciła dzień;
- zmiana trybu przepisywała wcześniejsze dni w siatce (teraz Z24);
- rozpiętki na podłodze pokazywały punkty kluczowe wyciskania;
- dopisek „w ostatniej serii 0–1” nie miał warunku z planu i trafiał do wersji skróconej (teraz Z12), a tydzień 15 powtarzał się bez końca (teraz Z7);
- w planie podstawowym przy bazie + 3 sesja z harmonogramu stawała się w zapisie Dom D;
- drobniejsze: licznik tygodnia w trybach 3× i 4×, pasek oceny przypisujący ocenie wybór właściciela, zdublowany wariant na liście, zadanie zero w domu, ukryta uwaga wizyty L1, kolejka po ponownym starcie planu (Z25), zakres wariantu bez ciężaru na siłowni (Z5), podpowiedź progresji w domu, pole `zaplanowana` w zapisie.

Doszły też dwie rzeczy, których plan wdrożenia nie miał: przypomnienie o planie 5–16 po czterech tygodniach planu 1–4 oraz linia „Twój wybór na dziś (plan z harmonogramu: …)” w karcie wizyty.

Odłożone drobiazgi (do decyzji właściciela albo na kolejny krok): wyłączenie planu 5–16 jednym dotknięciem bez potwierdzenia; brak przycisku RIR 0; wskazówka o „tabliczce i numerze otworu” przy ławce; funkcje tekstu planu dnia w `ekrany/dzis.js` zamiast we wspólnym module; brak testów w przeglądarce dla superserii z cofnięciem serii, „Zrób później” i wznowieniem (ścieżki prześledzone ręcznie); szacunek czasu wizyty w planie 5–16 niezależny od liczby serii; awans poziomu planu 1–4 może policzyć wizyty planu 5–16, jeśli właściciel po próbie przesunie start planu 5–16 na późniejszą datę.

## Regularność: siatka 12 tygodni, passa, ekran powrotu, wpis wsteczny (23.12.2026)

Krok B1 planu etapu 2. Sygnał właściciela: „Zacznij kolejną część” (23.12.2026); poprawki zgłasza po zbudowaniu. Plan wdrożenia: `etap-2/PLAN-B1.md`. Wydane jako wersja 2B.4.

### Co zostało zbudowane

| Co | Jak działa |
|---|---|
| Karta Regularność (decyzja 5D) | Dwa kafle (tydzień z progiem, passa), pasek bieżącego tygodnia, stos 12 tygodni z wierszem rozruchu „0” i zawleczką przy bieżącym tygodniu, legenda siedmiu stanów i znacznika powrotu, dowody postępu, lista zapisanych wizyt. |
| Passa (decyzja 14B) | Liczba zaliczonych dni liczona wstecz od dziś. Dzień wolny z planu jest pomijany, pojedynczy dzień opuszczony nie przerywa, dwa opuszczone z rzędu kończą liczenie. Dzisiejszy dzień przed wizytą nie jest opuszczony. |
| Tygodnie ukończone (decyzja 5 z 15.12) | Cel „10 z 12” dla bieżącego stosu. Progi w Z36. |
| Ekran powrotu (decyzja 19A) | Osobny ekran bez paska kart zamiast ekranu Dziś: zdanie celu z Ustawień, fakt, najwyżej trzy ostatnie opuszczone dni, co jest dziś, jeden przycisk. Raz dziennie. |
| Po wizycie (decyzja 11D) | Kratka ze znacznikiem powrotu; linia pod kratką według pierwszeństwa: powrót po przerwie od dwóch dni, stan rezerwy po wersji skróconej na żądanie, dowód postępu, punkt odniesienia. |
| Wpis wsteczny (decyzja 6 z 17.12) | Arkusz „Uzupełnij wcześniejsze dni” pod stosem. Rekord w magazynie `wizyty` z polem `wsteczny: true` i stanem `pelna`, `skrocona`, `dom` albo `opuszczona`, bez serii i bez miejsca w kolejce. |
| Historia ustawień planu | Zmiana wariantu albo planu 5–16 działa od dnia zmiany; wcześniejsze dni czyta się ustawieniami, które wtedy obowiązywały (`logika/historia.js`, ustawienie `historiaPlanu`). |

### Założenia przyjęte przy budowie, do poprawek właściciela

Numery Z31–Z42 są dalszym ciągiem listy Z1–Z30. W planie kroku te same założenia mają numery R1–R9; tu jest ich stan po przeglądzie kodu.

| Nr | Założenie | Skąd |
|---|---|---|
| Z31 | Ekran powrotu pojawia się, gdy bezpośrednio przed dzisiejszym dniem wypadły co najmniej dwie wizyty z rzędu. Dni wolne z planu się nie liczą. Po jednym opuszczonym dniu ekranu nie ma. W trybach 3× i 4× planu 5–16 to dwie opuszczone sesje rdzenia, czyli nawet około sześciu dni. | Zarys właściciela: „Opuściłem już dwa dni”; ta sama granica co w passie 14B. |
| Z32 | Ekran powrotu pokazuje się raz dziennie (znacznik `powrot:<dzień planu>`). Podczas dłuższej nieobecności wraca codziennie. | Jeden wyraźny gest (19A), bez bramki przy każdym otwarciu. |
| Z33 | Przycisk od razu zaczyna wizytę od planowej godziny startu (wyjście plus dojście, w dobie planu). Wcześniej prowadzi na ekran Dziś; tak samo w dniu wolnym, w dniu z samym opcjonalnym walking padem i gdy reguła oceny porannej daje wybór odpoczynku. Oceny porannej start nie wymaga. | 19A: „wieczorem ten przycisk od razu zaczyna wizytę”. Pierwsza wersja wymagała oceny porannej; przegląd pokazał, że ocenę wpisuje się na ekranie Dziś, który jest za ekranem powrotu, więc warunek odcinał tę drogę całkowicie. Pytanie do właściciela w pliku „Pod ręką”. |
| Z34 | Wizyta po jednym opuszczonym dniu dostaje znacznik powrotu. Linia „Powrót po przerwie” pojawia się od dwóch opuszczonych dni i podaje dni kalendarzowe bez wizyty. Pierwsza kratka w siatce nie jest powrotem. | W planie codziennym pojedynczy dzień wypada często i zasłaniałby dowód postępu. |
| Z35 | Po przerwie kafel passy nie pokazuje zera: stoi w nim liczba zaliczonych dni od początku i zdanie, że nowa passa zaczyna się od najbliższej wizyty. Nigdzie nie ma komunikatu o stracie. | Wniosek 5 z badań (`etap-1/zrodla-badania.md`): nie eksponować zerwania ani zera. |
| Z36 | Tydzień ukończony: plan codzienny co najmniej 5 zaliczonych dni i 2 ciężkie sesje, podstawowy 2 ciężkie, plan 5–16 dwie sesje rdzenia. Ciężka sesja liczy się, gdy przesunęła kolejkę. Tydzień liczy się od chwili spełnienia progu, także bieżący. Rozruch się nie liczy. Próg bierze się z planu obowiązującego na koniec danego tygodnia. | Decyzja 5 z 15.12 i B1 z 18.12; „tydzień minimalny” planu 5–16. |
| Z37 | Stos ma wiersz rozruchu („0”) i tygodnie 1–12 liczone kalendarzowo od daty startu planu 1–4. Po tygodniu 12 zaczyna się następny stos (13–24). Dni rozruchu liczą się do passy i przerwy. | 5D: „cel 12 tygodni to pełny stos”; plan sięga tygodnia 16. |
| Z38 | Wpis wsteczny: cztery stany (pełna, skrócona, dom albo walking pad, opuszczona), dni sprzed aplikacji i dni bez zapisu, do 28 dni wstecz i nie dalej niż do tygodnia rozruchu. Wpływa na siatkę, passę, licznik tygodnia i tydzień ukończony; nie wpływa na kolejkę sesji, poziom planu, rezerwę ani podpowiedzi ciężaru. | Decyzja 6 z 17.12 podaje trzy stany; „dom” dochodzi, bo siatka go rozróżnia. |
| Z39 | Dowody postępu na karcie Regularność: przyrost ciężaru od pierwszej wizyty w T01, T03, T04, T09 (co najmniej dwie wizyty z ciężarem w kg i wzrost), tygodnie ukończone, zaliczone dni od początku. „Serie na partię względem planu” zostają na krok C1. | Decyzja 8 z 15.12. |
| Z40 | Zmiana wariantu planu albo planu 5–16 działa od dnia zmiany; wybór przy pierwszym uruchomieniu zmianą nie jest. Data startu planu 1–4 do historii nie należy: jej przesunięcie przenumerowuje tygodnie. | Ustalenie I1 z przeglądu kodu. |
| Z41 | Ekran powrotu mówi „nie odbyła się” o każdym dniu z planu bez zapisu w aplikacji; dzień uzupełniony wstecznie znika z przerwy. Gdy nie ma żadnej wizyty, ekran mówi o zapisie: „Aplikacja nie ma jeszcze zapisanej żadnej wizyty.” | Tekst z decyzji 19A; aplikacja wie tylko o tym, co zapisała albo co właściciel uzupełnił. |
| Z42 | Dzień odpoczynku z reguły po dniu opuszczonym dostaje znacznik powrotu. „Ostatnia wizyta” to dzień z wizytą (kody F, P, S, W), nie dzień odpoczynku. | Odpoczynek potwierdzony w aplikacji jest powrotem do planu, ale nie jest wizytą. |

### Odstępstwa od planu etapu 2

- Tabela magazynów w `etap-2/PLAN.md` wymieniała wpis wsteczny i zmianę wariantu jako zdarzenia w `dziennik`. Wpis wsteczny jest rekordem w `wizyty` (siatka, passa i licznik tygodnia mają jedno źródło), a zmiana planu wpisem w ustawieniu `historiaPlanu` (tak jak wcześniej historia trybów `plan516Tryby`). Koszt: każdy kod, który chodzi po `dane.wizyty`, musi znosić rekord bez serii i godzin; pilnuje tego test różnicowy w `test/logika/regularnosc.test.mjs`.

### Niezależny przegląd kodu (23.12.2026)

Świeży sprawdzający, zakres `bc8e99d..e5d2cc7`. Bez ustaleń krytycznych; potwierdził sześć punktów z listy „Review Focus” planu (symulacja 31 304 dni w obu planach bez naruszenia reguł).

| Ustalenie | Co zrobiono |
|---|---|
| I1. Zmiana ustawień planu przepisywała wcześniejsze dni (stos, passa, ekran powrotu z wierszami spoza planu). | Historia ustawień planu (Z40). |
| I2. Start wizyty z ekranu powrotu wymagał oceny porannej, której przed tym ekranem nie da się wpisać. | Warunek usunięty (Z33). |
| I3. Reguła „wpis wsteczny nie rusza kolejki ani awansu” i kilka warunków ekranu powrotu nie miały testu, który mógłby nie przejść. | Test różnicowy i testy warunków; celowe psucie kodu: 47 z 48 zmian wyłapanych, ostatnia równoważna. |
| „wraca z środy”; opcjonalny walking pad nazwany najbliższą wizytą; błąd w liczeniu przerwy mógł odciąć ekran Dziś; wpis wsteczny czytany jako dzisiejsza wizyta po cofnięciu zegara; „2 dni przerwy” po tygodniu nieobecności; odpoczynek liczony jako „ostatnia wizyta”; zero na kaflu passy. | Poprawione, każde z testem, który najpierw nie przechodził. |

Odłożone (drobne, na liście w pliku „Pod ręką”): wizyta w toku po 4:00 pokazuje swój dzień jako opuszczony; start planu ustawiony dwa tygodnie naprzód opróżnia passę i stos; wiersz dowodu T09 idzie za wariantem z ostatniej wizyty; interpunkcja zdania celu; licznik wizyt w Ustawieniach liczy wpisy wsteczne; brak nagłówka na ekranie powrotu; pierwszy dzień liczenia w bazie bez `pierwszyDzien`. Do rozstrzygnięcia przed tygodniem 13: gdzie pokazać ukończony stos; numeracja tygodni na karcie Regularność i na ekranie Dziś w planie 5–16.

Poza zakresem tamtego kroku były planowane dni wolne (święta, wyjazd, choroba). Właściciel zdecydował 23.12.2026, żeby je dodać; opis jest w dziale „Planowany dzień wolny”.

## Planowany dzień wolny (23.12.2026)

Decyzja właściciela w odpowiedzi na pytanie z pliku „Pod ręką” (wydanie 5): „Możesz dodać planowany dzień wolny, jak będzie, jako formę przycisku czy coś.” Zaakceptowana propozycja: dzień zaznaczany z góry, w siatce wolny, nie przerywa passy i nie wywołuje ekranu powrotu; tylko dzień dzisiejszy i przyszłe; najwyżej 3 takie dni w tygodniu. Podstawa: rezerwa awaryjna (pozycja F2 w `etap-1/zrodla-badania.md`, [Sharif i Shu 2017](https://doi.org/10.1509/jmr.15.0231), dowody umiarkowane). Plan wdrożenia: `etap-2/PLAN-DNI-WOLNE.md`. Wydane jako wersja 2B.5.

W tej samej wiadomości: „Przejmijmy się obiema rzeczami, czyli aktualizacją na telefonie i uzupełnieniem dni. Cały ten następny krok zróbmy.” Tych kroków nie da się wykonać za właściciela (dane są tylko na jego telefonie), więc aplikacja prowadzi przez nie sama: kropka przy karcie Regularność i ramka „Nowe w tej karcie” z dwoma przyciskami.

Decyzja właściciela z 23.12.2026 („Zostaw próg tygodnia”, odpowiedź na pytanie z szóstego wydania pliku „Pod ręką”): dzień wolny nie obniża progu tygodnia ukończonego. Tydzień z trzema dniami wolnymi nie wchodzi do celu „10 z 12”; cel ma na to zapas dwóch tygodni. Odrzucona opcja: każdy dzień wolny zmniejsza wymaganą liczbę zaliczonych dni o jeden. Awans poziomu planu zostaje regułą planu (wszystkie ciężkie sesje tygodnia), bez zmian.

| Nr | Założenie przyjęte przy budowie | Skąd |
|---|---|---|
| Z43 | Przycisk „Zaplanuj dzień wolny” jest w karcie Regularność, nie na ekranie Dziś. Arkusz pokazuje dziś i 13 kolejnych dni. | „Jako formę przycisku”; odpuszczenie nie powinno być o jedno dotknięcie od „Zaczynam wizytę”. |
| Z44 | Limit 3 dni w tygodniu od poniedziałku. Tylko dziś i dni przyszłe, tylko dzień z wizytą w planie i bez zapisu. Dzisiejszy dzień da się zaznaczyć o każdej porze, dopóki nie ma wizyty. | Zaakceptowana propozycja; pora zaznaczania dzisiejszego dnia to wybór wykonawczy. |
| Z45 | Własna kratka `'U'` ze znakiem pauzy, widoczna z wyprzedzeniem; neutralna jak `'R'` (zbiór `NEUTRALNE`). | Zasada „stan nie samym kolorem”. |
| Z46 | Wizyta w dniu wolnym liczy się normalnie, a dzień nie zużywa limitu. Miejsce zwalnia tylko zaliczona wizyta (nie wizyta w toku ani wpis „nie było”); nowe zaznaczenie zabiera wtedy z listy zaznaczenie, które je zwolniło, więc lista nie ma nigdy więcej niż trzech dni w tygodniu. | Wizyta jest faktem, zaznaczenie zamiarem; domknięcie limitu po przeglądzie kodu. |
| Z47 | Próg tygodnia ukończonego i awans poziomu się nie zmieniają: dzień wolny nie jest dniem zaliczonym. Arkusz mówi to wprost i pokazuje zdanie, gdy to zaznaczone dni sprawiają, że tydzień nie będzie ukończony (`tydzienOsiagalny`, `wolneZamykajaTydzien`). | Próg to decyzja właściciela z 15.12; potwierdzone decyzją właściciela z 23.12.2026. |
| Z48 | W dniu wolnym ekran powrotu się nie pojawia; ekran Dziś pokazuje plan jak zwykle i jedno zdanie o dniu wolnym (zwykły tekst, nie przycisk, dwie linie). | W dniu, który właściciel sam wyłączył, aplikacja nie namawia do powrotu; planowanie dni wolnych nie stoi o jedno dotknięcie od startu wizyty. |
| Z49 | Kolejka sesji stoi w miejscu: ciężka sesja z dnia wolnego jest następna w kolejności. | Reguła planu o kolejności ciężkich sesji. |
| Z50 | Dzień wolny, który minął, da się uzupełnić wizytą, ale nie pozycją „Nie było”: taki wpis nie robi z dnia wolnego dnia opuszczonego (`kodDnia` zostawia `'U'`), arkusz go tam nie pokazuje, a `W.wpiszWstecznie` nie zapisuje. | Zaznaczenie nie może blokować prawdziwego zapisu; ustalenie z przeglądu kodu. |
| Z51 | Limit liczy się osobno w każdym tygodniu, więc na przełomie dwóch tygodni da się zaznaczyć do sześciu dni z rzędu. Zaznaczenie na dniu, który po zmianie planu przestał być dniem wizyty, zostaje widoczne, liczy się do limitu i da się je zdjąć. | Wynika z zasady „najwyżej 3 w tygodniu”. |
| Z52 | Ramka z nowościami stoi w karcie Regularność, nie na ekranie Dziś; zamykają ją także stałe przyciski pod siatką. | Test kryterium „film jednym dotknięciem” pokazał, że ramka na ekranie Dziś spychała przycisk filmu pod pasek kart. |

Przegląd kodu (23.12.2026, niezależny sprawdzający, zakres od wydania 2B.4): bez ustaleń krytycznych. Trzy ważne, poprawione przed wydaniem, każde z testem, który najpierw nie przechodził: (I1) wpis wsteczny „Nie było” w zaplanowanym dniu wolnym robił z niego dzień opuszczony; (I2) zdanie „nic nie przepada” było nieprawdziwe, a skutek dla progu tygodnia niewidoczny; (I3) reguły regularności liczone na ekranie Dziś i w pasku kart bez zabezpieczenia. Z mniejszych poprawione: zaznaczenie na dniu, który przestał być dniem planu (M1), limit przekraczalny po zniknięciu zapisu wizyty (M2), zamykanie informacji o nowościach (M3), zdanie na ekranie Dziś jako przycisk (M5), teksty i pozostałości (M6, M7). Sprawdzenie testów: 25 z 25 cofniętych poprawek wyłapanych. Odłożone: ekran powrotu podaje sam dzień tygodnia dla dni opuszczonych starszych niż tydzień; brak testu arkusza dni wolnych w przeglądarce dla planu 5–16; odmowa „Nie było” w `W.wpiszWstecznie` bez własnego testu.

Rozstrzygnięcia wykonawcze, których sprawdzający nie oceniał: sześć dni wolnych z rzędu na przełomie tygodni jest możliwe (limit liczy się w tygodniu); dzisiejszy dzień da się zaznaczyć o każdej porze; w dniu wolnym zostaje odliczanie do wyjścia; „N dni bez wizyty” liczy dni kalendarzowe razem z wolnymi. Próg tygodnia przy dniach wolnych rozstrzygnął właściciel 23.12.2026: zostaje bez zmian.

## Poziom planu na ekranach i przywracanie kopii (24.12.2026)

Zgoda właściciela z 24.12.2026 („Poziom i kopia”) na propozycję, żeby po dniach wolnych zbudować razem resztę kroku B2 (wyjaśnienie poziomu planu: blokada awansu i powtórka tygodnia na ekranach) i krok C2 z punktu 2C (przywracanie kopii z pliku, przypomnienie o kopii, instrukcja), przed check-inem i wykresami. Powód kolejności: wyjaśnienie poziomu jest potrzebne zaraz po świętach, a dane rosną z każdym dniem i są tylko w telefonie. Plan wdrożenia: `etap-2/PLAN-POZIOM-KOPIA.md`. Wydane jako wersja 2B.6. Reguły awansu się nie zmieniły.

| Nr | Założenie przyjęte przy budowie | Skąd |
|---|---|---|
| Z53 | Do arkusza „Poziom planu” prowadzą nagłówek ekranu Dziś (data i tydzień są przyciskiem, bez dodatkowej wysokości) i wiersz w karcie Regularność. | Zasada: ekran Dziś bez dodatków, które spychają główny przycisk albo film. |
| Z54 | Wyjaśnienie dotyczy planu 1–4; w planie 5–16 i w rozruchu nagłówek jest zwykłym tekstem (`opisPoziomu` zwraca `null`). | Plan 5–16 ma bloki, nie poziomy. |
| Z55 | Do awansu liczą się ciężkie sesje zrobione w całości i zapisane w aplikacji; sesja przerwana i wpis wsteczny nie (reguła `ciezkaZrobiona` sprzed tej wersji). Arkusz mówi to wprost. | Zmiana tej reguły zmienia dawkę treningu: pytanie do właściciela w pliku „Pod ręką”. |
| Z56 | Zdanie po wizycie mówi „komplet ciężkich sesji … to warunek awansu”, bez obietnicy awansu; arkusz nazywa powtórkę poziomu po objawach zabezpieczeniem i prosi o zaznaczanie objawów zawsze, gdy są. | Awans nie może wyglądać jak nagroda za niezaznaczenie objawów. |
| Z57 | Przywrócenie zastępuje wszystkie dane zawartością pliku, bez łączenia. | Łączenie dwóch historii nie ma jednoznacznego wyniku. |
| Z58 | Arkusz liczy wpisy z telefonu, których w kopii nie ma albo które się od niej różnią, zdjęcia maszyn i ustawienia właściciela bez ulotnych (`porownaj`: pola `doStraty` i `ustawienia`), i wymaga osobnego przełącznika. Telefon z samymi ustawieniami nie jest „pusty”. | Najgroźniejsza pomyłka to wczytanie starego pliku; ustawienia doszły po przeglądzie kodu. |
| Z59 | Zdjęcia maszyn wracają z kopii, która je zawiera; bez nich zdjęcia w telefonie zostają, a rekord maszyny bez zdjęcia traci znacznik. | Znacznik bez zdjęcia pokazywałby pustą ramkę. |
| Z60 | Zapis to jedna transakcja, najpierw dysk, potem pamięć (`zastapWszystko`); po zapisie aplikacja wczytuje się od nowa, a „Ostatnia kopia” dostaje datę pliku. Nieudany zapis niczego nie zmienia. | Kryterium 10 ze specyfikacji i zasada „nic nie ginie”. |
| Z61 | Przywracanie jest wyłączone w trakcie wizyty i w podglądzie. | Wizyta w toku zapisuje serie do bazy. |
| Z62 | Przypomnienie o kopii: jedna cicha linia na ekranie po wizycie po 7 dniach bez kopii albo gdy kopii nie było. | Ekran Dziś zostaje czysty; po wizycie telefon jest w ręku. |

Przegląd kodu (24.12.2026, niezależny sprawdzający, zakres od wydania 2B.5). Jedno ustalenie krytyczne, poprawione przed wydaniem: (C1) `porownaj` pomijało ustawienia, więc starsza kopia po cichu nadpisywała dni wolne, plan i zdanie celu, a arkusz pisał „wszystko jest w tej kopii”. Trzy ważne, poprawione: (I1) `zastapWszystko` nie przerywało transakcji po wyjątku w trakcie układania zapisu; (I2) przywracanie zgłaszało sukces bez zapisu (tryb bez zapisu, zerwane połączenie) i mogło ścigać się z naprawą; (I3) stan poziomu był błędny dla sesji przerwanej dziś, w ostatnim tygodniu przed planem 5–16 i w dniu skróconym regułą oceny porannej. Z mniejszych poprawione: teksty o awansie i objawach (M1), komunikat o złym pliku po zmianie ekranu (M2), sprawdzanie zdjęć i wizyty w toku w pliku (M3, M4), liczenie zdjęć (M6), zdanie o kopii bez zdjęć (M7), nazwane rodzaje wpisów i ta sama liczba wizyt w Ustawieniach (M8), klawiatura i nazwy dla czytnika (M9), dni sprzed instalacji w bieżącym tygodniu (M10), uwaga w Safari (M11), drobiazgi (M12). Każda poprawka ma test, który najpierw nie przechodził. Sprawdzenie testów celowymi usterkami: 46 z 48 wyłapanych od razu, do dwóch dopisane sprawdzenia.

Odłożone: brak limitu czasu, gdyby zapis przy przywracaniu się nie skończył; brak testu w przeglądarce dla zerwanego połączenia z bazą i zaległego zapisu; brak własnego testu dla kopii zrobionej w trakcie wizyty; pole `aplikacja` z kopii nie jest porównywane.

Rozstrzygnięcia wykonawcze, których sprawdzający nie oceniał: zachowania tylko na iPhonie (wybór pliku z Plików, arkusz udostępniania, wczytanie od nowa w aplikacji z ikony) czekają na próbę właściciela; plik kopii zawiera oceny poranne i zaznaczenia objawów i trafia tam, gdzie właściciel go zapisze (tak jest od pierwszej wersji kopii); koszt zaznaczenia objawów widać w arkuszu tego samego dnia, w którym zaznaczenie da się cofnąć, a przeciwwagą jest zdanie „zaznaczaj zawsze, gdy są”.

## Ciężka sesja do wyboru każdego dnia (24.12.2026)

Zgłoszenie właściciela z 24.12.2026, ze zrzutem arkusza „Plan na dziś” (czwartek, Wizyta L2): „brak możliwości wyboru »ciężkiej« wersji planu, niezależnie od dnia. Tak, chcę mieć możliwość wyboru takiej opcji również »niezgodnie« z kalendarzem; proszę o umożliwienie tego.” Dwa dopowiedzenia w trakcie pracy: o regułach przesuwania sesji z dokumentów planu „proszę je zmienić, jeśli mówią co innego”, a o regule oceny porannej dla tak wybranej sesji „nie; proszę to pominąć; nie chcę widzieć kolejnej okrojonej wersji, to ma być normalny, standardowy dzień ciężki”.

**Ustalenie.** Następną ciężką sesję z kolejki (plan 1–4: A, B, w domu Dom D; plan 5–16: sesje rdzenia A, B, C) można wybrać w arkuszu „Plan na dziś” każdego dnia. Wybrana ręcznie jest pełną sesją: reguła oceny porannej jej nie zmienia, także przy zaznaczonych objawach. Plan z harmonogramu, czyli to, co aplikacja pokazuje bez wyboru, idzie regułą oceny porannej jak dotąd.

Co ta decyzja zmienia we wcześniejszych ustaleniach:

| Wcześniej | Teraz |
|---|---|
| Plan 5–16: „Dni sesji można przesuwać, jeśli między sesjami rdzenia jest co najmniej 1 dzień przerwy albo lekka wizyta L” (Z19: pozycja tylko wtedy, gdy ani wczoraj, ani dziś nie było sesji rdzenia). | Sesję rdzenia można wybrać każdego dnia, także dzień po poprzedniej. Z samego harmonogramu drugi dzień rdzenia pod rząd nadal nie wypada (Z15). |
| Plan 1–4: ciężka sesja tylko w dniu, na który przewiduje ją harmonogram. | Następną sesję z kolejki można wybrać każdego dnia, także w dniu lekkim i w dniu wolnym z planu. |
| „Reguła oceny porannej ma pierwszeństwo przed wyborem” (specyfikacja, punkt 15; Z1). | Ma pierwszeństwo przed planem z harmonogramu, wersją skróconą i dniem bez sesji. Ciężka sesja wybrana ręcznie jest zawsze w całości. |
| Opis poziomu planu: opuszczony dzień ciężki zamykał komplet tygodnia. | Komplet zamyka dopiero brak dni do niedzieli; arkusz mówi, ile sesji brakuje i że brakującą można wybrać. |

Dokumenty źródłowe planów są u właściciela i nie ma ich w repozytorium, więc ich treści ta zmiana nie dotyka. Zdanie do wklejenia do planów jest w pliku „Pod ręką”. Dane planów w `data/` zostają bez zmian: zmieniła się reguła wyboru, nie treść sesji.

| Nr | Założenie przyjęte przy budowie | Skąd |
|---|---|---|
| Z63 | Pozycja z ciężką sesją jest na liście każdego dnia, w którym plan z harmonogramu nie jest sam pełną ciężką sesją: w dniu lekkim, w dniu z walking padem, w dniu wolnym z planu (ekran Dziś ma wtedy odnośnik „Inny plan na dziś”), dzień po ciężkiej sesji i w zaplanowanym dniu wolnym. | „niezależnie od dnia” |
| Z64 | Ciężka sesja z wyboru to następna z kolejki, z seriami i RIR bieżącego poziomu albo bloku. W domu: Dom D (plan 1–4) albo warianty domowe (plan 5–16). Kolejka idzie po niej dalej jak po każdej sesji. | Kolejka jest w planie jedynym źródłem następnej sesji. |
| Z65 | Reguła oceny porannej nie zmienia sesji wybranej ręcznie, także przy zaznaczonych objawach. Zapis wizyty ma pole `reczna: true`, a pole `korekta` nadal mówi, co tego dnia wynikało z oceny. Pasek oceny na ekranie Dziś mówi wtedy „ciężka sesja z Twojego wyboru, w całości”. | Decyzja właściciela. Dane mają pozwolić później sprawdzić, jak takie dni się kończyły. |
| Z66 | W dniu ciężkim, w którym ocena poranna zmniejsza albo skraca plan z harmonogramu, na liście jest ta sama sesja z dopiskiem „w całości”. | „nie chcę widzieć kolejnej okrojonej wersji”, „niezależnie od dnia” |
| Z67 | Dzień po ciężkiej sesji zrobionej dzień przed terminem: aplikacja domyślnie pokazuje to, co harmonogram miał poprzedniego dnia (wizytę lekką, walking pad albo dzień wolny), a ciężką można wybrać ręcznie. W planie 5–16 tak już było (Z15); plan 1–4 liczy to tak samo, od „wczoraj była sesja z kolejki” (`typDniaPoSesji`). Skutek uboczny: po sesji dołożonej w niedzielę poniedziałek jest domyślnie lekki. | Sesja została przesunięta, nie dołożona; drugi ciężki dzień pod rząd jest tylko z wyboru. Jedna zasada w obu planach. |
| Z68 | Sesja wybrana ręcznie liczy się do awansu poziomu i do progu tygodnia jak każda sesja z kolejki. Reguły awansu się nie zmieniły. | — |
| Z69 | Opis poziomu planu rozróżnia sesje, które wypadają z harmonogramu, i dni, w które ciężką sesję można jeszcze wybrać. Doszedł stan „komplet możliwy tylko z sesją z własnego wyboru”; „kompletu już nie będzie” jest dopiero wtedy, gdy zabraknie dni do niedzieli. | Wcześniejsze zdanie byłoby nieprawdą. |
| Z70 | Tydzień „osiągalny” (zdanie w arkuszu dni wolnych) liczy każdy otwarty dzień jako możliwy dzień ciężkiej sesji, w obu planach. | To samo co Z69. |
| Z71 | Limit wersji skróconej, pozycja „Dzień bez sesji” i jedna wizyta dziennie zostają bez zmian. Wizyty lekkiej do wyboru w dniu ciężkim nie ma. | Poza zakresem zgłoszenia. |
| Z72 | Zaplanowany dzień wolny nie zamyka kompletu tygodnia ostatecznie: gdy komplet jest możliwy tylko z treningiem w takim dniu, arkusz „Poziom planu” mówi to wprost (stan `z-wolnymi`) i wymienia zaplanowane dni wolne. | Wizyta w dniu wolnym liczy się normalnie, a ciężką sesję da się w nim wybrać; ustalenie z przeglądu kodu. |

Wersję 2B.7 wydałem 24.12.2026 o 21:17, przed końcem niezależnego przeglądu kodu: właściciel zgłosił brak o 20:13 i wychodził na trening o 21:50, a komplet testów był zielony. Przegląd dotarł po wydaniu; poprawki poszły jako 2B.8.

Przegląd kodu (24.12.2026, niezależny sprawdzający, zakres od wydania 2B.6): bez ustaleń krytycznych. Dwa ważne, poprawione w 2B.8, każde z testem, który najpierw nie przechodził: (I1) `tydzienOsiagalny` nie liczył dnia wolnego z planu jako dnia, w który da się wybrać ciężką sesję, więc w planie podstawowym arkusz dni wolnych mógł napisać „ten tydzień nie będzie ukończony”, choć był osiągalny; (I2) arkusz „Poziom planu” pisał „kompletu już nie będzie”, gdy zamykały go wyłącznie zaplanowane dni wolne, w które ciężką sesję nadal można wybrać (Z72). Razem z nimi poprawione zdania tego samego rodzaju: zdanie o jutrze mówiło „Wizyta L2”, gdy w oknie po objawach jutro wypada wersja skrócona; arkusz poziomu twierdził, że „harmonogram już jej nie przewiduje” w dniu, w którym sesję z harmonogramu skróciła ocena poranna, i liczył jako dzień do wyboru dzień po „Odpoczywam dziś”; w planie podstawowym walking pad, który przeszedł z poprzedniego dnia, był nazwany „dniem przerwy”; pozycja listy w dniu po sesji mówiła „Z harmonogramu”. Luki w testach uzupełnione (ustawienie „najbliższa ciężka sesja” dla sesji z wyboru, zdanie w liczbie pojedynczej, plan podstawowy po przesunięciu, rozruch i przełom tygodni); asercja bez treści usunięta. Sprawdzający potwierdził próbą na 75 tysiącach symulowanych dni, że zdanie o jutrze zgadza się z tym, co silnik pokazuje następnego dnia (jedyną różnicą było okno po objawach). Testy sprawdzone 33 celowymi usterkami: wszystkie wykryte.

Odłożone: arkusz poziomu pokazuje „4 z 3” po dołożonej sesji; „Do zrobienia” wymienia więcej dni, niż brakuje sesji (plan podstawowy po sesji z wyboru we wtorek); arkusz poziomu nie widzi ciężkiej sesji wybranej na dziś, zanim zostanie zrobiona; po sesji z wyboru w ostatnią niedzielę planu 1–4 pierwszy poniedziałek planu 5–16 ma domyślnie sesję A; w dniu zmiany wariantu planu wczorajszy dzień jest czytany dzisiejszym wariantem; „Twój wybór na dziś (plan z harmonogramu: Dziś wolne)” brzmi niezręcznie.

Rozstrzygnięcia wykonawcze, których sprawdzający nie oceniał: skutki uboczne przesunięcia (po sesji z wyboru w niedzielę poniedziałek jest domyślnie lekki; sesja z wyboru przerwana po co najmniej połowie serii nie liczy się do kompletu, a zastępuje jutrzejszą ciężką, zgodnie z regułą kolejki B1) zostają jako Z67; arkusz poziomu w dniu z oceną o 3 wyższą od bazy nie wskazuje dzisiejszego dnia jako drogi do kompletu, mówi tylko, że sesję da się wybrać do niedzieli; plan 1–4 nie ma odpowiednika reguły „sesja zrobiona dzień później w dniu bez sesji” z planu 5–16, bo w planie codziennym każdy dzień ma własną wizytę; wpis wsteczny w dniu ciężkim liczy się do progu tygodnia według kalendarza, jak dotąd; to, czy pełna sesja przy zaznaczonych objawach jest właściwa, jest decyzją właściciela i aplikacja jej nie ocenia.

## Niedzielny check-in, wykresy postępu i przegląd po 2 i 4 tygodniach (24.12.2026)

Zgoda właściciela z 24.12.2026: „Zacznij check-in” (krok C1 planu etapu 2). Plan wdrożenia z założeniami: `docs/etap-2/PLAN-CHECKIN-POSTEP.md`. Tryb pracy bez zmian: najpierw przetrawić źródła, potem budować, poprawki po zbudowaniu.

### Co zostało zbudowane

- **Check-in tygodnia.** Arkusz z polami talia, ramię, klatka, przełącznikiem „zdjęcia zrobione” i uwagami. Pod polami liczby tygodnia, które aplikacja liczy sama: średnia masy z porannych pomiarów, zaliczone dni na tle planowych, ciężkie sesje, najwyższa ocena poranna z bazą, dni z objawami, ostatni wynik spięć brzucha. „Kopiuj do rozmowy” składa tekst we wzorze z dokumentu planu.
- **Karta Postęp.** Wykresy ze specyfikacji (sekcja 5): cztery główne ćwiczenia (ciężar i powtórzenia na wspólnej osi czasu), serie na partię względem planu tygodnia, ocena poranna z bazą i progami, średnia tygodniowa masy, talia, ramię i klatka. Do tego lista tygodni z check-inami i historia każdego ćwiczenia w arkuszu.
- **Przegląd po 2 i 4 tygodniach.** Arkusz z liczbami okresu i regułami z dokumentów planu (`data/plan.json`, `reguly.przeglad`). Aplikacja niczego na ich podstawie nie zmienia.

### Założenia przyjęte przy budowie, do poprawek właściciela

| Nr | Założenie | Skąd |
|---|---|---|
| Z73 | Check-in należy do tygodnia od poniedziałku do niedzieli i jest zapisany pod datą poniedziałku (magazyn `checkiny`, klucz `tydzien`). | Zmiana daty startu planu nie przestawia zapisanych check-inów. |
| Z74 | Check-in jest „do zrobienia” w niedzielę, a potem jeszcze od poniedziałku do środy za miniony tydzień. Tydzień rozruchu i tygodnie sprzed aplikacji nie przypominają. | Plan podaje niedzielę; trzy dni zapasu na poranny pomiar. |
| Z75 | Przypominają: kropka przy karcie Postęp, karta na górze Postępu, linia na ekranie po wizycie i odnośnik w wierszu „Gotowe” porannej oceny. Ekran Dziś w zwykłym stanie się nie zmienia. | Zasada ekranu Dziś. |
| Z76 | Pola: talia (40–200 cm), ramię (15–70 cm), klatka (50–200 cm), do jednego miejsca po przecinku; przełącznik zdjęć; uwagi do 500 znaków. Wszystkie nieobowiązkowe, pusty check-in też się zapisuje. Zły wpis niczego nie zapisuje, a arkusz wraca do pola. | Lepszy check-in niepełny niż żaden. |
| Z77 | Ramię i klatka wypadają, gdy nie było ich nigdy albo od ostatniego pomiaru minęły co najmniej 4 tygodnie; talia w planie podstawowym co 2 tygodnie. Pola da się wypełnić także poza kolejnością. | Decyzja 7 z 15.12.2026 i dokumenty planu. |
| Z78 | Liczby tygodnia liczą się przy każdym otwarciu, nie są zapisywane. Spięcia brzucha: wynik w wariancie głównym ćwiczenia (tym z ciężkich sesji, u właściciela maszyna), ostatnia taka wizyta w tygodniu; gdy w tym tygodniu jej nie było, inny wariant. | Założenie 10 z 15.12.2026; wzór check-inu pyta o maszynę. |
| Z79 | Z listy da się otworzyć każdy tydzień planu od instalacji aplikacji (do 16 wstecz) oraz każdy tydzień z zapisanym check-inem: do zrobienia, do zmiany, do usunięcia (usunięcie wymaga drugiego dotknięcia). Bieżący tydzień także przed niedzielą. Tygodnia rozruchu na liście nie ma. | Bez okrojonych wersji; pomyłkę da się poprawić. |
| Z80 | Gdy telefon nie pozwoli użyć schowka, tekst otwiera się w arkuszu do zaznaczenia ręcznie. | Schowek bywa niedostępny w przeglądarce wbudowanej w inną aplikację. |
| Z81 | Po zapisaniu check-inu karta przypomina o kopii danych, jeśli nie było jej od 7 dni. | Plan etapu 2: przypomnienie o kopii przy check-inie. |
| Z82 | Jeden przełącznik zakresu dla wykresów: 4 tygodnie, 12 tygodni, całość (domyślnie 12). Pojawia się razem z pierwszymi danymi. | Jeden zakres dla wszystkich wykresów. |
| Z83 | Wykres ma jedną serię i jedną oś wartości. Ćwiczenie to dwa pola o wspólnej osi czasu (ciężar albo numer otworu; powtórzenia albo sekundy średnio na serię) z pasmem bieżącego zakresu z planu. Wykres, dowód postępu i wynik w check-inie idą po wariancie głównym ćwiczenia: tym z ciężkich sesji (przy remisie ostatnio używanym), a gdy ćwiczenia w ciężkich sesjach nie ma, po wariancie z największą liczbą wizyt. Wizyty w innej jednostce niż ostatnia są pomijane i policzone w podpisie. RIR jest w odczycie i w tabeli, nie na wykresie. | Dwie miary na jednej osi wprowadzałyby w błąd. Progresję niesie ciężka sesja, a wizyt lekkich z innym wariantem jest więcej. |
| Z84 | Wykres pojawia się od dwóch punktów; wcześniej stoi liczba i zdanie, kiedy wykres będzie. Każdy wykres ma tabelę z liczbami („Pokaż liczby”), a odczyt nad wykresem pokazuje ostatni punkt albo punkt wybrany dotknięciem lub strzałkami. | Wykres z jednego punktu niczego nie mówi; liczby nie mogą zależeć od trafienia w punkt. |
| Z85 | Oś masy i obwodów ma co najmniej 4 kg albo 4 cm rozpiętości. | Mała zmiana nie powinna wypełniać całej wysokości wykresu. |
| Z86 | Dzień z objawami po wysiłku ma na wykresie oceny romb w osobnym pasie pod polem i legendę; linie bazy i progów mają podpisy. | Romb przy zerze wyglądałby jak ocena 0; stan nie samym kolorem. |
| Z87 | „Serie na partię” pokazuje bieżący albo poprzedni tydzień na tle planu tygodnia: ciężkie sesje po kolei z kolejki, wizyty lekkie z harmonogramu i domyślny Dom D we wtorek planu podstawowego od poziomu 3, na poziomie tygodnia, bez pozycji opcjonalnych. Plan liczy się od dnia instalacji aplikacji (podpis to mówi), a tygodnia sprzed aplikacji nie ma w przełączniku. Ciężka sesja zrobiona z wyboru poza harmonogramem nie zmienia planu, więc zrobionych serii może być więcej niż planowych. W planie 5–16 planem jest tabela objętości z dokumentu. | Specyfikacja: słupki względem planu. |
| Z88 | Wiersz „Ostatni wynik” otwiera historię tego ćwiczenia w arkuszu, dla każdego ćwiczenia i wariantu sprzętu. | Wykres ma każde ćwiczenie, nie tylko cztery główne. |
| Z89 | Przegląd kończy się na tygodniu odniesienia: w niedzielę bieżącym, w pozostałe dni ostatnim zakończonym. Nie sięga przed tydzień 1 ani przed instalację aplikacji. Przypomnienie stoi w karcie check-inu tygodnia 2 i 4; wejście jest też pod listą check-inów. Po starcie planu 5–16 przegląd zostaje dostępny i obejmuje ostatnie tygodnie planu 1–4. | Przegląd robi się razem z check-inem; liczby z planu 1–4 nie powinny znikać w dniu zmiany planu. |
| Z90 | Aplikacja sama sprawdza tylko dwie reguły przeglądu: objawy po wysiłku co najmniej raz oraz za mało zaliczonych dni (plan podstawowy: ciężkich sesji) przez dwa tygodnie z rzędu. Reguła zostaje nierozstrzygnięta, gdy rozstrzyga ją dzisiejszy, jeszcze otwarty dzień, gdy w okresie zmienił się wariant planu albo gdy tydzień ma nieuzupełnione dni sprzed instalacji aplikacji. Przy werdykcie „dotyczy” aplikacja wymienia zaplanowane dni wolne z tych tygodni. Reguły o masie, talii i o tym, czy ciężary rosną, zostają do oceny właściciela. | „Aplikacja ma tylko pokazywać te reguły i dane do decyzji”; masa i obwody tylko jako wykresy (decyzja 8). |
| Z91 | Przy regule o objawach stoi zdanie o tym, co aplikacja po objawach robi sama (wizyty lekkie skrócone przez 4 dni, powtórka poziomu). | Reguła z dokumentu („przez tydzień”) i reakcja aplikacji to dwie różne rzeczy. |
| Z92 | Jedna reguła przeglądu, o spadającej masie, ma w danych brzmienie krótsze o jedno słowo niż w dokumencie planu: „Masa spada”. | Repozytorium jest publiczne, a pominięte słowo opisuje historię właściciela; z tego samego powodu nie cytują go dokumenty ani plik „Pod ręką”. |
| Z93 | Reguły przeglądu po 2 i 4 tygodniach dotyczą tylko planu na tygodnie 1–4: tygodnie planu 5–16 do przeglądu nie wchodzą. Wykresy z dokumentu planu 5–16 (ciężar na slot osobno dla domu i siłowni, porównanie końca bloków, znaczniki trybu) czekają na start tego planu. | Dokument planu 5–16 nie ma reguł takiego przeglądu, a sam plan nie jest jeszcze włączony. |
| Z94 | Sposób pomiaru ramienia i klatki nie jest opisany w dokumentach, więc arkusz mówi tylko „mierz zawsze w tym samym miejscu i o tej samej porze dnia”. | Aplikacja nie wymyśla protokołu pomiaru. |
| Z95 | Liczby tygodnia mówią, gdy nie są ostateczne: w niedzielę przed zapisem dnia „przed dzisiejszą wizytą” (w arkuszu: „Dzisiejszy dzień jest jeszcze otwarty”), w trakcie tygodnia „tydzień jeszcze trwa”. Przegląd ma w takim dniu dopisek „dzisiejszy dzień jeszcze otwarty” przy bieżącym tygodniu, w arkuszu i w tekście do skopiowania. | Trening jest wieczorem, a check-in bywa robiony rano. Przegląd kodu, ustalenie I1. |
| Z96 | Check-in i przegląd nie liczą nieuzupełnionych dni sprzed instalacji aplikacji i mówią, od którego dnia liczą. Karta Regularność trzyma w liczniku cały tydzień planu, tak jak dotąd (Z38), bo tam da się te dni uzupełnić; po uzupełnieniu liczby są wszędzie takie same. | Aplikacja nie wie, co działo się przed instalacją, więc nie może podać tych dni jako „zaplanowane i niezrobione”. Przegląd kodu, ustalenie I3. |
| Z97 | Ciężkie sesje w check-inie i w przeglądzie liczą się jak do tygodnia ukończonego: sesja z kolejki zrobiona co najmniej w połowie oraz pełna wizyta dopisana wstecznie w dniu ciężkim. Awans poziomu liczy się osobno, ostrzej, i ma własny arkusz. | Check-in mówi o obecności, a nie o awansie. Przegląd kodu, ustalenie I4. |
| Z98 | Numer tygodnia w check-inie jest taki sam jak na ekranie Dziś: w planie 5–16 liczony od jego startu, a ciężkie sesje nazywają się wtedy sesjami rdzenia. | Jedna rzecz ma jedną nazwę. |
| Z99 | Arkusz check-inu ma drugi przycisk „Zapisz i skopiuj do rozmowy”, więc check-in zrobiony po czasie (z listy tygodni) też da się od razu wkleić w rozmowę. | Przegląd kodu, ustalenie I5: kopiowanie było tylko w karcie od niedzieli do środy. |
| Z100 | Niezapisany wpis w arkuszu check-inu zostaje jako szkic w pamięci przeglądarki (jeden szkic, dla jednego tygodnia) i wraca przy następnym otwarciu arkusza, także po ponownym uruchomieniu aplikacji. Arkusz mówi, że wpisy wróciły, i ma przycisk „Odrzuć”. Szkic nie jest częścią danych: nie trafia do kopii i znika po zapisie albo usunięciu check-inu. | Arkusz zamyka dotknięcie tła, a telefon potrafi przeładować aplikację po powrocie z galerii zdjęć. |
| Z101 | Wykres ramienia i klatki nie zależy od przełącznika zakresu: zawsze idzie od pierwszego pomiaru. | Pomiar jest co 4 tygodnie, więc w zakresie 4 tygodni zmieściłby się najwyżej jeden punkt. |
| Z102 | Błąd w regułach check-inu nie może odciąć dolnego paska kart: przypomnienia wtedy po prostu nie ma, a opis błędu trafia do dziennika w Ustawieniach. | Pasek kart jest na każdym ekranie, także na ekranie Dziś. Przegląd kodu, ustalenie I6. |

### Przegląd kodu (24.12.2026, niezależny sprawdzający, zakres od wydania 2B.8)

Wynik: bez ustaleń krytycznych. Sześć ważnych, wszystkie poprawione przed wydaniem, każde z testem, który najpierw nie przechodził:

- **I1.** W niedzielę przed wizytą check-in podawał niedokończony tydzień jako zamknięty („Wizyty: 5 z 7”). Teraz liczby mają dopisek, a arkusz zdanie o otwartym dniu (Z95).
- **I2.** Wykres i przegląd spięć brzucha szły po wariancie z wizyt lekkich (wyciąg), a check-in i karta Regularność po maszynie. Teraz wszędzie decyduje wariant główny ćwiczenia (Z83).
- **I3.** Dni sprzed instalacji aplikacji były liczone jako zaplanowane i niezrobione w check-inie, w przeglądzie i w „Seriach na partię” (Z96, Z87).
- **I4.** Liczba ciężkich sesji pomijała sesje dopisane wstecznie i zrobione co najmniej w połowie, a reguła o obecności mogła dać nieprawdziwy werdykt: inny wariant planu w okresie, dni sprzed aplikacji, zaplanowany dzień wolny w niedzielę (Z97, Z90).
- **I5.** „Kopiuj do rozmowy” było tylko w karcie od niedzieli do środy (Z99).
- **I6.** Błąd w regułach check-inu odcinałby dolny pasek kart, a z nim ekran Dziś (Z102).

Poprawione drobniejsze: niezapisany wpis ginął po dotknięciu tła (Z100); przycisk „Gotowe” przy ocenie porannej zwęził się (wrócił do pełnej szerokości, odnośnik do check-inu dochodzi tylko wtedy, gdy check-in czeka); wiersz rozruchu na liście check-inów; numer tygodnia w planie 5–16 inny niż na ekranie Dziś (Z98); podpis „Wizyty” przy liczbie zaliczonych dni (teraz „Zaliczone dni”); cztery zdania, które w szczególnych sytuacjach mówiły nieprawdę („wykres po drugiej wizycie”, gdy wizyt było więcej poza zakresem; „po drugim pomiarze” dla ramienia i klatki w zakresie 4 tygodni; „następny pomiar” liczony od dalszego z dwóch; „zostaje talia”, gdy talia nie wypadała); połówki na osi numeru otworu; brak RIR w odczycie i w tabeli wykresu; wtorkowy Dom D poza planem serii tygodnia. Jedno ustalenie okazało się nieaktualne: krój 15 px w polu tekstu do ręcznego skopiowania (iPhone powiększa stronę po dotknięciu pola z krojem poniżej 16 px) był martwą deklaracją, bo pole dziedziczy krój z etykiety; deklarację usunąłem, a test pilnuje, żeby krój tego pola nie spadł poniżej 16 px.

Rozstrzygnięcia po przeglądzie:

- Wspólny licznik tygodnia w karcie Regularność zostaje taki, jak ustalono wcześniej (Z38). Nieuzupełnione dni sprzed instalacji pomijają tylko check-in i przegląd. Koszt: w pierwszym, niepełnym tygodniu oba ekrany pokazują różny mianownik, dopóki właściciel nie uzupełni wcześniejszych dni; arkusz check-inu mówi to wprost.
- Przegląd zostaje dostępny po starcie planu 5–16 (zmiana rozstrzygnięcia z budowy, Z89).
- Historia dowolnego ćwiczenia w arkuszu (Z88) jest dodatkiem ponad plan i tak jest przedstawiona właścicielowi: jako dodatek, nie jako jego prośba.
- Brzmienie reguły „Masa spada” (Z92) i to, że aplikacja nie rozstrzyga sama reguły o talii (Z90), idą do właściciela w pliku „Pod ręką”.

Odłożone drobiazgi (żaden nie zmienia treningu):

1. Tydzień starszy niż 16 tygodni bez zapisanego check-inu nie ma wiersza na liście (zapisane są na niej zawsze).
2. Dopisek „aplikacja liczy od…” jest nieścisły, gdy właściciel uzupełnił tylko część dni sprzed instalacji: uzupełnione dni są liczone, a dopisek dalej podaje dzień instalacji.
3. Szkic check-inu jest jeden: wpis zaczęty w arkuszu innego tygodnia zastępuje poprzedni szkic.
4. W planie 5–16 „Serie na partię” w tygodniu instalacji pokazują tabelę objętości na cały tydzień (plan 1–4 liczy od dnia instalacji).
5. Ciężka sesja zrobiona z wyboru poza harmonogramem nie podnosi planu serii tygodnia, więc „zrobione” może przekroczyć „plan”.

Po przeglądzie, przy oglądaniu zrzutów do pliku „Pod ręką”, doszła jeszcze jedna poprawka tego samego rodzaju co I1: w niedzielę przed wizytą wiersz bieżącego tygodnia w przeglądzie nie mówił, że dzień jest otwarty. Teraz ma dopisek (Z95), w arkuszu i w tekście do skopiowania.

Sprawdzenia przed wydaniem 2C.1 (25.12.2026): `npm run sprawdz` przechodzi (206 testów reguł, 320 sprawdzeń kolorów, 137 scenariuszy w przeglądarce). Testy sprawdzone 129 celowymi usterkami w kodzie (84 w regułach, 45 na ekranach): pierwsze podejście wykryło 115 ze 127, do pozostałych doszły brakujące sprawdzenia, a w dwóch miejscach zbędny kod został usunięty; po poprawkach wykrywane są wszystkie. Kontrast napisów na nowych ekranach zmierzony w obu trybach: 1120 napisów, żaden poniżej progu. Na iPhonie nic nie jest sprawdzone. Poprawek po przeglądzie nikt niezależny nie czytał drugi raz: pilnują ich testy.

## Trening w domu na równi z siłownią (26.12.2026)

Wiadomość właściciela z 26.12.2026: aplikację przetestował w praktyce i na razie nie ma uwag; na razie nie będzie chodzić na siłownię i potrzebuje w domu czegoś równoważnego, łącznie z ciężkimi dniami. Sposób rozwiązania zostawił wykonawcy. Plan części niezależnej od dokumentu planu: `docs/etap-2/PLAN-DOM.md`.

### Stan przed zmianą

- Plan na tygodnie 5–16 ma wariant domowy każdego slotu, z tą samą liczbą serii i RIR (zasady równoważności w `data/plan-5-16.json`).
- Plan na tygodnie 1–4 traktuje dom jako wyjście awaryjne: jedna sesja „Dom D” zamiast sesji A albo B i „walking pad i dead bug” zamiast wizyty L.
- Miejsce trzeba było wybierać codziennie w arkuszu „Plan na dziś”, sesja w domu nie miała godzin na ekranie Dziś, a jej kratka była taka jak za walking pad.

### Sposób

Przełącznik wewnątrz ćwiczenia, tak jak w planie 5–16: te same sesje, kolejka, poziomy, passa i wykresy; każda pozycja ma wersję na siłownię i do domu. Osobny plan domowy dublowałby kalendarz i rozcinał historię na dwie, więc odpada.

### Decyzje właściciela (26.12.2026)

| Sprawa | Decyzja |
|---|---|
| Szkic zmian w aplikacji (ustawienie „Trenuję w domu”, sesje A, B, L1, L2 w wersji domowej z dokumentu autora planu, ekran Dziś w domu, kratka, wykresy po sprzęcie z bieżącego miejsca, karty i filmy) | „pasuje” |
| Dostęp do projektu z planem | Wykonawca pisze gotową prośbę, właściciel wkleja ją w rozmowie z planem i wgrywa odpowiedź. Narzędzie do łączenia się z projektami odmawia, dopóki ta sesja ma włączony link udostępniania, a projektu nie ma wśród sesji widocznych dla wykonawcy. |
| Kratka ciężkiej sesji zrobionej w domu | Taka jak pełna wizyta; walking pad zostaje osobno. |
| Zasada z planu „w domu bez rozkładania sprzętu, ciężar ustawiany raz przed sesją” | Już nie obowiązuje: kilka minut przygotowania i zmiana ciężaru między ćwiczeniami są dopuszczone („i tak oszczędzam na dojeździe”). |
| Zapas a upadek | Właściciel chce w domu robić większość serii albo wszystkie do upadku, jeśli to zbliża dom do skuteczności siłowni. Aplikacja niczego sama nie zmienia: życzenie idzie do autora planu, który rozstrzyga dla każdego ćwiczenia, a aplikacja wykona to, co będzie w dokumencie. |
| Hałas wieczorem | Dopuszczalny (maty wygłuszające). |
| Zakupy | Właściciel rozważy sprzęt chętniej niż powrót na siłownię; ocenę zakupów ma dać autor planu. |

Sprzęt w domu według właściciela (26.12.2026): regulowany kettlebell do 18 kg; hantle regulowane (talerze do 10 kg na hantel, obecnie 6–7 kg); wieża treningowa z drążkiem, poręczami i uchwytami pod sztangę; zestaw krótkich gum (pięć poziomów oporu); walking pad z bieżnią na macie wygłuszającej. Bez ławki, wyciągu, długich gum i sztangi. Dokumenty planu zakładały brak kettlebella i hantle ustawiane raz przed sesją, więc dobór ćwiczeń domowych wymaga aktualizacji przez autora planu.

### Co wiadomo o seriach do upadku (sprawdzone w PubMed 26.12.2026)

| Źródło | Kto, jak długo | Wynik | Ograniczenie |
|---|---|---|---|
| [Schoenfeld i in., 2017](https://doi.org/10.1519/JSC.0000000000002200), metaanaliza 21 badań | osoby bez schorzeń ograniczających trening, co najmniej 6 tygodni, wszystkie serie do upadku | przyrost mięśni podobny przy obciążeniu do 60% i powyżej 60% 1RM; siła maksymalna większa przy dużym obciążeniu | porównuje obciążenia, nie upadek z zapasem |
| [Lasevicius i in., 2022](https://doi.org/10.1519/JSC.0000000000003454) | 25 niewytrenowanych mężczyzn, 8 tygodni, prostowanie nogi | przy 30% 1RM serie daleko od upadku: 2,8% przyrostu przekroju mięśnia, do upadku 7,8%; przy 80% 1RM bez różnicy (7,7% i 8,1%) | małe badanie, jedno ćwiczenie; „bez upadku” znaczyło kilkanaście powtórzeń zapasu |
| [Refalo i in., 2023](https://doi.org/10.1007/s40279-022-01784-y), metaanaliza 15 badań | zdrowi dorośli | brak przewagi upadku mięśniowego nad seriami kończonymi przed nim (wielkość efektu 0,12; 95% CI od −0,13 do 0,37) | różne definicje upadku w badaniach |
| [Robinson i in., 2024](https://doi.org/10.1007/s40279-024-02069-2), metaregresje | | przyrost mięśni rośnie, im bliżej upadku kończy się seria; dla siły zależność pomijalna | analiza eksploracyjna, zapas szacowany z opisów badań |
| [Morán-Navarro i in., 2017](https://doi.org/10.1007/s00421-017-3725-7) | 10 wytrenowanych mężczyzn, wyciskanie i przysiad | serie do upadku wydłużały regenerację do 24–48 godzin względem tej samej objętości bez upadku | mała próba, ciężkie ćwiczenia wielostawowe |

Wniosek wykonawcy przekazany właścicielowi: przy lekkim sprzęcie liczy się praca blisko upadku, ale badania nie pokazują, że upadek w każdej serii jest lepszy niż zapas jednego albo dwóch powtórzeń, a upadek wydłuża regenerację. O zapasie w konkretnych ćwiczeniach decyduje autor planu, także ze względu na reguły oceny porannej i pogorszenia po wysiłku.

### Założenia części niezależnej od dokumentu planu

| Nr | Założenie | Skąd |
|---|---|---|
| Z103 | Ustawienie „Gdzie trenujesz” (siłownia albo dom) jest w Ustawieniach. Dom: każdy dzień od razu ma wersję domową; pojedynczy dzień da się przełączyć w „Inny plan na dziś”. Zmiana działa od dziś (historia ustawień planu). | Decyzja właściciela z 26.12. |
| Z104 | Wybór miejsca na jeden dzień dotyczy tylko tego dnia; następnego dnia wraca miejsce z Ustawień. | Arkusz „Plan na dziś” mówi to od początku. |
| Z105 | W domu ekran Dziś pokazuje „Start” i „Koniec ok.”, a wieczorem odliczanie do startu. Godzina startu to dotychczasowa godzina wyjścia; dojście nie jest doliczane. | Decyzja z 26.12; godzinę da się zmienić w Ustawieniach. |
| Z106 | Lista rzeczy przed startem w domu: woda, słuchawki, ręcznik, sprzęt. Bez torby. | Właściciel dopuścił kilka minut przygotowania sprzętu. |
| Z107 | Kratka: sesja z ćwiczeniami zrobiona w domu liczy się jak wizyta (pełna, niepełna, skrócona). Własny stan zostaje dla walking padu i dla lekkiego zamiennika „walking pad i dead bug”; legenda mówi „walking pad”. Dotyczy także wizyt zapisanych wcześniej. | Decyzja z 26.12. |
| Z108 | Wpis wsteczny: czwarty stan nazywa się „Walking pad”, ma własny zapis (`chod`) i nie liczy się do ciężkich sesji tygodnia. Trening w domu zrobiony bez telefonu wpisuje się jako „Pełna” albo „Skrócona”. | Wynika z Z107; walking pad zapisany w aplikacji w dniu ciężkim też nie jest ciężką sesją. |
| Z109 | „Serie na partię” liczą plan tygodnia z miejscem, które obowiązywało danego dnia. | Plan ma odpowiadać temu, co aplikacja proponuje. |
| Z110 | Karta z godzinami pojawia się przy każdej sesji w domu, także przy samym walking padzie. | Przewidywana godzina końca była jedną z barier w specyfikacji. |
| Z111 | Do czasu dokumentu od autora planu dom w tygodniach 1–4 to nadal „Dom D” i „walking pad i dead bug”, tak jak przewidują dokumenty. | Planu nie zmienia się na własną rękę. |
| Z112 | Starszy wpis wsteczny „W domu” (stan `dom`, sprzed 26.12) zostaje czytany po staremu: kratka walking padu, a w dniu ciężkim liczy się do ciężkich sesji tygodnia. Arkusz pokazuje go pod przyciskiem „Walking pad” i zdejmuje jednym dotknięciem. | Nie wiadomo, czy to był trening, czy walking pad; zmiana nazwy przycisku nie może niczego odebrać. |
| Z113 | Opisy wariantów planu i podpowiedź kolejki w Ustawieniach nie mówią o siłowni, gdy miejscem treningu jest dom. | Napis „siłownia 7 dni” przeczyłby wyborowi. |
| Z114 | Nowa instalacja zapisuje miejsce „siłownia” wprost (tak jak pozostałe pola planu). Zapis bez tego pola, w tym kopia sprzed tej wersji, czyta się jako siłownia; arkusz przywracania nazywa różnicę „miejsce treningu”. | Tak czytane są wszystkie starsze zapisy. |

| Z115 | Check-in i przegląd dopisują przy liczbie ciężkich sesji, ile z nich było w domu („ciężkie sesje: 3 z 3 (w domu: 2)”). Sesja dopisana wstecznie nie ma miejsca i do tego dopisku się nie liczy. | Tekst check-inu trafia do autora planu; przemilczenie miejsca sugerowałoby, że to były sesje z siłowni. Ustalenie z przeglądu kodu. |
| Z116 | Karta dnia na ekranie Dziś ma przy lekkim zamienniku domowym krótki opis („W domu zamiast wizyty L1, ok. 30 min”); pełny opis zostaje w arkuszu „Plan na dziś”. | Dłuższe zdanie spychało film pierwszego ćwiczenia pod pasek kart (pomiar z przeglądu: 4 px). |
| Z117 | Pozycja „Sprzęt” na liście rzeczy jest tylko przy sesji z ćwiczeniami; sam walking pad ma wodę, słuchawki i ręcznik. | Walking padu się nie rozkłada. |
| Z118 | W sesji prowadzonej w domu przycisk zamiany nazywa się „Zamień”, arkusz „Zamień ćwiczenie”, a przy pierwszym ciężarze w ćwiczeniu bez maszyny aplikacja pisze „Pierwszy raz w tym ćwiczeniu”. Na siłowni zostaje „Zajęta?” i „Maszyna zajęta”. | W domu nie ma zajętych maszyn. Ustalenie z przeglądu kodu. |
| Z119 | Ekran powrotu nazywa opuszczony dzień tak, jak aplikacja go wtedy proponowała (w domu: „Dom D”, „walking pad i dead bug”), a godzinę startu liczy w domu bez dojścia. | Ustalenie z przeglądu kodu (jedyne o wadze „ważne”). |
| Z120 | Zdania o dniu wolnym nie mówią „jeśli pójdziesz”, tylko „trening zrobiony dziś liczy się normalnie”. | W domu nigdzie się nie idzie. |

### Niezależny przegląd kodu (26.12.2026)

Zakres: zmiany `60dec58..639cc63` (reguły, ekrany, wpis wsteczny). Werdykt: gotowe po poprawkach, bez ustaleń krytycznych. Sprawdzający uruchomił komplet testów na własnej kopii, 25 celowych usterek i własne skrypty; porównał stary i nowy kod na 400 losowych zestawach danych (0 różnic w liczbach; 2533 kratki zmieniły się z „walking pad” na „pełna”, żadna inaczej) i na 300 zestawach sprawdził, że zmiana miejsca nie rusza tygodni sprzed zmiany.

| Ustalenie | Waga | Co zrobiono |
|---|---|---|
| Ekran powrotu w domu nazywał sesje z siłowni („Sesja A nie odbyła się”) i gubił „wraca z poniedziałku” | ważne | `coWypadlo` zwraca zamiennik domowy i sesję z harmonogramu, `wracaZ` porównuje sesję z harmonogramu; testy reguł i test w przeglądarce |
| Ekran powrotu doliczał dojście do godziny startu także w domu | drobne | `poGodzinieStartu` liczy jak karta dnia; test w przeglądarce |
| Wybór miejsca na jeden dzień przy tej samej nazwie sesji (plan 5–16, wersja skrócona): „Sesja A … plan z harmonogramu: Sesja A” | drobne | zdanie dopowiada miejsce („Sesja A w domu”, „Sesja A na siłowni”) |
| Film pierwszego ćwiczenia na krawędzi paska kart w jednym stanie (dom, dzień lekki, baner dnia wolnego, dzisiejsza ocena) | drobne | krótki opis na karcie dnia (Z116); test mierzy ten stan |
| Zdania nieprawdziwe w domu: podpis „Serie na partię”, „Jeśli pójdziesz”, „Zajęta?”, „Maszyna zajęta”, „Pierwszy raz na tej maszynie”, „Dzień zaliczony jako wizyta w domu”, podpis starszego wpisu „W domu”, galeria systemu projektowego | drobne | poprawione; każde poza galerią ma test |
| Check-in i przegląd liczą Dom D jako ciężką sesję bez podania miejsca | drobne, decyzja o brzmieniu | dopisek „(w domu: N)” (Z115) |
| Luki w testach: karta godzin w dniu samego walking padu, zdanie o jutrze w domu, podpisy po stronie siłowni, plan 5–16 i plan podstawowy z domyślnym domem, zbyt słaby warunek o przycisku | drobne | testy dopisane; warunek porównuje przycisk z paskiem kart |
| Niestabilny test check-inu (czytał poprzedni komunikat) | poza zmianą | test czeka na właściwy komunikat |

Odłożone, bez wpływu na trening:

1. Starsza wersja aplikacji przyjmie kopię z nowym stanem wpisu wstecznego „walking pad” i pokaże te dni jako opuszczone. Dotyczy tylko kopii zrobionej w nowej wersji i wczytanej na urządzeniu, które jeszcze się nie zaktualizowało.
2. `planWizyty` przyjęłoby pozycję „walking pad” w dniu ciężkim w domu; interfejs jej tam nie podaje (pilnuje tego `opcjeDnia`).
3. Kratka starszego wpisu „W domu” ma w siatce opis „walking pad”; arkusz uzupełniania i lista wizyt mówią, czym ten wpis jest.
4. Przegląd po 2 i 4 tygodniach wymienia ćwiczenia z siłowni jako „brak wizyt” w tygodniach domowych. To prawda; zmieni się z domowymi wersjami sesji.
5. Teksty galerii systemu projektowego nie mają testu.

Poza oceną sprawdzającego, do autora planu (oba pytania są w prośbie z 26.12.2026): czy Dom D ma przez tygodnie w domu przesuwać kolejkę i poziom planu tak jak sesje A i B oraz czy „ok. 30 min” dla Dom D jest realne. Do odpowiedzi zostaje tak, jak mówią dokumenty planu.

Celowe usterki wprowadzane przez wykonawcę są opisane w `docs/etap-2/POSTEP.md`.

Czeka na właściciela: odpowiedź projektu z planem na prośbę z 26.12.2026 (plik `PLAN_wersje_domowe.md`). Przegląd całej aplikacji przed odbiorem (krok C3) przesunięty za tę zmianę.

## Domowe wersje sesji z dokumentu autora planu (26.12.2026)

Właściciel wgrał 26.12.2026 dokument autora planu `PLAN_wersje_domowe.md` (odpowiedź na prośbę z tego samego dnia) ze
słowem „gotowe”. Dokument nie jest częścią repozytorium. Plan zmian: `docs/etap-2/PLAN-WERSJE-DOMOWE.md`. Wersja 2C.3.

### Co rozstrzyga dokument

| Nr | Decyzja autora planu | Stan |
|---|---|---|
| 1 | Tygodnie 1–4 w domu zostają z tym samym kalendarzem, poziomami i kolejką sesji; zmieniają się tylko ćwiczenia i sprzęt. W planie podstawowym te same pozycje mają te same wersje domowe, w kolejności planu podstawowego. | wdrożone |
| 2 | Zapas a upadek: poziomy 1–2 jak na siłowni; od poziomu 3 w ćwiczeniach bezpiecznych w pojedynkę ostatnia seria do upadku, pozostałe z RIR 1; w ćwiczeniach ryzykownych nigdy upadku; wizyty lekkie bez upadku. | wdrożone według liczb z tabeli; autor prosi o potwierdzenie (pytanie w pliku „Pod ręką”) |
| 3 | Progresja w domu: powtórzenia → ciężar → tempo i pauza → trudniejszy wariant → wyższy zakres do 30. Zakres 8–30 zostaje. | podpowiedzi wdrożone; autor prosi o potwierdzenie; oznaczanie „sufitu sprzętu” niezbudowane (Z128) |
| 4 | „Dom D” zostaje krótką sesją awaryjną (ok. 30 min); lekki dzień w domu to domowa wersja L1 i L2; „walking pad i dead bug” zostaje tylko wersją skróconą wizyty L. | wdrożone; skutki „Dom D” dla kolejki i poziomu to założenie Z121 |
| 5 | Bez zmian: harmonogram, kolejka, poziomy, liczba serii, przerwy, reguła oceny porannej, wersja skrócona (w domu walking pad). | pilnuje tego test równoważności na każdym dniu czterech tygodni obu wariantów |

Tabela działu 2 dokumentu (20 wierszy: sesja A 6, B 8, L1 3, L2 3) jest w `data/plan-dom.json`; listy wariantów
domowych 14 slotów planu 5–16 (dział 3) w `data/plan-5-16.json`; karty T32–T42 (dział 5) w `data/cwiczenia.json`;
komunikaty bezpieczeństwa (dział 6) w `data/plan-dom.json`. Wszystko przenosi `tools/wersje-domowe-z-dokumentu.py`
(karty: `tools/karty-z-planu.py`), który porównuje ręczne przypisania z tekstem dokumentu i liczby serii oraz przerwy
z planem siłownianym.

### Założenia przyjęte przy budowie, do poprawek właściciela

| Nr | Założenie | Dlaczego tak |
|---|---|---|
| Z121 | „Dom D” wybrany jako krótka sesja awaryjna nie zajmuje miejsca w kolejce: sesja A albo B zostaje następna, a „Dom D” nie liczy się do poziomu planu ani do progu ciężkich sesji tygodnia. Dzień jest zaliczony (kratka wizyty). | Dokument nazywa „Dom D” sesją awaryjną na dni bez czasu i nie mówi nic o kolejce. Gdyby liczył się jak sesja A lub B, dało się by dojść do wyższego poziomu samymi 30-minutowymi sesjami. Starsze zapisy „Dom D” z miejscem w kolejce liczą się jak dotąd. Pytanie w pliku. |
| Z122 | Zamiennik, dla którego tabela nie podaje własnych liczb, bierze zakres powtórzeń i RIR wiersza; własne liczby mają podciąganie i negatywy, Pallof press i spacer z kettlebellem, a dead bug bierze zakres z planu 1–4. | Tabela ma jeden zakres na wiersz i wyjątki zapisane wprost („T32: …; T33: …”). |
| Z123 | Rozgrzewka w domu trwa tyle co w sesji (10–15 albo 20–25 min) i idzie na walking padzie z jego prędkością z planu (4–5,5 km/h), a nie z prędkością bieżni z siłowni. | Dokument mówi tylko „w domu walking pad zamiast bieżni”; tę prędkość plan podaje dla walking padu. |
| Z124 | Liczby z tabeli dla poziomów 3–4 (niższy RIR, ostatnia seria do upadku) działają od razu. | Właściciel 26.12.2026 sam poprosił o serie bliżej upadku w domu; tabela autora jest węższa niż ta prośba. Najwcześniej dotyczy tygodnia 3 (od 4.01.2027). Pytanie o potwierdzenie w pliku. |
| Z125 | W planie 5–16 RIR w domu zostaje taki jak na siłowni. Ćwiczenia z listy „bez upadku” tracą w domu jedynie dopisek o ostatniej serii bliżej upadku (blok 3). | Dla tygodni 5–16 dokument podaje zasadę („zasady b–d we wszystkich tygodniach roboczych”), a nie liczby, i nie rozstrzyga jej dla kilku ćwiczeń (podciąganie, pullover, wyciskanie hantli nad głowę i na podłodze). Zasada jest też wśród spraw do potwierdzenia. Prośba do autora planu jest w pliku. |
| Z126 | Podciąganie i negatywne podciąganie mają w planie 5–16 w domu zakres z tabeli tygodni 1–4 (3–10 i 3–5 opuszczeń), a negatywy warunek końca serii zamiast RIR. | Ogólny zakres domowy 8–30 jest dla nich nie do zrobienia. |
| Z127 | Po górnej granicy powtórzeń we wszystkich seriach podpowiedź w domu podaje kolejny krok z kolumny „Progresja” danej pozycji (plan 1–4) albo ogólną kolejność z decyzji 3 (plan 5–16). Ćwiczenie bez ciężaru też ją dostaje. | Dokument podaje kroki dla każdej pozycji; „ciężar o poziom wyżej” nie ma sensu dla pompek. |
| Z128 | Oznaczanie pozycji jako „sufit sprzętu” nie jest zbudowane. | Zadziałałoby dopiero, gdy seria przekroczy 30 powtórzeń przy niemożliwym do zwiększenia ciężarze; na poziomach 1–2 zakresy kończą się na 20–25. |
| Z129 | „Dom D” jako krótka sesja jest tylko w planie 1–4. | Dokument mówi „od tygodnia 5 także z kettlebellem”, ale nie podaje liczby serii w blokach planu 5–16. |
| Z130 | Komunikaty bezpieczeństwa: sprawdzenie wieży na ekranie rozgrzewki; sprzęt sprawdzany przed serią (hantle, kettlebell, guma) przy pierwszym ćwiczeniu wizyty, które go używa; komunikat ćwiczenia przed jego pierwszą serią i w karcie. Komunikat wspólny dla kilku ćwiczeń jest zawężony do zdań o danym ćwiczeniu. Po przysiadach przypomnienie brzmi „Po serii wstawaj powoli” (bez „najpierw usiądź”). | Dwa pełne pola przed pierwszą serią spychały główny przycisk; dokument każe pokazać komunikaty, nie mówi gdzie. |
| Z131 | Odwrotne rozpiętki w domu są zapisane jako ćwiczenie oburącz z dwoma hantlami (nowy wariant), wznosy bokiem i uginanie ramion też. Karta odwrotnych rozpiętek opisuje wersję domową jednorącz z podparciem. | Dokument mówi „z hantlami” i nie dopisuje „na stronę”, a tam, gdzie chodzi o stronę (wiosłowanie, Pallof press), pisze to wprost. Do autora planu. |
| Z132 | Robione stroną po stronie: wiosłowanie kettlebellem i hantlem, wznosy leżąc bokiem, przysiad bułgarski, spacer z kettlebellem, Pallof press, wyciskanie kettlebella jednorącz, martwy ciąg na jednej nodze. Spacer z kettlebellem aplikacja mierzy czasem (30 s na stronę), nie metrami. | Opis ćwiczeń i zapis „20–30 m lub 30 s na stronę”. |
| Z133 | Bez pola ciężaru (same powtórzenia): podciąganie, negatywy, dipy, unoszenie kolan w zwisie i na wieży, przysiad sissy, ślizgowe uginanie nóg, rozciąganie gumy i Pallof press z gumą. Siła gumy nie jest zapisywana. Spięcia brzucha z nogami na krześle mają pole ciężaru. | Masa ciała i guma nie mają kilogramów do wpisania; wariant spięć jest w tabeli pod „kettlebell lub hantel”. |
| Z134 | Zapamiętany zamiennik dotyczy jednej pozycji jednej sesji w domu (np. podciąganie w sesji A) i jest osobny od wariantów zapamiętanych w planie 5–16. Powrót do wersji z planu kasuje zapamiętanie. | Tak samo działa zapamiętany wariant slotu w planie 5–16. |
| Z135 | Wykresy, dowody postępu i lista przeglądu idą w domu po wersjach domowych czterech głównych ćwiczeń (pompki, podciąganie, wiosłowanie kettlebellem, spięcia z obciążeniem); ćwiczenia z drugiego miejsca zostają na liście, gdy mają zapisane serie. Ćwiczenie bez ciężaru ma dowód postępu w powtórzeniach najlepszej serii. | Ustalenie właściciela z 26.12.2026: „wykresy i wynik brzucha idą po sprzęcie z miejsca, w którym teraz trenujesz”. |
| Z136 | Wynik brzucha w check-inie to ćwiczenie z miejsca, które obowiązywało na koniec tygodnia; gdy go w tym tygodniu nie było, liczy się ćwiczenie z drugiego miejsca. | Liczba nie znika po zmianie miejsca w środku tygodnia. |
| Z137 | Plan serii na partię („Serie na partię”) jest w domu taki sam jak na siłowni; ekran powrotu nazywa opuszczone dni domowe nazwą sesji z harmonogramu („Sesja A”), także te sprzed tej wersji. | W domu to te same sesje. Zastępuje Z119 w części o nazwach. |
| Z138 | Filmy do kart T23–T26, T31–T42 i wariantów domowych dobrano po tytule, kanale i opisie z wyszukiwarki; każdy odnośnik sprawdzono przez oEmbed i po miniaturze. Treści filmów nikt nie oglądał. Tabela: `docs/etap-2/FILMY-DOM.md`. | Dokument zostawia filmy otwarte; plan zmian zaakceptowany przez właściciela obejmuje „karty i filmy do nowych ćwiczeń”. Własny film da się wskazać w karcie ćwiczenia. |
| Z139 | Krótkie nazwy na ekranach: „Spięcia brzucha z obciążeniem”, „Podciąganie na drążku”, „Wiosłowanie kettlebellem”, „Przysiad z kettlebellem” i pozostałe z `logika/nazwy.js`. Dipy na poręczach bez asysty zostają w bibliotece i na listach wariantów. | Nazwy kart są za długie na ekran telefonu. Decyzja „żadnych asyst” dotyczy dipów z asystą (T22). |
| Z140 | Dane z dokumentu nie zawierają imienia właściciela (narzędzie zamienia je na „właściciela” i zatrzymuje się, gdyby zostało); dopisek o podciąganiu z odciążeniem gumą jako „opcji do decyzji” nie trafia do danych. | Repozytorium jest publiczne; decyzja „żadnych asyst”. |

### Co zostaje otwarte w dokumencie (dział 7) i gdzie to jest

Potwierdzenie decyzji 2 i 3, „Dom D” a kolejka: pytania w pliku „Pod ręką”. Wieża z oparciem i podpórkami, gładka
podłoga, liczba podciągnięć: rozstrzyga pierwszy trening, a aplikacja ma do tego „Zamień” z zapamiętaniem. Stopnie
regulacji kettlebella, średnica otworów talerzy, mocowanie wyciągu, ceny: informacje do zakupów, bez wpływu na
aplikację. Podciąganie z odciążeniem gumą: nie (decyzja „żadnych asyst”), chyba że właściciel zdecyduje inaczej.

### Niezależny przegląd kodu wersji domowych (26.12.2026)

Zakres: zmiany `028de8e..dfe027b` (reguły, ekrany, dane i narzędzie wersji domowych). Werdykt: gotowe po poprawkach, bez ustaleń krytycznych; sprawdzający nie znalazł błędu, który gubi dane, wywraca aplikację albo podaje złą liczbę z planu. Porównał dom z siłownią w 336 układach (oba warianty planu, 4 poziomy, 7 dni tygodnia, 6 stanów oceny porannej): 0 różnic w sesji, kolejce, poziomie, trybie, liczbie serii i przerwach, a RIR i dopiski o serii do upadku zgodne z tabelą autora planu. Przeszedł 9 012 pozycji planu 5–16 (każda sesja, blok, tydzień i wariant slotu), zasymulował 29 400 dni (24 193 wizyty, 15 810 zamian, 1 013 krótkich sesji „Dom D”, ze zmianami miejsca i wariantu, starszymi zapisami „Dom D” i wpisami wstecznymi) bez wyjątku i bez naruszenia niezmienników, wygenerował dane od nowa z dokumentów i przeszedł wizyty w przeglądarce. Nie sprawdzał: telefonu, treści filmów, trybu jasnego, pliku „Pod ręką”.

| Ustalenie | Waga | Co zrobiono |
|---|---|---|
| Przypomnienie „wstawaj powoli” nie pokazywało się po sześciu ćwiczeniach domowych (prostowanie ramion leżąc, przysiad z kettlebellem, przysiad sissy, ślizgowe uginanie nóg, przysiad bułgarski, wznosy leżąc bokiem): `data/plan-dom.json` miał `wolneWstawanie` w starym kształcie, a ekran czytał dwie listy | ważne | dane wygenerowane od nowa narzędziem; reguła `wstawanieDomowe` w `logika/dom14.js`; test kształtu danych i test w przeglądarce |
| Przycisk „Zrobione” był spychany poniżej progu z własnego testu projektu (870 px przy ekranie 440×956): pierwsze ćwiczenie sesji A 906 px, na poziomach 3–4 954 px, wizyty L1 930 px, wiosłowanie w sesji B 908 px | ważne | komunikat sprzętu sprawdzanego przed serią stoi pod przyciskiem (`sprzetDomowy`), komunikat ćwiczenia nad nim (Z144); test przechodzi wszystkie ćwiczenia sesji A, B, L1 i L2 na poziomie 4 z progiem 870 px |
| Wynik spięć brzucha mieszał ciężką Sesję A z lżejszą wizytą L1 (w domu to ten sam klucz `T25:hantel`): check-in podawał autorowi planu wynik z wizyty L1, wykres skakał, dowód postępu znikał | ważne | `serieHistorii` w `logika/progresja.js`: gdy wariant ma zapisy z ciężkich sesji planu, wykres, dowód postępu, check-in i przegląd biorą tylko je (Z141) |
| Po wizycie w domu ekran pisał „Bez przyrostu względem ostatniego razu”, gdy przybyło powtórzeń w pompkach albo podciąganiu | ważne | `dowodPostepu` daje dowód w powtórzeniach albo sekundach dla ćwiczenia bez dokładanego ciężaru; zdanie w `ekrany/po.js` bez kilogramów |
| Podpowiedź progresji gubiła pierwszy krok planu, gdy nie były nim „powtórzenia” (Pallof press, podciąganie), wracała przy każdej sesji dla zakresu bez rozpiętości, dawała zamiennikowi kroki wersji głównej i cofała licznik powtórzeń tam, gdzie plan nie przewiduje progresji | ważne | `krokProgresji` i `wartosciStartowe` w `logika/progresja.js` (Z142) |
| Po zamianie w trakcie pozycji (jedna seria podciągania, potem negatywy) nie było tempa, warunku końca serii ani komunikatu ćwiczenia; opis w arkuszu zamiany nie podawał tempa | drobne według sprawdzającego, podniesione do ważnych: to ścieżka z pierwszej Sesji A w domu | uwagi ćwiczenia liczą serie zrobione tym ćwiczeniem; tempo i warunek końca stoją przed każdą serią; `opisPozycji` podaje tempo |
| Plan 5–16: zamiana wariantu w trakcie wizyty zostawiała stary RIR (negatywy z „RIR 2”, ćwiczenie „bez upadku” z dopiskiem o ostatniej serii) | drobne, poprawione | `pozycjaWariantu` bierze RIR i dopisek z planu nowego ćwiczenia oraz tryb wizyty |
| „Zapamiętaj” przy dead bugu w wersji skróconej nic nie zmieniało i zostawiało przełącznik | drobne, poprawione | `daSieZapamietac` (Z145) |
| Plan 5–16: domyślny wariant sesji C w domu (`T16:hantel`) nie istniał na nowej liście slotu; podciąganie i negatywy brane na siłowni miały zakres 8–30 | drobne, poprawione | narzędzie usuwa domyślne warianty spoza list i mówi o tym (Z143); własny zakres ćwiczenia działa niezależnie od miejsca; test danych |
| Wizyta lekka w domu: ekran mówił „zwolnij na 1–2 min”, komunikat po walking padzie „2–3 min” | drobne, poprawione | jedna liczba z planu wizyty w obu miejscach |
| Główny wykres pomijał zapamiętany zamiennik (negatywy nie miały wykresu) | drobne, poprawione | `kluczoweDla` i `odpowiednikDomowy` biorą zapamiętany zamiennik pozycji |
| Krótka sesja „Dom D”: opis w arkuszu nie mówił o ciężkich sesjach tygodnia, check-in jej nie wymieniał | poza oceną sprawdzającego, poprawione | zdanie w `skutekPlanu`; dopisek „do tego krótka sesja „Dom D”: N” w check-inie i przeglądzie |

Założenia dopisane po przeglądzie:

| Nr | Założenie | Dlaczego tak |
|---|---|---|
| Z141 | Historia ćwiczenia (wykres, dowód postępu, wynik w check-inie, przegląd) idzie po ciężkich sesjach planu, gdy ćwiczenie w tym wariancie w nich występuje. Wizyty lekkie z tym samym ćwiczeniem zostają w zapisie i są punktem odniesienia tylko dla następnej wizyty lekkiej. Dotyczy też siłowni (wznosy bokiem i odwrotne rozpiętki są tam w sesji i w wizycie L na tej samej maszynie). Starsza sesja „Dom D” i krótka sesja awaryjna do ciężkich sesji planu nie należą. | W wizycie lekkiej ćwiczenie jest celowo lżejsze; zmieszane dawało wykres w zęby i zaniżony wynik dla autora planu. |
| Z142 | Podpowiedź po górnej granicy w domu: wersja z planu, której kroki zaczynają się od „powtórzenia”, dostaje kolejny krok; inna kolejność jest podana w całości jako informacja; zamiennik dostaje kolejność ogólną z decyzji 3 dokumentu; zakres bez rozpiętości nie ma podpowiedzi. Licznik powtórzeń wraca na dół zakresu tylko wtedy, gdy kolejnym krokiem jest większy ciężar. Zastępuje Z127 w szczegółach. | Aplikacja nie wie, na którym kroku jest właściciel, gdy plan nie zaczyna od powtórzeń, więc nie zgaduje. |
| Z143 | Sesja C planu 5–16 w domu: slot „najszerszy” bierze pierwszy wariant listy (podciąganie, to samo co w A), bo dawny wariant domyślny (wiosłowanie hantlem) nie jest już na liście. Uwaga sesji „inny chwyt lub maszyna niż w A” zostaje na ekranie. Klatka w sesji C zostaje przy wyciskaniu hantli na podłodze (ustalenie z 23.12.2026), choć nowa lista stawia przed nim dipy. | Dokument nie mówi, czym sesja C ma się różnić od A w domu; pytanie do autora planu w prośbie o doprecyzowanie. |
| Z144 | Komunikat sprzętu sprawdzanego przed serią (hantle, kettlebell, guma) stoi pod przyciskiem serii, raz na wizytę; komunikat samego ćwiczenia nad przyciskiem. Zmienia Z130 w części o miejscu. | Dwa pola nad przyciskiem spychały go poniżej widocznej części ekranu telefonu. |
| Z145 | Zapamiętać można tylko opcję z wiersza planu; dead bug w wersji skróconej wizyty lekkiej działa na jeden dzień. | Następna wizyta i tak zaczęłaby od wersji z planu. |
| Z146 | Ciężka sesja wybrana ręcznie w domu jest w całości także w dniu, w którym reguła oceny porannej zmniejszyłaby trening: zostaje też seria do upadku z tabeli (poziomy 3–4). | Decyzja właściciela z 24.12.2026 („normalny, standardowy dzień ciężki”). Dokument autora daje regułom porannym pierwszeństwo przed RIR z tabeli; w aplikacji działa to dla planu z harmonogramu. Sprawdzający zostawił to do rozstrzygnięcia. |

Rozstrzygnięcia w sprawach, których sprawdzający nie oceniał:

- Krótka sesja „Dom D” w dniu „o serię mniej” ma mniej serii i krótszy czas: zostaje, to ta sama reguła poranna co dla każdej wizyty.
- Dead bug nie jest proponowany, gdy wersja skrócona zastępuje ciężką sesję: zostaje, dokument wymienia go przy wersji skróconej wizyty L.
- Dead bug bierze 8–10 powtórzeń z planu 1–4, a nie zakres wiersza w sekundach: zostaje (Z122).
- Wtorkowy „Dom D” planu podstawowego (tygodnie 3–4) zostaje obok nowej roli awaryjnej: dokument go nie zmienia.

Odłożone, bez wpływu na trening w najbliższych tygodniach:

1. Przycisk RIR 0. Od poziomu 3 ostatnia seria bywa planowana do upadku, a ekran pozwala zapisać najmniej RIR 1. Do zrobienia przed poziomem 3 (najwcześniej 4.01.2027); warunek progresji musi wtedy znać plan każdej serii osobno.
2. Narzędzie wersji domowych: po przeglądzie zatrzymuje się przy innym brzmieniu zapisu RIR („ost. 0 na P3 i P4”, „nigdy do upadku”, „ost. 0 od P3”) i przy zmianie wariantu pod tym samym numerem karty w tabeli działu 2 (słowa kontrolne `SLOWA_WARIANTU`); sprawdzone na pięciu zmienionych kopiach dokumentu, dane bez zmian. Zostało: tagi sprzętu i warianty slotów planu 5–16 nie są porównywane z tekstem, wiersz działu 6 dla nieznanej karty jest przyjmowany, a zakres podany w dokumencie dla dead buga byłby pominięty. Do poprawienia przed wczytaniem uzupełnienia od autora planu.
3. Imię właściciela jest literałem w narzędziu (filtr) i w dwóch testach, które pilnują, że nie trafia do danych. W danych go nie ma.
4. Karta Pallof pressa mówi „żeby wyciąg obrócił tułów” także przy wersji z gumą (tekst karty pochodzi z dokumentu planu).
5. Arkusz przywracania kopii nazywa zapamiętane zamienniki domowe „inne ustawienia”.
6. Ekran Dziś przy siłowni wybranej na jeden dzień, zaplanowanym dniu wolnym, wpisanej ocenie i bez zapisanych maszyn: przycisk filmu ma 2 px zapasu nad paskiem kart.
7. Wizyta zaczęta przed aktualizacją: ekran Dziś pokazuje nazwę i listę nowej sesji, a „Wracam do wizyty” otwiera starą.
8. Wykresy pompek i wiosłowania idą po starszych wariantach z sesji „Dom D”, dopóki nowych sesji nie będzie więcej.

Celowe usterki wprowadzane przez wykonawcę są opisane w `docs/etap-2/POSTEP.md`.

## Odpowiedzi właściciela z 26.12.2026 i okres bez zmian do weryfikacji

Właściciel odpowiedział na wszystkie pytania z trzynastego wydania pliku „Pod ręką” (tekst skopiowany z pliku i wklejony w rozmowie) i dopisał: „i na razie zostawiamy w spokoju - niech podziała, sprawdzi się w praktyce; za 1-2 tyg. weryfikacja”.

### Osiem decyzji

| Pytanie | Odpowiedź | Co to znaczy dla aplikacji | Potwierdza |
|---|---|---|---|
| Mniejszy zapas w domu od trzeciego poziomu planu | A: zostaje jak w tabeli autora planu | Bez zmian. Od poziomu 3 niższy RIR i ostatnia seria do upadku tam, gdzie tabela to przewiduje; reguła oceny porannej ma pierwszeństwo dla planu z harmonogramu. | Z124 |
| Co robić w domu po dojściu do górnej granicy powtórzeń | A: nowa kolejność autora planu, najpierw ciężar | Bez zmian: powtórzenia, ciężar, tempo i pauza, trudniejszy wariant, wyższy zakres. | Z127 |
| „Dom D” zamiast ciężkiej sesji: kolejka i poziom planu | A: „Dom D” nie zastępuje sesji z kolejki | Bez zmian: dzień zaliczony, sesja A albo B czeka, „Dom D” nie liczy się do poziomu ani do ciężkich sesji tygodnia. | Z121 |
| Reguła o talii w przeglądzie po 2 i 4 tygodniach | A: zostaje do oceny właściciela | Bez zmian: przegląd pokazuje pomiary obok reguły, bez werdyktu. | Z90 |
| Trening bez telefonu a awans poziomu planu | A: zostaje jak jest | Bez zmian: do awansu liczą się ciężkie sesje poprowadzone w aplikacji; wpis wsteczny zapala kratkę, ale awansu nie daje. | Z55 |
| Wieczorny przycisk na ekranie powrotu a ocena poranna | A: jedno dotknięcie do wizyty | Bez zmian. | Z33 |
| Godzina końca treningu przy późniejszym wyjściu | B: zostają zaplanowane godziny | Bez zmian. Właściciel odrzucił rekomendację „licz od teraz”: nie wracać do niej bez jego prośby. | brak założenia |
| Porządek na GitHubie | A: tak, zaktualizuj | Gałąź `main` przesunięta na stan gałęzi roboczej (bez wymuszania; `main` była jej przodkiem). Strona i aplikacja na telefonie korzystają z `gh-pages`, więc nic się w nich nie zmieniło. | decyzja 7 z 17.12.2026 |

Żadna odpowiedź nie zmienia kodu aplikacji: wersja zostaje 2C.3.

### Dwie informacje z telefonu

- **Wersja iOS: 27.2.1.** Apple opisało w informacjach o wydaniu Safari 26.1 poprawkę „Fixed a bottom gap appearing on layouts with viewport-sized fixed containers on iOS” (https://developer.apple.com/documentation/safari-release-notes/safari-26_1-release-notes). System właściciela jest nowszy, więc ma ją od dawna, a informacje o wydaniach Safari 26.2, 27.0, 27.1 i 27.2 (przeczytane 26.12.2026 w dokumentacji Apple) nie wymieniają ani podobnej poprawki, ani powrotu tego błędu. Wniosek: jeśli pusty pas pod dolnym paskiem kart nadal jest na telefonie, aktualizacja systemu go nie usunie i potrzebne będzie obejście w aplikacji. Zastrzeżenie: nie wiadomo, na jakim systemie powstał zrzut z 22.12.2026, ani czy pas jest jeszcze widoczny (właściciel po testach w praktyce nie zgłosił uwag).
- **Wiersz „Ekran” z Ustawień aplikacji: brak.** W tym polu właściciel wpisał model telefonu (iPhone 17 Pro Max), który był już znany. Liczby są potrzebne tylko do obejścia pustego pasa, więc pozycja zostaje w pliku jako nieobowiązkowa: „tylko jeśli pas nadal widać”.

### Okres bez zmian

- Do weryfikacji (właściciel: „za 1-2 tyg.”, czyli mniej więcej 2–10 stycznia 2027; naturalne terminy to niedziele 3 i 10 stycznia, przy check-inie) aplikacja zostaje w wersji 2C.3. Nie wydaję nowych wersji i nie zmieniam `gh-pages`, chyba że właściciel sam o to poprosi, na przykład gdy coś przeszkodzi mu w treningu.
- Odłożone do weryfikacji: zapis serii do upadku jako RIR 0 (plan domowy przewiduje taką serię od poziomu 3; do tego czasu właściciel zapisuje ją jako RIR 1), prośba do autora planu o doprecyzowanie (dobrze, żeby odpowiedź była przed startem tygodnia 5), krok C3 (przegląd całości i odbiór), etap 3 (powiadomienia).
- Na weryfikację właściciel ma w pliku „Pod ręką” raport z telefonu i pola na uwagi; dział „Weryfikacja” mówi, co obserwować i co będzie wtedy do rozstrzygnięcia.

### Pytanie o drugie urządzenie i synchronizację

Właściciel zapytał w komentarzu do pliku, a potem w rozmowie („tak z ciekawości”), czy dane łączą się między urządzeniami i czego wymagałaby synchronizacja. To nie jest decyzja ani zakres prac; zapis jest tu po to, żeby kolejna sesja nie zaczynała tematu od zera.

- Stan: dane się nie synchronizują (decyzje „bez kont, logowania i serwera” i „dane lokalnie na urządzeniu”). Przenosi je tylko plik kopii, który zastępuje wszystkie dane na urządzeniu docelowym (Z57).
- Co byłoby potrzebne: miejsce na dane poza telefonem i sposób rozpoznania właściciela. Strona projektu (GitHub Pages) podaje wyłącznie pliki i niczego nie zapisuje, więc doszłaby osobna, mała usługa albo konto u dostawcy.
- Trzy drogi, od najmniejszej: (1) automatyczna kopia całości w chmurze i pobieranie nowszej kopii na drugim urządzeniu, z szyfrowaniem po stronie telefonu; zmiana mała do średniej, ale naraz zapisuje jedno urządzenie; (2) łączenie rekord po rekordzie: znaczniki czasu i znaczniki usunięcia w każdym rekordzie, reguły konfliktu (na przykład dwie wizyty tego samego dnia przy zasadzie jednej wizyty dziennie), kolejka zapisów bez sieci; zmiana duża, skupiona w `baza/` i w zapisie wizyty, a reguły planu i ekrany zostają, bo regularność, poziom i wykresy liczą się z zapisanych wizyt; (3) aplikacja natywna z synchronizacją iCloud: pisanie od nowa i płatne konto deweloperskie Apple.
- Temat wraca tylko na prośbę właściciela; wymagałby zmiany decyzji o braku kont i serwera oraz osobnego porównania usług z aktualnymi cennikami.
- Odpowiedź właściciela (26.12.2026, noc): „na razie nic nie będziemy zmieniać”. Zamierza korzystać z aplikacji na Macu w trakcie sesji i po sesji przejść tę samą wizytę na telefonie, który zostaje zapisem głównym. Instrukcja (adres, „Dodaj do Docka”, przeniesienie kopii z telefonu na Maca) jest w pliku „Pod ręką”, dział „Drugie urządzenie”. Skutki sprawdzone w kodzie: na komputerze aplikacja nie pokazuje ekranu instalacji (`czyIOS` w `platforma/urzadzenie.js`), wizyta przeklikana w kilka minut nie wchodzi do szacunku czasu (`czasWizyty` bierze wizyty od 10 minut), a rozgrzewkę da się zakończyć od razu. Przy weryfikacji pamiętać, że godziny wizyt na telefonie mogą być z tego powodu sztuczne.

## Pytania, które wyszły w budowie

Tu trafiają nowe reguły, których plan ani specyfikacja nie rozstrzygają. Aplikacja ma dla każdej ostrożne ustawienie domyślne, a lista idzie do właściciela przy odbiorze punktu kontrolnego. Po potwierdzeniu pytanie przechodzi do tabeli decyzji.

Stan na 26.12.2026 w nocy: wszystkie pytania z pliku „Pod ręką” są rozstrzygnięte (dział „Odpowiedzi właściciela z 26.12.2026 i okres bez zmian do weryfikacji”). W pliku nie czeka żadna decyzja. Zostały informacje nieobowiązkowe: wiersz „Ekran” z Ustawień aplikacji (tylko gdy pusty pas pod dolnym paskiem nadal widać), uwagi po sesjach w domu, sposób pomiaru ramienia i klatki (Z94) oraz to, czy brzmienie „Masa spada” (Z92) odpowiada właścicielowi.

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
| plan na dziś | To, co aplikacja proponuje danego dnia po wyborze właściciela i po regule oceny porannej. Arkusz wyboru nazywa się „Plan na dziś”, odnośnik do niego „Inny plan na dziś”. |
| sesja rdzenia | Sesja A, B albo C planu 5–16. Idą kolejką A, B, C; opuszczona wraca jako następna. |
| dodatek | Sesja D (tryb 4×) i wizyty lekkie L1–L4 (tryb codzienny) planu 5–16. Opuszczonego dodatku się nie nadrabia. |
| tryb | Układ tygodnia planu 5–16: 3×, 4× albo codzienny. W planach 1–4 to samo pojęcie nazywa się wariantem planu (codzienny, podstawowy). |
| blok, deload | Blok to 4 tygodnie planu 5–16; czwarty tydzień bloku to deload (mniej serii, RIR 4, ciężary bez zmian). |
| slot, wariant | Slot to miejsce w sesji planu 5–16 dla jednej funkcji mięśnia (np. „klatka – wyciskanie”); wariant to konkretne ćwiczenie na konkretnym sprzęcie, które je wypełnia na siłowni albo w domu. |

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
