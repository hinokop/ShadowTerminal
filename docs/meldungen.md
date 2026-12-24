# Meldungen: Vertrag (Schritt M1)

**Stand:** 24.12.2026. Entscheidungen von Shadow vom selben Tag; Konzept und weitere Schritte in #161 (`meldungen-konzept.md`). M1 liefert Abruf, Lesen und Zwischenspeicher. **Es gibt noch keine Oberfläche und keinen Schalter; ohne Freigabe findet kein Abruf statt.** Ablage und Schalter folgen in M2, die Karte in M3, `/feeds` in M4.

## Quellen
`meldungen-quellen.js` ist die einzige Liste, gelesen vom Browser und von der Brücke: 73 Quellen, 60 vorausgewählt.

| Thema | Quellen |
|---|---|
| Warnungen (6) | NINA: MoWaS, DWD, Hochwasser, KATWARN, BIWAPP, Polizei |
| Natur (3) | USGS, GDACS, NOAA Weltraumwetter |
| Welt (9) | Auswärtiges Amt, UN, Rat der EU, IAEA, BBC, Guardian, France 24, Al Jazeera, DW |
| Nachrichten (5) | tagesschau (3), Deutschlandfunk, Bundestag |
| Regional (15) | Berlin (3), NRW (5), Rheinland-Pfalz (6); Hamburg wählbar |
| Blaulicht (17) | Polizei Berlin, Bundespolizei, Presseportal je Land: Berlin/Brandenburg, NRW und Rheinland-Pfalz vorausgewählt, zwölf weitere wählbar |
| Cyber (10) | BSI, CERT-Bund, CERT.at, CERT-FR, CERT-EU, NCSC, heise, Golem, Krebs, Schneier |
| Recherche (8) | Bellingcat, OCCRP, CORRECTIV, netzpolitik.org, Augen geradeaus!, SIPRI, Crisis Group, War on the Rocks |

Die Länderfeeds unterscheiden sich nur in einer Kennzahl. Für die 12 antwortet Presseportal mit 404; Brandenburg steht im Feed von Berlin.

## Brücke (`terminal_feeds.py`)
- Auftrag `{"op":"feed","id":"USGS"}`, für NINA zusätzlich `"detail":"geo"|"text"` und `"entry"`. **Nie eine Adresse vom Browser**; jeder andere Schlüssel wird abgewiesen. Nur nach der Anmeldung.
- Nur `https` auf Port 443 mit Zertifikatsprüfung. Der Name wird je Anfrage einmal aufgelöst; ist **eine** der Adressen nicht öffentlich, wird abgewiesen. Verbunden wird mit der geprüften Adresse. Höchstens zwei Weiterleitungen, nur auf demselben Server.
- Höchstens 1 MiB nach dem Entpacken, 10 s insgesamt (die Namensauflösung des Systems selbst ist nicht unterbrechbar), drei Abrufe zugleich, 60 s Mindestabstand je Quelle. Keine Cookies, kein Referer. `ETag` und `Last-Modified` werden genutzt.
- Status 200 genügt nicht: Der Inhalt muss mit RSS, Atom oder JSON beginnen.
- Kein Proxy: In einem Netz, das einen verlangt, scheitern die Abrufe.
- Prüfung aller Quellen unter Windows: `py -3 terminal_feeds.py --check`, einzelne: `… --check USGS DLF`.

## Browser (`meldungen-modul.js`)
- **Fremder Inhalt nur als Text:** `DOCTYPE` abgewiesen, HTML zu Text, keine Bilder, Links nur `https`, Zeichen zur Umkehr der Leserichtung entfernt.
- **Ort nur aus der Quelle** (GeoRSS, W3C-Geo, NINA-Fläche); ungültige Koordinaten verwerfen die Geometrie. Aus Text wird nie ein Ort abgeleitet. Ebenso `schwere`: nur ausdrückliche Angaben, bei USGS aus der Magnitude (ab 6 mittel, ab 7 hoch).
- **Warnungen:** Die Liste von NINA ist vollständig. Was fehlt, gilt ab dann als beendet. Flächen werden nur für neue Fassungen geholt, höchstens 60 je Lauf.
- **Zeiten:** Angabe der Quelle und Abruf getrennt. Zeiten in der Zukunft werden zum Sortieren auf den Abruf begrenzt.
- **Speicher:** eigene IndexedDB `fieldterminal.meldungen`, nicht im Profil und nicht im Fallpaket. Titel, Anriss bis 500 Zeichen, Link, Zeiten, Ort. Je Quelle 200, insgesamt 8.000 Meldungen; 14 Tage, seltene Quellen bis 90.
- **Blaulicht 7 Tage:** Vermisstenfahndungen nennen Namen, auch von Minderjährigen, und werden nach Erledigung von der Polizei zurückgenommen. Der Feed meldet das nicht.
- **Takt:** Warnungen 5, Nachrichten 15, übrige 60 oder 180 Minuten; nur bei sichtbarem Fenster und offener Sitzung. Nach Fehlern doppelter Abstand bis 2 Stunden (seltene Quellen: ihr eigener Takt). Ein Lauf je Zeit über alle Fenster.
- **Freigabe und Auswahl** stehen in `localStorage` (`fieldterminal.meldungen.freigabe`), nur für diesen Browser. Dieser Schlüssel und die Datenbank sind bei der Speicherumstellung (`profil-bild-start.js`) und im Nutzlastinventar (`profil-nutzlast-inventar.js`) als bekannt eingetragen; ein unbekannter Eintrag hielte beide an. Entzug oder Bildschirmsperre beendet den Lauf vor dem nächsten Schreiben.
- **Ohne Brücke** (Linux): nur Quellen mit `direkt`.

## Messung vom 24.12.2026
Über das Brückenmodul aus der Cloud-Umgebung: 70 von 70 abgerufenen Quellen lieferten lesbare Inhalte, 21 von 21 Warnflächen waren gültig. Die drei Adressen von tagesschau.de wurden mit diesem Modul nicht abgerufen, weil die Seite für Claudes Werkzeuge gesperrt ist. Erster Lauf rund 5 MiB, danach höchstens rund 9 MiB je Stunde, beides unkomprimiert gerechnet.

## Grenzen
- Presseportal liefert je Land 15 Meldungen, in NRW und Rheinland-Pfalz zur Messzeit rund 12 Stunden. Bei längerer Pause fehlen Meldungen.
- Dieselbe Meldung kann über mehrere Quellen kommen (WDR-Regionen, SWR-Studios). Zusammengefasst wird erst in der Liste (M2).
- Rechte sind nur dort geprüft, wo `rechte` etwas anderes als „ungeprüft“ nennt. Gespeichert werden deshalb nur Titel, kurzer Anriss und Link.
- Windows, Edge und Python für Windows sind noch nicht geprüft.
