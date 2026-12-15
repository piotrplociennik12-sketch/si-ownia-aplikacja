#!/usr/bin/env python3
"""Przygotowuje kroje pisma wbudowywane w strony etapu 1 (żeby działały bez sieci).

Co robi: pobiera pakiety @fontsource z rejestru npm (wersje przypięte niżej), wybiera potrzebne grubości,
przycina każdy plik do znaków używanych po polsku i zapisuje małe pliki WOFF2 w etap-1/src/kroje/.
Skrypt budujący (tools/build-etap1.mjs) wkleja je potem do stron jako @font-face.

Uruchamiaj tylko po zmianie listy krojów, grubości albo znaków:
    pip install fonttools brotli
    python3 tools/kroje.py
Wynik (pliki WOFF2 i kroje.json) jest w repozytorium, więc zwykła budowa stron nie wymaga ani sieci, ani Pythona.
Wszystkie kroje mają licencję SIL Open Font License 1.1; szczegóły w etap-1/src/kroje/LICENCJE.md.
"""
import json, pathlib, subprocess, sys, tarfile, tempfile

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "etap-1" / "src" / "kroje"

# rodzina CSS, pakiet npm, wersja, grubości
KROJE = [
    ("Barlow", "barlow", "5.3.1", [400, 600]),
    ("Barlow Condensed", "barlow-condensed", "5.3.1", [600]),
    ("IBM Plex Sans", "ibm-plex-sans", "5.3.1", [400, 600]),
    ("IBM Plex Mono", "ibm-plex-mono", "5.3.2", [600]),
    ("Big Shoulders Display", "big-shoulders-display", "5.3.1", [800]),
    ("Instrument Sans", "instrument-sans", "5.3.1", [400, 600]),
]
# Zakresy znaków podzbiorów w pakietach @fontsource (takie same jak w Google Fonts).
ZAKRES = {
    "latin": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    "latin-ext": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
}
# Znaki, które zostają: podstawowa łacina, litery z akcentami (nazwiska w źródłach), polskie znaki i typografia.
ZNAKI = (
    "".join(chr(c) for c in range(0x20, 0x7F))
    + " «»°±·×÷§"
    + "".join(chr(c) for c in range(0xC0, 0x100))
    + "ĄąĆćĘęŁłŃńŚśŹźŻż"
    + "–—‘’‚“”„•…‹›−→←↑↓≥≤≈€"
)


def pobierz(pakiet, wersja, tmp):
    nazwa = subprocess.run(["npm", "pack", f"@fontsource/{pakiet}@{wersja}", "--silent"], cwd=tmp, check=True, capture_output=True, text=True).stdout.strip().splitlines()[-1]
    cel = pathlib.Path(tmp) / pakiet
    cel.mkdir()
    with tarfile.open(pathlib.Path(tmp) / nazwa) as t:
        t.extractall(cel, filter="data")
    return cel / "package"


def przytnij(src, dst):
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["kern", "liga", "locl", "ccmp", "mark", "mkmk", "tnum", "lnum"]
    opts.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]      # zostają informacje o autorach i licencji
    opts.notdef_outline = True
    font = TTFont(src)
    s = subset.Subsetter(opts)
    s.populate(text=ZNAKI)
    s.subset(font)
    font.flavor = "woff2"
    font.save(dst)
    return sorted(font.getBestCmap().keys())


def main():
    if OUT.exists():
        for f in OUT.glob("*.woff2"):
            f.unlink()
    OUT.mkdir(parents=True, exist_ok=True)
    manifest, licencje = [], []
    with tempfile.TemporaryDirectory() as tmp:
        for rodzina, pakiet, wersja, grubosci in KROJE:
            pkg = pobierz(pakiet, wersja, tmp)
            # Informację o prawach autorskich bierzemy z samego pliku kroju (pole nr 0 tabeli nazw).
            wzor = pkg / "files" / f"{pakiet}-latin-{grubosci[0]}-normal.woff2"
            pierwsze = (TTFont(wzor)["name"].getDebugName(0) or "zob. plik LICENSE w pakiecie").strip()
            licencje.append((rodzina, pakiet, wersja, pierwsze))
            for g in grubosci:
                for pod in ("latin", "latin-ext"):
                    src = pkg / "files" / f"{pakiet}-{pod}-{g}-normal.woff2"
                    if not src.exists():
                        sys.exit(f"Brak pliku {src.name} w pakiecie @fontsource/{pakiet}@{wersja}")
                    plik = f"{pakiet}-{g}-{pod}.woff2"
                    znaki = przytnij(src, OUT / plik)
                    if not znaki:
                        (OUT / plik).unlink()
                        continue
                    manifest.append({"rodzina": rodzina, "grubosc": g, "plik": plik, "zakres": ZAKRES[pod], "znakow": len(znaki), "bajtow": (OUT / plik).stat().st_size})
    (OUT / "kroje.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    md = ["# Kroje pisma wbudowane w strony etapu 1", "",
          "Pliki WOFF2 w tym katalogu to przycięte kopie krojów z pakietów `@fontsource` (rejestr npm). Przycina je `tools/kroje.py`: zostają znaki łacińskie, polskie i podstawowa typografia.",
          "Wszystkie kroje są udostępnione na licencji [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/), która pozwala je dołączać, przycinać i rozpowszechniać razem z oprogramowaniem.", "",
          "| Krój | Pakiet | Wersja | Prawa autorskie |", "|---|---|---|---|"]
    for rodzina, pakiet, wersja, c in licencje:
        md.append(f"| {rodzina} | `@fontsource/{pakiet}` | {wersja} | {c} |")
    md += ["", "Krój systemowy (wariant 3A w design mapie) nie jest dołączany: to San Francisco, wbudowany w urządzenia Apple."]
    (OUT / "LICENCJE.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    razem = sum(m["bajtow"] for m in manifest)
    print(f"{len(manifest)} plików, razem {razem / 1024:.0f} KB (przed kodowaniem base64)")
    for m in manifest:
        print(f"  {m['plik']:44} {m['znakow']:4} znaków {m['bajtow'] / 1024:5.1f} KB")


if __name__ == "__main__":
    main()
