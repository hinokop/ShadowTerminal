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
  // S2c-3e1: an interrupted auth receipt transaction is undoable only
  // while the same durable queue still covers both journal watermarks.
  const auth=await p.evaluate(({k,pk,jk,base})=>{
   const P=KARTE_GEOMETRIE_PROFIL,V=PROFIL_ZUSTAND_VALIDIERUNG,strom='a'.repeat(32);
   const before=JSON.parse(base.vor.zustand),after=JSON.parse(base.nach.zustand);
   before.authNachweis={strom,nr:1};after.authNachweis={strom,nr:2};
   const vor={zustand:JSON.stringify(before),profil:base.vor.profil};
   const nach={zustand:JSON.stringify(after),profil:base.nach.profil};
   const e={nr:2,uid:'b'.repeat(32),modul:'System',aktion:'Sitzung gesperrt',detail:'Fixture',t:'2026-12-08T00:00:00Z'};
   const box={v:1,strom,seq:2,eintraege:[e]},roh=JSON.stringify(box);
   const cut=JSON.stringify({...box,eintraege:[]});
   const map=new Map([[k,vor.zustand],[pk,vor.profil]]);let journal=null;
   const s={getItem:x=>map.get(x)??null,setItem(x,y){if(x===jk)journal=y;map.set(x,y);},removeItem:x=>map.delete(x)};
   if(!P.transaktion(s,k,vor,nach,{v3:true,bilderGueltig:()=>true}).ok)throw Error('Auth journal fixture');
   const pure=!!V.authJournalGueltig(roh,before,after)&&!V.authJournalGueltig(cut,before,after)&&
      !V.authJournalGueltig(roh,after,before)&&!V.authJournalGueltig(null,before,after)&&
      !V.authJournalGueltig(JSON.stringify({...box,strom:'c'.repeat(32)}),before,after);
   return {vor,nach,journal,roh,cut,pure};
  },{k,pk,jk,base});
  assert.equal(auth.pure,true);
  const outboxKey=k+'.auth-ausstehend';
  const queue=raw=>p.evaluate(({outboxKey,raw})=>raw===null?localStorage.removeItem(outboxKey):localStorage.setItem(outboxKey,raw),{outboxKey,raw});
  const readQueue=()=>p.evaluate(key=>localStorage.getItem(key),outboxKey);
  await queue(auth.cut);await inject(auth.nach,null,auth.journal);
  await restart('v3-Transaktionsjournal nicht bestätigt',auth.nach,auth.journal);
  assert.equal(await readQueue(),auth.cut);
  await queue(auth.roh);await restart('Referenzbestand geprüft',auth.vor);
  assert.equal(await readQueue(),auth.roh);
  // A concurrent side-store change across the async read must not undo
  // a primary pair, even when both receipts would otherwise be valid.
  await inject(auth.nach,null,auth.journal);
  const revoked=await p.evaluate(async({k,pk,jk,outboxKey,cut})=>{
   const open=IDBFactory.prototype.open;let changed=false;
   IDBFactory.prototype.open=function(...args){
    if(!changed){changed=true;localStorage.setItem(outboxKey,cut);}
    return open.apply(this,args);
   };
   try{
    const x=await PROFIL_BILD_START.v3Wiederanlauf(localStorage,indexedDB,{scenario:SCENARIO,freigabe:()=>true});
    return {ok:x.ok,changed,zustand:localStorage.getItem(k),profil:localStorage.getItem(pk),journal:localStorage.getItem(jk)};
   }finally{IDBFactory.prototype.open=open;}
  },{k,pk,jk,outboxKey,cut:auth.cut});
  assert.deepEqual(revoked,{ok:false,changed:true,...auth.nach,journal:auth.journal});
  await queue(auth.roh);await restart('Referenzbestand geprüft',auth.vor);
  // Even without a journal, a receipt without its queue is not an
  // admissible start state. No recovery writes or implicit default.
  await queue(null);await restart('Referenzbestand nicht bestätigt',auth.vor);
  assert.equal(await readQueue(),null);
  await queue(auth.roh);await restart('Referenzbestand geprüft',auth.vor);
  assert.equal(await readQueue(),auth.roh);
  assert.deepEqual(errors,[]);
  console.log('S2a-4: real v3 journal recovery, four interruption states, old-only payload, conflicting marker and revoked gate');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
