'use strict';
/* Dokumentenarbeit D2 (docs/dokumente-konzept.md): Suche in den Unterlagen. Alle Dateien sind erfunden.
   A: Vergleichsform und Rückweg zu den Stellen, B: Oberfläche, Treffer, Ausschnitt, Öffnen, C: Angaben ohne lesbaren Text, D: dieselbe Datei und
   Sperren, E: Sperre und Änderung während der Suche, F: neuer Text, Grenzen, G: fremder Text, Speicher, Netz. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { APP_PRODUCTION } = require('./_pfad'), { pdf } = require('./_pdf');
const PW = 'pw-test-123';
(async () => {
  const b = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND'] });
  try {
    const cx = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1366, height: 768 } }), netz = [];
    await cx.route(/^https?:/, r => { netz.push(r.request().url()); return r.abort(); });
    const p = await cx.newPage(); p.setDefaultTimeout(20000); const fehler = []; p.on('pageerror', e => fehler.push(e.message));
    await p.goto(APP_PRODUCTION); await p.fill('#gate-pw', PW); await p.fill('#gate-pw2', PW); await p.click('#gate-go'); await p.waitForFunction(() => typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !!STATE && !document.body.classList.contains('locked') && typeof DOKSUCHE === 'object');
    await p.evaluate(pw => { window.__frei = async id => { const t = await DOSSIER_ENTSPERR_AUTH_V3.pruefen(DOSSIER_ENTSPERR_AUTH_V3.kontext(id), pw, () => true), r = await dispatch({ type: 'DOSSIER_ENTSPERREN', id, freigabe: t }); if (!r || !r.ok) throw Error('nicht entsperrt'); }; window.__sperren = id => dispatch({ type: 'DOSSIER_SPERREN', id }); }, PW);
    const beleg = (name, typ, daten, fall, dossier = 'P-0004', notiz = '') => p.evaluate(async ([name, typ, daten, fall, dossier, notiz]) => {
      const file = new File([Uint8Array.from(atob(daten), c => c.charCodeAt(0))], name, { type: typ }), f = PROFIL.recherche.faelle.find(x => x.titel === fall);
      const r = await dispatch({ type: 'RECHERCHE_BELEG', dossier, fall: f ? f.id : null, neuerFall: f ? null : { titel: fall }, art: 'Datei', notiz, fundstelle: null, dateiBlob: file });
      if (!r || !r.ok) throw Error(r && r.grund || 'nicht zugeordnet'); await DOKUMENTE._takt(); await DOKUMENTE.lesen(false); return PROFIL.recherche.beobachtungen.at(-1).id;
    }, [name, typ, Buffer.from(daten).toString('base64'), fall, dossier, notiz]);

    /* ---- A ---- */
    const finde = (text, frage) => p.evaluate(([text, frage]) => { const x = DOKSUCHE.stellen(text, DOKSUCHE.zerlegen(frage), 50); return x && x.stellen.map(s => text.slice(s.von, s.bis)); }, [text, frage]);
    for (const [text, frage, soll] of [
      ['In ÜBERLINGEN am See', 'überlingen', ['ÜBERLINGEN']], ['In Überlingen', 'uberlingen', ['Überlingen']], ['In Überlingen', 'Ueberlingen', ['Überlingen']], ['In U\u0308berlingen', 'überlingen', ['U\u0308berlingen']],
      ['Die Hauptstraße', 'strasse', ['straße']], ['Hauptstrasse', 'straße', ['strasse']], ['Die Sicher-\nheit zählt', 'sicherheit', ['Sicher-\nheit']], ['Die Sicher- \r\n  heit zählt', 'sicherheit', ['Sicher- \r\n  heit']], ['Nord-\nSüd-Dialog', 'nord-süd', ['Nord-\nSüd']],
      ['weiter-\ngehende', 'weiter-gehende', null], ['Pflege-\nund Hilfsdienst', '"pflege- und hilfsdienst"', ['Pflege-\nund Hilfsdienst']], ['Pflege-\nunde', 'pflegeunde', ['Pflege-\nunde']], ['o\u00adffen', 'offen', ['o\u00adffen']], ['der Zu\ufb02uss', 'zufluss', ['Zu\ufb02uss']], ['ein  Wort\nFolge', '"wort folge"', ['Wort\nFolge']], ['Folge Wort', '"wort folge"', null], ['a – b', '"a - b"', ['a – b']],
      ['Neue Menue', 'ueberlingen', null], ['Ein Neubau', 'neue', null], ['eins zwei', 'zwei eins', ['eins', 'zwei']], ['eins', 'eins zwei', null], ['Artikel 5', '5', null], ['Artikel 5', 'artikel 5', ['Artikel', '5']], ['Artikel 6', 'artikel 5', null], ['𝐅ett und 😀 Bild', 'fett bild', ['𝐅ett', 'Bild']], ['aaaa', 'aa', ['aa', 'aa']]
    ]) assert.deepEqual(await finde(text, frage), soll, JSON.stringify([text, frage]));
    /* Jede Stelle führt an beliebiger Stelle des Texts genau auf ihren Wortlaut zurück */
    assert.equal(await p.evaluate(() => { const teile = ['Straße ', 'Über-\nfall ', '\u00adx ', 'ﬁn ', '  \n', 'ẞ', 'A-\nB ', 'é', 'e\u0301', '𝐁', '-']; let schlecht = 0; for (let n = 0; n < 400; n++) { let s = ''; for (let i = 0; i < 12; i++) s += teile[(n * 7 + i * i * 3 + i) % teile.length]; const von = s.length; s += 'Prüfwort'; for (let i = 0; i < 5; i++) s += teile[(n + i * 5) % teile.length]; const x = DOKSUCHE.stellen(s, DOKSUCHE.zerlegen('pruefwort'), 5); if (!x || x.stellen.length !== 1 || x.stellen[0].von !== von || s.slice(x.stellen[0].von, x.stellen[0].bis) !== 'Prüfwort') schlecht++; } return schlecht; }), 0);
    assert.deepEqual(await p.evaluate(() => { const t = 'x'.repeat(50) + ' vorher <b>Treffer</b> nachher ' + 'y'.repeat(50), s = { von: t.indexOf('Treffer'), bis: t.indexOf('Treffer') + 7 }; return DOKSUCHE.ausschnitt(t, [s], s, 20); }), [['… ', false], ['vorher <b>', false], ['Treffer', true], ['</b> nachher …', false]], 'Ausschnitt an Wortgrenzen');
    assert.equal(await p.evaluate(() => { const t = 'Die Pflege-\nund Hilfs-\ndienste im Nord-\nSüd-Dialog', s = { von: 4, bis: 10 }; return DOKSUCHE.ausschnitt(t, [s], s, 80).map(x => x[0]).join(''); }), 'Die Pflege- und Hilfsdienste im Nord- Süd-Dialog', 'Worttrennung aufgelöst, Ergänzungsstrich nicht');

    /* ---- B ---- */
    const bericht = await beleg('bericht.pdf', 'application/pdf', pdf([['Einleitung ohne Bezug'], ['Die Sicher-', 'heit in Überlingen ist', 'gegeben. Sicherheit zuerst.'], ['Nur Sicherheit']]), 'Fall Alpha');
    await beleg('notiz.txt', 'text/plain', Buffer.from('Sicherheit in Überlingen laut Notiz'), 'Fall Beta', 'P-0005');
    await p.click('#nav-akten'); await p.click('#ak-reiter-suche'); await p.waitForSelector('#dok-stand span'); assert.match(await p.locator('#dok-stand').innerText(), /^2 Unterlagen in Fällen$/); assert.match(await p.locator('#dok-liste').innerText(), /Mindestens zwei Zeichen/);
    const frage = async (t, n) => { await p.fill('#dok-frage', t); await p.waitForFunction(([t, n]) => !DOK_UI.sucht && !!DOK_UI.ergebnis && DOK_UI.ergebnis.frage === t && document.querySelectorAll('#dok-liste button').length === n, [t, n]); }, zeilen = () => p.locator('#dok-liste button').allInnerTexts();
    await frage('sicherheit überlingen', 2); { const z = (await zeilen()).map(x => x.replace(/\s+/g, ' ')); assert.match(z[0], /^Text Sicherheit in Überlingen laut Notiz notiz\.txt · Fall Beta/); assert.match(z[1], /^Seite 2 Die Sicherheit in Überlingen ist gegeben\. Sicherheit zuerst\. bericht\.pdf · Fall Alpha · 3 Stellen$/); }
    assert.deepEqual(await p.locator('#dok-t-1 mark').allInnerTexts(), ['Sicherheit', 'Überlingen', 'Sicherheit']); assert.match(await p.locator('#dok-stand').innerText(), /^2 Treffer · Text von 2 der 2 Unterlagen durchsucht$/);
    await p.click('#dok-t-1'); assert.match((await p.locator('#dok-detail').innerText()).replace(/\s+/g, ' '), /^bericht\.pdf Fundort Seite 2 von 3 Stellen 3 Fall F-\d+ Fall Alpha · B-\d+ Die Sicherheit/i); await p.waitForSelector('#dok-vorschau iframe'); assert.match(await p.locator('#dok-vorschau iframe').getAttribute('src'), /^blob:.*#page=2$/, 'Vorschau an der Seite');
    /* Datei öffnen: dieselbe Seite, neuer Reiter */
    assert.match(await p.evaluate(async () => { const c = HTMLAnchorElement.prototype.click; let ziel = ''; HTMLAnchorElement.prototype.click = function () { ziel = this.href; }; try { document.querySelector('#dok-oeffnen').click(); for (let i = 0; i < 50 && !ziel; i++) await new Promise(r => setTimeout(r, 20)); return ziel; } finally { HTMLAnchorElement.prototype.click = c; } }), /#page=2$/); assert.match(await p.locator('#sys-msg').textContent(), /geöffnet, Seite 2; Prüfsumme stimmt/);
    /* Tastatur, Fallfilter, Wortfolge */
    await p.focus('#dok-t-1'); await p.keyboard.press('ArrowUp'); assert.equal(await p.evaluate(() => document.activeElement.id + DOK_UI.wahl), 'dok-t-00'); await p.waitForSelector('#dok-vorschau pre');
    const beta = await p.evaluate(() => PROFIL.recherche.faelle.find(f => f.titel === 'Fall Beta').id); await p.selectOption('#dok-fall', beta); await p.waitForFunction(() => !DOK_UI.sucht && document.querySelectorAll('#dok-liste button').length === 1); await p.selectOption('#dok-fall', ''); await p.waitForFunction(() => !DOK_UI.sucht && document.querySelectorAll('#dok-liste button').length === 2);
    await frage('"überlingen ist"', 1); await frage('"ist überlingen"', 0); assert.match(await p.locator('#dok-liste').innerText(), /Keine Treffer/); await frage('sicherheit', 3);
    /* zum Fall in X und zurück: Frage und Treffer stehen noch da */
    await p.click('#dok-t-2'); await p.click('#dok-zum-fall'); await p.waitForFunction(b => STATE.ui.modul === 'x' && document.activeElement.id === 'x-eintrag-' + b, bericht); await p.click('#nav-akten'); await p.waitForFunction(() => document.querySelectorAll('#dok-liste button').length === 3); assert.equal(await p.inputValue('#dok-frage'), 'sicherheit');

    /* ---- C ---- */
    await beleg('lageplan.png', 'image/png', Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+nt1cAAAAASUVORK5CYII=', 'base64'), 'Fall Alpha', 'P-0004', 'Skizze vom Hafen'); await beleg('scan.pdf', 'application/pdf', pdf([[], []]), 'Fall Alpha');
    await frage('hafen skizze', 1); assert.match((await zeilen())[0].replace(/\s+/g, ' '), /^Angaben .*Skizze vom Hafen/); await frage('scan', 1); assert.match(await p.locator('#dok-stand').innerText(), /Text von 2 der 4 Unterlagen durchsucht/, 'Unlesbares gilt nicht als durchsucht');
    await p.click('#dok-ohne summary'); { const t = (await p.locator('#dok-ohne').innerText()).replace(/\s+/g, ' '); assert.match(t, /^Nicht oder nur teilweise durchsuchbar: 2/); assert.match(t, /scan\.pdf Fall Alpha Kein Text enthalten \(2 Seiten, vermutlich gescannt\)/); assert.match(t, /lageplan\.png Fall Alpha Text wird bei diesem Dateiformat nicht gelesen/); }

    /* ---- D ---- */
    const gleich = pdf([['Doppelte Ablage mit Losungswort']]), d1 = await beleg('offen.pdf', 'application/pdf', gleich, 'Fall Alpha'); await beleg('verdeckt.pdf', 'application/pdf', gleich, 'Fall Gamma', 'P-0005');
    await frage('losungswort', 1); assert.match((await zeilen())[0], /Fall Gamma, Fall Alpha|Fall Alpha, Fall Gamma/); await p.click('#dok-t-0'); assert.match(await p.locator('#dok-detail').innerText(), /Fall Gamma/);
    await p.evaluate(() => window.__sperren('P-0005')); assert.doesNotMatch(await p.locator('#main').innerText(), /Gamma|verdeckt|Beta|notiz/, 'schon im ersten Bild'); await p.waitForFunction(() => !DOK_UI.sucht && /Treffer/.test(document.querySelector('#dok-stand').textContent)); { const t = await p.locator('#main').innerText(); assert.match(t, /Losungswort/); assert.match(t, /offen\.pdf/); assert.doesNotMatch(t, /Gamma|verdeckt|Beta|notiz/, 'vom gesperrten Zusammenhang bleibt nichts, auch keine Zahl'); assert.match(t, /1 Treffer · Text von 2 der 4 Unterlagen durchsucht/); }
    await frage('überlingen', 1); await p.evaluate(() => window.__sperren('P-0004')); assert.equal(await p.locator('#dok-liste button').count(), 0, 'offene Trefferliste folgt der Sperre sofort'); assert.doesNotMatch(await p.locator('#main').innerText(), /Überlingen|bericht|Alpha/); assert.equal(await p.locator('#dok-vorschau').count(), 0);
    await p.evaluate(async () => { await window.__frei('P-0004'); await window.__frei('P-0005'); }); await p.waitForFunction(() => !DOK_UI.sucht && document.querySelectorAll('#dok-liste button').length === 2);

    /* ---- E ---- */
    /* Der Text wird gerade geladen, da sperrt das Dossier oder der Bildschirm */
    const waehrend = async (fn, was) => { await p.fill('#dok-frage', ''); await p.waitForFunction(() => !DOK_UI.sucht && !DOK_UI.ergebnis); await p.evaluate(() => { const t = DOKUMENTE.text; window.__t = t; window.__los = null; DOKUMENTE.text = async k => { const x = await t(k); if (!window.__los) await new Promise(ok => { window.__los = ok; }); return x; }; }); await p.fill('#dok-frage', 'losungswort'); await p.waitForFunction(() => !!window.__los); await p.evaluate(fn); await p.evaluate(() => { DOKUMENTE.text = window.__t; window.__los(); }); await p.waitForFunction(() => !DOK_UI.sucht); return p.evaluate(() => JSON.stringify(DOK_UI.ergebnis)); };
    { const e = await waehrend(async () => { await window.__sperren('P-0004'); await window.__sperren('P-0005'); }, 'Dossier'); assert.ok(!/Losungswort/.test(e || ''), 'Treffer des überholten Stands zählen nicht'); await p.evaluate(async () => { await window.__frei('P-0004'); await window.__frei('P-0005'); }); await frage('losungswort', 1); }
    { const e = await waehrend(() => document.body.classList.add('locked')); assert.equal(e, 'null'); await p.evaluate(() => document.body.classList.remove('locked')); await p.evaluate(() => renderModule()); await p.waitForFunction(() => document.querySelectorAll('#dok-liste button').length === 1); }
    await p.evaluate(() => { document.body.classList.add('locked'); }); assert.deepEqual(await p.evaluate(() => new Promise(ok => setTimeout(() => ok([DOK_UI.ergebnis, document.querySelectorAll('#dok-liste button').length]), 20))), [null, 0], 'bei Sperre verschwindet das Ergebnis aus dem Speicher'); await p.evaluate(() => { document.body.classList.remove('locked'); renderModule(); }); await p.waitForFunction(() => document.querySelectorAll('#dok-liste button').length === 1);
    /* eine neue Frage überholt die alte */
    await p.evaluate(() => { const t = DOKUMENTE.text; window.__t = t; window.__los = null; DOKUMENTE.text = async k => { const x = await t(k); if (!window.__los) await new Promise(ok => { window.__los = ok; }); return x; }; }); await p.fill('#dok-frage', 'einleitung'); await p.waitForFunction(() => !!window.__los); await frage('losungswort', 1); await p.evaluate(() => { DOKUMENTE.text = window.__t; window.__los(); }); await p.waitForTimeout(200); assert.match((await zeilen())[0], /Losungswort/); assert.equal(await p.evaluate(() => DOK_UI.ergebnis.frage), 'losungswort');

    /* ---- F ---- */
    await p.click('#dok-t-0'); await p.waitForSelector('#dok-vorschau iframe'); await p.evaluate(() => { window.__i = document.querySelector('#dok-vorschau iframe'); });
    await p.evaluate(() => { DOKUMENTE._seit(Date.now() + 1e9); }); await beleg('alt.txt', 'text/plain', Buffer.from('Auch hier das Losungswort'), 'Fall Beta'); await p.waitForSelector('#dok-lesen'); assert.equal(await p.locator('#dok-lesen').innerText(), '1 Unterlage lesen');
    await p.click('#dok-t-0'); await p.waitForSelector('#dok-vorschau iframe'); await p.evaluate(() => { window.__i = document.querySelector('#dok-vorschau iframe'); }); await p.click('#dok-lesen'); await p.waitForFunction(() => document.querySelectorAll('#dok-liste button').length === 2); assert.equal(await p.locator('#dok-lesen').count(), 0); assert.deepEqual(await p.evaluate(() => [document.querySelector('#dok-vorschau iframe') === window.__i, document.querySelectorAll('#dok-liste [aria-current]').length]), [true, 1], 'neuer Text: Liste zieht nach, gewählter Treffer und Vorschau bleiben');
    await p.evaluate(() => { window.__g = DOKSUCHE.GRENZE.treffer; DOKSUCHE.GRENZE.treffer = 1; }); await p.fill('#dok-frage', 'losungswort '); await p.waitForFunction(() => !DOK_UI.sucht && DOK_UI.ergebnis && DOK_UI.ergebnis.mehr); assert.match(await p.locator('#dok-stand').innerText(), /^1 Treffer, dort angehalten/); await p.evaluate(() => { DOKSUCHE.GRENZE.treffer = window.__g; window.__z = DOKSUCHE.GRENZE.zeit; DOKSUCHE.GRENZE.zeit = -1; }); await p.fill('#dok-frage', 'losungswort'); await p.waitForFunction(() => !DOK_UI.sucht && DOK_UI.ergebnis && DOK_UI.ergebnis.zeit); assert.match(await p.locator('#dok-stand').innerText(), /angehalten · Text von 0 der 7 Unterlagen durchsucht/); await p.evaluate(() => { DOKSUCHE.GRENZE.zeit = window.__z; });

    /* ---- G ---- */
    await beleg('boese.txt', 'text/plain', Buffer.from('<img src=x onerror="window.boese=1"> Fremdtext <script>window.boese=1</script>'), 'Fall Alpha'); await p.evaluate(() => DOKUMENTE.lesen(true)); await frage('fremdtext', 1); await p.click('#dok-t-0'); await p.waitForSelector('#dok-vorschau pre'); assert.equal(await p.locator('#dok-liste img, #dok-detail img, #dok-detail script').count(), 0); assert.equal(await p.evaluate(() => window.boese), undefined); assert.match((await zeilen())[0], /<img src=x onerror=/);
    assert.ok(!/fremdtext|Losungswort/i.test(await p.evaluate(() => JSON.stringify(PROFIL) + JSON.stringify(STATE) + JSON.stringify(Object.assign({}, localStorage)))), 'Frage und Treffer nur im Speicher'); assert.deepEqual(netz, []); assert.deepEqual(fehler, []); void d1;
    await p.screenshot({ path: '/tmp/dok1.png' });
    console.log('dokumente-suche: ok');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
