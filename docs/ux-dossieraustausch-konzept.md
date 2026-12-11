# UX – operative Oberfläche und Einzeldossieraustausch

**Stand:** UX0, 10.12.2026. Entwurf für Umsetzung und unabhängige Gegenprüfung, keine Änderung der Produktsemantik in diesem Commit. Basis B1-Merge #148, `6526b9b4cc7279bbbc82e13add5826685855159c`. Bindend ist die [UX-Entscheidung vom 10.12.2026](terminal-entwicklungsplan-2026-11.md#verbindliche-ux-entscheidung-vom-10122026). Die hier konkretisierten Format- und Umfangsentscheidungen sind Arbeitsvorschläge, nicht zusätzliche Eigentümerfreigaben. B1-Post-Merge-Gate [48633218801](https://github.com/hinokop/ShadowTerminal/actions/runs/48633218801) vollständig grün, alle vier Pflichtjobs bestätigt. Produktänderungen nach Präzisierung des Formats.

## 1. Zielbild

Die Dossieransicht bleibt eine Arbeitsoberfläche. Unter dem ausgewählten Dossier stehen die zwei tatsächlich gewünschten Funktionen:

- **Profil laden:** eine einzelne dokumentierte Austauschdatei auswählen (Vorschlag: JSON ohne Anhänge, ZIP mit JSON und lokalen Dateien); vollständig lokal prüfen, Vorschau, ausdrückliche Übernahme eines einzelnen Dossiers. KI kann ein strukturiertes Dossier nach dem dokumentierten Vertrag erzeugen, ohne Zugriff auf den Nutzerbestand. Keine neue KI-Integration.
- **Profil sichern:** ausgewähltes, zugängliches Dossier einschließlich eigener Felder, Notizen, Fotos, Galerie, zugehöriger Belege und fachlich definierter Referenzen exportieren. Keine stillen Auslassungen.
- Technische Bestandsverwaltung nur über bewusst aufgerufene Wartung (Vorschlag: ein zurückhaltender Einstieg im Modul Profil, separater Dialog). Keine permanenten Größen-/Quoten-/Versionshinweise oder destruktiven Schaltflächen in der Dossieransicht. Kontextuelle Fehler, Schutzgrenzen und notwendige Bestätigungen bleiben.
- Vollprofil-JSON und Sicherung des geschlossenen Profilordners bleiben unterschiedliche Vorgänge. Umbenennung der alten JSON-Aktionen im Wartungsdialog zu „Gesamtes Profil exportieren/importieren“ mit tatsächlichem Umfang. Nicht als Vollsicherung bezeichnen. Legacy-Dateien bleiben lesbar, niemals als Einzeldossierdatei behandeln.

## 2. Inventar auf integriertem B1

| Fundstelle | Ist | Konsequenz |
|---|---|---|
| index.html L6227–6244, profilPanel | Profilgröße, Zählungen, technische Hinweise, Export, Sicherungen, V5-Bereinigung, Migration, Dateiauswahl, Leeren | Panel trennen; bestehende IDs und Schutzdialoge für Wartung soweit sinnvoll erhalten. |
| index.html L6246–6285, profilExportieren/importieren, renderDossier | Profilweite v1/v2- bzw. v3-Adapter, Panel unabhängig vom ausgewählten Dossier | Neuer Dossieradapter und eigene Dateiformat-Erkennung; alte Handler nicht mit neuer Bedeutung überschreiben. |
| index.html L5387–5455, dossierAnsicht | Manuelle Sperre, Stammdaten, Kurzlage, Status, Galerie und Notizen | Export nur explizit ausgewähltes entsperrtes Dossier; Sperre auch nach asynchronem Lesen erneut prüfen. Import nicht an Auswahl des aktuellen Dossiers koppeln. |
| index.html L3192ff., profilImportKern | profilweite Remaps, globale Metadatenzusammenführung, Standardänderungen und identitätsabhängige Zuordnung | Nicht blind als Einzeldossierimport verwenden; neue isolierte Projektion auf Kopien mit reservierten IDs, keine Änderungen globaler Felder. |
| index.html L3536–3613, profilExportLiveV3/datenwechselAusfuehrenV3 | bestätigtes Rohpaar, Lease, Auth-/Outbox-/UI-Epoche, Transaktionsadapter und Publikation | Wiederverwenden und gezielt um eng begrenzte Austauschoperation erweitern; niemals parallelen ungesicherten Schreibpfad schaffen. |
| profil-bild-codec.js / profil-bild-idb.js / profil-bild-export.js | JPEG-Bindungen, v3-Nutzlast/Hash, isolierter Exportplan | Nur referenzierte Bilder lesen, verifizierte bytes statt interner IDB-Schlüssel transportieren. |
| profil-bild-import.js / profil-bild-schreiben.js / profil-zustand-validierung.js | Transaktions- und Validierungsgrenzen für v3 | Neuer Plan muss dieselben Freigaben, Vor-/Nachprüfung, Recovery und Staging verwenden. |
| recherche-modul.js L503–618 / L794ff. | Fallpaket, Dateimanifest, selektive Lesefreigabe, Importplan, RIDB | Bausteine für Belegbytes, Hash und Referenzremap prüfen; Fallpaket ist kein Dossierpaket. |
| docs/datenvertrag.md | stabile IDs, Herkunft, keine stillen Verluste, Hashschutz | Neuer Vertrag ergänzt, ersetzt bestehende Formate nicht. |

## 3. Vorgeschlagener portabler Vertrag

Ein gemeinsames JSON-Inhaltsformat (für nacktes JSON und ZIP-Container) mit eindeutigem Kennzeichen `shadow-terminal-dossierpaket`, `v: 1`. Ein Wurzelobjekt, kein Array von Dossiers. Schematische Struktur, **noch kein freigegebenes Importbeispiel**:

~~~json
{
  "format": "shadow-terminal-dossierpaket",
  "v": 1,
  "dossier": {
    "typ": "Person",
    "name": "Beispielname",
    "land": "DE",
    "aliase": [],
    "beschreibung": "",
    "eckdaten": [],
    "kurzlage": "",
    "notizen": []
  },
  "beziehungen": [],
  "sichtungen": [],
  "kartenobjekte": [],
  "belege": [],
  "bilder": [],
  "dateien": []
}
~~~

Das endgültige Schema wird gegen produktive Felder (inkl. Standarddossier-Abweichungen, Status/Registriernummer/Erkenntnislage, Galerie-Metadaten, Sichtungspaare und Herkunft) präzisiert. Fehlende Angaben bleiben fehlend, keine ausgedachten Zeitpunkte, Quellen oder Bewertungen. KI-erzeugte Dateien dürfen ohne Bilder/Belege auskommen; keine Pflicht, einen erfundenen Hash oder einen lokalen Schlüssel anzugeben. Bei gelieferten Binärdaten SHA-256 und Größe aus den tatsächlichen Bytes prüfen; kanonische Paketidentität lokal errechnen. Native Exporte enthalten ein manifestiertes Inhalts-/Dateiinventar mit Hashes. Hashes sind Integritätsmerkmale, keine digitale Signatur oder Herkunftsverifikation. Keine URL-Abrufe aus Importdaten; URLs als Textdaten behandeln.

**ID-Regel (Vorschlag):** Paketlokale Referenzen statt verbindlicher lokaler P-/O-/L-Nummern. Beim Import neue lokale IDs aus dem vorhandenen Reservevertrag; keine Überschreibung, kein automatisches Zusammenführen nach Name, keine automatische Zuordnung an Standarddossier. Identische Pakete als identisch erkennen, Wiederholung erzeugt keine neue Kopie; geänderte Fassung als ausdrücklich bestätigte neue Kopie mit Herkunft, keine implizite Aktualisierung des Originals. Eine Herkunfts-/Paketidentität muss transaktional mit der Übernahme persistieren; konkrete Ablagestelle erst nach Schemaverträglichkeitsprüfung, keine neue Nebenbank ohne atomaren Vertrag.

## 4. Referenzumfang und Grenzen

Einzeldossier ist keine transitive Kopie des gesamten Recherchebestands. Exportprojektion muss festlegen, welche Objekte **dem ausgewählten Dossier zugehören** und welche lediglich referenziert werden. Vorschlag:

| Kategorie | Vorgeschlagener Umfang |
|---|---|
| Stammdaten, Kurzlage, Status, Notizen, eigene Bilder/Galerie | vollständig, mit ursprünglichen Zeiten und Provenienz; keine fremden Dossierfelder |
| Positionen, Sichtungen und gekoppelte Pins | vollständige bestätigte Paarung; gültige lokale Geometrie, keine verwaisten Kanten |
| Beziehungen zu anderen Dossiers | minimale explizite Referenzen, keine fremden Vollprofile; gesperrte Ziele nicht offenlegen |
| Fall-/Quellen-/Belegbezüge | nur ausgewähltem Dossier zugeordnete Daten; gemeinsame Fälle und Belege ausdrücklich in Vorschau ausweisen; keine fremden Aussagen/Notizen; Umfang und Importzuordnung vor Implementierung konkret entscheiden |
| Historische Protokolle/Altbestand, globale Identität, VFS, Zugangsdaten, Wartungsdaten | nicht enthalten; eigener Sicherungsvertrag |

Bei einer nicht auflösbaren oder nicht zugänglichen **erforderlichen** Referenz, abweichenden Bytes oder nicht verlustfrei darstellbarem Objekt: nicht still entfernen und kein „vollständig“-Export. Abbruch mit nachvollziehbarer Erklärung bzw. künftig ausdrücklich gewählte, getrennt gekennzeichnete Teilkopie erst nach eigener Entscheidung. Keine Erweiterung des Sperrzugriffs. Vorschau benennt Referenzumfang, Dateien, Konflikte, fehlende Angaben und die Grenzen gegenüber Vollprofil/Vollsicherung. Import niemals ungeprüfte fremde IDB-Schlüssel auflösen.

## 5. Sicherheits- und Transaktionsarchitektur

- Strikte Formatkennung, Typ-/Feld-/Längen-/Größen- und Mengenlimits; unbekannte Versionen ablehnen. Vorschlag: bestehende 64-MiB-Austauschgrenze als äußeres Budget, konkrete Bild-/Datei-/Objektgrenzen aus aktuellen Verträgen übernehmen und vor Dekodierung prüfen. Keine HTML-Ausführung, Skripte oder automatische Netzwerkaktionen; keine Prototyp-Schlüssel, keine Pfadangaben als Schreibziele.
- Lesen/Planung nur auf bestätigtem Bestand und mit gültiger Sitzung. Vorschau vor Mutation, endgültige Freigabe nach erneutem Stand-/Lease-/Zugangsvergleich. Abbruch, Auswahlwechsel, Sperre, Abmeldung und konkurrierende Schreibvorgänge widerrufen einen veralteten Plan.
- V3: vorhandenen Write-/Journal-/Recovery- und Publikationsvertrag nutzen; Anhänge und Bilder prüfen, stagen und erst mit bestätigter Referenzbindung sichtbar machen. Kein unabhängiger kompensierender Rückschreibpfad, unbestätigter Ausgang führt wie bisher zu Schutzmeldung.
- V1/V2: vorhandene Altimporte und Wartung bleiben erreichbar. Für das neue Format muss die tatsächliche, bytegetreue und atomare Aufnahme pro Profilformat nachgewiesen sein; wenn ein Altformat Bilder/Dateien nicht zuverlässig aufnehmen kann, klare Ablehnung mit bewusstem, bestehendem Migrationsangebot. Keine automatische Migration. Keine stillen Funktionsverluste für bereits nutzbare Altbestände.
- Vollprofil- und Fallpaket-Semantik bleibt unverändert. V5-physische Löschung nur nach existierender exakter externer Sicherung/Bestätigung. Keine Änderung der Karte oder neuer Quellenintegration.

## 6. Entwicklungsfolge und Gate

| Schritt | Inhalt | Fertig wenn |
|---|---|---|
| UX0 | Vertrag, Inventar, offene Umfangsfragen | Review/Entscheidung der noch offenen Vertragsdetails; aktueller B1-Integrationsstand bestätigt |
| UX1 | Format, kanonische Prüfung, Exportprojektion/Importplanung auf isolierten Kopien | positive/negative Fixtures, exakte Referenzen, ID-Reserve und deterministische Deduplizierung |
| UX2 | transaktionale Live-Adapter, Bilder/Belege, Vorschau und Bestätigung | tatsächlicher Rundlauf, Bytegleichheit, gesperrte/abgebrochene/fehlerhafte Vorgänge ohne unzulässige Änderung |
| UX3 | zwei operative Dossieraktionen, getrennte Wartung, kontextuelle Hinweise | alte Pfade weiterhin erreichbar; keine falsche Beschriftung, keine permanenten technischen Panels, zugängliche Bedienung |
| UX4 | Gesamtreview, CI, Windows-Abnahme | 201 vorhandene Regressionen plus neue gezielte Fälle, alle Pflichtjobs, Testpaket 17, ausdrückliche Mergefreigabe |

UX1–UX3 soweit sicher gemeinsam veröffentlichen; keine CI für bloße Zwischenschritte. Keine Produktänderung vor bestätigtem B1-Post-Merge-Gate. UX0 wird auf eigenem Branch als Vertrag vorbereitet; PR erst mit geprüftem ersten Implementierungspaket öffnen, damit der Workflow nicht nur für Dokumentation einen Lauf startet.

### Mindesttests

Frisches KI-JSON ohne Anhänge; native vollständige Rundreise (Person/Organisation/Ort, Bilder/Galerie/Notizen/Belege, Sichtung/Pin-Paarung); Export eines Standarddossiers in eigene Kopie; gleichnamige lokale Dossiers; wiederholter Import und geänderte Kopie; unbekannte Version, manipulierte Hashes, referenzfremde Objekte, übergroße Daten, fehlende/gesperrte Referenzen; Widerruf während Lesen/Vorschau/Commit; Speicherfehler, Journalwiederanlauf, ID-Reserve, exakte alte Rohdaten bei Ablehnung; bisherige Profil-/Fallpaket-/Wartungsfunktionen; tatsächlicher Download statt bloßer Meldung. Keine echten Nutzerdaten in Fixtures.

## 7. Nach UX

K6 Kartenorganisation und Quellenarchitektur → Public Video Intelligence (Berlin, NRW, Hamburg als erste Regionen) → T6–T9 Terminal → RSS/Dokumente → eigenständiges Analysemodul → T10 Remote Intelligence Network → optionale Spezialfunktionen. Roadmap #145 bleibt als eigener Dokumentationsentwurf erhalten. Übersicht, geringe visuelle Last, flüssige Bedienung und explizite Onlinefreigaben bleiben bindend. Kein Vorziehen von K6.

## 8. Konkretisierung zur Bedienung und Kartenübernahme (10.12.2026)

Anlass: Master Wayne möchte ein KI-generiertes oder manuell bearbeitetes Dossier selbst aus einer Inhaltsdatei und lokalen Bildern zusammenstellen und mit einem einzigen Upload übernehmen. Zum Teststand wünscht er eine kurze Anleitung und eine echte Beispieldatei. Die Vorschau und der vorsichtige Kartenvertrag wurden von Master Wayne ausdrücklich befürwortet. Noch keine produktive Importfunktion.

### 8.1 Container und Autorenworkflow

- Dasselbe versionierte `dossier.json` trägt den Inhalt. Ohne Binärdaten direkt als JSON importierbar. Mit Bildern/Belegen ein normales ZIP (keine proprietäre Endung), z. B.:

~~~text
beispieldossier.zip
├── dossier.json
├── bilder/
│   ├── profil.jpg
│   └── aufnahme-01.jpg
└── belege/
    └── quelle.pdf
~~~

- JSON referenziert die Dateinamen relativ zur Paketwurzel und weist Hauptbild/Galerie bzw. Belegdatei explizit zu; keine manuell zu erzeugenden Base64-Blöcke oder Hashes. Ein nativer Export soll ebenfalls in dieser menschenlesbaren Struktur vorliegen, plus automatisch erzeugtem Integritätsmanifest. Beim manuellen Paket ohne Manifest berechnet die Anwendung Prüfsummen selbst, ohne eine externe Herkunftsprüfung vorzutäuschen; ein vorhandenes Manifest muss vollständig verifiziert werden. Keine erfundenen Quellen/Prüfsummen.
- Windows: Inhalt des Ordners auswählen und als ZIP komprimieren; `dossier.json` an der ZIP-Wurzel. Ein optionaler äußerer Ordner darf nur dann akzeptiert werden, wenn der Parser eine einzige eindeutig definierte Paketwurzel sicher normalisieren kann; keine rekursive Suche nach beliebigen JSON-Dateien. Normale ZIP-Kompression, keine verschlüsselten, verschachtelten, segmentierten oder ausführbaren Archive. Strikte relative Dateipfade, keine Traversal-/Symlink-Einträge, doppelte/kollidierende Pfade, unbekannte/fehlende Referenzen oder ZIP-Bomben; Größe/Mengen/entpacktes Budget vor bzw. während Dekompression prüfen. Nur im Browser lokal lesen, keine Extraktion auf die Festplatte, keine Netzwerkverbindung. Im Repository bisher kein ZIP-Codec gefunden; Wahl einer lokal vendorten, geprüften Bibliothek und Lizenz noch offen. Keine selbst erfundene unvollständige ZIP-Implementierung, kein CDN. Bestehende Bildformat-/Größengrenzen beachten; Originaldateien als Belege nicht still konvertieren. Für den Bildpfad zunächst JPEG; weitere unterstützte Formate und ggf. dokumentierte Umwandlung vor Freigabe prüfen.
- Testpaket UX4/17 enthält eine importierbare Beispiel-ZIP mit synthetischen Testbildern und dokumentierten Referenzen, eine reine JSON-Datei als KI-Vorlage sowie kurze Windows-Anleitung, vollständiges Feldschema und Beispiel für Koordinaten. Mit dem tatsächlichen Implementierungsstand durch einen Rundlauf geprüft; vorläufiges Schema aus §3 ist kein funktionsfähiges Beispiel.

### 8.2 Kartenposition und Pin-Vertrag

Fundstellen: index.html L5067ff. (Kartenposition), L5160ff. (Auf Karte zeigen), L5187ff. (Sichtung/Entwurf), karte-modul.js L154ff. (karteKoord) und L224ff. (Dossiermarker). Die Anwendung unterscheidet bereits die Dossierposition von eigenständigen PIN-Objekten und bestätigten Sichtungen. Vorschlag:

| Eingabe | Übernahme nach ausdrücklicher Paketvorschau |
|---|---|
| Numerische Dossierkoordinaten, z. B. Breite 52.52, Länge 13.405 | Dossierposition setzen, bestehender Dossiermarker erscheint auf Karte; **kein** zusätzlicher redundanter PIN-Datensatz. |
| Export eines vorhandenen verbundenen PIN | Eigenständigen PIN mit vorhandenen Koordinaten, Metadaten und Zuordnung rekonstruieren, neue lokale ID aus Reserve. Nicht als neue Sichtung umdeuten. |
| Mehrere explizit angegebene PINs | Genau diese übernehmen, nicht durch automatische Marker vervielfachen. |
| Gekoppelte bestätigte Sichtung + PIN | Paar und Herkunft erhalten, IDs gemeinsam remappen. Keine Sichtung aus bloßer Position erfinden. |
| Nur Ortsname/Adresse, keine Koordinaten | Text erhalten, keinen Marker erzeugen, kein automatisches Geocoding oder Netzwerkabruf. |

- Die Koordinatenreihenfolge ist explizit Breite/Länge (WGS84); numerisch und innerhalb der bestehenden Karten-/Geometriegrenzen. Herkunft/Genauigkeit bei vorliegenden Angaben bewahren, fehlende nicht erfinden. Keine verdeckte Korrektur oder Vertauschung. Vorschau zeigt geplante Dossierposition, Anzahl der eigenständigen Pins, ggf. Sichtungen/Geometrien und Konflikte; standardmäßig Übernahme explizit enthaltener Kartendaten zusammen mit dem Dossier. Kein zusätzlicher Bestätigungsdialog je Pin, kein erzwungener Kartensprung. Ein bewusst abgewählter Kartenumfang muss bei gekoppelten Objekten referenzkonsistent sein und darf nicht als vollständiger Rundlauf gelten; für v1 optional erst nach Vertragsentscheidung umsetzen.
- Deduplizierung anhand verifizierter Paketidentität statt räumlicher Nähe oder Namensgleichheit. Gleiche Koordinaten können fachlich unterschiedliche Beobachtungen sein. Wiederholter Import desselben Pakets darf weder Dossier noch Marker/Pin verdoppeln. Bestehende IDs und Geometrievertrag erhalten, keine Änderung von K6 oder der Rendererlogik. Export/Import nur zugänglicher zugehöriger Objekte, Sperrvererbung bleibt.

Abnahmeszenarien zusätzlich: JSON mit/ohne Position; ZIP mit Hauptbild und Galerie; native ZIP-Rundreise mit Dossiermarker, eigenständigem Pin und ggf. gekoppelter Sichtung; Wiederholung ohne Duplikate; Koordinatengrenzen/Vertauschung nicht still korrigieren; fehlende Dateireferenz, korrupte/überdimensionierte ZIP und abgelehnter Pfad ändern keinerlei Nutzerdaten. Diese Konkretisierung ist kein produktiver Code und löst keine separate CI aus.

## 9. UX1a – isolierter Kartenvertrag und Referenzplanung

Entscheidung: zuerst die Karte als abgetrennten, streng validierten Teil eines Einzeldossierpakets absichern. Keine neue Rendererlogik, kein Aufruf von dispatch, kein Zugriff auf STATE, PROFIL, Speicher, Brücke oder Netzwerk. Keine Freigabe zur Übernahme. Das vorhandene Pin-/Sichtungsmodell aus index.html und karte-modul.js ist maßgeblich; insbesondere pinSichtung/sichtungPin und PROFIL_ZUSTAND_VALIDIERUNG.querbezuege.

`dossier-paket-karte.js` arbeitet auf einem reinen Kartenteilausschnitt (Adapter extrahiert später dossier.position sowie kartenobjekte und sichtungen aus dem vollständigen Paket). Fehlende Position/Liste bedeutet keine entsprechenden Objekte. Position ist ein Objekt {breite, laenge}, numerisch, ±85/±180 gemäß den bestehenden Punktaktionen, unverändert in [lat,lon] abgebildet. Keine automatische Normalisierung, kein Geocoding. Position erzeugt genau den bestehenden Dossiermarker, keinen eigenen PIN-Datensatz; Ebenen/Sperren gelten weiterhin. Maximal 1000 Pins und 1000 Sichtungen je Paket als konservativer vorläufiger Grenzwert. ZIP-/Gesamtlimits separat.

Pin: paketlokale id, art=pin, name, position; optional notiz, zwecke, umgebung (bestehende Feldnamen/Werte/Limits), t, stand, sichtung. Sichtung: paketlokale id, t, ort, text; optional guete, quelle, pin. Quelle bleibt bei Fehlen im Teilplan offen; Guete standardmäßig unbewertet. Zeitformat UTC ISO mit Sekunden, optional Millisekunden. Keine erfundene Sichtungszeit. Nur bei fehlender Pin-Anlagezeit wird die explizite spätere Importzeit verwendet. Unbekannte Felder, Zonenbezüge, fremde Dossier-/Fall-IDs, widersprüchliche, einseitige oder doppelte Pin-/Sichtungsverweise werden in diesem Teilschritt abgelehnt, niemals abgeschnitten. Eine bestehende gekoppelte Sichtung darf einen abweichenden Ortsrohtext haben; er bleibt unverändert, ebenso die Pinposition. Sichtungstext/Pinposition werden nicht zur wechselseitigen Identifikation verwendet. Weitere benötigte native Felder/Geometrien erst mit eigenem Verlustfreiheitsvertrag ergänzen, nicht als bereits vollständig exportfähig deklarieren.

`pruefen(teil)` liefert eine rein lokale Vorschau mit Dossierposition, expliziten Pins, Sichtungen und Paaranzahl. `abbilden(teil,auftrag)` validiert erneut und akzeptiert ausschließlich vollständige eindeutige paketlokal→lokal-Abbildungen einschließlich Sichtungs-UIDs. Diese werden im späteren Gesamtplan aus bestehenden Dossier-/Pin-/Sichtungs-Reserveverträgen erzeugt, gegen den bestätigten lokalen Bestand inklusive verwaister Altbezüge geprüft und erst transaktional veröffentlicht. Der Teilplan allein ist **keine** ID-Reservierung, Berechtigung, Deduplizierung oder gültiger Gesamtzustand. Expliziter Auftrag enthält neue Dossier-ID, Pin-/Sichtungs-ID-Abbildung, Sichtungs-UIDs, Importzeit. Jeder Pin referenziert ausschließlich das neue Dossier; beide Seiten des Paars erhalten die passende neue ID. Kein existierendes Objekt wird geändert. Eingaben/Ergebnisse sind entkoppelt. Vollständige Paketvorschau wird erst nach ZIP-/Datei-/Dossier-/Graphprüfung und bestätigter ID-Planung angezeigt; Änderung des Ausgangsstands macht sie ungültig. Nach Bestätigung gemeinsamer Commit, kein einzelnes Speichern von Pin und Sichtung.

Gezielte Pflichtprobe tests/geospatial-ux-dossier-karte.js: positive Position/kein Pin, mehrere Pins, gekoppelte und freie Sichtung, exakte Metadaten/Koordinaten, Remap und echte bestehende Querbezugsvalidierung, negative Graphen, Grenzwerte, unbekannte Felder, ungültige Zuordnungen und Nichtmutation. Dieselbe Probe mit dem tatsächlich geschriebenen Modul und dem vorhandenen Querbezugsvalidator in isolierter JS-Laufzeit ausgeführt: UX1a: 141 assertions passed (detached map slice, reciprocal remap, reference validator, fail-closed). Node-/Browser-Gesamtgate noch nicht gestartet. Keine produktive Einbindung; nächster Schritt Container-/Dossier-/Dateivertrag und sichere Gesamtplanung, danach Live-Adapter und UI. Keine Beispieldatei als importierbar ausgeben, bevor ein echter Rundlauf bestanden ist.

## 10. UX1b – JSON- und Dateiinventarvertrag (isoliert)

`dossier-paket-struktur.js`: getrennte, lokale Prüfung der Metadaten und des **bereits erfassten** Dateiinventars. Noch kein ZIP-Reader, keine Dekompression, keine Byte-/Hashprüfung und kein produktiver Import. Rückgabestatus bewusst nur `struktur-geprueft` bzw. `manifest-struktur-geprueft`. Kein Speicherzugriff, keine ID-Vergabe. Die spätere Vorschau darf erst nach vollständiger Byte-, Graph- und Zielbestandsprüfung angezeigt werden.

- JSON: UTF-8-Budget 1 MiB, max. 32 Verschachtelungsebenen/100000 Werte; doppelte decodierte Schlüssel, gefährliche Schlüssel, nicht-endliche Zahlen und ungültige Unicode-Surrogate ablehnen. Formatkennung/v1, Dossiername/Typ/Land (Land aus aktuell übergebener SCENARIO-Liste), Aliase, Beschreibung, Eckdaten, Kurzlage, Erkenntnis, Notizen mit optionalen echten UTC-Zeiten; keine automatische Kürzung, keine erfundenen Zeitpunkte. Kartenteil delegiert unverändert an UX1a. Weitere native Felder müssen separat ergänzt werden, bevor vollständiger Export zulässig ist.
- Dateibindungen: `bilder:[{art:"hauptbild",datei:"bilder/profil.jpg"},{art:"galerie",datei:"bilder/aufnahme-01.jpg",text:"...",t:"..."}]`; max. 1 Hauptbild + 60 Galerieeinträge, dieselbe Datei darf explizit mehrfach gebunden sein. Dateipfade strikt auf ASCII-Untermenge beschränkt, Windows-Gerätenamen, Traversal, kollidierende Groß-/Kleinschreibung und unreferenzierte Dateien abgelehnt. JSON ohne ZIP darf keine Dateibindungen enthalten. Strukturvorschlag nutzt JPEG, bis 337482 Bytes (bestehende data-URL-Grenze <450000 Zeichen; tatsächlicher JPEG-Decoder und exakte Kodierung sind eigene Stufe), max. 64 MiB entpacktes Budget. Inventar erwartet echte entpackte Größen, nicht blind ZIP-Headern vertrauen. Konservative Begrenzungen sind Arbeitsentscheidungen und werden im finalen Feldschema dokumentiert.
- Optionales `manifest.json`: `{format:"shadow-terminal-dossiermanifest",v:1,dateien:[{pfad:"dossier.json",groesse:...,sha256:"..."}]}`, exakte Menge aller Dateien außer dem Manifest selbst, exakte Größen, formgültige SHA-256-Werte. Der spätere Byte-Adapter muss jeden Digest aus realen Bytes nachrechnen, bevor er eine Integrität bestätigt. Bei manuellem Paket ohne Manifest werden Prüfsummen selbst berechnet. Kein Manifest ersetzt die semantische Prüfung.
- Beziehungen, Belege und dateien derzeit ausschließlich als leere Listen zulässig; nichtleere Listen werden ausdrücklich abgelehnt, bis Referenzumfang und RIDB-Staging vertraglich implementiert sind. Kein vorzeitiger Verlust durch stilles Ignorieren. Noch keine finale Vorlage.

Tests: `tests/geospatial-ux-dossier-struktur.js` in isolierter JS-Laufzeit mit tatsächlichem UX1a-Modul ausgeführt: UX1b: 70 assertions passed (strict JSON, attachment inventory, map graph, manifest structure). Neue Pflichtprobe in Standardpartition und Syntaxprüfung vorbereitet. B1 Post-Merge-Gate grün bestätigt, kein UX-PR/Volllauf. Nächster Schritt: sicherer ZIP- und Byteadapter mit nachgerechneten SHA-256-Hashes sowie exaktem JPEG-Vertrag; dann vollständige Planung einschließlich ID-Reserve, Referenzbindung und Deduplizierung. Keine Produktänderung an Karte/Speicher.

## 11. Freigegebene Zwischenpriorität nach Codex-Review

10.12.2026: UX1b bleibt unverändert erhalten. Master Wayne hat die separate Stabilisierung der Ablagekonkurrenz und der Karten-Testlücke vor der UX-Fortsetzung befürwortet. [Review](https://github.com/hinokop/ShadowTerminal/blob/f7984216052c76aad1eb6bb160500d37dec3e253/docs/review-2026-12-10/README.md), [Stabilisierung](https://github.com/hinokop/ShadowTerminal/blob/84ee2b5e072e4018b8cb9e880e3c242cc8d50486/docs/review-stabilisierung-2026-12-10.md). Nach deren Integration Branch sicher auf neuen main-Stand nachführen; dann UX1c ohne Änderung des vereinbarten Austauschumfangs. K6-DE [Langzeitplanung](https://github.com/hinokop/ShadowTerminal/blob/52be242081dfca24257aba45f02136ea58f29bfa/docs/k6-deutschland-ausbau.md) ergänzt die nach UX folgende K6-/Intelligence-Reihenfolge. Keine Produktänderung in diesem Nachtrag.

## 12. Nachführung nach #149

Master Wayne hat den Merge freigegeben. Stabilisierung integriert auf `d8d80a22cee570c41b68ca072f0c9c2450123267`, vollständiges [PR-Gate 48660466591](https://github.com/hinokop/ShadowTerminal/actions/runs/48660466591) grün (202/202, 8 Python), [Gesamtreview](https://github.com/hinokop/ShadowTerminal/pull/149#pullrequestreview-6289642420). Der UX-Zweig erhält beide Elternhistorien ohne Force-Push. Vier UX1a/b Quell-/Testdateien byteidentisch erhalten; CI-Syntaxliste und Testpartition additiv zusammengeführt. Keine Änderung der integrierten Produktdateien. Post-Merge-Gate 48665276034 zunächst noch in Arbeit; erst bei bestätigt grünem Gate UX1c veröffentlichen. Die nächste UX-Runde prüft den ZIP-/Byte-/JPEG-Vertrag, keine vorgezogene Live-Integration. P3 aus #149 (persistierte Fassungsreferenz bei nicht nachgeführter Eingangszeile) als gezielte Regression mit aufnehmen.

## 13. UX1c-1 – Byteintegrität und JPEG-Vorprüfung

11.12.2026: [Post-Merge-Gate 48665276034](https://github.com/hinokop/ShadowTerminal/actions/runs/48665276034) vollständig grün, alle vier Pflichtjobs bestätigt. [Leitfaden e4ab3d7](https://github.com/hinokop/ShadowTerminal/blob/e4ab3d7255450f4d955c1344ef8d55566c8519be/docs/k6-intelligence-umsetzungsleitfaden.md) und [Nachtrag](https://github.com/hinokop/ShadowTerminal/pull/145#issuecomment-7603004063) vom 11.12.2026 gesichtet: A1–A3 angenommen; Herkunft realer/berechneter Daten, interne Trennung virtueller Daten, Kamerabeobachtungen als Sichtung/Falleintrag, open CAM öffnet Feed. Qualifizierte Darstellungsquellen automatisch ohne Einzelfreigabe; lokale Objekt-/Fall-/Dossierdaten niemals an Anbieter übermitteln. Globaler Online-/Offline-Schalter bleibt bis ausdrücklicher Entscheidung unverändert. Kein externes Geocoding oder RSS-Freigabe aus dieser Entscheidung ableiten. K6a Charakterisierung/Quellenvertrag vor K6b Hamburg; Abruftor, Lebenszyklus und Ereignisregister in den vorgesehenen Phasen. Externe Player können innerhalb des Frames eigene Abrufe auslösen, nicht durch ein Parent-fetch-Abruftor vollständig kontrollierbar; V0 muss Sandbox, Referrer, keine übergebenen lokalen Daten und Beendigung praktisch nachweisen. Betrachteter Kartenausschnitt kann dem Anbieter trotz lokaler Pins mittelbar Standortinteresse verraten; nicht als vollständige Anonymität deklarieren. UX unverändert vollständig lokal. Keine Netz-/Kartenänderung jetzt.

Die Byteebene wird vor dem ZIP-Container abgesichert; der Reader muss später aus tatsächlichen, begrenzt dekomprimierten Einträgen exakt diese Schnittstelle bedienen. Keine eigene unvollständige ZIP-Implementierung, noch kein Archivlesen/Schreiben. `dossier-paket-bytes.js` akzeptiert ausschließlich abgetrennte Uint8Array-Einträge mit Pfad und tatsächlicher Länge. Kopiert vor dem ersten await; exakte Mengen-/Pfad-/Referenzprüfung über UX1b, fataler UTF-8-Decoder (kein BOM, keine stillen Ersatzzeichen), SHA-256 über die tatsächlichen Bytes aller Nutzdateien inklusive dossier.json. Optionales Manifest vollständig mit berechneten Digests vergleichen, vor Bilddekodierung. Bei manuellem Paket ohne Manifest berechnete Hashes, kein behaupteter Herkunftsnachweis. Status bytes-geprueft ist weder ZIP-Validierung noch Freigabe zur Übernahme. Keine Persistenz, kein ID-Plan, keine Deduplizierung. 

JPEG: konservative Arbeitsgrenze 4096 je Achse, 16 MiPixel, bestehendes 337482-Byte-Limit; 8-Bit Graustufen/RGB (SOF0/1/2), Marker-/Segmentrahmen bis genau einer abschließenden EOI, keine weiteren Frames/alternativen Codierungen/DNL. Maximal 256 Scans. Native createImageBitmap-Dekodierung zusätzlich zwingend, Bitmap sofort schließen; EXIF-Drehung darf die Dimensionen vertauschen. Keine Neuberechnung/Skalierung/Kompression der angenommenen Bytes; exakte base64-Data-URL für bestehenden Profilbildvertrag, einmal je eindeutiger Dateireferenz. Nicht unterstützte JPEGs klar ablehnen statt still ändern. Diese neue Importgrenze wird nicht rückwirkend auf Altprofile angewendet. Keine Garantie einer forensischen Prüfung jeder Entropiecodierung; Browserdecoder entscheidet nach struktureller Vorprüfung. Ein nativer Export außerhalb des Vertrags muss später ausdrücklich ablehnen statt abschneiden. 

Tests: 13 isolierte Markerrahmen-Assertions tatsächlich ausgeführt, bestanden; Syntax des Moduls und der neuen Pflichtprobe geprüft. `tests/geospatial-ux-dossier-bytes.js` prüft zusätzlich echten file://-Browser mit WebCrypto vs. Node-SHA-256, Canvas-JPEG, exaktem Base64, Manifestfehler, fehlerhaften Bytes, ungültigem UTF-8, Referenzen, Mutation nach Start und 0 Netzabrufe. Diese Browserprüfung noch nicht ausgeführt. ZIP-Bibliothek/Lizenz, Dekompressionsbudget, Header-/Pfadprüfung und Container-Rundlauf bleiben nächster Teilschritt. Erst danach vollständige Importplanung und Live-Adapter. Kein PR oder neuer Gesamt-CI-Lauf allein für diese Zwischenstufe.

## 14. UX1c-2 – ZIP-Container (isoliert)

11.12.2026: lokal vendort zip.js 2.25.1, Core-Bundle und BSD-3-Clause-Lizenz, unveränderte Upstream-Blobs, siehe vendor/zipjs/README.md. Bibliothek übernimmt ZIP-Parsing, CRC-32 und Dekompression über native Browser-API; kein eigener DEFLATE-Decoder, keine Worker-/WASM-/CDN-Nachladung. Strikter enger Paketvertrag statt allgemeiner Archivfunktion: ZIP32, eine Platte, Store/Deflate, maximal 64 MiB Container und 64 Einträge (63 Dateien plus optionaler leerer bilder/-Ordner), kein Zip64/Archiv- oder Dateikommentar/Vorspann/Nachspann, keine Verschlüsselung, Symlinks, ausführbaren oder unbekannten Eintragstypen, keine Pfadaliasse. Nur dossier.json, optional manifest.json und die vorhandene JPEG-Pfaduntermenge. Keine äußere Ordnerhülle in diesem Schnitt; Windows-Anleitung muss den Inhalt statt des übergeordneten Ordners komprimieren. Zeit-/Besitzer-Extra-Felder aus üblichen ZIP-Tools zulässig, andere einschließlich Unicode-Pfadüberschreibungen abgelehnt. Keine Dateien extrahieren, kein Netzwerk.

Vor Bibliotheksaufruf EOCD-/Anzahlgrenze und Zentralverzeichnis maximal 1 MiB; Extra-Felder je Kopf maximal 4096 Bytes; nach Metadatenauflistung strikter Vergleich der Rohpfade, Typen, Kompressionsflags, Größen und lokalen Header-/Datenbereiche inklusive Datendeskriptoren. Lücken, Überlappungen und nicht zugeordnete lokale Daten ablehnen. Tatsächlicher Output sequentiell in genau begrenzten Uint8Array-Puffer; jede gelieferte Chunkgröße vor Kopie prüfen, keine unbeschränkte Blob-Sammlung; Größe und CRC-32 prüfen. Danach UX1b/c-1 über echte Dateibytes (SHA-256, Manifest, JPEG und Kartengraph). Rückgabe zip-bytes-geprueft bleibt ein entkoppelter Teilplan ohne Speicherrecht/ID-Vergabe. Fehler liefern keinerlei Teilpaket. Keine allgemeine Garantie für beliebige ZIP-Produzenten; reale Windows-Explorer-Archive im Testpaket verifizieren. Belegdateien, Beziehungs-/Zonenvertrag, vollständige Exportprojektion, Importplanung und Live-Adapter noch offen.

Neue Pflichtprobe tests/geospatial-ux-dossier-zip.js: unabhängig erzeugte ZIP32-Fixtures mit Node-zlib, Store/Deflate/Deskriptor, Bildordner, tatsächliche JPEG-/SHA-256-Rundreise, 29 Positiv-/Negativfälle inklusive Traversal, kollidierende Namen, abweichende Header, CRC, falscher Outputgröße, Manifest und 0 Netzabrufe. Syntax geprüft; echter Browserlauf noch nicht ausgeführt. Erstes gebündeltes UX-PR-Gate vorgesehen: 206 Pflichtskripte (87 Geospatial, 119 Rest). Keine Einbindung in index.html, kein produktiver Import. Nach Grün Review des Containervertrags und vollständige fachliche Planung; kein Merge ohne Freigabe.

## 15. UX1c-Gate – Korrektur der Testassertion

[CI 48672699195](https://github.com/hinokop/ShadowTerminal/actions/runs/48672699195) auf 7ff3aee: Syntax/Python/Partition und Rest grün (119/119), Geospatial 86/87. Gesamtlauf rot. Aus dem heruntergeladenen Original-Logartefakt 16467873051: UX1a 141 Assertions, UX1b 70 Assertions, ZIP 29 Fälle erfolgreich einschließlich nativer Dekompression, CRC, SHA-256, Bildrundreise und Negativfällen. Einziger Fehler: geospatial-ux-dossier-bytes, Assertion `hash mismatch before decode` (Zeile 78). Vorherige Fail-closed-Assertions für alle acht Negativfälle bestanden, einschließlich Ablehnung des manipulierten JPEG. Der Test suchte case-sensitiv nach `Prüfsumme`, während die Implementierung `Dateiprüfsumme stimmt nicht mit Manifest überein` liefert. Statische Ursache bestätigt: der erwartete Text enthält den gesuchten Teilstring mit kleinem p. Korrektur: exakte Gleichheit mit der vollständigen spezifischen Manifest-Prüfsummenmeldung, nicht bloß eine beliebige Ablehnung. Alle übrigen Assertions und der Produktionscode bleiben unverändert. Syntax der geänderten Testdatei geprüft; kein eigener erneuter Browserlauf. Erneutes vollständiges PR-Gate erforderlich. Keine Live-Integration, kein Merge.

## 16. UX1d-1 – isolierte Kennungsplanung und Paketidentität

[CI 48675700235](https://github.com/hinokop/ShadowTerminal/actions/runs/48675700235) auf 330b30e: 206/206 Pflichtskripte, 8 Python, alle vier Jobs erfolgreich. UX1a–c erstes gemeinsames Gate bestanden. Kein Merge, keine Live-Integration.

`dossier-paket-reserve.js` auf Basis des bestehenden v3-Reservevertrags: reiner Teilplan aus zwei abgetrennten JSON-Rohtexten, Paket und Szenario. Keine Autorisierung/Reservierung im persistenten Speicher. Voraussetzungen: bestätigtes v3/idv2-Paar (vollständige Paar-/Lease-Validierung muss der spätere Adapter übernehmen), vorhandene strukturierte Daten und aktueller Standardbestand. Basis P17/O5/L9; Maxima aus beiden Rohtexten und zugehörigen Sequenzen konservativ erfassen, auch exakte Kennungswerte und Schlüssel in alten/historischen Bezügen, keine Interpretation von Fließtext. Dossier <9000, PIN/SI maximal 15 Ziffern, DN sicherer Integer. Neue IDs ausschließlich oberhalb des Bestands, nie Namens-/Nähe-Merge. UID-Vergabe durch expliziten Callback mit 32 Versuchen pro Sichtung; Kollisionen auch gegen bestehende (historische) 12-stellige UID-Werte und innerhalb der Aufnahme ausgeschlossen. Notiz-ID neu, fehlende historische Zeit bleibt fehlend; spätere native Anzeige-/Feldverträglichkeit prüfen. Koordinate erzeugt genau den vorhandenen Dossiermarker, keine zusätzliche Pin-Kopie. Pin/Sichtung gegenseitig über UX1a abgebildet. Auf isolierten Kopien muss die Menge der alten Querbezugsfehler exakt gleich bleiben, also auch keine versehentliche Reparatur durch Wiederverwendung einer verwaisten Zielkennung. Rückgabe reserve-teilplan mit neuen ID-Zuordnungen und vorgeschlagenen Hochwasserständen; kein fertiges Profil und keine Schreibfreigabe. Die spätere Live-Integration muss insbesondere den bestehenden SICHTUNG_HINZU- und Notizzählervertrag auf nicht wiederverwendete/importierte Reserven abgleichen; hier keine Änderung dieser Aktionen. Test mit tatsächlichem Karten-/Querbezugsvalidator in isolierter JS-Laufzeit: 36 Assertions bestanden (inkl. Grenzfälle, Sperrbestand, alte unaufgelöste Referenzen, UID-Kollisionen und Quellunverändertheit).

**Paketidentität v1:** nach vollständiger UX1b/c-Byteprüfung SHA-256 über UTF-8 der kanonischen JSON-Struktur {format:'shadow-terminal-dossieridentitaet',v:1,paket:<validierte Nutzstruktur>,dateien:<nach Pfad sortierte tatsächliche Größen und SHA-256-Werte der Binärdateien>}. Objektfelder lexikografisch sortiert, Arrayreihenfolge und sämtliche Werte bedeutsam. JSON-Formatierung/Objektreihenfolge, ZIP-Methode/Verzeichnisreihenfolge und optionales Manifest ändern die Identität nicht; geändertes Nutzfeld oder Bildbytes schon. Kein raw-dossier.json-Hash in der Identität, er bleibt separat im Integritätsinventar. Fehlende optionale Felder und explizite leere Werte können unterschiedliche Identität ergeben; kein semantischer Ähnlichkeitsabgleich. Kein Beweis der Herkunft oder Signatur. Identität wird vom Byteadapter errechnet, nicht vom Nutzer übernommen. Browserproben erweitert: echter WebCrypto-Hash vs. Node, gleiches Paket formatiert/manifestiert/komprimiert, Änderungen an Inhalt und JPEG; noch kein neuer Browserlauf.

**Deduplizierung noch nicht produktiv:** vor Übernahme die ermittelte Identität mit einer transaktional im Profil geführten Importhistorie vergleichen. Bei identischem bereits übernommenem Paket keine zweite Kopie, auch nicht wenn das Dossier inzwischen bearbeitet wurde; keine automatische Zusammenführung. Geänderte Fassung ausdrücklich als neue Kopie bestätigen. Entscheidung über Lösch-/Wiederaufnahmeverhalten und genaue Ledgerablage erst nach Prüfung der Vollprofil-/Recovery-/Export-/Altimportverträge (keine neue unabhängige Datenbank, kein stilles Vergessen durch Spiegeln/Backup). Noch keine persistente Importhistorie, keine vollständige Import-/Exportprojektion, noch keine Belege/Beziehungen/Zonen. Der P3-Ablageregressionsfall folgt vor UX-Abnahme. Nächster Schnitt: fachliche Feld-/Beleg-/Beziehungsprojektion und vollständiger Gesamtplan. Die CI bündelt die neue Teilplanung und Identitätsprüfung (207 Pflichtskripte geplant). Keine Produkt-/Kartenänderungen.
