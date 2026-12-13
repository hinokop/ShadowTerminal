# Shadow Terminal – aktueller Stand

**Stand:** 13.12.2026 · `main` f3521e8 (K6a #153 integriert; Post-Merge grün). #154 Hamburg 4a64b25, 97/119/10 grün; Windows 18: gute Bildqualität, Performance beanstandet. #155 K6c/K6d 8bff1ac, [CI 49047301536](https://github.com/hinokop/ShadowTerminal/actions/runs/49047301536) 98/119/10 grün; Windows 18.1 teilweise besser, erhebliche dunkle Kachelbereiche weiterhin sichtbar. [ChatGPT-Gegenreview](https://github.com/hinokop/ShadowTerminal/pull/155#issuecomment-7663349097). K6c/d gezielte Korrekturen auf #155: 917031e Gate 49050509697 97/98 Geospatial, 119/119 Standard, 10/10 Python; neuer K6c-Test rot (ProviderDrain, eine ausstehende Anfrage), Rest grün. Gezielte Fixture-Isolierung und phasengenaue Abrufdiagnose im Folgecommit, neues Gate ausstehend; keine Mergefreigabe. Archivdefault an mit Opt-out, HH ohne Archiv und zusätzliche RAM-Wiederverwendung nicht qualifiziert; übriger zusätzlicher RAM nur HTTP-frisch (384/96 MiB).

Diese Datei ist die zentrale Statusdatei. Sie trennt streng zwischen dem, was **in `main`** gilt, und dem, was nur in **offenen Pull Requests** vorliegt. Pflege: bei jedem Merge in `main` aktualisieren, Stand und `main`-Commit nachführen. Entwicklungsregeln stehen in [CLAUDE.md](../CLAUDE.md), nicht hier.

## 1. Stand von `main`

**Produkt:** Lokales Recherchewerkzeug (Vanilla JavaScript, ohne Build-Schritt, `file://`-fähig) in der Oberfläche eines Feldterminals. Früher ein Spiel, heute ein Werkzeug. Module: Profil, Dossiers, Karte, Ablage, X; dazu ein Terminal (Profanity, tmux, PPP, PREDICT, echtes Nmap über die lokale Brücke). Die Karte (2D und 3D, Pins, Profilzonen, Ebenen, Messung, Protokoll, Wetter, Verknüpfungen) ist ausdrücklich nicht zu vereinfachen; verbessert werden dürfen Auflösung, Zoom, Bedienung und Performance. Visuelle Identität einschließlich Libelle bleibt erhalten.

**Integrierte Pakete seit #135:** Paket 1 VFS (#137, `07a736d`), Paket 2 `/intel` (#138, `8773b37`), Paket 3 Systemkonfiguration (#139, `e5914d1`), Paket 4 Dateiintegration/Exporte (#140, `bc4b23e`), Paket 5 Recherchewerkzeuge/Shell-Pipelines (#141, `752b5c4`). Alle gemergt; der aktuelle vollständige Post-Merge-Teststand umfasst ihre Regressionen. Geospatial V2 K1–K4 (#142, `28a7af9`) ist regulärer Renderer, auch bei direkter index.html: vier Onlinebasiskarten, gemeinsame zugangsgefilterte Objekte, Kamera, Legende, Suche, Inspektor, 2D/3D, Messung, lokaler optionaler Bildspeicher (30 Tage), SVG-Rückfall ohne Onlinefreigabe. Gespeicherte explizite Onlinefreigabe erlaubt Basiskarten-/Wetterabrufe beim Start, ohne erneuten Klick. Ohne ausdrückliche Freigabe keine solchen Abrufe. Entwicklungsplan und Abnahmen: [geospatial-v2-entwicklungsplan.md](geospatial-v2-entwicklungsplan.md). K5 (#144) integriert: freie Geometrien und Messwerkzeuge, geprüfte Profilversion 2, transaktionaler Wiederanlauf und Verbraucherparität; Details im [K5-Verlauf](geospatial-k5-verlauf.md).

**Zustandsformat:** `STATE_VERSION = 5` (`index.html`, seit #111). Der aktive Zustand enthält keine Missionsfelder mehr; Zustände der Formate 2 bis 4 werden beim Laden verlustfrei überführt, die Missionsfelder liegen unverändert in `STATE.altbestand` und werden nur über `ALT()` gelesen. Vor der Überführung wird der bisherige Rohstand unter `fieldterminal.v1.v4-sicherung` gesichert; bei Lese-, Schreib- oder Sicherungsfehlern wird in der Sitzung nichts überschrieben (Sperre mit Meldung, ungültiger Stand unter `fieldterminal.v1.defekt`). `SCENARIO.missionen` wird für die Überführung älterer Formate benötigt und bleibt.

**Rückweg:** Ein auf Format 5 überführtes Profil darf nicht mehr mit einem Stand vor #111 geöffnet werden. Der ältere Stand erkennt Format 5 nicht, legt den Zustand roh unter `fieldterminal.v1.defekt` ab und beginnt mit einem neuen Zustand. Rückweg nur über eine Kopie des Ordners `profil` oder die Sicherung `fieldterminal.v1.v4-sicherung`.

**Phase 5 (Abbau der alten Mission) in `main`:**

| Phase | Inhalt | PR |
|---|---|---|
| 5a | Recherchezugang von historischer Missionsfreigabe entkoppelt (nur manuelle Dossiersperren) | #98 |
| 5b1 | Ansprechpartnerfilter beim Sichtungs-TXT-Export entfernt | #99 |
| 5b2 | Karten- und Dossierrecherche von Missionsfreigaben gelöst | #100 |
| 5b3 | Rudiment- und Freigabemaske aus der Dossieroberfläche entfernt | #101 |
| 5b4 | Registratur aus der Ablage entfernt, Recherchezugriffe entkoppelt | #102 |
| 5b5 | Missionsnachträge aus der produktiven Dossieransicht entfernt | #103 |
| 5b6 | Modul Dossiers im Altzustand identisch zum Recherchebetrieb | #104 |
| 5b7 | Missionsbetrieb stillgelegt (`missionsbetrieb()` liefert `false`) | #105 |
| 5b8 | Unerreichbarer Code entfernt (erste Tranche) | #106 |
| 5b9 | Missionskern entfernt | #108 |
| 5c0 | Bestandsaufnahme Zustands- und Profilschema ([phase5c-schemainventar.md](phase5c-schemainventar.md)) | #109 |
| 5c1a | Notizen und Operative Einschränkungen als Profiltexte | #110 |
| 5c1b | Zustandsformat 5 mit Altbestand, Rohsicherung, abgesicherte Lade- und Speicherpfade, Entkopplung von P-0001 bis P-0003 und der Adresse in der Kopfzeile | #111 |
| 5c2a | Verbliebene Missionsdaten im Dossier ausgeblendet (Entscheidung C), Daten unverändert in `STATE.altbestand` | #116 |
| 5c2b (a) | Stillgelegter Ereignisblock in `tickModule` und seine Helfer (`meldeText`, `meldungLiegtVor`, `VK`, `vkStatus`, `fensterZelle`) sowie `widerspruchOffen()` entfernt | #118 |
| 5c2b (b) | `IZ()` und `aussagenListe()` entfernt, Tests auf direkte Altbestand-Zugriffe umgestellt; neue Tests `phase5c2b-frischer-zustand` und `phase5c2b-karte-altbestand` | #119 |
| 5c2b (b), Tests | `phase5b4-arbeitszugang`, `sichtung-export`, `terminal-namensnavigation` zusätzlich gegen migrierten Format-4-Zustand mit historischen Freigabestufen | #121 |
| 5c2b (c), Analyse | Entwicklerkonsole, `SCENARIO.abfragen`, ungenutzte Helfer ([phase5c2b-c-analyse.md](phase5c2b-c-analyse.md)); nur Dokumentation | #120 |
| 5c2b (c), D2 | Überlagerte zweite Deklaration `sichtungText(e)` aus `index.html` entfernt; neuer Standardtest `phase5c2b-sichtungtext` (Merge-Commit `67e1279`) | #123 |
| 5c2b, Export | Sichtungs-TXT-Export: `Güte` (gespeicherte Bewertung) und `Aktualität` (Alter) getrennt, Objekttext `[object HTMLSpanElement]` behoben; Standardtests `phase5c2b-sichtungtext` und `sichtung-export` angepasst | #125 |
| 6a, Plan | Plan zur Unix-Semantik von `pwd`, `cd`, `ls` ([phase6a-plan-pwd-cd-ls.md](phase6a-plan-pwd-cd-ls.md)) und Messsonde; nur Dokumentation, Entwurf | #126 |
| 6a, Architektur | Abschnitt 9 des Plans: Dateisystem-Schnittstelle, Befehlskontext, Zugriffsentscheidung, Konformitätsklassen, Etappe 6a-0; Entscheidung Variante B als Zielverhalten; nur Dokumentation | #127 |
| 6a-0 | Dateisystem-Schnittstelle `TERMINAL_FS`, Befehlskontext mit `args`, explizitem `cwd`, Exit-Code, stdout/stderr; `pwd`, `cd`, `ls` ohne Verhaltensänderung; Tests `terminal-fs-ist`, `-schnittstelle`, `-vergleich` | #128 |
| 6a-1 | `pwd` als Bash-Builtin (Optionen, Fehler, Hilfe, Rückgabewerte); Entscheidungen zu Abschnitt 7 des Plans (7.1); Test `terminal-pwd-bash`; `docs/terminal.md` | #130 |
| 6a-2 | `cd` als Bash-Builtin, strenge Schreibweise der Archivpfade (nur für `cd`), interner `OLDPWD`, Sitzungsende setzt Arbeitsverzeichnis zurück; Test `terminal-cd-bash`; Windows-Abnahme erfolgreich | #132 |
| 6a, Sicherheit | Variante B: Namen gesperrter Archivobjekte (Pin, Zone, Sichtung) in `ls`, Tab und strenger `cd`-Prüfung verborgen; Sperrstandwechsel verwirft Zwischenspeicher, Auswahl, Vorschlag und Verlaufseinträge, bereinigt `ls`-Scrollback; Tests `terminal-fs-ist` (umgekehrt), `terminal-fs-sperrstand`; Merge-Commit `40773b3`, Plan 9.11 | #133 |
| 6a-3 | `ls` mit GNU-Optionen und Operanden (`-a -A -d -F -h -l -1`, Langoptionen mit Abkürzungen, mehrere Operanden, GNU-Fehlertexte, Basisnamen-Prüfung bei Pfadoperanden); Test `terminal-ls-gnu`; Merge-Commit `88686de`, Plan 9.12 | #134 |
| 6a-4a | Locale `en_US.UTF-8` als verbindliche Referenz (`terminal-locale.js`, Generator `tools/gen-locale-en_US.py`), Sortierung und `.`/`..` bei `ls`, typografische Anführungszeichen der gnulib-Meldungen; Tests `terminal-locale`, `terminal-ls-gnu` (84 Aufnahmen unter en_US.UTF-8); Plan 9.13 | #135 |
| 5c2b, Inventur | 50 Nicht-Standardskripte mit `IZ(` ([phase5c2b-inventur-nichtstandard.md](phase5c2b-inventur-nichtstandard.md)); Dokumentation und Messwerkzeuge | #122 |

Vorangegangen: Terminal-`sudo`, Namensnavigation und Archivkatalog sowie Test-Baseline und Entwicklungsplan (#93 bis #97); Doku zu Karten-Konsolenbefunden (#107). Manuelle Dossiersperren, Pin- und Zonenzugriff über `zielZugang` und Profilkompatibilität sind erhalten.

**Tests:** `node tests/runall.js` führt die Standardauswahl aus (89 Skripte bis #110, 91 mit #111, 92 seit #115 mit `dossier-sperre`, 93 seit 5c2a mit `phase5c2a-altdaten`, 94 seit 5c2b (a) mit `phase5c2b-tickblock`, 96 seit 5c2b (b) mit `phase5c2b-frischer-zustand` und `phase5c2b-karte-altbestand`, 97 seit D2 (#123) mit `phase5c2b-sichtungtext` , 100 seit #128 mit `terminal-fs-ist`, `terminal-fs-schnittstelle`, `terminal-fs-vergleich` ; 101 seit #130 mit `terminal-pwd-bash`, 102 seit #132 mit `terminal-cd-bash`; 103 seit #133 mit `terminal-fs-sperrstand`, 104 mit #134 und `terminal-ls-gnu`, 105 mit #135 und `terminal-locale`; Playwright, Passwort `pw-test-123`). Historische Skripte des stillgelegten Missionsablaufs sind nur namentlich aufrufbar. Als instabil bekannt: `wk3`, `dp`, `m1flow` (Missionsablauf, auch auf `main` rot) und `lage-box` unter Parallellast. Bestätigung der Läufe erfolgt über GitHub Actions: der dauerhafte Workflow `ci.yml` (seit #114) führt Python-Brückentest, Syntaxprüfung und die vollständige Standardauswahl bei jedem Pull Request gegen `main` und bei jedem Push auf `main` aus (Push-Lauf 45075611403 auf `c9e48ab`: 91 grün, 0 unerwartet rot). Für den Merge-Commit `dc78f0c` von #111 selbst lief keine Standardauswahl; bestätigt war dort der Lauf 45067956391 auf dem Head `477cfaa` des gemergten Branches.

**Abnahme #111:** Die Windows-Abnahme mit gesicherter Kopie der echten Profildaten wurde laut Master Wayne vor dem Merge durchgeführt und als erfolgreich gemeldet; das Ergebnisblatt ist nicht Teil des Repositorys und wurde von Claude nicht eingesehen.

**Windows:** Ein regulärer Starter `START_TERMINAL.bat` (Python 3, lokale Dateibrücke, interner Edge-Helfer `tools/start-edge.cmd`); optional `START_TERMINAL.bat --no-bridge`. Linux: `START.sh` ohne Brücke. Keine separaten Kartenstarter; V2 ist parameterloser Standard. Die lokale, nicht versionierte `kartenschluessel.js` (Kartenschlüssel) wird von `index.html` eingebunden und soll neben `index.html` liegen; ihr Fehlen wurde für diese Dokumentation nicht getestet. Zustand, Profil und Anhänge liegen im Browserprofil im Ordner `profil` neben dem Starter, das lokale Archiv im Ordner `pgcl-eu3.arch07`.

## 2. Offene Pull Requests (nicht in `main`)

#145: langfristige Intelligence-/Terminal-Roadmap (Dokumentationsentwurf). #146 (S0–S4) und #147 (V5) gemergt; [Speicherarchitektur](post-k5-speicherarchitektur.md), [V5-Vertrag](v5-nutzlastbereinigung.md), [V5-Abschluss](https://github.com/hinokop/ShadowTerminal/pull/147#issuecomment-7590006028). #148 (B1) gemergt. #149 und #150 gemergt. #145 erweitert um K6-DE. #152 und #153 gemergt. K6b Quellenqualifizierung begonnen.


## 3. Reihenfolge der nächsten Schritte

**Aktuelle Priorität (13.12.2026):** Kartenstabilisierung K6c/K6d vor weiterer geografischer Expansion. Zuerst Fail-closed, Abbruch, Speicher-/Übergangsvertrag und tatsächliche Texturabdeckung; danach sichtbare durchgängige Grundabdeckung und quantitative Pan-/Zoom-Messung, Windows 18.2 nach grünem Gate. K6-DE/Intelligence anschließend. Keine Branchbereinigung.

Phase 5 gilt mit dem Merge von #124 als abgeschlossen (Reihenfolge: zuerst #123, `67e1279`, dann #124); die verbleibenden optionalen Bereinigungen stehen als Backlog in [phase5-abschluss.md](phase5-abschluss.md), Phase 6 ist damit eröffnet (Punkt 5). Erledigt, jeweils in `main`: #111 (Phase 5c1b), die Dokumentationsstände #112 und #113, die dauerhafte CI #114, die Entfernung der phasengebundenen Workflows #115, die Tageszeit-Korrektur des Tests `terminal-link-kette` #117 Phase 5c2a #116 (verbliebene Missionsdaten im Dossier ausgeblendet, Entscheidung C) und Phase 5c2b (a) #118 (stillgelegter Tick-Block, Helfer und `widerspruchOffen()` entfernt).

1. **5c2b** (verbliebenen `ALT()`-Rest-Code nach Referenzprüfung entfernen; Altformatmigration `SCENARIO.missionen`, `buildInitialStateV4` und gespeicherter Altbestand bleiben geschützt, Punkt 3). Grundsatz (Master Wayne, 23.11.2026): Eine Funktion wird nur bei nachgewiesener Unerreichbarkeit oder fehlender fachlicher Bedeutung entfernt, nicht wegen weniger Referenzen. Aufteilung:
   - **(a)** stillgelegter Tick-Block, seine Helfer und `widerspruchOffen()`: erledigt (#118; Review von ChatGPT und Merge-Freigabe durch Master Wayne am 23.11.2026).
   - **(b)** `aussagenListe()` und `IZ()`: Tests auf direkte Altbestand-Zugriffe umstellen; bei `IZ()` je Test unterscheiden, ob er historisches Verhalten dokumentiert oder eine produktive Funktion absichert, kein pauschales Ersetzen. erledigt (#119; Review von ChatGPT und Merge-Freigabe durch Master Wayne am 23.11.2026). Die drei Entkopplungstests `phase5b4-arbeitszugang`, `sichtung-export` und `terminal-namensnavigation` prüfen seitdem ausdrücklich nur den Zustand ohne Altbestand; die Teststärkung mit einem migrierten Format-4-Zustand ist mit #121 umgesetzt. Die 50 Nicht-Standardskripte mit `IZ()` waren auf `main` bereits rot und sind einzeln zu bewerten, bevor sie ausgemustert werden (eigene Entscheidung).
   - **(c)** Entwicklerkonsole (`Dev.startJetzt()`, `START_VORGEZOGEN`, `einsatzLaeuft()`) und Texte in `SCENARIO.abfragen.aussagen`: analysiert (#120); Entscheidungen D1 bis D5 in [phase5-abschluss.md](phase5-abschluss.md), D2 umgesetzt als #123, der Rest ist Backlog.
2. **CI-Konsolidierung** (abgeschlossen mit #114 und #115): `.github/workflows/ci.yml` ist der dauerhafte Gesamtlauf (Pull Requests gegen `main`, Push auf `main`, manuell; Python-Brückentest, Syntaxprüfung, vollständige Standardauswahl). Seit #142 zusätzlich `geospatial-ci.yml` als gezielte unabhängige Karten-CI; im Draft #146 auf Entscheidung von Master Wayne (07.12.2026) in den obligatorischen Gesamtworkflow integriert, optionaler Einzelworkflow nur manuell. Gesamt-CI: disjunkte Geospatial-/Rest-Jobs, Syntax/Python/Partitionsprüfung, gemeinsames Abschlussgate und Laufzeitberichte. Die zwölf früheren phasengebundenen Workflows sind entfernt und in der Git-Historie einsehbar. Der Sonderlauf von `dossier-sperre` ist in die Standardauswahl übernommen; die übrigen Sondertests der alten Workflows (`zn`, `zev`, `al`, `zb`, `ds2`, `ak2`) sind als historisch markiert und nur namentlich aufrufbar. Offen: Branch-Schutz (nur auf Entscheidung von Master Wayne) und die weitere Absicherung der `lage-box`-Einschränkung (`BEKANNT_NUR`) im Test-Runner.
3. **5c2:** in zwei Schritten, Daten im Altbestand bleiben erhalten. **5c2a** ist erledigt (Darstellung ausgeblendet, #116). **5c2b** baut auf dem integrierten Stand von 5c2a auf; (a) und (b) sind erledigt (#118, #119, Teststärkung #121), (c) ist analysiert (#120) und mit D2 (#123) teilweise umgesetzt.
4. **Branch-Bereinigung:** nur nach Abgleich und ausdrücklicher Freigabe.
5. **Phase 6 (eröffnet):** Unix-/Linux-Realismus im Terminal und schrittweise Englischumstellung ([terminal-entwicklungsplan-2026-11.md](terminal-entwicklungsplan-2026-11.md)), Modernisierung der Oberfläche modulweise. Phase 6a (Beginn mit `pwd`, `cd`, `ls`): Plan (#126) und Architekturabschnitt (#127) sind in `main`. Entschieden (Master Wayne, 23.11.2026): vertikaler Durchstich 6a-0 vor den GNU-konformen Verhaltensänderungen; Sichtbarkeit gesperrter Archivobjekte: Zielverhalten Variante B (Name ebenfalls geschützt), Umsetzung als eigene spätere Etappe. Die sechs Fragen aus Abschnitt 7 des Plans sind entschieden (Plan 7.1). `pwd` ist mit #130 als Bash-Builtin umgesetzt; `cd` ist mit #132 (`ec313af`) in `main`: Bash-Builtin, Archivpfade streng mit Groß- und Kleinschreibung (Entscheidung Master Wayne, 24.11.2026; nur für `cd`, `ls`/Tab/`cat` folgen mit späteren Etappen). Als Nächstes folgen `ls` (6a-3, 6a-4), vorab der Sicherheits-PR für Variante B, danach die Variablen (6a-5). 6a-0 ist mit #128 (`210a422`) in `main`; als Nächstes folgen getrennte, kleinere PRs für die GNU-konformen Änderungen (`pwd`, dann `cd`, dann `ls`) sowie die Umsetzung von Variante B. Die Entscheidung zum Sichtungs-Export ist mit #125 umgesetzt.

6. **Änderung der Entwicklungsreihenfolge (Master Wayne, 24.11.2026):** Phase 6a ist mit #134 und #135 abgeschlossen. Keine weiteren isolierten Unix-Detailverbesserungen (6a-4b, 6a-5 u. a.); diese stehen als Backlog in [backlog-terminal-unix-details.md](backlog-terminal-unix-details.md), UTC bleibt der Zeitstandard. Als Nächstes wird gemeinsam die Zielarchitektur des Dateisystems und die funktionale Vision des Terminals erarbeitet ([terminal-zielarchitektur-vorbereitung.md](terminal-zielarchitektur-vorbereitung.md), Architekturvorschlag [terminal-dateisystem-architektur.md](terminal-dateisystem-architektur.md)); danach größere, logisch abgegrenzte Entwicklungspakete mit Zwischentests, voller CI und unabhängigem Review am Integrationsmeilenstein. Keine Codeänderungen außerhalb der Abschlussarbeiten der bestehenden PRs bis zur Abstimmung.

Weder die Bestätigung dieser Reihenfolge noch eine erfolgreiche CI ist eine Freigabe für Merge oder Löschung.

## 4. Repository, Branches und CI

- Stand nach #142: 91 Branches einschließlich main; 141 per GitHub-API gelistete PRs, keine offenen PRs vor Beginn der Nacharbeit. 85 Branchspitzen stimmen exakt mit gemergten PR-Heads überein. Davon bleibt `test/parallelitaet` vorerst erhalten (Squash #73, 3 eigene Commits; frühere Inhaltsgleichheit dokumentiert, kein Abstammungsnachweis). Von den übrigen fünf hat `docs/paket4-dateiintegration-20261125` nach Compare gegen `28a7af9` 0 eigene Commits; vier sind divergent: `docs/aktueller-arbeitsstand` (#55 ungemergt, 1 eigener Commit), `docs/lagebriefing-x` (#48, 2), `feat/naechster-schritt` (#50, 2), `fix/sichtung-export-verwechslung` (#75, 1). Diese vier und der Squash-Branch werden ohne gesonderte Prüfung nicht gelöscht.
- 85 Löschkandidaten (84 exakte Merge-PR-Heads ohne Squash + 1 nachgewiesener Vorfahr); tatsächliche Abstammung, unveränderte SHA, Schutz und PR-Verwendung unmittelbar vor Löschung erneut prüfen. Keine Löschung behauptet; Sammelskript als separater Download vorbereitet, lokaler Git-Test für atomare Löschung und stale lease bestanden, kein echter Remote-Lauf. Neue Arbeitsbranches sind nicht Teil des Snapshots.
- Workflows: `ci.yml` (Gesamtauswahl) und `geospatial-ci.yml` (gezielte Kartenregression). Abgenommene #142-Testzahlen 146/35; der Geospatial-Lauf ist nicht auf push/main konfiguriert. Post-Merge-Lauf 46445919361 grün.

## 5. Offene Entscheidungen und Produktideen

**Review-Backlog #142 (nicht mergeblockierend):** 4.1 produktive Harness-Abdeckung (priorisiert), 4.2 Starter-Verhaltenstests (echte Windows-Abnahme gemeldet, automatisierte Tests nur statisch), 4.3 Render-Abbruch-Fehlerinjektion, 4.4 Gesamt-Bytebudget des Bildspeichers (derzeit Anzahl/TTL/Einzelgröße), 4.5 aktive Dokuverweise, 4.6 alter karte3d.html-/CDN-Pfad (nur explizite Alt-/Vergleichsansicht; nicht voreilig Rückfall entfernen), 4.7 Windows-Pfadrandfälle, 4.8 unbekannte Rendererparameter dokumentieren, 4.9 Scope der Terminaltest-Stabilisierungen im Merge-Kommentar dokumentiert, 4.10 Wetter bei gespeicherter Freigabe, 4.11 kurze visuelle Nachlaufzeit nach Sperre (Trefferregistry bereits gesperrt). Regionale Kachelnachladung in 10f akzeptiert, spätere Performanceverbesserung optional. Siehe Review 6114009317.

1. **Alte Missionsdaten in der Darstellung:** entschieden am 22.11.2026 (Option C, ausblenden; Daten bleiben unverändert in `STATE.altbestand`) und mit 5c2a (#116) umgesetzt (Abschnitt 8c in [phase5c-schemainventar.md](phase5c-schemainventar.md)); die Entfernung des Rest-Codes erfolgte als 5c2b: (a) #118, (b) #119 und #121, (c) analysiert (#120), D2 als #123, Rest Backlog.
2. **Passwortsperre für das Modul Profil** (Produktidee, nicht Teil von Phase 5c): analog zur Sperre einzelner Dossiers, Entsperren über Eingabe oder Terminal. Offen für Vorschläge.
3. **Weitere Vormerkungen:** Notizfelder nur als „Bisherige Notizen“ sichtbar, wenn Text vorhanden ist; Entscheidung zu den Lichtbildern `l-9052` und `l-9053`; lokale Bereitstellung von MapLibre.
4. **Testbestand und Nicht-Standardskripte:** Umsetzungsstand und Backlog in [phase5-abschluss.md](phase5-abschluss.md), Abschnitte 3 und 4 (Teststärkung #121 und Inventur #122 sind in `main`; Ausmusterung, Abdeckungsprüfung und Testhygiene sind Backlog, jeweils eigene Entscheidung, nichts gelöscht).
5. **Veraltete Texte im Code** (nicht Gegenstand dieses Dokumentations-PR): der Dateikopf von `akten-modul.js` beschreibt noch Akten, Schwärzungen und Einsichtsanträge, produktiv zeigt die Ablage nur den lokalen Eingang (`renderAkten`); die Startfehlermeldung in `index.html` nennt noch `dialog.js` und `klassifikator.js`, die nicht mehr existieren. Bereinigung gehört zu 5c2 oder einer eigenen Runde. Ebenso trägt der Kopf von `docs/phase5c-schemainventar.md` noch „Reine Bestandsaufnahme, kein Code geändert“ mit Basis `c19b93b`; das Dokument ist Entscheidungshistorie, wird aber seit #111 auch für die Umsetzung herangezogen und sollte im Zuge von 5c2 aktualisiert werden.

## 6. Dokumentenlandkarte

- [bootstrap-startkonzept.md](bootstrap-startkonzept.md): B1-Konzept, Fassung 2 (ersetzt die erste Fassung), nach S4 und vor K6: Startablauf als privater Onion-Dienst (CMD, Zugangsschirm, Kopplung über die Brücke), feste Adresse, keine Simulationshinweise in der Oberfläche, Teilpakete B1.0 bis B1.6.

| Gruppe | Dokumente |
|---|---|
| Verbindlich | [CLAUDE.md](../CLAUDE.md) (Regeln), diese Datei (Stand), [terminal-entwicklungsplan-2026-11.md](terminal-entwicklungsplan-2026-11.md) (Prinzipien, Windows-Testpaketregel; die genannten PRs #95 bis #97 sind Historie), [datenvertrag.md](datenvertrag.md) (Fälle, Recherche, Fallpakete), [karte-optimierungen.md](karte-optimierungen.md) (einschließlich Verbot der Kartenvereinfachung), [terminal.md](terminal.md) (Terminalsemantik) |
| Entscheidungshistorie | [phase5c-schemainventar.md](phase5c-schemainventar.md) (Migration und Prüfhistorie), [phase5-missionsinventar.md](phase5-missionsinventar.md) |
| Historisch (Archiv) | [missionsabhaengigkeiten.md](missionsabhaengigkeiten.md), [r5-bereinigung.md](r5-bereinigung.md), [r5-kandidaten.md](r5-kandidaten.md), die Testpakete `TESTPAKET_01` bis `04` im Hauptordner, Screenshots unter `pr/` |
| Prüfanleitung | [windows-einzeltest-archivnamen.md](windows-einzeltest-archivnamen.md) (Archivdateinamen und Dossiersperre unter Windows) |

Historische Dokumente werden nicht gelöscht; eine Umorganisation nach `docs/historie/` erfolgt erst nach einer Prüfung der Verweise.

B1 abgeschlossen; Post-Merge-Gate grün. Nachprüfung K–M auf aktuellem Stand empfohlen. Review-Stabilisierung vor UX.

S-Review1/2 integriert, [Gesamtreview](https://github.com/hinokop/ShadowTerminal/pull/149#pullrequestreview-6289642420) und PR-Gate grün; Post-Merge-Gate grün bestätigt.

UX1a/b: isolierte Karten-/JSON-/Dateiinventarverträge und zugehörige Tests unverändert aus 5a513f4 übernommen. 211 frühere isolierte Prüfassertionen; noch kein UX-Gesamtgate, keine Live-Integration. [Konzept](ux-dossieraustausch-konzept.md).

UX1c-1: abgetrennter Byte-/SHA-256-/JPEG-Prüfvertrag, 13 isolierte Markerprüfungen grün, Browserprobe vorbereitet und nicht ausgeführt. ZIP noch offen; kein produktiver Import und kein neues Gesamtgate. Entscheidungen vom 11.12.2026 im UX-Konzept und Entwicklungsplan referenziert.

UX1c-2: isolierter ZIP-/Byteadapter mit lokal vendortem zip.js, begrenztem Output und unverändertem Kartenvertrag. Pflichtprobe vorbereitet; erster gebündelter UX-Gesamtlauf ausstehend. Kein produktiver Import, keine Datenänderung.

UX1c-Gate 48672699195: 205/206, alle 29 ZIP-Fälle grün. Einzige rote Probe: case-sensitive Erwartung der Manifest-Prüfsummenmeldung. Test auf exakte spezifische Meldung korrigiert, Produktcode unverändert; erneutes Gesamtgate ausstehend.

UX1a–c: [CI 48675700235](https://github.com/hinokop/ShadowTerminal/actions/runs/48675700235) vollständig grün (206/206, 8 Python). UX1d-1: isolierter Reserve-/Kartenteilplan mit 36 bestandenen Prüfassertionen, kanonische Paketidentität im Byteadapter, erweiterte Browserproben vorbereitet. Noch keine persistente Deduplizierung, vollständige Projektion oder Live-Integration. Neues Gesamtgate ausstehend.

UX1d-1: CI 48679532729 vollständig grün. UX1d-2: selektive Dossierprojektion und erweiterte Metadaten, 35 isolierte Assertions plus 70 bestehende Strukturassertionen bestanden. Vollständige Beleg-/Beziehungs-/Zonenprojektion, Importhistorie und Live-Adapter noch offen; sichere Abbruchgrenze für nicht unterstützte Bezüge. Neues Gesamtgate ausstehend.

UX1d-2: CI 48683877096 vollständig grün. UX1d-3: geschlossener Beleggraph, Text-/Dateifassungen und begrenzte Binärdaten; isolierte Tests bestanden. Gemeinsame Fälle, erweiterte Briefings, Aussagen, Zonen und Beziehungen noch nicht exportierbar; kein stiller Teilgraph. Browser-/Gesamtgate ausstehend.

UX1d-3: CI 48686775405 vollständig grün. UX1d-4: isolierter Zonen- und Beziehungsreferenzvertrag, K5-Geometrieparität und explizite Zielabbildung. Isolierte Tests bestanden, Gesamtgate ausstehend. Gemeinsame Fälle, erweiterte Briefings und historische Verweise sowie Gesamtplanung/Live-Integration offen.
