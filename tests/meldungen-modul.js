'use strict';
/* Meldungen M1 (docs/meldungen.md): Lesen, Speicher, Freigabe und Takt im echten Browser. Alle Antworten sind hier erfunden;
   kein Anbieter wird abgerufen. A: Leser, B: Freigabe, C: Lauf über die Brücke, D: ohne Brücke, E: Last, F: zwei Fenster. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { APP } = require('./_pfad');
let uhrzeit = null;   /* Uhr der Seite; die Brücke nennt immer einen Abrufzeitpunkt */
const PW = 'pw-test-123', KOPF = '<?xml version="1.0" encoding="UTF-8"?>';
const rfc = t => new Date(t).toUTCString();
const rss = (items, ns = '') => KOPF + '<rss version="2.0" ' + ns + '><channel><title>Kanal</title><link>https://k.example/</link>' + items.join('') + '</channel></rss>';
const item = (id, titel, t, mehr = '') => `<item><guid isPermaLink="false">${id}</guid><title>${titel}</title><link>https://a.example/${id}</link><pubDate>${rfc(t)}</pubDate>${mehr}</item>`;
const quadrat = (x, y) => JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[x, y], [x + 1, y], [x + 1, y + 1], [x, y]]] } }] });
(async () => {
  const b = await chromium.launch();
  try {
    const cx = await b.newContext({ reducedMotion: 'reduce' }), anfragen = [], fremd = [];
    let antwort = () => ({ error: 'Server meldet 503' }), direktAntwort = null;
    const cors = { 'Access-Control-Allow-Origin': 'null', 'Access-Control-Allow-Headers': 'Content-Type, X-Shadow-Token' };
    await cx.route(/^https?:/, async r => {
      const q = r.request(), u = q.url();
      if (/^http:\/\/127\.0\.0\.1:\d+\/db$/.test(u)) {
        if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
        const d = q.postDataJSON();
        if (d.op !== 'feed') return d.name === 'anwesend' ? new Promise(ok => setTimeout(() => r.fulfill({ status: 200, headers: cors, json: { ok: true, renew: true } }).then(ok, ok), 20000)) : r.fulfill({ status: 200, headers: cors, json: { ok: true, entries: [], next: null } });
        anfragen.push(d);
        const a = await antwort(d);
        return r.fulfill({ status: 200, headers: cors, json: typeof a === 'string' ? { ok: true, text: a, fetched: new Date(uhrzeit || Date.now()).toISOString(), same: false } : a }).catch(() => {});
      }
      if (direktAntwort && !u.includes('cartocdn')) { fremd.push([u, q.headers()]); const a = direktAntwort(u); return a ? r.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, ...a }) : r.abort(); }
      return r.abort();
    });
    const oeffnen = async fragment => {
      const p = await cx.newPage(); p.setDefaultTimeout(20000); p.fehler = []; p.on('pageerror', e => p.fehler.push(e.message));
      await p.goto(APP + fragment);
      await p.fill('#gate-pw', PW); if (await p.isVisible('#gate-pw2')) await p.fill('#gate-pw2', PW); await p.click('#gate-go');
      await p.waitForFunction(() => typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !!STATE && !document.body.classList.contains('locked') && typeof MELDUNGEN !== 'undefined');
      await p.evaluate(() => MELDUNGEN._takt(false));
      return p;
    };
    const p = await oeffnen('#db=45678.' + 'x'.repeat(43));
    const T = Date.now(), STD = 3600000, TAG = 24 * STD;
    const lesen = (id, text) => p.evaluate(([id, text]) => { try { return MELDUNGEN.lesen(MELDUNGEN.quelle(id), text); } catch (e) { return { fehler: e.message }; } }, [id, text]);

    /* ---- A: Leser ---- */
    let r = await lesen('DLF', rss([item('1', 'Größe &amp; Maß', T, '<description>&lt;p&gt;Erster&lt;/p&gt;&lt;p&gt;Zweiter &amp;amp; mehr&lt;/p&gt;</description>'), item('2', 'älter', T - STD)]));
    assert.deepEqual(r.eintraege.map(e => [e.id, e.titel, e.link]), [['1', 'Größe & Maß', 'https://a.example/1'], ['2', 'älter', 'https://a.example/2']]);
    assert.equal(r.eintraege[0].anriss, 'Erster Zweiter & mehr'); assert.equal(r.eintraege[0].zeit, Math.floor(T / 1000) * 1000);
    r = await lesen('HEISE', KOPF + '<feed xmlns="http://www.w3.org/2005/Atom"><entry><id>urn:1</id><title type="html">A &lt;b&gt;B&lt;/b&gt;</title><link rel="self" href="https://a.example/self"/><link rel="alternate" href="/pfad?x=1&amp;y=2"/><published>2026-12-20T10:00:00+01:00</published><updated>2026-12-21T10:00:00Z</updated><summary>S</summary></entry></feed>');
    assert.deepEqual([r.eintraege[0].titel, r.eintraege[0].link, r.eintraege[0].zeit], ['A B', 'https://www.heise.de/pfad?x=1&y=2', Date.parse('2026-12-20T09:00:00Z')]);
    r = await lesen('GOLEM', KOPF + '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/"><item><title>RDF</title><link>https://a.example/r</link><dc:date>2026-12-20T10:00:00Z</dc:date></item></rdf:RDF>');
    assert.deepEqual([r.eintraege[0].titel, r.eintraege[0].id, r.eintraege[0].zeit], ['RDF', 'https://a.example/r', Date.parse('2026-12-20T10:00:00Z')]);
    /* fremder Inhalt: nur Text, keine Ausführung, kein Abruf, keine Umkehrzeichen; fremde Namensräume zählen nicht als Titel */
    await p.evaluate(() => { window.boese = 0; });
    r = await lesen('DLF', rss([
      item('x1', '&lt;img src=https://boese.example/a.png onerror="window.boese=1"&gt;Bild&lt;script&gt;window.boese=1&lt;/script&gt;', T), item('x2', 'a\u202egnp.exe  b', T - 1000), item('x3', '&lt;b&gt;&lt;/b&gt;', T),
      '<item><title>js</title><link>javascript:alert(1)</link></item>', '<item><title>daten</title><link>data:text/html,x</link></item>', '<item><title>konto</title><link>https://u:p@a.example/</link></item>', '<item><title>alt</title><link>http://a.example/h</link></item>',
      '<item xmlns:media="http://search.yahoo.com/mrss/"><media:title>falsch</media:title><title>richtig</title></item>'], ''));
    const nach = Object.fromEntries(r.eintraege.map(e => [e.titel, e]));
    assert.equal(r.verworfen, 1); assert.ok(nach.Bild); assert.ok(nach['a gnp.exe b']); for (const t of ['js', 'daten', 'konto']) assert.equal(nach[t].link, null, t); assert.equal(nach.alt.link, 'https://a.example/h'); assert.ok(nach.richtig && !nach.falsch);
    await p.waitForTimeout(100); assert.equal(await p.evaluate(() => window.boese), 0);
    for (const [t, soll] of [['<!DOCTYPE rss [<!ENTITY a "x">]>' + rss([]).slice(KOPF.length), /Dokumenttyp/], [KOPF + '<rss><channel>', /fehlerhaft/], [KOPF + '<html/>', /kein RSS/], ['', /./], [rss(['<item><title>&unbekannt;</title></item>']), /fehlerhaft/]]) assert.match((await lesen('DLF', t)).fehler, soll);
    assert.equal((await lesen('DLF', rss([item('c', '<![CDATA[Text mit <!DOCTYPE html> darin]]>', T)]))).eintraege[0].titel, 'Text mit darin', 'im Text ist die Angabe unschädlich');
    /* Doppelte, überlange und fehlende Kennungen, Längen */
    r = await lesen('DLF', rss([item('d', 'alt', T - STD), item('d', 'neu', T), '<item><title>ohne</title></item>', '<item><title>ohne</title></item>', item('g'.repeat(900), 'lang', T, '<description>' + 'Wort '.repeat(400) + '</description>')]));
    assert.deepEqual(r.eintraege.map(e => e.titel).sort(), ['lang', 'neu', 'ohne']); const lang = r.eintraege.find(e => e.titel === 'lang'); assert.ok(lang.id.length < 20 && lang.anriss.length <= 500 && lang.anriss.endsWith('…'));
    r = await lesen('SIPRI', rss(['<item><title>a</title><pubDate>22 Dec 2026 15:36:06 CET</pubDate></item>', '<item><title>b</title><pubDate>Fri, 02 Oct 2026 17:00:00 CEST</pubDate></item>', '<item><title>c</title><pubDate>gestern</pubDate></item>'])); assert.deepEqual(Object.fromEntries(r.eintraege.map(e => [e.titel, e.zeit])), { a: Date.parse('2026-12-22T14:36:06Z'), b: Date.parse('2026-10-02T15:00:00Z'), c: null });
    /* Orte: nur aus der Quelle, Reihenfolge Breite Länge, Wertebereich */
    const gns = 'xmlns:georss="http://www.georss.org/georss" xmlns:geo="http://www.w3.org/2003/01/geo/wgs84_pos#" xmlns:gdacs="http://www.gdacs.org"';
    r = await lesen('GDACS', rss([item('p', 'P', T, '<georss:point>-14.8093 166.9776</georss:point><gdacs:alertlevel>Orange</gdacs:alertlevel><gdacs:datemodified>' + rfc(T + 5000) + '</gdacs:datemodified>'), item('w', 'W', T, '<geo:Point><geo:lat>49.35</geo:lat><geo:long>8.13</geo:long></geo:Point>'), item('v', 'V', T, '<georss:point>166.9776 -14.8093</georss:point>'),
      item('n', 'N', T, '<georss:point>x 1</georss:point>'), item('t', 'Erdbeben bei 49.35 8.13 in Berlin', T), item('f', 'F', T, '<georss:polygon>1 2 3 4 5 6 1 2</georss:polygon>'), item('o', 'O', T, '<georss:polygon>1 2 3 4 5 6 7 8</georss:polygon>')], gns));
    const geo = Object.fromEntries(r.eintraege.map(e => [e.id, e.geo]));
    assert.deepEqual(geo.p, { type: 'Point', coordinates: [166.9776, -14.8093] }); assert.deepEqual(geo.w, { type: 'Point', coordinates: [8.13, 49.35] }); assert.deepEqual(geo.f, { type: 'MultiPolygon', coordinates: [[[[2, 1], [4, 3], [6, 5], [2, 1]]]] });
    for (const k of ['v', 'n', 't', 'o']) assert.equal(geo[k], null, k); assert.equal(r.eintraege.find(e => e.id === 'p').schwere, 'mittel'); assert.equal(r.eintraege.find(e => e.id === 'p').zeit, Math.floor((T + 5000) / 1000) * 1000, 'GDACS: Zeit der letzten Fassung');
    const fl = t => p.evaluate(t => { try { return MELDUNGEN.flaeche(t); } catch (e) { return 'fehler'; } }, t);
    assert.equal((await fl(quadrat(8, 49))).coordinates.length, 1); for (const t of [quadrat(200, 0), '{}', JSON.stringify({ features: [{ geometry: { type: 'Point', coordinates: [1, 2] } }] }), JSON.stringify({ features: [{ geometry: { type: 'Polygon', coordinates: [[[1, 2], [3, 4], [5, 6], ['1', 2]]] } }] })]) assert.equal(await fl(t), 'fehler', t);
    assert.equal(await fl('<html>'), 'fehler'); assert.equal(await fl('{"error":"temporary"}'), 'fehler'); assert.equal(await fl('{"type":"FeatureCollection","features":[]}'), null, 'nur die leere Liste heißt: keine Fläche');
    assert.deepEqual([(await lesen('USGS', KOPF + '<feed xmlns="http://www.w3.org/2005/Atom"><entry><id>u</id><title>M 6.1 - Ort</title></entry></feed>')).eintraege[0].schwere, (await lesen('CERT-BUND', rss([item('c', '[NEU] [kritisch] X: Lücke', T)]))).eintraege[0].schwere], ['mittel', 'extrem']);
    r = await lesen('SWPC', JSON.stringify([{ product_id: 'K05A', issue_datetime: '2026-12-23 18:37:35.353', message: 'Space Weather Message Code: ALTK05\r\n\r\nCONTINUED ALERT: Geomagnetic K-index of 5 \nThreshold Reached: x\r\nNOAA Scale: G1 - Minor' }]));
    assert.deepEqual([r.eintraege[0].titel, r.eintraege[0].schwere, r.eintraege[0].zeit], ['CONTINUED ALERT: Geomagnetic K-index of 5', 'gering', Date.parse('2026-12-23T18:37:35.353Z')]);
    r = await lesen('AA', JSON.stringify({ response: { lastModified: 1, contentList: ['7'], 7: { title: 'Land: Hinweise', lastModified: 1787576330, countryCode: 'VC', warning: true } } }));
    assert.deepEqual([r.eintraege.length, r.eintraege[0].anriss, r.eintraege[0].land, r.eintraege[0].zeit], [1, 'Reisewarnung', 'VC', 1787576330000]);
    assert.match((await lesen('AA', '[]')).fehler, /unbekannt/); assert.match((await lesen('SWPC', '{}')).fehler, /unbekannt/); assert.match((await lesen('NINA-DWD', '<html>')).fehler, /nicht lesbar/);

    /* ---- B: Freigabe ---- */
    const dbs = () => p.evaluate(async () => (await indexedDB.databases()).map(d => d.name).includes('fieldterminal.meldungen'));
    const profil = () => p.evaluate(() => [localStorage.getItem(PROFIL_KEY), localStorage.getItem(STORAGE_KEY)]);
    assert.deepEqual(await p.evaluate(() => MELDUNGEN.aktualisieren({ erzwingen: true })), { fehler: 'nicht freigegeben' });
    assert.deepEqual(await p.evaluate(async () => [await MELDUNGEN.liste(), await MELDUNGEN.stand(), await MELDUNGEN.protokoll()]), [[], [], []]);
    assert.equal(anfragen.length, 0, 'ohne Freigabe kein Abruf'); assert.equal(await dbs(), false, 'ohne Freigabe keine Datenbank'); assert.equal(await p.evaluate(() => localStorage.getItem('fieldterminal.meldungen.freigabe')), null);
    const profilVor = await profil();

    /* ---- C: Lauf über die Brücke ---- */
    const N1 = 'mow.DE-1', N2 = 'dwdmap.2.49.0.X', nina = l => JSON.stringify(l.map(([id, v, mehr]) => ({ id, version: v, startDate: new Date(T - 40 * TAG).toISOString(), severity: 'Severe', type: 'Alert', i18nTitle: { de: 'Warnung ' + id }, ...mehr })));
    let bestand = { DLF: rss([item('a', 'Alpha', T - STD), item('b', 'Beta', T - 2 * STD), item('u', 'Uralt', T - 30 * TAG), item('z', 'Zukunft', T + 9 * STD)]), 'NINA-MOWAS': nina([[N1, 1], [N2, 1]]) };
    const cap = JSON.stringify({ info: [{ language: 'en', description: 'EN' }, { language: 'de-DE', description: 'Sturm<br/>über 800 m', instruction: 'Fenster schließen', senderName: 'DWD', area: [{ areaDesc: 'Stadt A' }, { areaDesc: 'Stadt B' }] }] });
    antwort = d => d.detail === 'text' ? cap : d.detail ? quadrat(d.entry === N1 ? 8 : 9, 49) : bestand[d.id] || { error: 'Server meldet 503' };
    await p.evaluate(() => { for (const q of MELDUNGEN.QUELLEN) MELDUNGEN.waehlen(q.id, ['DLF', 'NINA-MOWAS', 'BBC'].includes(q.id)); MELDUNGEN.freigabeSetzen(true); window.ereignisse = 0; document.addEventListener('meldungen', () => window.ereignisse++); });
    const lauf = o => p.evaluate(o => MELDUNGEN.aktualisieren(o), o), liste = f => p.evaluate(f => MELDUNGEN.liste(f), f || {}), uhr = t => (uhrzeit = t, p).evaluate(t => MELDUNGEN._uhr(t ? () => t : null), t);
    await uhr(T); anfragen.length = 0; r = await lauf();
    assert.deepEqual(r.ergebnisse.sort((a, b) => a.quelle < b.quelle ? -1 : 1), [{ quelle: 'BBC', fehler: 'Server meldet 503' }, { quelle: 'DLF', neu: 3, geaendert: 0 }, { quelle: 'NINA-MOWAS', neu: 2, geaendert: 0 }]);
    assert.deepEqual(anfragen.map(a => JSON.stringify(a)).sort(), [{ op: 'feed', id: 'BBC' }, { op: 'feed', id: 'DLF' }, { op: 'feed', id: 'NINA-MOWAS' }, ...[N1, N2].flatMap(e => ['geo', 'text'].map(d => ({ op: 'feed', id: 'NINA-MOWAS', detail: d, entry: e })))].map(a => JSON.stringify(a)).sort(), 'nur Kennungen, nie Adressen');
    let l = await liste(); assert.equal(l.length, 5);
    assert.deepEqual(l.slice(0, 3).map(m => m.titel), ['Zukunft', 'Alpha', 'Beta']); assert.equal(l[0].zeit, T, 'Zukunft zählt als jetzt'); assert.ok(l[0].veroeffentlicht > T, 'Angabe der Quelle bleibt');
    assert.deepEqual(l.find(m => m.id === N1).geo.coordinates[0][0][0], [8, 49]); assert.equal(l.find(m => m.id === N1).schwere, 'hoch'); { const { gebiet, anriss, hinweis, herausgeber } = l.find(m => m.id === N1); assert.deepEqual({ gebiet, anriss, hinweis, herausgeber }, { gebiet: 'Stadt A, Stadt B', anriss: 'Sturm über 800 m', hinweis: 'Fenster schließen', herausgeber: 'DWD' }); }
    assert.equal(await p.evaluate(() => window.ereignisse), 1);
    anfragen.length = 0; assert.deepEqual((await lauf()).ergebnisse, [], 'nichts fällig'); assert.equal(anfragen.length, 0);
    /* 6 Minuten später: nur Warnungen (Takt 5) */
    await uhr(T + 6 * 60000); bestand['NINA-MOWAS'] = nina([[N1, 2]]); r = await lauf(); assert.deepEqual(r.ergebnisse, [{ quelle: 'NINA-MOWAS', neu: 0, geaendert: 1 }]); assert.deepEqual(anfragen.map(a => a.entry || a.id), ['NINA-MOWAS', N1, N1], 'Fläche und Text nur bei neuer Version'); assert.equal((await liste({ text: 'warnung stadt' })).length, 2, 'Suche im Gebiet, alle Wörter');
    assert.equal((await liste({ aktiv: true, thema: 'warnung' })).length, 1); assert.equal((await liste({ thema: 'warnung' })).find(m => m.id === N2).beendet, T + 6 * 60000);
    /* geänderte und verschwundene Meldung: ersetzt bzw. behalten; Reihenfolge und erste Zeit bleiben */
    await uhr(T + 16 * 60000); bestand.DLF = rss([item('a', 'Alpha berichtigt', T - STD)]); r = await lauf({ quellen: ['DLF'] }); assert.deepEqual(r.ergebnisse, [{ quelle: 'DLF', neu: 0, geaendert: 1 }]);
    l = await liste({ quelle: 'DLF' }); assert.deepEqual(l.map(m => m.titel), ['Zukunft', 'Alpha berichtigt', 'Beta']); assert.deepEqual([l[1].erst, l[1].abruf], [T, T + 16 * 60000]); assert.deepEqual((await liste({ text: 'BERICHT' })).length, 1);
    /* Ausfälle: Bestand bleibt, wachsender Abstand, andere Quellen unberührt */
    const stand = async id => (await p.evaluate(() => MELDUNGEN.stand())).find(s => s.id === id);
    bestand.DLF = '<html>Request Rejected</html>'; await uhr(T + 60 * 60000); await lauf({ quellen: ['DLF'] }); let s = await stand('DLF'); assert.match(s.fehler, /kein RSS|fehlerhaft/); assert.equal(s.erfolg, T + 16 * 60000); assert.equal((await liste({ quelle: 'DLF' })).length, 3);
    const abstand = []; for (let i = 0, t = T; i < 6; i++) { t += 200 * 60000; await uhr(t); await lauf({ quellen: ['BBC'], erzwingen: true }); const x = await stand('BBC'); abstand.push((x.naechst - x.versuch) / 60000); } assert.deepEqual(abstand, [60, 120, 120, 120, 120, 120]);
    /* Aufbewahrung und Obergrenzen */
    await uhr(T + 13.9 * TAG); bestand.DLF = rss([]); await lauf({ quellen: ['DLF'], erzwingen: true }); assert.equal((await liste({ quelle: 'DLF' })).length, 3); await uhr(T + 14.5 * TAG); await lauf({ quellen: ['DLF'], erzwingen: true }); assert.equal((await liste({ quelle: 'DLF' })).length, 0);
    await uhr(T); bestand.DLF = rss(Array.from({ length: 260 }, (_, i) => item('n' + i, 'N' + i, T - i * 60000))); await lauf({ quellen: ['DLF'], erzwingen: true }); l = await liste({ quelle: 'DLF', max: 999 }); assert.equal(l.length, 200); assert.equal(l[0].titel, 'N0');
    await p.evaluate(() => { MELDUNGEN.GRENZE.gesamt = 150; }); await lauf({ quellen: ['BBC'], erzwingen: true }); assert.equal((await liste({ max: 999 })).length, 150); assert.equal((await liste())[0].titel, 'N0', 'älteste zuerst entfernt'); await p.evaluate(() => { MELDUNGEN.GRENZE.gesamt = 8000; });
    assert.ok((await p.evaluate(() => MELDUNGEN.protokoll())).some(e => e.quelle === 'BBC' && e.ergebnis === 'Server meldet 503'));
    /* fehlgeschlagene Fläche: Warnung ist da, Fläche folgt beim nächsten Lauf */
    let ausfall = true; antwort = d => d.detail === 'text' ? cap : d.detail ? (ausfall ? { error: 'Keine Verbindung' } : quadrat(7, 50)) : nina([['neu.1', 1]]); await p.evaluate(() => MELDUNGEN.leeren());
    await lauf({ quellen: ['NINA-MOWAS'], erzwingen: true }); assert.equal((await liste())[0].geo, null); ausfall = false; await lauf({ quellen: ['NINA-MOWAS'], erzwingen: true }); assert.ok((await liste())[0].geo);
    anfragen.length = 0; await lauf({ quellen: ['NINA-MOWAS'], erzwingen: true }); assert.equal(anfragen.length, 1, 'bekannte Fläche nicht erneut');
    /* Entzug der Freigabe und Bildschirmsperre während eines Abrufs: nichts wird mehr gespeichert */
    for (const [weg, zurueck] of [[() => MELDUNGEN.freigabeSetzen(false), () => MELDUNGEN.freigabeSetzen(true)], [() => document.body.classList.add('locked'), () => document.body.classList.remove('locked')]]) {
      await p.evaluate(() => MELDUNGEN.leeren()); let los; const kam = new Promise(ok => { antwort = () => { ok(); return new Promise(x => { los = x; }); }; });
      const lauft = lauf({ quellen: ['DLF'], erzwingen: true }); await kam; await p.evaluate(weg); los(rss([item('q', 'Q', T)])); assert.deepEqual((await lauft).ergebnisse, []); assert.equal((await liste()).length, 0); assert.deepEqual(await p.evaluate(() => MELDUNGEN.stand()), []);
      assert.ok((await lauf({ erzwingen: true })).fehler); await p.evaluate(zurueck);
    }
    assert.deepEqual(await profil(), profilVor, 'Profil und Zustand unverändert');

    /* Freigabe und Datenbank halten weder die Speicherumstellung alter Profile noch die Bereinigung an; Unbekanntes weiterhin schon */
    const bekannt = await p.evaluate(async () => {
      const S = PROFIL_BILD_START, k = STORAGE_KEY, mit = extra => { const m = new Map([[k, '{}'], [PROFIL_KEY, '{}'], [k + '.auth', '{}'], ...extra]); return { get length() { return m.size; }, key: i => Array.from(m.keys())[i], getItem: x => m.has(x) ? m.get(x) : null }; };
      const db = n => ({ databases: async () => [{ name: n, version: 1 }] });
      return [!!S.autoNebenbestand(mit([['fieldterminal.meldungen.freigabe', localStorage.getItem('fieldterminal.meldungen.freigabe')], ['fieldterminal.meldungen.rev', localStorage.getItem('fieldterminal.meldungen.rev')]]), 1), !!S.autoNebenbestand(mit([['fieldterminal.fremd', 'x']]), 1), await S.autoDatenbanken(db('fieldterminal.meldungen')), await S.autoDatenbanken(db('fieldterminal.fremd'))];
    });
    assert.deepEqual(bekannt, [true, false, true, false]); assert.equal(await dbs(), true);
    /* Der Prüfdialog der Speicherverwaltung (Profilformat 3) ist in geospatial-v5d-live abgesichert. */

    /* ---- E: Last ---- */
    antwort = () => rss(Array.from({ length: 1500 }, (_, i) => item('l' + i, 'Titel ' + i, T - i * 1000, '<description>&lt;p&gt;' + 'Text &amp;amp; mehr '.repeat(24) + '&lt;/p&gt;</description>')));
    const luecke = await p.evaluate(async () => { let max = 0, letzt = performance.now(), an = true; const t = () => { const j = performance.now(); max = Math.max(max, j - letzt); letzt = j; if (an) setTimeout(t, 0); }; t(); await MELDUNGEN.aktualisieren({ quellen: ['DLF'], erzwingen: true }); an = false; return max; });
    console.log('Last: 1.500 Einträge, längste Pause ' + Math.round(luecke) + ' ms'); assert.ok(luecke < 400, 'Pause'); assert.equal((await liste({ max: 999 })).length, 200);

    /* ---- F: zwei Fenster ---- */
    let los2; const kam2 = new Promise(ok => { antwort = () => { ok(); return new Promise(x => { los2 = x; }); }; });
    const p2 = await oeffnen('#db=45678.' + 'x'.repeat(43)); const erster = lauf({ quellen: ['DLF'], erzwingen: true }); await kam2;
    assert.match((await p2.evaluate(() => MELDUNGEN.aktualisieren({ erzwingen: true }))).fehler, /anderen Fenster/); los2(rss([item('q', 'Q', T)])); await erster; assert.equal((await p2.evaluate(() => MELDUNGEN.liste({ text: 'q' }))).length > 0, true); await p2.close();

    /* ---- D: ohne Brücke ---- */
    const p3 = await oeffnen(''); await p3.evaluate(() => MELDUNGEN.leeren()); anfragen.length = 0; fremd.length = 0;
    direktAntwort = u => u.includes('cert.at') ? { body: 'x'.repeat(1048577) } : u.includes('rbb24') ? { body: Buffer.from(rss([item('1', 'Größe', T)]).replace('UTF-8', 'ISO-8859-1'), 'latin1'), contentType: 'text/xml' } : null;
    await p3.evaluate(() => { MELDUNGEN._uhr(null); for (const q of MELDUNGEN.QUELLEN) MELDUNGEN.waehlen(q.id, true); });
    r = await p3.evaluate(() => MELDUNGEN.aktualisieren({ erzwingen: true })); const erg = Object.fromEntries(r.ergebnisse.map(x => [x.quelle, x]));
    const nurDirekt = await p3.evaluate(() => MELDUNGEN.QUELLEN.filter(q => q.direkt).map(q => q.id).sort()); assert.deepEqual(Object.keys(erg).sort(), nurDirekt); assert.equal(anfragen.length, 0);
    assert.equal(erg.RBB.neu, 1); assert.equal((await p3.evaluate(() => MELDUNGEN.liste()))[0].titel, 'Größe'); assert.equal(erg['CERT-AT'].fehler, 'Antwort zu groß'); assert.equal(erg.DW.fehler, 'Keine Verbindung');
    for (const [u, h] of fremd) { assert.match(u, /^https:/); assert.ok(!h.referer && !h.cookie, u); }
    assert.deepEqual(p.fehler.concat(p3.fehler), []);
    console.log('Meldungen M1: Leser, Freigabe, Lauf, Ausfälle, Aufbewahrung, Entzug, Fenster und Abruf ohne Brücke bestätigt');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
