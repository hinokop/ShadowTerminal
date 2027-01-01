# Meldungen: RSS, Atom und amtliche Warndaten (Konzept)

**Stand:** 01.01.2027. Umsetzung M1 bis M4 in eigenen Pull Requests; maßgeblicher Vertrag dort `docs/meldungen.md`. Baut auf der Roadmap (#145, Phase 5) und dem Umsetzungsleitfaden (Abschnitt 6) auf und ersetzt deren Angaben dort, wo Abschnitt 1 etwas anderes festlegt.

## 1. Entschieden (Shadow, 24.12.2026)

1. RSS und Dokumente kommen **vor** T7 bis T9.
2. Mehrere Quellen von Anfang an statt einer einzelnen Pilotquelle, strukturiert in Karte und Modulen.
3. **Kartenregel gelockert:** Meldungen dürfen automatisch auf der Karte erscheinen, wenn die Quelle den Ort selbst mitliefert. Orte werden nie aus Text geschätzt. (Bisher: keine automatischen Kartenelemente aus RSS.)
4. Die lokale Brücke darf dafür um einen Abruf mit fester Quellenliste erweitert werden. Windows-Abnahme durch Shadow auf dem schwächeren Laptop.
5. **Abruf:** automatisch nach einmaliger Freigabe.
6. **Karte:** deutsche Warnflächen anfangs sichtbar, weltweite Ereignisse aus.
7. **Blaulicht und Regionales:** Schwerpunkt Berlin, Nordrhein-Westfalen und Rheinland-Pfalz, insgesamt so viele Quellen wie möglich.
8. Simuliertes wird in der Oberfläche nicht gekennzeichnet (22.12.2026). Meldungen sind echte Daten; Quelle, Veröffentlichungs- und Abrufzeit stehen deshalb immer dabei.

**Ergänzt am 01.01.2027:**

9. **Vorauswahl:** 60 der 73 Quellen bleiben vorausgewählt, auch wo die Rechte noch nicht geprüft sind. Das ist eine Betriebsentscheidung für den rein privaten Gebrauch und keine Aussage über die Rechte; der einmalige Schalter bleibt Voraussetzung. Quellenblätter werden nachgeholt.
10. **Blaulicht am Fall:** Ein ausdrücklich einem Fall zugeordnetes Blatt darf dauerhaft bleiben, auch über die sieben Tage des Bestands hinaus. Keine selbsttätige Zuordnung.
11. **Blaulicht auf der Karte:** Auf ausdrücklichen Klick führt eine Blaulichtmeldung zur **Ortsmitte** aus einem mitgelieferten Ortsverzeichnis, mit dem Hinweis, dass es nicht der Einsatzort ist. Das ist die einzige Ausnahme von Punkt 3; selbsttätig erscheint weiterhin nichts ohne Ort der Quelle. *Als Pin übernehmen* ist beauftragt.

## 2. Messung der Quellen

Abruf am 24.12.2026 aus der Cloud-Umgebung mit `curl` und `Origin: null` (so meldet sich eine über `file://` geöffnete Seite). **Direkt** heißt: Der Server erlaubt diesen Ursprung, der Browser könnte ohne Brücke lesen. Unter Windows und Edge ist noch nichts geprüft.

| Kennung | Quelle | Thema | Format | Einträge | KiB | Direkt | Ort |
|---|---|---|---|---|---|---|---|
| NINA | BBK Warnung: MoWaS 5, DWD 20, Hochwasser 18; KATWARN, BIWAPP, Polizei zurzeit leer | Warnungen | JSON | 43 | 23 | nein | Fläche |
| USGS | Erdbeben ab 4,5, Woche | Natur | Atom | 96 | 78 | ja | Punkt |
| GDACS | Katastrophen weltweit, 24 h | Natur | RSS | 26 | 82 | nein | Punkt |
| SWPC | NOAA Weltraumwetter | Natur | JSON | – | 29 | ja | – |
| AA | Auswärtiges Amt, Reise- und Sicherheitshinweise | Welt | JSON | rund 200 | 75 | nein | Land |
| UN | UN News, Frieden und Sicherheit | Welt | RSS | 30 | 35 | nein | – |
| BBC | BBC World | Welt | RSS | 28 | 21 | nein | – |
| TS | tagesschau (alle, Ausland, Investigativ) | Nachrichten | RSS | 65–88 | 79–114 | ja | – |
| DLF | Deutschlandfunk Nachrichten | Nachrichten | RSS | 16 | 22 | nein | – |
| BT | Bundestag, aktuelle Themen | Nachrichten | RSS | 15 | 86 | nein | – |
| RBB | rbb24 | Regional | RSS | 50 | 21 | ja | – |
| WDR | WDR Rheinland | Regional | RSS | 35 | 48 | nein | – |
| NDR | NDR Hamburg | Regional | RSS | 63 | 82 | nein | – |
| SWR | SWR Aktuell Rheinland-Pfalz | Regional | RSS | 45 | 51 | ja | – |
| LTNRW | Landtag NRW | Regional | RSS | 21 | 11 | ja | – |
| PP | Presseportal Blaulicht (bundesweit, auch je Dienststelle) | Blaulicht | RSS | 15 | 21 | nein | – |
| POLB | Polizei Berlin (nur Titel, kein Anriss) | Blaulicht | RSS | 50 | 20 | nein | – |
| CSW | BSI Cyber-Sicherheitswarnungen | Cyber | RSS | 50 | 21 | nein | – |
| WID | CERT-Bund Schwachstellen | Cyber | RSS | 250 | 133 | nein | – |
| CERTAT | CERT.at Warnungen | Cyber | RSS | 50 | 318 | ja | – |
| HEISE | heise Security Alerts | Cyber | Atom | 20 | 23 | nein | – |
| BELL | Bellingcat | Recherche | RSS | 10 | 293 | nein | – |
| OCCRP | OCCRP | Recherche | RSS | 60 | 416 | nein | – |
| NETZ | netzpolitik.org | Recherche | RSS | 25 | 450 | nein | – |

**Befunde daraus**

- **NINA ist der ergiebigste Baustein.** Ein Format für sechs Warnsysteme, jede geprüfte Meldung (29 von 29) mit eigener Flächengeometrie unter `/warnings/<id>.geojson`, größte 17 KiB. Der getrennte DWD-Feed entfällt damit zunächst; er bleibt Rückfall, weil er direkt lesbar ist.
- **GDACS weist Anfragen mit der Kennung `Mozilla/5.0` ab** (244 Byte „Request Rejected“) und antwortet auf eine eigene Programmkennung normal. Die Brücke meldet sich deshalb als `ShadowTerminal`. Ein Status 200 allein ist kein Erfolg; Format und Einträge entscheiden.
- **Nicht übernommen:** NATO und EMSC (404), CISA Advisories und ISW (403), BMVg (444), BKA und Verfassungsschutz (Verbindung zurückgesetzt). Das kann an der Cloud-Adresse oder an veralteten Pfaden liegen und lässt sich am Laptop nachprüfen. NASA EONET lieferte 6 MiB und braucht vorher eine Eingrenzung.
- Keine der geprüften Feeddateien enthielt `DOCTYPE` oder `ENTITY`. Beides kann ohne Verlust abgewiesen werden.

## 3. Aufbau der Oberfläche

**Ablage** erhält neben dem Eingang den Bereich **Meldungen**: Liste (Zeit UTC, Thema, Quelle, Titel) mit Filtern nach Thema, Quelle, Zeitraum und Text. Der Detailbereich zeigt Anriss, Veröffentlichungs- und Abrufzeit, Quellenvermerk und die Aktionen *Original öffnen*, *Fall zuordnen*, *Auf Karte zeigen*. Kein Lauftext, kein Zähler in der Navigation.

**Karte:** eigene, abschaltbare Ebene „Meldungen“.
- Punkte (USGS, GDACS) und Warnflächen (NINA), nach Schwere und Alter unterscheidbar; abgelaufene Warnungen verschwinden.
- Es sind weder Pins noch Zonen: keine Speicherung im Profil, keine Dossiersperre, kein Export mit Pins. *Als Pin übernehmen* ist eine ausdrückliche Aktion und legt einen gewöhnlichen Pin mit Quellenangabe an.
- Quellen ohne Ort erscheinen nur in der Liste. Auch ein Regionalfeed bekommt keinen Punkt in der Stadtmitte; zum Klickweg im Blaulicht siehe Abschnitt 1, Punkt 11.
- Höchstens 300 Objekte zugleich, höchste Stufe zuerst; die Ebene nennt, wenn mehr vorhanden sind.

**Fall (X):** Zuordnen legt ein Textblatt mit Titel, Quelle, Zeiten, Adresse und Kennung über den vorhandenen Eingang an (ursprünglich vorgesehen: Art `Link`; das Blatt hält auch fest, was wann abgerufen wurde). Eine Meldung belegt damit nur, was gemeldet wurde; die Güte bleibt `unbewertet`.

**Terminal** (englisch): `/feeds/<topic>/<source>/index` und `/feeds/<topic>/<source>/<id>`, schreibgeschützt.
- `ls`, `cat`, `grep` und Pipelines lesen nur den lokalen Bestand und lösen **nie** einen Abruf aus.
- `feeds update [source]` ruft ab, `feeds status` zeigt Zeit und Ergebnis je Quelle.
- Der Inhalt ist öffentlich, Umleitungen in Dateien sind erlaubt (anders als bei `/intel`, E6).

**Profil:** Schalter „Meldungen online“ und Auswahl der Quellen, getrennt von der Kartenfreigabe.

**Kennzeichnung in Ablage, Karte und Terminal gleich:** aktuelle Störung einer Quelle, unvollständige oder widersprüchliche Liste, lange ausstehende Bestätigung, Ablauf, Ende und ein Ausfall der Darstellung sind jeweils erkennbar, mit der letzten vollständigen Bestätigung. Eine Störung ist nie eine Entwarnung.

## 4. Abruf

Beide Wege münden in denselben Prüf- und Leseteil.

1. **Brücke** (Regelfall unter Windows): `{"op":"feed","id":"USGS"}`, für NINA-Flächen zusätzlich `"entry"` mit `^[A-Za-z0-9._-]{1,120}$`.
2. **Direkt** nur ohne Brücke (Linux) und nur für Quellen, die es zulassen. Die übrigen heißen dann „nur mit lokaler Brücke“, nicht „leer“.

**Vertrag der Brückenoperation**
- Die Adressen stehen als feste Liste im Programm. **Keine URL vom Browser**, kein allgemeiner Proxy. Eigene Feeds folgen erst in M5 mit gesondertem Entwurf.
- Nur nach erfolgter Anmeldung in der Sitzung und mit dem vorhandenen Sitzungsschlüssel.
- Nur `https`, Zertifikatsprüfung an. Namensauflösung prüfen, nur öffentliche Adressen, Verbindung zur **geprüften** Adresse (Schutz vor Rebinding). Höchstens zwei Weiterleitungen, jede erneut geprüft und nur zu Hosts der Liste.
- Höchstens 1 MiB **nach** dem Entpacken, 10 s insgesamt, höchstens drei Abrufe zugleich, keine Cookies, keine Anmeldedaten, kein Referer.
- `ETag` und `Last-Modified` nutzen, sofern vorhanden; Mindestabstand je Quelle auch in der Brücke.

**Lesen:** `DOMParser('application/xml')` bzw. `JSON.parse`; `DOCTYPE`/`ENTITY` abweisen; Text ausschließlich über `textContent`; HTML im Anriss zu Text; keine Bilder, keine eingebetteten Medien; Links nur `https:` mit `noopener,noreferrer`; Koordinaten auf Wertebereich prüfen (GeoRSS: Breite, Länge; GeoJSON: Länge, Breite).

**Takt:** beim Öffnen und danach alle 15 Minuten, Warnungen alle 5 Minuten, seltene Quellen stündlich oder alle 3 Stunden, nur bei sichtbarem Fenster; nach Fehlern wachsender Abstand bis 2 Stunden. Fehler einer Quelle berühren die anderen nicht; der letzte gute Bestand bleibt mit seiner Abrufzeit stehen.

## 5. Speicher und Rechte

- Eigene IndexedDB, **nicht** im Profil, nicht im Fallpaket. Ein Verlust ist unschädlich, das Profilformat bleibt unverändert.
- Je Meldung: Quelle, Kennung, Titel, Anriss bis 500 Zeichen, Link, Zeiten, Geometrie, Schwere. Kein Volltext, auch wenn der Feed ihn mitliefert (nach der Dateigröße bei Bellingcat, OCCRP und netzpolitik.org zu erwarten).
- Je Quelle höchstens 200 Meldungen und 14 Tage (Blaulicht 7, seltene Quellen bis 90), insgesamt höchstens 8.000; die ältesten entfallen zuerst.
- Doppelte: GUID, sonst Link, sonst Hash aus Titel und Datum, je Quelle. Eine geänderte Fassung ersetzt die alte im Bestand; am Fall bleibt die damals zugeordnete Angabe.
- Dauerhaft am Fall: Titel, Link, Herausgeber, Zeiten. Mehr nur bei geklärter Lizenz.

**Vier Orte, vier Regeln:**

| Ort | Inhalt | Dauer |
|---|---|---|
| Bestand (Zwischenspeicher) | abgerufene Meldungen | Fristen oben; Leeren und Entzug wirken sofort |
| Eingang der Ablage | Blatt einer noch nicht abgeschlossenen Zuordnung | bis zur Zuordnung oder zum Löschen durch den Benutzer |
| Unterlage am Fall | ausdrücklich zugeordnetes Blatt, mit Prüfsumme | dauerhaft (Punkt 10) |
| Heimverzeichnis im Terminal | vom Benutzer kopierte oder umgeleitete Texte | dauerhaft, bis er sie löscht |

**Rechtestand (keine Rechtsberatung), getrennt von der Betriebsentscheidung in Abschnitt 1, Punkt 9:** DWD CC BY 4.0 mit Quellenvermerk. GDACS nennt im Feed „public domain“. Presseportal: persönliche Information und redaktionelle Verwendung, darüber hinaus nur mit Genehmigung; RSS wird dort nicht eigens geregelt. Bei WDR und NDR weist die frühere Sichtung auf Einschränkungen der Archivierung hin. Die übrigen sind **nicht geprüft**; das Feld `rechte` der Quellenliste nennt den Stand je Quelle. Quellenblätter nach `docs/quellen/` werden nachgeholt. Eine Nutzung über den privaten Gebrauch hinaus setzt sie voraus.

## 6. Leistung auf dem Laptop

Vorschlagswerte, zu messen in M1 und M3:
- Verarbeitung quellenweise nacheinander mit Rückgabe an die Ereignisschleife; kein Block über 50 ms.
- Liste höchstens 100 Zeilen auf einmal; Ebene mit einer einzigen GeoJSON-Quelle statt einzelner Marker.
- Ausgeschaltete Ebene und geschlossener Bereich verursachen keine Rechenlast. Der Start der Anwendung wartet nie auf Meldungen.

## 7. Umsetzung in Schritten

| Schritt | Inhalt | Windows |
|---|---|---|
| **M1** | Brückenoperation `feed`, Quellenliste, Lese- und Prüfteil, Speicher; Tests gegen lokale Ersatzserver mit aufgezeichneten Beispielen, keine Tests gegen echte Server | Abrufprobe je Quelle |
| **M2** | Ablage: Bereich Meldungen, Filter, Detail, Zuordnung zum Fall, Schalter im Profil | ja |
| **M3** | Kartenebene mit NINA, USGS, GDACS | ja, mit M2 |
| **M4** | `/feeds` und `feeds` im Terminal | mit M2 und M3 |
| **M5** | eigene Feeds, weitere Quellen, Eingrenzung EONET | später |

**M5 ist nicht begonnen.** Reihenfolge (Shadow, 24.12.2026): T6, M1 bis M4, danach Dokumentenarbeit (I2 bis I4 der Roadmap), dann Zustandsmodell und T7 bis T9. Die Kartenebene „CAM“ bleibt offen und ist durch die Meldungen nicht erledigt. Ein Ereignisprotokoll der Abrufe entsteht in M1 so, dass T8 es als Dienst `shadow-feed` lesen kann.

**Pflichttests M1:** fremde Kennung, URL im Auftrag, `http`, private und lokale Adressen, Weiterleitung nach innen, übergroße und entpackt übergroße Antwort, Zeitüberschreitung, HTML statt XML bei Status 200, `ENTITY`, Skript im Titel, `javascript:`-Link, vertauschte und ungültige Koordinaten, doppelte und geänderte Meldungen, Ausfall einer von mehreren Quellen, Abruf ohne Freigabe.

## 8. Entscheidungen vom 24.12.2026 und Folgen

Die drei zuvor offenen Punkte (Abruf, Kartenebene, Blaulicht) sind entschieden, siehe Abschnitt 1, Punkte 5 bis 7.

- **Quellen:** Die Umsetzung M1 enthält 73 statt der oben gemessenen 24. Maßgeblich ist `meldungen-quellen.js`.
- **Blaulicht:** Presseportal bietet je Bundesland einen eigenen Feed. Das ersetzt die Auswahl einzelner Dienststellen; die drei Länder sind vorausgewählt, die übrigen wählbar.
- **Aufbewahrung im Blaulicht 7 statt 14 Tage:** Vermisstenfahndungen nennen Namen, auch von Minderjährigen, und gelten nach Erledigung nicht mehr.
- **Mindestabstand und Validatoren** liegen in der Brücke; der Browser übergibt keine Kopfzeilen.

### Präzisierungen nach dem Konzeptreview vom selben Tag
- **Ende einer Warnung nur mit Beleg:** ausschließlich durch eine vollständig lesbare Liste, eine ausdrückliche Aufhebung oder Ablauf. Störung und unvollständige Listen sind keine Entwarnung; Ablage, Karte und `/feeds` nennen die letzte Bestätigung.
- **Widerruf** (Entzug, Leeren, Sperre) beendet einen Lauf in allen Fenstern endgültig. Eine manuelle Aktualisierung überstimmt die Abwahl nicht.
- **Aufbewahrung** hängt nur am Alter, nicht am Erfolg eines Abrufs.
- **Fall:** abweichend von Abschnitt 3 ein Textblatt über den Eingang statt der Art `Link` (hält Abrufzeit und Angaben fest).
- **Anzeigegrenzen** (100 Zeilen, 300 Kartenobjekte) sagen nichts über das Ende von Meldungen. Maßgeblicher Vertrag: `docs/meldungen.md` in der Umsetzung.
- **Vorauswahl und Rechte:** entschieden am 01.01.2027, siehe Abschnitt 1, Punkt 9.

## 9. Grenzen dieses Dokuments

Die Messung ist eine Momentaufnahme von einem Rechenzentrum aus. Sie belegt keine dauerhafte Verfügbarkeit. Shadow hat den Stand vom 24.12.2026 unter Windows geprüft und als einwandfrei gemeldet (01.01.2027); Messungen auf dem schwächeren Laptop (50-ms-Ziel, Datenmenge) stehen aus. Die Schnittstelle von NINA ist öffentlich erreichbar, eine offizielle Zusage für diese Nutzung wurde nicht gefunden.
