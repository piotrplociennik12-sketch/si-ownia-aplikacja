# Czego się z tego uczę

Dziesięć decyzji z tego etapu, które przenoszą się na aplikację komercyjną.

1. **Jedna miara nadrzędna filtruje funkcje.** Tu jest nią pytanie „czy wizyta doszła do skutku?”. W produkcie komercyjnym będzie inna, ale zasada zostaje: funkcja, która nie porusza tej miary, czeka.
2. **Decyzje projektowe są danymi.** Każda decyzja ma warianty, argumenty za i przeciw, rekomendację i podstawę. Ten sam plik zasila design mapę, raport i rejestr decyzji, więc dokumentacja nie rozjeżdża się z projektem.
3. **Podgląd i prototyp z jednego silnika.** Wariant wybrany w mapie od razu staje się klikalny. W zespole oszczędza to rundę „na makiecie wyglądało inaczej”.
4. **Dostępność jako test, i to na dwóch poziomach.** Skrypt liczy kontrast par kolorów przy każdej zmianie, ale dopiero pomiar gotowych ekranów pokazał, że pierścień timera w trybie jasnym był niewidoczny. Test palety mówi, czy kolory są dobre; pomiar ekranu mówi, czy zostały dobrze użyte.
5. **Stan nigdy samym kolorem.** Siatka rozróżnia stany wypełnieniem, kreskowaniem, znakiem i obrysem. Dzięki temu ten sam kod działa w czterech paletach i dla osób, które słabiej rozróżniają barwy.
6. **Najpierw ograniczenia platformy, potem ekrany.** Brak wibracji i lokalnych powiadomień w aplikacji webowej na iOS zmienił projekt timera i odsunął powiadomienia do osobnego etapu. Odkryte później kosztowałyby przeróbkę.
7. **Stany brzegowe od pierwszego dnia, sprawdzone cudzymi oczami.** Pierwsza wizyta bez historii, dzień bez sieci i powrót po przerwie mają własne ekrany. Niezależna recenzja znalazła mimo to siedem poważnych błędów, wszystkie w stanach, których sam nie przeszedłem: ciężar z ułamkiem, przerwa przed następną maszyną, wizyta skończona wcześniej. Każdy z nich ma teraz automatyczne sprawdzenie.
8. **Mechanika straty dobrana do wzorca rezygnacji.** Passa, która znosi jedno potknięcie, jest odpowiedzią na konkretny schemat tej jednej osoby. W produkcie dla wielu osób ten parametr powinien zależeć od segmentu albo być ustawieniem.
9. **Treść oddzielona od kodu.** Plan i karty ćwiczeń to pliki JSON generowane ze źródła. Zmiana planu nie wymaga programisty, a w produkcie komercyjnym ta sama granica pozwala wymieniać plany bez wydawania nowej wersji.
10. **Prywatność przez architekturę.** Dane osobowe i zdrowotne nie trafiają do repozytorium ani na serwer, bo nie mają dokąd: aplikacja ich tam nie wysyła. To tańsze i pewniejsze niż polityka prywatności dopisana na końcu.
