# HH – Digitale Orthophotos / Quellenblatt K6-0
Stand 12.12.2026 · Status: **Kandidat identifiziert; nicht aktiviert**. Basis main f3521e84075ac3cb04ae4e2ca0c5786454b99802, #153 integriert. Post-Merge-Gate 49013933634 vollständig grün. Leitfaden [K6-0/K6b](https://github.com/hinokop/ShadowTerminal/blob/e4ab3d7255450f4d955c1344ef8d55566c8519be/docs/k6-intelligence-umsetzungsleitfaden.md).

## 1. Katalog und Auswahl
- Bevorzugter Kandidat: amtliche **Luftbilder Hamburg – DOP Zeitreihe unbelaubt**, Jahrgang 2026 fest gebunden. Betreiber: Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung (LGV). Katalogversion vom 10.09.2026 listet Downloads für alle sieben Bezirke für 2026. Übergeordnete Zeitreihe umfasst nominell 0,20–0,30 m. AdV-MIS nennt Nachkorrekturen am 27.10.2026 für einzelne Bereiche der Jahrgangsdateien Bergedorf, Hamburg-Mitte und Harburg. Keine Aussage über Liveverfügbarkeit aller WMS-Kacheln.
- LGV bestätigt jährliche Frühjahrsbefliegung; separate Sommerdaten. Kein Livebild. Für 2026 ist TrueDOP20 in der Vergabe vorgesehen; daraus allein darf keine konkrete GSD oder TrueDOP-Eigenschaft der angefragten WMS-Kachel behauptet werden. Jahrgangs-/Layer-spezifische Auflösung und effektive Zoomgrenze noch zu bestätigen.
- Ältere Bezeichnungen HH_WMS_DOP/HH_WMS_DOP20 nicht als aktive Alternativen voraussetzen. Kombinierte Cache-Dienste mit BKG außerhalb Hamburgs ausdrücklich ausgeschlossen. Keine BKG-Ausweichquelle und kein automatischer Wechsel zu einem nicht qualifizierten Jahrgang.
- Aktualisierung: spätere Korrektur oder neuer Jahrgang als bewusste Datenversionsänderung, nicht als stilles „aktuell“.

## 2. Dienstvertrag – Nachweisstand
| Feld | Befund | Status |
|---|---|---|
| GetCapabilities | https://geodienste.hamburg.de/wms_dop_zeitreihe_unbelaubt?Service=WMS&Version=1.3.0&Request=GetCapabilities | amtlicher Metadatenlink bestätigt, XML nicht abrufbar in dieser Umgebung |
| Layer | dop_zeitreihe_unbelaubt | JOSM-/Editor-Katalog als Sekundärnachweis; aktuelle XML-Bestätigung offen |
| WMS | 1.3.0, EPSG:3857, PNG | JOSM-Referenz, keine eigene Liveabfrage bestätigt |
| Zeit | WMS-Time; feste Zeitscheibe 2026 | Dienstmetadaten bestätigen Zeitdimension, exakte vom Dienst angebotene Zeitnotation und Verhalten bei unzulässigem Jahr offen |
| WMTS | unbekannt | kein WMTS-Endpunkt qualifiziert |
| Fees/AccessConstraints | unbekannt auf Layer-Ebene | Capabilities auswerten, nicht aus Erreichbarkeit ableiten |
| CORS, HTTP-Header, Latenz, Fehlermeldungen, Bildgröße | unbekannt | Liveprobe erforderlich |
| Abdeckung | amtlicher Dienstkatalog nennt geografischen Anfragerahmen ca. 8.1045–10.3260 E, 53.3951–54.0277 N | Rahmen enthält Nicht-Hamburg-Flächen, keine Flächen-/Bildabdeckungsgarantie; Landespolygon aus kompatibler dokumentierter Quelle ergänzen, Inseln/Elbe prüfen |

Web-Zugriff auf veröffentlichte Katalogauszüge erfolgreich; direktes Öffnen des Capabilities-XML fehlgeschlagen. Zusätzlicher direkter curl-Abruf im Arbeitscontainer am 12.12.2026 mit DNS-Fehler (curl 6). Keine Antwortbytes, keine eigenen CORS-/Format-/CRS-/TIME-/Bildbelege. Der Dienst ist dadurch nicht als defekt nachgewiesen.

## 3. Rechte und Archivpolitik
Offizieller Katalog: dl-de/by-2-0, Namensnennung Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung (LGV). Datensatz-URI und Lizenzlink in Quellenvermerk aufnehmen; Bearbeitungen kennzeichnen. AdV-MIS weist zugleich auf abweichende geschlossene Lizenz für belaubt 2022/unbelaubt 2023 hin. Deshalb kein allgemeines Archivrecht für die Zeitreihe ableiten. Für exakt bestätigten offenen Jahrgang 2026 kann nach Prüfung des Layer-/Zeitvertrags das 30-Tage-Archiv gemäß K6a zugelassen werden; bis dahin keine Aktivierung und keine Speicherung. Keine Massenabzüge, keine Vorabdownloads. Festes Zeitargument ist Teil der Kachel- und Archividentität; Änderung einer Zeitscheibe muss einen anderen Key ergeben.

## 4. Umsetzungsschritte nach Qualifizierung
- GetCapabilities vollständig prüfen: benannter Gruppenlayer, vererbte CRS/Format/Dimension, angebotene Zeitwerte, Quellenvermerk und Bedingungen. Zeit nicht frei aus UI/Datei übernehmbar. K6a-Validator kennt bisher kein TIME: ausschließlich optionales festes Registerfeld für qualifizierten Jahrgang und exakter einmaliger Parameter, keine generische Freigabe beliebiger URL-Parameter. URL-Gate muss fehlenden, abweichenden und doppelten Zeitwert ablehnen. Negative Speicherprobe für nicht freigegebene Zeitwerte; unveränderte K6a-Baseline für fünf alte Quellen.
- Amtliches Landespolygon (nachweisbare Herkunft, Lizenz, vereinfachte Landesgrenze) ergänzen; Kandidaten innerhalb des Landesgebiets, außerhalb bisheriges Verhalten. Anfragerechteck ist keine tatsächliche Abdeckung. Keine neuen personenbezogenen Daten oder Quellen.
- Einzelne begrenzte Liveprobe unter normaler Onlinefreigabe: WMS 256x256, PNG/JPEG, Jahrgangsbindung, CORS unter file://, keine Zugangsdaten, keine Redirects. Tatsächlicher V2-Ladepfad liest via fetch/protocol; deshalb CORS auch für diesen Pfad relevant. Status, Zeit, MIME, Dekodierung, Größe und Fehlerantwort prüfen. Nicht aus Sekundärkatalogen ableiten.
- Getrennte synthetische K2-Fixtures für korrektes Raster, transparente Randkachel, XML-ServiceException mit HTTP 200, übergroße Antwort, Sentinel-Rückfall und Offline-/Widerrufsverhalten. K6c-Bytegrenzen nicht als bereits umgesetzt voraussetzen.
- Windows-Abnahme mit tatsächlichem Anbieter: Stadtgebiet, Elbufer, Landesgrenze, Inselabdeckung soweit angeboten; Zoom 15/17/19, visuelle Lagegenauigkeit, korrekte Jahrgangs-/Quellenanzeige und keine Verschlechterung bestehender Quellen. Fixture und Livebild getrennt dokumentieren. Nächstes Windows-Paket erst auf qualifiziertem, grünem Head.

## 5. Quellen (abgerufen als Katalogauszüge 12.12.2026)
1. [Transparenzportal HH, Version 10.09.2026](https://suche.transparenz.hamburg.de/dataset/luftbilder-hamburg-dop-zeitreihe-unbelaubt7) – Datensatz, Downloads 2026, Namensnennung.
2. [Umwelt.info, Dienst-Metadaten](https://md.umwelt.info/dataset/metaver-hh/2a60c6c0-e914-4b60-89b8-bebd2f0b5971) – WMS-Time, Capabilities-Link, Bounding-Box, Lizenz; ältere Dienstmetadaten, kein Beweis des aktuellen Zeitstands.
3. [AdV-MIS, Datensatz-Metadaten](https://www.distributions.informationgrid.eu/trefferanzeige?docuuid=86bbb89e-df36-4436-b394-913998629ba5&hvd=opendata_true&inspire=inspire_true&page=9&q=0&type=) – Download-/Lizenzangaben und Ausnahmejahrgänge, Hinweis 27.10.2026.
4. [LGV: Luftbilder/Orthophotos](https://www.hamburg.de/service/info/11851118/) – regelmäßige Frühjahrsbefliegung und Produktbeschreibung.
5. [JOSM-Katalog Germany Cities](https://josm.openstreetmap.de/wiki/Maps/Germany%20Cities) – sekundäre technische Parameter, kein aktueller Capabilities-/Livebeweis.
6. [GovData: dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0) – Lizenzbedingungen.

**Entscheidung:** keine Änderung am produktiven Register, bevor Capabilities, Zeitbindung und Nutzungsvoraussetzungen verifiziert sind. Post-Merge-Gate separat abwarten. Die Katalogprüfung ist abgeschlossen; offene technische Felder bleiben ausdrücklich unbekannt.

## 6. Begrenzte unabhängige Dienstprobe

12.12.2026: Post-Merge #153 vollständig grün. Erneuter Webabruf des Capabilities-Endpunkts fehlgeschlagen. Die amtlichen Katalogdaten bleiben zugänglich, bestätigen aber keine konkrete WMS-Zeitscheibe. Separater, auf den Entwicklungszweig und zwei Probedateien begrenzter GitHub-Actions-Lauf, kein reguläres Regressiongate: feste öffentliche LGV-HTTPS-Adresse, keine Zugangsdaten/Redirects, maximal drei Abrufe (Capabilities, nur bei explizit angebotener 2026-Zeitangabe eine 256er-PNG-Kachel, anschließend ein ungültiges Zeitargument als Negativprobe). Je Antwort höchstens 2 MiB, 18 s Transfergrenze; keine Bildarchivierung. XML ohne DTD/Entities, exakter Layer, vererbte CRS/Dimension, Formate, Lizenz-/Zugangsangaben, ausgewählte HTTP-Header einschließlich Origin null und PNG-Signatur/Abmessungen. Bericht und XML als kurzlebiges Artefakt, keine Kachelbytes. Kein produktiver Registereintrag. Ein erfolgreicher Workflow bedeutet nur ausgeführte Diagnose; report.status und tatsächliche Evidenz entscheiden. Vollständige Browserdekodierung, visueller Jahres-/Abdeckungsnachweis und Rechteentscheidung bleiben offen. Probe aus dem Branch vor einem Produkt-PR entfernen (keine Änderung an main-CI); keine weitere Vollregression für diese reine Qualifizierung. Syntaxprüfung durch Python im Lauf ausstehend.
