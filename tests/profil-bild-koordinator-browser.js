'use strict';
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const c=await browser.newContext(),p=await c.newPage();
  await p.route('https://bildkoordinator.invalid/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Test</title>'}));
  async function load(){await p.goto('https://bildkoordinator.invalid/');for(const f of ['karte-geometrie.js','karte-geometrie-profil.js','profil-bild-codec.js','profil-bild-migration.js','profil-bild-idb.js','profil-bild-koordinator.js'])await p.addScriptTag({path:path.join(__dirname,'..',f)});}
  await load();
  const vor={zustand:'{ "version":5 }',profil:JSON.stringify({v:1,bilder:{P:'data:image/jpeg;base64,'+'A'.repeat(440000-23)}})},id='a'.repeat(32);
  const a=await p.evaluate(async({vor,id})=>{
   const K=PROFIL_BILD_KOORDINATOR,I=PROFIL_BILD_IDB,k=K.schluessel;
   // Exercise upgrade from the isolated S1b-1 v1 schema.
   await new Promise((ok,no)=>{const q=indexedDB.open('s1b-koord',1);q.onupgradeneeded=()=>{q.result.createObjectStore('bilder',{keyPath:'ref.id'});q.result.createObjectStore('migrationen',{keyPath:'id'});};q.onsuccess=()=>{q.result.close();ok();};q.onerror=()=>no(q.error);});
   const db=await I.oeffnen(indexedDB,'s1b-koord');
   const adapter={staging:p=>I.staging(db,p),lesen:(...a)=>I.lesen(db,...a),abschliessen:async()=>{throw 0;}};
   localStorage.setItem(k.zustand,vor.zustand);localStorage.setItem(k.profil,vor.profil);
   const result=await K.migrieren(localStorage,adapter,{vor,id,freigabe:()=>true});
   const raw=localStorage.getItem(k.profil),marker=localStorage.getItem(k.marker);db.close();
   return {result,raw,marker};
  },{vor,id});
  assert.ok(a.result.sperren&&a.marker);assert.equal(JSON.parse(a.raw).v,3);
  await load();
  const b=await p.evaluate(async({id,marker})=>{
   const K=PROFIL_BILD_KOORDINATOR,I=PROFIL_BILD_IDB,k=K.schluessel,db=await I.oeffnen(indexedDB,'s1b-koord');
   const adapter={staging:p=>I.staging(db,p),lesen:(...a)=>I.lesen(db,...a),abschliessen:(...a)=>I.abschliessen(db,...a)};
   const result=await K.wiederanlauf(localStorage,adapter,{freigabe:()=>true});
   const backup=await I.lesen(db,id,marker),again=await I.abschliessen(db,id,marker,'neu');
   const conflict=await I.abschliessen(db,id,marker,'alt').then(()=>false,()=>true);
   db.close();return {result,backup:backup.manifest.vor,again,conflict,marker:localStorage.getItem(k.marker),state:localStorage.getItem(k.zustand)};
  },{id,marker:a.marker});
  assert.deepStrictEqual(b.result,{ok:true,status:'neu'});assert.deepStrictEqual(b.backup,vor);assert.equal(b.marker,null);assert.equal(b.state,vor.zustand);assert.equal(b.again.status,'neu');assert.ok(b.conflict);
  await c.close();console.log('S1b Koordinator Browser: IDB upgrade, durable interruption, reload and immutable completion verified');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
