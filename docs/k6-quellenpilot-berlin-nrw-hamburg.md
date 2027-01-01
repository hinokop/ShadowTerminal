# K6 – Quellenarchitektur und regionaler Pilot (Berlin, NRW, Hamburg)

**Stand:** 03.12.2026 · Ergänzung zur [Post-K5-Roadmap](post-k5-intelligence-roadmap.md), insbesondere Phase 2/K6.  
**Status:** Shadow hat die Richtung des Brainstormings befürwortet und die schriftliche Aufnahme beauftragt. Kandidatenkatalog und Konzept, keine Implementierungs- oder Anbieterfreigabe. K5 / PR #144 bleibt unberührt.

## 1. Ziel und Zuordnung

Ein kuratierter regionaler Quellenbestand soll die reale Recherchefunktion und die operative Atmosphäre verbinden. Berlin, Nordrhein-Westfalen und Hamburg sind bewusst breit gewählte Startregionen, keine abschließende geografische Begrenzung.

| Region | Rechercheschwerpunkt |
| --- | --- |
| Berlin | Hauptstadt, Landespolitik, Stadtentwicklung, urbaner Kontext |
| NRW | Ballungsräume, Industrie, Infrastruktur, Wetter, Landschaft |
| Hamburg | Hafenstadt, maritime Wirtschaft, Wetter, Logistik |

Die Erweiterung gehört konzeptionell zu **Phase 2: Kartenorganisation und Quellenarchitektur**. Sie verschiebt keine Implementierungsphase:

- K6: gemeinsamer Quellenvertrag, Verwaltung, regionale und thematische Filter, gespeicherte Ansichten, Ressourcenbudget und kleine Machbarkeitsproben nach gesonderter Freigabe.
- Phase 3: CAM-Objekte, Player, Karten-/Fall-/Terminalintegration.
- Phase 4: Shell und Dienstmodell, später systemctl/journalctl.
- Phase 5: RSS/Atom, Meldungseingang, zulässige Cache-/Referenzhaltung und Dokumentenanalyse.
- Phase 6: Quellenbeziehungen im eigenständigen Analysemodul.
- Watchlists zunächst als einfaches Konzept; keine neue Pflichtphase oder komplexe Abhängigkeit vor dem ersten Video-/RSS-Schnitt.

Grundsatz: **Die Karte bleibt eine Karte.** Keine automatisch geöffneten Videos, keine Nachrichtenticker auf der Karte, keine globale Kameraerfassung. Die bestehende Oberflächenidentität, Inspektorlogik, Markerentflechtung, Kamera, Dossier-/Fallbezüge, Offlinebetrieb und Berechtigungsregeln bleiben erhalten.

**Ergänzung 10.12.2026:** Die drei Pilotregionen bleiben Startpunkt. Das verbindliche langfristige Ziel umfasst nun [alle 16 Länder (K6-DE)](k6-deutschland-ausbau.md), mit zuerst nachgewiesener Hamburger Orthofotoqualität, dann gestaffelter Länderqualifikation und regionalen CAM-/RSS-Erweiterungen innerhalb der vorgesehenen Phasen. Keine sofortige flächendeckende Aktivierung oder Anbieterfreigabe.

## 2. Regionaler Quellenkatalog – öffentliche Videoangebote

Die folgenden Links stammen aus der vorausgegangenen Recherche und dienen als Prüfgegenstände. Es handelt sich um öffentlich angebotene, überwiegend großräumige Stadt-, Hafen-, Fluss- und Wetteransichten. Eine öffentliche Wiedergabeseite ist **keine Erlaubnis zur Einbettung oder Speicherung**. Kein Eintrag ist als bereits für Shadow Terminal freigegeben, direkt einbettbar, dauerhaft verfügbar oder technisch getestet anzusehen. Die angegebenen Wiedergabeformen sind vor Implementierung anhand der Originalquelle erneut zu bestätigen. Keine Suche nach privaten oder exponierten Kameras, keine Personen-/Fahrzeugerkennung oder gezielte Verfolgung.

### 2.1 Berlin

| Kandidat | Betreiber-/Quellseite | Erwartete Wiedergabeart / Prüfpunkt |
| --- | --- | --- |
| BerlinWebcam – Tiergarten / Skyline | [berlinwebcam.de](https://berlinwebcam.de/) | VIDEO; mehrere Panoramaperspektiven, laut vorausgegangener Sichtung Rückblickfunktion bis zwölf Stunden; Embed-Rechte, Player und tatsächlich unterstützten Rückblick prüfen |
| Berlin.de – Rotes Rathaus | [Offizieller Kamerakatalog](https://www.berlin.de/webcams/) | Panorama; VIDEO oder SNAPSHOT je nach Anbieter, konkrete Quellseite und Format prüfen |
| Berlin.de – RBB-Fernsehzentrum | [Offizieller Kamerakatalog](https://www.berlin.de/webcams/) | Panorama; konkrete Perspektive, Betreiber und Format prüfen |

### 2.2 Nordrhein-Westfalen

| Kandidat | Betreiber-/Quellseite | Erwartete Wiedergabeart / Prüfpunkt |
| --- | --- | --- |
| Winterberg / Kahler Asten | [Stadt Winterberg – Wetter und Webcams](https://www.rathaus-winterberg.de/buerger-app/wetter-und-webcams/) | Wetter-/Landschaftspanorama; SNAPSHOT oder VIDEO abhängig von gewählter Quelle |
| Köln – DomCam | [koeln.de Webcamübersicht](https://www.koeln.de/leben/webcams-koeln/) | Großräumige Stadtansicht; SNAPSHOT oder VIDEO prüfen |
| Köln – Towercam | [koeln.de Webcamübersicht](https://www.koeln.de/leben/webcams-koeln/) | Stadt-/Rheinpanorama; SNAPSHOT oder VIDEO prüfen |
| Rees – Niederrhein | [Stadt Rees – Webcams](https://www.stadt-rees.de/tourismus/rhein/webcam/) | Fluss-/Stadtpanorama, u. a. Livevideo; einzelne Quelle und Einbettungsrechte prüfen |

### 2.3 Hamburg

| Kandidat | Betreiber-/Quellseite | Erwartete Wiedergabeart / Prüfpunkt |
| --- | --- | --- |
| Elbe / Hafenpanorama | [hamburg.de – Hafen](https://www.hamburg.de/tourismus/hamburg-erkunden/webcam/elbe-hafen-339160) | VIDEO; als 24/7-Angebot beschrieben, Drittanbieter-Embed prüfen |
| Hamburg-Altona / Elbpanorama | [hamburg.de – Hafenlivecam](https://www.hamburg.de/tourismus/hamburg-erkunden/webcam/live-webcam-hamburger-hafen-339146) | VIDEO; als kontinuierliches Angebot beschrieben, Embed prüfen |
| Michel – Stadtpanorama | [hamburg.de – Michel](https://www.hamburg.de/tourismus/hamburg-erkunden/webcam/michel-339164) | VIDEO; laut vorausgegangener Recherche zeitlich begrenzter HD-Player (ca. zwei Minuten), tatsächliche Bedingungen prüfen |

### 2.4 Drei Wiedergabeklassen

| Klasse | Vertrag |
| --- | --- |
| VIDEO | Zulässiger eingebetteter Player; explizit öffnen, höchstens ein aktiver Player im ersten Schnitt, beenden beim Schließen |
| SNAPSHOT | Zulässiges öffentliches Einzelbild; nur nach Öffnen abrufen, Zeitstempel und begrenztes Aktualisierungsintervall; kein fälschliches LIVE-Label |
| EXTERNAL | Offizieller externer Link; keine Einbettung, kein versteckter Abruf oder Umgehung technischer Sperren |

Eine zusätzliche Klasse IMAGE aus dem Chat-Entwurf wird semantisch als SNAPSHOT geführt, sofern tatsächlich aktualisierte Einzelbilder gemeint sind. Nicht verifizierte Quellen bleiben unbekannt bzw. unkonfiguriert; EXTERNAL ist ein legitimer Fallback und keine Einladung zur Umgehung.

Für jeden Kandidaten vor Freigabe prüfen: Betreiber, Rechte zur lokalen Nutzung/Einbettung, Attribution, Player-/URL-Stabilität, Referer und Frame-Regeln, file:// und regulärer Windows-Starter, Datenschutz und Drittanbieteranfragen, eventuelle Registrierung/Entgelte, erlaubte Speicherung und Aktualisierungsrate. Nicht automatisch aus dem HTML extrahierte Stream-URLs übernehmen oder Sperren umgehen. Keine Einzelbildarchivierung ohne gesonderte Rechteprüfung. Bei fehlender eindeutiger Freigabe nur zulässige Verlinkung.

## 3. Regionaler RSS- und Informationskatalog

Journalistische Berichterstattung, amtliche Primärquellen und ereignisbezogene Warnungen sind getrennte Kategorien. Eine Quellenübersicht ist noch kein maschinenlesbarer Feed; Endpunkte und Format vor Integration prüfen. Die Links sind aus dem Brainstorming übernommen, nicht erneut live getestet.

| Region | Quelle | Kategorie | Einstieg / Kandidaten-Endpunkt |
| --- | --- | --- | --- |
| Berlin | rbb24 | Regionaljournalismus | [RSS-/Hilfebereich](https://www.rbb24.de/hilfe/) – konkreten Feed ermitteln |
| Berlin | Land Berlin | Amtliche Pressemitteilungen | [Presse-Hilfe / RSS-Konfiguration](https://www.berlin.de/presse/hilfe/) – Ressort und Endpunkt wählen |
| Berlin | Abgeordnetenhaus | Parlamentarische Primärquellen | [RSS-Katalog](https://www.parlament-berlin.de/service/rss-feeds) |
| NRW | WDR Rheinland | Regionaljournalismus | [RSS-Katalog](https://www1.wdr.de/global/feeds100.html) – konkreten Feed ermitteln |
| NRW | WDR Ruhrgebiet | Regionaljournalismus | [RSS-Katalog](https://www1.wdr.de/global/feeds100.html) – konkreten Feed ermitteln |
| NRW | WDR Westfalen-Lippe | Regionaljournalismus | [RSS-Katalog](https://www1.wdr.de/global/feeds100.html) – konkreten Feed ermitteln |
| NRW | Landtag NRW | Amtliche Mitteilungen | [RSS-XML-Kandidat](https://www.landtag.nrw.de/home/aktuelles/meldungen-und-berichte/rss-newsfeed/rss-feed/contentArea/meldungen-rss-feed.xml) |
| Hamburg | NDR Hamburg | Regionaljournalismus | [RSS-XML-Kandidat](https://www.ndr.de/nachrichten/hamburg/index~rss2.xml) |
| Bundesweit | BBK / MoWaS | Amtliche Bevölkerungsschutzwarnungen | [Warnportal](https://warnung.bund.de/) – kein bestätigter RSS-Endpunkt; offizielle Integrationsmöglichkeit prüfen |
| Bundesweit | DWD | Amtliche Wetterwarnungen | [RSS-XML-Kandidat](https://www.dwd.de/DWD/warnungen/cap-feed/de/rss.xml) – Format, Aktualität und Nutzungsbedingungen prüfen |
| Hamburg | Hamburg Port Authority | Hafenentwicklung und Infrastruktur | [Nachrichten und Presse](https://www.hamburg-port-authority.de/de/) – kein bestätigter RSS-Endpunkt |
| Hamburg | Hamburg infoPORT | Verkehrsinformation | [Informationsportal](https://www.hamburg-port-authority.de/de/infoport) – kein bestätigter RSS-Endpunkt |

**Rechte und Archivierung:** In der vorausgegangenen Sichtung wurde bei WDR/NDR auf Nutzungsbedingungen mit Einschränkungen der Archivierung hingewiesen. Vor Freigabe Originalbedingungen erneut prüfen; keine automatische dauerhafte Speicherung von Meldungen, Artikeln oder Bildern. Quellenmodell muss zwischen Anzeige, erlaubtem temporärem Cache, bloßer Quellenreferenz, eigener Notiz und ausdrücklich erlaubter Archivierung unterscheiden. Bei fehlender Freigabe bleibt Speicherung deaktiviert; auch Cache ist nur im zulässigen Rahmen möglich. Kein Volltext-Scraping als Ersatz für RSS. Keine Gewähr für Zustellung amtlicher Warnungen; offizielle Warnkanäle bleiben maßgeblich.

Erste Themenfilter (Vorschläge): REGIONAL, AMTLICH, WETTER, INFRASTRUKTUR, WIRTSCHAFT, TECHNOLOGIE, ENERGIE, ÖFFENTLICHE VERWALTUNG. Themenzuordnung basiert auf Quelle, ausdrücklich vorhandenen Kategorien oder lokal konfigurierten Schlüsselwörtern; keine erfundene amtliche Klassifikation.

## 4. Gemeinsamer Quellenmanager (Profil)

Quellen verwalten und Quellen benutzen sind unterschiedliche Arbeitsabläufe. Der Quellenmanager liegt zunächst im Profil; Meldungsansicht in der Ablage und Kameraansicht auf der Karte referenzieren denselben Datenbestand.

~~~mermaid
flowchart TD
    P["Profil / Quellenmanager"] --> Q["Quellenregister: Identität, Region, Typ, Rechte"]
    Q --> C["Karte: CAM und Inspektor"]
    Q --> A["Ablage: Meldungen / RSS"]
    Q --> T["Terminal: feeds und /feeds"]
    Q --> W["Watchlists / Arbeitsansichten"]
    C --> F["Fallbezug / eigene Beobachtung"]
    A --> F
    W --> C
    W --> A
~~~

### 4.1 UI-Wireframe

~~~text
PROFIL / QUELLENVERWALTUNG
[Region: Alle v] [Typ: Alle v] [Suche...] [Quelle hinzufügen]

Registriert: 10    Aktiviert: 6    Offene Player: 0

ID       NAME                       REGION     TYP        AKTIV
CAM-001  Berlin – Tiergarten        Berlin     VIDEO       [x]
CAM-002  Hamburg – Hafenpanorama    Hamburg    VIDEO       [x]
CAM-003  Kahler Asten               NRW        SNAPSHOT    [ ]
CAM-004  Köln – Stadtpanorama       NRW        SNAPSHOT    [ ]
RSS-001  rbb24                      Berlin     RSS         [x]
RSS-002  NDR Hamburg                Hamburg    RSS         [x]
RSS-003  WDR Rheinland              NRW        RSS         [x]
RSS-004  Landtag NRW                NRW        RSS         [ ]
RSS-005  DWD                        Bundesweit RSS         [x]
SRC-006  BBK                        Bundesweit EXTERNAL    [ ]

[Bearbeiten] [Quelle prüfen] [Deaktivieren]
~~~

Beispieldaten, keine aktuellen Verfügbarkeits- oder Freigabestatus. Die Anzeigen im Chat waren interaktiv; diese Darstellung dient als nachvollziehbare statische Referenz. Ein Häkchen erlaubt im tatsächlichen System nur die jeweils ausdrücklich definierte Nutzung, nicht automatisch jede externe Netzwerkoperation.

### 4.2 Minimaler Quellenvertrag (K6-Vorschlag)

| Feld / Gruppe | Zweck |
| --- | --- |
| ID, Titel, Typ | Stabile Referenz, vom Anzeigenamen unabhängig; CAM und RSS semantisch getrennt |
| Region / Themen | Berlin, NRW, Hamburg, bundesweit; erweiterbar; keine automatische Standortbestimmung des Nutzers |
| Betreiber und Original-URL | Provenienz, offizieller Einstieg |
| Wiedergabeklasse / Feed-URL | Nur verifizierte zulässige Endpunkte; EXTERNAL auch ohne Feed möglich |
| Freigaben | Aktivierung, Onlineabruf, temporäre Speicherung, dauerhafte Speicherung jeweils klar getrennt |
| Nutzungsbedingungen | Quelle, Datum der Prüfung, Attribution, Grenzen; unbekannt bleibt nicht freigegeben |
| Zustand | Registriert/aktiviert/deaktiviert getrennt von IDLE/NOT CHECKED/AVAILABLE/STALE/OFFLINE/ERROR |
| Zeiten | Veröffentlichungszeit, Abrufzeit, letzte Prüfung, ggf. Bildzeit; UTC im Terminal |
| Cache/Limits | Quellenbezogene TTL, Abrufintervalle, Fehler-Backoff, Volumen, Löschung |
| Bezug | Optionale Kartenposition (belegt oder manuell), Fall-/Dossierverknüpfungen und Zugriffsschutz |

Feldnamen, Schema, Schreibpfade und Persistenzversion nicht vor K5-Abschluss festlegen. Registrierung allein löst keinen Abruf aus; Quellenprüfung nur explizit oder gemäß bestätigtem Aktualisierungsvertrag. Quellenbezogene Statusangaben müssen aus realen Ereignissen stammen. Keine Übertragung von Dossierdaten, privaten Standortdaten oder Fällen an Anbieter.

## 5. Kamera-Integration (Phase 3)

~~~mermaid
flowchart LR
    A["CAM registriert"] --> B["Eigene Ebene aktiv: Marker"]
    B --> C["Auswahl: Metadaten"]
    C -->|Explizit öffnen| D["Ein Player / Einzelbild / externer Link"]
    D -->|Schließen| C
    C -->|Abwahl| B
~~~

~~~text
KARTE / SHADOW                       [2D] [3D] [Ebenen]
+----------------------------------------------------+
| ZO-014                PIN-001                      |
|                                                    |
|                    [CAM-002]         PIN-002       |
|                                                    |
+----------------------------------------------------+
INSPEKTOR · CAM-002 Hamburg
Quelle: hamburg.de        Typ: VIDEO
Verbindung: Nicht aufgebaut
[Feed öffnen] [Quelle öffnen] [Beobachtung notieren]
~~~

Regulärer Kameramarker ist sparsam und nutzt die bestehende Auswahl-/Inspektorlogik. Eigene Ebene; bei deaktivierter Ebene keine Kameraplayer oder periodischen Kamerabildabrufe. Marker-Klick zeigt zunächst Metadaten, erst die bewusste Aktion lädt den Player. Kein Verschieben oder Zoomen der Karte allein durch Playerinitialisierung. Player als begrenzter Inspektorinhalt oder optionaler separater Arbeitsbereich; genaue Position nach praktischer UI-Abnahme. Keine initiale Videowand. Fall-/Dossierbezug und Notizen gemäß vorhandenen Autorisierungsverträgen. Optional dokumentierte Blickrichtung später, keine erfundenen Sichtfelder.

## 6. Meldungseingang (Phase 5)

~~~text
ABLAGE / INTELLIGENCE BULLETIN
[Dokumente] [Meldungen] [Quellen]

[Region: Hamburg v] [Kategorie: Alle v] [Zeitraum: 7 Tage]
[Suchbegriff / Themenfilter]

15:31 UTC  NDR             WIRTSCHAFT
Neue Entwicklungen in der Hafenwirtschaft
15:12 UTC  Amtliche Quelle INFRASTRUKTUR
Mitteilung zur regionalen Infrastruktur

Auswahl: [Original öffnen] [Fall zuordnen] [Eigene Notiz]
~~~

Fiktive Meldungen, keine realen Nachrichten. Liste mit Region, Quelle, Kategorie, Veröffentlichungs- und Abrufzeit. Filter und Deduplizierung, sichtbare Aktualität und Fehlerzustände, manuelle Aktualisierung. Keine automatische geografische Zuordnung aus ungeprüften Texten oder Veröffentlichung einer Karte voller Meldungsmarker. Geografisch belegte Ereignisse nur bewusst als geeignete Referenz mit Fallbezug übernehmen.

Quellenabfragen asynchron und begrenzt, Abbruch, Backoff, Conditional Requests falls unterstützt; bei deaktivierter Quelle keine neuen Abrufe. Standardmäßig keine externen Artikelbilder oder eingebetteten aktiven Inhalte. Feed-Inhalte sicher parsen, URLs und Weiterleitungen begrenzen; keine generische Proxyfunktion, keine Abrufe interner/private Netzressourcen. Nutzungsrechte entscheiden über zulässige Cache- und Archivoperationen.

## 7. Terminalintegration und shadow-feed

Ein gemeinsamer interner Dienst verwaltet tatsächliche Zustände und Abrufereignisse freigegebener Quellen. Er ist eine reale Anwendungskomponente; die spätere Linux-Dienstrepräsentation ist virtuell. Keine künstlich erfolgreichen Abruftexte oder erfundenen Logeinträge.

~~~text
raizo@terminal:~$ feeds status
SOURCE   REGION    TYPE      STATE
RSS-001  Berlin    RSS       ENABLED
RSS-002  Hamburg   RSS       ENABLED
CAM-001  Berlin    VIDEO     IDLE
CAM-002  Hamburg   VIDEO     IDLE
CAM-003  NRW       SNAPSHOT  DISABLED

raizo@terminal:~$ ls /feeds
alerts  news  video
raizo@terminal:~$ ls /feeds/news
berlin  hamburg  nrw
raizo@terminal:~$ feeds refresh berlin
Updating enabled sources...
raizo@terminal:~$ map CAM-002
raizo@terminal:~$ open CAM-002
Opening video workspace...
~~~

Befehle und Ausgaben sind Konzeptbeispiele. ls/cat lesen registrierte Metadaten oder erlaubten lokalen Cache; sie erzeugen keine impliziten Netzwerkzugriffe. feeds refresh führt nur ausdrücklich freigegebene Abrufe aus und meldet tatsächlichen Erfolg, Fehler und Anzahl. map CAM fokussiert das Kameraobjekt; open CAM ist die ausdrückliche Wiedergabeaktion bzw. öffnet die Quelle entsprechend ihrer Klasse. Bestehende open PIN/ZO-Dossiersemantik unverändert. /feeds ist ein neuer virtueller Anbieter, nicht automatisch ein Hostverzeichnis. Rechte und Terminal-Scrollback-Schutz wie bei den bestehenden Anbietern.

Später, nach T8-Dienstmodell:

~~~text
systemctl status shadow-feed
journalctl -u shadow-feed
~~~

Status und Protokolle enthalten reale lokale Ereignisse (Abrufzeit, Fehlergrund, Cachezustand, Anzahl), keine sensiblen URLs mit Tokens oder private Inhalte. Start/Stopp beeinflusst den tatsächlich modellierten Lebenszyklus; keine Behauptung, bei geschlossenem Programm laufe ein Hintergrunddienst weiter. Unabhängig von der simulierten KESTREL-Erreichbarkeit, sofern nicht ausdrücklich eine rein virtuelle Quelle dargestellt wird.

## 8. Watchlists – quellenübergreifende Arbeitskontexte

Eine Watchlist ist eine gespeicherte Auswahl von Quellenreferenzen, Themenfiltern, Kartenansicht und optional einem bestehenden Recherchefall. Sie ersetzt weder den Fall noch den Quellenmanager und kopiert keine Meldungsbestände.

~~~mermaid
flowchart TD
    W["Watchlist: Hamburg – maritime Infrastruktur"]
    N["NDR Hamburg / RSS"]
    V["Hafenpanorama / CAM"]
    D["DWD / Wetterwarnung"]
    H["Hamburg Port Authority / Primärquelle"]
    F["Lokaler Recherchefall"]
    W --> N
    W --> V
    W --> D
    W --> H
    W --> F
~~~

Öffnen zeigt kompakte Quellenliste und gespeicherte Filter; der Nutzer wechselt gezielt in Karte oder Meldungseingang. Keine automatische Aktivierung aller Quellen, kein Autoplay und keine implizite Onlinefreigabe. Ein Watchlist-Eintrag, dessen Quelle oder Fall entfernt oder gesperrt wurde, folgt dem Zugriffsschutz; keine Offenlegung gesperrter Bezüge über Titel, Zähler oder Verlauf.

Weitere illustrative Kontexte: Berlin – Stadtentwicklung und Verwaltung; NRW – Infrastruktur und Wetter. Ziel ist thematische Recherche, keine automatisierte Beobachtung einzelner Personen oder Fahrzeuge.

## 9. Pilotumfang und Abnahme

| Komponente | Vorgeschlagene Zielgröße |
| --- | --- |
| Kameraquellen Berlin / NRW / Hamburg | 3 / 4 / 3 |
| RSS Berlin / NRW / Hamburg | 2 / 3 / 1 |
| Überregionale Warnquellen | 2 Kandidaten; ggf. externe Links statt RSS |
| Gleichzeitig aktive Videoplayer | maximal 1 |
| RSS-Intervall | zunächst 15 Minuten, ausschließlich bei aktivierter und zulässiger Aktualisierung; quellenbezogene Regeln haben Vorrang |
| Automatisches Öffnen / Aufzeichnen | 0 |
| Neue Kartelemente aus RSS | keine automatischen |
| Quellenregistrierung | manuell, später kuratierter optionaler Katalog |

Zahlen sind Ober-/Zielgrößen des Piloten, keine Zusage funktionierender oder lizenzierter Endpunkte. Mit einer einzelnen verifizierten Videoquelle und einer zulässigen RSS-Quelle beginnen; weitere Quellen nur nach erfolgreicher Machbarkeitsprobe. Für K6 keine vollständige Video- oder RSS-Implementierung voraussetzen.

Abnahme:
- Rechteprüfung und eindeutige Provenienz vor Aktivierung; Anzeige/Cache/Archivierung getrennt.
- Kein Player beim Start, bei deaktivierter Ebene oder bloßer Markerauswahl; nach Schließen kein laufender Player. Keine zusätzlichen Bild-/Feedabrufe ohne Freigabe.
- Karteninteraktion, Markerentflechtung und bestehende Ansichtspersistenz gegenüber aktueller Baseline messen; konkrete Grenzwerte auf Windows bestimmen.
- RSS/Atom-Parsing mit synthetischen Testfeeds: Duplikate, ungültige Daten, Zeitstempel, Quellenausfall, Backoff, Cache-/Löschregeln, Abbruch und Sperrregression.
- Quellen-/Fall-/Dossierverknüpfungen über GUI und Terminal konsistent; Offlinebetrieb, Neustart und Mehrfenstervertrag; keine neue ungeschützte Datenkopie.
- file:// und regulärer Windows-Starter prüfen; technische Fallbacks dokumentieren. Keine externe Live-Verfügbarkeit als Voraussetzung für reproduzierbare CI.
- Eine Quelle mit ausschließlich externer Wiedergabe ist ein gültiger Testfall. Kein Umgehen von CORS, Framing-Verboten oder Nutzungsbedingungen.

## 10. Offene Entscheidungen vor Umsetzung

1. Welche konkreten Quellen werden nach Prüfung im Pilot tatsächlich freigegeben?
2. Platzierung und Ausgestaltung des Quellenmanagers im bestehenden Profil; genaue Playerposition im Inspektor nach UI-Probe.
3. Minimaler Quellenvertrag, Persistenz und Zugriffsschutz nach Ergebnis von K5; keine vorzeitige neue Profilversion.
4. Einbettungs- und Abrufmachbarkeit ohne neue Brücke; falls notwendig separater Sicherheitsentwurf für eng begrenzte Adapter.
5. Zulässige Cache-/Archivierungspolitik pro Anbieter, tatsächliche Intervalle, Quellenlimit und Ressourcenbudget.
6. Zeitpunkt der Watchlist-Umsetzung und Beziehung zu gespeicherten Ansichten.
7. Benennung und genaue Shell-Semantik von feeds, /feeds und später shadow-feed.

## 11. Übergabe

Dieser Nachtrag konkretisiert die Phase-2-Quellenarchitektur mit einem regionalen Kandidatenbestand und visuellen Referenzen. Die Hauptroadmap behält ihre Reihenfolge. Keine Implementierung vor Abschluss, Abnahme und Merge von K5; anschließend gezielte K6-Freigabe. Keine Produktionsdateien, Tests, Workflows oder Profildaten im Rahmen dieses Nachtrags ändern.

Die Chat-Prototypen werden hier als Mermaid und textuelle Wireframes dokumentiert; Originalscreenshots können später ergänzt werden. Alle vorgeschlagenen Anzeigen und Befehle sind Konzept, kein aktueller Produktstand.
