# Field Terminal (Repo: ShadowTerminal)

Lokales Recherchewerkzeug (Vanilla JS, ohne Build-Schritt, `file://`-fähig), Oberfläche im Stil eines Feldterminals; früher ein Spiel, jetzt Werkzeug. Arbeitssprache und interne Dokumentation Deutsch. Sprachliche Architektur (Entscheidung Shadow 24.11.2026, docs/terminal-intel-konzept.md Abschnitt 0): die grafische Oberfläche bleibt Deutsch; Terminal und virtuelle Linux-Umgebung einschließlich `/intel` sind englisch (bestehende deutsche Terminalmeldungen werden schrittweise angeglichen, Tests und Dokumentation synchron); Benutzerinhalte bleiben in ihrer Sprache; deutsche Archivexporte bleiben unverändert.
Nutzer: Shadow ("Master Wayne"): formell, präzise, keine Emojis, kein Füllmaterial; Schwächen und Widersprüche ungefragt benennen; nie halluzinieren.

## Wo der Stand steht

Aktueller Stand von `main`, offene Pull Requests, Reihenfolge der nächsten Schritte, offene Entscheidungen und Dokumentenlandkarte stehen **ausschließlich in [docs/AKTUELL.md](docs/AKTUELL.md)**. Diese Datei enthält nur dauerhafte Regeln und den Aufbau und nennt bewusst keine PR-Nummern oder Phasenstände. Verbindlich sind außerdem [docs/terminal-entwicklungsplan-2026-11.md](docs/terminal-entwicklungsplan-2026-11.md) und spätere ausdrückliche Entscheidungen von Shadow. Vor Änderungen und Reviews beides lesen.

## Verbindliche Regeln

- Kleine, einzeln prüfbare Pull Requests; pro Arbeitsrunde ein Branch von `main`. Kein Big-Bang-Umbau, keine ungeprüften Merges.
- Merge, Löschen von Branches oder Daten und Force-Push nur nach ausdrücklicher Freigabe von Shadow. Weder erfolgreiche CI noch ein positives Review ersetzen diese Freigabe.
- Unabhängige Prüfung durch ChatGPT; Teststand im Pull Request angeben als bestätigt, fehlgeschlagen oder nicht ausgeführt. Nur wirklich ausgeführte Tests als solche bezeichnen. Reine Sichtungen, Reviews und Dokumentationsänderungen erfordern keinen Volllauf (Diff prüfen).
- Codeänderungen: gezielte Regression, vor Merge die volle Standardauswahl; bekannte Ausfälle separat bewerten. Produktionscode und Tests getrennt nachvollziehbar ändern.
- Gespeicherte Daten (Zustand, Profil, Anhänge, IndexedDB) nie verlustbehaftet ändern; alte Profile und der Profilimport müssen tolerant bleiben (Vertrag: docs/datenvertrag.md). Manuelle Dossiersperren und ihre Vererbung auf Pins, Zonen und Sichtungen bleiben erhalten.
- Keine Produktsemantik ohne Entscheidung von Shadow ändern. Die Karte (2D/3D, Pins, Profilzonen, Ebenen, Messung, Protokoll, Wetter) wird nicht vereinfacht; Zonen sind keine Pins. Die visuelle Identität einschließlich Libelle bleibt.
- Keine spielartigen Hinweise oder Zahlen in der Oberfläche; mehr Realismus.
- Keine Kennzeichnung als Simulation, Inszenierung oder Fiktion irgendwo in der Oberfläche, auch nicht in `aria-label`, `title`, Protokolleinträgen oder Terminalausgaben; was inszeniert ist, steht in der Dokumentation (Entscheidung Shadow 08.12.2026). Aussagen über Daten, Prüfungen und Zugang bleiben wahr. Bestehende Fundstellen und offene Grenzfälle: docs/bootstrap-startkonzept.md Abschnitt 8.
- `map PIN/ZO` führt zur Karte, `open PIN/ZO` zum verknüpften Dossier.
- Windows-Testpakete sind für umfassende GUI- und Integrationsabnahmen vorgesehen, nicht für jeden Einzel-Fix. Abnahmen echter Daten nur an Kopien.

## Aufbau

- `index.html`: Anwendung (dispatch -> ACTIONS -> render, Zustand und Speicher `Store`, Terminal). Das Hauptskript wird zuerst geladen; die Module danach, die App startet im load-Ereignis. Tabellen im Hauptskript müssen Funktionen der Module lazy referenzieren.
- `szenario.js`: Szenario- und Dossierdaten. Der Dialogkern (`dialog.js`, `klassifikator.js`) und der Missionsbetrieb wurden entfernt; Altfelder im Zustand bleiben bis zur Migration erhalten.
- `karte-modul.js`: gemeinsame Rechercheobjekte, Zugangsfilter, Aktionen, Kamera-/Modellvertrag, Licht und Wetter, lokaler optionaler Bildspeicher (IndexedDB) und SVG-Rückfall. `karte-v2-anbindung.js`, `karte-v2-renderer.js`, `karte-v2-quellen.js`, `karte-v2-quellensteuerung.js`, `karte-v2-oberflaeche.js` und weitere V2-Helfer: produktive 2D-/3D-Karte mit lokal vendortem MapLibre. Ohne URL-Parameter keine parallele SVG-Karte. Gespeicherte explizite Onlinefreigabe erlaubt Basiskarten-/Wetterabrufe beim Start; sonst keine. `kartenschluessel.js`: lokal, nie committen (`.gitignore`). BKG-DOP ist für Dritte gebührenpflichtig und nicht zu verwenden.
- `karte3d.html`: historischer iframe-3D-Pfad für explizite Alt-/Vergleichstests, nicht regulärer Start oder automatischer V2-Rückfall. Externe CDN-Abhängigkeit als Backlog; erst nach Referenz- und Paritätsprüfung entfernen.
- `akten-modul.js`: Modul Ablage (Reiter 4; interne Registrierung 7); produktiv nur lokaler Eingang mit Dateivorschau (Kommentar im Dateikopf noch veraltet, siehe docs/AKTUELL.md).
- `profil-modul.js`: Modul Profil (Arbeitsprofil, Identitäten mit lokalen Anlagen, Ausgangsorte). `fall-modul.js`: Modul X (Fälle, Verknüpfung mit Dossiers und Pins, Fallverweise im Dossier).
- `recherche-modul.js`: Recherche-Kern (kein eigener Reiter; Bedienung über Dossiers und X), Unterlagen zum Fall, Fallpaket (Export/Import mit Manifest und Prüfsummen); `PROFIL.recherche`, Dateien in eigener IndexedDB. Vertrag: docs/datenvertrag.md.
- `meldungen-quellen.js` (einzige Quellenliste, von Browser und Brücke gelesen), `meldungen-ansicht.js` (Ablage und Profil), `meldungen-karte.js` (Kartenebene; keine Pins oder Zonen), `terminal-feeds.js` (`/feeds` schreibgeschützt, Befehl `feeds`; Lesen ohne Abruf), `meldungen-modul.js` (Lesen, Zwischenspeicher `fieldterminal.meldungen`, Takt), `terminal_feeds.py` (Abruf der Brücke): Meldungen aus RSS, Atom und amtlichen Warndaten. Vertrag: docs/meldungen.md. Der Browser nennt der Brücke nur Kennungen, nie Adressen; Orte stammen nur aus der Quelle; ohne Freigabe kein Abruf.
- `orte-de.js` (erzeugt von `tools/gen-orte-de.py`, GeoNames CC BY 4.0), `orte-modul.js`: lokales Ortsverzeichnis Deutschland für die Kartensuche und die Ortsmitte von Blaulichtmeldungen auf Klick; rät nie (docs/meldungen.md).
- `arbeitsstand-modul.js`: Arbeitsstand (Sichern/Laden in der Navigation; nur auf Klick, kein Autosprung, nicht Teil des Fallpakets; prüft beim Laden die Identität von Fall und eigenem Dossier).
- Zugang zu Zielen: `zielZugang(id)` für Dossiers, Pins und Zonen, gemeinsam für Oberfläche und Terminal. Es zählt ausschließlich die **manuelle** Dossiersperre; PIN/ZO und Sichtungen erben sie.
- `terminal-locale.js`: Locale-Referenz `en_US.UTF-8` (Ubuntu 24.04, coreutils 9.4) als Kollationstabelle, erzeugt von `tools/gen-locale-en_US.py`; vor `profil-modul.js` geladen; bestimmt nur die Anzeigereihenfolge (`ls`), nie Namensauflösung oder Zugriff (Entscheidung Shadow 24.11.2026, `docs/phase6a-plan-pwd-cd-ls.md` 9.13).
- `terminal-sys.js`: simulierte Systemkonfiguration (Paket 3, docs/terminal-sys-konzept.md): Installation von `/etc` ins VFS (root, einmalig je Datei), schreibgeschützte Vorlagen unter `/usr`, Prüfung von pppd-/chat- und WireGuard-Dateien, Hostname, QTH von predict; vor `profil-modul.js` geladen. sudo ist getrennt in Systemverwaltung (Dateibefehle, Schreiben nur unter `/etc`) und Rechercheberechtigung (`open`, `map`). Der Kommunikationsablauf muss mit der Standardkonfiguration ohne zusätzliche Befehle und Wartezeiten funktionieren (A0, `tests/terminal-sys.js`).
- `terminal_lokal.py`: lokale Dateibrücke (Archivordner neben dem Starter, Exportarten pin, zone, sichtung; Ersetzen nur eigener unveränderter Dateien; Nmap-Anbindung). `docs/terminal.md`: Statusanzeigen im Fensterkopf und Grenze Simulation / echte Zugriffe.
- Terminal-nmap: echtes installiertes Nmap über die Brücke (`nmap-start/-read/-stop`), Argumente ohne Shell und ohne Einschränkung (Entscheidung Shadow); scannt die echten Schnittstellen des PCs, nicht die Simulation. Test `tests/terminal-nmap.js` mit Ersatz-nmap (nur POSIX), Windows-Abnahme lokal bei Shadow.
- Terminalbenutzer: `raizo` (Prompt `raizo@terminal:~$` im Heimverzeichnis /home/raizo), kein root, damit sudo ein Kennwort verlangen kann; Abweichungen in docs/terminal.md.
- Start: Windows `START_TERMINAL.bat` (Edge-Anwendungsfenster mit Dateibrücke, Python 3, interner Helfer `tools/start-edge.cmd`); optional `START_TERMINAL.bat --no-bridge`. Linux `START.sh` ohne Brücke. Keine separaten Kartenstarter; GPU und Profilpfad erhalten.

## Tests

`node tests/runall.js` führt die Standardauswahl aus (Playwright, Passwort `pw-test-123`); einzelne Skripte: `node tests/runall.js zev zp`. Gleichzeitig laufen höchstens `FT_PARALLEL` Skripte (Vorgabe: Anzahl der Kerne). Historische Skripte des stillgelegten Missionsablaufs sind nur namentlich aufrufbar. Bekannt rot oder instabil: `m1flow`, `wk3`, `dp`; `lage-box` unter Parallellast. Ausgemusterte Tests: docs/r5-bereinigung.md. CI: `.github/workflows/ci.yml` führt die Standardauswahl bei jedem Pull Request gegen `main` und jedem Push auf `main` aus; Die Standardauswahl wird im Gesamtworkflow in zwei disjunkte parallele Jobs (`--geospatial`, `--rest`) aufgeteilt; `--plan` prüft die Partition und Pflichtdateien, gemeinsames Abschlussgate verlangt beide und Syntax/Python. `.github/workflows/geospatial-ci.yml` bietet nur noch einen optionalen manuellen Fokuslauf. Laufzeitberichte pro Skript werden als Artefakte aufbewahrt. Neue Kartenregressionen gegen den parameterlosen Produktionsstart; explizite Vergleichs-/SVG-Tests nur für ihre eigenen Verträge. Die früheren phasengebundenen Workflows sind entfernt (siehe docs/AKTUELL.md).

## Git

`main` ist der Hauptstand (nicht geschützt). Historie ersetzt ZIP-Backups. Pull Requests werden als Draft eröffnet, mit Teststand und Ungeprüftem in der Beschreibung.
