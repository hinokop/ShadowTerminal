'use strict';
/* Meldungen M4 (docs/meldungen.md): /feeds und Befehl feeds. Alle Antworten sind erfunden. A: ohne Freigabe, B: feeds update/status,
   C: Lesen mit ls, cat, grep, find, Pipelines und Umleitung ohne Netzabruf, D: Schreibschutz, E: Tab, Auswahl, Strg+C, F: Fehlertexte vollständig. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const { APP, ROOT } = require('./_pfad');
const PW = 'pw-test-123', T = Date.now(), STD = 3600000;
const item = (id, titel, t, mehr = '') => `<item><guid isPermaLink="false">${id}</guid><title>${titel}</title><link>https://a.example/${id}</link><pubDate>${new Date(t).toUTCString()}</pubDate>${mehr}</item>`;
const rss = items => '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>K</title><link>https://k.example/</link>' + items.join('') + '</channel></rss>';
(async () => {
  const b = await chromium.launch();
  try {
    const feeds = { DLF: rss([item('d1', 'Haushalt beschlossen', T - STD, '<description>Anriss mit $(rm -rf /) und `id`</description>'), item('d2', 'Zweite Lage', T - 2 * STD)]), RBB: rss([item('r1', 'Haushalt Berlin', T - 3 * STD)]),
      'NINA-DWD': JSON.stringify([{ id: 'dwd.1', version: 1, startDate: new Date(T - STD).toISOString(), expiresDate: new Date(T + STD).toISOString(), severity: 'Severe', type: 'Alert', i18nTitle: { de: 'Sturm' } }]) };
    const cors = { 'Access-Control-Allow-Origin': 'null', 'Access-Control-Allow-Headers': 'Content-Type, X-Shadow-Token' }, anfragen = []; let bremse = null;
    const p = await b.newPage({ reducedMotion: 'reduce' }); p.setDefaultTimeout(20000); const fehler = []; p.on('pageerror', e => fehler.push(e.message));
    await p.route(/^https?:/, async r => {
      const q = r.request();
      if (!/^http:\/\/127\.0\.0\.1:\d+\/db$/.test(q.url())) return r.abort();
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      const d = q.postDataJSON();
      if (d.op !== 'feed') return d.name === 'anwesend' ? undefined : r.fulfill({ status: 200, headers: cors, json: { ok: true, entries: [], next: null } });
      anfragen.push(d.id); if (bremse) await bremse;
      const a = d.detail === 'geo' ? '{"features":[]}' : d.detail ? JSON.stringify({ info: [{ language: 'de', description: 'Böen', instruction: 'Fenster zu', area: [{ areaDesc: 'Stadt T' }] }] }) : feeds[d.id];
      return r.fulfill({ status: 200, headers: cors, json: a ? { ok: true, text: a, fetched: new Date().toISOString() } : { error: 'Server meldet 503' } }).catch(() => {});
    });
    await p.goto(APP + '#db=45678.' + 'x'.repeat(43)); await p.fill('#gate-pw', PW); await p.fill('#gate-pw2', PW); await p.click('#gate-go');
    await p.waitForFunction(() => typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !!STATE && !document.body.classList.contains('locked')); await p.evaluate(() => MELDUNGEN._takt(false)); await p.click('#profil-terminal-oeffnen');
    const inp = p.locator('#profil-terminal-eingabe'), out = p.locator('#profil-terminal-ausgabe');
    const lauf = async z => { const roh = await out.textContent(), v = roh === '' ? 0 : roh.split('\n').length; await inp.fill(z); await inp.press('Enter'); await p.waitForFunction(() => !TERMINAL_ZUSTAND.kette && !TERMINAL_ZUSTAND.dateiLaeuft); return [(await out.textContent()).split('\n').slice(v + 1).join('\n'), await p.evaluate(() => TERMINAL_ZUSTAND.status)]; };

    /* ---- A ---- */
    assert.deepEqual(await lauf('ls /feeds'), ['', 0]); assert.match((await lauf('ls /'))[0], /^etc\nexports\nfeeds\nhome/); assert.deepEqual(await lauf('feeds update'), ['feeds: disabled (enable in Profil > Meldungen)', 1]); assert.equal(anfragen.length, 0);
    assert.deepEqual(await lauf('feeds'), ['usage: feeds status | feeds update [source]...', 2]); assert.match((await lauf('ls /feeds/news'))[0], /No such file or directory/);

    /* ---- B ---- */
    await p.evaluate(() => MELDUNGEN.freigabeSetzen(true));
    assert.match((await lauf('feeds status'))[0], /^SOURCE +LAST SUCCESS +STATE\ncyber\/augen|^SOURCE +LAST SUCCESS +STATE\ncyber\/bsi +- +never fetched/); assert.equal(anfragen.length, 0);
    assert.deepEqual(await lauf('feeds update dlf'), ['1 of 1 source updated, 2 new, 0 changed', 0]); assert.deepEqual(anfragen, ['DLF']);
    assert.deepEqual(await lauf('feeds update news/dlf world/bbc'), ['feeds: world/bbc: HTTP 503\n1 of 2 sources updated, 0 new, 0 changed', 1]);
    assert.deepEqual(await lauf('feeds update nix'), ['feeds: nix: unknown source', 1]); assert.deepEqual(await lauf('feeds update pp-by'), ['feeds: emergency/pp-by: source not selected', 1]);
    await lauf('feeds update rbb nina-dwd'); const n = anfragen.length;
    assert.match((await lauf('feeds status'))[0], /news\/dlf +\d\d\.\d\d\.\d{4} \d\d:\d\d:\d\dZ +ok\n/); assert.match((await lauf('feeds status | grep bbc'))[0], /not supported|HTTP 503|feeds/);

    /* ---- C ---- */
    assert.equal((await lauf('ls /feeds'))[0], 'cyber\nemergency\nhazards\nnews\nregional\nresearch\nwarnings\nworld');
    const dateien = (await lauf('ls /feeds/news/dlf'))[0].split('\n'); assert.equal(dateien.length, 3); assert.equal(dateien[2], 'index'); for (const d of dateien.slice(0, 2)) assert.match(d, /^\d{8}T\d{4}Z-[0-9a-f]{12}$/);
    assert.match((await lauf('ls -l /feeds/news/dlf'))[0], /^-r--r--r-- +\d+ .*\n-r--r--r-- .*\n-r--r--r-- +\d+ .*index$/); assert.match((await lauf('ls -ld /feeds/news'))[0], /^dr-xr-xr-x/);
    assert.equal((await lauf('cat /feeds/news/dlf/index'))[0], dateien[1] + '  Haushalt beschlossen\n' + dateien[0] + '  Zweite Lage');
    await lauf('cd /feeds/news/dlf'); assert.equal((await lauf('pwd'))[0], '/feeds/news/dlf');
    const text = (await lauf('cat ' + dateien[1]))[0]; assert.match(text, /^Title: {5}Haushalt beschlossen\nSource: {4}Deutschlandfunk.*\nPublished: .*Z\nFetched: {3}.*Z\nLink: {6}https:\/\/a\.example\/d1\n\nAnriss mit \$\(rm -rf \/\) und `id`$/);
    assert.match((await lauf('cat /feeds/warnings/nina-dwd/2*'))[0], /./); const w = (await lauf('ls /feeds/warnings/nina-dwd'))[0].split('\n')[0]; assert.match((await lauf('cat /feeds/warnings/nina-dwd/' + w))[0], /Level: {5}severe\nState: {5}active\nUntil: .*\nConfirmed: \d.*Z\nArea: {6}Stadt T\n\s*(?:Link: .*\n)?\nBöen\n\nFenster zu$/); assert.match((await lauf('cat /feeds/warnings/nina-dwd/index'))[0], /\[severe\] Sturm/);
    assert.deepEqual((await lauf('grep -rl Haushalt /feeds'))[0].split('\n').sort(), [`/feeds/news/dlf/${dateien[1]}`, '/feeds/news/dlf/index', ...(await lauf('ls /feeds/regional/rbb'))[0].split('\n').map(x => '/feeds/regional/rbb/' + x)].sort());
    assert.deepEqual(await lauf('grep -rh Haushalt /feeds | grep Title | wc -l'), ['2', 0]); assert.equal((await lauf('find /feeds -name index | wc -l'))[1], 0);
    assert.deepEqual(await lauf('grep -rh Title /feeds/news > ~/lage.txt'), ['', 0]); assert.match((await lauf('cat ~/lage.txt'))[0], /Haushalt beschlossen/); assert.deepEqual(await lauf('cp index ~/i.txt'), ['', 0]);
    assert.equal(anfragen.length, n, 'Lesen löst keinen Abruf aus');
    /* fremder Abruf läuft: gemeldet wird nur die genannte Quelle, danach eigens geholt; nicht erreichbare und abgewählte einzeln */
    { let los; bremse = new Promise(ok => { los = ok; }); await p.evaluate(() => { void MELDUNGEN.aktualisieren({ erzwingen: true, quellen: ['RBB'] }); }); await p.waitForFunction(() => MELDUNGEN.laeuft()); setTimeout(() => { bremse = null; los(); }, 400); assert.deepEqual(await lauf('feeds update dlf dlf'), ['feeds: update already in progress, waiting\n1 of 1 source updated, 0 new, 0 changed', 0]); assert.equal(anfragen.at(-1), 'DLF'); }
    await p.evaluate(() => { window.__e = MELDUNGEN.erreichbar; MELDUNGEN.erreichbar = id => id !== 'RBB'; }); assert.deepEqual(await lauf('feeds update dlf rbb'), ['feeds: regional/rbb: local bridge required\n1 of 2 sources updated, 0 new, 0 changed', 1]); assert.deepEqual(await lauf('feeds update rbb'), ['feeds: regional/rbb: local bridge required', 1]); await p.evaluate(() => { MELDUNGEN.erreichbar = window.__e; });
    { let los; bremse = new Promise(ok => { los = ok; }); const l = lauf('feeds update dlf rbb'); await p.waitForFunction(() => MELDUNGEN.laeuft()); await p.waitForTimeout(150); await p.evaluate(() => MELDUNGEN.waehlen('RBB', false)); bremse = null; los(); assert.deepEqual(await l, ['feeds: regional/rbb: source not selected\n1 of 2 sources updated, 0 new, 0 changed', 1]); await p.evaluate(() => MELDUNGEN.waehlen('RBB', true)); }

    { const alt = feeds['NINA-DWD']; feeds['NINA-DWD'] = '[{"error":1}]'; assert.deepEqual(await lauf('feeds update nina-dwd'), ['feeds: warnings/nina-dwd: unknown format\n0 of 1 source updated, 0 new, 0 changed', 1]); assert.match((await lauf('cat /feeds/warnings/nina-dwd/' + w))[0], /Confirmed: \d.*Z \(unknown format\)/, 'Störung ist keine Entwarnung'); assert.match((await lauf('cat /feeds/warnings/nina-dwd/' + w))[0], /State: {5}unconfirmed\n/); assert.match((await lauf('cat /feeds/warnings/nina-dwd/index'))[0], /\[severe, unconfirmed\] Sturm/); feeds['NINA-DWD'] = alt; }

    /* Ablauf ohne Aufhebung: Zustand in Datei und Liste, auch innerhalb der Minute der Momentaufnahme . Verstellt wird nur die Uhr der
       Meldungen: Eine für die ganze Seite vorgestellte Uhr löst unter Last die Sperre wegen Untätigkeit aus */
    await lauf('feeds update nina-dwd'); assert.match((await lauf('cat /feeds/warnings/nina-dwd/index'))[0], /\[severe\] Sturm/); await p.evaluate(s => { const t0 = s; window.__d = Date.now; window.__v = t0 - 30000; Date.now = () => window.__d() + (/meldungen-modul|terminal-feeds/.test(new Error().stack) ? window.__v : 0); }, T + STD - Date.now());
    assert.match((await lauf('cat /feeds/warnings/nina-dwd/index'))[0], /\[severe, unconfirmed\] Sturm/, 'lange nicht bestätigt'); await p.evaluate(() => { window.__v += 31000; });
    assert.match((await lauf('cat /feeds/warnings/nina-dwd/index'))[0], /\[severe, expired\] Sturm/); assert.match((await lauf('cat /feeds/warnings/nina-dwd/' + w))[0], /State: {5}expired\n/); await p.evaluate(() => { Date.now = window.__d; });
    /* Entzug, Leeren und Abwahl während und nach dem Lesen: keine alte Zeile, kein Weiterkopieren */
    const rein = async (vor, z) => { await p.evaluate(vor); return lauf(z); }; await lauf('cat /feeds/news/dlf/index');
    for (const pfad of ['index', dateien[1]]) assert.match((await rein(() => MELDUNGEN.freigabeSetzen(false), 'cat /feeds/news/dlf/' + pfad))[0], /No such file/); await p.evaluate(() => MELDUNGEN.freigabeSetzen(true)); assert.match((await lauf('cat /feeds/news/dlf/index'))[0], /Haushalt/, 'Entzug löscht den Bestand nicht');
    for (const [was, rest] of [['MELDUNGEN.freigabeSetzen(false)', 'ENOENT'], ["MELDUNGEN.waehlen('DLF', false)", 'ENOENT'], ['MELDUNGEN.freigabeSetzen(false);MELDUNGEN.freigabeSetzen(true);window.__leer=true', '']]) {
      assert.equal(await p.evaluate(async was => { const a = MELDUNGEN.liste; let erst = true; document.dispatchEvent(new CustomEvent('meldungen'));
        MELDUNGEN.liste = async f => { const l = await a(f); if (erst) { erst = false; eval(was); } return window.__leer ? [] : l; };
        try { const r = await FEEDS.ANBIETER.readFile(['feeds', 'news', 'dlf', 'index']); return r.fehler || r.text; } finally { MELDUNGEN.liste = a; window.__leer = false; } }, was), rest, was);
      await p.evaluate(() => { MELDUNGEN.freigabeSetzen(true); MELDUNGEN.waehlen('DLF', true); document.dispatchEvent(new CustomEvent('meldungen')); });
    }
    /* Quelle kommt während des Lesens hinzu: Auswahl und Liste stammen aus demselben Stand */
    assert.equal(await p.evaluate(async () => { MELDUNGEN.waehlen('RBB', false); const a = MELDUNGEN.stand; let erst = true; MELDUNGEN.stand = async () => { const s = await a(); if (erst) { erst = false; MELDUNGEN.waehlen('RBB', true); } return s; }; try { return (await FEEDS.ANBIETER.readdir(['feeds', 'regional', 'rbb'])).eintraege.length; } finally { MELDUNGEN.stand = a; } }), 2);
    /* Änderung des Bestands aus einem anderen Fenster: gemeinsamer Stempel genügt, ohne Ereignis */
    assert.deepEqual(await p.evaluate(async () => { const z = async () => (await FEEDS.ANBIETER.readdir(['feeds', 'news', 'dlf'])).eintraege.length, a = MELDUNGEN.liste, v = await z(); MELDUNGEN.liste = async () => []; const halt = await z(); localStorage.setItem('fieldterminal.meldungen.rev', 'fremd'); const neu = await z(); MELDUNGEN.liste = a; localStorage.setItem('fieldterminal.meldungen.rev', 'fremd2'); return [v, halt, neu, await z()]; }), [3, 3, 1, 3]);
    /* fortlaufende Änderungen und währenddessen abgelaufene Warnung: nie als geltend ausgegeben */
    assert.doesNotMatch(await p.evaluate(async ab => { const a = MELDUNGEN.liste, d = Date.now; let n = 0, plus = ab - d() - 5000; Date.now = () => d() + (/meldungen-modul|terminal-feeds/.test(new Error().stack) ? plus : 0); localStorage.setItem('fieldterminal.meldungen.rev', 'vor2'); MELDUNGEN.liste = async f => { const l = await a(f); localStorage.setItem('fieldterminal.meldungen.rev', 'y' + n++); if (n === 6) plus += 6000; return l; }; try { const r = await FEEDS.ANBIETER.readFile(['feeds', 'warnings', 'nina-dwd', 'index']); return (r.fehler || r.text) + n; } finally { MELDUNGEN.liste = a; Date.now = d; } }, T + STD), /\[severe(?:, unconfirmed)?\]/);
    /* Brücke getrennt: frisch bestätigt genügt nicht */
    await lauf('feeds update nina-dwd'); assert.match((await lauf('cat /feeds/warnings/nina-dwd/index'))[0], /\[severe\] Sturm/); await p.evaluate(() => { window.__b = window.terminalBrueckenAdresse; window.terminalBrueckenAdresse = () => null; }); assert.match((await lauf('cat /feeds/warnings/nina-dwd/index'))[0], /\[severe, unconfirmed\] Sturm/); await p.evaluate(() => { window.terminalBrueckenAdresse = window.__b; });
    /* fortlaufende Änderungen: Lesen endet, ohne Fehler */
    assert.equal(await p.evaluate(async () => { const a = MELDUNGEN.liste; let n = 0; localStorage.setItem('fieldterminal.meldungen.rev', 'vor'); MELDUNGEN.liste = async f => { localStorage.setItem('fieldterminal.meldungen.rev', 'x' + n++); return a(f); }; try { return (await FEEDS.ANBIETER.readdir(['feeds', 'news', 'dlf'])).eintraege.length + ':' + n; } finally { MELDUNGEN.liste = a; } }), '3:6');

    /* ---- D ---- */
    for (const [z, re] of [['touch neu', /Read-only file system/], ['rm index', /Read-only file system/], ['echo x > index', /Read-only file system/], ['mv index ~/a', /Read-only|cross-device|Invalid cross/i], ['mkdir /feeds/x', /Read-only file system/], ['cat /feeds/news', /Is a directory/], ['cat index/x', /Not a directory|No such file/], ['cat /feeds/news/dlf/fehlt', /No such file/]]) { const [a, s] = await lauf(z); assert.match(a, re, z); assert.notEqual(s, 0, z); }
    assert.equal((await lauf('ls'))[0].split('\n').length, 3);

    /* ---- E ---- */
    await inp.fill('cat /feeds/news/dl'); await inp.press('Tab'); await p.waitForFunction(() => document.querySelector('#profil-terminal-eingabe').value === 'cat /feeds/news/dlf/'); await inp.fill('');
    await p.evaluate(() => MELDUNGEN.waehlen('DLF', false)); assert.match((await lauf('ls /feeds/news/dlf'))[0], /No such file/); await p.evaluate(() => MELDUNGEN.waehlen('DLF', true)); assert.equal((await lauf('ls /feeds/news/dlf'))[0].split('\n').length, 3);
    let los; bremse = new Promise(ok => { los = ok; }); await inp.fill('feeds update dlf'); await inp.press('Enter'); await p.waitForFunction(() => !!TERMINAL_ZUSTAND.kette && MELDUNGEN.laeuft()); await inp.press('Control+c'); los(); bremse = null; await p.waitForFunction(() => !TERMINAL_ZUSTAND.kette && !MELDUNGEN.laeuft());
    assert.equal(await p.evaluate(() => TERMINAL_ZUSTAND.status), 130); assert.ok(!/source updated[^\n]*$/.test(await out.textContent()), 'keine Ausgabe nach ^C');
    await p.evaluate(() => MELDUNGEN.freigabeSetzen(false)); assert.deepEqual(await lauf('ls /feeds'), ['', 0]);

    /* ---- F ---- */
    const texte = new Set([...fs.readFileSync(path.join(ROOT, 'terminal_feeds.py'), 'utf8').matchAll(/FeedError\("([^"]+)"/g), ...fs.readFileSync(path.join(ROOT, 'terminal_feeds.py'), 'utf8').matchAll(/FeedError\("[^"]+" if [^)]*? else "([^"]+)"/g), ...fs.readFileSync(path.join(ROOT, 'meldungen-modul.js'), 'utf8').matchAll(/ fehler\('([^']+)'\)/g)].map(m => m[1]));
    texte.add('Warnliste unvollständig'); texte.delete('Speicher blockiert'); texte.delete('Speichern abgebrochen'); assert.ok(texte.size >= 15); const bekannt = await p.evaluate(() => Object.keys(FEEDS._FEHLER)); for (const t of texte) assert.ok(bekannt.includes(t), 'ohne englischen Text: ' + t);
    assert.deepEqual(fehler, []); console.log('Meldungen M4: Freigabe, feeds, Lesen ohne Abruf, Schreibschutz, Tab, ^C und Fehlertexte bestätigt');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
