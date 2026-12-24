# Meldungen: Vertrag (Schritte M1 bis M4)

**Stand:** 24.12.2026. Entscheidungen von Shadow vom selben Tag; Konzept und weitere Schritte in #161 (`meldungen-konzept.md`). M1 liefert Abruf, Lesen und Zwischenspeicher, M2 den Bereich „Meldungen“ der Ablage und den Schalter im Profil. **Ohne Freigabe findet kein Abruf statt.** M3 die Kartenebene, M4 `/feeds` im Terminal.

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
- Höchstens 1 MiB nach dem Entpacken, 10 s insgesamt (die Namensauflösung des Systems selbst ist nicht unterbrechbar), drei Abrufe zugleich, 60 s Mindestabstand je Quelle, auch nach Fehlern, höchstens 24 wartende Anfragen. Keine Cookies, kein Referer. `ETag` und `Last-Modified` werden genutzt.
- Nur Textzeichensätze (UTF, ISO-8859, Windows-125x); Unbekanntes wird als UTF-8 gelesen. Daten nach dem Ende eines gzip-Stroms weisen die Antwort ab.
- Status 200 genügt nicht: Der Inhalt muss mit RSS, Atom oder JSON beginnen.
- Kein Proxy: In einem Netz, das einen verlangt, scheitern die Abrufe.
- Prüfung aller Quellen unter Windows: `py -3 terminal_feeds.py --check`, einzelne: `… --check USGS DLF`.

## Browser (`meldungen-modul.js`)
- **Fremder Inhalt nur als Text:** `DOCTYPE` abgewiesen, HTML zu Text in einem Dokument ohne Ansicht (Bilder, Rahmen, Stile und Umleitungen darin lösen nachweislich keinen Abruf aus), Links nur `https`, Zeichen zur Umkehr der Leserichtung entfernt.
- **Ort nur aus der Quelle** (GeoRSS, W3C-Geo, NINA-Fläche); ungültige Koordinaten verwerfen die Geometrie. Aus Text wird nie ein Ort abgeleitet. Ebenso `schwere`: nur ausdrückliche Angaben, bei USGS aus der Magnitude (ab 6 mittel, ab 7 hoch).
- **Warnungen, Ende nur mit Beleg:** Fehlen in der Liste beendet eine Warnung nur, wenn die Liste lückenlos lesbar ist (jeder Eintrag mit Kennung, bekannter Art, Beginn und Titel, höchstens 2.000). Enthält sie Unlesbares, werden die lesbaren Warnungen übernommen, nichts wird beendet und die Quelle meldet „Warnliste unvollständig“. Ohne einen lesbaren Eintrag oder bei einem Ausfall bleibt der Bestand unverändert. `erfolg` nennt die letzte vollständige Bestätigung. Vier Zustände sind unterscheidbar: geltend, abgelaufen (`bis`), beendet (`beendet`), nicht bestätigt (`stand().fehler`).
- **Fläche und Warntext** (Gebiet, Beschreibung, Hinweis, Herausgeber) gehören zu genau einer Fassung; bei einer neuen Fassung entfallen die alten sofort. Höchstens 60 Warnungen je Lauf über alle Quellen. Nach einem Fehlschlag wächst der Abstand von 5 Minuten auf 6 Stunden; nur eine ausdrücklich leere Liste heißt „keine Fläche“.
- **Zeiten:** Angabe der Quelle und Abruf getrennt. `abruf` und `erfolg` nennen, wann die Quelle den Stand bestätigt hat, nicht wann er aus dem Zwischenspeicher der Brücke gelesen wurde. Zeiten in der Zukunft werden zum Sortieren auf den Abruf begrenzt.
- **Speicher:** eigene IndexedDB `fieldterminal.meldungen`, nicht im Profil und nicht im Fallpaket. Titel, Anriss bis 500 Zeichen, Link, Zeiten, Ort. Je Quelle 200, insgesamt 8.000 Meldungen; geltende Warnungen verdrängt keine der Grenzen. 14 Tage, seltene Quellen bis 90.
- **Aufbewahrung hängt nur am Alter:** Abgelaufenes liefert `liste()` nie, auch bei Ausfall, Abwahl oder ohne Freigabe; physisch entfernt wird es zu Beginn jeder Sitzung und danach stündlich. Bei geschlossener Anwendung geschieht das beim nächsten Start.
- **Blaulicht 7 Tage:** Vermisstenfahndungen nennen Namen, auch von Minderjährigen, und werden nach Erledigung von der Polizei zurückgenommen. Der Feed meldet das nicht.
- **Takt:** Warnungen 5, Nachrichten 15, übrige 60 oder 180 Minuten; nur bei sichtbarem Fenster und offener Sitzung; der erste Lauf beginnt wenige Sekunden nach der Anmeldung. Nach Fehlern doppelter Abstand bis 2 Stunden (seltene Quellen: ihr eigener Takt). Ein Lauf je Zeit über alle Fenster.
- **Freigabe und Auswahl** stehen in `localStorage` (`fieldterminal.meldungen.freigabe`), nur für diesen Browser. Dieser Schlüssel und die Datenbank sind bei der Speicherumstellung (`profil-bild-start.js`) und im Nutzlastinventar (`profil-nutzlast-inventar.js`) als bekannt eingetragen; ein unbekannter Eintrag hielte beide an. **Widerruf:** Entzug, Leeren und Bildschirmsperre beenden einen Lauf sofort und endgültig, in allen Fenstern; eine erneute Freigabe belebt ihn nicht. Abwahl beendet die Arbeit an dieser Quelle. Geprüft wird vor jedem Abruf und vor Beginn und Abschluss jeder Speicherung. Eine Anfrage, die die Brücke schon stellt, läuft dort aus; ihr Ergebnis wird verworfen. Eine ausdrücklich genannte Quelle überstimmt die Abwahl nicht.
- **Ohne Brücke** (Linux): nur Quellen mit `direkt`; 10 s, 1 MiB, jede Weiterleitung wird abgewiesen. Der Browser legt die Zieladresse nicht offen, die Prüfung auf öffentliche Adressen entfällt dort.

## Oberfläche (`meldungen-ansicht.js`)
- **Ablage, Bereich „Meldungen“:** Filter nach Thema, Region, Quelle und Zeitraum, Suche über Titel, Anriss und Gebiet (alle Wörter). Filter und Auswahl stehen nur im Speicher. Unter „Warnungen“ entfällt der Zeitraum: Gezeigt wird, was gilt, unabhängig vom Beginn. Das Detail einer geltenden Warnung nennt die letzte vollständige Bestätigung durch die Quelle und weist bei gestörter Quelle oder nach 30 Minuten darauf hin, dass sie geändert oder aufgehoben sein kann. Die Zustandszeile nennt Quellen ohne aktuellen Stand.
- Meldungen mit derselben Adresse aus mehreren Quellen erscheinen einmal; die übrigen Quellen stehen in der Zeile. Verschiedene Adressen werden nie zusammengefasst, auch bei gleichem Titel. Abgewählte Quellen verschwinden aus der Liste, ihr Bestand läuft nach der Aufbewahrungsfrist ab.
- Nachladen hält Auswahl, Scrollposition, Fokus und ein begonnenes Zuordnungsformular. „Original öffnen“ öffnet den Systembrowser ohne Herkunftsangabe.
- **Fall zuordnen:** Aus der Meldung entsteht ein Textblatt `meldung-<quelle>-<Datum>-<Kennung>.txt` mit Titel, Quelle, Zeiten, Adresse, Kennung und gegebenenfalls Stufe, Gebiet und Ort. Es läuft über den vorhandenen Eingang (`akEingangAblegen`, `akEingangZuordnen`) und ist danach eine gewöhnliche Unterlage mit Prüfsumme, enthalten in Fallpaket und Rücknahme. Der Anriss kommt wegen der Rechte nicht hinein. Scheitert die Zuordnung, bleibt das Blatt im Eingang und wird beim nächsten Versuch weiterverwendet.
- Abweichung vom Konzept: Dort war die Belegart `Link` vorgesehen. Sie hielte nur die Adresse fest; das Blatt hält auch fest, was wann abgerufen wurde. Ein Dossier ist Pflicht, weil jeder Beleg eines verlangt.
- **Profil, Reiter „Meldungen“:** Schalter, Auswahl je Quelle und Thema mit Takt, letztem Erfolg oder Fehler, „Zwischenspeicher leeren“ und die letzten 30 Abrufe.

## Karte (`meldungen-karte.js`)
- Zwei Schalter unter „Rechercheebenen und Legende“: amtliche Warnungen (anfangs an), Erdbeben und Katastrophen (anfangs aus). Die Wahl steht bei der Freigabe in `localStorage`, nicht im Profil und nicht in `VIEW.karte.ebenen`; „Gesamt“ und „Netzwerk“ ändern sie nicht.
- Die Karte liest nur den lokalen Bestand und ruft nie etwas ab. Die Freigabe der Online-Karte ist davon unabhängig. Ohne Freigabe der Meldungen bleibt die Ebene leer.
- **Meldungen sind weder Pins noch Zonen:** kein Eintrag im Profil, keine Treffer in Suche, Messung, Sammelmarkern oder Export. Sie liegen unter allen eigenen Objekten. Trifft ein Klick ein eigenes Objekt, gilt nur dieses; bei aktivem Werkzeug öffnet keine Meldung. Eine Warnung unter einer großen eigenen Zone ist daher nur über die Ablage erreichbar.
- Gezeigt werden geltende Warnungen und Naturereignisse der letzten drei Tage, höchstens 300: Warnungen vor Naturereignissen, höhere Stufe zuerst. Die Legende nennt die Kürzung und den ältesten letzten Erfolg der gewählten Warnquellen; ohne Verbindung kann eine Warnung bereits aufgehoben sein.
- Umrisse sind zur Darstellung vereinfacht (`tolerance` 1,5). Zur Frage, ob ein Ort nahe der Grenze im Warngebiet liegt, gilt das Original.
- Ein Fehler in dieser Quelle leert nur die Ebene und löst keinen Rückfall der Karte aus.
- Die SVG-Rückfallkarte zeigt keine Meldungen. „Als Pin übernehmen“ aus dem Konzept ist nicht enthalten.
- Messung ohne Grafikkarte, 2 Kerne, Schwenk: ohne Ebene 67 bis 100 ms je Bild, mit 40 Flächen zu 1.000 Punkten 100 ms, mit 300 solcher Flächen 367 ms.

## Terminal (`terminal-feeds.js`)
- Baum `/feeds/<topic>/<source>/`: Themen `warnings`, `hazards`, `emergency`, `regional`, `news`, `world`, `cyber`, `research`, darunter die ausgewählten Quellen in Kleinschreibung. Je Quelle eine Datei `index` (eine Zeile je Meldung, neueste zuerst) und je Meldung eine Datei `<JJJJMMTT>T<hhmm>Z-<Kennung>`. Feldnamen englisch, Inhalte in ihrer Sprache.
- **Lesen löst nie einen Abruf aus.** `ls`, `cd`, `cat`, `head`, `tail`, `grep`, `find`, `wc`, `sort`, `uniq`, `sha256sum`, `cp` und Umleitungen arbeiten auf einer Momentaufnahme des Bestands, höchstens 60 Sekunden alt und sofort verworfen bei neuem Abruf oder geänderter Auswahl.
- Schreibgeschützt (`Read-only file system`), auch für `sudo`. Umleiten und Kopieren in das Heimverzeichnis sind erlaubt, weil die Inhalte öffentlich sind.
- `feeds status`: Quelle, letzter Erfolg, Zustand. `feeds update [source]...`: Abruf aller oder einzelner ausgewählter Quellen; die Brücke hält 60 Sekunden Mindestabstand je Quelle ein. Status 1, sobald eine Quelle scheitert. Strg+C gibt die Shell frei, der Lauf endet im Hintergrund.
- Ohne Freigabe ist `/feeds` leer; `feeds` nennt, wo sie erteilt wird. Das Terminal kann sie nicht selbst erteilen.
- Geltende Warnungen nennen unter `Confirmed` die letzte vollständige Bestätigung durch die Quelle und gegebenenfalls deren Störung.
- Umrisse der Warnflächen stehen nicht in den Dateien, Punkte als `Location`.

## Messung vom 24.12.2026
Über das Brückenmodul aus der Cloud-Umgebung: 70 von 70 abgerufenen Quellen lieferten lesbare Inhalte (zuletzt 02:40 UTC mit der strengeren Prüfung), 41 von 41 Warnflächen waren gültig, alle Warnlisten vollständig. Die drei Adressen von tagesschau.de wurden mit diesem Modul nicht abgerufen, weil die Seite für Claudes Werkzeuge gesperrt ist. Erster Lauf rund 5 MiB, danach höchstens rund 9 MiB je Stunde, beides unkomprimiert gerechnet.

## Grenzen
- Presseportal liefert je Land 15 Meldungen, in NRW und Rheinland-Pfalz zur Messzeit rund 12 Stunden. Bei längerer Pause fehlen Meldungen.
- Dieselbe Meldung kann über mehrere Quellen kommen (WDR-Regionen, SWR-Studios). Zusammengefasst wird in der Liste nur bei gleicher Adresse.
- Rechte sind nur dort geprüft, wo `rechte` etwas anderes als „ungeprüft“ nennt. Gespeichert werden deshalb nur Titel, kurzer Anriss und Link.
- Ein zugeordnetes Blatt bleibt dauerhaft, auch wenn die Quelle die Meldung zurückzieht. Bei Vermisstenfahndungen steht damit gegebenenfalls ein Name über die sieben Tage hinaus im Fall; das Löschen liegt beim Benutzer.
- Windows, Edge und Python für Windows sind noch nicht geprüft.
