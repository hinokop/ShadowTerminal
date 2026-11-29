'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const p=await b.newPage({viewport:{width:1500,height:1100},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  // Inject the synthetic file value for the next document explicitly.
  // file:// sessionStorage is not a reliable transport for the test input.
  // Keep the real application localStorage untouched on later reloads.
  const cdp=await p.context().newCDPSession(p);
  let initId=null;
  function fixtureDatei(key,seed){
    if(window!==window.top)return;
    Element.prototype.requestFullscreen=()=>Promise.resolve();
    Object.defineProperty(window,'KARTEN_SCHLUESSEL',{configurable:true,get:()=>({carto:key}),set:()=>{}});
    if(seed)localStorage.setItem('fieldterminal.v1.kartenwahl',JSON.stringify({anbieter:'carto',ebenen:{kacheln:false}}));
  }
  async function naechsteDatei(key,seed=false){
    if(initId)await cdp.send('Page.removeScriptToEvaluateOnNewDocument',{identifier:initId});
    const {identifier}=await cdp.send('Page.addScriptToEvaluateOnNewDocument',{
      source:'('+fixtureDatei.toString()+')('+JSON.stringify(key)+','+JSON.stringify(seed)+');'
    });
    initId=identifier;
  }
  await naechsteDatei('fixture-file-A',true);
  await p.route(/^https?:/,r=>r.abort());
  const login=async()=>{
    await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');
    await p.click('#gate-go');await p.waitForFunction(()=>!document.body.classList.contains('locked'));
  };
  const state=()=>p.evaluate(()=>({key:VIEW.karte.cartoKey,quelle:VIEW.karte.cartoKeyQuelle,
    datei:window.KARTEN_SCHLUESSEL.carto,saved:JSON.parse(localStorage.getItem(STORAGE_KEY+'.kartenwahl')||'{}'),hinweis:karteSchluesselHinweis()}));
  await p.goto(APP);await login();
  await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'karte'}));
  let s=await state();assert.equal(s.datei,'fixture-file-A','initial file fixture');assert.equal(s.key,'fixture-file-A');assert.equal(s.quelle,'datei');assert.equal(Object.hasOwn(s.saved,'cartoKey'),false);
  await p.locator('#ke-personen').uncheck();
  await p.evaluate(()=>{const s=asErfassen();asAnwenden(s);renderModule();});
  s=await state();assert.equal(Object.hasOwn(s.saved,'cartoKey'),false,'ordinary filter/working state do not copy file key');
  assert.equal(s.saved.ebenen.personen,false);
  await naechsteDatei('fixture-file-B');
  await p.reload();await login();s=await state();
  assert.equal(s.datei,'fixture-file-B','rotated fixture reached the new document');
  assert.equal(Object.hasOwn(s.saved,'cartoKey'),false,'no browser override after reload');
  assert.equal(s.saved.ebenen.personen,false,'saved filter survives reload without fixture reseed');
  assert.equal(s.key,'fixture-file-B');assert.equal(s.quelle,'datei');
  // Pre-existing equal copy: do not infer origin or remove automatically.
  await p.evaluate(()=>{const k=STORAGE_KEY+'.kartenwahl',s=JSON.parse(localStorage.getItem(k));s.cartoKey=VIEW.karte.cartoKey;delete s.cartoKeyQuelle;localStorage.setItem(k,JSON.stringify(s));});
  await p.reload();await login();s=await state();assert.equal(s.datei,'fixture-file-B');assert.equal(s.quelle,'browser-alt');assert.match(s.hinweis,/stimmt mit der Datei überein/);assert.ok(!s.hinweis.includes(s.key));
  await naechsteDatei('fixture-file-C');
  await p.reload();await login();s=await state();
  assert.equal(s.datei,'fixture-file-C','second rotated file reached the new document');
  assert.equal(s.key,'fixture-file-B');assert.equal(s.saved.cartoKey,'fixture-file-B');assert.match(s.hinweis,/Vorrang vor abweichender Datei/);
  await p.evaluate(()=>{karteWahlSichern();karteRechercheFilterSichern();});
  s=await state();assert.equal(s.saved.cartoKey,'fixture-file-B');assert.equal(s.quelle,'browser-alt');
  // Real solo input: explicitly set, then clear the browser override.
  await p.goto(APP+'?geospatial-v2=solo');await login();
  s=await state();assert.equal(s.datei,'fixture-file-C');assert.equal(s.key,'fixture-file-B');assert.equal(s.quelle,'browser-alt');
  await p.evaluate(()=>{VIEW.karte.wetterOnline=false;dispatch({type:'NAVIGATION',modul:'karte'});});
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
 }finally{await b.close();}
 console.log('OK: Dateischlüssel, gewöhnliches Speichern, Rotation, Altbestand, ausdrückliche Browserwahl und Rückkehr zur Datei');
})().catch(e=>{console.error(e);process.exitCode=1;});
