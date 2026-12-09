'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await b.newContext({viewport:{width:1400,height:1000},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>r.abort());
  await p.goto(APP_STANDARD);await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');await p.click('#gate-go');
  await p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  const k='fieldterminal.v1';
  const base=await p.evaluate(async k=>{
   dispatch({type:'OZONE_ANGELEGT',ll:[52,13],name:'S2a Referenzen'});
   const vor={zustand:localStorage.getItem(k),profil:localStorage.getItem(k+'.profil')};
   const q=JSON.parse(vor.profil),a='data:image/jpeg;base64,YWJj',b='data:image/jpeg;base64,ZGVm';
   q.bilder={'P-0003':a,'legende-fixture':b};q.galerie={'P-0003':[{id:'G-001',bild:a,text:'Test'},{id:'G-002',bild:b,text:'Test 2'}]};
   vor.profil=JSON.stringify(q);
   const plan=PROFIL_BILD_START.vorbereiten(vor,'d'.repeat(32),SCENARIO);if(!plan.ok)throw new Error(plan.grund);
   const I=PROFIL_BILD_IDB,db=await I.oeffnen(indexedDB);await I.staging(db,plan);db.close();
   localStorage.setItem(k,vor.zustand);localStorage.setItem(k+'.profil',plan.manifest.nach);
   return {state:vor.zustand,profile:plan.manifest.nach,record:plan.datensaetze[0]};
  },k);
  async function blocked(expected,profile=base.profile){
   const good=expected==='Referenzbestand geprüft';
   await p.goto(APP_STANDARD);await p.waitForFunction(good=>good?!!window.K5_STARTSTATUS:K5_SCHREIBZUGRIFF.modus==='gesperrt',good);
   const x=await p.evaluate(k=>({state:localStorage.getItem(k),profile:localStorage.getItem(k+'.profil'),marker:localStorage.getItem(k+'.bildmigration'),loaded:typeof APP_BEREIT,reason:window.K5_STARTSTATUS||document.getElementById('gate-msg').textContent}),k);
   assert.deepEqual({state:x.state,profile:x.profile,marker:x.marker,loaded:x.loaded},{state:base.state,profile,marker:null,loaded:good?'boolean':'undefined'});
   assert.ok(x.reason.includes(expected),x.reason);
  }
  await blocked('Referenzbestand geprüft');
  const result=await p.evaluate(async k=>{
   const r=await PROFIL_BILD_START.v3Laden(localStorage,indexedDB,{scenario:SCENARIO,freigabe:()=>true});
   const q=JSON.parse(localStorage.getItem(k+'.profil')),C=PROFIL_BILD_CODEC;
   const refs=C.referenzen(JSON.stringify(q));
   const wrong=JSON.parse(JSON.stringify(q));wrong.galerie['P-0003'][0].bild.laenge++;
   const conflict=C.referenzen(JSON.stringify(wrong));
   const denied=await PROFIL_BILD_START.v3Laden(localStorage,indexedDB,{scenario:SCENARIO,freigabe:()=>false});
   return {ok:r.ok,refs:r.referenzen,bindings:r.bindungen,compact:JSON.stringify(r.profil)===JSON.stringify(q),noInline:!JSON.stringify(r.profil).includes('data:image/jpeg;base64,'),count:refs.referenzen.length,conflict:!conflict.ok,denied:!denied.ok};
  },k);
  assert.deepEqual(result,{ok:true,refs:2,bindings:4,compact:true,noInline:true,count:2,conflict:true,denied:true});
  // Fault fixtures only: remove then replace with a corrupted record.
  async function fault(missing){
   await p.evaluate(async({record,missing})=>{
    const db=await PROFIL_BILD_IDB.oeffnen(indexedDB);
    await new Promise((ok,no)=>{const t=db.transaction('bilder','readwrite'),s=t.objectStore('bilder');t.oncomplete=ok;t.onabort=()=>no(t.error);if(missing)s.delete(record.ref.id);else s.put({...record,roh:'data:image/jpeg;base64,broken'});});db.close();
   },{record:base.record,missing});
  }
  await fault(true);await blocked('Referenzbestand nicht bestätigt');
  await fault(false);await blocked('Referenzbestand nicht bestätigt');
  await p.evaluate(async record=>{const db=await PROFIL_BILD_IDB.oeffnen(indexedDB);await new Promise((ok,no)=>{const t=db.transaction('bilder','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('bilder').put(record);});db.close();},base.record);
  const inline=JSON.parse(base.profile);inline.bilder['P-0003']='data:image/jpeg;base64,YWJj';const raw=JSON.stringify(inline);
  await p.evaluate(({k,raw})=>localStorage.setItem(k+'.profil',raw),{k,raw});await blocked('Referenzbestand nicht bestätigt',raw);
  await p.evaluate(({k,raw})=>localStorage.setItem(k+'.profil',raw),{k,raw:base.profile});await blocked('Referenzbestand geprüft');
  assert.deepEqual(errors,[]);
  console.log('S2a-2: protected v3 loader, deduplicated reference checks, missing and corrupt payloads, legacy loader stays disabled');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
