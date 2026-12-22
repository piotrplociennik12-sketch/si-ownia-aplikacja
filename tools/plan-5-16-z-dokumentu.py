#!/usr/bin/env python3
"""Czyta dokument „Plan treningowy — tygodnie 5–16” (Markdown) i zapisuje dane planu do data/plan-5-16.json.

Użycie: python3 tools/plan-5-16-z-dokumentu.py <PLAN_tygodnie_5-16.md> data/plan-5-16.json

Liczby (serie, powtórzenia, RIR, przerwy, tryby, objętość) są czytane z tabel dokumentu, nie przepisywane.
Jedyna część wpisana tutaj ręcznie to rozpisanie tekstów slotów na warianty ćwiczeń (WARIANTY): skrypt porównuje
je z tekstem dokumentu i zatrzymuje się, gdy dokument mówi coś innego, żeby zmiana planu nie przeszła niezauważona.
Na koniec skrypt liczy serie tygodniowe na partię z sesji, kategorii i trybów i porównuje je z tabelami kontrolnymi
z dokumentu (sekcja 10). Dokument źródłowy nie jest częścią repozytorium.
"""
import hashlib, json, re, sys

DNI = ["pon", "wt", "sr", "czw", "pt", "sob", "nd"]

# Slot → (tekst z dokumentu dla siłowni, tekst dla domu, warianty na siłownię, warianty do domu).
# Wariant: (karta, klucz wariantu sprzętowego, uwaga albo None). Kolejność = kolejność preferencji z dokumentu.
WARIANTY = {
    "KL_PRESS": ("T01; T29; T01 wariant: maszyna na talerze ze skosem", "T15 (podłoga, potem nogi na podwyższeniu); T31",
                 [("T01", "maszyna", None), ("T29", "lawka-skos", None), ("T01", "talerze-skos", None)],
                 [("T15", "podloga", "potem nogi na podwyższeniu"), ("T31", "wyciskanie", None)]),
    "KL_FLY": ("T02; T02 wariant: brama", "T31 wariant: rozpiętki na podłodze; T15 z pauzą 2 s na dole",
               [("T02", "maszyna", None), ("T02", "brama", None)],
               [("T31", "rozpietki", None), ("T15", "pauza-2s", None)]),
    "PL_VERT": ("T03; T03 wariant: maszyna do przyciągania z góry", "T23; T16 (łokieć do biodra)",
                [("T03", "wyciag", None), ("T03", "talerze", None)],
                [("T23", "hantel", None), ("T16", "hantel", "łokieć do biodra")]),
    "PL_ROW": ("T04; T16 z oparciem o ławkę", "T16",
               [("T04", "maszyna", None), ("T04", "wyciag-dolny", None), ("T16", "oparcie-lawka", None)],
               [("T16", "hantel", None)]),
    "BARK_TYL": ("T05; T21", "T05 wersja domowa (lekki hantel)",
                 [("T05", "maszyna", None), ("T21", "lina", None)],
                 [("T05", "hantel-dom", None)]),
    "BARK_BOK": ("T06 maszyna; T06 wyciąg jednorącz; T06 hantle", "T06 hantel jednorącz",
                 [("T06", "maszyna", None), ("T06", "wyciag", None), ("T06", "hantle", None)],
                 [("T06", "hantel-jednoracz", None)]),
    "BARK_PRESS": ("T30; maszyna do wyciskania nad głowę [DO USTALENIA po zadaniu zero]", "T30 na krześle z oparciem",
                   [("T30", "lawka-pion", None)],
                   [("T30", "krzeslo", None)]),
    "BICEPS": ("T08 maszyna; T08 modlitewnik; T08 hantle", "T08 hantel jednorącz",
               [("T08", "maszyna", None), ("T08", "modlitewnik", None), ("T08", "hantle", None)],
               [("T08", "hantel-jednoracz", None)]),
    "TRICEPS": ("T07; T22", "T17; T26",
                [("T07", "wyciag", None), ("T22", "asysta", None)],
                [("T17", "hantel", None), ("T26", "podloga", None)]),
    "BRZ_ZGIECIE": ("T09 maszyna; T09 wariant: wyciąg klęcząc", "T25",
                    [("T09", "maszyna", None), ("T09", "wyciag-kleczac", None)],
                    [("T25", "hantel", None)]),
    "BRZ_DOL": ("T10", "T24", [("T10", "podpor", None)], [("T24", "mata", None)]),
    "BRZ_STAB": ("T11; T19", "T19; T18",
                 [("T11", "wyciag", None), ("T19", "mata", None)],
                 [("T19", "mata", None), ("T18", "mata", None)]),
    "NOGI_PRZOD": ("T12; T28", "T20; T28",
                   [("T12", "suwnica", None), ("T28", "silownia", None)],
                   [("T20", "hantel", None), ("T28", "dom", None)]),
    "NOGI_TYL": ("T14; T27", "T27",
                 [("T14", "maszyna", None), ("T27", "silownia", None)],
                 [("T27", "dom", None)]),
}
# Otwarte sprawy z listy wariantów: nie są wariantem do wyboru, dopóki właściciel ich nie ustali.
DO_USTALENIA = {"BARK_PRESS": ["maszyna do wyciskania nad głowę (po zadaniu zero)"]}

# Warianty sprzętowe, których nie ma w planie 1–4 (data/plan.json, klucz „warianty”): klucz, nazwa, miejsce.
NOWE_WARIANTY = {
    "T15": [("pauza-2s", "z pauzą 2 s na dole", "dom")],
    "T16": [("oparcie-lawka", "z oparciem o ławkę", "silownia")],
    "T23": [("hantel", "hantel ciężki, na podłodze", "dom")],
    "T24": [("mata", "na podłodze", "dom")],
    "T25": [("hantel", "hantel na klatce, na podłodze", "dom")],
    "T26": [("podloga", "na podłodze", "dom")],
    "T27": [("silownia", "hantle na siłowni", "silownia"), ("dom", "hantle w domu", "dom")],
    "T28": [("silownia", "tylna stopa na ławce", "silownia"), ("dom", "tylna stopa na krześle", "dom")],
    "T29": [("lawka-skos", "ławka skośna ok. 30°", "silownia")],
    "T30": [("lawka-pion", "ławka z oparciem", "silownia"), ("krzeslo", "krzesło z oparciem", "dom")],
    "T31": [("wyciskanie", "wyciskanie na podłodze", "dom"), ("rozpietki", "rozpiętki na podłodze", "dom")],
}

# Wariant domyślny tam, gdzie uwaga w tabeli sesji każe wziąć inny niż pierwszy z listy slotu:
# (sesja, slot) → (oczekiwana uwaga z dokumentu, wariant na siłowni, wariant w domu albo None).
DOMYSLNE = {
    ("A", "KL_PRESS"): ("domyślnie T01", "T01:maszyna", None),
    ("C", "BRZ_ZGIECIE"): ("inny wariant niż w A (np. wyciąg)", "T09:wyciag-kleczac", None),
    ("C", "KL_PRESS"): ("domyślnie T29 lub skos; inny wariant niż w A", "T29:lawka-skos", "T31:wyciskanie"),
    ("C", "PL_VERT"): ("inny chwyt lub maszyna niż w A", "T03:talerze", "T16:hantel"),
}


def blad(tekst):
    sys.exit("Dokument planu nie pasuje do oczekiwań: " + tekst)


def sekcja(linie, wzor, poziom):
    """Linie od nagłówka pasującego do wzorca do następnego nagłówka tego samego albo wyższego poziomu."""
    start = None
    for i, l in enumerate(linie):
        m = re.match(r"^(#+)\s+(.*)$", l)
        if not m:
            continue
        if start is None:
            if len(m.group(1)) == poziom and re.search(wzor, m.group(2)):
                start = i + 1
        elif len(m.group(1)) <= poziom:
            return linie[start:i]
    if start is None:
        blad("brak sekcji „" + wzor + "”")
    return linie[start:]


def tabele(linie):
    """Wszystkie tabele z bloku: lista tabel, tabela to lista wierszy, wiersz to lista komórek (bez wiersza kresek)."""
    wynik, biezaca = [], None
    for l in linie:
        if l.strip().startswith("|"):
            komorki = [k.strip() for k in l.strip().strip("|").split("|")]
            if all(re.fullmatch(r":?-+:?", k) for k in komorki):
                continue
            if biezaca is None:
                biezaca = []
                wynik.append(biezaca)
            biezaca.append(komorki)
        else:
            biezaca = None
    return wynik


def zakres(tekst):
    """„8–12” → [8, 12]; „10” → [10, 10]."""
    liczby = [int(x) for x in re.findall(r"\d+", tekst)]
    if not liczby:
        blad("brak liczby w „" + tekst + "”")
    return [liczby[0], liczby[-1]]


def przerwa(tekst):
    """„2 min” → [120, 120]; „60–90 s” → [60, 90]."""
    z = zakres(tekst)
    return [z[0] * 60, z[1] * 60] if "min" in tekst else z


def kod(tekst):
    m = re.search(r"`([^`]+)`", tekst)
    if not m:
        blad("brak kodu w „" + tekst + "”")
    return m.group(1)


def main(zrodlo, cel):
    surowe = open(zrodlo, encoding="utf-8").read()
    linie = surowe.split("\n")
    dane = {}

    tytul = re.match(r"^#\s+(.*)$", linie[0])
    stan = re.search(r"Stan na: ([\d.]+)\. Status: \*\*(.+?)\*\*", surowe)
    if not tytul or not stan:
        blad("brak tytułu albo linii „Stan na”")
    dane["meta"] = {"tytul": tytul.group(1).strip(), "stanNa": stan.group(1), "status": stan.group(2),
                    "zrodlo": "PLAN_tygodnie_5-16.md", "sha256": hashlib.sha256(surowe.encode("utf-8")).hexdigest()}

    # --- bloki
    dane["blocks"] = []
    for w in tabele(sekcja(linie, r"^3\. Bloki", 2))[0][1:]:
        m = re.match(r"Blok (\d)", w[0])
        if not m:
            continue
        dane["blocks"].append({"nr": int(m.group(1)), "tygodnie": zakres(w[1]), "deload": zakres(w[3])[0], "zmiana": w[4]})
    if [b["tygodnie"] for b in dane["blocks"]] != [[5, 8], [9, 12], [13, 16]]:
        blad("bloki nie są tygodniami 5–8, 9–12, 13–16")

    # --- sloty
    dane["slots"] = {}
    for w in tabele(sekcja(linie, r"^4\. Biblioteka slotów", 2))[0][1:]:
        sid = kod(w[0])
        if sid not in WARIANTY:
            blad("nowy slot " + sid + ": dopisz jego warianty w WARIANTY")
        tekst_s, tekst_d, sil, dom = WARIANTY[sid]
        if w[2] != tekst_s or w[3] != tekst_d:
            blad("slot " + sid + " ma w dokumencie inne warianty: „" + w[2] + "” / „" + w[3] + "”")
        war = lambda lista: [dict({"id": a, "wariant": b}, **({"uwaga": c} if c else {})) for a, b, c in lista]
        dane["slots"][sid] = {"nazwa": re.sub(r"`[^`]+`\s*", "", w[0]).strip(), "partia": w[1], "silownia": war(sil), "dom": war(dom),
                              "tekst": {"silownia": w[2], "dom": w[3]}}
        if sid in DO_USTALENIA:
            dane["slots"][sid]["doUstalenia"] = DO_USTALENIA[sid]
    if set(dane["slots"]) != set(WARIANTY):
        blad("w dokumencie brakuje slotów: " + ", ".join(sorted(set(WARIANTY) - set(dane["slots"]))))

    # --- tryby
    dane["modes"] = {}
    for w in tabele(sekcja(linie, r"^6\. Tryby", 2))[0][1:]:
        dane["modes"][kod(w[0])] = {"nazwa": re.sub(r"\s*\(`[^`]+`\)", "", w[0]).strip(),
                                    "dni": {d: (None if w[1 + i] == "—" else w[1 + i]) for i, d in enumerate(DNI)}}

    # --- kategorie w blokach
    dane["categories"] = {}
    blok8 = sekcja(linie, r"^8\. Parametry kategorii", 2)
    for b in (1, 2, 3):
        kat = {}
        for w in tabele(sekcja(blok8, r"^Blok %d " % b, 3))[0][1:]:
            k = {"opis": w[1], "serie": [int(x) for x in w[2].split("/")], "przerwaSek": przerwa(w[5])}
            rir = [x.strip() for x in w[4].split(" / ")]
            if len(k["serie"]) != 4 or len(rir) != 4:
                blad("kategoria " + w[0] + " w bloku %d nie ma czterech wartości" % b)
            if all(x == "—" for x in rir):
                k["rir"], k["rirTxt"] = None, None
            else:
                liczby, teksty, ostatnia = [], [], [None] * 4
                for i, x in enumerate(rir):
                    if "ostatniej serii" in x:
                        # „0–1 w ostatniej serii”: wcześniejsze serie zostają przy RIR z poprzedniego tygodnia bloku.
                        ostatnia[i] = x.split(" w ")[0].strip()
                        liczby.append(liczby[-1])
                    else:
                        liczby.append(int(x))
                    teksty.append(str(liczby[-1]))
                k["rir"], k["rirTxt"] = liczby, teksty
                if any(ostatnia):
                    k["ostatniaSeria"] = ostatnia
            if ":" in w[3]:
                # Stabilizacja: zakres zależy od ćwiczenia, np. „T11: 10 na stronę / T19: 20–45 s”.
                k["wg"] = {}
                for czesc in w[3].split(" / "):
                    tid, opis = [x.strip() for x in czesc.split(":", 1)]
                    k["wg"][tid] = {"czasSek": zakres(opis)} if re.search(r"\ds$|\d s$", opis) else {"powt": zakres(opis), "naStrone": "na stronę" in opis}
            else:
                k["powt"] = zakres(w[3])
            kat[kod(w[0])] = k
        dane["categories"][str(b)] = kat

    # --- sesje
    dane["sessions"], dane["domyslne"] = {}, {}
    blok7 = sekcja(linie, r"^7\. Sesje", 2)
    naglowki = [(i, l) for i, l in enumerate(blok7) if re.match(r"^\*\*(Sesja|Wizyta) ", l)]
    for n, (i, l) in enumerate(naglowki):
        m = re.match(r"^\*\*(Sesja|Wizyta) (\w+)(?: \(([^)]*)\))? – (.+?)\*\* — czas: (.+)$", l)
        if not m:
            blad("nagłówek sesji: " + l)
        sid, czas = m.group(2), m.group(5)
        koniec = naglowki[n + 1][0] if n + 1 < len(naglowki) else len(blok7)
        wiersze = tabele(blok7[i:koniec])[0][1:]
        czasy = re.findall(r"(\d+–\d+) min(?: \((siłownia|dom)\))?", czas)
        czas_min = {("silownia" if g != "dom" else "dom"): zakres(z) for z, g in czasy}
        czas_min.setdefault("dom", czas_min["silownia"])
        rodzaj = "rdzen" if sid in ("A", "B", "C") else "dodatek" if sid == "D" else "lekka"
        s = {"nazwa": m.group(1) + " " + sid, "akcent": m.group(4), "rodzaj": rodzaj, "czasMin": czas_min, "pozycje": []}
        for w in wiersze:
            if w[1].startswith("M0"):
                minuty = re.search(r"(\d+–\d+) min, (\d+–\d+) km/h", w[3])
                s["rozgrzewka"] = {"minuty": zakres(minuty.group(1)), "predkoscKmh": zakres(minuty.group(2)), "tekst": {"silownia": w[3], "dom": w[4]}}
                continue
            slot, kat = kod(w[1]), kod(w[2])
            if w[3] != dane["slots"][slot]["tekst"]["silownia"] or w[4] != dane["slots"][slot]["tekst"]["dom"]:
                blad("sesja " + sid + ", slot " + slot + ": warianty inne niż w bibliotece slotów")
            for b in ("1", "2", "3"):
                if przerwa(w[5]) != dane["categories"][b][kat]["przerwaSek"]:
                    blad("sesja " + sid + ", slot " + slot + ": przerwa inna niż w kategorii " + kat)
            uwaga = w[6] if len(w) > 6 else ""
            s["pozycje"].append({"slot": slot, "kategoria": kat, "uwaga": uwaga})
            klucz = (sid, slot)
            if klucz in DOMYSLNE:
                oczekiwana, sil, dom = DOMYSLNE[klucz]
                if uwaga != oczekiwana:
                    blad("sesja " + sid + ", slot " + slot + ": uwaga „" + uwaga + "” zamiast „" + oczekiwana + "”")
                dane["domyslne"].setdefault(sid, {})[slot] = dict({"silownia": sil}, **({"dom": dom} if dom else {}))
            elif uwaga and not uwaga.startswith("superseria") and "lżejszy" not in uwaga:
                blad("sesja " + sid + ", slot " + slot + ": nowa uwaga „" + uwaga + "”, zdecyduj o wariancie domyślnym")
        dane["sessions"][sid] = s

    superseria = re.search(r"^Superseria w sesji (\w): (.+)$", surowe, re.M)
    if not superseria or "seria bicepsa, 30–60 s przerwy, seria tricepsa, 90 s przerwy" not in superseria.group(2):
        blad("opis superserii się zmienił")
    # Przerwa po pierwszym ćwiczeniu pary to górna granica z dokumentu (30–60 s), po drugim 90 s.
    dane["superseria"] = {"sesja": superseria.group(1), "sloty": ["BICEPS", "TRICEPS"], "przerwySek": [60, 90], "tekst": superseria.group(0)}

    # --- reguły (tekstem, do pokazania); znaczniki kodu z dokumentu nie są częścią tekstu
    bez_kodu = lambda tekst: tekst.replace("`", "")
    dane["rules"] = [{"regula": w[0], "opis": bez_kodu(w[1])} for w in tabele(sekcja(linie, r"^11\. Reguły", 2))[0][1:]]
    # --- równoważność dom ↔ siłownia: sześć numerowanych reguł z sekcji 5
    dane["equivalence"] = []
    for l in sekcja(linie, r"^5\. Równoważność", 2):
        # Reguła 2 nie ma myślnika po pogrubieniu („**…** co w wersji siłownianej”), pozostałe mają.
        m = re.match(r"^(\d)\. \*\*(.+?)\*\*(?: —)? (.+)$", l.strip())
        if m:
            dane["equivalence"].append({"nr": int(m.group(1)), "regula": m.group(2), "opis": bez_kodu(m.group(3)).rstrip(".")})
    if [r["nr"] for r in dane["equivalence"]] != [1, 2, 3, 4, 5, 6]:
        blad("sekcja 5 nie ma sześciu reguł równoważności")

    # --- objętość tygodniowa: tabele kontrolne
    dane["weeklyVolume"] = {}
    blok10 = sekcja(linie, r"^10\. Objętość", 2)
    for nazwa, tryb in (("Tryb 3×", "3x"), ("Tryb 4×", "4x"), ("Tryb codzienny", "codzienny")):
        t = tabele(sekcja(blok10, "^" + nazwa + "$", 3))[0]
        if [int(re.search(r"\d+", x).group(0)) for x in t[0][1:]] != list(range(5, 17)):
            blad("tabela objętości " + nazwa + " nie obejmuje tygodni 5–16")
        dane["weeklyVolume"][tryb] = {w[0]: [int(x) for x in w[1:]] for w in t[1:]}

    dane["warianty"] = {tid: [{"klucz": k, "nazwa": n, "miejsce": m} for k, n, m in lista] for tid, lista in NOWE_WARIANTY.items()}

    # --- kontrola z dokumentu: suma serii na partię w każdym trybie i tygodniu
    for tryb, m in dane["modes"].items():
        for tydz in range(5, 17):
            blok, tb, suma = str((tydz - 5) // 4 + 1), (tydz - 5) % 4, {}
            for sid in m["dni"].values():
                if not sid:
                    continue
                for p in dane["sessions"][sid]["pozycje"]:
                    partia = dane["slots"][p["slot"]]["partia"]
                    suma[partia] = suma.get(partia, 0) + dane["categories"][blok][p["kategoria"]]["serie"][tb]
            for partia, wiersz in dane["weeklyVolume"][tryb].items():
                if suma.get(partia, 0) != wiersz[tydz - 5]:
                    blad("objętość: tryb %s, tydzień %d, %s: z sesji wychodzi %d, tabela mówi %d" % (tryb, tydz, partia, suma.get(partia, 0), wiersz[tydz - 5]))

    for s in dane["slots"].values():
        del s["tekst"]
    json.dump(dane, open(cel, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("Plan 5–16: %d slotów, %d sesji, %d tryby, objętość zgodna z tabelami dokumentu (3 tryby × 12 tygodni)." % (len(dane["slots"]), len(dane["sessions"]), len(dane["modes"])))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
