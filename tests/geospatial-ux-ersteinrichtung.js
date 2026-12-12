'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright'),path=require('node:path');
const {APP_LEGACY,APP_PRODUCTION}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const k='fieldterminal.v1',pk=k+'.profil',ak=k+'.auth',mk=k+'.ersteinrichtung-v3';
 const scripts=['szenario.js','karte-geometrie.js','karte-geometrie-profil.js','profil-zustand-validierung.js','profil-bild-codec.js','profil-bild-migration.js','profil-bild-koordinator.js','profil-bild-idb.js','profil-bild-start.js'];
 try{
  // Use a real application-generated empty pair and the production
  // credential record, then exercise the detached transaction on a
  // different, intercepted local fixture origin. No real user data.
  const source=await b.newContext({reducedMotion:'reduce'}),p0=await source.newPage();
  await p0.route(/^https?:/,r=>r.abort());await p0.goto(APP_LEGACY);
  await p0.fill('#gate-pw','pw-test-123');await p0.fill('#gate-pw2','pw-test-123');await p0.click('#gate-go');
  await p0.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  const seed=await p0.evaluate(()=>{
   const st=JSON.parse(JSON.stringify(STATE)),pr=PROFIL_BILD_CODEC.auslagern(dossierProfilText());
   if(!pr.ok)throw Error(pr.grund);
   st.log=[];st.seq.log=0;
   const files=PROFIL_ZUSTAND_VALIDIERUNG.dateireferenzen([pr.profil]);
   if(!files||files.referenzen.length||files.fehlend||files.anlagen)throw Error('Initial fixture file inventory invalid');
   if(!profilStartZielV3(st,pr.profil))throw Error('Initial target fixture invalid');
   return {paar:{zustand:JSON.stringify(st),profil:JSON.stringify(pr.profil)},auth:localStorage.getItem(AUTH_KEY)};
  });
  // The actual new detached builder may run with a non-empty live
  // profile and must not read its data into the candidate or write it.
  const detached=await p0.evaluate(()=>{
   const before=bildSchreibPaar(),raw=localStorage.getItem(PROFIL_KEY),t=Date.now();
   const pr=PROFIL.eigene;
   PROFIL.eigene=[{id:'P-7777',name:'must not enter new installation'}];
   let paar;
   try{paar=profilErstpaarV3(t);}finally{PROFIL.eigene=pr;}
   const st=JSON.parse(paar.zustand),q=JSON.parse(paar.profil);
   const exact=JSON.stringify(before)===JSON.stringify(bildSchreibPaar())&&raw===localStorage.getItem(PROFIL_KEY);
   const prepared=profilStartZielV3(st,q)&&PROFIL_BILD_CODEC.referenzen(paar.profil).ok&&q.eigene.length===0&&st.dossiers.eigene.length===0&&st.log.length===0&&st.idv===2&&q.v===3;
   return {paar,exact,prepared,auth:localStorage.getItem(AUTH_KEY)};
  });
  assert.equal(detached.exact,true);assert.equal(detached.prepared,true);
  await source.close();
  async function load(p){await p.goto('https://erstprofil.invalid/');for(const f of scripts)await p.addScriptTag({path:path.join(__dirname,'..',f)});}
  async function fixture(fn){
   const c=await b.newContext(),p=await c.newPage();await p.route('https://erstprofil.invalid/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Ersteinrichtungsprobe</title>'}));
   try{await load(p);await fn(p);}finally{await c.close();}
  }
  const opts={seed,k,pk,ak,mk};
  // Every existing local key, even a backup or an empty string, blocks
  // the fresh path. So does any existing database or absent inventory API.
  await fixture(async p=>{
   const x=await p.evaluate(async({k,mk})=>{
    const A=PROFIL_BILD_START,gate={freigabe:()=>true};
    const out=[(await A.neuLeer(localStorage,indexedDB,gate)).ok];
    for(const key of [k,k+'.profil',k+'.auth',k+'.v4-sicherung',mk,'foreign']){
     localStorage.setItem(key,'');out.push(!(await A.neuLeer(localStorage,indexedDB,gate)).ok&&localStorage.getItem(key)==='');localStorage.removeItem(key);
    }
    out.push(!(await A.neuLeer(localStorage,{},gate)).ok,!(await A.neuLeer(localStorage,indexedDB,{freigabe:()=>false})).ok);
    await new Promise((ok,no)=>{const q=indexedDB.open('foreign-data',1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onsuccess=()=>{q.result.close();ok();};q.onerror=()=>no(q.error);});
    out.push(!(await A.neuLeer(localStorage,indexedDB,gate)).ok,localStorage.length===0,(await indexedDB.databases()).some(x=>x.name==='foreign-data'));
    return out;
   },opts);assert.ok(x.every(Boolean),JSON.stringify(x));
  });
  // Actual quota/throw before and after each of the durable primary
  // writes. Recovery may only complete the exact recorded prefix.
  for(const field of [ak,k,pk])for(const after of [false,true])await fixture(async p=>{
   const broken=await p.evaluate(async({seed,k,pk,ak,mk,field,after})=>{
    const A=PROFIL_BILD_START,set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){if(this===localStorage&&key===field){if(after)set.call(this,key,value);throw new DOMException('Fixture quota','QuotaExceededError');}return set.call(this,key,value);};
    let r;try{r=await A.neuAnlegen(localStorage,indexedDB,{...seed,scenario:SCENARIO,freigabe:()=>true,zielPruefen:()=>true});}finally{Storage.prototype.setItem=set;}
    return {ok:r.ok,grund:r.grund,marker:localStorage.getItem(mk),auth:localStorage.getItem(ak),state:localStorage.getItem(k),profile:localStorage.getItem(pk)};
   },{...opts,field,after});
   assert.equal(broken.ok,false);assert.ok(broken.marker,broken.grund||'Ersteinrichtungsmarker fehlt');
   const fields=[ak,k,pk],values=[seed.auth,seed.paar.zustand,seed.paar.profil],seen=[broken.auth,broken.state,broken.profile],nr=fields.indexOf(field)+(after?1:0);
   assert.deepEqual(seen,values.map((v,i)=>i<nr?v:null));
   await load(p);
   const recovered=await p.evaluate(async({seed,k,pk,ak,mk})=>{
    const A=PROFIL_BILD_START,r=await A.neuWiederanlauf(localStorage,indexedDB,{scenario:SCENARIO,freigabe:()=>true});
    const v=await A.v3Laden(localStorage,indexedDB,{scenario:SCENARIO,freigabe:()=>true});
    return {ok:r.ok,loaded:v.ok,auth:localStorage.getItem(ak),state:localStorage.getItem(k),profile:localStorage.getItem(pk),marker:localStorage.getItem(mk),length:localStorage.length};
   },opts);
   assert.deepEqual(recovered,{ok:true,loaded:true,auth:seed.auth,state:seed.paar.zustand,profile:seed.paar.profil,marker:null,length:3});
  });
  // Conflicting primary or foreign key during recovery is preserved,
  // and a second creation attempt cannot replace the original pair.
  await fixture(async p=>{
   const x=await p.evaluate(async({seed,k,pk,ak,mk})=>{
    const A=PROFIL_BILD_START,opts={...seed,scenario:SCENARIO,freigabe:()=>true,zielPruefen:()=>true};
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){if(this===localStorage&&key===ak)throw Error('fixture');return set.call(this,key,value);};
    try{await A.neuAnlegen(localStorage,indexedDB,opts);}finally{Storage.prototype.setItem=set;}
    const raw=localStorage.getItem(mk);localStorage.setItem(pk,'foreign-profile');
    const r=await A.neuWiederanlauf(localStorage,indexedDB,opts);
    const unchanged=!r.ok&&localStorage.getItem(pk)==='foreign-profile'&&localStorage.getItem(mk)===raw&&localStorage.getItem(k)===null;
    localStorage.removeItem(pk);localStorage.setItem('foreign','x');
    const f=await A.neuWiederanlauf(localStorage,indexedDB,opts);
    const blocked=!f.ok&&localStorage.getItem('foreign')==='x'&&localStorage.getItem(mk)===raw;
    localStorage.removeItem('foreign');
    const good=await A.neuWiederanlauf(localStorage,indexedDB,opts),again=await A.neuAnlegen(localStorage,indexedDB,opts);
    return {unchanged,blocked,good:good.ok,again:!again.ok,exact:localStorage.getItem(pk)===seed.paar.profil&&localStorage.getItem(k)===seed.paar.zustand&&localStorage.getItem(ak)===seed.auth&&localStorage.getItem(mk)===null};
   },opts);assert.deepEqual(x,{unchanged:true,blocked:true,good:true,again:true,exact:true});
  });
  // Uninterrupted creation and denied/malformed orders.
  await fixture(async p=>{
   const x=await p.evaluate(async({seed,k,pk,ak,mk})=>{
    const A=PROFIL_BILD_START,o={...seed,scenario:SCENARIO,freigabe:()=>true,zielPruefen:()=>true};
    const no=await A.neuAnlegen(localStorage,indexedDB,{...o,freigabe:()=>false});
    const invalid=await A.neuAnlegen(localStorage,indexedDB,{...o,auth:'{}'});
    const target=await A.neuAnlegen(localStorage,indexedDB,{...o,zielPruefen:()=>false});
    const untouched=localStorage.length===0&&(await indexedDB.databases()).length===0;
    const good=await A.neuAnlegen(localStorage,indexedDB,o);
    const I=PROFIL_BILD_IDB,db=await I.oeffnen(indexedDB,undefined,{nurVorhanden:true});
    const empty=await I.leerPruefen(db);db.close();
    const noReopen=await I.oeffnen(indexedDB,undefined,{nurNeu:true}).then(d=>{d.close();return false;},()=>true);
    return {no:!no.ok,invalid:!invalid.ok,target:!target.ok,untouched,good:good.ok,empty,noReopen,exact:localStorage.getItem(pk)===seed.paar.profil&&localStorage.getItem(k)===seed.paar.zustand&&localStorage.getItem(ak)===seed.auth&&localStorage.getItem(mk)===null};
   },opts);assert.deepEqual(x,{no:true,invalid:true,target:true,untouched:true,good:true,empty:true,noReopen:true,exact:true});
  });
  // The actual preloader must block both legacy and v3 loaders on an
  // incomplete/foreign marker, even with no Web Locks or marker read failure.
  // Inject only at browser fixture level, never through an app URL switch.
  for(const mode of ['invalid','no-lock','read-failure','conflict','valid']){
   const c=await b.newContext({reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>r.abort());
   const raw=JSON.stringify({v:1,auth:detached.auth,zustand:detached.paar.zustand,profil:detached.paar.profil});
   await c.addInitScript(({mode,k,pk,ak,mk,raw})=>{
    if(sessionStorage.getItem('first-fixture-installed')!=='1'){
     sessionStorage.setItem('first-fixture-installed','1');
     localStorage.setItem(mk,mode==='invalid'?'{}':raw);
     if(mode==='conflict')localStorage.setItem(pk,'foreign-profile');
    }
    if(mode==='no-lock')Object.defineProperty(navigator,'locks',{value:undefined});
    if(mode==='read-failure'){
     const get=Storage.prototype.getItem;
     Storage.prototype.getItem=function(key){if(this===localStorage&&key===mk)throw Error('fixture marker read failure');return get.call(this,key);};
     window.__erstRaw=key=>get.call(localStorage,key);
    }else window.__erstRaw=key=>localStorage.getItem(key);
   },{mode,k,pk,ak,mk,raw});
   try{
    await p.goto(APP_PRODUCTION);
    if(mode==='valid'){
     await p.waitForFunction(()=>!!window.K5_STARTSTATUS||window.K5_SCHREIBZUGRIFF?.modus==='gesperrt');
     const restored=await p.evaluate(({k,pk,ak,mk})=>({state:localStorage.getItem(k),profile:localStorage.getItem(pk),auth:localStorage.getItem(ak),marker:localStorage.getItem(mk),status:window.K5_STARTSTATUS,mode:K5_SCHREIBZUGRIFF.modus,form:!document.getElementById('gate-form').hidden}),{k,pk,ak,mk});
     assert.equal(restored.state,detached.paar.zustand);assert.equal(restored.profile,detached.paar.profil);assert.equal(restored.auth,detached.auth);assert.equal(restored.marker,null);assert.match(restored.status,/Ersteinrichtung abgeschlossen/);assert.equal(restored.mode,'exklusiv');assert.equal(restored.form,true);
     assert.equal(await p.isVisible('#gate-pw2'),false);
     await p.fill('#gate-pw','pw-test-123');await p.click('#gate-go');
     await p.waitForFunction(()=>APP_BEREIT&&!document.body.classList.contains('locked')&&!AUTH_V3_AKTIV&&!BILD_SCHREIB_AKTIV&&!AUTH_PENDING.length);
     assert.equal(await p.evaluate(()=>PROFIL.v===3&&bildSchreibRohGleich(bildSchreibPaar())),true);
    }else{
     await p.waitForFunction(()=>window.K5_SCHREIBZUGRIFF?.modus==='gesperrt');
     const blocked=await p.evaluate(({k,pk,ak,mk})=>({state:__erstRaw(k),profile:__erstRaw(pk),auth:__erstRaw(ak),marker:__erstRaw(mk),loader:typeof APP_BEREIT,hidden:document.getElementById('gate-form').hidden,reason:document.getElementById('gate-msg').textContent}),{k,pk,ak,mk});
     assert.deepEqual({state:blocked.state,profile:blocked.profile,auth:blocked.auth,marker:blocked.marker,loader:blocked.loader,hidden:blocked.hidden},{state:null,profile:mode==='conflict'?'foreign-profile':null,auth:null,marker:mode==='invalid'?'{}':raw,loader:'undefined',hidden:true});
     assert.match(blocked.reason,/Ersteinrichtung nicht bestätigt/);
    }
    assert.deepEqual(errors,[]);
   }finally{await c.close();}
  }
  console.log('UX3d-2a/b1: initial inventory, exact interruption recovery, detached real builder and preloader marker barrier');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
