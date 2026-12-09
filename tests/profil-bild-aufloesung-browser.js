'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({args:['--no-sandbox']});
 try{
  const c=await b.newContext(),p=await c.newPage();
  await p.route('https://bildauflosung.invalid/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><img id="target"><span id="bytes"></span>'}));
  await p.goto('https://bildauflosung.invalid/');
  for(const f of ['karte-geometrie.js','karte-geometrie-profil.js','profil-bild-codec.js','profil-bild-migration.js','profil-bild-idb.js','profil-bild-aufloesung.js'])await p.addScriptTag({path:path.join(__dirname,'..',f)});
  const result=await p.evaluate(async()=>{
   const M=PROFIL_BILD_MIGRATION,I=PROFIL_BILD_IDB,A=PROFIL_BILD_AUFLOESUNG;
   const roh='data:image/jpeg;base64,YQ==',other='data:image/jpeg;base64,YWI=';
   const plan=M.vorbereiten({zustand:'{"version":5}',profil:JSON.stringify({v:1,bilder:{P:roh,Q:other}})},'a'.repeat(32));
   const db=await I.oeffnen(indexedDB);await I.staging(db,plan);db.close();
   const record=plan.datensaetze[0],ref=record.ref,target=document.getElementById('target'),size=document.getElementById('bytes');
   let reads=[];const original=IDBObjectStore.prototype.get;
   IDBObjectStore.prototype.get=function(k){if(this.name==='bilder')reads.push(k);return original.call(this,k);};
   const binding={art:'portrait',id:'P'},source=A.idbQuelle(indexedDB);
   let unlocked=true,revision=1;
   const control=A.erstellen({freigabe:()=>unlocked,bindungLesen:()=>({ref,revision}),quelle:source});
   const sink={setzen:x=>target.setAttribute('src',x),leeren:()=>target.removeAttribute('src')};
   const a=await control.anfordern(target,binding,sink),shown=target.getAttribute('src');
   const bb=await control.anfordern(size,binding,{modus:'bytes',setzen:x=>size.textContent=String(x),leeren:()=>size.textContent=''});
   const shownBytes=size.textContent,firstReads=reads.slice();
   unlocked=false;control.widerrufen();
   const cleared=!target.hasAttribute('src')&&size.textContent==='';
   unlocked=true;const pending=control.anfordern(target,binding,sink);control.widerrufen();const stale=await pending,lateReads=reads.slice(firstReads.length);
   const d=await I.oeffnen(indexedDB);
   await new Promise((ok,no)=>{const t=d.transaction('bilder','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('bilder').put({...record,roh:other});});d.close();
   const corrupt=await control.anfordern(target,binding,sink);
   const afterCorrupt=!target.hasAttribute('src');
   const d2=await I.oeffnen(indexedDB);
   await new Promise((ok,no)=>{const t=d2.transaction('bilder','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('bilder').delete(ref.id);});d2.close();
   const missing=await control.anfordern(target,binding,sink);
   IDBObjectStore.prototype.get=original;
   return {a,bb,shown,shownBytes,firstReads,ref:ref.id,cleared,stale,lateReads,corrupt,afterCorrupt,missing,noImage:!target.hasAttribute('src')};
  });
  assert.ok(result.a.ok&&result.bb.ok);assert.equal(result.shown,'data:image/jpeg;base64,YQ==');assert.equal(result.shownBytes,'1');
  assert.deepEqual(result.firstReads,[result.ref,result.ref]);assert.ok(result.cleared);assert.equal(result.stale.status,'widerrufen');assert.deepEqual(result.lateReads,[]);
  assert.ok(!result.corrupt.ok&&result.afterCorrupt&&!result.missing.ok&&result.noImage);
  console.log('S2b-1: actual single-key IDB reads, DOM and terminal sinks, revocation before read and corrupt/missing payload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
