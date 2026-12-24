# Instrukcje dla Claude w tym repozytorium

Każda sesja zaczyna od zera. Zanim cokolwiek zmienisz, przeczytaj `docs/DECYZJE.md` (co już ustalono) i `docs/SPEC.md` (co budujemy). Budowę aplikacji opisuje `docs/etap-2/PLAN.md` (zaakceptowany 17.12.2026), a to, co już zrobiono i co jest następne, `docs/etap-2/POSTEP.md`. Właściciel odbiera pracę w trzech punktach kontrolnych (2A, 2B, 2C); nie wychodź poza zakres bieżącego punktu bez jego zgody.

## Kim jest właściciel i czego oczekuje

- Jedna osoba, nie programista, chce rozumieć logikę pracy. Pisz po polsku. Przy każdym kroku krótko: co robisz, dlaczego, jak sprawdzić efekt, co może pójść źle.
- Pytania i podsumowania pisz zwykłą polszczyzną, zrozumiałą bez znajomości wcześniejszej rozmowy: bez numerów wersji, numerów założeń i nazw kroków używanych jako skróty. Pytanie ma mówić, o co chodzi i co się stanie po każdej odpowiedzi. (Uwaga właściciela z 22.12.2026 do pytania „czy osiem założeń zostaje jak zbudowane”: „nie po polsku; nic nie rozumiem”.)
- Cel numer jeden aplikacji: trening ma dochodzić do skutku. Funkcja, która nie zwiększa szansy na dzisiejszą wizytę, czeka.
- Pracuj małymi, sprawdzalnymi etapami. Większa zmiana zaczyna się od planu i struktury plików. Nie buduj niczego, czego właściciel nie zaakceptował.
- Miejsc oznaczonych w specyfikacji jako otwarte nie uzupełniaj sam: zapytaj.
- Każde twierdzenie z badań lub dobrych praktyk ma mieć link do źródła. Zweryfikowane źródła są w `docs/etap-1/zrodla-*.md`.

## Plik „Pod ręką”: jedno miejsce dla właściciela (zasada z 22.12.2026)

- Właściciel chce mieć **jeden plik**, w którym jest wszystko, do czego ma się odnieść: stan, decyzje, kroki do wykonania, adresy i dostępy. Nie odsyłaj go do plików w repozytorium ani do wcześniejszych rozmów. To, czego potrzebuje, żeby odpowiedzieć albo coś zrobić (lista kroków, szablon, adres), ma być w tym pliku w całości.
- Po każdej dłuższej sesji i po każdym zamkniętym wątku (skończona funkcja, wydanie, rozstrzygnięta sprawa) zaktualizuj `pod-reka/tresc.mjs`, zbuduj `node tools/build-pod-reka.mjs <katalog>` i wgraj wynik jako nowe wydanie prywatnego artefaktu „Siłownia: pod ręką” (identyfikator w `docs/etap-2/POSTEP.md`). Adres pliku zostaje ten sam.
- W wiadomości na koniec podaj link do pliku i streść go w kilku zdaniach; szczegóły zostają w pliku.
- Każda decyzja ma opcje, jedną rekomendację z uzasadnieniem i zdanie „jeśli nie odpowiesz”. Rozstrzygnięte pozycje usuwaj z pliku, a ustalenia zapisuj w `docs/DECYZJE.md`.
- Hasła i tokeny, gdyby się pojawiły, wpisuj tylko do prywatnego artefaktu (dział „Hasła i dostępy”), nigdy do repozytorium.

## Twarde zasady

- **Żadnych danych osobowych ani zdrowotnych w repozytorium.** Repozytorium jest publiczne, a historia zmian jest trwała. Nie zapisuj rozpoznań, leków, masy ciała ani pełnego dokumentu przekazania. Aplikacja zna tylko ocenę poranną i flagę pogorszenia po wysiłku.
- **Nie zmieniaj planu treningowego na własną rękę.** `data/plan.json`, `data/plan-5-16.json` i `data/cwiczenia.json` odzwierciedlają plany ustalone poza tym repozytorium. Karty ćwiczeń generuje `tools/karty-z-planu.py`, a plan 5–16 `tools/plan-5-16-z-dokumentu.py`; nie przepisuj ich ręcznie. Dokumenty źródłowe planów zawierają dane osobowe i nie trafiają do repozytorium.
- **Nie pobieraj stron YouTube automatem i nie podszywaj się pod przeglądarkę.** Filmy sprawdza się oficjalnym interfejsem oEmbed i po miniaturze.
- Pracuj na gałęzi `claude/…`. Gałąź `gh-pages` jest tym, co widać na stronie; aktualizuj ją dopiero po sprawdzeniu zmian. Gałąź główną zmieniaj tylko za zgodą właściciela.

## Jak to jest zbudowane

- `etap-1/src/app.js` to makieta aplikacji sterowana 20 decyzjami projektowymi. Ten sam kod napędza design mapę i prototyp, więc zmiana w makiecie zmienia oba.
- `etap-1/src/decyzje.js` trzyma treść decyzji, a `dowody.js` ich podstawę dowodową. Trzymaj je osobno.
- Komplet 20 decyzji projektowych jest ustalony (17.12.2026): `USTALONE` w `etap-1/src/app.js` i tabela kodu wyboru w `docs/DECYZJE.md`. Mapa i prototyp startują od tych ustaleń; zmiana któregoś wymaga decyzji właściciela i wpisu w obu miejscach. Plansze wariantów do rozmowy robi `node tools/plansze-decyzji.cjs <katalog> --wszystkie`.
- `etap-1/src/tokens.css` to kolory i kroje. Po każdej zmianie kolorów uruchom `node tools/kontrast.mjs`. Akcent kierunku A to bordo `#9F1239` wybrane przez właściciela; jego tokeny w tym pliku muszą być wynikiem `Paleta.akcent` (pilnuje tego test regresji). Po zmianie `etap-1/src/paleta.js` uruchom też `node tools/test-paleta.cjs`. Stan nigdy nie może być oddany samym kolorem: kratki siatki różnią się kształtem, a kontrolki z wypełnieniem mają obrys.
- Kroje pisma są wbudowane w strony z plików `etap-1/src/kroje/` (przygotowuje je `tools/kroje.py`). Nie dodawaj odwołań do zewnętrznych arkuszy stylów ani krojów.
- Słownik nazw jest w `docs/DECYZJE.md`: „wizyta”, „wersja skrócona”, „passa”, „ustawienie maszyny”. Nie wprowadzaj synonimów.
- Strony w `etap-1/*.html` i `index.html` są wynikiem `node tools/build-etap1.mjs`. Nie edytuj ich ręcznie; zmieniaj źródła i buduj ponownie.

## Aplikacja (etap 2)

- `app/js` to moduły ES bez kompilacji. `logika/` to czyste funkcje planu (testy w `test/logika/`), `wizyta.js` steruje wizytą, `baza/magazyn.js` to IndexedDB z migawką w pamięci, `ekrany/` i `komponenty/` rysują przez lit-html, `main.js` spina całość.
- Są dwie generacje planu: tygodnie 1–4 (`data/plan.json`, poziomy, sesje A i B) i tygodnie 5–16 (`data/plan-5-16.json`, bloki, sesje rdzenia A, B, C, sloty z wariantami; silnik w `logika/plan516.js`). Plan 5–16 działa od dnia, który właściciel ustawi w Ustawieniach. Plan dnia dla obu liczy `planWizyty` w `logika/sesja.js`, a listę „Plan na dziś” `opcjeDnia` w `logika/wybor.js`. Reguła oceny porannej ma pierwszeństwo przed planem z harmonogramu, wersją skróconą i dniem bez sesji.
- Ciężka sesja z wyboru (decyzja właściciela z 24.12.2026): następną sesję z kolejki da się wybrać każdego dnia (pozycja `ciezka`), także niezgodnie z harmonogramem, i jest wtedy zawsze w całości: reguła oceny porannej jej nie zmienia. Plan dnia i zapis wizyty mają wtedy `reczna: true`. Nie dokładaj do tej pozycji skracania, potwierdzeń ani ostrzeżeń bez decyzji właściciela; teksty mają tylko rzeczowo mówić, co wybór zmienia.
- Dzień po ciężkiej sesji zrobionej dzień przed terminem bierze z harmonogramu to, co wypadało wczoraj: `typDniaPoSesji` w `logika/harmonogram.js` (plan 1–4) i `sesjaDnia516` (plan 5–16); plan dnia ma wtedy `poCiezkiej`. Kod, który pyta „co dziś wypada z harmonogramu”, ma używać tych funkcji, a nie samego `typDnia`. Żaden tekst nie może twierdzić, że ciężka sesja jest możliwa tylko w swoim dniu.
- Ćwiczenia, których właściciel nie chce (decyzja z 23.12.2026: żadnych asyst), są na liście `WYKLUCZONE` w `logika/nazwy.js`. Dane planów zostają takie jak w dokumentach; aplikacja nie podaje tych kart jako zamienników ani wariantów i nie wymienia ich w bibliotece. Zamienniki, które właściciel dopisał do planu 1–4 (prostowanie ramienia nad głową z hantlem zamiast prostowania ramion na wyciągu), są w `ZAMIENNIKI_WLASCICIELA` w `logika/zamienniki.js`.
- Regularność (kratki dni, passa, przerwa, tygodnie ukończone, ekran powrotu) liczy `logika/regularnosc.js` z zapisanych wizyt; nic z tego nie jest zapisywane. Wpis wsteczny to rekord wizyty z `wsteczny: true`, bez serii, godzin i miejsca w kolejce: każdy kod, który chodzi po `dane.wizyty`, musi go znosić.
- Planowany dzień wolny (decyzja z 23.12.2026): lista dat w ustawieniu `dniWolne`, reguły w `logika/wolne.js`, kratka `'U'`. Dzień neutralny (wolny z planu albo zaplanowany) rozpoznawaj zbiorem `NEUTRALNE` z `logika/regularnosc.js`, nie porównaniem z `'R'`. Przycisk jest tylko w karcie Regularność: na ekranie Dziś nie dodawaj niczego, co spycha główny przycisk albo film pierwszego ćwiczenia. Dzień wolny nie przerywa passy, ale nie jest dniem zaliczonym: teksty mają mówić jedno i drugie, nigdy „nic nie przepada”.
- Poziom planu 1–4 na ekranach: opis liczy `opisPoziomu` w `logika/poziom.js` z tych samych faktów co silnik (`przegladTygodnia`), a ekrany pytają o niego przez `W.opisPoziomuNa()`. Reguł awansu nie zmieniaj bez decyzji właściciela. Teksty nie mogą przedstawiać awansu jako nagrody za brak zaznaczonych objawów po wysiłku: powtórka poziomu to zabezpieczenie z planu.
- Kopia danych: plik sprawdza `odczytajKopie` w `logika/kopia.js`, zapisuje `przywrocKopie` w `baza/kopia.js` przez `zastapWszystko` (jedna transakcja, najpierw dysk, potem pamięć), po czym aplikacja wczytuje się od nowa. Nowy magazyn danych dopisz do `LISTY` w `logika/kopia.js`, do `zbudujKopie` i do testu odtworzenia w `test/e2e/kopia.test.mjs`.
- Wariant planu i plan 5–16 zmieniaj tylko przez `W.zmienPlan`: zmiana działa od dziś, a wcześniejsze dni czyta się ustawieniami, które wtedy obowiązywały (`logika/historia.js`). Zapis tych pól wprost do ustawień przepisuje siatkę wstecz.
- Ekran powrotu (`ekrany/powrot.js`) pojawia się zamiast ekranu Dziś po dwóch opuszczonych dniach z rzędu; decyduje `W.pokazPowrot()` wołane przez `straznik()` w `main.js`. Test, który przestawia zegar o kilka dni bez wizyt, przechodzi przez niego pomocnikiem `przezPowrot`.
- `app/dane/`, `app/sw.js` i `app/wersja.json` generuje `node tools/build-app.mjs`. Nie edytuj ich ręcznie i buduj po każdej zmianie w `app/` albo `data/`. Przy publikacji dla właściciela podbij `WERSJA` w tym skrypcie.
- `app/vendor/lit-html/` wgrywa `tools/vendor-lit.mjs`; nie zmieniaj tych plików.
- Kolory aplikacji (`app/css/tokens.css`) muszą być takie same jak kierunek A w `etap-1/src/tokens.css`; pilnuje tego `node tools/kontrast.mjs`.
- Jedna rzecz zmienia rekord wizyty: `app/js/wizyta.js`. Ekrany tylko czytają i wołają jego funkcje.
- Sprawdzenie całości: `npm run sprawdz`. Nowe zachowanie dostaje test: reguła planu w `test/logika/`, zachowanie ekranu w `test/e2e/aplikacja.test.mjs` (pomocniki i zegar w `test/e2e/pomoc.mjs`).
- Podgląd w aplikacji Claude to dwa prywatne artefakty (aplikacja i system projektowy) składane przez `node tools/build-podglad.mjs <katalog>`; ich identyfikatory są w `docs/etap-2/POSTEP.md`. W podglądzie aplikacja ustawia `stan.podglad` (bez osadzonego filmu, kopii do pliku i service workera).
- Ustalenia techniczne i znane ograniczenia są w `docs/etap-2/POSTEP.md`; lista rzeczy do sprawdzenia tylko na telefonie w `docs/etap-2/ODBIOR-2A.md` (właściciel dostaje ją w pliku „Pod ręką”).
- Po publikacji na `gh-pages`: `node tools/sprawdz-publikacje.mjs <adres>/app/`, potem `node tools/przejdz-strone.mjs <adres>/`.

## Sprawdzanie zmian

- `node tools/build-etap1.mjs`, potem `node tools/kontrast.mjs` i `node tools/test-etap1.cjs`. Test regresji przechodzi całą wizytę i sprawdza zachowania, które wyłapała recenzja etapu 1; nowe zachowanie dostaje w nim własne sprawdzenie.
- Obejrzyj zrzuty ekranu w szerokości 440 px oraz na szerokim ekranie (Playwright jest zainstalowany). Test kolorów sprawdza paletę, a nie to, czy została dobrze użyta, więc ekrany w trybie jasnym trzeba zobaczyć.
- Sprawdź ciężary 37,5 i 102,5 kg oraz dzień pierwszy bez historii: tam najłatwiej o błąd układu.
- Zachowania iPhone'a (stuknięcie, dźwięk przy grającej muzyce, blokada wygaszania ekranu, film w aplikacji z ekranu głównego) da się sprawdzić tylko na telefonie właściciela. Mów wprost, czego nie zweryfikowałeś.
