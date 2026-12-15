# Czego się z tego uczę

Dziesięć decyzji z tego etapu, które przenoszą się na aplikację komercyjną.

1. **Jedna miara nadrzędna filtruje funkcje.** Tu jest nią pytanie „czy wizyta doszła do skutku?”. W produkcie komercyjnym będzie inna, ale zasada zostaje: funkcja, która nie porusza tej miary, czeka.
2. **Decyzje projektowe są danymi.** Każda decyzja ma warianty, argumenty za i przeciw, rekomendację i podstawę. Ten sam plik zasila design mapę, raport i rejestr decyzji, więc dokumentacja nie rozjeżdża się z projektem.
3. **Podgląd i prototyp z jednego silnika.** Wariant wybrany w mapie od razu staje się klikalny. W zespole oszczędza to rundę „na makiecie wyglądało inaczej”.
4. **Dostępność jako test, a nie opinia.** Kontrast wszystkich par kolorów liczy skrypt przy każdej zmianie. Nowy kierunek wizualny przechodzi albo nie.
5. **Stan nigdy samym kolorem.** Siatka rozróżnia stany wypełnieniem, kreskowaniem, znakiem i obrysem. Dzięki temu ten sam kod działa w czterech paletach i dla osób, które słabiej rozróżniają barwy.
6. **Najpierw ograniczenia platformy, potem ekrany.** Brak wibracji i lokalnych powiadomień w aplikacji webowej na iOS zmienił projekt timera i odsunął powiadomienia do osobnego etapu. Odkryte później kosztowałyby przeróbkę.
7. **Stany brzegowe od pierwszego dnia.** Pierwsza wizyta bez historii, dzień bez sieci i powrót po przerwie mają własne ekrany. To one decydują o tym, czy ktoś zostaje po pierwszym tygodniu.
8. **Mechanika straty dobrana do wzorca rezygnacji.** Passa, która znosi jedno potknięcie, jest odpowiedzią na konkretny schemat tej jednej osoby. W produkcie dla wielu osób ten parametr powinien zależeć od segmentu albo być ustawieniem.
9. **Treść oddzielona od kodu.** Plan i karty ćwiczeń to pliki JSON generowane ze źródła. Zmiana planu nie wymaga programisty, a w produkcie komercyjnym ta sama granica pozwala wymieniać plany bez wydawania nowej wersji.
10. **Prywatność przez architekturę.** Dane osobowe i zdrowotne nie trafiają do repozytorium ani na serwer, bo nie mają dokąd: aplikacja ich tam nie wysyła. To tańsze i pewniejsze niż polityka prywatności dopisana na końcu.
