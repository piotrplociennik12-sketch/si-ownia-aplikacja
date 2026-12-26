# Postęp etapu 2

Ten plik mówi kolejnej sesji pracy, co jest zrobione, co jest w toku i jakie ustalenia techniczne już zapadły. Aktualizuj go po każdym kroku. Plan jest w `PLAN.md`, decyzje właściciela w `../DECYZJE.md`.

## Stan

| Krok | Stan | Uwagi |
|---|---|---|
| A1. Fundament i system projektowy | zrobione 17.12.2026 | Galeria: `app/system/`. |
| A2. Dziś i plan | zrobione 17.12.2026 | Korekty z oceny porannej działają już w silniku planu. |
| A3. Sesja | zrobione 17.12.2026 | |
| Niezależna recenzja kodu 2A | zrobione 18.12.2026 | 15 ustaleń, wszystkie obsłużone; tabela niżej. |
| Strona projektu (GitHub Pages) | działa od 18.12.2026 | Właściciel upublicznił repozytorium i włączył stronę. Sprawdzona plik po pliku i w przeglądarce; opis niżej. |
| Punkt kontrolny 2A: sprawdzenie na telefonie właściciela | w użyciu od 18.12.2026 | Właściciel zainstalował aplikację i z niej korzysta (zrzut z 22.12). Formalnego raportu nie przysłał; od 22.12 raport jest opcjonalny i jest częścią pliku „Pod ręką”. |
| Wersja 2A.3 (22.12.2026) | wydana | Po zrzucie właściciela: pas pod zegarem w kolorze tła, wiersz „Ekran” w Ustawieniach, dopisek o dniu lekkim. Opis niżej. |
| Plik „Pod ręką” | pierwsze wydanie 22.12.2026 | Zasada właściciela: jeden plik ze wszystkim, do czego ma się odnieść. Źródło `pod-reka/tresc.mjs`, generator `tools/build-pod-reka.mjs`. |
| Wersja 2B.1 (22.12.2026): wybór planu na dziś i plan 5–16 | wydana | Polecenie właściciela: „przetraw, buduj, poprawki po zbudowaniu”. Plan wdrożenia `PLAN-2B1.md`, opis niżej, założenia Z1–Z28 w `../DECYZJE.md`. |
| Wersja 2B.2 (23.12.2026): poprawki z odpowiedzi właściciela | wydana | Dzień bez sesji na życzenie po przesuniętej sesji rdzenia i wyłączenie dipów z asystą. Opis niżej i w `../DECYZJE.md`. |
| Wersja 2B.3 (23.12.2026): zamiennik tricepsa z hantlem | wydana | Decyzja właściciela „Dodaj hantel”: `ZAMIENNIKI_WLASCICIELA` w `logika/zamienniki.js`. |
| Niezależny przegląd kodu 2B.1 | zrobione 22.12.2026 | Bez błędów krytycznych; 4 ustalenia ważne i 10 mniejszych poprawionych przed wydaniem, 7 drobnych odłożonych. Opis w `../DECYZJE.md`. |
| B1. Regularność | zrobione 23.12.2026, wersja 2B.4 | Stos 12 tygodni, passa, tygodnie ukończone, ekran powrotu, podsumowanie po przerwie, wpis wsteczny, historia ustawień planu. Plan `PLAN-B1.md`, opis niżej, założenia Z31–Z42 w `../DECYZJE.md`. |
| Niezależny przegląd kodu B1 | zrobione 23.12.2026 | Bez ustaleń krytycznych; 3 ważne i 7 mniejszych poprawionych przed wydaniem, 7 drobnych odłożonych. Opis w `../DECYZJE.md`. |
| Planowany dzień wolny | zrobione 23.12.2026, wersja 2B.5 | Decyzja właściciela z 23.12. Plan `PLAN-DNI-WOLNE.md`, opis niżej, założenia Z43–Z52 i wynik przeglądu w `../DECYZJE.md`. |
| B2. Reguły | zrobione 24.12.2026, wersja 2B.6 | Wersja skrócona na żądanie z rezerwą 2 dni, dom do wyboru (2B.1), wpis wsteczny (2B.4), blokada awansu i powtórka poziomu na ekranach (2B.6). |
| C1. Check-in i postęp | zrobione 25.12.2026, wersja 2C.1 | Arkusz niedzielnego check-inu, karta Postęp z wykresami ze specyfikacji, przegląd po 2 i 4 tygodniach. Plan `PLAN-CHECKIN-POSTEP.md`, opis niżej, założenia Z73–Z102 w `../DECYZJE.md`. Na iPhonie niesprawdzone. |
| Niezależny przegląd kodu C1 | zrobione 24–25.12.2026 | Bez ustaleń krytycznych; 6 ważnych i kilkanaście mniejszych poprawionych przed wydaniem, 5 drobnych odłożonych. Opis w `../DECYZJE.md`, dział „Niedzielny check-in, wykresy postępu i przegląd”. |
| C2. Kopia w obie strony | zrobione 24.12.2026, wersja 2B.6 | Za zgodą właściciela przed C1. Przywracanie z pliku, test odtworzenia na czystej instalacji (kryterium 10), przypomnienie po wizycie, instrukcja w pliku „Pod ręką”. Na iPhonie niesprawdzone. |
| Niezależny przegląd kodu 2B.6 | zrobione 24.12.2026 | Opis w `../DECYZJE.md`, dział „Poziom planu na ekranach i przywracanie kopii”. |
| Trening w domu jako miejsce domyślne (część niezależna od dokumentu planu) | zrobione 26.12.2026, wersja 2C.2 | Decyzja właściciela z 26.12.2026. Plan `PLAN-DOM.md`, opis niżej, założenia Z103–Z114 w `../DECYZJE.md`. Na iPhonie niesprawdzone. |
| Niezależny przegląd kodu trybu domowego | zrobione 26.12.2026 | Bez ustaleń krytycznych; 1 ważne (ekran powrotu w domu) i kilkanaście drobnych poprawionych przed wydaniem, 5 drobnych odłożonych. Opis w `../DECYZJE.md`, dział „Trening w domu na równi z siłownią”. |
| Domowe wersje sesji A, B, L1, L2 (pełna równoważność domu i siłowni) | zrobione 26.12.2026, wersja 2C.3 | Dokument autora planu `PLAN_wersje_domowe.md` (wgrany przez właściciela 26.12.2026, nie trafia do repozytorium). Plan `PLAN-WERSJE-DOMOWE.md`, opis niżej, założenia Z121–Z140 w `../DECYZJE.md`. Na iPhonie niesprawdzone. |
| Niezależny przegląd kodu wersji domowych | zrobione 26.12.2026 | Bez ustaleń krytycznych; 5 ważnych i 7 mniejszych poprawionych przed wydaniem (każde z testem, który najpierw nie przechodził), 8 drobnych odłożonych. Opis w `../DECYZJE.md`, dział „Niezależny przegląd kodu wersji domowych”. |
| Odpowiedzi właściciela na osiem pytań z pliku „Pod ręką” | zapisane 26.12.2026 | Bez zmian w kodzie: wersja zostaje 2C.3. Opis w `../DECYZJE.md`, dział „Odpowiedzi właściciela z 26.12.2026 i okres bez zmian do weryfikacji”. Gałąź `main` przesunięta za zgodą właściciela. |
| Okres bez zmian do weryfikacji | od 26.12.2026 | Decyzja właściciela: aplikacja ma się sprawdzić w praktyce, weryfikacja za 1–2 tygodnie (około 2–10.01.2027). Do tego czasu bez nowych wersji, chyba że sam poprosi. |
| C3. Recenzja i odbiór | nie zaczęty | Przesunięty za zmianę „trening w domu” (26.12.2026); do rozstrzygnięcia przy weryfikacji. |

Krok B1 (2B.4), planowany dzień wolny (2B.5), reszta kroku B2 i krok C2 (2B.6), ciężka sesja do wyboru każdego dnia (2B.7 i 2B.8) oraz krok C1 (2C.1, zgoda właściciela z 24.12.2026: „Zacznij check-in”) są wydane. Następne: uwagi właściciela z telefonu (pierwszy check-in wypada w niedzielę 27.12.2026, pierwszy przegląd po 2 tygodniach 3.01.2027), potem krok C3 (recenzja i odbiór całości). Powiadomienia są osobnym etapem po C3. Decyzja właściciela z 25.12.2026 („Poczekaj na niedzielę”): kroku C3 nie zaczynać przed jego pierwszym check-inem w niedzielę 27.12.2026.

Zmiana kierunku z 26.12.2026: właściciel przetestował aplikację w praktyce („na razie nie mam uwag”), na razie nie chodzi na siłownię i chce w domu treningu równoważnego siłowni, łącznie z ciężkimi dniami. Kolejność: (1) część niezależna od dokumentu planu, wydana jako 2C.2; (2) domowe wersje sesji z dokumentu autora planu, wydane jako 2C.3; (3) dopiero potem krok C3. Następne: uwagi właściciela po pierwszych sesjach w domu, odpowiedź autora planu na prośbę o doprecyzowanie (`pod-reka/prosba-doprecyzowanie.md`, nieobowiązkowa; po niej RIR w planie 5–16 w domu), potem krok C3. Stan po odpowiedziach właściciela z 26.12.2026 (noc): osiem pytań rozstrzygniętych bez zmian w kodzie, gałąź główna zaktualizowana, a aplikacja zostaje w wersji 2C.3 do weryfikacji za 1–2 tygodnie (dział „Czeka na właściciela”).

## Wersja 2C.3 (26.12.2026): domowe wersje sesji z dokumentu autora planu

Decyzje autora planu, propozycje do potwierdzenia przez właściciela i założenia Z121–Z140 są w `docs/DECYZJE.md` (dział „Domowe wersje sesji z dokumentu autora planu”), plan w `docs/etap-2/PLAN-WERSJE-DOMOWE.md`. Dokument źródłowy zawiera imię właściciela i nie trafia do repozytorium; narzędzie go nie przenosi.

| Co | Gdzie | Uwagi |
|---|---|---|
| Dane wersji domowych | `tools/wersje-domowe-z-dokumentu.py` → `data/plan-dom.json`; listy `dom` slotów i `meta.wersjeDomowe` w `data/plan-5-16.json` | Liczby (zakres, RIR, ostatnia seria, „bez upadku”, przerwy, serie) narzędzie czyta z tabel dokumentu i sprawdza serie oraz przerwy z sesjami siłownianymi. Ręcznie spisane są tylko mapy: wiersz tabeli → ćwiczenie i wariant, slot → lista, nazwy wariantów, sprzęt. `plan.dom` dokłada do planu 1–4 `tools/build-app.mjs` (aplikacja) i `test/logika/pomoc.mjs` (testy). Po ponownym wygenerowaniu planu 5–16 narzędzie trzeba uruchomić jeszcze raz. |
| Plan dnia 1–4 w domu | `app/js/logika/dom14.js`; `dzien14` i `planWizyty` w `logika/sesja.js` | Sesja z harmonogramu zostaje sobą (`CODZ_A`, `PODST_B`, `CODZ_L1`…), `miejsce: 'dom'`, pozycje z `pozycjeDomowe`. Pozycja domowa ma `dom: { sesja, zamiast }`, `glowna`, `ostatniaSeria`, `bezUpadku`, `uwagaWariantu`, `tempo`, `koniec`, `progresja`. Reguła oceny porannej i wersja skrócona działają jak na siłowni (tryby `mniej` i `skrot` w `zOpcji`). `DOM_L` i `DOM_D` z miejscem w kolejce już nie powstają; starsze zapisy liczą się jak dotąd. Rozgrzewka: walking pad, minuty sesji, prędkość `WALKING_PAD.predkoscKmh`. |
| „Dom D” jako sesja awaryjna | `opcjeDnia` i `skutekPlanu` w `logika/wybor.js`; `dzien14`; pole `awaryjna` w rekordzie wizyty (`wizyta.js`); `ekrany/po.js`; `komponenty/arkusz-planu.js` | Pozycja `domd` w dniu ciężkim planu 1–4 (nie przy sesji z wyboru, nie w dniu samego walking padu, nie gdy reguła oceny porannej i tak skraca dzień). `kolejka: null`: sesja z kolejki zostaje następna, wizyta nie liczy się do poziomu ani progu tygodnia, dzień jest zaliczony. |
| Zamiennik domowy z pamięcią | `arkuszDomowy` w `komponenty/arkusze.js`; `pamiecDomowa`, `kluczDomowy`, `zamienDomowy`, `zapamietajDomowy` w `wizyta.js`; `opcjeDomowe`, `pozycjaZamiennikaDomowego` w `logika/dom14.js` | Ustawienie `wdom:<A|B|L1|L2>:<ćwiczenie siłowniane>` z wartością `Txx:wariant`. Zapamiętanie wersji z planu to usunięcie ustawienia. W skróconej wizycie lekkiej lista zawiera też dead bug. |
| Plan 5–16 w domu | `pozycje516` w `logika/plan516.js` | Listy domowe slotów z działu 3 dokumentu. `opcjaDomowa` daje własny zakres (podciąganie 3–10, negatywy 3–5 z tempem i warunkiem końca, spacer z kettlebellem na czas); `plan.dom.bezUpadku` zdejmuje w domu dopisek o ostatniej serii bliżej upadku. RIR zostaje taki jak na siłowni (Z125). |
| Ekran wizyty | `ekrany/sesja.js`: `wskazowki`, `bezpieczenstwoCwiczenia`, `sprzetDomowy`, `powolneWstawanie`; `krokProgresji` w `logika/progresja.js`; `komunikatCwiczenia`, `sprzetPrzedSeria`, `wstawanieDomowe` w `logika/dom14.js` | Sprawdzenie wieży na ekranie rozgrzewki; komunikat ćwiczenia nad przyciskiem serii przed pierwszą serią tym ćwiczeniem; komunikat sprzętu pod przyciskiem, raz na wizytę; tempo i warunek końca serii przed każdą serią; ostatnia seria do upadku z planu domowego; podpowiedź progresji cytuje wiersz tabeli. Reguła o upadku z planu 5–16 pokazuje się tylko przy pozycjach ze slotem. Po przeglądzie: test pilnuje progu 870 px dla przycisku serii we wszystkich ćwiczeniach sesji domowych na poziomie 4. |
| Nazwy i karty | `logika/nazwy.js` (`bezObciazenia`, `NA_STRONE`, `BEZ_MASZYNY`, `zNazwami`, `wariantyRazem` z nadpisywaniem); `data/cwiczenia.json` (T32–T42, razem 42 karty); `pelnaKarta` w `komponenty/arkusze.js` | Karty generuje `tools/karty-z-planu.py --dopisz`. Karta ćwiczenia domowego ma dział „Bezpieczeństwo (sprzęt domowy)”. Dipy na poręczach bez asysty (T34) zostają; dipy z asystą (T22) są nadal wykluczone. |
| Filmy | `tools/filmy-dom.py`, `data/filmy.json` (25 wpisów z polem `zrodlo`), `docs/etap-2/FILMY-DOM.md` | Każdy odnośnik główny i zapasowy sprawdzony przez oEmbed i po miniaturze (72 z 72). Treści nikt nie oglądał; tabela mówi to wprost. |
| Wykresy, dowody postępu, check-in, przegląd | `kluczoweDla` w `logika/wykresy.js`; `odpowiednikDomowy` w `logika/dom14.js`; `przyrostPowtorzenOdStartu` i `warunekProgresji` w `logika/progresja.js`; `spieciaBrzucha` w `logika/checkin.js`; `logika/przeglad.js`; `ekrany/postep.js`, `ekrany/regularnosc.js` | Lista głównych ćwiczeń idzie po miejscu treningu; ćwiczenia z drugiego miejsca zostają, gdy mają zapisane serie. Ćwiczenie bez ciężaru ma dowód w powtórzeniach najlepszej serii, także na ekranie po wizycie (`dowodPostepu`). Historia ćwiczenia idzie po ciężkich sesjach planu (`serieHistorii`), a lista głównych ćwiczeń po zapamiętanym zamienniku. `serieNaPartie` nie podmienia już sesji w domu (plan serii jest ten sam). `coWypadlo` zwraca samo `co`. |
| Testy | `test/logika/wersje-domowe.test.mjs`; zmienione oczekiwania w `test/logika/{ciezka,dom,wybor,plan516,dane}.test.mjs` i `test/e2e/{aplikacja,dom,wybor,pod-reka}.test.mjs` | Test równoważności: liczba serii na partię w każdym dniu czterech tygodni obu wariantów planu jest w domu taka sama jak na siłowni. |
| Plik „Pod ręką”, wydanie 13 | `pod-reka/tresc.mjs`, `pod-reka/prosba-doprecyzowanie.md`, blok 9 w `tools/zrzuty-pod-reka.mjs` | Sesje domowe pozycja po pozycji i lista filmów powstają z danych (`plan.dom`, `filmy.json`), nie z ręcznego opisu. Trzy nowe pytania, prośba do autora planu o doprecyzowanie, kolejność zakupów z dokumentu. |

Sprawdzenia wersji 2C.3: `npm run sprawdz` z kodem 0 (259 testów reguł, 320 sprawdzeń kolorów, 158 scenariuszy w przeglądarce; wersji domowych pilnuje 38 testów reguł w `test/logika/wersje-domowe.test.mjs` i scenariusze w `test/e2e/dom.test.mjs` oraz `test/e2e/wybor.test.mjs`). Celowe usterki przed przeglądem: reguły 39 z 40 (ostatnia jest równoważna przy obecnych danych), ekrany 24 z 29; do trzech dopisano sprawdzenia (komunikat sprzętu raz na wizytę, warunek zamiennika tylko w arkuszu, zdanie o progresji w wizycie lekkiej), czwarta (tryb wizyty przy zamianie domowej) dostała scenariusz „baza + 2 w domu”, a piąta okazała się skutkiem błędu danych znalezionego przez sprawdzającego (ustalenie 1). Po poprawkach z przeglądu: 19 z 19 w regułach i 13 z 16 w ekranach. Trzy niewykryte dostały sprawdzenia: tryb wizyty przy zamianie wariantu w planie 5–16 (w zapisie wizyty i w arkuszu) pilnuje scenariusz „baza + 2 w planie 5–16 w domu”, a uwagi nowego ćwiczenia po zamianie w trakcie pozycji rozszerzony scenariusz poziomu 3; powtórzona próba wykrywa wszystkie trzy. Po dopisaniu: `npm run sprawdz` z kodem 0, 259 testów reguł i 159 scenariuszy; zbudowana aplikacja bez zmian (2C.3-13dbaf6b).

Publikacja 2C.3 (26.12.2026): `tools/sprawdz-publikacje.mjs` potwierdził komplet 85 plików wersji 2C.3-13dbaf6b na stronie, a `tools/przejdz-strone.mjs` 20 z 20 sprawdzeń.

Czego ta wersja nie robi: nie obniża RIR w planie 5–16 w domu (dokument podaje zasadę, a nie liczby), nie oznacza „sufitu sprzętu”, nie ma „Dom D” w planie 5–16 i nie zapisuje siły gumy. Podciągania z odciążeniem długą gumą nie ma (decyzja właściciela „żadnych asyst”; dokument zostawia to jego decyzji).

## Wersja 2C.2 (26.12.2026): trening w domu jako miejsce domyślne

Decyzje właściciela z 26.12.2026 i założenia Z103–Z114 są w `docs/DECYZJE.md` (dział „Trening w domu na równi z siłownią”), plan w `docs/etap-2/PLAN-DOM.md`.

| Co | Gdzie | Uwagi |
|---|---|---|
| Ustawienie miejsca | `miejsceZ`, `migawkaPlanu` w `app/js/logika/historia.js`; `ustawieniaPlanu` w `app/js/wizyta.js`; `poleMiejsca` w `app/js/ekrany/ustawienia.js` | Ustawienie `miejsce`: `silownia` albo `dom`; brak znaczy siłownia. Należy do historii ustawień planu, więc zmienia się tylko przez `W.zmienPlan` i działa od dnia zmiany. Nowa instalacja zapisuje `silownia` wprost (pierwsze uruchomienie zapisuje wszystkie pola planu). |
| Plan dnia | `planWizyty` w `app/js/logika/sesja.js`, `opcjeDnia` w `app/js/logika/wybor.js` | Bez wyboru na dany dzień miejsce pochodzi z ustawień. `opcjeDnia` ma pole `domyslne`, a `zmieniony` liczy się względem niego. Dostępność pozycji („walking pad zamiast Dom D” tylko we wtorek planu podstawowego od poziomu 3) nadal liczy się od planu siłownianego. |
| Ekran Dziś w domu | `czasy`, `doStartu`, `wyjscieKarta`, `trzyGodziny`, `listaRzeczy` w `app/js/ekrany/dzis.js` | Start o godzinie z Ustawień bez dojścia, koniec, wieczorem odliczanie do startu; lista rzeczy: woda, słuchawki, ręcznik, sprzęt (ikona `hantel`). Karta jest przy każdej sesji w domu. |
| Kratka | `kodWizyty`, `SESJE_WALKING_PADU`, `STAN_WSTECZNY` w `app/js/logika/regularnosc.js` | Sesja z ćwiczeniami w domu: F, P albo S według stanu. `W` tylko dla walking padu (`rodzaj: chod`), sesji `WALKING_PAD` i `DOM_L` oraz wpisów wstecznych `chod` i `dom`. Liczniki tygodnia, passa i tygodnie ukończone nie zależą od tej zmiany (F i W są tak samo dniem zaliczonym). |
| Wpis wsteczny | `app/js/komponenty/arkusz-wsteczny.js`, `ciezkaDoProgu` | Przycisk „Walking pad” zapisuje stan `chod` (nie liczy się do ciężkich sesji tygodnia). Starszy stan `dom` czytany po staremu i pokazany pod tym samym przyciskiem; arkusz go nie tworzy, ale umie zdjąć. |
| Serie na partię | `serieNaPartie` w `app/js/logika/wykresy.js` | Plan tygodnia 1–4 bierze dla każdego dnia miejsce z `ustawieniaDnia`: w domu `DOM_D` za ciężką sesję i `DOM_L` za wizytę lekką. |
| Ustawienia i arkusze | `ekrany/ustawienia.js`, `komponenty/arkusz-planu.js`, `komponenty/arkusz-przywroc.js`, `ekrany/regularnosc.js` | Opisy wariantów i godzin zależą od miejsca; arkusz „Plan na dziś” mówi, gdzie właściciel trenuje na co dzień; arkusz przywracania nazywa różnicę „miejsce treningu”; legenda mówi „walking pad”. |
| Ekran powrotu w domu | `coWypadlo`, `przerwaPrzed`, `wracaZ` w `app/js/logika/regularnosc.js`; `poGodzinieStartu` w `app/js/wizyta.js`; `ekrany/powrot.js` | Wpis przerwy ma `co` (to, co aplikacja proponowała) i w domu `zamiast` (sesja z harmonogramu). Godzina startu w domu bez dojścia. Poprawka po przeglądzie. |
| Teksty w domu | `opisPlanu(p, u, { krotko })` i `listaRzeczy` w `ekrany/dzis.js`, `miejsceTygodnia` w `logika/wykresy.js` i podpis w `ekrany/postep.js`, `ekrany/sesja.js`, `komponenty/arkusze.js`, `komponenty/arkusz-wolne.js`, `logika/wybor.js` | Krótki opis lekkiego dnia na karcie, „Sprzęt” tylko przy sesji z ćwiczeniami, podpis „Serie na partię” według miejsca tygodnia, „Zamień” zamiast „Zajęta?”, zdania bez „pójdziesz”. Poprawki po przeglądzie. |
| Check-in i przegląd | `wDomuDopisek` i pole `ciezkie.wDomu` w `app/js/logika/checkin.js`, `zdanieTygodnia` w `logika/przeglad.js`, `komponenty/arkusz-checkin.js` | Dopisek „(w domu: N)” przy ciężkich sesjach; pole jest tylko wtedy, gdy N jest większe od zera. |
| Testy | `test/logika/dom.test.mjs`, `test/e2e/dom.test.mjs`; zaktualizowane oczekiwania w `test/logika/{plan516,po-wizycie,regularnosc}.test.mjs` i `test/e2e/{regularnosc,wolne,wybor,pod-reka}.test.mjs` | Zrzuty do pliku „Pod ręką”: blok 9 w `tools/zrzuty-pod-reka.mjs`. |

Sprawdzenia wersji 2C.2: `npm run sprawdz` z kodem 0 (221 testów reguł, 320 sprawdzeń kolorów, 149 scenariuszy w przeglądarce; trybu domowego pilnuje 15 testów reguł i 12 scenariuszy). Celowe usterki w dwóch turach, przed przeglądem i po poprawkach: 83 razem, pierwsze podejście wykryło 80; do dwóch dopisano sprawdzenia (ikona pozycji „Sprzęt” sprawdzana przed zaznaczeniem, sesja spoza kolejki w `wracaZ`), a trzecia jest w zabezpieczeniu `opcjeDnia` na dzień wolny bez kolejki, który przy obecnych planach nie występuje. Kontrast tekstów na dziesięciu ekranach w obu trybach: 822 napisy, żaden poniżej progu. Narzędzie `tools/zrzuty-pod-reka.mjs` czeka teraz na koniec wysuwania arkusza (`goraArkusza`), więc dwa przebiegi dają te same obrazy; wcześniej zrzuty arkuszy różniły się kadrowaniem o kilkanaście punktów.

Publikacja 2C.2 (26.12.2026): `tools/sprawdz-publikacje.mjs` potwierdził komplet 84 plików wersji 2C.2-b43b3c0f na stronie, a `tools/przejdz-strone.mjs` 20 z 20 sprawdzeń.

Czego ta wersja nie robi: nie zmienia ćwiczeń. W tygodniach 1–4 ciężki dzień w domu to nadal `DOM_D`, a lekki `DOM_L`, dopóki autor planu nie poda wersji domowych. Wykresy kluczowych ćwiczeń (`KLUCZOWE` w `logika/wykresy.js`) i wynik spięć brzucha w check-inie dotyczą ćwiczeń z siłowni; przejście na sprzęt z bieżącego miejsca jest częścią następnego kroku.

## Wersja 2C.1 (25.12.2026): niedzielny check-in, wykresy postępu i przegląd

Zgoda właściciela z 24.12.2026 („Zacznij check-in”). Plan w `docs/etap-2/PLAN-CHECKIN-POSTEP.md`, założenia Z73–Z102 i wynik przeglądu kodu w `docs/DECYZJE.md`.

| Co | Gdzie | Uwagi |
|---|---|---|
| Reguły check-inu | `app/js/logika/checkin.js` | `tydzienCheckinu` (niedziela: bieżący tydzień; poniedziałek–środa: miniony), `stanCheckinu`, `pomiaryTygodnia` (co ile wypada talia, ramię, klatka), `liczbyTygodnia` (pola `stan`: `trwa`, `dzis-otwarty`, `zamkniety`; `odDnia`; `plan516`), `numerTygodnia` (jak na ekranie Dziś), `czytajPomiar`, `tekstCheckinu`. Zapis: magazyn `checkiny`, klucz `tydzien` (poniedziałek). |
| Sterowanie check-inem | `app/js/checkin.js` | `otworz`, `zapiszCheckin` (z `kopiuj`), `usunCheckin`, `skopiuj` (zapas: arkusz `tekst`), szkic w `localStorage` pod kluczem `silownia-szkic-checkin` (`szkic`, `zapiszSzkic`, `odrzucSzkic`), `stanDzis` z zabezpieczeniem przed błędem reguł, wejścia do przeglądu. |
| Dane do wykresów | `app/js/logika/wykresy.js`, `wariantGlowny` i `przyrostOdStartu` w `app/js/logika/progresja.js` | `zakresDni`, `seriaOcen`, `masaTygodniowo`, `pomiary`, `historiaCwiczenia` (wariant główny: z ciężkich sesji), `serieNaPartie` (plan tygodnia z silnika, od dnia instalacji, z wtorkowym Dom D planu podstawowego: `wtorekDomD` w `logika/harmonogram.js`), `skala`, `osCzasu`. |
| Rysowanie wykresów | `app/js/komponenty/wykres.js`, `app/js/komponenty/wykresy-postepu.js` | Bez biblioteki: linie w SVG z `preserveAspectRatio="none"` i `vector-effect: non-scaling-stroke`, punkty i podpisy osi jako elementy HTML pozycjonowane procentami. Jedna seria w `--fill`, tabela z liczbami pod każdym wykresem, wybór punktu dotknięciem, przeciągnięciem i strzałkami (`stan.ui.wyk`). |
| Przegląd po 2 i 4 tygodniach | `app/js/logika/przeglad.js`, `reguly.przeglad` w `data/plan.json`, `komponenty/arkusz-przeglad.js` | Reguły przepisane z dokumentów planu; aplikacja sama ocenia tylko te z polem `warunek` (`flaga`, `wizyty`, `ciezkie`). Stany reguły: `dotyczy`, `nie-dotyczy`, `brak-danych`, bez oceny. Po starcie planu 5–16 okres kończy się na ostatnim tygodniu planu 1–4 (`poPlanie`). |
| Ekrany | `ekrany/postep.js`, `komponenty/arkusz-checkin.js` (check-in, historia ćwiczenia, tekst do ręcznego skopiowania), `ekrany/po.js` (`liniaCheckinu`), `ekrany/dzis.js` (odnośnik w wierszu „Gotowe”), `main.js` (kropka przy karcie Postęp) | Ekran Dziś w zwykłym stanie bez zmian. Arkusze rozdziela `komponenty/arkusze.js` (`checkin`, `historia`, `tekst`, `przeglad`). |
| Wspólne z kartą Regularność | `ciezkaDoProgu` (eksport) i `licznikTygodnia` w `app/js/logika/regularnosc.js` | Check-in liczy ciężkie sesje jak próg tygodnia ukończonego. Licznik karty Regularność zostaje bez zmian (cały tydzień planu); check-in odfiltrowuje nieuzupełnione dni sprzed instalacji, zanim go zawoła. |
| Testy | `test/logika/{checkin,wykresy,przeglad}.test.mjs`, `test/e2e/{checkin,postep,przeglad}.test.mjs`, rekord check-inu w `test/e2e/kopia.test.mjs` | Zrzuty do pliku „Pod ręką”: blok 8 w `tools/zrzuty-pod-reka.mjs`. |

## Wersja 2B.7 (24.12.2026): ciężka sesja do wyboru każdego dnia

Decyzja właściciela z 24.12.2026 (dział w `docs/DECYZJE.md`, plan w `docs/etap-2/PLAN-CIEZKA-KAZDEGO-DNIA.md`).

| Co | Gdzie | Uwagi |
|---|---|---|
| Pozycja `ciezka` w planie dnia | `planWizyty`, `dzien14`, `dzien516` w `app/js/logika/sesja.js` | Następna sesja z kolejki w każdym dniu, w całości. Wynik ma `reczna` (wybór coś zmienia), `bezKorekty` (ocena poranna zmieniłaby sesję) i `poCiezkiej`. Zastępuje pozycję `rdzen` planu 5–16 (`rdzenMozliwy` zniknęło; stary zapis wyboru czyta `wyborDnia`). |
| Dzień po sesji przed terminem (plan 1–4) | `typDniaPoSesji`, `ciezkaWDniu`, `dzienWPlanie` w `app/js/logika/harmonogram.js` | Dzień ciężki po dniu z sesją z kolejki bierze typ poprzedniego dnia harmonogramu. Z tej funkcji korzystają też `kodBezZapisu`, `dzienPlanowy` i `opisPoziomu`. |
| Lista i skutki wyboru | `opcjeDnia`, `skutekPlanu` w `app/js/logika/wybor.js` | Pozycja jest wszędzie tam, gdzie plan z harmonogramu nie jest sam pełną ciężką sesją, także w dniu wolnym z planu. `skutek(co, gdzie)` dopisuje zdanie o jutrze: plan jutra liczony tym samym silnikiem z udawanym zapisem dzisiejszej sesji. |
| Poziom planu | `opisPoziomu` w `app/js/logika/poziom.js`, `komponenty/arkusz-poziom.js` | Pola `brakuje` i `doWyboru`, stan `z-wyboru`; `brak-sesji` dopiero, gdy zabraknie dni do niedzieli. |
| Tydzień osiągalny | `tydzienOsiagalny` w `app/js/logika/regularnosc.js` | Każdy otwarty dzień jest możliwym dniem ciężkiej sesji, w obu planach. |
| Ekrany | `komponenty/arkusz-planu.js`, `ekrany/dzis.js` | Pozycja „Sesja A” albo „Sesja A w całości”; pasek oceny mówi o wyborze; karta dnia wolnego ma odnośnik „Inny plan na dziś”; wizyta lekka dzień po sesji mówi, skąd się wzięła. |
| Zapis wizyty | `zacznij` w `app/js/wizyta.js` | Pole `reczna: true`; `korekta` zostaje taka, jak wynikało z oceny. |
| Testy | `test/logika/ciezka.test.mjs`, `test/logika/{wybor,poziom,wolne}.test.mjs`, `test/e2e/{wybor,poziom}.test.mjs` | Starsze testy, które pilnowały poprzedniej reguły, są przepisane na nową. |
| Poprawki po przeglądzie (2B.8) | `tydzienOsiagalny`, `opisPoziomu` (pole `wolneDoWyboru`, stan `z-wolnymi`, odpoczynek zamyka dzień), `wZdaniu` w `logika/wybor.js`, teksty w `arkusz-poziom.js`, `arkusz-planu.js`, `ekrany/dzis.js` | Opis ustaleń i rzeczy odłożonych: `../DECYZJE.md`, dział „Ciężka sesja do wyboru każdego dnia”. |

## Wersja 2B.6 (24.12.2026): poziom planu na ekranach i przywracanie kopii

| Co | Gdzie | Uwagi |
|---|---|---|
| Opis poziomu | `opisPoziomu` w `app/js/logika/poziom.js` | Z tych samych faktów co silnik (`przegladTygodnia`): historia tygodni i stan bieżącego (`ostatni`, `najwyzszy`, `flaga`, `komplet`, `mozliwy`, `brak-sesji`); powody zamknięcia dnia: `minal`, `sprzed`, `wolny`, `regula`. `null` w rozruchu i w planie 5–16. Test z próbą losową pilnuje zgodności z `poziomTygodnia`. |
| Ekrany poziomu | `komponenty/arkusz-poziom.js`, `naglowekDnia` w `ekrany/dzis.js`, `wierszPoziomu` w `ekrany/regularnosc.js`, `kratka` w `ekrany/po.js` | Ekrany pytają przez `W.opisPoziomuNa()` (z zabezpieczeniem jak `W.pokazPowrot()`). Nagłówek Dziś jest przyciskiem tylko wtedy, gdy opis istnieje. |
| Sprawdzenie pliku kopii | `app/js/logika/kopia.js` | `odczytajKopie`, `podsumowanie`, `porownaj` (pola `doStraty` i `ustawienia`; ustawienia ulotne pomija wzorzec `ULOTNE`), `bajtyZDataUrl`, `opisPowodu`. Lista magazynów i ich kluczy (`LISTY`) musi zgadzać się ze `SCHEMAT` w `baza/magazyn.js`. |
| Zapis kopii do bazy | `przywrocKopie` w `app/js/baza/kopia.js`, `zastapWszystko` w `baza/magazyn.js` | Jedna transakcja, najpierw dysk, potem pamięć; wyjątek w trakcie układania zapisu przerywa transakcję; bez połączenia z bazą i w trybie bez zapisu jest błąd, nie cichy sukces; naprawa zapisu (`napraw`) czeka, dopóki trwa zastępowanie. Po zapisie `location.reload()`; wynik czeka w pamięci sesji (`silownia:przywracanie`) i po wczytaniu staje się komunikatem. |
| Ekrany kopii | `komponenty/arkusz-przywroc.js` (`wejsciePrzywracania`, `arkuszPrzywroc`, `komunikatPoPrzywroceniu`), `ekrany/ustawienia.js`, `ekrany/start.js`, `przypomnienieOKopii` w `ekrany/po.js` | Wybór pliku to pole w etykiecie, jak przy zdjęciu maszyny. `zrobKopie` jest eksportem z `ekrany/ustawienia.js`. |
| Testy | `test/logika/poziom.test.mjs`, `test/logika/kopia.test.mjs`, `test/e2e/poziom.test.mjs`, `test/e2e/kopia.test.mjs` | Test odtworzenia porównuje wszystkie magazyny przed kopią i po przywróceniu na czystej instalacji. |

## Wersja 2B.5 (23.12.2026): planowany dzień wolny

| Co | Gdzie | Uwagi |
|---|---|---|
| Reguły zaznaczania | `app/js/logika/wolne.js` | `LIMIT_WOLNYCH`, `DNI_NAPRZOD`, `dniWolneTygodnia`, `dniDoZaplanowania`, `poPrzelaczeniu`, `wolneZamykajaTydzien`. Ustawienie `dniWolne` to lista dat; w żadnym tygodniu nie ma na niej więcej niż trzech dni (pilnuje tego `poPrzelaczeniu`). |
| Próg tygodnia a dni wolne | `tydzienOsiagalny` w `app/js/logika/regularnosc.js` | Czy tydzień może jeszcze zostać ukończony; z `gdybyBezWolnych` liczy dni wolne jak dni z treningiem. Arkusz pokazuje zdanie tylko wtedy, gdy to dni wolne robią różnicę. |
| Kratka dnia | `kodDnia` i `kodBezZapisu` w `app/js/logika/regularnosc.js` | Kod `'U'`, także dziś i w przyszłości; tylko dla dnia z wizytą w planie i bez zapisu (wpis wsteczny „nie było” go nie zmienia). Neutralność bierze się ze zbioru `NEUTRALNE` (`'R'` i `'U'`), nie z porównania z `'R'`. |
| Sterowanie | `app/js/wizyta.js` | `dzisWolny()` (z zabezpieczeniem jak `pokazPowrot`), `przelaczDzienWolny(dzien)`; `pokazPowrot()` zwraca `false` w dniu wolnym. Silnik planu dnia się nie zmienił. |
| Ekrany | `app/js/komponenty/arkusz-wolne.js`, `app/js/ekrany/regularnosc.js`, `app/js/ekrany/dzis.js` | Arkusz `typ: 'wolne'`, przycisk pod siatką, kratka `.cell.s-U`, zdanie na ekranie Dziś w dniu wolnym. |
| Informacja o nowościach | `nowosci()` w `app/js/ekrany/regularnosc.js`, pasek kart w `main.js` | Ustawienie `nowosci:regularnosc` (`{ wsteczny, wolne, ukryte }`). Ramka na górze karty Regularność i kropka przy karcie; nie na ekranie Dziś. |
| Testy | `test/logika/wolne.test.mjs`, `test/e2e/wolne.test.mjs` | Test, który otwiera kartę Regularność w świeżej instalacji, widzi ramkę z nowościami; schowasz ją ustawieniem `'nowosci:regularnosc': { ukryte: true }`. |

## Wersja 2B.4 (23.12.2026): regularność

| Co | Gdzie | Uwagi |
|---|---|---|
| Reguły regularności | `app/js/logika/regularnosc.js` | Kody dni, `ciagDni`, `passa`, `przerwaPrzed`, `dniPowrotu`, `siatka`, `tydzienUkonczony`, `ukonczoneTygodnie`, `dniDoUzupelnienia`, `dniOdOstatniejWizyty`. Nic nie jest zapisywane: wszystko liczy się z wizyt. Tydzień ukończony liczy ciężkie sesje z rekordów wizyt (`przesuwaKolejke`), nie z kratek, bo sesja zrobiona w domu ma kratkę „dom”. |
| Ustawienia obowiązujące danego dnia | `app/js/logika/historia.js`, `W.zmienPlan` | Ustawienie `historiaPlanu`: migawki wariantu i planu 5–16 z dniem, od którego obowiązują. Wariant i plan 5–16 zmienia się tylko przez `W.zmienPlan`; wybór przy pierwszym uruchomieniu do historii nie trafia. |
| Sterowanie | `app/js/wizyta.js` | `pierwszyDzien`, `przerwaPrzedDniem`, `poGodzinieStartu`, `pokazPowrot` (łapie własne błędy), `oznaczPowrot`, `powrotOdRazu`, `wracam`, `wpiszWstecznie`. `wizytaDnia` pomija wpisy wsteczne. |
| Ekran powrotu | `app/js/ekrany/powrot.js`, `straznik()` w `main.js` | Ekran `powrot` bez paska kart; strażnik kieruje na niego z ekranu Dziś i wypuszcza, gdy nie ma już powodu. Znacznik `powrot:<dzień planu>` sprząta się po 14 dniach. Ekran, który się nie narysuje, oznacza dzień i ustępuje ekranowi Dziś. |
| Karta Regularność i podsumowanie | `app/js/ekrany/regularnosc.js`, `app/js/ekrany/po.js` | Kafel passy po przerwie pokazuje zaliczone dni od początku zamiast zera. |
| Wpis wsteczny | `app/js/komponenty/arkusz-wsteczny.js` | Rekord wizyty `wst-<dzień>` z `wsteczny: true`; drugie dotknięcie tego samego stanu zdejmuje wpis. |
| Publikacja | gałąź `gh-pages` na commicie wydania | Sprawdzona 23.12.2026: `sprawdz-publikacje` (70 plików zgodnych z wykazem, wersja 2B.4-440bcb7e) i `przejdz-strone` (20 z 20). |
| Testy | `test/logika/regularnosc.test.mjs` (18), `test/e2e/regularnosc.test.mjs` (24) | W testach przeglądarkowych: `przezPowrot(strona)` przechodzi przez ekran powrotu po przestawieniu zegara o kilka dni; `otworz({ podmien })` podmienia plik aplikacji, żeby wstrzyknąć awarię jednego modułu. |

## Wersja 2B.1 (22.12.2026)

Dwie rzeczy naraz, bo druga wypełnia treścią pierwszą: wybór planu na dziś i plan na tygodnie 5–16.

| Co | Gdzie | Uwagi |
|---|---|---|
| Dane planu 5–16 | `data/plan-5-16.json`, generator `tools/plan-5-16-z-dokumentu.py <dokument.md> data/plan-5-16.json` | Liczby czytane z tabel dokumentu. Ręcznie wpisane jest tylko rozpisanie slotów na warianty (`WARIANTY` w generatorze); generator zatrzymuje się, gdy tekst slotu w dokumencie jest inny, i sam porównuje objętość tygodniową z tabelami dokumentu. |
| Karty T23–T31 | `data/cwiczenia.json`, `python3 tools/karty-z-planu.py <dokument.md> data/cwiczenia.json --dopisz` | Generator kart czyta teraz także Markdown; karty T01–T22 wychodzą bajt w bajt jak dotąd. Filmy mają T27–T30 (sprawdzone oEmbed i miniaturą); pięć kart czeka na film od właściciela. |
| Silnik planu 5–16 | `app/js/logika/plan516.js` | Tydzień, blok, deload, sesja dnia (kolejka A, B, C; nigdy dwa dni rdzenia z rzędu), pozycje dla siłowni i domu, warianty slotu, superseria, objętość. |
| Wybór dnia | `app/js/logika/wybor.js`, `planWizyty` w `sesja.js` | `planWizyty(plan, u, dane, dzien, { p516, pamiec, wybor: { co, gdzie } })`. `opcjeDnia` zwraca listę, miejsca, zapis sprowadzony do dostępnego i rezerwę. Bez wyboru plan dnia jest taki jak przed 2B.1. |
| Sterowanie | `app/js/wizyta.js` | Zapis `wybor:<dzień>` (starszy `skrot:<dzień>` czytany dalej), zapamiętane warianty `w516:<sesja>:<slot>:<miejsce>`, nowe pola rekordów, superseria, `zamienWariant`, `zapamietajWariant`. |
| Ekrany | `komponenty/arkusz-planu.js`, `ekrany/dzis.js`, `ekrany/ustawienia.js`, `komponenty/arkusze.js`, `ekrany/sesja.js` | Jedna funkcja opisuje plan dnia w karcie i w arkuszu (`opisPlanu`). |
| Dom w planach 1–4 | `data/plan.json`, sesja `DOM_L` | Zapis zdania z planu („walking pad 20–40 min i T18 dead bug, 1–2 serie”) jako sesji; treść planu się nie zmieniła. |

Ustawienia nowe: `plan516Start` (poniedziałek tygodnia 5), `plan516Tryb` (`3x`, `4x`, `codzienny`) i `plan516Tryby` (historia zmian trybu: `[{ od, tryb }]`; tryb danego dnia podaje `trybDnia` w `plan516.js`, więc zmiana trybu nie przepisuje wcześniejszych dni). Bez daty i trybu aplikacja prowadzi planem 1–4. Plan nie podaje ani daty, ani trybu startowego, więc nie mają wartości domyślnych.

Po przeglądzie doszły: `skutekPlanu` w `logika/wybor.js` (zdanie o skutku wyboru, wspólne dla arkusza), `krokiWariantu` w `logika/nazwy.js` (punkty kluczowe dla wariantu, gdy karta opisuje dwa ruchy), reguły równoważności dom ↔ siłownia w danych (`equivalence`), pole `zaplanowana` w planie dnia i w zapisie wizyty (sesja z harmonogramu sprzed wyboru), `dzienPlanowy` w `logika/regularnosc.js` (licznik tygodnia) oraz przypomnienie o planie 5–16 na ekranie Dziś od piątego tygodnia planu 1–4.

Testy: `test/logika/plan516.test.mjs`, `test/logika/wybor.test.mjs` (reguły, w tym cztery kryteria akceptacji z dokumentu planu i niezmiennik „bez wyboru plan dnia jest planem z harmonogramu”) i `test/e2e/wybor.test.mjs` (19 scenariuszy w przeglądarce). Pomocnik `wpiszDoBazy` w `test/e2e/pomoc.mjs` ustawia sytuację, do której na ekranie dochodzi się tygodniami.

## Wersja 2B.2 (23.12.2026)

Właściciel odpowiedział na osiem pytań o założenia planu 5–16: sześć zostaje bez zmian, dwie odpowiedzi zmieniły aplikację.

| Co | Gdzie | Uwagi |
|---|---|---|
| Dzień bez sesji na życzenie | `dzien516` w `logika/sesja.js`, `opcjeDnia` i `skutekPlanu` w `logika/wybor.js`, `arkusz-planu.js` | Pozycja `wolne` na liście „Plan na dziś”, tylko w dniu, na który po sesji rdzenia zrobionej dzień wcześniej przeszła wczorajsza wizyta lekka albo dodatek. Plan dnia ma wtedy pole `pominieta` (nazwa tej wizyty). |
| Pamięć wyboru | `wizyta.js` (`zapiszDzienBezSesji`), ustawienie `dniBezSesji` | Lista dni; zostaje na stałe, bo siatka ma po czasie wiedzieć, że dzień był wolny z wyboru. Wybór na dziś (`wybor:<dzień>`) znika po 14 dniach, dlatego nie wystarcza. |
| Siatka i licznik | `logika/regularnosc.js`: `kodDnia`, `dzienPlanowy` (teraz z danymi wizyt), `licznikTygodnia` | Wybrany dzień bez sesji ma stan „wolne z planu”. Licznik nie liczy dnia, który po przesunięciu sesji stał się wolny. |
| Ćwiczenia wyłączone przez właściciela | `WYKLUCZONE` i `wykluczone()` w `logika/nazwy.js` | Dipy z asystą (T22). Filtrują: `zamienniki` (plan 1–4), `wariantySlotu` (plan 5–16), lista biblioteki, `notatkiWariantu` (uwaga „Zamiennik”). Dane planów bez zmian. |

Wersja 2B.3 z tego samego dnia dodaje zamiennik, o który właściciel został zapytany po wyłączeniu dipów: przy prostowaniu ramion na wyciągu „Zajęta?” proponuje prostowanie ramienia nad głową z hantlem (`ZAMIENNIKI_WLASCICIELA` w `logika/zamienniki.js`; test w `test/logika/plan.test.mjs` i w scenariuszu „żadnych ćwiczeń z asystą” w `test/e2e/wybor.test.mjs`).

Testy: `test/logika/wybor.test.mjs` (cztery nowe), `test/logika/plan516.test.mjs` (trzy nowe), `test/e2e/wybor.test.mjs` (dwa nowe scenariusze). Każdą nową regułę sprawdziłem też celowym zepsuciem: 12 z 12 zmian wyłapanych przez testy. Niezależnego przeglądu tych dwóch poprawek nie było.

## Recenzja 2A (18.12.2026)

Niezależny recenzent przeszedł kod i uruchomił 16 własnych sond w przeglądarce. Zwykła wizyta działała; 15 ustaleń dotyczyło sytuacji awaryjnych i reguł. Stan po poprawkach:

| Nr | Ustalenie | Co zrobiono | Test |
|---|---|---|---|
| 1 | Po nieudanym zapisie aplikacja pracowała tylko w pamięci i nie próbowała naprawy. | Naprawa: ponowne otwarcie bazy i zapis całej migawki jedną transakcją; ponawiana przy zapisie, po powrocie do aplikacji i co kilka sekund. Ostrzeżenie na każdym ekranie, z przyciskiem kopii danych. | `odpornosc.test.mjs` |
| 2 | Podwójne dotknięcie „Usuń zapis tej wizyty” kasowało wizytę. | Usunięcie nie działa przez 0,7 s od otwarcia potwierdzenia; bezpieczny przycisk jest na dole. „Zrobione” jest też chwilowo nieczynne po „Pomiń”. | `odpornosc.test.mjs` |
| 3 | Błąd otwarcia bazy przy starcie wyglądał jak pusta aplikacja. | Trzy próby z limitem czasu, potem ekran błędu z ponowieniem; tryb bez zapisu tylko po świadomym wyborze albo w podglądzie. | `odpornosc.test.mjs` |
| 4 | Podpowiedź progresji była wyciszana przez wizyty lekkie i zmianę liczby serii. | Punkt odniesienia to ostatnia wizyta tej samej sesji; warunek liczy serie zaplanowane wtedy. Ćwiczenia bez ciężaru nie dostają podpowiedzi. Potwierdzone przez właściciela (B8, B9). | `recenzja-2a.test.mjs` |
| 5 | Zepsute wydanie nie naprawiało się samo. | `app/js/ratunek.js`: osobny skrypt rejestruje service workera niezależnie od startu i po 15 s bez ekranu pokazuje „Napraw aplikację”. | `aktualizacja.test.mjs` |
| 6 | Strona `app/system/` pod service workerem pokazywała martwy ekran startowy. | Stroną aplikacji jest tylko jej adres główny; inne strony idą z sieci. | `aktualizacja.test.mjs` |
| 7 | „Sprawdź” mówiło „Masz najnowszą wersję”, gdy pobranie się nie udało. | Osobne komunikaty: pobrana, pobiera się, nieudana. W Ustawieniach wiersz „Praca bez sieci”. | `aktualizacja.test.mjs` |
| 8 | Blokada wygaszania ekranu zostawała po wizycie. | Jedna blokada naraz. | z lektury |
| 9 | „Zajęta?” proponowało parę z ćwiczeniem bieżącym i ćwiczenia już obecne w wizycie; w domu maszyny z siłowni. | Filtr po ćwiczeniach wizyty; w Dom D bez zamienników. | `recenzja-2a.test.mjs` |
| 10 | Wyjątek przy rysowaniu zostawiał zamrożony ekran. | Powrót na Dziś, a przy kolejnym błędzie ekran awaryjny z kopią danych; wizyta bez ćwiczeń kończy się jednym zapisem. | `odpornosc.test.mjs` |
| 11 | Wizyta kończona po 4:00 nie miała podsumowania ani usuwania. | Podsumowanie i usuwanie dotyczą wizyty właśnie zakończonej (do 3 godzin), nie tylko „dzisiejszej”. | `odpornosc.test.mjs` |
| 12 | „Odpoczywam dziś” nie dało się cofnąć. | Przycisk „Cofnij odpoczynek”. | `odpornosc.test.mjs` |
| 13 | Czas wizyty, prędkość walking padu i minuty schłodzenia rozjeżdżały się z planem. | Średnia z trzech pełnych wizyt bez względu na ocenę; prędkość 4–5,5 km/h; schłodzenie 2–3 min w wizytach lekkich; znacznik `rirWpisany`. | `recenzja-2a.test.mjs` |
| 14 | Kopia danych zgłaszała sukces także po nieudanym udostępnieniu. | Data kopii tylko po sukcesie; osobny komunikat o błędzie; przycisk odblokowuje się sam. | `odpornosc.test.mjs` |
| 15 | Komplet plików nowej wersji nie był weryfikowany. | Każdy plik ma w `sw.js` skrót sprawdzany przy instalacji; `build-app --sprawdz` pilnuje, że pliki są w repozytorium; `tools/sprawdz-publikacje.mjs` sprawdza stronę po publikacji. | `aktualizacja.test.mjs` |

Uwagi recenzenta, które da się rozstrzygnąć tylko na telefonie, są dopisane do `ODBIOR-2A.md`.

## Po włączeniu strony (18.12.2026)

- Strona projektu podaje komplet plików aplikacji w wersji z repozytorium (`tools/sprawdz-publikacje.mjs`), a aplikacja pod prawdziwym adresem przechodzi pierwsze uruchomienie, pracę bez sieci, sprawdzenie wersji i instrukcję instalacji (`tools/przejdz-strone.mjs`, przeglądarka Chromium bez okna). To nie zastępuje sprawdzenia na iPhonie.
- Przy tym sprawdzeniu wyszedł błąd w wersji 2A.1: między północą a 4:00 trwa jeszcze poprzedni dzień planu, a karta wyjścia liczyła czas do 21:50 następnego wieczoru („za 18 h 48 min” pod nagłówkiem z wczorajszą datą). Wersja 2A.2 liczy godziny w dobie planu (`minutyDniaPlanu` w `app/js/logika/czas.js`), więc po północy karta pokazuje „planowa godzina wyjścia”. Wyjście ustawione po północy (np. 0:30) należy do końca doby planu. Testy: `test/logika/plan.test.mjs` i „odliczanie do wyjścia…” w `test/e2e/aplikacja.test.mjs`.
- Wersja 2A.2 jest na stronie od 18.12.2026; po publikacji oba sprawdzenia przeszły (63 pliki zgodne z wykazem, 20 z 20 w przeglądarce), a podgląd aplikacji w artefakcie ma tę samą wersję.
- Wersja 2B.1 jest na stronie od 22.12.2026; po publikacji oba sprawdzenia przeszły (67 plików zgodnych z wykazem, 20 z 20 w przeglądarce). Podgląd aplikacji w artefakcie ma tę samą wersję, a plik „Pod ręką” ma drugie wydanie.
- Wersja 2B.2 jest na stronie od 23.12.2026; po publikacji oba sprawdzenia przeszły (67 plików zgodnych z wykazem, 20 z 20 w przeglądarce). Podgląd aplikacji w artefakcie ma tę samą wersję, a plik „Pod ręką” ma trzecie wydanie.
- Wersja 2B.3 jest na stronie od 23.12.2026; po publikacji oba sprawdzenia przeszły (67 plików zgodnych z wykazem, 20 z 20 w przeglądarce). Podgląd aplikacji ma tę samą wersję, a plik „Pod ręką” czwarte wydanie.
- Wersja 2C.2 jest na stronie od 26.12.2026; po publikacji oba sprawdzenia przeszły (84 pliki zgodne z wykazem, 20 z 20 w przeglądarce). Podgląd aplikacji i galeria systemu projektowego mają tę samą wersję, a plik „Pod ręką” dwunaste wydanie (z prośbą do autora planu o wersje domowe).
- Do rozważenia w 2B, bez decyzji: po planowej godzinie wyjścia karta nadal pokazuje planowy start i koniec. Można by wtedy liczyć koniec od bieżącej chwili („jeśli wyjdziesz teraz, skończysz ok. …”).

## Po zrzucie z telefonu (22.12.2026)

Właściciel przysłał zrzut ekranu Dziś z iPhone'a (tryb jasny, wtorek tygodnia 1, wizyta L1) z pytaniem, czy krótki plan to błąd, i z prośbą o wybór planu wizyty.

- **Krótki plan nie jest błędem.** Wizyta L jest lekka z założenia planu. Ekran nie mówił tego wprost, więc od 2A.3 karta wizyty lekkiej ma dopisek „Dzień lekki z planu: … Ciężkie sesje są w pon., śr. i pt.” (`dniCiezkie` w `app/js/ekrany/dzis.js`, dni z `plan.harmonogramy`).
- **Pas pod zegarem.** Na zrzucie zegar i bateria są ciemne (tryb jasny), a pas, który aplikacja rysowała stale ciemny, wyszedł jako szara smuga. Założenie „tekst paska stanu jest zawsze biały” nie zgadza się z telefonem właściciela. Od 2A.3 pas ma kolor tła ekranu (`.pasek-stanu { background: var(--bg) }`). Wynik na telefonie niezweryfikowany.
- **Pusty pas pod dolnym paskiem kart.** Na zrzucie pasek kart kończy się o wysokość wcięcia pod zegar (ok. 62 pt) nad dołem ekranu; w emulacji z wcięciami 62/34 pasek sięga dołu. Apple podaje w informacjach o wydaniu Safari 26.1: „Fixed a bottom gap appearing on layouts with viewport-sized fixed containers on iOS” (https://developer.apple.com/documentation/safari-release-notes/safari-26_1-release-notes), a `#app` jest takim kontenerem (`position: fixed; inset: 0`). To dopasowanie objawu do opisu, nie pomiar. Nie wprowadzałem obejścia na ślepo, bo przesunięcie paska kart w obszar, którego telefon być może nie obsługuje dotykiem, mogłoby odebrać nawigację.
- **Wiersz „Ekran” w Ustawieniach** (`wymiaryEkranu` i `opisEkranu` w `app/js/platforma/urzadzenie.js`) pokazuje i kopiuje: ekran, okno, stronę, widok, położenie `#app`, wcięcia, sposób uruchomienia. Właściciel ma podać tę linię i wersję iOS.

Co zrobić, gdy przyjdą te dwie informacje:

| Wersja iOS | Linia „Ekran” | Działanie |
|---|---|---|
| niższa niż 26.1 | `aplikacja 0–N`, gdzie N jest mniejsze od wysokości ekranu o wcięcie górne | Najpierw aktualizacja systemu (decyzja właściciela), potem ponowny zrzut. |
| 26.1 albo wyższa | jw. | Błąd jest inny albo wrócił: obejście w aplikacji (wysokość `#app` z pomiaru albo układ bez `position: fixed`), sprawdzane zrzutem właściciela. |
| dowolna | `aplikacja 0–N`, N równe wysokości ekranu | Kontener ma pełną wysokość; przyczyny szukać w dopełnieniu paska kart (`--sab`) i w `.scr`. |

## Jak uruchomić i sprawdzić

```bash
npm install
```

```bash
node tools/build-app.mjs
```

```bash
npm run sprawdz
```

`npm run sprawdz` to po kolei: aktualność plików generowanych i ich obecność w repozytorium, typy, testy logiki i spójności danych (`test/logika/`), kontrast i testy w przeglądarce (`test/e2e/`: cała wizyta, praca bez sieci, kopia, aktualizacja wersji, sytuacje awaryjne). Podgląd lokalny: `node tools/serwer.mjs 8080 si-ownia-aplikacja`, adres `http://127.0.0.1:8080/si-ownia-aplikacja/app/`.

## Ustalenia techniczne

Architektura:

- Kod aplikacji jest w `app/js` jako moduły ES i nie wymaga kompilacji. `tools/build-app.mjs` kopiuje dane planu do `app/dane/`, liczy skrót plików (`app/wersja.json`) i generuje `app/sw.js`. Tych trzech miejsc nie edytuje się ręcznie. Etykietę wersji (`WERSJA` w skrypcie, teraz `2B.6`) podbija się przy każdej publikacji dla właściciela.
- `app/js/logika/` to czyste funkcje planu bez ekranu i bez bazy; testy w `test/logika/`. `app/js/wizyta.js` steruje wizytą i jest jedynym miejscem, które zmienia rekord wizyty. `app/js/baza/magazyn.js` trzyma migawkę danych w pamięci (`dane`) i zapisuje każdą zmianę do IndexedDB.
- Ekran rysuje `main.js` przez lit-html po każdym `zmiana()`. Stan interfejsu jest w `stan.js`, adres ekranu w części po `#`. `straznik()` w `main.js` pilnuje pierwszego uruchomienia i ekranów, których nie ma do czego pokazać.
- Typy sprawdza TypeScript na plikach JS (`npm run typy`); opisy typów lit-html leżą obok plików w `app/vendor/lit-html/` i nie trafiają do telefonu.

Dane:

- Stan wizyty w toku jest częścią rekordu wizyty (pole `roboczy`) i zapisuje się po każdym dotknięciu. Seria to osobny, płaski rekord (jeden wiersz przyszłego arkusza).
- Zdjęcia maszyn leżą w bazie jako bajty i typ pliku, nie jako Blob, i są zmniejszane do 1600 px na dłuższym boku.
- Zapis idzie z opcją `durability: 'strict'`. Po błędzie zapisu `stanBazy.zalegle` jest prawdą, a `napraw()` zapisuje całą migawkę z pamięci (pamięć jest prawdą, bo zawiera wszystko, co wczytano przy starcie). Naprawa nie rusza, jeśli start nie wczytał danych (`wczytano`), żeby pusta pamięć nigdy nie nadpisała bazy.
- Błąd otwarcia bazy przy starcie kończy się ekranem błędu. Tryb pamięci jest tylko w podglądzie albo po wyborze „Otwórz bez zapisu danych” (znacznik w `sessionStorage`).
- Punkt odniesienia dla progresji to ostatnia wizyta tej samej sesji (`punktOdniesienia`); seria ma pole `rirWpisany`.
- Wizyta zostawiona „w toku” z poprzedniego dnia domyka się sama (jako niepełna), gdy od ostatniej serii minęły 3 godziny. Wizyta, w której nic nie zrobiono, nie daje kratki.
- Błędy złapane w aplikacji trafiają do magazynu `dziennik` (typ `blad`) i są widoczne w Ustawieniach.
- Wpis wsteczny jest rekordem wizyty bez serii, godzin i miejsca w kolejce (`wsteczny: true`, `stan` z listy `STAN_WSTECZNY`). Każdy nowy kod, który chodzi po `dane.wizyty`, musi go znosić; `wizytaDnia` go pomija.
- Dni przeszłe czyta się ustawieniami planu, które wtedy obowiązywały (`ustawieniaDnia` w `logika/historia.js`). Nowe ustawienie, od którego zależy, czy dzień był planowy, musi trafić do migawki w tym pliku.

Zachowanie:

- Przerwa i bieżnia liczą się z zegara (`Date.now()`), nie z tyknięć. Tyknięcie co 0,5 s tylko odświeża ekran; raz na minutę odświeża się każdy ekran.
- Dotknięcia przycisków przerwy są ignorowane przez 0,65 s od jej startu, a „Zrobione” przez 0,65 s od jej końca, bo te przyciski zajmują to samo miejsce.
- Ciężar wpisuje się własną klawiaturą w arkuszu, żeby klawiatura systemowa nie zasłaniała ekranu. Pola tekstowe w arkuszach (uwagi do maszyny) korzystają z klawiatury systemowej: do sprawdzenia na telefonie.
- Aktualizacja: nowa wersja pobiera się w tle, a włącza po dotknięciu paska na ekranie Dziś albo przy następnym uruchomieniu od zera. Nic nie przeładowuje się samo w trakcie wizyty. Instalacja sprawdza skrót każdego pliku; przy niezgodności zostaje stara wersja.
- `app/js/ratunek.js` jest celowo osobnym, zwykłym skryptem bez zależności: ma działać, gdy reszta aplikacji się nie wczyta. Aplikacja zgłasza mu gotowość przez `__aplikacjaGotowa()`.
- Ekran podsumowania i usuwanie dotyczą wizyty „właśnie zakończonej” (`doPodsumowania`, do 3 godzin), bo wizyta może skończyć się po granicy doby.
- Pas pod zegarem telefonu ma kolor tła ekranu i idzie za trybem kolorów (od 2A.3; wcześniej był stale ciemny, co na telefonie właściciela w trybie jasnym dawało szarą smugę pod ciemnym zegarem).
- Strona ma politykę treści (CSP): skrypty i style tylko własne, ramka tylko z `youtube-nocookie.com`.

Publikacja:

- Gałąź `gh-pages` to ten sam stan co gałąź robocza (cała zawartość repozytorium). Aktualizuje się ją przez przesunięcie na sprawdzony commit. Aplikacja jest pod `/si-ownia-aplikacja/app/`. Po publikacji: `node tools/sprawdz-publikacje.mjs https://piotrplociennik12-sketch.github.io/si-ownia-aplikacja/app/` (strona potrafi przez kilka minut podawać pliki poprzedniej wersji; telefon wtedy nie zainstaluje aktualizacji i spróbuje później). Gdy pliki się zgadzają, `node tools/przejdz-strone.mjs https://piotrplociennik12-sketch.github.io/si-ownia-aplikacja/` przechodzi aplikację w przeglądarce pod tym adresem.

## Podgląd w aplikacji Claude

Prywatne artefakty właściciela. Dwa pierwsze składa `node tools/build-podglad.mjs <katalog>` i wgrywane narzędziem do publikacji z plików (lista plików powstaje obok katalogu jako `*.lista.json`). Przy ponownej publikacji trzeba podać bieżącą wersję artefaktu.

| Artefakt | Identyfikator | Uwagi |
|---|---|---|
| System projektowy: aplikacja Siłownia | `e1777885-46e1-4129-ab2b-6b62acf059d1` | Kopia `app/system/`. |
| Siłownia: podgląd aplikacji | `fc9e4455-8102-4bae-b713-961006de49a2` | Kopia `app/` w trybie podglądu (`window.__PODGLAD`). |
| Siłownia: pod ręką | `948a0ad8-1e64-4c2d-8614-5fae1cb73002` | Plik zbiorczy właściciela, adres https://claude.ai/artifact/KLrMUQK3u4vfnPMZBuqcqw. Jeden plik `index.html` z `node tools/build-pod-reka.mjs <katalog>`; przypięty w panelu bocznym właściciela. |

Podgląd nie zastępuje aplikacji z ikony: w ramce artefaktu nie działają osadzony film, aparat, pobieranie pliku kopii ani praca bez sieci.

## Czeka na właściciela

Wszystko, na co czekamy, jest w pliku „Pod ręką” (treść w `pod-reka/tresc.mjs`); tu tylko skrót dla kolejnej sesji.

**Okres bez zmian (decyzja właściciela z 26.12.2026).** Aplikacja zostaje w wersji 2C.3 do weryfikacji, którą właściciel zapowiedział „za 1-2 tyg.” (około 2–10.01.2027). Nie wydawaj nowych wersji i nie zmieniaj `gh-pages`, dopóki sam o to nie poprosi. Jeśli zgłosi coś, co przeszkadza w treningu, popraw to jako osobne, małe wydanie.

1. Weryfikacja: właściciel wraca z raportem z telefonu i uwagami (pola w pliku „Pod ręką”). Żadna decyzja nie czeka; osiem pytań rozstrzygnął 26.12.2026.
2. Do rozstrzygnięcia przy weryfikacji, w tej kolejności: zapis serii do upadku jako RIR 0 (potrzebny od poziomu 3 planu domowego; do tego czasu seria do upadku jest zapisywana jako RIR 1), prośba do autora planu o doprecyzowanie (`pod-reka/prosba-doprecyzowanie.md`; odpowiedź `PLAN_wersje_domowe_uzupelnienie.md` powinna być przed startem tygodnia 5), data startu tygodnia 5 i tryb planu 5–16 (właściciel ustawia w aplikacji), krok C3, etap 3 (powiadomienia).
3. Informacje nieobowiązkowe: wiersz „Ekran” z Ustawień aplikacji (tylko gdy pusty pas pod dolnym paskiem nadal widać; iOS właściciela to 27.2.1, więc aktualizacja systemu go nie usunie), sposób pomiaru ramienia i klatki, czy brzmienie reguły „Masa spada” mu odpowiada, uwagi po sesjach w domu (liczba podciągnięć, oparcie wieży, podłoga, stopnie kettlebella, filmy, które nie pasują).
4. Synchronizacja między urządzeniami: pytanie „z ciekawości”, nie zakres. Odpowiedź i trzy możliwe drogi są w `../DECYZJE.md`.

Adres e-mail w polu autora pierwszego commitu zostaje (decyzja właściciela z 18.12.2026, opis w `../DECYZJE.md`).

## Znane ograniczenia

- Jedna wizyta dziennie (decyzja B5 w `../DECYZJE.md`). Dlatego wybór planu działa do startu wizyty, a po niej odnośnik znika.
- Planowanych dni wolnych jest najwyżej 3 w tygodniu; dłuższa nieobecność zapisuje się częściowo jako dni opuszczone.
- Dzień, w którym reguła oceny porannej pozwala odpocząć, jest zaliczony dopiero po „Odpoczywam dziś”; wpis wsteczny nie ma stanu „odpoczynek”.
- Po tygodniu 12 stos zaczyna się od nowa i ukończonego nie da się obejrzeć; karta Regularność liczy tygodnie od startu planu 1–4, a ekran Dziś w planie 5–16 od startu planu 5–16.
- Odłożone po przeglądzie B1 (lista w `../DECYZJE.md`): wizyta w toku po 4:00, start planu dwa tygodnie naprzód, wiersz dowodu T09, interpunkcja zdania celu, licznik wizyt w Ustawieniach, nagłówek ekranu powrotu.
- Odłożone po przeglądzie 2B.1 (lista w `../DECYZJE.md`): potwierdzenie przy wyłączaniu planu 5–16, przycisk RIR 0, wskazówka o tabliczce przy ławce, wspólny moduł tekstów planu dnia, testy superserii z cofnięciem i wznowieniem, szacunek czasu zależny od liczby serii, awans poziomu planu 1–4 po przesunięciu startu planu 5–16.
- Check-in: jeden szkic niezapisanego wpisu naraz; tydzień starszy niż 16 tygodni bez zapisanego check-inu nie ma wiersza na liście; dopisek „aplikacja liczy od…” jest nieścisły po uzupełnieniu tylko części dni sprzed instalacji (lista odłożonych drobiazgów w `../DECYZJE.md`).
- Wykresy: jedna jednostka na wykres ćwiczenia (wizyty w innej są pominięte i policzone w podpisie); plan serii tygodnia nie rośnie po ciężkiej sesji zrobionej z wyboru; wykresów z dokumentu planu 5–16 (ciężar na slot osobno dla domu i siłowni, porównanie końca bloków) jeszcze nie ma.
- Przegląd po 2 i 4 tygodniach obejmuje tylko tygodnie planu 1–4, a reguł o masie, talii i ciężarach aplikacja nie rozstrzyga sama.
- Wersje domowe: RIR w planie 5–16 w domu jest taki jak na siłowni do czasu liczb od autora planu; nie ma oznaczenia „sufit sprzętu” ani „Dom D” w planie 5–16; ćwiczenia z gumą zapisują same powtórzenia; filmy do ćwiczeń domowych dobrano bez oglądania treści.
- Galeria systemu projektowego wymaga sieci (nie jest w pamięci aplikacji).
- Na iPhonie właściciela pod dolnym paskiem kart jest pusty pas (opis w dziale „Po zrzucie z telefonu”).

## Do sprawdzenia na telefonie właściciela

Pełna lista z instrukcją jest w `ODBIOR-2A.md`. Tego nie da się zweryfikować w tej sesji: instalacja z ikony, stuknięcie przy „Zrobione”, dźwięk przy grającej muzyce, blokada wygaszania, film w aplikacji z ekranu głównego, powrót z innej aplikacji, prawdziwe wcięcia ekranu i pasek stanu, aparat przy zdjęciu maszyny, klawiatura systemowa w arkuszu, arkusz udostępniania przy kopii danych, wybór pliku kopii, schowek przy „Kopiuj do rozmowy”, klawiatura z przecinkiem w polach check-inu, przeciąganie palcem po wykresie, ekran wizyty w domu z komunikatami z planu (czy przycisk „Zrobione” jest widoczny bez przewijania) i arkusz „Zamień ćwiczenie” z przełącznikiem zapamiętania.
