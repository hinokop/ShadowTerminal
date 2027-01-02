'use strict';
/* Medien zu Meldungen M6 (docs/meldungen.md). Alle Antworten sind erfunden oder lokale Testclips; kein Anbieter wird abgerufen.
   A: Quellenliste und media-src, B: Erkennung im Feed, C: kein Abruf vor dem Klick, D: Wiedergabe und Umzug, E: Ende der Wiedergabe,
   F: Fehler und fremde Server, I: Review 02.01.2027 (Medientyp, Widerruf, Klick, Bestand), G: Terminal und Speicher, H: YouTube im offiziellen Player (Brücke und Playerseite nachgebildet). */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const { APP } = require('./_pfad');
const PW = 'pw-test-123', T = Date.now(), W = path.join(__dirname, '..');
const A = 'https://swr-pd.ard-mcdn.de/', B = 'https://pdodswr-a.akamaihd.net/';
const clip = Buffer.from(/TEST_CLIP='data:video\/webm;base64,([^']+)'/.exec(fs.readFileSync(path.join(W, 'video-v0.js'), 'utf8'))[1], 'base64');
const ton = (() => { const n = 8000 * 90, b = Buffer.alloc(44 + n, 128); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40); return b; })();
const anlage = (url, typ, b) => `<enclosure url="${url}" type="${typ}"${b === undefined ? '' : ` length="${b}"`}/>`;
const item = (id, titel, min, mehr = '', link = 'https://a.example/' + id) => `<item><guid isPermaLink="false">${id}</guid><title>${titel}</title><link>${link}</link><pubDate>${new Date(T - min * 60000).toUTCString()}</pubDate>${mehr}</item>`;
const rss = items => '<?xml version="1.0"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>K</title>' + items.join('') + '</channel></rss>';
const YT = 'Ab1_-xYz09Q', KANAL = 'UCNye-wNBqNL5ZzHSJj3l8Bg', yt = (id, kanal, titel, min) => `<entry><id>yt:video:${id}</id><yt:videoId>${id}</yt:videoId><yt:channelId>${kanal}</yt:channelId><title>${titel}</title><link rel="alternate" href="https://www.youtube.com/watch?v=abc"/><published>${new Date(T - min * 60000).toISOString()}</published><media:group><media:content url="https://www.youtube.com/v/abc" type="application/x-shockwave-flash"/></media:group></entry>`;
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required', '--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND'] });
  try {
    const swr = tonTitel => [
      item('v1', 'Videobeitrag', 1, anlage(A + 'v1.webm', 'video/webm', 52000000) + anlage(A + 'v1.jpg', 'image/jpeg', 5)),
      item('t1', tonTitel, 2, anlage(A + 't1.mp3', 'audio/mpeg', 240000)), item('t2', 'Zweiter Ton', 3, anlage(B + 't2.mp3', 'audio/mpeg', 'viel')),
      item('o1', 'Ohne Medium', 4, anlage(A + 'o1.jpg', 'image/jpeg', 5)), item('f1', 'Fremder Server', 5, anlage('https://fremd.example/f1.mp4', 'video/mp4', 9)),
      item('k1', 'Kleinste Datei', 6, `<media:group><media:content url="${A}gross.mp4" type="video/mp4" fileSize="9000"/><media:content url="${A}klein.mp4" type="video/mp4; codecs=x" fileSize="1000"/></media:group>`),
      item('c1', 'Geerbter Typ', 20, anlage(A + 'c1.mp4', 'constructor', 5) + anlage(A + 'c2.mp4', '__proto__', 5) + anlage(A + 'c3.mp4', 'toString', 5)), item('c2', 'Geerbt und echt', 21, anlage(A + 'c4.mp4', 'constructor', 5) + anlage(A + 'c5.mp3', 'audio/mpeg', 7)),
      item('w2', 'Weiterleitung im Verbund', 22, anlage(A + 'verbund.mp3', 'audio/mpeg', 10)),
      item('w1', 'Weiterleitung', 7, anlage(A + 'weiter.webm', 'video/webm', 10)), item('d1', 'Defekt', 8, anlage(A + 'defekt.webm', 'video/webm', 10)), item('e1', 'Fehlt', 9, anlage(A + 'fehlt.webm', 'video/webm', 10))];
    const feeds = { 'SWR-LU': rss(swr('Tonbeitrag')),
      DLF: rss([item('x1', 'Anbieter ohne Medienserver', 10, anlage(A + 'v1.webm', 'video/webm', 1))]),
      BBC: rss([item('b1', 'Videoseite', 11, '', 'https://www.bbc.co.uk/news/videos/abc'), item('b2', 'Textseite', 12, '', 'https://www.bbc.co.uk/news/articles/video-x'), item('b3', 'Fremde Videoseite', 13, '', 'https://a.example/video/x')]) };
    feeds['ALJAZEERA-VIDEO'] = '<?xml version="1.0"?><feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom"><title>Videos</title>' + yt(YT, KANAL, 'Kanalvideo', 1) + yt('kurz', KANAL, 'Falsche Kennung', 2) + yt('Ab1_-xYz09R', 'UCfremd', 'Fremder Kanal', 3) + '</feed>';
    const rahmen = [], player = [];
    let playerUrl = 'http://127.0.0.1:45999/player/' + 'p'.repeat(32) + '/' + YT;
    const cors = { 'Access-Control-Allow-Origin': 'null', 'Access-Control-Allow-Headers': 'Content-Type, X-Shadow-Token' }, medien = [], fremd = [];
    const cx = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1366, height: 768 } });
    await cx.route(/^https?:/, async r => {
      const q = r.request(), u = q.url();
      if (u.startsWith(A) || u.startsWith(B)) {
        medien.push({ url: u, referer: q.headers().referer || null });
        if (/verbund/.test(u)) return r.fulfill({ status: 302, headers: { Location: 'https://podcast-mp3.dradio.de/ziel.mp3' } }).catch(() => {});
        if (/\.mp3/.test(u)) return r.fulfill({ status: 200, contentType: 'audio/wav', body: ton }).catch(() => {});
        if (/weiter/.test(u)) return r.fulfill({ status: 302, headers: { Location: 'https://fremd.example/ziel.webm' } }).catch(() => {});
        if (/defekt/.test(u)) return r.fulfill({ status: 200, contentType: 'video/webm', body: Buffer.from('kein Film') }).catch(() => {});
        return r.fulfill(/v1/.test(u) ? { status: 200, contentType: 'video/webm', body: clip } : { status: 404, body: '' }).catch(() => {});
      }
      if (/^http:\/\/127\.0\.0\.1:45999\//.test(u)) { rahmen.push(u); return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Player</title><script>window.n=0;setInterval(()=>n++,20)</script>' }); }
      if (!/^http:\/\/127\.0\.0\.1:\d+\/db$/.test(u)) { fremd.push(u); return r.abort(); }
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      const d = q.postDataJSON();
      if (d.op === 'video-player') { player.push(d); return r.fulfill({ status: 200, headers: cors, json: playerUrl ? { ok: true, url: playerUrl } : { error: 'Permission denied' } }); }
      if (d.op !== 'feed') return d.name === 'anwesend' ? undefined : r.fulfill({ status: 200, headers: cors, json: { ok: true, entries: [], next: null } });
      return r.fulfill({ status: 200, headers: cors, json: feeds[d.id] ? { ok: true, text: feeds[d.id], fetched: new Date().toISOString() } : { error: 'Server meldet 503' } }).catch(() => {});
    });
    const p = await cx.newPage(); p.setDefaultTimeout(20000); const fehler = []; p.on('pageerror', e => fehler.push(e.message));
    await p.goto(APP + '#db=45678.' + 'x'.repeat(43)); await p.fill('#gate-pw', PW); await p.fill('#gate-pw2', PW); await p.click('#gate-go');
    await p.waitForFunction(() => typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !!STATE && !document.body.classList.contains('locked') && typeof MLD_MEDIEN === 'object'); await p.evaluate(() => MELDUNGEN._takt(false));
    const abrufen = q => p.evaluate(async q => { await MELDUNGEN.aktualisieren({ erzwingen: true, quellen: q }); }, q);

    /* ---- A ---- */
    { const html = fs.readFileSync(path.join(W, 'index.html'), 'utf8'), csp = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)[1].split(' ');
      const nutzt = (await p.evaluate(() => MELDUNGEN.QUELLEN.flatMap(q => q.medien || []))).map(x => 'https://' + x), oberflaeche = fs.readFileSync(path.join(W, 'karte-v2-oberflaeche.js'), 'utf8');
      /* jede Mediendatei und jeder Herkunftsvertrag, die der Videobereich der Karte nennt, nicht nur bekannte Namen */
      const dateien = [...oberflaeche.matchAll(/mediaUrl: *'([^']+)'/g)].map(x => new URL(x[1]).origin), karte = dateien.concat([...oberflaeche.matchAll(/origins:([^,]*\?[^}]*?),permitted/g)].flatMap(x => [...x[1].matchAll(/'(https:[^']+)'/g)].map(y => y[1])));
      assert.ok(dateien.length >= 3 && karte.length > dateien.length, 'Katalog der Karte gefunden');
      assert.deepEqual([...new Set(dateien)].filter(x => !csp.includes(x)), []);
      assert.deepEqual([...new Set(csp)].sort(), [...new Set(['media-src', 'data:', 'blob:', ...nutzt, ...karte])].sort(), 'media-src nennt genau die Medienserver'); }

    /* ---- B ---- */
    await p.evaluate(() => { MELDUNGEN.freigabeSetzen(true); }); await abrufen(['SWR-LU', 'DLF', 'BBC']);
    const erkannt = await p.evaluate(async () => Object.fromEntries((await MELDUNGEN.liste({})).map(m => [m.id, m.medium])));
    assert.deepEqual(erkannt, { v1: { art: 'video', url: A + 'v1.webm', mime: 'video/webm', bytes: 52000000 }, t1: { art: 'audio', url: A + 't1.mp3', mime: 'audio/mpeg', bytes: 240000 }, t2: { art: 'audio', url: B + 't2.mp3', mime: 'audio/mpeg', bytes: null }, o1: null, f1: { art: 'video', host: 'fremd.example' },
      k1: { art: 'video', url: A + 'klein.mp4', mime: 'video/mp4', bytes: 1000 }, w1: { art: 'video', url: A + 'weiter.webm', mime: 'video/webm', bytes: 10 }, d1: { art: 'video', url: A + 'defekt.webm', mime: 'video/webm', bytes: 10 }, e1: { art: 'video', url: A + 'fehlt.webm', mime: 'video/webm', bytes: 10 }, c1: null, c2: { art: 'audio', url: A + 'c5.mp3', mime: 'audio/mpeg', bytes: 7 }, w2: { art: 'audio', url: A + 'verbund.mp3', mime: 'audio/mpeg', bytes: 10 }, x1: { art: 'video', host: 'swr-pd.ard-mcdn.de' }, b1: { art: 'video' }, b2: null, b3: null });
    /* aus dem Bestand erneut geprüft: fremde oder veränderte Adressen werden nie abspielbar */
    assert.deepEqual(await p.evaluate(a => [a + 'x.mp4', /* wird zu https */ 'http://swr-pd.ard-mcdn.de/x.mp4', 'https://swr-pd.ard-mcdn.de:8443/x.mp4', 'https://swr-pd.ard-mcdn.de.fremd.example/x.mp4', 'https://u:p@swr-pd.ard-mcdn.de/x.mp4', 'javascript:1', 'data:video/mp4,x', 7].map(url => { const x = MELDUNGEN.medium({ quelle: 'SWR-LU', medium: { art: 'video', mime: 'video/mp4', url } }); return !!x && !x.hinweis && x.url.startsWith(a); }), A), [true, true, false, false, false, false, false, false]);
    assert.deepEqual(await p.evaluate(() => [MELDUNGEN.medium({ quelle: 'SWR-LU' }), MELDUNGEN.medium({ quelle: 'SWR-LU', medium: { art: 'bild' } }), MELDUNGEN.medium(null)]), [null, null, null], 'ältere Datensätze ohne Angabe');

    /* ---- C ---- */
    const titel = () => p.locator('#mld-liste .mld-titel').allTextContents(), waehle = t => p.click(`#mld-liste button:has-text("${t}")`), lauf = () => p.evaluate(() => { const l = MLD_MEDIEN._lauf(); return l ? l.m.id : null; });
    const ablage = async () => { await p.click('#nav-akten'); await p.click('#ak-reiter-meldungen'); await p.waitForSelector('#mld-liste button:has-text("Zweiter Ton")'); };
    await ablage(); assert.equal((await titel()).length, 16); assert.match(await p.locator('#mld-liste li').nth(0).innerText(), /Video/); assert.match(await p.locator('#mld-liste li', { hasText: 'Fremder Server' }).innerText(), /Video beim Anbieter/i);
    await p.selectOption('#mld-medien', 'ja'); await p.waitForFunction(() => document.querySelectorAll('#mld-liste .mld-titel').length === 12); assert.ok(!(await titel()).includes('Ohne Medium'));
    await waehle('Fremder Server'); assert.equal(await p.locator('#mld-abspielen').count(), 0); assert.match(await p.locator('#mld-medium').innerText(), /Video beim Anbieter.*nicht abspielbar \(Server fremd\.example ist nicht zugelassen\)/);
    await waehle('Videobeitrag'); assert.equal(await p.locator('#mld-abspielen').innerText(), 'Video abspielen (52 MB)'); assert.match(await p.locator('#mld-medium').innerText(), /unmittelbar von swr-pd\.ard-mcdn\.de/);
    await waehle('Zweiter Ton'); assert.equal(await p.locator('#mld-abspielen').innerText(), 'Ton abspielen'); await waehle('Tonbeitrag'); assert.equal(await p.locator('#mld-abspielen').innerText(), 'Ton abspielen (0,2 MB)');
    await p.waitForTimeout(300); assert.deepEqual(medien, [], 'Lesen, Filtern und Auswählen laden nichts vom Medienserver'); assert.equal(await p.locator('#mld-detail video, #mld-detail audio').count(), 0);

    /* ---- D ---- */
    const stand = t => p.waitForFunction(t => { const o = document.getElementById('mld-medium-stand'); return o && o.textContent.includes(t); }, t);
    await waehle('Videobeitrag'); await p.click('#mld-abspielen'); await p.waitForFunction(() => { const v = document.querySelector('#mld-detail video'); return v && v.videoWidth > 0 && v.currentTime > 0; }); await stand('beendet');
    assert.deepEqual([...new Set(medien.map(x => x.url + ' ' + x.referer))], [A + 'v1.webm null'], 'eine Adresse, ohne Herkunftsangabe'); await p.click('#mld-medium-zu'); assert.equal(await lauf(), null); assert.equal(await p.evaluate(() => document.activeElement.id), 'mld-abspielen');
    const spielen = async t => { await waehle(t); await p.click('#mld-abspielen'); await stand('läuft'); await p.evaluate(() => { window.__el = document.querySelector('#mld-detail audio'); window.__el.addEventListener('pause', () => { window.__pause = (window.__pause || 0) + 1; }); window.__pause = 0; }); };
    const weiter = async text => { const t = await p.evaluate(() => window.__el.currentTime); await p.waitForFunction(t => window.__el.currentTime > t + .2, t); assert.deepEqual(await p.evaluate(() => [document.querySelectorAll('audio,video').length, document.querySelector('#mld-detail audio') === window.__el, window.__el.paused, window.__pause]), [1, true, false, 0], text); };
    await spielen('Tonbeitrag'); await p.screenshot({ path: '/tmp/med2.png' }); assert.equal(await p.evaluate(() => { renderModule(); return window.__el.isConnected; }), true, 'Umzug im selben Schritt'); await weiter('Neuzeichnen des Moduls'); await abrufen(['SWR-LU']); await weiter('Nachladen ohne Änderung');
    await p.fill('#mld-text', 'Videobeitrag'); await p.waitForFunction(() => document.querySelectorAll('#mld-liste .mld-titel').length === 1); await weiter('Filter blendet die Meldung aus'); await p.fill('#mld-text', ''); await p.waitForFunction(() => document.querySelectorAll('#mld-liste .mld-titel').length === 12);
    await p.evaluate(() => { MLD_UI.liste = null; renderModule(); }); await weiter('Liste wird neu geladen');

    /* ---- E ---- */
    const aus = async text => { await p.waitForFunction(() => !MLD_MEDIEN._lauf()); assert.deepEqual(await p.evaluate(() => [window.__el.paused, window.__el.hasAttribute('src'), window.__el.isConnected, document.querySelectorAll('audio,video').length]), [true, false, false, 0], text); };
    await waehle('Zweiter Ton'); await aus('andere Meldung');
    await spielen('Tonbeitrag'); await p.click('#nav-karte'); await aus('Modulwechsel'); await ablage(); await p.waitForSelector('#mld-abspielen');   /* das Detail folgt der Liste einen Schritt später */
    assert.deepEqual([await p.locator('#mld-detail audio').count(), await lauf()], [0, null], 'keine selbsttätige Fortsetzung');
    await spielen('Tonbeitrag'); assert.equal(await p.evaluate(() => { MELDUNGEN.waehlen('SWR-LU', false); return window.__el.paused && !MLD_MEDIEN._lauf(); }), true, 'sofort'); await aus('Quelle abgewählt'); await p.evaluate(() => MELDUNGEN.waehlen('SWR-LU', true)); await abrufen(['SWR-LU']); await p.evaluate(() => mldLaden());
    await spielen('Tonbeitrag'); assert.equal(await p.evaluate(() => { MELDUNGEN.freigabeSetzen(false); return window.__el.paused && !MLD_MEDIEN._lauf(); }), true, 'sofort'); await aus('Freigabe entzogen'); await p.evaluate(() => MELDUNGEN.freigabeSetzen(true)); await abrufen(['SWR-LU', 'DLF', 'BBC']); await ablage();
    await spielen('Tonbeitrag'); feeds['SWR-LU'] = rss(swr('Neuer Ton')); await abrufen(['SWR-LU']); await p.waitForSelector('#mld-detail h3:has-text("Neuer Ton")'); await aus('neue Fassung');
    await spielen('Neuer Ton'); await p.evaluate(() => MELDUNGEN.leeren()); await aus('Bestand geleert'); await abrufen(['SWR-LU', 'DLF', 'BBC']); await ablage();
    await spielen('Neuer Ton'); await p.evaluate(() => { document.body.classList.add('locked'); }); await aus('Sperre'); await p.evaluate(() => { document.body.classList.remove('locked'); }); assert.equal(await lauf(), null);
    /* Klick auf eine inzwischen ersetzte Fassung spielt nichts ab */
    { const vorher = medien.length; await waehle('Neuer Ton'); await p.evaluate(() => { window.__l = mldLaden; mldLaden = async () => {}; }); feeds['SWR-LU'] = rss(swr('Dritter Ton')); await abrufen(['SWR-LU']); await p.click('#mld-abspielen'); await p.waitForTimeout(400); assert.equal(await lauf(), null); assert.equal(medien.length, vorher); await p.evaluate(async () => { mldLaden = window.__l; await mldLaden(); }); }

    /* ---- F ---- */
    await waehle('Defekt'); await p.click('#mld-abspielen'); await stand('Nicht abspielbar'); assert.equal(await p.locator('#mld-erneut').isVisible(), true); const n = medien.length; await p.click('#mld-erneut'); for (let i = 0; i < 100 && medien.length === n; i++) await p.waitForTimeout(50); assert.ok(medien.length > n); await stand('Nicht abspielbar');
    await waehle('Fehlt'); await p.click('#mld-abspielen'); await stand('Nicht abspielbar'); assert.equal(await p.locator('#mld-original').count(), 1);
    await p.evaluate(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.effectiveDirective)); });
    await waehle('Weiterleitung'); await p.click('#mld-abspielen'); await stand('Nicht abspielbar'); assert.deepEqual([...new Set(await p.evaluate(() => window.__csp))], ['media-src'], 'Weiterleitung auf fremden Server'); await p.screenshot({ path: '/tmp/med1.png' });
    /* Ein nicht genannter Server wird vom Browser selbst abgewiesen, auch wenn die Adresse an der Prüfung vorbeikäme */
    { const v = await p.evaluate(() => new Promise(ok => { const el = document.createElement('video'); document.addEventListener('securitypolicyviolation', e => ok(e.effectiveDirective), { once: true }); el.src = 'https://fremd.example/x.mp4'; el.load(); setTimeout(() => ok('offen'), 3000); })); assert.equal(v, 'media-src'); assert.ok(!fremd.some(u => /fremd\.example/.test(u))); }

    /* ---- G ---- */
    await p.click('#nav-karte'); const vor = medien.length;
    const text = await p.evaluate(async () => { const l = await MELDUNGEN.liste({}); return { profil: JSON.stringify(PROFIL) + JSON.stringify(STATE), lokal: JSON.stringify(Object.assign({}, localStorage)), n: l.length }; });
    assert.equal(text.n, 16); assert.ok(!/ard-mcdn|akamaihd/.test(text.profil + text.lokal), 'keine Medienadresse in Profil, Zustand oder localStorage');
    await p.evaluate(() => dispatch({ type: 'NAVIGATION', modul: 'profil' })); await p.click('#profil-terminal-oeffnen'); const inp = p.locator('#profil-terminal-eingabe'), out = p.locator('#profil-terminal-ausgabe');
    await inp.fill('grep -rh Media /feeds | sort | uniq -c'); await inp.press('Enter'); await p.waitForFunction(() => !TERMINAL_ZUSTAND.kette && !TERMINAL_ZUSTAND.dateiLaeuft); const aus2 = await out.textContent();
    for (const z of [/4 Media: {5}audio\n/, /5 Media: {5}video\n/, /3 Media: {5}video \(provider page\)/]) assert.match(aus2, z); assert.ok(!/ard-mcdn|akamaihd/.test(aus2));
    assert.equal(medien.length, vor, 'Terminal und Karte laden keine Medien'); assert.deepEqual(fehler, []);

    /* ---- I ---- */
    await p.click('#profil-terminal-minimieren'); await ablage(); await p.evaluate(() => mldLaden()); const netz = () => medien.length, KEY = 'fieldterminal.meldungen.freigabe';
    assert.deepEqual(await p.evaluate(() => { const m = { k: 'a', abruf: 1, titel: 't', medium: { art: 'video', url: 'https://x/1.mp4' } }, f = x => MELDUNGEN.fassung(Object.assign({}, m, x)); return [f({}) === f({}), f({}) === f({ medium: { art: 'video', url: 'https://x/2.mp4' } }), f({}) === f({ medium: null })]; }), [true, false, false], 'die Mediendatei gehört zur Fassung');
    /* Abwahl und sofortige Wiederwahl in einem anderen Fenster: Dieses hier sieht erst das Ergebnis */
    await spielen('Dritter Ton'); await p.evaluate(k => { const e = JSON.parse(localStorage.getItem(k)); e.qnr['SWR-LU'] = 'fremd'; localStorage.setItem(k, JSON.stringify(e)); window.dispatchEvent(new StorageEvent('storage', { key: k })); }, KEY); await aus('Abwahl und Wiederwahl im anderen Fenster');
    /* Ein Klick, der noch auf den Bestand wartet: A, B, A; Sperre und Entsperren; Abwahl und Wiederwahl. Nichts davon startet */
    const warten = async (titelWahl, dazwischen, was) => { const n0 = netz(); await waehle(titelWahl); await p.evaluate(() => { const a = MELDUNGEN.aufnahme; window.__los = null; MELDUNGEN.aufnahme = async k => { await new Promise(ok => { window.__los = ok; }); MELDUNGEN.aufnahme = a; return a(k); }; }); await p.click('#mld-abspielen'); await p.waitForFunction(() => !!window.__los); await dazwischen(); await p.evaluate(() => window.__los()); await p.waitForTimeout(300); assert.deepEqual([await lauf(), netz() - n0, await p.locator('audio,video').count()], [null, 0, 0], was); };
    await warten('Dritter Ton', async () => { await waehle('Zweiter Ton'); await waehle('Dritter Ton'); }, 'A, B, A');
    await warten('Dritter Ton', () => p.evaluate(() => { document.body.classList.add('locked'); return new Promise(ok => setTimeout(() => { document.body.classList.remove('locked'); ok(); }, 50)); }), 'Sperre und Entsperren');
    await warten('Dritter Ton', () => p.evaluate(() => { MELDUNGEN.waehlen('SWR-LU', false); MELDUNGEN.waehlen('SWR-LU', true); }), 'Abwahl und Wiederwahl'); await p.evaluate(() => mldLaden());
    /* Erneut versuchen: ohne Beleg im Bestand keine Anforderung */
    const bestand = (k, wert) => p.evaluate(([k, wert]) => new Promise(ok => { const o = indexedDB.open('fieldterminal.meldungen'); o.onsuccess = () => { const t = o.result.transaction('meldungen', 'readwrite'), s = t.objectStore('meldungen'); if (wert) { const r = s.get(k); r.onsuccess = () => s.put(Object.assign(r.result, wert)); } else s.delete(k); t.oncomplete = () => { o.result.close(); ok(); }; }; }), [k, wert]);
    const gescheitert = async () => { await waehle('Fehlt'); await p.click('#mld-abspielen'); await stand('Nicht abspielbar'); return netz(); };
    { const n0 = await gescheitert(); await bestand('SWR-LU|e1', null); await p.click('#mld-erneut'); await p.waitForFunction(() => !MLD_MEDIEN._lauf()); assert.equal(netz(), n0, 'entfernte Meldung'); assert.match(await p.locator('#sys-msg').textContent(), /nicht mehr im Bestand\. Die Wiedergabe wurde beendet/); await abrufen(['SWR-LU']); await p.evaluate(() => mldLaden()); }
    { const n0 = await gescheitert(); await bestand('SWR-LU|e1', { medium: { art: 'video', url: A + 'neu.webm', mime: 'video/webm', bytes: 10 } }); await p.click('#mld-erneut'); await p.waitForFunction(() => !MLD_MEDIEN._lauf()); assert.equal(netz(), n0, 'andere Datei, sonst gleich'); assert.match(await p.locator('#sys-msg').textContent(), /inzwischen geändert/); await abrufen(['SWR-LU']); await p.evaluate(() => mldLaden()); }
    /* Laufende Wiedergabe: Bestand dauerhaft nicht lesbar, oder Meldung ohne Ereignis entfallen; beides auch im verdeckten Fenster, spätestens nach einer Minute */
    const verdeckt = an => p.evaluate(an => { if (an) Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); else delete document.visibilityState; }, an), spaeter = an => p.evaluate(an => { if (an) { const n = window.__jetzt = Date.now; Date.now = () => n() + 61000; } else Date.now = window.__jetzt; }, an);
    await spielen('Dritter Ton'); await p.waitForTimeout(1500); assert.equal(await lauf(), 't1', 'ungestört weiter'); await p.evaluate(() => { window.__tx = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function () { throw new DOMException('kaputt', 'InvalidStateError'); }; }); await verdeckt(true); await spaeter(true); await aus('Bestand nicht lesbar'); assert.match(await p.locator('#sys-msg').textContent(), /nicht lesbar\. Die Wiedergabe wurde beendet/); await p.evaluate(() => { IDBDatabase.prototype.transaction = window.__tx; }); await spaeter(false); await verdeckt(false); await p.evaluate(() => mldLaden());
    await spielen('Dritter Ton'); await bestand('SWR-LU|t1', null); await verdeckt(true); await spaeter(true); await aus('Meldung im verdeckten Fenster entfallen'); await spaeter(false); await verdeckt(false); await abrufen(['SWR-LU']); await p.evaluate(() => mldLaden());
    /* Grenze der media-src-Vorgabe, bewusst angenommen: Sie vereint alle genannten Server; eine Weiterleitung auf den Server eines anderen Anbieters der Liste lässt sie zu (hier ohne Netz, deshalb ein Ladefehler) */
    await p.evaluate(() => { window.__csp = []; }); await waehle('Weiterleitung im Verbund'); await p.click('#mld-abspielen'); await p.waitForFunction(() => document.getElementById('mld-erneut')?.hidden === false); assert.deepEqual(await p.evaluate(() => window.__csp), []); await p.click('#mld-medium-zu');

    /* ---- H ---- */
    await abrufen(['ALJAZEERA-VIDEO']); await ablage(); const ytK = await p.evaluate(async () => Object.fromEntries((await MELDUNGEN.liste({ quelle: 'ALJAZEERA-VIDEO' })).map(m => [m.titel, m.medium])));
    assert.deepEqual(ytK, { Kanalvideo: { art: 'video', yt: YT }, 'Falsche Kennung': null, 'Fremder Kanal': null });
    assert.deepEqual(await p.evaluate(v => [['ALJAZEERA-VIDEO', v], ['ALJAZEERA-VIDEO', v + 'x'], ['ALJAZEERA-VIDEO', '"><script>1'], ['SWR-LU', v]].map(([quelle, yt]) => MELDUNGEN.medium({ quelle, medium: { art: 'video', yt } })), YT), [{ art: 'video', yt: YT }, null, null, null]);
    await waehle('Kanalvideo'); assert.match(await p.locator('#mld-medium').innerText(), /^Video abspielen\s+Öffnet den offiziellen YouTube-Player\. Google erhält/); await p.waitForTimeout(200); assert.deepEqual([player, rahmen], [[], []], 'nichts vor dem Klick');
    const frame = () => p.frames().find(f => f.url() === playerUrl), zahl = () => frame().evaluate(() => window.n);
    await p.click('#mld-abspielen'); await p.waitForSelector('#mld-detail iframe'); await p.waitForFunction(() => document.querySelector('#mld-detail iframe').src); await p.waitForTimeout(600);
    assert.deepEqual([player, rahmen], [[{ op: 'video-player', video: YT }], [playerUrl]], 'nur die Kennung geht an die Brücke'); assert.match(await p.locator('#mld-detail iframe').getAttribute('sandbox'), /^allow-scripts allow-same-origin/);
    { const n0 = await zahl(); await p.evaluate(() => renderModule()); await p.waitForTimeout(200); assert.ok(await zahl() > n0, 'Neuzeichnen lädt den Player nicht neu'); await p.selectOption('#mld-thema', 'nachrichten'); await p.waitForTimeout(300); assert.ok(await zahl() > n0, 'Filter ebenso'); await p.selectOption('#mld-thema', ''); await abrufen(['ALJAZEERA-VIDEO']); await p.waitForTimeout(300); assert.equal(rahmen.length, 1);
      assert.deepEqual(await p.evaluate(() => [document.querySelectorAll('iframe[title^="YouTube"]').length, document.querySelectorAll('.mld-park').length, !!document.querySelector('#mld-detail #mld-medium > iframe')]), [1, 0, true]); }
    const weg = async text => { await p.waitForFunction(() => !MLD_MEDIEN._lauf()); assert.equal(await p.locator('iframe[title^="YouTube"]').count(), 0, text); };
    await p.click('#mld-medium-zu'); await weg('Schließen'); const offen = async () => { await waehle('Kanalvideo'); await p.click('#mld-abspielen'); await p.waitForSelector('#mld-detail iframe'); };
    await offen(); await p.evaluate(() => MELDUNGEN.waehlen('ALJAZEERA-VIDEO', false)); await weg('abgewählt'); await p.evaluate(() => MELDUNGEN.waehlen('ALJAZEERA-VIDEO', true)); await abrufen(['ALJAZEERA-VIDEO']); await p.evaluate(() => mldLaden());
    await offen(); await p.click('#nav-karte'); await weg('Modulwechsel'); await ablage(); await offen(); await p.evaluate(() => document.body.classList.add('locked')); await weg('Sperre'); await p.evaluate(() => document.body.classList.remove('locked'));
    /* Die Antwort der Brücke kommt erst, nachdem eine andere Meldung gewählt war */
    { const vor = rahmen.length; await waehle('Kanalvideo'); await p.evaluate(() => { const b = window.terminalBrueckeSenden; window.__b = b; window.terminalBrueckeSenden = async d => { const a = await b(d); await new Promise(ok => { window.__los = ok; }); return a; }; window.__los = null; }); await p.click('#mld-abspielen'); await p.waitForFunction(() => !!window.__los); await waehle('Zweiter Ton'); await waehle('Kanalvideo'); await p.evaluate(() => { window.terminalBrueckeSenden = window.__b; window.__los(); }); await p.waitForTimeout(300); assert.deepEqual([rahmen.length, await lauf()], [vor, null], 'verspätete Playerseite'); }
    for (const falsch of [null, 'http://127.0.0.1:45678/player/' + 'p'.repeat(32) + '/' + YT, 'https://fremd.example/player/' + 'p'.repeat(32) + '/' + YT, 'http://127.0.0.1:45999/player/' + 'p'.repeat(32) + '/Ab1_-xYz09R']) { playerUrl = falsch; await p.click('#mld-abspielen'); await p.waitForFunction(() => !document.getElementById('mld-abspielen').disabled); assert.equal(await p.locator('#mld-detail iframe').count(), 0, 'unerwartete Antwort der Brücke: ' + falsch); }
    assert.deepEqual(fehler, []);
    console.log('meldungen-medien: ok');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
