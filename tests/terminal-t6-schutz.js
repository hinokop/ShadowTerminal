'use strict';
/* T6, Nachbesserung nach dem unabhängigen Review vom 24.12.2026 (Vertrag: docs/terminal.md, "Shell-Erweiterung (T6)").
   A: Herkunft von $PWD und $OLDPWD (P1.1), B: cd, Umleitung und Schreiben (P1.2), C: Vererbung bei gemischten Dossiers (P1.3),
   D: Grenzen vor der Verarbeitung (P2.1), E: Zerleger (P2.2), F: stat und history (P2.3). Ohne Brücke, im echten Browser. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { APP } = require('./_pfad');
const PW = 'pw-test-123', P3 = '/intel/dossiers/persons/P-0003', G3 = '/intel/dossiers/persons/P-000[3]', P1 = '/intel/dossiers/persons/P-0001';
(async () => {
  const b = await chromium.launch(), fehler = [];
  let frei = async () => {};
  const pruefe = async (name, fn) => { try { await fn(); } catch (e) { fehler.push(name + ': ' + String(e.message).split('\n').slice(0, 14).join(' | ')); } finally { await frei().catch(() => {}); } };
  try {
    const p = await b.newPage({ reducedMotion: 'reduce' }); p.setDefaultTimeout(30000);
    const seitenfehler = []; p.on('pageerror', e => seitenfehler.push(e.message));
    await p.route(/^https?:/, r => r.abort());
    await p.goto(APP);
    await p.fill('#gate-pw', PW); if (await p.isVisible('#gate-pw2')) await p.fill('#gate-pw2', PW); await p.click('#gate-go');
    await p.waitForFunction(() => typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !!STATE && !document.body.classList.contains('locked'));
    await p.evaluate(() => { dispatch({ type: 'DOSSIER_NOTIZ', id: 'P-0001', text: 'MARKE Berlin' }); dispatch({ type: 'DOSSIER_NOTIZ', id: 'P-0003', text: 'MARKE Hamburg' }); });
    await p.click('#profil-terminal-oeffnen');
    const inp = p.locator('#profil-terminal-eingabe');
    const warte = () => p.waitForFunction(() => !TERMINAL_ZUSTAND.kette && !TERMINAL_ZUSTAND.dateiLaeuft);
    /* Ergebnis einer Zeile: Text ohne Eingabezeile, Status */
    const mit = async z => {
      await p.evaluate(() => { TERMINAL_ZUSTAND.ausgabe = []; TERMINAL_ZUSTAND.ausgabeMeta = []; });
      await p.evaluate(x => { terminalBefehl(x); }, z); await warte();
      return p.evaluate(() => [TERMINAL_ZUSTAND.ausgabe.slice(1).join('\n'), TERMINAL_ZUSTAND.status]);
    };
    const lauf = async z => (await mit(z))[0];
    const sperren = () => p.evaluate(() => { PROFIL.gesperrt = (PROFIL.gesperrt || []).filter(x => x !== 'P-0003').concat('P-0003'); terminalSchutzPruefen(); });
    frei = () => p.evaluate(() => { PROFIL.gesperrt = PROFIL.gesperrt.filter(x => x !== 'P-0003'); terminalSchutzPruefen(); });
    const roh = () => p.evaluate(() => JSON.stringify([TERMINAL_ZUSTAND.ausgabe, TERMINAL_ZUSTAND.oldpwd]));
    const datei = pf => p.evaluate(async s => { const st = await TERMINAL_FS.stat(s, { pruefen: true }); return st.fehler ? null : { text: (await TERMINAL_FS.readFile(s)).text, mtime: st.mtime }; }, pf.split('/').filter(Boolean));
    await lauf('mkdir -p ~/w && cd ~/w'); await lauf('echo alt > ziel.txt'); await lauf('echo a:b:c > a.txt');
    const Z = '/home/raizo/w/ziel.txt', N = '/home/raizo/w/neu.txt';
    const heim = async () => { await lauf('cd'); await lauf('cd ~/w'); };
    /* Vorgabe: abgewiesen, nichts angelegt, nichts geändert; die Meldung nennt den geschützten Namen nicht */
    const abgewiesen = async z => {
      const vor = await datei(Z), [t, s] = await mit(z);
      assert.notEqual(s, 0, z + ': Status'); assert.match(t, /Operation not permitted|limited to read commands/, z); assert.doesNotMatch(t, /P-0003/, z + ': Meldung');
      assert.deepEqual(await datei(Z), vor, z + ': Ziel unverändert'); assert.equal(await datei(N), null, z + ': nichts angelegt');
    };

    /* ---- A: $PWD und $OLDPWD ---- */
    for (const v of ['OLDPWD', 'PWD']) for (const z of ['echo "$' + v + '"', 'echo x${' + v + '}y | cat', 'echo a | grep "$' + v + '" -', 'cat $' + v, 'grep --$' + v + ' x', 'echo $' + v + ' | cut -c1-60 | sort', 'stat -c $' + v + ' ' + Z]) await pruefe('A Scrollback ' + z, async () => {
      await heim(); await lauf('cd ' + G3); if (v === 'OLDPWD') await lauf('cd ~/w');
      await mit(z);
      if (!/grep "/.test(z)) assert.match(await p.evaluate(() => TERMINAL_ZUSTAND.ausgabe.slice(1).join('\n')), /P-0003/, 'Kontrolle: vor der Sperre sichtbar');
      await sperren(); assert.doesNotMatch(await roh(), /P-0003/); await frei();
    });
    await pruefe('A nach der Sperre (E9)', async () => {
      for (const ziel of [G3, P3]) {
        await heim(); await lauf('cd ' + ziel); await sperren();
        assert.equal(await p.evaluate(() => terminalArbeitsverzeichnis()), P3, 'Arbeitsverzeichnis bleibt');
        assert.deepEqual(await mit('pwd'), ['bash: pwd: Permission denied', 1]); assert.deepEqual(await mit('pwd | cat'), ['bash: pwd: Permission denied', 0]); assert.deepEqual(await mit('echo $PWD'), ['bash: echo: Permission denied', 1]);
        assert.match(await lauf('ls'), /Permission denied/); assert.deepEqual(await mit('cd ..'), ['', 0]); assert.equal(await lauf('pwd'), '/intel/dossiers/persons'); await frei();
      }
      await lauf('cd ' + G3); await lauf('cd ~/w'); await sperren();
      assert.deepEqual(await mit('cd -'), ['bash: cd: OLDPWD not set', 1]); assert.equal(await lauf('echo "[$OLDPWD]"'), '[]');
    });
    await pruefe('A Eingabezeile', async () => {
      const zeilen = async folge => { await p.evaluate(() => { TERMINAL_ZUSTAND.ausgabe = []; TERMINAL_ZUSTAND.ausgabeMeta = []; }); for (const z of folge) { await p.evaluate(x => { terminalBefehl(x); }, z); await warte(); } return p.evaluate(() => TERMINAL_ZUSTAND.ausgabe.join('\n')); };
      const alt = () => p.evaluate(() => TERMINAL_ZUSTAND.ausgabe.join('\n'));
      for (const folge of [['cd ' + G3, 'true', 'cd ~/w'], ['cd ' + G3, 'cd ~/w', 'cd - > /dev/null; cd -', 'true', 'cd ~/w'], ['cd ' + G3, 'cd .', 'true', 'cd ~/w'], ['cd ' + G3, 'cd ~/w', 'cd $OLDPWD', 'true', 'cd ~/w']]) {
        await heim(); assert.match(await zeilen(folge), /P-0003\$ true/); await sperren(); assert.doesNotMatch(await alt(), /P-0003/, folge.join(' ; ')); await frei();
      }
      await heim(); await zeilen(['cd ' + P3, 'true', 'cd ~/w']); await sperren(); assert.match(await alt(), /P-0003\$ true/, 'getippter Ort bleibt (vereinbarte Ausnahme)');
    });
    await pruefe('A pwd und cd -', async () => {
      for (const ziel of [G3, P3]) for (const z of ['pwd', 'pwd | cat', 'cd ~/w; cd -']) {
        await heim(); await lauf('cd ' + ziel); assert.match(await lauf(z), /P-0003/, z); await sperren(); assert.equal(await p.evaluate(() => TERMINAL_ZUSTAND.ausgabe.slice(1).join('\n')), '', z); await frei();
      }
    });
    await pruefe('A Schreiben', async () => {
      await heim(); await lauf('cd ' + G3); await lauf('cd ~/w');
      for (const z of ['echo "$OLDPWD" > ziel.txt', 'echo "$OLDPWD" >> ziel.txt', 'echo $OLDPWD > neu.txt', 'echo $OLDPWD | cat > ziel.txt', 'echo x > $OLDPWD/ziel.txt', '$OLDPWD > ziel.txt', '$OLDPWD', '$OLDPWD | cat', 'cp a.txt $OLDPWD',
        'mkdir "a$OLDPWD"', 'touch $OLDPWD', 'nano $OLDPWD', 'echo $OLDPWD >> ' + P1 + '/notes', 'cd $OLDPWD > ziel.txt', 'cd $OLDPWD >> neu.txt', 'date $OLDPWD', 'gibtesnicht $OLDPWD']) await abgewiesen(z);
      assert.doesNotMatch(await lauf('cat ' + P1 + '/notes'), /P-0003/);
      await lauf('cd ' + G3); for (const z of ['echo $PWD > ~/w/ziel.txt', 'pwd > ~/w/ziel.txt', 'pwd | cat > ~/w/ziel.txt']) await abgewiesen(z);
    });
    await pruefe('A ungeschützt unverändert', async () => {
      await heim(); assert.equal(await lauf('echo $PWD > neu.txt; cat neu.txt; rm neu.txt'), '/home/raizo/w'); assert.equal(await lauf('touch $PWD/n1 && ls n1 && rm $PWD/n1'), 'n1');
      assert.equal(await lauf('pwd > neu.txt; cat neu.txt; rm neu.txt'), '/home/raizo/w'); assert.deepEqual(await mit('$PWD'), ['/home/raizo/w: command not found', 127]);
    });
    await pruefe('A Verknüpfungswechsel', async () => {
      const pin = await p.evaluate(() => { dispatch({ type: 'PIN_ANGELEGT', ll: [52.47, 13.45], name: 'Nordpunkt', dossier: 'P-0003', notiz: 'x' }); return PROFIL.pins.at(-1).id; });
      await heim(); await lauf('cd /intel/geospatial/pins/' + pin.slice(0, -1) + '[' + pin.slice(-1) + ']'); await lauf('cd ~/w'); await mit('echo $OLDPWD'); assert.match(await roh(), new RegExp(pin));
      await p.evaluate(id => { PROFIL.pins.find(x => x.id === id).dossier = 'P-0001'; terminalSchutzPruefen(); }, pin); assert.match(await roh(), new RegExp(pin), 'Verknüpfung allein sperrt nicht');
      await sperren(); assert.doesNotMatch(await roh(), new RegExp(pin), 'ursprüngliches Dossier gesperrt'); await frei();
    });
    /* Zweites Review (24.12.2026), P1.1: Ein weiterer Wechsel bindet den Ort nicht neu, die ursprüngliche Zuordnung bleibt erhalten */
    const pinNeu = () => p.evaluate(() => { dispatch({ type: 'PIN_ANGELEGT', ll: [52.47, 13.45], name: 'Wechselpunkt', dossier: 'P-0003', notiz: 'x' }); return PROFIL.pins.at(-1).id; });
    const umhaengen = (id, d) => p.evaluate(([id, d]) => { PROFIL.pins.find(x => x.id === id).dossier = d; terminalSchutzPruefen(); }, [id, d]);
    for (const [name, vorher, wechsel] of [['cd -', ['cd ~/w'], ['cd -']], ['cd $OLDPWD', ['cd ~/w'], ['cd $OLDPWD']], ['cd "$OLDPWD"/.', ['cd ~/w'], ['cd "$OLDPWD"/.']], ['cd .', [], ['cd .']], ['cd $PWD', [], ['cd $PWD']], ['cd - zweimal', ['cd ~/w'], ['cd -', 'cd ~/w', 'cd -']], ['verlassen', [], ['cd ~/w']],
      ['über ..', [], ['cd ../' + 'PIN']], ['Pfeil', ['cd ~/w', 'cd /tmp'], ['cd /tmp']]]) await pruefe('A2 ' + name, async () => {
      const pin = await pinNeu(), glob = '/intel/geospatial/pins/' + pin.slice(0, -1) + '[' + pin.slice(-1) + ']';
      await heim(); await lauf('cd ' + glob); for (const z of vorher) await lauf(z); await umhaengen(pin, 'P-0001');
      for (const z of wechsel) assert.deepEqual((await mit(z.replace('PIN', pin)))[1], 0, z);
      const da = await p.evaluate(() => terminalArbeitsverzeichnis()), gebunden = n => p.evaluate(n => JSON.stringify(terminalOrtDeps(n) || []), n);
      if (da.includes(pin)) {
        assert.match(await gebunden('PWD'), /P-0003/); if (/OLDPWD|-/.test(name)) assert.match(await gebunden('PWD'), /P-0001/, 'heutige Zuordnung kommt hinzu'); await mit('echo $PWD'); await sperren(); assert.doesNotMatch(await roh(), new RegExp(pin));
        assert.deepEqual(await mit('pwd'), ['bash: pwd: Permission denied', 1]); assert.deepEqual(await mit('echo $PWD'), ['bash: echo: Permission denied', 1]);
      } else if (name === 'verlassen') { assert.match(await gebunden('OLDPWD'), /P-0003/); await sperren(); assert.deepEqual(await mit('cd -'), ['bash: cd: OLDPWD not set', 1]); }
      else assert.equal(await gebunden('PWD'), '[]');
    });
    await pruefe('A2 heutiges Dossier gesperrt', async () => {
      const pin = await pinNeu(); await heim(); await lauf('cd /intel/geospatial/pins/' + pin.slice(0, -1) + '[' + pin.slice(-1) + ']'); await lauf('cd ~/w'); await umhaengen(pin, 'P-0001'); await lauf('cd -');
      await p.evaluate(() => { PROFIL.gesperrt = (PROFIL.gesperrt || []).concat('P-0001'); terminalSchutzPruefen(); }); const r = await mit('pwd'); await p.evaluate(() => { PROFIL.gesperrt = PROFIL.gesperrt.filter(x => x !== 'P-0001'); terminalSchutzPruefen(); });
      assert.deepEqual(r, ['bash: pwd: Permission denied', 1]);
    });
    await pruefe('A2 nach unten und über Links', async () => {
      const kinder = await p.evaluate(async () => (await TERMINAL_FS.readdir(['intel', 'dossiers', 'persons', 'P-0003'])).eintraege.filter(e => e.dir || e.zielDir).map(e => e.name)); assert.ok(kinder.length);
      for (const k of kinder) { await heim(); await lauf('cd ' + G3); assert.equal((await mit('cd ' + k))[1], 0, k); assert.match(await p.evaluate(() => JSON.stringify(terminalOrtDeps('PWD') || [])), /P-0003/, k); await sperren(); assert.deepEqual(await mit('pwd'), ['bash: pwd: Permission denied', 1], k); await frei(); }
    });
    /* Review 01.01.2027: Pin umgehängt, ursprüngliches Dossier während des relativen Wechsels gesperrt; das neue Ziel allein wäre lesbar */
    for (const nr of [1, 2]) await pruefe('A2 Sperre des Ursprungs während des Wechsels ' + nr, async () => {
      const pin = await pinNeu(); await heim(); await lauf('cd /intel/geospatial/pins/' + pin.slice(0, -1) + '[' + pin.slice(-1) + ']'); await umhaengen(pin, 'P-0001');
      const z = 'cd dossier', davor = await p.evaluate(() => [terminalArbeitsverzeichnis(), TERMINAL_ZUSTAND.oldpwd]);
      await p.evaluate(nr => { const o = TERMINAL_FS.stat; let n = 0; window.zurueck = () => { TERMINAL_FS.stat = o; }; TERMINAL_FS.stat = async function (seg, x) { const r = await o(seg, x); if (++n === nr) PROFIL.gesperrt = (PROFIL.gesperrt || []).concat('P-0003'); return r; }; }, nr);
      const r = await mit(z); await p.evaluate(() => window.zurueck());
      assert.notEqual(r[1], 0, z); assert.deepEqual(await p.evaluate(() => [terminalArbeitsverzeichnis(), TERMINAL_ZUSTAND.oldpwd]), davor, 'PWD und OLDPWD unverändert'); await frei();
    });
    await pruefe('A2 keine Verschleppung', async () => {
      for (const [z, ziel] of [['cd ..', '/intel/dossiers/persons'], ['cd ../P-0001', P1], ['cd ' + P1, P1], ['cd ../../..', '/intel'], ['cd', '/home/raizo'], ['cd $PWD/..', '/intel/dossiers/persons']]) {
        await heim(); await lauf('cd ' + G3); assert.equal((await mit(z))[1], 0, z); await sperren(); assert.deepEqual(await mit('pwd'), [ziel, 0], z); await frei();
      }
      await heim(); await lauf('cd ' + G3); await lauf('cd ..'); await sperren(); assert.deepEqual(await mit('cd -'), ['bash: cd: OLDPWD not set', 1]); await frei();
    });

    /* ---- B: cd und Umleitung ---- */
    /* Zweites Review, P1.2: Scheitert die letzte Prüfung, gibt es keinen Wechsel und keinen ungeschützten Ort */
    for (const [name, vor, z, art] of [['direkt', [], 'cd ' + P3, 'sperre'], ['cd -', ['cd ' + P3, 'cd ~/w'], 'cd -', 'sperre'], ['relativ', ['cd /intel/dossiers/persons'], 'cd P-0003', 'sperre'], ['entfernt', [], 'PIN', 'weg'], ['Zuordnung', [], 'PIN', 'zuordnung']]) for (const nr of [1, 2]) await pruefe('B2 ' + name + ' ' + nr, async () => {
      const pin = await pinNeu(), zeile = z === 'PIN' ? 'cd /intel/geospatial/pins/' + pin : z, kennung = z === 'PIN' ? pin : 'P-0003';
      await heim(); for (const v of vor) await lauf(v); const davor = await p.evaluate(() => [terminalArbeitsverzeichnis(), TERMINAL_ZUSTAND.oldpwd]);
      await p.evaluate(([k, art, nr]) => { const o = TERMINAL_FS.stat; let n = 0; window.zurueck = () => { TERMINAL_FS.stat = o; };
        TERMINAL_FS.stat = async function (seg, x) { const r = await o(seg, x); if (seg[seg.length - 1] === k && ++n === nr) { if (art === 'weg') PROFIL.pins = PROFIL.pins.filter(y => y.id !== k); else { if (art === 'zuordnung') PROFIL.pins.find(y => y.id === k).dossier = 'P-0003'; PROFIL.gesperrt = (PROFIL.gesperrt || []).concat('P-0003'); } } return r; }; }, [kennung, art, nr]);
      const [t, s] = await mit(zeile); await p.evaluate(() => window.zurueck()); assert.notEqual(s, 0, 'Status'); assert.equal(await p.evaluate(() => terminalArbeitsverzeichnis()), davor[0], 'Ort unverändert');
      const alt = await p.evaluate(() => TERMINAL_ZUSTAND.oldpwd); assert.ok(alt === davor[1] || alt === null, 'OLDPWD ' + alt); assert.doesNotMatch(String((await mit('pwd'))[0]), new RegExp(kennung)); assert.doesNotMatch(await lauf('echo $PWD'), new RegExp(kennung)); if (name === 'cd -') assert.doesNotMatch(t, /P-0003/);
    });
    await pruefe('B cd mit Umleitung', async () => {
      await heim();
      for (const um of ['>', '>>']) for (const ziel of ['ziel.txt', 'neu.txt']) for (const q of [G3, '/intel/dossiers/persons/P-000[13]', '/intel/dossiers/persons/NIX*', P1 + '/not*']) await abgewiesen('cd ' + q + ' ' + um + ' ' + ziel);
      for (const z of ['cp ' + G3 + ' x > ziel.txt', 'open ' + G3 + ' > ziel.txt', 'gibtesnicht ' + G3 + ' > neu.txt', 'history ' + G3 + ' > ziel.txt']) await abgewiesen(z);
      assert.equal(await lauf('pwd'), '/home/raizo/w');
    });
    for (const z of ['cd ' + G3 + '/not*', 'cd /intel/dossiers/persons/P-000[13]', 'cd -Q ' + G3]) await pruefe('B Fehler ' + z, async () => {
      await heim(); const [t, s] = await mit(z); assert.ok(s === 1 || s === 2); assert.match(t, /^bash: cd: /);
      await sperren(); assert.equal(await p.evaluate(() => TERMINAL_ZUSTAND.ausgabe.slice(1).join('\n')), '', 'Meldung entfernt'); await frei();
    });
    await pruefe('B ohne Treffer', async () => { await heim(); assert.deepEqual(await mit('cd ' + G3 + '/not*/x'), ['bash: cd: ' + G3 + '/not*/x: No such file or directory', 1], 'nur Getipptes'); });
    await pruefe('B Sperre zwischen Auflösung und Wechsel', async () => {
      await heim();
      await p.evaluate(() => { const o = TERMINAL_FS.stat; let n = 0; window.zurueck = () => { TERMINAL_FS.stat = o; };
        TERMINAL_FS.stat = async function (seg, x) { const r = await o(seg, x); if (seg.includes('P-0003') && ++n === 2) PROFIL.gesperrt = (PROFIL.gesperrt || []).concat('P-0003'); return r; }; });
      const [t, s] = await mit('cd ' + G3); await p.evaluate(() => window.zurueck());
      assert.equal(s, 1); assert.doesNotMatch(t, /P-0003/); assert.doesNotMatch(await roh(), /P-0003"/, 'kein Wechsel'); await frei();
    });

    /* ---- C: gemischte Dossiers ---- */
    for (const z of ['stat -c ' + G3 + ' ' + P1 + '/notes', 'stat -c ' + G3 + ' ' + P1 + '/notes ' + G3, 'cut --output-delimiter=x -c1,3 ' + G3 + '/not* ' + P1 + '/notes', 'cut -c1- --output-delimiter ' + G3 + ' ' + P1 + '/notes', 'stat -c ' + G3 + ' ' + P1 + '/* | cut -c1-90 | sort -u',
      'grep -c ' + G3 + ' ' + P1 + '/notes', 'stat -c ' + G3 + ' ' + P1 + '/fehlt', 'grep MARKE ' + P1 + '/n*s ' + G3 + '/notes']) await pruefe('C ' + z, async () => {
      await heim(); await mit(z); await sperren(); assert.equal(await p.evaluate(() => TERMINAL_ZUSTAND.ausgabe.slice(1).join('\n')), ''); await frei();
    });
    await pruefe('C Sperre zwischen den Stufen', async () => {
      await heim();
      await p.evaluate(() => { const o = R_STUFEN.sort; R_STUFEN.sort = async function () { PROFIL.gesperrt = (PROFIL.gesperrt || []).concat('P-0003'); const r = await o.apply(null, arguments); return r; }; window.zurueck = () => { R_STUFEN.sort = o; }; });
      const [t, s] = await mit('stat -c ' + G3 + ' ' + P1 + '/notes | sort'); await p.evaluate(() => window.zurueck()); assert.equal(t, ''); assert.notEqual(s, 0); await frei();
    });
    await pruefe('C unabhängige Zeilen bleiben', async () => { await heim(); await mit('stat -c %n ' + P1 + '/notes ' + P3 + '/notes'); await sperren(); assert.equal(await p.evaluate(() => TERMINAL_ZUSTAND.ausgabe.slice(1).join('\n')), P1 + '/notes'); await frei(); });

    /* ---- D: Grenzen ---- */
    await pruefe('D cut begrenzt vor dem Aufbau', async () => {
      await heim(); await p.evaluate(() => TERMINAL_FS.schreiben(['home', 'raizo', 'w', 'breit.txt'], 'a:'.repeat(450000) + '\n'));
      const r = await p.evaluate(async trenn => {
        const op = rOperation(null, null); let max = 0; const takt = []; let letzt = performance.now(), an = true;
        const uhr = () => { const j = performance.now(); takt.push(j - letzt); letzt = j; if (an) setTimeout(uhr, 0); }; uhr();
        const join = Array.prototype.join; Array.prototype.join = function () { const s = join.apply(this, arguments); max = Math.max(max, s.length); return s; };
        let e = null; try { for (const a of [['-d:', '-f1-', '--output-delimiter=' + trenn, 'w/breit.txt'], ['-c1-', '--output-delimiter=' + trenn, 'w/breit.txt'], ['-c' + Array.from({ length: 200 }, (_, i) => i * 2 + 1).join(',') + ',402-', '--output-delimiter=' + trenn, 'w/breit.txt']])
          { try { await rCut(op, a.map(x => x.replace('w/', '/home/raizo/w/')), rStrom([]), {}); e = [e, 'ok']; } catch (x) { e = [e, x.meldung]; } } } finally { Array.prototype.join = join; an = false; }
        return { e: JSON.stringify(e), max, luecke: Math.max(...takt) };
      }, 'T'.repeat(500));
      if (process.env.FT_MESSEN) console.log('längste Pause der Ereignisschleife ms', r.luecke); assert.ok(r.luecke < 1000, 'Pause ' + r.luecke); assert.match(r.e, /output limit reached/); assert.ok(r.max <= 4 * 1048576 + 600, 'größte Verkettung ' + r.max);
      const [t, s] = await mit("cut -d: -f1- --output-delimiter=" + 'T'.repeat(500) + ' breit.txt > ziel.txt'); assert.equal(s, 2); assert.match(t, /output limit reached/); assert.equal((await datei(Z)).text, 'alt\n');
    });
    await pruefe('D viele Bereiche in langer Zeile', async () => {
      const liste = Array.from({ length: 300 }, (_, i) => (600 - i * 2) + '-' + (601 - i * 2)).join(',');
      const t0 = Date.now(); assert.equal((await lauf('cut -c' + liste + ' breit.txt | wc -c')).trim(), String(new Set(Array.from({ length: 300 }, (_, i) => [600 - i * 2, 601 - i * 2]).flat()).size + 1)); assert.ok(Date.now() - t0 < 5000);
    });
    await pruefe('D diff begrenzt', async () => {
      await p.evaluate(async () => { for (const [n, z] of [['d1', 'a'], ['d2', 'b']]) await TERMINAL_FS.schreiben(['home', 'raizo', 'w', n], (z + '\n').repeat(524288)); });
      const [t, s] = await mit('diff d1 d2 > ziel.txt'); assert.equal((await datei(Z)).text, 'alt\n', t + s); assert.equal(s, 2); assert.match(t, /output limit reached/);
      await p.evaluate(() => { terminalBefehl('diff d1 d2 | wc -l'); setTimeout(() => terminalKetteAbbrechen(130), 5); }); await warte(); assert.equal(await p.evaluate(() => TERMINAL_ZUSTAND.status), 130);
      await lauf('rm d1 d2 breit.txt');
    });

    /* ---- E: Zerleger ---- */
    await pruefe('E Steuerzeichen', async () => {
      await heim();
      for (const z of ["echo '\u0003HOME\u0003'", 'echo "\u0002HOME\u0002"', 'echo \\\u0003HOME\\\u0003', 'echo \u0002HOME\u0002', "echo '\u0001'", 'echo "\u0004"', "echo '\u0007'", 'echo x > "\u0003HOME\u0003"']) {
        const [t, s] = await mit(z); assert.equal(s, 2, JSON.stringify(z)); assert.equal(t, 'terminal: control characters are not supported');
      }
    });
    await pruefe('E leere Argumente', async () => {
      const w = z => p.evaluate(x => { const r = terminalZerlegen(x).folge[0]; return terminalWoerterErweitern(r.woerter, 0).map(terminalMarkenKlar); }, z);
      assert.deepEqual(await w('echo ""$X'), ['echo', '']); assert.deepEqual(await w("echo $X''"), ['echo', '']); assert.deepEqual(await w('echo "$X"'), ['echo', '']); assert.deepEqual(await w('echo $X $X'), ['echo']);
      assert.deepEqual(await w('echo a""$X "" b'), ['echo', 'a', '', 'b']); assert.deepEqual(await w("echo '$HOME'\"$X\"*"), ['echo', '$HOME*']); assert.deepEqual(await w('echo $?$X'), ['echo', '0']);
      assert.match(await lauf('stat ""$X'), /cannot statx ''/); assert.match((await mit('cp a.txt ""$X'))[0], /^cp: /);
      assert.equal(await lauf('echo ""$X | wc -c'), '1'); assert.equal(await lauf('echo "$HOME"/w/a*'), '/home/raizo/w/a.txt', 'Variable und Platzhalter');
    });
    await pruefe('E Tab und Vorschlag', async () => {
      await heim();
      for (const z of ['cat $PWD/a', 'cat ""$X', 'cat *']) { await inp.fill(z); await inp.press('Tab'); await p.waitForTimeout(80); assert.equal(await inp.inputValue(), z); }
      await inp.fill('');
    });

    /* ---- F: stat, history ---- */
    await pruefe('F stat -c', async () => {
      await heim();
      for (const [f, soll] of [['%%q', '%q'], ['%%%n', '%a.txt'], ['%%%%', '%%'], ['100%', '100%'], ['%n%%%s', 'a.txt%6']]) assert.deepEqual(await mit("stat -c '" + f + "' a.txt"), [soll, 0], f);
      assert.deepEqual(await mit("stat -c '%%%q' a.txt"), ['stat: %q: not supported in Shadow Terminal', 1]);
    });
    await pruefe('F Zeit 0', async () => {
      const r = await p.evaluate(async () => { const o = TERMINAL_FS.readdir; try { const op = rOperation(null, null); const f = m => { op.fs.readdir = async () => ({ eintraege: [{ name: 'x', dir: false, bytes: 1, mtime: m }] }); return rMetadaten(op, ['home', 'raizo', 'x'], null, false); };
        return [(await f(0)).mtime, (await f(1.5)).mtime, (await f(undefined)).mtime, (await f(null)).mtime, (await f(NaN)).mtime]; } finally { TERMINAL_FS.readdir = o; } });
      assert.deepEqual(r, [0, 1.5, null, null, null]); assert.equal(await p.evaluate(() => rZeitGnu(0)), '1970-01-01 00:00:00.000000000 +0000');
    });
    await pruefe('F history -c', async () => {
      await heim(); await p.evaluate(() => { TERMINAL_ZUSTAND.verlauf = ['eins', 'zwei']; });
      for (const z of ['history -c > ziel.txt', 'history -c >> neu.txt', 'history -c | cat', 'echo x | history -c']) { const [t, s] = await mit(z); assert.equal(s, 1, z); assert.match(t, /^bash: history: -c: /, z); }
      assert.deepEqual(await p.evaluate(() => TERMINAL_ZUSTAND.verlauf), ['eins', 'zwei']); assert.equal((await datei(Z)).text, 'alt\n'); assert.equal(await datei(N), null);
      assert.deepEqual(await mit('history -c'), ['', 0]); assert.deepEqual(await p.evaluate(() => TERMINAL_ZUSTAND.verlauf), []);
    });
    if (seitenfehler.length) fehler.push('Seitenfehler: ' + seitenfehler.join('; '));
    if (fehler.length) { console.error(fehler.length + ' Abweichungen:\n' + fehler.join('\n')); process.exitCode = 1; } else console.log('T6-Schutz: Herkunft, Umleitung, Vererbung, Grenzen, Zerleger, stat und history bestätigt');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
