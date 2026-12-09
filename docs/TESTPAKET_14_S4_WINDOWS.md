# Windows-Testpaket 14 – V4/V5 Speicherarchitektur, S4-Abnahme

**Status:** Abnahmekandidat, noch keine Freigabe. PR #146, Branch `feature/post-k5-speicherarchitektur`. Exakter Commit und Gesamt-CI-Link stehen im zugehörigen PR-Kommentar; ausschließlich diesen unveränderlichen Commit verwenden, nicht die bewegliche Branchspitze. Erst nach grünem Gesamtgate und gezieltem R1–R4-Abgleich beginnen. Kein automatischer Merge.

## 1. Vorbereitung (Sicherheit)

- Windows und Edge-Version, Python 3, Medium (SSD/USB), freier Speicher, Größe des Profilordners und ungefähre Anzahl/Größe der Bilder notieren. Edge vollständig beenden. Originalanwendung und vollständigen Profilordner separat und unverändert sichern, einschließlich Archiv, lokaler Konfiguration und Nebenbeständen. Ausschließlich isolierte Testkopien verwenden; keine produktive Migration.
- Exakten Commit als ZIP entpacken oder einen neuen Checkout erstellen; `git rev-parse HEAD` prüfen, wenn Git verwendet wird. Separater Testordner A, Testkopie C für fremde Importe, zusätzliche wegwerfbare Kopie R für Recovery. Jeweils eigener Profilordner. Die eigene lokale `kartenschluessel.js` aus gesicherter Konfiguration neben index.html kopieren, nie committen oder teilen. Testdateien: eine kleine Textdatei (z. B. Inhalt „Paket14-Beleg“), zwei unterschiedliche JPEGs, ein größerer realistischer Bildbestand. Optional SHA-256 der Textdatei mit `Get-FileHash -Algorithm SHA256 <Pfad>` notieren.
- Start regulär über `START_TERMINAL.bat` mit lokaler Python-Dateibrücke. Für bewussten Vergleich optional `START_TERMINAL.bat --no-bridge`; kein Ersatz für reguläre Abnahme. Nie zwei schreibende Anwendungen auf denselben Profilordner richten.

## 2. Abnahmematrix

| ID | Schritt | Erwartung |
|---|---|---|
| A1 | Kopie A vor Migration starten, Dossiers, Galerie, Notizen, Fall, Quellen, Pins/Zonen, Identität, Archiv prüfen. | Altbestand vorhanden, keine ungewollte Änderung. |
| A2 | Kaltstart mit vollständig beendetem Edge fünfmal messen; jeweils Zeit bis bedienbarer Oberfläche. | Baseline dokumentiert; keine willkürliche Verzögerung. |
| M1 | Profil → Bildspeicher umstellen, zuerst abbrechen. Dialog vollständig lesen. | Zustand unverändert; Grenzen zu Format 5, gesperrten Dossiers, Profil-JSON, Beweiserhalt und Retention sichtbar; Zustimmung erforderlich. |
| M2 | Terminal schließen, offene Eingaben abschließen, explizit zustimmen. | Umstellung bestätigt, Neustart exklusiv, alte Bilder/Galerien und Dossierbestände unverändert. |
| M3 | Kaltstart fünfmal wie A2. | Zeit/Median und subjektive Reaktionsfähigkeit protokollieren; Bildbestand vollständig. |
| R1 | Nur wegwerfbare Kopie R: Edge während Migration über Task-Manager beenden, neu starten. | Bestätigter Alt-/Neustand oder klare Schutzmeldung; bei unbestätigtem Stand keine weiteren Schreibversuche. Nicht am Original testen. |
| R2 | Zweiter Start mit demselben Testprofil. | Schreibschutz/klare Meldung, keine konkurrierende Mutation. |
| U1 | Dossier anlegen, bearbeiten, sperren/entsperren, Bilder/Galerie ändern; Notizen bearbeiten; Neustart. | Daten und Bilder korrekt, keine verschluckten Eingaben. |
| U2 | Karte: 2D/3D, Zoom, Pan, Pin, Zone, Messung, Sichtung, Verbindungsbestand bestätigen. | Geometrie, Auswahl, Popup, Navigation und Reaktion korrekt; Onlineoption nur nach Freigabe. |
| U3 | Fall anlegen, Text, Datei und Einträge hinzufügen; Unterlagenlink, Fallpin und Rückkehr. | Bezüge/Dateibytes korrekt; keine falsche Erfolgsmeldung. |
| U4 | Terminal: `map`, `map PIN-...`, `open P-...`, gültiger `/intel/...`-Pfad, ungültiges Ziel mit `|| echo FAIL`; Archiv/VFS und lokale Dateibrücke, Ab-/Anmeldung. | Erfolg nur bei Navigation; Fehlercode/Folgekommando stimmt, kein Datenverlust. |
| E1 | Fallpaket mit Text/Datei über Dossier-Datentransfer wählen und exportieren; danach im selben Panel importieren. | Auswahl blockiert Import nicht; echter ungespeicherter Entwurf blockiert. Datei im Downloadordner vorhanden. |
| E2 | Frische Kopie C umstellen, Paket importieren, Bestätigung lesen, Datei öffnen/Hash vergleichen; identisches Paket erneut importieren. | Bytes identisch, neue Datensätze nur einmal, keine Überschreibung; vorhandene Daten bleiben. |
| E3 | In C denselben Fall lokal abweichend bearbeiten, zuvor exportierte Konfliktkopie erneut importieren; Paket dieser Kopie in weiteren Testbestand mit kollidierenden Kennungen übernehmen, wiederholen. | Herkunft bleibt erhalten, Konfliktkopie neue Kennung, Wiederholung unverändert, alle Quellen/Fassungen/Beobachtungen erhalten. |
| E4 | Paketdatei in separater Kopie manipulieren (z. B. Base64 ändern, ohne Hash anzupassen); Auswahl abbrechen; mit gesperrtem Dossier importieren. | Verweigert, kein neuer Fall/Dateibezug; Entsperrung erst bewusst. |
| E5 | Zustand exportieren, Format 5 prüfen, direkt rückimportieren; nach Dossiernotiz erneut rückimportieren. | Erster Rückimport möglich, späterer abweichender Dossierkern ausdrücklich verweigert; alte Formate 2–4 nicht zugelassen. |
| E6 | Profilexport an geeignetem entsperrtem Testbestand ohne Identitätsanlagen/Fehlendmarker; bei Identitätsanlage erneut. | Portabler Export ist keine Vollsicherung, enthält keine externen Dateien; bei Anlage/Fehlendmarker verweigert. |
| E7 | Fehlender/abweichender Beleg nur mit dafür vorbereiteter Testfixture; Manifest und UI-Warnung prüfen (automatisierte Regression deckt abweichende Bytes ab). | Fehlendmarkierung ohne lokale Auflösung; abweichend/ungeprüft nur Beweiserhalt, nicht in v3 importierbar. Keine echte Datei absichtlich beschädigen. |
| B1 | Sicherungsverwaltung: inventarisieren, einzelne erlaubte Sicherung exportieren; nur auf entbehrlicher Kopie exakte externe Datei für Entfernung auswählen. | Beschädigte/unklare Sicherung geschützt, keine aktive Nutzlast gelöscht; externe Datei muss exakt passen. |
| B2 | Fall-/Bild-/Dateiverknüpfung auf Testkopie entfernen, neu starten, Profilgröße notieren. | Aktive Verknüpfung weg, physische Nutzlasten bis V5 bewusst erhalten. |
| Z1 | Edge vollständig schließen, Testprofil kopieren und Kopie starten. | Bestand/Dateien/Bilder vollständig; keine laufende Ordnerkopie. |

## 3. Automatisierte Prüfbasis

Gesamt-CI: Syntax/Partition, Geospatial, Rest, Gesamtgate auf demselben Commit. Gezielt (Node 22, Playwright 1.57.0, Chromium, MapLibre 4.7.1, lokale Kartenschlüsselkonfiguration): `node tests/geospatial-s2b-recherche-live.js`, `node tests/geospatial-s2b-zustand-live.js`, `node tests/geospatial-s2c-startintegration.js`, `node tests/geospatial-s3-sicherungen.js`, `node tests/runall.js --plan`. CI verwendet Linux, nicht Windows. Die Standardauswahl ist nicht zusätzlich unter Windows zwingend auszuführen. Eine manuelle Windows-Abnahme ist erforderlich.

## 4. Ergebnisvorlage

- Commit / Windows / Edge / Python / Medium:
- Bildzahl und Profilgröße vorher/nachher:
- Startzeit vorher (5 Werte, Median) / nachher (5 Werte, Median):
- A1–Z1: OK / Fehler / nicht geprüft (mit Grund):
- Reaktionsfähigkeit / Karte / Terminal / Dossiers:
- Auffälligkeit: Schritt, erwartetes/tatsächliches Verhalten, ggf. bereinigter Screenshot; keine Zugangsdaten oder echten Dossierinhalte veröffentlichen.
- Verbleibende Grenzen (Zustandsimport 2–4 bzw. fremder Dossierkern, Profil-JSON bei Anlagen/Fehlendmarker, Beweiserhaltungsdateien, vorläufige Retention) verstanden und für diese Version akzeptiert: ja/nein.
- Abnahme bestanden: ja/nein. **Ausdrückliche Mergefreigabe:** ja/nein.

Nach Abnahme und Freigabe: Merge von #146 mit festem Head, Post-Merge-Gate; anschließend V5 (gesicherte physische Speicherbereinigung), B1 (Bootstrap und Zugang), K6 (Kartenorganisation/Quellen), Intelligence-Roadmap #145. Kein Schritt vorgezogen.
