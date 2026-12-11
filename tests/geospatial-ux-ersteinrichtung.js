'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright'),path=require('node:path');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const k='fieldterminal.v1',pk=k+'.profil',ak=k+'.auth',mk=k+'.ersteinrichtung-v3';
 const scripts=['szenario.js','karte-geometrie.js','karte-geometrie-profil.js','profil-zustand-validierung.js','profil-bild-codec.js','profil-bild-migration.js','profil-bild-koordinator.js','profil-bild-idb.js','profil-bild-start.js'];
 try{
  // Use a real application-generated empty pair and the production
  // credential record, then exercise the detached transaction on a
  // different, intercepted local fixture origin. No real user data.
  const source=await b.newContext({reducedMotion:'reduce'}),p0=await source.newPage();
  await p0.route(/^https?:/,r=>r.abort());await p0.goto(APP_STANDARD);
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
  console.log('UX3d-2a: initial origin inventory, actual empty IDB, six interrupted primary writes, exact recovery and foreign-state rejection');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
