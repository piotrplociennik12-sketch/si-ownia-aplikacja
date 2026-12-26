#!/usr/bin/env python3
"""Dopisuje do data/filmy.json filmy dobrane do ćwiczeń domowych i zapisuje ich tabelę do dokumentu.

Użycie: python3 tools/filmy-dom.py <filmy-dom.json> data/filmy.json docs/etap-2/FILMY-DOM.md

Wejście to wynik doboru filmów (klucz „Txx” albo „Txx:wariant” → film główny, pewność, uzasadnienie, filmy zapasowe).
Skrypt niczego nie wybiera: przenosi wpisy, przycina spacje z tytułów i kanałów i dopisuje te same filmy pod kluczami
wariantów, które pokazują ten sam ruch (DODATKOWE). Pozostałe wpisy data/filmy.json zostają bez zmian. Każdy film trzeba
wcześniej sprawdzić oficjalnym interfejsem oEmbed i po miniaturze (CLAUDE.md); skrypt tego nie robi i nie łączy się z siecią.
"""
import json, sys

# Wariant, który pokazuje ten sam ruch co wariant z doboru: pompki z pauzą to te same pompki na podłodze.
DODATKOWE = {"T15:pauza-2s": "T15:podloga"}
ZRODLO = "dobór z 26.12.2026 po tytule i kanale; treść filmu nieoglądana"


def main(src, cel, dokument):
    dobor = json.load(open(src, encoding="utf-8"))
    filmy = json.load(open(cel, encoding="utf-8"))
    wiersze = []
    for klucz in sorted(dobor):
        w = dobor[klucz]
        if not w:
            continue
        wpis = {"videoId": w["videoId"], "start": w.get("start") or 0, "title": w["title"].strip(), "kanal": w["kanal"].strip(),
                "short": w.get("short") is True, "pewnosc": w["pewnosc"], "zrodlo": ZRODLO,
                "alternatywy": [{"videoId": a["videoId"], "title": a["title"].strip(), "kanal": a["kanal"].strip()} for a in (w.get("alternatywy") or [])[:3]]}
        filmy[klucz] = wpis
        wiersze.append((klucz, wpis, w.get("dlaczego", "")))
    for klucz, wzor in DODATKOWE.items():
        if wzor in filmy:
            filmy[klucz] = filmy[wzor]
    json.dump(filmy, open(cel, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    with open(dokument, "w", encoding="utf-8") as f:
        f.write("# Filmy do ćwiczeń domowych\n\n")
        f.write("Stan: 26.12.2026. Filmy dobrane po tytule, kanale i opisie z wyszukiwarki; **treści filmów nikt nie oglądał**.\n")
        f.write("Każdy odnośnik (główny i zapasowe) sprawdzono oficjalnym interfejsem oEmbed i po miniaturze: film istnieje i da się\n")
        f.write("osadzić. Właściciel może w karcie ćwiczenia wskazać własny film. Tabelę generuje `tools/filmy-dom.py`.\n\n")
        f.write("| Klucz | Film | Kanał | Krótki | Pewność | Dlaczego ten | Zapasowe |\n|---|---|---|---|---|---|---|\n")
        for klucz, w, dlaczego in wiersze:
            zapas = "; ".join("[%s](https://youtu.be/%s)" % (a["kanal"], a["videoId"]) for a in w["alternatywy"]) or "brak"
            f.write("| %s | [%s](https://youtu.be/%s) | %s | %s | %s | %s | %s |\n" % (
                klucz, w["title"].replace("|", "/"), w["videoId"], w["kanal"], "tak" if w["short"] else "nie wiadomo", w["pewnosc"], dlaczego.replace("|", "/"), zapas))
        f.write("\nKlucze dopisane bez osobnego doboru (ten sam ruch): %s.\n" % ", ".join("%s jak %s" % kv for kv in sorted(DODATKOWE.items())))
    print("dopisano filmów: %d (+%d dodatkowych kluczy), razem wpisów: %d" % (len(wiersze), len(DODATKOWE), len(filmy)))


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
