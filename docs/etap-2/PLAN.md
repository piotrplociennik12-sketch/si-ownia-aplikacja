# Plan etapu 2: aplikacja

**Stan: zaakceptowany przez właściciela 17.12.2026** („Akceptuję plan”, co obejmowało odpowiedź A we wszystkich siedmiu pytaniach z sekcji 11; założeniom z sekcji 12 właściciel się nie sprzeciwił). To jest plan obowiązujący. Zmiany w nim wymagają wpisu w `docs/DECYZJE.md`. Postęp prac jest w `docs/etap-2/POSTEP.md`.

## 1. Co powstaje

Aplikacja na iPhone'a instalowana z przeglądarki (PWA), zgodna z `docs/SPEC.md` i z kodem wyboru z design mapy:

```
1A 2C 3C 4A 5D 6C 7D 8B 9C 10A 11D 12A 13B 14B 15B 16C 17B 18B 19A 20B P#9F1239
```

Zakres to 14 pozycji MVP ze specyfikacji (sekcja 4). Poza zakresem zostają: powiadomienia (osobny etap 3), eksport do arkusza (model danych jest na niego gotowy), plan na tydzień 5 i dalej.

Wzorcem zachowania jest prototyp z etapu 1 w stanie wyjściowym. Aplikacja jest pisana od nowa, bo prototyp obsługuje 67 wariantów, a aplikacja potrzebuje 20 wybranych. Przejmuje z prototypu style, układ ekranów, teksty i sprawdzenia z testu regresji.

## 2. Technologia

Decyzja: JavaScript w modułach przeglądarki, bez frameworka i bez kroku budowania kodu. Ekrany są szablonami biblioteki lit-html, wgranej do repozytorium. Dane leżą w IndexedDB za własną, małą warstwą. Service worker jest pisany ręcznie. Typy sprawdza TypeScript na komentarzach w kodzie, wyłącznie jako narzędzie przy pracy.

| Opcja | Za | Przeciw | Kiedy byłaby lepsza |
|---|---|---|---|
| **A. Moduły JavaScript i lit-html w repozytorium (wybrana)** | W działającej aplikacji nie ma zależności, więc nic się samo nie aktualizuje i nie psuje. Pliki czyta się wprost. Praca bez sieci nie wymaga dodatkowych narzędzi. lit-html aktualizuje na ekranie tylko to, co się zmieniło, więc nie gubi fokusu ani przewijania, a wartości wstawia jako tekst (wstawienie kodu HTML wymaga osobnej, jawnej instrukcji). | Więcej własnego kodu pomocniczego: nawigacja, stan, formularze. Brak gotowych komponentów. | Dla jednej osoby i kilkunastu ekranów jest najprostsza w utrzymaniu. |
| B. TypeScript, Vite i Preact albo Svelte | Wygodniejsza przy dużej aplikacji i zespole: komponenty, bogaty ekosystem. | Krok budowania i kilkadziesiąt zależności do utrzymania. Każda sesja pracy musi je instalować, a każda aktualizacja może coś zepsuć. | Gdyby aplikacja miała urosnąć do kilkudziesięciu ekranów albo dostać zespół. |
| C. Natywna aplikacja w SwiftUI | Alarm końca przerwy przy zablokowanym ekranie, pewna haptyka, powiadomienia bez serwera. | Konto deweloperskie albo podpisywanie co 7 dni, budowa tylko na Macu właściciela. Z sesji w chmurze nie da się jej zbudować ani zainstalować. | Po 4 tygodniach użycia, jeśli brak alarmu albo powiadomień okaże się realną przeszkodą (ocena w `docs/etap-1/03-platforma-ios.md`). |

Sprawdzone 17.12.2026 w rejestrze npm: lit-html 3.3.3, licencja BSD-3-Clause, plik główny ma 7 KB i nie importuje niczego spoza pakietu, więc działa bez kroku budowania.

Decyzja z etapu 1 „bez frameworka i bez zależności” dotyczyła makiety. Tu dochodzi jedna mała biblioteka w repozytorium, z licencją, w przypiętej wersji.

## 3. Struktura plików

```
app/                        aplikacja, czyli to, co trafia na telefon
  index.html                jeden plik HTML: powłoka aplikacji
  manifest.webmanifest      nazwa, ikony, kolory, tryb pełnoekranowy
  sw.js                     service worker: praca bez sieci i aktualizacje
  wersja.json               numer wersji i lista plików do zapamiętania (generowane)
  ikony/                    ikona aplikacji w kilku rozmiarach
  kroje/                    Barlow i Barlow Condensed (z etapu 1)
  css/
    tokens.css              kolory (bordo, tryb ciemny i jasny), kroje, odstępy
    komponenty.css          przyciski, karty, arkusze, kratki siatki, timer
    ekrany.css              układ ekranów
  dane/                     kopia data/*.json (generowane)
  vendor/lit-html/          biblioteka szablonów z licencją
  js/
    main.js                 start, nawigacja, rejestracja service workera
    stan.js                 jeden magazyn stanu aplikacji
    baza/                   IndexedDB: schemat, zapis, odczyt, kopia (eksport i import)
    logika/                 czyste funkcje bez ekranu (sekcja 5)
    ekrany/                 dzis, sesja, po-wizycie, regularnosc, postep, cwiczenia,
                            powrot, checkin, ustawienia, start, instalacja
    komponenty/             arkusz, timer, siatka, zapis serii, film
    platforma/              blokada wygaszania, stuknięcie, dźwięk, trwałe przechowywanie
  system/index.html         system projektowy: galeria kolorów, typografii i komponentów
test/
  logika/                   testy funkcji planu (Node, bez przeglądarki)
  e2e/                      testy całej aplikacji w przeglądarce (Playwright)
tools/
  build-app.mjs             kopiuje dane i generuje wersja.json
  serwer.mjs                lokalny serwer do testów
docs/etap-2/                ten plan, instrukcja instalacji i kopii, protokół odbioru
```

Katalog `etap-1/`, design mapa i prototyp zostają bez zmian jako wzorzec. Dane planu mają jedno źródło: `data/*.json`.

Adres aplikacji: `https://piotrplociennik12-sketch.github.io/si-ownia-aplikacja/app/`. Service worker obejmuje tylko katalog `app/`, więc nie rusza stron etapu 1.

## 4. Model danych

Dane zostają na telefonie, w IndexedDB. Jeden wiersz tabeli `serie` to jedna seria ze wszystkim, co potrzebne do analizy, więc eksport do arkusza będzie zwykłym zapisaniem tej tabeli jako CSV.

| Magazyn | Jeden wiersz to | Pola |
|---|---|---|
| `serie` | jedna seria | dzień, wizyta, sesja, poziom planu, pozycja w planie, ćwiczenie, wariant sprzętowy, zamiennik za, numer serii, obciążenie, jednostka (kg albo numer otworu), powtórzenia albo sekundy, RIR, godzina zapisu |
| `wizyty` | jedna wizyta | dzień, sesja, stan (pełna, niepełna, skrócona, dom, odpoczynek z reguły), początek, koniec, korekta z oceny porannej, czy skrócona na żądanie, bieżnia (minuty, prędkość), uwagi |
| `oceny` | jeden poranek | dzień, ocena 0–10, objawy pogorszenia po wysiłku, masa (opcjonalnie) |
| `checkiny` | jeden tydzień | tydzień, talia, ramię i klatka (co 4 tygodnie), uwagi; średnia masy, liczba wizyt i najwyższa ocena są liczone z danych |
| `maszyny` | jedno ćwiczenie w wariancie | ustawienie maszyny (numer otworu), zdjęcie, uwagi |
| `dziennik` | jedno zdarzenie | zmiana wariantu, ustalenie bazy od nowa, flaga i powtórka tygodnia, wpis wsteczny |
| `ustawienia` | jedna wartość | wariant, data startu, godzina wyjścia, czas dojścia, zdanie celu, data ostatniej kopii |

Zasady:

- Stan pochodny (passa, poziom planu, tydzień ukończony, baza oceny) nie jest zapisywany. Liczą go funkcje z `logika/` z wizyt, serii, ocen i dziennika. Dzięki temu poprawka reguły nie wymaga przerabiania danych na telefonie.
- Doba kończy się o 4:00, więc wizyta po północy należy do poprzedniego dnia.
- Kopia to jeden plik JSON ze wszystkimi magazynami i numerem wersji schematu. Zdjęcia maszyn wchodzą do kopii opcjonalnie.
- Aplikacja nie ma pól na rozpoznania ani leki. Dane z aplikacji (serie, oceny, masa) nigdy nie trafiają do repozytorium.

## 5. Logika planu

Reguły planu są czystymi funkcjami bez ekranu i bez bazy danych, więc da się je sprawdzić testami, zanim powstanie interfejs.

| Moduł | Co liczy | Kryteria akceptacji ze specyfikacji |
|---|---|---|
| `czas` | dzień planu z granicą doby 4:00, tydzień od daty startu, rozruch | 2 |
| `harmonogram` | typ dnia w wariancie, kolejkę sesji A i B, powrót opuszczonej sesji do kolejki, poziom planu 1–4 z powtórkami | 2, 5 |
| `sesja` | pozycje wizyty z liczbą serii, zakresem powtórzeń, RIR i przerwą dla poziomu; serie rozgrzewkowe; zamienniki; przewidywany czas | 3, 7 |
| `korekty` | bazę oceny porannej, korektę „o serię mniej”, wersję skróconą z reguły i na żądanie, rezerwę 2 dni w tygodniu, flagę | 4, 5 |
| `progresja` | poprzedni wynik ćwiczenia w wariancie i podpowiedź podwójnej progresji | 6 |
| `regularnosc` | stan każdego dnia w siatce, passę „nigdy dwa razy z rzędu”, licznik tygodnia i próg, moment pokazania ekranu powrotu | 8 |
| `dowody` | jedną różnicę względem poprzedniej sesji po wizycie | — |
| `bezpieczenstwo` | które komunikaty pokazać po którym ćwiczeniu | — |

Przykłady z kryteriów 2 i 3 (np. „codzienny, tydzień 1, środa: Sesja B”, „T01 w tygodniu 3: 3 serie, 8–12 powtórzeń, RIR 3, przerwa 2 min”) stają się testami przed napisaniem ekranów.

## 6. Etapy i punkty kontrolne

Praca idzie małymi krokami, ale właściciel ma trzy punkty kontrolne. Każdy kończy się wersją, którą da się używać, i krótką listą do sprawdzenia na telefonie.

### 2A. Wersja na siłownię

| Krok | Co powstaje |
|---|---|
| A1. Fundament i system projektowy | Struktura i narzędzia. Kolory, typografia i komponenty w wybranych wariantach, wyjęte z prototypu. Galeria systemu projektowego. Powłoka aplikacji: ikona, praca bez sieci, instrukcja instalacji widoczna w karcie Safari. |
| A2. Dziś i plan | Pierwsze uruchomienie: wariant, data startu, godzina wyjścia, zdanie celu. Silnik planu z testami kryteriów 2 i 3. Ekran Dziś z prawdziwą datą: karta wizyty, odliczanie i lista rzeczy. Zapis oceny porannej i masy, na razie bez korekt. 22 karty ćwiczeń z filmem w arkuszu. |
| A3. Sesja | Prowadzenie wizyty i zapis serii z wartościami z poprzedniej sesji oraz podpowiedzią progresji. Timer liczony z zegara, blokada wygaszania, stuknięcie, sygnał końca przerwy. „Zajęta?”. Ustawienie i zdjęcie maszyny (zadanie zero). Zakończenie wizyty. Eksport kopii do pliku. |

Sprawdzenie na telefonie: instalacja według instrukcji, tryb samolotowy, jedna prawdziwa wizyta, sześć sprawdzeń z `docs/etap-1/03-platforma-ios.md`, eksport kopii.

Gotowe, gdy testy potwierdzają kryteria 1, 2, 3, 6, 7 i 11, a właściciel zrobił z aplikacją wizytę.

### 2B. Pilnowanie

| Krok | Co powstaje |
|---|---|
| B1. Regularność | Siatka „stos 12 tygodni”, passa, licznik tygodnia z progiem. Ekran po wizycie: kratka i dowód postępu. Ekran powrotu. Wpis wsteczny wizyt sprzed aplikacji. |
| B2. Reguły | Baza oceny porannej i korekty wizyty według tabeli. Wersja skrócona na żądanie z rezerwą 2 dni. Flaga, blokada awansu i powtórka tygodnia. Komunikaty bezpieczeństwa w miejscach z planu. |

Sprawdzenie na telefonie: siatka zgadza się z tym, co faktycznie zrobiłeś; wersja skrócona zalicza dzień.

Gotowe, gdy testy potwierdzają kryteria 4, 5 i 8.

### 2C. Dane i odbiór

| Krok | Co powstaje |
|---|---|
| C1. Check-in i postęp | Niedzielny check-in, przegląd po 2 i 4 tygodniach, ekran Postęp z wykresami ze specyfikacji (sekcja 5). |
| C2. Kopia w obie strony | Import kopii i test odtworzenia na czystej instalacji. Przypomnienie o kopii. Instrukcja dla właściciela: instalacja, kopia, aktualizacja. |
| C3. Recenzja i odbiór | Niezależna recenzja jak w etapie 1: kontrast, cele dotyku, zgodność liczb z planem. Poprawki. Odbiór według 12 kryteriów akceptacji. |

Gotowe, gdy spełnione są wszystkie kryteria 1–12.

Potem etap 3: powiadomienia przez Web Push.

## 7. Jak to będzie sprawdzane

- Testy logiki w Node, bez przeglądarki: każda reguła planu i każde kryterium liczbowe ze specyfikacji.
- Testy całej aplikacji w przeglądarce bez interfejsu: pełna wizyta, praca bez sieci, dane po zamknięciu i ponownym otwarciu, kopia i odtworzenie, długie ciężary (37,5 i 102,5 kg), dzień pierwszy bez historii.
- Test kolorów z etapu 1 działa dalej na tokenach aplikacji.
- Niezależna recenzja na końcu (krok C3).
- Tylko na telefonie właściciela da się sprawdzić: instalację, stuknięcie, dźwięk przy grającej muzyce, blokadę wygaszania, film w aplikacji z ekranu głównego, powrót z innej aplikacji i prawdziwe wcięcia ekranu.

## 8. Ograniczenia iOS

Lista ograniczeń i obejść ze źródłami jest w `docs/etap-1/03-platforma-ios.md`. Każde obejście ma swój krok: instrukcja instalacji i rozdzielenie danych Safari od aplikacji w A1, timer liczony z zegara, blokada wygaszania, stuknięcie i dźwięk w A3, trwałe przechowywanie i kopia w A3 i C2.

## 9. Ryzyka

| Ryzyko | Co z nim robię |
|---|---|
| Strona projektu nie jest włączona, więc aplikacji nie da się zainstalować na telefonie. | Budowa i testy mogą iść bez niej, ale punkt kontrolny 2A wymaga działającego adresu (sekcja 10). |
| Zachowania iPhone'a okażą się inne niż w testach. | Sześć sprawdzeń w punkcie 2A, zanim powstanie reszta. |
| Utrata danych z telefonu. | Prośba o trwałe przechowywanie, zapis po każdej serii, eksport kopii już w A3, przypomnienie o kopii przy check-inie. |
| Zakres 14 pozycji MVP rozciągnie pracę, a plan treningowy już trwa. | Kolejność według celu numer jeden: najpierw wersja, z którą da się zrobić wizytę (2A). |
| Każda sesja pracy zaczyna od zera. | Ten plan, dziennik decyzji, testy i instrukcje w `CLAUDE.md`. |

## 10. Czego potrzebuję od właściciela

1. Akceptacji tego planu.
2. Odpowiedzi na pytania z sekcji 11.
3. Włączenia strony projektu w ustawieniach GitHuba. Narzędzia tej sesji nie mają do tego dostępu.
   - Settings, General, na dole sekcja „Danger Zone”: przy „Change repository visibility” kliknij „Change visibility”, wybierz Public i potwierdź ([instrukcja GitHuba](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)). Na darmowym koncie strona działa tylko z publicznego repozytorium.
   - Settings, Pages, w części „Build and deployment” wybierz „Deploy from a branch”, gałąź `gh-pages`, katalog `/(root)` i zapisz ([instrukcja GitHuba](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)).
4. Kilkunastu minut na sprawdzenie na telefonie po każdym punkcie kontrolnym.

Po upublicznieniu każdy może przeczytać kod, plan treningowy i dziennik decyzji, w tym używany sprzęt, godzinę wyjścia i zdanie celu. Danych z aplikacji w repozytorium nie ma.

## 11. Pytania do właściciela

Odpowiedź A to stan obecny w prototypie albo moja rekomendacja. **Właściciel wybrał A we wszystkich siedmiu (17.12.2026).**

| Nr | Pytanie | A | B |
|---|---|---|---|
| 1 | Od kiedy liczą się tygodnie planu? | Tydzień z 16.12 to rozruch i nie wchodzi do 12 tygodni; tydzień 1 to 21–27.12. | Tydzień z 16.12 jest niepełnym tygodniem 1; tydzień 2 zaczyna się 21.12. |
| 2 | Kiedy następuje awans na kolejny poziom, a kiedy tydzień liczy się do celu „10 z 12”? | Dwa progi. Awans: wszystkie ciężkie sesje tygodnia i brak flagi. Tydzień ukończony: w codziennym co najmniej 2 ciężkie i 5 z 7 wizyt, w podstawowym co najmniej 2 z 3 ciężkich. | Jeden próg: awans następuje zawsze wtedy, gdy tydzień jest ukończony. |
| 3 | Skąd biorą się filmy? | Z listy zweryfikowanej w etapie 1; w karcie ćwiczenia da się podmienić film na własny odnośnik. | Tylko odnośniki z dokumentu planu; 7 pozycji zostaje wtedy stronami, a nie filmami. |
| 4 | Jakie parametry ma zamiennik? | Jak w prototypie: ta sama funkcja mięśnia; serie i RIR z pozycji planu, powtórzenia i przerwa zamiennika; suwnicę zastępuje para prostowanie i uginanie nóg po 1 serii. | Zamiennik przejmuje wszystkie parametry pozycji planu. |
| 5 | Czy nowy sprzęt domowy zmienia sesję Dom D? | Nie, do końca 4. tygodnia Dom D zostaje jak w planie. | Tak: dochodzą T16 i T20 z kettlebellem. To zmiana planu, więc wymaga decyzji właściciela. |
| 6 | Co z wizytami sprzed aplikacji? | Prosty wpis wsteczny: dzień i rodzaj wizyty (pełna, skrócona, opuszczona), bez serii. Ostatnie ciężary wpisuje się przy pierwszej sesji w aplikacji. | Aplikacja liczy dopiero od dnia instalacji. |
| 7 | Co z gałęzią główną repozytorium? | Scalić do niej etap 1 teraz, żeby pokazywała to, co zostało zaakceptowane. | Zostawić bez zmian do końca etapu 2. |

## 12. Założenia

Przedstawione właścicielowi 17.12.2026 razem z planem; nie zgłosił sprzeciwu.

1. Telefon ma iOS 26 albo nowszy, bo według mojej wiedzy iPhone 17 Pro Max nie miał starszego systemu (bez źródła sprawdzonego w tej sesji). Blokada wygaszania w aplikacji z ekranu głównego, dostępna od iOS 18.4, powinna więc działać; potwierdzi to sprawdzenie w punkcie 2A.
2. System projektowy powstaje jako strona-galeria w repozytorium, budowana z tych samych stylów co aplikacja, z kopią do podglądu w aplikacji Claude. Osobnej kanwy w Claude Design nie robię, bo jej rolę pełnią design mapa i prototyp.
3. Przewidywany czas wizyty to 65 minut, dopóki nie ma trzech własnych wizyt; potem średnia z nich.
4. Zdanie celu i godzina wyjścia są ustawieniami w aplikacji. Na start mają obecne wartości.
5. Po każdej zmianie aplikacja pobiera nową wersję przy następnym otwarciu. Dane zostają.
6. Praca nad aplikacją idzie na gałęzi `claude/etap-2-aplikacja`; gałąź `gh-pages` jest aktualizowana po testach.
