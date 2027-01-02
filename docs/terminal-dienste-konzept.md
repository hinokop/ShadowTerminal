# Prozesse, Dienste und Netzwerk im Terminal (T7 bis T9)

Stand: 02.01.2027. Grundlage: [Roadmap Abschnitt 8](https://github.com/hinokop/ShadowTerminal/pull/145) und Umsetzungsleitfaden Abschnitt 5; Reihenfolge von Shadow am 02.01.2027 bestätigt. T7a (Zustandsmodell) und T7b (`ps`, `kill`) sind umgesetzt, T8 und T9 sind Entwurf.

## 1. Ziel
`ps`, `kill`, `systemctl`, `journalctl`, `ip` und `ss` sollen zeigen, was im Terminal tatsächlich vor sich geht: dieselbe Einwahl, derselbe Tunnel, dieselbe tmux-Sitzung. Kein Befehl bekommt eine eigene, vorbereitete Ausgabe.

## 2. Ein Zustand, keine zweite Buchführung (T7a, `terminal-zustand.js`)
Ob etwas läuft, steht weiterhin allein in `TERMINAL_ZUSTAND`. `SYS_ZUSTAND.prozesse()` liest ihn und gibt ihm die Gestalt von Prozessen. Selbst führt das Modul nur, was dort fehlt: Prozessnummer, Startzeit und Pseudoterminal je Vorgang, angelegt an der Stelle, an der der Vorgang beginnt. Endet er, ist der Prozess ohne Abmeldung fort. Eine eigene Liste mit Start und Ende müsste auf jedem Weg nachgeführt werden, auf dem eine Verbindung endet (poff, Strg+C, Untergang, gescheiterte Wahl, exit, Sperre), und könnte dabei auseinanderlaufen.

| Prozess | Besteht, solange | Eltern | Terminal | Kennung |
|---|---|---|---|---|
| `systemd` (1) | die Anwendung geladen ist | | | root |
| `login`, `-bash` | die Anmeldung besteht (erstes Öffnen bis `exit` oder Bildschirmsperre; Schließen des Fensters ist keine Abmeldung) | 1, `login` | `tty1` | root, raizo |
| `tmux: client`, `tmux: server`, `-bash` | tmux läuft | `bash`, 1, Server | `tty1`, keins, `pts/0` | raizo |
| `predict`, `plog` mit `tail` und `grep` in einem Bereich | der Bereich offen ist | tmux-Server | `pts/1`, `pts/2` | raizo |
| `pppd` | `t.modem` besteht | 1; mit `updetach` bis zur Verbindung die Shell | keins; mit `updetach` das der Shell | root, real raizo |
| `chat` | gewählt wird (Phase `chat`) | `pppd` | wie `pppd` | raizo |
| `wg-quick` | die Schnittstelle eingerichtet wird | Shell | das der Shell | root |
| `profanity`, `predict`, `plog -f`, `nmap` im Vordergrund | sie laufen | Shell | das der Shell | raizo |

- **Lesen ist folgenlos.** `prozesse()` beginnt keine Anmeldung, vergibt keine Nummer und liefert unveränderliche Einträge. Angemeldet wird nur beim Öffnen der Konsole. Nach `exit` oder Bildschirmsperre bleibt Prozess 1 und, was die Anmeldung überdauert (ein tmux-Server). Meldet ein Vorgang seinen Beginn nicht, erscheint er nicht; `luecken()` nennt ihn, und der Test verlangt, dass es keine gibt.
- **Nachweise:** Kennungen und Trennung vom Terminal nach pppd 2.4.9 (`main.c`: `uid = getuid()`, `detach`, `device_script` mit `setuid(uid)`); Anmeldung, tmux 3.4 und plog an eigenen Testprozessen unter Ubuntu 24.04.5 abgelesen.
- **Nummern** steigen je Sitzung von einem zufälligen Anfang. Die Lücken stehen für kurzlebige Befehle, die nicht geführt werden. `pppd` und `chat` schreiben unter derselben Nummer in den Syslog.
- **Einzige sichtbare Änderung durch T7a:** Ein neuer Start von `pppd` hat eine neue Nummer. Bisher blieb sie nach `poff` und `pon` gleich.
- **Je Fenster:** Verbindung, Syslog und Prozesse gehören zum Anwendungsfenster. Ein heutiges Profil (v3) gehört ohnehin genau einem Fenster.
- **Bewusst nicht abgebildet:** Kernelthreads, kurzlebige Befehle, der Prozesswechsel von `pppd` beim Ablösen mit `updetach` (das Original erhält dabei eine neue Nummer), Hintergrundaufträge der Shell (`&`, `jobs`).
- **Keine Prozesse des Rechners.** Auch `nmap`, das wirklich auf dem PC läuft, erscheint nur als Aufruf dieser Shell mit einer Nummer dieses Modells.

## 3. `ps` und `kill` (T7b)
- **`ps`** liest nur `SYS_ZUSTAND.prozesse()`. Aufbau und Spalten nach procps 4.0.4. Auswahl: ohne Angabe, `-e`, `-A`, `-a`, `-p`, `-C`, `-u`, `-t`, `--ppid`, `a`, `x`; Formate: `-f`, `u`, `-o`, `f`/`--forest`, `-H`, `--sort`, `--no-headers`. Läuft in Pipelines; die übrigen Stufen erscheinen wie im Original (`ps aux | grep pppd` zeigt auch `grep`).
- **Vergleich mit dem Original:** `tests/_ps-referenz.json` enthält 103 Aufrufe des echten `ps` auf eigene Testprozesse; der Test rechnet sie nach.
- **CPU und Speicher:** Es gibt keine Messung. Rechenzeit und `%CPU` sind null. `VSZ` und `RSS` sind Modellwerte, gemessen an den echten Programmen unter Ubuntu 24.04.5; zwei sind angenommen. Nach der Entscheidung vom 08.12.2026 steht das nur hier und nicht in der Ausgabe.
- **`kill`** wirkt ausschließlich auf Prozesse dieses Modells, nie auf den Rechner. Signale `HUP`, `INT`, `KILL`, `TERM` und `0`; Meldungen und Rückgabewerte nach bash 5.2.
- **Wirkung** (pppd 2.4.9, chat, dash, tmux 3.4):

| Ziel | `TERM`, `INT` | `HUP` | `KILL` |
|---|---|---|---|
| `pppd` | wie `poff` | `Hangup (SIGHUP)`, mit `persist` neue Wahl, sonst Ende | Ende ohne Meldung |
| `chat` | Wahl scheitert, `pppd` wartet und wählt neu | ebenso | ebenso, ohne Zeile von `chat` |
| `predict`, `tail`, `grep` in einem Bereich | Bereich schließt | ebenso | ebenso |
| `plog` (sh; an eigenen Testprozessen abgelesen) | `TERM` schließt, `INT` bleibt ohne Wirkung | schließt | schließt |
| tmux-Server | `[server exited]` | ohne Wirkung | `[server exited unexpectedly]` |
| Shell | ohne Wirkung | Abmeldung wie `exit` | ebenso |
| `systemd`, `login` | `Operation not permitted` | ebenso | ebenso |

- Beim Herausziehen der SIGHUP-Wirkung ist ein Fehler behoben: Endete die Shell in tmux während der Wahl, wählte `pppd` auch ohne `persist` neu.
- **Ende des Funklinks:** Jeder Abbau beendet sofort auch den Link und seinen Zähler, selbst wenn `pppd` weiterlebt und neu wählt. Am Untergang des alten Links geschieht nichts mehr; erst eine neue Wahl setzt einen neuen. Der Überflug in `predict` läuft davon unabhängig weiter.
- **Mehrere Ziele:** Endet mit einem Ziel die Shell, die `kill` ausführt, endet der Befehl dort; weitere Ziele erreicht er nicht.
- **Schutz von Exportnamen:** Nennt der Aufruf eines laufenden Vorgangs einen Archivexport, wird er beim Beginn am vollständigen Wortlaut an dessen Objekt gebunden. `ps` prüft das vor Auswahl, Ordnung und Kürzung: Die Zeile folgt der Sperre, auch wenn der Name abgeschnitten oder die Spalte nicht gezeigt ist, und solange ein solcher Vorgang läuft, lässt sich die Ausgabe nicht umleiten, auch keine Zahl daraus.
- Was das Modell nicht kann, meldet `Operation not supported`: andere Signale, Prozessgruppen, den tmux-Client (er ließe eine abgelöste Sitzung zurück; `attach` gibt es nicht) und die Anmeldeshell unter tmux.
- `top`, `/proc`, `pgrep` und `pkill` folgen erst nach diesem Schritt.

## 4. Dienste und Protokolle (T8, Entwurf)
- **Dienste sind eine weitere Lesart desselben Zustands**, kein neuer Ablauf: etwa `wg-quick@wg-sat.service` aus `t.wgSat` und `shadow-feed.service` aus dem Abruf der Meldungen und Bahndaten.
- **Protokoll:** ein Ringpuffer mit Unit und Zeit in UTC. `journalctl -u`, `-n`, `-f` und `--since` lesen ihn, `/var/log/syslog` bleibt die vorhandene Ansicht auf `pppd` und `chat`. Echte Ereignisse der Anwendung und Ereignisse des Terminals sind intern unterschieden; in der Ausgabe trennt sie die Unit.
- **Kein Hintergrund:** Was zwischen zwei Sitzungen geschehen wäre, wird nicht erfunden. Der Ringpuffer beginnt mit der Anmeldung; ob er einen Neustart überdauert, ist zu entscheiden.
- **A0 bleibt:** Der Kommunikationsablauf braucht keinen `systemctl`-Aufruf.

## 5. Netzwerk (T9, Entwurf)
`ip addr`, `ip link`, `ip route` und `ss` leiten `lo`, `ppp0`, `wg-sat`, Routen und Verbindungen aus `t.modem`, `t.satLink`, `t.wgSat` und `t.kanal` ab. Fällt die Verbindung, fallen `ppp0` und die Routen im selben Augenblick fort. Echte Schnittstellen des PC bleiben allein bei `nmap`.

## 6. Offene Entscheidungen
1. **Protokoll über Neustarts (T8):** Vorschlag nein. Es gäbe sonst einen Verlauf der Nutzung auf der Platte, den bisher nichts anlegt.
2. **`sudo systemctl stop …` (T8):** Vorschlag: nur Dienste, die es auch ohne `systemctl` zu beenden gibt.
