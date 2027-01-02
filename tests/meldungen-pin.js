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
      return r.fulfill({ status: 200, headers: cors, json: (a => a ? { ok: true, text: a, fetched: new Date().toISOString() } : { error: 'Server meldet 503' })(d.detail === 'geo' ? geo : d.detail ? cap : { 'PP-RP': blau, USGS: beben, 'NINA-DWD': warn }[d.id]) }).catch(() => {});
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
      assert.deepEqual([x.name, x.ll, x.dossier], ['Lage Mainz', [49.984, 8.279], null]); assert.match(x.notiz, /^Lage: Ortsmitte Mainz \(Rheinland-Pfalz\) laut Meldung, nicht der Einsatzort\nOrtspunkt: GeoNames, CC BY 4\.0, bearbeitet\nTitel: +Lage Mainz\nQuelle: .*\nVeröffentlicht: .*\nAbgerufen: .*\nAdresse: +https:\/\/a\.example\/m1\nKennung: +m1\nÜbernommen: .*Z\nMeldung PP-RP\|m1$/);
      assert.ok(!x.notiz.includes('Erfundener Text'), 'kein Text der Quelle'); assert.match(await p.locator('#sys-msg').textContent(), /PIN-\d+ angelegt\. Der Pin bleibt im Profil/); assert.equal(await p.locator('#k-auswahl').isVisible(), true); }
    await ablage('blaulicht', 'Lage Landau'); await p.click('#mld-pin'); { const x = await angelegt(2); assert.equal(x.name.length, 60); assert.ok(x.notiz.length <= 1500 && x.notiz.endsWith('\nMeldung PP-RP|m3')); }

    /* ---- B ---- */
    await ablage('natur', 'Testgebiet'); await p.click('#mld-pin'); { const x = await angelegt(3); assert.deepEqual(x.ll, [36.5, 140.25]); assert.match(x.notiz, /^Lage: Koordinaten der Quelle\n/); }
    await ablage('warnung', 'Warnung vor Sturm'); await p.click('#mld-pin'); { const x = await angelegt(4); assert.match(x.notiz, /^Lage: ein Punkt im Warngebiet, nicht der Ort eines Ereignisses\n[\s\S]*Stufe: +hoch\nGebiet: +Gebiet A\nGültig bis: +.*Z\nZustand: +gilt \(bei Übernahme\)\nBestätigt: +.*Z \(letzte vollständige Bestätigung der Quelle\)\nÜbernommen: .*Z\nMeldung NINA-DWD\|dwd\.a$/); assert.ok(x.ll[1] >= 8 && x.ll[1] <= 8.1 || x.ll[1] >= 8.9 && x.ll[1] <= 9, 'innerhalb der U-Form: ' + x.ll); assert.ok(!x.notiz.includes('Warntext')); }
    assert.deepEqual(await p.evaluate(() => { const ring = (x, y, b) => [[x, y], [x + b, y], [x + b, y + b], [x, y + b], [x, y]], f = (c, t = 'Polygon') => MELDUNGEN_KARTE.innenpunkt({ type: t, coordinates: c }); return [f([ring(0, 0, 10)]), f([ring(0, 0, 10), ring(1, 1, 8)]), f([[ring(0, 0, 1)], [ring(20, 20, 4)]], 'MultiPolygon')]; }), [[5, 5], [5, .5], [22, 22]]);

    /* ---- C ---- */
    const leerNotiz = e => p.evaluate(async e => { for (const x of PROFIL.pins.filter(x => x.notiz.endsWith(e))) await dispatch({ type: 'PIN_GEAENDERT', id: x.id, notiz: '' }); }, e);
    await ablage('blaulicht', 'Lage Mainz'); await p.click('#mld-pin'); await p.waitForFunction(() => STATE.ui.modul === 'karte' && VIEW.karte.auswahl === PROFIL.pins[0].id); assert.equal((await pins()).length, 4, 'vorhandener Pin wird gezeigt'); assert.match(await p.locator('#sys-msg').textContent(), /besteht bereits PIN-/);
    /* Pin in gesperrtem Dossier: weder gezeigt noch genannt */
    await p.evaluate(async () => { await dispatch({ type: 'PIN_GEAENDERT', id: PROFIL.pins[0].id, dossier: 'P-0004' }); window.__g = dossierGesperrt; window.dossierGesperrt = x => (x && x.id === 'P-0004') || window.__g(x); }); const geheim = (await pins())[0].id;
    await ablage('blaulicht', 'Lage Mainz'); await p.click('#mld-pin'); await angelegt(5); assert.ok(!(await p.locator('#sys-msg').textContent()).includes(geheim)); await p.evaluate(() => { window.dossierGesperrt = window.__g; });
    await ablage('blaulicht', 'Lage Mainz'); await p.evaluate(() => { const h = MELDUNGEN.aufnahme; MELDUNGEN.aufnahme = async () => ({ m: undefined, stand: [] }); void mldAlsPin(MLD_UI.liste.find(m => m.k === 'PP-RP|m1')).finally(() => { MELDUNGEN.aufnahme = h; }); }); await p.waitForFunction(() => !MLD_UI.pin && /nicht mehr im Bestand/.test(document.querySelector('#sys-msg').textContent)); assert.equal((await pins()).length, 5);
    await leerNotiz('|m1'); await p.evaluate(() => { const m = MLD_UI.liste.find(m => m.k === 'PP-RP|m1'); void mldAlsPin(m); void mldAlsPin(m); }); await angelegt(6); await p.waitForTimeout(300); assert.equal((await pins()).length, 6, 'Doppelklick legt einen Pin an');

    /* Review 01.01.2027: nur die gezeigte, noch geltende Fassung; alles andere ohne Pin und mit Grund */
    { const zahl = (await pins()).length, versuch = async (k, fn) => p.evaluate(async ([k, fn]) => { const h = MELDUNGEN.aufnahme, m = Object.assign({ auch: [] }, await MELDUNGEN.hole(k)), mit = f => { MELDUNGEN.aufnahme = async k => { const x = await h(k); return f(x) || x; }; }; eval(fn); try { await mldAlsPin(m); } finally { MELDUNGEN.aufnahme = h; } return document.querySelector('#sys-msg').textContent; }, [k, fn]);
      await ablage('warnung', 'Warnung vor Sturm'); const W = 'NINA-DWD|dwd.a';
      assert.match(await versuch(W, 'mit(x => { x.m.beendet = Date.now(); })'), /inzwischen geändert/, 'endet währenddessen');
      assert.match(await versuch(W, 'mit(x => { Object.assign(x.m, { geoFolge: 9, geo: { type: "Polygon", coordinates: [[[1, 1], [2, 1], [2, 2], [1, 1]]] } }); })'), /inzwischen geändert/, 'andere Fläche');
      assert.match(await versuch(W, 'm.bis = Date.now() - 1; mit(x => { x.m.bis = m.bis; })'), /gilt nicht mehr/, 'abgelaufen');
      assert.match(await versuch(W, 'mit(() => { MELDUNGEN.waehlen("NINA-DWD", false); })'), /kein Pin angelegt/, 'Abwahl währenddessen'); await p.evaluate(() => MELDUNGEN.waehlen('NINA-DWD', true));
      assert.match(await versuch(W, 'm.geo = { type: "Polygon", coordinates: [[[1, 1], [2, 1], [3, 1], [1, 1]]] }; mit(x => { x.m.geo = m.geo; })'), /keinen verwendbaren Ort/, 'entartete Fläche'); assert.equal((await pins()).length, zahl);
      /* Nachreview 02.01.2027: Ein anderes Fenster beendet die Warnung genau während des Lesens. bei: Lesevorgänge, in die es hineinschreibt */
      const dazwischen = (bei, wert) => p.evaluate(async ([bei, wert, k]) => {
        const g = IDBObjectStore.prototype.getAll, m = Object.assign({ auch: [] }, await MELDUNGEN.hole(k)); let n = 0;
        IDBObjectStore.prototype.getAll = function (...a) {
          if (this.name === 'quellen' && this.transaction.mode === 'readonly' && n++ < bei) { const t = this.transaction.db.transaction('meldungen', 'readwrite'), o = t.objectStore('meldungen'), r = o.get(k); r.onsuccess = () => o.put(Object.assign(r.result, { beendet: wert ? Date.now() : null })); localStorage.setItem('fieldterminal.meldungen.rev', 'fremd' + Math.random()); }
          return g.apply(this, a);
        };
        try { await mldAlsPin(m); } finally { IDBObjectStore.prototype.getAll = g; }
        return document.querySelector('#sys-msg').textContent;
      }, [bei, wert, W]);
      assert.match(await dazwischen(1, true), /inzwischen geändert/, 'Ende während des Lesens'); assert.match(await dazwischen(99, false), /gerade aktualisiert/, 'laufende Änderungen'); assert.equal((await pins()).length, zahl);
      /* gestörte Quelle: Pin möglich, der Zustand steht dabei */
      assert.match(await p.evaluate(async () => { const m = await MELDUNGEN.hole('NINA-DWD|dwd.a'), s = (await MELDUNGEN.stand()).map(x => Object.assign(x, { fehler: 'Warnliste unvollständig' })); return mldPinNotiz(m, mldPinLage(m), s, Date.now()); }), /\nZustand: +nicht aktuell bestätigt \(bei Übernahme\)\nBestätigt: .*\nÜbernommen: /);
      /* überlange Angaben und Zeilenumbruch in der Kennung: Herkunft, Zustand und eine einzeilige Marke bleiben */
      const lang = await p.evaluate(async () => { const m = Object.assign({}, await MELDUNGEN.hole('NINA-DWD|dwd.a'), { titel: 'T'.repeat(300), gebiet: 'G'.repeat(300), link: 'https://a.example/' + 'x'.repeat(1900), id: 'a\nb%0A', k: 'NINA-DWD|a\nb%0A' }); return [mldPinNotiz(m, mldPinLage(m), await MELDUNGEN.stand(), Date.now()), mldMarke(m)]; });
      assert.ok(lang[0].length <= 1500); assert.ok(lang[0].startsWith('Lage: ein Punkt im Warngebiet')); assert.equal(lang[1], 'Meldung NINA-DWD|a%0Ab%250A'); assert.equal(lang[0].split('\n').at(-1), lang[1]); assert.match(lang[0], /\nZustand: +gilt/); assert.match(lang[0], /\nKennung: +a b%0A\n/); }
    /* Sperre während des Modulwechsels: weder Lage noch Kennung des vorhandenen Pins */
    { const id = (await pins()).find(x => x.notiz.endsWith('|dwd.a')).id; await p.evaluate(() => karteBezugSetzen(null)); await p.evaluate(() => { VIEW.karte.auswahl = null; }); await ablage('warnung', 'Warnung vor Sturm');
      const r = await p.evaluate(async id => { const d = window.v3ModulDanach, l = window.__l = xPinLesbar; window.v3ModulDanach = (a, b, c) => d(a, () => { window.xPinLesbar = x => x.id !== id && l(x); return b(); }, c); try { await mldAlsPin(MLD_UI.liste.find(m => m.k === 'NINA-DWD|dwd.a')); } finally { window.v3ModulDanach = d; window.xPinLesbar = window.__l; } return [VIEW.karte.auswahl, document.querySelector('#sys-msg').textContent]; }, id); assert.equal(r[0], null); assert.ok(!r[1].includes(id)); }
    /* ausgeschaltete Pinebene und offenes Werkzeug: der Pin wird gezeigt */
    await ablage('warnung', 'Warnung vor Sturm'); await p.evaluate(() => { VIEW.karte.ebenen.pins = false; VIEW.karte.pinSetzen = true; }); await p.click('#mld-pin'); await p.waitForFunction(() => STATE.ui.modul === 'karte' && /^PIN-/.test(VIEW.karte.auswahl || '') && !MLD_UI.pin); assert.deepEqual(await p.evaluate(() => [VIEW.karte.ebenen.pins, VIEW.karte.pinSetzen]), [true, false]);
    assert.deepEqual(await p.evaluate(() => { const ring = (x, y, b, h = b) => [[x, y], [x + b, y], [x + b, y + h], [x, y + h], [x, y]], f = (c, t = 'Polygon') => MELDUNGEN_KARTE.innenpunkt({ type: t, coordinates: c }); return {
      lochAussen: f([ring(8, 49, .1), ring(9, 49, 1, .1)]), lochDeckt: f([ring(0, 0, 1), ring(-1, -1, 3)]), strich: f([[[0, 0], [1, 0], [2, 0], [0, 0]]]), punkt: f([[[1, 1], [1, 1], [1, 1], [1, 1]]]), schmal: f([ring(8, 49, 4e-7, 1)]), schmalGenug: f([ring(8, 49, 4e-6, 1)]),
      zweiter: f([[ring(0, 0, 1), ring(-1, -1, 3)], [ring(5, 5, 1)]], 'MultiPolygon'), schleife: (x => x && x[1] !== .5)(f([[[0, 0], [1, 1], [1, 0], [0, 1], [0, 0]]])) }; }),
      { lochAussen: [49.05, 8.05], lochDeckt: null, strich: null, punkt: null, schmal: null, schmalGenug: [49.5, 8.000002], zweiter: [5.5, 5.5], schleife: true });

    /* ---- D ---- */
    await leerNotiz('|m3'); await ablage('blaulicht', 'Lage Landau'); await p.click('#mld-karte'); await p.waitForFunction(() => STATE.ui.modul === 'karte' && KARTE_V2_DEV.adapter()?.ready() && !document.querySelector('#k-v2-meldung').hidden);
    await p.click('#k-v2-meldung .mld-als-pin'); await angelegt(7); assert.equal(await p.locator('#k-v2-meldung').isVisible(), false); assert.deepEqual(await p.evaluate(() => MELDUNGEN_KARTE.daten().features.filter(f => f.properties.k.startsWith('ort|')).length), 0, 'Punkt der Meldung weicht dem Pin');
    assert.equal(auftraege.length, abrufe, 'kein Abruf');

    /* ---- E ---- */
    const vorher = await pins(); await p.evaluate(() => MELDUNGEN.leeren()); assert.deepEqual(await pins(), vorher); await p.reload(); await p.fill('#gate-pw', PW); await p.click('#gate-go'); await p.waitForFunction(() => APP_BEREIT && !document.body.classList.contains('locked')); assert.deepEqual(await pins(), vorher, 'nach Neustart erhalten');
    assert.deepEqual(fehler, []); console.log('Als Pin übernehmen: Ortsmitte, Quelle, Warnfläche, Wiederholung, Sperre, Karte und Dauer bestätigt');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
