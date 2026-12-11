'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {ROOT}=require('./_pfad');
(async()=>{
 // A real, private application copy: never read or overwrite the repository
 // key file, never modify the shared checkout used by parallel tests.
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ft-k4-key-'));
 let b;
 try{
  const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
  const assets=new Set(['index.html','libelle.png','karte3d.html','karte-v2-renderer.js','karte-v2-quellen.js','karte-v2-diagnose.js']);
  for(const match of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+\.(?:js|css))"/g)){
    // Include local nested script/style dependencies (e.g. pinned ZIP).
    // Only safe relative paths; never copy the real key or external URLs.
    const asset=match[1];
    if(/^(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.(?:js|css)$/.test(asset)&&asset!=='kartenschluessel.js')assets.add(asset);
  }
  for(const asset of assets){
    const dest=path.join(dir,asset);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.copyFileSync(path.join(ROOT,asset),dest);
  }
  fs.cpSync(path.join(ROOT,'vendor','maplibre-gl'),path.join(dir,'vendor','maplibre-gl'),{recursive:true});
  const APP=pathToFileURL(path.join(dir,'index.html')).href;
  const naechsteDatei=key=>{
    fs.writeFileSync(path.join(dir,'kartenschluessel.js'),'window.KARTEN_SCHLUESSEL = {carto:'+JSON.stringify(key)+'};\n','utf8');
  };
  naechsteDatei('fixture-file-A');
  b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:1500,height:1100},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.resolve();});
  const cdp=await p.context().newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
  await p.route(/^https?:/,r=>r.abort());
  const login=async()=>{
    await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');
    await p.click('#gate-go');await p.waitForFunction(()=>!document.body.classList.contains('locked'));
    const boot=await p.evaluate(()=>({error:document.getElementById('startfehler')?.textContent??null,
      zip:typeof DOSSIER_PAKET_ZIP!=='undefined'&&typeof window.zip?.ZipReader==='function'}));
    assert.deepEqual(boot,{error:null,zip:true},'private application copy must load all dependencies');
  };
  const state=()=>p.evaluate(()=>({key:VIEW.karte.cartoKey,quelle:VIEW.karte.cartoKeyQuelle,
    datei:window.KARTEN_SCHLUESSEL.carto,saved:JSON.parse(localStorage.getItem(STORAGE_KEY+'.kartenwahl')||'{}'),hinweis:karteSchluesselHinweis()}));
  // Seed the initial legacy setting explicitly in the actual page, once.
  // Subsequent reloads exercise genuine application storage, not a fixture
  // getter or a recurring initialization script.
  await p.goto(APP+'?geospatial-v2=svg');
  // The writer-lock bootstrap loads the application asynchronously after
  // navigation. Wait for the real pre-login UI, not an arbitrary delay:
  // the gate becomes visible only after all classic scripts have run.
  await p.locator('#gate-pw').waitFor({state:'visible'});
  await p.evaluate(()=>localStorage.setItem(STORAGE_KEY+'.kartenwahl',JSON.stringify({anbieter:'carto',ebenen:{kacheln:false}})));
  await p.reload();await login();
  await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'karte'}));
  let s=await state();assert.equal(s.datei,'fixture-file-A','initial file fixture');assert.equal(s.key,'fixture-file-A');assert.equal(s.quelle,'datei');assert.equal(Object.hasOwn(s.saved,'cartoKey'),false);
  await p.locator('#ke-personen').uncheck();
  await p.evaluate(()=>{const s=asErfassen();asAnwenden(s);renderModule();});
  s=await state();assert.equal(Object.hasOwn(s.saved,'cartoKey'),false,'ordinary filter/working state do not copy file key');
  assert.equal(s.saved.ebenen.personen,false);
  naechsteDatei('fixture-file-B');
  await p.reload();await login();s=await state();
  assert.equal(s.datei,'fixture-file-B','rotated fixture reached the new document');
  assert.equal(Object.hasOwn(s.saved,'cartoKey'),false,'no browser override after reload');
  assert.equal(s.saved.ebenen.personen,false,'saved filter survives reload without fixture reseed');
  assert.equal(s.key,'fixture-file-B');assert.equal(s.quelle,'datei');
  // Pre-existing equal copy: do not infer origin or remove automatically.
  await p.evaluate(()=>{const k=STORAGE_KEY+'.kartenwahl',s=JSON.parse(localStorage.getItem(k));s.cartoKey=VIEW.karte.cartoKey;delete s.cartoKeyQuelle;localStorage.setItem(k,JSON.stringify(s));});
  await p.reload();await login();s=await state();assert.equal(s.datei,'fixture-file-B');assert.equal(s.quelle,'browser-alt');assert.match(s.hinweis,/stimmt mit der Datei überein/);assert.ok(!s.hinweis.includes(s.key));
  naechsteDatei('fixture-file-C');
  await p.reload();await login();s=await state();
  assert.equal(s.datei,'fixture-file-C','second rotated file reached the new document');
  assert.equal(s.key,'fixture-file-B');assert.equal(s.saved.cartoKey,'fixture-file-B');assert.match(s.hinweis,/Vorrang vor abweichender Datei/);
  await p.evaluate(()=>{karteWahlSichern();karteRechercheFilterSichern();});
  s=await state();assert.equal(s.saved.cartoKey,'fixture-file-B');assert.equal(s.quelle,'browser-alt');
  // Real solo input: explicitly set, then clear the browser override.
  await p.goto(APP);await login();
  s=await state();assert.equal(s.datei,'fixture-file-C');assert.equal(s.key,'fixture-file-B');assert.equal(s.quelle,'browser-alt');
  await p.evaluate(()=>{VIEW.karte.wetter=false;dispatch({type:'NAVIGATION',modul:'karte'});});
  await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready()&&$('k-v2-leer')?.getAttribute('aria-pressed')==='true');
  await p.locator('details').filter({hasText:'Technische Hinweise und Diagnose'}).locator('summary').click();
  const feld=p.locator('#k-v2-carto-key'),uebernehmen=p.getByRole('button',{name:'Übernehmen',exact:true});
  await feld.fill('fixture-user-D');await uebernehmen.click();
  s=await state();assert.equal(s.key,'fixture-user-D');assert.equal(s.quelle,'nutzer');assert.equal(s.saved.cartoKey,'fixture-user-D');assert.equal(s.saved.cartoKeyQuelle,'nutzer');
  assert.ok(!(await p.locator('#k-v2-schluessel-herkunft').innerText()).includes(s.key));
  await feld.fill('');await uebernehmen.click();
  s=await state();assert.equal(s.key,'fixture-file-C');assert.equal(s.quelle,'datei');assert.equal(Object.hasOwn(s.saved,'cartoKey'),false);assert.equal(Object.hasOwn(s.saved,'cartoKeyQuelle'),false);
  await p.evaluate(()=>{karteWahlSichern();karteRechercheFilterSichern();});
  s=await state();assert.equal(Object.hasOwn(s.saved,'cartoKey'),false);assert.deepEqual(errors,[]);
  await p.close();
 }finally{try{if(b)await b.close();}finally{fs.rmSync(dir,{recursive:true,force:true});}}
 console.log('OK: Dateischlüssel, gewöhnliches Speichern, Rotation, Altbestand, ausdrückliche Browserwahl und Rückkehr zur Datei');
})().catch(e=>{console.error(e);process.exitCode=1;});
