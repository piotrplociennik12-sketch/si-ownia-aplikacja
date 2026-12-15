# Rejestr decyzji projektu

Każda sesja pracy z kodem zaczyna się od zera i nie pamięta poprzednich rozmów. Ten plik jest pamięcią projektu: zapisuje, co zostało ustalone, kiedy i dlaczego.

## Decyzje właściciela z 15.12.2026

| Nr | Temat | Decyzja |
|---|---|---|
| 1 | Wariant startowy | Codzienny; podstawowy zostaje planem powrotu. |
| 2 | Start planu | Pierwsza wizyta w środę 16.12.2026 (zadanie zero i Sesja A), bez czekania na aplikację. Środa–niedziela to rozruch, tydzień 1 liczy się od poniedziałku 21.12.2026. *Odczytanie odpowiedzi „AB”, do potwierdzenia.* |
| 3 | Powtórka tygodnia po fladze | Kalendarzowo: flaga w tygodniu N oznacza, że tydzień N+1 powtarza poziom N. |
| 4 | Flaga w wariancie codziennym | Wizyty lekkie skrócone przez 4 dni i powtórka tygodnia; wariant zmienia się tylko ręcznie. |
| 5 | Tydzień ukończony i awans | Licznik „tygodni ukończonych”: podstawowy co najmniej 2 z 3 ciężkich sesji, codzienny co najmniej 2 ciężkie i 5 z 7 wizyt. Awans na kolejny poziom planu: wszystkie ciężkie sesje i brak flagi. *Odczytanie odpowiedzi „AC”, do potwierdzenia.* |
| 6 | Tryb minimum na żądanie | Limit 2 dni w tygodniu. |
| 7 | Obwód ramienia i klatki | Co 4 tygodnie. |
| 8 | Cele w aplikacji | Cel procesowy „10 z 12 tygodni ukończonych” i trend w T01, T03, T04, T09. Masa i obwody tylko jako wykresy. |
| 9 | Przypomnienia o kreatynie i białku | Nie. |
| 10 | Zdjęcia | Maszyny w aplikacji; sylwetka w galerii telefonu. |
| 11 | Przypomnienia w MVP | Brak; od razu osobny etap z Web Push. |
| 12 | Paleta marki | Właściciel ustawia ją sam w panelu design mapy i dośle materiał źródłowy. |
| 13 | Repozytorium | `piotrplociennik12-sketch/si-ownia-aplikacja`. |
| 14 | Dokument przekazania w repo | Tylko wersja okrojona (`docs/SPEC.md`). |
| 15 | Hosting | GitHub Pages; jawność repozytorium nie przeszkadza. |
| 16 | Dostęp sieciowy środowiska | Konkretna lista hostów (YouTube, PubMed, dokumentacja platform). |
| 17 | Forma design mapy | Strona HTML ze składanym podglądem i kodem wyboru, projektowana według zasad Claude Design. Kanwa i Design System w Claude Design po kodzie wyboru. *Odczytanie odpowiedzi, do potwierdzenia.* |

Dane do projektu: iPhone 17 Pro Max, iPad Pro M4, bez zegarka; słuchawki z muzyką i YouTube Premium; zasięg na sali dobry; wyjście 21:50, na miejscu 22:10; zdanie celu na ekran powrotu ma przypominać o sylwetce do zdjęć i modelingu.

## Założenia przyjęte bez sprzeciwu (15.12.2026)

1. Ciężkie sesje idą kolejką A, B, A…; wizyty lekkie są przypisane do dni tygodnia i ich się nie nadrabia.
2. Doba kończy się o 4:00. Osobno liczony jest tydzień kalendarzowy i poziom planu 1–4. Po poziomie 4 przegląd i powtarzanie poziomu 4.
3. Baza oceny porannej to średnia z pierwszych 4 ocen, stała, z ręcznym „ustal od nowa”. Bez bazy lub wpisu plan idzie bez korekt.
4. „−1 seria” nie schodzi poniżej jednej. Wersja skrócona to bieżnia 15–20 min i 1 seria pierwszego ćwiczenia brzucha z dzisiejszej wizyty. Odpoczynek wynikający z reguły zalicza dzień.
5. Obciążenie w kg albo jako numer otworu, powtórzenia albo sekundy, RIR domyślnie z planu. Ustawienie siedziska i zdjęcie maszyny wchodzą do MVP.
6. Warianty sprzętowe tego samego ćwiczenia mają osobną historię i progresję; film dobierany do wariantu.
7. Podpowiedź progresji brzmi „o jeden poziom”. Dom D: tygodnie 1–2 dolna liczba serii i RIR 3, tygodnie 3–4 górna i RIR 2.
8. Seria rozgrzewkowa to nieliczony krok przed pierwszym ćwiczeniem sesji oraz klatki, pleców i nóg.
9. Plan podstawowy: wtorek w tygodniach 3–4 domyślnie Dom D (jeśli tygodnie 1–2 bez flagi); niedziela bez wpisu to dzień wolny.
10. Masa wpisywana przy ocenie porannej; check-in sam liczy średnią, wizyty i najwyższą ocenę.
11. Powolne wstawanie przypominane po T12, T09 na wyciągu, T15, T18, T19; schłodzenie po każdej bieżni.
12. Mechanika passy, kodowanie stanów dnia i moment pokazania ekranu powrotu są decyzjami w design mapie.
13. iPad dostaje ten sam układ, bez synchronizacji.

## Decyzje techniczne etapu 1

| Decyzja | Uzasadnienie |
|---|---|
| Design mapa i prototyp korzystają z jednego silnika makiety (`etap-1/src/app.js`). | Podgląd w mapie i prototyp nie mogą się rozjechać; wybrany zestaw wariantów od razu staje się klikalny. |
| Strony etapu 1 są budowane skryptem do pojedynczych plików HTML. | Jeden plik da się otworzyć z dysku, wysłać i opublikować gdziekolwiek. |
| Bez frameworka i bez zależności w etapie 1. | Mniej rzeczy do zrozumienia i utrzymania; wybór technologii aplikacji zapadnie w etapie 2. |
| Kolory jako tokeny z automatycznym testem kontrastu (`tools/kontrast.mjs`). | Dostępność jest sprawdzana skryptem, a nie oceniana na oko. |
| Karty ćwiczeń generowane skryptem z dokumentu planu. | Tekst kart nie jest przepisywany ręcznie, więc nie powstają różnice względem planu. |
| Praca na gałęzi `claude/etap-1-design-mapa`. | Gałąź główna zmienia się dopiero po akceptacji właściciela. |
