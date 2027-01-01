'use strict';
/* Meldungen M1, Regressionen aus dem Review zu #162 (docs/meldungen.md). Alle Antworten sind erfunden.
   A: Widerruf an jedem Übergang (Netz, Pause, Datenbank, Details), rasches Aus und Ein, Abwahl, Sperre. B: zwei Fenster und Leeren.
   C: unvollständige Warnlisten beenden nichts. D: Aufbewahrung ohne erfolgreichen Abruf. E: Fassung, Abstand und Budget der Details.
   F: Weiterleitung und Textumwandlung ohne Nebenabruf. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { APP } = require('./_pfad');
let uhrzeit = null;   /* Uhr der Seite; die Brücke nennt immer einen Abrufzeitpunkt */
const PW = 'pw-test-123', T = Date.now(), STD = 3600000, TAG = 24 * STD;
const rss = items => '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>K</title><link>https://k.example/</link>' + items.join('') + '</channel></rss>';
const item = (id, t, mehr = '') => `<item><guid isPermaLink="false">${id}</guid><title>Titel ${id}</title><link>https://a.example/${id}</link><pubDate>${new Date(t).toUTCString()}</pubDate>${mehr}</item>`;
const w = (id, mehr = {}) => ({ id, version: 1, startDate: new Date(T - STD).toISOString(), severity: 'Severe', type: 'Alert', i18nTitle: { de: 'Warnung ' + id }, ...mehr });
const quadrat = x => JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[x, 50], [x + 1, 50], [x + 1, 51], [x, 50]]] } }] });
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
        if (d.detail === 'text') return r.fulfill({ status: 200, headers: cors, json: { ok: true, text: JSON.stringify({ info: [{ language: 'de', description: 'Text ' + d.entry }] }), fetched: new Date(uhrzeit || Date.now()).toISOString(), same: false } }).catch(() => {});   /* Zählung und Antworten unten betreffen die Flächen */
        anfragen.push(d); const a = await antwort(d);
        return r.fulfill({ status: 200, headers: cors, json: typeof a === 'string' ? { ok: true, text: a, fetched: new Date(uhrzeit || Date.now()).toISOString(), same: false } : a }).catch(() => {});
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
    const liste = f => p.evaluate(f => MELDUNGEN.liste(f), { max: 9999, ...f }), uhr = t => (uhrzeit = t, p).evaluate(t => MELDUNGEN._uhr(t ? () => t : null), t), stand = async id => (await p.evaluate(() => MELDUNGEN.stand())).find(s => s.id === id);
    const db = () => p.evaluate(async () => (await indexedDB.databases()).some(d => d.name === 'fieldterminal.meldungen'));

    /* ---- A ---- */
    await nur('DLF'); await p.evaluate(() => MELDUNGEN.freigabeSetzen(true));
    /* Entzug, bevor der Lauf die Datenbank öffnet */
    await p.evaluate(() => { const l = MELDUNGEN.aktualisieren(); MELDUNGEN.freigabeSetzen(false); return l; }); assert.equal(await db(), false, 'keine Datenbank nach Entzug'); assert.equal(anfragen.length, 0);
    const AUS = { 'Abwahl und Wiederwahl': ["MELDUNGEN.waehlen('NINA-DWD',false);MELDUNGEN.waehlen('NINA-DWD',true)", ''], Leeren: ['void MELDUNGEN.leeren()', ''],
      Entzug: ['MELDUNGEN.freigabeSetzen(false)', 'MELDUNGEN.freigabeSetzen(true)'], 'Aus und Ein': ['MELDUNGEN.freigabeSetzen(false);MELDUNGEN.freigabeSetzen(true)', ''], Abwahl: ["MELDUNGEN.waehlen('NINA-DWD',false)", "MELDUNGEN.waehlen('NINA-DWD',true)"],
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
    /* Abwahl und Wiederwahl während der Anfrage: alte Antwort wird weder abgewartet noch gespeichert, andere Quellen desselben Laufs laufen weiter */
    { await nur('NINA-DWD', 'DLF'); await p.evaluate(() => MELDUNGEN.leeren()); let los; antwort = d => d.detail ? quadrat(8) : d.id === 'DLF' ? rss([item('weiter', T)]) : new Promise(ok => { los = ok; }); const l = lauf(); await p.waitForFunction(() => MELDUNGEN.laeuft()); await p.waitForTimeout(150); const t0 = Date.now();
      await p.evaluate(() => { MELDUNGEN.waehlen('NINA-DWD', false); MELDUNGEN.waehlen('NINA-DWD', true); }); const r = await l; assert.ok(Date.now() - t0 < 1500); assert.deepEqual(r.ergebnisse.map(x => x.quelle), ['DLF']); los(JSON.stringify([w('alt')])); await p.waitForTimeout(150); assert.deepEqual((await liste()).map(m => m.id), ['weiter']);
      antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('frisch')]); await lauf({ quellen: ['NINA-DWD'] }); assert.deepEqual((await liste({ thema: 'warnung' })).map(m => m.id), ['frisch']); }
    /* ausdrücklich genannte Quelle während eines fremden Laufs: eigenes Ergebnis, kein fremdes */
    { let los; antwort = d => d.detail ? quadrat(8) : d.id === 'DLF' ? new Promise(ok => { los = ok; }) : JSON.stringify([w('zwei')]); const l = lauf({ quellen: ['DLF'] }); await p.waitForFunction(() => MELDUNGEN.laeuft()); await p.waitForTimeout(100); const g = lauf({ quellen: ['NINA-DWD'] }); await p.waitForTimeout(100); los(rss([item('x', T)]));
      assert.deepEqual((await l).ergebnisse.map(x => x.quelle), ['DLF']); assert.deepEqual((await g).ergebnisse.map(x => x.quelle), ['NINA-DWD']); }
    /* Lesen für die Anzeige: nach Widerruf, Abwahl und Leeren nichts Altes, auch nicht aus einem begonnenen Lesen */
    for (const [weg, rest] of [["MELDUNGEN.freigabeSetzen(false)", 0], ["MELDUNGEN.waehlen('NINA-DWD', false)", 1], ["MELDUNGEN.leeren()", 0]]) {
      await p.evaluate(() => MELDUNGEN.freigabeSetzen(true)); await p.evaluate(() => MELDUNGEN.leeren()); await p.evaluate(() => MELDUNGEN.freigabeSetzen(true)); await nur('NINA-DWD', 'DLF'); antwort = d => d.detail ? quadrat(8) : d.id === 'DLF' ? rss([item('x', T)]) : JSON.stringify([w('zwei')]); await lauf(); assert.equal((await liste({ gewaehlt: true })).length, 2);
      assert.equal(await p.evaluate(async weg => { const l = MELDUNGEN.liste({ gewaehlt: true }), v = MELDUNGEN.stempel(); const r = eval(weg); const n = (await l).length; await r; if (MELDUNGEN.stempel() === v) return 'Stempel gleich'; return weg.includes('leeren') ? (await MELDUNGEN.liste({ gewaehlt: true })).length : n; }, weg), rest, weg);
    }
    /* Leeren wartet auf ein anderes Fenster: bis zum Vollzug liest keine Anzeige den alten Bestand; ein unterbrochenes Leeren wird nachgeholt */
    { await p.evaluate(() => MELDUNGEN.freigabeSetzen(true)); await nur('DLF'); antwort = () => rss([item('x', T)]); await lauf(); assert.equal((await liste({ gewaehlt: true })).length, 1);
      const sperre = SPERRE => navigator.locks.request(SPERRE, () => new Promise(ok => { window.__frei = ok; })); const p2 = await oeffnen('#db=45678.' + 'x'.repeat(43)); await p2.evaluate('(() => { void (' + sperre + ")('shadow-terminal.fieldterminal.meldungen.freigabe'); })()"); await p2.waitForFunction(() => !!window.__frei);
      await p.evaluate(() => { window.__l = MELDUNGEN.leeren(); }); await p.waitForTimeout(200); assert.equal((await liste()).length, 1, 'noch nicht gelöscht'); assert.deepEqual(await p.evaluate(async () => [(await MELDUNGEN.liste({ gewaehlt: true })).length, await MELDUNGEN.hole('DLF|x')]), [0, undefined]); assert.equal(await p2.evaluate(async () => (await MELDUNGEN.liste({ gewaehlt: true })).length), 0, 'auch im anderen Fenster');
      await p2.evaluate(() => window.__frei()); await p.evaluate(() => window.__l); assert.equal((await liste()).length, 0); await lauf(); assert.equal((await liste({ gewaehlt: true })).length, 1, 'danach wieder lesbar'); await p2.close();
      await p.evaluate(() => { const k = 'fieldterminal.meldungen.freigabe', e = JSON.parse(localStorage.getItem(k)); e.leert = 'abgebrochen'; localStorage.setItem(k, JSON.stringify(e)); }); assert.equal((await liste({ gewaehlt: true })).length, 0); await p.evaluate(() => MELDUNGEN.aufraeumen()); assert.equal((await liste()).length, 0, 'nachgeholt'); await lauf(); assert.equal((await liste({ gewaehlt: true })).length, 1); }
    /* Leeren widerruft auch, bevor die Datenbank besteht */
    { const q = await cx.newPage(); await q.close(); await p.evaluate(() => MELDUNGEN.freigabeSetzen(true)); const v = await p.evaluate(() => MELDUNGEN.rechte()); await p.evaluate(() => { const o = indexedDB.databases; indexedDB.databases = async () => []; return MELDUNGEN.leeren().finally(() => { indexedDB.databases = o; }); }); assert.notEqual(await p.evaluate(() => MELDUNGEN.rechte()), v); }
    /* ausdrücklich genannte Quelle überstimmt die Abwahl nicht */
    await nur('NINA-DWD'); anfragen.length = 0; assert.deepEqual((await lauf({ quellen: ['DLF'] })).ergebnisse, []); assert.equal(anfragen.length, 0);

    /* ---- B ---- */
    { const p2 = await oeffnen(B); let los; antwort = d => d.detail ? quadrat(8) : new Promise(ok => { los = ok; }); const l = lauf(); await p.waitForFunction(() => MELDUNGEN.laeuft()); await p.waitForTimeout(150);
      await p2.evaluate(() => MELDUNGEN.leeren()); assert.deepEqual((await l).ergebnisse, [], 'Leeren im anderen Fenster beendet den Lauf'); los(JSON.stringify([w('spaet')])); await p.waitForTimeout(200); assert.equal((await liste()).length, 0);
      antwort = d => d.detail ? quadrat(8) : new Promise(ok => { los = ok; }); const l2 = lauf(); await p.waitForTimeout(200); await p2.evaluate(() => { MELDUNGEN.freigabeSetzen(false); MELDUNGEN.freigabeSetzen(true); }); assert.deepEqual((await l2).ergebnisse, [], 'Aus und Ein im anderen Fenster'); await p2.close(); }

    /* ---- C ---- */
    const vor = async () => { await p.evaluate(() => MELDUNGEN.leeren()); await uhr(T); antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('a'), w('b')]); await lauf(); assert.equal((await liste({ aktiv: true })).length, 2); await uhr(T + 6 * 60000); };
    const FEHL = { Fehlerobjekt: [[{ error: 'temporary' }], /unbekannt/], 'ohne Pflichtfelder': [[{ id: 'a', type: 'Alert' }], /unbekannt/], Objekt: [{ error: 'x' }, /unbekannt/], 'eine unlesbar': [[w('a'), { id: 'b', type: 'Alert' }], /unvollständig/], 'fremde Art': [[w('a'), w('c', { type: 'Neuartig' })], /unvollständig/],
      'Titel falscher Art': [[w('a'), w('b', { i18nTitle: { de: { unexpected: true } } })], /unvollständig/], 'Titel als Liste': [[w('a'), w('b', { i18nTitle: { de: ['x'] } })], /unvollständig/], 'Art als Objekt': [[w('a'), w('b', { type: { a: 1 } })], /unvollständig/], 'Fassung als Objekt': [[w('a'), w('b', { version: {} })], /unvollständig/], 'Ablauf unlesbar': [[w('a'), w('b', { expiresDate: 'bald' })], /unvollständig/],
      Widerspruch: [[w('a'), w('a', { severity: 'Minor', i18nTitle: { de: 'Anders' } })], /unvollständig/], 'Warnung und Aufhebung': [[w('a'), w('a', { type: 'Cancel' })], /unvollständig/], 'Aufhebung und Warnung': [[w('b', { type: 'Cancel' }), w('b'), w('a')], /unvollständig/], 'zwei Aufhebungen': [[w('a'), w('b', { type: 'Cancel' }), w('b', { type: 'Cancel', version: 9 })], /unvollständig/],
      'ohne Beginn': [[w('a'), w('c', { startDate: 'bald' })], /unvollständig/], 'über der Grenze': [Array.from({ length: 2001 }, (_, i) => w('x' + i)), /unvollständig/] };
    for (const [name, [inhalt, re]] of Object.entries(FEHL)) {
      await vor(); antwort = d => d.detail ? quadrat(8) : JSON.stringify(inhalt); const r = await lauf(); assert.match(r.ergebnisse[0].fehler, re, name);
      const l = await liste({ aktiv: true }); assert.ok(l.some(m => m.id === 'a') && l.some(m => m.id === 'b'), name + ': nichts beendet'); const s = await stand('NINA-DWD'); assert.match(s.fehler, re, name); assert.equal(s.erfolg, T, name + ': letzte Bestätigung bleibt');
    }
    await vor(); antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('neu'), { kaputt: 1 }]); await lauf(); assert.ok((await liste({ aktiv: true })).some(m => m.id === 'neu'), 'neue Warnung trotz Lücke');
    /* Review 01.01.2027, P1: Ein unbrauchbarer Eintrag derselben Kennung macht die Aufhebung daneben mehrdeutig; ein fremder nicht */
    const kaputt = (id, mehr = {}) => w(id, { i18nTitle: { de: { unerwartet: true } }, ...mehr }), auf = id => w(id, { type: 'Cancel' });
    for (const [name, l, aktiv] of [['kaputte Warnung vor Aufhebung', [kaputt('a'), auf('a')], ['a', 'b']], ['Aufhebung vor kaputter Warnung', [auf('a'), kaputt('a')], ['a', 'b']], ['mehrere', [auf('a'), kaputt('a'), auf('a'), kaputt('a', { type: 7 })], ['a', 'b']], ['Kennung mit Rand', [auf('a'), kaputt(' a ')], ['a', 'b']],
      ['fremder kaputter Eintrag', [auf('a'), kaputt('b')], ['b']], ['ohne Kennung', [auf('a'), { error: 1 }], ['b']]]) {
      await vor(); const erfolg = (await stand('NINA-DWD')).erfolg; antwort = d => d.detail ? quadrat(8) : JSON.stringify(l); const r = await lauf(); assert.match(r.ergebnisse[0].fehler, /unvollständig/, name); assert.deepEqual((await liste({ aktiv: true })).map(m => m.id).sort(), aktiv, name);
      assert.equal((await stand('NINA-DWD')).erfolg, erfolg, name + ': keine Bestätigung'); assert.equal((await liste()).find(m => m.id === 'a').beendet === null, aktiv.includes('a'), name);
    }
    /* Wiederholung desselben Eintrags ist kein Widerspruch; im Widerspruch gilt die höhere Stufe; eindeutige Aufhebung gilt auch in lückenhafter Liste */
    await vor(); antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('a'), w('a')]); assert.equal((await lauf()).ergebnisse[0].fehler, undefined); assert.deepEqual((await liste({ aktiv: true })).map(m => m.id), ['a']);
    await vor(); antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('a', { severity: 'Minor' }), w('a', { severity: 'Extreme' })]); await lauf(); assert.equal((await liste({ aktiv: true })).find(m => m.id === 'a').schwere, 'extrem');
    await vor(); antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('b', { type: 'Cancel' }), { kaputt: 1 }]); await lauf(); assert.deepEqual((await liste({ aktiv: true })).map(m => m.id), ['a']);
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

    /* langer Ausfall vollständiger Bestätigung, aber die Warnung selbst steht weiter in der lückenhaften Liste: bleibt, als nicht bestätigt */
    await vor(); await uhr(T + 13 * TAG); antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('a'), { kaputt: 1 }]); await lauf(); await uhr(T + 15 * TAG); await lauf(); await p.evaluate(() => MELDUNGEN.aufraeumen()); { const l = await liste(); assert.deepEqual(l.map(m => m.id), ['a']); assert.equal(l[0].abruf, T, 'Abrufzeit der Fassung bleibt'); assert.equal((await stand('NINA-DWD')).erfolg, T); }

    /* ---- E ---- */
    await p.evaluate(() => MELDUNGEN.leeren()); await uhr(T); antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('a')]); await lauf(); assert.equal((await liste())[0].geo.coordinates[0][0][0][0], 8);
    await uhr(T + 6 * 60000); antwort = d => d.detail ? '{"error":"temporary"}' : JSON.stringify([w('a', { version: 2 })]); await lauf({ erzwingen: false }); assert.equal((await liste())[0].geo, null, 'alte Fläche nicht als neue');
    for (const t of ['{"features":[{"error":"unavailable"}]}', '{"features":[{"type":"Feature"}]}', '{"features":[{"type":"Anders","geometry":null}]}', '{"features":[null]}']) assert.equal(await p.evaluate(t => { try { return MELDUNGEN.flaeche(t); } catch (e) { return 'fehler'; } }, t), 'fehler', t);
    assert.equal(await p.evaluate(() => MELDUNGEN.flaeche('{"features":[{"type":"Feature","geometry":null}]}')), null);
    for (const t of ['{"info":[{}]}', '{"info":[]}', '{"info":[{"headline":"x","description":{"a":1}}]}', '{"info":[{"headline":"x","area":{}}]}', '{"info":[{"headline":"x","area":[{"areaDesc":["a"]}]}]}', '{"info":[{"headline":"x"},{"error":1}]}', 'null']) assert.equal(await p.evaluate(t => { try { return JSON.stringify(MELDUNGEN.warntext(t)); } catch (e) { return 'fehler'; } }, t), 'fehler', t);
    assert.deepEqual(await p.evaluate(() => { const x = MELDUNGEN.warntext('{"info":[{"language":"en","headline":"e","description":"Storm"},{"language":"de","event":"STURM","area":[{"areaDesc":"A"},{"areaDesc":"B"}]}]}'); return [x.gebiet, x.text]; }), ['A, B', '']);
    const details = () => anfragen.filter(a => a.detail).length; anfragen.length = 0; await uhr(T + 10 * 60000); await p.evaluate(() => 0); await uhr(T + 12 * 60000); await lauf({ erzwingen: false }); assert.equal(details(), 1, 'nach 5 Minuten erneut'); await uhr(T + 18 * 60000); await lauf({ erzwingen: false }); assert.equal(details(), 1, 'Abstand wächst');
    antwort = d => d.detail ? quadrat(9) : JSON.stringify([w('a', { version: 2 })]); await uhr(T + 30 * 60000); await lauf({ erzwingen: false }); assert.equal((await liste())[0].geo.coordinates[0][0][0][0], 9);
    antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('o', { version: undefined })]); await lauf(); assert.ok((await liste({ aktiv: true }))[0].geo, 'Warnung ohne Fassungsnummer');
    await nur('NINA-DWD', 'NINA-LHP'); await p.evaluate(() => MELDUNGEN.leeren()); anfragen.length = 0; antwort = d => d.detail ? quadrat(8) : JSON.stringify(Array.from({ length: 50 }, (_, i) => w(d.id + i))); await lauf(); assert.equal(details(), 60, 'Budget je Lauf über alle Quellen'); await lauf(); assert.equal(details(), 100);
    await uhr(null); await nur('DLF'); { const f = new Date(Date.now() - 40000).toISOString(); antwort = () => ({ ok: true, text: rss([item('z', T)]), fetched: f, same: true }); await lauf(); assert.equal((await stand('DLF')).erfolg, Date.parse(f), 'Zeitpunkt der Bestätigung, nicht des Lesens'); }
    { await nur('DLF'); const vorher = (await stand('DLF')).erfolg; for (const f of [undefined, null, Date.now(), {}, '', new Date(Date.now() + 3600000).toISOString(), 'gestern', new Date(Date.now() - 3600000).toISOString()]) { antwort = () => ({ ok: true, text: rss([item('z', T)]), fetched: f, same: false }); assert.equal((await lauf()).ergebnisse[0].fehler, 'Zeitangabe ungültig', f); assert.equal((await stand('DLF')).erfolg, vorher); } }
    /* Flächenantwort, die älter ist als die Warnliste, gehört womöglich zur vorigen Fassung */
    { await nur('NINA-DWD'); await p.evaluate(() => MELDUNGEN.leeren()); const alt = new Date(Date.now() - 30000).toISOString(); antwort = d => d.detail ? { ok: true, text: quadrat(8), fetched: alt, same: true } : { ok: true, text: JSON.stringify([w('a', { version: 2 })]), fetched: new Date().toISOString(), same: false }; await lauf(); let m = (await liste())[0]; assert.equal(m.geo, null); assert.notEqual(m.geoVersion, m.version); antwort = d => d.detail ? quadrat(8) : JSON.stringify([w('a', { version: 2 })]); await lauf(); m = (await liste())[0]; assert.ok(m.geo); await nur('DLF'); }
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
