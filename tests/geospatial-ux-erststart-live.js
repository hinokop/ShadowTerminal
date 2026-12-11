'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_PRODUCTION}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const k='fieldterminal.v1',pk=k+'.profil',ak=k+'.auth',mk=k+'.ersteinrichtung-v3',pw='pw-test-123';
 async function context(){const c=await b.newContext({reducedMotion:'reduce'});await c.route(/^https?:/,r=>r.abort());return c;}
 async function start(p){await p.goto(APP_PRODUCTION);await p.locator('#gate-pw').waitFor({state:'visible'});}
 async function login(p,first){await p.fill('#gate-pw',pw);assert.equal(await p.isVisible('#gate-pw2'),first);if(first)await p.fill('#gate-pw2',pw);await p.click('#gate-go');}
 async function idle(p){await p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked')&&!BILD_SCHREIB_AKTIV&&!AUTH_V3_AKTIV&&!AUTH_PENDING.length);}
 async function raw(p){return p.evaluate(({k,pk,ak,mk})=>({state:localStorage.getItem(k),profile:localStorage.getItem(pk),auth:localStorage.getItem(ak),marker:localStorage.getItem(mk)}),{k,pk,ak,mk});}
 try{
  // True production path: empty before first submit, exclusive lease,
  // no technical selection, a single setup and no second authentication.
  const c=await context(),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  try{
   await start(p);
   assert.deepEqual(await raw(p),{state:null,profile:null,auth:null,marker:null});
   assert.deepEqual(await p.evaluate(async()=>({mode:K5_SCHREIBZUGRIFF.modus,keys:localStorage.length,dbs:(await indexedDB.databases()).length,write:Store.schreibenErlaubt(),first:ERSTSTART_OFFEN})),{mode:'exklusiv',keys:0,dbs:0,write:false,first:true});
   const q=await c.newPage();await q.goto(APP_PRODUCTION);await q.waitForFunction(()=>K5_SCHREIBZUGRIFF.modus==='gesperrt');
   assert.equal(await q.evaluate(()=>typeof APP_BEREIT),'undefined');assert.equal(await q.isVisible('#gate-form'),false);
   assert.deepEqual(await raw(p),{state:null,profile:null,auth:null,marker:null});await q.close();
   await login(p,true);await idle(p);
   assert.deepEqual(await p.evaluate(()=>({v:PROFIL.v,mode:K5_SCHREIBZUGRIFF.modus,ready:APP_BEREIT,first:ERSTSTART_OFFEN,exact:bildSchreibRohGleich(bildSchreibPaar()),nav:performance.getEntriesByType('navigation')[0]?.type,auth:STATE.log.filter(e=>e.aktion==='Zugangskennung festgelegt').length})),{v:3,mode:'exklusiv',ready:true,first:false,exact:true,nav:'navigate',auth:1});
   assert.equal(await p.locator('#btn-profil-v3').count(),0);
   const img=await p.evaluate(async()=>{
    const r=await dispatch({type:'DOSSIER_BILD',id:'P-0003',bild:'data:image/jpeg;base64,YQ=='});
    return {ok:r.ok,exact:bildSchreibRohGleich(bildSchreibPaar()),ref:PROFIL.bilder['P-0003']?.id};
   });assert.equal(img.ok,true);assert.equal(img.exact,true);assert.match(img.ref,/^B1-/);
   const before=await raw(p);assert.equal(before.marker,null);assert.ok(before.auth&&!before.profile.includes('data:image/jpeg;base64,'));
   await p.reload();await p.locator('#gate-pw').waitFor({state:'visible'});
   assert.deepEqual(await raw(p),before);await login(p,false);await idle(p);
   assert.equal(await p.evaluate(()=>PROFIL.v===3&&bildSchreibRohGleich(bildSchreibPaar())),true);
   assert.equal(await p.evaluate(()=>PROFIL.bilder['P-0003'].id),img.ref);assert.deepEqual(errors,[]);
  }finally{await c.close();}
  // Real setup interruption through the UI: no ordinary session, no
  // second auth writer; on reload only the marker-owned prefix resumes.
  for(const after of [false,true]){
   const c=await context(),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   try{
    await start(p);
    await p.evaluate(({pk,after})=>{
     const set=Storage.prototype.setItem;
     Storage.prototype.setItem=function(key,value){if(this===localStorage&&key===pk){if(after)set.call(this,key,value);throw new DOMException('Fixture quota','QuotaExceededError');}return set.call(this,key,value);};
    },{pk,after});
    await login(p,true);
    await p.waitForFunction(()=>document.getElementById('gate-form').hidden&&document.getElementById('gate-msg').textContent.includes('nicht sicher eingerichtet'));
    const interrupted=await raw(p);assert.ok(interrupted.marker);
    const target=JSON.parse(interrupted.marker);
    assert.equal(interrupted.state,target.zustand);assert.equal(interrupted.auth,target.auth);assert.equal(interrupted.profile,after?target.profil:null);
    assert.equal(await p.evaluate(()=>!APP_BEREIT&&document.body.classList.contains('locked')&&!Store.schreibenErlaubt()),true);
    await p.reload();await p.locator('#gate-pw').waitFor({state:'visible'});
    assert.deepEqual(await raw(p),{state:target.zustand,profile:target.profil,auth:target.auth,marker:null});
    await login(p,false);await idle(p);assert.equal(await p.evaluate(()=>PROFIL.v===3&&bildSchreibRohGleich(bildSchreibPaar())),true);
    assert.deepEqual(errors,[]);
   }finally{await c.close();}
  }
  // Missing locks / missing IDB inventory may never create v1 as a
  // fallback on a genuinely empty origin.
  for(const mode of ['locks','inventory']){
   const c=await context(),p=await c.newPage();
   await c.addInitScript(mode=>{
    if(mode==='locks')Object.defineProperty(navigator,'locks',{value:undefined});
    else Object.defineProperty(indexedDB,'databases',{value:undefined});
   },mode);
   try{await p.goto(APP_PRODUCTION);await p.waitForFunction(()=>K5_SCHREIBZUGRIFF.modus==='gesperrt');assert.deepEqual(await raw(p),{state:null,profile:null,auth:null,marker:null});assert.equal(await p.evaluate(()=>typeof APP_BEREIT),'undefined');}finally{await c.close();}
  }
  // A foreign database is existing data, even with no primary keys.
  const other=await context(),f=await other.newPage();
  try{
   await start(f);
   await f.evaluate(()=>new Promise((ok,no)=>{const q=indexedDB.open('foreign-existing',1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onsuccess=()=>{q.result.close();ok();};q.onerror=()=>no(q.error);}));
   await f.reload();await f.waitForFunction(()=>K5_SCHREIBZUGRIFF.modus==='gesperrt');
   assert.deepEqual(await raw(f),{state:null,profile:null,auth:null,marker:null});assert.equal(await f.evaluate(async()=> (await indexedDB.databases()).some(x=>x.name==='foreign-existing')),true);
  }finally{await other.close();}
  console.log('UX3d-2b2: real production setup, exclusive lease, single credential entry, v3 mutation/restart and protected failure paths');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
