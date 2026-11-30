# K5 – Geometrie- und Messvertrag (Entwurf zur Entscheidung)

Stand 30.11.2026, Basis main `978ecb876af1d127a795c134c7011ae1b70093a5` (Merge #143). K1–K4 in #142 integriert; Nacharbeit #143 auf Head 423b377 Geospatial 36/36, Standard 147/147 bestätigt. Post-Merge-CI von #143 separat verifizieren. Branchbereinigung auf Nutzerentscheidung zurückgestellt, kein Entwicklungsblocker.

**Status:** Planung, kein Produktionscode und keine neue Datenmigration in diesem Dokument. Ziel: einen gemeinsamen, rendererunabhängigen Geometrievertrag vor der Implementierung festlegen. Beschränkungen, Namen und Grenzwerte unten sind Vorschläge, keine bereits bestätigte Produktentscheidung.

## 1. Bestandsvertrag (tatsächlicher Code auf der Basis)

| Pfad | Bestehende Semantik / Änderungspunkt |
|---|---|
| index.html:1223–1250, 1254 ff., 2441–2487, 2517, 3844–3865 | PROFIL v1, zonen[], ZO-Kennung monoton; ll=[Breite,Länge], r in Metern; Anlage 200 m, Radius-Auswahl 50/100/200/300/500/1000/2000 m. Import prüft derzeit nur ID/ll grob und vergleicht JSON; Profil-Export v1, ältere Loader akzeptieren ausschließlich v1. |
| karte-modul.js:576, 743 ff., 863, 1039, 1467 ff., 1589 ff., 1855 ff. | Zugangsgefiltertes Modell, SVG-Kreis, Radius-/Positionsinspektor, eigener Zonentext, Ein-Klick-Anlage, zwei Messpunkte, sphärische Haversine-Distanz (R=6371 km). Alte Straßen-/Fahrzeitangabe ist eine Faustformel, kein Routing. |
| karte-v2-renderer.js:60–120 | MapLibre-Konvertierung [lon,lat], geodätischer Kreis (64 Segmente), Radius <= 1 000 000 m, Mercator-Grenze 85.051129°, gemeinsame Trefferregistry; mess bisher höchstens zwei Punkte. |
| karte-v2-oberflaeche.js:108, 132, 180 ff. | Werkzeug-/Suchzustand, ausschließliche Klickmodi, Messanzeige. |
| terminal-intel.js:51, 178–182, 243; profil-modul.js; terminal-exporte.js | Zonenindex mit Radius, coordinates aus ll, record aus eigeneZoneText (EN); map/open und verwaltete Exporte nach ID/Zugang. |
| recherche-modul.js:335, 370–413; fall-modul.js:57; docs/datenvertrag.md:89–112 | Dossier-Zonen zeigen Radius, Fall zeigt Zonen über Unterlagenbezug. Fallpaket v1 enthält Recherchematerial, nicht Pins/Zonen; Profil-JSON enthält Kartenobjekte, keine Belegdateien. |
| arbeitsstand-modul.js:1–43 | Kamera und Objekt-ID, kein Entwurf oder Messverlauf im Arbeitsstand. |

Folgerung: Nicht nur den Polygonlayer ergänzen. Eine Geometrieänderung betrifft auch Import, Datenvalidierung, Zugangsprüfung, Auswahl, Textausgabe, Exporte und beide Renderer. Ein Kreisradius als Platzhalter für beliebige Flächen wäre fachlich falsch. Fallpakete nicht stillschweigend erweitern.

## 2. Empfohlener Datenvertrag (D1/D2)

Bestehende Kreise bleiben **byte-/feldkompatibel**: `{id:"ZO-014",ll:[52.5,13.4],r:200,...}`. Kein Pflichtfeld nachrüsten, keine Neunummerierung. Neue freie Radien verwenden dieselbe Kreisstruktur. Für andere Flächen zusätzlich ein versioniertes Geometriefeld; Beispiel (synthetische Koordinaten):

```json
{
  "id": "ZO-015",
  "name": "Testfläche",
  "ll": [52.505, 13.405],
  "geometrie": {
    "v": 1,
    "typ": "rechteck",
    "ecken": [[52.5, 13.4], [52.51, 13.41]]
  }
}
```

- `geometrie` abwesend = Alt-/Kreisvertrag mit positivem endlichem `r`. Kein doppeltes Geometriefeld bei Kreisen in K5. `geometrie.v:1,typ:"rechteck"` = Südwest/Nordost, achsenparallel zu Breite/Länge (keine Rotation in der ersten Ausbaustufe). `typ:"polygon"` = `punkte:[[lat,lon],...]`, ein einfacher Außenring, ohne doppelten Schlusspunkt. Rechteck kann später bewusst in Polygon umgewandelt werden; keine automatische Umwandlung.
- `ll` bleibt abgeleiteter Referenzpunkt für alte Navigation/Inspektor, bei Rechteck der Mittelpunkt, bei Polygon deterministischer innerer Punkt (bei fehlender numerisch stabiler Lösung definierter Randpunkt, sichtbar als Referenzpunkt und nicht als Schwerpunkt). Er wird aus Geometrie neu bestimmt, nicht als zweite unabhängige Quelle akzeptiert. Zentrieren soll Fläche vollständig einpassen; Karte/Terminal springen zum Objekt und erhalten Auswahl. Keine erfundene Radiuszahl bei Nichtkreisen, `r` fehlt dort.
- Gemeinsame Eigenschaften (id, name, dossier, unterlagen, notiz, t, stand, standBemerkung, importVon/importName) behalten Bedeutung. Zonen bleiben Flächenobjekte, keine PIN-IDs. Keine neue ID-Art ohne Entscheidung.
- **Linien:** Empfehlung D1: zunächst frei editierbare Mehrpunktlinie als Messwerkzeug; keine automatisch gespeicherte Zone. Falls dauerhafte Linien/Wege erwünscht, vor Implementierung separates Objekt-/ID-/Verknüpfungsmodell entscheiden (Alternativen: neue ID-Art oder bewusst erweiterte ZO-Semantik mit Typfilter). Keine Linie als Fläche darstellen.
- **D2 – Speicher- und Exportversion:** Alte Profil-JSON v1 vollständig lesbar. Empfohlen: lokale Schemaweiterentwicklung mit expliziter Version 2 und vor jeglichem Schreiben geprüftem Loader/Sperrpfad; Export v1 nur bei vollständig v1-kompatiblem Inhalt, sonst v2 mit eindeutiger Versionskennung. Alternative: lokale v1 mit erweiterbaren Records, aber nur nach Nachweis einer sicheren Altversionsgrenze. Alte App ignoriert lokale v!=1 und kann anschließend frisches Profil speichern (index.html:1223 ff.); deshalb niemals neues Profil mit altem Programm im selben Profilordner öffnen. Vor erster Migration/erstem neuen Shape vollständige Rohsicherung des alten Profils, Schreibsperre bei unbekannter/defekter Version, atomare Übernahme bzw. Rollback bestehender Zustands-/Profilpfade. Kein stiller Rückfall auf leeres Profil. Eine v2-Datei muss von v1-Import abgelehnt werden, statt neue Geometrie zu verlieren. Keine Migration in dieser Planungsrunde; K5a soll zunächst reine Geometriefunktionen ohne Persistenz liefern.

## 3. Geometriekern / Validierung (D3)

Vorgeschlagenes lokales, reines Modul `karte-geometrie.js`: normalisieren/validieren, Referenzpunkt/Bounds, Fläche/Umfang/Länge/Winkel, Konvertierung in Renderer-Geometrie. Keine DOM-, Profil-, Netzwerk- oder Anbieterabhängigkeit. Rendering, Import und Aktionen rufen denselben Validator auf; keine UI-only-Validierung. Keine neue Geometrie-Bibliothek ohne Bedarfsnachweis.

- WGS84-Koordinaten, intern [lat,lon], GeoJSON [lon,lat] ausschließlich an Renderergrenze. Zahlen exakt typgeprüft, endlich; keine coercion von null/String/NaN. Mercatorgrenze für neue Geometrie, Longitude in [-180,180]. Altdaten unverändert aufbewahren und verständlich als nicht darstellbar melden; nie durch Clamping verlagern. Kreisgrenze bis 1 000 000 m wie vorhandener Renderer, freie Radien zunächst 1–1 000 000 m (Vorschlag), Presets bleiben; ganzer Ring muss darstellbar sein.
- Rechteck: zwei strikt verschiedene Breiten und Längen, Südwest/Nordost normalisiert; kein Nulldimension. Polygon: 3–256 verschiedene Eckpunkte, mindestens drei nicht kollineare, keine Nullkanten, Wiederholungen, Selbstkreuzung oder Selbstberührung; begrenzte Eingabegröße vor teuren Prüfungen. Schließpunkt wird ausschließlich für den Render-Ring ergänzt. Kanonische Orientierung und Startpunkt nur für Vergleich/Import festlegen, nicht Benutzerentwurf unbemerkt umsortieren. Keine Löcher/MultiPolygon oder Datumsgrenzen-übergreifende neue Rechtecke/Polygone in erster Stufe; solche Entwürfe mit verständlicher Meldung ablehnen, keine falsche weltweite Fläche. Bestehende Kreis-/Sichtungsring-Semantik bleibt erhalten.
- Maße horizontal auf einer Kugel mit R=6 371 000 m (bisheriger Distanzvertrag), keine Geländehöhen-/Straßenentfernungen. Für Polygon/Polyline kürzeste Großkreisabschnitte; Darstellung durch begrenzte geodätische Zwischenpunkte, bei Geometrien mit Weltumbruch erst nach ausdrücklich geprüftem Vertrag. Rechteckkanten entlang Breiten-/Längenkreisen, konsistente sphärische Bandfläche/-umfang. Kreis sphärische Kreisfläche/-umfang; keine Pixelmessung in geneigter Karte. Fläche eines einfachen Polygons mit orientierter sphärischer Flächenberechnung, klarer Umfang; Selbstschnittprüfung muss dieselbe Kanteninterpretation berücksichtigen. Keine scheinpräzisen Zahlen (m/km, m²/ha/km²). Winkel: Anfangspeilung geografisch Nord 0° im Uhrzeigersinn, separat Innen-/Drei-Punkt-Winkel 0–180°, bei identischen/antipodalen Punkten kein willkürlicher Winkel. Referenztests gegen analytische Werte und unabhängige numerische Vergleichsfälle, Toleranzen explizit dokumentieren.

## 4. Bedien- und Zustandsvertrag (D4)

- Bestehendes Zone-Werkzeug wird zu Wahl Kreis / Rechteck / Polygon; Circle-Schnellanlage 200 m nach bisherigem Muster optional beibehalten, neue benutzerdefinierte Geometrie immer Vorschau + explizit Speichern. Kreis: Mittelpunkt und Radius numerisch oder zweiter Klick. Rechteck: zwei gegenüberliegende Ecken. Polygon: klickbare Punkte, letzter Punkt zurück, Fertigstellen, Validierung vor Bestätigung. Vorschläge, kein erzwungener Workflow mit vielen Klicks für einfache Kreise.
- Editieren aus Objektinspektor: lokale Draft-Kopie mit eigenen Bearbeitungspunkten, Verschieben von Ecken, ggf. Punkt hinzufügen/entfernen, Koordinaten direkt eingeben, Speichern/Abbrechen. Erst beim bestätigten gültigen Save eine gemeinsame autorisierte Aktion mit stabiler ID; erneute Zugriffskontrolle auf aktuelles Objekt/Dossier, stale Revision/Draft bei Fremdänderung verwerfen. Ein Änderungsprotokolleintrag; Erfassungs-/Prüfstand nicht automatisch als neue fachliche Prüfung markieren. Ungültige Geometrie, Sperre oder Speicherung fehlgeschlagen: keine teilweise Änderung.
- Priorität von Dossier-/Sichtungs-/Fall-Platzierung, Pin, Zone und Messen bleibt eindeutig, keine unbeabsichtigte Pinanlage/Zoneauswahl. ESC zuerst aktives Werkzeug/Entwurf abbrechen, danach Vollbild. Stil-/2D-/3D-Wechsel erhalten den Entwurf bei gleicher berechtigter Sitzung; Modulwechsel, Sperre, Import, Reset und Arbeitsstandwechsel verwerfen ihn kontrolliert. Nicht in PROFIL/Arbeitsstand speichern. Keine Hintergrund-Netzanfragen für Editieren oder Messen.
- Messwerkzeug separat: Zwei-Punkt-Distanz wie bisher, Mehrpunktlinie (Abschnitte + Gesamtlänge), Fläche (geschlossener Polygonentwurf), Radius, Peilung/Winkel und Koordinateninspektor. Messung ist temporär; keine automatische Persistenz, kein Protokolleintrag pro Klick. Bestehende Snap-Semantik zu tatsächlicher autorisierter Position erhalten; nicht an visuell versetzte Marker einrasten. Keine neue Routingquelle; vorhandene Straßen-/Zeitfaustformel nur klar als Schätzung, nicht in Flächen-/Linienwerkzeugen wiederverwenden. Messanzeigen in 2D/3D identisch. D4: Vorschlag Werkzeugwahl ohne zusätzliche große dauerhaft sichtbare Leiste.

## 5. Integrationsvertrag (D5)

- Gemeinsames zugangs- und ebenengefiltertes Modell liefert tiefe Geometrie-Kopie (keine Mutation verschachtelter Koordinaten durch SVG/MapLibre); dieselbe renderKey/ZO-ID. Flächenfüllung/Kante, Auswahl, Überlagerung, Hit-Test, lokale Suche und Lagebox. SVG-Rückfall zeichnet dieselben Flächen mit lokaler Projektion; kein heimlicher Netzwerkabruf oder Rückfall auf erfundenen Radius. Sichtungsunsicherheit bleibt eigener Layer und kein ZO-Objekt. Bestehende räumliche Hilfen, die r benutzen, auf Geometrieprüfung oder nachgewiesenen historischen Totpfad untersuchen; keine Reaktivierung alter Missionslogik.
- Inspector, Dossier/Unterlage/Fall zeigen Typ + passende Größe und Referenzposition, nicht Radius bei Polygon. `map ZO-nnn` zeigt Geometrie/Objekt, `open ZO-nnn` weiter verknüpftes Dossier. `map zones` bleibt Flächenliste; keine Änderung von map pins.
- `/intel/geospatial/zones/<ID>/record` liefert Typ, Fläche, Umfang und relevante Koordinaten in EN; `coordinates` klar Referenzpunkt, zusätzliche Datei `geometry` nur falls Vertragsentscheidung (maschinenlesbare lokale Geometrie, read-only, zentraler Zugriffsschutz). Kreistext/TXT für Altbestand unverändert, auch englisches record. Nichtkreis-TXT deutsch: Kennung, Form, Referenzpunkt, vollständige Ecken, Maße, Notiz/Prüfstand wie bisher. Vorhandene historische TXT-Kopien nicht überschreiben, verwaltete Exportversionen und Zugangsschutz beibehalten. Keine neue externe Exportdateiart ohne Entscheidung.
- Profilimport: Validierung vor Mutation; gültige Alt-/Neugeometrie vollständig erhalten; fehlerhafte neue Geometrie nicht als Kreis interpretieren, Fehler mit ID ohne unnötige private Inhalte melden. Gleiches Objekt bei erneutem Import ohne Duplikat; Konflikt erhält neue ID gemäß bestehendem Vertrag, vollständige Geometrie und remappte Dossier-/Unterlagenbezüge; deterministischer Vergleich über kanonische Geometrie plus restliche bestehende Felder. Sperre und Lösch-/Resetpfade einschließlich Exportreste nachprüfen.
- **Fallpaket D5:** Empfehlung: v1 bleibt wie bisher auf Recherchematerial beschränkt. Geometrien im Profil-JSON, Fallansicht und Verknüpfungen funktionieren weiter lokal; keine stillschweigende Erweiterung des Austauschformats. Wenn gezielter Austausch von Kartenobjekten im Fallpaket gewünscht: separater v2-Vertrag (nur ausdrücklich zugehörige, zugängliche Objekte; Prüfsummen/Manifest, eindeutige ID- und Unterlagenremaps, vollständige Vorprüfung, atomarer Import/Rollback, v1 weiterhin lesbar). Dies erfordert zusätzliche Freigabe und ist keine Voraussetzung für Geometrie- oder Messwerkzeug.
- Gesperrte Zonen samt Eckpunkten, Bounds, Geometrie, Mess-Snap und Export-/Suchtreffern in allen Pfaden ausschließen; private Inhalte niemals in Providerparametern oder Diagnosen. Export vor und nach asynchroner Arbeit erneut autorisieren. Neuer Geometrie-Entwurf darf nicht als Renderer-Hit für andere Aktionen erscheinen.

## 6. Umsetzung in abnahmefähigen Paketen

| Phase | Ergebnis / Gate |
|---|---|
| K5a | Reiner Geometriekern + deterministische Node-Tests (keine Persistenz/UI), Validator und Messwerte, Alt-Kreis-Kompatibilität. |
| K5b | Profilvertrag/Import/Export, gemeinsame autorisierte Aktionen + Render-Modell, MapLibre und SVG-Darstellung von Flächen, stabiler Kamera-/Treffervertrag. Keine neue UI vor validiertem Vertrag. |
| K5c | Zone-Werkzeuge und Inspektor, interaktive Vorschau/Abbruch/Editieren, bestehende Schnellanlage und Protokoll; Windows-Paket für zusammenhängende GUI. |
| K5d | Messwerkzeug Mehrpunkt, Fläche, Radius, Winkel/Koordinaten; gleiche Werte 2D/3D, keine Persistenz. |
| K5e | Dossier-/Fall-/Terminal-/TXT-Parität, Integrations- und Zugriffsschutzregressionen, Profil-Import-Roundtrip und ggf. ausdrücklich freigegebene zusätzliche Austauschformate. |
| K5f | Unabhängige Reviews, echte Windows-Abnahme (frisches Testprofil und gesicherte Kopie alter Profile), Gesamt-CI, separate Mergefreigabe. |

Tests je Phase: positive und negative numerische Fälle; ungültige Typen/Ringe/Bounds/Datumsgrenze/Maximalzahl; Präzisionsreferenzen; Alt-Kreis-Exporte unverändert; echte produktive parameterlose Browserpfade und SVG-Rückfall; Speichern/Abbrechen, stale Objekt/Sperre, Moduswechsel, Verknüpfungen und IDs; keine nicht autorisierten Koordinaten; keine unerwarteten Provider- oder Renderer-Neuaufbauten; keine Verluste/Teilimporte bei Speicherausfall. Bestehende 36/147 Tests bleiben erhalten. Keine Änderung der bekannten Fehlerlisten/Timeouts, keine Browser-/Windows-Ergebnisse vortäuschen. Bündelung logisch zusammengehöriger Arbeiten, nicht unnötig einzelne CI-Läufe.

## 7. Entscheidungen vor Implementierung

D1: ZO nur für Flächen; Linien zunächst temporäre Mehrpunktmessung oder zusätzlich dauerhaftes Linienobjekt? Empfehlung: erst temporär, dauerhaft separat.
D2: Format-/Sicherungsgrenze wie §2, kein Downgrade mit demselben Profil. Empfehlung: sichere Versionierung vor persistenter neuer Geometrie.
D3: Achsenparalleles Rechteck, einfacher Polygonring, 256 Punkte, freie Radien 1–1 000 000 m, neue antimeridianübergreifende Flächen zunächst abgelehnt. Empfehlung: ja, Erweiterungen später.
D4: Schnelle Kreis-Anlage erhalten, neue komplexe Geometrien ausdrücklich bestätigen; Werkzeug- und Entwurfsvertrag §4. Empfehlung: ja.
D5: Fallpaket v1 unverändert; geometrischer Austausch per Profil-JSON, optional später Fallpaket v2; neue geometry-Datei unter /intel nur bei Bedarf. Empfehlung: keine Austauschformaterweiterung in K5 ohne ausdrückliche Entscheidung.

Diese Entscheidungen sind vor Implementierung abzustimmen; die jetzige Mergefreigabe von #143 ersetzt sie nicht. K5a kann nach Bestätigung als erste zusammenhängende Implementierung folgen. Weitere Low-Befunde aus #142 (Bildspeicherbudget, Alt-CDN, etc.) bleiben Backlog.
