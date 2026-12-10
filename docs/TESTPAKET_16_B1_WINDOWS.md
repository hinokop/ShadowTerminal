# Windows-Testpaket 16 – B1 Bootstrap und Session Initialization

**Status:** Vorbereitung, noch kein freigegebener Abnahmekandidat. PR #148. Den unveränderlichen Commit und Gesamt-CI-Link erst nach grünem Gate und Gesamtreview im PR-Kommentar festlegen. Kein Test am Originalprofil, kein Merge ohne ausdrückliche Freigabe.

## Vorbereitung

- Windows-/Edge-/Python-Version und Medium notieren. Edge vollständig schließen. Gesichertes Original einschließlich Profil, Archiv und lokaler Konfiguration nicht verändern. Exakten Kandidaten separat entpacken; eigene optionale Kartenschlüsseldatei ausschließlich lokal übernehmen. Mit einer frischen und einer getrennten Kopie eines bestehenden, gesicherten Testprofils arbeiten.
- Vorherige Version und Kandidat möglichst auf demselben Medium mit vergleichbarer Testkopie messen. Keine Zugangsdaten, Hashes, realen Dossierdaten oder Kartenschlüssel in Berichten veröffentlichen.

## Abnahme

| ID | Schritt | Erwartung |
|---|---|---|
| B1-A | Regulärer Start über START_TERMINAL.bat, CMD und Edge beobachten | Zeitgestempelte Boot-/Deskriptorzeilen, direkt bedienbares Gate nach echter Vorstartprüfung; kein alter Fortschrittsbalken oder „connected to“-Text. |
| B1-B | Start erneut, Taste während CMD-Sequenz drücken | Sequenz überspringbar; Edge startet; korrekte Fensterplatzierung. |
| B1-C | Frisches Profil: Erstkonfiguration, Anmeldung, Entsperren, Abmelden, erneutes Starten | Kennung bleibt erhalten; erneute Erstkonfiguration unerwartet. Nur eine Rendezvous-Meldung pro Brückensitzung, bei Entsperren keine zusätzliche; Abschlusszeile einmalig. |
| B1-D | Ausschließlich frische Testkopie: falsche Kennung dreimal, neu laden | Fehlversuchscode im regulären Start, echte Sperre bleibt nach Reload erhalten; keine zusätzliche Zugriffsfreigabe. Nach Ablauf korrekte Anmeldung. |
| B1-E | Bestehende Profilkopie regulär öffnen; Dossier, Bild, Notiz, Kartenpin, Fall, Terminal und Archiv prüfen; wieder schließen und öffnen | Bestand und Kennung unverändert nutzbar. |
| B1-F | Auf separaten Testkopien Archivordner bzw. erforderliche Programmdatei umbenennen, dann starten; danach wiederherstellen | Reale Fehlermeldung vor inszenierter Ausgabe, kein falscher Erfolg. Kein Entfernen produktiver Dateien. |
| B1-G | --no-bridge starten, regulär anmelden und abmelden | Keine CMD-Boot-Inszenierung; UI funktionsfähig; Archivbefehle melden fehlende Brücke korrekt. |
| B1-H | Regulärer Start, Brücke auf Testkopie schließen, z. B. Strg+C, dann UI/Archiv prüfen | Brückenausfall blockiert keine lokale Anmeldung, keine falsche Archivbestätigung; Strg+C beendet Brücke. |
| B1-I | Kompetenzprofil, Identitäten, XMPP-Protokoll (falls entsprechende Funktion genutzt), Dienstanzeige und wget prüfen | Neue neutrale Texte; reale Speicher-/Fehlerhinweise unverändert. Kein Eingriff in historische Einträge. |
| B1-K | Regulärer Start, anmelden, „Beenden“ | Abmeldezeilen in einem eigenen Feld, nicht auf der Libelle; jede Zeile wird abgeschlossen („Kanal geschlossen.“, „Sitzungsschlüssel gelöscht.“, „Verbindung getrennt.“), kein stehendes „…“; Adresszeile zeigt `/`. CMD: Abschlusszeile, Fenster schließt. |
| B1-L | Regulärer Start, anmelden, Anwendungsfenster über X schließen; Wiederholung mit Alt+F4 und ohne Anmeldung (nur Zugangsschirm) | CMD zeigt nach etwa 6 s `Interrupt: exiting cleanly.` und schließt etwa 1,5 s später. Kein Hängenbleiben des CMD-Fensters, keine Edge-Hintergrundprozesse, die es offen halten. |
| B1-M | Regulärer Start, anmelden, F5 (Neuladen); danach Fenster minimieren bzw. in den Hintergrund legen und mindestens 5 min warten | CMD bleibt offen, keine Abschlusszeile; nach Rückkehr Archiv über das Terminal erreichbar (`ls` im Archiv). Falls die Brücke im Hintergrund endet: Befund mit Edge-Einstellungen (Effizienzmodus, schlafende Tabs) notieren. |
| B1-J | Kaltstart mit vollständig geschlossenem Edge fünfmal messen (vorher/nachher) | Zeit bis bedienbares Gate und von Kennungseingabe-Bestätigung bis bedienbarer Arbeitsansicht getrennt notieren; Median vergleichen. Keine harte Systemzeitgarantie. |

Die Warnung nach 45 s sowie Schema-/Token-/Origin-/Host-Fehler werden in automatisierten Brückentests geprüft; manuell nur bei gefahrloser Reproduktion, keine absichtliche Beschädigung produktiver Profile. Recovery-/Datenschutzregressionen bleiben Teil des Gesamtgates.

## Ergebnis

- Commit, CI, Windows, Edge, Python, Medium:
- B1-A bis M: OK / Fehler / nicht geprüft (Grund):
- Zeiten vorher/nachher (je fünf Werte, Median):
- Kennung und bestehende Daten nach Neustart bestätigt: ja/nein
- Abnahme bestanden: ja/nein; ausdrückliche Mergefreigabe: ja/nein
