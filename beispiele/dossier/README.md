# Dossierpakete – kurze Windows-Anleitung

Alle Daten in den Beispielen sind ausdrücklich **fiktiv**. Die beiden Bilder sind synthetische geometrische Farbflächen, die Textdatei enthält einen erfundenen Testbeleg. Keine realen Ermittlungsdaten. Die Koordinaten dienen allein zur Kontrolle des Kartenvertrags.

## 1. Importieren und wieder exportieren

1. Shadow Terminal über den regulären Windows-Launcher starten. **Nur im Testprofil bzw. mit geschlossener, geprüfter Profilordner-Sicherung arbeiten.** Neue Installationen verwenden automatisch den aktuellen Bildspeicher. Bestehende eindeutig kompatible Profile werden nach erfolgreicher Kennungsprüfung automatisch übernommen und intern als ursprüngliches Rohpaar samt Bildern gesichert. Bei einer Ausnahme bleibt die Umstellung aus; unter Profil → Wartung → Bildspeicher umstellen die Hinweise und Konsequenzen lesen und bewusst bestätigen. Die interne Sicherung ersetzt keine vollständige externe Profilordnerkopie.
2. Modul Dossiers öffnen, Neues Dossier → Dossier importieren wählen und `beispiel.json` auswählen. Die Vorschau zeigt ein neues eigenes Dossier und die Position (52.52 / 13.405). Bestätigen. Auf der Karte erscheint der Dossiermarker, kein zusätzlicher PIN.
3. `beispiel.zip` auf dieselbe Weise laden. In der Vorschau zwei JPEGs, einen Beleg, einen Pin, eine gekoppelte Sichtung und eine Zone prüfen. Bilder und Dateiformat werden automatisch geprüft. Eine optionale Prüfkopie des Belegs kann heruntergeladen werden. Die Übernahme einmal bestätigen. Ein Download einer Prüfkopie bleibt auch nach Abbruch bestehen.
4. Neues Dossier in der Liste ausdrücklich auswählen. Hauptbild, Galerie, Notiz, Kurzlage mit anklickbarem Unterlagenverweis, Fall und Kartenobjekte prüfen. Pin und Sichtung müssen wechselseitig verbunden sein, die Sichtung verweist auf die Zone. Die Zone ist mit dem Beleg verbunden. Kein automatischer Kartensprung.
5. Dasselbe unveränderte ZIP bei noch vorhandener Kopie erneut laden: neutrale Meldung bereits importiert, keine weiteren Dossiers oder Marker. Nach Löschen der Kopie ist ein erneuter Import mit neuer lokaler Kennung möglich. Profil sichern beim neuen Dossier erzeugt ein ZIP mit automatisch geprüftem Manifest; beim JSON-Dossier eine JSON-Datei. Ein nativer Reexport enthält neue lokale Herkunftsmetadaten und ist nicht notwendigerweise dieselbe Paketidentität. Er kann als neue Kopie importiert werden. Für Rundläufe ein separates Testprofil benutzen.
6. Abbruch der Vorschau darf keine Nutzerdaten übernehmen. Gesperrte/fehlende Referenzen und nicht lesbare Dateien blockieren die Ausgabe. Kein Export als vermeintliche Vollsicherung.

## 2. Eigenes Paket erstellen (auch mit KI)

**Für KI-Systeme:** [verbindliche KI-Formatvorlage](KI-FORMATVORLAGE.md) zusammen mit dem Rechercheauftrag und der Anzahl vorhandener Aufnahmen übergeben (z. B. ein Profilbild und vier Aufnahmen). Die Vorlage erzeugt passende Galerieeinträge mit aufnahme.jpg, aufnahme_2.jpg usw.; tatsächliche Bilddateien entsprechend benennen. Im Fehlerdialog werden mehrere erkennbare Probleme gemeinsam aufgelistet; die strikte Prüfung bleibt bindend. Nur leere optionale Pin-/Sichtungs-/Zonenverweise werden als fehlende Felder behandelt und in der Vorschau angegeben.

`beispiel.json` ist direkt bearbeitbar. Nur UTF-8-JSON, keine Markdown-Codezäune im gespeicherten File. Pflichtfelder: format = shadow-terminal-dossierpaket, v = 1, dossier.typ (Person, Organisation, Ort), dossier.name, dossier.land (gültiger Ländercode des Szenarios). Alle weiteren Felder sind optional, sofern der jeweilige Referenzvertrag geschlossen bleibt. Nicht bekannte Informationen weglassen; keine erfundenen Quellen, Bewertungen, Zeitpunkte oder Koordinaten. Alle angegebenen Zeitpunkte als UTC ISO-8601 mit Sekunden, optional Millisekunden. Position numerisch als {"breite":52.52,"laenge":13.405}, WGS84, Breite ±85, Länge ±180; nicht automatisch aus Adressen ermitteln lassen.

Für Bilder/Dateien: Beispiel-ZIP entpacken, `dossier.json` und die Dateien anpassen. Struktur:

~~~text
dossier.json
bilder/profil.jpg
bilder/aufnahme.jpg
belege/test.txt
~~~

Die angegebenen relativen Dateinamen müssen exakt stimmen. JPEG, PNG und statisches WebP für Hauptbild/Galerie (max. 8 MiB Quelle, 4096 je Dimension/16 MiPixel); gültiges JPEG im bisherigen Speicherlimit von 337482 Bytes bleibt unverändert. PNG/WebP auch bei falscher Bildendung erkannt und lokal in JPEG bis 337482 Bytes umgewandelt, ggf. verkleinert und Transparenz weiß. Originalbilddateien werden dadurch nicht extern verändert, aber nicht zusätzlich im Profil gespeichert. Höchstens ein Hauptbild/60 Galerieaufnahmen. Belegdateien maximal 20 MiB je Datei; JSON maximal 1 MiB, entpackter Gesamtumfang maximal 64 MiB und zusätzliche ZIP-/Eintragsgrenzen. Belege nur über die Fall/Quelle/Fassung/Beobachtung-Struktur referenzieren. Keine Base64-Felder, beliebigen Dateipfade oder URL-Referenzen. Keine ZIP-in-ZIP, Verschlüsselung oder fremden Einträge. Dateipfade nur in bilder/ und belege/, portable ASCII-Namen. Windows: die Inhalte des Arbeitsordners auswählen und als ZIP komprimieren, `dossier.json` direkt an der Archivwurzel oder in einem einzigen gemeinsamen äußeren Paketordner. Bei manuell geänderten nativen Exporten das alte Manifest entfernen; die Anwendung prüft tatsächliche Bytes und berechnet Prüfsummen selbst. Ein vorhandenes Manifest muss vollständig stimmen; es belegt Integrität, nicht Herkunft oder Wahrheit.

Paketlokale IDs wie p1, s1, z1, f1, q1, v1, b1 sind nur innerhalb des Pakets gültig und müssen eindeutig sein. Pin/Sichtung gegenseitig referenzieren; Beziehungsziele werden beim Import ausdrücklich zugeordnet. Kurzlage ohne Format ist Klartext. Bei html-basis sind nur die dokumentierten Basis-Tags erlaubt, bei html-belege zusätzlich exakt paketlokale Belegverweise (wie im ZIP). Keine beliebigen HTML-Attribute oder Skripte. Vollständigen Feldvertrag siehe [Implementierung und Grenzen](../../docs/ux-dossieraustausch-konzept.md) und die verbindlichen Validatoren [Struktur](../../dossier-paket-struktur.js), [Karte](../../dossier-paket-karte.js), [Belege](../../dossier-paket-belege.js), [Referenzen](../../dossier-paket-referenzen.js). Unbekannte Felder werden abgelehnt, nicht still übernommen.

## 3. Abgrenzung

Profil → Wartung enthält weiterhin kompatiblen Gesamtprofil-Import/-Export, Sicherungsverwaltung, Bildspeichermigration und Speicherbereinigung. Einzeldossierpakete ersetzen keine Sicherung des geschlossenen Profilordners. Lokale Standardbilder benötigen die authentifizierte Launcher-Dateibrücke; ohne lesbares Original kein stiller Teil-Export. Gemeinsame Fälle benötigen explizite Auswahl und vollständige Inhalts-/Dateifreigabe. Die Anwendung redigiert frei formulierte Texte nicht automatisch. Die Beispiele benötigen keine Internetverbindung.
