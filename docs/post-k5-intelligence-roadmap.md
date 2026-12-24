# Shadow Terminal – Entwicklungsvision nach K5

**Stand:** 03.12.2026 · Konzept und Roadmap nach dem Brainstorming mit Shadow  
**Basis:** main 978ecb8; K5 in PR #144, zum Zeitpunkt dieser Planung K5b-4a (59d6bda).  
**Status:** Inhaltliche Ausrichtung von Shadow befürwortet; dieser Dokumentationsentwurf konkretisiert die Diskussion. Keine vorgezogene Implementierungs-, Anbieter-, Datenformat- oder Mergefreigabe. Technische Details, Grenzwerte und einzelne Pakete jeweils vor Umsetzung abstimmen.

## 1. Produktvision und unverhandelbare Leitlinien

Shadow Terminal verbindet zwei gleichberechtigte Ziele:

1. **Eine tatsächlich nutzbare lokale Recherche- und Arbeitsumgebung:** Karte, Dossiers, Fälle, Ablage, Quellen, Dokumente, Analyse und Shell.
2. **Eine glaubwürdige operative Erlebnisdimension:** technisch konsistente simulierte Systeme, deren Bedienung an reale Werkzeuge und Abläufe angelehnt ist. Referenz: PREDICT → PPP/chat → WireGuard → Profanity. Keine Missionen, Erfahrungspunkte, künstlichen Spielaufgaben oder obligatorische Rollenspielschritte.

Die Qualität der Simulation ergibt sich aus kausalen Zusammenhängen. Konfiguration, Prozess, Schnittstelle, Routing, Erreichbarkeit, Protokoll und Benutzeroberfläche müssen denselben modellierten Zustand abbilden. Ein Fehler hat eine Ursache; eine Korrektur hat nachvollziehbare Auswirkungen. Die tatsächliche lokale Recherche bleibt auch dann verfügbar, wenn ein virtueller Dienst ausfällt.

**Gestaltungsgrundsatz: hohe funktionale Dichte bei geringer visueller Dichte.** Die Immersion ist jederzeit verfügbar, aber niemals obligatorisch.

Drei Datenklassen sind intern nachvollziehbar zu trennen:

| Klasse | Beispiele | Vertrag |
| --- | --- | --- |
| Real | Öffentliche RSS-Meldung, freigegebener Webcam-Player, lokales Dokument | Quelle, Abrufzeit, Nutzungsrechte, Fehlerstatus |
| Berechnet | Satellitenposition aus TLE, Geometriemessung, Tag/Nacht | Eingangsdatensatz, Epoche, Modell, Berechnungszeit, Grenzen |
| Simuliert | KESTREL-Funkverbindung, virtuelle Server, Prozess- und Dienstzustand | Simulationsherkunft, konsistente Zustandsmaschine, getrennte Datenhaltung |

Hybridfunktionen verwenden reale oder berechnete Eingangsdaten für eine ausdrücklich simulierte Infrastruktur (z. B. berechnete Satellitenposition als Grundlage des simulierten Funkfensters). Simulation darf keine realen Kontakte, Übertragungen, Nachrichten, Sicherheitsmeldungen oder Messungen vortäuschen. Dezente Herkunftskennzeichnung in Inspektor, Status und Export; keine aufdringliche Spielästhetik.

### 1.1 Bestandsschutz

- K5 vollständig abschließen, einschließlich abgesicherter Persistenz, UI, Messung, Integrationsreview, Windows-Abnahme an Kopien und ausdrücklicher Mergefreigabe. Erst danach praktische Nutzungsphase und Freigabe des nächsten Pakets.
- Bestehende Navigation, Libelle, Shadow-Kartenstil, deutsche GUI und englisches Terminal einschließlich virtueller Dateisystempfade erhalten.
- Lokaler Betrieb ohne Build-Zwang, bestehender Windows-/Linux-Start und lokale Dateibrücke bleiben Ausgangspunkt. Keine neue zentrale Cloud oder Backend-Pflicht ohne Entscheidung.
- Manuelle Dossiersperren und Vererbung auf verknüpfte Objekte, Datenintegrität, fail-closed-Verhalten, Exporte und Sicherung respektieren. Erweiterte Datentypen erhalten eigene geprüfte Verträge; keine stillen Migrationen.
- Reale Daten bleiben unabhängig von virtueller PPP-, WireGuard-, SSH- oder Serververfügbarkeit zugänglich.
- Die Karte bleibt eine Karte: keine standardmäßig laufenden Videowände, Nachrichtenticker, Spektrumanalysen oder globalen Objektwolken.

## 2. UI- und Lebenszyklusvertrag

Progressive Disclosure: Information wird erst sichtbar, wenn sie für den aktuellen Kontext relevant ist. Aktivierung einer Ebene ist keine automatische Einwilligung in beliebige Netzwerkzugriffe.

| Ebene | Sichtbar | Ressourcen |
| --- | --- | --- |
| Übersicht | Kleine Marker, kontrollierte Gruppen, wenige Statusindikatoren | Keine Player; nur notwendige, freigegebene Metadaten |
| Auswahl | Inspektor mit Herkunft, Status, Verknüpfungen und Aktionen | Gezielte Detailabfrage bei Bedarf |
| Interaktion | Geöffneter Player, Detailanalyse oder einzelnes Werkzeug | Begrenzte aktive Ressourcen, explizit geöffnet |
| Arbeitsmodus | Separater spezialisierter Arbeitsbereich | Eigener Lebenszyklus; keine Überlagerung der Standardkarte |

~~~mermaid
flowchart LR
    A["Übersicht: CAM-Marker"] --> B["Auswahl: Inspektor"]
    B --> C["Interaktion: Player öffnen"]
    C --> D["Optional: separater Videoarbeitsbereich"]
    D -->|Schließen| B
    C -->|Schließen| B
    B -->|Abwahl| A
~~~

**Beispiel – Kameraobjekt (schematische Wireframes, keine Implementierung):**

~~~text
  KARTE · Standard              KARTE · Auswahl
  +----------------------+     +----------------------+
  | PIN-014       ZO-007 |     | Karte                |
  |        [CAM]         |     |   [CAM-001]          |
  |                      |     |----------------------|
  |                      |     | CAM-001              |
  |                      |     | Quelle / Fall / Zeit |
  +----------------------+     | [Feed öffnen]       |
  Kein Videoplayer geladen.    +----------------------+

  KARTE · Geöffneter Feed       Separater Videoarbeitsbereich (später)
  +------------+---------+     +-----------+-----------+
  |            | CAM-001 |     | CAM-001   | CAM-003   |
  | Karte      | [Video] |     | [Video]   | [Video]   |
  |            | [Close] |     +-----------+-----------+
  +------------+---------+     | CAM-002   | CAM-004   |
  Nur ausgewählter Player.      +-----------+-----------+
~~~

### 2.1 Übersichts- und Performance-Regeln

- Neue externe Ebenen sind zunächst deaktiviert, keine ungefragte Abfrage oder Player-Initialisierung. Bewusst gespeicherte Freigaben nur im dokumentierten Umfang.
- Sichtbereichsfilter, Gruppierung bei kleinem Zoom, Labels abhängig von Zoom/Auswahl, typisierte Symbole, zurückhaltende Statusfarben. Keine versteckte Vermischung von Pins, Zonen und Kameras.
- Ausgewählte Objekte bleiben nachvollziehbar; reguläre Kartenklicks verursachen keinen unerwünschten Kamerawechsel. Bestehende K1–K5-Verträge gelten.
- Abwahl/Schließen beendet laufende Player, Abfragen und zugehörige Timer, soweit vom Anbieter technisch kontrollierbar; keine versteckten Iframes. Modulwechsel hält nur ausdrücklich vereinbarte Aufgaben aktiv.
- Datenabfragen: begrenzte Parallelität, Abbruch, Deduplizierung, Cache mit Zeitstempel, verständlicher stale/offline/error-Status. Kein unbeschränktes Polling.
- Große Import-, Analyse- und Indexierungsvorgänge asynchron, begrenzt und abbrechbar; Worker nach Eignung prüfen.
- Zeitbasierte Fortschreibung virtueller Systeme anstatt permanenter hochfrequenter Schleifen.
- Fehler eines Anbieters dürfen weder den lokalen Kartenbetrieb noch Dossiers, Fälle oder Shell blockieren.
- Spezifische Arbeitsbereiche statt zusätzlicher permanent sichtbarer Fenster. Keine globale automatische Aktivierung aller Quellen.

## 3. Modularchitektur

Ein zusätzlicher eigenständiger Arbeitsbereich **Analyse** ist sinnvoll. Andere Funktionen werden zunächst in bestehende Module integriert. Keine neue Navigation für jede einzelne Quelle.

~~~mermaid
flowchart TB
    subgraph GUI["Grafische Arbeitsbereiche"]
        P["Profil"]
        D["Dossiers"]
        K["Karte"]
        A["Ablage"]
        X["X / Fälle"]
        G["Analyse (neu)"]
    end
    C["Gemeinsamer Recherchekern: Identität, Zugriff, Quelle, Zeit, Ereignisse"]
    T["Terminal: VFS, Shell, Navigation, lokale Dienste"]
    F["Reale externe Quellen (opt-in)"]
    S["Virtuelle Infrastruktur: KESTREL, Relay, Remote-Systeme"]
    P --- C
    D --- C
    K --- C
    A --- C
    X --- C
    G --- C
    T --- C
    F --> C
    T --- S
~~~

Der Recherchekern ist ein **konzeptioneller Vertrag**, kein Auftrag zur zentralen Neuschreibung der bestehenden Anwendung. Neue Schnittstellen aus konkreten Anwendungsfällen ableiten und vorhandene Module weiterverwenden.

| Modul | Perspektivischer Umfang |
| --- | --- |
| Profil | Quellenkonfiguration, Freigaben und Arbeitspräferenzen |
| Dossiers | Belegstellen, typisierte Beziehungen, Beobachtungen |
| Karte | Arbeitsansichten, Kameraobjekte, ausdrücklich aktivierte Datenebenen |
| Ablage | Dokumentenindex, Metadaten, Quellen/RSS-Unterbereich |
| X | Fallbezogene Zusammenführung, Unterlagen, Beobachtungen |
| Analyse | Beziehungsgraph, Chronologie, Quellen, Hypothesen |
| Terminal | Modulübergreifende Navigation, Dateien, Datenverarbeitung und virtuelle Infrastruktur |

Eine globale Suche und gemeinsame Objektidentitäten dürfen die bestehenden Berechtigungsgrenzen nicht umgehen. Quellen-/Graphindizes, Vorschläge, Protokolle, Caches und exportierte Ausschnitte benötigen entsprechende Sichtbarkeitsregeln. Keine zweite unkontrollierte Datenbank mit Kopien gesperrter Dossierinformationen.

## 4. Reihenfolge und Abhängigkeiten

~~~mermaid
flowchart TD
    K5["1 · K5 vollständig abschließen"] --> K6["2 · K6: Kartenorganisation und Quellenarchitektur"]
    K6 --> V["3 · Public Video Intelligence"]
    V --> T["4 · Terminalerweiterung T6–T9"]
    T --> I["5 · Information & Document Intelligence"]
    I --> G["6 · Analysemodul"]
    G --> R["7 · Remote Intelligence Network / T10"]
    R --> O["8 · Advanced Intelligence Systems (optional)"]
    T -. "Prozess-, Dienst- und Netzwerkgrundlage" .-> R
    K6 -. "Quellenvertrag" .-> I
    I -. "Quellenbelege und Chronologie" .-> G
~~~

Die Hauptreihenfolge ist die vereinbarte Priorisierung aus dem Brainstorming, keine harte technische Kopplung aller Schritte. Beispielsweise kann eine kleine RSS-Sichtung unabhängig vom kompletten Terminalausbau geplant werden. Jede Stufe muss einen selbstständig nutzbaren Zwischenstand ergeben. Größere Pakete in kohärente, testbare Teilphasen teilen; nicht pro Kleinigkeit eine volle CI erzwingen, aber keine ungeprüften Sammeländerungen.

## 5. Phase 1 – K5 abschließen

Verbindlich bleibt der bestehende [K5-Geometrievertrag im PR #144](https://github.com/hinokop/ShadowTerminal/pull/144) mit K5a–K5f. Diese Roadmap verändert weder seine Semantik noch den aktuellen Arbeitsumfang. K5b ist noch in Entwicklung, insbesondere atomarer Gesamtprofilimport, v2-Freigabe und sichere Integrationsgrenze; es folgen Zeichen-/Editierwerkzeuge, Messwerkzeuge, Integration und Abnahmen.

Gate vor Phase 2:

- K5 vollständig implementiert, beide CI-Auswahlen grün und tatsächliche Testresultate geprüft.
- Unabhängiges Review, Windows-Abnahme mit frischem Profil und gesicherter Kopie eines Altprofils, explizite Mergefreigabe.
- Nach Merge aktuelle Statusdokumentation pflegen, praktische Nutzung und etwaige K5-Nacharbeit.
- K6-Teilpakete dann auf dem tatsächlich integrierten Stand neu zuschneiden.

## 6. Phase 2 – K6: Kartenorganisation und Quellenarchitektur

Bestehender [Geospatial-V2-Entwicklungsplan](geospatial-v2-entwicklungsplan.md), K6: Koordinatensuche, optionales Geocoding, Zeit-/Fallfilter, Objektgruppen und gespeicherte Ansichten. Der vorliegende Entwurf ergänzt diese Optionen um einen schrittweise entstehenden Quellenvertrag. Keine automatische Freigabe externer Dienste.

| Teilpaket (Vorschlag) | Ziel und Grenzen |
| --- | --- |
| K6a | Koordinatensuche, Fallfilter, kontrollierte Sichtungszeiträume; keine Interpretation von Sichtungsfolgen als beobachtete Wege |
| K6b | Gespeicherte Arbeitsansichten mit Ebenen, Kamera, Fall, Zeitfilter; Standardansicht bleibt übersichtlich |
| K6c | Kleiner Quellenadaptervertrag anhand konkreter Kamera-/RSS-Anforderungen; Freigabe, Status, Cache, Fehler und Lebenszyklus |
| K6d | Abnahme der Arbeitsansichten und Ressourcenbudgets; keine globale Live-Datenflut |

Reihenfolge der K6-Teilpakete nach K5 und praktischer Nutzung bestätigen. Bereits in K4 realisierte lokale Namens-/ID-Suche nicht erneut entwickeln. Externes Geocoding nur für bewusst eingegebene öffentliche Adressen und nur nach Anbieterprüfung.

**Verbindlicher Langzeitausbau vom 10.12.2026:** [K6-DE – deutschlandweite Geodaten- und Quellenentwicklung](k6-deutschland-ausbau.md). Nach Stabilisierung und abgeschlossenem UX-Paket beginnt K6 mit dem Hamburger Orthofoto-Piloten (Berlin/NRW als Referenzen). Anschließend alle 16 Länder schrittweise nach Qualität, Recht, tatsächlicher Abdeckung und Ressourcenbedarf erschließen; öffentliche Video-/RSS-Quellen ergänzen, sobald die jeweilige Intelligence-Phase ihren Vertrag umgesetzt hat. K6-DE läuft ab K6 als begleitender Ausbau zwischen den geplanten Meilensteinen, ohne diese bis zur bundesweiten Fertigstellung zu blockieren. Übersicht, Offlinebetrieb und bestehende Schutzverträge bleiben bindend. Der Codex-Review ist Grundlage der gezielten Stabilisierung; keine generelle Renderer-Neuschreibung.

### 6.1 Arbeitsansichten

| Beispiel | Pins | Zonen | Sichtungen | Video | Orbital | Fallfilter |
| --- | --- | --- | --- | --- | --- | --- |
| Standard | an | an | an | aus | aus | optional |
| Video | an | an | aus | an | aus | optional |
| Fallanalyse | an | an | an | aus | aus | aktiv |
| Orbital (später) | aus | aus | aus | aus | an | optional |
| Minimal | an | aus | aus | aus | aus | optional |

Keine vorgegebenen Ansichten erzwingen; Nutzer kann eigene Ansichten speichern. Filterzustand, Basisstil, Position, Zoom, Neigung, Drehung und Zeitfenster nach Eignung sichern. Ansicht speichert keine Umgehung von Dossiersperren. Wechsel der Ansicht öffnet keinen Player und erteilt keine neue Onlinefreigabe.

~~~text
KARTE   [Ansicht: Standard v] [Speichern] [Ebenen]
        Pins        [x]   Zonen       [x]
        Sichtungen  [x]   Video       [ ]
        Orbital     [ ]   Fallfilter  [ ]
        [Zeit: alle]      [Fall: alle]

map view standard
map view video
map view save "Frankfurt Research"
map view list
~~~

Terminalsyntax sind Beispiele, keine bestehenden Befehle. Vor Implementierung Namenskonflikte, Shell-Semantik und Zugriffsschutz prüfen.

### 6.2 Quellenvertrag

**Regionaler Pilot und Konzeptnachtrag (03.12.2026):** [K6 – Quellenarchitektur und regionaler Pilot Berlin, NRW, Hamburg](k6-quellenpilot-berlin-nrw-hamburg.md). Enthält Kamera-/RSS-Kandidaten, Wiedergabeklassen, Quellenmanager, Inspektor- und Meldungs-Wireframes, Terminalintegration, Watchlists und Pilotumfang. K6 bereitet den Quellenvertrag vor; produktive Video-/RSS-Funktionen bleiben Phase 3 bzw. 5. Alle Anbieter, Einbettungsrechte und Endpunkte vor Umsetzung separat prüfen.

Minimaler gemeinsamer Vertrag: stabile ID; Typ; Titel; Anbieter/Original-URL; reale/berechnete/simulierte Herkunft; Freigabe und Nutzungsrechte; Abruf-/Beobachtungszeit; optional geografische Zuordnung; verfügbar/stale/offline/fehlerhaft/unbekannt; Cache- und Löschregeln. Kein Status AVAILABLE ohne tatsächliche Grundlage. Keine pauschale Zugriffserlaubnis für beliebige URLs oder automatisches Weiterreichen interner Daten an Anbieter. Schlüssel nicht in Git, Quelleninhalte nicht als aktives HTML ausführen.

Abnahme: Offline-Verhalten, deaktivierte Ebene, gespeicherte Ansichten, Filterparität und Kartenkamera; nachvollziehbare Abruf-/Cachegrenzen. Bestehende K4-Lastmessung als Referenz, auf aktuellem Stand neu messen.

## 7. Phase 3 – Public Video Intelligence

**Ziel:** bewusst veröffentlichte und zulässig eingebettete öffentliche Videofeeds als sparsame eigenständige Kartenobjekte, in Fälle und Terminal integrierbar.

Erste Version:

- Kamera manuell registrieren: Name, öffentliche Quell-/Embed-URL, verifizierte oder manuell gesetzte Koordinate, Beschreibung, Herkunft/Betreiber, optional Fall-/Dossierbezug; eindeutiger Typ CAM statt semantischer Umdeutung eines PIN.
- Dezent sichtbarer Kameramarker in eigener standardmäßig deaktivierter Ebene, Inspektor, Suche, Auswahl, Löschen, optional Zoom auf Objekt; ggf. Gruppierung wie bei anderen dichten Kartenobjekten.
- Genau einen Stream auf ausdrückliche Aktion in begrenztem Panel oder separater Ansicht öffnen; Schließen/Modulwechsel beendet Player. Keine Vorschau-Downloads für alle Marker.
- Zeitgestempelte manuelle Beobachtungsnotiz mit Quellenbezug und eindeutiger Unterscheidung zwischen Beobachtungs- und Abrufzeit; keine automatische Personen-/Fahrzeugerkennung oder persistente Bewegungsverfolgung.
- Terminal-Navigation, lesbarer Katalog und Status; bestehendes open/map-Schema und Zugriffsmodell mit eigenem CAM-Vertrag erweitern, ohne PIN/ZO-Semantik zu verändern.
- Offline: lokale Kameraregistrierung, Quellenmetadaten und eigene Notizen bleiben erhalten; Streamstatus ehrlich unbekannt/offline.
- Keine automatische Entdeckung von Kameras, keine Suche nach exponierten privaten Geräten, keine Zugangsumgehung, keine automatische Aufzeichnung.

~~~text
raizo@terminal:~$ ls /feeds/video
CAM-001  CAM-002  CAM-003
raizo@terminal:~$ cat /feeds/video/CAM-001/status
Source:     Public harbour webcam
State:      NOT CHECKED
Location:   Registered
raizo@terminal:~$ map CAM-001
raizo@terminal:~$ open CAM-001
Opening video feed...
~~~

Die Ausgabe ist ein fiktives Beispiel. Ein normaler Kameramarker ist kein Beweis für einen aktuell verfügbaren Feed.

**Später, separat freizugeben:** kuratierte externe Kataloge, Videowand in eigenem Arbeitsbereich (zunächst kleine begrenzte Playerzahl), dokumentierte Blickrichtung/Sichtfeld, gezielte Verfügbarkeitsprüfung, erlaubte Einzelbildablage mit Provenienz. Keine globale Videoebene voller Autoplay-Streams.

**Technische Vorprüfung:** mögliche Anbieter (z. B. ausdrücklich embed-freigegebene YouTube-Livestreams oder Webcam-Embed-Dienste) sind Kandidaten, nicht verifiziert oder ausgewählt. Player-Sandbox, CSP/Frame-Regeln, Referer, file://, Windows-Starter, Datenschutz und Nutzungsbedingungen praktisch prüfen. Wenn Einbettung nicht erlaubt oder nicht möglich ist, klarer externer Link; keine Umgehung. Keine neue Bridge-Proxy-Funktion ohne eigenständigen Sicherheitsentwurf.

**Abnahme:** Registrierung/Neustart/Exportvertrag, Sperren, Fallbezug, map/open, kein Video-Netzwerkverkehr bei deaktivierter Ebene, Playerende, Fehler-/Offlinefall und stabile Karte. Lasttest mit vielen registrierten aber nicht geöffneten Kameras; Anzahl und Budget nach Messung festlegen.

## 8. Phase 4 – Terminal Expansion (T6–T9)

Die fünf bisherigen Terminalpakete sind integriert. Die folgende zweite Reihe ist ein Vorschlag; jede Befehlsfamilie wird anhand realer Semantik und konkretem Nutzen spezifiziert. Reine kosmetische Ausgaben ohne Zustandsquelle vermeiden. Bestehende Shell-Pipelines, VFS-Anbietertabelle, /intel, /exports, sudo-Grenzen, Profile und Mehrfenstervertrag erhalten.

| Paket | Umfang | Erster sinnvoller Schnitt |
| --- | --- | --- |
| T6 – Shell | awk, cut, jq, diff, file/stat, Variablen; optional watch | Zunächst begrenzte Text-/JSON-Verarbeitung und klare unterstützte Optionen; Pipes, stdin, Abbruch, Limits |
| T7 – Prozesse | ps, top, kill, /proc | Tatsächlich modellierte virtuelle Prozesse mit PID, Start/Ende, Status und sicheren Signalgrenzen |
| T8 – Dienste | systemctl, journalctl, /var/log | Kleines Dienstmodell, Abhängigkeiten, start/stop/restart/status, begrenzte persistente Protokolle |
| T9 – Netzwerk | ip addr/link/route, ss | Einheitliche virtuelle Schnittstellen, Routen und Socket-/Verbindungszustände aus PPP/WireGuard und Diensten |
| T10 – Remote | ssh, scp, sftp | Phase 7, erst nach stabilen T7–T9-Verträgen |

T6: Keine universelle Host-Shell, beliebige Programmausführung oder unbeschränkte Shell-Expansion. jq/awk-Teilumfang explizit dokumentieren oder geeignete lokale Implementierung prüfen. Dateirechte/Metadaten müssen aus realem internem Modell stammen; Unix-Backlog ([backlog-terminal-unix-details.md](backlog-terminal-unix-details.md)) auf Nutzen prüfen, nicht vollständig abarbeiten. cron/crontab, SQLite, GPG und allgemeine HTTP-Abfragen sind spätere Kandidaten, kein Bestandteil des ersten Schnitts.

T7: ps/top lesen dasselbe interne Prozessmodell. CPU-/Speicherwerte nur messen oder als modellierte Werte kennzeichnen, keine erfundenen Hostmetriken. kill wirkt ausschließlich auf freigegebene virtuelle Prozesse, nicht auf den Rechner. top aktualisiert begrenzt und endet mit Abbruch.

T8: gemeinsame strukturierte Ereignisse, Logfilter, UTC-Bezug, verständliche Dienstfehler, Aufbewahrung und Speicherbudget. journalctl liest die tatsächlichen internen Ereignisse, einschließlich klar getrennter realer Anwendungsdiagnostik und Simulation. Dienststatus folgt Abhängigkeiten, nicht vorgefertigten Erfolgstexten.

T9: konsistentes Netzmodell. PPP-Verbindung erzeugt ppp0, WireGuard-Zustand und Routen ergeben sich aus Konfiguration und modelliertem Link; bei Ausfall ändern sich alle abhängigen Dienste nachvollziehbar. Kein Zugriff auf reale fremde Netzwerke durch neue simulierte Befehle. Bereits vorhandene ausdrücklich reale Nmap-Brücke bleibt separat mit klarer Herkunft.

### 8.1 Dynamischer Dateisystementwurf

~~~text
/
├── home/raizo/       (Bestand)
├── tmp/              (Bestand)
├── etc/              (Bestand)
├── usr/              (Bestand)
├── intel/            (Bestand; dossiers, cases, geospatial)
├── exports/          (Bestand)
├── feeds/            (Vorschlag)
│   ├── video/
│   ├── news/
│   ├── weather/
│   └── orbital/
├── var/
│   ├── log/
│   ├── cache/
│   ├── lib/
│   └── spool/
├── proc/
├── sys/
└── mnt/relay/        (später)
~~~

Schematisch; vorhandene Teilpfade (z. B. TLE-Cache) nicht ersetzen oder verschieben. Anbietertrennung und Schreibrechte einzeln spezifizieren. Dynamische virtuelle Dateien sind Projektionen der jeweiligen Datenquelle, keine unkontrollierten Kopien. Zugriff auf reale lokale Dateien nur über bereits freigegebene Brücken bzw. separat genehmigte Erweiterungen.

### 8.2 Beispiel eines kausalen Diagnoseablaufs (Simulation)

~~~text
raizo@terminal:~$ ssh archive-01
ssh: connect to host archive-01 port 22: Network is unreachable
raizo@terminal:~$ ip route
10.77.0.0/24 dev ppp0 scope link
raizo@terminal:~$ systemctl status shadow-relay
shadow-relay.service
  Active: failed
  Result: transport-timeout
raizo@terminal:~$ journalctl -u shadow-relay -n 3
13:04:12  Relay handshake initiated
13:04:42  Connection timeout
13:04:42  Service entered failed state
raizo@terminal:~$ sudo systemctl restart shadow-relay
[sudo] password for raizo:
~~~

Ein Restart kann nur Erfolg haben, wenn die modellierte Ursache behoben oder die nötigen Voraussetzungen wieder gegeben sind. Keine zufällige Erfolgsgarantie. SSH gehört erst zu T10. Beispiel illustriert das spätere Zusammenwirken, nicht den gegenwärtigen Funktionsumfang.

Abnahme je Paket: echte Zustandsübergänge, Rechte, Fehler- und Abbruchfälle, Scrollback-Schutz, persistente Daten, Neustart, Mehrfenster, Ressourcengrenzen, Standard-CI und relevante Regressionen. T9 zusätzlich A0-Kommunikationsablauf ohne zusätzliche zwingende Bedienhandlungen.

## 9. Phase 5 – Information & Document Intelligence

### 9.1 RSS und Intelligence Bulletin

Zunächst ein Unterbereich in der Ablage, keine Übernahme der Karte und kein permanenter Ticker. Nutzer registriert ausgewählte öffentliche RSS-/Atom-Quellen; gruppiert sie nach Thema, liest Überschriften, Veröffentlichungs- und Abrufzeit, filtert und öffnet Originalquellen. Artikel/Quellenreferenz können bewusst einem Fall zugeordnet werden. Volltexte nur entsprechend Nutzungsrechten speichern, keine automatische Übernahme privater Nachrichten.

~~~text
ABLAGE / QUELLEN
[Dokumente] [RSS] [Suche]

[Quelle: Alle v] [Thema: METEO v] [Zeitraum: 7 Tage v]
12:42 UTC   METEO    Regionale Warnmeldung
12:38 UTC   SPACE    Aktualisierte Orbitaldaten
12:15 UTC   CYBER    Öffentliche CERT-Meldung
[Original öffnen] [Fall zuordnen] [Archivieren]
~~~

Beispieldaten, keine aktuellen Meldungen. Deduplizierung (GUID/URL/Quelle, ggf. Inhalt), Quellenzeit vs. Abrufzeit, Cache, begrenzte Aktualisierungsintervalle, manuelle Aktualisierung, Offline-Lesen, explizite Freigabe und keine externen Bilder ohne gesonderte Entscheidung. RSS-/XML-Inhalte sicher parsen, aktive Inhalte und unsichere URLs nicht ausführen. CORS/file:// und ggf. streng begrenzte lokale Bridge gesondert untersuchen; keine generische HTTP-Proxy-Schnittstelle oder Zugriff auf private Netzressourcen. Keine Kartelemente aus RSS automatisch erzeugen: nur gezielte, vom Nutzer geprüfte Verknüpfung eines geografisch belegten Ereignisses.

Terminalperspektive: /feeds/news mit lesbaren Einträgen und Metadaten, grep/jq auf freigegebenen lokalen Daten. Kein unkontrollierter Netzwerkabruf durch ls/cat.

### 9.2 Dokumentenarbeit

| Teilpaket (Vorschlag) | Inhalt |
| --- | --- |
| I1 | RSS-Quellenverwaltung, Offline-Cache und Fallreferenz |
| I2 | Metadaten, SHA-256, Duplikaterkennung, Text aus ausgewählten PDF-/Textdateien |
| I3 | Lokaler Volltextindex, sichtbare Belegstellen, Suche in freigegebenen Dokumenten |
| I4 | Dokumentenvergleich, Anmerkungen, optional OCR nach Messung und Werkzeugprüfung |

Vorhandene Ablage, Recherche-Unterlagen und Fallpakete prüfen und erweitern, nicht redundant nachbauen. Originale unverändert; abgeleitete Texte/Indizes verweisen auf Version, Hash und Fundstelle. Hash belegt Integrität des konkreten Bytebestands, nicht die Wahrheit des Inhalts. OCR-Ergebnisse als abgeleitet und möglicherweise fehlerhaft kennzeichnen. EXIF nur aus autorisierten eigenen/importierten Dateien lesen; sensible Metadaten nicht ungefragt veröffentlichen.

Indexierung begrenzt, asynchron, abbrechbar; Löschung/Änderung und Dossiersperre invalidieren abgeleitete Daten und Suchtreffer. Keine Cloud-Verarbeitung ohne gesonderte Entscheidung. Importierte Dokumente und RSS gelten als nicht vertrauenswürdige Daten.

Abnahme: Quellenfehler, Deduplizierung, persistenter Cache, Lösch-/Sperrregression, korrekte Belegstellen, Dateigrenzen, keine ungefragten Abrufe, reproduzierbare Indexlast und Rückfall auf lokale Dokumente.

## 10. Phase 6 – Eigenständiges Analysemodul

Ergänzt die vorhandene Darstellung dossierbezogener Verbindungen; ersetzt weder Dossieransicht noch Karte. Einstieg über ein Dossier, einen Fall oder eine gezielte Suche. Nur relevanten Teilgraphen initial darstellen, Nachbarschaften explizit erweitern; kein automatischer Gesamtgraph.

~~~mermaid
flowchart TB
    D["DOS-014: Projekt"]
    O["DOS-007: Organisation"]
    I["DOS-021: Institution"]
    C["CASE-004: Fall"]
    S["DOC-002: Primärquelle"]
    H["Hypothese"]
    D -->|belegte Beziehung| O
    D -->|belegte Beziehung| I
    D -->|Fallbezug| C
    S -->|Belegstelle| D
    D -. "unbestätigte Annahme" .-> H
~~~

~~~text
ANALYSE   [Beziehungen] [Chronologie] [Quellen] [Hypothesen]
Kontext: DOS-014        Tiefe: 1       [Erweitern]
[Objekttypen] [Beziehungsarten] [Zeitraum] [Belegstatus]
                   GRAPH
                         Inspektor: Beziehung / Quelle / Zeit
~~~

- A1: vorhandene Dossier-/Fallbeziehungen als read-only Teilgraph, Navigation und Zugriffsschutz.
- A2: typisierte Beziehungen und Quellenbelege, Richtung, Status (belegt/behauptet/hypothetisch/widerlegt), Zeitbezug und optionale Notiz; neue Datenverträge und Integrität separat spezifizieren.
- A3: fallbezogene Chronologie, Quellenübersicht, Widersprüche/Hypothesen; manuelle Bewertungen mit Begründung.
- A4: gespeicherte Analyseansichten und gezielter Export, soweit berechtigt; keine automatischen Schuld-, Personenrisiko- oder Identitätsbewertungen.

Beziehungen sind Aussagen mit Provenienz, keine Wahrheit allein durch ihre Darstellung. Gleiche Primärquelle kann mehrere Sekundärquellen stützen; Unabhängigkeit nicht unterstellen. Chronologie unterscheidet Ereigniszeit, Beobachtungszeit, Abrufzeit und Bearbeitungszeit. Unbekannte oder ungefähre Zeiten werden nicht erfunden. Keine Rekonstruktion unbeobachteter Wege als Fakt.

Graphpositionen müssen nicht Geokoordinaten entsprechen. Layout nur nach relevanter Änderung, stabiler Fokus, kontrollierte Tiefe/Knotenanzahl, sinnvolle Gruppen, keine ständig laufende Layout-Animation. Bestehende Zugriffsregeln gelten auch für Kanten, Labels, Zähler, Suchvorschläge, Verlauf und Export. Gesperrte Knoten dürfen nicht indirekt über Graphmetadaten verraten werden.

Abnahme: Referenzen, Löschung, Sperre, Teilgraph, Hypothesenstatus, Quellenzeit, gespeicherte Ansichten, große synthetische Teilgraphen und kontrollierte Layoutlast.

## 11. Phase 7 – Remote Intelligence Network (T10)

**Ziel:** KESTREL erweitert sich von einem Kommunikationszugang zu einer persistenten virtuellen Infrastruktur, deren Zustand aus T7–T9 abgeleitet wird. Die Server existieren nur innerhalb der Simulation.

~~~mermaid
flowchart TD
    L["Shadow Terminal: raizo"]
    K["KESTREL: berechnetes Fenster / simuliertes PPP"]
    R["Virtueller WireGuard / RELAY-07"]
    A["ARCHIVE-01: virtueller Dateiserver"]
    C["COMMS-02: virtuelle Nachrichten"]
    O["ORACLE-03: virtueller Datendienst (optional)"]
    L --> K --> R
    R --> A
    R --> C
    R --> O
~~~

| Teilpaket | Umfang |
| --- | --- |
| R1 | Ein virtueller persistenter Host, lokale Namensauflösung, Hostidentität, Benutzer und kontrollierte virtuelle SSH-Sitzung |
| R2 | Remote-VFS, Rechte und begrenzte Dateioperationen; SFTP/SCP ausschließlich innerhalb des Simulationsnamensraums |
| R3 | Verbindung an bestehende KESTREL-/PPP-/WireGuard-Zustände koppeln, Unterbrechung und Wiederanmeldung |
| R4 | Übertragungswarteschlange und Store-and-Forward, Fortschritt, Wiederaufnahme und Integritätsprüfung |
| R5 | Mehrere Hosts/Dienste, Wartungszustände und nachvollziehbare virtuelle Zeitfortschreibung |

Keine reale SSH-Verbindung, kein beliebiger Zielhost, keine Host-Shell, keine automatischen realen Dateiübertragungen oder Zugangsdatenabfragen. Fiktive Hostnamen/IPs bleiben im virtuellen Namensraum. Lokale reale Arbeitsunterlagen niemals automatisch in die Simulation kopieren. Ausdrücklich ausgewählte lokale Kopie kann – im Rahmen des bestehenden Schutzmodells – als rein lokale virtuelle Transferressource dienen; Sperrung, Löschung und Exportgrenzen berücksichtigen. Keine Simulation als Ersatz für echte Verschlüsselung oder sichere Kommunikation ausgeben.

~~~text
raizo@terminal:~$ ssh analyst@archive-01
Connecting to archive-01.internal...
Host key verified.
Authentication successful.
System: ARCHIVE-01
analyst@archive-01:~$ ls
bulletins  incoming  reports  shared
~~~

### 11.1 Store-and-Forward

Virtuelle Warteschlange: ID, Ziel, freigegebene lokale Ressource, Größe, Zustand, Übertragungsfortschritt, Zeit, Fehlergrund. Nur bei modelliert verfügbarem Link übertragen. Keine stillen Zustandsverluste; Fortsetzung nach Unterbrechung und Neustart kontrolliert modellieren.

~~~mermaid
stateDiagram-v2
    [*] --> Queued
    Queued --> Transferring: Kontakt verfügbar
    Transferring --> Paused: Kontaktverlust
    Paused --> Transferring: Kontakt erneut verfügbar
    Transferring --> Verifying: Daten vollständig
    Verifying --> Completed: Integrität bestätigt
    Verifying --> Failed: Prüfung fehlgeschlagen
    Queued --> Cancelled: Benutzerabbruch
    Paused --> Cancelled: Benutzerabbruch
~~~

Beispiel für einfache Kapazitätsabschätzung: 9.600 bit/s, 80 % effektiver Durchsatz, 8 Minuten nutzbare Kontaktzeit ergeben 450 KiB theoretisch übertragbare Nutzdaten. Annahmen ausdrücklich als Simulationsmodell dokumentieren; reale Funkrate und nutzbares Fenster sind nicht identisch mit AOS/LOS. Bereits vorhandene KESTREL-Verträge und [Issue #66](https://github.com/hinokop/ShadowTerminal/issues/66) vor Erweiterungen abgleichen.

Autonome virtuelle Infrastruktur später: persistent gespeicherte Zeitstempel, Wartung, Ablauf virtueller Zertifikate, eingehende synthetische Nachrichten und Verfügbarkeit. Bei geschlossenem Programm keine echte Hintergrundaktivität versprechen; Zustand beim nächsten Start deterministisch bzw. anhand begrenzter Ereignisse fortschreiben. Keine zufälligen Fehler ohne erklärbare Ursache, keine Fiktion als reale Intelligence ausgeben.

Abnahme: Simulation strikt lokal, Rechte, Hostisolation, Linkausfall, Wiederaufnahme, Übertragungsintegrität, Zeitfortschreibung, Offline-/Neustart, A0 und unveränderte reale Recherchezugänglichkeit.

## 12. Phase 8 – Advanced Intelligence Systems (optional)

Bewusst nachrangig. Kein globaler Quellenkatalog auf einmal. Pro Datenklasse ein eigenständiges, abschaltbares Paket und vorherige Prüfung von Nutzen, Lizenz, Datenschutz, Abrufvolumen, Dateigröße, Performance und Offline-Verhalten.

| Kandidat | Erste sinnvolle Darstellung |
| --- | --- |
| Öffentliche Satellitenbahndaten / PREDICT-Kopplung | Ausgewählter Satellit, berechnete Bahn und QTH-Kontaktfenster in eigener Orbitalansicht; TLE-Epoche sichtbar |
| Wetterradar / amtliche Warngebiete | Zuschaltbare Ebene mit Zeitstempel und Legende |
| Naturereignisse / Erdbeben | Begrenzter Zeitraum und Kartenbereich; selektierbare Ereignisse |
| Tag/Nacht | Berechnete, abschaltbare Beleuchtungs-/Dämmerungsgrenze |
| Luft-/Schiffsverkehr | Nur nach Lizenz-/Datenschutzprüfung, allgemeiner geografischer Kontext, keine gezielte Personenverfolgung |
| Historische Luftbilder | Zwei ausgewählte datierte Quellen, synchronisierte Kamera, Vergleichsschieber; keine ungefragte Archivierung |
| Temporale Kartenansicht | Dokumentierte Zustandsänderungen, manuell erfasste Beobachtungen und historische Quellen; keine erfundene Rückschau |
| Virtueller SDR / Spektrum | Eigener Arbeitsbereich; rein synthetisches Signalmodell mit nachvollziehbarem Bezug zu PREDICT/KESTREL |

Spektrumanalyse: Signalstärke, Rauschpegel, modellierter Doppler, Lock-/Linkstatus und Frequenzdarstellung aus derselben virtuellen Zustandsmaschine. Keine tatsächliche Funkhardware, keine Erfassung fremder Kommunikation. Spektrum nur bei geöffneter Ansicht berechnen, kein permanenter Wasserfall auf der Karte. Reale Wetterdaten dürfen höchstens nach separat definiertem Modell auf virtuelle Linkbedingungen wirken.

Mögliche externe Anbieter (z. B. CelesTrak, USGS, NASA EONET, amtliche Wetter-/Bildquellen) sind lediglich Prüfgegenstände. Keine Anbieterentscheidung oder Zusage zu Kosten, Verfügbarkeit, Nutzungslimits oder Einbettbarkeit in diesem Konzept.

## 13. Performance-, Daten- und Abnahmevertrag

### 13.1 Messbare Kriterien

Konkrete Schwellenwerte erst anhand von Windows-Referenzsystem und reproduzierbarer Linux-/Chromium-Baseline festlegen; 60 FPS als erwünschtes Ziel bei gewöhnlicher Karteninteraktion, nicht als ungemessene Garantie. K4-Lastmessung und reale Nutzung als Ausgangspunkt.

| Bereich | Messung / Akzeptanzprinzip |
| --- | --- |
| Karteninteraktion | Framezeiten/FPS, P95 und auffällige Long Tasks bei Schwenken, Zoom, Auswahl; keine unvereinbarte Regression gegenüber Baseline |
| Inaktive Module | Keine unnötigen Abfragen, Rendering-Schleifen, Player oder Worker; Ressourcen nach Schließen freigeben |
| Externe Quellen | Abrufe bei deaktivierter Ebene = 0 im definierten Modulpfad; begrenzte Parallelität, Byte-/Cachebudget und Abbruch |
| Video | Kein Player beim Start/Marker-Klick; nach Schließen keine weiterhin aktive Wiedergabe; definierte Obergrenze gleichzeitiger Player |
| Große Bestände | Synthetische Messung mit abgestuften Beständen, Sichtbereichsfilter und Gruppen; keine Pflicht zu 10.000 Objekten ohne Bedarf |
| RSS | Dedup-/Cachegröße, kontrollierte Aktualisierung, Fehlerrückfall |
| Dokumente | Indexgröße, Speicher, Laufzeit, Abbruch und Reaktionsfähigkeit während Indexierung |
| Analyse | Knoten-/Kantenbudget, Layoutzeit, begrenzte Erweiterung, stabile Auswahl |
| Simulation | Zeitfortschreibung, Timeranzahl, Ressourcen bei Inaktivität; keine echte Hintergrundaktivität bei geschlossenem Programm |

Vorschlag für spätere lokale Diagnose: shadowctl status mit aktiven Modulen, Quellenfreigaben, laufenden Abfragen, Cachegröße, offenen Playern, Indexierungsjobs und virtuellen Diensten. Messwerte und modellierte Werte separat. Kein Telemetrieversand.

### 13.2 Funktions- und Sicherheitsgates

- Jede neue Quelle erhält vor Integration dokumentierte Nutzungsbedingungen, Freigabeumfang, Datenabfluss, lokale Speicherung, Löschung und Fehlerverhalten.
- Neue persistente Objekttypen: versionierter Vertrag, Rohsicherung vor Migration, Validierung, atomare Änderung/Import, Roundtrip, Rollback/Recovery und Mehrfensterprüfung nach dem K5-Ergebnis. Kein Downgrade mit demselben migrierten Profil.
- Zugriffsschutz über GUI, Terminal, Indizes, Graph, Exporte und Caches prüfen; keine Umgehung durch alternative Pfade.
- Reale und simulierte Informationen im Inspektor und bei Export/Transfer eindeutig; keine automatisch erzeugten realen Lageberichte auf Basis synthetischer Ereignisse.
- Tests: gezielte positive/negative Regressionen, reproduzierbare synthetische Quellen statt externer Live-Abhängigkeit in CI, Standardauswahl und Geospatial-CI bei relevanten Kartenänderungen, tatsächliche Logs prüfen. Keine gelöschten Assertions oder erhöhten Limits zur Kaschierung von Fehlern.
- Windows-Abnahme für zusammenhängende GUI-/Integrationsmeilensteine, nicht für jeden Einzel-Fix. Echte Profildaten nur als gesicherte Kopien.
- Separater unabhängiger Review, Claude-/ChatGPT-Gegenprüfung nach Bedarf. Keine Mergefreigabe allein aus grünem CI.

## 14. Relative Priorisierung und erste Entscheidungen

| Erweiterung | Nutzwert | Immersion | Relativer Aufwand |
| --- | ---: | ---: | ---: |
| Arbeitsansichten | 5 | 3 | 2 |
| Videofeeds | 4 | 5 | 3 |
| RSS | 5 | 4 | 2 |
| Shell-Werkzeuge | 5 | 4 | 3 |
| Prozesse / Dienste | 4 | 5 | 4 |
| Dokumentenanalyse | 5 | 3 | 4 |
| Beziehungsgraphen | 5 | 4 | 4 |
| Remote-Netzwerk | 3 | 5 | 5 |
| Signalempfänger | 2 | 5 | 4 |

Subjektive konzeptionelle Skala 1–5, keine gemessenen Aufwandsschätzungen oder Zeitversprechen. Reihenfolge berücksichtigt Abhängigkeiten, nicht nur den einzelnen Nutzwert.

Aus dem Gespräch übernommen: Übersicht/Performance sind gleichrangige Produktanforderungen; Kameraobjekte statt Videoüberlagerung der Karte; eigenes Analysemodul; Dokumente, RSS, Terminal und Remote-Infrastruktur als wesentliche Entwicklungsrichtungen. Live-Datenflut und Spektrumanalyse nachrangig.

Vor Beginn der jeweiligen Phase offen:

| Entscheidung | Empfehlung / Prüfung |
| --- | --- |
| K6-Aufteilung | Nach K5-Praxisphase bestätigen, aktuelle Bestandsverträge abgleichen |
| Videoquellen | Manuelle Registrierung; einen zulässigen Embed-Typ zuerst erproben |
| Quellenablage | RSS zunächst in Ablage; eigenes Modul nur bei belegtem Bedarf |
| Datenformate | CAM, Quellen und Beziehungen einzeln spezifizieren; keine implizite K5-Erweiterung |
| Terminalbefehle | T6–T9 einzeln abgrenzen, Linux-Referenz und Zustandsverträge dokumentieren |
| Analysemodul | Eigenständige Navigation, zunächst read-only vorhandene Beziehungen |
| Remote-Host | Ein virtueller Host zuerst; Simulation und reale Brücke strikt getrennt |
| Performance | Referenzsystem messen, konkrete Budgets pro Paket vor Implementierung festlegen |

## 15. Übergabe und Dokumentationspflege

Umsetzungsnahe Schnitte, Tests und offene Entscheidungen zu K6 und den Intelligence-Phasen: [Umsetzungsleitfaden (Claude, 10.12.2026)](k6-intelligence-umsetzungsleitfaden.md), ergänzend und ohne eigene Freigabewirkung.

Dieses Dokument ergänzt, ersetzt aber nicht [AKTUELL.md](AKTUELL.md), [CLAUDE.md](../CLAUDE.md), den [Terminal-Entwicklungsplan](terminal-entwicklungsplan-2026-11.md) und den [Geospatial-V2-Entwicklungsplan](geospatial-v2-entwicklungsplan.md). Detailentscheidungen werden in den jeweiligen Konzepten und PRs nachvollziehbar festgehalten. Bei Integration dieser Roadmap Statusdokumentation auf dem dann aktuellen main verlinken; keine rückdatierte Behauptung, K5 sei abgeschlossen. Keine Änderungen an laufendem PR #144.

Darstellungen sind Mermaid-Diagramme und textuelle Wireframes zur Diskussion. Sie ersetzen keine visuelle Abnahme, echte Videofeeds, interaktive Chat-Prototypen oder laufende Systeme. Screenshots können später als ergänzende Designreferenzen aufgenommen werden.

**Unmittelbar nach K5:** praktische Nutzung, offene K6-Entscheidungen treffen, Kartenorganisation und Quellenlebenszyklus als erstes Paket. Danach Public Video Intelligence. Alle weiteren Pakete bleiben geordnet verfügbar, ohne die Karte oder laufende K5-Entwicklung zu überfrachten.
