# K6 und Intelligence-Phasen – Umsetzungsleitfaden (Claude)

**Stand:** 10.12.2026 · Ergänzung zu [Post-K5-Roadmap](post-k5-intelligence-roadmap.md), [K6-Quellenpilot](k6-quellenpilot-berlin-nrw-hamburg.md) und [K6-DE](k6-deutschland-ausbau.md).
**Basis der Codeangaben:** main `6526b9b` (B1 integriert). Stabilisierung (#149) und UX-Stand `90e6b52` sind nicht eingearbeitet; Zeilenangaben vor Umsetzung neu prüfen.
**Status:** Arbeitshilfe auf Wunsch von Master Wayne, für ChatGPT und als Gesamtreferenz. Sie macht Vorschläge dazu, *wie* die bereits beschlossenen Phasen geschnitten, gebaut und abgenommen werden können. Sie ändert weder die Reihenfolge (Stabilisierung → UX → K6 → Video → T6–T9 → RSS/Dokumente → Analyse → T10) noch einen Vertrag. Sie enthält keine Anbieter-, Daten- oder Mergefreigabe. Wo dieser Leitfaden von den drei Planungsdokumenten abweicht, ist die Stelle als **Abweichung** markiert und braucht eine Entscheidung von Master Wayne.

## Entscheidungen von Master Wayne (11.12.2026)

1. **A1, A2, A3 angenommen** (Abschnitt 9): Herkunftsangaben nur für reale und berechnete Daten, Trennung beim Simulierten nur intern und in der Dokumentation. Kamerabeobachtungen als Sichtung bzw. Falleintrag mit Kameraverweis. `open CAM-…` öffnet den Feed.
2. **Netzgrundsatz der Karte** (Wortlaut sinngemäß): Solange die Daten auf der Karte, also Pins usw., vollständig lokal bleiben, darf die Karte das Internet frei nutzen, wenn es der Darstellung hilft.

Folgen für diesen Leitfaden (Auslegung Claude):

- **Was erlaubt ist:** Darstellungsabrufe der Karte, also Basiskarte, Orthofotos, Gelände, Stil, Wetter, Einzelbilder und eingebettete Player. Sie brauchen keine zusätzliche Freigabe je Quelle. Neue Darstellungsquellen dürfen nach ihrer Qualifizierung (Quellenblatt, Recht, Vertragstest) automatisch genutzt werden.
- **Was das Abruftor jetzt durchsetzt.** Es ist keine Einwilligungsschranke mehr, sondern die technische Stelle für die Bedingung des Grundsatzes:
  - Anfragen werden nur aus dem Registereintrag und Darstellungsparametern gebildet (Kachelkoordinaten, Bounding Box, Zoom, Stil).
  - Sie enthalten nie Kennungen, Namen, Notizen, Fallbezüge oder exakte Objektkoordinaten.
  - Positionsbezogene Dienste erhalten höchstens eine vergröberte Position, wie heute schon das Wetter (0,1°, karte-modul.js L1408).
  - Zeitlimit, Bytegrenze und Ereignisprotokoll bleiben.
- **Was technisch unvermeidbar ist:** Ein Kachelabruf verrät dem Anbieter den betrachteten Ausschnitt. Bei hohem Zoom um einen Pin ist das dessen Umgebung auf wenige hundert Meter genau. Der Grundsatz deckt das nach meiner Lesart, weil der Pin selbst lokal bleibt; der Anbieter sieht nur, *dass* ein Ausschnitt betrachtet wird. Weiterer Schutz wäre nur durch Vorab-Download ganzer Gebiete oder einen Offlinebetrieb möglich, und beides ist nicht geplant.
- **Wiedergabeweg nach V0:** Alle drei Wege sind netzseitig zulässig. Neue Rangfolge: direkt eingebettet, dann lokale Playerseite über die Brücke (Weg 3, braucht weiterhin einen Sicherheitsentwurf für die *lokale* Seite, nicht wegen des Netzes), dann EXTERNAL als Rückfall.
- **Nicht von der Entscheidung erfasst, daher weiter offen:**
  - Die bestehende explizite Onlinefreigabe beim Start (CLAUDE.md, `karteOnlineFreigegeben()`): bleibt sie als Hauptschalter für den Offlinebetrieb, oder entfällt sie?
  - Externes Geocoding: Der eingegebene Suchtext verlässt den Rechner; er ist Nutzereingabe, kein Darstellungsparameter.
  - RSS: Die Feeds liegen in der Ablage, nicht auf der Karte.
  - Das Bytebudget des Kachelspeichers ist eine lokale Ressourcenfrage und bleibt beim Vorschlag nach Messung.

## 0. Kurzfassung

1. **K6 beginnt mit einer Umstrukturierung, die das Verhalten nicht ändert.** Der Rasterkatalog in `karte-v2-quellen.js` wird zu einem einzigen, vollständig geprüften Quellenvertrag. Erst danach kommt Hamburg hinzu. Codex hat genau diese Streuung bemängelt („Erweiterbarkeit“). Jede weitere Landesquelle wird damit zu einem Datensatz statt zu einem Sonderpfad.
2. **Netzwerk, Lebenszyklus und Ereignisse brauchen je eine zentrale Stelle,** bevor die erste Video- oder RSS-Quelle kommt:
   - ein *Abruftor*, über das jeder externe Abruf läuft;
   - ein *Ressourcenregister* für Player, Timer und laufende Abrufe;
   - ein *Quellenereignisprotokoll* mit echten, begrenzten Einträgen.

   Ohne diese drei Bausteine lassen sich „kein Abruf bei deaktivierter Ebene“, „Player beendet“ und später `journalctl` nicht ehrlich nachweisen.
3. **Video hat eine harte technische Vorfrage.** Die Anwendung läuft unter `file://`. YouTube verlangt für eingebettete Player einen HTTP-Referer und zeigt sonst Fehler 153. Von `file://` aus ist voraussichtlich keiner vorhanden (Abschnitt 4.1). Deshalb steht vor jeder Videoimplementierung eine Machbarkeitsprobe (V0). Danach entscheidet Master Wayne über den Wiedergabeweg.
4. **Die Ehrlichkeitsregel hat praktische Folgen.** Ein eingebetteter Fremdplayer (iframe) gibt der Anwendung keinen Wiedergabestatus preis. Der Status kann dann höchstens „Player geladen“ lauten, nie „verfügbar“ oder „live“. Bei Einzelbildern ist die Abrufzeit bekannt, die Aufnahmezeit meist nicht.
5. **Bestehende Strukturen wiederverwenden:**
   - Kameraobjekte folgen dem Muster von PIN/ZO (Kennung, `dossier`-Bindung, `zielZugang`, Sperrvererbung).
   - Kamerabeobachtungen sind Sichtungen mit Kameraverweis, sofern ein Dossier betroffen ist.
   - `/feeds` wird ein schreibgeschützter Anbieter nach dem Vorbild von `/intel`.

## 1. Querschnittsregeln für alle folgenden Pakete

| Regel | Umsetzung | Nachweis |
|---|---|---|
| Erst Vertrag, dann Fixture, dann Produktion | Jedes Paket beginnt mit dem Datensatz- bzw. Schnittstellenvertrag (Dokument und Validierungsfunktion), dann deterministische Testdaten, dann Oberfläche | PR-Beschreibung nennt den Vertragsabschnitt |
| Ein Register je Datenklasse | Raster, Kamera, RSS: je ein eingefrorenes Register; Auswahl, Format, Speicherrecht, Attribution, Gebiet und Status werden daraus abgeleitet, nie an zweiter Stelle gepflegt | Vertragstest iteriert über *alle* Einträge |
| Ein Abruftor | Jeder externe Abruf läuft über `quellenAbruf(quelleId, zweck, url, opt)`: Host gegen den Registereintrag, URL nur aus Registereintrag und Darstellungsparametern (Entscheidung 11.12.2026: keine lokalen Objektdaten in Anfragen), ggf. Hauptschalter Onlinefreigabe (offen), Zeitlimit, `AbortController`, Bytegrenze, Ereignis | Test: Anfragen enthalten keine Kennung, keinen Namen und keine exakte Objektkoordinate (Pin mit markanten Werten anlegen, alle Anfrage-URLs prüfen); ausgeschaltete Ebene ⇒ 0 Anfragen |
| Ein Ressourcenregister | `AKTIV.anmelden(art, id, stopp)` / `AKTIV.beenden(…)`; Player, Intervalle, laufende Abrufe; Zugangssperre, Abmeldung (`Zugang.beenden`), Modulwechsel und `pagehide` beenden alles Zugehörige | Nach Schließen: Register leer, kein iframe/`<video>` im DOM, keine weiteren Anfragen |
| Ereignisse echt und begrenzt | Ringpuffer (z. B. 500 Einträge, UTC, Quelle, Art, Ergebnis, Bytes, Fehlergrund ohne URL-Parameter) | Später Grundlage für `feeds status`, `systemctl`/`journalctl` (T8) |
| Sperre vor Anzeige | Jedes neue Objekt mit `dossier`-Bezug erbt die manuelle Dossiersperre über eine eigene `…Gesperrt()`-Funktion analog `pinGesperrt` (index.html L2098); `zielZugang` (L2104) wird erweitert, nicht dupliziert | Sperre ⇒ fehlt in Karte, Suche, Terminal-Listen, Export; direkter Zugriff „Permission denied“ |
| Additive Persistenz | Neue Felder in `PROFIL` additiv, Validierung in `profil-zustand-validierung.js`, unbekannte Felder alter Profile tolerieren, Import/Export (Profil, Fallpaket, Einzeldossier) bewusst entscheiden | Roundtrip-Test mit Altprofil ohne die Felder und mit V3 |
| Wahre Aussagen, keine Simulationskennzeichnung | Reale Quellen dürfen Herkunft und Zeit zeigen. Die Klassen „simuliert/berechnet“ stehen in Dokumentation und internen Feldern, nicht als Beschriftung in der Oberfläche (Entscheidung 08.12.2026) | Textprüfung je PR |

**Abweichung A1.** Roadmap §1 (Stand 03.12.) sieht eine „dezente Herkunftskennzeichnung in Inspektor, Status und Export“ auch für Simuliertes vor. Seit der Entscheidung vom 08.12.2026 ist jede Kennzeichnung als Simulation in der Oberfläche ausgeschlossen. Vorschlag:
- Für reale und berechnete Daten bleibt die Herkunftsangabe (Anbieter, Datensatz, Epoche).
- Für virtuelle Infrastruktur gibt es keine Herkunftsbeschriftung; die Trennung bleibt intern und in der Dokumentation.
- Exporte enthalten ein Herkunftsfeld je Datensatz; das ist ein Datenfeld, keine Beschriftung der Oberfläche.

## 2. Ausgangslage im Code (geprüft auf 6526b9b)

- **Rasterkatalog:**
  - `BILDQUELLEN` in `karte-v2-quellen.js` (ab L185) enthält berlin2024, brandenburg, rheinlandPfalz, nrw und sentinel2016. Hamburg fehlt; dort bleibt nur Sentinel-2 mit 10 m/Pixel.
  - Gebietsprüfung: `autoGebiet`/`inLand` mit eingebetteten Landespolygonen. Sonderregel: brandenburg gilt auch in Berlin.
  - Weitere Tabellen: Formate in `bildSpeicherFormat` (L337), WMTS-Endpunkte in `WMTS` (L359), Kandidatenreihenfolge in `bildKandidaten`.
  - Diese Streuung ist der Kern des Codex-Befunds „Erweiterbarkeit“.
- **Persistenter Kachelspeicher:** `KCACHE` in `karte-modul.js` (L340): 30 Tage, 4.000 Einträge, kein Bytebudget. Ein RAM-Cache in `karte-v2-quellen.js` kommt hinzu.
- **Freigabe:** `karteOnlineFreigegeben()` (karte-modul.js L51) ist der einzige Schalter für Onlineabrufe der Karte. Pro Quelle gibt es keine Freigabe.
- **Ebenen:** `VIEW.karte.ebenen` (karte-modul.js L18). Neue Ebenen (Kameras) kommen hier hinzu, standardmäßig `false`.
- **Marker:** `karteMarker()` (L198) liefert Objekte mit `kat` (`pin`, `sichtung`, `ort`, `figur` …). `karteRenderModell()` (L576) ist die einzige Quelle für den Renderer.
- **Zugang:** `zielZugang(id)` kennt `pin`, `zone` und `dossier`. Kennungsmuster im Terminal: `TERMINAL_KENNUNG_PIN/ZONE/DOSSIER`. `terminalZiel` (profil-modul.js ab L3466) lässt `map` nur für PIN/ZO zu. Unterbefehle `map pins|zones` (L3599) haben Vorrang vor Namen.
- **Terminal-Anbieter:** `/intel` (`terminal-intel.js`) ist eine schreibgeschützte Sicht ohne Kopie, mit `deps` für den Scrollback-Schutz. Das VFS (`terminal-vfs.js`) verwaltet nur `/home/raizo`, `/tmp` und `/etc`.
- **Sichtungen:** Dossierbezogen mit `t`, `ort`, `text`, `guete`, `quelle`, `zone` und `pin` (index.html L2909). `/intel` übersetzt die Quellenart `Eigenbeobachtung` bereits.
- **Sicherheitsrahmen:** `index.html` setzt keine Content-Security-Policy. Iframes und Medien sind technisch nicht blockiert. Die Disziplin muss also im Code liegen (Abruftor, Sandbox-Attribute).
- **Brücke:** `terminal_lokal.py` hat ein Token-, Host- und Origin-Schema mit exakter Operationsprüfung und eine Anwesenheitsverbindung (B1). Einen allgemeinen Proxy gibt es nicht, und es darf auch keiner entstehen.

## 3. K6 – Kartenorganisation und Quellenarchitektur

Ziel des ersten Schnitts nach Codex und K6-DE: ein amtliches Hamburger Orthofoto, Berlin und NRW als Referenzen. Die folgenden Schritte sind so geschnitten, dass jeder für sich prüfbar ist.

### K6-0 Quellenblatt und Qualifizierung Hamburg (nur Dokumentation)

Ergebnis ist ein datiertes Quellenblatt `docs/quellen/HH-dop.md`. Das Format dient als Vorlage für alle 16 Länder.

1. **Datensatz im Metadatenkatalog identifizieren** (Geoportal Hamburg / GDI-DE): Titel, Betreiber (LGV), Lizenz, Quellenvermerk, Aktualisierungsrhythmus.
   - Kandidaten, *unbestätigt*: `HH_WMS_DOP` (aktueller Dienst), `HH_WMS_DOP20` (älterer Name in OSM-Quellen) und „WMS Cache Luftbilder Hamburg“.
   - **Achtung:** Letzterer enthält laut Metadaten außerhalb Hamburgs 40-cm-Orthofotos des BKG. BKG-DOP ist für dieses Projekt ausgeschlossen (CLAUDE.md). Diesen Dienst daher entweder meiden oder streng auf das Hamburger Gebiet begrenzen und das am Rand prüfen.
2. **GetCapabilities auswerten:**
   - Layername, unterstützte CRS (EPSG:3857 nötig, sonst WMS-Umprojektion durch den Server prüfen), Formate, `Fees`/`AccessConstraints`.
   - WMTS-Variante mit 3857-Gitter? Falls ja, über den bestehenden strengen Parser `wmtsMatrix` gehen, nicht über einen neuen.
3. **Daten und Zeitstand:** nominelle GSD, Befliegungsjahr (Hamburg befliegt jährlich im Frühjahr, Belaubungsstand beachten), tatsächliche Abdeckung (Stadtgebiet, Elbe, Wattenmeerinseln?).
4. **Abruf unter Realbedingungen:** im Edge-App-Fenster über `file://` und im regulären Starter testen.
   - CORS-Verhalten: Für `<img>`/MapLibre-Raster ist kein CORS nötig. Für das Ablegen im persistenten Cache (Blob lesen) schon.
   - Antwortzeiten und Fehlerbilder (Servicefehler als XML mit Status 200).
5. **Sichtstichproben:** Brooktorkai (10.001 E, 53.546 N) bei z15/z17/z19, ein Elbufer, Landesgrenze zu Schleswig-Holstein und Niedersachsen. Screenshot mit Datum, Zoom, Quelle.
6. **Speicherrecht:** Darf die Kachel im persistenten Cache liegen, und wie lange? Unbekannt heißt nicht gespeichert.

Abnahme K6-0: Quellenblatt vollständig. Offene Punkte stehen ausdrücklich als „unbekannt“ darin. Keine Codeänderung.

### K6a Rasterquellenvertrag zusammenführen (ohne Verhaltensänderung)

Ziel: ein Register, alle Ableitungen daraus. Vorgehen in zwei Commits, damit die Gleichheit nachweisbar bleibt.

1. **Charakterisierungstest zuerst** (`tests/k6a-quellenvertrag.js`, Node, kein Browser):
   - Für jedes Paar (Quelle × Referenzpunkt × Zoom) die heutigen Ergebnisse festhalten: `bildKandidaten`, `bildBereich`, `bildSpeicherFormat`, die WMTS-Zuordnung und die gültige Kachel-URL.
   - Referenzpunkte: Berlin Mitte, Potsdam, Mainz, Düsseldorf, Brooktorkai, Atlantik.
2. **Register umbauen:** Jeder Eintrag in `BILDQUELLEN` erhält die bisher verstreuten Felder:

   ~~~text
   id, version, name, anbieter, art, lizenz, attribution, aufnahme, gsd,
   transport: 'wms' | 'wmts' | 'xyz', url, wmts?: {url, layer},
   format: 'image/png' | 'image/jpeg', tileSize, minzoom, maxzoom,
   gebiet: {bounds, polygonId | null, zusatz?: [polygonId]},   // ersetzt autoGebiet-Sonderfall
   speichern: {erlaubt: bool, ttlTage?: n, grund: string},       // ersetzt implizite Liste
   pruefung: {datum: 'YYYY-MM-DD', blatt: 'docs/quellen/…'}
   ~~~

   `bildSpeicherFormat`, `autoGebiet`, `WMTS`, die Speicherzulassung und die Attribution lesen ausschließlich aus diesem Eintrag.
3. **Validierungsfunktion** `quelleGueltig(eintrag)` (exakte Felder, Typen, URL nur `https:`, kein Schlüssel und keine Zugangsdaten in URL-Parametern, `{bbox-epsg-3857}` bzw. `{z}/{x}/{y}` vorhanden, Format passend zum Transport). Sie läuft beim Laden über alle Einträge. Ein ungültiger Eintrag wird ausgelassen und protokolliert, die Karte läuft weiter.
4. **Vertragstest über alle Einträge** (Codex-Forderung):
   - Auswahl im Gebiet, außerhalb und im Überzoom.
   - Dekodierung PNG/JPEG mit festen Bytes.
   - Speichern nur bei `speichern.erlaubt`.
   - Ablauf nach TTL; Widerruf der Onlinefreigabe ⇒ kein Abruf.
   - Verbotene Speicherung ⇒ kein IndexedDB-Eintrag.

Abnahme: Charakterisierungstest identisch vor und nach dem Umbau; Standardauswahl grün; Geospatial-Teil grün.

### K6b Hamburg als erster neuer Datensatz

1. Ein Registereintrag `hamburg…` und ein Landespolygon (Quelle der Geometrie dokumentieren; nur Umriss, keine Detailgeometrie).
2. **Kandidatenreihenfolge:** feinere GSD zuerst. Bei Gleichstand gilt das spezifischere Gebiet (wie heute Berlin vor BB). In Hamburg ist Sentinel nur Rückfall.
3. **Fixture** im bestehenden K2-Harness: bekannte 256er-PNG/JPEG für Hamburg, dazu eine transparente Randkachel, eine Servicefehlerantwort (XML mit 200) und eine übergroße Antwort.
   - Prüfungen: gewählte Quelle, gerendertes Raster, Markerposition, Rückfall auf Sentinel bei Fehler, kein Abruf ohne Freigabe.
4. **Windows-Abnahme** (eigenes Testpaket, Punkte aus K6-0 Schritt 5). Die reale Quelle ausdrücklich von der Fixture unterscheiden.

### K6c Qualität der sichtbaren Fläche, Ausfallsperre, Bytegrenzen (Codex-Befunde Karte)

| Schritt | Umsetzung | Test |
|---|---|---|
| Bildquellenhinweis | Neben der Quellenwahl knapp: Datensatz · Jahr · nominelle Auflösung; bei Zoom > nativ zusätzlich „vergrößert“. Statistik bleibt ausklappbar | Text wechselt bei Zoom über `maxzoom`; Sentinel zeigt „Übersicht 2016/17 · 10 m“ |
| Sichtbare Fläche | Statt „Mitte + eine erfolgreiche Kachel“: Anteil erfolgreich geladener Kacheln im aktuellen Ausschnitt seit letzter Kamerabewegung; einfarbige Kacheln *nicht* als Fehler werten (Wasser), nur echte Fehler/Transparenz | Fixture mit Wasser-, Rand- und Lückenkachel |
| Ausfallsperre | Ausfall merken mit Quelle, Zeit und räumlichem Bereich (Kachelbereich bei Zoom 10). Ablauf nach z. B. 10 min oder bei Verlassen des Bereichs. Neuer Versuch nur bei tatsächlicher Nutzung | Kurzer Ausfall → Ortswechsel → Rückkehr mit gesundem Anbieter ⇒ Quelle wieder gewählt |
| Eingangsgröße | Rasterabruf über `response.body.getReader()` mit Abbruch bei > 2 MiB, *vor* dem vollständigen Puffern (heute `arrayBuffer()`) | Synthetische 5-MiB-Antwort ⇒ Abbruch, kein Speicherpeak, Rückfall |
| Bytebudget Cache | `KCACHE` erhält ein Bytebudget (Vorschlag: 256 MiB, nach Messung festlegen), Größe je Eintrag gespeichert, beim Ersetzen verrechnet, Belegung in der Wartung sichtbar | Quote simuliert voll ⇒ Karte läuft, Dossier/Belege speicherbar (S2/V3-Regression) |

### K6d Arbeitsansichten

- **Datenvertrag:** `PROFIL.kartenansichten = [{id:'AV-001', name, erstellt, ebenen:{…}, basis, kamera:{center,zoom,pitch,bearing}, fall?:'X-…', zeit?:{von,bis}}]`.
  - Höchstens z. B. 50 Ansichten.
  - `ebenen` nur bekannte Schlüssel; unbekannte werden beim Laden verworfen, nicht übernommen.
- **Gespeichert werden nie** Onlinefreigabe, Quellenfreigaben, Playerzustand oder gesperrte Kennungen. Eine Ansicht mit einem Fall, der inzwischen gesperrt oder gelöscht ist, lädt ohne Fallfilter und meldet das neutral.
- **Oberfläche:** Auswahlfeld „Ansicht“ in der Kartenleiste, Speichern/Umbenennen/Löschen. Die Standardansicht ist fest und nicht löschbar.
- **Terminal (später, mit V5):** `map view NAME|list|save NAME`.
  - Kollisionsregel wie bei `map pins|zones`: Der Unterbefehl hat Vorrang. Ein Pin namens „view“ bleibt über seine Kennung erreichbar.
  - Das ist bereits heutiges Verhalten für „pins“ und „zones“ und soll so dokumentiert werden.
- **Export:** Ansichten gehören in das Vollbackup, nicht in Fallpaket oder Einzeldossier (keine Ortskamera fremder Fälle mitgeben).

### K6e Koordinatensuche, Fall- und Zeitfilter

- **Koordinatensuche** lokal, ohne Geocoding:
  - Formate: Dezimalgrad, DMS und optional UTM 32/33.
  - Ergebnis: temporärer Suchmarker, kein Pin. Erst eine Bestätigung legt einen Pin über den bestehenden Weg an.
  - Test mit Grenzwerten: Breite ±85, Antimeridian und falsche Reihenfolge Länge/Breite. Bei Mehrdeutigkeit zwei Treffer anzeigen.
- **Fallfilter:** zeigt nur Objekte, die über bestehende Verknüpfungen zum Fall gehören. Keine Ableitung über Ortsnähe.
- **Zeitfilter:** nur für Sichtungen (Zeit `t`). Objekte ohne Zeit bleiben sichtbar und werden als „ohne Zeit“ gezählt. Keine Verbindungslinien als Weg (Roadmap K6a).
- **Externes Geocoding** bleibt außerhalb von K6e. Später nur mit eigener Anbieterprüfung, nur für bewusst eingegebene öffentliche Adressen und über das Abruftor.

### K6f Gemeinsames Quellenregister (Vorbereitung für CAM und RSS)

Das Register entsteht in K6, ohne dass Video oder RSS schon abrufen. Damit ist der Quellenmanager im Profil vorhanden, bevor Phase 3 beginnt.

- **Datenvertrag** `PROFIL.quellen = [{id, typ: 'CAM'|'RSS'|'EXT', titel, region, themen[], betreiber, originalUrl, wiedergabe?: 'VIDEO'|'SNAPSHOT'|'EXTERNAL', endpunkt?, freigabe:{aktiv, abruf, cacheTemp, archiv}, bedingungen:{geprueftAm, attribution, grenzen}, bezug?:{ll?, llHerkunft:'belegt'|'manuell', dossier?, fall?}}]`.
  - Kennung je Typ: `CAM-001`, `RSS-001`, `SRC-001`, Muster `^(CAM|RSS|SRC)-\d{3,15}$`.
- **Status ist kein gespeichertes Feld.** Er wird aus dem Ereignisprotokoll abgeleitet: `nicht geprüft` / `zuletzt erreichbar HH:MM UTC` / `Fehler HH:MM UTC (Grund)` / `deaktiviert`.
- **Speicherort:** Metadaten in `PROFIL`, weil klein und Teil des Vollbackups. Abgerufene Inhalte (RSS-Einträge, Einzelbilder) liegen in einer eigenen IndexedDB `fieldterminal.quellen` mit Bytebudget; sie sind nie Teil von `PROFIL`.
- **Oberfläche:** Abschnitt im Profil (bewusst aufgerufen, keine Daueranzeige), Liste nach dem Wireframe im Pilotdokument §4.1, Formular mit Pflichtfeldern. „Quelle prüfen“ führt genau einen Abruf über das Abruftor aus.

### K6g Abnahme K6

Fixture-CI grün mit Hamburg, Berlin und NRW. Windows-Testpaket mit Sichtstichproben, Offline- und Widerrufsfall, Grenzübertritt sowie WebGL-Verlust/SVG-Rückfall. Messung der Last mit identischer Szene auf benanntem Gerät vor und nach K6. K6-DE-Status für HH/BE/NW auf „reale Abnahme“.

### K6-DE: Wiederholbarer Ablauf je Land

Nach K6a ist ein Land eine Abfolge, kein Projekt:

1. Quellenblatt nach Vorlage K6-0.
   - Lizenzbesonderheiten ausdrücklich erfassen. Beispiel: Die Orthofotos aus Schleswig-Holstein stehen laut Katalogeintrag unter CC BY-SA 4.0. Die Folgen der Share-alike-Bedingung für Cache und abgeleitete Darstellungen sind vor der Aufnahme zu klären.
   - Städtische TrueDOPs (z. B. Köln 2024) sind möglich, aber nur als eigener Eintrag mit eigenem Gebiet.
2. Registereintrag und Landespolygon; Vertragstest läuft automatisch mit.
3. Fixture-Kachel und Grenzfall zum Nachbarland.
4. Sichtstichprobe Windows und Status im Länderregister.

Mehrere Länder einer Welle dürfen in einem PR stehen, wenn jedes sein eigenes Quellenblatt hat.

## 4. Phase 3 – Public Video Intelligence

### 4.1 V0 Machbarkeitsprobe (Pflicht vor jeder Produktarbeit)

**Warum zuerst:** YouTube verlangt laut eigener Hilfe einen HTTP-Referer von Einbettungen. Fehlt er, wird die Wiedergabe blockiert und Fehler 153 angezeigt. Eine Seite unter `file://` sendet nach meinem Kenntnisstand keinen Referer. Das ist durch die Probe zu bestätigen. Andere Anbieter prüfen teils ebenfalls den Referer oder den Einbettungsort.

**Aufbau:**
- `tools/v0-videoprobe.html`: eigenständige Seite, nicht in `index.html` eingebunden, nicht in der Standardauswahl.
- Je Zeile ein Testfall, manuell gestartet, mit protokolliertem Ergebnis.
- Ausgeführt unter `file://` im Edge-App-Fenster über den regulären Starter und zum Vergleich unter `http://127.0.0.1` (Python-`http.server`, nur für die Probe).

| Fall | Erwartung zu prüfen |
|---|---|
| YouTube-Embed (`youtube-nocookie.com/embed/…`), ohne und mit `referrerpolicy="strict-origin-when-cross-origin"` | Unter `file://` voraussichtlich Fehler 153, unter `http://127.0.0.1` voraussichtlich Wiedergabe |
| Embed eines Webcam-Anbieters aus dem Pilotkatalog (je Kandidat, nur offizieller Einbettungscode) | Lädt, verlangt Referer, setzt Cookies, Anzahl Drittanbieter-Hosts |
| HLS (`.m3u8`) eines Anbieters, der den Stream offiziell bereitstellt | Native Wiedergabe in Edge oder Bedarf an hls.js; CORS mit Origin `null` |
| Einzelbild-URL (`<img>`) | Lädt ohne Referer? Hotlink-Schutz? Zeitstempel im Header (`Last-Modified`)? |
| Schließen | iframe entfernen ⇒ Netzwerk-Panel zeigt keine weiteren Anfragen |

**Ergebnis:** Tabelle je Kandidat im Quellenblatt, gefolgt von einer Entscheidung über den Wiedergabeweg:

- **Weg 1 – EXTERNAL zuerst.** Nicht einbettbare Quellen öffnen das Original in einem separaten Fenster (`window.open` mit `noopener,noreferrer`). Funktioniert immer, ist ehrlich und braucht keine neue Brücke.
- **Weg 2 – Direkt eingebettet,** wo die Probe ohne Referer Erfolg zeigt (manche Webcam-Embeds, HLS mit `Access-Control-Allow-Origin: *`, Einzelbilder).
- **Weg 3 – Lokale Playerseite über die Brücke** (nur nach eigenem Sicherheitsentwurf).
  - Die Brücke liefert unter `http://127.0.0.1:PORT/player` eine *statische* Seite aus, die genau einen registrierten Einbettungscode lädt. Dadurch entsteht ein Referer `http://127.0.0.1:PORT`.
  - Kein Proxy, kein Weiterreichen beliebiger URLs. Die Seite erhält nur eine Quellen-ID; die Einbettungs-URL kommt aus einer Allowlist, die die Brücke selbst verwaltet.
  - Nur unter Windows mit Brücke. Ob der Anbieter einen Loopback-Referer akzeptiert und ob seine Bedingungen das zulassen, ist offen.
- **Ausgeschlossen:** die gesamte Anwendung unter `http://127.0.0.1` auszuliefern. Damit ändert sich der Ursprung. Profil, IndexedDB und localStorage lägen dann in einem leeren neuen Ursprung, was für den Nutzer wie Datenverlust aussähe. Das verstößt gegen den Datenvertrag.

Meine ursprüngliche Empfehlung war: Weg 1 und 2 im ersten Schnitt, Weg 3 nur bei Bedarf. Nach der Entscheidung vom 11.12.2026 gilt diese Rangfolge: direkt einbetten, dann Weg 3, dann EXTERNAL. Weg 3 braucht weiter einen eigenen Sicherheitsentwurf für die Brückenseite.

### 4.2 V1 Kameraobjekt (Datenvertrag)

- **CAM als Quelle aus K6f mit Typ `CAM`.** Die Kamera bekommt keine eigene Liste neben den Quellen. Das Register enthält sie bereits; V1 ergänzt nur die kamerabezogenen Felder:
  - `blickrichtung?` (Grad, nur dokumentiert);
  - `aktualisierung?` für SNAPSHOT (Mindestintervall der Quelle, Vorgabe nicht unter 60 s);
  - `max1Player: true` (Konstante, nicht konfigurierbar).
- **Zugang:**
  - `kameraGesperrt(q) = !!q.bezug?.dossier && PROFIL.gesperrt.includes(q.bezug.dossier)`.
  - `zielZugang` liefert für `CAM-…` die Art `kamera`.
  - Das Terminalmuster `TERMINAL_KENNUNG_KAMERA = /^CAM-\d{3,15}$/` kommt hinzu.
- **Gesperrte Kamera:** fehlt in Karte, Suche, `/feeds` und Watchlists. Ein laufender Player wird bei Sperre sofort beendet (Ressourcenregister).
- **Export:**
  - *Vollbackup:* ja.
  - *Fallpaket:* nur, wenn die Kamera dem Fall zugeordnet ist, und nur als Metadaten. Ein Kamerabild gehört nur hinein, wenn es eine Unterlage mit eigener Rechteprüfung ist.
  - *Einzeldossier:* nur bei `bezug.dossier` gleich diesem Dossier.

### 4.3 V2 Karte

1. Neue Ebene `ebenen.kameras: false` (Standard aus, Arbeitsansicht „Video“ schaltet sie ein).
2. `karteMarker()` erzeugt `{kat:'kamera', id, name, ll}` nur bei aktiver Ebene, ungesperrt und vorhandener Koordinate. Eigenes zurückhaltendes Symbol; Sammelmarker und Entflechtung wie bei Pins.
3. **Inspektor bei Auswahl:**
   - Titel, Betreiber, Wiedergabeart, Koordinatenherkunft (belegt/manuell), Fall/Dossier, letzter echter Status aus dem Ereignisprotokoll.
   - Aktionen: „Feed öffnen“ (nur VIDEO/SNAPSHOT), „Quelle öffnen“ (Original, extern), „Beobachtung notieren“.
   - Die Auswahl allein löst **keinen** Abruf aus.
4. Suche (`karteSuchTreffer`) erhält den Typ „Kamera“.

### 4.4 V3 Player und Lebenszyklus

Ein einziger Controller `KAMERA_PLAYER` mit den Zuständen `zu → laedt → offen → zu`:

- **`oeffnen(id)`:**
  - Prüft Zugang, Freigabe (`freigabe.aktiv && freigabe.abruf`) und Onlinefreigabe; beendet einen eventuell offenen Player.
  - Registriert sich im Ressourcenregister und schreibt ein Ereignis.
  - **VIDEO-Einbettung:**

    ~~~html
    <iframe sandbox="allow-scripts allow-same-origin allow-presentation"
            referrerpolicy="strict-origin-when-cross-origin"
            allow="autoplay; fullscreen; picture-in-picture" loading="eager"
            src="…registrierte Einbettungs-URL…"></iframe>
    ~~~

    Kein `allow-top-navigation`, kein `allow-popups-to-escape-sandbox`. `allow-same-origin` ist für die meisten Fremdplayer nötig und bei einem fremden Ursprung unkritisch, solange die Einbettungs-URL nie auf `file:`/`blob:`/`data:` zeigt (Validierung).
  - **VIDEO-HLS** (falls V0 das ergibt): `<video muted controls playsinline>`. hls.js nur vendored mit SHA-256-Manifest wie MapLibre. Status aus `playing`/`waiting`/`error` ist echt.
  - **SNAPSHOT:** `<img>` mit Cache-Brecher-Parameter nur, wenn die Quelle das zulässt. Aktualisierung über ein registriertes Intervall, frühestens nach `aktualisierung` Sekunden und nur bei sichtbarem Panel (`document.visibilityState`).
- **Statusanzeige ehrlich:**

  | Art | Anzeige | Nicht erlaubt |
  |---|---|---|
  | iframe | „Player geladen 12:04 UTC“ (`load`-Ereignis) | „live“, „verfügbar“ |
  | HLS | „Wiedergabe“ / „Puffert“ / „Fehler“ | – |
  | Bild | „Abgerufen 12:04 UTC“, bei `Last-Modified` zusätzlich „Bildstand …“ | – |

- **`schliessen()`:** `src='about:blank'`, Element entfernen, Intervall löschen, Register leeren, Ereignis schreiben.
- **Auslöser für `schliessen()`:** Schließen-Knopf, Abwahl, Ebene aus, Moduswechsel weg von der Karte, `Zugang.sperren`/`Zugang.beenden`, Dossiersperre des Bezugs, Widerruf der Onlinefreigabe, `pagehide`.
- **Platz:** Panel neben dem Inspektor, nicht im MapLibre-Container (keine Neuberechnung der Karte durch den Player, keine Kameraverschiebung).

**Tests** (`tests/v3-kamera-player.js`, Fixture-Anbieter über Playwright-Route auf `https://cam.fixture.invalid`):
- Start, Ebene an und Markerauswahl ⇒ 0 Anfragen an den Fixture-Host.
- „Feed öffnen“ ⇒ genau ein iframe.
- Zweiter „Feed öffnen“ ⇒ weiterhin genau ein iframe.
- Schließen, Modulwechsel, Sperre und Abmeldung ⇒ iframe weg, Register leer, 3 s lang keine Anfragen.
- Widerruf während des Ladens ⇒ Abbruch.
- Einbettungs-URL mit `javascript:`, `file:` oder `data:` wird schon bei der Registrierung abgelehnt.

### 4.5 V4 Beobachtungen

Ich würde **keinen neuen Objekttyp** anlegen:
- Betrifft die Beobachtung ein Dossier, entsteht eine Sichtung (`t` = Beobachtungszeit, vom Nutzer bestätigt, Vorgabe Öffnungszeitpunkt) mit `quelle: 'Kamera'` und einem neuen additiven Feld `kamera: 'CAM-…'`.
- Ohne Dossierbezug entsteht ein Falleintrag (Art `lage`) mit Kameraverweis.

Damit gelten Sperre, Export und `/intel` automatisch. Die Abrufzeit bleibt getrennt im Ereignisprotokoll. Keine automatische Erkennung, keine Serienbeobachtung.

**Abweichung A2:** Die Roadmap beschreibt eine „zeitgestempelte manuelle Beobachtungsnotiz“ ohne Speicherort. Der Vorschlag hier legt den Speicherort auf bestehende Strukturen fest.

### 4.6 V5 Terminal

- **`/feeds/video`** als schreibgeschützter Anbieter nach dem Muster `/intel` (Sicht, keine Kopie, `deps` für den Scrollback):
  - `ls /feeds/video` ⇒ ungesperrte CAM-Kennungen.
  - `cat /feeds/video/CAM-001/source` ⇒ Registermetadaten.
  - `cat …/status` ⇒ letzter echter Eintrag aus dem Ereignisprotokoll, sonst `not checked`.
  - `ls`/`cat` lösen **nie** einen Abruf aus.
- **`map CAM-001`** fokussiert das Kameraobjekt (Kartenansicht, Ebene Kameras wird für diese Sicht eingeschaltet).
- **`open CAM-001`:**
  - CLAUDE.md: „`open PIN/ZO` führt zum verknüpften Dossier“. Für CAM ist das Ziel der Kamera-Inspektor mit geöffnetem Feed; das ist die einzige Aktion, die abruft.
  - Gleiche sudo- und Sperrregeln wie `open`.
  - **Abweichung A3:** Das braucht eine ausdrückliche Bestätigung, weil `open` damit erstmals einen externen Abruf auslösen kann.
- **`feeds status`** liest das Ereignisprotokoll. `feeds refresh` gehört zu RSS (Phase 5), nicht zu V5.

### 4.7 V6 Abnahme Phase 3

Fixture-CI (V3-Tests, Sperr- und Exportregression, Altprofil ohne `quellen`). Windows-Testpaket mit mindestens einer realen VIDEO- oder SNAPSHOT-Quelle und einer EXTERNAL-Quelle. Netzwerkprüfung über die Edge-Entwicklerwerkzeuge (keine Anfragen nach dem Schließen). Lastmessung mit 200 registrierten, nicht geöffneten Kameras.

## 5. Phase 4 – T6 bis T9 (Schnitthinweise)

1. **Vor T7 ein gemeinsames Zustands- und Ereignismodell** für virtuelle Dienste (`SYS_ZUSTAND`) mit persistenten Zeitstempeln und deterministischer Fortschreibung beim Start (keine Hintergrundtimer).
   - Der bestehende Kommunikationsablauf (PREDICT → PPP/chat → WireGuard) wird zuerst *ohne Verhaltensänderung* darauf abgebildet; A0 muss unverändert grün bleiben.
   - Erst danach lesen `ps`, `systemctl` und `ip` daraus.
2. **T6 Shell:**
   - `cut`, `diff`, `stat`/`file` aus vorhandenen Metadaten.
   - `jq` mit dokumentiertem Teilumfang (Pfade, `select`, `map`, `length`, `keys`), eigener Parser mit Tiefen- und Größenlimit, kein `eval`.
   - `awk` erst nach Bedarf.
   - Jede Pipeline-Stufe respektiert Abbruch und die Bytegrenze von 1 MiB je Ausgabe (vorhandene VFS-Grenze).
3. **T8 Journal:**
   - Das Quellenereignisprotokoll aus Abschnitt 1 wird dort als Unit `shadow-feed` sichtbar; virtuelle Dienste schreiben in denselben Ringpuffer mit eigener Unit.
   - Echte Anwendungsereignisse und virtuelle Ereignisse bleiben unterscheidbar, intern über ein Feld.
   - In der Ausgabe gibt es keine Kennzeichnung als Simulation (A1). Die Unit-Namen trennen die Bereiche.
4. **T9:** `ppp0`, `wg0` und Routen werden aus `SYS_ZUSTAND` abgeleitet. `ss` zeigt nur modellierte Sockets. Echte Schnittstellen bleiben ausschließlich bei `nmap` über die Brücke.

## 6. Phase 5 – RSS und Dokumente (Schnitthinweise)

- **Technische Vorfrage wie bei Video:** Von `file://` aus mit Origin `null` gelingt `fetch` nur bei `Access-Control-Allow-Origin: *`. Viele Feeds senden das nicht. Probe je Feed im Quellenblatt.
- **Für Feeds ohne CORS** wäre eine eng begrenzte Brückenoperation nötig. Vorschlag für den Sicherheitsentwurf:
  - `{"op":"feed","id":"RSS-…"}`; die Brücke kennt die URL aus ihrer *eigenen* Allowlist-Datei im Archivordner, die nur nach Bestätigung im Profil geschrieben wird.
  - Nur `https`, nur öffentliche Adressen (Prüfung nach DNS-Auflösung, auch nach Weiterleitungen), höchstens 2 MiB, Inhaltstyp XML/Atom, Zeitlimit 10 s, keine Cookies.
  - Kein Parameter mit freier URL. Unter Linux ohne Brücke sind nur CORS-fähige Feeds verfügbar.
- **Parsing:**
  - `DOMParser('application/xml')`, Ablehnung von `DOCTYPE`/`ENTITY` wie in `wmtsMatrix`.
  - Ausschließlich Textknoten übernehmen und als Text darstellen (`textContent`, nie `innerHTML`).
  - Links nur `https:` und nur in einem neuen Fenster mit `noopener,noreferrer`.
- **Deduplizierung:** GUID, sonst Link, sonst Hash aus Titel und Datum, je Quelle. Veröffentlichungs- und Abrufzeit getrennt.
- **Speicherpolitik je Quelle** aus `freigabe.cacheTemp/archiv`. Bei unbekannten Rechten nur flüchtig im Speicher.
- **I2–I4:** vorhandene Ablage, Unterlagen und Hashes (S2/V3) erweitern. Indizes als abgeleitete Daten mit Verweis auf den Hash der Originaldatei. Eine Sperre oder Löschung invalidiert die Indexeinträge im selben Arbeitsschritt.

## 7. Phase 6 und 7 – nur Leitplanken

- **Analyse A1 read-only:**
  - Teilgraph aus `dossierRechercheKanten()` und Fallverknüpfungen.
  - Zugriff wie in der Karte: gesperrte Knoten fehlen samt Kanten und Zählern.
  - Layout nur auf Anforderung, Knotenbudget (Vorschlag 150) mit „weitere n nicht angezeigt“ ohne Namen.
- **T10:** erst nach T7–T9. Ein Host, Namensraum strikt virtuell, keine Verbindung zu `terminal_lokal.py` außer den bestehenden Operationen.

## 8. PR-Schnitt und Reihenfolge (Vorschlag)

| # | Paket | Art | Abhängigkeit | Windows-Abnahme |
|---|---|---|---|---|
| 1 | K6-0 Quellenblatt HH (+ Vorlage) | Doku | – | – |
| 2 | K6a Charakterisierungstest | Test | – | – |
| 3 | K6a Registerumbau | Code | 2 | – |
| 4 | K6b Hamburg + Fixtures | Code/Test | 1, 3 | ja (K6-Paket) |
| 5 | K6c Hinweis, Fläche, Ausfall, Bytegrenzen | Code/Test | 3 | mit 4 bündeln |
| 6 | Querschnitt: Abruftor, Ressourcenregister, Ereignisprotokoll | Code/Test | 3 | – |
| 7 | K6d Arbeitsansichten | Code/Test | 3 | mit 8 |
| 8 | K6e Koordinatensuche, Fall-/Zeitfilter | Code/Test | – | ja |
| 9 | K6f Quellenregister (ohne Abruf außer „prüfen“) | Code/Test | 6 | mit 8 |
| 10 | V0 Machbarkeitsprobe + Entscheidung Wiedergabeweg | Werkzeug/Doku | 9 | Probe *ist* Windows |
| 11 | V1–V3 Kamera, Karte, Player | Code/Test | 10 | ja |
| 12 | V4–V5 Beobachtung, `/feeds/video`, `map`/`open CAM` | Code/Test | 11 | mit 11 oder eigenes |

Die Pakete 6 bis 8 können nach 3 parallel vorbereitet werden, wenn sie verschiedene Dateien berühren; sonst nacheinander. Jedes Paket trägt im PR den Teststand (bestätigt/fehlgeschlagen/nicht ausgeführt) und das Ungeprüfte.

## 9. Entscheidungen (Stand 11.12.2026: Punkte 1–3 angenommen, Punkt 4 durch den Netzgrundsatz entschieden, siehe Kopf)

1. **A1:** Herkunftsangaben nur für reale und berechnete Daten; die Trennung bei Simuliertem nur intern und in der Dokumentation.
2. **A2:** Kamerabeobachtung als Sichtung bzw. Falleintrag statt eigenem Objekttyp.
3. **A3:** `open CAM-…` öffnet den Feed und ist damit der erste Terminalbefehl mit externem Abruf.
4. **Wiedergabeweg nach V0:** EXTERNAL plus direkt einbettbare Quellen zuerst; die lokale Playerseite über die Brücke nur bei Bedarf und mit Sicherheitsentwurf.
5. **Bytebudget des Kachelspeichers** (Vorschlag 256 MiB, Wert nach Messung).
6. **RSS über die Brücke:** Allowlist-Operation entwerfen oder sich auf CORS-fähige Feeds beschränken.

## 10. Was dieser Leitfaden ausdrücklich nicht leistet

- Keine Anbieterprüfung. Die genannten Hamburger Dienstnamen und das erwartete Verhalten bei Fehler 153 unter `file://` sind Prüfaufträge, keine Befunde. Die Hamburger GetCapabilities-Anfrage war aus der Cloud-Umgebung auch für mich nicht erreichbar.
- Keine Zeit- oder Aufwandsschätzung.
- Keine Änderung an #149 (Stabilisierung) oder am UX-Branch.
