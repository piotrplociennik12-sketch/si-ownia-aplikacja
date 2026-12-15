# Ograniczenia aplikacji webowej na iOS i obejścia

Stan na 15.12.2026. Wiersze oznaczone „potwierdzone” opierają się na dokumentach pobranych i przeczytanych w tej sesji. Wiersze „do sprawdzenia na telefonie” nie mają pewnego źródła albo zależą od zachowania urządzenia. Pełna tabela ze 114 wierszami jest w pliku `zrodla-wzorce-i-platforma.md`.

## Tabela ograniczeń

| Ograniczenie | Stan | Obejście w tej aplikacji | Źródło |
|---|---|---|---|
| Brak powiadomień planowanych lokalnie | Potwierdzone. Powiadomienie może przyjść tylko jako Web Push z serwera, i tylko w aplikacji dodanej do ekranu głównego (iOS 16.4 i nowsze). | W MVP brak powiadomień. Osobny etap z małym, darmowym nadawcą. | [WebKit: Web Push](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/) |
| Timery nie działają w tle ani przy zablokowanym ekranie | Potwierdzony mechanizm; dokładnych czasów zawieszenia nie ma w źródłach. | Zapisywany jest moment końca przerwy, a nie licznik. Po powrocie do aplikacji czas przelicza się z zegara. | [MDN: Page Visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) |
| Ekran gaśnie w trakcie sesji | Potwierdzone: blokada wygaszania działa w aplikacjach z ekranu głównego od iOS 18.4. Telefon może jej odmówić, np. przy niskim poziomie baterii. | Blokada włączana przy starcie wizyty i ponawiana po powrocie do aplikacji; aplikacja mówi, czy się udało. | [WebKit: Safari 18.4](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/) |
| Brak wibracji | Potwierdzone: Safari nie ma interfejsu wibracji w żadnej wersji. | Stuknięcie przy zapisie serii przez systemowy przełącznik ukryty pod przyciskiem. Działa tylko przy prawdziwym dotknięciu, więc końca przerwy nie zasygnalizuje. | [WebKit: Safari 18.0](https://webkit.org/blog/15865/webkit-features-in-safari-18-0/) |
| Dźwięk zatrzymuje muzykę z innej aplikacji | Potwierdzone w dokumentacji i kodzie: zwykły element audio zatrzymuje cudzą muzykę; dźwięk generowany przez Web Audio miesza się z nią, ale milknie przy wyciszonym telefonie. | Sygnał końca przerwy przez Web Audio. Podstawą jest obraz, dźwięk jest dodatkiem. **Do sprawdzenia na telefonie** z muzyką w słuchawkach. | [MDN: Audio Session API](https://developer.mozilla.org/en-US/docs/Web/API/Audio_Session_API), [Apple HIG: dźwięk](https://developer.apple.com/design/human-interface-guidelines/playing-audio) |
| Film z YouTube wymaga sieci i bywa zawodny | **Do sprawdzenia na telefonie.** Są zgłoszenia zawieszania wideo w aplikacjach z ekranu głównego na iOS 26; odtwarzacz z dźwiękiem zatrzyma muzykę. | Film rusza bez dźwięku. W arkuszu zawsze są punkty kluczowe i przycisk do aplikacji YouTube. Bez sieci zostają punkty i zdjęcie maszyny. | [YouTube: wymagania dla odtwarzacza](https://developers.google.com/youtube/terms/required-minimum-functionality) |
| Wideo bez sieci | Filmów z YouTube nie wolno zapisywać w aplikacji, więc bez zasięgu ich nie będzie. | Bez sieci arkusz pokazuje punkty kluczowe i zdjęcie maszyny. Opcja na później: własne kilkusekundowe nagrania z siłowni albo ilustracje z otwartej bazy ćwiczeń, trzymane w pamięci aplikacji. | [YouTube: wymagania dla odtwarzacza](https://developers.google.com/youtube/terms/required-minimum-functionality) |
| Dane aplikacji mogą zniknąć | Potwierdzone: usunięcie ikony usuwa aplikację. System może też usunąć dane przy braku miejsca. Aplikacja z ekranu głównego ma własny licznik użycia i WebKit nie spodziewa się utraty jej danych. | Prośba o trwałe przechowywanie przy pierwszym uruchomieniu, zapis po każdej serii, eksport i import kopii z przypomnieniem. | [WebKit: zasady przechowywania](https://webkit.org/blog/14403/updates-to-storage-policy/), [MDN: instalowanie aplikacji webowych](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing) |
| Dane w Safari i w aplikacji z ekranu głównego są rozdzielone | Potwierdzone: każda ikona ma własny magazyn danych. | Wszystko wpisujesz dopiero w aplikacji otwartej z ekranu głównego. W karcie Safari aplikacja pokaże tylko instrukcję instalacji. | [WebKit: Safari 17.2](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/) |
| Instalacja jest ręczna | Potwierdzone: brak systemowego monitu. Od iOS 26 strona dodana do ekranu głównego domyślnie otwiera się jako aplikacja. | Instrukcja w trzech krokach: Udostępnij, „Do ekranu początkowego”, Dodaj. | [WebKit: Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/) |
| Aplikacja może się przeładować po powrocie z innej aplikacji | **Do sprawdzenia na telefonie.** | Stan wizyty zapisuje się po każdym dotknięciu i jest odtwarzany przy starcie. Prototyp już to robi. | [Apple HIG: uruchamianie](https://developer.apple.com/design/human-interface-guidelines/launching) |
| Brak Live Activities, Dynamic Island i widżetów | Potwierdzone przez brak takiego interfejsu w opisach Safari do wersji 27.3. | Odliczanie tylko w aplikacji przy włączonym ekranie. | [WebKit: Safari 27.0](https://webkit.org/blog/18325/webkit-features-for-safari-27-0/) |
| Wycięcia ekranu i pasek stanu | Potwierdzone dla obszarów bezpiecznych; wygląd paska stanu na aktualnym iOS **do sprawdzenia na telefonie**. | Odstępy liczone z wartości systemowych, główny przycisk nad wskaźnikiem ekranu głównego. | [WebKit: iPhone X](https://webkit.org/blog/7929/designing-websites-for-iphone-x/) |

## Co sprawdzić prototypem na telefonie

Te sześć rzeczy rozstrzygnie się tylko na Twoim iPhonie. Prototyp jest do tego przygotowany.

1. Czy film w arkuszu rusza po jednym dotknięciu i czy nie przerywa muzyki.
2. Czy koniec przerwy słychać w słuchawkach, gdy gra muzyka, przy telefonie wyciszonym i niewyciszonym.
3. Czy przy „Zrobione” czuć stuknięcie.
4. Czy ekran nie gaśnie w trakcie wizyty.
5. Czy po przejściu do odtwarzacza muzyki i powrocie prototyp jest tam, gdzie go zostawiłeś.
6. Czy wieczorem na ekranie Dziś widać przycisk filmu pierwszego ćwiczenia bez przewijania. Test w przeglądarce przyjmuje wcięcia ekranu 62 i 34 px; prawdziwe mogą być inne.

## Czy natywna aplikacja byłaby lepsza

Natywna aplikacja w SwiftUI rozwiązałaby cztery najsłabsze punkty wersji webowej: alarm końca przerwy przy zablokowanym ekranie, odliczanie na ekranie blokady, pewną haptykę i powiadomienia planowane bez serwera. Kosztuje to konto deweloperskie Apple (99 USD rocznie według mojej wiedzy, do potwierdzenia) albo ponowne podpisywanie aplikacji co 7 dni z Maca, a każda zmiana wymaga zbudowania jej w Xcode na Twoim komputerze. Z tej sesji w chmurze nie da się takiej aplikacji zbudować ani zainstalować. Dla celu numer jeden różnica jest dziś mniejsza, niż wygląda: ekran nie gaśnie, a wizyta zaczyna się dwoma dotknięciami w obu wersjach. Zostałbym przy aplikacji webowej i wrócił do pytania po 4 tygodniach, jeśli brak alarmu przy zablokowanym ekranie albo brak powiadomień okaże się realną przeszkodą.
