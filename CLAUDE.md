# Instrukcje dla Claude w tym repozytorium

Każda sesja zaczyna od zera. Zanim cokolwiek zmienisz, przeczytaj `docs/DECYZJE.md` (co już ustalono) i `docs/SPEC.md` (co budujemy).

## Kim jest właściciel i czego oczekuje

- Jedna osoba, nie programista, chce rozumieć logikę pracy. Pisz po polsku. Przy każdym kroku krótko: co robisz, dlaczego, jak sprawdzić efekt, co może pójść źle.
- Cel numer jeden aplikacji: trening ma dochodzić do skutku. Funkcja, która nie zwiększa szansy na dzisiejszą wizytę, czeka.
- Pracuj małymi, sprawdzalnymi etapami. Większa zmiana zaczyna się od planu i struktury plików. Nie buduj niczego, czego właściciel nie zaakceptował.
- Miejsc oznaczonych w specyfikacji jako otwarte nie uzupełniaj sam: zapytaj.
- Każde twierdzenie z badań lub dobrych praktyk ma mieć link do źródła. Zweryfikowane źródła są w `docs/etap-1/zrodla-*.md`.

## Twarde zasady

- **Żadnych danych osobowych ani zdrowotnych w repozytorium.** Repozytorium jest lub będzie publiczne, a historia zmian jest trwała. Nie zapisuj rozpoznań, leków, masy ciała ani pełnego dokumentu przekazania. Aplikacja zna tylko ocenę poranną i flagę pogorszenia po wysiłku.
- **Nie zmieniaj planu treningowego na własną rękę.** `data/plan.json` i `data/cwiczenia.json` odzwierciedlają plan ustalony poza tym repozytorium. Karty ćwiczeń generuje `tools/karty-z-planu.py`; nie przepisuj ich ręcznie.
- **Nie pobieraj stron YouTube automatem i nie podszywaj się pod przeglądarkę.** Filmy sprawdza się oficjalnym interfejsem oEmbed i po miniaturze.
- Pracuj na gałęzi `claude/…`. Gałąź `gh-pages` jest tym, co widać na stronie; aktualizuj ją dopiero po sprawdzeniu zmian. Gałąź główną zmieniaj tylko za zgodą właściciela.

## Jak to jest zbudowane

- `etap-1/src/app.js` to makieta aplikacji sterowana 20 decyzjami projektowymi. Ten sam kod napędza design mapę i prototyp, więc zmiana w makiecie zmienia oba.
- `etap-1/src/decyzje.js` trzyma treść decyzji, a `dowody.js` ich podstawę dowodową. Trzymaj je osobno.
- `etap-1/src/tokens.css` to kolory i kroje. Po każdej zmianie kolorów uruchom `node tools/kontrast.mjs`.
- Strony w `etap-1/*.html` i `index.html` są wynikiem `node tools/build-etap1.mjs`. Nie edytuj ich ręcznie; zmieniaj źródła i buduj ponownie.

## Sprawdzanie zmian

- `node tools/build-etap1.mjs`, potem otwórz strony w przeglądarce bez interfejsu (Playwright jest zainstalowany) i obejrzyj zrzuty ekranu w szerokości 440 px oraz na szerokim ekranie.
- Przejdź w prototypie całą wizytę: start, bieżnia, każda seria, podsumowanie.
- Zachowania iPhone'a (stuknięcie, dźwięk przy grającej muzyce, blokada wygaszania ekranu, film w aplikacji z ekranu głównego) da się sprawdzić tylko na telefonie właściciela. Mów wprost, czego nie zweryfikowałeś.
