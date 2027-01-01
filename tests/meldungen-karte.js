'use strict';
/* Meldungen M3 (docs/meldungen.md): Ebene der V2-Karte aus dem lokalen Bestand, parameterloser Produktionsstart. Alle Antworten sind erfunden.
   A: ohne Freigabe, B: Vorgaben und Inhalt, C: Klick und Vorrang eigener Objekte, D: Schalter und Ablauf, E: Wege zwischen Ablage und Karte,
   F: Modulwechsel und Kartenwechsel, G: Grenze, defekte Fremddaten, Profil unverändert. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { APP_PRODUCTION } = require('./_pfad');
const PW = 'pw-test-123', T = Date.now(), STD = 3600000;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    const cx = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1366, height: 900 } }), extern = [];
    const cors = { 'Access-Control-Allow-Origin': 'null', 'Access-Control-Allow-Headers': 'Content-Type, X-Shadow-Token' };
    const W = [['a', 8, 49, 'Severe', 5], ['b', 8.5, 49, 'Minor', 5], ['c', 12, 52, 'Extreme', 5]].map(([k, x, y, s, std]) => ({ id: 'dwd.' + k, x, y, eintrag: { id: 'dwd.' + k, version: 1, startDate: new Date(T - STD).toISOString(), expiresDate: new Date(T + std * STD).toISOString(), severity: s, type: 'Alert', i18nTitle: { de: 'Warnung ' + k } } }));
    const beben = '<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom" xmlns:georss="http://www.georss.org/georss">' + [['u1', 140, 36, T - STD], ['u2', -70, -30, T - 40 * STD], ['u3', 20, 10, T - 100 * STD]].map(([id, x, y, t]) => `<entry><id>${id}</id><title>M 6.4 - ${id}</title><updated>${new Date(t).toISOString()}</updated><link rel="alternate" href="https://earthquake.usgs.gov/e/${id}"/><georss:point>${y} ${x}</georss:point></entry>`).join('') + '</feed>';
    await cx.route(/^https?:/, async r => {
      const q = r.request();
      if (!/^http:\/\/127\.0\.0\.1:\d+\/db$/.test(q.url())) { extern.push(q.url()); return r.abort(); }
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      const d = q.postDataJSON();
      if (d.op !== 'feed') return d.name === 'anwesend' ? undefined : r.fulfill({ status: 200, headers: cors, json: { ok: true, entries: [], next: null } });
      const w = W.find(x => x.id === d.entry), a = d.detail === 'geo' ? JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[w.x, w.y], [w.x + 1, w.y], [w.x + 1, w.y + 1], [w.x, w.y + 1], [w.x, w.y]]] } }] })
        : d.detail ? JSON.stringify({ info: [{ language: 'de-DE', description: 'Text', area: [{ areaDesc: 'Gebiet ' + d.entry }] }] }) : d.id === 'NINA-DWD' ? JSON.stringify(W.map(x => x.eintrag)) : d.id === 'USGS' ? beben : null;
      return r.fulfill({ status: 200, headers: cors, json: a ? { ok: true, text: a, fetched: new Date().toISOString() } : { error: 'Server meldet 503' } }).catch(() => {});
    });
    const p = await cx.newPage(); p.setDefaultTimeout(30000); const fehler = []; p.on('pageerror', e => fehler.push(e.message));
    await p.goto(APP_PRODUCTION + '#db=45678.' + 'x'.repeat(43)); await p.fill('#gate-pw', PW); await p.fill('#gate-pw2', PW); await p.click('#gate-go');
    await p.waitForFunction(() => typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !!STATE && !document.body.classList.contains('locked') && typeof MELDUNGEN_KARTE === 'object'); await p.evaluate(() => MELDUNGEN._takt(false));
    const karte = async () => { await p.click('#nav-karte'); await p.waitForFunction(() => KARTE_V2_DEV.adapter()?.ready()); };
    const laden = () => p.evaluate(async () => { await MELDUNGEN_KARTE.laden(); return MELDUNGEN_KARTE._stand().fc.features.map(f => f.properties.k); });
    const gezeichnet = () => p.evaluate(() => MELDUNGEN_KARTE.daten().features.length);
    const klick = async ll => { const q = await p.evaluate(([lat, lon]) => { const c = document.querySelector('#k-v2-map canvas'); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(), z = KARTE_V2_DEV.adapter().project([lat, lon]); return [r.left + z.x, r.top + z.y]; }, ll); await p.mouse.click(...q); await p.waitForTimeout(150); };
    const flug = async (lat, lon, z) => { await p.evaluate(([a, b, c]) => karteFlug(a, b, c), [lat, lon, z]); await p.waitForTimeout(900); };

    /* ---- A ---- */
    await karte(); await p.click('#k-v2-leer'); await p.evaluate(() => { document.querySelector('#k-v2-legende').open = true; });
    assert.equal(await gezeichnet(), 0); assert.equal(await p.locator('#k-v2-meldungen-warnung').isDisabled(), true); assert.match(await p.locator('#k-v2-meldungen-stand').innerText(), /ausgeschaltet \(Profil/);
    /* eigene Objekte im Weg der Prüfung: Pin auf Warnfläche a */
    const profil = () => p.evaluate(() => JSON.stringify([PROFIL.pins, PROFIL.zonen, VIEW.karte.ebenen])), vorher = await profil();

    /* ---- B ---- */
    await p.evaluate(async () => { MELDUNGEN.freigabeSetzen(true); await MELDUNGEN.aktualisieren({ erzwingen: true }); });
    assert.deepEqual((await laden()).sort(), ['NINA-DWD|dwd.a', 'NINA-DWD|dwd.b', 'NINA-DWD|dwd.c'], 'Warnungen an, Naturereignisse aus'); assert.equal((await laden()).at(-1), 'NINA-DWD|dwd.c', 'höchste Stufe zuoberst');
    assert.equal(await p.locator('#k-v2-meldungen-warnung').isChecked(), true); assert.equal(await p.locator('#k-v2-meldungen-natur').isChecked(), false); assert.match(await p.locator('#k-v2-meldungen-stand').innerText(), /^Warnungen ohne aktuellen Stand: .*noch nie vollständig.* und weitere\. Dargestelltes kann geändert oder aufgehoben sein, Neues kann fehlen\.$/); assert.equal(await p.locator('#k-v2-meldungen-stand').evaluate(e => e.className), 'warn');
    const gleich = await p.evaluate(async () => { const x = MELDUNGEN_KARTE.daten(); await MELDUNGEN_KARTE.laden(); return x === MELDUNGEN_KARTE.daten(); }); assert.equal(gleich, true, 'unveränderte Daten bleiben dasselbe Objekt');

    /* Störung und letzte vollständige Bestätigung: alle Warnquellen gut, dann eine unvollständig, dann unerreichbar; frische Zeit allein genügt nicht */
    const standtext = async () => { await laden(); return p.locator('#k-v2-meldungen-stand').textContent(); };
    const setzeStand = fn => p.evaluate(async q => { const f = eval(q), db = await new Promise(ok => { const r = indexedDB.open('fieldterminal.meldungen'); r.onsuccess = () => ok(r.result); }), tx = db.transaction('quellen', 'readwrite'), s = tx.objectStore('quellen'); for (const x of MELDUNGEN.QUELLEN.filter(x => x.thema === 'warnung')) s.put(Object.assign({ id: x.id, erfolg: Date.now() - 60000, versuch: Date.now(), fehler: null }, f(x.id))); await new Promise(ok => { tx.oncomplete = ok; }); db.close(); }, '(' + fn + ')');
    await setzeStand(() => ({})); assert.match(await standtext(), /^Warnungen zuletzt vollständig bestätigt: \d\d\.\d\d\. \d\d:\d\dZ\.$/); assert.equal(await p.locator('#k-v2-meldungen-stand').evaluate(e => e.className), ''); const blass = () => p.evaluate(() => MELDUNGEN_KARTE._stand().fc.features.map(f => f.properties.alt)); assert.deepEqual(await blass(), [false, false, false]);
    await setzeStand(id => id === 'NINA-DWD' ? { fehler: 'Warnliste unvollständig' } : {}); assert.match(await standtext(), /^Warnungen ohne aktuellen Stand: [^,]* \(zuletzt vollständig [^)]*Z\)\. Dargestelltes/); assert.deepEqual(await blass(), [true, true, true], 'Flächen der gestörten Quelle blass');
    await setzeStand(id => id === 'NINA-LHP' ? { erfolg: Date.now() - 1900000 } : {}); assert.match(await standtext(), /^Warnungen ohne aktuellen Stand: /, 'lange nicht bestätigt');
    await setzeStand(() => ({})); assert.match(await p.evaluate(async () => { const a = window.terminalBrueckenAdresse; window.terminalBrueckenAdresse = () => null; try { await MELDUNGEN_KARTE.laden(); return MELDUNGEN_KARTE.standText(); } finally { window.terminalBrueckenAdresse = a; } }), /^Warnungen ohne aktuellen Stand: /, 'nicht erreichbar');
    assert.match(await p.evaluate(async () => { const a = MELDUNGEN.liste; MELDUNGEN.liste = async () => { throw Error('x'); }; try { await MELDUNGEN_KARTE.laden(); return MELDUNGEN_KARTE.standText() + MELDUNGEN_KARTE._stand().fc.features.length; } finally { MELDUNGEN.liste = a; } }), /nicht lesbar.*0$/); await laden();
    /* Ausfall der Darstellung: gemeldet, eigene Ebenen bleiben, geänderte Daten erholen sich */
    await p.evaluate(() => { window.__sd = maplibregl.GeoJSONSource.prototype.setData; maplibregl.GeoJSONSource.prototype.setData = function (d) { if (this.id === 'shadow-v2-meldungen' && d.features.length) throw Error('defekt'); return window.__sd.call(this, d); }; MELDUNGEN.waehlen('NINA-DWD', false); });
    await p.evaluate(async () => { await MELDUNGEN_KARTE.laden(); MELDUNGEN.waehlen('NINA-DWD', true); await MELDUNGEN_KARTE.laden(); }); await p.waitForFunction(() => /^Warnkartenebene nicht darstellbar/.test(document.querySelector('#k-v2-meldungen-stand').textContent)); assert.equal(await p.evaluate(() => KARTE_V2_DEV.adapter().ready() && !KARTE_V2_DEV.rueckfall), true);
    await p.evaluate(async () => { maplibregl.GeoJSONSource.prototype.setData = window.__sd; MELDUNGEN.waehlen('NINA-DWD', false); await MELDUNGEN_KARTE.laden(); MELDUNGEN.waehlen('NINA-DWD', true); await MELDUNGEN_KARTE.laden(); }); assert.match(await p.locator('#k-v2-meldungen-stand').textContent(), /^Warnungen zuletzt vollständig/);
    /* sofort und ohne Lesen: Abwahl, Leeren, Ablauf; ein begonnenes Lesen setzt nichts Altes wieder ein */
    assert.deepEqual(await p.evaluate(async () => {
      const n = () => MELDUNGEN_KARTE.daten().features.length, aus = []; MELDUNGEN.karteSetzen('natur', true); await MELDUNGEN_KARTE.laden(); aus.push(n());
      MELDUNGEN.waehlen('NINA-DWD', false); aus.push(n()); MELDUNGEN.waehlen('NINA-DWD', true); await MELDUNGEN_KARTE.laden(); MELDUNGEN.karteSetzen('warnung', false); aus.push(n()); MELDUNGEN.karteSetzen('warnung', true); MELDUNGEN.karteSetzen('natur', false); await MELDUNGEN_KARTE.laden(); aus.push(n());
      const l = MELDUNGEN_KARTE.laden(); MELDUNGEN.freigabeSetzen(false); MELDUNGEN.freigabeSetzen(true); aus.push(MELDUNGEN_KARTE._stand().fc.features.length); await l; await MELDUNGEN_KARTE.laden();
      const d = Date.now; Date.now = () => d() + 6 * 3600000; try { aus.push(n()); } finally { Date.now = d; } await MELDUNGEN_KARTE.laden(); aus.push(n()); return aus; }), [5, 2, 2, 3, 0, 0, 3]);
    assert.equal(await p.evaluate(async () => { const a = MELDUNGEN.liste; let los; MELDUNGEN.liste = () => new Promise(ok => { los = () => ok([]); }); const alt = MELDUNGEN_KARTE.laden(); MELDUNGEN.liste = a; await MELDUNGEN_KARTE.laden(); los(); await alt; return MELDUNGEN_KARTE._stand().fc.features.length; }), 3, 'älteres Lesen überschreibt kein neueres');
    /* nachgeholte Fläche und Texte derselben Fassung sind ein neuer Stand */
    assert.equal(await p.evaluate(async () => { const db = await new Promise(ok => { const r = indexedDB.open('fieldterminal.meldungen'); r.onsuccess = () => ok(r.result); }), aendern = async fn => { const tx = db.transaction('meldungen', 'readwrite'), s = tx.objectStore('meldungen'), r = s.get('NINA-DWD|dwd.b'); r.onsuccess = () => { const m = r.result; window.__alt = window.__alt || structuredClone(m); s.put(fn(m)); }; await new Promise(ok => { tx.oncomplete = ok; }); await MELDUNGEN_KARTE.laden(); };
      await aendern(m => Object.assign(m, { geoVersion: null, geoFolge: 1 })); const a = MELDUNGEN_KARTE.daten(); await aendern(m => { m.geoFolge = 2; m.geo.coordinates[0][0][0] = [8.4, 49]; m.geo.coordinates[0][0][4] = [8.4, 49]; return m; }); const b = MELDUNGEN_KARTE.daten(); await aendern(m => Object.assign(m, { geo: null })); const text = MELDUNGEN_KARTE.standText(); await aendern(() => window.__alt); db.close(); return a !== b && /8\.4/.test(JSON.stringify(b)) && /ohne Fläche: 1/.test(text); }), true);

    /* ---- C ---- */
    await flug(49.5, 9, 7.5); await klick([49.5, 8.25]); assert.equal(await p.locator('#k-v2-meldung').isVisible(), true); assert.match(await p.locator('#k-v2-meldung').innerText(), /Meldung[\s\S]*Warnung a[\s\S]*hoch[\s\S]*Gebiet dwd\.a/);
    await klick([49.5, 8.75]); assert.match(await p.locator('#k-v2-meldung').innerText(), /2 Meldungen an dieser Stelle[\s\S]*Warnung a[\s\S]*Warnung b/); await klick([48.6, 8.2]); assert.equal(await p.locator('#k-v2-meldung').isVisible(), false, 'Klick daneben schließt');
    await p.click('#k-v2-werkzeug-pin'); await klick([49.5, 8.25]); await p.waitForFunction(() => PROFIL.pins.length === 1); assert.equal(await p.locator('#k-v2-meldung').isVisible(), false, 'Werkzeuge gehen vor');
    await p.evaluate(() => karteWaehlen(null, false)); await p.waitForTimeout(200); await klick([49.5, 8.25]); assert.equal(await p.locator('#k-auswahl').isVisible(), true, 'eigener Pin vor Meldung'); assert.equal(await p.locator('#k-v2-meldung').isVisible(), false);
    const pin = await p.evaluate(() => PROFIL.pins[0].id); await p.evaluate(() => karteWaehlen(null, false));

    /* ---- D ---- */
    await p.evaluate(() => { document.querySelector('#k-v2-legende').open = true; }); await p.click('#k-v2-meldungen-natur'); await p.waitForFunction(() => MELDUNGEN_KARTE._stand().fc.features.length === 5); assert.ok(!(await laden()).includes('USGS|u3'), 'älter als drei Tage');
    assert.deepEqual(await p.evaluate(() => MELDUNGEN_KARTE._stand().fc.features.filter(f => f.properties.k.startsWith('USGS')).map(f => [f.properties.k, f.properties.s, f.properties.alt])), [['USGS|u2', 2, true], ['USGS|u1', 2, false]]);
    await flug(36, 140, 5); await klick([36, 140]); assert.match(await p.locator('#k-v2-meldung').innerText(), /M 6\.4 - u1/);
    await p.click('#k-v2-meldungen-natur'); await p.waitForFunction(() => MELDUNGEN_KARTE._stand().fc.features.length === 3); await p.waitForFunction(() => document.querySelector('#k-v2-meldung').hidden);
    await p.evaluate(t => MELDUNGEN._uhr(() => t), T + 6 * STD); assert.deepEqual(await laden(), [], 'abgelaufene Warnungen verschwinden'); await p.evaluate(() => MELDUNGEN._uhr()); assert.equal((await laden()).length, 3);
    await p.evaluate(() => MELDUNGEN.freigabeSetzen(false)); assert.deepEqual(await laden(), [], 'ohne Freigabe keine Ebene'); await p.evaluate(() => MELDUNGEN.freigabeSetzen(true)); await laden();

    /* ---- E ---- */
    await p.click('#nav-akten'); await p.click('#ak-reiter-meldungen'); await p.selectOption('#mld-thema', 'natur'); await p.click('#mld-liste button:has-text("u2")'); await p.click('#mld-karte');
    await p.waitForFunction(() => STATE.ui.modul === 'karte' && KARTE_V2_DEV.adapter()?.ready() && !document.querySelector('#k-v2-meldung').hidden); assert.match(await p.locator('#k-v2-meldung').innerText(), /u2/); assert.equal(await p.evaluate(() => MELDUNGEN.karte('natur')), true);
    const mitte = await p.evaluate(() => KARTE_V2_DEV.adapter().camera().center); assert.ok(Math.abs(mitte[0] + 70) < .01 && Math.abs(mitte[1] + 30) < .01);
    await p.click('#k-v2-meldung .mld-karte button'); await p.waitForFunction(() => STATE.ui.modul === 'akten' && /u2/.test(document.querySelector('#mld-detail h3')?.textContent || ''));
    await p.selectOption('#mld-thema', 'warnung'); await p.click('#mld-liste button:has-text("Warnung c")'); await p.click('#mld-karte'); await p.waitForFunction(() => STATE.ui.modul === 'karte' && KARTE_V2_DEV.adapter()?.ready() && /Warnung c/.test(document.querySelector('#k-v2-meldung').textContent));
    const sicht = await p.evaluate(() => { const a = KARTE_V2_DEV.adapter(), c = document.querySelector('#k-v2-map canvas'), e = [a.project([52, 12]), a.project([53, 13])]; return e.every(q => q.x > 0 && q.y > 0 && q.x < c.clientWidth && q.y < c.clientHeight) && Math.abs(e[0].x - e[1].x) > 100; }); assert.equal(sicht, true, 'Fläche passt ins Bild');

    /* ein noch gewählter eigener Pin steht dem ausdrücklichen Weg aus der Ablage nicht im Weg */
    await p.evaluate(id => karteWaehlen(id, false), pin); await p.click('#nav-akten'); assert.equal(await p.evaluate(() => VIEW.karte.auswahl), pin); await p.click('#mld-liste button:has-text("Warnung c")'); await p.click('#mld-karte'); await p.waitForFunction(() => STATE.ui.modul === 'karte' && KARTE_V2_DEV.adapter()?.ready() && !document.querySelector('#k-v2-meldung').hidden && /Warnung c/.test(document.querySelector('#k-v2-meldung').textContent));

    /* ---- F ---- */
    await p.click('#nav-profil'); await karte(); await p.waitForTimeout(300); await klick([52.5, 12.5]); assert.match(await p.locator('#k-v2-meldung').innerText(), /Warnung c/, 'nach Modulwechsel wieder da');
    await p.evaluate(() => { karteOnlineFreigabeWaehlen(true); }); await p.click('#k-v2-luftbild'); await p.waitForTimeout(700); await p.click('#k-v2-leer'); await p.waitForTimeout(500); await p.waitForFunction(() => KARTE_V2_DEV.adapter()?.ready()); await klick([52.9, 12.5]); assert.match(await p.locator('#k-v2-meldung').innerText(), /Warnung c/, 'nach Kartenwechsel wieder da');

    /* ---- G ---- */
    const g = await p.evaluate(async () => {
      const db = await new Promise(ok => { const r = indexedDB.open('fieldterminal.meldungen'); r.onsuccess = () => ok(r.result); }), tx = db.transaction('meldungen', 'readwrite'), s = tx.objectStore('meldungen'), t = Date.now();
      for (let i = 0; i < 400; i++) s.put({ k: 'NINA-LHP|x' + i, quelle: 'NINA-LHP', thema: 'warnung', id: 'x' + i, titel: 'X' + i, anriss: '', link: null, zeit: t - i * 1000, abruf: t, geo: { type: 'MultiPolygon', coordinates: [[[[10, 50], [11, 50], [11, 51], [10, 50]]]] }, schwere: null, bis: null, beendet: null, version: '1', geoVersion: '1' });
      await new Promise(ok => { tx.oncomplete = ok; }); db.close(); await MELDUNGEN_KARTE.laden(); return [MELDUNGEN_KARTE._stand().fc.features.length, MELDUNGEN_KARTE._stand().fc.features.at(-1).properties.k, document.querySelector('#k-v2-meldungen-stand').textContent];
    });
    assert.equal(g[0], 300); assert.equal(g[1], 'NINA-DWD|dwd.c'); assert.match(g[2], /300 von 40\d Meldungen dargestellt/);
    await p.evaluate(async id => { const x = PROFIL.pins.find(y => y.id === id); window.__pin = !!x; }, pin); assert.equal(await p.evaluate(() => PROFIL.pins.length), 1, 'Meldungen erzeugen keine Pins');
    assert.equal(await p.evaluate(() => JSON.stringify([PROFIL.zonen, VIEW.karte.ebenen])), JSON.stringify(JSON.parse(vorher).slice(1))); assert.ok(!(await p.evaluate(() => JSON.stringify(PROFIL))).includes('NINA-DWD'), 'nichts im Profil');
    /* defekte Quelle der Meldungen darf die Karte nicht in den Rückfall schicken */
    assert.equal(await p.evaluate(async () => {
      const el = document.createElement('div'); el.style.cssText = 'width:300px;height:200px'; document.body.append(el);
      const map = new maplibregl.Map({ container: el, style: { version: 8, sources: {}, layers: [] } }), f = [], g = []; await new Promise(ok => map.on('load', ok));
      const a = KARTE_V2_RENDERER.adapter(map, { installNow: true, onError: (...x) => f.push(x), onMeldungen: x => g.push(x) }), m = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { k: 'x', s: 0, alt: false }, geometry: { type: 'Point', coordinates: [0, 0] } }] };
      a.setData({}, { meldungen: m }); map.fire('error', { sourceId: 'shadow-v2-meldungen', error: Error('defekt') }); a.setData({}, { meldungen: m }); const eins = f.length + ':' + a.ready() + ':' + g.join();
      a.unmount(); const rest = Object.keys(map.getStyle().sources).length; const c = KARTE_V2_RENDERER.adapter(map, { installNow: true, onError: (...x) => f.push(x) });
      map.fire('error', { sourceId: 'shadow-v2-punkte', error: Error('defekt') }); const zwei = f.length; c.unmount(); map.remove(); el.remove(); return [eins, rest, zwei].join(' ');
    }), '0:true:true,false 0 1');
    assert.deepEqual(await p.evaluate(async () => { const vor = MELDUNGEN_KARTE.daten().features.length, l = MELDUNGEN.leeren(), sofort = MELDUNGEN_KARTE.daten().features.length; await l; await MELDUNGEN_KARTE.laden(); return [vor, sofort, MELDUNGEN_KARTE.daten().features.length]; }), [300, 0, 0], 'Leeren wirkt sofort');
    assert.equal(await p.evaluate(() => KARTE_V2_DEV.rueckfall), false); assert.deepEqual(fehler, []);
    console.log('Meldungen M3: Vorgaben, Klick, Vorrang, Schalter, Ablauf, Wege, Kartenwechsel und Grenzen bestätigt');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
