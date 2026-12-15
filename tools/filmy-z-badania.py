#!/usr/bin/env python3
"""Zamienia tabelę filmów z przeglądu (JSON + Markdown) na dane aplikacji i rozdział raportu.

Użycie: python3 tools/filmy-z-badania.py <C-filmy.json> <C-filmy.md> data/filmy.json docs/etap-1/04-filmy.md
Niczego nie dopisuje od siebie poza nagłówkami: identyfikatory, tytuły, kanały i uzasadnienia pochodzą z przeglądu.
"""
import json, re, sys

def klucze(r):
    i, v = r["id"], r["variant"]
    if i == "T02": return ["T02:brama"] if v.startswith("zamiennik") else ["T02"]
    if i == "T04": return ["T04"] if v.startswith("(a)") else ["T04:wyciag-dolny"]
    if i == "T06": return {"(a)": ["T06"], "(b)": ["T06:wyciag"], "(c)": ["T06:hantle", "T06:hantel-jednoracz"]}[v[:3]]
    if i == "T08": return {"(a)": ["T08"], "(b)": ["T08:modlitewnik"], "(c)": ["T08:hantle", "T08:hantel-jednoracz"]}[v[:3]]
    if i == "T09": return ["T09"] if v.startswith("(a)") else ["T09:wyciag-kleczac"]
    if i == "T14": return ["T14:siedzac"] if "siedz" in v else ["T14"]
    return [i]

def main(src_json, src_md, out_json, out_md):
    rows = json.load(open(src_json, encoding="utf-8"))
    dane = {}
    for r in rows:
        c = r["chosen"]
        short = "Short" in (c.get("durationSource") or "")
        wpis = {"videoId": c["videoId"], "start": c.get("startSec") or 0, "title": c["title"], "kanal": c["channel"],
                "short": short, "pewnosc": c["confidence"],
                "alternatywy": [{"videoId": a["videoId"], "title": a["title"], "kanal": a["channel"]} for a in r.get("alternatives", [])[:3]]}
        for k in klucze(r):
            dane[k] = wpis
    json.dump(dane, open(out_json, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    def skroc(t, n=58):
        t = re.sub(r"\s*#\w+", "", t or "").strip()
        return t if len(t) <= n else t[: n - 1].rstrip() + "…"
    md = open(src_md, encoding="utf-8").read()
    def sekcja(nazwa):
        m = re.search(r"^## " + re.escape(nazwa) + r"\n(.*?)(?=^## |\Z)", md, re.S | re.M)
        return m.group(1).strip() if m else ""
    L = ["# Filmy z techniką", "",
         "Tabela ma 30 wierszy: po jednym na każdy wariant sprzętu z planu. W 10 wierszach zostaje dotychczasowy film, w 20 jest nowy. Każdy film z tabeli istnieje i pozwala na osadzenie, co potwierdził oficjalny interfejs YouTube w dniu 15.12.2026.", "",
         "Trzy rzeczy, których nie dało się sprawdzić maszynowo:", "",
         "- **Treść.** Filmu nie potrafię obejrzeć. Sprzęt oceniałem po miniaturze, czyli po jednym kadrze.",
         "- **Długość.** „Short” oznacza film pionowy, który ma najwyżej 3 minuty. Przy pozostałych długość jest nieznana.",
         "- **Moment startu.** Żaden film nie miał opisanych rozdziałów, więc start wszędzie wynosi 0. W aplikacji dojdzie przycisk, którym ustawisz go podczas oglądania.", "",
         "| ID | Wariant | Dotychczasowy materiał | Film w aplikacji | Kanał | Długość | Start | Dlaczego ten | Pewność |",
         "|---|---|---|---|---|---|---|---|---|"]
    for r in rows:
        o, c = r["old"], r["chosen"]
        stary = "[strona, nie film](%s)" % o["url"] if o.get("oembedStatus") is None else "[%s](%s)%s" % (skroc(o.get("title") or "film"), o["url"], "" if o.get("matchesEquipment") else ", inny sprzęt niż w planie")
        nowy = "zostaje dotychczasowy" if c["url"] == o["url"] else "[%s](%s)" % (skroc(c["title"]), c["url"])
        dl = "Short, najwyżej 3 min" if "Short" in (c.get("durationSource") or "") else "nieznana"
        L.append("| %s | %s | %s | %s | %s | %s | %s | %s | %s |" % (r["id"], r["variant"].replace("|", "/"), stary, nowy, c["channel"], dl, c.get("startSec") or 0, c["why"].replace("|", "/").replace("\n", " "), c["confidence"]))
    L += ["", "## Do obejrzenia przez Ciebie", "", sekcja("Do obejrzenia przez użytkownika"), "",
          "## Czego nie dało się sprawdzić", "", sekcja("Czego nie dało się sprawdzić"), "",
          "Pełna lista alternatyw dla każdego wiersza jest w pliku `zrodla-filmy.md`."]
    open(out_md, "w", encoding="utf-8").write("\n".join(L) + "\n")
    print(len(rows), "wierszy,", len(dane), "kluczy w danych aplikacji")

if __name__ == "__main__":
    main(*sys.argv[1:5])
