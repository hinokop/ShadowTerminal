'use strict';
/* Meldungen M1, Regressionen aus dem Review zu #162 (docs/meldungen.md). Alle Antworten sind erfunden.
   A: Widerruf an jedem Übergang (Netz, Pause, Datenbank, Details), rasches Aus und Ein, Abwahl, Sperre. B: zwei Fenster und Leeren.
   C: unvollständige Warnlisten beenden nichts. D: Aufbewahrung ohne erfolgreichen Abruf. E: Fassung, Abstand und Budget der Details.
   F: Weiterleitung und Textumwandlung ohne Nebenabruf. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { APP } = require('./_pfad');
const PW = 'pw-test-123', T = Date.now(), STD = 3600000, TAG = 24 * STD;
const rss = items => '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>K</title><link>https://k.example/</link>' + items.join('') + '</channel></rss>';
const item = (id, t, mehr = '') => `<item><guid isPermaLink="false">${id}</guid><title>Titel ${id}</title><link>https://a.example/${id}</link><pubDate>${new Date(t).toUTCString()}</pubDate>${mehr}</item>`;
const w = (id, mehr = {}) => ({ id, version: 1, startDate: new Date(T - STD).toISOString(), severity: 'Severe', type: 'Alert', i18nTitle: { de: 'Warnung ' + id }, ...mehr });
const quadrat = x => JSON.stringify({ features: [{ geometry: { type: 'Polygon', coordinates: [[[x, 50], [x + 1, 50], [x + 1, 51], [x, 50]]] } }] });
(async () => {
  const b = await chromium.launch();
  try {
    const cx = await b.newContext({ reducedMotion: 'reduce' }), anfragen = [], fremd = [];
    let antwort = () => ({ error: 'Server meldet 503' }), direkt = null;
    const cors = { 'Access-Control-Allow-Origin': 'null', 'Access-Control-Allow-Headers': 'Content-Type, X-Shadow-Token' };
    await cx.route(/^https?:/, async r => {
      const q = r.request(), u = q.url();
      if (/^http:\/\/127\.0\.0\.1:\d+\/db$/.test(u)) {
        if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
        const d = q.postDataJSON();
        if (d.op !== 'feed') return d.name === 'anwesend' ? undefined : r.fulfill({ status: 200, headers: cors, json: { ok: true, entries: [], next: null } });
        if (d.detail === 'text') return r.fulfill({ status: 200, headers: cors, json: { ok: true, text: JSON.stringify({ info: [{ language: 'de', description: 'Text ' + d.entry }] }), fetched: null, same: false } }).catch(() => {});   /* Zählung und Antworten unten betreffen die Flächen */
        anfragen.push(d); const a = await antwort(d);
        return r.fulfill({ status: 200, headers: cors, json: typeof a === 'string' ? { ok: true, text: a, fetched: null, same: false } : a }).catch(() => {});
      }
      fremd.push(u); return direkt ? direkt(r, u) : r.abort();
    });
    const oeffnen = async fragment => {
      const p = await cx.newPage(); p.setDefaultTimeout(20000); p.fehler = []; p.on('pageerror', e => p.fehler.push(e.message)); await p.goto(APP + fragment);
      await p.fill('#gate-pw', PW); if (await p.isVisible('#gate-pw2')) await p.fill('#gate-pw2', PW); await p.click('#gate-go');
      await p.waitForFunction(() => typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !!STATE && !document.body.classList.contains('locked') && typeof MELDUNGEN !== 'undefined'); await p.evaluate(() => MELDUNGEN._takt && MELDUNGEN._takt(false)); return p;
    };
    const B = '#db=45678.' + 'x'.repeat(43), p = await oeffnen(B);
    const nur = (...ids) => p.evaluate(ids => { for (const q of MELDUNGEN.QUELLEN) MELDUNGEN.waehlen(q.id, ids.includes(q.id)); }, ids), lauf = o => p.evaluate(o => MELDUNGEN.aktualisieren(o), { erzwingen: true, ...o });
    const liste = f => p.evaluate(f => MELDUNGEN.liste(f), { max: 9999, ...f }), uhr = t => p.evaluate(t => MELDUNGEN._uhr(t ? () => t : null), t), stand = async id => (await p.evaluate(() => MELDUNGEN.stand())).find(s => s.id === id);
    const db = () => p.evaluate(async () => (await indexedDB.databases()).some(d => d.name === 'fieldterminal.meldungen'));

    /* ---- A ---- */
    await nur('DLF'); await p.evaluate(() => MELDUNGEN.freigabeSetzen(true));
    /* Entzug, bevor der Lauf die Datenbank öffnet */
    await p.evaluate(() => { const l = MELDUNGEN.aktualisieren(); MELDUNGEN.freigabeSetzen(false); return l; }); assert.equal(await db(), false, 'keine Datenbank nach Entzug'); assert.equal(anfragen.length, 0);
    const AUS = { Entzug: ['MELDUNGEN.freigabeSetzen(false)', 'MELDUNGEN.freigabeSetzen(true)'], 'Aus und Ein': ['MELDUNGEN.freigabeSetzen(false);MELDUNGEN.freigabeSetzen(true)', ''], Abwahl: ["MELDUNGEN.waehlen('NINA-DWD',false)", "MELDUNGEN.waehlen('NINA-DWD',true)"],
      Sperre: ["document.body.classList.add('locked')", "document.body.classList.remove('locked')"], 'Sperren und Entsperren': ["document.body.classList.add('locked');Promise.resolve().then(()=>document.body.classList.remove('locked'))", ''] };
    await nur('NINA-DWD'); await p.evaluate(() => MELDUNGEN.freigabeSetzen(true)); antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('a'), w('b')]);
    await p.evaluate(() => {   /* gezielte Übergänge: nach dem Netz (1. Pause), vor dem Abschluss der Datenbank, nach dem ersten Detail */
      const roh = window.setTimeout, put = IDBObjectStore.prototype.put; window.__stelle = null;
      const los = s => { if (window.__stelle && window.__stelle[0] === s) { const f = window.__stelle[1]; window.__stelle = null; (0, eval)(f); } };
      window.setTimeout = function (f, ms, ...r) { if (ms === 0 && MELDUNGEN.laeuft()) los('pause'); return roh.call(window, f, ms, ...r); };
      IDBObjectStore.prototype.put = function (x) { if (this.name === 'meldungen' && !x.geo) los('put'); return put.call(this, x); };
    });
    for (const [name, [weg, zurueck]] of Object.entries(AUS)) for (const stelle of ['pause', 'put']) {
      await p.evaluate(() => MELDUNGEN.leeren()); anfragen.length = 0; const r = await p.evaluate(([s, f]) => { window.__stelle = [s, f]; return MELDUNGEN.aktualisieren({ erzwingen: true }); }, [stelle, weg]);
      assert.equal(await p.evaluate(() => window.__stelle), null, name + ' ' + stelle + ' erreicht'); assert.deepEqual(r.ergebnisse, [], name + ' ' + stelle); assert.equal(anfragen.length, 1, name + ' ' + stelle + ': kein Detailabruf');
      if (zurueck) await p.evaluate(zurueck); assert.equal((await liste()).length, 0, name + ' ' + stelle + ': nichts gespeichert'); assert.equal(await stand('NINA-DWD'), undefined);
    }
    /* während des Netzabrufs: Der Lauf endet sofort, ohne auf die Brücke zu warten; danach ist ein neuer Lauf möglich */
    { let los; antwort = () => new Promise(ok => { los = ok; }); const l = lauf(); await p.waitForFunction(() => MELDUNGEN.laeuft()); await p.waitForTimeout(150); const t0 = Date.now(); await p.evaluate(() => { MELDUNGEN.freigabeSetzen(false); MELDUNGEN.freigabeSetzen(true); }); assert.deepEqual((await l).ergebnisse, []); assert.ok(Date.now() - t0 < 1500);
      const alt = los; antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('neu')]); const r = await lauf(); alt(JSON.stringify([w('verspaetet')])); await p.waitForTimeout(200); assert.equal(r.ergebnisse[0].neu, 1); assert.deepEqual((await liste()).map(m => m.id), ['neu']); }
    /* ausdrücklich genannte Quelle überstimmt die Abwahl nicht */
    await nur('NINA-DWD'); anfragen.length = 0; assert.deepEqual((await lauf({ quellen: ['DLF'] })).ergebnisse, []); assert.equal(anfragen.length, 0);

    /* ---- B ---- */
    { const p2 = await oeffnen(B); let los; antwort = d => d.detail ? quadrat(8) : new Promise(ok => { los = ok; }); const l = lauf(); await p.waitForFunction(() => MELDUNGEN.laeuft()); await p.waitForTimeout(150);
      await p2.evaluate(() => MELDUNGEN.leeren()); assert.deepEqual((await l).ergebnisse, [], 'Leeren im anderen Fenster beendet den Lauf'); los(JSON.stringify([w('spaet')])); await p.waitForTimeout(200); assert.equal((await liste()).length, 0);
      antwort = d => d.detail ? quadrat(8) : new Promise(ok => { los = ok; }); const l2 = lauf(); await p.waitForTimeout(200); await p2.evaluate(() => { MELDUNGEN.freigabeSetzen(false); MELDUNGEN.freigabeSetzen(true); }); assert.deepEqual((await l2).ergebnisse, [], 'Aus und Ein im anderen Fenster'); await p2.close(); }

    /* ---- C ---- */
    const vor = async () => { await p.evaluate(() => MELDUNGEN.leeren()); await uhr(T); antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('a'), w('b')]); await lauf(); assert.equal((await liste({ aktiv: true })).length, 2); await uhr(T + 6 * 60000); };
    const FEHL = { Fehlerobjekt: [[{ error: 'temporary' }], /unbekannt/], 'ohne Pflichtfelder': [[{ id: 'a', type: 'Alert' }], /unbekannt/], Objekt: [{ error: 'x' }, /unbekannt/], 'eine unlesbar': [[w('a'), { id: 'b', type: 'Alert' }], /unvollständig/], 'fremde Art': [[w('a'), w('c', { type: 'Neuartig' })], /unvollständig/],
      'ohne Beginn': [[w('a'), w('c', { startDate: 'bald' })], /unvollständig/], 'über der Grenze': [Array.from({ length: 2001 }, (_, i) => w('x' + i)), /unvollständig/] };
    for (const [name, [inhalt, re]] of Object.entries(FEHL)) {
      await vor(); antwort = d => d.detail ? quadrat(8) : JSON.stringify(inhalt); const r = await lauf(); assert.match(r.ergebnisse[0].fehler, re, name);
      const l = await liste({ aktiv: true }); assert.ok(l.some(m => m.id === 'a') && l.some(m => m.id === 'b'), name + ': nichts beendet'); const s = await stand('NINA-DWD'); assert.match(s.fehler, re, name); assert.equal(s.erfolg, T, name + ': letzte Bestätigung bleibt');
    }
    await vor(); antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('neu'), { kaputt: 1 }]); await lauf(); assert.ok((await liste({ aktiv: true })).some(m => m.id === 'neu'), 'neue Warnung trotz Lücke');
    await vor(); antwort = () => '[]'; assert.equal((await lauf()).ergebnisse[0].fehler, undefined); assert.equal((await liste({ aktiv: true })).length, 0, 'gültige leere Liste beendet'); assert.equal((await liste())[0].beendet, T + 6 * 60000);
    await vor(); antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('a'), w('b', { type: 'Cancel', i18nTitle: undefined })]); await lauf(); assert.deepEqual((await liste({ aktiv: true })).map(m => m.id), ['a'], 'ausdrücklich aufgehoben');
    await p.evaluate(() => MELDUNGEN.leeren()); await uhr(T); antwort = d => d.detail ? quadrat(8) : JSON.stringify(Array.from({ length: 201 }, (_, i) => w('v' + i))); await lauf(); assert.equal((await liste({ aktiv: true })).length, 201); assert.equal((await stand('NINA-DWD')).fehler, null, '201 Warnungen sind vollständig');
    /* geltende Warnungen verdrängt die Gesamtgrenze nicht */
    await nur('NINA-DWD', 'DLF'); await p.evaluate(() => { MELDUNGEN.GRENZE.gesamt = 210; }); { const alt = antwort; antwort = d => d.id === 'DLF' ? rss(Array.from({ length: 50 }, (_, i) => item('r' + i, T - i * 1000))) : alt(d); } await lauf(); { const l = await liste(); assert.equal(l.length, 210); assert.equal(l.filter(m => m.thema === 'warnung').length, 201); } await p.evaluate(() => { MELDUNGEN.GRENZE.gesamt = 8000; });

    /* ---- D ---- */
    for (const [name, danach] of [['Ausfall', () => { antwort = () => ({ error: 'Keine Verbindung' }); return lauf(); }], ['Abwahl', () => nur()], ['Entzug', () => p.evaluate(() => MELDUNGEN.freigabeSetzen(false))]]) {
      await p.evaluate(() => MELDUNGEN.freigabeSetzen(true)); await nur('POLIZEI-BERLIN', 'DLF'); await p.evaluate(() => MELDUNGEN.leeren()); await uhr(T); antwort = () => rss([item('f', T - STD)]); await lauf(); assert.equal((await liste()).length, 2);
      await uhr(T + 7.5 * TAG); await danach(); assert.deepEqual((await liste()).map(m => m.quelle), ['DLF'], name + ': nach sieben Tagen nicht mehr lesbar');
      const roh = () => p.evaluate(() => new Promise(ok => { const r = indexedDB.open('fieldterminal.meldungen'); r.onsuccess = () => { const q = r.result.transaction('meldungen').objectStore('meldungen').getAll(); q.onsuccess = () => { r.result.close(); ok(q.result.map(m => m.quelle)); }; }; }));
      await p.evaluate(() => MELDUNGEN.aufraeumen()); assert.deepEqual(await roh(), ['DLF'], name + ': physisch entfernt'); await uhr(T + 15 * TAG); await p.evaluate(() => MELDUNGEN.aufraeumen()); assert.deepEqual(await roh(), []);
    }
    await p.evaluate(() => MELDUNGEN.freigabeSetzen(true)); await nur('NINA-DWD'); await vor(); await uhr(T + 15 * TAG); await p.evaluate(() => MELDUNGEN.aufraeumen()); assert.equal((await liste()).length, 0, 'seit Fristablauf nicht mehr bestätigte Warnung');

    /* ---- E ---- */
    await p.evaluate(() => MELDUNGEN.leeren()); await uhr(T); antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('a')]); await lauf(); assert.equal((await liste())[0].geo.coordinates[0][0][0][0], 8);
    await uhr(T + 6 * 60000); antwort = d => d.detail ? '{"error":"temporary"}' : JSON.stringify([w('a', { version: 2 })]); await lauf({ erzwingen: false }); assert.equal((await liste())[0].geo, null, 'alte Fläche nicht als neue');
    const details = () => anfragen.filter(a => a.detail).length; anfragen.length = 0; await uhr(T + 10 * 60000); await p.evaluate(() => 0); await uhr(T + 12 * 60000); await lauf({ erzwingen: false }); assert.equal(details(), 1, 'nach 5 Minuten erneut'); await uhr(T + 18 * 60000); await lauf({ erzwingen: false }); assert.equal(details(), 1, 'Abstand wächst');
    antwort = d => d.detail ? quadrat(9) : JSON.stringify([w('a', { version: 2 })]); await uhr(T + 30 * 60000); await lauf({ erzwingen: false }); assert.equal((await liste())[0].geo.coordinates[0][0][0][0], 9);
    antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('o', { version: undefined })]); await lauf(); assert.ok((await liste({ aktiv: true }))[0].geo, 'Warnung ohne Fassungsnummer');
    await nur('NINA-DWD', 'NINA-LHP'); await p.evaluate(() => MELDUNGEN.leeren()); anfragen.length = 0; antwort = d => d.detail ? quadrat(8) : JSON.stringify(Array.from({ length: 50 }, (_, i) => w(d.id + i))); await lauf(); assert.equal(details(), 60, 'Budget je Lauf über alle Quellen'); await lauf(); assert.equal(details(), 100);
    await uhr(null); await nur('DLF'); { const f = new Date(Date.now() - 40000).toISOString(); antwort = () => ({ ok: true, text: rss([item('z', T)]), fetched: f, same: true }); await lauf(); assert.equal((await stand('DLF')).erfolg, Date.parse(f), 'Zeitpunkt der Bestätigung, nicht des Lesens'); }
    assert.equal(await p.evaluate(() => MELDUNGEN.lesen(MELDUNGEN.quelle('GDACS'), '<rss><channel><item xmlns:g="http://www.gdacs.org"><guid>1</guid><title>x</title><g:alertlevel>constructor</g:alertlevel></item></channel></rss>').eintraege[0].schwere), null);

    /* ---- F ---- */
    const nah = '&lt;p&gt;Text&lt;/p&gt;&lt;img src="https://spion.example/1" srcset="https://spion.example/2 2x"&gt;&lt;iframe src="https://spion.example/3"&gt;&lt;/iframe&gt;&lt;link rel="stylesheet" href="https://spion.example/4"&gt;&lt;video poster="https://spion.example/5" src="https://spion.example/6"&gt;&lt;/video&gt;&lt;object data="https://spion.example/7"&gt;&lt;/object&gt;&lt;style&gt;@import "https://spion.example/8"&lt;/style&gt;&lt;svg&gt;&lt;image href="https://spion.example/9"/&gt;&lt;/svg&gt;&lt;picture&gt;&lt;source srcset="https://spion.example/10"&gt;&lt;/picture&gt;&lt;meta http-equiv="refresh" content="0;url=https://spion.example/11"&gt;&lt;base href="https://spion.example/12"&gt;&lt;embed src="https://spion.example/13"&gt;&lt;input type="image" src="https://spion.example/14"&gt;';
    fremd.length = 0; antwort = () => rss([item('n1', T, '<description>' + nah + '</description>'), item('n2', T, '<description><![CDATA[' + nah.replace(/&lt;/g, '<').replace(/&gt;/g, '>') + ']]></description>')]); await lauf(); await p.waitForTimeout(600);
    assert.ok((await liste()).some(m => m.anriss.startsWith('Text'))); assert.deepEqual(fremd.filter(u => u.includes('spion')), [], 'Textumwandlung löst keinen Abruf aus');
    const p3 = await oeffnen(''); await p3.evaluate(() => { MELDUNGEN.freigabeSetzen(true); for (const q of MELDUNGEN.QUELLEN) MELDUNGEN.waehlen(q.id, q.id === 'RBB'); }); fremd.length = 0;
    direkt = (r, u) => u.includes('fremdziel') ? r.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, body: rss([item('u', T)]) }) : u.includes('rbb24') ? r.fulfill({ status: 302, headers: { 'Access-Control-Allow-Origin': '*', Location: 'https://fremdziel.example/x' } }) : r.abort();
    /* Playwright zeigt das Ziel einer Weiterleitung nicht als eigene Anfrage; maßgeblich ist deshalb zusätzlich die Vorgabe an fetch */
    await p3.evaluate(() => { const f = window.fetch; window.__arten = []; window.fetch = function (u, o) { if (String(u).startsWith('https://www.rbb24')) window.__arten.push(o && o.redirect); return f.apply(this, arguments); }; });
    assert.equal((await p3.evaluate(() => MELDUNGEN.aktualisieren({ erzwingen: true }))).ergebnisse[0].fehler, 'Keine Verbindung'); assert.deepEqual(await p3.evaluate(() => window.__arten), ['error']); assert.ok(!fremd.some(u => u.includes('fremdziel')), 'keiner Weiterleitung gefolgt');
    assert.deepEqual(p.fehler.concat(p3.fehler), []);
    console.log('Meldungen M1, Review: Widerruf, zwei Fenster, Warnlisten, Aufbewahrung, Details, Weiterleitung und Textumwandlung bestätigt');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
