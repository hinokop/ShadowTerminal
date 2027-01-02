# Datenvertrag Fallkern (Entwurf 1)

Stand 13. November 2026. Gilt für das Recherchewerkzeug ohne Szenario, Handler, Mission und Timer. Der Vertrag beschreibt Daten, keinen Code. Änderungen daran werden zuerst hier vorgenommen und von zwei Seiten geprüft (Umsetzung und unabhängige Gegenprüfung).

## 1. Grundregeln

1. **Stabile IDs.** Jedes Objekt erhält bei der Anlage eine ID, die nie wiederverwendet wird, auch nicht nach Löschen, Leeren oder Import. Anzeigenummern sind davon getrennt. Der Zähler ist Teil der gespeicherten Daten und wird bei Export und Import mitgeführt.
2. **Eine Aussage ohne Fundstelle darf als Entwurf gespeichert werden.** Sie erscheint nie als belegt und erhält beim Export keine Ersatzquelle. Fehlende Angaben werden als fehlend angezeigt, nie ersetzt.
3. **Drei getrennte Zeitangaben.** Ereigniszeit (wann geschah es), Veröffentlichungszeit (wann wurde es veröffentlicht), Erfassungszeit (wann wurde es eingetragen). Jede darf fehlen. Eine ungefähre Angabe wird als Intervall gespeichert, nicht als Punkt.
4. **Unbewertet ist der Ausgangswert.** Quellengüte und Informationsglaubwürdigkeit (A–F / 1–6) werden getrennt gespeichert und je mit Begründung. Ohne Eintrag gilt „unbewertet“, nie „gesichert“.
5. **Verweise auf konkrete Fassungen.** Eine Quelle verweist auf eine Fassung (Hash, Abrufzeit). Wird ein Dokument aktualisiert, entsteht eine neue Fassung. Frühere Vermerke bleiben an ihrer Fassung.
6. **Originale bleiben unverändert.** Der Anhang einer Quelle wird bytegetreu gespeichert. Vorschauen und abgeleitete Texte sind eigene Objekte und als abgeleitet gekennzeichnet.
7. **Kein stilles Verwerfen.** Jeder Import meldet, was übernommen, als identisch erkannt, als Konflikt behandelt oder abgelehnt wurde. Ein fehlerhafter Import ändert den Zielbestand nicht.
8. **Getrennter Speicher.** Der Fallspeicher ist unabhängig vom Altprofil. Altdaten werden nur lesend und nach Vorschau übernommen, mit Kennzeichnung „Legacy, Herkunft ungeprüft“.

## 2. Objekte

| Objekt | Pflichtfelder | Weitere Felder |
| --- | --- | --- |
| Fall | id, titel, frage, zustand (offen, ruhend, abgeschlossen) | erfasst, geaendert, notiz |
| Quelle | id, fall, art (Datei, Link, Text, Eigenbeobachtung) | herkunft, url, abruf, aktuelleFassung, guete (A–F, Begruendung), kette (siehe 3) |
| Fassung | id, quelle, erfasst | hash (SHA-256), dateiname, groesse, typ, anhang (Schlüssel im Binärspeicher, `false` ohne Datei), veroeffentlicht |
| Beobachtung | id, fassung, fundstelle | zitat, ereignis (Intervall), ort (siehe 4), dossiers[] (profilweite Dossier-IDs), erfasst |
| Aussage | id, fall, text, status (entwurf, offen, abgeschlossen), einschaetzung (siehe 2a, Ausgangswert „nicht eingeschätzt“) | stuetzend[], widersprechend[], begruendung, prueft (siehe 2a) |
| Dossier | id, typ (Person, Organisation, Ort, Sache), name | aliase[], notizen. Profilweit (gehört keinem Fall); Aussagen verweisen auf Dossiers, nicht umgekehrt. |
| Ereignis | id, fall, bezug (Objekt-ID) | ereignis (Intervall), veroeffentlicht, erfasst, beschreibung |

Die Fundstelle besteht aus Typ (Seite, Absatz, Zeitmarke, Zeichenbereich, ganze Datei) und Wert. „Ganze Datei“ ist erlaubt, wird aber als schwächste Fundstelle gekennzeichnet.

### 2a. Einschätzung einer Aussage und Prüfstand

- **Status** beschreibt nur den Arbeitsstand: Entwurf, offen, abgeschlossen.
- **Einschätzung** ist fünfstufig und unabhängig von der Quellengüte: widerlegt, spricht dagegen, unentschieden, spricht dafür, gestützt. Ohne Eintrag gilt „nicht eingeschätzt“. „Strittig“ ist keine Stufe, sondern wird berechnet, wenn stützende und widersprechende Belege nebeneinander stehen.
- Die Einschätzung ist immer die des Nutzers, mit Begründung. Die Anwendung berechnet keinen Wert und schlägt keine Stufe vor.
- **Prüfstand** je Beleg: „eingetragen“ (Fundstelle gesetzt) oder „geprüft“ (Nutzer hat die Fundstelle geöffnet und bestätigt). Beide Zustände werden getrennt angezeigt.

### 2b. Fassungen ohne Mehraufwand

Beim Erfassen von Text, Link oder Eigenbeobachtung entsteht die erste Fassung automatisch und unsichtbar. Die Oberfläche zeigt Fassungen erst, wenn es mehr als eine gibt oder ein Anhang vorliegt.

### 2c. Zuordnung zu einem Fall

Quellen, Fassungen, Beobachtungen, Aussagen und Ereignisse gehören zu genau einem Fall. Es gibt keinen stillen Standardfall: Beim ersten Beleg zeigt die Oberfläche, welchem Fall er zugeordnet wird, und verlangt eine ausdrückliche Wahl oder die Anlage eines Falls. Belege am Dossier ohne laufenden Auftrag laufen über einen eigenen Schreib- und Lesepfad. Der alte Missionspfad (`DOKUMENT_EINGEREICHT`, `MS(def.id).dokumente`) bleibt unverändert, bis die Mission entfällt. In der Übergangszeit liest die Dossieransicht beide Pfade getrennt und kennzeichnet die Herkunft; neue Belege gehen ausschließlich in den neuen Pfad. Der alte Pfad wird mit der Mission entfernt, nicht vorher umgebaut (Begründung: er hängt an Bewertung, Quellenliste und Dossierstatus der Spiellogik).

## 3. Quellenketten und Abhängigkeit

Eine Quelle kann angeben, dass sie von einer anderen Quelle abgeleitet ist (`kette`: Liste von Quellen-IDs mit Begründung). Abhängige Quellen zählen bei der Anzeige von Belegen als eine Stützung, nicht als mehrere. Gleicher Dateihash ist ein starker Hinweis auf gleiche Bytes. Ähnlicher Text oder gleiche Herkunft ist nur ein Vorschlag und wird nie automatisch zusammengeführt.

## 4. Orte

Gespeichert werden getrennt: Rohtext der Ortsangabe, gewählte Geometrie (Punkt, Fläche oder keine), Genauigkeit (exakt, Gebäude, Ortsteil, Ortsmittelpunkt, Region) und die Herkunft der Zuordnung (manuell, Vorschlag bestätigt). Bei Mehrdeutigkeit wird kein Punkt gesetzt, sondern eine Auswahl mit Begründung verlangt. Ein Ortsmittelpunkt wird als solcher gekennzeichnet.

## 5. Zustand eines Falls (Mindestansicht)

Die Startansicht zeigt je Fall: Frage, letzte Änderung, Zahl offener Aussagen, Aussagen mit Widerspruch, Aussagen ohne Fundstelle, Ortszuordnungen offen. Diese Zahlen werden aus den Daten berechnet, nie gespeichert.

## 6. Fallpaket (Export und Import)

- Ein Paket ist eine einzelne Datei mit Manifest: Versionsnummer, Fall-ID, Liste aller Objekte, je Anhang Hash und Größe, Zählerstände.
- Der Import prüft zuerst das gesamte Paket (Manifest, Hashes, Verweise) und übernimmt erst danach. Bei Fehlern bleibt der Zielbestand unverändert.
- Gleiche ID mit anderem Inhalt gilt als Konflikt. Konflikte werden unter neuer ID übernommen, mit Verweis auf die Herkunft (`importVon`). Dieselbe Datei erzeugt beim zweiten Import keine weiteren Kopien.
- **Dossiers im Fallexport:** Verweist eine Aussage auf ein profilweites Dossier, bringt das Paket genau die dafür nötigen Dossierdaten (ID, Typ, Name, Aliase, die verwiesenen Notizen) mit, damit es in einem frischen Profil lesbar ist. Das gesamte Profil wird nie exportiert. Beim Import gilt die Konfliktregel von oben: gleiche ID mit anderem Inhalt wird unter neuer ID übernommen.
- Ein Altexport ohne Binärdateien markiert fehlende Anhänge ausdrücklich.
- Ein selektiver Bericht (Zitatstellen, Gegenbelege, Stichtag, offene Fragen) ist ein eigenes Produkt. Ausgeblendete Inhalte sind im Bericht nicht enthalten.

## 7. Abnahmekriterien für den ersten Stand

1. Start im leeren Profil ohne `szenario.js`, ohne simulierte Startsequenz, ohne erzeugte Fallinhalte, ohne Netzwerk.
2. Ein Fall mit zwei widersprechenden Quellen und einem Originalanhang lässt sich erfassen, schließen und exportieren.
3. Das Paket lässt sich in einem zweiten, frischen Profil bytegetreu wiederherstellen (Hash gleich).
4. Jede Aussage führt zu ihrer Fundstelle zurück. Eine Aussage ohne Fundstelle wird als Entwurf angezeigt.
5. Zwei Quellen, die denselben Bericht abschreiben, erscheinen als eine Kette.
6. Ein fehlerhaftes Paket verändert den Zielbestand nicht.
7. Der Testlauf liefert einen Exit-Code und bricht bei fehlenden Pfaden ab, statt auf Ersatzpfade auszuweichen.

## 7a. Stand der Umsetzung

Umgesetzt (Modul 8, `recherche-modul.js`): Fall, Quelle, Fassung, Beobachtung, Fundstelle, Dossierbezug, Prüfsumme, eigener Dateispeicher, Rücknahme bei Speicherfehler. Offen: Aussage mit Einschätzung und Prüfstand, Quellenketten, Ereigniszeit-Eingabe, Orte mit Genauigkeit, Fallpaket (Export, Import), Fall-Startansicht, Lösung der Missionsbindung (siehe 2c).

## 8. Offene Fragen

- Verschlüsselung: entschieden, nicht gefordert. Das Werkzeug ist ein privates Einzelnutzer-Werkzeug auf privaten Geräten und im privaten Repository. Die Zugangskulisse (Kennwort, Startsequenz) bleibt Stilmittel und wird nicht als Schutz dargestellt. Die Oberfläche zeigt „lokaler Speicher“, ohne Sicherheitsversprechen.
- Karte: V2 ist regulärer 2D-/3D-Renderer; automatischer SVG-Rückfall bleibt erhalten. Der Datenvertrag legt keine Rendererimplementierung fest. Windows-Start über `START_TERMINAL.bat`, Linux über `START.sh`.
- Referenzfall: Radweg (Beschluss Juni, Pressemitteilung Juli, zwei Medien zitieren dieselbe Mitteilung).

## Umsetzungsstand Aussagenregister
Umgesetzt: Aussage (A-nnn) je Fall und Dossier, Status, stützende und widersprechende Belege mit Prüfstand je Verknüpfung, Einschätzung nur mit Begründung und nur mit passendem Beleg (positiv: mindestens ein stützender, negativ: mindestens ein widersprechender), "strittig" und "ohne Fundstelle" werden angezeigt, nicht gerechnet. Wird der letzte stützende Beleg gelöst, entfällt eine positive Einschätzung, die Begründung bleibt. Nicht umgesetzt: Export im Fallpaket.

## Umsetzungsstand Fallpaket
Format `fieldterminal-fallpaket` v1: eine JSON-Datei mit Manifest (Zähler, Dateiliste mit SHA-256 und Status ok/fehlt/abweichend/ohne Prüfsumme, SHA-256 über den kanonisch serialisierten Inhalt), Inhalt (Fall, Quellen, Fassungen, Beobachtungen, Aussagen, benötigte Dossierangaben ohne Bilder und Notizen) und den Dateien als Base64.
Laden: erst vollständig prüfen (Aufbau, Verweise, Inhaltsprüfsumme, Dateiprüfsummen), bei jedem Fehler wird nichts übernommen. Zusammenführen ohne Überschreiben: gleicher Inhalt wird erkannt (wiederholtes Laden dupliziert nichts), abweichender Inhalt unter gleicher Nummer erhält eine neue Nummer mit Vermerk `importVon`, alle Verweise werden mitgezogen. Dossiers werden nur bei gleicher Nummer, gleichem Namen und Typ zugeordnet, sonst als eigenes Dossier neu angelegt. Bei vollem Profilspeicher wird alles zurückgenommen, auch Dateien und Dossiers.
Profilimport übernimmt Recherchedaten nach derselben Regel; Belegdateien sind nicht Teil der Profilsicherung. Die lokale Identität bleibt, wenn eine gewählt ist. Grenzen: der Prüfsummenschutz erkennt Beschädigung, keine absichtliche Fälschung (keine Signatur); Dossiernotizen und Bilder reisen nicht mit.

## Änderung: Unterlagen zum Fall (ersetzt den Abschnitt Recherchebelege in der Standardansicht)
- Die Fundstelle ist optional. Ohne Angabe wird keine gespeichert und als "keine Angabe" angezeigt. Angeboten werden Fundstellenarten passend zum Material (PDF: Seite, Video/Audio: Zeitmarke, Text: Absatz oder Abschnitt); weitere Arten (Zeichenbereich, ganze Datei u. a.) stehen unter "Weitere Optionen". Der frühere Pflichtcharakter der Fundstelle gilt nur noch für das (nicht mehr in der Standardansicht geführte) Aussagenregister: dort bleibt eine positive Einschätzung ohne stützenden Beleg mit Fundstelle ausgeschlossen.
- Markierung "geprüft und nützlich" (`beobachtung.pruefung = { nuetzlich, am, notiz }`): gilt der Unterlage, nicht einer daraus abgeleiteten Behauptung, und ist ausdrücklich vom Prüfstand je Beleg einer Aussage getrennt.
- Das Aussagenregister ist aus der Standardansicht genommen; vorhandene Aussagen bleiben unverändert erhalten und sind unter "Frühere Aussagen" erreichbar. Ungeprüfte Einzelangaben gehören in die Dossiernotizen und, wenn sie Orte betreffen, auf die Karte.
- Sichtung: Der Knopf im Dossier legt am letzten bekannten Punkt (jüngste Sichtung mit Koordinate, sonst Dossierstandort) einen Entwurfs-Pin M-01, M-02 … mit Bezug zum Dossier an. Erst "als Sichtung eintragen" erzeugt die Sichtung (SI-nnn); Sichtungsorte dürfen jetzt auch Koordinaten sein.

## Änderung: Aussagenregister entfernt
- Entfernt: Oberfläche (auch „Frühere Aussagen"), die Aktionen `RECHERCHE_AUSSAGE_NEU`, `RECHERCHE_AUSSAGE_SETZEN`, `RECHERCHE_BELEG_VERKNUEPFT`, `RECHERCHE_PRUEFSTAND`, `RECHERCHE_BELEG_GELOEST` sowie die Fundstellenregel für Einschätzungen.
- Erhalten: Datensätze in `PROFIL.recherche.aussagen` bleiben unverändert (Text, Status, Einschätzung, Begründung, Verknüpfungen, Prüfstand). Fallpaket (Version 1) exportiert, importiert und führt sie weiter zusammen; ein erneuter Export verliert nichts. Beim Import wird eine Einschätzung nicht mehr zurückgenommen, weil die Fundstellenregel entfällt.
- Nicht mehr bearbeitbar. Das Fallpaket-Panel nennt die Zahl der früheren Aussagen. Test: `tests/aussagen-alt.js`.

## Modul 5 – X

- X bearbeitet dieselben Fälle wie Dossier und Ablage. Leere und bestehende Fälle sind ohne neue Unterlage sichtbar. Die bisherige Leitfrage bleibt als Kurzlage / Leitfrage im Feld `frage` erhalten.
- `zustand` ist der Arbeitsstand: Informationsgewinnung (`sammlung`), Laufend, On hold oder Abgeschlossen. Ältere Werte `offen` und `ruhend` erscheinen als Informationsgewinnung beziehungsweise On hold.
- `bewertung` beschreibt manuell die Belastbarkeit der Informationslage. Ohne Eingabe erscheint „Unbewertet“. Eine optionale Begründung wird als `begruendung` gespeichert. Die Bewertung verändert weder Unterlagen noch deren Prüfstand.
- Optionale `dossiers`- und `pins`-Listen enthalten profilweite Kennungen. Diese Verknüpfungen sind unabhängig von den Dossierbezügen einzelner Unterlagen. Im Fallpaket reisen explizit verknüpfte Dossiers mit. Pins und ihre Verknüpfungen reisen nur im Profilexport mit.
- Beim Löschen eines Falls werden seine Quellen, Fassungen, Beobachtungen und Altaussagen entfernt. Dossiers, Kartenobjekte und in anderen Fällen oder im Eingang benötigte Dateikopien bleiben erhalten. Unterlagenverweise auf gelöschte Beobachtungen werden aufgelöst. Dateien außerhalb des Terminals werden nie verändert.

## Terminal-Heimverzeichnis (Paket 1)

IndexedDB `fieldterminal.vfs` (Stores knoten, meta) liegt außerhalb von PROFIL und außerhalb des Fallpakets. Sicherungen: `terminal-home/home-*.json`, Format 2 (`version: 2`; Einträge `{ eltern, name, typ, modus, erstellt, geaendert[, inhalt] }`, `eltern` ist der Index eines früheren Eintrags oder -1 für /home/raizo; Manifest mit sha256 über die Einträge, Anzahl und Bytesumme). Format 1 (Einträge mit relativem `pfad`) wird weiterhin gelesen, eigene Wiederherstellung mit vollständiger Vorabprüfung. Bestehende Profile bleiben unverändert lesbar.

**Paket 3 (Systemkonfiguration):** Im selben Store liegt `/etc` (Knoten mit `uid: 0`, Rechte in `modus`, ausgewertet nur für Knoten von root). `meta` enthält zusätzlich `sysInstalliert` (`{ key, wert: { '<pfad>': true } }`): jede Standarddatei wird genau einmal installiert, eine gelöschte oder geänderte bleibt so. Datenbankschema unverändert (Version 1), kein Umbau bestehender Knoten; `/etc` zählt zu den gemeinsamen Grenzen (Zähler in `meta`); ein VFS aus Paket 1 erhält `/etc` bei der nächsten Anmeldung. Sicherung Format 3 (`version: 3`): zusätzlich `etc` (Einträge wie Format 2, jeweils mit `uid` 0 oder 1000, `eltern` -1 für /etc) und `manifest.etc` (`eintraege`, `bytes`, `sha256` über `etc`); der WireGuard-Schlüssel ist darin enthalten. Formate 1 und 2 bleiben lesbar und ändern `/etc` nicht. Die Brücke prüft weiterhin nur `format`. Fallpaket und PROFIL sind nicht betroffen. Rechtevertrag beim Einspielen: alle `/etc`-Einträge mit `uid` 0, `wireguard` ein Verzeichnis ohne Rechte für andere; `/etc` wird nur nach sudo-Kennwort ersetzt. `home-export --home` schreibt Format 2 ohne `/etc`.

**Lokaler Speicher (Paket 3):** `fieldterminal.vfs.sysStand` ist eine Änderungsmarke ohne Inhalt (Zeitstempel und Zufallsteil); sie zeigt anderen Fenstern, dass sich `/etc` oder `~/.predict` geändert hat. Fehlt sie oder ist sie nicht lesbar, gilt nur der Stand des eigenen Fensters.

**Zustand (Paket 3):** neue Aktion `DOSSIER_NOTIZ_GELOESCHT` (`{ id, notiz, quelle }`) entfernt eine Notiz aus `notizen` des Dossiers; `seq.notiz` bleibt (Kennungen werden nicht wiederverwendet). Format und Version des Zustands sind unverändert.

## Verwaltete Exporte (Paket 4, M4)

- **Speicher:** eigene IndexedDB `fieldterminal.exporte`, Version 1, getrennt von Zustand und Profil (localStorage), VFS (`fieldterminal.vfs`), Belegdateien (`fieldterminal.dok`) und Fallpaket. Zwei Objektspeicher: `exporte` (Metadaten, Schlüssel `id`, eindeutiger Index `pfad`) und `texte` (`id`, `text`).
- **Datensatz (unveränderlich):** `id`, `pfad`, `name`, `quelle` (`art|qid|dossier`), `art`, `qid`, `dossier` (nur Sichtung), `deps` und `bindung` (ursprüngliche Abhängigkeiten mit Identität, Format von `/intel`), `sprache` (`de`), `erstellt`, `bytes`, `sha256`.
- **Grenzen:** 1.000 Exporte, 16 MiB, 64 KiB je Export (`EXPORTE_GRENZE`). Der Bestand wird in derselben Transaktion gezählt, in der angelegt wird; es gibt keinen gespeicherten Zähler, der abweichen könnte. Keine automatische Löschung.
- **Sicherung: keine (bewusst, freigegeben am 25.11.2026).** Exporte sind nicht Teil von Profilexport, Profilimport, Fallpaket, Arbeitsstand, `home-backup`, `home-export` und `home-restore` (Formate 1 bis 3 unverändert). Sie überdauern das Neuladen und den Neustart im selben Browserprofil (Ordner `profil` neben dem Starter). Mit einem anderen Profilordner, einer neuen Installation oder dem Löschen der Browserdaten gehen sie verloren. Ein Profilimport bringt keine Exporte mit; Exporte eines anderen Rechners wären ohnehin nur über ihre Herkunft zugänglich.
- **Protokoll:** Anlegen und Löschen erscheinen im Protokoll des Zustands (Art und Kennung, kein Inhalt, Aktion `EXPORT_PROTOKOLL`). Exportdatenbank und Protokoll sind nicht gemeinsam atomar. Scheitert das Speichern des Protokolls, meldet die Oberfläche das getrennt; der Export gilt trotzdem.


### Lokale Nutzlastbereinigung (V5)

Bei internem Profilformat 3 ist die separate Funktion „Speicher bereinigen“ vorgesehen. Sie klassifiziert die verwalteten lokalen Bild-/Recherchedateidatensätze unter Berücksichtigung aktiver Bezüge, Ablage, Identitätsanlagen, erhaltener Sicherungen und Migrationswurzeln. Unbekannte oder nicht bestätigte Bestände bleiben geschützt. Die externe unverschlüsselte Einzelsicherung `shadow-terminal-nutzlastsicherung` v1 enthält exakten Schlüssel, Nutzlast und Metadaten/Prüfsumme, ersetzt keine vollständige Sicherung des Profilordners. Erst erneute Dateiauswahl, exakter Vergleich gegen den aktuellen Kandidaten und ausdrückliche Einzelbestätigung ermöglichen die transaktionale Entfernung eines Datensatzes. Keine Löschung aktiver Bezüge, keine automatische Bereinigung, keine sichere physische Überschreibung oder Zusage tatsächlicher Plattenplatzfreigabe. Unbestätigter Ausgang erfordert Schreibschutz und Neustart/Bestandsprüfung; keine blinde Wiederholung. Detaillierter Vertrag: [V5](v5-nutzlastbereinigung.md).


### Abgeleiteter Text der Unterlagen (D1)

`fieldterminal.texte` (Ablagen `koepfe`, `texte`, `stand`) enthält je Dateiprüfsumme und Art der Auslesung (`<hash>.pdf`, `.text`, `.html`) den ausgelesenen Text samt Fassung der Auslesung (Datenbankfassung 2; Einträge der Fassung 1 aus der Vorschau werden nicht überführt, sondern neu gelesen). Die Datenbank ist vollständig ableitbar: Sie steht nicht in Profil, Fallpaket oder Sicherung, darf jederzeit gelöscht werden und entsteht neu. Sie ist bei Speicherumstellung und Nutzlastinventar als bekannt eingetragen. Ein Eintrag entfällt, sobald keine Fassung im Profil diese Prüfsumme mit dieser Art mehr nennt.

### Eingang: Mehrfensterkoordination (S-Review1)

Eingangsänderungen kooperierender Dokumente werden über eine separate exklusive Web-Lock-Sperre nach Erwerb des bestehenden Profil-Lebenszeitlease serialisiert. Ablegen, Löschen einschließlich Rücknahme und Zuordnung verwenden frische Eingangsdaten unter derselben Sperre. Ohne bestätigte Freigabe und Web Locks keine schreibende Eingangsänderung; keine Änderung des Eingangsformats. Gespeicherte Fassungsreferenzen sind zusätzlich zur lokalen Ansicht zu beachten. Veraltete Legacy-Zuordnung wird abgelehnt; kein genereller neuer Mehrfenstervertrag für sämtliche v1-Profilaktionen. V3-Dateien bleiben bei Rücknahme/Entfernung wie bisher für die Sicherungsprüfung erhalten. Kein behaupteter atomarer Commit über LocalStorage und IndexedDB im Absturzfall; unklare Bytes nicht automatisch löschen.
