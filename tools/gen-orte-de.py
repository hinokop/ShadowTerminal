#!/usr/bin/env python3
"""Erzeugt orte-de.js (Ortsverzeichnis Deutschland) aus zwei Auszügen von GeoNames (CC BY 4.0):

  DE.txt       Postleitzahlendatei (https://download.geonames.org/export/zip/, Datei DE.zip): deutsche Namen, Land, Kreis, Koordinaten
  staedte.json [[Name, Landesnummer, Einwohner, Art, Breite, Länge], ...]: Orte ab 1000 Einwohnern (npm-Paket all-the-cities 3.1.0, Feld country = DE)

Aufruf: python3 tools/gen-orte-de.py DE.txt staedte.json JJJJ-MM-TT > orte-de.js
Die Ortsmitte kommt aus der Städteliste, sonst ist sie das Mittel der Postleitzahlpunkte des Orts. Nichts wird geraten: Ohne Koordinaten kein Ort."""
import collections
import json
import math
import re
import sys
import unicodedata

LAND = dict(zip("01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16".split(), "BW BY HB HH HE NI NW RP SL SH BB MV SN ST TH BE".split()))
DEUTSCH = {"Munich": "München", "Cologne": "Köln", "Nuremberg": "Nürnberg", "Hanover": "Hannover", "Brunswick": "Braunschweig"}


def norm(t):
    t = unicodedata.normalize("NFD", t.lower().replace("ß", "ss"))
    t = re.sub(r"[̀-ͯ]", "", t)
    return re.sub(r"[^a-z0-9]+", " ", re.sub(r"\bst\.? ", "sankt ", t)).strip()


def km(a, b):
    return math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * math.cos(math.radians(a[0])))


ZUSATZ = re.compile(r"^(Landkreis|Kreisfreie Stadt|Stadtkreis|Landeshauptstadt) |, (kreisfreie Stadt|Freie und Hansestadt|Landeshauptstadt|Hansestadt|Universitätsstadt|Wissenschaftsstadt|documenta-Stadt|Stadt)$")


def kreisname(roh):
    """Name ohne Zusatz; "*" nur, wenn die Quelle den Kreis ausdrücklich als Stadt führt ("Landkreis Gotha" ist nicht die Stadt Gotha)."""
    m = ZUSATZ.search(roh)
    return ZUSATZ.sub("", roh) + ("*" if m and m.group(0).strip() != "Landkreis" else "")


def main(plz, staedte, stand):
    orte = collections.defaultdict(list)
    for zeile in open(plz, encoding="utf-8"):
        f = zeile.rstrip("\n").split("\t")
        if f[4] not in LAND.values():   # Jungholz: deutsche Postleitzahl, Gebiet Österreichs
            continue
        orte[(f[2].strip(), f[4], kreisname(f[7]))].append((float(f[9]), float(f[10])))
    stadt = collections.defaultdict(list)
    for name, nr, ew, art, lat, lon in json.load(open(staedte, encoding="utf-8")):
        name = DEUTSCH.get(name, name)
        stadt[(norm(name), LAND[nr])].append([ew, lat, lon, name, False, art])
    aus = []
    for (name, land, kreis), punkte in orte.items():
        mitte = (sum(p[0] for p in punkte) / len(punkte), sum(p[1] for p in punkte) / len(punkte))
        ew = 0
        nah = [s for s in stadt.get((norm(name), land), []) if km(mitte, s[1:3]) < 15]
        if nah:
            s = max(nah)
            s[4] = True
            ew, mitte = s[0], (s[1], s[2])
        aus.append((name, land, kreis, mitte[0], mitte[1], ew, ""))
    # Ortsteile und Orte, die nur die Städteliste kennt: Kreis vom nächsten Ort der Postleitzahlendatei, also eine Näherung (Kennzeichen n; t, wenn
    # GeoNames den Eintrag als Teil eines Orts führt, PPLX). Kurzform eines Orts an derselben Stelle ("Neustadt" für "Neustadt an der
    # Weinstraße"): kein eigener Eintrag, Ortsmitte und Einwohner gehen an den vollen Namen
    raster = collections.defaultdict(list)
    for o in aus:
        raster[(round(o[3] * 5), round(o[4] * 5))].append(o)
    for (_, land), liste in stadt.items():
        for ew, lat, lon, name, benutzt, art in liste:
            if benutzt:
                continue
            y, x = round(lat * 5), round(lon * 5)
            nachbarn = [o for i in (-1, 0, 1) for j in (-1, 0, 1) for o in raster[(y + i, x + j)] if o[1] == land]
            voll = [o for o in nachbarn if km((lat, lon), o[3:5]) < 6 and norm(o[0]).startswith(norm(name) + " ") and not o[5]]
            if len(voll) == 1:
                aus[aus.index(voll[0])] = voll[0][:3] + (lat, lon, ew, "")
            elif nachbarn:
                aus.append((name, land, min(nachbarn, key=lambda o: km((lat, lon), o[3:5]))[2], lat, lon, ew, "t" if art == "PPLX" else "n"))
    # derselbe Ort unter mehreren Kreisnamen oder aus beiden Dateien
    aus.sort(key=lambda o: (-o[5], o[0], o[1], o[2]))
    gut, nach = [], collections.defaultdict(list)
    for o in aus:
        k = (norm(o[0]), o[1])
        if any(km(o[3:5], p[3:5]) < 5 for p in nach[k]):
            continue
        nach[k].append(o)
        gut.append(o)
    kreise = sorted({o[2] for o in gut})
    nr = {k: i for i, k in enumerate(kreise)}
    zeilen = "\n".join("|".join([o[0], o[1], str(nr[o[2]]), str(round(o[3] * 1000)), str(round(o[4] * 1000)), str(o[5] // 100) if o[5] else "", o[6]]) for o in gut)
    assert "`" not in zeilen and "\\" not in zeilen and "$" not in zeilen
    sys.stdout.write("'use strict';\n/* Ortsverzeichnis Deutschland, erzeugt von tools/gen-orte-de.py; nicht von Hand ändern. Daten: GeoNames (https://www.geonames.org), CC BY 4.0, bearbeitet.\n"
                     "   Je Zeile: Name | Land | Nummer des Kreises (* kreisfreie Stadt) | Breite x 1000 | Länge x 1000 | Einwohner / 100 (leer: unbekannt) | n Kreis genähert, t Ortsteil (Kreis genähert); größte zuerst */\n"
                     "const ORTE_DE = { stand: %s, kreise: %s, text: `%s` };\n" % (json.dumps(stand), json.dumps(kreise, ensure_ascii=False), zeilen))


main(*sys.argv[1:4])
