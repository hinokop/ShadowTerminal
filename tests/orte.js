'use strict';
/* Ortsverzeichnis (docs/meldungen.md): A Verzeichnis und Suche, B Ortsmarken (Form wie in Pressemeldungen, Inhalte erfunden), C Ortssuche der
   Karte, D Blaulichtmeldung an der Ortsmitte, E Entzug und Frist. Kein Anbieter wird abgerufen. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { APP_PRODUCTION } = require('./_pfad');
const PW = 'pw-test-123', T = Date.now(), STD = 3600000;
const item = (id, titel, marke) => `<item><guid isPermaLink="false">${id}</guid><title>${titel}</title><link>https://a.example/${id}</link><pubDate>${new Date(T - STD).toUTCString()}</pubDate><description>${marke}Erfundener Text.</description></item>`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    const cx = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1366, height: 900 } }), extern = [], auftraege = [];
    const cors = { 'Access-Control-Allow-Origin': 'null', 'Access-Control-Allow-Headers': 'Content-Type, X-Shadow-Token' };
    let marke1 = 'Mainz'; const feed = () => '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>K</title><link>https://k.example/</link>' + [item('m1', 'Lage Mainz', marke1 + ' (ots) - '), item('m2', 'Lage Kreis', 'Kreis Ahrweiler (ots) - '), item('m3', 'Lage zwei Orte', 'Mainz/Worms (ots) - '), item('m4', 'Lage ohne Marke', ''), item('m5', 'Lage Landau', 'Landau (ots) - ')].join('') + '</channel></rss>';
    await cx.route(/^https?:/, async r => {
      const q = r.request();
      if (!/^http:\/\/127\.0\.0\.1:\d+\/db$/.test(q.url())) { extern.push(q.url()); return r.abort(); }
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      const d = q.postDataJSON();
      if (d.op !== 'feed') return d.name === 'anwesend' ? undefined : r.fulfill({ status: 200, headers: cors, json: { ok: true, entries: [], next: null } });
      auftraege.push(d.id);
      return r.fulfill({ status: 200, headers: cors, json: ['PP-RP', 'BUNDESPOLIZEI'].includes(d.id) ? { ok: true, text: feed(), fetched: new Date().toISOString() } : { error: 'Server meldet 503' } }).catch(() => {});
    });
    const p = await cx.newPage(); p.setDefaultTimeout(30000); const fehler = []; p.on('pageerror', e => fehler.push(e.message));
    await p.goto(APP_PRODUCTION + '#db=45678.' + 'x'.repeat(43)); await p.fill('#gate-pw', PW); await p.fill('#gate-pw2', PW); await p.click('#gate-go');
    await p.waitForFunction(() => typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !!STATE && !document.body.classList.contains('locked') && typeof ORTE === 'object'); await p.evaluate(() => MELDUNGEN._takt(false));

    /* ---- A ---- */
    const suche = (t, n) => p.evaluate(([t, n]) => ORTE.suche(t, n).map(o => o.name + '|' + o.land), [t, n || 3]);
    assert.ok(await p.evaluate(() => ORTE.anzahl()) > 14000); assert.equal(await p.evaluate(() => ORTE_DE.text.split('\n').every(z => /^[^|]+\|[A-Z]{2}\|\d+\|4[6-9]\d{3}\|\d{4,5}\|\d*\|[nt]?$|^[^|]+\|[A-Z]{2}\|\d+\|5[0-5]\d{3}\|\d{4,5}\|\d*\|[nt]?$/.test(z))), true, 'Koordinaten in Deutschland');
    for (const [t, erster] of [['krefeld', 'Krefeld|NW'], ['Neustadt Pfalz', 'Neustadt an der Weinstraße|RP'], ['muenchen', 'München|BY'], ['MÜNCHEN', 'München|BY'], ['St. Ingbert', 'Sankt Ingbert|SL'], ['giessen', 'Gießen|HE'], ['Berlin', 'Berlin|BE'], ['köln', 'Köln|NW'], ['Jork', 'Jork|NI'], ['landau', 'Landau in der Pfalz|RP']]) assert.equal((await suche(t))[0], erster, t);
    assert.ok((await suche('neustadt')).includes('Neustadt an der Weinstraße|RP'));
    for (const t of ['', ' ', 'x', '(((', 'gibtesnichtort', '\u0000']) assert.deepEqual(await suche(t), [], JSON.stringify(t));
    for (const [n, ll] of [['Berlin', [52.52, 13.4]], ['Köln', [50.94, 6.96]], ['Hamburg', [53.55, 10]], ['Neustadt an der Weinstraße', [49.35, 8.14]]]) { const o = (await p.evaluate(n => ORTE.suche(n, 1)[0].ll, n)); assert.ok(Math.abs(o[0] - ll[0]) < .05 && Math.abs(o[1] - ll[1]) < .08, n + ' ' + o); }

    /* ---- B ---- */
    const marke = (t, l) => p.evaluate(([t, l]) => { const r = ORTE.ausMarke(t, l); return r && r.name; }, [t, l]);
    for (const [t, l, soll] of [['Mainz (ots) - x', ['RP'], 'Mainz'], ['Landau (ots)', ['RP'], 'Landau in der Pfalz'], ['Frankfurt (ots)', ['HE'], 'Frankfurt am Main'], ['Frankfurt (Oder) (ots)', ['BE', 'BB'], 'Frankfurt (Oder)'], ['Berlin - Pankow (ots)', ['BE', 'BB'], 'Berlin-Pankow'], ['Ludwigshafen - L523 (ots)', ['RP'], 'Ludwigshafen am Rhein'],
      ['Gotha - Landkreis Gotha (ots)', ['TH'], 'Gotha'], ['Arnstadt (Ilm-Kreis) (ots)', ['TH'], 'Arnstadt'], ['FW Bocholt (ots)', ['NW'], 'Bocholt'], ['St. Ingbert (ots)', ['SL'], 'Sankt Ingbert'], ['Halle (Saale) (ots)', ['ST'], 'Halle (Saale)'], ['Döttesfeld OT Breitscheid (ots)', ['RP'], 'Döttesfeld'], ['Berlin - Tempelhof-Schöneberg (ots)', ['BE', 'BB'], 'Berlin'], ['Berlin - Treptow (ots)', ['BE', 'BB'], 'Berlin Treptow'], ['Schönefeld - Landkreis Dahme-Spreewald (ots)', ['BE', 'BB'], 'Schönefeld'], ['Ludwigshafen - B 9 (ots)', ['RP'], 'Ludwigshafen am Rhein'],
      /* Review 01.01.2027: zwei Orte, erfundene Ortsteile, unpassender oder unverstandener Zusatz */
      /* Zusätze, die denselben Ort nur unterscheiden (Meldungen vom 01.01.2027); zwei Orte, Gegenden und Mehrdeutiges weiter ohne Ort */
      ['Birkenfeld/Nahe (ots)', ['RP'], 'Birkenfeld'], ['Birkenfeld (Nahe) (ots)', ['RP'], 'Birkenfeld'], ['Stadt Aurich (ots)', ['NI'], 'Aurich'], ['Hattersheim am Main (ots)', ['HE'], 'Hattersheim'], ['Sohland / Spree (ots)', ['SN'], 'Sohland an der Spree'], ['Neustadt/Weinstraße (ots)', ['RP'], 'Neustadt an der Weinstraße'], ['Frankfurt/Oder (ots)', ['BB'], 'Frankfurt (Oder)'],
      ['Hermeskeil / Züsch (ots)', ['RP'], null], ['Kiel / Plön (ots)', ['SH'], null], ['Lindau/Füssen (ots)', ['BY'], null], ['Koblenz/Lahnstein (ots)', ['RP'], null], ['Trier/Eifel (ots)', ['RP'], null], ['Bad Hersfeld/Fulda (ots)', ['HE'], null], ['Mainz/Mosel/Eifel (ots)', ['RP'], null], ['Kreis Aurich (ots)', ['NI'], null], ['Stadt Mainz - Bodenheim (ots)', ['RP'], null], ['Lübstorf / Landkreis NWM (ots)', ['MV'], null],
      ['Mainz - Trier (ots)', ['RP'], null], ['Koblenz - Trier (ots)', ['RP'], null], ['Mainz - Wiesbaden (ots)', ['RP'], null], ['Mainz - Bodenheim (ots)', ['RP'], null], ['Mainz - Nieder-Olm (ots)', ['RP'], null], ['Koblenz - Lahnstein (ots)', ['RP'], null], ['Mainz-Bodenheim (ots)', ['RP'], null], ['Gotha - Waltershausen (ots)', ['TH'], null],
      ['Mainz (Kreis Ahrweiler) (ots)', ['RP'], null], ['Koblenz (Kreis Mainz-Bingen) (ots)', ['RP'], null], ['Mainz - Landkreis Mainz-Bingen (ots)', ['RP'], null], ['Mainz (Altstadt) (ots)', ['RP'], null], ['Mainz - Irgendwo (ots)', ['RP'], null], ['Ludwigshafen - Oggersheim (ots)', ['RP'], null], ['Kirkel-Limbach (ots)', ['SL'], null], ['Berlin - Pankow - Buch (ots)', ['BE', 'BB'], null], ['Neustadt (ots)', ['NI'], null],
      ['Kreis Segeberg (ots)', ['SH'], null], ['Rheinisch-Bergischer Kreis (ots)', ['NW'], null], ['Limburg-Weilburg (ots)', ['HE'], null], ['Südhessen (ots)', ['HE'], null], ['Mittelfranken (ots)', ['BY'], null], ['Lindau/Füssen (ots)', ['BY'], null], ['Görlitz, Bad Muskau (ots)', ['SN'], null], ['Bremen I Hamburg (ots)', ['HB'], null],
      ['Bahnstrecke Leipzig - Grimma (ots)', ['SN'], null], ['Mainz (ots)', ['BY'], null], ['Mainz', ['RP'], null], ['Text mit Mainz (ots)', ['RP'], null], ['Neustadt (ots)', ['HE', 'RP', 'TH', 'NI'], null], ['', ['RP'], null], ['Mainz (ots)', [], null]]) assert.equal(await marke(t, l), soll, t + ' ' + l);

    /* ---- C ---- */
    const karte = async () => { await p.click('#nav-karte'); await p.waitForFunction(() => KARTE_V2_DEV.adapter()?.ready()); }; await karte();
    const treffer = p.locator('#k-v2-suchergebnisse button'), mitte = () => p.evaluate(() => KARTE_V2_DEV.adapter().camera()), vorher = await p.evaluate(() => JSON.stringify([PROFIL.pins, PROFIL.zonen]));
    await p.fill('#k-v2-suche', 'neustadt pfalz'); assert.equal(await treffer.first().getAttribute('data-ort'), 'Neustadt an der Weinstraße'); assert.match(await p.locator('#k-v2-suchstatus').textContent(), /Treffer · Ortsverzeichnis: GeoNames, CC BY 4\.0$/);
    await p.locator('#k-v2-suche').press('Enter'); await p.waitForTimeout(900); { const c = await mitte(); assert.ok(Math.abs(c.center[0] - 8.139) < .01 && Math.abs(c.center[1] - 49.35) < .01 && c.zoom > 11, JSON.stringify(c)); } assert.equal(await p.inputValue('#k-v2-suche'), ''); assert.equal(await p.locator('#k-auswahl').isVisible(), false);
    await p.selectOption('#k-v2-suchtyp', 'pin'); await p.fill('#k-v2-suche', 'mainz'); assert.equal(await treffer.count(), 0, 'nur Pins gesucht'); await p.selectOption('#k-v2-suchtyp', 'ort'); assert.equal(await treffer.first().getAttribute('data-ort'), 'Mainz'); await p.fill('#k-v2-suche', ''); await p.selectOption('#k-v2-suchtyp', 'alle');
    assert.equal(await p.evaluate(() => JSON.stringify([PROFIL.pins, PROFIL.zonen])), vorher, 'Suche ändert nichts');

    /* ---- D ---- */
    await p.evaluate(async () => { MELDUNGEN.freigabeSetzen(true); await MELDUNGEN.aktualisieren({ erzwingen: true }); }); const n = auftraege.length;
    const ablage = async () => { await p.click('#nav-akten'); await p.click('#ak-reiter-meldungen'); await p.selectOption('#mld-thema', 'blaulicht'); await p.selectOption('#mld-quelle', 'PP-RP'); await p.waitForSelector('#mld-liste button:has-text("Lage Mainz")'); }; await ablage();
    for (const t of ['Lage Kreis', 'Lage zwei Orte', 'Lage ohne Marke']) { await p.click(`#mld-liste button:has-text("${t}")`); assert.equal(await p.locator('#mld-karte').count(), 0, t); assert.doesNotMatch(await p.locator('#mld-detail').innerText(), /Ort laut Meldung|GeoNames/i); }
    await p.click('#mld-liste button:has-text("Lage Landau")'); assert.match(await p.locator('#mld-detail').innerText(), /Landau in der Pfalz \(Rheinland-Pfalz\); die Karte zeigt die Ortsmitte, nicht den Einsatzort/); assert.match(await p.locator('#mld-detail').innerText(), /GeoNames, CC BY 4\.0/);
    await p.selectOption('#mld-quelle', 'BUNDESPOLIZEI'); await p.click('#mld-liste button:has-text("Lage Mainz")'); assert.equal(await p.locator('#mld-karte').count(), 0, 'bundesweiter Feed: Sitz der Pressestelle');
    await p.selectOption('#mld-quelle', 'PP-RP'); await p.click('#mld-liste button:has-text("Lage Mainz")'); await p.click('#mld-karte');
    const fenster = () => p.waitForFunction(() => STATE.ui.modul === 'karte' && KARTE_V2_DEV.adapter()?.ready() && !document.querySelector('#k-v2-meldung').hidden); await fenster();
    assert.match(await p.locator('#k-v2-meldung').innerText(), /Lage Mainz[\s\S]*Ortsmitte Mainz \(Rheinland-Pfalz\)\. Ort laut Meldung, nicht der Einsatzort\. Ortsverzeichnis: GeoNames, CC BY 4\.0/); { const c = await mitte(); assert.ok(Math.abs(c.center[0] - 8.279) < .01 && Math.abs(c.center[1] - 49.984) < .01, JSON.stringify(c)); }
    const gast = () => p.evaluate(() => MELDUNGEN_KARTE.daten().features.filter(f => f.properties.k.startsWith('ort|')).map(f => f.properties.k)); assert.deepEqual(await gast(), ['ort|PP-RP|m1']);
    await p.evaluate(async () => { await MELDUNGEN_KARTE.laden(); }); assert.deepEqual(await gast(), ['ort|PP-RP|m1'], 'bleibt beim Nachladen');
    await p.click('#k-v2-meldung .mld-karte button'); await p.waitForFunction(() => STATE.ui.modul === 'akten' && /Lage Mainz/.test(document.querySelector('#mld-detail h3')?.textContent || ''));
    await p.click('#mld-liste button:has-text("Lage Landau")'); await p.click('#mld-karte'); await fenster(); assert.deepEqual(await gast(), ['ort|PP-RP|m5'], 'höchstens ein Punkt'); await p.click('#k-v2-meldung-zu'); assert.deepEqual(await gast(), [], 'Schließen entfernt den Punkt');
    assert.equal(await p.evaluate(() => JSON.stringify([PROFIL.pins, PROFIL.zonen])), vorher, 'nichts gespeichert'); assert.equal(auftraege.length, n, 'kein Abruf'); assert.deepEqual(extern, []);

    /* Der Punkt geht mit seinem Fenster: leerer Klick, eigener Pin, andere Meldung; Modulwechsel hin und zurück behält beide */
    const zeige1 = async () => { await ablage(); await p.click('#mld-liste button:has-text("Lage Mainz")'); await p.click('#mld-karte'); await fenster(); assert.equal((await gast()).length, 1); };
    await zeige1(); await p.click('#nav-profil'); await p.click('#nav-karte'); await fenster(); assert.equal((await gast()).length, 1, 'zusammen wieder da');
    { const r = await p.locator('#k-v2-map canvas').first().boundingBox(); await p.mouse.click(r.x + r.width / 2 + 150, r.y + r.height / 2 + 120); await p.waitForFunction(() => document.querySelector('#k-v2-meldung').hidden); assert.deepEqual(await gast(), [], 'leerer Klick'); }
    await zeige1(); await p.evaluate(async () => { await dispatch({ type: 'PIN_ANGELEGT', ll: [49.9, 8.2], name: 'Eigener', notiz: '' }, { karteAnlage: true }); KARTE_V2_DEV.sync(); }); assert.deepEqual(await gast(), [], 'eigener Pin gewählt'); await p.evaluate(async () => { await dispatch({ type: 'PIN_ENTFERNT', id: PROFIL.pins.at(-1).id }); });
    /* dieselbe Kennung nennt inzwischen einen anderen Ort: nie alte Lage unter neuem Text, auch nicht über einen alten Knopf */
    await zeige1(); marke1 = 'Trier'; await p.evaluate(() => MELDUNGEN.aktualisieren({ erzwingen: true, quellen: ['PP-RP'] })); await p.evaluate(() => MELDUNGEN_KARTE.laden()); assert.deepEqual(await gast(), [], 'neue Fassung');
    await ablage(); await p.click('#mld-liste button:has-text("Lage Mainz")'); assert.match(await p.locator('#mld-detail').innerText(), /Trier \(Rheinland-Pfalz\)/);
    for (const [was, fn, text] of [['geändert', "MELDUNGEN.aufnahme = async k => { const x = await h(k); x.m.titel = 'anders'; return x; }", /inzwischen geändert/], ['Entzug', 'MELDUNGEN.aufnahme = k => { MELDUNGEN.freigabeSetzen(false); return h(k); }', /nicht mehr im Bestand/], ['Abwahl', "MELDUNGEN.aufnahme = k => { MELDUNGEN.waehlen('PP-RP', false); return h(k); }", /nicht mehr im Bestand/]]) {
      await p.evaluate(async fn => { const h = MELDUNGEN.aufnahme, m = Object.assign({ auch: [] }, await MELDUNGEN.hole('PP-RP|m1')); eval(fn); try { await MELDUNGEN_KARTE.zeigenOrt(m, mldOrt(m)); } finally { MELDUNGEN.aufnahme = h; } }, fn); assert.match(await p.locator('#sys-msg').textContent(), text, was); assert.equal(await p.evaluate(() => STATE.ui.modul), 'akten', was); assert.deepEqual(await gast(), [], was);
      await p.evaluate(() => { MELDUNGEN.freigabeSetzen(true); MELDUNGEN.waehlen('PP-RP', true); }); await ablage();
    }
    /* Entzug erst während des Modulwechsels */
    await p.evaluate(async () => { const m = Object.assign({ auch: [] }, await MELDUNGEN.hole('PP-RP|m1')), d = window.v3ModulDanach; window.v3ModulDanach = (a, b, c) => d(a, b, r => { MELDUNGEN.waehlen('PP-RP', false); return c(r); }); try { await MELDUNGEN_KARTE.zeigenOrt(m, mldOrt(m)); } finally { window.v3ModulDanach = d; } }); assert.deepEqual(await gast(), [], 'Abwahl während des Modulwechsels'); await p.evaluate(() => MELDUNGEN.waehlen('PP-RP', true));
    marke1 = 'Mainz'; await p.evaluate(() => MELDUNGEN.aktualisieren({ erzwingen: true, quellen: ['PP-RP'] }));

    /* ---- E ---- */
    const zeige = async () => { await ablage(); await p.click('#mld-liste button:has-text("Lage Mainz")'); await p.click('#mld-karte'); await fenster(); assert.equal((await gast()).length, 1); };
    await zeige(); await p.evaluate(() => MELDUNGEN.waehlen('PP-RP', false)); assert.deepEqual(await gast(), [], 'Abwahl'); await p.evaluate(() => MELDUNGEN.waehlen('PP-RP', true));
    await zeige(); await p.evaluate(() => MELDUNGEN._uhr(() => Date.now() + 8 * 86400000)); await p.evaluate(() => MELDUNGEN_KARTE.laden()); assert.deepEqual(await gast(), [], 'Frist von sieben Tagen'); await p.evaluate(() => MELDUNGEN._uhr());
    await zeige(); await p.evaluate(() => MELDUNGEN.freigabeSetzen(false)); assert.deepEqual(await gast(), [], 'Entzug'); await p.waitForFunction(() => document.querySelector('#k-v2-meldung').hidden);
    assert.equal(await p.evaluate(() => KARTE_V2_DEV.rueckfall), false); assert.deepEqual(fehler, []);
    console.log('Ortsverzeichnis: Suche, Ortsmarken, Kartensuche, Ortsmitte im Blaulicht, Entzug und Frist bestätigt');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
