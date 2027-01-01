# Meldungen: Vertrag (Schritte M1 bis M4)

**Stand:** 01.01.2027. Entscheidungen von Shadow vom 24.12.2026; Konzept und weitere Schritte in #161 (`meldungen-konzept.md`). M1 liefert Abruf, Lesen und Zwischenspeicher, M2 den Bereich „Meldungen“ der Ablage und den Schalter im Profil. **Ohne Freigabe findet kein Abruf statt.** M3 die Kartenebene, M4 `/feeds` im Terminal.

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
- Höchstens 1 MiB nach dem Entpacken, 10 s insgesamt (die Namensauflösung des Systems selbst ist nicht unterbrechbar), drei Abrufe zugleich, 60 s Mindestabstand je Quelle, auch nach Fehlern, höchstens 24 wartende Anfragen. Der Mindestabstand gilt auch, wenn die Antwort aus dem Zwischenspeicher (24 MiB, in Bytes gezählt) verdrängt wurde; höchstens 1.000 verschiedene Anfragen je Mindestabstand, weitere werden abgelehnt und nicht gestellt. Keine Cookies, kein Referer. `ETag` und `Last-Modified` werden genutzt.
- Nur Textzeichensätze (UTF, ISO-8859, Windows-125x); Unbekanntes wird als UTF-8 gelesen. Daten nach dem Ende eines gzip-Stroms weisen die Antwort ab.
- Status 200 genügt nicht: Der Inhalt muss mit RSS, Atom oder JSON beginnen.
- Kein Proxy: In einem Netz, das einen verlangt, scheitern die Abrufe.
- Prüfung aller Quellen unter Windows: `py -3 terminal_feeds.py --check`, einzelne: `… --check USGS DLF`.

## Browser (`meldungen-modul.js`)
- **Fremder Inhalt nur als Text:** `DOCTYPE` abgewiesen, HTML zu Text in einem Dokument ohne Ansicht (Bilder, Rahmen, Stile und Umleitungen darin lösen nachweislich keinen Abruf aus), Links nur `https`, Zeichen zur Umkehr der Leserichtung entfernt.
- **Ort nur aus der Quelle** (GeoRSS, W3C-Geo, NINA-Fläche); ungültige Koordinaten verwerfen die Geometrie. Aus Text wird nie selbsttätig ein Ort abgeleitet; einzige Ausnahme auf ausdrücklichen Klick: Abschnitt Ortsverzeichnis. Ebenso `schwere`: nur ausdrückliche Angaben, bei USGS aus der Magnitude (ab 6 mittel, ab 7 hoch).
- **Warnungen, Ende nur mit Beleg:** Fehlen in der Liste beendet eine Warnung nur, wenn die Liste lückenlos lesbar ist (jeder Eintrag mit Kennung, bekannter Art, Beginn und Titel in der erwarteten Datenart, höchstens 2.000). Dieselbe Kennung mit verschiedenem Inhalt, auch Warnung neben Aufhebung, ist ein Widerspruch: Die Liste gilt als unvollständig, die Warnung bleibt in der höchsten genannten Stufe; eine wortgleiche Wiederholung zählt einfach. Eine eindeutige Aufhebung beendet die Warnung mit genau ihrer Kennung, auch in einer lückenhaften Liste. Enthält sie Unlesbares, werden die lesbaren Warnungen übernommen, nichts wird beendet und die Quelle meldet „Warnliste unvollständig“. Ohne einen lesbaren Eintrag oder bei einem Ausfall bleibt der Bestand unverändert. `erfolg` nennt die letzte vollständige Bestätigung. Vier Zustände sind unterscheidbar: geltend, abgelaufen (`bis`), beendet (`beendet`), nicht bestätigt (`stand().fehler`).
- **Fläche und Warntext** (Gebiet, Beschreibung, Hinweis, Herausgeber) gehören zu genau einer Fassung; bei einer neuen Fassung entfallen die alten sofort. Höchstens 60 Warnungen je Lauf über alle Quellen, also bis zu 120 Einzelabrufe (Fläche und Text). Nach einem Fehlschlag wächst der Abstand von 5 Minuten auf 6 Stunden; nur eine ausdrücklich leere Liste oder `geometry: null` heißt „keine Fläche“, und ein Warntext ohne Überschrift, Ereignis und Beschreibung ist ein Fehlversuch. Eine Antwort, die älter ist als die zugehörige Warnliste, wird nicht verwendet, sie könnte zur vorigen Fassung gehören.
- **Zeiten:** Angabe der Quelle und Abruf getrennt. `abruf` und `erfolg` nennen, wann die Quelle den Stand bestätigt hat, nicht wann er aus dem Zwischenspeicher der Brücke gelesen wurde. Eine unlesbare, künftige oder mehr als 10 Minuten alte Abrufzeit der Brücke ist ein Fehler und wird nicht durch „jetzt“ ersetzt. Zeiten der Meldungen in der Zukunft werden zum Sortieren auf den Abruf begrenzt.
- **Speicher:** eigene IndexedDB `fieldterminal.meldungen`, nicht im Profil und nicht im Fallpaket. Titel, Anriss bis 500 Zeichen, Link, Zeiten, Ort. Je Quelle 200, insgesamt 8.000 Meldungen; geltende Warnungen verdrängt keine der Grenzen. 14 Tage, seltene Quellen bis 90.
- **Aufbewahrung hängt nur am Alter:** Abgelaufenes liefert `liste()` nie, auch bei Ausfall, Abwahl oder ohne Freigabe; physisch entfernt wird es zu Beginn jeder Sitzung und danach stündlich. Bei geschlossener Anwendung geschieht das beim nächsten Start. Eine geltende Warnung zählt ab dem letzten Mal, da sie selbst in der Liste stand (`gesehen`, auf 6 Stunden genau), auch wenn diese Liste unvollständig war; `abruf` bleibt der Zeitpunkt der Fassung.
- **Blaulicht 7 Tage:** Vermisstenfahndungen nennen Namen, auch von Minderjährigen, und werden nach Erledigung von der Polizei zurückgenommen. Der Feed meldet das nicht.
- **Takt:** Warnungen 5, Nachrichten 15, übrige 60 oder 180 Minuten; nur bei sichtbarem Fenster und offener Sitzung; der erste Lauf beginnt wenige Sekunden nach der Anmeldung. Nach Fehlern doppelter Abstand bis 2 Stunden (seltene Quellen: ihr eigener Takt). Ein Lauf je Zeit über alle Fenster.
- **Freigabe und Auswahl** stehen in `localStorage` (`fieldterminal.meldungen.freigabe`), nur für diesen Browser. Dieser Schlüssel, `fieldterminal.meldungen.rev` und die Datenbank sind bei der Speicherumstellung (`profil-bild-start.js`) und im Nutzlastinventar (`profil-nutzlast-inventar.js`) als bekannt eingetragen; ein unbekannter Eintrag hielte beide an. **Widerruf:** Entzug, Leeren und Bildschirmsperre beenden einen Lauf sofort und endgültig, in allen Fenstern; eine erneute Freigabe belebt ihn nicht. Abwahl beendet die Arbeit an dieser Quelle ebenso endgültig; eine Wiederwahl belebt sie nicht. Leeren widerruft auch, bevor die Datenbank besteht. Geprüft wird vor jedem Abruf und vor Beginn und Abschluss jeder Speicherung. Eine Anfrage, die die Brücke schon stellt, läuft dort aus; ihr Ergebnis wird verworfen. Eine ausdrücklich genannte Quelle überstimmt die Abwahl nicht.
- **Gemeinsamer Stand aller Leser:** `liste({ gewaehlt: true })` ist das Lesen für jede Anzeige: nur mit Freigabe, nur ausgewählte Quellen; ändert sich daran während des Lesens etwas, zählt das Ergebnis nicht. `rechte()` ändert sich bei Freigabe, Auswahl und Leeren, `stempel()` zusätzlich bei jeder Änderung des Bestands (`fieldterminal.meldungen.rev`, in allen Fenstern). Wer Gelesenes behält, behält den Stempel dazu. Das Ereignis `meldungen` folgt jeder dieser Änderungen, auch aus einem anderen Fenster.
- **Ausdrücklich genannte Quellen:** `aktualisieren({ quellen })` meldet nur Ergebnisse dieser Quellen. Läuft bereits ein Abruf, wird er abgewartet und Fehlendes danach geholt.
- **Ohne Brücke** (Linux): nur Quellen mit `direkt`; 10 s, 1 MiB, jede Weiterleitung wird abgewiesen. Der Browser legt die Zieladresse nicht offen, die Prüfung auf öffentliche Adressen entfällt dort.

## Oberfläche (`meldungen-ansicht.js`)
- **Ablage, Bereich „Meldungen“:** Filter nach Thema, Region, Quelle und Zeitraum, Suche über Titel, Anriss und Gebiet (alle Wörter). Filter und Auswahl stehen nur im Speicher. Unter „Warnungen“ entfällt der Zeitraum: Gezeigt wird, was gilt, unabhängig vom Beginn. Das Detail einer geltenden Warnung nennt die letzte vollständige Bestätigung durch die Quelle und weist bei gestörter Quelle oder nach 30 Minuten darauf hin, dass sie geändert oder aufgehoben sein kann. Die Zustandszeile nennt Quellen ohne aktuellen Stand.
- Meldungen mit derselben Adresse aus mehreren Quellen erscheinen einmal; die übrigen Quellen stehen in der Zeile. Verschiedene Adressen werden nie zusammengefasst, auch bei gleichem Titel. Abgewählte Quellen verschwinden aus der Liste, ihr Bestand läuft nach der Aufbewahrungsfrist ab.
- Nachladen hält Auswahl, Scrollposition, Fokus und ein begonnenes Zuordnungsformular, auch wenn ein Filter die Meldung ausblendet. Steht die Meldung nicht mehr im Bestand (Frist, Abwahl, Leeren, Entzug), schließt das Formular mit Hinweis. Die sichtbare Liste wird dafür jede Minute neu bewertet, auch ohne Abruf. „Original öffnen“ öffnet den Systembrowser ohne Herkunftsangabe.
- **Fall zuordnen:** Aus der Meldung entsteht ein Textblatt `meldung-<quelle>-<Datum>-<Kennung>.txt` mit Titel, Quelle, Zeiten, Adresse, Kennung und gegebenenfalls Stufe, Gebiet und Ort. Es läuft über den vorhandenen Eingang (`akEingangAblegen`, `akEingangZuordnen`) und ist danach eine gewöhnliche Unterlage mit Prüfsumme, enthalten in Fallpaket und Rücknahme. Der Anriss kommt wegen der Rechte nicht hinein. Zugeordnet wird nur der gezeigte Stand: Ist die Meldung inzwischen geändert oder entfallen, wird nichts gespeichert. Scheitert die Zuordnung, bleibt das Blatt als gewöhnliche Datei im Eingang, ohne Frist, bis es zugeordnet oder dort gelöscht wird; ein neuer Versuch verwendet es nur bei gleichem Inhalt (Prüfsumme).
- **Aufbewahrung zugeordneter Blätter** (Entscheidung Shadow 01.01.2027): Ein ausdrücklich einem Fall zugeordnetes Blatt bleibt dauerhaft, auch bei Blaulicht über die sieben Tage des Bestands hinaus. Eine selbsttätige Übernahme gibt es nicht.
- **„Bereits zugeordnet“** nennt einen Fall nur, wenn X die Unterlage selbst lesbar zeigt: über Fassung, Beobachtung und deren Dossiers. Ist eines davon gesperrt, erscheint weder der Titel noch ein Hinweis.
- Abweichung vom Konzept: Dort war die Belegart `Link` vorgesehen. Sie hielte nur die Adresse fest; das Blatt hält auch fest, was wann abgerufen wurde. Ein Dossier ist Pflicht, weil jeder Beleg eines verlangt.
- **Profil, Reiter „Meldungen“:** Schalter, Auswahl je Quelle und Thema mit Takt, letztem Erfolg oder Fehler, „Zwischenspeicher leeren“ und die letzten 30 Abrufe.

## Karte (`meldungen-karte.js`)
- Zwei Schalter unter „Rechercheebenen und Legende“: amtliche Warnungen (anfangs an), Erdbeben und Katastrophen (anfangs aus). Die Wahl steht bei der Freigabe in `localStorage`, nicht im Profil und nicht in `VIEW.karte.ebenen`; „Gesamt“ und „Netzwerk“ ändern sie nicht.
- Die Karte liest nur den lokalen Bestand und ruft nie etwas ab. Die Freigabe der Online-Karte ist davon unabhängig. Ohne Freigabe der Meldungen bleibt die Ebene leer.
- **Meldungen sind weder Pins noch Zonen:** kein Eintrag im Profil, keine Treffer in Suche, Messung, Sammelmarkern oder Export. Sie liegen unter allen eigenen Objekten. Trifft ein Klick ein eigenes Objekt, gilt nur dieses; bei aktivem Werkzeug öffnet keine Meldung. Eine Warnung unter einer großen eigenen Zone ist daher nur über die Ablage erreichbar.
- Gezeigt werden geltende Warnungen und Naturereignisse der letzten drei Tage, höchstens 300: Warnungen vor Naturereignissen, höhere Stufe zuerst; gekürzt wird nach dem Sortieren des ganzen Bestands. Die Legende nennt die Kürzung und geltende Warnungen ohne Fläche.
- **Stand der Warnungen:** Die Legende nennt entweder die älteste letzte vollständige Bestätigung der gewählten Warnquellen oder, sobald eine davon gestört ist, diese Quellen mit ihrer letzten vollständigen Bestätigung. Gestört heißt: Fehler, unvollständige Liste, ohne Brücke nicht erreichbar, nie oder seit 30 Minuten nicht vollständig bestätigt. Flächen einer gestörten Quelle erscheinen blass, das Meldungsfenster nennt die Störung. Ist der Zwischenspeicher nicht lesbar oder die Ebene nicht darstellbar, steht das ebenfalls dort.
- **Aktualität:** Entzug, Leeren, Abwahl, Schalter und der Ablauf einer Warnung wirken sofort, ohne auf das Lesen des Bestands zu warten, auch aus einem anderen Fenster; ein älteres Lesen überschreibt kein neueres. Nachgeholte Flächen und Texte derselben Fassung werden übernommen.
- Umrisse sind zur Darstellung vereinfacht (`tolerance` 1,5). Zur Frage, ob ein Ort nahe der Grenze im Warngebiet liegt, gilt das Original.
- Ein Fehler in dieser Quelle, auch beim Aufbau, leert nur die Ebene, wird in der Legende gemeldet und löst keinen Rückfall der Karte aus. Der nächste geänderte Stand wird wieder dargestellt.
- Die SVG-Rückfallkarte zeigt keine Meldungen. „Als Pin übernehmen“: eigener Abschnitt.
- Messung ohne Grafikkarte, 2 Kerne, Schwenk: ohne Ebene 67 bis 100 ms je Bild, mit 40 Flächen zu 1.000 Punkten 100 ms, mit 300 solcher Flächen 367 ms.

## Terminal (`terminal-feeds.js`)
- Baum `/feeds/<topic>/<source>/`: Themen `warnings`, `hazards`, `emergency`, `regional`, `news`, `world`, `cyber`, `research`, darunter die ausgewählten Quellen in Kleinschreibung. Je Quelle eine Datei `index` (eine Zeile je Meldung, neueste zuerst) und je Meldung eine Datei `<JJJJMMTT>T<hhmm>Z-<Kennung>`; die Kennung (48 Bit) hängt nur an der Meldung, nicht am übrigen Bestand. Feldnamen englisch, Inhalte in ihrer Sprache.
- **Lesen löst nie einen Abruf aus.** `ls`, `cd`, `cat`, `head`, `tail`, `grep`, `find`, `wc`, `sort`, `uniq`, `sha256sum`, `cp` und Umleitungen arbeiten auf einer Momentaufnahme des Bestands, höchstens 60 Sekunden alt. Sie gilt nur für genau den Stand, mit dem sie begonnen hat: Entzug, Leeren, Auswahl, jede Änderung des Bestands (auch aus einem anderen Fenster) und der Ablauf einer Warnung verwerfen sie; was während des Lesens ungültig wird, gelangt nicht in die Ausgabe.
- Schreibgeschützt (`Read-only file system`), auch für `sudo`. Umleiten und Kopieren in das Heimverzeichnis sind erlaubt, weil die Inhalte öffentlich sind. **Solche Kopien sind eigenständig und dauerhaft:** Die Fristen des Bestands (Blaulicht 7 Tage), Entzug und Leeren erfassen sie nicht; sie liegen im Heimverzeichnis des Terminals (und in dessen Sicherungen), bis der Benutzer sie löscht. Die Rechte der Quellen sind dafür nicht geprüft (privater Gebrauch).
- `feeds status`: Quelle, letzter Erfolg, Zustand. `feeds update [source]...`: Abruf aller oder einzelner ausgewählter Quellen; die Brücke hält 60 Sekunden Mindestabstand je Quelle ein. Gemeldet wird jede genannte Quelle und keine andere, auch wenn bereits ein anderer Abruf läuft: Dieser wird abgewartet, Fehlendes danach geholt; abgewählte, abgebrochene und ohne Brücke nicht erreichbare Quellen stehen einzeln da. Status 1, sobald eine Quelle scheitert. Strg+C gibt die Shell frei, der Lauf endet im Hintergrund.
- Ohne Freigabe ist `/feeds` leer; `feeds` nennt, wo sie erteilt wird. Das Terminal kann sie nicht selbst erteilen.
- Warnungen nennen ihren Zustand unter `State` und, außer `active`, auch in `index`: `active`, `unconfirmed` (Quelle gestört oder seit 30 Minuten nicht vollständig bestätigt), `expired` (Ablauf ohne Aufhebung), `ended`. Geltende nennen unter `Confirmed` die letzte vollständige Bestätigung durch die Quelle und gegebenenfalls deren Störung.
- Umrisse der Warnflächen stehen nicht in den Dateien, Punkte als `Location`.

## Ortsverzeichnis (`orte-de.js`, `orte-modul.js`)
Entscheidung Shadow vom 01.01.2027. Rund 15.100 Orte in Deutschland mit Land, Kreis, Ortsmitte und, soweit bekannt, Einwohnerzahl. Rein lokal, kein Abruf; rund 0,5 MiB, gelesen erst bei der ersten Benutzung.

- **Herkunft:** GeoNames, CC BY 4.0 (Postleitzahlendatei und Orte ab 1.000 Einwohnern), erzeugt mit `tools/gen-orte-de.py`. Der Vermerk steht neben jedem Treffer und jeder Ortsangabe.
- **Kartensuche:** Das vorhandene Suchfeld nennt nach den eigenen Objekten auch Orte (Auswahl „Orte“ oder ab drei Zeichen bei „Alle Objekte“). Ein Treffer bewegt nur die Karte; er legt nichts an und wählt nichts aus. Keine Straßen, keine Orte außerhalb Deutschlands.
- **Blaulicht:** Die Landesfeeds von Presseportal beginnen mit einer Ortsmarke („Mainz (ots)“). Nennt sie genau einen Ort, der im Land des Feeds eindeutig ist, zeigt das Detail „Ort laut Meldung“ und den Knopf „Ort auf Karte zeigen“. Er führt zur **Ortsmitte**, ausdrücklich nicht zum Einsatzort, mit einem einzelnen Punkt, der beim Schließen des Fensters verschwindet und nirgends gespeichert wird. Selbsttätig erscheint nichts.
- **Nie geraten:** Regionen, Kreise, Strecken, Aufzählungen und mehrdeutige Namen bleiben ohne Knopf. Kurzformen („Landau“) gelten nur, wenn genau ein Ort so beginnt. Unter mehreren Gleichnamigen gilt einer nur mit passender Kreisangabe oder als Stadt ab 20.000 Einwohnern, die mindestens zehnmal so groß ist wie jeder andere. „Ort - Teil“ führt zum Ortsteil, wenn er eindeutig höchstens 20 km entfernt liegt, sonst zum Ort.
- **Ohne Ort:** Polizei Berlin (nur Titel) und der bundesweite Feed der Bundespolizei (die Marke nennt dort den Sitz der Pressestelle).
- **Messung** mit den am 01.01.2027 abgerufenen 225 Meldungen der 15 Landesfeeds: 184 mit Ort; die übrigen 41 nennen Regionen, Kreise, Strecken, mehrere Orte, kein Muster oder einen nicht verzeichneten Ort. Falsche Zuordnungen bei Durchsicht aller Ergebnisse: keine.
- **Grenze:** Kreispolizeibehörden setzen mitunter den Sitz der Behörde als Ortsmarke. Auch deshalb heißt die Angabe „laut Meldung“.

## Als Pin übernehmen
Entscheidung Shadow vom 01.01.2027. Knopf im Detail der Ablage und im Meldungsfenster der Karte, nur bei Meldungen mit Ort.

- Es entsteht ein **gewöhnlicher Pin** im Profil (`PIN_ANGELEGT`), ohne Dossier und ohne Verbindung zur Meldung: Name aus dem Titel (60 Zeichen), Notiz mit Herkunft der Lage und den Angaben des Meldungsblatts (Quelle, Zeiten, Stufe, Gebiet, Adresse, Kennung). Kein Text der Quelle.
- **Lage**, jeweils am Anfang der Notiz benannt: Koordinaten der Quelle; Ortsmitte bei Blaulicht, „nicht der Einsatzort“; bei Warnflächen ein Punkt sicher innerhalb der Fläche, „nicht der Ort eines Ereignisses“.
- Der Pin bleibt, auch wenn die Meldung abläuft oder der Bestand geleert wird. Spätere Fassungen und Aufhebungen ändern ihn nicht.
- Besteht schon ein zugänglicher Pin derselben Meldung (Kennung am Ende der Notiz), wird er gezeigt statt verdoppelt. Ein Pin in einem gesperrten Dossier wird weder gezeigt noch genannt.
- Nichts geschieht selbsttätig. Steht die Meldung nicht mehr im Bestand, entsteht kein Pin.

## Messung vom 24.12.2026
Über das Brückenmodul aus der Cloud-Umgebung: 70 von 70 abgerufenen Quellen lieferten lesbare Inhalte (zuletzt 02:40 UTC mit der strengeren Prüfung), 41 von 41 Warnflächen waren gültig, alle Warnlisten vollständig. Die drei Adressen von tagesschau.de wurden mit diesem Modul nicht abgerufen, weil die Seite für Claudes Werkzeuge gesperrt ist. Erster Lauf rund 5 MiB, danach höchstens rund 9 MiB je Stunde, beides unkomprimiert gerechnet.

## Grenzen
- Presseportal liefert je Land 15 Meldungen, in NRW und Rheinland-Pfalz zur Messzeit rund 12 Stunden. Bei längerer Pause fehlen Meldungen.
- Dieselbe Meldung kann über mehrere Quellen kommen (WDR-Regionen, SWR-Studios). Zusammengefasst wird in der Liste nur bei gleicher Adresse.
- Rechte sind nur dort geprüft, wo `rechte` etwas anderes als „ungeprüft“ nennt. Gespeichert werden deshalb nur Titel, kurzer Anriss und Link.
- Ein zugeordnetes Blatt bleibt dauerhaft, auch wenn die Quelle die Meldung zurückzieht. Bei Vermisstenfahndungen steht damit gegebenenfalls ein Name über die sieben Tage hinaus im Fall; das Löschen liegt beim Benutzer.
- Windows, Edge und Python für Windows sind noch nicht geprüft.
