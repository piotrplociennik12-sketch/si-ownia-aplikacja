#!/usr/bin/env python3
"""Ikona aplikacji: schody z kratek siatki regularności (trzy tygodnie, coraz więcej zaliczonych dni).

Kolory pochodzą z app/css/tokens.css (tryb ciemny): tło --bg, pusta kratka --surface2, zaliczona --fill, szczyt --text.
Uruchomienie: python3 tools/ikony.py   (wymaga biblioteki Pillow). Wynik: app/ikony/*.png.
"""
from pathlib import Path
from PIL import Image, ImageDraw

TLO, PUSTA, PELNA, SZCZYT = '#070B11', '#1B2634', '#C53D56', '#F4F2EC'
# wiersze od góry; 0 pusta, 1 zaliczona, 2 szczyt
UKLAD = [[0, 0, 2], [0, 1, 1], [1, 1, 1]]
KATALOG = Path(__file__).resolve().parent.parent / 'app' / 'ikony'


def rysuj(rozmiar, margines):
    """margines: część boku zostawiona z każdej strony (ikona maskowana potrzebuje większej)."""
    k = 4                                   # rysujemy 4 razy większy obraz i zmniejszamy, żeby krawędzie były gładkie
    n = rozmiar * k
    obraz = Image.new('RGB', (n, n), TLO)
    d = ImageDraw.Draw(obraz)
    pole = n * (1 - 2 * margines)
    odstep = pole * 0.075
    bok = (pole - 2 * odstep) / 3
    for w, wiersz in enumerate(UKLAD):
        for c, stan in enumerate(wiersz):
            x = n * margines + c * (bok + odstep)
            y = n * margines + w * (bok + odstep)
            d.rounded_rectangle([x, y, x + bok, y + bok], radius=bok * 0.24, fill=[PUSTA, PELNA, SZCZYT][stan])
    return obraz.resize((rozmiar, rozmiar), Image.LANCZOS)


def main():
    KATALOG.mkdir(parents=True, exist_ok=True)
    for nazwa, rozmiar, margines in [('ikona-180.png', 180, 0.19), ('ikona-192.png', 192, 0.19), ('ikona-512.png', 512, 0.19), ('ikona-maska-512.png', 512, 0.27)]:
        rysuj(rozmiar, margines).save(KATALOG / nazwa, optimize=True)
        print('zapisano', nazwa)


if __name__ == '__main__':
    main()
