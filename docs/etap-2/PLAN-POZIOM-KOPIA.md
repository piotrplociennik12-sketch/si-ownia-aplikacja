# Wyjaśnienie poziomu planu i przywracanie kopii danych — plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aplikacja mówi, dlaczego poziom planu jest taki, jaki jest, i czego trzeba do awansu, a kopię danych zapisaną do pliku da się wczytać z powrotem.

**Architecture:** Opis poziomu to czysta funkcja `opisPoziomu` w `app/js/logika/poziom.js`, która korzysta z tych samych funkcji co silnik planu (`przegladTygodnia`, `poziomTygodnia`), więc nie może się z nim rozejść. Pokazuje go arkusz `typ: 'poziom'`. Kopię czyta i sprawdza czysta funkcja `odczytajKopie` w `app/js/logika/kopia.js`; zapis robi `przywrocKopie` w `app/js/baza/kopia.js` przez istniejące `zastapWszystko` (jedna transakcja), po czym aplikacja wczytuje się od nowa.

**Tech Stack:** moduły ES, lit-html, IndexedDB przez `baza/magazyn.js`; testy `node --test` (logika) i Playwright (ekrany).

**Spec:** zgoda właściciela z 24.12.2026 („Poziom i kopia”) na propozycję: „Wyjaśnienie poziomu planu: aplikacja mówi, dlaczego poziom został (zabrakło ciężkiej sesji albo zaznaczyłeś objawy) i czego trzeba do awansu” oraz „Przywracanie kopii z pliku: w Ustawieniach obok kopii dochodzi »Przywróć z kopii«, przypomnienie o kopii i krótka instrukcja”. W planie etapu 2 (`PLAN.md`) to reszta kroku B2 („blokada awansu i powtórka tygodnia”) i krok C2 („Import kopii i test odtworzenia na czystej instalacji. Przypomnienie o kopii. Instrukcja”). Kryteria akceptacji ze `SPEC.md`: 5 (flaga blokuje awans) i 10 (eksport i import na czystej instalacji odtwarzają wszystkie dane).

## Stan: wykonany 24.12.2026, wydany jako wersja 2B.6

Wykonanie w jednej sesji, z testami pisanymi przed kodem, z jednym niezależnym przeglądem całości i jedną rundą poprawek. Wynik przeglądu i odłożone drobiazgi są w `../DECYZJE.md` (dział „Poziom planu na ekranach i przywracanie kopii”), założenia w ostatecznym brzmieniu tamże jako Z53–Z62.

Odstępstwa od tego planu i rozstrzygnięcia podjęte w trakcie:

- **P2:** zdanie po wizycie mówi „komplet … to warunek awansu”, nie obiecuje awansu; arkusz i wiersz w karcie Regularność też niczego nie obiecują („Komplet to warunek awansu”). Powód: awans zależy jeszcze od objawów po wysiłku, a obietnica zachęcałaby do ich niezaznaczania.
- **P3:** stan bieżącego tygodnia ma sześć wartości zamiast pięciu: doszedł `ostatni` (od poniedziałku działa plan 5–16), a dzień może być zamknięty także z powodów `sprzed` (przed instalacją aplikacji) i `regula` (wizyta skrócona regułą oceny porannej). Sesja przerwana dziś zostaje „do zrobienia”, bo da się do niej wrócić.
- **K4:** zamiast dat i liczb `porownaj` liczy dokładnie wpisy, których w kopii nie ma albo które się od niej różnią, zdjęcia maszyn i ustawienia właściciela (bez ulotnych). W arkuszu nie ma przycisku „zrób najpierw kopię”, jest zdanie, żeby zamknąć arkusz i ją zrobić (dwa modalne okna naraz).
- **K5:** plik jest odrzucany także wtedy, gdy zdjęcia nie da się odczytać albo wizyta w toku nie ma listy ćwiczeń.
- **K8:** przywracanie jest wyłączone także w trybie bez zapisu danych (po kłopocie z bazą), z wyjaśnieniem.
- `zastapWszystko` w `baza/magazyn.js` zapisuje najpierw na dysk, potem do pamięci, przerywa transakcję po wyjątku, wymaga połączenia z bazą w trybie trwałym i nie dopuszcza naprawy zapisu w trakcie zastępowania.
- Błąd przywracania trafia do dziennika dopiero po ponownym wczytaniu aplikacji (przez pamięć sesji).
- Wybór pliku to pole w etykiecie, jak przy zdjęciu maszyny; etykieta działa też z klawiatury.
- `oddajKopie` daje plikowi i „Ostatniej kopii” tę samą chwilę.
- Ekrany pytają o opis poziomu przez `W.opisPoziomuNa()` z zabezpieczeniem; etykieta tygodnia na ekranie Dziś zostaje bez zmian, a o tym, że jest przyciskiem, mówi znak ›.

## Global Constraints

- Reguły awansu się nie zmieniają: awans po tygodniu ze wszystkimi ciężkimi sesjami zrobionymi w całości i bez zaznaczonych objawów pogorszenia po wysiłku; inaczej poziom się powtarza; po poziomie 4 zostaje 4. `data/*.json` bez zmian.
- Ekran Dziś nie dostaje niczego, co spycha główny przycisk albo film pierwszego ćwiczenia (zasada z `CLAUDE.md`).
- Teksty po polsku, rzeczowe, bez zawstydzania; słownik nazw z `docs/DECYZJE.md` („wizyta”, „wersja skrócona”, „passa”).
- Przywracanie nie może zgubić ani zepsuć danych: plik zły albo obcy niczego nie zmienia, a zastąpienie nowszych danych starszymi wymaga osobnej zgody.
- Żadnych danych osobowych w repozytorium; pliki kopii w testach powstają z danych przykładowych.
- Cele dotyku co najmniej 44 px, stan nie samym kolorem, oba tryby kolorów.

## Założenia przyjęte tam, gdzie zgoda milczy (do poprawek właściciela)

| Nr | Założenie | Dlaczego |
|---|---|---|
| P1 | Wyjaśnienie dotyczy planu na tygodnie 1–4 (tylko on ma poziomy). W planie 5–16 nagłówek zostaje bez zmian. | Plan 5–16 ma bloki i deload, nie poziomy. |
| P2 | Wejścia: nagłówek ekranu Dziś (data i tydzień stają się przyciskiem, bez dodatkowej wysokości), wiersz „Poziom planu” w karcie Regularność, zdanie po wizycie, gdy komplet ciężkich sesji tygodnia jest zrobiony. | Dziś zostaje bez nowych banerów; po wizycie to wzmocnienie w dobrym momencie. |
| P3 | Arkusz mówi: poziom i co on ustala (liczbę serii i RIR), które tygodnie nie dały awansu i dlaczego, ile ciężkich sesji jest w tym tygodniu i czy awans jest jeszcze możliwy (dzień wolny w dniu ciężkiej sesji go zamyka). | To jest „dlaczego” i „czego trzeba”. |
| P4 | Do awansu liczą się ciężkie sesje zrobione w całości i zapisane w aplikacji. Wpis wsteczny i sesja przerwana się nie liczą (reguła bez zmian); arkusz mówi to wprost. Czy pełna wizyta wpisana wstecznie w dniu ciężkiej sesji ma się liczyć, jest pytaniem do właściciela. | Zmiana tej reguły zmienia dawkę treningu, więc nie jest decyzją wykonawczą. |
| K1 | Przywrócenie zastępuje wszystkie dane w telefonie zawartością pliku (bez łączenia). | Łączenie dwóch historii wizyt nie ma jednoznacznego wyniku. |
| K2 | Wejścia: Ustawienia, dział „Kopia danych”, przycisk „Przywróć dane z kopii”; ekran pierwszego uruchomienia, odnośnik „Mam kopię danych”. | Główny przypadek to nowa instalacja. |
| K3 | Po wybraniu pliku arkusz pokazuje, co jest w kopii, a co w telefonie (liczba wizyt i serii, ostatnia wizyta, data kopii, zdjęcia), i dopiero przycisk w nim zastępuje dane. | Podgląd jest potwierdzeniem. |
| K4 | Gdy telefon ma dane, których w kopii nie ma (wizyta, seria albo ocena z dnia po dniu ostatniego wpisu w kopii, albo więcej wizyt), arkusz ostrzega i wymaga osobnego przełącznika; proponuje też najpierw zrobić kopię obecnych danych. | Najgroźniejsza pomyłka to wczytanie starego pliku. |
| K5 | Plik jest sprawdzany przed zapisem: format, wersja schematu nie nowsza niż w aplikacji, kształt danych i klucze rekordów. Odrzucony plik dostaje zwykłe zdanie z powodem. | Zły plik niczego nie zmienia. |
| K6 | Zdjęcia maszyn wracają, gdy plik je zawiera. Gdy nie zawiera, zdjęcia w telefonie zostają, a rekord maszyny bez zdjęcia w telefonie traci znacznik zdjęcia. | Znacznik bez zdjęcia pokazywałby pustą ramkę. |
| K7 | Po przywróceniu aplikacja wczytuje się od nowa, a „Ostatnia kopia” pokazuje datę wczytanego pliku. | Stan ekranów liczy się od zera z nowych danych. |
| K8 | Przywracanie jest niedostępne w trakcie wizyty i w podglądzie w aplikacji Claude. | Wizyta w toku zapisuje serie do bazy. |
| K9 | Przypomnienie o kopii: cicha linia na ekranie po wizycie, gdy kopii nie było od 7 dni albo nigdy, z przyciskiem „Zrób kopię”. Nigdzie indziej. | Po wizycie telefon jest w ręku; ekran Dziś zostaje czysty. |
| K10 | Instrukcja: krótki tekst w Ustawieniach i dział w pliku „Pod ręką”. | Zasada jednego pliku właściciela. |

## Review Focus

1. Plik uszkodzony, obcy albo z nowszej wersji nigdy nie zmienia danych, także w pamięci; nieudany zapis nie zostawia telefonu z połową danych.
2. Eksport i przywrócenie na czystej instalacji odtwarzają każdy magazyn bez różnic, razem z ustawieniami, od których zależy regularność (`pierwszyDzien`, `historiaPlanu`, `dniWolne`, `powrot:…`), i ze zdjęciami.
3. Starsza kopia nie nadpisze nowszych danych bez osobnej zgody; wizyta w toku blokuje przywracanie.
4. Opis poziomu zgadza się z silnikiem planu w każdym tygodniu: oba warianty, objawy, sesja przerwana, wpis wsteczny, dzień wolny, tygodnie sprzed aplikacji, poziom 4, rozruch.
5. Ekran Dziś: film pierwszego ćwiczenia zostaje nad paskiem kart; przycisk w nagłówku ma cel dotyku 44 px i nazwę dla czytnika.

---

### Task 1: Reguły opisu poziomu

**Files:**
- Create: `app/js/logika/poziom.js`, `test/logika/poziom.test.mjs`

**Interfaces:**
- Consumes: `przegladTygodnia`, `poziomTygodnia`, `typDnia`, `ciezkieWTygodniu` z `logika/harmonogram.js`; `tydzienPlanu`, `poczatekTygodnia`, `dodajDni` z `logika/czas.js`; `aktywny516` z `logika/plan516.js`; `dzienWolny` z `logika/regularnosc.js`.
- Produces: `opisPoziomu(plan, ustawienia, dane, dzis, opcje = {})` → `null` (plan 5–16 albo rozruch) albo `{ tydzien, poziom, maks: 4, historia: [{ tydzien, poziom, ciezkieZrobione, ciezkiePlan, flaga, awans, sprzedAplikacji }], biezacy: { ciezkieZrobione, ciezkiePlan, flaga, pozostale: [dzień], zamkniete: [{ dzien, powod: 'wolny' | 'minal' }], stan: 'komplet' | 'mozliwy' | 'flaga' | 'brak-sesji' | 'najwyzszy' } }`. `opcje.pierwszyDzien` oznacza tygodnie sprzed aplikacji.

- [ ] Testy: tydzień 1 bez historii; awans co tydzień; tydzień z 2 z 3 ciężkich sesji powtarza poziom; objawy blokują; sesja przerwana i wpis wsteczny nie liczą się; dzień wolny w dniu ciężkiej sesji zamyka awans; komplet daje stan 'komplet'; poziom 4; plan 5–16 i rozruch dają `null`; zgodność `poziom` z `poziomTygodnia` w losowej próbie.
- [ ] Uruchomić, zobaczyć niepowodzenie, napisać funkcję, zobaczyć przejście, commit.

### Task 2: Ekrany poziomu

**Files:**
- Create: `app/js/komponenty/arkusz-poziom.js`, `test/e2e/poziom.test.mjs`
- Modify: `app/js/komponenty/arkusze.js`, `app/js/ekrany/dzis.js`, `app/js/ekrany/regularnosc.js`, `app/js/ekrany/po.js`, `app/css/komponenty.css`

**Interfaces:**
- Consumes: `opisPoziomu` z zadania 1.
- Produces: arkusz `typ: 'poziom'`; przycisk nagłówka `[data-poziom]` na ekranie Dziś; wiersz `[data-poziom-wiersz]` w karcie Regularność; zdanie o komplecie ciężkich sesji na ekranie po wizycie.

- [ ] Testy w przeglądarce: nagłówek otwiera arkusz; arkusz po tygodniu z brakującą sesją i po tygodniu z objawami; dzień wolny w piątek zamyka awans; komplet po trzeciej ciężkiej sesji i zdanie po wizycie; plan 5–16 bez przycisku; film pierwszego ćwiczenia nad paskiem kart; układ na 375 px w trybie jasnym.
- [ ] Zobaczyć niepowodzenie, zbudować, zobaczyć przejście, `npm run sprawdz`, commit.

### Task 3: Odczyt i sprawdzenie kopii

**Files:**
- Create: `app/js/logika/kopia.js`, `test/logika/kopia.test.mjs`

**Interfaces:**
- Produces: `odczytajKopie(tekst, wersjaSchematu)` → `{ ok: true, kopia }` albo `{ ok: false, powod: 'nie-json' | 'nie-kopia' | 'nowsza-wersja' | 'uszkodzona', szczegol }`; `podsumowanie(dane)` → `{ wizyty, serie, ostatniDzien, ostatniaWizyta }`; `porownaj(kopia, dane)` → `{ wKopii, wTelefonie, telefonMaNowsze }`; `bajtyZDataUrl(url)` → `{ typ, bajty: Uint8Array }` albo `null`; `opisPowodu(powod)` → zdanie po polsku.

- [ ] Testy: poprawna kopia; nie-JSON; inny format; nowszy schemat; brak magazynu, rekord bez klucza, zła data; pusty telefon nie ma „nowszych”; telefon z wizytą po dacie kopii ma; data URL poprawny i zepsuty.
- [ ] Zobaczyć niepowodzenie, napisać, zobaczyć przejście, commit.

### Task 4: Przywracanie w aplikacji i przypomnienie o kopii

**Files:**
- Create: `app/js/komponenty/arkusz-przywroc.js`, `test/e2e/kopia.test.mjs`
- Modify: `app/js/baza/kopia.js`, `app/js/komponenty/arkusze.js`, `app/js/ekrany/ustawienia.js`, `app/js/ekrany/start.js`, `app/js/ekrany/po.js`, `app/css/komponenty.css`

**Interfaces:**
- Consumes: funkcje z zadania 3; `zastapWszystko`, `wczytajZdjecie`, `stanBazy` z `baza/magazyn.js`; `oddajKopie`.
- Produces: `przywrocKopie(kopia)` w `baza/kopia.js` (zapis, zdjęcia, znaczniki zdjęć, `ostatniaKopia`); arkusz `typ: 'przywroc'` z polem `kopia`; przycisk „Przywróć dane z kopii” w Ustawieniach i odnośnik „Mam kopię danych” przy pierwszym uruchomieniu (oba przez ukryte pole wyboru pliku `[data-plik-kopii]`); linia `[data-przypomnienie-kopii]` na ekranie po wizycie.

- [ ] Testy w przeglądarce: kopia z pełnej instalacji wczytana na czystej daje identyczne magazyny (kryterium 10); to samo ze zdjęciem maszyny; zły plik niczego nie zmienia; starsza kopia wymaga przełącznika; wizyta w toku blokuje; przypomnienie po wizycie po 7 dniach i jego brak po świeżej kopii; układ arkusza w obu trybach.
- [ ] Zobaczyć niepowodzenie, zbudować, zobaczyć przejście, `npm run sprawdz`, commit.

### Task 5: Przegląd, dokumenty, plik „Pod ręką”, wydanie

- [ ] Niezależny przegląd całości (zakres od wydania 2B.5), jedna runda poprawek z testami.
- [ ] `docs/DECYZJE.md`, `docs/etap-2/POSTEP.md`, `CLAUDE.md`, `SPEC.md` (kryterium 10), nowe wydanie pliku „Pod ręką” z instrukcją kopii i pytaniem o wpisy wsteczne a awans.
- [ ] `WERSJA` w `tools/build-app.mjs`, `npm run sprawdz`, publikacja, `tools/sprawdz-publikacje.mjs`, `tools/przejdz-strone.mjs`, podglądy.
