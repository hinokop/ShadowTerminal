'use strict';
/* "Als Pin übernehmen" (docs/meldungen.md): A Blaulicht an der Ortsmitte, B Punkt der Quelle und Warnfläche, C Wiederholung, Sperre und
   Entfall, D Karte, E unabhängig vom Bestand und nach Neustart erhalten. Alle Antworten sind erfunden. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { APP_PRODUCTION } = require('./_pfad');
const PW = 'pw-test-123', T = Date.now(), STD = 3600000;
const item = (id, titel, marke) => `<item><guid isPermaLink="false">${id}</guid><title>${titel}</title><link>https://a.example/${id}</link><pubDate>${new Date(T - STD).toUTCString()}</pubDate><description>${marke}Erfundener Text.</description></item>`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    const cx = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1366, height: 900 } }), auftraege = [];
    const cors = { 'Access-Control-Allow-Origin': 'null', 'Access-Control-Allow-Headers': 'Content-Type, X-Shadow-Token' };
    const kopf = '<?xml version="1.0" encoding="UTF-8"?>', blau = kopf + '<rss version="2.0"><channel><title>K</title><link>https://k.example/</link>' + item('m1', 'Lage Mainz', 'Mainz (ots) - ') + item('m2', 'Lage Kreis', 'Kreis Ahrweiler (ots) - ') + item('m3', 'Lage Landau ' + 'sehr lang '.repeat(25), 'Landau (ots) - ') + '</channel></rss>';
    const beben = kopf + `<feed xmlns="http://www.w3.org/2005/Atom" xmlns:georss="http://www.georss.org/georss"><entry><id>u1</id><title>M 6.4 - Testgebiet</title><updated>${new Date(T - STD).toISOString()}</updated><link rel="alternate" href="https://earthquake.usgs.gov/e/u1"/><georss:point>36.5 140.25</georss:point></entry></feed>`;
    const warn = JSON.stringify([{ id: 'dwd.a', version: 1, startDate: new Date(T - STD).toISOString(), expiresDate: new Date(T + 5 * STD).toISOString(), severity: 'Severe', type: 'Alert', i18nTitle: { de: 'Warnung vor Sturm' } }]);
    /* U-Form: die Mitte des Rahmens liegt außerhalb der Fläche */
    const geo = JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[8, 49], [9, 49], [9, 50], [8.9, 50], [8.9, 49.1], [8.1, 49.1], [8.1, 50], [8, 50], [8, 49]]] } }] }), cap = JSON.stringify({ info: [{ language: 'de-DE', headline: 'x', description: 'Warntext der Quelle', area: [{ areaDesc: 'Gebiet A' }] }] });
    await cx.route(/^https?:/, async r => {
      const q = r.request();
      if (!/^http:\/\/127\.0\.0\.1:\d+\/db$/.test(q.url())) return r.abort();
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      const d = q.postDataJSON();
      if (d.op !== 'feed') return d.name === 'anwesend' ? undefined : r.fulfill({ status: 200, headers: cors, json: { ok: true, entries: [], next: null } });
      auftraege.push(d.id);
      return r.fulfill({ status: 200, headers: cors, json: (a => a ? { ok: true, text: a } : { error: 'Server meldet 503' })(d.detail === 'geo' ? geo : d.detail ? cap : { 'PP-RP': blau, USGS: beben, 'NINA-DWD': warn }[d.id]) }).catch(() => {});
    });
    const p = await cx.newPage(); p.setDefaultTimeout(30000); const fehler = []; p.on('pageerror', e => fehler.push(e.message));
    await p.goto(APP_PRODUCTION + '#db=45678.' + 'x'.repeat(43)); await p.fill('#gate-pw', PW); await p.fill('#gate-pw2', PW); await p.click('#gate-go');
    await p.waitForFunction(() => typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !!STATE && !document.body.classList.contains('locked') && typeof ORTE === 'object'); await p.evaluate(() => MELDUNGEN._takt(false));

    await p.evaluate(async () => { MELDUNGEN.freigabeSetzen(true); await MELDUNGEN.aktualisieren({ erzwingen: true }); }); const abrufe = auftraege.length;
    const pins = () => p.evaluate(() => PROFIL.pins.map(x => ({ id: x.id, name: x.name, ll: x.ll, notiz: x.notiz, dossier: x.dossier || null })));
    const ablage = async (thema, titel) => { await p.click('#nav-akten'); await p.click('#ak-reiter-meldungen'); await p.selectOption('#mld-thema', thema); await p.waitForSelector(`#mld-liste button:has-text("${titel}")`); await p.click(`#mld-liste button:has-text("${titel}")`); };
    const angelegt = async n => { await p.waitForFunction(n => PROFIL.pins.length === n && !MLD_UI.pin && STATE.ui.modul === 'karte' && KARTE_V2_DEV.adapter()?.ready() && VIEW.karte.auswahl === PROFIL.pins.at(-1).id, n); return (await pins()).at(-1); };

    /* ---- A ---- */
    await ablage('blaulicht', 'Lage Kreis'); assert.equal(await p.locator('#mld-pin').count(), 0, 'ohne Ort kein Pin'); assert.deepEqual(await pins(), []);
    await p.click('#mld-liste button:has-text("Lage Mainz")'); await p.click('#mld-pin'); { const x = await angelegt(1);
      assert.deepEqual([x.name, x.ll, x.dossier], ['Lage Mainz', [49.984, 8.279], null]); assert.match(x.notiz, /^Lage: Ortsmitte Mainz \(Rheinland-Pfalz\) laut Meldung, nicht der Einsatzort\nTitel: +Lage Mainz\nQuelle: .*\nVeröffentlicht: .*\nAbgerufen: .*\nAdresse: +https:\/\/a\.example\/m1\nKennung: +m1\nMeldung PP-RP\|m1$/);
      assert.ok(!x.notiz.includes('Erfundener Text'), 'kein Text der Quelle'); assert.match(await p.locator('#sys-msg').textContent(), /PIN-\d+ angelegt\. Der Pin bleibt im Profil/); assert.equal(await p.locator('#k-auswahl').isVisible(), true); }
    await ablage('blaulicht', 'Lage Landau'); await p.click('#mld-pin'); { const x = await angelegt(2); assert.equal(x.name.length, 60); assert.ok(x.notiz.length <= 1500 && x.notiz.endsWith('\nMeldung PP-RP|m3')); }

    /* ---- B ---- */
    await ablage('natur', 'Testgebiet'); await p.click('#mld-pin'); { const x = await angelegt(3); assert.deepEqual(x.ll, [36.5, 140.25]); assert.match(x.notiz, /^Lage: Koordinaten der Quelle\n/); }
    await ablage('warnung', 'Warnung vor Sturm'); await p.click('#mld-pin'); { const x = await angelegt(4); assert.match(x.notiz, /^Lage: ein Punkt im Warngebiet, nicht der Ort eines Ereignisses\n[\s\S]*Stufe: +hoch\nGebiet: +Gebiet A\n/); assert.ok(x.ll[1] >= 8 && x.ll[1] <= 8.1 || x.ll[1] >= 8.9 && x.ll[1] <= 9, 'innerhalb der U-Form: ' + x.ll); assert.ok(!x.notiz.includes('Warntext')); }
    assert.deepEqual(await p.evaluate(() => { const ring = (x, y, b) => [[x, y], [x + b, y], [x + b, y + b], [x, y + b], [x, y]], f = (c, t = 'Polygon') => MELDUNGEN_KARTE.innenpunkt({ type: t, coordinates: c }); return [f([ring(0, 0, 10)]), f([ring(0, 0, 10), ring(1, 1, 8)]), f([[ring(0, 0, 1)], [ring(20, 20, 4)]], 'MultiPolygon')]; }), [[5, 5], [5, .5], [22, 22]]);

    /* ---- C ---- */
    const leerNotiz = e => p.evaluate(async e => { for (const x of PROFIL.pins.filter(x => x.notiz.endsWith(e))) await dispatch({ type: 'PIN_GEAENDERT', id: x.id, notiz: '' }); }, e);
    await ablage('blaulicht', 'Lage Mainz'); await p.click('#mld-pin'); await p.waitForFunction(() => STATE.ui.modul === 'karte' && VIEW.karte.auswahl === PROFIL.pins[0].id); assert.equal((await pins()).length, 4, 'vorhandener Pin wird gezeigt'); assert.match(await p.locator('#sys-msg').textContent(), /besteht bereits PIN-/);
    /* Pin in gesperrtem Dossier: weder gezeigt noch genannt */
    await p.evaluate(async () => { await dispatch({ type: 'PIN_GEAENDERT', id: PROFIL.pins[0].id, dossier: 'P-0004' }); window.__g = dossierGesperrt; window.dossierGesperrt = x => (x && x.id === 'P-0004') || window.__g(x); }); const geheim = (await pins())[0].id;
    await ablage('blaulicht', 'Lage Mainz'); await p.click('#mld-pin'); await angelegt(5); assert.ok(!(await p.locator('#sys-msg').textContent()).includes(geheim)); await p.evaluate(() => { window.dossierGesperrt = window.__g; });
    await ablage('blaulicht', 'Lage Mainz'); await p.evaluate(() => { const h = MELDUNGEN.hole; MELDUNGEN.hole = async () => undefined; void mldAlsPin('PP-RP|m1').finally(() => { MELDUNGEN.hole = h; }); }); await p.waitForFunction(() => !MLD_UI.pin && /nicht mehr im Bestand/.test(document.querySelector('#sys-msg').textContent)); assert.equal((await pins()).length, 5);
    await leerNotiz('|m1'); await p.evaluate(() => { void mldAlsPin('PP-RP|m1'); void mldAlsPin('PP-RP|m1'); }); await angelegt(6); await p.waitForTimeout(300); assert.equal((await pins()).length, 6, 'Doppelklick legt einen Pin an');

    /* ---- D ---- */
    await leerNotiz('|m3'); await ablage('blaulicht', 'Lage Landau'); await p.click('#mld-karte'); await p.waitForFunction(() => STATE.ui.modul === 'karte' && KARTE_V2_DEV.adapter()?.ready() && !document.querySelector('#k-v2-meldung').hidden);
    await p.click('#k-v2-meldung .mld-als-pin'); await angelegt(7); assert.equal(await p.locator('#k-v2-meldung').isVisible(), false); assert.deepEqual(await p.evaluate(() => MELDUNGEN_KARTE.daten().features.filter(f => f.properties.k.startsWith('ort|')).length), 0, 'Punkt der Meldung weicht dem Pin');
    assert.equal(auftraege.length, abrufe, 'kein Abruf');

    /* ---- E ---- */
    const vorher = await pins(); await p.evaluate(() => MELDUNGEN.leeren()); assert.deepEqual(await pins(), vorher); await p.reload(); await p.fill('#gate-pw', PW); await p.click('#gate-go'); await p.waitForFunction(() => APP_BEREIT && !document.body.classList.contains('locked')); assert.deepEqual(await pins(), vorher, 'nach Neustart erhalten');
    assert.deepEqual(fehler, []); console.log('Als Pin übernehmen: Ortsmitte, Quelle, Warnfläche, Wiederholung, Sperre, Karte und Dauer bestätigt');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
