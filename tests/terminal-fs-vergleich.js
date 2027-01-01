/* Verhaltensaufnahme von pwd, cd und ls. Führt die Messsonde (_sonde-shell-6a.js, 75 Befehle gegen die echte lokale Brücke mit
   Beispielarchiv) aus und vergleicht Ausgabe, Rückgabewert ($?) und Prompt Befehl für Befehl mit der Aufnahme _golden-shell-6a4a.json
   (Zeitstempel normalisiert). Fortschreibung: 6a-0 ohne Verhaltensänderung, 6a-1 änderte fünf pwd-Fälle, 6a-2 die cd-Fälle (Bash-Präfix,
   too many arguments, invalid option, cd -, Not a directory im Archiv), 6a-3 die ls-Fälle (kein Schrägstrich ohne -F, Optionen, Operanden, GNU-Fehlertexte, leere Verzeichnisse ohne Ausgabe), 6a-4a die ls-Reihenfolge (en_US.UTF-8) und . und .. bei -a. Spätere Etappen passen die Aufnahme bewusst an.
   Paket 1 (VFS): Die Messreihe startet in der Wurzel (Zustand wird gesetzt); die Wurzel zeigt zusätzlich home und tmp, "cd" und "cd ~" führen nach /home/raizo,
   "cd ~/etc" scheitert dort (Aufnahme entsprechend fortgeschrieben). Paket 3: die Wurzel zeigt zusätzlich usr, /etc enthält die installierten
   Systemdateien (hostname, hosts, os-release, wireguard) und liegt im VFS, daher ls -l /etc im Langformat (13 Fälle fortgeschrieben). Meldungen M4: die Wurzel zeigt zusätzlich feeds (9 Fälle). Übrige Fälle unverändert.
   T6: Shell-Variablen ($HOME, $PWD, $OLDPWD, cd $HOME und der Prompt danach; 5 Fälle fortgeschrieben). */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shadow-vgl-')), 'sonde.json');
try {
  execFileSync(process.execPath, [path.join(__dirname, '_sonde-shell-6a.js'), tmp], { stdio: 'inherit', timeout: 240000 });
  const norm = e => Object.assign({}, e, { ausgabe: e.ausgabe.replace(/\d\d\.\d\d\.\d{4} \d\d:\d\d:\d\dZ/g, '<ZEIT>') });
  const ist = JSON.parse(fs.readFileSync(tmp, 'utf8')).map(norm);
  const soll = JSON.parse(fs.readFileSync(path.join(__dirname, '_golden-shell-6a4a.json'), 'utf8'));
  assert.equal(ist.length, soll.length, 'Anzahl der Befehle');
  ist.forEach((e, i) => assert.deepEqual(e, soll[i], 'Befehl ' + i + ': ' + soll[i].befehl));
  console.log('OK: pwd/cd/ls unverändert gegenüber der Aufnahme (' + ist.length + ' Befehle)');
} finally { fs.rmSync(path.dirname(tmp), { recursive: true, force: true }); }
