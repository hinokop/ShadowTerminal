/* ps und kill (T7b, docs/terminal-dienste-konzept.md Abschnitt 3). Klassisches Skript nach terminal-zustand.js und vor profil-modul.js.
   Beide lesen nur SYS_ZUSTAND.prozesse(); kill wirkt allein auf Vorgänge dieses Terminals, nie auf Prozesse des Rechners.
   ps: Auswahl, Spalten, Baum und Meldungen nach procps-ng 4.0.4, gegen das Original verglichen (tests/_ps-referenz.json).
   kill: Meldungen und Rückgabewerte nach bash 5.2 (eingebauter Befehl). */

/* ---------- Spalten ---------- */
/* Größe je Programm [VSZ, RSS] in KiB: Modellwerte, gemessen an den echten Programmen unter Ubuntu 24.04.5 (arm64, 02.01.2027); systemd und
   predict sind angenommen. Kurzlebige Werkzeuge erhalten den Wert von tail. Rechenzeit wird nicht gemessen und ist null. */
const PS_GROESSE = { systemd: [22816, 13952], login: [7636, 3240], bash: [5044, 3972], 'tmux: client': [9228, 4164], 'tmux: server': [9728, 4468], pppd: [15132, 5416], chat: [2512, 1604],
  profanity: [78084, 34544], predict: [4700, 3100], plog: [2620, 1648], 'wg-quick': [4664, 3316], grep: [3356, 1552], ps: [8644, 4320], tail: [2540, 1448] };
const PS_SPEICHER = 8131268;              /* Arbeitsspeicher für %MEM in KiB: angenommen */
function psGroesse(p) { return p.groesse || PS_GROESSE[p.comm] || PS_GROESSE.tail; }
function psZwei(n) { return String(n).padStart(2, '0'); }
const PS_MONATE = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], PS_TAGE = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/* Beginn: am selben Tag die Uhrzeit, im selben Jahr Monat und Tag, sonst das Jahr (UTC wie date und Syslog hier) */
function psBeginn(p, jetzt) {
  const d = new Date(p.seit), j = new Date(jetzt);
  if (d.getUTCFullYear() !== j.getUTCFullYear()) return ' ' + d.getUTCFullYear();
  if (d.toISOString().slice(0, 10) !== j.toISOString().slice(0, 10)) return PS_MONATE[d.getUTCMonth()] + psZwei(d.getUTCDate());
  return psZwei(d.getUTCHours()) + ':' + psZwei(d.getUTCMinutes());
}
function psDauer(p, jetzt) {
  const s = Math.max(0, Math.floor((jetzt - p.seit) / 1000)), tage = Math.floor(s / 86400), st = Math.floor(s / 3600) % 24;
  return (tage ? psZwei(tage) + '-' : '') + (tage || st ? psZwei(st) + ':' : '') + psZwei(Math.floor(s / 60) % 60) + ':' + psZwei(s % 60);
}
function psZeit(p) { const s = p.cpu || 0; return psZwei(Math.floor(s / 3600)) + ':' + psZwei(Math.floor(s / 60) % 60) + ':' + psZwei(s % 60); }
/* [Kopf, Breite, rechts, Wert, Kürzen]. Prozessnummern sieben Stellen wie bei pid_max 4194304 (Ubuntu, 64 Bit). */
const PS_SPALTE = (function () {
  const u = function (name) { return name === 'root' ? 0 : TERMINAL_UID; }, mem = function (p) { return (Math.floor(psGroesse(p)[1] * 1000 / PS_SPEICHER) / 10).toFixed(1); };
  const s = {
    pid: ['PID', 7, 1, function (p) { return p.pid; }], ppid: ['PPID', 7, 1, function (p) { return p.ppid; }],
    user: ['USER', 8, 0, function (p) { return p.user; }], ruser: ['RUSER', 8, 0, function (p) { return p.ruser; }], uid: ['UID', 5, 1, function (p) { return u(p.user); }], ruid: ['RUID', 5, 1, function (p) { return u(p.ruser); }],
    tty: ['TT', 8, 0, function (p) { return p.tty || '?'; }], tname: ['TTY', 8, 0, function (p) { return p.tty || '?'; }],
    stat: ['STAT', 4, 0, function (p) { return p.stat; }], s: ['S', 1, 0, function (p) { return p.stat[0]; }],
    time: ['TIME', 8, 1, psZeit], bsdtime: ['TIME', 6, 1, function (p) { const x = p.cpu || 0; return Math.floor(x / 60) + ':' + psZwei(x % 60); }],
    etime: ['ELAPSED', 11, 1, psDauer], etimes: ['ELAPSED', 7, 1, function (p, j) { return Math.max(0, Math.floor((j - p.seit) / 1000)); }],
    lstart: ['STARTED', 24, 1, function (p) { const d = new Date(p.seit); return PS_TAGE[d.getUTCDay()] + ' ' + PS_MONATE[d.getUTCMonth()] + ' ' + String(d.getUTCDate()).padStart(2) + ' ' + d.toISOString().slice(11, 19) + ' ' + d.getUTCFullYear(); }],
    stime: ['STIME', 5, 0, psBeginn], start_time: ['START', 5, 0, psBeginn],
    comm: ['COMMAND', 15, 0, function (p) { return p.comm; }], args: ['COMMAND', 27, 0, function (p) { return p.args; }],
    c: ['C', 2, 1, function () { return 0; }], pcpu: ['%CPU', 4, 1, function () { return '0.0'; }], pmem: ['%MEM', 4, 1, mem], vsz: ['VSZ', 6, 1, function (p) { return psGroesse(p)[0]; }], rss: ['RSS', 5, 1, function (p) { return psGroesse(p)[1]; }]
  };
  const gleich = function (n, von, kopf) { s[n] = kopf ? [kopf].concat(s[von].slice(1)) : s[von]; };
  gleich('euser', 'user', 'EUSER'); gleich('uname', 'user'); gleich('tt', 'tty'); gleich('state', 's'); gleich('cputime', 'time'); gleich('ucmd', 'comm', 'CMD'); gleich('ucomm', 'comm'); gleich('command', 'args'); gleich('cmd', 'args', 'CMD');
  gleich('%cpu', 'pcpu'); gleich('%mem', 'pmem'); gleich('vsize', 'vsz'); gleich('rssize', 'rss'); gleich('euid', 'uid', 'EUID'); gleich('uidname', 'user', 'UID');
  return s;
})();
const PS_FORMAT = { kurz: ['pid', 'tname', 'time', 'ucmd'], f: ['uidname', 'pid', 'ppid', 'c', 'stime', 'tname', 'time', 'cmd'], bsd: ['pid', 'tname', 'stat', 'bsdtime', 'args'],
  u: ['user', 'pid', 'pcpu', 'pmem', 'vsz', 'rss', 'tname', 'stat', 'start_time', 'bsdtime', 'args'] };

/* ---------- Aufruf ---------- */
const PS_HILFE = 'usage: ps [-e] [-a] [-p pid] [-C name] [-u user] [-t tty] [--ppid pid] [-f] [-o format] [-H] [--forest] [--sort key] [--no-headers] | ps [a][u][x][f] [pid]';
class PsFehler extends Error { constructor(text) { super(text); this.zeilen = [text]; } }
function psNein(text) { return new PsFehler('error: ' + text); }
function psFremd(o) { const e = new PsFehler('ps: ' + o + ': option not supported in Shadow Terminal'); e.fremd = true; return e; }
/* Listen trennt genau ein Komma oder Leerzeichen; ein leeres Glied ist ein Fehler, am Ende der Formatliste ist es erlaubt */
function psListe(text) { const l = text.split(/[ ,]/); if (l.includes('')) throw psNein('improper list'); return l; }
function psNummern(text) {
  const l = psListe(text);
  if (!l.every(function (x) { return /^-?\d+$/.test(x); })) throw psNein('process ID list syntax error');
  if (!l.every(function (x) { return Number(x) > 0 && Number(x) < 2147483648; })) throw psNein('process ID out of range');
  return l.map(Number);
}
const PS_MIT_BAUM = new Set(['args', 'cmd', 'command', 'comm', 'ucmd', 'ucomm']);
function psSpalte(n, kopf) { const s = PS_SPALTE[n]; return { kopf: kopf === undefined ? s[0] : kopf, breite: s[1], rechts: s[2], wert: s[3], baum: PS_MIT_BAUM.has(n) }; }
function psFormatListe(text, o) {
  const l = text.split(/[ ,]/);
  if (l.length > 1 && l.at(-1) === '') l.pop();
  if (l.includes('')) throw psNein('improper format list');
  o.spalten = (o.spalten || []).concat(l.map(function (x) {
    const i = x.indexOf('='), n = i < 0 ? x : x.slice(0, i);
    if (!Object.hasOwn(PS_SPALTE, n) || n === 'uidname') throw psNein('unknown user-defined format specifier "' + n + '"');
    return psSpalte(n, i < 0 ? undefined : x.slice(i + 1));
  }));
}
const PS_SORTIERT = { pid: 'pid', ppid: 'ppid', user: 'user', uname: 'user', euser: 'user', ruser: 'ruser', tty: 'tty', tname: 'tty', tt: 'tty', comm: 'comm', ucmd: 'comm', ucomm: 'comm', cmd: 'comm', args: 'comm', command: 'comm', start_time: 'seit', lstart: 'seit', stime: 'seit',
  rss: 'rss', rssize: 'rss', vsz: 'vsz', vsize: 'vsz', pmem: 'rss', '%mem': 'rss', pcpu: null, '%cpu': null, time: null, cputime: null, c: null };
function psAufruf(args) {
  const o = { alle: false, a: false, x: false, minusA: false, bsd: false, auswahl: [], format: null, spalten: null, wald: false, hier: false, kopf: true, sort: [] };
  let i = 0;
  const wert = function (a, k, text) { const w = k + 1 < a.length ? a.slice(k + 1) : args[++i]; if (!w) throw psNein(text); return w; };
  const letztes = function (a, k) { return k + 1 === a.length && i + 1 === args.length; };
  const liste = function (feld, werte) { o.auswahl.push(function (p) { return werte.includes(p[feld]); }); };
  const nutzer = function (text, feld) { const l = psListe(text).map(function (x) { return x === '0' ? 'root' : x === String(TERMINAL_UID) ? TERMINAL_BENUTZER : x; }); if (l.some(function (x) { return x !== 'root' && x !== TERMINAL_BENUTZER; })) throw psNein('user name does not exist'); liste(feld, l); };
  const orte = function (text) { const l = psListe(text).map(function (x) { const y = x.replace(/^\/dev\//, ''); return y === '?' || y === '-' ? null : /^\d+$/.test(y) ? (y === '1' ? 'tty1' : 'tty' + y) : y; }); if (l.some(function (x) { return x !== null && !/^(tty1|pts\/\d+)$/.test(x); })) throw psNein('TTY could not be found'); liste('tty', l); };
  const bsd = function (a) {
    o.bsd = true;
    for (let k = 0; k < a.length; k++) {
      const c = a[k];
      if (c === 'a' || c === 'x') o[c] = true;
      else if (c === 'u') o.format = 'u';
      else if (c === 'f') o.wald = true;
      else if (c === 'h') o.kopf = false;
      else if (c === 'w' || c === 'g') continue;
      else if (c === 'o') { psFormatListe(wert(a, k, 'format specification must follow o'), o); return; }
      else if (c === 'p') { liste('pid', psNummern(wert(a, k, 'list of process IDs must follow p'))); return; }
      else if (c === 't') { if (letztes(a, k)) o.eigenesTty = true; else orte(wert(a, k, '')); return; }
      else if (/\d/.test(c)) { liste('pid', psNummern(a.slice(k))); return; }
      else if (/[ABCDGIJKOPSTULMNQRVWXYZbcdejlmnrsvkHLqiz]/.test(c)) throw psFremd(c);
      else throw psNein('unsupported option (BSD syntax)');
    }
  };
  for (; i < args.length; i++) {
    const a = args[i];
    if (/^\d/.test(a)) { o.bsd = true; liste('pid', psNummern(a)); continue; }
    if (a === '-aux' || a === '-auxf' || a === '-auxw' || a === '-auxww') { bsd(a.slice(1)); continue; }   /* wie das Original: "x" ist kein Benutzer, also BSD */
    if (a.startsWith('--')) {
      const m = /^--([a-z-]+)(?:=([\s\S]*))?$/.exec(a), n = m && m[1];
      const w = function (text) { const x = m[2] !== undefined ? m[2] : args[++i]; if (!x) throw psNein(text); return x; };
      if (a === '--') throw psNein('garbage option');
      if (m && m[2] !== undefined && /^(forest|no-?head(ers|ings?))$/.test(n)) throw psNein('option --' + (n === 'forest' ? n : 'no-heading') + ' does not take an argument');
      if (n === 'forest') o.wald = true;
      else if (n === 'no-headers' || n === 'no-headings' || n === 'noheaders' || n === 'noheading') o.kopf = false;
      else if (n === 'headers') throw psFremd(a);
      else if (n === 'pid') liste('pid', psNummern(w('list of process IDs must follow --pid')));
      else if (n === 'ppid') liste('ppid', psNummern(w('list of process IDs must follow --ppid')));
      else if (n === 'user') nutzer(w('list of effective users must follow --user'), 'user');
      else if (n === 'tty') orte(w('list of ttys must follow --tty'));
      else if (n === 'format') psFormatListe(w('format specification must follow --format'), o);
      else if (n === 'sort') w('long sort specification must follow --sort').split(',').forEach(function (k) {
        if (k === '') throw psNein('improper sort list');
        const s = /^([+-]?)(.+)$/.exec(k);
        if (!s || !Object.hasOwn(PS_SORTIERT, s[2])) throw psNein('unknown sort specifier');
        o.sort.push([PS_SORTIERT[s[2]], s[1] === '-' ? -1 : 1]);
      });
      else if (n === 'help' || n === 'version') { o.auskunft = n; return o; }
      else throw psNein('unknown gnu long option');
      continue;
    }
    if (a === '-' || !/^[-A-Za-z]/.test(a)) throw psNein('garbage option');
    if (a[0] !== '-') { bsd(a); continue; }
    for (let k = 1; k < a.length; k++) {
      const c = a[k];
      if (c === 'e' || c === 'A') o.alle = true;
      else if (c === 'a') o.minusA = true;
      else if (c === 'f') o.format = 'f';
      else if (c === 'H') o.hier = true;
      else if (c === 'w') continue;
      else if (c === 'V') { o.auskunft = 'version'; return o; }
      else if (c === 'p') { liste('pid', psNummern(wert(a, k, 'list of process IDs must follow -p'))); break; }
      else if (c === 'C') { const l = psListe(wert(a, k, 'list of command names must follow -C')).map(function (x) { return x.slice(0, 15); }); liste('comm', l); break; }
      else if (c === 'u' && letztes(a, k)) { o.bsd = true; o.format = 'u'; }
      else if (c === 'u') { nutzer(wert(a, k, 'list of users must follow -u'), 'user'); break; }
      else if (c === 'U') { nutzer(wert(a, k, 'list of real users must follow -U'), 'ruser'); break; }
      else if (c === 't' && letztes(a, k)) o.bsd = o.eigenesTty = true;
      else if (c === 't') { orte(wert(a, k, '')); break; }
      else if (c === 'o') { psFormatListe(wert(a, k, 'format specification must follow -o'), o); break; }
      else if (/[FjlyLMPTmcdgGsONZqn]/.test(c)) throw psFremd('-' + c);
      else if (c === '-') throw psNein("embedded '-' among SysV options makes no sense");
      else throw psNein('unsupported SysV option');
    }
  }
  return o;
}

/* ---------- Auswahl, Ordnung, Ausgabe ---------- */
/* ich: der Prozess von ps selbst (Benutzer und Terminal der einfachen Auswahl) */
function psAuswahl(alle, o, ich) {
  if (o.alle || (o.bsd && o.a && o.x && !o.auswahl.length)) return alle;
  const gewaehlt = o.auswahl.slice();
  if (o.eigenesTty) gewaehlt.push(function (p) { return p.tty === ich.tty; });
  if (o.minusA) gewaehlt.push(function (p) { return p.tty !== null && p.stat[1] !== 's'; });
  if (o.bsd && (o.a || o.x || !gewaehlt.length)) gewaehlt.push(function (p) { return (o.a || p.user === ich.user) && (o.x || p.tty !== null); });
  if (!gewaehlt.length) gewaehlt.push(function (p) { return p.user === ich.user && p.tty === ich.tty; });
  return alle.filter(function (p) { return gewaehlt.some(function (f) { return f(p); }); });
}
function psOrdnen(liste, o) {
  const wert = function (p, k) { return k === 'vsz' ? psGroesse(p)[0] : k === 'rss' ? psGroesse(p)[1] : k === null ? 0 : p[k] === null ? '' : p[k]; };
  const l = o.sort.length ? liste.slice().sort(function (a, b) {
    for (const [k, r] of o.sort) { const x = wert(a, k), y = wert(b, k); if (x < y) return -r; if (x > y) return r; }
    return a.pid - b.pid;
  }) : liste.slice();
  if (!o.wald && !o.hier) return l.map(function (p) { return [p, '']; });
  /* Baum (show_forest): Wurzel ist, wessen Elternprozess nicht in der Auswahl steht; Wurzeln erscheinen in umgekehrter Reihenfolge, Kinder in
     der gewöhnlichen. Mit Linien stehen die Kinder von Prozess 1 uneingerückt. */
  const da = new Set(l.map(function (p) { return p.pid; })), aus = [];
  const gehen = function (p, davor, stufe, letzter) {
    aus.push([p, !o.wald ? '  '.repeat(stufe) : stufe ? davor + ' \\_ ' : '']);
    const k = l.filter(function (x) { return x.ppid === p.pid; }), flach = o.wald && p.pid === 1;
    k.forEach(function (x, i) { gehen(x, stufe ? davor + (letzter ? '    ' : ' |  ') : '', flach ? 0 : stufe + 1, i === k.length - 1); });
  };
  l.slice().reverse().forEach(function (p) { if (!da.has(p.ppid)) gehen(p, '', 0, true); });
  return aus;
}
function psTabelle(liste, o, jetzt) {
  const spalten = o.spalten || PS_FORMAT[o.format || (o.bsd ? 'bsd' : 'kurz')].map(function (n) { return psSpalte(n); });
  const zeile = function (werte) {
    return werte.map(function (w, i) {
      const s = spalten[i], b = Math.max(s.breite, s.kopf.length), letzte = i === spalten.length - 1;
      if (s.rechts) return w.padStart(b);
      return letzte ? w : w.slice(0, b).padEnd(b);
    }).join(' ');
  };
  /* Jede Zeile trägt die Abhängigkeiten ihres Prozesses, gleich welche Spalten sie zeigt und wo sie gekürzt ist */
  const aus = psOrdnen(liste, o).map(function (x) { return { t: zeile(spalten.map(function (s) { return (s.baum ? x[1] : '') + String(s.wert(x[0], jetzt)); })), d: x[0].deps || null }; });
  return o.kopf && spalten.some(function (s) { return s.kopf !== ''; }) ? [{ t: zeile(spalten.map(function (s) { return s.kopf; })), d: null }].concat(aus) : aus;
}
/* ps als Stufe einer Pipeline; die übrigen Programme der Pipeline laufen gleichzeitig und erscheinen mit (eingebaute Befehle nicht) */
async function rPs(op, args) {
  let o;
  try { o = psAufruf(args); } catch (e) {
    if (!(e instanceof PsFehler)) throw e;
    return rFehler(1, e.fremd ? e.zeilen : e.zeilen.concat(PS_HILFE));
  }
  if (o.auskunft) return { code: 0, aus: rStrom([{ t: o.auskunft === 'help' ? PS_HILFE : 'ps from procps-ng 4.0.4', d: null }]), err: [] };
  op.pipeline = op.pipeline || SYS_ZUSTAND.pipeline(op.stufen);
  const alle = SYS_ZUSTAND.prozesse(op.pipeline), ich = alle.find(function (p) { return p.art === 'ps'; });
  /* Schutz (E6) am vollständigen Bestand, vor Auswahl, Ordnung und Kürzung: Nennt irgendein laufender Aufruf einen Archivexport, ist die ganze Ausgabe
     geschützt, auch eine Zahl daraus. Die Zeile des Prozesses bleibt an die Sperre seines Objekts gebunden. */
  const geschuetzt = rVereinigungAus(alle.map(function (p) { return p.deps; }));
  if (geschuetzt) { op.archivSchutz = true; op.alles.add(geschuetzt); }
  const liste = psAuswahl(alle, o, ich);
  return { code: liste.length ? 0 : 1, aus: rStrom(psTabelle(liste, o, Date.now())), err: [] };
}
R_STUFEN.ps = rPs; RECHERCHE_PIPE.add('ps'); RECHERCHE_EIGEN.add('ps');

/* ---------- kill ---------- */
const KILL_SIGNALE = 'HUP INT QUIT ILL TRAP ABRT BUS FPE KILL USR1 SEGV USR2 PIPE ALRM TERM STKFLT CHLD CONT STOP TSTP TTIN TTOU URG XCPU XFSZ VTALRM PROF WINCH IO PWR SYS'.split(' ');
const KILL_USAGE = 'kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]';
function killSignal(text) {
  if (/^\d+$/.test(text)) { const n = Number(text); return n <= 64 && n !== 32 && n !== 33 ? n : null; }
  const n = KILL_SIGNALE.indexOf(text.toUpperCase().replace(/^SIG/, ''));
  return n < 0 ? (text.toUpperCase() === 'EXIT' ? 0 : null) : n + 1;
}
function killListe() {
  const alle = KILL_SIGNALE.map(function (n, i) { return [i + 1, 'SIG' + n]; });
  for (let n = 34; n <= 64; n++) alle.push([n, n === 34 ? 'SIGRTMIN' : n === 64 ? 'SIGRTMAX' : n < 50 ? 'SIGRTMIN+' + (n - 34) : 'SIGRTMAX-' + (64 - n)]);
  const zeilen = [];
  for (let i = 0; i < alle.length; i += 5) zeilen.push(alle.slice(i, i + 5).map(function (x) { return (String(x[0]).padStart(2) + ') ' + x[1]).padEnd(16); }).join('').trimEnd());   /* Spalten wie mit Tabulatoren */
  return zeilen;
}
/* Wirkung eines Signals auf einen Vorgang. Ergebnis false: dieses Modell kennt die Wirkung nicht; 'ende': Damit ist auch die Shell beendet, die kill
   ausführt, weitere Ziele erreicht sie nicht mehr. */
function killWirkung(p, sig) {
  const t = TERMINAL_ZUSTAND, name = { 1: 'HUP', 2: 'INT', 9: 'KILL', 15: 'TERM' }[sig];
  if (!name) return false;
  if (p.art === 'pppd') {
    if (name === 'HUP') terminalPppSighup(t.modem);
    else terminalPppModemAus(name === 'KILL' ? null : 'Terminating on signal ' + sig, false);
    return true;
  }
  if (p.art === 'chat') { terminalPppChatSignal(t.modem, name); return true; }
  if (p.art === 'tmux-pane') {
    if (p.comm !== 'plog' || name !== 'INT') terminalTmuxPaneSchliessen(p.traeger);   /* dash wartet auf seine Pipeline und beachtet INT bis dahin nicht */
    return true;
  }
  if (p.art === 'tmux-server') {
    if (name === 'HUP') return true;
    terminalTmuxEnde(); terminalAusgabe(name === 'KILL' ? '[server exited unexpectedly]' : '[server exited]');
    return 'ende';
  }
  if (p.art === 'tmux-shell' || (p.art === 'shell' && !t.tmux)) {
    if (name !== 'HUP' && name !== 'KILL') return true;   /* eine interaktive bash ignoriert TERM und INT */
    terminalBefehlEintrag('exit').aus([], '');
    return 'ende';
  }
  return false;
}
function terminalKill(args) {
  const sagen = function (text) { terminalAusgabe('bash: kill: ' + text); }, usage = function () { terminalAusgabe(KILL_USAGE); return 2; };
  let sig = 15, i = 0;
  const a = args[0];
  if (a === undefined) return usage();
  if (a === '-l' || a === '-L') {
    if (args.length === 1) { terminalAusgabe(killListe()); return 0; }
    let code = 0;
    args.slice(1).forEach(function (x) {
      const n = /^\d+$/.test(x) && Number(x) > 128 ? killSignal(String(Number(x) - 128)) : killSignal(x);
      if (n === null) { sagen(x + ': invalid signal specification'); code = 1; return; }
      if (!/^\d+$/.test(x)) terminalAusgabe(String(n));
      else terminalAusgabe(n === 0 ? 'EXIT' : n <= 31 ? KILL_SIGNALE[n - 1] : killListe().join(' ').match(new RegExp('\\b' + n + '\\) SIG(\\S+)'))[1]);
    });
    return code;
  }
  if (a === '-s' || a === '-n') {
    if (args.length < 2) { sagen(a + ': option requires an argument'); return 1; }
    sig = killSignal(args[1]); i = 2;
    if (sig === null) { sagen(args[1] + ': invalid signal specification'); return 1; }
  } else if (a === '--') i = 1;
  else if (a[0] === '-' && a.length > 1) {
    sig = killSignal(a.slice(1)); i = 1;
    if (sig === null) { sagen(a.slice(1) + ': invalid signal specification'); return 1; }
  }
  if (args[i] === '--') i++;
  if (i >= args.length) return usage();
  let erreicht = false;
  for (const x of args.slice(i)) {
    if (x[0] === '%') { sagen(x + ': no such job'); continue; }
    if (!/^-?\d+$/.test(x)) { sagen(x + ': arguments must be process or job IDs'); continue; }
    if (Number(x) <= 0) { sagen('(' + x + ') - Operation not supported'); continue; }   /* Prozessgruppen führt das Modell nicht */
    const p = SYS_ZUSTAND.prozesse().find(function (y) { return y.pid === Number(x); });
    if (!p) { sagen('(' + x + ') - No such process'); continue; }
    if (p.user !== TERMINAL_BENUTZER && p.ruser !== TERMINAL_BENUTZER) { sagen('(' + x + ') - Operation not permitted'); continue; }
    const w = sig === 0 || killWirkung(p, sig);
    if (w === 'ende') return 0;
    if (!w) { sagen('(' + x + ') - Operation not supported'); continue; }
    erreicht = true;
  }
  return erreicht ? 0 : 1;
}
