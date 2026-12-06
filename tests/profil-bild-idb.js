'use strict';
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext();
  const page=await context.newPage();
  await page.route('https://bildtest.invalid/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Isolated IDB test</title>'}));
  async function laden(){
   await page.goto('https://bildtest.invalid/');
   for(const f of ['karte-geometrie.js','karte-geometrie-profil.js','profil-bild-codec.js','profil-bild-migration.js','profil-bild-idb.js'])await page.addScriptTag({path:path.join(__dirname,'..',f)});
  }
  await laden();
  const vor={zustand:'{ "version":5 }',profil:JSON.stringify({v:1,bilder:{P:'data:image/jpeg;base64,YWJj'},galerie:{P:[{id:'G-001',bild:'data:image/jpeg;base64,YWJj'}]}})};
  const id='a'.repeat(32),id2='b'.repeat(32),name='s1b-isoliert';
  const a=await page.evaluate(async({vor,id,id2,name})=>{
   const M=PROFIL_BILD_MIGRATION,I=PROFIL_BILD_IDB;
   const db=await I.oeffnen(indexedDB,name),p=M.vorbereiten(vor,id);
   const x=await I.staging(db,p);
   const duplicate=await I.staging(db,p).then(()=>false,()=>true);
   const y=await I.staging(db,M.vorbereiten(vor,id2));
   const wrong=await I.lesen(db,id,'{}').then(()=>false,()=>true);
   const id5='e'.repeat(32),orphan=M.vorbereiten(vor,id5);
   await new Promise((ok,no)=>{const t=db.transaction('abschluesse','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('abschluesse').add({v:1,id:id5,journal:orphan.journal,status:'alt'});});
   const orphanRejected=await I.staging(db,orphan).then(()=>false,()=>true);
   const orphanAbsent=await I.lesen(db,id5,orphan.journal).then(()=>false,()=>true);
   db.close();return {journal:p.journal,backup:x.manifest.vor,duplicate,dedup:y.datensaetze.length,wrong,orphanRejected,orphanAbsent};
  },{vor,id,id2,name});
  assert.deepStrictEqual(a.backup,vor);assert.ok(a.duplicate&&a.wrong&&a.orphanRejected&&a.orphanAbsent);assert.equal(a.dedup,1);
  // New document, same origin and persisted database.
  await laden();
  const b=await page.evaluate(async({vor,id,name,journal})=>{
   const I=PROFIL_BILD_IDB,M=PROFIL_BILD_MIGRATION;
   const db=await I.oeffnen(indexedDB,name);
   const x=await I.lesen(db,id,journal);
   const id3='c'.repeat(32),id4='d'.repeat(32);
   const neu={...vor,profil:JSON.stringify({v:1,bilder:{X:'data:image/jpeg;base64,ZGVm',Y:'data:image/jpeg;base64,YWJj'}})};
   const plan=M.vorbereiten(neu,id3),fresh=plan.datensaetze[0],existing=plan.datensaetze[1];
   // Fault injection: a conflicting record at the existing content key.
   await new Promise((ok,no)=>{
    const t=db.transaction('bilder','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);
    t.objectStore('bilder').put({...existing,roh:'data:image/jpeg;base64,broken'});
   });
   const rejected=await I.staging(db,plan).then(()=>false,()=>true);
   const missing=await new Promise((ok,no)=>{
    const t=db.transaction(['bilder','migrationen'],'readonly');
    const a=t.objectStore('bilder').get(fresh.ref.id),b=t.objectStore('migrationen').get(id3);
    t.oncomplete=()=>ok(a.result===undefined&&b.result===undefined);t.onabort=()=>no(t.error);
   });
   const broken=await I.lesen(db,id,journal).then(()=>false,()=>true);
   // No unrelated manifest was created.
   const absent=await I.lesen(db,id4,journal).then(()=>false,()=>true);
   db.close();return {backup:x.manifest.vor,rejected,missing,broken,absent};
  },{vor,id,name,journal:a.journal});
  assert.deepStrictEqual(b.backup,vor);assert.ok(b.rejected&&b.missing&&b.broken&&b.absent);
  await context.close();console.log('S1b IndexedDB: staging, document reload, dedup and atomic abort verified');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
