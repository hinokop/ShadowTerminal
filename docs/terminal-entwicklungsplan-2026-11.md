# Shadow Terminal – verbindlicher Entwicklungs- und Prüfplan

**Statusvermerk (22.11.2026):** Die Schritte 1 bis 5b (PR #97, #95, #96, Phase 5a und 5b, PR #98 bis #108) sind in `main` integriert; die in diesem Plan genannten Pull-Request-Nummern und Draft-Hinweise sind Historie. Fortgeschrieben wird der Stand in [AKTUELL.md](AKTUELL.md). Die Leitprinzipien und Regeln dieses Plans gelten weiter, solange keine neuere ausdrückliche Entscheidung von Shadow vorliegt.

Stand: 2026-11-21. Durch Shadow („Master Wayne“) freigegebene **Reihenfolge der Arbeiten**. Dieses Dokument beschreibt geplante Änderungen; es behauptet nicht, dass diese bereits implementiert oder getestet sind. Bei Abweichungen gelten neuere ausdrückliche Entscheidungen des Eigentümers. Immer die tatsächlich ausgecheckten Branches/SHAs prüfen.

## Leitprinzipien

1. **Zuerst Stabilität und nachvollziehbare Tests, dann Realismus.** Kein großer gleichzeitiger Umbau von Terminal, Mission und Oberfläche.
2. **Reale Vorbilder vor Sonderbefehlen.** Künftige Terminaloperationen orientieren sich nach Möglichkeit an existierenden Unix-/Linux-Werkzeugen, Dateisystem- und Prozesskonzepten. Das reduziert eigens erfundene Syntax, Hilfetexte und Fehlersituationen. Die Umsetzung bleibt zunächst eine kontrollierte Simulation – kein unbeschränkter Host-Shell-Zugang.
3. **Kein Verhalten fälschlich als echt ausgeben.** Reale Schnittstellen (z. B. die lokale Dateibrücke und Nmap) sind von simulierten Werkzeugen zu unterscheiden. Fiktive VAULT-Begriffe und Ausgaben sind Übergangszustand, keine Zielarchitektur.
4. **Daten- und Bedienkompatibilität.** Vorhandene Profilformate, Exportdateien, Dossiernummern, Pin-/Zonenkennungen, Kartenverknüpfungen und die funktionierende PPP-/tmux-/PREDICT-Kette erhalten, soweit keine Änderung ausdrücklich freigegeben wurde.
5. **Schrittweise Englischumstellung.** Zunächst Terminalbefehle, Hilfe, Status- und Fehlermeldungen, anschließend weitere sichtbare UI-Bereiche. Zu jedem Textwechsel gleichzeitig Tests und Dokumentation aktualisieren. Kommunikation und interne Arbeitsdokumentation dürfen vorläufig Deutsch bleiben.
6. **Branch und Draft-PR pro zusammenhängender Änderung** mit überprüfbarem Diff und klar dokumentierten Abhängigkeiten. Keine automatischen Merges, keine Force-Pushes und keine Profil-/Dateilöschungen ohne Freigabe.

## Verbindliche Schrittfolge

### 1. Baseline auf `main` stabilisieren

- `tests/terminal-pin-suche.js`: Die Annahme, ein abgeschnittener `PIN-00x`-Bezeichner lasse sich bei mehreren `PIN-00x`-Objekten eindeutig per Tab ergänzen, ist falsch.
- Nur die widersprüchliche Testerwartung korrigieren; die vorhandene Auswahllisten-Prüfung (einschließlich gesperrter ID ohne Klarnamen) beibehalten. Keine Produktcodeänderung zur Befriedigung eines falschen Tests.
- Gezielter Test `terminal-pin-suche`; danach relevante Regressionstests und Standardauswahl. Bekannte unabhängige `m1flow`-/Lastinstabilitäten getrennt ausweisen.
- Dieser Fix und der vorliegende Arbeitsplan befinden sich in einem gemeinsamen vorbereitenden Draft-PR. Erst nach Abnahme nach `main` übernehmen, bevor die anderen Drafts neu basiert werden.

### 2. PR #95: Namensnavigation kontrolliert fertigstellen

- Direktes `map <Name>` / `open <Name>`, Aliase und Tab-Ergänzung prüfen: exakter Treffer vor Präfix; bei Mehrdeutigkeit keine automatische Navigation.
- **Verbindlicher Merge-Blocker für #95:** Die noch wirksame Altlogik `infoGesperrt` darf keine Dossier-Klarnamen über direkte Namensauflösung, Tab-Ergänzung oder Mehrdeutigkeits-/Trefferlisten preisgeben. Bis Phase 5 nur vollständig freigegebene Dossiers in solche Namensindizes aufnehmen; vorhandene Kennungs-/Sperrregeln beachten. Dafür gezielten Regressionstest mit einem durch `infoGesperrt` beschränkten Dossier ergänzen. **#95 nicht vor diesem Fix mergen.** Der Missionsaspekt ist als Produktentscheidung entfallen, aber noch im Code; Phase 5 entfernt die Altlogik rückwärtskompatibel. Das ist kein akzeptiertes Übergangsleck.
- Kollision „gesperrter exakter Name“ vs. „sichtbarer längerer Präfix“ explizit behandeln; keine stille falsche Navigation.
- Maskierung des bereits angezeigten Scrollbacks und Verhalten bei erneuter Entsperrung testen. Keine ungezielte Löschung anderer Befehlsausgaben.
- Regressionstests und Dokumentation auf denselben Commit abstimmen. Ein umfassendes Windows-GUI-Testpaket erst an einem geeigneten Integrations-Meilenstein erstellen, nicht verpflichtend für jeden isolierten #95-Fix. #95 bleibt Draft bis zur Abnahme.

### 3. PR #96: Archiv und getrennte Objektnavigation kontrolliert fertigstellen

- **Freigegebene Semantik unbedingt erhalten:** `map PIN-...` öffnet Pin auf Karte; `map ZO-...` öffnet Zone auf Karte. `open PIN-...` / `open ZO-...` öffnen das zugehörige Dossier; ohne Link `No linked dossier`. `open P-/O-/L-...` öffnet direkt das Dossier.
- `map pins` zeigt nur Pins; `map zones` nur Profilzonen (ZO). Dass Zonen keine Pins sind, gilt auch für Suche, Tab und Navigation.
- Der vorläufige `exports` / `open export`-Katalog darf keinen zweiten Berechtigungspfad schaffen: `cat` über die lokale Archivbrücke und andere Wege auf dieselben geschützten Dateien gehören in die Sicherheitsprüfung. Technische Grenze klar benennen: Eine Terminal-UI-Sperre allein ist kein Schutz gegenüber direktem Dateisystemzugriff.
- Die derzeitige 500-Einträge-Grenze der `ls`-Brücke darf keine still ausgelassenen archivierten Datensätze verursachen. Vollständige/deterministische Erfassung oder eine überprüfbare paginierte Lösung.
- SHA-256, Auswahl registrierter Fassung, Revisionen, nachträgliche Sperrung und Scrollback mit echten Brückenoperationen sowie Windows testen. Mocks allein belegen keine echte Archivbrücke.
- Die widersprüchlichen Annahmen über eindeutige Präfixergänzung in `tests/terminal-vault.js` und `tests/terminal-objektnavigation.js` nach dem Baseline-Fix anhand der tatsächlich vorhandenen Mehrfachtreffer korrigieren; Auswahllisten- und Sperrprüfungen erhalten. Testfehler nicht durch fehlerhafte Produktlogik beheben.
- Test-/Dokumentationsabweichungen nach jedem Commit korrigieren. #96 hängt von #95 ab; nach dessen Merge Basis kontrolliert aktualisieren.

### 4. Abnahme und Merge-Reihenfolge

1. PR #97: Baseline-Fix gezielt testen und nach dokumentierter Freigabe nach `main` integrieren.
2. PR #95: Die Änderung aus #97 übernehmen, temporären `infoGesperrt`-Namensfilter samt Regressionstest ergänzen, anschließend gezielte Tests und vollständige Standardauswahl; erst nach separater Abnahme mergen. Kein neues Namensleck auf `main` zulassen.
3. PR #96: Zuerst #95-Stand übernehmen; die beiden verbliebenen widersprüchlichen Tab-Testzeilen korrigieren und Archiv-/Brückenbefunde prüfen, dann gezielte und vollständige Tests; nach gesonderter Abnahme mergen. Keine vorgezogenen Extra-Branches für eng gekoppelte Änderungen erforderlich.
4. Gebündelten Windows-Oberflächentest ansetzen, sobald der integrierte Anwendungsstand praxisreif ist oder ein konkreter Eingriff ihn erfordert.

**Sichtungen/PR-Reviews** benötigen keinen automatischen Volltest; Quelltextbefunde sind ausdrücklich als nicht ausgeführt bzw. statisch geprüft zu kennzeichnen. Bei **Merge-Freigaben** genügt ein erfolgreicher Einzeltest nicht: gezielte Regressionen und die volle Standardauswahl sind mit Branch-SHA und bekannten unabhängigen Fehlern zu dokumentieren. Ergebnisstatus **bestätigt / fehlgeschlagen / nicht ausgeführt**; keine ungeprüfte Merge-Freigabe.

### 5. Alte Missions-/Ansprechpartnerlogik ausbauen

- **Ausdrücklich freigegeben:** der Missionsaspekt soll entfallen; `infoGesperrt`, `wissen`, `STATE.infozugang`, alte Freigabemasken, Reducer-Pfade und Missionshinweise in Tests/Dokumentation vor Entfernung vollständig inventarisieren.
- Ehemals missionsabhängige „Freigabe durch Ansprechpartner“ soll nicht beibehalten werden.
- **Beibehalten:** manuelle Dossiersperren, konsistente PIN-/ZO-Zugriffsregeln, Benutzeridentitäten, beabsichtigte Passwortabfragen und Prüfsummen.
- Gespeicherte Profile, Fallpakete und Altbestände rückwärtskompatibel lesen. Keine übergreifende Funktionsentfernung allein wegen ähnlicher Namen.
- Eigener PR mit gezielten automatisierten Tests für Altdaten; umfassende Windows-Oberflächenabnahme erst als gebündelter Integrationsschritt.

### 6. Realismus- und Sprachphase in kleinen PRs

- Zunächst eine Befehls-/Verhaltensmatrix erstellen: Wo existiert ein reales Vorbild (`find`, `grep`, `ls`, `cat`, `stat`, `sha256sum`, `sudo`) und welche Daten/Kommandos sind aus Kompatibilitätsgründen app-spezifisch? Realistische Ausgabe nur dort beanspruchen, wo Semantik stimmt.
- Darauf aufbauend virtuelle Verzeichnisstruktur, konsistente Exit-Codes, Datei-/Prozesszustände, Zugriffsmodell und Hilfe ausarbeiten. Vorhandene `exports`-/VAULT-Funktionalität **ablösen oder unterlegen**, ohne archivierte Dateien umzubenennen oder Karten-/Dossierbezüge zu beschädigen.
- `sudo` langfristig an realistischere Autorisierung einzelner Operationen annähern statt stiller dauerhafter globaler Entsperrung; gesonderte Entscheidung und Migration nötig.
- Oberfläche/Terminal in nachvollziehbaren Etappen Englisch übersetzen, jede Etappe mitsamt Dokumentation und wortlautabhängigen Tests.
- Kein echter Host-Befehlsinterpreter, kein freier Zugriff auf das Betriebssystem und keine zusätzlichen Netz-/Dateirechte als unbeabsichtigter „Realismus“-Effekt.

## Windows-Testpaket-Regel – präzisiert durch Shadow am 2026-11-21

**Ein versioniertes Windows-Testpaket wird erstellt, wenn Shadow die gesamte Oberfläche bzw. einen umfassenden integrierten Anwendungsstand unter Windows testen soll.** Gemeint ist ein zusammenhängender manueller Abnahmedurchlauf durch Navigation, Terminal, Karte (einschließlich 3D, soweit relevant), Dossiers, Profil, Archiv und lokale Dateibrücke. Der Umfang wird je Meilenstein ausdrücklich festgelegt.

Für kleine isolierte Codeänderungen oder Testkorrekturen **kein obligatorisches neues Testpaket**. Stattdessen gezielte automatische Regressionen, dokumentierter Test-/Review-Stand und, soweit sinnvoll, eine kurze manuelle Einzelprüfung im PR. Ein Windows-spezifischer Fehler kann ausnahmsweise auch zwischen den großen Meilensteinen einen kurzen Praxistest erforderlich machen; dies ist keine Pflicht zur vollständigen Oberflächeabnahme.

Ein umfassendes Windows-Testpaket enthält:
- exakten Branch/Commit, separaten Testordner und Testprofil/Backup, lokale `kartenschluessel.js` (niemals committen) und `START_TERMINAL.bat`;
- reproduzierbare Testdaten und eine geordnete Schrittfolge durch die zu prüfenden UI-Bereiche; Eingaben/Befehle, Sollzustände, Fehlerfälle und Regressionsfälle;
- relevante Playwright-Kommandos und Standardauswahl, Voraussetzungen, Ergebnisvorlage und bekannte Einschränkungen;
- klare Trennung zwischen statischer Prüfung, ausgeführten Automatentests und tatsächlich unter Windows bestätigter Bedienung.

Das für den vorbereitenden Test-Fix bereits angelegte `TESTPAKET_04_PIN_TAB_BASELINE.md` ist eine **optionale gezielte Prüfanleitung**, kein Präzedenzfall für ein Testpaket pro Commit. Über Abnahme und Merge entscheidet Shadow nach ChatGPT-Prüfung.

## Kontrollpunkte für Claude und ChatGPT

- Vor jeder Änderung aktuellen `main`-Stand, #95/#96-Heads und PR-Basis verifizieren: ältere Review-SHAs dürfen nicht ungeprüft als aktuell gelten.
- Jeden Befund als **Code-defekt / Testfehler / Altlast / gewünschte Verhaltensänderung / ungeprüfte Hypothese** klassifizieren.
- Nur explizit abgenommene Semantik umsetzen, insbesondere die oben genannte `map`/`open`-Trennung.
- Keine Arbeit an späteren Phasen vor Abschluss der aktuellen Phase, sofern Shadow keine neue Reihenfolge verfügt.
- Referenzen: `CLAUDE.md`, `docs/terminal.md`, `docs/datenvertrag.md`, `tests/runall.js` und zugehörige PR-Testpakete.


## Verbindliche UX-Entscheidung vom 10.12.2026

Quelle: [Master Waynes Abnahme-/Produktentscheidung in #147](https://github.com/hinokop/ShadowTerminal/pull/147#issuecomment-7589989578). Die reguläre Oberfläche wird auf unmittelbar sinnvolle operative Arbeitsfunktionen konzentriert. Technische Implementierungsdetails (Speichergröße, Format-/Quotenhinweise, Migration, Sicherungsverwaltung, Speicherbereinigung, Profil leeren) nicht dauerhaft im regulären Dossier-/Profilpanel ausstellen. Separate, bewusst aufgerufene Wartung für notwendige technische Eingriffe; Schutz-, Fehler- und Bestätigungsmeldungen kontextuell erhalten. Die abgesicherte Speicher-/Recoveryarchitektur bleibt unverändert nutzbar; kein automatischer destruktiver Vorgang. Keine Vereinfachung der Kartenwerkzeuge oder Wegfall ihrer Fähigkeiten.

**Ziel für den Dossierbereich:** „Profil laden“ als dokumentiertes, versioniertes, KI-erzeugbares Einzeldossier-Austauschformat (vollständige Vorabvalidierung, Vorschau/Bestätigung, additive Übernahme, keine stillen Überschreibungen oder Verluste). „Profil sichern“ exportiert gezielt das ausgewählte Dossier mitsamt zugehörigen Daten, Bildern und Belegen. Referenzumfang, IDs/Kollisionen, Wiederholungen, Dateien/Prüfsummen und Grenzen eindeutig vertraglich definieren. Keine ausführbaren Inhalte oder impliziten Netzwerkaktionen; keine neue KI-Anbindung oder Übermittlung echter Nutzerdaten erforderlich. Vollständiges Profilbackup separat, bestehende Formate nicht stillschweigend umdeuten. Die derzeit gleichnamigen Buttons besitzen noch profilweite Semantik; portabler Profilexport ist keine Vollsicherung, enthält keine externen Dateien. Umsetzung und Regressionen folgen in eigenem Paket. 

**Reihenfolge:** V5, B1 und Review-Stabilisierung #149 integriert. Jetzt UX-/Dossieraustausch-Paket vor K6; B1 enthält diese Umgestaltung nicht. [Status](AKTUELL.md), [UX-Konzept](ux-dossieraustausch-konzept.md).

## Ergänzung vom 10.12.2026 – Review und Deutschlandausbau

Auftrag Master Wayne nach [Codex-Gesamtreview](https://github.com/hinokop/ShadowTerminal/blob/f7984216052c76aad1eb6bb160500d37dec3e253/docs/review-2026-12-10/README.md): [Stabilisierung](review-stabilisierung-2026-12-10.md) vor Fortsetzung des UX-Pakets; B1 integriert. Danach K6 zunächst mit Hamburger Orthofoto-Pilot und Berlin/NRW als Referenzen. [K6-DE](https://github.com/hinokop/ShadowTerminal/blob/52be242081dfca24257aba45f02136ea58f29bfa/docs/k6-deutschland-ausbau.md) verbindliches Langzeitziel: alle 16 Länder schrittweise mit den jeweils besten belastbar nutzbaren Geodaten und geeigneten öffentlichen regionalen Quellen qualifizieren. Begleitender Ausbau ab K6 zwischen den Intelligence-Meilensteinen, keine Blockade von Public Video Intelligence/T6–T9/RSS/Analyse/T10 bis zur bundesweiten Fertigstellung. Quellen-/Rechte-/Ressourcen-/Sperrvertrag und Übersicht bleiben unverändert bindend.


## Ergänzung 11.12.2026 – K6 und Intelligence

[Leitfaden e4ab3d7](https://github.com/hinokop/ShadowTerminal/blob/e4ab3d7255450f4d955c1344ef8d55566c8519be/docs/k6-intelligence-umsetzungsleitfaden.md) und [Nachtrag](https://github.com/hinokop/ShadowTerminal/pull/145#issuecomment-7603004063) vom 11.12.2026 gesichtet: A1–A3 angenommen; Herkunft realer/berechneter Daten, interne Trennung virtueller Daten, Kamerabeobachtungen als Sichtung/Falleintrag, open CAM öffnet Feed. Qualifizierte Darstellungsquellen automatisch ohne Einzelfreigabe; lokale Objekt-/Fall-/Dossierdaten niemals an Anbieter übermitteln. Globaler Online-/Offline-Schalter bleibt bis ausdrücklicher Entscheidung unverändert. Kein externes Geocoding oder RSS-Freigabe aus dieser Entscheidung ableiten. K6a Charakterisierung/Quellenvertrag vor K6b Hamburg; Abruftor, Lebenszyklus und Ereignisregister in den vorgesehenen Phasen. Externe Player können innerhalb des Frames eigene Abrufe auslösen, nicht durch ein Parent-fetch-Abruftor vollständig kontrollierbar; V0 muss Sandbox, Referrer, keine übergebenen lokalen Daten und Beendigung praktisch nachweisen. Betrachteter Kartenausschnitt kann dem Anbieter trotz lokaler Pins mittelbar Standortinteresse verraten; nicht als vollständige Anonymität deklarieren. UX unverändert vollständig lokal. Keine Netz-/Kartenänderung jetzt.

## Ergänzung 13.12.2026 – Kartenstabilisierung nach Windows 18/18.1

#154 Hamburger Orthofotos technisch qualifiziert; Bildqualität vom Eigentümer bestätigt, Performance noch nicht abgenommen. #155 K6c/d hält Map-/Source-Identität, Parken/Bewegungsende, regionalen Übergang, Hysterese, WMTS-Pläne, größeren begrenzten Renderer-/RAM-Cache und standardmäßig aktives quellengebundenes Archiv (Opt-out bleibt) bereit. [Gegenreview](https://github.com/hinokop/ShadowTerminal/pull/155#issuecomment-7663349097) und erneute Windows-Beobachtung: natürliche transparente Landesgrenze sowie kachelförmige Lücken innerhalb der Region. Screenshotbefund ohne Nutzerkoordinaten/Profilinhalte; Ursache nicht allein aus Bildern beweisbar. Korrekturpaket vor erneuter Abnahme. Zusätzliche Cache-Wiederverwendung nur bei nachweislich zulässigen Headern; keine pauschale Ausnahme für nichtkommerziellen Gebrauch, HH weiterhin ohne Archiv/extra RAM. Ein flächendeckender bedarfsgesteuerter Untergrund (qualifizierte Sentinel-Übersicht unter regionalen Detailbildern, klare Attribution/Layeridentität) ist nach Vergleichsmessung separat zu entwerfen: aktuelle Auswahl über Mittelpunkt allein kann transparente Landesränder und Teilausfälle nicht füllen. Kein Massendownload, keine neue Anbieterfreigabe, keine Hintergrund-Vorabrufe. Bestehende Marker, Werkzeuge, Sperr- und Profilverträge unverändert. Kein Merge ohne Freigabe.

### K6e-Pilot 13.12.2026

K6c/d [49057277918](https://github.com/hinokop/ShadowTerminal/actions/runs/49057277918) vollständig grün. Hamburg in Automatik erhält zunächst den bestehenden EOX/Sentinel-2-Datensatz als grobe bedarfsgesteuerte Grundabdeckung (maximal Quellzoom 12), getrennte Layeridentität, eigener Abruf- und Fehlervertrag, 32/8 MiB HTTP-frischer Zusatz-RAM, keine zusätzliche Archivierung. Regionales Detail liegt darüber, Vektor-/private Objektlayer bleiben oben. Manuelle Quellenwahl exklusiv, keine neuen Provider/Prefetch. Pixelprüfung mit transparentem Detail und synthetisch unterscheidbarem JPEG-Untergrund; isolierter Untergrundfehler darf HH nicht deaktivieren. Pilot vor Ausweitung auf übrige Regionen und erneuter Windows-Abnahme. Ressourcenverbrauch und Zeit bis Schärfe noch zu messen. Details docs/quellen/HH-dop.md; keine Mergefreigabe.

### K6e-Ausweitung nach grünem Pilotgate

[49125156831](https://github.com/hinokop/ShadowTerminal/actions/runs/49125156831) auf 5eada45 vollständig grün nach gezieltem Wiederholungslauf (98/119/10). K6e gleiche bedarfsgesteuerte Grundabdeckung für alle fünf vorhandenen regionalen Detailquellen im Automatikmodus; kein doppelter Sentinel-Layer, kein zusätzlicher persistenter Speicher. Eine Source bei regionalen Wechseln, HTTP-frischer 32/8-MiB-RAM innerhalb Kartenkontext, vollständige Räumung bei Widerruf/Abbau/Leer. Bestehende manuelle Wahl, Archiv-/Freigabeverträge, Attribution, getrennte Fehler und Originaldaten unverändert. Tests mit allen fünf Regionen, tatsächlicher Layer-/Texturprüfung (Berlin) und Pixelprüfung (HH), unabhängigen Detail-/Grundabrufzählern. Neue CI offen; Windows 18.2 erst nach Grün. Keine Mergefreigabe.
