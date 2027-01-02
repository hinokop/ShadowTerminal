/* Gemeinsames Zustandsmodell (T7a): Jeder laufende Vorgang des Terminals erscheint genau so lange als Prozess, wie er im Zustand steht, mit der
   Nummer, unter der er im Syslog schreibt, seiner Startzeit und einem Elternprozess, den es gibt. Ohne sichtbare Änderung: Neu ist nur, dass
   pppd bei jedem Start eine neue Nummer hat. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { APP } = require('./_pfad');
const { imUeberflug, schnelleWahl } = require('./_kestrel');

(async () => {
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
    await p.click('#gate-go');
    /* Vor dem ersten Öffnen gibt es keine Anmeldung, und Nachsehen erzeugt keine */
    await p.waitForFunction(() => typeof SYS_ZUSTAND === 'object' && APP_BEREIT); const nurSystem = () => p.evaluate(() => [SYS_ZUSTAND.angemeldet()].concat(SYS_ZUSTAND.prozesse().map(x => x.comm), SYS_ZUSTAND.prozesse().length, SYS_ZUSTAND.angemeldet()));
    assert.deepEqual(await nurSystem(), [false, 'systemd', 1, false]);
    await p.click('#profil-terminal-oeffnen');
    await schnelleWahl(p);
    await p.clock.install(); await imUeberflug(p);
    await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1000));
    const inp = p.locator('#profil-terminal-eingabe');
    const cmd = async z => { await inp.fill(z); await inp.press('Enter'); };
    /* Liste mit den Prüfungen, die immer gelten: Nummern eindeutig und steigend, jeder Elternprozess vorhanden und älter, Startzeit nicht in der Zukunft */
    const liste = async () => {
      const l = await p.evaluate(() => SYS_ZUSTAND.prozesse().map(x => ({ pid: x.pid, ppid: x.ppid, user: x.user, ruser: x.ruser, tty: x.tty, comm: x.comm, args: x.args, stat: x.stat, seit: x.seit, art: x.art })));
      assert.deepEqual(await p.evaluate(() => SYS_ZUSTAND.luecken()), [], 'jeder laufende Vorgang hat seinen Beginn gemeldet');
      const jetzt = await p.evaluate(() => Date.now()), nach = new Map(l.map(x => [x.pid, x]));
      assert.equal(nach.size, l.length, 'Nummern eindeutig');
      l.forEach((x, i) => {
        assert.ok(!i || l[i - 1].pid < x.pid, 'nach Nummer geordnet');
        assert.ok(x.args && !/undefined|null/.test(x.args), x.comm + ': Aufruf ' + x.args);
        if (x.pid !== 1) { assert.ok(nach.has(x.ppid), x.comm + ': Elternprozess ' + x.ppid + ' läuft'); assert.ok(nach.get(x.ppid).pid < x.pid); assert.ok(x.seit <= jetzt); }
      });
      return l;
    };
    const namen = async () => (await liste()).map(x => x.comm);
    const einer = async comm => { const l = (await liste()).filter(x => x.comm === comm); assert.equal(l.length, 1, comm); return l[0]; };
    const syslog = () => p.evaluate(() => TERMINAL_ZUSTAND.syslog.slice());

    /* Anmeldung */
    assert.deepEqual(await namen(), ['systemd', 'login', 'bash']);
    const shell = await einer('bash');
    assert.deepEqual([shell.tty, shell.stat, shell.args, shell.user], ['tty1', 'S+', '-bash', 'raizo']);
    assert.deepEqual((await liste()).map(x => x.user), ['root', 'root', 'raizo']);

    /* Einwahl im Hintergrund: Nummern wie im Syslog, chat nur während der Wahl, danach ein Dienst ohne Terminal */
    await p.evaluate(() => { TERMINAL_ZUSTAND.wahlVorgabe = 'ok'; });
    const vorStart = await p.evaluate(() => Date.now());
    await cmd('pon kestrel'); await p.clock.runFor(100);
    let pppd = await einer('pppd'), chat = await einer('chat');
    assert.deepEqual([pppd.ppid, pppd.tty, pppd.user, pppd.ruser, pppd.args, pppd.stat, pppd.seit], [1, null, 'root', 'raizo', '/usr/sbin/pppd call kestrel', 'Ss', vorStart]);
    assert.deepEqual([chat.ppid, chat.tty, chat.user, chat.args], [pppd.pid, null, 'raizo', '/usr/sbin/chat -v -f /etc/chatscripts/kestrel']);
    assert.equal((await einer('bash')).stat, 'S+', 'Die Shell bleibt vorn');
    await p.waitForFunction(() => TERMINAL_ZUSTAND.kette === null);
    for (let i = 0; i < 400 && await p.evaluate(() => TERMINAL_ZUSTAND.modem?.phase !== 'up'); i++) await p.clock.runFor(250);
    assert.deepEqual(await namen(), ['systemd', 'login', 'bash', 'pppd'], 'nach der Wahl ohne chat');
    assert.equal((await einer('pppd')).pid, pppd.pid);
    const nummern = new Set((await syslog()).map(z => /(pppd|chat)\[(\d+)\]/.exec(z)).filter(Boolean).map(m => m[1] + m[2]));
    assert.deepEqual([...nummern].sort(), ['chat' + chat.pid, 'pppd' + pppd.pid].sort(), 'Syslog und Modell nennen dieselben Nummern');

    /* wg-quick nur, solange es einrichtet; profanity, solange der Chat offen ist */
    /* seitDa: Die Startzeit ist die des Beginns, auch wenn erst später nachgesehen wird */
    const jetzt = () => p.evaluate(() => Date.now()), seitDa = async (comm, vorher) => assert.equal((await einer(comm)).seit, vorher, comm + ': Startzeit');
    let vorher = await jetzt();
    await cmd('wg-quick up wg-sat'); await p.waitForFunction(() => TERMINAL_ZUSTAND.wgSat); await p.clock.runFor(300); await seitDa('wg-quick', vorher);
    const wg = await einer('wg-quick');
    assert.deepEqual([wg.ppid, wg.user, wg.args, wg.stat, (await einer('bash')).stat], [shell.pid, 'root', '/bin/bash /usr/bin/wg-quick up wg-sat', 'S+', 'S']);
    await p.clock.runFor(1000); await p.waitForFunction(() => TERMINAL_ZUSTAND.kette === null);
    assert.ok(!(await namen()).includes('wg-quick'));
    vorher = await jetzt();
    await cmd('profanity'); await p.waitForFunction(() => TERMINAL_ZUSTAND.kanal); await p.clock.runFor(300); await seitDa('profanity', vorher);
    assert.equal((await einer('profanity')).ppid, shell.pid);
    await p.clock.runFor(7000); await cmd('/quit'); await p.waitForFunction(() => !TERMINAL_ZUSTAND.kanal);
    assert.deepEqual(await namen(), ['systemd', 'login', 'bash', 'pppd']);

    /* poff beendet den Prozess; der nächste Start ist ein neuer */
    await cmd('poff'); await p.waitForFunction(() => TERMINAL_ZUSTAND.kette === null);
    assert.deepEqual(await namen(), ['systemd', 'login', 'bash']);
    await p.evaluate(() => { TERMINAL_ZUSTAND.wahlVorgabe = 'busy'; });
    await cmd('pppd call kestrel updetach'); await p.clock.runFor(50);
    const zweiter = await einer('pppd'), ersterChat = await einer('chat');
    assert.ok(zweiter.pid > pppd.pid);
    assert.deepEqual([zweiter.ppid, zweiter.tty, zweiter.stat, zweiter.args, ersterChat.tty, (await einer('bash')).stat], [shell.pid, 'tty1', 'S+', 'pppd call kestrel updetach', 'tty1', 'S'], 'updetach hängt an der Shell');
    for (let i = 0; i < 200 && await p.evaluate(() => TERMINAL_ZUSTAND.modem?.phase !== 'holdoff'); i++) await p.clock.runFor(250);
    assert.deepEqual(await namen(), ['systemd', 'login', 'bash', 'pppd'], 'In der Wartezeit läuft kein chat');
    for (let i = 0; i < 200 && await p.evaluate(() => TERMINAL_ZUSTAND.modem?.phase !== 'chat'); i++) await p.clock.runFor(250);
    assert.ok((await einer('chat')).pid > ersterChat.pid, 'neuer Wählversuch, neuer chat'); assert.equal((await einer('pppd')).pid, zweiter.pid);
    await inp.press('Control+c'); await p.waitForFunction(() => TERMINAL_ZUSTAND.kette === null);
    assert.deepEqual(await namen(), ['systemd', 'login', 'bash']);

    /* Ein Vorgang ohne gemeldeten Beginn wird nicht erfunden: Er fehlt in der Liste und steht unter den Lücken, auch beim zweiten Nachsehen */
    assert.deepEqual(await p.evaluate(() => { TERMINAL_ZUSTAND.orbitLive = { aufruf: 'predict' }; const r = [SYS_ZUSTAND.prozesse().map(x => x.comm).join(), SYS_ZUSTAND.luecken().join(), SYS_ZUSTAND.prozesse().length, SYS_ZUSTAND.luecken().join()]; TERMINAL_ZUSTAND.orbitLive = false; return r; }), ['systemd,login,bash', 'predict', 3, 'predict']);

    /* predict und plog -f im Vordergrund */
    vorher = await jetzt();
    await cmd('predict'); await p.waitForFunction(() => TERMINAL_ZUSTAND.orbitLive); await p.clock.runFor(300); await seitDa('predict', vorher);
    assert.deepEqual(await namen(), ['systemd', 'login', 'bash', 'predict']); await inp.press('Control+c'); await p.waitForFunction(() => TERMINAL_ZUSTAND.kette === null);
    vorher = await jetzt();
    await cmd('plog -n 3 -f'); await p.waitForFunction(() => TERMINAL_ZUSTAND.plogFolgen); await p.clock.runFor(300); await seitDa('plog', vorher);
    let l = await liste();
    assert.deepEqual(l.slice(3).map(x => [x.comm, x.args]), [['plog', '/bin/sh /usr/bin/plog -n 3 -f'], ['tail', 'tail -n 3 -f /var/log/syslog'], ['grep', 'grep  \\(pppd\\|chat\\)\\[']]);
    await inp.press('Control+c'); await p.waitForFunction(() => TERMINAL_ZUSTAND.kette === null);

    /* tmux: Client auf dem Terminal, Server ohne Terminal, Shell und Bereiche auf eigenen Pseudoterminals; geschlossene werden wieder frei */
    vorher = await jetzt();
    await cmd('tmux'); await cmd('tmux split-window -bd predict'); await cmd('tmux split-window -bd plog -f');
    await p.waitForFunction(() => TERMINAL_ZUSTAND.tmux?.panes.length === 2); await p.clock.runFor(300);
    for (const c of ['tmux: server', 'predict', 'plog']) await seitDa(c, vorher);
    l = await liste();
    const server = l.find(x => x.art === 'tmux-server');
    assert.deepEqual(l.slice(2).map(x => [x.comm, x.tty, x.stat]), [['bash', 'tty1', 'S'], ['tmux: client', 'tty1', 'S+'], ['tmux: server', null, 'Ss'], ['bash', 'pts/0', 'Ss+'],
      ['predict', 'pts/1', 'Ss+'], ['plog', 'pts/2', 'Ss+'], ['tail', 'pts/2', 'S+'], ['grep', 'pts/2', 'S+']]);
    assert.ok(l.filter(x => x.comm === 'predict' || x.comm === 'plog' || x.tty === 'pts/0').every(x => x.ppid === server.pid));
    await cmd("tmux kill-pane -t '{top}'"); await p.waitForFunction(() => TERMINAL_ZUSTAND.tmux.panes.length === 1);
    assert.ok(!(await namen()).includes('predict'));
    await cmd('tmux split-window -bd predict'); await p.waitForFunction(() => TERMINAL_ZUSTAND.tmux.panes.length === 2);
    assert.equal((await einer('predict')).tty, 'pts/1');
    await cmd('exit'); await p.waitForFunction(() => !TERMINAL_ZUSTAND.tmux);
    assert.deepEqual(await namen(), ['systemd', 'login', 'bash']); assert.equal((await einer('bash')).pid, shell.pid, 'Die Anmeldeshell bleibt');

    /* Schließen des Fensters ist keine Abmeldung, exit und Sperre sind eine */
    await p.keyboard.press('Escape'); await p.waitForFunction(() => !TERMINAL_ZUSTAND.offen);
    await p.evaluate(() => terminalKonsoleOeffnen()); assert.equal((await einer('bash')).pid, shell.pid);
    await cmd('exit'); await p.waitForFunction(() => !TERMINAL_ZUSTAND.offen);
    /* Nach der Abmeldung liest man nur noch das System; die nächste Anmeldung beginnt erst beim Öffnen, nicht beim Nachsehen */
    assert.deepEqual(await nurSystem(), [false, 'systemd', 1, false]); await p.clock.runFor(5000); const offen = await p.evaluate(() => { const j = Date.now(); terminalKonsoleOeffnen(); return j; });
    const neu = await einer('bash'); assert.ok(neu.pid > shell.pid); assert.equal(neu.seit, offen, 'Startzeit ist das Öffnen');
    await p.evaluate(() => { document.body.classList.add('locked'); }); await p.waitForFunction(() => !TERMINAL_ZUSTAND.offen); assert.deepEqual(await nurSystem(), [false, 'systemd', 1, false]);
    await p.evaluate(() => { document.body.classList.remove('locked'); }); assert.deepEqual(await nurSystem(), [false, 'systemd', 1, false], 'Entsperren allein meldet nicht an');
    await p.evaluate(() => terminalKonsoleOeffnen()); assert.ok((await einer('bash')).pid > neu.pid);
    /* exit aus dem Chat innerhalb von tmux meldet ab, tmux besteht weiter: erst ohne Client, nach dem Öffnen mit neuem */
    await imUeberflug(p); await cmd('tmux'); await cmd('pon kestrel'); for (let i = 0; i < 400 && await p.evaluate(() => TERMINAL_ZUSTAND.modem?.phase !== 'up'); i++) await p.clock.runFor(250);
    await cmd('wg-quick up wg-sat'); await p.clock.runFor(1000); await p.waitForFunction(() => TERMINAL_ZUSTAND.kette === null); await cmd('profanity'); await p.waitForFunction(() => TERMINAL_ZUSTAND.kanal); await cmd('exit'); await p.waitForFunction(() => !TERMINAL_ZUSTAND.offen);
    assert.deepEqual(await namen(), ['systemd', 'tmux: server', 'bash']); await p.evaluate(() => terminalKonsoleOeffnen()); assert.deepEqual(await namen(), ['systemd', 'tmux: server', 'bash', 'login', 'bash', 'tmux: client']);
    assert.deepEqual(errors, []);
    console.log('terminal-zustand: ok');
  } finally { await b.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
