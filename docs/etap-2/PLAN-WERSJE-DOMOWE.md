# Plan: domowe wersje sesji A, B, L1 i L2 (wersja 2C.3)

Stan: 26.12.2026. Źródło: dokument autora planu `PLAN_wersje_domowe.md` (wgrany przez właściciela 26.12.2026, poza
repozytorium), odpowiedzi właściciela z 26.12.2026 (`docs/DECYZJE.md`, dział „Trening w domu na równi z siłownią”)
i plan `docs/etap-2/PLAN-DOM.md` (część pierwsza, wydana jako 2C.2).

**Cel:** w domu aplikacja prowadzi te same sesje co na siłowni (A, B, L1, L2: ten sam kalendarz, kolejka, poziomy, serie
i przerwy), z ćwiczeniami, zakresem powtórzeń i RIR z tabeli autora planu. „Dom D” zostaje krótką sesją awaryjną.

## Co rozstrzyga dokument, a czego nie

| Sprawa | Dokument | W aplikacji |
|---|---|---|
| Tygodnie 1–4 w domu | te same sesje i kolejka, zmieniają się ćwiczenia i sprzęt (decyzja 1) | przełącznik w obrębie pozycji: każda pozycja sesji ma wersję domową i zamiennik domowy |
| Zapas a upadek | P1–P2 jak na siłowni; od P3 niższy RIR i ostatnia seria do upadku w ćwiczeniach bezpiecznych (decyzja 2, **do potwierdzenia**) | liczby z tabeli wprost; pytanie do właściciela w pliku „Pod ręką” (dotyczy najwcześniej tygodnia 3) |
| Progresja w domu | nowa kolejność kroków (decyzja 3, **do potwierdzenia**); tekst progresji przy każdej pozycji | podpowiedź po górnej granicy cytuje progresję pozycji; pytanie do właściciela |
| „Dom D” | krótka sesja awaryjna na dni z brakiem czasu (decyzja 4) | pozycja w „Plan na dziś” w dniu ciężkim; nie mówi, czy przesuwa kolejkę (patrz założenia) |
| Lekki dzień w domu | domowa wersja L1 i L2; „walking pad i dead bug” tylko jako wersja skrócona | `DOM_L` znika z nowych dni; wersja skrócona: walking pad 15–20 min i 1 seria pierwszego ćwiczenia albo dead bug |
| Plan 5–16 w domu | nowe listy wariantów slotów (dział 3); RIR „według decyzji 2” | listy wariantów z dokumentu; RIR zostaje jak na siłowni, bo dla tygodni 5–16 dokument podaje zasadę, a nie liczby (pytanie w pliku) |
| Komunikaty bezpieczeństwa | tabela w dziale 6 | przed pierwszą serią ćwiczenia w domu i w karcie ćwiczenia |
| Filmy do T32–T42 | otwarte | dobór osobno, sprawdzenie przez oEmbed; w pliku oznaczone jako dobrane bez oglądania treści |
| Wieża z oparciem, gładka podłoga, liczba podciągnięć, stopnie kettlebella, zakupy | otwarte (dział 7) | pytania i informacje w pliku; w aplikacji rozstrzyga to „Zamień” z zapamiętaniem wyboru |

## Dane

- `tools/wersje-domowe-z-dokumentu.py` czyta dokument i zapisuje `data/plan-dom.json` (wersje domowe pozycji, nazwy
  wariantów, kroki progresji, komunikaty bezpieczeństwa, ćwiczenia bez upadku) oraz listy `dom` slotów w
  `data/plan-5-16.json`. Liczby czyta z tabel; ręczne jest tylko przypisanie tekstów do kart i wariantów, sprawdzane
  z tekstem dokumentu. Serie i przerwy porównuje z planem siłownianym.
- `tools/karty-z-planu.py --dopisz` dopisuje karty T32–T42 do `data/cwiczenia.json`.
- Aplikacja i testy dostają `plan-dom.json` jako klucz `dom` planu 1–4 (`tools/build-app.mjs`, `test/logika/pomoc.mjs`).
- Imię właściciela z dokumentu nie trafia do danych (skrypt je usuwa i zatrzymuje się, gdyby zostało).

## Silnik

- `logika/dom14.js` (nowy): `literaSesji`, `wierszDomowy`, `opcjeDomowe`, `pozycjaDomowa`, `pozycjeDomowe`,
  `kluczPamieci`. Pozycja domowa bierze liczbę serii i przerwę z pozycji siłownianej (także w planie podstawowym),
  a ćwiczenie, zakres, RIR i „ostatnią serię” z wiersza dokumentu. Pole `dom` pozycji: `{ sesja, zamiast }`.
- `logika/sesja.js`, `dzien14`: w domu sesja z harmonogramu zostaje sobą (`typ` bez zmian, `miejsce: 'dom'`), pozycje
  to wersje domowe, rozgrzewka idzie na walking padzie z prędkością walking padu z planu. Nowy wybór `co: 'domd'`
  w dniu ciężkim: „Dom D” jako sesja awaryjna.
- Zapamiętany zamiennik: ustawienie `wdom:<sesja>:<ćwiczenie siłowniane>` → `Txx:wariant`, przekazywane jako
  `opcje.pamiecDom`.
- `logika/plan516.js`: w domu ćwiczenia z listy „bez upadku” nie dostają dopisku o ostatniej serii; ćwiczenie na czas
  bez wiersza w tabeli kategorii bierze zakres z wersji domowych (spacer z kettlebellem).
- `logika/nazwy.js`: nazwy T32–T42 i wariantów, `bezObciazenia(id, wariant)`, `NA_STRONE`, sprzęt bez ustawienia.

## Ekrany

- Arkusz „Zamień” w domu (plan 1–4): „Zrób później”, zamiennik domowy z opisem, przełącznik „Zapamiętaj dla tej sesji
  w domu”; w wersji skróconej wizyty L dodatkowo dead bug.
- Ekran sesji: RIR z dopiskiem o ostatniej serii, zdanie „bez upadku” w ciężkich sesjach, uwaga wariantu, komunikat
  bezpieczeństwa przed pierwszą serią (sprzęt raz na wizytę), progresja pozycji po górnej granicy.
- Ekran Dziś i „Plan na dziś”: nazwa sesji z dopiskiem o wersji domowej, pozycja „Dom D”.
- Postęp i check-in: ćwiczenia kluczowe i wynik brzucha idą po wersjach domowych, gdy trenujesz w domu.
- Karta ćwiczenia: komunikat bezpieczeństwa dla wersji domowej.

## Założenia do poprawienia (lista w `docs/DECYZJE.md`)

1. „Dom D” awaryjna nie przesuwa kolejki i nie liczy się do poziomu ani do progu tygodnia; dzień jest zaliczony.
2. Zamiennik bez własnych liczb w tabeli bierze zakres i RIR wiersza.
3. Rozgrzewka w domu: walking pad z prędkością walking padu z planu (4–5,5 km/h), czas jak w sesji.
4. Liczby z tabeli dla P3–P4 są włączone od razu (właściciel sam prosił o serie bliżej upadku).
5. RIR w planie 5–16 w domu zostaje jak na siłowni do czasu liczb od autora planu.
6. Oznaczanie „sufitu sprzętu” nie jest zbudowane (zadziałałoby dopiero powyżej 30 powtórzeń w serii).
7. „Dom D” jako sesja awaryjna jest tylko w planie 1–4.

## Na co ma patrzeć przegląd

1. Plan podstawowy w domu: inne liczby serii i kolejność niż w tabeli dokumentu (tabela jest dla wariantu codziennego).
2. Dzień przeszły, w którym aplikacja proponowała jeszcze „Dom D” albo „walking pad i dead bug” (26–27.12.2026):
   zapisane wizyty tych sesji muszą dalej liczyć się tak samo.
3. Zapamiętany zamiennik, którego już nie ma w danych (zmiana dokumentu): ma wracać wersja z planu.
4. Reguła oceny porannej w domu: o serię mniej zdejmuje dopisek o upadku; wersja skrócona i sam walking pad.
5. Wizyta zaczęta przed aktualizacją (pozycje `DOM_D`) dokańczana po aktualizacji.

## Kroki

1. Dane i karty (narzędzie, test zgodności z planem siłownianym).
2. Silnik planu 1–4 w domu i „Dom D” awaryjna (testy najpierw).
3. Zamiennik domowy i jego zapamiętanie; ekran sesji, arkusz, Dziś.
4. Plan 5–16 w domu: warianty, bez upadku, spacer z kettlebellem.
5. Postęp, check-in, przegląd; komunikaty bezpieczeństwa; filmy.
6. Zrzuty, próba celowych usterek, niezależny przegląd, poprawki, dokumenty, wydanie, plik „Pod ręką”.
