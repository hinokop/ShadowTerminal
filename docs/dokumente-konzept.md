# Dokumentenarbeit: Konzept (Schritte D1 bis D4)

**Stand:** 02.01.2027, Entwurf. Umsetzung von I2 bis I4 der Roadmap (#145, Abschnitt 9.2), Reihenfolge nach Entscheidung von Shadow vom 24.12.2026 und 01.01.2027. Noch kein Produktcode.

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
- **Originale bleiben unverändert.** Der gewonnene Text ist abgeleitet: eigene IndexedDB, Schlüssel ist die Prüfsumme der Datei und die Fassung der Auslesung. Er darf jederzeit gelöscht und neu erzeugt werden und steht weder im Profil noch im Fallpaket. Die neue Datenbank wird wie die der Meldungen bei Speicherumstellung und Nutzlastinventar eingetragen.
- **Sperren:** Gesucht wird nur, was die Unterlage selbst gerade zeigen dürfte (dieselbe Prüfung wie die Vorschau). Eine Sperre wirkt sofort, auch auf eine offene Trefferliste. Es gibt keine Angabe wie „2 Treffer in gesperrten Unterlagen“. Das Löschen der letzten Unterlage zu einer Datei löscht auch ihren Text.
- **Fremder Inhalt:** Text wird nur als Text gezeigt. PDF-Skripte, Formulare, Verweise und eingebettete Dateien werden nicht ausgeführt oder geöffnet; kein Netzabruf.
- **Kein Rätselraten:** Ein gescanntes PDF ohne Text heißt „kein Text enthalten“ und gilt nicht als durchsucht. Die Suche nennt, wie viele Unterlagen sie nicht lesen konnte.
- **Grenzen:** je Datei 50 MiB und 2.000 Seiten, 5 Millionen Zeichen; 30 Sekunden je Datei; eine Datei zur Zeit, abbrechbar. Was darüber liegt, wird benannt.

## 5. Machbarkeit, gemessen am 02.01.2027
- **PDF:** Nötig ist eine Bibliothek; Browser und Python bringen nichts mit. Vorschlag: pdf.js (Mozilla, Apache 2.0), lokal mitgeliefert, rund 1,8 MB.
- **Fassung:** Die letzte leicht einzubindende Reihe (3.11) hat eine bekannte Lücke: Ausführung fremden Codes beim Öffnen eines präparierten PDF ([GHSA-wgrm-67xf-hhpq](https://github.com/advisories/GHSA-wgrm-67xf-hhpq)). Sie scheidet aus. Neuere Reihen gibt es nur als Module, die unter `file://` nicht unmittelbar laden.
- **Lösung:** Die aktuelle Fassung (6.5.438) läuft unter `file://`, wenn ein gewöhnlicher Arbeiter-Thread sie aus mitgeliefertem Text lädt. Ein Modul-Arbeiter aus einer Blob-Adresse scheitert dagegen.
- **Zeit** (Chromium, Cloud-Umgebung, selbst erzeugte Textdateien): 400 Seiten mit 1,5 Millionen Zeichen in 0,7 s, längste Blockade der Oberfläche 14 ms, kein Netzabruf. Echte PDF mit Spalten, Bildern und eingebetteten Schriften sind nicht gemessen, der schwächere Laptop ebenso wenig.
- **Suche:** Kein Suchindex zu Beginn. Ein Durchlauf über die gespeicherten Texte ist einfacher und bleibt immer stimmig; ein Index lohnt erst, wenn die Messung auf dem Laptop es verlangt.

## 6. Risiken
- **Reihenfolge des Texts:** PDF speichert Text nach Lage, nicht nach Lesefluss. Bei Spalten und Tabellen können Wortfolgen zerrissen sein; die Suche nach einzelnen Wörtern ist zuverlässiger als die nach ganzen Sätzen.
- **Pflege:** Eine mitgelieferte Bibliothek, die fremde Dateien liest, muss bei Sicherheitsmeldungen erneuert werden. Fassung und Prüfsumme stehen neben der Datei; der Test vergleicht sie.
- **Speicher:** Der Text liegt zusätzlich auf der Platte, in der Regel deutlich kleiner als die Datei.
- **Vertraulichkeit:** Der Text ist so geschützt wie die Datei selbst, also unverschlüsselt im Browserprofil.

## 7. Entscheidungen für Shadow
1. **Wann wird gelesen?** Vorschlag: beim Zuordnen zu einem Fall selbsttätig, für ältere Unterlagen einmalig auf Knopfdruck. Alternative: immer nur auf Knopfdruck.
2. **Was wird durchsucht?** Vorschlag: nur Unterlagen in Fällen. Dateien im Eingang kommen hinzu, sobald sie zugeordnet sind.
3. **Terminal:** Vorschlag: Text je Unterlage später unter `/intel/cases/…` lesbar, damit `grep` ihn findet; nach D2, eigener Schritt.

Solange nichts anderes entschieden ist, gelten die Vorschläge.

## 8. Abnahme von D1 und D2
Regressionen für Sperre und Entsperren bei offener Trefferliste, Löschen, Abbruch, beschädigte und verschlüsselte PDF, Datei ohne Text, Umlaute und Trennstriche, gleiche Datei in zwei Fällen, Überschreiten der Grenzen, Speicherumstellung und Fallpaket unverändert, kein Netzabruf. Windows: eigene PDF (an einer Kopie), Zeit auf dem Laptop.
