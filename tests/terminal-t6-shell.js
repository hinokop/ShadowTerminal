'use strict';
/* T6: Shell-Erweiterung (docs/terminal.md, "Shell-Erweiterung (T6)") im echten Browser mit echter Brücke.
   A: cut und diff gegen GNU coreutils/diffutils, Platzhalter und Variablen gegen bash (sofern vorhanden, sonst gemeldet).
   B: stat, history, Systemprotokoll, Fehlermeldungen, eingebaute Grenzen.
   C: Schutz: Platzhalter in /intel, /exports und Archiv; Umleitung, Sperre nach der Ausgabe, gesperrte Einträge, schreibende Befehle. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { chromium } = require('playwright');
const { APP, ROOT } = require('./_pfad');
const PW = 'pw-test-123', A = '/pgcl-eu3.arch07';
const hat = b => spawnSync(b, ['--version']).status === 0;
async function bruecke() {
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ft-t6-')), db = path.join(ordner, 'pgcl-eu3.arch07');
  fs.mkdirSync(path.join(db, 'dokumente'), { recursive: true });
  fs.writeFileSync(path.join(db, 'dokumente', 'bericht.txt'), 'Lage;Berlin\n'); fs.writeFileSync(path.join(db, 'dokumente', 'notiz.txt'), 'x\n');
  fs.copyFileSync(path.join(ROOT, 'terminal_lokal.py'), path.join(ordner, 'terminal_lokal.py'));
  const py = spawn('python3', [path.join(ordner, 'terminal_lokal.py'), '--serve-only'], { env: { ...process.env, SHADOW_TERMINAL_HOME: fs.mkdtempSync(path.join(os.tmpdir(), 'ft-t6h-')) } });
  const fragment = await new Promise((ok, fail) => { py.stdout.on('data', d => { const m = /#db=\d+\.[\w-]+/.exec(String(d)); if (m) ok(m[0]); }); py.on('exit', () => fail(new Error('Brücke beendet'))); setTimeout(() => fail(new Error('Brücke startet nicht')), 15000); });
  return { py, fragment, db };
}
(async () => {
  const br = await bruecke(), b = await chromium.launch(), uebersprungen = [];
  try {
    const p = await b.newPage({ reducedMotion: 'reduce' }); p.setDefaultTimeout(20000);
    const seitenfehler = []; p.on('pageerror', e => seitenfehler.push(e.message));
    await p.route(/^https?:/, r => /^http:\/\/127\.0\.0\.1:\d+\/db$/.test(r.request().url()) ? r.continue() : r.abort());
    await p.goto(APP + br.fragment);
    await p.fill('#gate-pw', PW); if (await p.isVisible('#gate-pw2')) await p.fill('#gate-pw2', PW); await p.click('#gate-go');
    await p.waitForFunction(() => typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !!STATE && !document.body.classList.contains('locked'));
    await p.evaluate(() => { dispatch({ type: 'DOSSIER_NOTIZ', id: 'P-0001', text: 'MARKE Berlin' }); dispatch({ type: 'DOSSIER_NOTIZ', id: 'P-0003', text: 'MARKE Hamburg' }); });
    const pin = await p.evaluate(() => { dispatch({ type: 'PIN_ANGELEGT', ll: [52.47, 13.45], name: 'Nordpunkt', dossier: 'P-0003', notiz: 'x' }); return PROFIL.pins.at(-1).id; });
    await p.click('#profil-terminal-oeffnen');
    const inp = p.locator('#profil-terminal-eingabe'), out = p.locator('#profil-terminal-ausgabe');
    const lauf = async z => {
      const roh = await out.textContent(), v = roh === '' ? 0 : roh.split('\n').length;
      await inp.fill(z); await inp.press('Enter'); await p.waitForFunction(() => !TERMINAL_ZUSTAND.kette && !TERMINAL_ZUSTAND.dateiLaeuft);
      return (await out.textContent()).split('\n').slice(v + 1).join('\n');
    };
    const mit = async z => [await lauf(z), await p.evaluate(() => TERMINAL_ZUSTAND.status)];
    const ausgabe = () => p.evaluate(() => TERMINAL_ZUSTAND.ausgabe.join('\n'));
    const vfs = async (pf, t) => { const r = await p.evaluate(([s, t]) => TERMINAL_FS.schreiben(s, t), [pf.split('/').filter(Boolean), t]); assert.ok(r && !r.fehler, pf + JSON.stringify(r)); };
    const D = {
      'a.csv': 'id:name:ort\n1:Müller:Köln\n2:Meier:Bonn\nohne\n::\n', 'b.csv': 'id:name:ort\n1:Müller:Köln\n3:Schulz:Bonn\nneu\nohne\n::\n',
      'tab.txt': 'a\tb\tc\n1\t2\t3\n', 'x1.txt': 'eins\nzwei\ndrei\nvier\nfuenf\nsechs\nsieben\nacht\nneun\nzehn\nelf\nzwoelf\n', 'x2.txt': 'eins\nZWEI\ndrei\nvier\nfuenf\nsechs\nsieben\nacht\nneun\nzehn\nelf',
      'leer.txt': '', '.punkt.txt': 'p\n', 'z[1].txt': 'k\n', 'mit leer.txt': 'l\n'
    };
    const heim = fs.mkdtempSync(path.join(os.tmpdir(), 'ft-t6g-'));
    for (const [n, t] of Object.entries(D)) { await vfs('/home/raizo/t6/' + n, t).catch(async () => { await lauf('mkdir -p ~/t6'); await vfs('/home/raizo/t6/' + n, t); }); fs.writeFileSync(path.join(heim, n), t); }
    await lauf('mkdir -p ~/t6/unter/tief && echo q > ~/t6/unter/q.txt'); fs.mkdirSync(path.join(heim, 'unter', 'tief'), { recursive: true }); fs.writeFileSync(path.join(heim, 'unter', 'q.txt'), 'q\n');
    await lauf('cd ~/t6');

    /* ---- A: Vergleich ---- */
    const vergleich = async (bin, zeile, norm = x => x) => {
      if (!hat(bin)) { uebersprungen.push(zeile); return; }
      const g = spawnSync('bash', ['--norc', '-c', zeile], { cwd: heim, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: heim, LC_ALL: 'C.UTF-8', TZ: 'UTC' } });
      const [aus, st] = await mit(zeile);
      assert.equal(norm(aus), norm((g.stdout + g.stderr).replace(/\n$/, '')), zeile); assert.equal(st, g.status, zeile + ': Status');
    };
    for (const z of ['cut -d: -f2 a.csv', 'cut -d : -f 1,3 a.csv', 'cut -d: -f2- a.csv', 'cut -d: -f-2 -s a.csv', 'cut -f1,3 tab.txt', 'cut -c1-3 x1.txt', 'cut -c 2 x1.txt', 'cut -d: -f1 --complement a.csv',
      "cut -d: -f1,3 --output-delimiter=' | ' a.csv", 'cat a.csv | cut -d: -f2 | sort -u', 'cut -d: -f3,1 a.csv',
      'cut -c1-2,3-4 --output-delimiter=: x1.txt', 'cut -c1-3,2,4- --output-delimiter=: x1.txt', 'cut -c2,5 --complement --output-delimiter=: x1.txt', 'cut -c3- --complement x1.txt', 'cut -c1- --complement x1.txt', 'cut -d: -f2-3,1-2 a.csv', 'cut -d: -f9 a.csv', "cut -d: -f1- --output-delimiter= a.csv", 'cut -c99 x1.txt', 'cut -d: -s -f2 --complement a.csv']) await vergleich('cut', z);
    const zeitWeg = x => x.replace(/^((?:---|\+\+\+) \S+)\t.*$/gm, '$1');
    for (const z of ['diff a.csv b.csv', 'diff b.csv a.csv', 'diff x1.txt x2.txt', 'diff -u x1.txt x2.txt', 'diff -u a.csv b.csv', 'diff -U1 x1.txt x2.txt', 'diff -U0 x1.txt x2.txt', 'diff -i x1.txt x2.txt', 'diff -q a.csv b.csv', 'diff -s a.csv a.csv',
      'diff a.csv a.csv', 'diff leer.txt a.csv', 'diff -u leer.txt tab.txt', 'diff -u tab.txt leer.txt', 'cat a.csv | diff - b.csv', 'diff a.csv fehlt.csv']) await vergleich('diff', z, zeitWeg);
    for (const z of ['echo *.csv', 'echo x?.txt', 'echo [ab].csv', 'echo [!a].csv', 'echo *.nix', "echo '*.csv' \"*.csv\" \\*.csv", 'echo unter/*', 'echo */q.txt', 'echo */fehlt', 'echo */', 'echo .p*', 'echo z\\[*', 'cat x[12].txt | wc -l',
      'echo $HOME', 'echo "$HOME/x" \'$HOME\' ${HOME}y', 'echo a$FEHLT b', 'echo "$FEHLT" | wc -c', 'echo \\$HOME "\\$HOME"', 'echo $', 'cd unter && echo $PWD $OLDPWD; cd ..', 'false; echo $?$FEHLT', 'echo ""$FEHLT | wc -c', 'echo a "" $FEHLT b', "echo '$HOME'$FEHLT''", 'cat $PWD/a.csv | head -n 1']) {
      await vergleich('bash', z, x => x.replaceAll(heim, '/home/raizo/t6').replaceAll('/home/raizo/t6', '~~').replaceAll('/home/raizo', '~~'));
    }
    assert.equal(await lauf('echo ~/t6/x1*'), '/home/raizo/t6/x1.txt', 'Tilde mit Platzhalter');
    await lauf('clear');   /* Abstand zur Puffergrenze des Scrollbacks */
    /* zufällige Dateien: die Ausgabe von diff führt mit patch exakt von a nach b (Gültigkeit unabhängig von der Blockwahl) */
    if (hat('patch')) {
      let s = 7; const z = n => (s = (s * 48271) % 2147483647) % n;
      for (let i = 0; i < 25; i++) {
        const mk = () => Array.from({ length: z(30) }, () => 'z' + z(5)).join('\n') + (z(2) ? '\n' : ''), va = mk(), vb = mk();
        await vfs('/home/raizo/t6/ra', va); await vfs('/home/raizo/t6/rb', vb); fs.writeFileSync(path.join(heim, 'ra'), va);
        const [d, st] = await mit('diff ' + (z(2) ? '-u ' : '') + 'ra rb');
        assert.equal(st, va === vb ? 0 : 1);
        if (va === vb) continue;
        const r = spawnSync('patch', ['-s', '-o', 'raus', 'ra'], { cwd: heim, input: d + '\n', encoding: 'utf8' });
        assert.equal(r.status, 0, r.stdout + r.stderr + d); assert.equal(fs.readFileSync(path.join(heim, 'raus'), 'utf8'), vb, 'patch ' + i);
      }
      await lauf('rm ra rb');
    } else uebersprungen.push('patch');
    /* über der Suchgrenze: gröber, aber gültig, ohne die Oberfläche zu blockieren */
    await vfs('/home/raizo/t6/g1', Array.from({ length: 4000 }, (_, i) => 'a' + i).join('\n') + '\n'); await vfs('/home/raizo/t6/g2', Array.from({ length: 4000 }, (_, i) => 'b' + i).join('\n') + '\n');
    assert.equal(await lauf('diff g1 g2 | head -n 1'), '1,4000c1,4000'); await lauf('rm g1 g2');

    /* ---- B ---- */
    assert.deepEqual(await mit('cut a.csv'), ["cut: you must specify a list of bytes, characters, or fields\nTry 'cut --help' for more information.", 1]);
    assert.match(await lauf('cut -f0 a.csv'), /^cut: fields are numbered from 1\n/); assert.match(await lauf('cut -f3-1 a.csv'), /^cut: invalid decreasing range\n/);
    assert.equal(await lauf("cut -d: -f2 a.csv | cut -c1-2 | head -n 2"), 'na\nMü', 'Zeichen, nicht Bytes');
    assert.match(await lauf('stat a.csv'), /^ {2}File: a\.csv\n {2}Size: 49 +\tregular file\nModify: \d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.000000000 \+0000$/);
    assert.equal(await lauf("stat -c '%n %s %F' leer.txt unter"), 'leer.txt 0 regular empty file\nunter 4096 directory');
    assert.deepEqual(await mit('stat fehlt'), ["stat: cannot statx 'fehlt': No such file or directory", 1]);
    assert.deepEqual(await mit("stat -c '%i' a.csv"), ['stat: %i: not supported in Shadow Terminal', 1], 'nichts erfinden');
    assert.match(await lauf('stat /'), /directory/); assert.match(await lauf('stat ' + A + '/dokumente/bericht.txt'), /Size: 12 /);
    await p.evaluate(() => { TERMINAL_ZUSTAND.syslog = []; for (let i = 0; i < 80; i++) terminalPppLog((i % 2 ? 'chat' : 'pppd') + '[7]: probe ' + i); });
    assert.equal(await lauf('grep -c pppd /var/log/syslog'), '40'); assert.equal(await lauf('cat /var/log/syslog | wc -l'), '80');
    await lauf('clear');
    assert.equal((await lauf('cat /var/log/syslog')).split('\n').length, 80); assert.match(await lauf('head -n 1 /var/log/syslog | cut -d" " -f4-'), /pppd\[7\]: probe 0$/);
    await lauf('grep chat /var/log/syslog > log.txt'); assert.equal(await lauf('wc -l log.txt'), '40 log.txt');
    const hist = (await lauf('history 2')).split('\n'); assert.equal(hist.length, 2); assert.match(hist[1], /^ +\d+ {2}history 2$/);
    assert.match(await lauf('history | grep "log.txt"'), /grep chat \/var\/log\/syslog > log\.txt/);
    await lauf('history -c'); assert.match(await lauf('history'), /^ {4}1 {2}history$/);
    assert.equal(await lauf('echo Betrag $500 "$5"'), 'Betrag $500 $5', 'Beträge bleiben Text');
    assert.deepEqual(await mit('echo ${HOME:-x}'), ['terminal: ${: only ${NAME} is supported', 2]);
    assert.deepEqual(await mit('$FEHLT'), ['', 0]); assert.equal(await lauf('cat "mit leer.txt" && cat mit*'), 'l\nl', 'Treffer mit Leerzeichen bleibt ein Wort');
    await lauf('mkdir weg && touch weg/a.log weg/b.log weg/c.txt && rm weg/*.log'); assert.equal(await lauf('ls weg'), 'c.txt');
    await lauf('echo x > *.neu'); assert.match(await lauf("ls '*.neu'"), /\*\.neu/, 'Umleitungsziel nicht erweitert');

    /* ---- C: Schutz ---- */
    assert.match(await lauf('echo /intel/dossiers/persons/P-000[13]'), /P-0001 .*P-0003$/);
    assert.match(await lauf('grep -l MARKE /intel/dossiers/persons/*/notes'), /P-0001\/notes\n.*P-0003\/notes/);
    await vfs('/home/raizo/t6/ziel.txt', 'alt\n');
    for (const z of ['echo /intel/dossiers/persons/* > ziel.txt', 'echo /intel/dossiers/persons/NIX* >> ziel.txt', 'cat /intel/dossiers/persons/*/notes | cut -c1 > ziel.txt', 'stat /intel/dossiers/persons/* > ziel.txt', 'diff /intel/dossiers/persons/P-0001/notes a.csv > ziel.txt', 'cut -c1 /intel/dossiers/persons/P-0001/notes > ziel.txt'])
      assert.match((await mit(z))[0], /Operation not permitted/, z);
    assert.equal(await lauf('cat ziel.txt'), 'alt', 'Ziel unverändert');
    for (const z of ['cp /intel/dossiers/persons/P-0001/* .', 'rm /exports/*', 'mv /intel/* .']) assert.match(await lauf(z), /wildcards in \/intel, \/exports .* read commands/, z);
    assert.equal((await mit('cd /intel/dossiers/persons/P-000[1]'))[1], 0); assert.match(await lauf('pwd'), /P-0001$/); await lauf('cd ~/t6');
    await lauf('clear');
    await lauf('echo /intel/dossiers/persons/*'); await lauf('wc -l /intel/dossiers/persons/*'); await lauf('stat -c %n /intel/dossiers/persons/*/notes'); await lauf('ls -d /intel/dossiers/persons/*');
    await lauf('head -n 1 /intel/dossiers/persons/*/notes'); await lauf('diff /intel/dossiers/persons/P-000[3]/notes a.csv'); await lauf('cut -c1-60 /intel/dossiers/persons/P-000[3]/notes');
    const namen = await p.evaluate(() => TERMINAL_ZUSTAND.ausgabe.filter(z => !/^\S+@/.test(z)).join('\n')); assert.match(namen, /P-0003/); assert.match(namen, /MARKE Hamburg/);
    await p.evaluate(() => { PROFIL.gesperrt = (PROFIL.gesperrt || []).concat('P-0003'); terminalSperrstandPruefen(); terminalSchutzPruefen(); });
    const danach = await p.evaluate(() => TERMINAL_ZUSTAND.ausgabe.filter(z => !/^\S+@/.test(z)).join('\n'));
    assert.doesNotMatch(danach, /P-0003|Hamburg/, 'nach der Sperre keine erweiterten Namen oder Inhalte im Scrollback');
    assert.doesNotMatch(await lauf('echo /intel/dossiers/persons/*'), /P-0003/); assert.equal(await lauf('echo /intel/dossiers/persons/P-000[3]'), '/intel/dossiers/persons/P-000[3]', 'gesperrt: kein Treffer');
    /* Archiv: Exportname eines gesperrten Pins weder als Treffer noch in stat */
    fs.writeFileSync(path.join(br.db, 'dokumente', 'lageblatt-' + pin + '.txt'), 'geheim\n');
    assert.equal(await lauf('echo ' + A + '/dokumente/*.txt'), A + '/dokumente/bericht.txt ' + A + '/dokumente/notiz.txt');
    assert.doesNotMatch(await lauf('stat ' + A + '/dokumente/*'), /lageblatt/);
    await p.evaluate(() => { PROFIL.gesperrt = PROFIL.gesperrt.filter(x => x !== 'P-0003'); terminalSperrstandPruefen(); });
    assert.match(await lauf('echo ' + A + '/dokumente/*.txt'), /lageblatt/); assert.match(await lauf('echo ' + A + '/dokumente/* > ziel.txt'), /Operation not permitted/);
    assert.match(await lauf('cat ' + A + '/dokumente/l*'), /Permission denied/);
    await p.evaluate(() => { PROFIL.gesperrt = PROFIL.gesperrt.concat('P-0003'); terminalSperrstandPruefen(); terminalSchutzPruefen(); });
    assert.doesNotMatch(await p.evaluate(() => TERMINAL_ZUSTAND.ausgabe.filter(z => !/^\S+@/.test(z)).join('\n')), /lageblatt/);
    assert.deepEqual(seitenfehler, []);
    console.log('T6: cut, diff, stat, history, Platzhalter, Variablen, Systemprotokoll und Schutz bestätigt' + (uebersprungen.length ? '; übersprungen: ' + uebersprungen.join(', ') : ''));
  } finally { await b.close(); br.py.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
