#!/usr/bin/env python3
"""Wyciąga karty techniczne z dokumentu planu do data/cwiczenia.json.

Użycie: python3 tools/karty-z-planu.py <plan.txt albo plan.md> <wyjście.json> [--dopisz]
Wejście to tekst planu (zwykły albo Markdown), w którym każda karta zaczyna się od nagłówka '### Txx. Nazwa'.
Z opcją --dopisz karty z dokumentu trafiają do istniejącego pliku: karta o tym samym numerze jest podmieniana,
nowa dopisywana, pozostałe zostają bez zmian (tak dochodzą karty T23–T31 z planu 5–16 do kart T01–T22).
Skrypt niczego nie dopisuje od siebie: przenosi tekst kart 1:1 do pól JSON. Linie oznaczone w dokumencie
jako [DO USTALENIA] pomija, bo otwarta sprawa nie jest treścią karty.
"""
import json, re, sys

LABELS_SINGLE = ["Ustawienie", "Dobrze, jeśli"]
LINK = re.compile(r"\[(.+?)\]\((https?://[^)]+)\)")

def yt_id(url):
    m = re.search(r"[?&]v=([\w-]{11})", url)
    return m.group(1) if m else None

def zwykly_tekst(line):
    """Zapis Markdown sprowadzony do zwykłego tekstu: bez pogrubień i znaczników kodu, lista numerowana jak punktowana."""
    line = line.replace("**", "").replace("`", "").replace("\\_", "_")
    return re.sub(r"^(\s*)\d+\.\s+", r"\1- ", line)

def parse_card(head, lines):
    m = re.match(r"###\s+(T\d\d)\.\s+(.*)", head)
    card = {"id": m.group(1), "name": m.group(2).strip(), "muscles": [], "place": "",
            "setup": "", "steps": [], "goodIf": "", "errors": [], "notes": [], "media": []}
    first = lines[0].strip()
    parts = first.split(". ", 1)
    card["muscles"] = [x.strip() for x in re.sub(r"\(.*?\)", lambda mm: mm.group(0).replace(",", ";"), parts[0]).split(",")]
    card["muscles"] = [x.replace(";", ",") for x in card["muscles"]]
    card["place"] = parts[1].strip() if len(parts) > 1 else ""
    mode = None
    for raw in lines[1:]:
        line = raw.strip()
        if not line:
            continue
        if line.startswith("- "):
            item = line[2:].strip()
            if mode == "steps":
                card["steps"].append(item)
            elif mode == "errors":
                if "→" in item:
                    e, f = item.split("→", 1)
                    card["errors"].append({"error": e.strip(), "fix": f.strip()})
                else:
                    card["errors"].append({"error": item, "fix": ""})
            continue
        mode = None
        if line.startswith("Ustawienie:"):
            card["setup"] = line.split(":", 1)[1].strip(); continue
        if re.match(r"Wykonanie( \([^)]*\))?:", line):
            rest = line.split(":", 1)[1].strip()
            if card["steps"]:
                # Drugi opis wykonania na tej samej karcie (np. wariant ćwiczenia) zostaje notatką pod własną nazwą.
                card["notes"].append({"label": line.split(":", 1)[0].strip(), "text": rest})
                continue
            mode = "steps"
            if rest:
                card["steps"].append(rest)
            continue
        if line.startswith("Dobrze, jeśli:"):
            card["goodIf"] = line.split(":", 1)[1].strip(); continue
        if line.startswith("Błąd → korekta:"):
            mode = "errors"; continue
        if "[DO USTALENIA]" in line:
            card.setdefault("_otwarte", []).append(line.split(":", 1)[0].strip())
            continue
        links = LINK.findall(line)
        label = line.split(":", 1)[0].strip() if ":" in line else ""
        if links:
            for text, url in links:
                vid = yt_id(url)
                card["media"].append({"role": label, "label": text, "url": url,
                                      "kind": "youtube" if vid else "strona", **({"videoId": vid} if vid else {})})
            continue
        if ":" in line:
            card["notes"].append({"label": label, "text": line.split(":", 1)[1].strip()})
        else:
            card["notes"].append({"label": "", "text": line})
    return card

def main(src, out, dopisz=False):
    text = [zwykly_tekst(l) for l in open(src, encoding="utf-8").read().split("\n")]
    cards, i = [], 0
    while i < len(text):
        if re.match(r"###\s+T\d\d\.", text[i]):
            j = i + 1
            while j < len(text) and not text[j].startswith("#"):
                j += 1
            # Pozioma kreska Markdown („---”) oddziela sekcje dokumentu i nie jest treścią karty.
            cards.append(parse_card(text[i], [l for l in text[i + 1:j] if l.strip() and not re.fullmatch(r"-{3,}", l.strip())]))
            i = j
        else:
            i += 1
    otwarte = {c["id"]: c.pop("_otwarte") for c in cards if "_otwarte" in c}
    nowe = cards
    if dopisz:
        stare = json.load(open(out, encoding="utf-8"))
        po_id = {c["id"]: c for c in stare}
        po_id.update({c["id"]: c for c in nowe})
        cards = [po_id[k] for k in sorted(po_id)]
    json.dump(cards, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(len(nowe), "kart z dokumentu," if dopisz else "kart", (str(len(cards)) + " w pliku") if dopisz else "")
    for c in nowe:
        print(c["id"], "|", c["name"], "| kroki:", len(c["steps"]), "| błędy:", len(c["errors"]),
              "| notatki:", [n["label"] for n in c["notes"]], "| media:", [(m["role"], m["kind"]) for m in c["media"]],
              ("| do ustalenia: " + ", ".join(otwarte[c["id"]])) if c["id"] in otwarte else "")

if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2], "--dopisz" in sys.argv[3:])
