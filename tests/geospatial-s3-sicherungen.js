'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--no-sandbox']});
 try{
  const c=await b.newContext(),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://sicherungen.invalid/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>S3</title>'}));
  await p.goto('https://sicherungen.invalid/');
  for(const f of ['karte-geometrie.js','karte-geometrie-profil.js','profil-bild-codec.js','profil-bild-migration.js','profil-bild-koordinator.js','profil-bild-idb.js','profil-sicherungen.js'])await p.addScriptTag({path:path.join(__dirname,'..',f)});
  const result=await p.evaluate(async()=>{
   const S=PROFIL_SICHERUNGEN,M=PROFIL_BILD_MIGRATION,I=PROFIL_BILD_IDB,P=KARTE_GEOMETRIE_PROFIL,k=PROFIL_BILD_KOORDINATOR.schluessel;
   const q={v:1,idv:2,eigene:[],eigeneKanten:[],ausgang:[],pins:[],gesperrt:[],daten:{},dossierDaten:{},koord:{},bilder:{'P-0003':'data:image/jpeg;base64,YQ=='},galerie:{},zonen:[],seq:{zone:0}},vor={zustand:'{"version":5}',profil:JSON.stringify(q)};
   localStorage.setItem(k.zustand,vor.zustand);localStorage.setItem(k.profil,vor.profil);
   const v1=k.profil+'.v1-sicherung.99',alt=k.zustand+'.v4-sicherung.1760000000000',def=k.zustand+'.defekt';
   const rawAlt=' { "version":4, "text":"Ä" } ',broken='not JSON \u0000';
   for(const [key,value] of [[v1,vor.profil],[alt,rawAlt],[def,broken],[k.zustand+'.auth','secret'],[k.profil+'.v1-sicherung.100','foreign'],[k.zustand+'.v4-sicherung.foo','foreign']])localStorage.setItem(key,value);
   const opt={vor,freigabe:()=>true,inhaltFreigabe:()=>true};
   const snap=()=>JSON.stringify(Object.keys(localStorage).sort().map(key=>[key,localStorage.getItem(key)]));
   const initial=snap(),empty=await S.inventar(localStorage,indexedDB,opt);
   const noDB=empty.ok&&empty.bildspeicher==='nicht vorhanden'&&empty.eintraege.length===3&&!(await indexedDB.databases()).some(x=>x.name==='fieldterminal.bilder');
   const a={art:'zustand-alt',id:alt},d={art:'zustand-defekt',id:def};
   const raw=await S.exportieren(localStorage,indexedDB,a,opt),opaque=await S.exportieren(localStorage,indexedDB,d,opt);
   const x=JSON.parse(raw.text),original=x.daten.roh===rawAlt&&JSON.parse(opaque.text).daten.roh===broken&&x.pruefsumme.sha256===P.rohHash(JSON.stringify(x.daten));
   const exact=await S.wiederlesen(localStorage,indexedDB,a,raw.text,opt),tampered=await S.wiederlesen(localStorage,indexedDB,a,raw.text+' ',opt);
   const denied=await S.exportieren(localStorage,indexedDB,a,{...opt,inhaltFreigabe:()=>false});
   const wrong=await S.exportieren(localStorage,indexedDB,{art:'zustand-alt',id:k.zustand+'.auth'},opt);
   const legacy=noDB&&original&&exact.ok&&!tampered.ok&&!denied.ok&&!wrong.ok&&snap()===initial;
   const id='a'.repeat(32),plan=M.vorbereiten(vor,id);
   if(!plan.ok)throw Error(plan.grund);
   const db=await I.oeffnen(indexedDB);await I.staging(db,plan);await I.abschliessen(db,id,plan.journal,'neu');db.close();
   const selection={art:'bildmigration',id};
   let writes=0,opens=0;
   const set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,put=IDBObjectStore.prototype.put,add=IDBObjectStore.prototype.add,del=IDBObjectStore.prototype.delete,clear=IDBObjectStore.prototype.clear,open=IDBFactory.prototype.open;
   Storage.prototype.setItem=function(...a){writes++;return set.apply(this,a);};
   Storage.prototype.removeItem=function(...a){writes++;return remove.apply(this,a);};
   for(const [name,fn] of [['put',put],['add',add],['delete',del],['clear',clear]])IDBObjectStore.prototype[name]=function(...a){writes++;return fn.apply(this,a);};
   IDBFactory.prototype.open=function(...a){opens++;return open.apply(this,a);};
   let migrated,unchanged,revoked,markers,changed;
   try{
    const list=await S.inventar(localStorage,indexedDB,opt),r=await S.exportieren(localStorage,indexedDB,selection,opt);
    if(!r.ok)throw Error(r.grund);
    const v=JSON.parse(r.text),data=v.daten;
    migrated=list.ok&&list.eintraege.length===4&&list.eintraege.find(x=>x.id===id).status.includes('bestätigt')&&
      JSON.stringify(data.manifest)===JSON.stringify(plan.manifest)&&data.abschluss.status==='neu'&&data.journal===plan.journal&&
      M.pruefen(data.manifest,data.journal,data.datensaetze).ok&&(await S.wiederlesen(localStorage,indexedDB,selection,r.text,opt)).ok;
    const before=opens;
    const stale=await S.exportieren(localStorage,indexedDB,selection,{...opt,freigabe:()=>opens===before});
    revoked=!stale.ok&&!Object.hasOwn(stale,'text');
    set.call(localStorage,k.marker,'fixture');const blocked=await S.inventar(localStorage,indexedDB,opt);remove.call(localStorage,k.marker);
    set.call(localStorage,k.k5,'fixture');const blocked2=await S.exportieren(localStorage,indexedDB,selection,opt);remove.call(localStorage,k.k5);
    markers=!blocked.ok&&!blocked2.ok;
    set.call(localStorage,alt,rawAlt+' ');changed=!(await S.wiederlesen(localStorage,indexedDB,a,raw.text,opt)).ok;set.call(localStorage,alt,rawAlt);
    unchanged=writes===0&&snap()===initial;
   }finally{
    Storage.prototype.setItem=set;Storage.prototype.removeItem=remove;IDBObjectStore.prototype.put=put;IDBObjectStore.prototype.add=add;IDBObjectStore.prototype.delete=del;IDBObjectStore.prototype.clear=clear;IDBFactory.prototype.open=open;
   }
   const bad=await I.oeffnen(indexedDB);await new Promise((ok,no)=>{const t=bad.transaction('bilder','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('bilder').delete(plan.datensaetze[0].ref.id);});bad.close();
   const corrupt=await S.inventar(localStorage,indexedDB,opt),blocked=await S.exportieren(localStorage,indexedDB,selection,opt);
   const allow={...opt,einzelfreigabe:()=>true},sel={art:'profil-v1',id:v1};
   const v1export=await S.exportieren(localStorage,indexedDB,sel,opt);
   const badKey=k.profil+'.v1-sicherung.98',badSel={art:'profil-v1',id:badKey},badRaw=JSON.stringify({...q,eigene:[null],eigeneKanten:[null]});
   localStorage.setItem(badKey,badRaw);
   const badLegacy=await S.exportieren(localStorage,indexedDB,badSel,opt);
   const badList=await S.inventar(localStorage,indexedDB,opt);
   const badDelete=await S.platzFreigeben(localStorage,indexedDB,badSel,badLegacy.text,allow);
   const badLegacyProtected=badLegacy.ok&&!badLegacy.umfang.entfernbar&&badList.eintraege.find(x=>x.id===badKey).entfernbar===false&&!badDelete.ok&&localStorage.getItem(badKey)===badRaw;
   localStorage.removeItem(badKey);
   const beforeRemove=snap();
   const noConfirm=await S.platzFreigeben(localStorage,indexedDB,sel,v1export.text,opt);
   const badProof=await S.platzFreigeben(localStorage,indexedDB,sel,v1export.text+' ',allow);
   const foreign=await S.platzFreigeben(localStorage,indexedDB,{art:'profil-v1',id:k.profil},v1export.text,allow);
   const opaqueDenied=await S.platzFreigeben(localStorage,indexedDB,d,opaque.text,allow);
   const corruptDenied=await S.platzFreigeben(localStorage,indexedDB,selection,'{}',allow);
   const deniedAll=[noConfirm,badProof,foreign,opaqueDenied,corruptDenied].every(x=>!x.ok)&&snap()===beforeRemove;
   const freed=await S.platzFreigeben(localStorage,indexedDB,sel,v1export.text,allow);
   const localOnly=freed.ok&&localStorage.getItem(v1)===null&&localStorage.getItem(k.profil)===vor.profil&&
     localStorage.getItem(k.zustand)===vor.zustand&&localStorage.getItem(def)===broken&&localStorage.getItem(alt)===rawAlt;
   // Re-stage only the deliberately removed test image, then test atomic
   // manifest/completion retirement and a failure on its second delete.
   const restore=await I.oeffnen(indexedDB);await I.bilderStaging(restore,plan.datensaetze);restore.close();
   const good=await S.exportieren(localStorage,indexedDB,selection,opt);
   const originalDelete=IDBObjectStore.prototype.delete;
   let failed;
   IDBObjectStore.prototype.delete=function(key){if(this.name==='abschluesse')throw Error('fixture second delete');return originalDelete.call(this,key);};
   try{failed=await S.platzFreigeben(localStorage,indexedDB,selection,good.text,allow);}finally{IDBObjectStore.prototype.delete=originalDelete;}
   const preserved=await S.exportieren(localStorage,indexedDB,selection,opt);
   const atomicAbort=!failed.ok&&preserved.ok&&preserved.text===good.text;
   const done=await S.platzFreigeben(localStorage,indexedDB,selection,good.text,allow);
   const after=await S.inventar(localStorage,indexedDB,opt),db2=await I.oeffnen(indexedDB);
   const image=await I.bildLesen(db2,plan.datensaetze[0].ref);db2.close();
   const atomicOnly=done.ok&&after.ok&&after.unbekannte===0&&!after.eintraege.some(x=>x.id===id)&&image.roh===plan.datensaetze[0].roh&&localStorage.getItem(k.profil)===vor.profil;
   return {legacy,migrated,unchanged,revoked,markers,changed,corrupt:corrupt.ok&&corrupt.eintraege.find(x=>x.id===id).status.includes('Nicht bestätigt')&&!blocked.ok&&!Object.hasOwn(blocked,'text'),deniedAll,localOnly,atomicAbort,atomicOnly,badLegacyProtected};
  });
  assert.deepEqual(result,{legacy:true,migrated:true,unchanged:true,revoked:true,markers:true,changed:true,corrupt:true,deniedAll:true,localOnly:true,atomicAbort:true,atomicOnly:true,badLegacyProtected:true});assert.deepEqual(errors,[]);
  console.log('S3a: readonly allowlisted inventory, exact raw and verified migration export, external readback, revocation and corrupt payload');
  // Real application, normal legacy start and explicit migration.
  const real=await b.newContext({viewport:{width:1400,height:1000},reducedMotion:'reduce'}),page=await real.newPage(),errs=[];
  page.on('pageerror',e=>errs.push(e.message));await page.route(/^https?:/,r=>r.abort());
  const idle=()=>page.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked')&&!BILD_SCHREIB_AKTIV&&!AUTH_V3_AKTIV&&!AUTH_PENDING.length&&!PROFIL_AUSTAUSCH_UI_AKTIV);
  const unlock=async()=>{
    await page.locator('#gate-pw').waitFor({state:'visible'});
    await page.fill('#gate-pw','pw-test-123');if(await page.isVisible('#gate-pw2'))await page.fill('#gate-pw2','pw-test-123');await page.click('#gate-go');await idle();
  };
  await page.goto(APP_STANDARD);await unlock();
  const ids=await page.evaluate(()=>{
    dispatch({type:'DOSSIER_BILD',id:'P-0003',bild:'data:image/jpeg;base64,YQ=='});
    dispatch({type:'NAVIGATION',modul:'profil'});
    const orig=dossierProfilText(),good=PROFIL_KEY+'.v1-sicherung',locked=good+'.1',old=STORAGE_KEY+'.v4-sicherung';
    localStorage.setItem(good,orig);localStorage.setItem(locked,JSON.stringify({...JSON.parse(orig),gesperrt:['P-0003']}));
    localStorage.setItem(old,'{"version":4}');
    return {good,locked,old,orig};
  });
  await page.click('#reiter-wartung');
  const primary=()=>page.evaluate(()=>bildSchreibPaar()),baseline=await primary();
  await page.click('#btn-profil-sicherungen');await page.locator('#dlg').waitFor({state:'visible'});
  assert.match(await page.locator('#dlg-body').innerText(),/exklusiver Profilzugriff/);
  await page.click('#dlg-ok');await page.locator('#sicherung-auswahl').waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>K5_SCHREIBZUGRIFF.modus),'exklusiv');
  const pick=async id=>page.selectOption('#sicherung-auswahl',id);
  await pick(ids.locked);assert.equal(await page.locator('#sicherung-export').isEnabled(),false);
  await pick(ids.old);assert.equal(await page.locator('#sicherung-export').isEnabled(),false);
  await pick(ids.good);assert.equal(await page.locator('#sicherung-export').isEnabled(),true);
  const download=async()=>{
    const dl=page.waitForEvent('download');await page.click('#sicherung-export');
    const d=await dl,stream=await d.createReadStream(),parts=[];for await(const chunk of stream)parts.push(chunk);
    await page.waitForFunction(()=>$('sicherung-export')&&!$('sicherung-export').disabled);
    return Buffer.concat(parts);
  };
  const raw=await download();assert.equal(JSON.parse(raw.toString()).daten.roh,ids.orig);
  assert.match(await page.locator('#sicherung-status').innerText(),/noch nicht bestätigt/);
  const choose=buffer=>page.locator('#sicherung-datei').setInputFiles({name:'Sicherung.json',mimeType:'application/json',buffer});
  await choose(Buffer.concat([raw,Buffer.from(' ')]));
  await page.waitForFunction(()=>$('sicherung-status')?.textContent.includes('nicht exakt'));
  await choose(raw);await page.waitForFunction(()=>$('sicherung-status')?.textContent.includes('stimmt exakt'));
  assert.deepEqual(await primary(),baseline);
  assert.equal(await page.locator('#sicherung-entfernen').isEnabled(),false);
  await page.check('#sicherung-loeschpflicht');assert.equal(await page.locator('#sicherung-entfernen').isEnabled(),true);
  await pick(ids.locked);await pick(ids.good);assert.equal(await page.locator('#sicherung-entfernen').isEnabled(),false);
  await choose(raw);await page.waitForFunction(()=>$('sicherung-status')?.textContent.includes('stimmt exakt'));
  await page.check('#sicherung-loeschpflicht');await page.click('#sicherung-entfernen');
  await page.waitForFunction(()=>$('sicherung-status')?.textContent.includes('Entfernung bestätigt'));
  assert.deepEqual(await primary(),baseline);
  assert.deepEqual(await page.evaluate(ids=>({removed:localStorage.getItem(ids.good)===null,locked:localStorage.getItem(ids.locked)!==null,old:localStorage.getItem(ids.old)!==null}),ids),{removed:true,locked:true,old:true});
  await page.click('#dlg-ok');await page.waitForFunction(()=>!SICHERUNGEN_UI&&!$('sicherungen-verwaltung'));
  // Migration via the actual production control; no live v3 fixture.
  await page.click('#btn-profil-v3');await page.check('#dlg-pflicht');await page.click('#dlg-ok');
  await page.waitForFunction(()=>!!window.K5_STARTSTATUS,{},{timeout:60000});await unlock();
  await page.click('#nav-profil');await idle();await page.click('#reiter-wartung');
  await page.click('#btn-profil-sicherungen');await page.locator('#sicherung-auswahl').waitFor({state:'visible'});
  const mig=await page.locator('#sicherung-auswahl option').evaluateAll(nodes=>nodes.find(n=>n.textContent.startsWith('Bildmigration')).value);
  await pick(mig);const migrated=await download();
  const data=JSON.parse(migrated.toString()).daten;
  assert.equal(data.manifest.vor.profil,baseline.profil);assert.equal(data.abschluss.status,'neu');
  await choose(migrated);await page.waitForFunction(()=>$('sicherung-status')?.textContent.includes('stimmt exakt'));
  // Delay the second read required for removal, revoke the session,
  // then release the result. The backup must remain present.
  await page.check('#sicherung-loeschpflicht');
  await page.evaluate(()=>{
    const f=File.prototype.arrayBuffer;window.__s3Original=f;
    File.prototype.arrayBuffer=function(){const read=f.call(this);return new Promise(resolve=>{window.__s3Release=()=>read.then(resolve);});};
  });
  await page.click('#sicherung-entfernen');await page.waitForFunction(()=>typeof window.__s3Release==='function');
  await page.evaluate(()=>Zugang.sperren('S3 Regression'));
  await page.evaluate(()=>window.__s3Release());
  await page.waitForFunction(()=>!SICHERUNGEN_UI&&!$('sicherungen-verwaltung')&&!$('dlg').open);
  await page.evaluate(()=>{File.prototype.arrayBuffer=window.__s3Original;});
  await unlock();await page.click('#nav-profil');await idle();await page.click('#reiter-wartung');await page.click('#btn-profil-sicherungen');await page.locator('#sicherung-auswahl').waitFor({state:'visible'});
  await pick(mig);const again=await download();assert.deepEqual(again,migrated);
  await choose(migrated);await page.waitForFunction(()=>$('sicherung-status')?.textContent.includes('stimmt exakt'));
  const v3=await primary();
  await page.check('#sicherung-loeschpflicht');await page.click('#sicherung-entfernen');
  await page.waitForFunction(()=>$('sicherung-status')?.textContent.includes('Entfernung bestätigt'));
  assert.deepEqual(await primary(),v3);
  assert.equal(await page.locator('#sicherung-auswahl option').evaluateAll((nodes,id)=>nodes.some(n=>n.value===id),mig),false);
  await page.click('#dlg-ok');await page.reload();await page.waitForFunction(()=>!!window.K5_STARTSTATUS);await unlock();
  const afterRestart=await page.evaluate(async()=>{
    const r=await PROFIL_BILD_EXPORT.planen(localStorage,indexedDB,{vor:bildSchreibPaar(),umfang:'legacy-profil-v2',validieren:bildSchreibValidieren,freigabe:()=>true});
    return {v:PROFIL.v,exact:bildSchreibRohGleich(bildSchreibPaar()),image:r.ok&&JSON.parse(r.text).bilder['P-0003']};
  });
  assert.deepEqual(afterRestart,{v:3,exact:true,image:'data:image/jpeg;base64,YQ=='});
  assert.deepEqual(errs,[]);await real.close();
  console.log('S3b/c: actual legacy/v3 dialog, historical lock refusal, exact file readback, one-backup retirement, revoked removal and restart');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
