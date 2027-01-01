'use strict';
/* Meldungen M2 (docs/meldungen.md): Bereich "Meldungen" der Ablage und Reiter im Profil. Alle Antworten sind erfunden; kein Anbieter wird
   abgerufen. A: Freigabe, B: Filter und Suche, C: Detail und fremder Text, D: Nachladen, E: Fallzuordnung, F: Profil, G: Produktionsstart. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { APP, APP_PRODUCTION } = require('./_pfad');
const PW = 'pw-test-123', KOPF = '<?xml version="1.0" encoding="UTF-8"?>', STD = 3600000, T = Date.now();
const item = (id, titel, t, mehr = '', link = 'https://a.example/' + id) => `<item><guid isPermaLink="false">${id}</guid><title>${titel}</title><link>${link}</link><pubDate>${new Date(t).toUTCString()}</pubDate>${mehr}</item>`;
const rss = items => KOPF + '<rss version="2.0"><channel><title>K</title><link>https://k.example/</link>' + items.join('') + '</channel></rss>';
const W1 = 'dwd.2.49.0.0.276.0.DWD.PVW.1.a', cap = JSON.stringify({ info: [{ language: 'de-DE', description: 'Sturmböen über 800 m', instruction: 'Fenster schließen', senderName: 'DWD', area: [{ areaDesc: 'Stadt Testheim' }] }] });
const geo = JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[8, 49], [9, 49], [9, 50], [8, 49]]] } }] });
const warnung = [{ id: W1, version: 1, startDate: new Date(T - 100 * STD).toISOString(), expiresDate: new Date(T + 5 * STD).toISOString(), severity: 'Severe', type: 'Alert', i18nTitle: { de: 'Warnung vor Sturm' } }];
(async () => {
  const b = await chromium.launch();
  try {
    const feeds = {
      DLF: rss([item('d1', 'Haushalt beschlossen', T - STD, '<description>Der Anriss zum Haushalt</description>'), item('d2', 'Gemeinsame Lage', T - 2 * STD, '', 'https://a.example/gemeinsam'), item('d3', 'Vier Tage alt', T - 96 * STD),
        item('d4', '&lt;img src=x onerror="window.boese=1"&gt;Fremdtext &lt;script&gt;window.boese=1&lt;/script&gt;', T - 3 * STD, '<description>&lt;a href="javascript:window.boese=1"&gt;Klick&lt;/a&gt;</description>', 'javascript:window.boese=1')]),
      BUNDESPOLIZEI: rss([item('b1', 'Gemeinsame Lage', T - 2 * STD - 1000, '', 'https://a.example/gemeinsam')]),
      HEISE: KOPF + '<feed xmlns="http://www.w3.org/2005/Atom">' + Array.from({ length: 130 }, (_, i) => `<entry><id>h${i}</id><title>Lücke ${i}</title><link href="https://a.example/h${i}"/><updated>${new Date(T - 4 * STD - i * 1000).toISOString()}</updated></entry>`).join('') + '</feed>',
      'NINA-DWD': JSON.stringify(warnung) };
    const cors = { 'Access-Control-Allow-Origin': 'null', 'Access-Control-Allow-Headers': 'Content-Type, X-Shadow-Token' };
    async function oeffnen(cx, app, anfragen) {
      await cx.route(/^https?:/, async r => {
        const q = r.request();
        if (!/^http:\/\/127\.0\.0\.1:\d+\/db$/.test(q.url())) return r.abort();
        if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
        const d = q.postDataJSON();
        if (d.op !== 'feed') return d.name === 'anwesend' ? undefined : r.fulfill({ status: 200, headers: cors, json: { ok: true, entries: [], next: null } });
        anfragen.push(d);
        const a = d.detail === 'geo' ? geo : d.detail === 'text' ? cap : feeds[d.id];
        return r.fulfill({ status: 200, headers: cors, json: a ? { ok: true, text: a, fetched: new Date().toISOString() } : { error: 'Server meldet 503' } }).catch(() => {});
      });
      const p = await cx.newPage(); p.setDefaultTimeout(20000); p.fehler = []; p.on('pageerror', e => p.fehler.push(e.message));
      await p.goto(app + '#db=45678.' + 'x'.repeat(43));
      await p.fill('#gate-pw', PW); if (await p.isVisible('#gate-pw2')) await p.fill('#gate-pw2', PW); await p.click('#gate-go');
      await p.waitForFunction(() => typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !!STATE && !document.body.classList.contains('locked') && typeof mldAblage === 'function');
      await p.evaluate(() => MELDUNGEN._takt(false));
      return p;
    }
    const cx = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1366, height: 768 } }), anfragen = [], p = await oeffnen(cx, APP, anfragen);
    const titel = () => p.locator('#mld-liste .mld-titel').allTextContents(), ruhe = () => p.evaluate(async () => { await mldLaden(); });
    const waehle = async (id, wert) => { await p.selectOption('#' + id, wert); await ruhe(); };

    /* ---- A: Freigabe ---- */
    await p.click('#nav-akten'); await p.click('#ak-reiter-meldungen');
    assert.equal(await p.locator('#mld-liste').count(), 0); assert.match(await p.locator('.panel').first().innerText(), /Netzadresse dieses Anschlusses/);
    await p.waitForTimeout(200); assert.equal(anfragen.length, 0, 'Öffnen des Bereichs ruft nichts ab'); assert.equal(await p.evaluate(async () => (await indexedDB.databases()).some(d => d.name === 'fieldterminal.meldungen')), false);
    await p.click('#mld-einschalten'); await p.waitForFunction(() => !MELDUNGEN.laeuft() && document.querySelectorAll('#mld-liste .mld-titel').length > 20);
    assert.ok(anfragen.length > 50); assert.match(await p.locator('#mld-stand').innerText(), /^Letzter Abruf .*Ohne aktuellen Stand: /);

    /* ---- B: Filter und Suche ---- */
    await ruhe();
    assert.deepEqual((await titel()).slice(0, 2), ['Haushalt beschlossen', 'Gemeinsame Lage']); assert.equal((await titel()).length, 100);
    assert.equal((await titel()).filter(t => t === 'Gemeinsame Lage').length, 1, 'gleiche Adresse nur einmal'); assert.match(await p.locator('#mld-liste li').nth(1).innerText(), /Deutschlandfunk, Bundespolizeipräsidium/);
    await p.click('#mld-weitere'); await p.waitForFunction(() => document.querySelectorAll('#mld-liste .mld-titel').length > 130); assert.equal(await p.locator('#mld-weitere').count(), 0);
    assert.ok(!(await titel()).includes('Vier Tage alt')); await waehle('mld-thema', 'nachrichten'); await waehle('mld-zeitraum', '168'); assert.equal((await titel()).at(-1), 'Vier Tage alt');
    assert.ok(!(await p.locator('#mld-quelle option').allTextContents()).includes('heise Security Alerts'), 'Quellen passend zum Thema');
    await waehle('mld-zeitraum', '72'); await waehle('mld-quelle', 'DLF'); await waehle('mld-thema', 'warnung'); assert.equal(await p.locator('#mld-quelle').inputValue(), '', 'unpassende Quelle entfällt');
    assert.deepEqual(await titel(), ['Warnung vor Sturm'], 'geltende Warnung trotz Beginn vor vier Tagen'); assert.equal(await p.locator('#mld-zeitraum').count(), 0);
    await p.click('#mld-liste button:has-text("Warnung vor Sturm")'); assert.match(await p.locator('#mld-bestaetigt').innerText(), /^Zuletzt von der Quelle bestätigt: [\d.]+ [\d:]+Z\.$/);
    { const alt = feeds['NINA-DWD']; feeds['NINA-DWD'] = JSON.stringify([{ error: 'x' }]); await p.evaluate(() => mldAbrufen()); assert.match(await p.locator('#mld-bestaetigt').innerText(), /bestätigt: .*kann inzwischen geändert oder aufgehoben sein/); assert.deepEqual(await titel(), ['Warnung vor Sturm'], 'Störung ist keine Entwarnung'); assert.match(await p.locator('#mld-stand').innerText(), /Ohne aktuellen Stand: [^·]*\((?:DWD|MoWaS|LHP|NINA)\)/); feeds['NINA-DWD'] = alt; await p.evaluate(() => mldAbrufen()); }
    /* vier Zustände: Brücke getrennt, Ablauf ohne Aufhebung, Ende; Zeile und Detail gleich */
    { const zu = async () => { await ruhe(); return [(await p.locator('#mld-liste .mld-neben').first().innerText()).replace(/\s+/g, ' '), /Zustand\s+([^\n]+)/i.exec(await p.locator('#mld-detail').innerText())[1]]; };
      let z = await zu(); assert.doesNotMatch(z[0], /bestätigt|beendet|abgelaufen/); assert.equal(z[1], 'gilt');
      await p.evaluate(() => { window.__b = window.terminalBrueckenAdresse; window.terminalBrueckenAdresse = () => null; }); z = await zu(); assert.match(z[0], /nicht aktuell bestätigt · /); assert.equal(z[1], 'nicht aktuell bestätigt'); assert.match(await p.locator('#mld-bestaetigt').innerText(), /kann inzwischen geändert/); await p.evaluate(() => { window.terminalBrueckenAdresse = window.__b; });
      await waehle('mld-thema', ''); await waehle('mld-zeitraum', ''); await p.fill('#mld-text', 'Sturm'); await p.evaluate(s => { window.__d = Date.now; Date.now = () => window.__d() + s; }, 6 * STD); z = await zu(); assert.match(z[0], /abgelaufen · /); assert.equal(z[1], 'abgelaufen'); await p.evaluate(() => { Date.now = window.__d; }); await p.fill('#mld-text', ''); await waehle('mld-zeitraum', '72'); await waehle('mld-thema', 'warnung'); }
    /* nachgeholter Text derselben Fassung erscheint im offenen Detail, begonnene Eingaben bleiben */
    await p.click('#mld-liste button:has-text("Warnung vor Sturm")'); await p.click('#mld-zuordnen'); await p.selectOption('#mld-fall', '__neu'); await p.fill('#mld-titel', 'Halb fertig'); await p.fill('#mld-notiz', 'begonnen');
    await p.evaluate(async () => { const db = await new Promise(ok => { const r = indexedDB.open('fieldterminal.meldungen'); r.onsuccess = () => ok(r.result); }), tx = db.transaction('meldungen', 'readwrite'), s = tx.objectStore('meldungen'), r = s.openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return; if (c.value.quelle === 'NINA-DWD') c.update(Object.assign(c.value, { geoVersion: null, geoFolge: 3, text: 'Berichtigter Warntext' })); c.continue(); }; await new Promise(ok => { tx.oncomplete = ok; }); db.close(); }); await ruhe();
    await p.waitForFunction(() => /Berichtigter Warntext/.test(document.querySelector('#mld-detail').textContent));   /* ein zweites Nachladen kann das erste überholen */ assert.deepEqual([await p.inputValue('#mld-fall'), await p.inputValue('#mld-titel'), await p.isDisabled('#mld-titel'), await p.inputValue('#mld-notiz')], ['__neu', 'Halb fertig', false, 'begonnen']); await p.click('#mld-zuordnen');
    await waehle('mld-thema', ''); await p.fill('#mld-text', 'haushalt anriss'); await p.waitForFunction(() => document.querySelectorAll('#mld-liste .mld-titel').length === 1);
    assert.equal(await p.evaluate(() => document.activeElement.id), 'mld-text'); assert.deepEqual(await titel(), ['Haushalt beschlossen']);
    await p.fill('#mld-text', 'gibtesnicht'); await p.waitForFunction(() => /Keine Meldungen für diese Auswahl/.test(document.querySelector('#mld-liste').textContent)); await p.fill('#mld-text', ''); await ruhe();

    /* ---- C: Detail ---- */
    await p.click('#mld-liste button:has-text("Haushalt beschlossen")');
    assert.match(await p.locator('#mld-detail').innerText(), /Haushalt beschlossen[\s\S]*Deutschlandfunk[\s\S]*Der Anriss zum Haushalt/);
    assert.deepEqual(await p.locator('#mld-original').evaluate(a => [a.href, a.target, a.rel]), ['https://a.example/d1', '_blank', 'noopener noreferrer']);
    await p.keyboard.press('ArrowDown'); assert.match(await p.locator('#mld-detail h3').innerText(), /Gemeinsame Lage/); await p.keyboard.press('Home'); assert.match(await p.locator('#mld-detail h3').innerText(), /Haushalt/);
    await p.evaluate(() => { window.boese = 0; }); await p.click('#mld-liste button:has-text("Fremdtext")'); await p.waitForTimeout(100);
    assert.equal(await p.locator('#mld-original').count(), 0, 'keine Adresse außer http(s)'); assert.equal(await p.locator('#mld-detail img, #mld-detail script, #mld-liste img').count(), 0); assert.equal(await p.evaluate(() => window.boese), 0);

    /* ---- D: Nachladen hält Auswahl, Scrollposition und begonnene Eingaben ---- */
    await p.click('#mld-liste button:has-text("Haushalt beschlossen")'); await p.click('#mld-zuordnen'); await p.fill('#mld-notiz', 'begonnen'); await p.evaluate(() => { document.querySelector('#mld-liste').scrollTop = 200; });
    feeds.DLF = feeds.DLF.replace('<item>', item('d9', 'Neu eingetroffen', T - 1000) + '<item>');
    await p.evaluate(() => mldAbrufen()); await p.waitForFunction(() => [...document.querySelectorAll('#mld-liste .mld-titel')].some(e => e.textContent === 'Neu eingetroffen'));
    assert.equal(await p.inputValue('#mld-notiz'), 'begonnen'); assert.equal(await p.locator('#mld-liste').evaluate(e => e.scrollTop), 200); assert.match(await p.locator('#mld-liste [aria-current]').innerText(), /Haushalt/);

    /* ---- E: Fallzuordnung ---- */
    const n = () => p.evaluate(() => ({ faelle: PROFIL.recherche.faelle.length, fassungen: PROFIL.recherche.fassungen.length, eingang: akEingangSichtbar(akEingangLesen()).length }));
    await p.click('#mld-speichern'); assert.match(await p.locator('#sys-msg').textContent(), /Dossier und einen Fall/); assert.deepEqual(await n(), { faelle: 0, fassungen: 0, eingang: 0 }); assert.equal(await p.inputValue('#mld-notiz'), 'begonnen');
    const fuelle = async () => { await p.selectOption('#mld-fall', '__neu'); await p.fill('#mld-titel', 'Haushaltsfall'); await p.selectOption('#mld-dossier', 'P-0004'); await p.fill('#mld-notiz', 'Notiz M2'); await p.click('#mld-speichern'); await p.waitForFunction(() => !MLD_UI.arbeit && !AK_EINGANG.arbeit); };
    await p.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === PROFIL_KEY) throw Error('quota'); return window.__set.call(this, k, v); }; });
    await fuelle(); assert.deepEqual(await n(), { faelle: 0, fassungen: 0, eingang: 1 }, 'gescheiterte Zuordnung lässt das Blatt im Eingang');
    await p.evaluate(() => { Storage.prototype.setItem = window.__set; });
    await p.waitForSelector('#mld-notiz'); await fuelle(); assert.deepEqual(await n(), { faelle: 1, fassungen: 1, eingang: 0 }, 'zweiter Versuch verwendet dasselbe Blatt');
    const blatt = await p.evaluate(async () => { const f = PROFIL.recherche.fassungen[0]; return { name: f.dateiname, text: await (await RIDB.get(f.anhang)).text(), notiz: PROFIL.recherche.quellen[0].notiz, dossier: PROFIL.recherche.beobachtungen[0].dossiers[0], hash: f.hash === await rchHash(await RIDB.get(f.anhang)) }; });
    assert.match(blatt.name, /^meldung-dlf-\d{4}-\d\d-\d\d-[0-9a-f]{8}\.txt$/); assert.deepEqual([blatt.notiz, blatt.dossier, blatt.hash], ['Notiz M2', 'P-0004', true]);
    for (const t of ['Haushalt beschlossen', 'Deutschlandfunk', 'https://a.example/d1', 'Kennung:        d1']) assert.ok(blatt.text.includes(t), t); assert.ok(!blatt.text.includes('Anriss'), 'kein Text der Quelle im Fall');
    await p.waitForSelector('#mld-zugeordnet:not([hidden])'); assert.match(await p.locator('#mld-zugeordnet').innerText(), /Haushaltsfall/); assert.match(await p.locator('#sys-msg').textContent(), /Meldung dem Fall zugeordnet/);
    /* Der Hinweis auf den Fall folgt der Lesbarkeit der Unterlage: gesperrtes Dossier, weder Titel noch Andeutung; auch bei offenem Detail */
    const hinweis = () => p.evaluate(() => { mldZeichnen(); const e = document.querySelector('#mld-zugeordnet'); return e.hidden ? '' : e.textContent; });
    await p.evaluate(() => { window.__gesperrt = dossierGesperrt; window.dossierGesperrt = x => (x && x.id === 'P-0004') || window.__gesperrt(x); }); assert.equal(await hinweis(), ''); assert.ok(!(await p.locator('#mld-detail').textContent()).includes('Haushaltsfall'));
    await p.evaluate(() => { const b = PROFIL.recherche.beobachtungen[0]; b.dossiers.unshift('P-0001'); }); assert.equal(await hinweis(), '', 'ein gesperrtes von zwei Dossiers genügt');
    await p.evaluate(() => { PROFIL.recherche.beobachtungen[0].dossiers.shift(); window.dossierGesperrt = window.__gesperrt; }); assert.match(await hinweis(), /Haushaltsfall/);
    await p.evaluate(() => { window.__b = PROFIL.recherche.beobachtungen; PROFIL.recherche.beobachtungen = []; }); assert.equal(await hinweis(), '', 'Fassung ohne Unterlage'); await p.evaluate(() => { PROFIL.recherche.beobachtungen = window.__b; });
    /* Formular: bleibt bei ausgeblendeter Meldung, schließt bei verlorener; Zuordnung nur des gezeigten, noch vorhandenen Stands */
    const auf = async () => { await ruhe(); await p.click('#mld-liste button:has-text("Gemeinsame Lage")'); if (!(await p.locator('#mld-notiz').count())) await p.click('#mld-zuordnen'); await p.fill('#mld-notiz', 'zweite'); }, zweiter = async vor => { await p.selectOption('#mld-fall', '__neu'); await p.fill('#mld-titel', 'Zweiter'); await p.selectOption('#mld-dossier', 'P-0004'); if (vor) await p.evaluate(vor); else await p.click('#mld-speichern'); await p.waitForFunction(() => !MLD_UI.arbeit && !AK_EINGANG.arbeit); };
    await auf(); await p.fill('#mld-text', 'gibtesnicht'); await p.waitForFunction(() => /Keine Meldungen/.test(document.querySelector('#mld-liste').textContent)); assert.equal(await p.inputValue('#mld-notiz'), 'zweite'); await p.fill('#mld-text', '');
    await ruhe(); const bestand = await n();
    await p.evaluate(() => { window.__hole = MELDUNGEN.hole; MELDUNGEN.hole = async k => Object.assign(await window.__hole(k), { titel: 'Berichtigte Lage' }); }); await zweiter(); assert.match(await p.locator('#sys-msg').textContent(), /inzwischen geändert/); assert.deepEqual(await n(), bestand); await p.evaluate(() => { MELDUNGEN.hole = window.__hole; });
    await auf(); await zweiter(() => { MELDUNGEN._uhr(() => Date.now() + 40 * 86400000); document.querySelector('#mld-form form').requestSubmit(); }); await p.waitForFunction(() => /nicht mehr im Bestand/.test(document.querySelector('#sys-msg').textContent) && !document.querySelector('#mld-form form')); assert.deepEqual(await n(), bestand, 'abgelaufene Meldung wird nicht zugeordnet'); await p.evaluate(() => MELDUNGEN._uhr());
    await auf(); await p.evaluate(() => { MELDUNGEN.waehlen(['DLF', 'BUNDESPOLIZEI'], false); }); await p.waitForFunction(() => !document.querySelector('#mld-form form')); assert.equal(await p.evaluate(() => MLD_UI.zuordnen), false); await p.evaluate(() => MELDUNGEN.waehlen(['DLF', 'BUNDESPOLIZEI'], true)); await ruhe();
    /* Blatt eines gescheiterten Versuchs mit anderem Inhalt wird nicht untergeschoben */
    await p.evaluate(async () => { const m = (await MELDUNGEN.liste({ gewaehlt: true })).find(x => x.titel === 'Gemeinsame Lage'); m.titel = 'Alter Titel'; window.__schluessel = await akEingangAblegen(new File([mldBlatt(m)], mldDateiname(m), { type: 'text/plain' })); });
    assert.equal(await p.evaluate(() => akEingangLesen().some(x => x.anhang === window.__schluessel)), true, 'Schlüssel des erzeugten Eintrags'); await auf(); await zweiter();
    assert.equal(await p.evaluate(async () => { const f = PROFIL.recherche.fassungen.at(-1); return f.anhang !== window.__schluessel && (await (await RIDB.get(f.anhang)).text()).includes('Titel:          Gemeinsame Lage'); }), true);
    await p.evaluate(async () => { await akEingangLoeschen(akEingangLesen().find(x => x.anhang === window.__schluessel)); }); assert.deepEqual(await n(), { faelle: 2, fassungen: 2, eingang: 0 });
    await p.click('#mld-liste button:has-text("Haushalt beschlossen")');
    /* gesperrte Dossiers stehen nicht zur Auswahl */
    assert.equal(await p.evaluate(() => { const e = entitaet('P-0004'), alt = window.dossierGesperrt; try { window.dossierGesperrt = x => x === e || alt(x); return akZuordnungsfelder('t')[2].querySelectorAll('option[value="P-0004"]').length; } finally { window.dossierGesperrt = alt; } }), 0);
    await p.click('#ak-reiter-eingang'); assert.equal(await p.locator('#ak-eingang-datei').count(), 1);

    /* ---- F: Profil ---- */
    await p.click('#ak-reiter-meldungen'); await p.click('#mld-auswahl'); await p.waitForFunction(() => /24|Minuten/.test(document.querySelector('small[data-mld="DLF"]')?.textContent || ''));
    assert.equal(await p.locator('#mld-schalter').isChecked(), true); assert.match(await p.locator('small[data-mld]').filter({ hasText: 'Server meldet 503' }).first().innerText(), /503/);
    await p.waitForFunction(() => document.querySelectorAll('#mld-protokoll tbody tr').length >= 20);
    await p.click('#mld-q-DLF'); assert.equal(await p.evaluate(() => MELDUNGEN.gewaehlt('DLF')), false); await p.click('#mld-keine-cyber'); assert.equal(await p.evaluate(() => MELDUNGEN.gewaehlt('HEISE')), false); assert.equal(await p.locator('#mld-q-HEISE').isChecked(), false);
    await p.click('#nav-akten'); await ruhe(); assert.ok(!(await titel()).some(t => /Haushalt|Lücke/.test(t)), 'abgewählte Quellen erscheinen nicht');
    await p.click('#mld-auswahl'); await p.click('#mld-alle-cyber'); assert.equal(await p.evaluate(() => MELDUNGEN.gewaehlt('HEISE')), true);
    await p.click('#mld-schalter'); const vorher = anfragen.length; assert.equal(await p.evaluate(() => MELDUNGEN.freigegeben()), false); assert.equal(await p.locator('#mld-profil-abrufen').isDisabled(), true);
    await p.click('#nav-akten'); assert.equal(await p.locator('#mld-einschalten').count(), 1); await p.waitForTimeout(200); assert.equal(anfragen.length, vorher, 'nach dem Ausschalten kein Abruf');
    await p.click('#mld-auswahl'); await p.click('#mld-leeren'); await p.getByRole('button', { name: 'Leeren', exact: true }).click(); await p.waitForFunction(() => /geleert/.test(document.querySelector('#sys-msg').textContent));
    assert.equal(await p.evaluate(async () => (await MELDUNGEN.liste({})).length), 0); assert.equal((await n()).fassungen, 2, 'zugeordnete Blätter bleiben');
    /* keine Kennzeichnung nach außen und schmale Fenster ohne Querlauf */
    assert.doesNotMatch(await p.locator('main, body').first().innerText(), /Simulation|inszeniert|Fiktion/i); await p.click('#mld-schalter'); await p.click('#nav-akten'); await p.waitForFunction(() => !MELDUNGEN.laeuft() && document.querySelector('#mld-liste button'));
    for (const width of [1366, 1024, 760, 390]) { await p.setViewportSize({ width, height: 768 }); assert.ok(await p.locator('#mld-liste').evaluate(e => e.closest('.panel').scrollWidth <= e.closest('.panel').clientWidth + 1), 'Querlauf bei ' + width); }
    assert.deepEqual(p.fehler, []); await cx.close();

    /* ---- G: Produktionsstart (Profilformat mit ausgelagerten Dateien) ---- */
    const c2 = await b.newContext({ reducedMotion: 'reduce' }), q = await oeffnen(c2, APP_PRODUCTION, []);
    await q.click('#nav-akten'); await q.click('#ak-reiter-meldungen'); await q.click('#mld-einschalten'); await q.waitForFunction(() => !MELDUNGEN.laeuft() && document.querySelectorAll('#mld-liste .mld-titel').length > 20);
    assert.equal(await q.evaluate(() => PROFIL.v), 3); await q.click('#mld-liste button:has-text("Haushalt beschlossen")'); await q.click('#mld-zuordnen'); await q.selectOption('#mld-fall', '__neu'); await q.fill('#mld-titel', 'Fall G'); await q.selectOption('#mld-dossier', 'P-0004'); await q.click('#mld-speichern');
    await q.waitForSelector('#mld-zugeordnet:not([hidden])'); assert.match(await q.locator('#mld-zugeordnet').innerText(), /Fall G/);
    await q.evaluate(() => { window.__g = dossierGesperrt; window.dossierGesperrt = x => (x && x.id === 'P-0004') || window.__g(x); mldZeichnen(); }); assert.equal(await q.locator('#mld-zugeordnet').textContent(), ''); await q.evaluate(() => { window.dossierGesperrt = window.__g; });
    assert.equal(await q.evaluate(async () => (await (await RIDB.get(PROFIL.recherche.fassungen[0].anhang)).text()).includes('https://a.example/d1')), true);
    await q.reload(); await q.fill('#gate-pw', PW); await q.click('#gate-go'); await q.waitForFunction(() => APP_BEREIT && !document.body.classList.contains('locked')); assert.equal(await q.evaluate(() => PROFIL.recherche.fassungen.length), 1, 'nach Neustart erhalten');
    assert.deepEqual(q.fehler, []);
    console.log('Meldungen M2: Freigabe, Filter, Detail, Nachladen, Fallzuordnung, Profil und Produktionsstart bestätigt');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
