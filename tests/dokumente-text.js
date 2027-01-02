'use strict';
/* Dokumentenarbeit D1 (docs/dokumente-konzept.md): Text der Unterlagen. Alle Dateien sind erfunden.
   A: Herkunft der Bibliothek und Speicherlisten, B: Formate, C: präparierte und defekte Dateien, kein Netz, D: von selbst und auf Knopfdruck,
   E: dieselbe Datei an zwei Stellen und Sperren, F: Abbruch, G: Löschen und Aufräumen, H: Grenzen, I: Fallpaket, Profil und Neustart. */
const assert = require('node:assert/strict'), crypto = require('node:crypto'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const { APP_PRODUCTION } = require('./_pfad'), { pdf, falle, matrix, KENNWORT } = require('./_pdf');
const PW = 'pw-test-123', W = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND'] });
  try {
    /* ---- A ---- */
    const lib = fs.readFileSync(path.join(W, 'vendor/pdfjs/pdfjs-text.js')), sha = crypto.createHash('sha256').update(lib).digest('hex');
    assert.ok(fs.readFileSync(path.join(W, 'vendor/pdfjs/README.md'), 'utf8').includes(sha), 'dokumentierte Prüfsumme'); assert.match(lib.toString('latin1', 0, 400), /"version": "6\.5\.438"/);
    for (const f of ['profil-bild-start.js', 'profil-nutzlast-inventar.js']) assert.ok(fs.readFileSync(path.join(W, f), 'utf8').includes("'fieldterminal.texte'"), f);

    const cx = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1366, height: 768 } }), netz = [];
    await cx.route(/^https?:/, r => { netz.push(r.request().url()); return r.abort(); });
    const p = await cx.newPage(); p.setDefaultTimeout(20000); const fehler = []; p.on('pageerror', e => fehler.push(e.message));
    const auf = async () => { await p.goto(APP_PRODUCTION); await p.fill('#gate-pw', PW); if (await p.isVisible('#gate-pw2')) await p.fill('#gate-pw2', PW); await p.click('#gate-go'); await p.waitForFunction(() => typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !!STATE && !document.body.classList.contains('locked') && typeof DOKUMENTE === 'object'); };
    await auf(); assert.equal(await p.evaluate(() => PROFIL.v), 3);
    /* Entsperren wie in der Oberfläche: nur mit der Zugangskennung */
    await p.evaluate(pw => { window.__frei = async id => { const t = await DOSSIER_ENTSPERR_AUTH_V3.pruefen(DOSSIER_ENTSPERR_AUTH_V3.kontext(id), pw, () => true), r = await dispatch({ type: 'DOSSIER_ENTSPERREN', id, freigabe: t }); if (!r || !r.ok) throw Error('nicht entsperrt'); }; }, PW);
    /* eine Datei einem Fall zuordnen; Ergebnis: Kennung der Unterlage */
    const beleg = (name, typ, daten, fall, dossier = 'P-0004') => p.evaluate(async ([name, typ, daten, fall, dossier]) => {
      const file = new File([Uint8Array.from(atob(daten), c => c.charCodeAt(0))], name, { type: typ }), f = PROFIL.recherche.faelle.find(x => x.titel === fall);
      const r = await dispatch({ type: 'RECHERCHE_BELEG', dossier, fall: f ? f.id : null, neuerFall: f ? null : { titel: fall }, art: 'Datei', notiz: '', fundstelle: null, dateiBlob: file });
      if (!r || !r.ok) throw Error(r && r.grund || 'nicht zugeordnet'); return PROFIL.recherche.beobachtungen.at(-1).id;
    }, [name, typ, Buffer.from(daten).toString('base64'), fall, dossier]);
    const stand = id => p.evaluate(id => DOKUMENTE.zustand(rchZuBeobachtung(id)), id), fertig = id => p.waitForFunction(id => { const z = rchZuBeobachtung(id), k = DOKUMENTE.hash(z); return !DOKUMENTE.laeuft() && (!!DOKUMENTE.kopf(k) || !!DOKUMENTE.grund(k)); }, id);
    const text = id => p.evaluate(id => DOKUMENTE.text(DOKUMENTE.hash(rchZuBeobachtung(id))), id), dbs = () => p.evaluate(async () => (await indexedDB.databases()).map(d => d.name));

    /* ---- B ---- */
    assert.ok(!(await dbs()).includes('fieldterminal.texte'), 'ohne Unterlagen keine Datenbank');
    const u1 = await beleg('bericht.pdf', 'application/pdf', pdf([['Sicher-', 'heit in Überlingen (Bodensee)'], [], ['Dritte Seite: Straße']]), 'Fall Alpha'); await fertig(u1);
    assert.deepEqual(await text(u1), ['Sicher-\nheit in Überlingen (Bodensee)', '', 'Dritte Seite: Straße'], 'von selbst gelesen, je Seite'); assert.equal(await stand(u1), 'Text gelesen: 3 Seiten');
    const u2 = await beleg('notiz.txt', 'text/plain', Buffer.from('Gr\xf6\xdfe <b>kein HTML</b>\n', 'latin1'), 'Fall Alpha'); await fertig(u2); assert.deepEqual(await text(u2), ['Größe <b>kein HTML</b>\n'], 'Windows-Zeichensatz');
    const u3 = await beleg('seite.html', 'text/html', Buffer.from('<title>Titel</title><style>p{}</style><script>window.boese=1;fetch("https://falle.example/h")</script><p>Erster <b>Ab</b>satz</p><img src="https://falle.example/i.png" onerror="window.boese=1"><p>Zweiter</p><script>versteckt()</script><style>b{}</style>'), 'Fall Alpha'); await fertig(u3);
    assert.deepEqual(await text(u3), ['Titel\nErster Absatz\nZweiter']); assert.equal(await p.evaluate(() => window.boese), undefined);
    const u4 = await beleg('bild.png', 'image/png', Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+nt1cAAAAASUVORK5CYII=', 'base64'), 'Fall Alpha'); assert.equal(await stand(u4), 'Text wird bei diesem Dateiformat nicht gelesen');

    /* ---- C ---- */
    const u5 = await beleg('falle.pdf', 'application/pdf', falle(), 'Fall Alpha'); await fertig(u5); assert.deepEqual(await text(u5), ['Netzfalle mit Prüfwort']);
    const u6 = await beleg('matrix.pdf', 'application/pdf', matrix(), 'Fall Alpha'); await fertig(u6); assert.deepEqual(await text(u6), ['Matrixprobe'], 'Programmtext in der Schrift wird nicht ausgeführt');
    for (const [name, daten, soll] of [['geheim.pdf', KENNWORT, /^Text nicht lesbar: mit Kennwort geschützt$/], ['kaputt.pdf', pdf([['x']]).subarray(0, 200), /^Text nicht lesbar: beschädigt oder kein PDF$/], ['keins.pdf', Buffer.from('<html>kein PDF'), /^Text nicht lesbar: beschädigt oder kein PDF$/], ['scan.pdf', pdf([[], []]), /^Kein Text enthalten \(2 Seiten, vermutlich gescannt\)$/], ['leer.txt', Buffer.from('  \n'), /^Kein Text enthalten$/]]) { const u = await beleg(name, '', daten, 'Fall Alpha'); await fertig(u); assert.match(await stand(u), soll, name); }
    assert.deepEqual(netz, [], 'kein Netzabruf'); assert.equal(await p.locator('dialog[open]').count(), 0);
    /* Älterer Browser: dieselbe Auslesung ohne die Sprachfunktionen, die Chromium 143 noch fehlen (damit war die CI rot, das neuere Chromium hier grün) */
    const ug = await beleg('geheim2.pdf', '', Buffer.concat([KENNWORT, Buffer.from('\n')]), 'Fall Alpha'); await fertig(ug);
    const alt = await p.evaluate(async ids => {
      const c = URL.createObjectURL; let n = 0;
      URL.createObjectURL = x => c.call(URL, new Blob(['for (const [o, l] of [[Map.prototype, ["getOrInsert", "getOrInsertComputed"]], [WeakMap.prototype, ["getOrInsert", "getOrInsertComputed"]], [Math, ["sumPrecise"]], [Uint8Array.prototype, ["toHex", "toBase64"]], [Uint8Array, ["fromBase64", "fromHex"]], [Promise, ["try"]]]) for (const k of l) delete o[k];', x], { type: 'text/javascript' }), n++);
      try { const aus = []; for (const id of ids) { await DOKUMENTE.neu(rchZuBeobachtung(id)); aus.push(DOKUMENTE.zustand(rchZuBeobachtung(id))); } return aus.concat(n); } finally { URL.createObjectURL = c; }
    }, [u1, u6, ug]);
    assert.deepEqual(alt, ['Text gelesen: 3 Seiten', 'Text gelesen: 1 Seite', 'Text nicht lesbar: mit Kennwort geschützt', 3], 'auch ohne neuere Sprachfunktionen');
    /* Der echte Arbeiter, um eine Auskunft ergänzt: Jeder Weg ins Netz und in Speicher ist schon vor dem Laden der Bibliothek fort */
    const wege = ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebTransport', 'EventSource', 'importScripts', 'Worker', 'BroadcastChannel', 'indexedDB', 'caches'];
    assert.deepEqual(await p.evaluate(async ([id, wege]) => {
      const c = URL.createObjectURL; let quelle = null; URL.createObjectURL = x => { if (!quelle) quelle = x; return c.call(URL, x); };
      try { await DOKUMENTE.neu(rchZuBeobachtung(id)); } finally { URL.createObjectURL = c; }
      return new Promise(ok => { const w = new Worker(c.call(URL, new Blob([quelle, ';self.postMessage(' + JSON.stringify(wege) + '.filter(n => self[n] !== undefined || delete self[n]))'], { type: 'text/javascript' }))); w.onmessage = e => { w.terminate(); ok(e.data); }; w.onerror = e => ok(e.message); });
    }, [u1, wege]), []);

    /* ---- D ---- */
    const aus = async () => { await p.evaluate(() => { DOKUMENTE._seit(Date.now() + 1e9); }); };
    await aus(); const u7 = await beleg('alt.pdf', 'application/pdf', pdf([['Altbestand']]), 'Fall Beta', 'P-0004'); await p.evaluate(() => DOKUMENTE._takt()); await p.waitForTimeout(300); assert.equal(await stand(u7), 'Text noch nicht gelesen', 'älterer Bestand nur auf Knopfdruck');
    await p.evaluate(() => { X_VIEW.id = PROFIL.recherche.faelle.find(f => f.titel === 'Fall Beta').id; return dispatch({ type: 'NAVIGATION', modul: 'x' }); });
    const zeile = p.locator(`.dok-zustand[data-beob="${u7}"]`); await zeile.waitFor(); assert.match(await zeile.innerText(), /^Text noch nicht gelesen Text lesen$/); await zeile.locator('.dok-neu').click(); await fertig(u7); await p.waitForFunction(id => /Text gelesen: 1 Seite/.test(document.querySelector(`.dok-zustand[data-beob="${id}"]`).textContent), u7);

    /* ---- E ---- */
    const gleich = pdf([['Dieselbe Datei']]), u8 = await beleg('a.pdf', 'application/pdf', gleich, 'Fall Alpha'); await p.evaluate(() => { DOKUMENTE._seit(0); return DOKUMENTE.lesen(false); }); await fertig(u8);
    const u9 = await beleg('b.pdf', 'application/pdf', gleich, 'Fall Gamma', 'P-0005'); assert.equal(await stand(u9), 'Text gelesen: 1 Seite', 'dieselbe Prüfsumme, schon gelesen');
    const hinweis = id => p.evaluate(id => { const e = DOKUMENTE.zeile(rchZuBeobachtung(id)); return e && e.textContent; }, id);
    assert.match(await hinweis(u8), /Dieselbe Datei: F-\d+ Fall Gamma \(B-\d+\)/); assert.match(await hinweis(u9), /Dieselbe Datei: F-\d+ Fall Alpha/);
    await p.evaluate(() => dispatch({ type: 'DOSSIER_SPERREN', id: 'P-0005' })); assert.ok(!/Dieselbe Datei|Gamma/.test(await hinweis(u8)), 'gesperrte Stelle weder genannt noch angedeutet'); assert.equal(await hinweis(u9), null);
    assert.equal(await p.evaluate(id => DOKUMENTE.lesbare().some(z => z.b.id === id), u9), false); assert.equal(await p.evaluate(id => DOKUMENTE.neu(rchZuBeobachtung(id)), u9), true, 'dieselbe Datei ist an anderer Stelle lesbar'); await fertig(u8);
    /* offene Anzeige folgt der Sperre sofort */
    await p.evaluate(() => { X_VIEW.id = PROFIL.recherche.faelle.find(f => f.titel === 'Fall Alpha').id; renderModule(); }); assert.ok(await p.locator('.dok-zustand').count() > 5); await p.evaluate(() => dispatch({ type: 'DOSSIER_SPERREN', id: 'P-0004' })); assert.equal(await p.locator('.dok-zustand').count(), 0);
    assert.deepEqual(await p.evaluate(() => DOKUMENTE.offen(true)), []); await p.evaluate(async () => { await window.__frei('P-0004'); await window.__frei('P-0005'); });

    /* ---- F ---- */
    const gross = pdf(Array.from({ length: 300 }, (_, i) => Array.from({ length: 40 }, (_, j) => `Seite ${i + 1} Zeile ${j + 1} mit etwas mehr Text zur Verlängerung des Lesens`)));
    const laeuft = () => p.waitForFunction(() => { const l = DOKUMENTE.laeuft(); return !!l && !!l.hash; });
    const unterbrochen = async (was, fn, zurueck) => { const u = await beleg(was + '.pdf', 'application/pdf', Buffer.concat([gross, Buffer.from('\n% ' + was)]), 'Fall Delta', 'P-0005'); await p.evaluate(() => DOKUMENTE.abbrechen()); await p.evaluate(() => { void DOKUMENTE.lesen(true); }); await laeuft(); await p.evaluate(fn); const k = await p.evaluate(id => rchZuBeobachtung(id).f.hash, u); await p.waitForTimeout(700); assert.deepEqual(await p.evaluate(k => [DOKUMENTE.laeuft(), !!DOKUMENTE.kopf(k), DOKUMENTE.grund(k)], k), [null, false, ''], was + ': nichts abgelegt, auch nicht verspätet'); await p.evaluate(zurueck); await fertig(u); assert.equal(await stand(u), 'Text gelesen: 300 Seiten', was + ': danach vollständig'); return u; };
    await p.evaluate(() => { window.__w = 0; const W = window.Worker; window.Worker = class extends W { constructor(...a) { super(...a); window.__w++; } terminate() { window.__w--; super.terminate(); } }; });
    await unterbrochen('Bildschirmsperre', () => document.body.classList.add('locked'), () => { document.body.classList.remove('locked'); return DOKUMENTE._takt(); });
    await unterbrochen('Dossiersperre', async () => { await dispatch({ type: 'DOSSIER_SPERREN', id: 'P-0005' }); await DOKUMENTE._takt(); }, async () => { await window.__frei('P-0005'); await DOKUMENTE._takt(); });
    assert.equal(await p.evaluate(() => window.__w), 0, 'kein Arbeiter bleibt zurück');
    /* auch ohne Arbeiter: Sperre, während eine Textdatei gelesen wird */
    { await p.evaluate(() => { DOKUMENTE._seit(Date.now() + 1e9); }); const u = await beleg('zwischen.txt', 'text/plain', Buffer.from('Zwischenstand'), 'Fall Delta', 'P-0005'); await p.evaluate(async () => { const a = Blob.prototype.arrayBuffer; let n = 0; Blob.prototype.arrayBuffer = async function () { const x = await a.call(this); if (++n === 2) document.body.classList.add('locked'); return x; }; try { await DOKUMENTE.lesen(true); } finally { Blob.prototype.arrayBuffer = a; } }); await p.waitForTimeout(200);
      assert.equal(await p.evaluate(id => !!DOKUMENTE.kopf(rchZuBeobachtung(id).f.hash), u), false, 'nach der Sperre wird nichts abgelegt'); await p.evaluate(() => { document.body.classList.remove('locked'); DOKUMENTE._seit(0); return DOKUMENTE._takt(); }); await fertig(u); assert.equal(await stand(u), 'Text gelesen'); }

    /* ---- G ---- */
    const koepfe = () => p.evaluate(() => new Promise(ok => { const o = indexedDB.open('fieldterminal.texte'); o.onsuccess = () => { const t = o.result.transaction(['koepfe', 'texte']), a = t.objectStore('koepfe').getAllKeys(), c = t.objectStore('texte').getAllKeys(); t.oncomplete = () => { o.result.close(); ok([a.result, c.result]); }; }; }));
    const k8 = await p.evaluate(id => rchZuBeobachtung(id).f.hash, u8), loeschen = async (u, dossier) => { const r = await p.evaluate(([beob, dossier]) => dispatch({ type: 'RECHERCHE_UNTERLAGE_ENTFERNT', dossier, beob }), [u, dossier]); assert.equal(r.ok, true); await p.evaluate(() => DOKUMENTE._takt()); };
    /* Der letzte Verweis zählt, nicht der letzte lesbare */
    await p.evaluate(() => dispatch({ type: 'DOSSIER_SPERREN', id: 'P-0005' })); await loeschen(u8, 'P-0004'); assert.ok((await koepfe())[0].includes(k8), 'gesperrte Stelle nennt die Datei noch'); await p.evaluate(() => window.__frei('P-0005')); assert.equal(await stand(u9), 'Text gelesen: 1 Seite');
    await loeschen(u9, 'P-0005'); await p.waitForFunction(k => !DOKUMENTE.kopf(k), k8); { const [a, c] = await koepfe(); assert.ok(!a.includes(k8) && !c.includes(k8), 'mit der letzten Unterlage entfällt der Text'); assert.deepEqual(a, c); }

    /* ---- H ---- */
    const grenze = async (fn, name, daten, soll, seiten) => { const alt = await p.evaluate(() => Object.assign({}, DOKUMENTE.GRENZE)); await p.evaluate(fn); const u = await beleg(name, '', daten, 'Fall Delta', 'P-0005'); await fertig(u); assert.match(await stand(u), soll, name); assert.equal((await text(u)).length, seiten, name); await p.evaluate(a => Object.assign(DOKUMENTE.GRENZE, a), alt); };
    await grenze(() => { DOKUMENTE.GRENZE.seiten = 2; }, 'seiten.pdf', pdf([['eins'], ['zwei'], ['drei']]), /^Text teilweise gelesen: nur die ersten 2 Seiten$/, 2);
    await grenze(() => { DOKUMENTE.GRENZE.zeichen = 12; }, 'zeichen.pdf', pdf([['zehn Zeich.'], ['weitere zehn']]), /^Text teilweise gelesen: nur Seite 1 bis 1, danach zu viel Text$/, 1);
    await grenze(() => { DOKUMENTE.GRENZE.zeichen = 5; }, 'lang.txt', Buffer.from('1234567890'), /^Text teilweise gelesen: nur der Anfang, danach zu viel Text$/, 1);
    await grenze(() => { DOKUMENTE.GRENZE.zeit = 1; }, 'zeit.pdf', Buffer.concat([gross, Buffer.from('\n% zeit')]), /Zeitgrenze/, 0);
    await grenze(() => { DOKUMENTE.GRENZE.html = 3; }, 'gross.html', Buffer.from('<p>lang</p>'), /^Text nicht lesbar: HTML-Datei zu groß$/, 0);
    /* lange Textdatei: Abschnitte an Zeilengrenzen, zusammen unverändert */
    { await p.evaluate(() => { window.__a = DOKUMENTE.GRENZE.abschnitt; DOKUMENTE.GRENZE.abschnitt = 10; }); const t = 'eins zwei\ndrei\nvierfuenfsechssieben\u{1F600}acht\n', u = await beleg('abschnitte.txt', 'text/plain', Buffer.from(t), 'Fall Delta', 'P-0005'); await fertig(u); const l = await text(u); assert.equal(l.join(''), t); assert.deepEqual(l.slice(0, 2), ['eins zwei\n', 'drei\n']); assert.ok(l.every(x => x.length <= 10 && !/^[\udc00-\udfff]/.test(x)), 'kein Zeichen zerteilt'); await p.evaluate(() => { DOKUMENTE.GRENZE.abschnitt = window.__a; }); }
    /* Speicherplatz insgesamt: benannt, nichts wird verdrängt */
    { const vor = (await koepfe())[0].length; await p.evaluate(() => { window.__g = DOKUMENTE.GRENZE.gesamt; DOKUMENTE.GRENZE.gesamt = 10; }); const u = await beleg('voll.txt', 'text/plain', Buffer.from('noch ein Text, der nicht mehr passt'), 'Fall Delta', 'P-0005'); await fertig(u); assert.equal(await stand(u), 'Text nicht lesbar: Der Speicher für Texte ist voll'); assert.equal((await koepfe())[0].length, vor); await p.evaluate(() => { DOKUMENTE.GRENZE.gesamt = window.__g; }); }
    /* veränderte Datei: der Text gehört zur Prüfsumme, nicht zum Namen */
    { const u = await beleg('tausch.txt', 'text/plain', Buffer.from('echter Inhalt'), 'Fall Delta', 'P-0005'); await fertig(u); await p.evaluate(async id => { const z = rchZuBeobachtung(id); await RIDB.put(z.f.anhang, new Blob(['untergeschoben'], { type: 'text/plain' })); await DOKUMENTE.neu(z); }, u); assert.equal(await stand(u), 'Text nicht lesbar: Datei weicht von ihrer Prüfsumme ab'); assert.equal(await text(u), null);
      /* zurücklegen: Der Start prüft jede Datei selbst und hält sonst an */
      await p.evaluate(id => RIDB.put(rchZuBeobachtung(id).f.anhang, new Blob(['echter Inhalt'], { type: 'text/plain' })), u); }

    /* ---- I ---- */
    const paket = await p.evaluate(async () => (await rchPaketBauen(PROFIL.recherche.faelle.find(f => f.titel === 'Fall Beta').id)).text); assert.ok(!/seiten|Altbestand|pdfjs-6/.test(paket), 'kein abgeleiteter Text im Fallpaket'); assert.ok(!/Altbestand|Überlingen/.test(await p.evaluate(() => JSON.stringify(PROFIL) + JSON.stringify(STATE) + JSON.stringify(Object.assign({}, localStorage)))), 'auch nicht in Profil, Zustand oder localStorage');
    const gelesen = () => p.evaluate(async id => { await DOKUMENTE.laden(); return DOKUMENTE.kopf(rchZuBeobachtung(id).f.hash).gelesen; }, u1), zeit1 = await gelesen(), vorher = (await koepfe())[0].length; await auf(); await p.evaluate(() => DOKUMENTE.laden()); assert.equal(await stand(u1), 'Text gelesen: 3 Seiten'); await p.waitForTimeout(3000); assert.equal(await gelesen(), zeit1, 'nach Neustart erhalten und nicht erneut gelesen'); assert.equal((await koepfe())[0].length, vorher + 2, 'nur die beiden zuvor gescheiterten werden nachgeholt'); assert.equal(await p.evaluate(() => !!window.PDFJS_TEXT), false, 'Bibliothek nur bei Bedarf geladen');
    assert.deepEqual(netz, []); assert.deepEqual(fehler, []);
    console.log('dokumente-text: ok');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
