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
  const result=await p.evaluate(async()=>{
   dispatch({type:'OZONE_ANGELEGT',ll:[52,13],name:'S2b Schreibgrenze'});
   const lock=await K5_SCHREIBZUGRIFF.exklusivWechseln(()=>true);
   if(!lock.ok)throw Error('Fixture lease unavailable');
   const dateiKey='ANH-s2b-fall-fixture';await RIDB.put(dateiKey,new Blob(['Beleg'],{type:'text/plain'}));
   dispatch({type:'RECHERCHE_BELEG',dossier:'P-0003',neuerFall:{titel:'Fall mit Beleg'},art:'Datei',fassung:{dateiname:'beleg.txt',groesse:5,typ:'text/plain',hash:null,anhang:dateiKey}});
   const fixtureFall=PROFIL.recherche.faelle.at(-1),fixtureBeob=PROFIL.recherche.beobachtungen.at(-1);
   if(!fixtureFall||!fixtureBeob)throw Error('Belegfixture fehlt');
   fixtureFall.naechsterSchritt={text:'Alter Schritt',am:'2026-01-01T00:00:00Z'};
   PROFIL.zonen[0].unterlagen=[fixtureBeob.id];if(!profilSpeichern())throw Error('Fixture nicht gespeichert');
   const old=bildSchreibPaar(),M=PROFIL_BILD_MIGRATION,I=PROFIL_BILD_IDB,C=PROFIL_BILD_CODEC;
   const a='data:image/jpeg;base64,YQ==',b='data:image/jpeg;base64,YWI=',d='data:image/jpeg;base64,YWJj',e='data:image/jpeg;base64,YWJjZA==';
   const q=JSON.parse(old.profil);q.bilder={'P-0003':a};q.galerie={};
   const plan=PROFIL_BILD_START.vorbereiten({zustand:old.zustand,profil:JSON.stringify(q)},'f'.repeat(32),SCENARIO);
   if(!plan.ok)throw Error(plan.grund);
   const db=await I.oeffnen(indexedDB);await I.staging(db,plan);db.close();
   // Only the test installs the v3 live pair; starter is still disabled.
   const initial=JSON.parse(plan.manifest.nach);
   PROFIL.v=3;PROFIL.bilder=initial.bilder;PROFIL.galerie=initial.galerie;
   localStorage.setItem(PROFIL_KEY,dossierProfilText());localStorage.setItem(STORAGE_KEY,JSON.stringify(STATE));
   const snapshot=()=>bildSchreibPaar(),exact=()=>bildSchreibRohGleich(snapshot());
   const id=fixtureFall.id,dos='P-0003',orig=snapshot();
   const call=async a=>{const r=await dispatch(a);if(!r?.ok)throw Error(r?.grund||a.type);if(!exact())throw Error('Rohpaar '+a.type);return r;};
   const text=await call({type:'RECHERCHE_BELEG',dossier:dos,fall:id,art:'Text',zitat:'Textbeleg'});
   const t=rchZuBeobachtung(text.id),textOk=t.b.zitat==='Textbeleg'&&t.f.anhang===false&&t.q.fall===id;
   const file=new File(['Bytegenau'], 'test.txt',{type:'text/plain'});
   const before=await RIDB.schluessel();
   const b1=await call({type:'RECHERCHE_BELEG',dossier:dos,fall:id,art:'Datei',dateiBlob:file});
   const z=rchZuBeobachtung(b1.id),key=z.f.anhang;
   const fileOk=(await (await RIDB.get(key)).text())==='Bytegenau'&&z.f.hash===await rchHash(file)&&(await RIDB.schluessel()).length===before.length+1;
   // Export the actual v1 package, including independently checked bytes.
   let paketText=null;
   const beforeExport=snapshot(),exp=await rchPaketExportLiveV3(id,(text,datei)=>{paketText=text;return true;});
   if(!exp.ok||!paketText||!exact()||JSON.stringify(snapshot())!==JSON.stringify(beforeExport))throw Error('S4 fall package export: '+(exp.grund||'readback'));
   const paket=JSON.parse(paketText),geprueft=await rchPaketPruefen(paket);
   if(paket.format!=='fieldterminal-fallpaket'||paket.v!==1||geprueft.fehler.length||
      await geprueft.blobs[key].blob.text()!=='Bytegenau'||Object.hasOwn(paket.inhalt.fall,'pins')||
      paket.inhalt.dossiers.some(d=>Object.hasOwn(d,'bild')||Object.hasOwn(d,'notizen')))throw Error('S4 v1 package scope or bytes');
   // Change the read gate while an actual file read is outstanding.
   const get=RIDB.get;let widerrufen=false;
   RIDB.get=async function(k){const b=await get(k);if(!widerrufen){widerrufen=true;bildUiWiderrufen();}return b;};
   let aborted,output=0;
   try{aborted=await rchPaketExportLiveV3(id,()=>{output++;return true;});}finally{RIDB.get=get;}
   if(aborted.ok||!widerrufen||output||!exact()||JSON.stringify(snapshot())!==JSON.stringify(beforeExport))throw Error('S4 revoked package emitted');
   let collision=false;try{await RIDB.add(key,new Blob(['Andere']));}catch(e){collision=true;}
   collision=collision&&(await (await RIDB.get(key)).text())==='Bytegenau';
   const fake=await dispatch({type:'RECHERCHE_BELEG',dossier:dos,fall:id,art:'Datei',fassung:z.f});
   const denied=!fake.ok&&exact();
   await call({type:'RECHERCHE_UNTERLAGE_MARKIERT',dossier:dos,beob:b1.id,geprueft:true,notiz:'Test'});
   const marked=z.b.pruefung.nuetzlich&&z.b.pruefung.notiz==='Test';
   const vorQuotenfehler=snapshot(),rawSet=Storage.prototype.setItem;let fault=true;
   Storage.prototype.setItem=function(k,v){if(fault&&k===PROFIL_KEY){fault=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;try{quota=await dispatch({type:'RECHERCHE_UNTERLAGE_ENTFERNT',dossier:dos,beob:b1.id});}finally{Storage.prototype.setItem=rawSet;}
   const rollback=!quota.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(vorQuotenfehler);
   await call({type:'RECHERCHE_UNTERLAGE_ENTFERNT',dossier:dos,beob:b1.id});
   const removed=!rchZuBeobachtung(b1.id)&&(await (await RIDB.get(key)).text())==='Bytegenau';
   const sharedId=fixtureBeob.id;
   await call({type:'RECHERCHE_UNTERLAGE_ENTFERNT',dossier:dos,beob:sharedId});
   const shared=rchZuBeobachtung(sharedId)&&!rchZuBeobachtung(sharedId).b.dossiers.includes(dos)&&PROFIL.zonen[0].unterlagen.includes(sharedId);
   await akEingangAblegen(file);
   const item=akEingangSichtbar(akEingangLesen()).at(-1);if(!item)throw Error('Eingang fehlt');
   const count=(await RIDB.schluessel()).length;
   const form={elements:{dossier:{value:dos},fall:{value:id},titel:{value:''},notiz:{value:''},fundstelle:{value:''},ftTyp:{value:''}}};
   await akEingangZuordnen(item,form);
   const assigned=exact()&&PROFIL.recherche.fassungen.some(f=>f.anhang===item.anhang)&&!akEingangSichtbar(akEingangLesen()).some(x=>x.anhang===item.anhang)&&(await RIDB.schluessel()).length===count;
   await akEingangAblegen(file);
   const bad=akEingangSichtbar(akEingangLesen()).at(-1);
   await RIDB.put(bad.anhang,new Blob(['Abweichend'],{type:'text/plain'}));
   const previous=snapshot();await akEingangZuordnen(bad,form);
   const mismatch=exact()&&JSON.stringify(snapshot())===JSON.stringify(previous)&&akEingangSichtbar(akEingangLesen()).some(x=>x.anhang===bad.anhang);
   await akEingangLoeschen(bad);
   const retained=!!await RIDB.get(bad.anhang)&&!akEingangSichtbar(akEingangLesen()).some(x=>x.anhang===bad.anhang);
   const stale=await bildAktionV3({type:'RECHERCHE_BELEG',dossier:dos,fall:id,art:'Datei',dateiBlob:file},()=>false);
   const revoked=!stale.ok&&exact();
   // External package with colliding research IDs and source file key.
   const incoming=JSON.parse(paketText);
   incoming.inhalt.fall.titel='Importkonflikt';
   const ff=incoming.inhalt.fassungen.find(f=>f.anhang===key);
   const payload=new Blob(['Andere Originalbytes'],{type:'text/plain'}),hash=await rchHash(payload);
   ff.groesse=payload.size;ff.hash=hash;
   const md=incoming.manifest.dateien.find(d=>d.key===key);
   Object.assign(md,{groesse:payload.size,sha256:hash,hashImBeleg:hash,status:'ok'});
   incoming.dateien[key]=await rchBase64(payload);
   // One explicitly missing legacy file; same key must never be read as a
   // local binding even though the original bytes exist.
   const missing=incoming.inhalt.fassungen.find(f=>f.anhang===dateiKey);
   const mm=incoming.manifest.dateien.find(d=>d.key===dateiKey);
   mm.status='fehlt';mm.sha256=null;delete incoming.dateien[dateiKey];
   incoming.manifest.zaehler.dateien=Object.keys(incoming.dateien).length;
   incoming.manifest.fall.titel=incoming.inhalt.fall.titel;
   incoming.manifest.inhaltHash=await rchTextHash(rchKanon({inhalt:incoming.inhalt,dateien:incoming.manifest.dateien}));
   const importText=JSON.stringify(incoming),importBefore=snapshot(),keysBefore=await RIDB.schluessel();
   const cancelled=await rchPaketImportLiveV3(importText,'case.json',()=>false);
   if(cancelled.ok||!exact()||JSON.stringify(snapshot())!==JSON.stringify(importBefore)||JSON.stringify(await RIDB.schluessel())!==JSON.stringify(keysBefore))throw Error('S4 cancelled package changed data');
   const damaged=JSON.parse(importText);damaged.dateien[key]='YQ==';
   const invalid=await rchPaketImportLiveV3(JSON.stringify(damaged),'bad.json',()=>true);
   if(invalid.ok||!exact()||JSON.stringify(snapshot())!==JSON.stringify(importBefore))throw Error('S4 damaged package imported');
   let failWrite=true;Storage.prototype.setItem=function(k,v){if(failWrite&&k===PROFIL_KEY){failWrite=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let failed;try{failed=await rchPaketImportLiveV3(importText,'case.json',()=>true);}finally{Storage.prototype.setItem=rawSet;}
   if(failed.ok||!exact()||JSON.stringify(snapshot())!==JSON.stringify(importBefore)||!((await RIDB.schluessel()).length>keysBefore.length))throw Error('S4 package quota/retained stage: '+failed.grund);
   const imported=await rchPaketImportLiveV3(importText,'case.json',()=>true);
   if(!imported.ok||!exact()||imported.umfang.fall===id||imported.umfang.fehlendeDateien!==1)throw Error('S4 package import: '+(imported.grund||'scope'));
   const sources=PROFIL.recherche.quellen.filter(q=>q.fall===imported.umfang.fall).map(q=>q.id);
   const versions=PROFIL.recherche.fassungen.filter(f=>sources.includes(f.quelle));
   const replacement=versions.find(f=>f.hash===hash),missingVersion=versions.find(f=>f.dateiAusstehend?.quellschluessel===dateiKey);
   if(!replacement||replacement.anhang===key||await (await RIDB.get(replacement.anhang)).text()!=='Andere Originalbytes'||await (await RIDB.get(key)).text()!=='Bytegenau'||
      !missingVersion||missingVersion.anhang!==false)throw Error('S4 import bytes/missing provenance');
   const repeatedBefore=snapshot(),repeatKeys=await RIDB.schluessel(),repeated=await rchPaketImportLiveV3(importText,'case.json',()=>true);
   if(!repeated.ok||repeated.umfang.fall!==imported.umfang.fall||repeated.status!=='unveraendert'||!exact()||
      JSON.stringify(snapshot())!==JSON.stringify(repeatedBefore)||JSON.stringify(await RIDB.schluessel())!==JSON.stringify(repeatKeys))throw Error('S4 repeated package: '+(repeated.grund||'duplicate'));
   await call({type:'DOSSIER_SPERREN',id:dos});
   let lockedOutput=0;
   const deniedPackage=await rchPaketExportLiveV3(id,()=>{lockedOutput++;return true;});
   const deniedState=await zustandExportLiveV3(()=>{lockedOutput++;return true;});
   if(deniedPackage.ok||deniedState.ok||lockedOutput)throw Error('S4 locked dossier export');
   const blocked=!(await dispatch({type:'RECHERCHE_BELEG',dossier:dos,fall:id,art:'Text',zitat:'Gesperrt'})).ok;
   return {textOk,fileOk,collision,denied,marked,rollback,removed,shared:!!shared,assigned,mismatch,retained,revoked,blocked,bindings:JSON.stringify(PROFIL.bilder)===JSON.stringify(JSON.parse(orig.profil).bilder)};
  });
  assert.deepEqual(result,{textOk:true,fileOk:true,collision:true,denied:true,marked:true,rollback:true,removed:true,shared:true,assigned:true,mismatch:true,retained:true,revoked:true,blocked:true,bindings:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-4c3: text/file evidence, immutable staging, shared references, inbox assignment, quota rollback and retention');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
