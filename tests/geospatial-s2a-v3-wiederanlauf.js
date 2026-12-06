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
  const k='fieldterminal.v1',pk=k+'.profil',jk=k+'.geometrie-transaktion',mk=k+'.bildmigration';
  const base=await p.evaluate(({k,pk,jk})=>{
   dispatch({type:'OZONE_ANGELEGT',ll:[52,13],name:'S2a Journal'});
   const state=localStorage.getItem(k),q=JSON.parse(localStorage.getItem(pk));
   q.bilder={'P-0003':'data:image/jpeg;base64,YWJj','P-0004':'data:image/jpeg;base64,ZGVm'};
   return (async()=>{
    const B=PROFIL_BILD_START,I=PROFIL_BILD_IDB,P=KARTE_GEOMETRIE_PROFIL;
    const plan=B.vorbereiten({zustand:state,profil:JSON.stringify(q)},'f'.repeat(32),SCENARIO);
    if(!plan.ok)throw new Error(plan.grund);
    const db=await I.oeffnen(indexedDB);await I.staging(db,plan);db.close();
    const pr=JSON.parse(plan.manifest.nach),removed=pr.bilder['P-0003'];
    const vor={zustand:state,profil:plan.manifest.nach};
    delete pr.bilder['P-0003'];
    const nach={zustand:JSON.stringify({...JSON.parse(state),s2aTest:1}),profil:JSON.stringify(pr)};
    const map=new Map([[k,vor.zustand],[pk,vor.profil]]);let journal=null;
    const storage={getItem:x=>map.get(x)??null,setItem(x,v){if(x===jk)journal=v;map.set(x,v);},removeItem:x=>map.delete(x)};
    const result=P.transaktion(storage,k,vor,nach,{v3:true,bilderGueltig:refs=>refs.every(r=>plan.datensaetze.some(d=>d.ref.id===r.id&&d.ref.laenge===r.laenge))});
    if(!result.ok)throw new Error(result.grund);
    return {vor,nach,journal,removed:plan.datensaetze.find(d=>d.ref.id===removed.id)};
   })();
  },{k,pk,jk});
  assert.equal(JSON.parse(base.journal).v,3);
  const inject=async(pair,marker=null,journal=base.journal)=>p.evaluate(({k,pk,jk,mk,pair,marker,journal})=>{
   localStorage.setItem(k,pair.zustand);localStorage.setItem(pk,pair.profil);localStorage.setItem(jk,journal);
   if(marker===null)localStorage.removeItem(mk);else localStorage.setItem(mk,marker);
  },{k,pk,jk,mk,pair,marker,journal});
  const read=()=>p.evaluate(({k,pk,jk,mk})=>({zustand:localStorage.getItem(k),profil:localStorage.getItem(pk),journal:localStorage.getItem(jk),marker:localStorage.getItem(mk),loaded:typeof APP_BEREIT,reason:document.getElementById('gate-msg').textContent}),{k,pk,jk,mk});
  async function restart(expected,pair,journal=null,marker=null){
   await p.goto(APP_STANDARD);await p.waitForFunction(()=>K5_SCHREIBZUGRIFF.modus==='gesperrt');
   const x=await read();assert.deepEqual({zustand:x.zustand,profil:x.profil,journal:x.journal,marker:x.marker,loaded:x.loaded},{...pair,journal,marker,loaded:'undefined'});
   assert.ok(x.reason.includes(expected),x.reason);
  }
  for(const zustand of [base.vor.zustand,base.nach.zustand])for(const profil of [base.vor.profil,base.nach.profil]){
   await inject({zustand,profil});await restart('Referenzbestand geprüft',base.vor);
  }
  // Old-only payload missing: current primary would pass by itself.
  await p.evaluate(async record=>{
   const db=await PROFIL_BILD_IDB.oeffnen(indexedDB);
   await new Promise((ok,no)=>{const t=db.transaction('bilder','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('bilder').delete(record.ref.id);});db.close();
  },base.removed);
  await inject(base.nach);await restart('v3-Transaktionsjournal nicht bestätigt',base.nach,base.journal);
  await p.evaluate(async record=>{
   const db=await PROFIL_BILD_IDB.oeffnen(indexedDB);
   await new Promise((ok,no)=>{const t=db.transaction('bilder','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('bilder').add(record);});db.close();
  },base.removed);
  await inject(base.nach,'foreign');await restart('Wiederanlauf nicht bestätigt',base.nach,base.journal,'foreign');
  await inject(base.nach);
  // Revocation and exact snapshot check across asynchronous DB open:
  // injected gate changes only test state; the adapter must not undo it.
  const stale=await p.evaluate(async({k,pk,jk})=>{
   let n=0;
   const r=await PROFIL_BILD_START.v3Wiederanlauf(localStorage,indexedDB,{scenario:SCENARIO,freigabe:()=>++n<3});
   return {ok:r.ok,journal:localStorage.getItem(jk),state:localStorage.getItem(k),profile:localStorage.getItem(pk)};
  },{k,pk,jk});
  assert.deepEqual(stale,{ok:false,journal:base.journal,state:base.nach.zustand,profile:base.nach.profil});
  await restart('Referenzbestand geprüft',base.vor);
  assert.deepEqual(errors,[]);
  console.log('S2a-4: real v3 journal recovery, four interruption states, old-only payload, conflicting marker and revoked gate');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
