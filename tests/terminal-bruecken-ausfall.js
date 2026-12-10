const { chatBereit } = require('./_kestrel');
/* Die statische Tab-Vervollständigung beweist keine Verbindung. Browserfehler und Abmeldung erklären den richtigen Neustart. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const PF = require('./_pfad');

(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ reducedMotion: 'reduce' });
    const antworten = [], signale = [];
    await p.route(/^http:\/\/127\.0\.0\.1:3847[12]\/db$/, async r => {
      const body = r.request().postDataJSON();
      const { op, parts } = body;
      if (op === 'signal') {
        assert.deepEqual(Object.keys(body).sort(), ['name','op']);
        assert.equal(r.request().headers()['x-shadow-token'], (new URL(r.request().url()).port === '38472' ? 'b' : 'a').repeat(43));
        signale.push(body.name === 'anwesend' ? 'anwesend:' + new URL(r.request().url()).port : body.name);
        return r.abort('connectionrefused');
      }
      if (op === 'home-save') return r.fulfill({ json: { name: 'home-20261125T000000Z.json', bytes: 1 } });   /* Paket 3: Sicherung nach der Installation von /etc */
      antworten.push(op);
      if (new URL(r.request().url()).port === '38471') return r.abort('connectionrefused');
      assert.equal(r.request().headers()['x-shadow-token'], 'b'.repeat(43));
      const data = op === 'ls' && parts.length === 1 ? { entries: [{ name: 'Ablaufplan.docx', dir: false }] } :
        op === 'ls' ? { entries: [{ name: 'dokumente', dir: true }] } :
        op === 'send' ? { name: 'Ablaufplan.docx', bytes: 13 } : { ok: true };
      return r.fulfill({ json: data });
    });
    await p.goto(PF.APP + '#db=38471.' + 'a'.repeat(43));
    await p.locator('#gate-pw').fill('pw-test-123');
    if (await p.locator('#gate-pw2').isVisible()) await p.locator('#gate-pw2').fill('pw-test-123');
    await p.locator('#gate-go').click();
    await p.locator('#profil-terminal-oeffnen').click();
    const inp = p.locator('#profil-terminal-eingabe'), out = p.locator('#profil-terminal-ausgabe');
    async function taste(wert, key) { await inp.fill(wert); await inp.press(key); }
    const erwartet = async wert => p.waitForFunction(wert => $('profil-terminal-eingabe').value === wert, wert);
    const ausgabe = async wert => p.waitForFunction(wert => $('profil-terminal-chat').textContent.includes(wert), wert);
    await chatBereit(p);
    const anzeige = () => signale.filter(n => !n.startsWith('anwesend'));
    assert.deepEqual(anzeige(), ['gate','auth'], 'signals fail silently without delaying access');
    assert.ok(signale.includes('anwesend:38471'), 'presence is announced to the bridge of this window');
    const prefix = '/sendfile /pgcl-eu3.arch07/';
    await taste('/sendfile /pg', 'Tab');   /* Paket 4: Pfadergänzung wie in der Shell (ab dem Arbeitsverzeichnis, Archiv über die Wurzel) */
    await erwartet(prefix);
    assert.deepEqual(antworten, []);
    await taste(prefix + 'doc', 'Tab');
    await ausgabe('Tab: Lokale Datenbank nicht erreichbar.');
    assert.match(await p.locator('#profil-terminal-chat').textContent(), /START_TERMINAL\.bat erneut.*Konsolenfenster offen/);
    const datei = prefix + 'dokumente/Ablaufplan.docx';
    await taste(datei, 'Enter');
    // Ohne Brücke ist die Datei nicht lesbar: Hinweis des Terminals, kein Profanity-Text
    await ausgabe('/sendfile: Lokale Datenbank nicht erreichbar.');
    /* Der Windows-Starter kann einen neuen Port und Token im vorhandenen Fenster übergeben. */
    await p.evaluate(() => { location.hash = 'db=38472.' + 'b'.repeat(43); });
    await taste(prefix + 'do', 'Tab');
    await erwartet(prefix + 'dokumente/');
    await taste(prefix + 'dokumente/Ab', 'Tab');
    await erwartet(datei);
    await inp.press('Enter');
    await ausgabe("Uploading '/pgcl-eu3.arch07/dokumente/Ablaufplan.docx': 0%");
    /* Wenn das App-Fenster nach der Abmeldung nicht geschlossen werden darf, keinen alten Port neu laden. */
    await p.evaluate(() => { window.close = function () {}; Zugang.beenden(); });
    await p.locator('#gate-end-fertig').waitFor({state:'visible'});
    assert.equal(await p.locator('#gate-reconnect').isVisible(), false);
    assert.match(await p.locator('#gate-archiv-neustart').textContent(), /START_TERMINAL\.bat erneut/);
    assert.deepEqual(antworten, ['ls','send','ls','ls','send','disconnect']);
    assert.deepEqual(anzeige(), ['gate','auth']);
    assert.ok(signale.includes('anwesend:38472'), 'a new bridge in the same window receives presence');
    assert.ok(signale.filter(n => n === 'anwesend:38471').length <= 4, 'failed presence is retried at most three times');
    console.log('OK: Tab und /sendfile bei fehlender Brücke, Wiederherstellung und richtiger Neustart nach Abmeldung');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
