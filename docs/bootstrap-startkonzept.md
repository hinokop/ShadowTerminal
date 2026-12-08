# B1 – Bootstrap & Session Initialization

**Entscheidung:** Shadow / Master Wayne, 08.12.2026, ausdrücklich freigegeben. Reihenfolge verbindlich: V4/V5 und S4 (Review, Windows-Abnahme) abschließen → eigenständiger B1-Draft von bestätigtem main → K6. Die Implementierung von B1 selbst beginnt noch nicht in #146. Die jetzt entstehende technische Vorstartdiagnostik ist eine Grundlage, kein Ersatz für B1.

## Ausgangslage (gesichtet auf 28e05e4)

- `START_TERMINAL.bat` startet regulär `terminal_lokal.py` via py/python; `--no-bridge` ruft `tools/start-edge.cmd` auf. `START.sh` startet unter Linux regulär ohne Brücke.
- `terminal_lokal.py` verwendet `DATABASE = "pgcl-eu3.arch07"` und `ARCHIVE_ENDPOINT = "relay-07.pgcl-eu3.inv"` (Kommentar: nur Anzeige, niemals aufgelöst/kontaktiert). Die bisherige Ausgabe "trying to connect to: relay-07.pgcl-eu3.inv:443 [..] 100%" / "connected to: pgcl-eu3.arch07" suggeriert eine Fernverbindung, obwohl der Archivzugriff lokal erfolgt.
- `shadow-start.js` koordiniert vor den normalen Loadern Web Locks, Migration/Wiederanlauf und die Vorstartprüfungen. `index.html` enthält den Zugangsschirm und eine inszenierte Archivverbindung. Beide Ebenen sind getrennt und dürfen bei B1 nicht vermischt werden.

## Zielbild

Kurze, realistische, zustandsabhängige Bootstrap-Sequenz statt künstlicher Fortschrittsbalken oder Wartezeiten. Launcher und Zugangsschirm sollen als zusammenhängende Systemerfahrung wirken. GUI bleibt Deutsch, terminalartige Ausgabe Englisch. Keine behauptete Fernverbindung ohne tatsächlichen Nachweis; optionale Rollenspielverbindungen klar als Simulation kennzeichnen, keine DNS-/Netzwerkzugriffe auf fiktive Endpunkte. Keine zusätzlichen Netzwerkfreigaben, keine echten Kennungen, Dateiinhalte, Objektkennungen oder sensiblen Pfade in vor Authentifizierung sichtbaren Ausgaben.

Beispiel (kein bereits implementierter oder garantierter Ablauf):

```text
[BOOT] Shadow Terminal
[INIT] Preparing local runtime
[ OK ] Local archive bridge responding
[ OK ] Browser environment detected
[ OK ] Exclusive storage access acquired
[ OK ] Transaction journal clean
[ OK ] Profile reference checks completed
[INIT] Loading application modules
[AUTH] Awaiting operator authentication
```

Recovery-Beispiel:
```text
[WARN] Interrupted transaction detected
[REC ] Validating recovery journal
[REC ] Verifying referenced objects
[ OK ] Previous state restored
[ OK ] Required reference checks completed
[INIT] Resuming startup sequence
```

Nur bestätigte Schritte melden: etwa "Previous state restored" ausschließlich nach erfolgreich bestätigter Rücknahme. Bei fehlender Prüfsumme oder nicht mitgelieferten Belegen Scope-Warnung, nicht pauschal vollständige Datenintegrität behaupten. Vorstartprüfung ist keine Authentifizierung; kein Shell-Prompt vor tatsächlich freigegebener Sitzung. Bei fehlgeschlagener Wiederherstellung klare Sperre, Sicherungshinweis, keine automatische Löschung. Kein "resuming" bei blockiertem Loader.

## Teilpakete und Abnahme

| Schritt | Inhalt |
|---|---|
| B1a | Launcher-/Zugangsinventur auf dann gültigem main; Ereignisvertrag mit stabilen Codes, Quelle (Launcher, Browser, Storage, Auth, Simulation), Status und zulässigem Anzeigeumfang; Zeitmessung und UX-Entwurf. |
| B1b | Windows-Launcher und Python-Brücke: echte Abhängigkeits-, Archiv- und Startzustände, verifizierte lokale Health-Signale, keine künstlichen Wartezeiten; no-bridge als legitimer Modus; Linux-/Direktstartparität. Browserstart nicht als Browserbereitschaft ausgeben. |
| B1c | Browserseitige Vorstart-/Recovery-Ereignisse an Zugangsschirm anbinden; echte Zustände nutzen, keine Sicherheitsgrenzen verändern. Optische Kontinuität, kurze Ausgabe, zugängliche Fehlerzustände und Auth-Übergang. Keine erfundene IPC-Verbindung zwischen Launcher und Browser; falls echte Übergabe nötig, erst Vertrag und Prüfung. |
| B1d | Regression: normaler Start, no-bridge, fehlende Abhängigkeit, fehlendes Archiv, gesperrtes Profil, beschädigte Daten, bestätigte/fehlgeschlagene Recovery, Login/Sperren/Entsperren, offline, keine ungewollten Netzwerkzugriffe, keine sensible Preauth-Ausgabe. Windows-Testpaket und Vergleich tatsächlicher Startzeiten; Linux-/Direktstart prüfen. |

B1 nicht zur Neugestaltung der übrigen Oberfläche ausweiten. K5-Funktionalität, V4/V5-Datenvertrag, Freigabe- und Authentifizierungsgrenzen bleiben erhalten. Keine produktive Migration, Datenlöschung oder Merge ohne ausdrückliche Freigabe. Detaildesign und endgültige Texte in B1a anhand des dann gültigen main festlegen.
