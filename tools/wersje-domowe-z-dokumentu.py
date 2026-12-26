#!/usr/bin/env python3
"""Czyta dokument „Plan treningowy — wersje domowe sesji” (Markdown) i zapisuje wersje domowe do danych planu.

Użycie: python3 tools/wersje-domowe-z-dokumentu.py <PLAN_wersje_domowe.md> data/plan.json data/plan-dom.json data/plan-5-16.json

Co zapisuje:
- data/plan-dom.json: wersje domowe pozycji sesji A, B, L1 i L2 (dział 2 dokumentu), nazwy wariantów używanych w domu,
  kroki progresji domowej (decyzja 3), komunikaty bezpieczeństwa (dział 6) i listę ćwiczeń, w których nie ma upadku.
  Aplikacja i testy dostają ten plik jako klucz `dom` planu 1–4 (tools/build-app.mjs, test/logika/pomoc.mjs);
- w data/plan-5-16.json listy `dom` w slotach (dział 3 dokumentu) i znacznik `meta.wersjeDomowe`; reszty pliku nie dotyka.
data/plan.json jest tylko czytany. Po ponownym wygenerowaniu planu 5–16 (tools/plan-5-16-z-dokumentu.py) trzeba
uruchomić ten skrypt jeszcze raz; pilnuje tego test w test/logika/wersje-domowe.test.mjs.

Liczby (serie, powtórzenia, RIR, przerwy) są czytane z tabel dokumentu. Ręcznie wpisane jest tylko rozpisanie tekstów
na ćwiczenia i warianty sprzętowe (WIERSZE, SLOTY, NAZWY_WARIANTOW, SPRZET, WOLNE_WSTAWANIE): skrypt porównuje je
z tekstem dokumentu i zatrzymuje się, gdy dokument mówi coś innego. Serie i przerwy porównuje też z planem siłownianym,
bo dokument mówi, że są takie same. Dokument źródłowy nie jest częścią repozytorium; imię właściciela, które w nim
występuje, nie trafia do danych.
"""
import hashlib, json, re, sys

# (sesja, nr wiersza) → ćwiczenie na siłowni, wersja domowa, zamiennik domowy.
# Wersja: (karta, klucz wariantu, fragment komórki dokumentu z uwagą albo None, uwaga do pokazania albo None = ten fragment).
WIERSZE = {
    ("A", 1): ("T09", ("T25", "hantel", None, None), ("T25", "nogi-krzeslo", None, None)),
    ("A", 2): ("T01", ("T15", "podloga", None, None), ("T31", "wyciskanie", None, None)),
    ("A", 3): ("T03", ("T32", "podchwyt", None, None), ("T33", "drazek", "gdy T32 < 3 powtórzeń", "gdy T32 wychodzi na mniej niż 3 powtórzenia")),
    ("A", 4): ("T06", ("T06", "hantle", None, None), ("T06", "lezac", None, None)),
    ("A", 5): ("T07", ("T35", "hantle", None, None), ("T17", "hantel", None, None)),
    ("A", 6): ("T12", ("T20", "kettlebell", None, None), ("T28", "dom", None, None)),
    ("B", 1): ("T10", ("T10", "wieza", None, None), ("T24", "mata", None, None)),
    ("B", 2): ("T11", ("T11", "guma", None, None), ("T37", "kettlebell", None, None)),
    ("B", 3): ("T02", ("T31", "rozpietki", None, None), ("T15", "pauza-2s", None, None)),
    ("B", 4): ("T04", ("T16", "kettlebell", None, None), ("T16", "hantel", None, None)),
    ("B", 5): ("T05", ("T05", "hantle", None, None), ("T38", "guma", None, None)),
    ("B", 6): ("T08", ("T08", "hantle", None, None), ("T08", "mlotkowy", None, None)),
    ("B", 7): ("T13", ("T39", "podparcie", "Brak odpowiednika izolowanego", "prostowanie nóg nie ma w domu odpowiednika izolowanego; to najbliższy bodziec"),
               ("T28", "dom", None, None)),
    ("B", 8): ("T14", ("T40", "podloga", "tylko na gładkiej podłodze", None), ("T27", "dom", "inny wzorzec: zawias biodrowy", None)),
    ("L1", 1): ("T09", ("T25", "hantel", "lżej niż w A", None), ("T25", "nogi-krzeslo", None, None)),
    ("L1", 2): ("T19", ("T19", "mata", None, None), ("T18", "mata", None, None)),
    ("L1", 3): ("T06", ("T06", "hantle", None, None), ("T06", "lezac", None, None)),
    ("L2", 1): ("T10", ("T10", "wieza", None, None), ("T24", "mata", None, None)),
    ("L2", 2): ("T19", ("T19", "mata", None, None), ("T18", "mata", None, None)),
    ("L2", 3): ("T05", ("T05", "hantle", None, None), ("T38", "guma", None, None)),
}
# Słowo, które musi stać w komórce dokumentu przy danym wariancie. Klucze wariantów w WIERSZE są spisane ręcznie, więc bez
# tego zmiana w dokumencie przy tym samym numerze karty („podchwyt” na „nachwyt”, „z kettlebellem” na „z hantlem”)
# przeszłaby niezauważona.
SLOWA_WARIANTU = {
    "T25:hantel": "obciążeniem", "T25:nogi-krzeslo": "krześle", "T15:podloga": "podłogi", "T31:wyciskanie": "wyciskanie",
    "T32:podchwyt": "podchwyt", "T33:drazek": "negatywne", "T06:hantle": "z hantlami", "T06:lezac": "leżąc bokiem",
    "T35:hantle": "z hantlami", "T17:hantel": "z hantlem", "T20:kettlebell": "kettlebellem", "T28:dom": "bułgarski",
    "T10:wieza": "na wieży", "T24:mata": "odwrotne spięcia", "T11:guma": "gumą", "T37:kettlebell": "kettlebellem",
    "T31:rozpietki": "rozpiętki", "T15:pauza-2s": "pauzą 2 s", "T16:kettlebell": "kettlebellem", "T16:hantel": "hantlem",
    "T05:hantle": "z hantlami", "T38:guma": "gumy", "T08:hantle": "z hantlami", "T08:mlotkowy": "młotkowy",
    "T39:podparcie": "podparciem", "T40:podloga": "ślizgowe", "T27:dom": "martwy ciąg", "T19:mata": "deska bokiem",
    "T18:mata": "dead bug",
}
# Zamiennik, którego zakresu wiersz dokumentu nie podaje, a własny wiersz ma w planie 1–4 (dead bug zamiast deski na czas).
ZAKRES_Z_PLANU = {"T18"}
# Sesje planu siłownianego, z którymi skrypt porównuje serie i przerwy (kolejność wierszy = wariant codzienny).
SESJE_SILOWNI = {"A": "CODZ_A", "B": "CODZ_B", "L1": "CODZ_L1", "L2": "CODZ_L2"}

# Slot planu 5–16 → warianty domowe w kolejności preferencji: (karta, klucz wariantu, fragment dokumentu z uwagą, uwaga do pokazania).
SLOTY = {
    "KL_PRESS": [("T15", "podloga", "nogi na krześle, gdy > 20 powtórzeń", "nogi na krześle, gdy wychodzi ponad 20 powtórzeń"),
                 ("T34", "porecze", "gdy co najmniej 6 powtórzeń", "gdy wychodzi co najmniej 6 powtórzeń"), ("T31", "wyciskanie", None, None)],
    "KL_FLY": [("T31", "rozpietki", None, None), ("T15", "pauza-2s", None, None)],
    "PL_VERT": [("T32", "podchwyt", "podchwyt, potem nachwyt", None), ("T33", "drazek", None, None), ("T23", "hantel", None, None)],
    "PL_ROW": [("T16", "kettlebell", "do 18 kg", None), ("T16", "hantel", None, None)],
    "BARK_TYL": [("T05", "hantle", None, None), ("T38", "guma", None, None)],
    "BARK_BOK": [("T06", "hantle", None, None), ("T06", "lezac", None, None)],
    "BARK_PRESS": [("T30", "krzeslo", None, None), ("T41", "kettlebell", None, None)],
    "BICEPS": [("T08", "hantle", None, None), ("T08", "mlotkowy", None, None)],
    "TRICEPS": [("T35", "hantle", None, None), ("T17", "hantel", None, None),
                ("T34", "porecze", "gdy nie są już w KL_PRESS tej sesji", "gdy nie ma ich już w tej sesji jako wyciskania na klatkę"), ("T26", "podloga", None, None)],
    "BRZ_ZGIECIE": [("T25", "hantel", "do 18 kg", "kettlebell do 18 kg"), ("T25", "nogi-krzeslo", None, None)],
    "BRZ_DOL": [("T10", "wieza", None, None), ("T36", "drazek", None, None), ("T24", "mata", None, None)],
    "BRZ_STAB": [("T19", "mata", None, None), ("T11", "guma", None, None), ("T37", "kettlebell", None, None), ("T18", "mata", None, None)],
    "NOGI_PRZOD": [("T20", "kettlebell", None, None), ("T28", "dom", "z hantlami", None), ("T39", "podparcie", None, None)],
    "NOGI_TYL": [("T27", "dom", None, None), ("T42", "kettlebell", None, None), ("T40", "podloga", "gładka podłoga", "tylko na gładkiej podłodze")],
}

# Nazwy wariantów sprzętowych używanych w domu (nowe albo z nową nazwą, bo doszedł kettlebell). Opis sprzętu, nie plan.
NAZWY_WARIANTOW = {
    "T05": [("hantle", "hantle, w opadzie tułowia")],
    "T06": [("hantle", "hantle"), ("lezac", "leżąc bokiem na podłodze, jednorącz")],
    "T08": [("hantle", "hantle"), ("mlotkowy", "hantle, chwyt młotkowy")],
    "T10": [("wieza", "wieża: oparcie i podpórki")],
    "T11": [("guma", "krótka guma na słupku wieży")],
    "T16": [("kettlebell", "kettlebell, oparcie o krzesło"), ("hantel", "hantel, oparcie o krzesło")],
    "T20": [("kettlebell", "kettlebell przy klatce")],
    "T23": [("hantel", "kettlebell lub hantel, na podłodze")],
    "T25": [("hantel", "kettlebell lub hantel na klatce"), ("nogi-krzeslo", "nogi na krześle (90/90)")],
    "T27": [("dom", "kettlebell lub hantle")],
    "T28": [("dom", "tylna stopa na krześle")],
    "T32": [("podchwyt", "drążek wieży, podchwyt")],
    "T33": [("drazek", "drążek wieży, wejście ze stopnia")],
    "T34": [("porecze", "poręcze wieży")],
    "T35": [("hantle", "hantle, na podłodze")],
    "T36": [("drazek", "drążek wieży")],
    "T37": [("kettlebell", "kettlebell w jednej ręce")],
    "T38": [("guma", "krótka guma")],
    "T39": [("podparcie", "przy słupku wieży")],
    "T40": [("podloga", "gładka podłoga, ręcznik lub skarpety")],
    "T41": [("kettlebell", "kettlebell jednorącz")],
    "T42": [("kettlebell", "kettlebell")],
}
# Wariant → sprzęt, którego dotyczą komunikaty bezpieczeństwa z działu 6 (hantle na zakrętki, kettlebell, wieża, krótkie gumy).
SPRZET = {
    "T05:hantle": ["hantle"], "T06:hantle": ["hantle"], "T06:lezac": ["hantle"], "T08:hantle": ["hantle"], "T08:mlotkowy": ["hantle"],
    "T10:wieza": ["wieza"], "T11:guma": ["guma", "wieza"], "T15:podloga": [], "T15:pauza-2s": [], "T16:kettlebell": ["kettlebell"],
    "T16:hantel": ["hantle"], "T17:hantel": ["hantle"], "T18:mata": [], "T19:mata": [], "T20:kettlebell": ["kettlebell"],
    "T23:hantel": ["kettlebell", "hantle"], "T24:mata": [], "T25:hantel": ["kettlebell", "hantle"], "T25:nogi-krzeslo": ["kettlebell", "hantle"],
    "T26:podloga": [], "T27:dom": ["kettlebell", "hantle"], "T28:dom": ["hantle"], "T30:krzeslo": ["hantle"], "T31:wyciskanie": ["hantle"],
    "T31:rozpietki": ["hantle"], "T32:podchwyt": ["wieza"], "T33:drazek": ["wieza"], "T34:porecze": ["wieza"], "T35:hantle": ["hantle"],
    "T36:drazek": ["wieza"], "T37:kettlebell": ["kettlebell"], "T38:guma": ["guma"], "T39:podparcie": ["wieza"], "T40:podloga": [],
    "T41:kettlebell": ["kettlebell"], "T42:kettlebell": ["kettlebell"],
}
# Wiersze działu 6, które dotyczą sprzętu, a nie ćwiczeń wymienionych z numeru: początek etykiety → sprzęt.
SPRZET_W_DZIALE_6 = {"Hantle na zakrętki": "hantle", "Kettlebell regulowany": "kettlebell", "Wieża": "wieza", "T11, T38": "guma"}
# Ostatni wiersz działu 6 powtarza komunikat z dotychczasowych planów; aplikacja ma go już w data/plan.json.
POMIJANE_W_DZIALE_6 = "Każde ćwiczenie w leżeniu, klęku i po przysiadach"
# Nowe pozycje „w leżeniu, klęku i po przysiadach”, po których idzie przypomnienie o powolnym wstawaniu (klasyfikacja po
# opisie ustawienia w kartach; komunikat pochodzi z dotychczasowego planu). Po przysiadach nie ma z czego „najpierw
# usiąść”, więc aplikacja pokazuje tam samo „wstawaj powoli”.
WOLNE_WSTAWANIE = {"lezenie": ["T06:lezac", "T35", "T40"], "przysiady": ["T20", "T28", "T39"]}


def blad(tekst):
    sys.exit("BŁĄD: " + tekst)


def dzial(linie, numer):
    """Linie działu „## <numer>. …” (bez nagłówka), do następnego nagłówka tego samego poziomu."""
    start = next((i for i, l in enumerate(linie) if re.match(r"## %d\. " % numer, l)), None)
    if start is None:
        blad("nie ma działu %d" % numer)
    koniec = next((i for i in range(start + 1, len(linie)) if linie[i].startswith("## ")), len(linie))
    return linie[start + 1:koniec]


def tabela(linie):
    """Pierwsza tabela Markdown w podanych liniach: lista wierszy (lista komórek), bez nagłówka i linii kresek."""
    wiersze = [l for l in linie if l.startswith("|")]
    if len(wiersze) < 3:
        blad("nie ma tabeli")
    return [[k.strip() for k in w.strip().strip("|").split("|")] for w in wiersze[2:]]


def czysty(tekst):
    """Tekst komórki bez zapisu Markdown i bez imienia właściciela (repozytorium jest publiczne)."""
    t = tekst.replace("**", "").replace("`", "")
    t = re.sub(r"\s*\[opcja do decyzji[^\]]*\]", "", t).replace("Piotra", "właściciela")
    if "Piotr" in t:
        blad("w tekście zostało imię właściciela: " + t)
    return t.strip()


def zakres(tekst):
    m = re.search(r"(\d+)\s*[–-]\s*(\d+)", tekst)
    if m:
        return [int(m.group(1)), int(m.group(2))]
    m = re.search(r"(\d+)", tekst)
    if not m:
        blad("nie ma liczby w „%s”" % tekst)
    return [int(m.group(1)), int(m.group(1))]


def sekundy(tekst):
    m = re.fullmatch(r"(\d+)\s*(s|min)", tekst.strip())
    if not m:
        blad("nieznany zapis przerwy „%s”" % tekst)
    return int(m.group(1)) * (60 if m.group(2) == "min" else 1)


def czesci(tekst, ids):
    """Komórka z osobnymi wartościami na ćwiczenie („T32: …; T33: …”) → {id: tekst}; inaczej ten sam tekst dla każdego."""
    if not re.match(r"T\d\d:", tekst.strip()):
        return {i: tekst for i in ids}
    wynik = {}
    for cz in tekst.split(";"):
        m = re.match(r"\s*(T\d\d):\s*(.*)", cz)
        if not m:
            blad("nie umiem podzielić „%s”" % tekst)
        wynik[m.group(1)] = m.group(2).strip()
    if set(wynik) != set(ids):
        blad("komórka „%s” nie opisuje dokładnie ćwiczeń %s" % (tekst, ids))
    return wynik


def powtorzenia(tekst):
    """Zakres powtórzeń albo czas: {powt, czasSek, naStrone, tempo}."""
    na_strone = "na stronę" in tekst
    t = tekst.replace("na stronę", "").strip()
    m = re.fullmatch(r"(\d+)\s*[–-]\s*(\d+)\s*s", t)
    if m:                                             # „20–40 s”: utrzymanie na czas
        return {"powt": None, "czasSek": [int(m.group(1)), int(m.group(2))], "naStrone": na_strone, "tempo": None}
    m = re.fullmatch(r".*\blub\s+(\d+)\s*s", t)
    if m:                                             # „20–30 m lub 30 s”: aplikacja mierzy czas
        return {"powt": None, "czasSek": [int(m.group(1)), int(m.group(1))], "naStrone": na_strone, "tempo": None}
    m = re.fullmatch(r"(\d+\s*[–-]\s*\d+)\s*×\s*(.+)", t)
    if m:                                             # „3–5 × 5 s opuszczania”
        return {"powt": zakres(m.group(1)), "czasSek": None, "naStrone": na_strone, "tempo": m.group(2).strip()}
    if not re.fullmatch(r"\d+(\s*[–-]\s*\d+)?", t):
        blad("nieznany zapis powtórzeń „%s”" % tekst)
    return {"powt": zakres(t), "czasSek": None, "naStrone": na_strone, "tempo": None}


def zapas(tekst):
    """Kolumna RIR: {rir, rirZakres, ostatnia, bezUpadku, koniec}. `ostatnia` to RIR ostatniej serii na poziomach P1–P4."""
    # Wszystko, czego skrypt nie rozumie, zatrzymuje go: inne brzmienie dopisku („ost. 0 na P3 i P4”, „nigdy do upadku”)
    # nie może po cichu zniknąć z danych. Rozpoznane fragmenty są zdejmowane po kolei; nic nie może zostać.
    reszta = tekst
    for wzor in (r"\((?:[^()]*bez upadku[^()]*|koniec, gdy [^()]*)\)", r"ost\. \d na P\d(?:[–-]P?\d)?", r"bez upadku", r"^\s*do [^,]+",
                 r"\d/\d/\d/\d", r"\d\s*[–-]\s*\d", r"\d"):
        reszta = re.sub(wzor, "", reszta)
    if reszta.strip(" ,;.:"):
        blad("w zapisie RIR „%s” zostaje nierozpoznany fragment „%s”" % (tekst, reszta.strip(" ,;.:")))
    bez = "bez upadku" in tekst
    m = re.search(r"koniec, gdy ([^)]+)", tekst)
    koniec = ("koniec, gdy " + m.group(1).strip()) if m else None
    m = re.match(r"\s*(do [^,]+),", tekst)
    if m:                                             # „do utraty linii bioder, bez upadku”
        return {"rir": None, "rirZakres": None, "ostatnia": None, "bezUpadku": bez, "koniec": m.group(1).strip()}
    ostatnia = None
    m = re.search(r"ost\. (\d) na P(\d)(?:[–-]P?(\d))?", tekst)
    if m:
        od, do = int(m.group(2)), int(m.group(3) or m.group(2))
        ostatnia = [m.group(1) if od <= p <= do else None for p in (1, 2, 3, 4)]
    glowa = tekst.split(",")[0].split("(")[0].strip()
    if re.fullmatch(r"\d/\d/\d/\d", glowa):
        return {"rir": [int(x) for x in glowa.split("/")], "rirZakres": None, "ostatnia": ostatnia, "bezUpadku": bez, "koniec": koniec}
    if re.fullmatch(r"\d\s*[–-]\s*\d", glowa):
        return {"rir": None, "rirZakres": zakres(glowa), "ostatnia": ostatnia, "bezUpadku": bez, "koniec": koniec}
    if re.fullmatch(r"\d", glowa):
        return {"rir": [int(glowa)] * 4, "rirZakres": None, "ostatnia": ostatnia, "bezUpadku": bez, "koniec": koniec}
    if glowa == "" or glowa.startswith("bez upadku"):  # „bez upadku (koniec, gdy …)”: ćwiczenie bez RIR
        return {"rir": None, "rirZakres": None, "ostatnia": None, "bezUpadku": True, "koniec": koniec}
    blad("nieznany zapis RIR „%s”" % tekst)


def dla_cwiczenia(tekst, karta):
    """Komunikat wspólny dla kilku ćwiczeń („Krzesło do T28 oparte o ścianę. Przy T39 trzymaj słupek wieży.”) zawężony
    do jednego: zdania o innych ćwiczeniach znikają, a z pozostałych znika sam numer karty."""
    zdania = []
    for z in re.findall(r"[^.]+\.", tekst):
        z = z.strip()
        inne = [i for i in re.findall(r"T\d\d", z) if i != karta]
        if inne:
            continue
        z = re.sub(r" do %s\b" % karta, "", z)
        m = re.match(r"Przy %s (.)(.*)" % karta, z)
        if m:
            z = m.group(1).upper() + m.group(2)
        if re.search(r"T\d\d", z):
            blad("nie umiem zawęzić komunikatu „%s” do %s" % (tekst, karta))
        zdania.append(z)
    if not zdania:
        blad("komunikat „%s” nie ma zdania dla %s" % (tekst, karta))
    return " ".join(zdania)


def pierwsza_karta(tekst):
    m = re.search(r"T\d\d", tekst)
    return m.group(0) if m else None


def main(zrodlo, plik_planu, plik_dom, plik_516):
    surowy = open(zrodlo, encoding="utf-8").read()
    linie = surowy.split("\n")
    plan = json.load(open(plik_planu, encoding="utf-8"))
    p516 = json.load(open(plik_516, encoding="utf-8"))
    m = re.search(r"Stan na: ([\d.]+)", surowy)
    stan_na = m.group(1) if m else None

    # ---------- dział 2: wersje domowe sesji tygodni 1–4 ----------
    sesje, bez_upadku = {}, set()
    wiersz_planu = {p["cwiczenie"]: p for s in plan["sesje"] for p in s.get("pozycje", [])}
    for k in tabela(dzial(linie, 2)):
        if len(k) != 13:
            blad("wiersz tabeli działu 2 ma %d kolumn zamiast 13: %s" % (len(k), k[:3]))
        sesja, nr = k[0], int(k[1])
        if (sesja, nr) not in WIERSZE:
            blad("dokument ma wiersz %s%d, którego skrypt nie zna" % (sesja, nr))
        silownia, glowna, zamiennik = WIERSZE[(sesja, nr)]
        if pierwsza_karta(k[2]) != silownia:
            blad("%s%d: na siłowni jest „%s”, a skrypt oczekuje %s" % (sesja, nr, k[2], silownia))
        wzor = next(s for s in plan["sesje"] if s["id"] == SESJE_SILOWNI[sesja])["pozycje"][nr - 1]
        if wzor["cwiczenie"] != silownia:
            blad("%s%d: plan siłowniany ma tu %s, a dokument %s" % (sesja, nr, wzor["cwiczenie"], silownia))
        serie = [int(x) for x in re.match(r"(\d)/(\d)/(\d)/(\d)", k[7]).groups()]
        if serie != wzor["serie"]:
            blad("%s%d: serie %s różnią się od planu siłownianego %s" % (sesja, nr, serie, wzor["serie"]))
        przerwa = sekundy(k[10])
        if not wzor["przerwaSek"][0] <= przerwa <= wzor["przerwaSek"][1]:
            blad("%s%d: przerwa %d s poza zakresem planu siłownianego %s" % (sesja, nr, przerwa, wzor["przerwaSek"]))
        ids = [glowna[0], zamiennik[0]]
        osobno = len(set(ids)) == 2
        powt = czesci(k[8], ids) if osobno else {ids[0]: k[8]}
        rir = czesci(k[9], ids) if osobno else {ids[0]: k[9]}
        opcje = []
        for (karta, wariant, fragment, uwaga), komorka in ((glowna, k[4]), (zamiennik, k[5])):
            if pierwsza_karta(komorka) != karta:
                blad("%s%d: w komórce „%s” skrypt oczekuje %s" % (sesja, nr, komorka, karta))
            if fragment and fragment not in czysty(komorka):
                blad("%s%d: w komórce „%s” nie ma uwagi „%s”" % (sesja, nr, komorka, fragment))
            if karta + ":" + wariant not in SPRZET:
                blad("wariant %s:%s nie ma wpisu w SPRZET" % (karta, wariant))
            slowo = SLOWA_WARIANTU.get(karta + ":" + wariant)
            if not slowo:
                blad("wariant %s:%s nie ma słowa kontrolnego w SLOWA_WARIANTU" % (karta, wariant))
            if slowo not in czysty(komorka).lower():
                blad("%s%d: w komórce „%s” nie ma słowa „%s”, po którym skrypt poznaje wariant %s:%s" % (sesja, nr, komorka, slowo, karta, wariant))
            o = {"id": karta, "wariant": wariant, "uwaga": uwaga or fragment}
            # Zakres podany w dokumencie osobno dla tego ćwiczenia („T32: 3–10; T33: 3–5”) należy do ćwiczenia, a nie do
            # pozycji sesji: plan 5–16 bierze go zamiast ogólnego zakresu domowego 8–30.
            o["wlasnyZakres"] = bool(osobno and re.match(r"T\d\d:", k[8].strip()))
            o.update(powtorzenia(powt[karta]))
            o.update(zapas(rir[karta]))
            if karta in ZAKRES_Z_PLANU and karta != glowna[0]:
                w = wiersz_planu[karta]
                o.update({"powt": w.get("powt"), "czasSek": w.get("czasSek"), "naStrone": bool(w.get("naStrone")), "koniec": None})
            if o["czasSek"] or o["koniec"]:            # ćwiczenie na czas i negatywy nie mają RIR
                o.update({"rir": None, "rirZakres": None, "ostatnia": None})
            if "na stronę" in k[7]:
                o["naStrone"] = True
            if sesja in ("A", "B") and o["bezUpadku"]:
                bez_upadku.add(karta)
            opcje.append(o)
        sesje.setdefault(sesja, []).append({
            "zamiast": silownia, "partia": k[3], "sprzet": czysty(k[6]), "serie": serie, "przerwaSek": przerwa,
            "progresja": czysty(k[11]), "opcje": opcje,
        })
    if sorted((s, n) for s, lista in sesje.items() for n in range(1, len(lista) + 1)) != sorted(WIERSZE):
        blad("dokument nie ma wszystkich wierszy, które zna skrypt")
    for sesja, kod in SESJE_SILOWNI.items():
        ile = len(next(s for s in plan["sesje"] if s["id"] == kod)["pozycje"])
        if len(sesje[sesja]) != ile:
            blad("sesja %s ma w dokumencie %d pozycji, a w planie siłownianym %d" % (sesja, len(sesje[sesja]), ile))
    skrocona = next((czysty(l) for l in dzial(linie, 2) if l.startswith("Wersja skrócona wizyty L w domu")), None)
    if not skrocona:
        blad("nie ma zdania o wersji skróconej wizyty L w domu")

    # ---------- decyzja 3: kroki progresji ----------
    decyzja3 = next((l for l in dzial(linie, 1) if l.startswith("**3. Progresja w domu")), None)
    if not decyzja3:
        blad("nie ma decyzji 3")
    kroki = [czysty(x).strip() for x in re.findall(r"\(\d\) ([^;.]+)", decyzja3.split("Nowa kolejność:")[1].split("Zakres 8–30")[0])]
    if len(kroki) != 5:
        blad("decyzja 3 ma %d kroków zamiast 5" % len(kroki))

    # ---------- dział 6: komunikaty bezpieczeństwa ----------
    bezp = {"sprzet": {}, "cwiczenia": {}}
    for etykieta, tekst in tabela(dzial(linie, 6)):
        if etykieta.startswith(POMIJANE_W_DZIALE_6):
            continue
        sprzet = next((v for p, v in SPRZET_W_DZIALE_6.items() if etykieta.startswith(p)), None)
        if sprzet:
            bezp["sprzet"][sprzet] = czysty(tekst)
            continue
        ids = re.findall(r"T\d\d", etykieta)
        if not ids:
            blad("dział 6: nieznana etykieta „%s”" % etykieta)
        for i in ids:
            bezp["cwiczenia"][i] = dla_cwiczenia(czysty(tekst), i)
            if tekst.startswith("Bez upadku"):
                bez_upadku.add(i)
    if set(bezp["sprzet"]) != set(SPRZET_W_DZIALE_6.values()):
        blad("dział 6 nie ma komunikatu dla każdego sprzętu: " + str(sorted(bezp["sprzet"])))

    # ---------- dział 3: warianty domowe slotów planu 5–16 ----------
    sloty = {}
    for k in tabela(dzial(linie, 3)):
        m = re.match(r"`(\w+)`", k[0])
        if not m or m.group(1) not in SLOTY:
            blad("dział 3: nieznany slot „%s”" % k[0])
        slot, lista = m.group(1), SLOTY[m.group(1)]
        kawalki = [x.strip() for x in czysty(k[1]).split(";")]
        if len(kawalki) != len(lista):
            blad("%s: dokument ma %d wariantów, skrypt %d" % (slot, len(kawalki), len(lista)))
        wynik = []
        for (karta, wariant, fragment, uwaga), kawalek in zip(lista, kawalki):
            if pierwsza_karta(kawalek) != karta:
                blad("%s: w „%s” skrypt oczekuje %s" % (slot, kawalek, karta))
            if fragment and fragment not in kawalek:
                blad("%s: w „%s” nie ma uwagi „%s”" % (slot, kawalek, fragment))
            if karta + ":" + wariant not in SPRZET:
                blad("wariant %s:%s nie ma wpisu w SPRZET" % (karta, wariant))
            w = {"id": karta, "wariant": wariant}
            if uwaga or fragment:
                w["uwaga"] = uwaga or fragment
            wynik.append(w)
        for i in re.findall(r"T\d\d", k[2].split("bez upadku")[0]) if "bez upadku" in k[2] else []:
            bez_upadku.add(i)
        if k[2].startswith("Wszystkie bez upadku"):
            bez_upadku.update(w["id"] for w in wynik)
        sloty[slot] = wynik
    if set(sloty) != set(SLOTY) or set(sloty) != set(p516["slots"]):
        blad("sloty dokumentu, skryptu i planu 5–16 nie są te same")

    skrot = hashlib.sha256(surowy.encode("utf-8")).hexdigest()
    dom = {
        "meta": {"zrodlo": "PLAN_wersje_domowe.md", "stanNa": stan_na, "sha256": skrot,
                 "opis": "Wersje domowe sesji A, B, L1 i L2: te same sesje, kolejka, poziomy, serie i przerwy co na siłowni; "
                         "inne ćwiczenia i sprzęt, własny zakres powtórzeń i RIR. Generuje tools/wersje-domowe-z-dokumentu.py."},
        "sesje": sesje,
        "skroconaL": skrocona,
        "progresja": kroki,
        "bezUpadku": sorted(bez_upadku),
        "warianty": {k: [{"klucz": klucz, "nazwa": nazwa, "miejsce": "dom"} for klucz, nazwa in v] for k, v in NAZWY_WARIANTOW.items()},
        "sprzet": SPRZET,
        "bezpieczenstwo": bezp,
        "wolneWstawanie": WOLNE_WSTAWANIE,
    }
    for slot, lista in sloty.items():
        p516["slots"][slot]["dom"] = lista
    # Domyślny wariant domowy sesji (np. „w C inne ćwiczenie niż w A”) musi istnieć na nowej liście slotu. Gdy go na niej
    # nie ma, wpis znika i sesja bierze pierwszy wariant listy. Skrypt mówi o tym wprost, bo to zmiana ustalenia sprzed
    # dokumentu wersji domowych i trzeba ją odnotować w docs/DECYZJE.md.
    nieaktualne = []
    for sesja, slots in p516.get("domyslne", {}).items():
        for slot, miejsca in slots.items():
            klucz = miejsca.get("dom")
            if klucz and not any(w["id"] + ":" + w["wariant"] == klucz for w in p516["slots"][slot]["dom"]):
                nieaktualne.append("%s/%s: %s" % (sesja, slot, klucz))
                del miejsca["dom"]
    p516["meta"]["wersjeDomowe"] = {"zrodlo": "PLAN_wersje_domowe.md", "sha256": skrot}
    # Ten sam zapis co w tools/plan-5-16-z-dokumentu.py, żeby różnica w pliku planu 5–16 obejmowała tylko zmienione sloty.
    for plik, dane in ((plik_dom, dom), (plik_516, p516)):
        json.dump(dane, open(plik, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("wersje domowe: %s | ćwiczenia bez upadku: %s" % (", ".join("%s %d" % (s, len(l)) for s, l in sesje.items()), ", ".join(sorted(bez_upadku))))
    print("sloty planu 5–16 z wariantami domowymi: %d" % len(sloty))
    if nieaktualne:
        print("usunięte domyślne warianty domowe, których nie ma na nowych listach: " + ", ".join(nieaktualne))


if __name__ == "__main__":
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    main(*sys.argv[1:])
