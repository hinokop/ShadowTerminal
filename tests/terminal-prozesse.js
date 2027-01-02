/* ps und kill (T7b): Ausgabe von ps Zeile für Zeile gegen aufgezeichnete Ausgaben des echten ps 4.0.4 (_ps-referenz.json); in der Anwendung
   Prozesse der laufenden Sitzung, Pipelines und Umleitung, Wirkung und Meldungen von kill (bash 5.2, pppd 2.4.9, chat, tmux 3.4), Grenzen. */
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const { chromium } = require('playwright');
const { APP, ROOT } = require('./_pfad');
const { imUeberflug, schnelleWahl } = require('./_kestrel');

/* ---- A: gegen das Original. Dort pid_max 32768, also fünf Stellen; hier sieben ---- */
function original() {
  const F = JSON.parse(fs.readFileSync(path.join(__dirname, '_ps-referenz.json'), 'utf8'));
  const src = fs.readFileSync(path.join(__dirname, '..', 'terminal-prozesse.js'), 'utf8').replace("['PID', 7", "['PID', 5").replace("['PPID', 7", "['PPID', 5").replace(/const PS_SPEICHER = \d+/, 'const PS_SPEICHER = ' + F.speicher);
  const c = { TERMINAL_UID: 0, TERMINAL_BENUTZER: 'root', R_STUFEN: {}, RECHERCHE_PIPE: new Set(), RECHERCHE_EIGEN: new Set(), Date };
  vm.createContext(c); vm.runInContext(src + ';this.aufruf=psAufruf;this.auswahl=psAuswahl;this.tabelle=psTabelle;', c);
  const init = { pid: 1, ppid: 0, user: 'root', ruser: 'root', tty: null, stat: 'Ss', comm: 'x', args: 'x', groesse: [0, 0], seit: F.prozesse[0].seit };
  const eigene = new Set(F.prozesse.map(x => String(x.pid)));
  for (const [args, soll] of F.faelle) {
    const o = c.aufruf(args.slice()), kopf = soll.length && !soll[0].split(/\s+/).some(w => eigene.has(w));
    const ist = c.tabelle(c.auswahl([init].concat(F.prozesse), o, { user: 'root', tty: null }), o, F.jetzt).map(x => x.t).filter((z, i) => (kopf && i === 0) || z.split(/\s+/).some(w => eigene.has(w)));
    assert.deepEqual(Array.from(ist), soll, 'ps ' + args.join(' '));
  }
  for (const [args, soll] of F.meldungen) { let m = ''; try { c.aufruf(args.slice()); } catch (e) { m = e.message; } assert.equal(m, soll, 'ps ' + args.join(' ')); }
  assert.ok(F.faelle.length >= 45 && F.meldungen.length >= 50);
}

(async () => {
  original();
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ reducedMotion: 'reduce' });
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.route(/^https?:/, r => r.abort());
    await p.goto(APP);
    await p.fill('#gate-pw', 'pw-test-123');
    if (await p.isVisible('#gate-pw2')) await p.fill('#gate-pw2', 'pw-test-123');
    await p.click('#gate-go'); await p.click('#profil-terminal-oeffnen');
    await schnelleWahl(p);
    await p.clock.install(); await imUeberflug(p);
    await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1000));
    const inp = p.locator('#profil-terminal-eingabe');
    /* Befehl ausführen: neue Zeilen nach der Eingabezeile und der Rückgabewert */
    const lauf = async z => {
      const vorher = await p.evaluate(() => TERMINAL_ZUSTAND.ausgabe.length);
      await inp.fill(z); await inp.press('Enter'); await p.waitForFunction(() => TERMINAL_ZUSTAND.kette === null);
      return p.evaluate(n => ({ zeilen: TERMINAL_ZUSTAND.ausgabe.slice(n + 1).join('\n').split('\n'), code: TERMINAL_ZUSTAND.status }), vorher);
    };
    const bis = async (f, was) => { for (let i = 0; i < 400; i++) { if (await p.evaluate(f)) return; await p.clock.runFor(250); } throw Error('nicht erreicht: ' + was); };
    const pid = comm => p.evaluate(c => { const l = SYS_ZUSTAND.prozesse().filter(x => x.comm === c); if (l.length !== 1) throw Error(c + ': ' + l.length); return l[0].pid; }, comm);
    const wahl = v => p.evaluate(v => { TERMINAL_ZUSTAND.wahlVorgabe = v; }, v), phase = () => p.evaluate(() => TERMINAL_ZUSTAND.modem?.phase || null);
    const log = async () => { const r = await p.evaluate(() => { const l = TERMINAL_ZUSTAND.syslog.map(z => z.replace(/^\w+ +\d+ [\d:]+ \S+ /, '').replace(/\[\d+\]/, '')); TERMINAL_ZUSTAND.syslog = []; return l; }); return r; };
    const ok = async z => { const r = await lauf(z); assert.deepEqual([r.zeilen.join('|'), r.code], ['', 0], z); };

    /* ---- B: ps in der Sitzung ---- */
    let r = await lauf('ps');
    assert.equal(r.zeilen[0], '    PID TTY          TIME CMD'); assert.equal(r.code, 0);
    assert.deepEqual(r.zeilen.slice(1).map(z => z.replace(/^ +\d+/, 'N')), ['N tty1     00:00:00 bash', 'N tty1     00:00:00 ps']);
    r = await lauf('ps aux');
    assert.match(r.zeilen[0], /^USER {9}PID %CPU %MEM {4}VSZ {3}RSS TTY {6}STAT START {3}TIME COMMAND$/);
    assert.deepEqual(r.zeilen.slice(1).map(z => z.split(/\s+/)).map(w => [w[0], w[6], w[7], w.slice(10).join(' ')]), [['root', '?', 'Ss', '/sbin/init'], ['root', 'tty1', 'Ss', '/bin/login -p --'], ['raizo', 'tty1', 'S', '-bash'], ['raizo', 'tty1', 'R+', 'ps aux']]);
    await wahl('ok'); await ok('pon kestrel'); await bis(() => TERMINAL_ZUSTAND.modem?.phase === 'up', 'Verbindung'); await log();
    r = await lauf('ps aux | grep pppd');
    assert.deepEqual(r.zeilen.map(z => z.split(/\s+/)).map(w => [w[0], w[6], w[7], w.slice(10).join(' ')]), [['root', '?', 'Ss', '/usr/sbin/pppd call kestrel'], ['raizo', 'tty1', 'S+', 'grep pppd']]);
    const nr = r.zeilen.map(z => Number(z.split(/\s+/)[1])); assert.equal(nr[0], await pid('pppd'));
    r = await lauf('ps -C pppd -o pid=,user=,ruser=,args='); assert.equal(r.zeilen.join('|').replace(/ +/g, ' ').trim(), nr[0] + ' root raizo /usr/sbin/pppd call kestrel');
    r = await lauf('ps -C chat'); assert.deepEqual([r.zeilen, r.code], [['    PID TTY          TIME CMD'], 1]);
    await ok('ps -ef > /tmp/liste'); r = await lauf('wc -l /tmp/liste'); assert.match(r.zeilen[0], /^6 /);
    r = await lauf('ps --foo'); assert.equal(r.code, 1); assert.deepEqual(r.zeilen.map(z => z.slice(0, 30)), ['error: unknown gnu long option', 'usage: ps [-e] [-a] [-p pid] [']);
    r = await lauf('ps -l'); assert.deepEqual([r.zeilen, r.code], [['ps: -l: option not supported in Shadow Terminal'], 1]);
    /* Keine Kennzeichnung in der Ausgabe (Entscheidung vom 08.12.2026) */
    assert.doesNotMatch((await lauf('ps aux')).zeilen.concat((await lauf('ps --help')).zeilen).join(' '), /simul|fiktiv|fictional|modell?ed|inszen/i);

    /* ---- C: kill, Meldungen wie bash 5.2 ---- */
    const meldung = async (z, text, code) => { const x = await lauf(z); assert.deepEqual([x.zeilen.join('|'), x.code], [text, code], z); };
    await meldung('kill', 'kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]', 2);
    await meldung('kill -TERM', 'kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]', 2);
    await meldung('kill abc', 'bash: kill: abc: arguments must be process or job IDs', 1);
    await meldung('kill -FOO 1', 'bash: kill: FOO: invalid signal specification', 1);
    await meldung('kill -s', 'bash: kill: -s: option requires an argument', 1);
    await meldung('kill -n 99 1', 'bash: kill: 99: invalid signal specification', 1);
    await meldung('kill %1', 'bash: kill: %1: no such job', 1);
    await meldung('kill 1', 'bash: kill: (1) - Operation not permitted', 1);
    await meldung('kill ' + await pid('login'), 'bash: kill: (' + await pid('login') + ') - Operation not permitted', 1);
    await meldung('kill ' + nr[1], 'bash: kill: (' + nr[1] + ') - No such process', 1);
    await meldung('kill -USR1 ' + nr[0], 'bash: kill: (' + nr[0] + ') - Operation not supported', 1);
    await meldung('kill -- -' + nr[0], 'bash: kill: (-' + nr[0] + ') - Operation not supported', 1);
    await meldung('kill -l TERM', '15', 0); await meldung('kill -l 143', 'TERM', 0); await meldung('kill -l 35', 'RTMIN+1', 0);
    r = await lauf('kill -l'); assert.equal(r.zeilen[0], ' 1) SIGHUP       2) SIGINT       3) SIGQUIT      4) SIGILL       5) SIGTRAP'); assert.equal(r.zeilen.length, 13);
    await ok('kill -0 ' + nr[0]); assert.equal(await phase(), 'up', 'Signal 0 prüft nur');
    /* Mehrere Ziele: Erfolg, sobald eines erreicht wurde */
    await meldung('kill -0 999999 ' + nr[0], 'bash: kill: (999999) - No such process', 0);

    /* ---- D: Wirkung auf pppd und chat ---- */
    await log(); await ok('kill -HUP ' + nr[0]); assert.deepEqual(await log(), ['pppd: Hangup (SIGHUP)', 'pppd: Connection terminated.']); assert.equal(await pid('pppd'), nr[0], 'persist: pppd bleibt');
    await bis(() => TERMINAL_ZUSTAND.modem?.phase === 'up', 'Neuwahl nach HUP'); await log();
    await ok('kill ' + nr[0]); assert.deepEqual(await log(), ['pppd: Terminating on signal 15', 'pppd: Connection terminated.', 'pppd: Exit.']); assert.equal(await phase(), null);
    await meldung('kill ' + nr[0], 'bash: kill: (' + nr[0] + ') - No such process', 1);
    /* HUP kurz vor dem Untergang: ein Abbau, eine Neuwahl. Der alte Link und sein Zähler sind sofort fort und melden am alten LOS nichts mehr. Ein
       zweites HUP vor der Neuwahl wählt sofort, mit einem Abbau weniger. */
    await ok('pon kestrel'); await bis(() => TERMINAL_ZUSTAND.modem?.phase === 'up', 'Verbindung');
    { const q = await p.evaluate(() => { const l = TERMINAL_ZUSTAND.satLink; window.__alt = l; l.bis = Date.now() + 200; return [l === TERMINAL_ZUSTAND.modem.link, !!l]; }); assert.deepEqual(q, [true, true]); await log(); await wahl('busy');
      await ok('kill -HUP ' + await pid('pppd')); assert.deepEqual(await p.evaluate(() => [TERMINAL_ZUSTAND.satLink, TERMINAL_ZUSTAND.modem.link, TERMINAL_ZUSTAND.modem.phase, terminalSatLinkAktiv(window.__alt)]), [null, null, 'neuwahl', false]);
      await p.clock.runFor(900); assert.deepEqual(await log(), ['pppd: Hangup (SIGHUP)', 'pppd: Connection terminated.'], 'am alten LOS kein zweiter Hangup'); assert.equal(await phase(), 'neuwahl');
      await ok('kill -HUP ' + await pid('pppd')); assert.equal(await phase(), 'chat'); { const l = await log(); assert.equal(l[0], 'pppd: Hangup (SIGHUP)'); assert.ok(!l.includes('pppd: Connection terminated.')); } const c = await pid('chat'); await p.clock.runFor(1000); assert.equal(await pid('chat'), c, 'der Zeitgeber der ersten Neuwahl ist aufgehoben'); await ok('poff'); await wahl('ok'); }
    /* HUP, während der Chat offen ist: Chat getrennt, einmal gemeldet, neue Verbindung mit neuem Link */
    await imUeberflug(p); await ok('pon kestrel'); await bis(() => TERMINAL_ZUSTAND.modem?.phase === 'up', 'Verbindung'); await lauf('wg-quick up wg-sat').catch(() => {}); await p.clock.runFor(1000); await p.waitForFunction(() => TERMINAL_ZUSTAND.kette === null);
    await inp.fill('profanity'); await inp.press('Enter'); await p.waitForFunction(() => TERMINAL_ZUSTAND.kanal); await bis(() => TERMINAL_ZUSTAND.kanal?.phase === 'eingabe', 'Chat'); await log();
    await p.evaluate(() => terminalKill(['-HUP', String(SYS_ZUSTAND.prozesse().find(x => x.comm === 'pppd').pid)])); await p.clock.runFor(800); assert.deepEqual(await p.evaluate(() => [TERMINAL_ZUSTAND.kanal.phase, TERMINAL_ZUSTAND.kanal.fenster[0].log.filter(z => JSON.stringify(z).includes('Lost connection.')).length]), ['offline', 1]);
    await bis(() => TERMINAL_ZUSTAND.modem?.phase === 'up', 'Neuwahl'); assert.equal((await log()).filter(z => /Hangup|hangup/.test(z)).length, 1); assert.equal(await p.evaluate(() => TERMINAL_ZUSTAND.satLink === TERMINAL_ZUSTAND.modem.link && !!TERMINAL_ZUSTAND.satLink), true);
    await inp.fill('/quit'); await inp.press('Enter'); await p.waitForFunction(() => !TERMINAL_ZUSTAND.kanal && TERMINAL_ZUSTAND.kette === null); await ok('poff'); await lauf('wg-quick down wg-sat'); await log();
    await imUeberflug(p);
    /* KILL: keine Zeile mehr, Verbindung und Zähler fort, Tunnel bleibt als Schnittstelle stehen, nichts wählt neu */
    await ok('pon kestrel'); await bis(() => TERMINAL_ZUSTAND.modem?.phase === 'up', 'Verbindung'); await lauf('echo'); await log();
    await ok('kill -9 ' + await pid('pppd')); assert.deepEqual(await log(), []); assert.deepEqual(await p.evaluate(() => [TERMINAL_ZUSTAND.modem, TERMINAL_ZUSTAND.satLink]), [null, null]);
    await p.clock.runFor(120000); assert.deepEqual(await log(), [], 'nach KILL wählt nichts neu'); assert.equal(await phase(), null);
    /* chat: Die Wahl scheitert, pppd wartet und wählt neu, mit neuem chat */
    for (const [s, zeilen] of [['TERM', ['chat: SIGTERM']], ['INT', ['chat: SIGINT']], ['HUP', ['chat: SIGHUP']], ['KILL', []]]) {
      await ok('pon kestrel'); await p.clock.runFor(300); assert.equal(await phase(), 'chat'); await log();
      const c = await pid('chat'), d = await pid('pppd');
      await ok('kill -' + s + ' ' + c); assert.deepEqual(await log(), zeilen.concat('pppd: Connect script failed'), s); assert.deepEqual([await phase(), await p.evaluate(() => TERMINAL_ZUSTAND.satLink)], ['holdoff', null]);
      await p.clock.runFor(19000); assert.equal(await phase(), 'holdoff'); await p.clock.runFor(1500); assert.equal(await phase(), 'chat'); assert.ok(await pid('chat') > c); assert.equal(await pid('pppd'), d);
      await ok('poff'); await p.clock.runFor(60000); assert.equal(await phase(), null);
    }
    /* HUP an pppd, während chat wählt, in der Wartezeit und ohne persist */
    await imUeberflug(p);
    await ok('pon kestrel'); await p.clock.runFor(300); await log(); await ok('kill -HUP ' + await pid('pppd'));
    assert.deepEqual((await log()).slice(0, 3), ['chat: SIGHUP', 'pppd: Connect script failed', 'pppd: Hangup (SIGHUP)']); assert.equal(await phase(), 'chat', 'sofort neue Wahl');
    await ok('kill ' + await pid('chat')); assert.equal(await phase(), 'holdoff'); await log(); await ok('kill -HUP ' + await pid('pppd')); assert.equal((await log())[0], 'pppd: Hangup (SIGHUP)'); assert.equal(await phase(), 'chat'); await ok('poff');
    for (const [wann, zeilen] of [['chat', ['chat: SIGHUP', 'pppd: Connect script failed', 'pppd: Exit.']], ['up', ['pppd: Hangup (SIGHUP)', 'pppd: Connection terminated.', 'pppd: Exit.']], ['ppp', ['pppd: Hangup (SIGHUP)', 'pppd: Connection terminated.', 'pppd: Exit.']]]) {
      await ok('pon kestrel'); await p.evaluate(() => { TERMINAL_ZUSTAND.modem.konfig = structuredClone(TERMINAL_ZUSTAND.modem.konfig); TERMINAL_ZUSTAND.modem.konfig.k.persist = false; });
      for (let i = 0; i < 400 && await phase() !== wann; i++) await p.clock.runFor(100);
      await log(); await ok('kill -HUP ' + await pid('pppd')); assert.deepEqual(await log(), zeilen, 'ohne persist: ' + wann); assert.equal(await phase(), null);
      await p.clock.runFor(60000); assert.equal(await phase(), null);
    }

    /* ---- E: tmux und Shell ---- */
    const bereiche = () => p.evaluate(() => TERMINAL_ZUSTAND.tmux ? TERMINAL_ZUSTAND.tmux.panes.map(x => x.art) : null);
    await lauf('tmux');
    r = await lauf('ps'); assert.deepEqual(r.zeilen.slice(1).map(z => z.replace(/^ +\d+/, 'N')), ['N pts/0    00:00:00 bash', 'N pts/0    00:00:00 ps'], 'nur das eigene Terminal');
    await ok('tmux split-window -bd predict'); await ok('tmux split-window -bd plog -f');
    r = await lauf('ps xf'); assert.deepEqual(r.zeilen.map(z => z.slice(8).replace(/ +\d:\d\d /, ' ')), ['TTY      STAT   TIME COMMAND', '?        Ss tmux', 'pts/0    Ss  \\_ -bash', 'pts/0    R+  |   \\_ ps xf', 'pts/1    Ss+  \\_ predict',
      'pts/2    Ss+  \\_ /bin/sh /usr/bin/plog -f', 'pts/2    S+      \\_ tail -f /var/log/syslog', 'pts/2    S+      \\_ grep  \\(pppd\\|chat\\)\\[', 'tty1     S -bash', 'tty1     S+  \\_ tmux']);
    await ok('kill -INT ' + await pid('plog')); assert.deepEqual(await bereiche(), ['predict', 'plog'], 'sh wartet auf seine Pipeline');
    await ok('kill ' + await pid('tail')); assert.deepEqual(await bereiche(), ['predict']);
    await ok('kill -INT ' + await pid('predict')); assert.deepEqual(await bereiche(), []);
    await meldung('kill ' + await pid('tmux: client'), 'bash: kill: (' + await pid('tmux: client') + ') - Operation not supported', 1);
    const innen = await p.evaluate(() => SYS_ZUSTAND.prozesse().filter(x => x.comm === 'bash').map(x => [x.art, x.pid]));
    await meldung('kill -9 ' + innen.find(x => x[0] === 'shell')[1], 'bash: kill: (' + innen.find(x => x[0] === 'shell')[1] + ') - Operation not supported', 1);
    await ok('kill ' + innen.find(x => x[0] === 'tmux-shell')[1]); assert.deepEqual(await bereiche(), [], 'bash ignoriert TERM');
    await ok('kill -HUP ' + await pid('tmux: server')); assert.deepEqual(await bereiche(), []);
    await meldung('kill ' + await pid('tmux: server'), '[server exited]', 0); assert.equal(await bereiche(), null);
    await lauf('tmux'); await meldung('kill -KILL ' + await pid('tmux: server'), '[server exited unexpectedly]', 0);
    await lauf('tmux'); r = await lauf('kill -9 ' + (await p.evaluate(() => SYS_ZUSTAND.prozesse().find(x => x.art === 'tmux-shell').pid))); assert.equal(r.zeilen.join('|'), '[exited]'); assert.equal(await bereiche(), null);
    const shell = await pid('bash'); await ok('kill ' + shell); assert.equal(await pid('bash'), shell);
    /* Die eigene Shell zuerst, weitere Ziele danach: Mit ihr endet der Befehl; keine Meldung, keine Anmeldung vor dem nächsten Öffnen */
    const zeilenVorher = await p.evaluate(() => TERMINAL_ZUSTAND.ausgabe.length);
    await inp.fill('kill -9 ' + shell + ' 999999 1'); await inp.press('Enter'); await p.waitForFunction(() => !TERMINAL_ZUSTAND.offen);
    assert.deepEqual(await p.evaluate(n => [SYS_ZUSTAND.angemeldet(), SYS_ZUSTAND.prozesse().map(x => x.comm).join(), TERMINAL_ZUSTAND.ausgabe.slice(n + 1).join('')], zeilenVorher), [false, 'systemd', '']);
    await p.evaluate(() => terminalKonsoleOeffnen()); assert.ok(await pid('bash') > shell, 'neue Anmeldung');

    /* ---- F: Ein Exportname im Aufruf folgt der Sperre, auch im Scrollback, und lässt sich nicht umleiten ---- */
    await lauf('tmux');
    await p.evaluate(() => { const b = { art: 'plog', zeilen: [], aufruf: 'plog -f lageblatt-PIN-001.txt' }; SYS_ZUSTAND.beginn(b, ['sh', 'tail', 'grep'], 1); TERMINAL_ZUSTAND.tmux.panes.push(b); });
    const mitName = await p.evaluate(() => 'plog -f lageblatt-PIN-001.txt'.match(TERMINAL_ARCHIV_NAME_SUCHE));
    assert.ok(mitName, 'Name wird als Exportname erkannt'); await meldung('ps aux > /tmp/liste', 'bash: ps: Operation not permitted', 1);
    /* Die Bindung stammt vom vollständigen Aufruf: auch wenn die Spalte vor der Endung abbricht, gar nicht gezeigt oder nur gezählt wird */
    const kopf = 'X'.repeat('/bin/sh /usr/bin/plog -f lageblatt-PIN-001'.length);
    for (const z of ['ps -C plog -o args=' + kopf + ',pid', 'ps -C plog -o pid', 'ps', 'ps aux | wc -l', 'ps aux | grep bash', 'ps -C plog -o args=' + kopf + ',pid | cut -c1-60']) await meldung(z + ' > /tmp/liste', 'bash: ps: Operation not permitted', 1);
    /* Gekürzt ausgegeben und danach gesperrt: Die Zeile ist als geschützt vermerkt */
    { const marke = await p.evaluate(() => { PROFIL.pins.push({ id: 'PIN-901', name: 'Probe', dossier: 'P-0004', ll: [49, 8], t: new Date(Date.now()).toISOString() }); const b = { art: 'plog', zeilen: [], aufruf: 'plog -f lageblatt-PIN-901.txt' }; TERMINAL_ZUSTAND.tmux.panes[0] = b; SYS_ZUSTAND.beginn(b, ['sh', 'tail', 'grep'], 1); return SYS_ZUSTAND.prozesse().filter(x => x.deps).length; }); assert.equal(marke, 3, 'sh, tail und grep desselben Aufrufs');
      const k9 = 'X'.repeat('/bin/sh /usr/bin/plog -f lageblatt-PIN-901'.length); r = await lauf('ps -C plog -o args=' + k9 + ',pid'); assert.match(r.zeilen[1], /lageblatt-PIN-901 +\d+$/); const gebunden = () => p.evaluate(() => { const i = TERMINAL_ZUSTAND.ausgabe.findLastIndex(z => /lageblatt-PIN-901 +\d+$/.test(z)); return rGesperrt(TERMINAL_ZUSTAND.ausgabeMeta[i]?.intel); });
      assert.equal(await gebunden(), false); await p.evaluate(() => { PROFIL.gesperrt = PROFIL.gesperrt.concat('P-0004'); }); assert.equal(await gebunden(), true, 'Sperre greift an der gekürzten Zeile'); r = await lauf('ps -C plog -o args=' + k9 + ',pid'); assert.doesNotMatch(r.zeilen.join('|'), /PIN-901/, 'und in jeder neuen Ausgabe');
      /* Herkunftswechsel: Der Pin gehört jetzt zu einem anderen Dossier, der Aufruf bleibt an das ursprüngliche gebunden */
      await p.evaluate(() => { PROFIL.pins.find(x => x.id === 'PIN-901').dossier = 'P-0005'; }); r = await lauf('ps -C plog -o args=' + k9 + ',pid'); assert.doesNotMatch(r.zeilen.join('|'), /PIN-901/); await p.evaluate(() => { PROFIL.gesperrt = PROFIL.gesperrt.filter(x => x !== 'P-0004'); }); r = await lauf('ps -C plog -o args=' + k9 + ',pid'); assert.match(r.zeilen.join('|'), /PIN-901/); }
    assert.deepEqual(errors, []);
    console.log('terminal-prozesse: ok');
  } finally { await b.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
