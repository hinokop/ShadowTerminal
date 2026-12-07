# Post-K5 – Speicherarchitektur V4/V5

**S0: Bestandsaufnahme und Architekturvorschlag.** Basis [11e1673](https://github.com/hinokop/ShadowTerminal/commit/11e1673213734856b4ca9bc61f01ae87e6e80341), K5 integriert (#144), Windows-Abnahme und Mergefreigabe erteilt. Entwicklung Post-K5 am 06.12.2026 freigegeben. Ergänzung zur Roadmap #145 ([Abstimmung](https://github.com/hinokop/ShadowTerminal/pull/145#issuecomment-7448492708)); keine vorgezogene K6-/Quellenimplementierung. Dieses Dokument legt den vorgeschlagenen technischen Vertrag zur Prüfung vor. Keine Datenmigration oder Löschung mit diesem Commit; neues Format erst nach Prüfung des Vertrags, unabhängigem Review und geeigneten Regressionen.

## 1. Bestand und konkrete Abhängigkeiten

| Bereich | Fundstelle auf der Basis | Konsequenz für V4 |
|---|---|---|
| Profil-Ladeweg | index.html 1246–1277; karte-geometrie-profil.js vorbereiten/laden; shadow-start.js brauchtExklusiv | v1/v2 unverändert lesen; unbekannte Versionen geschützt lassen; Loader und Lease-Gate gemeinsam erweitern |
| Synchrones Profil | index.html 1338 ff., 2967, 3026–3350 | profilSpeichern, dossierProfilText, K5-Rohpaar, Journal, Import und Reset serialisieren derzeit Bildwerte mit |
| Hauptbild / Identität | index.html 2112–2159, 2314–2351, 3673–3679, 4172; profil-modul.js 4831–4834 | Dossier- und Legendenbilder in denselben neuen Bildspeicher; statische Szenariobilder und bisherige Fallbacks unverändert |
| Bildaufbereitung | index.html 2127–2159 | Hauptbild 240×300 JPEG, Galerie längste Seite ≤960 px, bisheriger Data-URL-Vertrag <450000 Zeichen; Migration ohne erneute Kompression/Umkodierung |
| Galerie | index.html 2354–2375, 4245–4288; Tests profil-seq-galerie, dossier-galerie-nummern | Aufnahme-ID ist je Dossier lokal; Zeit, Text, importVon, Reihenfolge, bestehende 60er-Grenze für Neuanlage und Dublettenlogik erhalten; gleiches Bild in mehreren Aufnahmen ist zulässig |
| Import | index.html 2828 ff., 2849–2853, 2949, 3026 ff., 4319 ff. | alte v1/v2-JSON-Dateien mit Bildern bleiben vollständig importierbar; lokale Hauptbilder haben bisher Vorrang, Galerie-Dubletten vergleichen Bildinhalt, Zeit und Text; Dossier-ID-Abbildung nicht auf Bildpayload anwenden |
| Export | index.html 4308 ff. | bisheriges JSON enthält Bildpayloads; neues internes Referenzformat allein wäre kein gleichwertiger Profilexport |
| Dossierlöschung / Profil leeren | index.html 2325, 2578 ff. | aktive Bildbindungen erst nach bestätigter Änderung lösen; keine fremden Bilder oder Sicherungen löschen; historischer Profil-leeren-Vertrag muss explizit geprüft werden |
| Reset / Arbeitsstand | index.html k5Reset; arbeitsstand-modul.js | Reset bewahrt Profilbestand; Arbeitsstand ist kein Vollbackup; Bildspeicher nicht mit Dokument-IDB-Clear koppeln |
| Andere Bestände | fieldterminal.dok, fieldterminal.recherche, fieldterminal.exporte, fieldterminal.vfs, Kartenbildcache; docs/datenvertrag.md | getrennte Verträge; Fallpaket v1 enthält bewusst keine Dossierbilder/-notizen; keine unautorisierte Ausdehnung oder Datenübernahme |
| Sicherungen | karte-geometrie-profil.js v1Sichern, sichernPlan, sicherungRuecknahme; K5-Vertrag §§2/8 | vorhandene v1-Sicherungen (.v1-sicherung, .1 … .99), v4-Zustandssicherung und defekte Rohstände unterscheiden; Journal ist kein gewöhnlicher Backupkandidat |
| UI / Schutz | dossierGesperrt, zielZugang, Sitzungsgeneration und K5-Fremdstand; vorhandene Bilddialoge | zusätzliche asynchrone Grenze muss aktuelle Dossierbindung, Revision, Sitzung und sichtbare Ansicht prüfen, kein verspäteter Render nach Widerruf |

Quellsichtung der oben genannten produktiven Module. Kein vollständiger dynamischer Aufrufgraph, kein neuer Browserlauf. Weitere direkte oder indirekte Bildverbraucher und alte nichtstandardisierte Tests werden vor produktiver Umschaltung mit einer repo-weiten Inventur geprüft. Insbesondere direkte Galerieentfernung/Profil-leeren und asynchroner Dateiabschluss verdienen eigenständige Negativtests; nicht ohne Reproduktion als bereits bestehender Mergeblocker behaupten.

### 1.1 Größenbaseline (synthetisch, kein Browserquotenmodell)

Ein minimales v2-Profil mit einem Kreis, seq und Galerieobjekt, je Hauptbild 440000 Zeichen. Tatsächliche JSON.stringify-Länge im isolierten JS-Lauf:

| Bildanzahl | Profilzeichen | Text in UTF-16 (Bytes) |
|---:|---:|---:|
| 0 | 96 | 192 |
| 3 | 1320131 | 2640262 |
| 4 | 1760143 | 3520286 |
| 12 | 5280239 | 10560478 |

Kreisänderung mit 0 Bildern im tatsächlichen K5-Transaktionskern und In-Memory-Storage: Journal einschließlich Reservierung maximal 565 Zeichen, erfolgreich. Für 3/4/12 Bilder hier nur Rohtextgröße gemessen; kein behaupteter erfolgreicher Browsercommit, keine reale JPEG-Decodierung, keine Laufzeitmessung. 12 Bilder bewusst ein außerhalb der üblichen LocalStorage-Größenordnung liegender synthetischer Fall. K5 vermeidet bereits unveränderte Bildkopien im Journal, nicht aber Serialisierung und Hash des großen Primärtexts. Claude-V1-Vergleich (vier Bilder, Linux/Chromium): v2 kalt 164 ms, warm Median 109 ms, zuvor 320/214 ms; Windows-Bediengefühl positiv. Ziel V4: Metadaten-/Geometrieaktion unabhängig vom Bildpayload; nachweisen durch fehlende Blobreads/-writes und nicht mehr mit Bildbytes wachsenden Profiltext. Zusätzlich reale identische Vorher-/Nachher-Browsermessung kalt/warm, Import und Bilddarstellung getrennt, kein instabiler absoluter CI-Zeitgrenzwert.

## 2. Architekturentscheidung (Vorschlag für S1)

- Eigene IndexedDB `fieldterminal.bilder`, Version 1, unveränderliche Datensätze mit eindeutiger Referenz, Typ, exakter Länge und SHA-256 des ursprünglichen JPEG-Data-URL-Rohtexts (UTF-16LE gemäß K5); S1 prüft, ob Data-URL als String oder Blob verlustfrei gespeichert wird. Keine erneute verlustbehaftete Konvertierung. Referenz nicht aus Dossier-ID oder Galerie-ID ableiten, da deren Identität beim Import wechselt. Gleicher Inhalt kann dedupliziert werden, aber nur nach exaktem Inhaltsvergleich, keine Gleichheitsannahme allein wegen Hash. Keine öffentliche URL oder Netzwerkverbindung.
- Empfohlenes internes Profilformat v3: bildbezogene Felder enthalten typisierte Referenzen, Galerie-Metadaten bleiben im Profil. Unveränderte v1/v2-Rohprofile bleiben in ihren bisherigen Modi lesbar und schreibbar. Keine automatische Formatumstellung beim Start oder bei bloßer Ansicht. Ziel: einmalige, klar bestätigte Migration bestehender Daten; kein pauschales v1→v2→v3-Zwangskopieren. v3 ausschließlich exklusiv; unbekannte Profile/Journalversionen und Altbrowser ohne Web Locks/IDB nicht zu Schreibzwecken öffnen. Bestehende v1-Mehrfenstersemantik bis zur Migration erhalten. Formatnummer und Referenzschema im S1-Vertrag fixieren, erst danach produktiv verwenden. Alten Code niemals mit einer produktiven v3-Ablage öffnen.
- Trennung: internes kompaktes Profil vs. portables Profilexportformat. Bestehender Austausch bleibt selbstenthaltendes v1/v2-JSON, sofern alle enthaltenen Felder dort darstellbar sind; für v3 ein dokumentierter Export mit eingebetteten, zuvor vollständig überprüften Bildpayloads (bevorzugt kompatibles v2, keine absichtliche Reduktion der Daten). Falls semantisch nicht verlustfrei darstellbar: eigenes versioniertes Austauschformat erst nach Entscheidung. Keine stillen fehlenden Bilder, keine bloßen lokalen DB-Referenzen in einer als vollständig bezeichneten Sicherung. Export ist kein vollständiger Ordner-/VFS-/Archivbackup. Bei gesperrtem/ungeklärtem Stand keine Erfolgsmeldung.
- Aufgelöste Bilddaten nur an der tatsächlichen Ansichtsgrenze laden; keine Hydrierung aller Bilder in PROFIL, kein Wiedereinbetten in Geometrie-/Zonenjournal. Begrenzter RAM-Cache, bei Sperre/Ansichtswechsel/Sitzungswechsel Objekt-URLs und stale Rückläufe invalidieren. Statischer Fallback nur bei tatsächlich fehlender aktiver Bindung; fehlende oder beschädigte gebundene Bilddaten explizit melden, nicht still ersetzen.
- Bestehendes K5-Journalformat, SHA-256, Write/Readback und Rohpaarvergleich erhalten. Schemaerweiterung als eigene, rückwärts lesbare Journalversion nur falls zwingend nötig; keinesfalls alte Journale überschreiben. Kompatibilitätsmatrix für v1/v2/v3 und alle unterstützten Journale. Keine globale Transaktion über LocalStorage und IndexedDB behaupten.

## 3. Migrations-/Schreibprotokoll

1. Autorisierung, aktiven Sitzungsstatus, exklusive Lease, unveränderte Rohpaare und fehlendes offenes Journal bestätigen. Alte Version bleibt bis zum bestätigten Commit intakt.
2. Getrenntes Bildmigrationsmanifest mit eindeutiger Versuch-ID und exaktem Ausgangsfingerprint in der neuen DB; alle benötigten unveränderlichen Bilddatensätze in einer IDB-Transaktion anlegen. Manifest und Daten nach Transaktionsende erneut vollständig lesen und prüfen. Bestehende bestätigte Daten nicht überschreiben.
3. Neue Profilreferenzen vollständig vorbereiten. Verifizierten originalen Rohstand als unabhängig wiederherstellbare Sicherung vorhalten. S1 muss einen kompakten und kapazitätsverträglichen v2→v3-Wiederanlaufvertrag zeigen; ein Volltextjournal oder zusätzliche LocalStorage-Vollkopie des gesamten bildreichen Profils kann genau den alten K5-Quotenfehler wieder erzeugen. Falls Quotenreservierung oder Sicherung nicht bestätigt: keine Primärmutation, kein ungesicherter Ausweichwrite. Nicht bereits vorhandene Sicherungen entfernen.
4. Unmittelbar vor K5-Primärcommit Autorisierung und Basis erneut prüfen. Erst nach bestätigtem Commit Live-Referenzen veröffentlichen. Bei unbestätigtem Ausgang: Sperre, ursprüngliche/gestagte Daten und Manifest behalten. Nach Commit und bestätigtem Referenzbestand Abschlussmarker im Bildmanifest; fehlt dieser bei Neustart, auf Grundlage der tatsächlich gespeicherten Primärdaten entscheiden, nicht anhand einer Erfolgsmeldung.
5. Wiederanlauf unter exklusiver Lease, vor normalem Loader/Rendering: kein Manifest / unvollständiges Staging / alter Primärstand / neuer Stand / offene oder fremde Journale / fehlende Bilddaten als getrennte Zustände. Alte Journale weiterhin unverändert recovern. Bei neuer Referenz ohne bestätigten Payload kein stilles Leeren, kein partieller Export, keine Schreibfreigabe. Staged/ungebundene Bilder bleiben bis zur gesondert bestätigten Bereinigung recoverbar. Kein automatischer Löschlauf.
6. Im regulären v3-Betrieb dasselbe Prinzip für Anlegen, Ersetzen, Galerieimport und Entfernen: erst verifizierte neue Payloads, dann geprüfte Referenz-/Metadatenänderung. Löschung einer aktiven Bildbindung ist nicht automatisch physische Löschung aller identischen Payloads. Kein verfrühtes Löschen bei Referenzen in anderen Bildern oder Sicherungen. UI-Quittung nur bei aktuellem Sitzungs-/Objektstand.

S1 muss insbesondere Schritt 3 konkret lösen und beweisen (kompaktes Journal mit verifizierter Referenz auf vorher gesicherte Bildwerte bzw. externen Rohbestand, inklusive aller Unterbrechungsgrenzen). Die vorstehende Architektur ist ein Vorschlag, noch kein ausführbarer Migrationsalgorithmus. Kein Produktionscommit vor geklärtem Recovery-Vertrag.

## 4. V5 – Sicherungsverwaltung

- Inventar ausschließlich eigener, ausdrücklich definierter Sicherungsschlüssel/-datensätze; Typ, Herkunftsversion, Größe als UTF-16-Textumfang bzw. tatsächliche Blobbytes, Integritätsstatus und ggf. Zeit nur aus verlässlichen Metadaten. Keine willkürliche Datierung alter Schlüssel. Keine Profilinhalte, Schlüssel oder Fotos in Logs.
- Sicherung exportieren: vollständige Originaldaten mit Manifest, Prüfsummen, Format und ggf. referenzierten Payloads. Download-Klick allein bestätigt keine dauerhafte externe Datei. Wiederleseprüfung durch bewusst ausgewählte exportierte Datei oder geeignete lokale Bridge mit tatsächlichem Readback. Exakte Gleichheit/Prüfsumme und verständlicher Status. Integritätsprüfung ist keine Signatur oder Verschlüsselung.
- Platzfreigabe erst nach eindeutig bestätigter externer Sicherung, expliziter Einzelfreigabe, aktuellen Referenzen und exklusivem Zugriff; erneut prüfen, unmittelbar vor Löschung. Keine automatischen Sicherungslöschungen, keine Löschung aktiver Primärdaten, defekter/unbekannter Rohstände oder offener Journale. Bei Abweichung abbrechen. Erfolg erst nach Readback der vorgesehenen Operation. Bedienung im bestehenden Profilkontext, keine neue ständig sichtbare Leiste; GUI Deutsch.
- O1 (weitere Hash-/Serialisierungsoptimierung) erst nach realer V4-Messung, O2/O3 im Vertrag dokumentieren (exakte Schlüssel und Loader-Reihenfolge). Keine Reduktion von Sicherheitsgarantien.

## 5. Etappen und Abnahme

| Etappe | Ergebnis / Gate |
|---|---|
| S0 (dieser PR-Stand) | Inventar, Größenbaseline, Architekturvorschlag; Review der Format-/Recovery-Entscheidung; K5-Post-Merge-Gate vor Produktionscode |
| S1a | Isolierter Payload-/Referenzcodec und Schema, Validierung, Legacy-Roundtrip, keine produktive Einbindung |
| S1b | Transaktions-/Recovery-Plan, Manifest und Quoten-/Crash-Matrix einschließlich Unterbrechungen bei IDB-Commit, Journalreservierung, Primärcommit und Abschlussmarker; unabhängiges Review vor Freischaltung |
| S2a | Explizite Migration und geschützter Loader, echte Browserregression mit 0/3/4/12+ Bildern sowie Galerie/Identitätsbild, Bestand und Neustart; produktive Umschaltung erst mit vollständigem Recovery |
| S2b | Bildanlage/-tausch/-löschung, Dossieranlage, Galerie, Anzeige und verzögerter Zugriffswiderruf; keine globale Vollhydration |
| S2c | Portabler Import/Export, Alt-ID-Remapping, Wiederholungsimport, Arbeitsstand/Reset/Profil-leeren, Schutz- und Revisionsgrenzen; Sicherungs-/Backup-Kompatibilität |
| S3 | V5 Inventar, verifizierter Export und gesonderte gezielte Platzfreigabe; kein automatischer Cleanup |
| S4 | Vergleichsmessungen, vollständiges unabhängiges Review, Geospatial- und Standard-CI, Windows-Abnahme an Testkopien, ausdrückliche Mergefreigabe |

Testpflichten: tatsächliche IDB-Transaktionen und Browserneustart; simulierte dauerhaft gespeicherte Zwischenstände plus echte Browserfälle; Fehler vor/nach Commit, Quote beider Stores, defekte/fehlende Referenz, fremdes Manifest, v1/v2-alt, geschützter Start, Multiwindow und Leasewechsel, stale async Bilddialoge, exakter Export-Reimport mit Galerie und Bildern, mehrere Referenzen auf denselben Inhalt, kein Verlust bestehender Daten. Windows-Edge/echte Bridge und file://-Origin-Wechsel/Profilkopien gesondert. Bestehende 51/162 Auswahlen erhalten und neue Tests hinzufügen. CI-Gate für Produktionscode wie bisher, kein Merge ohne Freigabe.

## 6. Aktuelles Integrationsgate

PR #144 gemergt und Windows-Abnahme positiv. Post-Merge-Standardlauf [47588411252](https://github.com/hinokop/ShadowTerminal/actions/runs/47588411252): in_progress zum Abrufzeitpunkt. Geospatial-CI auf main nicht automatisch konfiguriert; PR-Head 62233a8 bereits 51/51. Keine neue Geospatial-Ausführung auf main behauptet. AKTUELL nach bestätigtem Integrationsgate fortschreiben. Keine Produktionsdatei in S0 verändert, keine Testausführung außer obiger isolierter Größenprobe, kein Merge von #145 oder diesem PR.

## 7. S1a – isolierter Codec (Entwurf)

Integrationsgate auf 11e1673 bestätigt: Standard-CI 47588411252 162/162; auf S0-Head e95d989e Geospatial 47589064545 51/51 und Standard 47589064525 162/162, tatsächliche Joblogs gesichtet. Kein neuer Geospatial-Lauf auf main.

- `profil-bild-codec.js`: getrennte, nicht eingebundene CommonJS/Browser-Schnittstelle; verwendet K5 `rohHash` (SHA-256 UTF-16LE). Datenrecord `{ref,roh}`, Referenz `{v:1,typ:"jpeg-data-url",id:"B1-"+hash,laenge,hash}`. Länge in JS-Codeeinheiten, Rohtext als String (kein Reencoding). Identität unabhängig von Dossier-/Galerie-ID; innerhalb des Stagings exakter Vergleich vor Deduplikation, Hashkollision führt zum Abbruch. Gegen bestehenden IDB-Inhalt muss S1b denselben exakten Vergleich erzwingen. Keine Zusage einer JPEG-Decodierungsprüfung: bisherige bildGueltig-Regel unverändert.
- Nur `bilder[*]` und `galerie[*][*].bild` werden transformiert; Reihenfolge, Metadaten, lokale Galerie-ID, Identitätsbildschlüssel und unbekannte JSON-Felder bleiben erhalten. Fehlerhafte Container oder Payloads blockieren den ganzen Plan. Fehlende/abweichende/mehrfach gelieferte Datensätze blockieren die vollständige Rückumwandlung. Kein stiller Fallback. Codec akzeptiert JSON-Rohtext, Ergebnis ist ein JSON-Wert; ursprüngliche Formatierung und Rohtext müssen getrennt in S1b gesichert werden. Keine vollständige Profil- oder Geometrievalidierung durch diesen Codec; K5-Prüfung bleibt eigenständige Pflicht. Keine produktive Exportfreigabe und kein Loader für v3.
- `tests/profil-bild-codec.js` in Standardauswahl: unabhängiger Node-SHA-Vergleich, Legacy-Roundtrip v1/v2, Metadaten, Gleichinhalt, fehlende/defekte Referenzen, Größenlimit, fremde Versionen, Sonderkeys, kompakter großer Payload. Geospatial-Auswahl unverändert. Neue Tests noch nicht als ausgeführt bestätigt; GitHub-CI ausstehend. S1b muss die Quoten-/Crash-Matrix, verifizierte Rohsicherung und den echten IDB-Vertrag lösen, bevor produktive Umschaltung zulässig ist.


## 8. S1b-1 – Migrationsplan, atomarer IDB-Bestand und Wiederanlaufentscheidung

S1a auf `073f43e`: [Standard 47592121943](https://github.com/hinokop/ShadowTerminal/actions/runs/47592121943) 163/163 inkl. Codec, [Geospatial 47592121925](https://github.com/hinokop/ShadowTerminal/actions/runs/47592121925) 51/51; Joblogs geprüft.

**Konkrete Entscheidung:** Die reine Bildmigration verändert ausschließlich den Profilrohtext, niemals den Zustandsrohtext. Damit entfällt das zweite Primärwrite und die Notwendigkeit eines K5-Volltextjournals für diesen Sonderfall. Keine Änderung des bestehenden K5-Journals; beide Journalarten dürfen nie gleichzeitig aktiv sein. Die künftige produktive Anbindung muss bei v3 auch den K5-Formatvertrag separat erweitern. Ein fehlender oder älterer Zustand wird zunächst nicht migriert; der bestehende Loader muss ihn separat abgesichert behandeln.

- `profil-bild-migration.js`: deterministischer, isolierter Plan für vorhandene vollständige v1/v2-Rohpaare mit Zustand v5, kanonischer K5-Geometrie und verlustfrei serialisierbaren JSON-Werten. Kein Ersatz der vollständigen produktiven Zustands-/Profilvalidierung. Manifest `{v:1,id,vor:{zustand,profil},nach}` sichert beide alten Rohtexte exakt, einschließlich Formatierung. `nach` ist der kompakte v3-Profilrohtext. Versuch-ID: 32 kleine Hexzeichen; der spätere Aufrufer muss kryptographisch zufällige IDs erzeugen.
- Separater, maximal 512 Zeichen langer Marker (geplanter Schlüssel `fieldterminal.v1.bildmigration`), nur Version, Versuch-ID und [Länge, SHA-256 UTF-16LE] der drei Rohtexte. Marker ist kein Backup. Wiederanlauf rekonstruiert den Plan aus dem exakten Manifest, prüft Marker, Zielprofil und alle deduplizierten Payloads. Die tatsächliche Entscheidung alt/neu erfolgt ausschließlich anhand exakter Rohtextgleichheit beider Primärschlüssel; unbekannter oder gemischter Stand wird nicht korrigiert. Keine Aussage über Authentizität gegen manipulierte lokale Speicher.
- `profil-bild-idb.js`: eigene DB `fieldterminal.bilder` v1, Stores `bilder` (keyPath ref.id) und `migrationen` (keyPath id). Unveränderliche Datensätze durch add, bestehender gleicher Bildinhalt nur nach exaktem Vergleich; beschädigter oder abweichender Inhalt, doppelte Versuch-ID oder Transaktionsabbruch lassen keine teilweise neue Staging-Transaktion zurück. Commit mit strict durability hint und anschließender separater Lesetransaktion. Hinweis: Browser-/OS-Dauerhaftigkeit ist keine absolute Garantie gegen Geräteausfall oder Browserbereinigung. Kein automatischer Löschpfad.

### 8.1 Kapazitäts- und Unterbrechungsvertrag (Koordinator folgt in S1b-2)

| Grenze / Fehler | Primärstand | Zulässige Reaktion |
|---|---|---|
| Keine IDB, IDB-Quote, Kollision, Transaktionsabbruch | alt | kein LocalStorage-Write |
| IDB-Commit, aber Lesebestätigung fehlt | alt | keine Markeranlage; Bestand behalten |
| IDB bestätigt, Marker fehlt oder Marker-Write scheitert | alt | keine Primärmutation; Staging und Sicherung behalten |
| Marker bestätigt, Autorisierung/Lease/Primärpaar inzwischen abweichend | alt oder fremd | abbrechen, bei unklarem Ausgang sperren; niemals fremden Stand überschreiben |
| Marker bestätigt, Profilwrite scheitert | alt oder unklar | Readback; Marker und Manifest behalten, bis Wiederanlauf eindeutig ist |
| Profilwrite bestätigt, Abschluss fehlt | neu | Wiederanlauf prüft exaktes Paar und vollständigen IDB-Bestand; Abschluss bestätigen, kein Rückschreiben des großen Altprofils |
| Marker vorhanden, altes Paar exakt | alt | Abbruch bestätigen; Manifest/Bilder behalten, nur bestätigten eigenen Marker freigeben |
| Marker vorhanden, fremdes Paar, fehlendes Manifest, defektes Bild, K5-Journal oder fehlende Lease | unbekannt | Sperre; keine Reparatur, keine Löschung |
| Marker fehlt, v3 vorhanden | neu möglicherweise | keine automatische Schreibfreigabe; reguläre v3-Referenz-/Loaderprüfung notwendig |

Der Marker muss vor dem einzigen Primärwrite tatsächlich gespeichert und zurückgelesen sein. Seine Reservierung und der tatsächliche Profilwrite sind die maßgeblichen LocalStorage-Quotenprüfungen, keine geschätzte Browserquote. Kein zusätzlicher großer LocalStorage-Backupwert und keine große Rollback-Kopie. S1b-2 implementiert die Autorisierungs-/Lease-Grenzen, Marker-Readback, Abschlussdatensatz in IDB (separates unveränderliches Objekt bzw. versionierte Schemaentscheidung), bestätigte Markerfreigabe, fault injection einschließlich Speicherquote und tatsächliche Neustartfälle. S2a bindet Loader/Lease und explizite Benutzeraktion an. Bis dahin bleibt jeder produktive v3-Schreibpfad deaktiviert.

### 8.2 Prüfung

Neue Standardtests: isolierte Plan-/Entscheidungsmatrix für 0/3/4/12 große synthetische Bilder, v1/v2, fremde/fehlende Daten, altes/neues Paar und begrenzte Markergröße; echter Chromium-IDB-Stagingtest auf abgefangener synthetischer Origin, Dokumentreload, Deduplikation, kollidierender Datensatz und atomarer Abbruch. Noch nicht ausgeführt; keine produktive Browser-/Windows-Abnahme. Die synthetische 12er-Variante ist ein Plan-/IDB-Größenfall, keine Behauptung über eine entsprechend große bestehende LocalStorage-Ablage. Geospatial-Auswahl unverändert. Kein Code in index.html oder shadow-start.js eingebunden.


## 9. S1b-2 – isolierter Schreib- und Wiederanlaufkoordinator

S1b-1 auf `e685b91`: [Standard 47594319344](https://github.com/hinokop/ShadowTerminal/actions/runs/47594319344) 165/165 inkl. beider neuen Skripte und [Geospatial 47594319371](https://github.com/hinokop/ShadowTerminal/actions/runs/47594319371) 51/51, Joblogs geprüft.

- `profil-bild-koordinator.js`: fest definierte Primärschlüssel und Marker; nur ein Profilwrite, kein Zustandswrite. Staging und Readback vor Markerreservierung. Vor/nach jeder asynchronen Grenze erneute Prüfung durch synchronen Aufrufer-Gate (Lease, Sitzung, Autorisierung) sowie exakten Vergleich beider Primärrohtexte, K5-Journal-Abwesenheit und Markeridentität. Keine erneute Autorisierung aus einem alten Promise-Ergebnis. WeakSet sperrt parallele Aufrufe auf derselben Storage-Instanz; keine Ersetzung der produktiven, originweiten Web-Lock-Lease. Der produktive Aufrufer muss die vollständige Zustands-/Profilvalidierung und die durchgehende exklusive Lease liefern. Rückgabewert bei unbestätigtem Ausgang sperrt; kein optimistisches Rollback.
- IDB-Schema vor produktivem Einsatz auf v2 erweitert: zusätzlicher Store `abschluesse` (keyPath id), additive Migration von v1 nach Prüfung der bisherigen Stores. Unveränderlicher Abschluss `{v:1,id,journal,status:'alt'|'neu'}`, gleiche Wiederholung zulässig, widersprüchlicher Abschluss abgelehnt. Separate Readback-Transaktion. Markerfreigabe nur nach bestätigtem Abschluss und erneuter Gate-Prüfung. Bei Abbruch bleibt die vollständige Rohsicherung erhalten; nur der eigene temporäre Marker darf entfernt werden. Keine Löschung von Bildern, Sicherungen oder Primärdaten.
- Wiederanlauf ohne Marker und v3 liefert ausschließlich `v3-gesondert-pruefen`, keine produktive Schreibfreigabe. Mit Marker entscheidet der bestehende exakte Vergleich alt/neu; fremde oder fehlende Daten, ungültige Marker, K5-Journal oder widerrufene Lease sperren. Wiederanlauf schreibt niemals den Primärstand neu. Ein Fehler nach erfolgreicher Markerfreigabe kann noch eine Sperrmeldung erzeugen; der nächste Start muss den tatsächlichen Stand prüfen.
- Tests: deterministische Fehler vor/nach Staging, Markerwrite, Primärwrite, Abschluss und Markerfreigabe; simulierte Quote/Unterbrechung, stale asynchrone Freigabe, fehlendes Manifest, Parallelaufruf. Echte Chromium-IDB-/LocalStorage-Regression auf synthetischer Origin mit v1→v2 Upgrade, unterbrochenem Abschluss, Dokumentreload und idempotentem bzw. widersprüchlichem Abschluss. Kein echter Geräteabsturz, keine Messung realer Browserquoten, kein vollständiger produktiver Start, keine Windows-Abnahme. Neue Tests noch nicht ausgeführt.
- Vor S2a unabhängige Gegenprüfung von S1a/S1b, insbesondere Lease- und Sperrvertrag, alte Loader, vollständige Profilvalidierung, IDB-Verfügbarkeit, Manifest-/Abschlusskonsistenz und Kapazitätsgrenzen. S2a darf nur explizite Migration und geschützten Loader auf Testkopien vorbereiten; reguläre v3-Verbraucher/Schreibpfade bleiben gesperrt, bis deren Verträge abgedeckt sind. Kein Merge ohne Freigabe.


## 10. S1-Gegenprüfung und S2a-0 – sichere Startgrenze

S1b-2 auf `8b09229`: [Standard 47596876815](https://github.com/hinokop/ShadowTerminal/actions/runs/47596876815) 167/167, alle fünf Bildspeicherskripte grün, [Geospatial 47596876793](https://github.com/hinokop/ShadowTerminal/actions/runs/47596876793) 51/51. Tatsächliche Joblogs gesichtet.

Eigenständige erneute Quellprüfung von Codec, Plan, IDB, Koordinator, deren Regressionen, K5-Profil-/Journalvertrag und Start-/Lease-Pfad. Keine unabhängige zweite Person oder Claude-Ausführung behauptet. Das getrennte Ein-Primärwrite-Protokoll ist unter den definierten Kooperationsannahmen plausibel; der Altstand bleibt exakt gesichert und die Recovery schreibt Primärdaten nicht zurück. Zwei konkrete Härtungsbefunde vor S2a:

1. **Startgrenze (blockierend für produktives v3):** Der bisherige Starter berücksichtigt nur K5-Journal und v2. Ein v1/v2-Profil mit offenem Bildmarker könnte normal geladen werden, obwohl die Migration nicht abgeschlossen ist. S2a-0 blockiert daher Marker jeder Art (auch leer/defekt), Marker-Lesefehler und v3 vor jedem produktiven Loader, auch im Altbrowser ohne Web Locks. Marker/v3 erfordern exklusiven Zugriff bei der Lease-Erkennung. Beide Journale und Rohpaare bleiben unangetastet. Normale K5-Fehlerdiagnostik für andere defekte Profile unverändert. Kein Recovery oder v3-Rendering in diesem Schritt.
2. **Versuch-ID (defensive Härtung):** Ein verwaister Abschluss unter einer neuen Versuch-ID darf nicht erst nach dem Primärwrite als Kollision auffallen. Staging reserviert die Versuch-ID über alle drei Stores in derselben IDB-Transaktion; ein existierender Abschluss blockiert auch dann, wenn das zugehörige Manifest fehlt. Neuer Browser-Negativtest.

Neue Regression `geospatial-s2a-startschutz` in beiden Testauswahlen: echter parameterloser Start mit altem Profil/Marker, v3 ohne Marker, konkurrierendem K5-Journal, leerem Marker, fehlenden Locks und Marker-Lesefehler. Prüfung auf Nichtausführung der Loader, exakte Rohpaare/Journale und normale v1-Wiederöffnung nach kontrolliertem Entfernen der Testfixtures. Kein echter Nutzerdatenzugriff. Neue CI noch nicht bestätigt; kein lokaler Lauf.

**Verbleibende Integrationsgrenzen:** S2a-1 muss Recovery vor allen produktiven Loadern unter durchgehender exklusiver Lease, vollständige Zustands-/Profilvalidierung, IDB-Verfügbarkeit, explizite Benutzerentscheidung und sichere Veröffentlichung implementieren. Der bisherige v3-Status ohne Marker ist ausdrücklich keine Schreibfreigabe. Alte Programmversionen (vor dieser Startgrenze) kennen den Bildmarker nicht; niemals parallel mit einer migrierten Profilablage betreiben. V3-Regelbetrieb, K5-Journalerweiterung, Bildverbraucher und Export erst nach vollständiger Abdeckung freigeben. Nicht produktiv migriert; kein Merge. Windows-Gate bleibt S4.


## 11. S2a-1 – Wiederanlauf am tatsächlichen Starter

S2a-0 auf `3875016`: [Standard 47648832271](https://github.com/hinokop/ShadowTerminal/actions/runs/47648832271) 168/168, [Geospatial 47648832225](https://github.com/hinokop/ShadowTerminal/actions/runs/47648832225) 52/52; tatsächliche Joblogs geprüft.

**Konkreter Integrationsbefund:** Der isolierte Plan prüfte fälschlich `zustand.v===5`. Der produktive Zustand verwendet seit #111 `version:5`, während das Profil `v` verwendet. Alle isolierten Zustandsfixtures angepasst; falscher Schlüssel wird nun explizit abgelehnt. Kein produktiver v3-Bestand war auf dem vorherigen Stand erzeugbar.

- Bestehende produktive `isValidState`-Prüfung aus index.html als gemeinsamer, vor dem Loader verfügbarer Validator extrahiert (`profil-zustand-validierung.js`); dieselben Zustandsbedingungen, Szenario-, Modul- und Statusbezüge. Bestehende Anwendung verwendet denselben Validator. Parität von Modul- und Statuslisten im Browser geprüft. Kein Schreibzugriff.
- `profil-bild-start.js`: produktive Migrationsvorprüfung mit gemeinsamer Zustandsvalidierung, engerer Profilstrukturgrenze (bereits idv=2, Dossierlisten und Sequenzobjekt; bekannte äußere Container; K5-Geometrie und exakter Bildroundtrip aus S1). Keine behauptete vollständige semantische Prüfung jedes historischen Profilfeldes; unbekannte Felder bleiben erhalten. Noch keine Benutzeraktion, keine reguläre v3-Verarbeitung.
- Start-Recovery ausschließlich bei vorhandenem Bildmarker, unter durchgehender exklusiver Web-Lock-Lease und ohne K5-Journal. Vorhandene IDB öffnen ohne Erzeugung oder Schema-Upgrade (`nurVorhanden`); Marker und Rohpaar nach Öffnung erneut prüfen. Adapter prüft den gesicherten Ausgangsstand mit tatsächlichem Zustands-/Profilvertrag vor Abschluss. Exakter alter Stand: bestätigten Abschluss speichern, nur eigenen Marker freigeben, bestehende Loader unter weiterhin exklusiver Lease starten. Exakter neuer Stand: Abschluss bestätigen, aber v3 vor jedem produktiven Loader weiter sperren. Fehlende, ungültige, widersprüchliche Daten bleiben gesperrt. Kein Primärrewrite durch Recovery.
- Neue echte file://-Browserregression `geospatial-s2a-wiederanlauf`: realer App-Zustand und Dossierbild, Alt-Recovery, ungültiger Zustand trotz formal passendem isoliertem Manifest, Neu-Recovery mit fortdauernder v3-Sperre und Neustart. Kein lokaler Lauf; neue CI ausstehend. Die alten isolierten Tests behalten synthetische Minimalzustände, jetzt mit richtigem Versionsfeld.

**Nächster Schritt:** v3-Referenzprüfung/geschützter Loader ohne allgemeine Schreibfreigabe, vollständige Verbraucher- und Profilsemantik-Inventur, danach explizite Migrationsaktion und erst nach vollständiger Integration freischalten. Keine produktive Migration oder Löschung, kein Merge. Windows-Abnahme S4.


## 12. S2a-2 – geschützter v3-Loader und Verbraucher-Inventur

S2a-1 auf `34fe118`: [Standard 47652054831](https://github.com/hinokop/ShadowTerminal/actions/runs/47652054831) 169/169, [Geospatial 47652054879](https://github.com/hinokop/ShadowTerminal/actions/runs/47652054879) 53/53; Joblogs geprüft.

- Codec `referenzen`: v3-Referenzschema, K5-Geometrie über kanonischen v2-Vergleich (keine Geometrieänderung), eindeutige Inhaltsreferenzen, gleiche ID mit abweichender Länge als Fehler. Alle Bindungen und Galerie-Metadaten bleiben erhalten.
- IDB `referenzenPruefen`: eine readonly-Transaktion, sequentielles Lesen und Prüfen jedes eindeutigen Datensatzes, keine Sammlung aller Bildrohtexte, keine Hydrierung des Profils. Fehlende/abweichende Daten sperren. Der Start benötigt dafür einmalig die Bildpayloads zur Integritätsprüfung; normale Metadaten-/Geometrieaktionen sollen später keine solchen Reads auslösen.
- `v3Laden`: tatsächliche Zustandsprüfung, gemeinsame Profilstrukturgrenze, Marker-/K5-Abwesenheit, exklusive Lease und unveränderte Primärrohtexte vor/nach den asynchronen Grenzen, bestehende IDB ohne Erzeugung/Upgrade. Ergebnis ausschließlich kompakter, losgelöster Profilwert; keine Live-Publikation. Der echte Starter unterscheidet bestätigten von unbestätigtem v3-Bestand, hält beide jedoch weiterhin vor allen produktiven Loadern gesperrt. Keine Anzeige von Bildinhalten vor Autorisierung. Auch nach erfolgreicher Neu-Recovery erfolgt diese Referenzprüfung.
- Neuer echter file://-Browserfall: vier Bindungen auf zwei eindeutige Bilddatensätze (Hauptbild, Identität, Galerie), gültiges v3, fehlender und beschädigter Datensatz, gemischtes Inline-/Referenzprofil, verweigerte Lease, Wiederöffnung nach Wiederherstellung der Testfixture. Primärrohtexte und Loadergrenze geprüft. Keine produktive Migration; lokale Ausführung nicht erfolgt.

### 12.1 Verbraucher-Inventur (Quellstand 34fe118)

| Bereich | Konkreter Verbraucher | Integrationspflicht |
|---|---|---|
| Hauptbild | index.html 2099–2146, 3660–3673: bildPfad, bildFeld, bildWaehler, bildAusDatei | explizite gebundene Referenz gegenüber statischem Fallback; asynchrone Anzeige mit Sitzungs-/Dossierprüfung |
| Identität | profil-modul.js 4831–4838 | Identitätsbild und Entfernung, gleiche Speichergrenze |
| Beziehungsansicht | index.html 4159–4172: SVG image href | eigener asynchroner SVG-Pfad; keine Objekt-URLs nach Sperre/Ansichtswechsel |
| Galerie | index.html 4236–4272: galerieZusammenfuehren, galerieZeigen, galerieBlock | Bildgleichheit nach Payload, lokale IDs/Metadaten, Thumbnail/Vergrößerung, mehrfache asynchrone Dateiabschlüsse |
| Terminal | terminal-intel.js 147–151: bilder(e), BYTES | bisherige Base64-Byteberechnung erwartet Rohtext; Referenzlänge allein reicht wegen Padding nicht; gezielter autorisierter Read oder geprüfte abgeleitete Metadaten, keine globale Hydrierung |
| Schreibaktionen | index.html 2289–2361: DOSSIER_ANGELEGT, DOSSIER_GELOESCHT, LEGENDE_BILD, DOSSIER_BILD, DOSSIER_FOTO_HINZU/ENTFERNT | Staging vor Bindung, Schutz/Revision, kein physischer Delete; Galerieentfernung separat absichern |
| Datenwechsel | index.html 2565 ff., 2815–2954, 2999–3355: PROFIL_LEEREN, profilImportKern, K5-Rohpaar, Reset | bewusste Bindungslösung, ID-Remapping nur fachlicher Felder, nicht Bildrohtext/Referenz; v3-K5-Transaktionsvertrag und keine Rückstufung |
| Portabilität | index.html 4282–4327: profilPanel, profilExportieren, profilImportieren | Profilzählung ohne Payload, selbstenthaltender Export, alte Formate unverändert importierbar |

Quellsichtung von index.html, profil-modul.js, terminal-intel.js, recherche-modul.js, arbeitsstand-modul.js, fall-modul.js, akten-modul.js, karte-modul.js, terminal-exporte.js und terminal-vfs.js. In den sieben zuletzt genannten Modulen bei der Suche nach direkten Bildfeld-/Helper-Referenzen keine Treffer; das ist kein Nachweis der Abwesenheit indirekter Verbraucher. Eine vollständige dynamische Aufruf- und Alt-Test-Inventur bleibt offen. Insbesondere K5-Profilvertrag, produktive Schreibpfade und Zugriffs-/Sitzungsgeneration müssen vor Freigabe weiterhin angepasst werden.

**Nächstes Gate:** S2a-3 v3-K5-Schema-/Transaktionsvertrag mit expliziter Versionstrennung und kompaktem Rohpaar, anschließend Bildverbraucher und kontrollierter Migrationszugang. Keine v3-Schreibfreigabe, keine Löschung, kein Merge. Windows-Gate S4.


## 13. S2a-3 – kompakter v3-K5-Transaktionsvertrag

S2a-2 auf `23e6278`: [Standard 47657336398](https://github.com/hinokop/ShadowTerminal/actions/runs/47657336398) 170/170, [Geospatial 47657336390](https://github.com/hinokop/ShadowTerminal/actions/runs/47657336390) 54/54; Joblogs geprüft.

- Gemeinsames Referenzschema und Bindungsinventar im K5-Profilkern; Bildcodec verwendet dieselbe Prüfung. K5-Geometrien können explizit in v3 vorbereitet werden, ohne Rückstufung auf v2. Der bisherige Loader `laden` bleibt v1/v2 vorbehalten.
- Neues Journalformat **v3** ausschließlich für v3→v3-Rohpaare; kompakte Feld-/Fingerprint-Kodierung und Quotenreservierung wie K5-Journal v2, keine v1-Sicherung und keine eingebetteten verwalteten Bildrohtexte. v1/v2-Transaktionen behalten ihre bisherigen Journalversionen. Keine Migration in v3 oder Rückstufung über K5; geteilter Zugriff und Standardaufrufe ohne v3-Opt-in bleiben gesperrt.
- `journalVorbereiten`: rein lesende, exakte Rekonstruktion beider Rohpaare zur späteren asynchronen Recovery-Vorprüfung. Bei v3 sind alle Referenzen aus beiden Seiten (auch entfernte Bindungen) zu bestätigen. Widersprüchliche Längen unter gleicher ID, offene Bildmigration, fremdes Rohpaar oder falsche Journalversion blockieren. `wiederanlauf` prüft nochmals das tatsächliche Paar und Journal vor Rücknahme. Altjournale v1/v2 bleiben lesbar.
- Synchroner v3-Kern erfordert ausdrücklich `{v3:true,bilderGueltig}` mit synchroner Bestätigung des zuvor verifizierten Referenzinventars. Das ist eine Aufrufergrenze, **keine selbständige IDB-Prüfung oder Autorisierung**. Der kommende produktive Aufrufer muss exklusiven Lock, Sitzungsfreigabe, gültige aktuelle Referenzmenge sowie vorab gestagte neue Daten sicherstellen. Bei Recovery muss er erst die Union aus dem lesenden Plan in IDB prüfen, danach exakt denselben Journal-/Rohstand bestätigen und erst dann die Rücknahme freigeben. Kein physischer Delete, kein globaler Bildread bei normalen Metadatenaktionen.
- Zonenanlage/-bearbeitung und Zonenimport in einen explizit freigegebenen v3-Zielbestand erhalten v3; portabler Zonenimport bleibt v1/v2 als Quelle. Neue isolierte Regression in beiden Auswahlen: Versionsgrenzen, Referenzschema, Journal-Union, alle vier Primär-Zwischenstände, Quotenfehler, Zonen- und Importparität. Keine lokale Testausführung. Keine produktive v3-Schreibfreigabe, kein Merge.

Nächstes Gate: produktiver v3-K5-Recovery-Adapter mit exakter asynchroner Inventarprüfung und anschließend gezielte Bildauflösung/Sitzungswiderruf; vollständige Verbraucher-/Schreib-/Exportintegration vor expliziter Migration. Windows-Abnahme weiterhin S4.


## 14. S2a-4 – v3-K5-Wiederanlauf mit tatsächlicher IDB-Prüfung

S2a-3 auf `15da267`: [Standard 47661143756](https://github.com/hinokop/ShadowTerminal/actions/runs/47661143756) 171/171, [Geospatial 47661143911](https://github.com/hinokop/ShadowTerminal/actions/runs/47661143911) 55/55; tatsächliche Joblogs geprüft.

- `profil-bild-start.js:v3Wiederanlauf` rekonstruiert das vorhandene K5-v3-Journal ausschließlich lesend, prüft beide produktiven Zustände und beide kompakten Profilstrukturen einschließlich kanonischer Geometrie, öffnet ausschließlich vorhandene IDB v2. Bildmigration und K5-Journal dürfen nicht gleichzeitig aktiv sein. Vor/nach DB-Öffnung und nach der Unionprüfung werden Lease, Marker-Abwesenheit, exakter Journalrohtext und beide aktuellen Primärrohtexte bestätigt. Die synchron bestätigte Union beider Seiten ist der einzige an K5 übergebene Bildbestand.
- Rücknahme über den bestehenden K5-Mechanismus; abschließender exakter Readback des alten Paars und Journal-Abwesenheit. Keine Bildlöschung, keine Rückstufung, kein neues IDB-Schema. Die IDB-Prüfung und LocalStorage-Rücknahme sind keine gemeinsame atomare Transaktion; kooperierende Dokumente müssen die exklusive Lease halten, keine parallelen nichtkooperierenden Speicheränderungen. Eine spätere physische Bereinigung muss auch Journalreferenzen berücksichtigen.
- Tatsächlicher Starter führt bei v3 und vorhandenem K5-Journal den Adapter unter exklusiver Web-Lock-Lease vor dem v3-Preloader aus. Fehler blockieren den normalen Loader mit separater Diagnose. Auch ein erfolgreich zurückgenommener und verifizierter v3-Bestand bleibt vor der produktiven Anwendung gesperrt. Alte v1/v2-Pfade unverändert.
- Neue file://-Browserregression in beiden Auswahlen: echtes App-Rohpaar, zwei in IDB gestagte Bildreferenzen, echtes K5-v3-Journal aus dem synchronen Kern auf Test-Speicheradapter, vier Kombinationen der Primärstände, fehlende nur im Altstand gebundene Payload, konkurrierender Migrationsmarker, widerrufene Freigabe über DB-Öffnung. Exakte Rücknahme und gesperrter normaler Loader geprüft. Keine echte Geräteausfallmessung, kein lokaler Lauf; neue CI ausstehend.

**Nächstes Gate:** S2b-1 gezielte IDB-Bildauflösung mit Sitzungs-/Bindungsrevision und Widerruf, danach UI-/Terminal-Verbraucher und Schreibaktionen; explizite produktive Migration erst nach vollständiger Integration. Kein Merge, keine produktive Datenmigration, Windows-Abnahme S4.


## 15. S2b-1 – gezielte Bildauflösung und Widerrufsvertrag

S2a-4 auf `0dbfa9f`: [Standard 47664121941](https://github.com/hinokop/ShadowTerminal/actions/runs/47664121941) 172/172, [Geospatial 47664121952](https://github.com/hinokop/ShadowTerminal/actions/runs/47664121952) 56/56; tatsächliche Joblogs geprüft. S2a damit CI-bestätigt.

- IDB `bildLesen`: genau ein Schlüssel in readonly-Transaktion, vollständige Datensatzprüfung nach Transaktionsabschluss, keine globale Hydrierung. `bildQuelle`: nur vorhandene DB, vor/nach Öffnung und nach Read Freigabe prüfen, Verbindung im finally schließen. Keine Änderung des Schemas, keine Bildlöschung.
- `profil-bild-aufloesung.js`: getrennte, widerrufbare Verbraucher-Slots, fachliche Selektoren portrait/identitaet/galerie, vom Aufrufer bestätigte aktuelle Bindung und Revision, explizite Freigabe vor und nach asynchroner Quelle. Ersetzung eines Slots invalidiert den alten Abruf; verspätete Ergebnisse dürfen weder neuen Inhalt überschreiben noch den neuen Slot leeren. Kein persistenter oder globaler Payloadcache. Ergebnis-Promise enthält keinen Bildrohtext; synchrone Senke erhält entweder verifizierten JPEG-Data-URL-Rohtext oder bisherige Terminal-BYTES-Berechnung inkl. Padding. Bewusste Beibehaltung von Data-URLs, keine Objekt-URL-Lebensdauer oder neue JPEG-Decoderpflicht. Kein Fallback bei defekten Referenzen.
- `entfernen`/ `widerrufen`: aktive Handles vor synchroner Leerung entziehen, laufende Ergebnisse verwerfen, bereits dargestellte Senken leeren. Die Anwendung muss **aktiv** bei Logout/Sitzungsende, Dossiersperre, Datenwechsel, Ansichtswechsel und Fremdstand widerrufen bzw. Slots entfernen; ein bloßer Freigabe-Callback löscht keinen bereits dargestellten DOM-Inhalt. Aufrufer müssen synchrone, zuverlässige und nicht reentrant mutierende Setz-/Leerfunktionen liefern. JS-Speicherfreigabe ist keine garantierte physische Löschung; bereits kopierte Inhalte können nicht zurückgerufen werden. Der Resolver ist ein Anwendungsvertrag, keine Sicherheitsgrenze gegen Skripte mit direktem Origin-/IDB-Zugriff.
- Neue Node-Regression für Revision, ersetzte Slots, verspätete Ergebnisse, expliziten Widerruf, korrupte Payload und Byteberechnung; Chromium-IDB-Regression mit tatsächlichen Einzelzugriffen, DOM-/Metadatensenke, Widerruf vor Read und fehlenden/beschädigten Datensätzen. Beide in Standardauswahl, Geospatial-Auswahl unverändert. Kein lokaler Lauf.
- Modul als definitions-only Skript eingebunden; keine produktive Instanz, kein v3-Regelbetrieb und keine Änderung bestehender v1/v2-Verbraucher. Pro Abruf eine kurze DB-Verbindung als konservativer Anfang; Verbindungspooling erst nach Verbraucher- und Lastprüfung.

**Nächstes Gate:** S2b-2 produktive Verbraucheradapter für Hauptbild/Identität/Galerie/SVG und terminalseitige Bildmetadaten, mit explizitem Lebenszyklus-Widerruf. Danach Bildstaging und Transaktionsbindung. Migration erst nach vollständiger Integration; kein Merge, keine Windows-Abnahme in diesem Zwischenstand.


## 16. S2b-2a – visuelle Verbraucher und Lebenszyklus

S2b-1 auf `9d45f0c`: [Standard 47666861039](https://github.com/hinokop/ShadowTerminal/actions/runs/47666861039) 174/174, [Geospatial 47666861017](https://github.com/hinokop/ShadowTerminal/actions/runs/47666861017) 56/56; tatsächliche Joblogs geprüft.

- GUI-Adapter in index.html für Hauptbild, Identitätsbild (bestehender profil-modul-Aufruf), Galerie-Thumbnail/-Dialog und SVG-Beziehungsansicht. v3-eigene Bindung erzeugt fachlichen Selektor; keine implizite Stringkonvertierung oder statischer Fallback bei defekter Referenz. v1/v2-Pfade unverändert, statische Szenariobilder bleiben Pfade. Kein globaler Payloadcache.
- Auflösung startet erst nach synchroner DOM-Einfügung. Slots sind pro Element und Bereich main/dialog getrennt. Freigabe erfordert aktives autorisiertes v3-Profil, exklusive Lease, keine Fremd-/Speichersperre oder Journale, zulässige Identität bzw. zugängliches und ungesperrtes Dossier. Galerie-ID muss eindeutig sein. Widerruf bei Modulrender, Dialogwechsel/-schluss, Sperre/Abmeldung, Datenwechsel, Bildaktionen, Dossierlöschung/-sperre, Store-Sperre und fremden Primär-/Journalzugriffen; Wiederfreigabe rendert v3-Ansicht neu. Bereits gesetzte src/href werden entfernt. Keine physische Löschgarantie.
- Echte file://-Browserregression mit tatsächlich gestagten Bilddaten und **ausschließlich testseitig** eingesetztem Live-v3-Objekt unter exklusiver Lease, HTML/SVG/Identität/Galerie, Sperre/Widerruf/Dialog, exakte unveränderte Primärrohtexte. Kein produktiver v3-Loader, keine Freischaltung von v3-Aktionen. Test verwendet akzeptierte synthetische JPEG-Data-URL-Texte; keine visuelle JPEG-Decodierungsabnahme. Neuer Test in beiden Auswahlen, kein lokaler Lauf.
- S2b-2 bewusst geteilt: Terminal-Readpfad benötigt eigenen asynchronen Ausgabevertrag mit Terminal-/Sitzungsgeneration und Schutz der bereits gelesenen Ausgabe; folgt in S2b-2b. Vollständige Integration der v3-Schreibgrenzen und dynamische Verbraucherprüfung bleiben offen. Keine produktive Migration, Löschung oder Merge; Windows-Abnahme S4.


## 17. S2b-2b – Terminal-Bildmetadaten

S2b-2a auf `e983523`: [Standard 47669271818](https://github.com/hinokop/ShadowTerminal/actions/runs/47669271818) 175/175, [Geospatial 47669271875](https://github.com/hinokop/ShadowTerminal/actions/runs/47669271875) 57/57; tatsächliche Joblogs geprüft.

- `INTEL.readFileAsync` am asynchronen Dateianbieter: v3-Blatt `/intel/dossiers/<typ>/<id>/images` löst ausschließlich die aktuellen Bindungen des Dossiers sequentiell auf, verwendet den S2b-1-Resolver im BYTES-Modus, übernimmt unverändert englische Spalten und Metadaten. Keine Bildrohtexte im Terminal, kein Teilresultat bei fehlendem/defektem Datensatz. Standard v1/v2 weiterhin über synchronen Anbieter.
- Ephemere Abhängigkeit `bildstand` enthält Dossier, Bild-/Sitzungsrevision, Shell-Version und eigene Konsolengeneration. Bestehende Schutzfilter prüfen die Abhängigkeit unmittelbar vor Ausgabe und im Scrollback; Pipelines übernehmen sie über ihren vorhandenen Abhängigkeitsvertrag (dynamische Pipeline-Abnahme noch offen). Globaler Bildwiderruf und Konsolenschluss invalidieren alte Ergebnisse und bereinigen den Scrollback. Kein neues persistentes Herkunftsformat.
- Kein Bildpayload-Read für synchrones stat/readdir: v3-images-Dateigröße ist ohne Auflösung unbekannt (null; ls-Langformat zeigt '-'). Das ist eine bewusste vorläufige Abweichung vom exakten virtuellen Dateibytewert; Größenfilter/-statistik und gezielte asynchrone Langformatberechnung sind vor Gesamtfreigabe zu prüfen. Synchrones readFile und Versand für v3-images explizit verweigert, bis S2c die dauerhafte Herkunft/Exportgrenze klärt. Keine Änderung der v1/v2-Semantik; keine Umgehung durch persistente Kopie.
- Neuer file://-Browserfall mit ausschließlich testseitigem v3-Objekt, tatsächlicher IDB, zwei selektiven Reads, null Reads bei Listing, BYTES-Parität, Scrollback-Widerruf, Konsolengeneration, verweigerte Dossierfreigabe, unterbrochener Abruf und unveränderte Primärrohtexte. Test nutzt den echten asynchronen Dateianbieter, keine vollständige interaktive Shell-/Pipeline-Abnahme; kein lokaler Lauf.
- Nächste Schritte S2b-3: immutable Einzelbildstaging, bestätigtes Inventar und transaktionale Bindung; danach produktive Mutations-/Exportintegration und Prüfung aller verbleibenden Terminal-Verbraucher. Keine produktive Migration oder v3-Freigabe, kein Merge.


## 18. S2b-3a – unveränderliches Bildstaging und transaktionaler Schreibkoordinator

S2b-2b auf `9957c9a`: [Standard 47672438265](https://github.com/hinokop/ShadowTerminal/actions/runs/47672438265) 176/176, [Geospatial 47672438067](https://github.com/hinokop/ShadowTerminal/actions/runs/47672438067) 58/58; tatsächliche Joblogs geprüft.

- IDB `bilderStaging`: deduplizierter Batch, atomare readwrite-Transaktion mit strict durability, add statt put, Übereinstimmung des vollständigen Rohtexts bei gleicher Referenz. Unbekannte oder beschädigte Bestandsdatensätze werden niemals überschrieben. Nach Commit unabhängiger Einzelreadback jedes gestagten Datensatzes; Ergebnis nur Referenzen. Kein Migrationsmanifest für normale Bildoperationen, keine Schemaänderung und keine Löschung.
- `profil-bild-schreiben.js`: initialisiert privates Inventar ausschließlich aus vollständig verifiziertem v3-Rohpaar und tatsächlicher IDB. Je Schreibauftrag genaue Ausgangs-/Zielrohtexte, Zustand-/Profilvalidierungs-Callback, Sitzung/Lease- und Aktionsfreigabe, Marker-/Journal-Abwesenheit und Snapshot-Gleichheit vor/nach asynchronem Staging. Neue Referenzen müssen als verifizierte Payloads vorliegen; nicht gebundene Payloads sind verboten. K5-v3-Journal erhält die bestätigte Union einschließlich entfernter Referenzen. Nach bestätigtem Commit wird das private Inventar auf den neuen Bestand umgestellt.
- Metadatenänderungen und reine Bindungslösung lesen keine Bildpayloads. Physisch erhaltene, aber nicht mehr gebundene Daten dürfen nur mit erneut vorgelegtem und exakt bestätigtem Rohtext wieder gebunden werden. Bewusst konservativ: ein abgebrochener Stage kann ungebundene Datensätze hinterlassen; keine automatische Bereinigung. Der Inventarvertrag setzt voraus, dass alle kooperierenden Schreiber und spätere Bereinigung die exklusive Lease respektieren. Externe Manipulation der IDB ist damit nicht atomar ausgeschlossen.
- Noch keine produktive Instanz: Aufrufer muss tatsächliche vollständige Zustand-/Profilsemantik, Autorisierung, gemeinsame zentrale Schreibserialisierung, Widerruf sowie Live-Publikation erst nach bestätigtem Rohpaar bereitstellen. Fehler mit unbestätigtem Ausgang sperren den Koordinator; K5 übernimmt seine eigene Rücknahme. Keine unabhängige Kompensation. S2b-3 bewusst in Speicherkern (a) und produktive detached Aktionsplanung/Integration (b) geteilt.
- Neue Chromium-IDB-Regression in beiden Auswahlen: Einzel-/Batchstaging, fehlende/ungebundene Payload, Austausch, Metadaten/Entfernung ohne Payloadread, Wiederbindung, Quotenfehler mit Rücknahme, Widerruf, erhaltene Alt-Payloads, Batchabbruch bei korruptem Bestand und verweigerte Inventarinitialisierung. Simulierter LocalStorage-Adapter für Quotenfehler, tatsächliche IDB; kein lokaler Lauf, keine Geräteausfallmessung.

**Nächstes Gate:** S2b-3b detached Bildaktionsplanung für Dossier-/Identitätsbilder und Galerie (inkl. Log/Sequenz), anschließende zentrale Schreib- und Publikationsgrenze. Dossieranlage/-löschung, allgemeine v3-Schreibpfade, Export und Windows-Abnahme bleiben offen. Keine produktive Migration, keine Löschung, kein Merge.


## 19. S2b-3b – detached Bildaktionsplanung

S2b-3a auf `80415a8`: [Standard 47675478546](https://github.com/hinokop/ShadowTerminal/actions/runs/47675478546) 177/177, [Geospatial 47675478551](https://github.com/hinokop/ShadowTerminal/actions/runs/47675478551) 59/59; tatsächliche Joblogs geprüft.

- `profil-bild-aktion.js`: reine Vorbereitung von DOSSIER_BILD, LEGENDE_BILD, DOSSIER_FOTO_HINZU und DOSSIER_FOTO_ENTFERNT aus exakten detached v3-Rohtexten, expliziter Ziel-/Zeit-/Validierungsgrenze, Referenzen statt Bildrohtexte, getrennte neue Datensätze. Beibehaltung der bisherigen deutschen Logdetails, KB-Näherung, Galeriezeit/-beschriftung, 60er-Grenze und Kennungsvergabe. Mehrdeutige/ungültige Galeriekennungen und gesperrte Ziele verweigert; Entfernung löst nur Bindungen. Kein Live- oder Speicherzugriff im Planer.
- `bildAktionsplanV3` verwendet die tatsächlichen Anwendungshilfen für Zielauflösung, K5-Protokollzähler, Logbegrenzung und Profilspiegelung. Semantische Validierung ist weiterhin nur eine Teilgrenze; tatsächlicher Live-/Rohstand und vollständige Profilsemantik sind vor späterer Freigabe vom zentralen Aufrufer zu bestätigen.
- `ausfuehren` koppelt den vorbereiteten Plan an den S2b-3a-Schreiber. Publikation nur nach dessen Erfolg, exaktem Zielpaar und erneuter synchroner Freigabe. Der Aufrufer muss über alle awaits den Live-Ausgangsstand und Autorisierung prüfen sowie sämtliche anderen Schreiber serialisieren; bestätigte Speicherung mit gescheiterter Publikation führt zur Sperrdiagnose, keine eigenmächtige Rückschreibung. Noch keine produktive Instanz.
- Zusätzliche Fail-closed-Grenzen: v3 darf vor vollständiger Integration weder durch normalen dispatch noch durch Store.save/profilSpeichern geschrieben werden. v1/v2 unverändert. Keine Freigabe des v3-Loaders oder einer Migration.
- Isolierte Node-Regression in beiden Auswahlen: Austausch, Identität, Galerie-ID/-Grenzen, Entfernung, gesperrtes Ziel, Logsequenz, unveränderte Ausgangsrohtexte, exakte Publikationsgrenze. Testprotokoll-Callback simuliert Anwendungslog; noch keine echte App-/IDB-End-to-End-Aktionsabnahme. Kein lokaler Lauf.

**Nächstes Gate:** S2b-3c zentrale Live-Schreib-/Publikationsserialisierung unter exklusiver Lease, echte App-Aktionsregression und übrige Mutationspfade (Dossieranlage/-löschung, allgemeine v3-Metadaten). Anschließend S2c Export/Import und produktive Migration erst nach vollständiger Integration. Kein Merge oder physische Löschung.


## 20. S2b-3c – begrenzte Live-Bildaktionsgrenze

S2b-3b auf `e200d62`: [Standard 47678402986](https://github.com/hinokop/ShadowTerminal/actions/runs/47678402986) 178/178, [Geospatial 47678402976](https://github.com/hinokop/ShadowTerminal/actions/runs/47678402976) 60/60; tatsächliche Joblogs geprüft.

- Vier vorbereitete Bildaktionen über zentralen dispatch bei v3 geroutet. Exklusive Lease, Sitzung, Speicher-/Fremdstand, Journal-Abwesenheit, exaktes Live-/Primärrohtextpaar, Bildziel und Revision geprüft. Ein laufender Auftrag blockiert weitere Aufträge; alle übrigen v3-dispatch- und Legacy-Speicherpfade weiterhin gesperrt. Kein produktiver v3-Start.
- Privater, lazily initialisierter Schreibkoordinator bleibt nach bestätigten Änderungen erhalten; Sperre, Abmeldung, Fremdstand und Store-Sperre invalidieren seine Epoche und sein Inventar. Keine erneute Vollprüfung pro regulärer Bildänderung. Vor Veröffentlichung exakt bestätigtes Zielrohtextpaar und unveränderter Live-Ausgang; nur Bilder/Galerie/Log und bestehende Profilspiegelung übernehmen, Live-Readback prüfen, Store bestätigen, Bild-/Terminalausgaben widerrufen und neu rendern. Unbestätigte Übernahme sperrt die Sitzung ohne unabhängige Rückschreibung.
- Dateiwähler prüfen Sitzungs-/Bindungsrevision und noch verbundenes Eingabeelement nach asynchroner Konvertierung. Galerie-Mehrfachauswahl wartet bei v3 auf die bestätigte Einzelaktion, aktualisiert nur die eigene erwartete Revision und bricht bei Fehler/Widerruf ab. Keine Änderung der v1/v2-Abfolge. Weitere UI-Auftragskontexte (z.B. Ansichtswechsel innerhalb einer Galerie-Serie) vor Freigabe prüfen.
- Neuer file://-Browserfall in beiden Auswahlen mit ausschließlich testseitig installiertem v3-Roh-/Live-Paar, realer IDB und LocalStorage, tatsächlichem dispatch, Vorab-Live-Unverändertheit, paralleler Ablehnung, Austausch, Galerie, Identität, Bindungslösung, simuliertem Quotenfehler und Widerruf. Keine tatsächliche produktive Migration; kein lokaler Lauf.
- Noch offen: alle sonstigen v3-Aktionen und direkten Schreibstellen, insbesondere Dossieranlage/-löschung, allgemeine Metadaten, Auth-Protokoll, Reset/Import/Export, vollständige Profilsemantik und dynamische Terminalparität. Die begrenzte Grenze ist absichtlich nicht als vollständig nutzbarer v3-Modus freigegeben.

**Nächstes Gate:** S2b-3d Dossieranlage/-löschung und gemeinsame detached Mutationsgrenze; danach übrige Schreibpfade und S2c. Kein Merge oder physische Löschung.


## 21. S2b-3d – Dossieranlage und -löschung

S2b-3c auf `82bbf05`: [Standard 47681097716](https://github.com/hinokop/ShadowTerminal/actions/runs/47681097716) 179/179, [Geospatial 47681097667](https://github.com/hinokop/ShadowTerminal/actions/runs/47681097667) 61/61; tatsächliche Joblogs geprüft.

- Bestehende DOSSIER_ANGELEGT/-GELOESCHT-Kerne auf expliziten Zustand/Profil parametrisiert, gemeinsame Registervergabe mit detached Bestand und Stempel. Legacy-Default bleibt Live-Objekt; v3-Plan konvertiert optionales Lichtbild in Datensatz plus Referenz vor dem Handler, prüft Zielprofil und Zustand und verwendet dieselbe transaktionale Publikationsgrenze wie Bildaktionen. Kein Live-Schreibzugriff vor Commit.
- Dossierlöschung entfernt eigene Entität, eigene Kanten, Bilder-/Galerie-/Koordinatenbindungen und Fall-Dossier-Zuordnungen wie zuvor; gesperrte v3-Dossiers nicht löschbar. Physische Bilddaten bleiben erhalten. Bestehende sonstige Verweise (z.B. Pin/Zone) werden nicht eigenmächtig gelöscht oder umgehängt.
- Bewusste v3-Erweiterung: profilinterne `seq.dossierP/O/L` als Höchststand neuer/verlorener Kennungen; zusätzliche Reservierung vorhandener strukturierter Kennungen aus Zustand/Profil (exakte Schlüssel und Stringwerte). Neue Dossiers dürfen nicht unbemerkt frühere Kennungen übernehmen und dadurch alte Referenzen reaktivieren. Grenze <9000; Altbestand ohne erhaltene Kennung oder nur eingebettete Freitextreferenz ist dadurch nicht vollständig abgedeckt. Export/Import muss diese Sequenzwerte erhalten bzw. zusammenführen (S2c). v1/v2-Kennungsvergabe bleibt unverändert.
- Echter file://-Browserfall in beiden Auswahlen mit testseitig installiertem v3-Paar, realer IDB/LocalStorage, Dossieranlage mit Bild/Register/Koordinate, Galerie, ungültigem Bild, simuliertem Quotenfehler bei Löschung, unverändertem Paar nach Rücknahme, Löschung der Bindungen, erhaltenen Payloads, Kennungsreserve und verweigerter Standarddossierlöschung. Kein lokaler Lauf.
- Produktiver v3-Start weiterhin geschlossen. Allgemeine Aktionen, direkte Schreibstellen, vollständige Profilsemantik, Referenzbereinigung und Terminalparität bleiben offen. Keine automatische physische Löschung, keine Migration, kein Merge.

**Nächstes Gate:** S2b-4 Bestandsaufnahme und Umstellung der übrigen v3-Mutationen auf die gemeinsame Grenze, einschließlich Auth-/Navigationszustand, Karten-/Metadaten und direkten Speicherzugriffen; danach S2c portable Formate.


## 22. S2b-4a – Zustandsaktionen und weitere Schreibstellen

S2b-3d auf `a1bec80`: [Standard 47684912018](https://github.com/hinokop/ShadowTerminal/actions/runs/47684912018) 180/180, [Geospatial 47684911977](https://github.com/hinokop/ShadowTerminal/actions/runs/47684911977) 62/62; tatsächliche Joblogs geprüft.

- Navigation, aktive Identität, Profiltexte, AUTH_EREIGNIS (ausschließlich bei freigegebener aktiver Sitzung) und IMPORT_ABGELEHNT in gemeinsame detached Aktions-/Schreibgrenze aufgenommen. Bestehende Handler parametrisiert; Navigationsseiteneffekt (Karte verlassen) erst nach Commit. Exakte Publikation der geänderten Felder, Logzähler/-begrenzung und Profilspiegelung, keine Bilddatensätze für Metadatenaktionen. Bild-/Terminalwiderruf bei Navigation und Identitätswechsel, leichte Aktualisierung für Profiltexte.
- Autosave v3 löscht Entwurf erst bei bestätigtem Auftrag und nur wenn unverändert; abgelehnter Auftrag erhält den Entwurf. Keine parallele Textspeicherung desselben Felds. Weitere Koordinierung von Blur/Navigation, Sperre und Abmeldung einschließlich ausstehender Auth-Ereignisse noch offen; kein produktiver Start. Zustand-/Profilexport bei v3 explizit verweigert, bis S2c portable Ausgabe bereitstellt (kein versehentlicher Referenzexport).
- Neue file://-Regression in beiden Auswahlen mit testseitig installiertem v3-Paar, realer IDB/LocalStorage, Navigation, Identität, Textspiegelung, No-op, mehrteiliger Logeintrag, fehlerhaftem Auth-Auftrag, unveränderten Bildbindungen und Quotenrücknahme bei erhaltenem Entwurf. Kein lokaler Lauf.
- Bestandsaufnahme (Stand a1bec80, aktuelle Quellstellen): index.html ACTIONS (2274 ff.) enthält noch Dossier-Metadaten/Notizen/Sichtungen, Verbindungen, Pins/Zonen, Ausgänge, Kartenbereinigung, Reset/Import, Arbeitssicherung. Direkte Primärpfade Store.wiederherstellen (1148), k5/Import-Helfer (3332 ff.), dokZeile (3768 ff.), Initialisierung/Authentifizierungsfolge (5368 ff.) separat prüfen. profil-modul.js arbeitsProfilSpeichern (22 ff.) und terminalXmppProfil/terminalXmppSpeichern (2441 ff.) ändern live vor Save. karte-modul.js kpAufraeumen und Startpersistenz (2620 ff.) sowie Fristaktionen; recherche-modul.js rchSchreiben (72 ff.), Beleg-/Dateioperationen (138 ff., 212 ff.); fall-modul.js xSchreiben (31 ff.) mutiert Forschung live. Separate Schlüssel ERK/AUTH/DIENSTE/Kartenwahl/AK_EINGANG und VFS-/Dokument-/Recherche-IDB auf Abhängigkeiten prüfen; unabhängige Schlüssel nicht pauschal in Primärjournal zwingen.
- S2b-4 bewusst paketiert: b Dossier-/Kartenmetadaten und Sperren mit Post-Commit-UI; c direkte Profil-/Fall-/Recherche-/XMPP-Schreibstellen und übrige Lifecycle-Pfade, ggf. weitere Teilpakete nach Befund. Bis vollständiger Freigabe bleiben übrige v3-dispatch-Aktionen gesperrt. Direkte Live-Mutationen außerhalb dispatch sind noch keine vollumfänglich geschlossene Grenze. S2c portable Formate danach, keine produktive Migration, kein Merge.


## 23. S2b-4b1 – Dossiermetadaten, Sperrung und eigene Zonen

S2b-4a auf `86f8569`: [Standard 47687814496](https://github.com/hinokop/ShadowTerminal/actions/runs/47687814496) 181/181, [Geospatial 47687814477](https://github.com/hinokop/ShadowTerminal/actions/runs/47687814477) 63/63; tatsächliche Joblogs geprüft.

- Detached Handler für Dossieröffnung, Status, Kurzlage, Koordinaten und Sperrung sowie die fünf bestehenden OZONE-Aktionen an die gemeinsame v3-Transaktion angebunden. Status/Register/Stempel/Kurzlage verwenden vorhandene Fachlogik. Kartenprotokoll einschließlich eventzeitlicher Zonen-Schutzbindung und Koordinatenprotokoll wird im Zielpaar mitgespeichert. Ansichtsauswahl, Terminal-Schutz und Archivwiderruf erst nach bestätigter Live-Publikation; gesperrte Ziele bleiben für Änderungen gesperrt. Dossieröffnung zeigt auch ein gesperrtes Dossier als gesperrt an.
- Bewusste Zwischenstandsgrenzen: v3-Entsperrung erst nach gemeinsamer geprüfter Auth-Grenze für GUI und Terminal-sudo; bisheriger synchroner Notiz-Rollbackpfad verweigert v3 explizit, bis asynchrone Aufrufer integriert sind. Kartenprotokoll-Verfall beim Rendern unter v3 ausgesetzt, bis als eigene bestätigte Transaktion umgesetzt. Zonenänderungen mit expliziter neuer gesperrter/unbekannter Dossierbindung abgelehnt. v1/v2-Pfade bleiben erhalten.
- Neue file://-Regression in beiden Auswahlen mit Test-v3-Paar, realer IDB/LocalStorage, Status/Kurzlage/Position, Zonenanlage/-änderung mit Kartenprotokoll, Quotenrücknahme bei Sperrung, bestätigter Sperrung, verweigerten Folgemutationen/Entsperrung, Öffnung gesperrten Dossiers und unveränderten Bildbindungen. Kein lokaler Lauf.
- S2b-4b2: Pins, Sichtungen, Verbindungen und Notizen samt asynchronen GUI-/Terminal-Aufrufern; Entsperrung und komplexe Dossierbearbeitung/Geometrieeditor-Commit separat prüfen. Vollständige Profilsemantik, übrige direkte Schreibstellen, portable Formate und produktiver v3-Start bleiben offen. Keine Migration/Löschung, kein Merge.


## 24. S2b-4b2 – Pins, Sichtungen, Verbindungen und Notizen

S2b-4b1 auf `007b74d`: [Standard 47690661222](https://github.com/hinokop/ShadowTerminal/actions/runs/47690661222) 182/182, [Geospatial 47690661224](https://github.com/hinokop/ShadowTerminal/actions/runs/47690661224) 64/64; tatsächliche Joblogs geprüft.

- Bestehende Pin-, Sichtungs-, Verbindungs- und Notizhandler für detached Zustand/Profil parametrisiert; zugehörige Kartenprotokolle, Fall-Pin-Bindungen, Sichtung-Pin-Paarung, Sequenzen und Protokolle im Zielpaar. Publikation erhält bestehende Pin-Objekte, löscht Entwürfe erst nach Bestätigung und nur bei unverändertem Entwurf. Neue Pinpositionen/Bindungen und Zähler geprüft; gesperrte Ziele verweigert. Bestehende Sichtungsnummernsemantik bleibt erhalten.
- Notizlöschung in GUI und Terminal wartet auf bestätigten v3-Commit; synchroner Legacy-Notizschreiber bleibt für v3 gesperrt. Terminal-Anhängen (echo/Umleitung) und Exportkennung SICHTUNG_KENNUNG benötigen noch Prüfung des vollständigen asynchronen Aufrufpfads. Karten-/Terminal-Aufrufer, die sofortige Zustandsänderung erwarten, bleiben als gesonderte Integrationsaufgabe; keine vollständige Pipeline-Abnahme behauptet.
- Neuer file://-Browserfall in beiden Auswahlen: Pin/Sichtungspaarung, Bewertung/Entfernung, Verbindung, Notiz, Quotenrücknahme, asynchrone Notizlöschgrenze, gesperrtes Ziel und unveränderte Bildbindungen. Kein lokaler Lauf.
- Nächste Schritte: S2b-4b3 Aufruferparität, Entsperrung, komplexe Dossierbearbeitung/Geometrieeditor, verbleibende Kartenaktionen; anschließend direkte Profil-/Fall-/Recherche-/XMPP-Pfade und Lifecycle. Produktiver v3-Start, portable Formate und V5 offen. Kein Merge, keine Migration oder physische Löschung.


## 25. S2b-4b3a – Entsperrfreigabe und Terminal-Aufrufer

S2b-4b2 auf `eabee0d`: [Standard 47695044803](https://github.com/hinokop/ShadowTerminal/actions/runs/47695044803) 183/183, [Geospatial 47695044816](https://github.com/hinokop/ShadowTerminal/actions/runs/47695044816) 65/65; tatsächliche Joblogs geprüft.

- Gemeinsame v3-Entsperrgrenze für GUI und Terminal-sudo: gespeicherte Zugangskennung (kein In-Memory-Fallback), exaktes Ausgangspaar, Dossier, exklusive Lease, Sitzungs-/Bildrevision, Credential-Rohtext vor/nach asynchronem Hash prüfen. Privates WeakMap-Token, einmaliger Verbrauch bei Zielprüfung, 30 Sekunden Gültigkeit; fremdes, veraltetes oder wiederholtes Token abgelehnt. Kein Kennwort im Auftrag/Log. Entsperrung und Log als gemeinsame Transaktion. Dies ist kooperative lokale Anwendungszugriffskontrolle, keine Isolation gegen beliebigen JavaScript-Code im Browserprofil.
- GUI prüft weiterhin verbundenes Kennwortfeld bei Abschluss; Terminal-Sudo erhält nur bei Dossierentsperrung einen Token statt booleschem Erfolg, Admin-sudo behält bisherigen Vertrag. VAULT und open/map warten auf bestätigten Entsperr-Commit; open wartet auf bestätigte Dossieröffnung. V1/v2-Pfade unverändert, abgesehen von await bereits synchroner Ergebnisse in asynchronen Aufrufern.
- Notiz-Anhängen über terminalIntelNotizUmleitung wartet auf transaktionalen v3-Notizschreiber; Terminal-Generation nach Rücklauf geprüft. Alte synchron kontrollierte Rücknahme bleibt für v1/v2. Keine Erfolgsmeldung bei abgelehntem Auftrag.
- Neue file://-Regression in beiden Auswahlen: direkte/gefälschte Entsperrung, falsches Kennwort, fremder und wiederverwendeter Token, veränderter Ausgangsstand, Quotenrücknahme, tatsächlicher sudo-Kennwortdialog-Handler und bestätigte Notiz-Anhängegrenze. Test ruft die Handler direkt auf, kein vollständiger Shell-Pipeline-/GUI-Klicktest. Kein lokaler Lauf.
- S2b-4b3 bewusst unterteilt: b komplexe Dossierbearbeitung/Geometrieeditor, Exportkennungen sowie übrige Kartenaufrufer; danach direkte Profil-/Fall-/Recherche-/XMPP-Pfade und Lifecycle. Produktiver v3-Start, portable Formate und V5 offen. Kein Merge, keine Migration oder physische Löschung.


## 26. S2b-4b3b – Dossierbearbeitung und Geometrieeditor

S2b-4b3a auf `a48c257`: [Standard 47700838300](https://github.com/hinokop/ShadowTerminal/actions/runs/47700838300) 184/184, [Geospatial 47700838242](https://github.com/hinokop/ShadowTerminal/actions/runs/47700838242) 66/66; tatsächliche Joblogs geprüft.

- Dossierbearbeitung/-rücksetzung parametrisiert: eigene Entitäten detached, Standard-/Missionsentitäten als detached Kopie plus Profiländerungen; Registervergabe, Erkenntnislage, Stempel und Namensnachführung in vorhandenen Gegenstellen-/Systemnachrichten in Zielpaar. Szenarioobjekte und Live-Nachrichten erst nach Commit aktualisiert, Originaldaten und eigene Nachrichten unverändert. Gesperrte Ziele verweigert; Legacy-Handler behalten Standardparameter.
- Geometrieeditor v3 über vorhandene zoneVorbereiten-Fachlogik und gemeinsamen Bildschreibkoordinator, exklusive Lease, aktiver Kartenmodus, Editorfreigabe und exakte Zonenrevision. Keine zweite Schreibinstanz, v3 bleibt erhalten, Karten-/Systemprotokoll in derselben Transaktion. Direkter V3_GEOMETRIE-dispatch verweigert. Ansichtsübernahme erst nach Commit.
- Sichtungskennungen über gemeinsame v3-Grenze; vorhandene gültige UID als No-op, Export-/Terminal-Aufrufer warten auf bestätigte Vergabe. Kein vollständiger Export-/Versandpfad damit freigegeben.
- Neuer file://-Browserfall in beiden Auswahlen mit Test-v3-Paar, Standard-/eigener Dossierbearbeitung, Rücksetzung, Rechteckanlage/-änderung über Editoradapter, Quotenfehler, veralteter Revision, Widerruf, gesperrtem Direktdispatch und unveränderten Bildbindungen. Keine echte Editor-Gesten-/Export-/Shell-End-to-End-Abnahme, kein lokaler Lauf.
- Nächste Bündelung: verbleibende Kartenaktionen (Ausgangsorte, Protokollverwaltung, Exportvermerke, Kartenbereinigung) und direkte Profil-/Fall-/Recherche-/XMPP-Pfade. Vollständige Profilsemantik, portable Formate, produktiver v3-Start, V5 und Windows-Abnahme offen. Keine Migration/Löschung, kein Merge.


## 27. S2b-4b4 – verbleibende Kartenoperationen

S2b-4b3b auf `56976bc`: [Standard 47703562465](https://github.com/hinokop/ShadowTerminal/actions/runs/47703562465) 185/185, [Geospatial 47703562375](https://github.com/hinokop/ShadowTerminal/actions/runs/47703562375) 67/67; tatsächliche Joblogs geprüft.

- Ausgangsorte, Kartenprotokollfrist/-leerung, Exportvermerke und Exportprotokoll an gemeinsame detached v3-Schreibgrenze angebunden. Exportvermerk prüft noch vorhandenes, freigegebenes Ziel; Archivdatei und Vermerk bleiben separate Speicheroperationen, unbestätigter Vermerk wird ausdrücklich gemeldet.
- Automatischer Kartenprotokollverfall unter v3 als separat bestätigte Aktion aus dem Renderaufruf heraus geplant, keine direkte Mutation; doppelte Aufträge verhindert, bei gleichzeitig aktivem Schreiber keine Wiederholungsschleife, erneute Prüfung beim nächsten Render. Startup-Verfall mutiert v3 nicht. Frist-/Verfallsberechnung am Aktionszeitpunkt. Vollständige Lifecycle-/Aufruferparität noch zu prüfen.
- Ausdrücklich bestätigte Kartenbereinigung behält bisherigen fachlichen Umfang (auch gesperrte Kartenobjekte, keine selektive Teilbereinigung): Pins, Zonen, Sichtungen, Fall-Pin-Bindungen und gesetzte Positionen gemeinsam im Zielpaar; Ausgangsorte selbst, Protokolle, Exportvermerke, Bilddaten und Sicherungen erhalten. Keine direkte Legacy-Rücknahme in v3. Ansichts-/Archiv-/Entwurfsbereinigung erst nach Commit. Keine produktive Ausführung der Löschung.
- Neuer file://-Browserfall in beiden Auswahlen: Ausgangsorte, Exportvermerk und verweigertes Ziel, Frist/Leeren, Quotenrücknahme der Kartenbereinigung, danach bestätigte Bereinigung und unveränderte Bildbindungen. Noch kein dedizierter automatischer Verfall-/Archiv-UI-Test, kein lokaler Lauf.
- Nächste Bündelung S2b-4c: direkte Profil-/Fall-/Recherche-/XMPP-Schreibstellen, Arbeitsstand und Auth-/Lifecycle-Grenzen. Danach S2c portable Formate. Kein produktiver v3-Start, keine Migration, keine physische Löschung, kein Merge.


## 28. S2b-4c1 – Arbeitsprofil und Fallmetadaten

S2b-4b4 auf `99e8f8e`: [Standard 47706836838](https://github.com/hinokop/ShadowTerminal/actions/runs/47706836838) 186/186, [Geospatial 47706836789](https://github.com/hinokop/ShadowTerminal/actions/runs/47706836789) 68/68; tatsächliche Joblogs geprüft.

- Explizite v3-Modulaktionen in gemeinsamer detached Schreibgrenze: Arbeitsstatus, Kompetenz-/Psychoprofil, Assessmentrotation (Feld-Allowlist, Wertebereiche, No-op), Fallanlage, Fallmetadaten/Kurzlage und Dossier-/Pin-Verknüpfungen. Keine frei wählbare Profilmutation und keine generische Callback-Ausführung auf Live-Daten. Fallobjekte bei Publikation erhalten, Bildinventar unverändert.
- UI-Aufrufer warten auf bestätigten Commit; Fallformular löscht nur unveränderten Entwurf. Assessmentrotation wird bei v3 aus dem Renderaufruf heraus geplant, nicht direkt geschrieben. Legacy-Ablauf bleibt grundsätzlich synchron; aktualisierte UI-Aufrufer akzeptieren beide Ergebnisformen.
- Noch nicht portierte xSchreiben-Callbacks werden unter v3 vor Ausführung verweigert, insbesondere Falllöschung und Briefing-Einträge; Alt-Schritt-Migration aus Rendern ausgesetzt. Diese Funktionen sind im v3-Zwischenstand nicht nutzbar. Keine produktive v3-Freigabe.
- Neuer file://-Browserfall in beiden Auswahlen: Arbeitsprofil-Allowlist, Fallanlage/-bearbeitung, Pinbindung, Quotenrücknahme, Bindungslösung, abgelehnte fremde Felder und blockierter Legacy-Callback. Kein lokaler Lauf.
- S2b-4c2: Fallbriefing und Falllöschung (einschließlich Zonen-/Unterlagenbezug und nachgelagerter Dateispeicher); Recherchebelege und XMPP benötigen getrennte Transaktions-/Lifecycle-Prüfung. Arbeitsstand, portable Formate, produktiver v3-Start, V5 und Windows-Abnahme offen. Keine Migration/Löschung, kein Merge.


## 29. S2b-4c2 – Fallbriefing und Falllöschung

S2b-4c1 auf `fe9f731`: [Standard 47709431756](https://github.com/hinokop/ShadowTerminal/actions/runs/47709431756) 187/187, [Geospatial 47709431767](https://github.com/hinokop/ShadowTerminal/actions/runs/47709431767) 69/69; tatsächliche Joblogs geprüft.

- Explizite detached Briefingaktionen (anlegen, bearbeiten, offene Frage erledigen/zurücksetzen, löschen), kanonische Texte, bestehende Grenzen 500 Zeichen/200 Einträge, eindeutige UID und No-op. Mehrdeutige oder durch den bisherigen Anzeigefilter nicht darstellbare Bestände werden nicht still normalisiert. UI wartet auf Commit und löscht nur unveränderte Entwürfe. Alt-Schritt-Übernahme als separate idempotente Aktion außerhalb des Renderns; Konflikte, überlange Texte und volle Eintragslisten behalten das Alt-Feld.
- Gemeinsamer Falllöschkern für Legacy und detached v3: Fall, Quellen, Fassungen, Beobachtungen, fallbezogene Aussagen, Aussagen-/Zonenbezüge im Zielpaar; Dossiers, Kartenpins, Bilder und übrige Fallobjekte bleiben erhalten. Aktiver Akteneingang verhindert die Löschung. UI-/Archivbereinigung nach bestätigter Speicherung. V3-Fallkennungen werden ab dieser Umstellung per monotonem Zähler reserviert; Legacy-Vergabe unverändert. Import muss den Höchststand später erhalten.
- Bewusste Entscheidung: unter v3 keine automatische physische Löschung von Belegdateien nach Falllöschung, da Sicherungen und andere Dateiverweise weiterhin davon abhängen können. Verwaiste Dateien bis zur expliziten Referenz-/Sicherungsprüfung behalten; bisherige v1/v2-Dateibereinigung unverändert. Keine tatsächliche produktive Löschung.
- Neuer file://-Browserfall in beiden Auswahlen mit Test-v3-Paar, realer Recherche-IDB-Belegdatei, Alt-Schritt/No-op, Briefingoperationen, Quotenrücknahme, gelösten Zonenbezügen, erhaltenem Pin/Dossier/Blob und Kennungsreserve. Kein lokaler Lauf.
- S2b-4c3: Recherchebelege, Markierung und Unterlagenentfernung inklusive IDB-Staging-/Readback-Vertrag; danach XMPP, Arbeitsstand und Lifecycle. Produktiver v3-Start, portable Formate, V5 und Windows-Abnahme offen. Kein Merge oder Migration.


## 30. S2b-4c3 – Recherchebelege, Dateistaging und Ablage

S2b-4c2 auf `0e00771`: [Standard 47817781060](https://github.com/hinokop/ShadowTerminal/actions/runs/47817781060) 188/188, [Geospatial 47817781061](https://github.com/hinokop/ShadowTerminal/actions/runs/47817781061) 70/70; tatsächliche Joblogs beim Wiedereinstieg geprüft.

- Zusammengehöriges Paket auf Wunsch des Eigentümers gebündelt: Text-/Dateibelege, Quellen/Fassungen/Beobachtungen, Markierung und Entfernung, Eingangsstaging und Zuordnung. Gemeinsame detached v3-Schreibgrenze, explizite Ziel-/Sitzungs-/Rohstandprüfung; Fall- und Recherchekennungsreserve. Vorhandene Mehrfachbezüge zu anderen Dossiers, Zonen und Altaussagen bleiben erhalten. GUI wartet auf Commit und bereinigt nur unveränderte Entwürfe. Bestehende Objekte bei Live-Publikation erhalten.
- Neue v3-Dateien in vorhandener Recherche-IDB: zufälliger eigener Schlüssel, add statt put, strict durability, SHA-256, Größe/Typ und unabhängiger Readback mit exaktem Bytevergleich. Neue Profilbindung erst nach Bestätigung. Eingangszuteilung überprüft die vorhandene Dateikopie (bei alter fehlender Prüfsumme wird beim neuen Beleg die tatsächlich berechnete Prüfsumme hinterlegt), keine Kopie. Ungeprüfte Direkt-Fassungsreferenzen verweigert. Nur neue Belegdateien werden geprüft; keine Vollinventur pro Metadatenänderung.
- Eingangsliste bleibt eigener LocalStorage-Schlüssel; Nachführung erst nach bestätigter Profilbindung, bereits zugeordnete Dateien werden auch bei Listenfehler ausgefiltert. Bei unbestätigter Nachführung explizite Meldung; später gelöste Bindung kann alten Eingangseintrag wieder sichtbar machen. Kein physischer Delete bei v3-Entfernung oder abgebrochenem Stage; spätere Sicherungsinventur nötig. Keine Veränderung der v1/v2-Dateibereinigung. V3-Fallpaketimport/-export bis S2c explizit verweigert.
- Unterlagenöffnung/Vorschau prüfen nach asynchronem Lesen erneut Sitzung und Bindung. Bereits geöffnete externe Fenster sind nicht rückrufbar. Identitätsanlagen im gemeinsamen RIDB-Namensraum sind noch ein separater direkter Dateipfad (Lifecycle/Bestandsschutz prüfen).
- Neuer file://-Browserfall in beiden Auswahlen: Text, echte Datei, Überschreibschutz, Direktreferenzverweigerung, Markierung, Quotenrücknahme, gelöste/erhaltene Bindungen, Eingang ohne Duplikat, abweichende Datei, erhaltene Dateikopie, Widerruf und Sperre. Test-v3-Paar, kein produktiver Start; kein lokaler Lauf.
- S2b-4c4: XMPP und Kommunikationsspeicherung, danach Arbeitsstand/Auth-/Lifecycle und verbleibende direkte Pfade. S2c, V5 und Abschlussabnahme offen. Keine produktive Migration, physische Löschung oder Merge.

### 30.1 CI-Korrektur – Syntaxfehler im Regressionstest

Auf `5abd908` bricht [Geospatial-CI 47824723858](https://github.com/hinokop/ShadowTerminal/actions/runs/47824723858) bereits bei `node --check` ab: `tests/geospatial-s2b-recherche-live.js:48`, `SyntaxError: Identifier 'old' has already been declared`. Der Ausgangsstand der Testmigration und der spätere Quotenfehler-Snapshot hatten im selben Scope denselben Namen. Letzterer heißt nun `vorQuotenfehler`, einschließlich der zugehörigen Rücknahmeassertion. Keine Änderung der Anwendungslogik oder Reduktion der Assertions. Der fehlerhafte Lauf hat die neue Browserregression nicht erreicht. Standard-CI war bei Befundaufnahme noch aktiv; erneute beide Gates erforderlich. Kein Merge, keine Migration.


## 31. S2b-4c4 – XMPP-Simulationsstand und Offline-Zustellung

S2b-4c3 auf `e14f005`: [Standard 47825505787](https://github.com/hinokop/ShadowTerminal/actions/runs/47825505787) 189/189, [Geospatial 47825506074](https://github.com/hinokop/ShadowTerminal/actions/runs/47825506074) 71/71; tatsächliche Joblogs einschließlich neuer Recherche-Regression geprüft.

- Zusammengehörige XMPP-Simulationsoperationen gebündelt: feste Kontaktkennung, OMEMO-Merker, Sitzungsbestand, vorgemerkte Antworten und fällige Zustellung. Expliziter detached Planner in derselben v3-Schreibgrenze; kein frei wählbarer Profilcallback. Direktdispatch verweigert, Aufrufer prüft die aktuelle Terminal-/Link-Sitzung und der Koordinator das exakte Rohpaar, Lease und Widerruf. Historisch unvollständiger/ungültiger XMPP-Bestand wird unter v3 nicht stillschweigend neu angelegt. V1/v2 bleiben auf ihren bisherigen Pfaden.
- Kontaktinitialisierung vor Chatstart; OMEMO-Titel/Ready erst nach bestätigter Änderung; Chat-Sendezeile für auftragsbezogene Antwort erst nach bestätigter Queue-Aufnahme. Fällige Antworten erst nach bestätigter Entfernung aus der persistenten Queue anzeigen. Kein doppeltes Dequeue im regulären Sitzungsablauf, bei Offline/Quota unveränderter Bestand; bei belegtem Schreiber zeitversetzte Wiederholung, bei anderem Speicherfehler erneute Anmeldung bzw. neuer Auftrag. Log protokolliert nur Operationsart, keine Nachrichten-/Kontaktinhalte. Kein realer XMPP-Transport oder tatsächliche OMEMO-Kryptographie.
- Absturzfenster zwischen dauerhaftem Dequeue und flüchtiger Anzeige: keine Exactly-once-Garantie für sichtbare Zustellung nach Prozessabsturz; mögliches Ausbleiben der Anzeige bei bereits bestätigter Entfernung. Keine persistente Chat-Historie neu eingeführt. Vollständige Lifecycle-/Neustart-/End-to-End-Abnahme noch offen.
- Neue file://-Regression in beiden Auswahlen: synthetischer v3-Stand mit echter LocalStorage/IDB und kontrollierter Terminal-Sitzung, Kontaktinitialisierung/No-op, OMEMO-Befehlsgrenze, Queue-Aufnahme und Quotenrücknahme, Offline-Abweisung, Quotenrücknahme bei Zustellung, einmalige Entfernung und OMEMO-Ende. Bestehende Legacy-Profanity-Tests bleiben erhalten. Kein lokaler Browserlauf.
- Nächste Bündelung S2b-4c5: Arbeitsstand, Auth-/Lifecycle und Inventur verbleibender direkter Schreibpfade (Identitätsanlagen gesondert beachten). S2c portable Formate, explizite Migration und V5 offen. Kein produktiver v3-Start, keine Migration/Löschung, kein Merge.


## 32. S2b-4c5a – Arbeitsstand und Sitzungsgrenzen

S2b-4c4 auf `91ffa71`: [Standard 47840849942](https://github.com/hinokop/ShadowTerminal/actions/runs/47840849942) 190/190, [Geospatial 47840850190](https://github.com/hinokop/ShadowTerminal/actions/runs/47840850190) 72/72; tatsächliche Joblogs einschließlich XMPP-Regression geprüft.

- Arbeitsstand speichern/wiederherstellen in detached Zustandsplan integriert. Wiederherstellung plant Dossier-/Fall-/Kartenauswahl ohne Live-Mutation; Kamera, Ebenen, Werkzeuge, Kartenwahl und Meldung erst nach Commit. Gesperrte Zonen zusätzlich unter v3 ausgeschlossen. Eigenständige Kartenwahleinstellungen bleiben getrennte Speichergrenze. Legacy-Aufrufer unverändert synchron.
- Zugangsprotokoll unter v3 während Sperre/Authentifizierung in AUTH_PENDING behalten; keine normale Primärschreibfreigabe im gesperrten Zustand. Nach Freigabe und bei späterer ausdrücklicher Nutzeraktivität Batch nachführen, erst nach bestätigter Speicherung konsumieren. Kein periodischer Retry bei dauerhaftem Fehler. Bei gespeichertem, aber nicht publiziertem Ergebnis nicht automatisch erneut eintragen. Sicherheitsgrenze bleibt sofort wirksam. Abmeldung bleibt sofortig: unbestätigte Zugangsereignisse/Textentwürfe verbleiben im RAM, Abschlussbildschirm warnt ausdrücklich und schließt Fenster nicht automatisch. Noch keine absturzfeste Abmelde-/Auth-Journalisierung; nicht als vollständige Lifecycle-Parität freigegeben.
- Dokumentenfristen aus Renderpfad unter v3 in explizite gebündelte Aktion überführt; noch nicht gespeicherte Frist als unbestätigt angezeigt. Identitätsanlagen im RIDB unter v3 vorerst nur lesbar mit erneuter Freigabe nach Blobread und vor Download; direkter put/del gesperrt, bis Sicherungs-/Bestandsvertrag steht.
- Neue file://-Regression in beiden Auswahlen: Arbeitsstandanlage, Wiederherstellung nach bestätigtem Commit, Quotenrücknahme beider Aktionen, gelöschte/gesperrte Auswahl, während Sperre ausstehende Auth-Ereignisse, Quotenrücknahme und einmalige Nachführung. Kein lokaler Browserlauf; keine vollständige GUI-Abmelde-/Neustartabnahme.
- S2b-4c5b: verbleibende direkte Pfade und echte Lifecycle-/Verbraucher-/Schema-Inventur (einschließlich ausstehender Entwürfe, Abmeldeprotokoll, Identitätsanlagen und gesonderter Speichergrenzen). Danach S2c portable Formate. Kein produktiver v3-Start, keine Migration/Löschung, kein Merge.


### 32.1 CI-Korrektur – Quotenfehler auf tatsächlich geänderten Primärschlüssel richten

Auf `cc69b54` sind [Standard-CI 47869286987](https://github.com/hinokop/ShadowTerminal/actions/runs/47869286987) (190 grün, 1 rot) und [Geospatial-CI 47869287003](https://github.com/hinokop/ShadowTerminal/actions/runs/47869287003) (72 grün, 1 rot) fehlgeschlagen. Ausschließlich `geospatial-s2b-arbeitsstand-live` ist rot. Detailliertes [Geospatial-Testartefakt 16083158043](https://github.com/hinokop/ShadowTerminal/actions/runs/47869287003/artifacts/16083158043) heruntergeladen und ausgewertet: `restoreRollback`, `authRollback`, `authOk` false; alle übrigen Assertions true.

Ursache: `KARTE_GEOMETRIE_PROFIL.transaktion` schreibt nur Primärschlüssel mit verändertem Rohtext. Arbeitsstandanlage ändert Profil und Zustand; Wiederherstellung und Auth-Batch ändern in dieser Fixture ausschließlich Zustand (einschließlich Log). Die bisher auf PROFIL_KEY gerichtete Fehlersimulation wurde bei letzteren beiden nie ausgelöst. Der Auth-Batch wurde deshalb bereits beim vermeintlichen Fehlerlauf erfolgreich konsumiert; nachfolgender Retry hatte nichts mehr zu schreiben.

Korrektur ausschließlich im Regressionstest: Anlage weiter auf PROFIL_KEY, Wiederherstellung und Auth-Batch auf STORAGE_KEY. Alle drei Rücknahmeassertionen prüfen zusätzlich den tatsächlichen Verbrauch der einmaligen Fehlersimulation. Erfolgspfad prüft unveränderten Profilrohtext bei reinen Zustandsaktionen und genau einen Eintrag je Auth-Ereignis. Keine Reduktion der bisherigen Assertions, keine Änderung der Anwendungslogik. Syntax vor Commit kompiliert. Kein lokaler Browserlauf; funktionale Bestätigung auf neuem Head offen. Kein Merge, keine Migration.


## 33. S2b-4c5b – Textentwürfe, Lifecycle und Integrationsinventur

S2b-4c5a auf `80fddf3`: [Standard 47876151095](https://github.com/hinokop/ShadowTerminal/actions/runs/47876151095) 191/191, [Geospatial 47876150799](https://github.com/hinokop/ShadowTerminal/actions/runs/47876150799) 73/73; tatsächliche Joblogs einschließlich korrigierter Arbeitsstand-Regression geprüft.

- Textentwürfe beider Profilfelder in einer expliziten v3-Aktion bündeln, gleiche Änderungszeit, je geändertem Feld Logeintrag, kein paralleles Schreiben. Doppelte/ungültige Feldangaben abweisen. Erst nach Commit exakt unveränderte Entwürfe konsumieren. Während aktivem Schreiber vorgemerkter Flush wird nach dessen Abschluss einmal nachgeführt; keine automatische Endlosschleife bei Speicherfehler. Nach echter Entsperrung erst Auth-Batch, dann Textentwürfe. Legacy-Textpfad bleibt synchron.
- Kein vermeintlich zuverlässiger asynchroner v3-Flush bei pagehide. Browser-Warnung bei ausstehenden Text-/Auth-Operationen oder aktivem Schreiber; Browser können beforeunload unterdrücken. Abmeldung bleibt sofort wirksam und zeigt weiterhin nicht bestätigte Änderungen. Noch keine absturzfeste Auth-/Entwurfswiederaufnahme nach Neustart.
- Store.wiederherstellen verweigert v3 wie Store.save und profilSpeichern. Gemeinsamer Schreiber kennzeichnet nach bestätigtem Commit eintretenden Widerruf als gespeichert, aber nicht publizierbar; kein automatisches Wiederholen eines solchen Auth-Batches. Test im isolierten Schreiber simuliert Widerruf nach Journalentfernung und prüft das bestätigte Zielpaar.
- Neue file://-Regression: zwei Textentwürfe gemeinsam gespeichert, Quotenrücknahme beider, ungültiger Batch, direkter Rollback verweigert, tatsächlicher Zugangssperrpfad und Kennwort-Wiederfreigabe mit Auth-/Textnachführung. Kein lokaler Browserlauf.

### 33.1 Inventur der noch nicht abgeschlossenen Grenzen

Quellsichtung: index.html, profil-modul.js, karte-modul.js, fall-modul.js, recherche-modul.js, akten-modul.js, arbeitsstand-modul.js, profil-bild-schreiben.js, shadow-start.js, zugehörige Regressionen. Schwerpunkt direkte Schreibstellen, nicht vollständiges unabhängiges Review aller Verbraucher.

| Grenze | Status / verbleibender Vertrag |
|---|---|
| Primärpaar (STATE/PROFIL) | Normalaktionen detached; Store.save, profilSpeichern, unabhängiger Store.wiederherstellen v3 blockiert. Reset, Profil leeren, Import, Startup/Normalisierung noch nicht freigegeben; explizite S2c-Planer einschließlich Sicherungs-/Referenzerhalt erforderlich. |
| Auth | AUTH_KEY separater Credential-/Fehlversuchsspeicher, keine Erweiterung des Primärjournals ohne eigenen Vertrag. AUTH_PENDING nur RAM, Abmeldung und Neustart noch nicht absturzfest. |
| Textentwürfe | Gemeinsamer bestätigter Flush; neue Entwürfe bleiben im RAM, bei Logout/Abbruch noch kein dauerhafter Wiederaufnahmevertrag. |
| Recherche-IDB / Eingang | Add/Readback für neue Belege, keine physische v3-Löschung; Eingang separater Schlüssel; Nachführung kann scheitern, alte Einträge können wieder sichtbar werden. Fallpaket I/O in S2c. |
| Identitätsanlagen | RIDB-Altbestand lesbar, put/del für v3 gesperrt. Vor Freigabe eigene versionsgebundene Datei-/Sicherungsstrategie und Regression erforderlich. |
| Kartenwahl / Dienstadresse / ERK | Separate Bestände, keine Bildreferenzen im Primärjournal; Lifecycle- und Sicherungsumfang prüfen, keine pauschale Migration/Löschung. |
| Terminal / VFS / Dokument-IDB | Eigenständige Speicher-/Sicherungsverträge bleiben unverändert; vollständige v3 Shell-/Upload-/Exportparität und Datenwechselprüfung offen. |
| Start / Schema | Produktiver v3-Loader bewusst gesperrt; vollständige semantische Prüfung und portable Ein-/Ausgabe vor Freigabe. |

S2b ist noch nicht abgenommen. Nächstes gezieltes Paket: persistenter Auth-Nachführvertrag mit idempotenter Übernahme, Identitätsanlagen-Vertrag und verbleibende konkrete Verbraucherbefunde; anschließend S2c. Keine produktive Migration, physische Löschung oder Merge.


## 34. S2b-4c5c – persistente Zugangsereignisse

S2b-4c5b auf `a772473`: [Standard 47881730465](https://github.com/hinokop/ShadowTerminal/actions/runs/47881730465) 192/192, [Geospatial 47881730490](https://github.com/hinokop/ShadowTerminal/actions/runs/47881730490) 74/74; tatsächliche Joblogs einschließlich Lifecycle-Regression geprüft.

- Eigener v3-Zwischenspeicher `fieldterminal.v1.auth-ausstehend` unter exklusiver Dokument-Lease, auch bei gesperrter Sitzung. Keine Kennwörter, Hashes oder Credential-Änderungen in dieser Queue. Fortlaufende Sequenz je zufälligem Strom, eindeutige Ereignis-UID, höchstens 1024 noch nicht quittierte Einträge, exakter Readback. Keine Überschreibung widersprüchlicher Bestände. Bei Schreibfehler RAM-Fallback und Meldung; keine Garantie bei Browser-/Speicherausfall.
- Explizite Nachführaktion nur aus aktueller Queue und bei normaler v3-Schreibfreigabe. Quittungs-Wasserstand `STATE.authNachweis` im selben Primärcommit wie Logeinträge; bestätigte Präfixe dürfen erst nach Readback der Quittung aus Queue entfernt werden. Bei Fehler nach Commit bleibt Queue erhalten; erneute Übernahme filtert bereits bestätigte Ereignisse, auch wenn sie aus dem sichtbaren Log herausrotiert sind. Sequenz/Strom bleiben nach Quittierung erhalten. Abweichender oder fehlender Queue-Stand bei vorhandenem Nachweis verweigert Nachführung. Keine Freigabe allgemeiner Primäraktionen während Sperre.
- Auth-Ereignisse werden beim Sperren/Beenden sofort separat geschrieben, nach Entsperrung übernommen. Abmeldewarnung differenziert flüchtige von dauerhaft zwischengespeicherten Ereignissen; Textentwürfe bleiben flüchtig. Produktiver v3-Starter bleibt gesperrt; S2c muss Queue/Nachweis bei Start, Reset, Import, Migration und Sicherungswiederherstellung konsistent behandeln. Exakte Reihenfolge über Speicherwiederherstellung/Import noch nicht freigegeben. Credential-Fehlversuchsspeicher bleibt separater Legacy-Vertrag.
- Neue file://-Regression: dauerhafte Queue im gesperrten Zustand, Verlust des RAM-Bestands simuliert, Primärquotenfehler, Quittungsquotenfehler nach Commit, idempotente Übernahme, korrupter Queue-Stand, RAM-Fallback und Wiederholung. Bestehende echte Sperr-/Kennwortregression bleibt im Testbestand. Kein tatsächlicher produktiver v3-Neustart und kein lokaler Browserlauf.
- Bewusst separates Paket gegenüber Identitätsanlagen: letztere erfordern versionsgebundene Datei-Referenzen und Legacy-Fallback-/Sicherungsvertrag im RIDB, nicht denselben Auth-Queue-Vertrag. Nächster Schritt S2b-4c5d Identitätsanlagen und konkrete verbleibende Verbraucherbefunde; danach S2c. Keine produktive Migration, physische Löschung oder Merge.


## 35. CI-Konsolidierung – Infrastrukturpaket vor S2c

Auftrag Master Wayne 07.12.2026 nach [CI-Inventur](https://github.com/hinokop/ShadowTerminal/pull/146#issuecomment-7492066898). S2b-4c5c auf `069e0cc`: [Standard 47890618808](https://github.com/hinokop/ShadowTerminal/actions/runs/47890618808) 193/193, [Geo 47890618828](https://github.com/hinokop/ShadowTerminal/actions/runs/47890618828) 75/75, Joblogs verifiziert. Offener Auth-Quittungs-Readback-Befund bleibt ausdrücklich offen und vor S2b-Abnahme zu beheben.

- Ein obligatorischer Workflow bei PRs gegen main, main-Push und manuell. Parallelmatrix Geospatial (75) / Rest (118), keine doppelte funktionale Testausführung. Unabhängiger Preflight mit vereinigten Syntaxprüfungen, zusätzlich Profilbild-/Zustandsvalidierungsskripten, Python-Brückentest und vollständiger Partitions-/Dateiprüfung. Aggregiertes Gate verlangt alle Jobs erfolgreich, fail-fast false für Testmatrix; getrennte Diagnoseartefakte.
- `--plan` prüft eindeutige vollständige disjunkte Partition und Existenz sämtlicher Pflichtskripte. `--rest` ist exaktes Komplement zur bisherigen Geo-Auswahl. Standardaufruf und namentliche historische Auswahl erhalten; fehlende ausgeführte Skripte sind immer Fehler. Vorhandene bekannte Fehlerbehandlung bleibt bestehen, Geo bleibt streng. Kein fachlicher Test entfernt oder abgeschwächt.
- `timings.json` enthält Auswahl, Parallelität, Gesamtdauer und Dauer/Status je Skript; Top 10 im Log, Artefakte auch bei Fehlern. Nur vier geprüfte speicherinterne Node-Tests gemeinsam gruppiert, Browser-/Lastgruppen für kontrollierten Vergleich unverändert. Keine Erhöhung von FT_PARALLEL. Weitere sichere Parallelisierung und Balance erst nach Messung. Manueller Geo-Fokuslauf bleibt verfügbar, automatischer zweiter Workflow entfällt.
- Statischer Vergleich und syntaktische Prüfung des Runners, keine lokale Playwright-Ausführung. Erste Laufzeiten und vollständige Ergebnisabdeckung auf neuem Head sind zu verifizieren. Keine garantierte Laufzeiteinsparung; vorher ca. 20 min reiner Standard-Testschritt, 12–14 min Geo. Keine Änderung der Anwendungslogik, keine Migration oder Merge.


### 35.1 Vergleichslauf und kontrollierte zweite Parallelisierungsrunde

[CI 47898984120](https://github.com/hinokop/ShadowTerminal/actions/runs/47898984120) auf `65e77ac`: alle vier Jobs erfolgreich. Preflight inkl. Python/Syntax/Datei-/Partitionsprüfung bestätigt, Geospatial 75/75, Rest 118/118, Gesamtgate grün. Unmittelbarer Vergleich zum selben funktionalen Bestand auf `069e0cc`: Standard-Testschritt 19:47, jetzt Geo 13:42 (kritischer Pfad) und Rest 9:59. Rund 30,7 % kürzerer reiner kritischer Testschritt; gesamte Runnerdauer ebenfalls reduziert, keine Garantie für jeden späteren Lauf. Vergleich zu `a772473` (19:59) ca. 31,4 %. Timing-Artefakte 16097180170 und 16095023250 vorhanden; Top-10 aus Joblogs ausgewertet, vollständige ZIP-Inhalte nicht ausgewertet.

Kontrollierter zweiter Schritt: sechs Paare bislang sequenzieller S2b-Browserregressionen (Bild/Dossier, Zustand/Meta, Karte-Rest/Module, Fallbriefing/Recherche, Arbeitsstand/Auth-Outbox, Bild-UI/Bild-Terminal) gemeinsam gruppiert. Quellsichtung: jeweils unabhängiger Chromium-Prozess und eigener Kontext, lokaler Appstart, blockierte HTTP-Anfragen, keine gemeinsamen Ausgabedateien oder externen Dienste festgestellt. Kontextisolation ersetzt keine reale Lastprüfung; neue Parallelverträglichkeit auf CI zu bestätigen. Echte Lifecycle-/Entsperrtests, Editor, XMPP, Startschutz und K4-Last bleiben isoliert. Kein globaler Anstieg FT_PARALLEL, keine Änderung der Partition, keine Reduktion der Assertionen, keine Änderung der Anwendung. Die Zusammenstellung ist konservativ, keine vollständig laufzeitgewichtete Neuverteilung.

Nächstes Gate: beide Teiljobs und Preflight auf neuem Head; tatsächlichen Zeitgewinn bewerten. Danach CI-Optimierung abschließen, offenen Quittungs-Readback-Befund vor S2b-Abnahme behandeln und Identitätsanlagen gemäß §34 separat fortführen. Kein lokaler Browserlauf, keine produktive Migration oder Merge.


### 35.2 Zweiter Vergleichslauf – Altbestandstest mit Start-Race

[CI 47903702282](https://github.com/hinokop/ShadowTerminal/actions/runs/47903702282) auf `8910beb`: Preflight grün, Geospatial 75/75 grün (Testschritt 11:50), Rest 117/118 (9:44), Abschlussgate rot. Gegenüber unmittelbar vorausgehendem Geo-Testschritt 13:42 weitere ca. 13,6 % kürzer, gegenüber ursprünglichem 19:47 ca. 40,2 % kürzer; noch keine vollständige grüne Bestätigung dieser zweiten Optimierung. Keine Änderung des Rest-Gruppenbestands in diesem Optimierungsschritt. Fehler ausschließlich `phase5c2b-karte-altbestand`. [Detailartefakt 16098836694](https://github.com/hinokop/ShadowTerminal/actions/runs/47903702282/artifacts/16098836694) tatsächlich heruntergeladen und ausgewertet: `page.evaluate: ReferenceError: STORAGE_KEY is not defined`.

Ursache: `shadow-start.js` lädt nach Übernahme der Dokument-Lease die Anwendungsskripte asynchron. `page.goto(APP)` allein bestätigt diese Initialisierung nicht. Der Test greift beim Setzen seiner Altprofilfixture ohne Bereitschaftsprüfung auf STORAGE_KEY/PROFIL_KEY zu. Gleichartige Stelle in `phase5c2a-altdaten` (in diesem Lauf grün) ebenfalls gefunden. Beide Tests warten jetzt auf definierte Speicherkonstanten, Startfunktion und freigegebenes Gate-Formular vor Fixture-Injektion. Kein zusätzlicher pauschaler Sleep, kein Retry, keine Lockerung der Assertions, keine Änderung der Anwendungslogik oder Partition. Syntax kompiliert. Kein lokaler Browserlauf; beide Teiljobs und Gesamtgate erneut erforderlich. Offener Auth-Quittierungsbefund bleibt offen; kein Merge.


### 35.3 Abnahme der CI-Konsolidierung

[CI 47908575493](https://github.com/hinokop/ShadowTerminal/actions/runs/47908575493) auf `f450f1a`: Preflight, Geospatial 75/75, Rest 118/118 und Abschlussgate erfolgreich; Joblogs verifiziert. Kritischer Testschritt 11:52, Rest 10:47. Gegenüber 19:47 auf `069e0cc` ca. 40,0 % kürzer bei unverändert 193 funktionalen Skripten. Kontrollierte zweite Parallelisierungsrunde bestätigt; CI-Infrastrukturpaket abgeschlossen. Weitere Last-/Balancierungsideen als spätere Optimierung, kein weiterer Umbau vor S2c erforderlich.

### 34.2 S2b-4c5c – Nachkorrektur der Quittierungsreihenfolge

Der auf `069e0cc` dokumentierte Reviewbefund wird behoben: Nach exakt bestätigtem persistentem Primärnachweis sind die zugehörigen RAM-Ereignisse bereits dauerhaft übernommen. Sie werden deshalb vor der Kürzung der separaten Warteschlange aus dem RAM entfernt. Bei Fehler vor oder während Kürzung bleibt der dauerhafte Queue-Präfix anhand des Wasserstands idempotent nachführbar; auch nach erfolgreicher Kürzung mit anschließendem fehlgeschlagenem Readback können alte RAM-Ereignisse nicht erneut eingereiht werden. Keine Änderung der Authentifizierungsentscheidung, der Zugriffsgrenzen oder des Nachweises. Bestehende Regression erweitert um den Sonderfall nach erfolgreichem Queue-Schreiben (simulierter Readback-Fehler, genau ein Logeintrag, unveränderter Wasserstand beim Wiederholungsversuch). Syntaxprüfung, keine lokale Browserausführung; Gesamt-CI auf neuem Head ausstehend. Bei Grün S2b-4c5d Identitätsanlagen, anschließend verbleibende Verbraucherbefunde. Kein produktiver v3-Start, keine Migration oder Merge.


## 36. S2b-4c5d – Identitätsanlagen

[CI 47912306270](https://github.com/hinokop/ShadowTerminal/actions/runs/47912306270) auf `50b338f`: 193/193 (Geo 75, Rest 118), Preflight und Abschlussgate grün; Quittungs-Readback-Regression bestätigt.

- Optionales v3-Profilfeld `identitaetAnlagen`: ausschließlich bekannte Anlage-Slots der drei fiktiven Arbeitsidentitäten. Fehlender Slot nutzt unveränderten RIDB-Altbestand unter `identitaet:<id>:<nr>`; explizit false verhindert Rückfall nach Entfernung. Neuer Slot enthält Dateiname, Größe, MIME, SHA-256 und eindeutige unveränderliche `ANH-ID-<32hex>`-Referenz. Live-v3-Validator prüft Slot-/Ref-Vertrag einschließlich eindeutiger Referenzen.
- Staging realer File-Objekte über vorhandenes RIDB.add (strict), unabhängiger Hash-/Byte-Readback; nur bestätigter Primärcommit schaltet neue Bindung frei. Direkter Dispatch verweigert, explizite Dateigrenze mit aktuellem Ziel/Sitzung/Origin. Kein physisches Überschreiben oder Löschen von Altdatei, Vorgängerversion oder ungebundenem Staging. Bei Quotenfehler im Primärpaar bleibt alte Bindung aktiv. Fehlende/beschädigte aktuelle Version wird nicht durch ältere Datei kaschiert.
- Dateiauswahl und Entfernen unter v3 wieder angebunden, Anzeige nach Commit; Download liest aktuelle Bindung neu und prüft Sitzung/Origin/Hash nach asynchronem Lesen. Legacy-Fallback ohne historischen Hash bleibt als solcher erhalten; keine nachträgliche Echtheitsbehauptung. Bereits heruntergeladene Dateien nicht widerrufbar.
- Neue file://-Regression: Legacy-Lesen, Direktdispatch/ungültiger Slot, Staging/Hash, Quotenrücknahme, Ersatz mit erhaltenem Vorgänger, beschädigter Blob ohne Fallback, Widerruf, Tombstone/idempotente Entfernung und tatsächlicher Dateiauswahldialog über Playwright. Syntax vor Commit kompiliert. Neue Auswahl 194 (Geo 76, Rest 118). Kein lokaler Browserlauf.
- S2c muss portable Export-/Import-, Sicherungs-/Wiederherstellungs- und produktiven Startvertrag einschließlich separater RIDB-Daten und Tombstones definieren; frühe Recovery prüft bisher primär Bild-/Geometrievertrag, kein vollständiger Datei-Bestandsvalidator. Keine physische Bereinigung, keine Migration, kein Merge. Bei Grün S2b-Abschlussinventur mit verbleibenden Verbrauchern und Übergabe an S2c.


## 37. S2b-Abschlussinventur und Übergabe an S2c

[CI 47916191922](https://github.com/hinokop/ShadowTerminal/actions/runs/47916191922) auf `aebf16d`: 194/194 (Geo 76, Rest 118), Syntax/Python/Partition und Abschlussgate bestätigt, Identitätsanlagen-Regression grün. Quellsichtung auf diesem Head: index.html, profil-modul.js, karte-modul.js, recherche-modul.js, akten-modul.js, fall-modul.js, arbeitsstand-modul.js, terminal-intel.js, terminal-exporte.js, terminal-dateibefehle.js, shadow-start.js, profil-bild-start.js und zugehörige ausgewählte Regressionen. Ergänzt die Inventur §33.1; kein vollständiger dynamischer Aufrufgraph oder unabhängiges Abschlussreview.

| Bereich | Befund / Übergabestatus |
|---|---|
| Haupt-/Identitätsbilder, Galerie, SVG/Map, Dossiers | Referenzauflösung an Ansichtsgrenzen; bestätigte Bild-/Dossieraktionen, Schutz- und Revisionsprüfungen in S2b vorhanden. Kein Vollhydrieren. |
| Geometrie, Pins, Sichtungen, Verbindungen, Notizen | Detached Metadatenplan, Primärpaar und Protokoll; v3-Regressionen vorhanden. |
| Arbeitsprofil, Arbeitsstand, Fälle, Briefing, Recherche, Eingang | Normale Anwendungsoperationen angebunden; eigene RIDB-/Eingangsgrenzen erhalten, keine vorgezogene physische Dateibereinigung. |
| Identitätsanlagen | Aktive Slots mit versionierten Dateireferenzen und expliziten Tombstones; Altdateien und Vorgänger erhalten. |
| Auth/Lifecycle | Separater dauerhafter Ereignis-Zwischenspeicher mit Quittung im Primärstand; Sperrung sofortig. Ausstehende Textentwürfe weiterhin RAM; vor Start-/Datenwechselvertrag kein Anspruch auf vollständige Neustartparität. |
| Terminal /intel/images | Asynchroner Metadatenleser mit widerrufbaren Abhängigkeiten; synchroner Zugriff und Versand ausdrücklich verweigert, Dateigröße in ls -l unbekannt. Kein behaupteter vollständiger Shell-/Versandvertrag; S2c klärt stabile Exportprovenienz. |
| Export/Import, Reset, Profil leeren, Fallpakete | Weiterhin nicht freigegeben; keine produktive v3-Umschaltung. |
| Altformate und separate Bestände | v1/v2-Pfade bleiben; AUTH_KEY, VFS, Dokument-IDB, Recherche-IDB, Exportarchiv, Kartenwahl/-cache und weitere Nebenbestände haben eigene Verträge. Vollständiges Backup darf ihren Umfang nicht stillschweigend behaupten. |

**Abschlusskorrekturen:** Bildplaner auf denselben Live-Strukturvalidator wie Metadaten-/Zustands-/Dossierplaner umgestellt (einschließlich Identitätsanlagen). Noch nicht freigegebene Profil-/Zustandsimporte melden die Grenze bereits vor FileReader, erneut bei verspätetem Callback; Reset und Profil-leeren vor Bestätigungsdialog verweigert, verspätete Ablehnung mit Meldung. Direkter Dispatch bleibt geschlossen. Bestehende Modulregression erweitert um unverändertes Rohpaar bei abgewiesenen Datenwechseln, explizite Importmeldungen und Abweisung eines ungültigen Anlagenprofils durch den Bildplaner. Kein neuer Test entfernt oder hinzugefügt. Syntax vor Commit kompiliert.

**S2c-Reihenfolge (Arbeitsauftrag, kein Produktionsrelease):**
1. S2c-0: vollständiger Datenwechsel-/Austauschvertrag, getrennte Reichweite von portablem Profilexport und Sicherung, Referenzinventar und Entscheidung für eingebettete Bilder vs. nicht verlustfrei v2-darstellbare Dateibindungen. Keine bloßen lokalen Referenzen als selbstenthaltende Datei.
2. S2c-1: isolierter Exportplan mit exaktem Payloadreadback, stabilem Snapshot und klarer Scope-Angabe; Legacy v1/v2 bleiben lesbar. Verlustfreie portable Ausgabe bzw. explizite Ablehnung unvollständiger Bestände.
3. S2c-2: Importplan, Identitäts-/Galerie-/Dossier-ID-Remapping, Wiederholungsimport, Referenzprüfung und Staging; Fehler-/Quotenmatrix.
4. S2c-3: Reset/Profil-leeren und Start-/Recovery-Vertrag einschließlich Auth-Nachweis/Queue, RIDB-Bestand, Nebenbeständen und widerrufenen Sitzungen. Explizite Migration und produktive Umschaltung erst bei vollständigem Vertrag und bestätigten Tests.
5. S2c-4: echte Browser-Neustart-/Roundtrip-/Datenwechselregressionen, Vergleichsmessungen und Übergabe S3 (V5). S4: unabhängiges Gesamt-review und Windows-Abnahme.

S2b-Arbeitspaket kann nach grünem Abschlussgate beendet werden; verbleibende Punkte sind keine Freigabe der Produktivmigration. Kein lokaler Browserlauf, keine Löschung, keine Migration, kein Merge.


## 38. S2c-0 – Austausch-, Sicherungs- und Datenwechselvertrag

**S2b-Abschluss:** [CI 47922957235](https://github.com/hinokop/ShadowTerminal/actions/runs/47922957235) auf `e91af29`: Geospatial 76/76, Rest 118/118, Syntax/Python/Partition und Abschlussgate grün; tatsächliche Joblogs einschließlich erweiterter Modulregression geprüft. S2b-Arbeitspaket abgeschlossen, keine produktive v3-Freigabe. Quellbasis für S2c-0: index.html (profilImportKern, profilImportVorbereiten, profilExportieren, exportState, profilEinspielen, k5Reset, PROFIL_LEEREN, Datenwechselgrenzen), recherche-modul.js (RIDB und Fallpaket), akten-modul.js (Eingang), profil-bild-codec.js, profil-bild-start.js, profil-bild-idb.js, docs/datenvertrag.md, CLAUDE.md und verbindlicher Entwicklungsplan. Dokumentationsetappe, keine Anwendungsänderung.

### 38.1 Reichweite – drei unterschiedliche Verträge

| Operation / Artefakt | Enthalten | Nicht enthalten / Einschränkung |
|---|---|---|
| Bestehender Profilexport v1/v2 | Profilmetadaten und eingebettete JPEG-Rohtexte; bestehende Recherchemetadaten | Belegdateien, Identitätsanlagen im RIDB, Zustand/Log als Ganzes, Eingang, VFS, Credential-Speicher, Exportarchiv. Historischer Vertrag bleibt erhalten; externe lokale Verweise sind keine transportierten Dateien. |
| Bestehender Zustandsexport Format 5 | STATE einschließlich Sitzungslog und Altbestand, bisheriger Exportprotokolleintrag | Kein vollständiges Profil oder IDB-Bestand. Ein Import ist Zustandswechsel, kein Profilimport und keine Rücksetzung des Authentifizierungsbestands. |
| Fallpaket v1 | Genau ein Fall, zugehörige Quellen/Fassungen/Beobachtungen/frühere Aussagen, definierte Dossierbezüge und Belegbytes/Manifest | Keine Dossierbilder/-notizen, keine vollständigen Profil-/Pin-/VFS-Daten. Historische Warnungssemantik bei fehlenden Dateien nicht rückwirkend ändern. |
| Vorgeschlagener selbstenthaltender Profilaustausch (siehe §38.2) | Profil, aufgelöste Bildpayloads, aktive profilgebundene Recherchedateien und Identitätsanlagen, nachvollziehbare Abwesenheit/Entfernung | Kein vollständiger Zustands-/Browserbackup, keine Credentials, keine fremden oder ungebundenen Dateiversionen. |
| V5-Sicherungsverwaltung (S3) | Je ausgewähltem Sicherungstyp exakter Originalbestand, Manifest/Prüfsummen und erforderliche Referenzpayloads | Keine implizite Vollsicherung aller Browserstores; alte Sicherungen bleiben erhalten. |
| Eigenständige Nebenbestände | Eingang, VFS und dessen vorhandene Sicherungsformate, Dokument-IDB, verwaltete Exporte, Kartencache/-einstellungen, AUTH_KEY und Auth-Outbox | Eigenständige Verträge beibehalten; kein Ausweiten des Exports oder Löschens ohne ausdrückliche Entscheidung. Exportarchiv bleibt gemäß Entscheidung 25.11.2026 außerhalb dieser Sicherungen. |

Die Bezeichnung „Profil sichern“ im bisherigen UI ist historisch enger als eine vollständige Browsersicherung. S2c muss den tatsächlichen Umfang vor dem Export deutlich machen; kein Download-Klick wird als bestätigte externe Sicherung gewertet.

### 38.2 Formatentscheidung und Vorschlag

- Interne Profilversion 3 bleibt kompakt; sie ist weder eine transportable Datei noch eine neue Zustandsversion. v1/v2 und Fallpaket v1 bleiben lesbar und ihre vorhandenen Exportwege unverändert. Kein Zwang zur Migration für Austausch.
- S2c-1 zuerst: isolierter Exportplan aus bestätigtem v3-Rohpaar. Bilder über bestehende gezielte IDB-Quelle auflösen, genau eine Version je Referenz prüfen, vorhandenen Codec `einbetten` verwenden; Original-JPEG-Rohtext, Galerie-ID, Metadaten, Reihenfolge und unbekannte JSON-Felder erhalten. Kompatibles v2-JSON nur ausgeben, wenn es den vorgesehenen Austauschumfang tatsächlich darstellt. Keinesfalls ein v3-Feld mit lokalen Dateischlüsseln als portable Dateisicherung ausgeben. v2 mit Geometrien nicht künstlich auf v1 reduzieren. Historischen Metadatenumfang und die bisher nicht enthaltenen Belegbytes klar kennzeichnen; bestehende v2-Dateien bleiben gültig.
- Für den **erweiterten selbstenthaltenden Profilaustausch** wird ein eigener, von internem v3 und Fallpaket unterscheidbarer JSON-Umschlag vorgeschlagen (Arbeitsname `fieldterminal-profilpaket`, `v:1`). Dies ist eine technische Entwurfsentscheidung, **noch keine freigegebene Änderung des bestehenden Austauschformats**. Kein Umbenennen oder stilles Erweitern des bisherigen v2-Exports. Vor produktiver Umsetzung Entscheidung über neues Format und UI-Option bestätigen lassen. Entwurf: `{format,v,manifest,inhalt:{profil,dateien,anlagen}}`; Profil als kompatibler eingebetteter Bildbestand, transportinterne Dateikennungen statt Vertrauen in lokale RIDB-Schlüssel, explizite Slot-Zuordnung einschließlich false. Manifest legt Scope, Anzahl, Byte-/Textlänge, Prüfsummenalgorithmus und Hashbasis fest. Kein aktives Auth-Journal oder Zugangsschlüssel in einem Austauschpaket.
- Abwesenheit eines Identitätsslots im internen Format bedeutet Legacy-Fallback, nicht „keine Anlage“. Ein vollständiger Austausch muss die tatsächliche aufgelöste Altanlage übernehmen oder ihre Abwesenheit explizit erfassen; false bleibt false. Neue Dateireferenzen und bestehende Belegdateien nur bei vollständiger, bytegetreuer Prüfung. Historischer fehlender Hash ist keine nachträgliche Authentizitätszusage: der Export kann die aktuelle Datei hashen, kennzeichnet die Herkunft dieses Hashs und ändert den Originalbestand nicht. Fehlende/abweichende aktive Datei blockiert vollständigen Paketexport; keine stille Auslassung oder Rückfall auf Vorgängerversion.
- Integritätsnachweis ist weder Signatur noch Verschlüsselung. Dateibytes SHA-256, Bildrohtext und exakte JSON-Rohtext-Fingerprints gemäß bestehendem SHA-256 UTF-16LE-Vertrag. Keine Hashgleichheit als alleiniger Nachweis für exakte Deduplikation bei bereits vorhandenen Bytes. Größen-/Anzahlgrenzen und sichere Dekodierung vor Import festlegen (bestehende 20-MB-Einzeldateigrenze beachten); Gesamtgrenze und konkrete Serialisierung erst mit Codec/Lastprobe verbindlich fixieren. Keine unnötige Base64-Kopie im Live-Profil.

### 38.3 Referenzinventar und Snapshot

| Speicherort | Bindung / prüfbarer Bestand | Folge |
|---|---|---|
| PROFIL.bilder und PROFIL.galerie[*][*].bild | B1-Referenz, Länge, Hash, exakter Datensatz in fieldterminal.bilder | Export je eindeutiger Referenz, ohne globales Wiedereinbetten in PROFIL. |
| PROFIL.recherche.fassungen[*].anhang | false/Dateischlüssel, Dateigröße, MIME, Hash ggf. null; RIDB `fieldterminal.recherche/dateien` | Metadaten und tatsächlicher Dateiinhalt getrennt; Fall-/Quellen-/Fassungsbeziehungen prüfen. |
| PROFIL.identitaetAnlagen | bekannter Slot, false oder ANH-ID-Referenz; bei fehlendem Slot alter `identitaet:<id>:<nr>`-Schlüssel | Tombstone, Altbestand und neue Bindung nicht vermischen; Hash/Name/Größe prüfen. |
| AK_EINGANG_KEY | `fieldterminal.v1.profil.ablage-eingang`, noch nicht zugeordnete RIDB-Dateien | Separater Scope; keine aktive Fallzuordnung aus Eingang ableiten, kein automatisches Wiedererscheinen oder Löschen. |
| STATE.authNachweis / AUTH_V3_OUTBOX_KEY | Strom und monotoner Quittungswasserstand; `fieldterminal.v1.auth-ausstehend` | Lokaler Betriebszustand; niemals als transportierbare Zugangsberechtigung oder fremder Wasserstand übernehmen. |
| Bildmigrationsmanifest / K5-Journal | Originalrohpaare und Referenzunion, getrennte Marker | Recovery-Artefakte, keine gewöhnlichen Profilexporte. Beide Seiten bei Wiederanlauf prüfen; kein Löschen. |
| VFS, fieldterminal.dok, fieldterminal.exporte und übrige Nebenstores | jeweils eigener Vertrag | Nicht Teil des Profilpakets; keine implizite Migration. |

Export ist eine lesende Operation auf einem bestätigten Snapshot: exklusive Dokument-Lease, aktuelle autorisierte Sitzung, exaktes Live-/Speicher-Rohpaar, keine aktiven/ungeklärten Journale; ausstehende Primäränderungen nicht als gespeichert ausgeben. Entwurf vor Export bestätigen oder explizit als nicht enthalten behandeln. Revisions-/Epochenprüfung vor und nach jedem asynchronen Read und vor Ausgabe; optional erfasste Nebenstände separat exakt vergleichen. Keine IDB-Neuanlage beim bloßen Lesen einer fehlenden erforderlichen Datenbank. Keine Publikation eines Teilergebnisses bei Abbruch. Isolierter Plan liefert Ergebnis/Scope oder Ablehnungsgrund, noch keinen Download und keine Live-Mutation. Protokollierung eines späteren echten Exports ist getrennt von dessen Bytes und nach bestehendem Vertrag zu lösen.

### 38.4 Import- und Datenwechselregeln

- Legacy-Ziel v1/v2 bleibt im bisherigen Loader-/Importvertrag; produktiver v3-Zielpfad erst S2c-2/3. Bestehende Zusammenführung: lokale Hauptbilder und Koordinaten haben Vorrang, Galerie-Dubletten nach Bildinhalt, Zeit und Text; lokale Identität bleibt, wenn gewählt. Alte Dossierkennungen, Pin-/Zonenkollisionen, Unterlagen-/Sichtungs-/Fallbezüge nach vorhandenem semantischen Remapping prüfen. Keine globale Ersetzung von Strings in Bildpayloads/Hash/Dateischlüsseln. Dossier-/Galerie-IDs und transportinterne Dateireferenzen getrennte Namensräume.
- Keine pauschale Hydrierung des gesamten Live-Profils. Falls Legacy-Mergekern einen eingebetteten Wert benötigt, nur abgetrennte kontrollierte Importrepräsentation; vor Primärcommit wieder v3-Referenzen und exakten Zielstand herstellen. Unbekannte oder nicht verlustfrei abbildbare Felder/Dateiverträge explizit melden; kein stilles Verwerfen. Bestehende Toleranz von v1/v2 nicht rückwirkend verschärfen. Kollisionen: nie vorhandene Datei überschreiben; identische Bytes prüfen, ansonsten neue stabile Bindung; Wiederholungsimport muss semantisch idempotent sein. Fremde Tombstones dürfen lokale aktive Anlagen nicht ohne bestätigte Konfliktregel entfernen.
- Reihenfolge: Eingabeformat und Grenzen prüfen → vollständigen abgetrennten Plan mit Referenz-/Konfliktbericht bilden → Staging aller neuen Payloads (immutable, strict/readback) → exakten Ausgangsstand und aktuelle Autorisierung erneut prüfen → bestätigte Primärpaartransaktion → Live-Publikation/Widerruf alter Verbraucher. Fehlschlag vor Primärcommit lässt aktives Paar unverändert; nach unbestätigtem Commit Sperre, kein Blindretry. Ungebundene gestagte Daten bleiben für S3 erhalten.
- Zustand importieren / Reset / Profil leeren sind unterschiedliche Operationen. Reset erhält das Profil nach bisherigem Vertrag, neue Zustandsbasis; Auth-Wasserstand muss zum lokalen Outbox-Strom konsistent bleiben (keinen fremden Nachweis blind übernehmen, keinen lokalen verlieren). Dokument-IDB-Leerung des Legacy-Reset ist separater nachgelagerter Vertrag, keine atomare Zusage; v3 erst nach Bestätigung und definiertem Recovery. Profil leeren entfernt nur die bisher spezifizierten aktiven Bindungen, erhält monotone IDs und nicht betroffene Nebenbestände; alte physische Daten nicht automatisch löschen. Sitzung/Terminal/Entwürfe/Dialogs vor Datenwechsel kontrolliert behandeln. Exakte Reset-/Leeren-Feldmatrix und Auth-Übernahmealgorithmus in S2c-3 vor Freigabe.
- Produktiver Start: Recovery vor Normalisierung und Rendering; beide Journalarten nie gleichzeitig; bestehendes Bildprüfgate um erforderliche Datei-/Auth-Bestandsverträge erweitern; niemals stillen Default als bestätigtes Profil publizieren. Fehlende Referenzen ausdrücklich behandeln, keine ungesicherte Wiederherstellung. Expliziter Migrationsauftrag und exklusive Lease; kein produktiver v3-Start in dieser Etappe.

### 38.5 Abnahme-/Implementierungsgates

| Paket | Nachweis |
|---|---|
| S2c-1 | Isolierter Exportplan; 0/mehrere/geteilte Bilder, exakter Legacy-Roundtrip, Geometrie, fehlende/defekte Referenz, Widerruf während Read, unveränderte Primär-/IDB-Bestände; keine Live-Freigabe. |
| S2c-2 | Legacy- und ggf. separat freigegebener Paketimport, Remapping, Dubletten, Hash-/Slot-/Dateikollisionen, Quoten- und Abbruchmatrix, Wiederholungsimport, vollständiger Vergleich vor/nach. |
| S2c-3 | Konkrete Reset-/Leeren-/Zustandsimport-/Auth-/Nebenbestandmatrix; Start/Recovery mit beiden Journalseiten und Datei-/Auth-Prüfung; explizite Migration, keine stillen Defaults. |
| S2c-4 | Tatsächlicher Browser-Neustart, Export-Reimport mit altem und neuem Profil, Lease-/Sperrwechsel, Speicherfehler, Referenzintegrität, K5-/Terminal-Verbraucher und Vergleichsmessungen. S3/V5 und S4 unabhängiges Review/Windows-Abnahme bleiben Pflicht. |

S2c-0 dokumentiert den Architekturvertrag und den separaten Formatvorschlag; keine Anwendungs- oder Teständerung. Das neue Paketformat ist noch nicht produktiv entschieden, der isolierte kompatible Exportplan kann unabhängig davon beginnen. Keine Migration, Löschung oder Merge. Reine Dokumentationsänderung: Diffprüfung statt absichtlich zusätzlichem Volltest gemäß CLAUDE.md; automatisch ausgelöste CI wird separat ausgewiesen.


## 39. S2c-1 – isolierter kompatibler Exportplan

[CI 47927507508](https://github.com/hinokop/ShadowTerminal/actions/runs/47927507508) auf `f2ffcfa`: 194/194, Geo 76/76, Rest 118/118, Preflight/Gesamtgate erfolgreich; Joblogs geprüft.

- Neues nicht produktiv eingebundenes Modul `profil-bild-export.js`, UMD/CommonJS. Expliziter Auftrag `umfang:'legacy-profil-v2'`, bestätigtes abgetrenntes Rohpaar, vorgeschaltete Live-Validierung und Freigabe-Callback (später Sitzung, Lease, Revision, exaktes Live-Paar, Entwurfspolitik). Beide Journale müssen fehlen; Vergleich des tatsächlichen Speicherpaars vor/nach asynchronem Lesen und vor Ergebnis. Keine Live-Mutation, kein Download, kein Protokolleintrag. Rückgabe nur bei vollständiger Auflösung, sonst Fehler ohne Teiltext.
- Jede eindeutige Bildreferenz einmal lesen, vorhandenen IDB-Adapter mit nurVorhanden und Codec einbetten verwenden; leeres Bildinventar öffnet keine DB. Kanonische v2-Geometrie, unveränderte JPEG-Rohtexte, Galerie-Metadaten und unbekannte JSON-Felder. Rückgabe des historischen Profil-JSON und getrennte explizite Scope-Information (Bildbindungen, eindeutige Datensätze, Fassungen mit externen Dateien, ausgeschlossene Bestände). Historischer Recherchemetadatenumfang bleibt erhalten; externe Belegdateien werden nicht als geprüft oder enthalten ausgewiesen. Kein erweiterter Paketexport und keine Vollsicherung.
- Konservative isolierte Admission: gesperrte Dossiers verhindern einen vollständigen Profilexport; nichtleere v3-Identitätsanlagenkarte einschließlich Tombstones verhindert Altformatausgabe, statt neue Bindungen/Entfernungen zu verlieren oder lokale Referenzen als portable Anlagen auszugeben. Legacy-Anlagen und separate Bestände bleiben außerhalb dieses historischen Scopes. Diese Entscheidungen sind noch keine Änderung der bisherigen UI-/Produktsemantik; vor Live-Freigabe Scope und erweiterte Paketoption abstimmen.
- Neuer Browser-Test in isolierter gerouteter Origin mit echter IndexedDB und LocalStorage: leeres Profil ohne DB-Neuanlage, fehlende DB, gemeinsam referenzierte Bilder, exakter v2-Roundtrip einschließlich Rechteckgeometrie, unbekanntem Feld und Recherchemetadaten, einmaliges Lesen pro Referenz, keine Speicherwrites, veralteter Stand, beide Marker, fehlende Autorisierung/Validierung, falscher Scope, gesperrtes Dossier, Tombstone, Widerruf während IDB-Read, korrupter/fehlender Datensatz und erneute erfolgreiche Auflösung. Fixture verwendet begrenzten Strukturvalidator, kein vollständiger produktiver Start. Gesamtumfang 195 (77+118). Syntaxprüfung; keine lokale Browserausführung.
- S2c-2: isolierter Legacy-Importplan (Dossier-/Galerie-/Geometrie-/Recherche-Remapping und idempotente Referenzübernahme), danach geschützte Live-Integration. Neues Profilpaket weiterhin Vorschlag. Keine produktive Migration/Löschung oder Merge.


## 40. S2c-2a – abgetrennter Legacy-Importplan

[CI 47933861550](https://github.com/hinokop/ShadowTerminal/actions/runs/47933861550) auf `5207f46`: 195/195, Geo 77/77, Rest 118/118, Preflight/Gesamtgate erfolgreich; Exportplan-Regression bestätigt.

- `profilImportPlanV3`: lesender, isolierter Plan in index.html, nicht aus dispatch/UI erreichbar. Exaktes Ausgangspaar, beide Journalgrenzen, vom späteren Adapter gelieferte aktuelle Sitzungs-/Lease-/Revisionsfreigabe, vor/nach asynchronem Lesen. Keine Staging-/Primär-/Live-Mutation. Gültige Legacy-v1/v2-Eingabe, bestehender K5-Mergekern auf abgetrennter v2-Kompatibilitätskopie (nur für Importplanung, keine Live-Hydration). Lokale Hauptbilder haben Vorrang; Galerieabgleich nach exaktem Rohinhalt/Zeit/Text, bestehende Dossier-/Pin-/Zonen-/Recherche-Zuordnung bleibt maßgeblich. Ergebnis erneut auslagern, Zielreferenzen/Struktur prüfen, neue tatsächlich gebundene Bilddatensätze für späteren Writer zurückgeben. Eingehende und lokale Hashgleichheit zusätzlich mit exaktem Rohtext vergleichen; jeder Zielbilddatensatz muss exakt aus einer der Quellen stammen. Kein vollständiger Austausch unbekannter Eingabefelder behauptet; nicht vom Legacy-Kern verarbeitete Top-Level-Felder werden im Plan ausgewiesen.
- Opt-in `opaque` im bisherigen ID-Remapper: Bildwörterbuch-Schlüssel weiterhin umnummerieren, Bildwerte, `bild`, `hash`, `anhang` und `dateiname` nicht textuell umschreiben. Bestehende Legacy-Aufrufe bleiben unverändert. Gefährliche Eigenschaftsnamen in abgetrennten Importdaten vor den alten Dictionary-Helfern ablehnen. Lokale Anlagenkarte und Auth-Nachweis müssen unverändert bleiben.
- Bewusst begrenzter erster Importvertrag: gesperrte lokale/eingehende Dossiers, eingehende neue Identitätsanlagen/Tombstones und externe Dateibindungen werden noch abgewiesen. Historische Profile mit Belegmetadaten benötigen einen expliziten Folgepfad, der fremde lokale Schlüssel niemals als bestätigte Datei übernimmt. Keine Einschränkung produktiver v1/v2-Importe. Text-/Metadaten-Zusammenführung nutzt bisherigen Kern; vollständige Recherche-/Dossier-/Pin-/Zonen-Konfliktmatrix, Semantik unbekannter Felder, Größenbegrenzung und Publikationsvalidierung bleiben für S2c-2b vor Live-Freigabe offen.
- Neue file://-Browserregression: echtes IDB-Readback, keinerlei Writes während Planung, Dossier-Alt-ID und unveränderte synthetische Bildrohwerte, lokale Hauptbildpriorität, Galeriekollision/Dubletten, Zonenbezug und Wiederholungsplanung, abgewiesene Dateibindung/Anlage/Sperre/ungültiges Bild, veralteter Ausgang und Widerruf während IDB-Read. Zweiter Plan auf ausschließlich von Testfixture installiertem Zielpaar; kein Produktivcommit. Gesamtumfang 196 (78+118). Syntax kompiliert, kein lokaler Browserlauf.
- Bei Grün: S2c-2b vollständiger Import-/Staging-/Commit-Vertrag und gezielte Recherche-/Dateireferenzprüfung; neues Profilpaket weiterhin nicht produktiv entschieden. Kein produktiver v3-Start, keine Migration/Löschung oder Merge.
