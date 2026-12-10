# Tests

Playwright-Skripte (`npm i playwright`; für die 3D-Tests zusätzlich `npm i maplibre-gl@4.7.1` oder `MAPLIBRE_DIR=/pfad/zu/maplibre-gl/dist`).
Pfade werden aus der Lage des Ordners gebildet (`_pfad.js`), das Projekt kann also an beliebiger Stelle liegen.
Passwort der Testanmeldung: `pw-test-123`. Alle Skripte beziehen Pfade über `_pfad.js` und prüfen den Checkout, aus dem sie liegen.

Voraussetzung: die lokale Datei `kartenschluessel.js` im Projektordner (nie einchecken, steht in `.gitignore`). Fehlt sie, zeigt die Anwendung einen Startfehler und einige Tests (zum Beispiel `zn`, `pn`) scheitern.

Standardauswahl: `node runall.js` (im Ordner `tests/`), einzelne Skripte mit `node runall.js zev zp`. Die Standardauswahl umfasst nicht alle Skripte in diesem Ordner. Je Gruppe laufen die Skripte parallel; Ausgaben und von den Tests geschriebene Dateien (Screenshots) liegen in `<TMP>/ft-out/`. Ein Skript ohne jede Ausgabe gilt als ungeprüft und lässt den Lauf scheitern, ebenso ein ausdrücklich angefordertes, nicht vorhandenes Skript. Bekannt rot oder unzuverlässig: `m1flow`, `abd`, `wk3`, `dp`; sie lassen den Lauf nicht scheitern.

Karte und 3D:
- `kperf.js`: Kachelgruppe, Neuzeichnen
- `sat.js`: Zusatzquellen (Sentinel-2, Brandenburg), Fehleranzeige, Schalter, Speicherung
- `k3d.js`, `k3d5.js`: 3D-Einbettung, Klick (Auswahl, Pin, Messen), kein Neuladen
- `k3d2.js`: WebGL-Prüfung mit und ohne Starter-Flags
- `k3dfehler.js`: Bibliothek fehlt, Stil nicht erreichbar, Kontextverlust
- `zpform.js`: Layout des Zugriffspunkt-Popups

Die Dienste (Kacheln, OpenFreeMap) werden in den Tests durch Platzhalter ersetzt; die Tests prüfen daher Ablauf und Fehlerbehandlung, nicht die echte Darstellung.

## Geospatial-Schnelllauf

`node tests/runall.js --geospatial` vom Projektordner (oder `node runall.js --geospatial` in `tests/`) führt alle in der Standardauswahl registrierten `geospatial-*`-Skripte und elf gezielt ausgewählte Geometrie-/Schnittstellentests aus (derzeit 20 insgesamt). Die Gruppenreihenfolge und Browser-Einzelgruppen bleiben erhalten. Fehlende, rote, zeitüberschrittene oder ungeprüfte ausgewählte Skripte schlagen fehl; keine Bekannt-rot-Ausnahme im Schnelllauf. Neue `geospatial-*`-Tests in der Standardauswahl werden automatisch mitgenommen. Der GitHub-Workflow **Geospatial CI** läuft bei PR-Updates gegen `main` parallel zur unveränderten vollständigen **CI**; bei Verfügbarkeit ist er auch manuell startbar. Identische Node-/Playwright-/MapLibre-Versionen, nicht geheimer CARTO-Fixture und FT_PARALLEL=4; getrenntes Fehlerartefakt. Grüne Geospatial CI ermöglicht schnelle Karteniteration, ersetzt aber keine vollständige CI bei Meilensteinabnahme oder Merge. Laufzeit nach dem ersten realen Lauf bewerten.


S-Review (10.12.2026): `node runall.js --plan` ist die maßgebliche aktuelle Partition. `kt` ist ein verpflichtender deterministischer Raster-/Rückfalltest im produktiven Kartenpfad; `ablage-eingang-parallel` prüft die Mehrfenster-Ablage. Reale Anbieterqualität benötigt eine separate datierte Sichtabnahme.
