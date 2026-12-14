# Visuelle Quellenkonsole – verbindlicher Entwicklungsauftrag nach Windows 24

**Beschluss Master Wayne, 14.12.2026 · PR #157.** Windows 24 auf f6fd79e (CI 49288512544, 231/231) bestätigt die reale Eifel-Aufzeichnung (Screenshot mit Wiedergabe bzw. pausiert bei 0:16/1:50), stabile Wiedergabe und sauberes Schließen beim Modulwechsel. Screenshots zeigen die Bedienoberfläche; keine gesonderte Abnahme sämtlicher Ressourcen-/Autoplay-Grenzfälle. Die folgenden Entscheidungen sind die Fortsetzung des Videovertrags, nicht eine neue Freigabe beliebiger Quellen.

## 1. Zentraler Einstieg und operative Darstellung
Der Reiter „Video“ bleibt dauerhaft als Karten-Werkzeug zugänglich, das Dock selbst bleibt standardmäßig geschlossen. Es ist eine kompakte Quellenkonsole: vollständige Liste qualifizierter Quellen, Kategorie, interne Kennung, Medienart, Aufnahmedatum (falls vorhanden), tatsächlicher lokaler Playerzustand, Auswahl und ein gemeinsamer Player. Kein dauerhaft geöffneter zweiter Player und keine permanenten großen Textflächen. Breitenumschaltung bleibt ohne Neuverbindung. Bei wachsendem Bestand Kategorien, Filter und Suche ergänzen, nicht vorzeitig leere komplexe Menüs entwickeln.

Interne Anzeigenamen dürfen atmosphärisch sein. Quelle/Betreiber, Lizenz, Datum, reale Medienart und etwaige Simulation bleiben nachvollziehbar. Anbieterbedingungen und Datenschutz kurz und vor Abruf zugänglich, Details in Quellenhinweise und Dokumentation; notwendige Lizenzattribution bleibt kompakt beim Medium. Native Anbieterhinweise/Branding/Bedienelemente bleiben unverändert. Kein falscher LIVE-/LOS-Status, keine Behauptung eigener Satelliten oder exklusiver Verbindungen. „PLAYER OFFEN“ bedeutet nur geöffneter Player, keine Echtzeitbestätigung. Bei synthetischen Szenen klar erkennbare Simulationskennzeichnung, auch im Kartenkontext.

## 2. Kategorien und Verortung
| Kategorie | Zweck | Kartenbezug |
| --- | --- | --- |
| ORBITAL | Externe orbitale Erdbeobachtung, ISS | Global im Dock; kein erfundener statischer Standort, keine aus dem Video abgeleitete Orbitposition. |
| TERRA | Natur-/Wetter-/Landschaftsmedien, aufgezeichnet oder live nach Qualifizierung | Optional belegter regionaler Bezug; historische Aufnahme bleibt Aufnahme, regionaler Marker bezeichnet Aufnahmegebiet und keinen aktiven Kamerastandort. |
| CAM | Fiktive Kameraszenarien, selbst erstellte oder entsprechend lizenzierte synthetische Clips | Eigene Symbole im ausdrücklich fiktiven Szenariokontext, nicht als reale Überwachungskamera oder aktueller Feed ausgegeben. Kein Anschluss an fremde Überwachungskameras, kein Register ihrer Positionen oder Zuordnung zu realen Personen/operativen Zielpunkten. |

Medienart und Kategorie sind unabhängige Felder. CAM-Demo kann zunächst ein eigener lokaler synthetischer Clip sein; keine realen personenbezogenen Videofeeds oder -analysen. Keine beliebigen eingegebenen Stream-URLs. Externe Natur-/Wetter-/Panoramamedien nur einzeln hinsichtlich Quelle, Nutzungsrechten, Inhalt und tatsächlicher Wiedergabe qualifizieren. Keine Aufzeichnung laufender Drittanbieterstreams.

## 3. Karte → Quellenkonsole
Später eigenständige deaktivierbare visuelle Quellenebene, getrennt von privaten Pins/Zonen und ihren Daten. Symbole für qualifizierte Naturaufnahmen bzw. klar fiktive Szenarien; keine statische ISS-Markierung. Auswahl eines Symbols fokussiert die passende Quelle im Dock, bei mehreren Quellen kompakte Auswahl. Kein Netzabruf durch bloßes Anzeigen der Ebene, Hover, Zoom oder Kartenbewegung. Externe Wiedergabe nur durch ausdrückliche Quellaktion unter bestehender Onlinefreigabe, bei einem Symbol kann eine eindeutig als Öffnen bezeichnete Aktion diese sein. Lokale Simulation ohne externe Verbindung. Ein aktiver Player; Wechsel, Schließen, Modulwechsel, Render, Widerruf bauen Ressourcen zuverlässig ab. Keine Karten-/Profil-/Dossierdaten an Anbieter. Keine Verknüpfung realer Überwachungsvideos mit privaten operativen Pins. Kartenebene erst nach separatem Vertrag und Regression entwickeln.

## 4. Reihenfolge
1. V1d-a: sichtbare Hinweise auf das notwendige Minimum reduzieren, Quelleninspektor beibehalten, bestätigten Archivstatus aktualisieren.
2. V1d-a: Aufzeichnung aus explizitem Klick synchron via play() starten; keine zusätzliche Play-Aktion im Normalfall. Fehler-/Browserblockade zeigt manuellen Retry, normale Wiedergabe über native Controls. Kein Autoplay beim Docköffnen, keine Änderung am Liveplayer oder Diagnosetest.
3. V1d-a: feste ORBITAL/TERRA/CAM-Kategorien und Quellenmetadaten vorbereiten; leeres CAM ehrlich anzeigen, keine erfundenen verfügbaren Quellen.
4. V1d-b: eigener Kartenebenenvertrag und erster belegter TERRA-Regionalmarker (kein realer Kamerapin), isolierte GUI-/Lifecycle-Prüfungen.
5. V1d-c: erster eindeutig synthetischer CAM-Szenariofeed in fiktiver Umgebung; spätere visuelle Detektionssimulation ausschließlich synthetische Szenen und vorgegebene Attribute. Kein Zugriff auf reale Kameras oder Personenanalyse.
6. Windows-Abnahme bei substantiellem Meilenstein, anschließend unabhängiges Review und ausdrückliche Mergefreigabe. Weitere regionale Medien opportunistisch, ohne die restliche Intelligence-Roadmap zu blockieren.

Die Schritte 1–3 werden, soweit sicher, in einem CI-Lauf gebündelt. Die Kartenintegration und der erste synthetische Feed folgen separat. Keine Mergefreigabe aus diesem Beschluss ableiten.

## V1d-b: erster Kartenebenenvertrag (14.12.2026)
TERRA-01: regionaler, gerundeter Gebietspunkt (50,56 N / 6,42 E), abgeleitet aus der Commons-Kategorie Dreiborner Hochfläche (https://commons.wikimedia.org/wiki/Category:Dreiborner_Hochfl%C3%A4che), Aufnahmebezug aus https://commons.wikimedia.org/wiki/File:DreibornerHochfl%C3%A4cheSchafherde.webm. Kein exakter Aufnahmestandort. Separate freiwillig aktivierbare Ebene in Rechercheebenen; standardmäßig aus und bei Modul-/Vollrenderwechsel zurückgesetzt. Ein lokaler DOM-Marker, keine neue GeoJSON-/Profil-/Privatobjektquelle; bleibt bei Stilwechsel erhalten und wird bei aktiven Platzierungs-/Messwerkzeugen ausgeblendet. Symbol öffnet das Dock und fokussiert die Archivaktion, startet selbst noch keinen externen Abruf. Dock-Schließen verändert die Ebenenwahl nicht. Keine ORBITAL- oder CAM-Marker. Keine zusätzlichen Providerdaten, Verknüpfungen zu privaten Pins oder dauerhaft gespeicherten Einstellungen. Browserregression prüft Aktivierung, Symbol, Fokus, unveränderte Objektauswahl, ausbleibende Medienabrufe, unabhängiges Dock-Schließen und Abbau beim Modulwechsel. Echte Windows-GUI-Abnahme noch offen.
