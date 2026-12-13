# Deutschlandweite Geodaten- und Quellenentwicklung (K6-DE)

**Stand:** 10.12.2026 · verbindliche Erweiterung des langfristigen Produktziels auf Wunsch von Master Wayne.  
**Basis:** integrierter B1-Stand 6526b9b, UX-Stand 90e6b52, [Codex-Gesamtreview vom 10.12.2026](https://github.com/hinokop/ShadowTerminal/blob/f7984216052c76aad1eb6bb160500d37dec3e253/docs/review-2026-12-10/README.md).  
**Status:** Planung. Keine neue Anbieter-, Netzfreigabe, Datenmigration oder Produktimplementierung durch dieses Dokument.

## 1. Ziel und Stellung in der Roadmap

Shadow Terminal soll Deutschland auf der Karte schrittweise so hochwertig und flächendeckend darstellen, wie es belastbar verfügbare, rechtlich nutzbare und technisch tragfähige Daten erlauben. Die Bundesländer bilden die organisatorische Einheit für Quellenqualifikation, Abdeckung, Versionspflege und Abnahme, nicht eine neue, permanent eingeblendete Bedienebene. Die zugrunde liegende Karte bleibt durchgängig; Landesgrenzen sollen keinen unnötigen Stil-, Zoom- oder Navigationswechsel verursachen.

Die bestehenden Arbeitsphasen bleiben bestehen: zunächst Stabilisierung der von Codex reproduzierten Ablagekonkurrenz und der Karten-Testlücke, danach UX/Einzeldossieraustausch vollständig abschließen, dann K6. Der Einstieg in K6 erfolgt mit dem Hamburger Orthofoto-Piloten und Berlin/NRW als Referenzen. Public Video Intelligence, T6–T9, RSS/Dokumente, Analyse, T10 und optionale Erweiterungen behalten ihre Reihenfolge. K6-DE ist ab K6 ein langfristiger **begleitender Entwicklungsstrang**, keine zusätzliche Voraussetzung dafür, mit sämtlichen 16 Ländern fertig zu sein, bevor Phase 3 beginnen darf. Einzelne Regionalpakete zwischen den Intelligence-Meilensteinen bündeln; keine parallelen unkoordinierten Änderungen am gemeinsamen Karten-/Speichervertrag.

## 2. Qualitätsbegriff

„Beste Daten“ bedeutet nicht automatisch die kleinste Pixelgröße. Priorität haben der tatsächliche Recherchewert und die belastbare Nutzbarkeit:

| Dimension | Nachweis |
|---|---|
| Auflösung | Nominelle Bodenauflösung (GSD) und visuell nachgewiesene nutzbare Detailstufe; native Bildinformation vs. Überzoom und getrennte Vektorlabels |
| Aktualität | Aufnahmezeit/Datensatzjahr, Veröffentlichungszeit und Prüfdatum getrennt; unbekannte Zeiten als solche kennzeichnen |
| Räumliche Abdeckung | Dokumentiertes tatsächliches Gebiet, Rand-/Wasser-/Datenlücken, keine bloße Bounding-Box als Beleg |
| Lagegenauigkeit | Offizielle Angaben, Vergleich mit geeigneten Referenzobjekten; Bild/Overlay-Versatz beurteilen, keine Messgenauigkeit aus Pixelgröße ableiten |
| Recht | Originallizenz, Attribution, zulässige Darstellung, Cache-/Speicherrecht und weitere Bedingungen |
| Betriebsfähigkeit | Reale Erreichbarkeit, CORS/Referer, regulärer file://-Starter/Windows, Zoom-/Formatgrenzen, Abbruch und Rückfall |
| Ressourcen | Tatsächliche Bytes, Latenz, sichtbare Fläche, GPU-/RAM-/Cachebudget; Qualität darf keine unbeschränkte Last verursachen |

Amtliche, offen lizenzierte Geobasisdaten bevorzugt prüfen; andere öffentliche Quellen nur bei nachvollziehbar höherem Nutzen und tragfähigen Rechten. Je Datentyp und Gebiet geeigneten Anbieter wählen, nicht pauschal einen Sieger für alle Zwecke. Kein garantierter Auflösungs- oder Aktualitätswert für ganz Deutschland, keine ungeprüfte Live-Qualitätsbehauptung. Bei Konflikten zwischen Aktualität und Auflösung beide Eigenschaften sichtbar halten, bewusste Auswahl ermöglichen. Die automatische Auswahl verwendet ausschließlich qualifizierte und freigegebene Quellen.

## 3. Datenebenen (Ausbau nach Nutzen)

1. **Fundament:** hochwertige amtliche Orthofotos/Luftbilder, verlässliche Basiskarte, Straßen-/Orts-/Gebäudeinformationen und administrative Grenzen, soweit zulässig und verfügbar. Bestehende Datenquellen/Offlinekarte nicht vorschnell ersetzen. Keine Gebäudedetails aus niedrig aufgelösten Bildern erfinden.
2. **Kontext:** Gelände-/Höhenmodelle, Geländedarstellung, geeignete Gebäudegeometrien oder 3D-Daten, Gewässer und relevante öffentliche Infrastruktur. Separater Qualitäts-/Lizenznachweis je Datensatz; 3D erst nach konkretem Bedarf und Performance-Nachweis. Nicht jede Ebene standardmäßig anzeigen.
3. **Regionale Intelligence:** kuratierte öffentliche Stadt-, Landschafts-, Hafen- und Wetterpanoramen, amtliche/regionale RSS- und Informationsquellen, öffentliche Warn- und Wetterangebote. CAM-/RSS-Verträge der jeweiligen Roadmap-Phasen gelten unverändert. Kein Scraping privater Kameras, keine Suche nach exponierten Geräten, keine Identifizierung oder Verfolgung von Personen/Fahrzeugen, keine Umgehung von Zugriffsbeschränkungen, kein automatisches Archivieren von Streams. Öffentlich angebotene Wiedergabe allein bedeutet keine Embed- oder Speichererlaubnis.
4. **Recherchebezug:** Quelle, Zeit, räumliche Zuordnung, eigene Notiz, Dossier-/Fallbezug nach den bestehenden Rechte- und Integritätsverträgen. Öffentliche Kartenquellen bleiben von internen Dossier-/Pin-/Sichtungskennungen getrennt; kein automatisches Verknüpfen nach Ortsnähe. Keine Übertragung von Dossierdaten an Anbieter.

## 4. Länderregister und mögliche Ausbauwellen

Die Reihenfolge nach dem Pilot ist eine Arbeitspriorisierung (kein behauptetes Ranking der Datenqualität). Regionale Nutzbarkeit, überprüfte Quellenlage, Rechte, Abdeckungsgewinn und Aufwand können die Wellen ändern. Alle Länder sind erfasst; tatsächliche Quellen werden erst bei Qualifizierung eingetragen.

| Welle | Bundesland | Code | Ausgangspunkt / Status |
|---|---|---|---|
| Pilot | Hamburg | HH | Priorität: amtliches Orthofoto qualifizieren. Review belegt Sentinel-2-Fallback, keine verifizierte neue Quelle. |
| Pilot | Berlin | BE | TrueDOP2024 im geprüften Katalog, Referenzabnahme erneuern. |
| Pilot | Nordrhein-Westfalen | NW | DOP10 im geprüften Katalog, Referenzabnahme erneuern. |
| 1 | Brandenburg | BB | DOP20 im bestehenden Katalog; Abdeckung/Datum/Grenze zu Berlin praktisch prüfen. |
| 1 | Rheinland-Pfalz | RP | DOP20 im bestehenden Katalog; Abdeckung/Datum praktisch prüfen. |
| 1 | Schleswig-Holstein | SH | Kandidaten ermitteln, Anschluss an Hamburg und Küsten-/Wasserfälle. |
| 1 | Niedersachsen | NI | Kandidaten ermitteln, Anschluss an Hamburg/Bremen/NRW. |
| 1 | Bremen | HB | Kandidaten ermitteln, Stadtstaat/Umgebung als Grenztest. |
| 2 | Hessen | HE | Kandidaten ermitteln, Übergänge zu NRW/RP prüfen. |
| 2 | Saarland | SL | Kandidaten ermitteln, Rand-/Grenzabdeckung prüfen. |
| 2 | Baden-Württemberg | BW | Kandidaten ermitteln. |
| 2 | Bayern | BY | Kandidaten ermitteln. |
| 3 | Mecklenburg-Vorpommern | MV | Kandidaten ermitteln, Küsten-/Wasserfälle. |
| 3 | Sachsen-Anhalt | ST | Kandidaten ermitteln. |
| 3 | Sachsen | SN | Kandidaten ermitteln. |
| 3 | Thüringen | TH | Kandidaten ermitteln. |

Bestehender Quellenkatalog auf 6526b9b: [karte-v2-quellen.js](https://github.com/hinokop/ShadowTerminal/blob/6526b9b4cc7279bbbc82e13add5826685855159c/karte-v2-quellen.js). „Im Katalog“ besagt nur konfigurierte Kandidaten, nicht erneut live qualifizierte Anbieter. Die Wellen sind bewusst zusammenhängend für Ländergrenztests gewählt; kein Zwang, sämtliche Länder einer Welle in einem Commit zu implementieren. In späteren Phasen können neue geprüfte Video-/RSS-Kandidaten für bereits bearbeitete Länder ergänzt werden, ohne deren Rasterintegration neu zu öffnen.

## 5. K6-DE-Pilot und gemeinsamer Vertrag

Hamburg zuerst als vollständiger vertikaler Schnitt: amtlichen Datensatz und Originalbedingungen prüfen, GSD/Zeiten/echte Abdeckung erfassen, Integrationsweg festlegen, am Brooktorkai und einem Rand-/Wasserfall im regulären Starter praktisch abnehmen. Berlin und NRW als Vergleichsregionen. Keine neue Bildquelle auf der Grundlage eines unbestätigten Endpunkts. Review meldet HTTP CONNECT 403 im Cloud-Proxy; daraus folgt weder Nichterreichbarkeit in Windows noch ein Nutzungsrecht.

Jede neue Quelle erhält im gemeinsamen Quellenvertrag eine stabile ID, Datentyp, Betreiber und Originalnachweis, Datensatzversion, Geometrie des tatsächlichen Geltungsbereichs, Koordinaten-/Transportformat, native Zoomgrenzen, nominelle Auflösung, Rechte/Attribution, Aktivierungsstatus, tatsächliche Verfügbarkeit, Cachevertrag und Prüfdatum. Katalog, Auswahl, Decoder, Schlüssel, Ablauf und Sperr-/Widerrufsverhalten aus gemeinsam validiertem Vertrag ableiten; nicht für jedes Land neue Sonderpfade kopieren.

Kartenautomatik: qualifizierte beste passende Quelle im aktiven Maßstabsbereich, klarer Rückfall bei Lücke oder Fehler. Kurzer Bildquellenhinweis nahe der Auswahl (Datensatz, Jahr/Zeitraum, Auflösung, ggf. Überzoom); technische Abruf-/Cachezahlen nur bei Bedarf. Sichtbare Fläche und erfolgreiche Einzelkachel getrennt beurteilen. Zeitlich/räumlich begrenzte Fehlersperren, Abbruch statt Hintergrundretry ohne Nutzung. Eine Multiquellen-Komposition/nahtlose Mosaiklösung nur nach belegtem Bedarf und eigenständiger Abnahme; in der ersten Stufe Einquellenlösung erhalten.

Cache: Bytebudget für persistente und temporäre Daten, Eintragsgrenze, Ablauf, zulässige Speicherung je Quelle, begrenzte Eingangsgröße vor/während Dekodierung. Dossier-/Belegspeicherung hat Vorrang; Cachefehler darf Recherche nicht beschädigen. Kein Download aller Landesdaten, kein ungefragtes Prefetching, keine daueraktive Videoebene. Bundesland dient als Filter für Quellenkatalog und optional gespeicherte Arbeitsansichten, nicht als zusätzlicher großer Kartenoverlay. Quellenmanager nur bei bewusstem Öffnen; Standardkarte ruhig, Pins/Zonen/Sichtungen unverändert.

## 6. Wiederholbare Abnahme pro Länderpaket

- Datiertes Quellenblatt mit offiziellen Nachweisen, Lizenz/Attribution, Abdeckung, Datenstand und erlaubtem Speichervertrag.
- Deterministische lokale CI-Fixtures mit bekannten Bildern, Grenz-/Lücken-/Überzoomfall, Fehlantwort, Rückfall, Abbruch, keine unbeabsichtigten HTTP-Abrufe ohne Freigabe. Rendererfolg und Markerposition ausdrücklich prüfen; bloßer Screenshot und Exit 0 reichen nicht.
- Reale Sichtstichprobe im normalen Windows-Starter: Gebäude-/Quartier-/Stadtmaßstab, Referenzpunkt im Kerngebiet, Rand, Nachbarland und ggf. Wasser. Screenshot mit Datum, ausgewählter Quelle, Zoom und bekannter Einschränkung; reale Quelle nicht mit Fixture verwechseln.
- Leistung auf benannter Hardware mit identischer Szene, Schwenken/Zoom/Neigen, Rückkehr aus anderen Modulen, Speicherbudget und WebGL-Verlust/SVG-Rückfall. Kein Rückbau bestehender K5-Mess-/Geometrie- und Sperrverträge.
- Kontrolle: Dossiermarker, Pins, gekoppelte Sichtungen, Zonen, Messpunkte und Fallbezüge unverändert; Offline- und Zugriffsgrenzen erhalten. Keine ungeprüfte Migration.
- Status je Land/Datentyp: offen → Kandidat → technisch/rechtlich qualifiziert → CI bestanden → reale Abnahme → gepflegt. Kein „vollständig“ ohne benannten Abdeckungs- und Qualitätsnachweis. Anbieteränderungen später gezielt nachprüfen; keine permanente automatische Prüfung ohne gesonderten Auftrag.

## 7. Bezug zum Codex-Review

Die konkrete Ablagekonkurrenz (v1/v2) und die CI-Testlücke werden vor UX-Live-Integration in einem eigenen Stabilisierungspaket behandelt. Hängende Wetterabfragen und ungültige Werte vor K6 beheben, Raster-Cache/Bytebudget, Fehlersperren, Zonenskalierung und Quellenqualität in K6 gezielt einplanen. Den Kartenreview als Prüfgrundlage erhalten; kein pauschaler Rendererumbau. Virtuelle Dienste und kausale Journalereignisse bleiben in den Terminalphasen, getrennt von tatsächlichen Quellen. Für jede Implementierung eigenes Gate und ausdrückliche Mergefreigabe.

[Post-K5-Roadmap](post-k5-intelligence-roadmap.md) · [Regionaler Pilot](k6-quellenpilot-berlin-nrw-hamburg.md)
