# Dokumentenarbeit: Konzept (Schritte D1 bis D4)

**Stand:** 02.01.2027. Umsetzung von I2 bis I4 der Roadmap (#145, Abschnitt 9.2), Reihenfolge nach Entscheidung von Shadow vom 24.12.2026 und 01.01.2027; Fortsetzung freigegeben am 02.01.2027. Die Forderungen des [Architekturreviews](https://github.com/hinokop/ShadowTerminal/pull/173#pullrequestreview-6587146071) sind eingearbeitet (Abschnitte 4, 4a und 5).

## 1. Ziel
In den eigenen Unterlagen suchen können: ein Wort eingeben, die Stellen sehen, mit einem Klick an der richtigen Seite landen und die Stelle dem Fall zuordnen. Bisher findet man eine Datei nur über Namen, Fall und Dossier.

## 2. Was schon besteht
- Dateien liegen unverändert in `fieldterminal.recherche`; jede Fassung trägt SHA-256, Größe, Typ und Name.
- Vorschau für PDF, Bild und Text; PDF öffnet an der Fundstelle (`#page=`).
- Fundstellen (Seite, Absatz, Zeichenbereich) an der Beobachtung.
- Dossiersperren gelten für Unterlagen über die Beobachtung und ihre Dossiers.

Nichts davon wird ersetzt. Es fehlt der Text der Dateien, eine Suche darüber und ein Hinweis auf dieselbe Datei an anderer Stelle.

## 3. Schritte

| Schritt | Inhalt | sichtbar |
|---|---|---|
| D1 | Text aus PDF, TXT, MD, CSV und HTML gewinnen und lokal ablegen; gleiche Dateien an der Prüfsumme erkennen | Zustand je Unterlage („Text: 12 Seiten“, „kein Text enthalten“), Hinweis „auch in Fall F-002“ |
| D2 | Suche in der Ablage, neuer Bereich „Suche“ neben Eingang und Meldungen | Treffer mit Textausschnitt, Datei, Seite, Fall; Klick öffnet die Seite |
| D3 | Fundstelle aus einem Treffer übernehmen, Anmerkung an der Stelle | „Als Fundstelle übernehmen“ |
| D4 | Zwei Fassungen vergleichen; DOCX; Texterkennung für Scans erst nach Messung | eigene Entscheidung |

D1 und D2 gehören zusammen und ergeben erst gemeinsam einen Nutzen; zwei Pull Requests, eine Abnahme.

## 4. Grundsätze
- **Originale bleiben unverändert.** Der gewonnene Text ist abgeleitet: eigene IndexedDB, Schlüssel ist die Prüfsumme der Datei zusammen mit der Art der Auslesung (PDF, Text, HTML), denn dieselben Bytes ergeben als `.txt` und als `.html` verschiedenen Text; dazu steht die Fassung der Auslesung. Er darf jederzeit gelöscht und neu erzeugt werden und steht weder im Profil noch im Fallpaket. Die neue Datenbank wird wie die der Meldungen bei Speicherumstellung und Nutzlastinventar eingetragen.
- **Die Prüfsumme sagt, welche Datei es ist, nie, wer sie sehen darf.** Alles Gezeigte geht von den gerade lesbaren Unterlagen aus: Treffer, Dateinamen, Ausschnitte, Zahlen, „auch in Fall X“. Liegt dieselbe Datei in einem lesbaren und einem gesperrten Zusammenhang, ist vom zweiten nichts zu sehen, auch keine Zahl.
- **Sperren:** Gesucht wird nur, was die Unterlage selbst gerade zeigen dürfte (dieselbe Prüfung wie die Vorschau). Eine Sperre wirkt sofort, auch auf eine offene Trefferliste. Es gibt keine Angabe wie „2 Treffer in gesperrten Unterlagen“. Sperre, Abmeldung und Profilwechsel beenden ein laufendes Auslesen und eine laufende Suche; nach jedem Warten wird erneut geprüft. Das Löschen der letzten Unterlage zu einer Datei löscht auch ihren Text; maßgeblich ist der letzte Verweis im Profil, nicht der letzte lesbare. Verwaister Text entfällt beim nächsten Start.
- **Fremder Inhalt:** Text wird nur als Text gezeigt. PDF-Skripte, Formulare, Verweise und eingebettete Dateien werden nicht ausgeführt oder geöffnet. Die Bibliothek läuft vollständig in einem Arbeiter-Thread, aus dem vor ihrem Laden alle Wege ins Netz und in Speicher entfernt sind; nichts wird nachgeladen. Abbruch und Zeitgrenze beenden den Thread selbst.
- **Kein Rätselraten:** Ein gescanntes PDF ohne Text heißt „kein Text enthalten“ und gilt nicht als durchsucht. Die Suche nennt, wie viele Unterlagen sie nicht lesen konnte.
- **Grenzen:** je Datei 20 MiB (die bestehende Grenze für Unterlagen, unverändert), 2.000 Seiten, 5 Millionen Zeichen, 30 Sekunden; zusammen 100 Millionen Zeichen; eine Datei zur Zeit. Je Suche 200 Treffer und 10 Sekunden. Was darüber liegt, wird benannt: „nur die ersten 2.000 Seiten“, „4 Unterlagen nicht durchsucht“.

### 4a. Vertrag für Stellen im Text
Eine Stelle ist immer vollständig oder gar nicht angegeben: Prüfsumme der Datei, Art und Fassung der Auslesung, Seite (ab 1; bei Text- und HTML-Dateien der Abschnitt zu höchstens 50.000 Zeichen, geteilt an Zeilengrenzen), Beginn und Ende als Position im abgelegten Seitentext (UTF-16-Einheiten). Der abgelegte Text ist der ausgelesene, unverändert; gesucht wird auf einer abgeleiteten Form, die jede Position zurückführt:

| Im Dokument | gefunden mit |
|---|---|
| Groß- und Kleinschreibung, Ligaturen | beliebiger Schreibung |
| Überlingen, Straße | überlingen, uberlingen, ueberlingen; strasse, straße |
| „Sicher-“ am Zeilenende, „heit“ | sicherheit |
| „Pflege-“ am Zeilenende, „und Hilfsdienst“ | pflege-, "pflege- und hilfsdienst" (Ergänzungsstrich bleibt) |
| Zeilenumbruch, mehrere Leerzeichen | ein Leerzeichen |

Wechselt die Fassung der Auslesung, gelten alte Stellen nicht mehr stillschweigend: D3 speichert zusätzlich den Wortlaut und prüft ihn. Spalten- und Tabellenfolge werden nicht rekonstruiert; eine Wortfolge in Anführungszeichen kann dort scheitern, obwohl sie auf der Seite steht.

## 4b. Ablage und Widerruf
- **Widerruf gilt bis zuletzt.** Sperre, Abmeldung, „Anhalten“ und verlorene Lesbarkeit werden vor Beginn der Transaktion, nach jedem Warten darin und nach ihrem Abschluss geprüft. Eine laufende Transaktion wird abgebrochen; war sie schon abgeschlossen, entfällt der eigene Eintrag wieder. Kopf und Text tragen dieselbe Marke; passen sie nicht zusammen, gilt der Text als nicht vorhanden.
- **Schreiben nur im Lauf.** Ablegen, Aufräumen und erneutes Lesen geschehen unter einer gemeinsamen Sperre, auf frisch geladenen Köpfen; die Gesamtgrenze zählt in der Transaktion. Andere Fenster werden benachrichtigt. Ein heutiges Profil (v3) gehört ohnehin genau einem Fenster; mehrere gibt es nur noch mit alten Profilen.
- **Bestand.** Alle zwei Sekunden werden Fassungen, Beobachtungen, Quellen, Fälle und Sperren Eintrag für Eintrag verglichen, ohne Dateien zu lesen.
- **Fehler halten nichts an.** Ein unerwarteter Fehler wird an der Datei genannt, der Lauf geht zur nächsten; jede offene Datei kommt je Lauf höchstens einmal an die Reihe. „Erneut lesen“ betrifft genau diese Datei, und ihr bisheriger Text bleibt, bis der neue ihn ersetzt.

## 5. Machbarkeit, gemessen am 02.01.2027
- **PDF:** Nötig ist eine Bibliothek; Browser und Python bringen nichts mit. Vorschlag: pdf.js (Mozilla, Apache 2.0), lokal mitgeliefert, rund 1,8 MB.
- **Fassung:** Die letzte leicht einzubindende Reihe (3.11) hat eine bekannte Lücke: Ausführung fremden Codes beim Öffnen eines präparierten PDF ([GHSA-wgrm-67xf-hhpq](https://github.com/advisories/GHSA-wgrm-67xf-hhpq)). Sie scheidet aus. Neuere Reihen gibt es nur als Module, die unter `file://` nicht unmittelbar laden.
- **Lösung:** Die aktuelle Fassung (6.5.438) läuft unter `file://`, wenn ein gewöhnlicher Arbeiter-Thread sie aus mitgeliefertem Text lädt. Ein Modul-Arbeiter aus einer Blob-Adresse scheitert dagegen. Erzeugt wird die Datei ohne Netz aus dem npm-Paket, geprüft gegen dessen Prüfsumme (`tools/gen-pdfjs.py`).
- **Präparierte Dateien:** Ein PDF mit Skript, Verweisen und extern liegendem Bild sowie der Aufbau der genannten Lücke lösten weder Abruf noch fremden Code aus. Beschädigte, mit Kennwort geschützte und gescannte Dateien werden benannt.
- **Zeit** (Chromium, Cloud-Umgebung, selbst erzeugte Textdateien): 400 Seiten mit 1,5 Millionen Zeichen in 0,7 s, längste Blockade der Oberfläche 14 ms, kein Netzabruf. Zwei echte Bundestagsdokumente mit Spalten, Bildern und eingebetteten Schriften: 166 Seiten in 0,7 s, 136 Seiten (8 MB) in 1,3 s, längste Blockade 20 ms, Spalten in richtiger Folge. Der schwächere Laptop ist nicht gemessen.
- **Suche:** Kein Suchindex zu Beginn. Ein Durchlauf über die gespeicherten Texte ist einfacher und bleibt immer stimmig; ein Index lohnt erst, wenn die Messung auf dem Laptop es verlangt. Gemessen mit D2 an 22 echten Dokumenten (rund 3.600 Seiten, 18 Millionen Zeichen): 0,4 bis 0,5 s je Suche, bei sechsfach gedrosseltem Prozessor 2,7 s, längste Blockade der Oberfläche 81 ms.

## 6. Risiken
- **Reihenfolge des Texts:** PDF speichert Text nach Lage, nicht nach Lesefluss. Bei Spalten und Tabellen können Wortfolgen zerrissen sein; die Suche nach einzelnen Wörtern ist zuverlässiger als die nach ganzen Sätzen.
- **Pflege:** Eine mitgelieferte Bibliothek, die fremde Dateien liest, muss bei Sicherheitsmeldungen erneuert werden. Fassung und Prüfsumme stehen neben der Datei; der Test vergleicht sie.
- **Speicher:** Der Text liegt zusätzlich auf der Platte, in der Regel deutlich kleiner als die Datei.
- **Vertraulichkeit:** Der Text ist so geschützt wie die Datei selbst, also unverschlüsselt im Browserprofil.

## 7. Entscheidungen
Shadow hat am 02.01.2027 die Fortsetzung wie vorgeschlagen freigegeben, ohne die Punkte einzeln zu erörtern. Umgesetzt werden deshalb die Vorschläge; jeder ist ohne Datenverlust änderbar.

1. **Wann wird gelesen?** Beim Zuordnen zu einem Fall von selbst, ältere Unterlagen einmalig auf Knopfdruck. Alternative: immer nur auf Knopfdruck.
2. **Was wird durchsucht?** Nur Unterlagen in Fällen. Dateien im Eingang kommen hinzu, sobald sie zugeordnet sind.
3. **Terminal:** Text je Unterlage nach D2 als eigener, nur lesender Schritt unter `/intel/cases/…`, mit derselben Sichtbarkeit und ohne Kopie ins Dateisystem.

## 7a. Umsetzung von D2 (`dokumente-suche.js`)
- Bereich „Suche“ der Ablage: Eingabe, Fallfilter, Trefferliste, rechts Ausschnitte und Vorschau. Ein Treffer ist eine Seite; alle Wörter müssen auf derselben Seite stehen, Wortfolgen in Anführungszeichen.
- Auch die Angaben einer Unterlage werden durchsucht (Dateiname, Herkunft, Notiz, Textauszug). So sind Bilder und Scans unter ihren Angaben zu finden; als durchsucht zählt ihr Text trotzdem nicht.
- Dieselbe Datei an mehreren Stellen ist ein Treffer und nennt alle lesbaren Fälle.
- **Jeder Treffer hängt an der durchsuchten Fassung:** Unterlage, Fall, Datei, Prüfsumme, Art und Fassung der Auslesung sowie der Wortlaut der Angaben (`DOKSUCHE.bezug`). Weicht der aktuelle Bestand davon ab, verschwinden Treffer, Ausschnitt, Vorschau und Zahl beim nächsten Zeichnen; vor „Seite öffnen“ und „Im Fall zeigen“ wird erneut geprüft.
- **Abdeckung ist belegt, nicht gezählt:** Vollständig durchsucht ist eine Datei nur, wenn ihr ganzer Text gelesen, geladen und bis zur letzten Seite verglichen ist. Teilweise Gelesenes wird gesondert genannt. Hält die Suche vorher an, steht dort auch, von wie vielen Unterlagen die Angaben durchsucht sind.
- **Grenzen** (200 Treffer, 10 Sekunden) gelten vor jeder Unterlage, jeder Seite und jedem Teil einer langen Seite. Seiten über 50.000 Zeichen werden in überlappenden Teilen verglichen; bei 4,9 Millionen Zeichen auf einer Seite blieb die längste Blockade unter 50 ms.
- Frage, Treffer und Ausschnitte stehen nur im Speicher. Jedes Zeichnen filtert sie nach den gerade lesbaren Unterlagen; die Bildschirmsperre löscht sie; ändert sich der Bestand während einer Suche, zählt ihr Ergebnis nicht.
- „Seite öffnen“ und die Vorschau verwenden `#page=`, wie bisher die Fundstelle. Ob Edge in der eingebetteten Vorschau zur Seite springt, ist unter Windows zu prüfen.

## 8. Abnahme von D1 und D2
Regressionen für Sperre und Entsperren bei offener Trefferliste, Löschen, Abbruch, beschädigte und verschlüsselte PDF, Datei ohne Text, Umlaute und Trennstriche, gleiche Datei in zwei Fällen, Überschreiten der Grenzen, Speicherumstellung und Fallpaket unverändert, kein Netzabruf. Windows: eigene PDF (an einer Kopie), Zeit auf dem Laptop.
