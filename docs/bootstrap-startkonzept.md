# B1 – Bootstrap & Session Initialization: „Der Dienst, den es ohne Schlüssel nicht gibt“

**Status:** Verbindlicher Entwurf für B1, Fassung 2 vom 08.12.2026. Ersetzt die Fassung aus `1fc8898` vollständig; deren Permalink ist überholt. B1.1 umgesetzt und CI-bestätigt, B1.2 im Draft implementiert; Ausführungshistorie in §13.

**Entscheidungen von Shadow / Master Wayne (08.12.2026):**

| Nr. | Entscheidung |
|---|---|
| E1 | Eine feste, formal gültige Onion-Adresse für den Terminaldienst. Profanity behält seine eigene Adresse (anderer Dienst). |
| E2 | Die CMD darf ihre Ausgabe takten, höchstens 2,5 s. |
| E3 | Kennzeichnungen als Simulation stehen ausschließlich in der Dokumentation. **In der Oberfläche gibt es nirgends derartige Hinweise.** Das gilt projektweit, nicht nur für den Start. |
| E4 | Reihenfolge: V4/V5 und S4 (Review, Windows-Abnahme), dann B1, dann K6. Claude durfte eine bessere vorschlagen und behält diese bei (Abschnitt 10). |

## 1. Leitidee

Tor kennt private Onion-Dienste: Ohne den passenden Autorisierungsschlüssel lässt sich der Deskriptor des Dienstes nicht entschlüsseln. Daraus entsteht eine durchgehende Erzählung über zwei Fenster:

1. Die CMD baut scheinbar einen Tor-Schaltkreis auf, scheitert am Deskriptor und verstummt.
2. Das Anwendungsfenster ist die Antwort darauf: Der Dienst verlangt eine Authentifizierung.
3. Nach der Anmeldung meldet sich die CMD noch einmal. Beim Abmelden verabschiedet sie sich.

Keine Logos, keine Begrüßung, keine Erklärung. Das Geheimnisvolle entsteht aus der Auslassung, der Realismus aus der Form jeder Zeile.

## 2. Verbindliche Regeln

**R1 – Netz darf erzählt werden, Daten nicht.** Zeilen über Relais, Schaltkreise, Deskriptoren und Rendezvous sind Inszenierung. Jede Aussage über Daten, Dateien, Speicher, Prüfungen, Wiederherstellung oder Zugang muss durch ein tatsächliches Ergebnis gedeckt sein.

**R2 – Echte Prüfungen vor der Inszenierung.** Was scheitern kann (Archivordner, Brückenserver), wird vor der ersten inszenierten Zeile geprüft. Auf eine Erfolgszeile folgt nie ein Fehler, der vorher feststellbar war.

**R3 – Keine Hinweise in der Oberfläche (E3).** Weder „Simulation“ noch „fiktiv“, „Inszenierung“ oder Vergleichbares, auch nicht in `aria-label`, `title`, Protokolleinträgen oder Terminalausgaben. Kommentare im Code und Dokumente sind ausgenommen.

**R4 – Kein Netzverkehr.** Kein Tor-Prozess, keine DNS-Abfrage, keine Verbindung zu `.onion`- oder fiktiven Namen. Einzige Verbindung bleibt die vorhandene Brücke auf `127.0.0.1`. Bestehende Onlinefreigaben (Karte, Wetter) und Terminalbefehle bleiben unberührt.

**R5 – Vor der Anmeldung nichts Sensibles.** Keine Pfade außer dem festen Archivordnernamen im Fehlerfall, keine Dateinamen, Objektkennungen, Zählungen oder Exceptiontexte. Die festen Kategorien aus `START_DIAG` (`shadow-start.js`) gelten weiter.

**R6 – Keine Sicherheitsgrenze ändert sich.** Anmeldung, Fehlversuchssperre, Leerlaufsperre, Web Locks, Wiederanlauf, Token- und Origin-Prüfung der Brücke bleiben, wie der dann gültige `main` sie vorgibt.

## 3. Befund zum bisherigen Start

Gesichtet auf `main` `11e1673` und `ff7f7dc` (#146). Zeitangaben aus den Konstanten im Code abgeleitet, nicht gemessen.

| Stelle | Befund |
|---|---|
| `terminal_lokal.py`, `startup_sequence` | Fortschrittsbalken mit 2,9 s festen Pausen zu `relay-07.pgcl-eu3.inv:443`; danach `connected to: pgcl-eu3.arch07`, sobald nur der Edge-Start zurückgekehrt ist. |
| `index.html`, `Zugang.boot` | Etwa 2 bis 5 s. `Datenträgerintegrität wird geprüft [OK]` und `Medium eingebunden [OK]` sind durch nichts gedeckt. |
| `index.html`, `Zugang.aufbau` | Etwa 6 bis 10 s nach der Anmeldung, davon 4,2 bis 6,8 s Stufe „Archiv“ (`Shard 04/12`). |
| Erzählung | Vier unverbundene Ziele: `relay-07`, „Shard 04/12“, zufällige Adresse in der Kopfzeile, Onion-Adresse in Profanity. |
| `Leiste.hostErzeugen` | Zufällige Zeichen mit angehängtem `d`; Prüfsumme (und meist auch Versionsbyte) ungültig. |
| `Leiste.kette` | Rolle „Ausstieg“: Eine Onion-Verbindung hat keinen Exit-Knoten. |
| `Zugang.beenden` | `Sitzung wird gesichert` erscheint, bevor ein Ergebnis vorliegt (Verstoß gegen R1). |

Summe der Inszenierung heute: rund 11 bis 18 s ohne Tippzeit.

## 4. Adresse (E1)

```text
pvog3reunpptvqo6dhblsh3uhahup4osl62wxiws75papfyzqyugoxad.onion
```

Am 08.12.2026 offline aus einem frischen Ed25519-Schlüssel erzeugt, privater Schlüssel nicht gespeichert, Version 3 und Prüfsumme `SHA3-256(".onion checksum" | PUBKEY | VERSION)[:2]` nachgerechnet. Es gibt keinen Dienst dahinter. Verfahren wie bei `TERMINAL_XMPP_DOMAIN` (#66).

- **Eine einzige Quelle im Browser:** neue Konstante `TERMINAL_DIENST_ADRESSE`. Verwendet von Kopfzeile, Fenstertitel, Verbindungsinfo, Zugangsschirm und `wget`.
- **Die CMD zeigt die Adresse nie.** Echtes Tor ersetzt Adressen in Logs standardmäßig durch `[scrubbed]` (`SafeLogging 1`). Python braucht die Adresse deshalb nicht.
- **Altbestand:** Der gespeicherte Eintrag `fieldterminal.v1.dienste` wird weder gelöscht noch umgeschrieben, nur nicht mehr gelesen. Das ersetzt die Regel aus Phase 5c1b, eine vorhandene Adresse zu übernehmen. Sichtbare Folge: Die Adresse in der Kopfzeile ändert sich einmalig.
- **`wget`:** `http://<Adresse>/pgcl-eu3.arch07/...` statt `https://relay-07.pgcl-eu3.inv/...`. `ARCHIVE_ENDPOINT` und das Antwortfeld `endpoint` entfallen. Die Verbindungszeilen werden englisch und verlieren `(lokal)`; Wortlaut bei der Umsetzung an echtem `wget` ausrichten.

## 5. CMD-Fenster (Windows, mit Brücke)

Fenstertitel: `tor`. Zeitstempel in Ortszeit aus der Systemuhr, englische Monatskürzel, Form `Dec 08 21:14:07.000`.

### 5.1 Ablauf

Zuerst still und echt: Archivordner prüfen, Token erzeugen, Brückenserver starten. Erst dann:

| ms ab Beginn | Zeile (jeweils nach `<Zeit> [notice] `) |
|---|---|
| 0 | `Bootstrapped 0% (starting): Starting` |
| 150 | `Bootstrapped 5% (conn): Connecting to a relay` |
| 350 | `Bootstrapped 10% (conn_done): Connected to a relay` |
| 400 | `Bootstrapped 14% (handshake): Handshaking with a relay` |
| 650 | `Bootstrapped 15% (handshake_done): Handshake with a relay done` |
| 1000 | `Bootstrapped 75% (enough_dirinfo): Loaded enough directory info to build circuits` |
| 1250 | `Bootstrapped 90% (ap_handshake_done): Handshake finished with a relay to build circuits` |
| 1350 | `Bootstrapped 95% (circuit_create): Establishing a Tor circuit` |
| 1900 | `Bootstrapped 100% (done): Done` |
| 2300 | `Fail to decrypt descriptor for requested onion address. It is likely requiring client authorization.` |

Danach Start von Edge, spätestens bei 2,5 s. Ein Tastendruck gibt die restlichen Zeilen sofort aus (`msvcrt.kbhit`). Keine Zufallsstreuung nötig; die ungleichen Abstände genügen und bleiben testbar (Pausenfunktion injizierbar wie heute).

### 5.2 Spätere Zeilen

| Auslöser (echt) | Zeile | Häufigkeit |
|---|---|---|
| Browser meldet erfolgreiche Anmeldung | `[notice] Rendezvous circuit has opened to [scrubbed].` | einmal je Brückensitzung |
| Abmeldung (`disconnect`) oder Strg+C | `[notice] Interrupt: exiting cleanly.` | einmal; Fenster schließt nach 1,5 s |
| Anwendungsfenster geschlossen (X, Alt+F4, Ende des Browsers), keine Neuanmeldung binnen 6 s (Abschnitt 7.1) | `[notice] Interrupt: exiting cleanly.` | einmal; Fenster schließt nach 1,5 s |

Entsperren nach Leerlauf, Neuladen und Fehlversuche erzeugen keine Zeile.

### 5.3 Echte Fehler

Klartext mit Handlungsanweisung, ohne Inszenierung davor (R2); das Fenster bleibt offen.

| Fall | Ausgabe |
|---|---|
| Archivordner fehlt oder unlesbar | `[err] Archive directory missing or unreadable: pgcl-eu3.arch07` |
| Python 3 fehlt (BAT) | `[err] Python 3 not found. Start without file bridge: START_TERMINAL.bat --no-bridge` |
| Anwendungsdatei fehlt (`start-edge.cmd`) | `[err] Application files missing. Restore the project folder.` |
| Edge nicht gefunden | `[err] Microsoft Edge not found.` |
| Brückenserver startet nicht | `[err] Local bridge could not be started.` |
| Kein Bereitschaftssignal der Seite nach 45 s | `[warn] Application window has not reported ready. Check the window for an error message.` |

Die Frist von 45 s berücksichtigt einen Kaltstart vom Stick und ist bei der Windows-Abnahme nachzumessen. Die Warnung beendet nichts. `connected to: ...` entfällt.

### 5.4 Ohne Brücke und unter Linux

`START_TERMINAL.bat --no-bridge` und `START.sh` geben keine Tor-Zeilen aus. Der Zugangsschirm muss für sich allein stimmig sein.

## 6. Anwendungsfenster

Oberfläche Deutsch (Sprachentscheidung vom 24.11.2026).

### 6.1 Kopfzeile

- Schema `http://` statt `https://`: Die Verschlüsselung leistet beim Onion-Dienst das Protokoll selbst.
- `Hidden Service` wird `Onion-Dienst`; Zähler `Relais n/3` bleibt (eigener Schaltkreis).
- Verbindungsinfo: Rollen `Guard`, `Mitte`, `Rendezvous`, dazu die Zeile `Dienstseite: 3 verborgene Relais`.
- `aria-label="Adressleiste (Inszenierung)"` wird `Adressleiste` (R3).

### 6.2 Zugangsschirm

`Zugang.boot`, `#gate-boot` und zugehöriges CSS entfallen. Das Feld ist sofort da. Libelle, Hintergrund und Aufbau der Box bleiben. „Neu verbinden“ (Neuladen) führt unmittelbar hierher.

Neu über dem Formular, zweizeilig:

```text
pvog3reunpptvqo6….onion
Dieser Dienst verlangt eine Authentifizierung.
```

| Zustand | Darstellung |
|---|---|
| Erstkonfiguration | Texte unverändert (`Erstkonfiguration`, Hinweis zum gesalzenen Hash: eine wahre Datenaussage) |
| Anmeldung | `Zugang beschränkt`, unverändert |
| Fehlversuch | bisherige Texte, ergänzt um `(0xF5)` nach dem ersten Satz |
| Sperre nach drei Versuchen | unverändert mit Countdown |
| Entsperren in laufender Sitzung | wie Anmeldung, Aufbau höchstens 0,3 s |
| Vorstart blockiert oder Wiederherstellung | bisherige Klartexte aus `shadow-start.js`, ohne die beiden neuen Zeilen und ohne inszenierte Zusätze |

`0xF5` ist Tors erweiterter SOCKS-Fehlercode „Onion Service Wrong Client Authorization“.

### 6.3 Nach der Anmeldung

Die vier Stufen mit Balken werden durch zwei Zeilen ersetzt, zusammen höchstens 1,5 s:

```text
Deskriptor wird entschlüsselt
Rendezvous hergestellt
```

Die Relaisanzeige läuft dabei von 0 auf 3. Der Container `#gate-seq` und das Überspringen per Leertaste bleiben (Tests hängen daran). Keine Aussage über Archiv oder Daten: Das Laden des Zustands geschieht erst danach in `init()`, dessen Meldungen unverändert bleiben. Bei `prefers-reduced-motion` höchstens 0,45 s.

### 6.4 Abmelden

Zeilen in einem eigenen Feld mit der Fläche des Zugangsschirms (`.gate-end` wie `.gate-box`), damit der Text nicht auf der Libelle liegt. Die laufende Zeile endet auf „…“ und wird beim nächsten Schritt abgeschlossen:

| läuft | abgeschlossen |
|---|---|
| `Kanal wird geschlossen …` | `Kanal geschlossen.` |
| `Sitzungsschlüssel werden gelöscht …` | `Sitzungsschlüssel gelöscht.` |
| – | `Verbindung getrennt.` |

`Sitzung wird gesichert` entfällt (R1). Die Adresszeile fällt beim Abmelden auf `/` zurück; der Ansichtspfad der beendeten Sitzung bleibt nicht stehen. Alle echten Warnungen (Heimverzeichnis, nicht bestätigte Ereignisse oder Entwürfe in v3) bleiben und verhindern wie bisher das Schließen.

**Begriff „Sitzungsschlüssel gelöscht“ (ersetzt „Schlüsselmaterial wird verworfen“, 10.12.2026).** „Key material“ ist ein echter Tor-Begriff (Tor-Spezifikation, [Setting circuit keys](https://spec.torproject.org/tor-spec/setting-circuit-keys.html)); die Anforderung an Vorwärtsgeheimnis verlangt, dass Client und Relais nach dem Schließen eines Circuits so viel Schlüsselmaterial vernichten, dass frühere Daten nicht mehr entschlüsselbar sind (Tor-Quellbaum, `doc/spec/proposals/ideas/xxx-crypto-requirements.txt`, eingesehen über einen Spiegel). Inhaltlich trifft die Zeile also einen realen Vorgang. „Verworfen“ ist jedoch eine wörtliche Übersetzung von „discard“; im Deutschen ist für Schlüssel „löschen“ üblich (Cloud-Schlüsselverwaltung, HSM-Dokumentation). „Sitzungsschlüssel“ benennt, was am Ende einer Verbindung tatsächlich wegfällt, und ist ohne Fachwissen verständlich. Die Zeile bleibt inszeniert (Abschnitt 9): Die Anwendung hält keinen Verschlüsselungsschlüssel; die Zugangsprüfung beruht auf einem Hash.

## 7. Kopplung von Browser und Brücke

Neue Brückenoperation, genau diese Form:

```json
{"op": "signal", "name": "gate"}
{"op": "signal", "name": "auth"}
{"op": "signal", "name": "anwesend"}
```

- `gate`: Der Zugangsschirm ist bedienbar (Ende von `Zugang.start`). Hebt die 45-s-Frist auf, ohne Ausgabe.
- `auth`: Anmeldung erfolgreich (`erfolg()`, auch nach Erstkonfiguration). Löst die Zeile aus 5.2 aus.
- Andere Namen oder zusätzliche Felder: `Permission denied`. Wiederholungen werden ohne Ausgabe beantwortet. Nach `disconnect` ohne Wirkung.
- Das Signal trägt **keine** Kennung, keinen Hash und keine Daten. Es gewährt keine Rechte; die Brücke leitet daraus keinen Anmeldestatus ab.
- Token-, Host- und Origin-Prüfung unverändert.
- Der Browser wartet nicht auf die Antwort. Fehlt oder scheitert die Brücke, laufen Anmeldung und Anwendung ohne Verzögerung und ohne Meldung weiter.

### 7.1 Anwesenheit: Schließen über X beendet die Brücke

Ziel (Entscheidung Shadow 10.12.2026): Schließen des Anwendungsfensters über X führt zum selben Ende wie „Beenden“: Zeile `Interrupt: exiting cleanly.`, das CMD-Fenster schließt sich.

- Ein `pagehide`-/`beforeunload`-Signal reicht nicht: Es unterscheidet Schließen nicht von Neuladen, und eine `keepalive`-Anfrage kam in Chromium beim Schließen des Kontexts oder des Browsers (der Fall, wenn das letzte Edge-App-Fenster schließt) nicht an (Messung 10.12.2026, Linux Chromium).
- Stattdessen hält jedes Fenster eine Anfrage `anwesend` offen, gestartet im frühen, isolierten Head-Skript von `index.html`, sobald eine Brückenadresse im Fragment steht, vor sämtlichen Profil-, Lease-, Recovery- und Modulprüfungen, also auch vor der Anmeldung und bei blockiertem Vorstart. Die Brücke zählt offene Anfragen. Schließt das Fenster, beendet das Betriebssystem die Verbindung; die Brücke erkennt das Verbindungsende.
- Fällt die Zahl auf 0, startet eine Karenzzeit von 6 s. Meldet sich in dieser Zeit kein Fenster neu, ruft die Brücke denselben Abschluss wie `disconnect` auf. Die Timer-Identität, aktuelle Anwesenheit und die endgültige Trennentscheidung werden in einem einzigen kritischen Abschnitt geprüft und vollzogen; Neuanmeldung vor der Entscheidung verhindert den Ablauf, nach der Entscheidung bleibt die Sitzung getrennt. Neuladen meldet sich nach rund 0,3 s neu an (gemessen in Linux Chromium) und beendet nichts. Das CMD-Fenster schließt damit etwa 7,5 s nach dem Schließen (6 s Karenz, 1,5 s Lesepause aus 5.2).
- Die Brücke beantwortet die Anfrage spätestens nach 60 s mit `{"ok": true, "renew": true}`; das Fenster erneuert sie sofort. So hängt nichts an Zeitgrenzen des Browsers oder von Zwischenstellen. Bei einem Netzfehler versucht das Fenster es höchstens dreimal im Abstand von 2 s (keine Garantie am Fristende); jede Fehlerantwort (`Permission denied`, `Lokale Sitzung getrennt`) beendet die Anwesenheit ohne Meldung.
- Wechselt das Fragment auf eine neue Brücke (neuer Port im vorhandenen Fenster), wird die alte Anwesenheit abgebrochen und die neue angemeldet; die alte Brücke endet damit nach der Karenzzeit.
- Gleiche Regeln wie für `gate`/`auth`: exakte Form, kein Recht, keine Daten, Token-/Host-/Origin-Prüfung unverändert, nach `disconnect` ohne Wirkung. Abmeldung über „Beenden“ gibt offene Anwesenheitsanfragen sofort frei.
- Nicht geprüft: Verhalten unter Windows/Edge, insbesondere ob ein in den Hintergrund gelegtes oder minimiertes App-Fenster von Edge eingefroren oder verworfen wird (Schlafende Tabs, Effizienzmodus). Ein verworfenes Fenster würde die Brücke nach 6 s beenden; beim Zurückkehren zeigt das Terminal dann den bestehenden Hinweis zum Neustart. Teil der Windows-Abnahme (Testpaket 16).

Einschränkung: Edge startet im Vollbild. Die späte CMD-Zeile ist vor allem mit zweitem Monitor zu sehen (`preferred_window` legt die Anwendung dorthin), am Laptop nur nach Fensterwechsel. B1 erzwingt keine Fensteranordnung.

## 8. Hinweise in der Oberfläche (E3)

Stichwortsuche in den Produktdateien, keine vollständige Textabnahme. In B1.5 erneut prüfen.

**Zu ändern:**

| Fundstelle | Heute | Neu |
|---|---|---|
| `index.html`, Adressleiste | `Adressleiste (Inszenierung)` | `Adressleiste` |
| `profil-modul.js`, Kompetenzprofil | `SIMULATION · 0–100` | `0–100` |
| `profil-modul.js`, Identitäten | `Fiktive Identitäten. ...` | ersten Satz streichen |
| `profil-modul.js`, Kompetenzwerte | `... und lösen nichts aus.` | Zusatz streichen, Speicherhinweis behalten |
| `profil-modul.js`, XMPP-Protokolleintrag | `XMPP-Simulationsstand gespeichert` | `XMPP-Stand gespeichert` (alte Einträge bleiben) |
| `profil-modul.js`, `wget` | `... verbunden (lokal).` | ohne Zusatz (Abschnitt 4) |
| `index.html`, Ladefehler | `Der gespeicherte Spielstand ...` | `Der gespeicherte Zustand ...` |

**Offen, braucht eine Entscheidung (bis dahin unverändert):**

| Fundstelle | Frage |
|---|---|
| `... not supported in Shadow Terminal` (`terminal-recherche.js`, `profil-modul.js`) | Verrät die Nachbildung, sagt aber die Wahrheit. Eine nachgeahmte Meldung wie `invalid option` würde eine gültige Option als ungültig ausgeben. Empfehlung: behalten. |
| `wget`: `Wird an den Browser-Download übergeben` | Nennt die Technik, sagt aber, wo die Datei landet (R1). Empfehlung: Ziel nennen, englisch, ohne „Browser“. |
| `pgcl-eu3.arch07/*.txt`: `Beispieldatei`, `Beispielablage` | Inhalte der Beispielablage, keine Programmtexte. Empfehlung: Shadow ersetzt sie bei Bedarf selbst. |

## 9. Was ist echt, was inszeniert?

Diese Tabelle ist die nach E3 vorgesehene Kennzeichnung. Bei der Umsetzung nach `docs/terminal.md` übernehmen.

| Element | Wirklichkeit |
|---|---|
| Bootstrap-Zeilen, Deskriptorfehler, Rendezvous-Zeile | inszeniert; es läuft kein Tor |
| Zeitpunkt der Rendezvous-Zeile | echt: erfolgreiche Anmeldung |
| `Interrupt: exiting cleanly.` | Wortlaut inszeniert, Auslöser (Ende der Brücke nach Abmeldung, Strg+C oder geschlossenem Fenster) echt |
| Abmeldezeilen (`Kanal geschlossen.`, `Sitzungsschlüssel gelöscht.`, `Verbindung getrennt.`) | inszeniert (Transport); der Abschluss danach (Sicherung des Heimverzeichnisses, `disconnect`) ist echt |
| Adresse, Relais, Verbindungsinfo, `0xF5` | inszeniert |
| Zugangsprüfung, Sperrzeiten | echt (lokaler Hash; reine Oberflächensperre, keine Verschlüsselung) |
| `[err]`, `[warn]`, Vorstart- und Wiederanlaufmeldungen | echt |

### 9.1 Quellenlage der Tor-Wortlaute

- **Bestätigt** (Zeichenketten im offiziellen Ubuntu-Paket `tor 0.4.9.11-0ubuntu0.24.04.1`): `Bootstrapped %d%% (%s): %s` samt Phasentexten, `Fail to decrypt descriptor for requested onion address. It is likely requiring client authorization.`, `Rendezvous circuit has opened to %s.`, `Interrupt: exiting cleanly.`, `[scrubbed]`, Datumsform `%b %d %H:%M:%S`.
- **Bestätigt** (öffentliche Logs): Phasenfolge 0, 5, 10, 14, 15, 75, 90, 95, 100.
- **Bestätigt** (Spezifikation, <https://spec.torproject.org/socks-extensions>): `F5`.
- **Nicht bestätigt:** Log-Stufe und genauer Anlass der Deskriptor- und Rendezvous-Meldung. Dass beide als `[notice]` erscheinen, ist eine bewusste dramaturgische Setzung.
- Tor wurde nicht ausgeführt.

### 9.2 Bewusste Freiheiten

- Echte Client-Autorisierung verlangt einen x25519-Schlüssel; hier steht die Zugangskennung an seiner Stelle.
- Verworfen: Versions- und Plattformzeilen (`Tor ... running on ...`), weil sie Länge ohne Spannung bringen.

## 10. Reihenfolge und Teilpakete

**Reihenfolge unverändert (E4):** V4/V5 und S4, dann B1, dann K6. #146 ändert `index.html`, `profil-modul.js` und `shadow-start.js` erheblich; B1 greift in dieselben Dateien ein. Parallele Arbeit brächte Konflikte und eine Abnahme gegen einen Stand, der sich noch bewegt.

Je Schritt ein eigener Draft-PR von `main`, kein Merge ohne Freigabe.

| Schritt | Inhalt | Fertig, wenn |
|---|---|---|
| B1.0 | Fundstellen und Tests auf dem dann gültigen `main` neu erheben; Startzeiten messen | Abweichungen von diesem Dokument benannt, Messwerte notiert |
| B1.1 | Adresse, Kopfzeile, `wget` (Abschnitte 4, 6.1) | eine Adresse an allen Stellen, Prüfsummentest grün |
| B1.2 | Zugangsschirm, Anmeldeaufbau, Abmelden (6.2 bis 6.4) | kein Boot, Zeitbudgets eingehalten, alle Zustände geprüft |
| B1.3 | CMD, BAT, `start-edge.cmd`, `ARCHIVE_ENDPOINT` entfernen (5) | Normal- und Fehlerfälle mit injizierter Uhr geprüft |
| B1.4 | Kopplung (7) und `[warn]` nach 45 s | Vertragsfälle der Brücke geprüft, Verhalten ohne Brücke unverändert |
| B1.5 | Hinweisbereinigung (8) | Suche ohne offene Treffer außer den entschiedenen |
| B1.6 | Regression, Windows-Testpaket, Zeitvergleich, `docs/terminal.md` | Abnahme durch Master Wayne |

**Zeitbudget Inszenierung:** CMD höchstens 2,5 s, nach der Anmeldung höchstens 1,5 s. Die bestehende Mindestdauer der Kennwortprüfung (0,5 bis 0,95 s) bleibt.

## 11. Tests

**Betroffene vorhandene Tests:**

| Test | Standardauswahl | Anpassung |
|---|---|---|
| `phase5c1b-zustandsformat` | ja | erwartet übernommene bzw. gespeicherte Zufallsadresse; künftig feste Adresse, alter Speichereintrag unverändert |
| `dossier-fallverweise`, `dossier-galerie-nummern`, `fall-modul`, `profil-seq-galerie`, `phase5c2b-sichtungtext`, `sichtung-export` | ja | hängen an `#gate-seq` (Anmeldehelfer, Leertaste); beides bleibt |
| `terminal-lokal.js` | nein | erwartet `relay-07` in `wget` und Abmeldezeile |
| `e2e.js`, `test.js`, `lz.js` | nein | `e2e.js` und `lz.js` erwarten den Boot (`#gate-boot`, auch nach „Neu verbinden“); `test.js` prüft Gate-Texte und `#gate-seq` |

**Neu zu prüfen:**

- Adresse: 56 Zeichen, Version 3, Prüfsumme; identisch in Kopfzeile, Titel, Verbindungsinfo, Zugangsschirm, `wget`.
- CMD: exakte Zeilenfolge, Zeitbudget, Tastenabbruch, keine Inszenierungszeile vor einem Archivfehler.
- Signal: gültig, unbekannter Name, Zusatzfeld, falsches Token, Wiederholung, nach `disconnect`; Anfragekörper enthält nur `op` und `name`.
- Anwesenheit: gehalten ohne Antwort, Ende nach geschlossener Verbindung und Karenzzeit, Neuanmeldung innerhalb der Karenzzeit, Erneuerung, zweites Fenster, Freigabe durch `disconnect` (`tests/terminal_bridge_pagination.py`); im Browser Wiederholung bei Netzfehler und Wechsel auf neue Brücke (`terminal-bruecken-ausfall`).
- Abmelden: Feld mit Fläche des Zugangsschirms, abgeschlossene Zeilen, Adresszeile `/` (`b1-start-adresse`).
- Gate: Erstkonfiguration, Anmeldung, Fehlversuch, Sperre, Entsperren, blockierter Vorstart, mit und ohne Brücke.
- Netz: keine Anfrage außer an `127.0.0.1` während Start und Anmeldung bei fehlender Onlinefreigabe.
- Windows von Hand: Laptop und PC mit zwei Monitoren, Start vom Stick, `--no-bridge`.

## 12. Nicht Bestandteil von B1

Neugestaltung der übrigen Oberfläche, Änderungen an Karte, Datenvertrag, Migration oder Authentifizierung, echtes Tor, Verschlüsselung, Fenstersteuerung.


## 13. Umsetzung auf integriertem V5-Stand

### B1.0 / B1.1 (10.12.2026)

Basis `855cc7de5e389a9da6c75259b481a6b9bf112556`, [Post-Merge-Gate 48572953558](https://github.com/hinokop/ShadowTerminal/actions/runs/48572953558): 200/200 (82 Geospatial, 118 Rest), vier Pflichtjobs und Logs bestätigt. Erneute Quellsichtung: index.html L674ff. (Kopf), L749ff. (Gate), L6691ff. (Leiste), L6946ff. (Aufbau), L6993ff. (Boot), L7042ff. (Abmelden), L7142ff. (Start); profil-modul.js L629ff. (wget), L1624 (Profanity getrennt), terminal_lokal.py L27/L449/L611/L697ff./L780 (Endpoint und CMD); START_TERMINAL.bat / tools/start-edge.cmd / shadow-start.js. V3-Recovery, exklusive Lease, Busy-/Auth-/Sicherungsgrenzen und Fehlermeldungen aus V4/V5 müssen unverändert bleiben. Neue UX-Vorgabe im verbindlichen Entwicklungsplan, separates Paket nach B1 vor K6, nicht Teil von B1.

- B1.0: bisherige CMD-Pausen weiterhin 2,9 s; alte Bootsequenz rechnerisch 2–5 s, alter Normalaufbau 6–10 s (Konstanten, keine gemessenen Startzeiten). Neue Browserprobe `b1-start-adresse` wartet ohne Skip bei normaler Bewegung auf bedienbares Gate und APP_BEREIT nach Erstkonfiguration, gibt gemessene Zeiten aus. Baseline auf dem B1.1-Stand mit noch unverändertem Boot-/Loginablauf; tatsächliche Linux-Browserwerte erst im CI-Testlog, Windows später gesondert. B1.0 Messpunkt daher noch offen.
- B1.1: die in §4 festgelegte Adresse als einzige Browserkonstante `TERMINAL_DIENST_ADRESSE`; formal 56 Base32-Zeichen, dekodierte 35 Bytes, Versionsbyte 3 und Prüfsumme 675c (offline Python SHA3-256 unabhängig nachgerechnet). Kopfzeile http://, Onion-Dienst, vollständiger Fenstertitel, Guard/Mitte/Rendezvous und Dienstseite. Alte .dienste-Rohwerte weder gelesen noch geschrieben; kein zufälliger neuer Host, kein fiktiver Erstellungszeitpunkt eines Profilschlüssels, kein unbenutzter Neuverbindungshelfer. Der bestehende Vorlogin-Store.load-Aufruf bleibt. Profanity unverändert. `wget` formatiert nur lokale erfolgreiche Brückenantwort als Dienst-URL; englische Protokollzeilen, keine Auflösung/Netzverbindung zu dieser Adresse. Alte Brückenantwort endpoint und ARCHIVE_ENDPOINT bleiben bis B1.3, werden nicht mehr für wget-Anzeige benutzt. Echte Datei-/Sperrprüfungen, Transfer und lokale Downloadfunktion unverändert. Gate-Adresse/Boot gehören B1.2.
- Tests: phase5c1b-zustandsformat prüft jetzt die feste Adresse und unveränderte alte Rohwerte (frisch kein .dienste-Eintrag), bestehende Migrations-/Sperr-/Resetprüfungen erhalten. Neue Pflichtprobe `b1-start-adresse`: Adresse/Titel/Scheme/Label, SHA3-Prüfsumme, Verbindungsinfo, echter Produkt-Wget-Formatter (fremder endpoint ignoriert), Profanity getrennt, Rohwert, Reload, Netzwerkfreiheit ohne Freigabe und Browserzeitmessung. Historische nicht obligatorische terminal-lokal/e2e-Erwartungen für B1.1 angepasst; e2e bleibt historisch, weitere Anpassungen in B1.2/3. Kein separates Testpaket bis B1.6. Standardauswahl künftig 201. Vollständiges Gate auf neuem Head offen.

### B1.2 – Zugang und Anmeldesequenz

Ausgangsgate [48582025990](https://github.com/hinokop/ShadowTerminal/actions/runs/48582025990) auf c19a6c7: 201/201 (82 Geospatial, 119 Rest), alle vier Pflichtjobs success, Joblogs inklusive b1-start-adresse geprüft. Die ursprüngliche Zeitprobe wurde erfolgreich ausgeführt, aber ihre einzelnen Messwerte sind im abrufbaren Joblog nicht enthalten; der Runner exportierte bisher nur allgemeine Skriptlaufzeiten. Keine erfundenen Zeitmesswerte. Künftig explizit nur den synthetischen B1-Messsatz im CI-Log ausgeben. Vorher-Zeiten bleiben als Konstantenabschätzung gekennzeichnet (CMD 2,9 s; Boot ca. 2–5 s; Aufbau 6–10 s).

- Boot-Markup, CSS, Boot-Timer und nicht gedeckte [OK]-Aussagen vollständig entfernt. Zugang nach Abschluss der unveränderten Vorstart-/Lease-/Recoveryprüfung unmittelbar fokussiert; zweizeilige Dienstinformation (gekürzte feste Adresse mit vollständigem Titel, Authentifizierungsanforderung). Initial verborgen, bei fehlgeschlagenem Start, Rücknahme/Recovery oder bestehendem Store-Schreibschutz keine Dienstinszenierung; auch bei späterer v3-Startablehnung ausgeblendet. In diesen Fällen bleibt der bisherige reale Lade-/Anmeldepfad, ohne synthetische Aufbauwartezeit. Keine neue Start- oder Anmeldeberechtigung. Bei Fehler nach Teilinitialisierung blendet shadow-start.js die Dienstinfo ebenfalls aus.
- Echte Kennwortprüfung/Hash, Mindestdauer 500–950 ms, Sperrzeit, Ereignis-/Outboxpfad, Freigabe und Lade-/Recovery-Grenzen unverändert. Zwei Aufbauzeilen statt vier Stufen/Balken, Header-Relais 0→1→2→3, absolute Timer-Deadlines: 1.200 ms normal, 400 ms reduced motion, 240 ms Entsperren (Vorrang vor reduced motion). Leertaste beendet einmalig und entfernt Handler/Timer. Verzögerte Callback-Ausführung addiert nicht nochmals eine volle Sequenz. Das sind geplante Inszenierungszeiten; blockierter Event-Loop oder echte Initialisierung können reale Gesamtdauer verlängern. Bei Fehlversuchen 1/2 (0xF5) nur im regulären Start, tatsächliche Sperre nach drei Versuchen und Countdown unverändert. Abmeldung drei beschlossene Zeilen ohne „Sitzung wird gesichert“; bestehende VFS-/Auth-/Entwurfswarnungen und Close-/Reconnectlogik unverändert. Brückensignale folgen in B1.4.
- Regression: vorhandenen Pflichtfall b1-start-adresse erweitert. Deterministischer Scheduler mit extrahierter Produktionsfunktion: normal, reduced, kurz, kurz+reduced, Skip, verspätete Timer, nicht freigegebene Inszenierung. Reales Browserfixture: direkter Zugang, exakte Dienstanzeige, Setup, zwei Zeilen, keine Onion-/HTTP-Anfrage, Altwert, Fehlversuche, persistente Sperre, synthetisch abgelaufene Sperre (echte Neuanmeldung), Entsperren, Abmelden, direkter Reconnect; reale Linux-Zeitmessung ohne Skip inkl. Passwortprüfung und Init im Joblog. Vorstartschutztest zusätzlich ohne Diensthinweis/Aufbau. Alte nicht obligatorische e2e/lz/Test-Zeitanker soweit betroffen angepasst (keine Behauptung vollständiger Wiederbelebung historischer Skripte). Standardauswahl weiter 201. Vollständige Browserregression ausstehend; keine neue Windows-Abnahme bis B1.6.


### B1.3 / B1.4 – gemeinsamer Launcher-/Brückenvertrag

Ausgangsgate [48589527331](https://github.com/hinokop/ShadowTerminal/actions/runs/48589527331) auf 0bff339: alle vier Pflichtjobs success (Syntax/Python/Partition, Geospatial, Rest, Abschlussgate). Die beiden Teilpakete werden gemeinsam veröffentlicht, da Launcher, Lebenszyklussignal, Sicherheitsgrenze und Regression nur zusammen sinnvoll prüfbar sind. Produkt- und Teständerungen bleiben nachvollziehbar getrennt.

- Windows-Launcher: Python-3-Verfügbarkeit geprüft, Fehlermeldung mit Ausweichstart; Fenstername tor; Archiv muss ein tatsächlich lesbares Verzeichnis sein, Brückenstart und Edge-/Anwendungsdatei-Vorprüfung vor der ersten inszenierten Zeile. Der interne CMD-Helfer bietet --check ohne Prozessstart, prüft erneut beim Start, lässt die optionale kartenschluessel.js bewusst aus. Normale Edge-Parameter und vorhandene Fensterplatzierung unverändert; Linux und --no-bridge ohne Tor-Boot. Laufzeitfehler nach erfolgreichem Preflight (z. B. Datei wird zwischen Prüfung und Start entfernt) bleiben möglich; keine behauptete echte Verbindung.
- Exakte zehn beschlossene Boot-/Deskriptorzeilen, englische Monatskürzel und Ortszeit; monotone absolute Deadlines bis 2,3 s, Tastendruck überspringt verbleibende Wartezeit. Das Zeitbudget gilt für die geplanten Wartezeiten, kein Echtzeitversprechen bei suspendiertem Prozess oder blockierter Konsole. Alte Endpoint-Konstante und Antwortfeld entfernt, keine Tor-/DNS-Aktivität.
- Neue operation signal ausschließlich mit op/name, gate/auth, unveränderte Host-, Origin-, Token- und Größenprüfung, idempotent unter Sitzungssperre; keine Änderung von Authentifizierungsstatus, Dateirechten oder Speicherdaten. Gate-Signal am Ende des normalen Zugangsschirm-Aufbaus (auch bei angezeigt ablaufender Sperrfrist), Auth-Signal bei erfolgreicher Erstkonfiguration/Anmeldung in regulärem Dienstmodus, nicht beim Entsperren oder unterdrückter Dienstinszenierung. Kein await, keine Meldung bei fehlender/ausgefallener Brücke. Reload selbst meldet nur gate; Rendezvous höchstens einmal pro Brückensitzung. 45-s-Warnung ab erfolgreichem Edge-Launcher-Rücklauf, keine Beendigung; disconnect/Strg+C melden einmaligen Abschluss, dann 1,5 s Lesepause. Kein neues Signal darf Zugang gewähren oder vertrauliche Daten transportieren.
- Regression: vorhandene obligatorische Python-Archivprobe erweitert (Zeitplan und Skip per injizierter Uhr, Fehler bei fehlendem/falschem/unlesbarem Archiv, echte Loopback-HTTP-Validierung inkl. Token/Origin/Host, striktes Schema, Wiederholung, Timeout, nach disconnect und wget ohne Endpoint). Obligatorische Browserprobe terminal-bruecken-ausfall prüft exakte nicht blockierende gate/auth-Anfragen und unveränderte übrige Operationen. Historische terminal-lokal-Probe soweit betroffen angepasst. Produkt-JS und drei Inline-Skripte im JS-Parser geprüft; Python-/Browser-/Windows-Ausführung durch ChatGPT nicht erfolgt. Vollständiges CI-Gate auf neuem Head offen, danach B1.5 und B1.6. Kein Merge.

#### B1.3/4 – CI-Nacharbeit

Lauf [48592855590](https://github.com/hinokop/ShadowTerminal/actions/runs/48592855590) auf b2d5061: Syntax/Python/Partition und Geospatial erfolgreich; Rest 109/119, zehn rot, Abschlussgate fehlgeschlagen. Einzelprotokolle aus [Artefakt 16429331922](https://github.com/hinokop/ShadowTerminal/actions/runs/48592855590/artifacts/16429331922) ausgewertet. Neun Browserfixtures behandeln signal wie eine Dateioperation und erwarten parts (terminal-link-kette, terminal-auswahlliste, terminal-fs-ist, terminal-fs-sperrstand, terminal-fs-schnittstelle, terminal-pwd-bash, terminal-cd-bash, terminal-ls-gnu, terminal-archiv-zugriff). Die Mocks beantworten ausschließlich die neue Operation mit validiertem op/name-Schema vor ihren bisherigen Dateiassertionen; bestehende Aufrufzählungen für Dateioperationen und sämtliche fachlichen Assertions unverändert. Separat terminal-namensnavigation: _altzustand.js griff nach goto zu früh auf STORAGE_KEY zu (ReferenceError); explizite Bereitschaftsprüfung der Schlüsselkonstanten und des Szenarios vor dem historischen Seed, keine Wartezeitverlängerung oder Änderung der Fixture. Ursache der zeitlichen Abweichung nicht abschließend belegt. Kein Produktcode geändert, alle zehn geänderten JS-Dateien syntaktisch im JS-Parser bestätigt; erneute vollständige CI erforderlich. B1.5 bleibt zurückgestellt.

Messung aus demselben Lauf: Linux Chromium/file:// ohne Skip, Gate 279 ms, Erstkonfiguration 1302 ms, Anmeldung reduced 1203 ms, Entsperren 1249 ms (jeweils reale Gesamtzeiten inkl. Kennwortprüfung/Initialisierung, nicht nur Animation); keine Windows-Messung.

#### B1.3/4 – zweiter CI-Befund: Persistenzprobe

[Lauf 48595894556](https://github.com/hinokop/ShadowTerminal/actions/runs/48595894556) auf 83c6312: Syntax/Python/Partition und Geospatial success, Rest 118/119. Alle zehn vorher roten Fälle jetzt grün. Einzelfehler b1-start-adresse, [Originalprotokoll in Artefakt 16427259197](https://github.com/hinokop/ShadowTerminal/actions/runs/48595894556/artifacts/16427259197), Zeile 83: nach erstem reload „Erstkonfiguration“ statt „Zugang beschränkt“. Im vorigen Lauf war derselbe Test grün. Ursache aus dem Fehlerprotokoll allein nicht beweisbar; ein Speicher-/Startproblem bleibt möglich. Kein Eingriff in Authentifizierung oder Produktion, keine erneute Kennungsanlage, keine Wiederholung bis Grün, keine abgeschwächte Assertion. B1 soll den realen Windows-Starter mit eigenem --user-data-dir möglichst ähnlich prüfen: statt flüchtigem Chromium-Kontext ein isoliertes temporäres persistentes Browserprofil, bei Testende vollständig entsorgt. Bestehende reine no-bridge/file://-Probe, alle Negativ-/Sperr-/Zeit-/Netz-Assertions bleiben erhalten. Ergänzt: tatsächliche initiale Persistenz (gültige Form, kein Klartext), exakter unveränderter Kennungsrohwert vor und nach erstem Reload, Sperrrohwert nach Reload und Kennungsrohwert nach Neuverbinden, jeweils nur boolesche Vergleichsdiagnostik ohne Hash-Ausgabe. Altwert wird nur einmal erzeugt (sessionStorage-Marker), nicht mehr nach Reload nachgesät. Damit kann ein echter Datenverlust weiterhin und präziser rot werden. Persistentes Profil ist eine bewusst gewählte produktionsnähere Fixture, kein nachgewiesener Fix der zugrunde liegenden Ursache. JS-Syntax geprüft; tatsächlicher Browser-/Windows-Nachweis offen. B1.5 ausgesetzt bis vollständiges Gate.

### B1.5 – Oberflächenhinweise und Vorbereitung B1.6 (10.12.2026)

Ausgangsgate: [48599498016](https://github.com/hinokop/ShadowTerminal/actions/runs/48599498016) auf ded831f, alle vier Pflichtjobs erfolgreich, 82 Geospatial + 119 Rest. Der verschärfte Persistenztest besteht; der frühere intermittierende Befund ist damit nicht ursächlich erklärt und bleibt für die Windows-Abnahme relevant. Gemessene Zeiten dieses Linux-Chromium-Laufs (file://, inklusive echter Initialisierung/Kennwortprüfung): Gate 321 ms, Erstkonfiguration 1292 ms, Anmeldung reduced 1298 ms, Entsperren 1157 ms. Keine Windows-Messwerte.

- Alle in Abschnitt 8 beschlossenen Reständerungen umgesetzt: Kompetenzprofil 0–100, Anlagenhinweis ohne „Fiktive Identitäten“, lokaler Speicherhinweis ohne Zusatz „lösen nichts aus“, neuer XMPP-Protokolltext, Ladefehler „Zustand“. Bereits in B1.1 umgesetzt: Adressleisten-ARIA und wget-Ausgabe ohne den früheren lokalen Verbindungszusatz. Kein nachträgliches Umschreiben historischer Protokolle; keine Änderung von Datenmodell, Anzeige-/Speicherlogik, Berechtigungen oder Fehlerbehandlung.
- Stichwortsichtung der produktiven, eingecheckten Root-JS/HTML/Python-Dateien (ohne vendored satellite.min.js): weitere explizite Simulationswörter nur in Kommentaren. Die sechs „not supported in Shadow Terminal“-Vorkommen in terminal-recherche.js/profil-modul.js sowie tatsächliche Speicher-/Downloadhinweise bleiben unverändert; offene Entscheidungen aus Abschnitt 8 bleiben offen. Der frühere wget-Browser-Download-Text steht nicht mehr in der aktuellen Funktion; home-export nennt weiterhin korrekt die Übergabe an den Browser. Keine Änderung der Beispielablage. Keine Behauptung einer vollständigen manuellen UI-Textabnahme.
- Regressionen erweitert in profil-assessment, identitaeten, phase5c1b-ladefehler und geospatial-s2b-xmpp-live. Bestehende Schutzassertionen unverändert; XMPP-Planertext an abgetrennter Fixture geprüft. Kein zusätzliches Testskript und keine weitere CI-Partition. Browsernachweis erst mit Gesamtgate.
- B1.6-Vorbereitung: [Windows-Abnahmecheckliste](TESTPAKET_16_B1_WINDOWS.md) und aktualisierte Terminaldokumentation. Keine Abnahme-/Mergefreigabe. Erst nach vollständigem grünem Gate und eigenständigem Gesamtreview den exakten Kandidaten für Paket 16 benennen. Danach Windows-Abnahme und ausdrückliche Freigabe, erst dann Merge. UX-/Einzeldossieraustausch-Paket und K6 bleiben anschließend.

### B1.6a – Nacharbeit nach der Windows-Abnahme (10.12.2026)

Anlass: Windows-Abnahme von Shadow erfolgreich, Abmeldeschirm wirkte unruhig (Text auf der Libelle); dazu die P3-Befunde aus Claudes Review von 22a92a1 und der Wunsch, dass Schließen über X wie „Beenden“ das CMD-Fenster schließt.

- Abmelden (6.4): eigenes Feld mit der Fläche des Zugangsschirms, abgeschlossene Zeilen statt stehender „…“, „Sitzungsschlüssel gelöscht.“ statt „Schlüsselmaterial wird verworfen“, Adresszeile zurück auf `/`.
- Schließen über X (7.1): Anwesenheitssignal mit Karenzzeit 6 s und Erneuerung nach 60 s.
- Nicht umgesetzt: Vorabprüfung der nachgeladenen Kartendateien (P3-3 des Reviews); bleibt Backlog.
- Echte Brücke lokal (Linux, `--serve-only`, Chromium) gemessen: Neuladen beendet nichts (13 s beobachtet); Schließen der Seite, des Kontexts oder des Browsers beendet die Brücke nach 7,5–7,8 s mit Exitcode 0; Abmeldung nach 3,7 s; Erneuerung mit verkürztem Intervall (2 s) über 7,5 s ohne Abbruch. Windows nicht geprüft.


### B1.6b – Nachreview-Korrekturen (10.12.2026)

[Nachreview auf dfe233a](https://github.com/hinokop/ShadowTerminal/pull/148#pullrequestreview-6286095680), Ausgangsgate [48616446552](https://github.com/hinokop/ShadowTerminal/actions/runs/48616446552) vollständig grün (201/201 und 7 Python-Tests). Master Wayne hat die Korrekturen und den anschließenden Merge ausdrücklich beauftragt. Beide P2-Befunde gemeinsam behoben: (1) Timer-Guard und endgültiger Abschluss atomar unter session_lock; (2) Anwesenheit in isoliertes frühes Head-Skript verlagert, unabhängig von Vorstart, Authentifizierung und allen Profilprüfungen. Kein neuer externer Zugriff, Schema, Token, Host und Origin unverändert. `renew` nur bei `ok === true && renew === true`. Explizite Trennung annulliert den Abwesenheitstimer. Keine Änderung der 6-s-Karenz, Windows-spezifisches Hintergrund-/Schließverhalten bleibt Nachabnahme K–M. Test: deterministisch angehaltener Ablauf-Callback an der ersten Lock-Freigabe, prüft sichtbare endgültige Entscheidung vor späterem Fensterzutritt; reale Loopback-Verbindung. S2a-Startschutz erweitert um tatsächlichen blockierten Markerfall mit künstlich angehaltener Lease, frühes Signal bei Einstieg und Reload, keine gate/auth-Signale, alle Rohwert- und Schutzassertionen erhalten. Die Lease-Barriere prüft die Reihenfolge unabhängig von Laufzeit; kein künstlicher Produktionsdelay. Kein eigener Windows-Lauf. Neues vollständiges Gate erforderlich.
