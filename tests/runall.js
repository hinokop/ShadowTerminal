/* Standard-Testauswahl der Playwright-Tests, unabhängig vom Ablageort des Projekts. Sie umfasst nicht alle Skripte in tests/ (siehe GRUPPEN);
   Historische UI-Tests (siehe docs/r5-bereinigung.md) sind per Namen weiterhin aufrufbar.
   Aufruf (im Ordner tests/, Playwright installiert):   node runall.js            Standardauswahl
                                                        node runall.js zev zp     nur diese Skripte (ohne .js)
                                                        node runall.js --geospatial  gezielte Kartenregression
   --rest ist das disjunkte Komplement zu --geospatial; --plan prüft die vollständige Partition und alle Pflichtdateien, ohne Tests zu starten.
   Je Gruppe laufen die Skripte parallel, höchstens FT_PARALLEL gleichzeitig (Vorgabe: os.availableParallelism(), ältere Node-Versionen: Anzahl der Kerne); Ausgaben und von den Tests geschriebene Dateien (zum Beispiel Screenshots) liegen in <TMP>/ft-out/.
   Ergebnis je Skript: grün; rot (Exit-Code != 0, Zeitüberschreitung nach 170 s oder Treffer auf FAIL, FEHLER: n, Fehlschläge: n, Error);
   ungeprüft (Exit 0, aber keine Ausgabe: das Skript hat nichts belegt); fehlt (Datei nicht vorhanden). Bekannt rote und unzuverlässige Skripte
   werden getrennt ausgewiesen. Exit-Code 1 bei jedem anderen roten oder ungeprüften Skript und bei einem ausdrücklich angeforderten, fehlenden Skript. */
const { spawn } = require('child_process'); const fs = require('fs'); const os = require('os'); const path = require('path');
// S2b: geprüfte, unabhängige Browserfälle laufen paarweise; echte Kennwort-/Lifecycle-,
// Editor-, XMPP- und Lastfälle behalten ihre isolierten Gruppen. Keine globale Erhöhung der Parallelität.
const GRUPPEN = [
  ['b1-start-adresse'],
  ['geospatial-ux-ersteinrichtung'], ['geospatial-ux-erststart-live'], ['geospatial-ux-bestandsuebernahme'],
  ['ablage-eingang-parallel'],
  ['geospatial-ux-dossier-karte','geospatial-ux-dossier-struktur','geospatial-ux-dossier-bytes','geospatial-ux-dossier-zip','geospatial-ux-dossier-reserve','geospatial-ux-dossier-projektion','geospatial-ux-dossier-belege','geospatial-ux-dossier-referenzen'],
  ['profil-bild-codec', 'profil-bild-migration', 'profil-bild-koordinator', 'profil-bild-aufloesung'], ['profil-bild-idb'], ['profil-bild-koordinator-browser'], ['profil-bild-aufloesung-browser'], ['geospatial-s2b-bild-schreiben'], ['geospatial-s2b-bild-aktion'], ['geospatial-s2b-bild-live', 'geospatial-s2b-dossier-live'], ['geospatial-s2b-zustand-live', 'geospatial-s2b-meta-live'], ['geospatial-s2b-verknuepfungen-live'], ['geospatial-s2b-entsperren-live'], ['geospatial-s2b-editor-live'], ['geospatial-s2b-karte-rest-live', 'geospatial-s2b-module-live'], ['geospatial-s2b-fallbriefing-live', 'geospatial-s2b-recherche-live'], ['geospatial-s2b-xmpp-live'], ['geospatial-s2b-arbeitsstand-live', 'geospatial-s2b-auth-outbox-live'], ['geospatial-s2b-lifecycle-live'], ['geospatial-s2b-identitaetanlagen-live'], ['geospatial-s2b-bild-ui', 'geospatial-s2b-bild-terminal'], ['geospatial-s2a-startschutz'], ['geospatial-s2a-wiederanlauf'], ['geospatial-s2a-referenzprofil'], ['geospatial-s2a-transaktionsvertrag'], ['geospatial-s2a-v3-wiederanlauf'], ['geospatial-s2c-exportplan'], ['geospatial-s2c-importplan'], ['geospatial-s2c-startintegration'], ['geospatial-s3-sicherungen'], ['geospatial-v5a-inventar'], ['geospatial-v5d-live'],
  ['geospatial-k5-geometrie', 'geospatial-k5-profilvertrag', 'geospatial-k5-entwurf', 'geospatial-k5-messung'], ['geospatial-k5-profilschutz'], ['geospatial-k5-editor'], ['geospatial-k5-svg-editor'], ['geospatial-k5-messwerkzeuge'], ['geospatial-k5-verweise'], ['geospatial-k5-verbraucher'], ['geospatial-k5-protokoll'], ['geospatial-k5-schreibgrenze'], ['geospatial-k5-zonenfit'], ['geospatial-k5-export-sitzung'], ['geospatial-k5-review-kapazitaet'],
  ['geospatial-k4-suche', 'geospatial-k1-klickvertrag', 'geospatial-k1-zonen', 'geospatial-k1-modell', 'geospatial-k1-lebenszyklus', 'zonen-vorschau', 'geospatial-k2-quellen', 'geospatial-k6a-quellenvertrag'],
  ['geospatial-video-v0'], ['geospatial-video-v0-gui'], ['geospatial-wetter-vertrag'], ['geospatial-k6b-hamburg'], ['geospatial-k6c-kartenstabilitaet'], ['geospatial-k2-browser'], ['geospatial-k2-objekte'], ['geospatial-k2-anbindung'], ['geospatial-k2-basiskarten'], ['geospatial-k2-lebenszyklus'], ['geospatial-k2-werkzeuge'], ['geospatial-k2-kamera-suche'], ['geospatial-k2-startprofil'], ['geospatial-k2-gebaeude'], ['geospatial-k4-rueckfall'], ['geospatial-k4-stilfehler'], ['geospatial-k4-schluessel'], ['geospatial-k4-solo'], ['geospatial-k4-parken'], ['geospatial-k4-parken-online'], ['geospatial-k4-parkgrenzen'], ['geospatial-k4-sammelmarker'], ['geospatial-k4-svg-modell'], ['geospatial-k4-last'],
  ['kt', 'kv3', 'alterung', 'pin-nummern-tasten', 'speicher-voll'], ['rs'],
  ['meldungen-bruecke', 'meldungen-modul', 'meldungen-widerruf', 'meldungen-ablage'], ['meldungen-karte'], ['orte'], ['meldungen-pin'], ['meldungen-medien'], ['dokumente-text'], ['dokumente-suche'], ['meldungen-terminal'], ['terminal-zustand'], ['terminal-prozesse'],
  ['un'], ['p4', 'pn', 'kc'],
  ['kartenprotokoll', 'pins', 'unterlagen', 'aussagen-alt', 'fallpaket', 'recherche'], ['kartensprung', 'identitaeten', 'verlaesslichkeit', 'arbeitsnavigation', 'kartenbereinigung', 'profil-arbeitsansicht'], ['profil-assessment', 'missionstrennung', 'dossier-einheitlich', 'phase5b2-recherchezugang', 'phase5b3-dossieroberflaeche', 'phase5b4-arbeitszugang', 'phase5b5-dossier-nachtraege', 'phase5b6-dossier-kennungen', 'phase5b7-missionsbetrieb', 'phase5c1a-profiltexte', 'phase5c1b-zustandsformat', 'phase5c1b-ladefehler', 'phase5c2a-altdaten', 'phase5c2b-tickblock', 'phase5c2b-sichtungtext', 'phase5c2b-frischer-zustand', 'phase5c2b-karte-altbestand', 'dossier-kurzlage', 'dossier-nummern', 'dossier-maske', 'sichtung-pin', 'sichtung-import', 'bearbeitet-hinweis', 'dossier-sperre'], ['recherche-oberflaeche', 'karten-messen', 'ablage-eingang', 'lage-box', 'terminal-bruecken-ausfall', 'fall-modul', 'dossier-fallverweise', 'dossier-galerie-nummern', 'profil-seq-galerie', 'sichtung-export', 'arbeitsstand', 'lagebriefing', 'briefing-eintraege', 'fallpaket-x', 'arbeitsstand-tasten', 'terminal-konsole', 'terminal-link-kette', 'terminal-shell-kern', 'terminal-einwahl-abschluss', 'terminal-einwahl-realismus', 'terminal-tmux', 'terminal-befehlstabelle', 'terminal-auswahlliste', 'terminal-vorschlag', 'terminal-einfaerbung', 'terminal-ppp-persist', 'terminal-plog', 'terminal-tmux-bereiche', 'terminal-predict-anzeige', 'terminal-einwahl-zeiten', 'terminal-ppp-abbruch', 'terminal-link-end', 'terminal-onion', 'terminal-profanity-fenster', 'terminal-profanity-win10', 'terminal-nmap', 'terminal-profanity-sendfile', 'terminal-link-anzeige', 'terminal-profanity-kontakt', 'terminal-profanity-offline', 'terminal-strg-rechts', 'terminal-vorschlag-ergaenzung', 'terminal-benutzer', 'karte-sperre-pins', 'terminal-navigation', 'terminal-sudo', 'terminal-fs-ist', 'terminal-fs-sperrstand', 'terminal-fs-schnittstelle', 'terminal-fs-vergleich', 'terminal-pwd-bash', 'terminal-cd-bash', 'terminal-ls-gnu', 'terminal-locale', 'terminal-pin-suche', 'terminal-namensnavigation', 'terminal-vault', 'terminal-objektnavigation', 'terminal-archiv-zugriff', 'terminal-vfs', 'terminal-vfs-review', 'terminal-vfs-sicherung', 'terminal-home-bruecke', 'terminal-intel', 'terminal-intel-schutz', 'terminal-intel-export', 'terminal-sys', 'terminal-sys-review', 'terminal-paket4-versand', 'terminal-paket4-review', 'terminal-paket4-exporte', 'terminal-paket4-review3', 'terminal-paket5-recherche', 'terminal-paket5-last', 'terminal-paket5-a0', 'terminal-t6-shell', 'terminal-t6-schutz']
];
/* Phase 5b7: Tests des stillgelegten Missionsablaufs, nicht mehr in der Standardauswahl, per Namen aufrufbar
   (Befunde: docs/phase5-missionsinventar.md, Abschnitte 5b7/5b8). Ein roter Lauf dort ist kein Befund gegen die Anwendung. */
const HISTORISCH = ['zn', 'zn3', 'zev', 'al', 'abd', 'zb', 'ds2', 'zp', 'sm', 'kwz', 'nx', 'm1flow', 'dp', 'wk3',
  /* Phase 5b8: Code der alten Module entfernt */ 'fg', 'tx', 'fgy', 'p3', 'ak2', 'au', 'p2',
  /* Phase 5b9: Dialogkern entfernt */ 'fd'];
const BEKANNT = { m1flow: 'Missionsablauf, auch auf main rot', 'lage-box': 'unter Parallellast instabil (animationKeinRueckfall), einzeln grün', wk3: 'unzuverlässig', dp: 'unzuverlässig' };
/* Phase 5c1b (Review #111): Bei diesen Skripten gilt ein roter Lauf nur als bekannt, wenn ausschließlich die genannten Prüfungen (Schlüssel der
   ausgegebenen Ergebnisliste mit Wert false) fehlschlagen; jede andere Prüfung, ein Absturz oder eine Fehlerausgabe zählt als unerwartet rot. */
const BEKANNT_NUR = { 'lage-box': ['animationKeinRueckfall'] };
const FEHLER = /(^|\s)FAIL\b|FEHLER: [1-9]|Fehlschläge: [1-9]|Error/;
// Höchstzahl gleichzeitig laufender Skripte. Zu viele Browser auf wenigen Kernen lassen Tests am Start scheitern (Absturz, Ladezeit).
// availableParallelism zählt die dem Prozess verfügbaren Kerne (u. a. CPU-Affinität); os.cpus() alle Kerne des Rechners.
const PARALLEL = Math.max(1, Number(process.env.FT_PARALLEL) || (os.availableParallelism ? os.availableParallelism() : os.cpus().length) || 1);
// Art eines roten Ergebnisses, nur zur Anzeige: Absturz oder Start (Laden, Anmeldung) getrennt von fachlichen Fehlschlägen.
function fehlerArt(text) {
  if (/Target crashed|Target page, context or browser has been closed|browserType\.launch/.test(text)) return 'Absturz';
  if (/page\.goto: Timeout|waiting for locator\('#(gate-pw2?|gate-go|profil-terminal-oeffnen)'\)/.test(text.split('\n').slice(0, 6).join('\n'))) return 'Start';
  return 'fachlich';
}
// Eine Gruppe mit begrenzter Gleichzeitigkeit; Reihenfolge der Ergebnisse wie in der Gruppe.
async function gruppeLaufen(namen) {
  const erg = new Array(namen.length); let naechster = 0;
  const arbeiter = async () => { while (naechster < namen.length) { const i = naechster++; erg[i] = await lauf(namen[i]); } };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, namen.length) }, arbeiter));
  return erg;
}
const ausgabe = path.join(process.env.TMPDIR || os.tmpdir(), 'ft-out'); fs.mkdirSync(ausgabe, { recursive: true });
// Targeted map suite follows the same group boundaries as the full run.
const GEO_SCHNITTSTELLEN = new Set([
  'meldungen-karte', 'orte', 'meldungen-pin', 'kt', 'zonen-vorschau', 'kartenprotokoll', 'pins', 'kartensprung', 'identitaeten',
  'kartenbereinigung', 'dossier-maske', 'sichtung-pin', 'karten-messen',
  'karte-sperre-pins', 'terminal-objektnavigation'
]);
const argumente = process.argv.slice(2);
const geo = argumente.length === 1 && argumente[0] === '--geospatial';
const rest = argumente.length === 1 && argumente[0] === '--rest';
const plan = argumente.length === 1 && argumente[0] === '--plan';
if (argumente.some(x => x.startsWith('--')) && !geo && !rest && !plan) {
  console.error('Aufruf: node runall.js [--geospatial | --rest | --plan | testname ...]');
  process.exit(1);
}
const geoGruppen = GRUPPEN.map(g => g.filter(n => n.startsWith('geospatial-') || GEO_SCHNITTSTELLEN.has(n))).filter(g => g.length);
// Guard against accidentally dropping a mandatory interface regression.
// Newly added geospatial-* scripts enter the focused suite automatically
// when registered in the standard selection.
if (!geoGruppen.flat().some(n => n.startsWith('geospatial-')) ||
    Array.from(GEO_SCHNITTSTELLEN).some(n => !geoGruppen.flat().includes(n))) {
  console.error('Geospatial-Auswahl unvollständig; GRUPPEN prüfen.');
  process.exit(1);
}
const standard=GRUPPEN.flat(), geoNamen=geoGruppen.flat(), geoSet=new Set(geoNamen);
const restGruppen=GRUPPEN.map(g=>g.filter(n=>!geoSet.has(n))).filter(g=>g.length);
const restNamen=restGruppen.flat(), teile=geoNamen.concat(restNamen);
if(new Set(standard).size!==standard.length||new Set(teile).size!==teile.length||
   teile.length!==standard.length||standard.some(n=>!teile.includes(n))||
   !geoNamen.length||!restNamen.length){
  console.error('CI-Testpartition unvollständig oder überlappend');process.exit(1);
}
if(plan){
  const fehlt=standard.filter(n=>!fs.existsSync(path.join(__dirname,n+'.js')));
  if(fehlt.length){console.error('Pflichtskripte fehlen: '+fehlt.join(', '));process.exit(1);}
  // Inventory the actual selected source scripts, not assumptions from
  // their names. Keep the fixture split auditable in CI preflight.
  const startpfade={produktion:[],legacyAlias:[],direkterIndex:[],ohnePfad:[]};
  for(const n of standard){
    const q=fs.readFileSync(path.join(__dirname,n+'.js'),'utf8');
    if(/\bAPP_PRODUCTION\b|\bSVG_PRODUCTION\b/.test(q))startpfade.produktion.push(n);
    if(/require\(['"]\.\/_pfad['"]\)/.test(q)&&/\b(?:APP|APP_STANDARD|SVG_APP|APP_LEGACY)\b/.test(q))startpfade.legacyAlias.push(n);
    if(q.split(/\r?\n/).some(l=>/index\.html/.test(l)&&/file:\/\/|\.goto\(|pathToFileURL/.test(l)))startpfade.direkterIndex.push(n);
    if(!/require\(['"]\.\/_pfad['"]\)/.test(q))startpfade.ohnePfad.push(n);
  }
  console.log(JSON.stringify({standard,geospatial:geoNamen,rest:restNamen,startpfade},null,2));process.exit(0);
}
const wahl = geo ? geoNamen : rest ? restNamen : argumente;
if (!fs.existsSync(path.join(__dirname, '..', 'kartenschluessel.js'))) console.log('Hinweis: ../kartenschluessel.js fehlt (lokale Datei, nie einchecken). Ohne sie erscheint ein Startfehler, einige Tests (zum Beispiel zn, pn) scheitern dann.\n');
function lauf(name) {
  return new Promise(res => {
    const start=process.hrtime.bigint();
    const datei = path.join(__dirname, name + '.js');
    if (!fs.existsSync(datei)) return res({ name, status: 'fehlt', ms:0 });
    const out = fs.createWriteStream(path.join(ausgabe, name + '.txt')); let text = '';
    const k = spawn(process.execPath, [datei], { cwd: ausgabe, env: process.env }); let zeit = false;
    const t = setTimeout(() => { zeit = true; k.kill('SIGKILL'); }, 170000);
    const sammeln = d => { text += d; out.write(d); }; k.stdout.on('data', sammeln); k.stderr.on('data', sammeln);
    k.on('close', code => {
      clearTimeout(t); out.end();
      const status = zeit ? 'Zeit' : (code !== 0 || FEHLER.test(text)) ? 'rot' : !text.trim() ? 'ungeprüft' : 'grün';
      // Synthetic scale diagnostic is useful even on successful runs. Do not
      // dump general test output or unrelated environment/configuration data.
      const praefixe = name === 'geospatial-k2-kamera-suche' ? ['K4 Maßstabsbaseline (CSS-Pixel): '] :
        name === 'geospatial-k2-objekte' ? ['K4 Z2 GeoJSON-Aktualisierungen: '] :
        name === 'geospatial-k4-last' ? ['K4 Last Hardware: ','K4 Last Messung: '] :
        name === 'geospatial-s2c-startintegration' ? ['S2c V4 Vergleich: '] :
        name === 'b1-start-adresse' ? ['B1 Zeitmessung ('] : [];
      const diagnose = text.split(/\r?\n/).filter(l => praefixe.some(p => l.startsWith(p)));
      res({ name, status, code, ms:Number(process.hrtime.bigint()-start)/1e6, art: status === 'rot' ? fehlerArt(text) : null, falsch: Array.from(text.matchAll(/"([A-Za-z0-9_]+)": false/g), m => m[1]), diagnose });
    });
  });
}
(async () => {
  const gruppen = geo ? geoGruppen : rest ? restGruppen : wahl.length ? [wahl] : GRUPPEN, erg = [];
  const start=process.hrtime.bigint();
  if (geo) console.log('Geospatial: ' + wahl.length + ' gezielte Skripte.');
  if (rest) console.log('Rest: ' + wahl.length + ' gezielte Skripte.');
  console.log('Gleichzeitig: ' + PARALLEL + ' (FT_PARALLEL)\n');
  for (const g of gruppen) erg.push(...await gruppeLaufen(g));
  let neu = 0;
  erg.forEach(r => { const b = (BEKANNT_NUR[r.name] ? (r.status === 'rot' && r.falsch.length && r.falsch.every(x => BEKANNT_NUR[r.name].indexOf(x) >= 0) ? BEKANNT[r.name] : null) : BEKANNT[r.name]) || (HISTORISCH.indexOf(r.name) >= 0 ? 'historisch, stillgelegter Missionsablauf' : null), angefordert = wahl.indexOf(r.name) >= 0; console.log(r.name.padEnd(18) + r.status + (r.art && r.art !== 'fachlich' ? ' [' + r.art + ']' : '') + (r.status !== 'grün' && r.status !== 'fehlt' && b ? '  (bekannt: ' + b + ')' : '') + (r.status === 'fehlt' && angefordert ? '  (angefordert, aber nicht vorhanden)' : '')); if ((r.status === 'rot' || r.status === 'Zeit' || r.status === 'ungeprüft') && (geo || !b)) neu++; if (r.status === 'fehlt') neu++; });
  const timing={auswahl:geo?'geospatial':rest?'rest':wahl.length?'explicit':'standard',parallel:PARALLEL,gesamtMs:Math.round(Number(process.hrtime.bigint()-start)/1e6),tests:erg.map(r=>({name:r.name,status:r.status,ms:Math.round(r.ms)}))};
  fs.writeFileSync(path.join(ausgabe,'timings.json'),JSON.stringify(timing,null,2)+'\n');
  console.log('Laufzeiten (langsamste 10): '+JSON.stringify(timing.tests.slice().sort((a,b)=>b.ms-a.ms).slice(0,10)));
  for (const r of erg) for (const zeile of r.diagnose || []) console.log(zeile);
  console.log('\n' + erg.filter(r => r.status === 'grün').length + ' grün, ' + erg.filter(r => r.status === 'ungeprüft').length + ' ungeprüft, ' + erg.filter(r => r.status === 'fehlt').length + ' nicht vorhanden, ' + neu + ' unerwartet rot, ungeprüft oder fehlend. Ausgaben: ' + ausgabe);
  process.exit(neu ? 1 : 0);
})();
