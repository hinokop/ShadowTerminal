'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await b.newContext({viewport:{width:1280,height:1000},reducedMotion:'reduce'});
  const p=await c.newPage(),errors=[],net=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>{net.push(r.request().url());return r.abort();});
  await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.resolve();});
  const login=async()=>{
   await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');
   await p.click('#gate-go');await p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  };
  await p.goto(APP_STANDARD);await login();
  await p.evaluate(()=>{
   dispatch({type:'OZONE_ANGELEGT',ll:[52.5,13.4],name:'K5 SVG Altzone'});
   VIEW.karte.ebenen.kacheln=false;
   dispatch({type:'NAVIGATION',modul:'karte'});
   Object.assign(VIEW.karte,{lat:52.505,lon:13.405,zoom:14,init:true,auswahl:null});renderModule();
  });
  const ready=()=>p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready()&&$('k-v2-status')?.textContent.includes('noch nicht freigegeben'));
  await ready();
  const raw=()=>p.evaluate(()=>({s:localStorage.getItem(STORAGE_KEY),p:localStorage.getItem(PROFIL_KEY),n:STATE.seq.log,mode:K5_SCHREIBZUGRIFF.modus}));
  const before=await raw();
  await p.selectOption('#k-v2-form-wahl','rechteck');
  const input=async(prefix,ll,button='hinzu')=>{
   await p.fill('#'+prefix+'-form-lat',String(ll[0]));await p.fill('#'+prefix+'-form-lon',String(ll[1]));await p.click('#'+prefix+'-form-'+button);
  };
  await input('k-v2',[52.503,13.403]);await input('k-v2',[52.507,13.407]);
  const prior=await p.evaluate(()=>JSON.stringify(VIEW.karte.formEditor.draft));
  assert.deepEqual(await raw(),before);
  // Actual local source fault after positive control, not a test URL.
  await p.evaluate(()=>{
   const a=KARTE_V2_DEV.adapter(),orig=maplibregl.Map.prototype.flyTo;let map;
   maplibregl.Map.prototype.flyTo=function(...args){map=this;return orig.apply(this,args);};
   try{a.flyTo({...a.camera(),duration:0});}finally{maplibregl.Map.prototype.flyTo=orig;}
   if(!map)throw Error('real map not observed');
   map.fire('error',{sourceId:'shadow-v2-entwurf',error:new Error('K5 fixture: local preview source')});
  });
  await p.waitForSelector('#k-v2-rueckfall');await p.waitForSelector('#k-svg .k-entwurf path',{state:'attached'});
  assert.equal(await p.locator('#k-v2-map').count(),0);
  assert.equal(await p.evaluate(()=>JSON.stringify(VIEW.karte.formEditor.draft)),prior,'draft retained across real fallback');
  assert.deepEqual(await raw(),before);
  const screen=ll=>p.evaluate(ll=>{const svg=$('k-svg'),P=karteProj(),q=new DOMPoint(P.px(ll[1]),P.py(ll[0])).matrixTransform(svg.getScreenCTM());return [q.x,q.y];},ll);
  const old=await p.evaluate(()=>({d:VIEW.karte.formEditor.draft,c:KARTE_ST.camera()}));
  await p.locator('#k-svg').scrollIntoViewIfNeeded();
  const pt=await screen(old.d.punkte[1]);
  await p.mouse.move(...pt);await p.mouse.down();await p.mouse.move(pt[0]+16,pt[1]-12,{steps:5});
  await p.waitForFunction(()=>!!VIEW.karte.formEditor?.drag?.candidate);
  assert.deepEqual(await p.evaluate(()=>VIEW.karte.formEditor.draft),old.d);
  await p.mouse.up();
  const changed=await p.evaluate(()=>({d:VIEW.karte.formEditor.draft,c:KARTE_ST.camera()}));
  assert.deepEqual(changed.c,old.c);assert.equal(changed.d.verlauf.length,old.d.verlauf.length+1);assert.notDeepEqual(changed.d.punkte[1],old.d.punkte[1]);
  await p.click('#k-form-undo');
  assert.deepEqual(await p.evaluate(()=>VIEW.karte.formEditor.draft),old.d);
  assert.deepEqual(await raw(),before);
  // Escape while a numerical field has focus.
  await p.locator('#k-form-lat').focus();await p.keyboard.press('Escape');
  assert.equal(await p.locator('#k-form-editor').isVisible(),false);
  assert.equal(await p.locator('#k-svg .k-entwurf').count(),0);
  assert.deepEqual(await raw(),before);
  // Real click placement through the SVG transform.
  await p.selectOption('#k-form-wahl','rechteck');await p.locator('#k-svg').scrollIntoViewIfNeeded();
  for(const ll of [[52.503,13.403],[52.507,13.407]]){const q=await screen(ll);await p.mouse.click(...q);}
  assert.equal(await p.locator('#k-form-save').isEnabled(),true);
  const points=await p.evaluate(()=>VIEW.karte.formEditor.draft.punkte);
  assert.equal(points.length,2);
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)assert.ok(Math.abs(points[i][j]-[[52.503,13.403],[52.507,13.407]][i][j])<.00015,'SVG screen transform');
  // Quota fault after backup: transaction rolls back without publishing.
  await p.evaluate(()=>{window.__k5set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===PROFIL_KEY)throw Error('quota');return window.__k5set.call(this,k,v);};});
  await p.click('#k-form-save');
  await p.waitForFunction(()=>VIEW.karte.formEditor&&!VIEW.karte.formEditor.busy&&!!VIEW.karte.formEditor.fehler);
  await p.evaluate(()=>{Storage.prototype.setItem=window.__k5set;delete window.__k5set;});
  const failure=await raw();assert.deepEqual({s:failure.s,p:failure.p,n:failure.n},{s:before.s,p:before.p,n:before.n});
  assert.equal(await p.evaluate(()=>PROFIL.v),1);
  assert.equal(await p.evaluate(()=>localStorage.getItem(STORAGE_KEY+'.geometrie-transaktion')),null);
  assert.deepEqual(await p.evaluate(()=>VIEW.karte.formEditor.draft.punkte),points);
  await p.click('#k-form-save');await p.waitForFunction(()=>PROFIL.v===2&&!VIEW.karte.formEditor);
  const after=await raw();assert.equal(after.n,before.n+1);
  const saved=await p.evaluate(()=>PROFIL.zonen.at(-1));assert.equal(saved.geometrie.typ,'rechteck');assert.ok(!('r'in saved));
  assert.equal(await p.locator('#k-svg .k-entwurf').count(),0);
  // Rejected direct import clears visible draft, despite no normal render.
  await p.selectOption('#k-form-wahl','kreis');await input('k',[52.505,13.405]);
  await p.evaluate(()=>dispatch({type:'PROFIL_IMPORT',profil:{v:99},datei:'invalid.json'}));
  assert.equal(await p.locator('#k-form-editor').isVisible(),false);
  assert.equal(await p.locator('#k-svg .k-entwurf').count(),0);
  assert.deepEqual(await raw(),after);
  await p.selectOption('#k-form-wahl','kreis');await input('k',[52.505,13.405]);
  await p.evaluate(()=>Zugang.sperren('K5 Test'));
  assert.equal(await p.evaluate(()=>VIEW.karte.formEditor),null);await login();
  assert.equal(await p.locator('#k-form-editor').isVisible(),false);
  await p.reload();await login();
  assert.ok(await p.evaluate(id=>PROFIL.v===2&&K5_SCHREIBZUGRIFF.exklusiv&&PROFIL.zonen.some(z=>z.id===id&&z.geometrie?.typ==='rechteck'),saved.id));
  assert.ok(await p.evaluate(()=>PROFIL.zonen.some(z=>z.name==='K5 SVG Altzone'&&z.r===200)));
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
  console.log('OK: K5c real V2 fallback, SVG drag/click/undo/escape, rollback/retry, denied import, lock/restart');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
