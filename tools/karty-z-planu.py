#!/usr/bin/env python3
"""Wyciąga karty techniczne T01–T22 z tekstowej wersji dokumentu planu do data/cwiczenia.json.

Użycie: python3 tools/karty-z-planu.py <plan.txt> <wyjście.json>
Wejście to tekst planu, w którym każda karta zaczyna się od nagłówka '### Txx. Nazwa'.
Skrypt niczego nie dopisuje od siebie: przenosi tekst kart 1:1 do pól JSON.
"""
import json, re, sys

LABELS_SINGLE = ["Ustawienie", "Dobrze, jeśli"]
LINK = re.compile(r"\[(.+?)\]\((https?://[^)]+)\)")

def yt_id(url):
    m = re.search(r"[?&]v=([\w-]{11})", url)
    return m.group(1) if m else None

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
        if line.startswith("Wykonanie:"):
            rest = line.split(":", 1)[1].strip()
            mode = "steps"
            if rest:
                card["steps"].append(rest)
            continue
        if line.startswith("Dobrze, jeśli:"):
            card["goodIf"] = line.split(":", 1)[1].strip(); continue
        if line.startswith("Błąd → korekta:"):
            mode = "errors"; continue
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

def main(src, out):
    text = open(src, encoding="utf-8").read().split("\n")
    cards, i = [], 0
    while i < len(text):
        if re.match(r"###\s+T\d\d\.", text[i]):
            j = i + 1
            while j < len(text) and not text[j].startswith("#"):
                j += 1
            cards.append(parse_card(text[i], [l for l in text[i + 1:j] if l.strip()]))
            i = j
        else:
            i += 1
    json.dump(cards, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(len(cards), "kart")
    for c in cards:
        print(c["id"], "|", c["name"], "| kroki:", len(c["steps"]), "| błędy:", len(c["errors"]),
              "| notatki:", [n["label"] for n in c["notes"]], "| media:", [(m["role"], m["kind"]) for m in c["media"]])

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
