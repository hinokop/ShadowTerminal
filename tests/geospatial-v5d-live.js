'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});
 try{
  const c=await browser.newContext({viewport:{width:1400,height:1000},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>r.abort());
  const idle=()=>p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked')&&
    !BILD_SCHREIB_AKTIV&&!BILD_TEXT_AKTIV&&!AUTH_V3_AKTIV&&!AUTH_PENDING.length&&!PROFIL_AUSTAUSCH_UI_AKTIV&&
    (PROFIL.v!==3||!authOutboxOffenV3()));
  const unlock=async()=>{
   await p.locator('#gate-pw').waitFor({state:'visible'});
   await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');
   await p.click('#gate-go');await idle();
  };
  const nav=async()=>{
   await p.evaluate(async()=>{const r=await dispatch({type:'NAVIGATION',modul:'profil'});if(r?.ok===false)throw Error(r.grund);});await idle();await p.click('#reiter-wartung');
  };
  const pair=()=>p.evaluate(()=>bildSchreibPaar());
  const keys=()=>p.evaluate(async()=>{
   const db=await PROFIL_BILD_IDB.oeffnen(indexedDB,undefined,{nurVorhanden:true});
   const read=n=>new Promise((ok,no)=>{const t=db.transaction(n,'readonly'),q=t.objectStore(n).getAllKeys();t.oncomplete=()=>ok(q.result);t.onabort=()=>no(t.error);});
   try{return {bilder:await read('bilder'),migrationen:await read('migrationen'),abschluesse:await read('abschluesse'),dateien:await RIDB.schluessel()};}
   finally{db.close();}
  });
  const button=p.locator('#btn-profil-nutzlast'),modal=p.locator('#nutzlast-verwaltung'),sel=p.locator('#nutzlast-auswahl'),
   status=p.locator('#nutzlast-status'),confirm=p.locator('#nutzlast-loeschpflicht'),remove=p.locator('#nutzlast-entfernen');
  const open=async()=>{
   await idle();await button.click();await modal.waitFor({state:'visible'});
   await p.waitForFunction(()=>$('nutzlast-status')?.textContent.includes('Inventur bestätigt'));
   assert.equal(await p.evaluate(()=>BILD_SCHREIB_AKTIV&&SICHERUNGEN_UI?.nutzlast),true);
  };
  const close=async()=>{await p.click('#dlg-ok');await p.waitForFunction(()=>!SICHERUNGEN_UI&&!BILD_SCHREIB_AKTIV&&!$('dlg').open&&!$('nutzlast-verwaltung'));};
  const choose=buffer=>p.locator('#nutzlast-datei').setInputFiles({name:'nutzlast.json',mimeType:'application/json',buffer});
  const proof=async buffer=>{await choose(buffer);await p.waitForFunction(()=>$('nutzlast-status')?.textContent.includes('stimmt exakt'));};
  const download=async()=>{
   const wait=p.waitForEvent('download');await p.click('#nutzlast-export');
   const d=await wait,stream=await d.createReadStream(),parts=[];for await(const chunk of stream)parts.push(chunk);
   await p.waitForFunction(()=>$('nutzlast-export')&&!$('nutzlast-export').disabled);
   return Buffer.concat(parts);
  };
  const options=()=>sel.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value));
  await p.goto(APP_STANDARD);await unlock();await nav();
  assert.equal(await button.count(),0);
  // Real legacy action, actual migration control and real post-reload
  // v3 session. All later fixture writes are isolated synthetic data.
  await p.evaluate(()=>dispatch({type:'DOSSIER_BILD',id:'P-0003',bild:'data:image/jpeg;base64,YQ=='}));
  await p.click('#btn-profil-v3');await p.check('#dlg-pflicht');await p.click('#dlg-ok');
  await p.waitForFunction(()=>!!window.K5_STARTSTATUS,{},{timeout:60000});await unlock();await nav();
  const fixture=await p.evaluate(async()=>{
   const C=PROFIL_BILD_CODEC;
   const call=async a=>{const r=await dispatch(a);if(!r?.ok)throw Error(r?.grund||a.type);};
   const historic=PROFIL.bilder['P-0003'].id;
   const old='data:image/jpeg;base64,YWI=',active='data:image/jpeg;base64,YWJj';
   await call({type:'DOSSIER_BILD',id:'P-0003',bild:old});
   await call({type:'DOSSIER_BILD',id:'P-0003',bild:active});
   const gate=()=>bildSchreibFreigabe()&&!BILD_SCHREIB_AKTIV;
   const file=await rchDateiStagingV3(new File(['Entbehrlicher Testbeleg'],'orphan.txt',{type:'text/plain',lastModified:123}),gate);
   const other=await rchDateiStagingV3(new File(['Zweiter Testbeleg'],'other.txt',{type:'text/plain',lastModified:456}),gate);
   await akEingangAblegen(new File(['Aktiver Eingang'],'active.txt',{type:'text/plain',lastModified:789}));
   const inbox=akEingangLesen().at(-1)?.anhang;
   if(!inbox||!bildSchreibRohGleich(bildSchreibPaar()))throw Error('V5d fixture');
   return {historic,active:C.referenz(active).ref.id,activeRaw:active,image:C.referenz(old).ref.id,file:file.anhang,other:other.anhang,inbox};
  });
  await idle();
  const imageSel='bilder:'+fixture.image,fileSel='dateien:'+fixture.file,otherSel='dateien:'+fixture.other;
  const baseline=await pair(),initial=await keys();
  // Refusal before entering modal: draft and terminal state; neither
  // grants an exclusive cleanup owner nor mutates anything.
  await p.evaluate(()=>{VIEW.draft['v5-test']='open';});await button.click();
  assert.equal(await modal.count(),0);assert.equal(await p.evaluate(()=>BILD_SCHREIB_AKTIV),false);
  await p.evaluate(()=>{delete VIEW.draft['v5-test'];});
  await p.evaluate(()=>{TERMINAL_ZUSTAND.offen=true;});await button.click();
  assert.equal(await modal.count(),0);await p.evaluate(()=>{TERMINAL_ZUSTAND.offen=false;});
  // The feed cache and its local permission are known stores without any
  // reference to profile payloads: they never block the inventory.
  await p.evaluate(()=>new Promise((ok,no)=>{localStorage.setItem('fieldterminal.meldungen.freigabe','{"freigabe":false}');const q=indexedDB.open('fieldterminal.meldungen',1);q.onupgradeneeded=()=>q.result.createObjectStore('meldungen',{keyPath:'k'});q.onsuccess=()=>{q.result.close();ok();};q.onerror=()=>no(q.error);}));
  await open();assert.doesNotMatch(await p.locator('#nutzlast-inventar').innerText(),/Unbekannt/);assert.ok((await options()).length>0);await close();
  // Unknown root keeps the whole actual UI protected, with explanation.
  await p.evaluate(()=>localStorage.setItem(STORAGE_KEY+'.v5-fixture-unknown','{}'));
  await open();assert.deepEqual(await options(),[]);assert.match(await p.locator('#nutzlast-inventar').innerText(),/Unbekannter Anwendungsspeicherschlüssel/);
  assert.equal(await remove.isEnabled(),false);await close();
  await p.evaluate(()=>localStorage.removeItem(STORAGE_KEY+'.v5-fixture-unknown'));
  await open();assert.deepEqual((await options()).sort(),[imageSel,fileSel,otherSel].sort());
  assert.equal(await p.locator('#nutzlast-export').isEnabled(),true);
  const blocked=await p.evaluate(()=>dispatch({type:'DOSSIER_NOTIZ',id:'P-0003',text:'Nicht während der Bereinigung'}));
  assert.equal(blocked?.ok,false);assert.deepEqual(await pair(),baseline);
  await sel.selectOption(imageSel);const img=await download(),image=JSON.parse(img.toString());
  assert.equal(image.key,fixture.image);assert.equal(image.daten.roh,'data:image/jpeg;base64,YWI=');
  assert.match(await status.innerText(),/noch nicht bestätigt/);
  await choose(Buffer.concat([img,Buffer.from(' ')]));
  await p.waitForFunction(()=>$('nutzlast-status')?.textContent.includes('nicht exakt'));
  assert.equal(await remove.isEnabled(),false);
  await proof(img);assert.equal(await remove.isEnabled(),false);await confirm.check();assert.equal(await remove.isEnabled(),true);
  await sel.selectOption(fileSel);await sel.selectOption(imageSel);assert.equal(await remove.isEnabled(),false);
  await proof(img);await confirm.check();
  // Reopening then cancelling the actual picker invalidates the proof.
  const picker=p.waitForEvent('filechooser');await p.locator('#nutzlast-datei').click();await (await picker).setFiles([]);
  assert.equal(await remove.isEnabled(),false);
  await proof(img);await confirm.check();await remove.click();
  await p.waitForFunction(()=>$('nutzlast-status')?.textContent.includes('Entfernung bestätigt')&&!SICHERUNGEN_UI?.aktiv);
  assert.deepEqual((await options()).sort(),[fileSel,otherSel].sort());assert.deepEqual(await pair(),baseline);
  const afterImage=await keys();assert.deepEqual(afterImage.bilder,initial.bilder.filter(k=>k!==fixture.image));
  assert.deepEqual(afterImage.migrationen,initial.migrationen);assert.deepEqual(afterImage.abschluesse,initial.abschluesse);assert.deepEqual(afterImage.dateien,initial.dateien);
  // Close while second external read is pending: busy ownership is
  // retained until completion, the payload stays, no late UI update.
  await sel.selectOption(fileSel);const file=await download(),fileData=JSON.parse(file.toString());
  assert.equal(Buffer.from(fileData.daten.base64,'base64').toString(),'Entbehrlicher Testbeleg');assert.equal(fileData.daten.lastModified,123);
  await proof(file);await confirm.check();
  await p.evaluate(()=>{
   const original=File.prototype.arrayBuffer;window.__v5Read=original;
   File.prototype.arrayBuffer=function(){
    if(this.name!=='nutzlast.json')return original.call(this);
    const read=original.call(this);
    return new Promise((ok,no)=>{window.__v5Release=()=>read.then(ok,no);});
   };
  });
  await remove.click();await p.waitForFunction(()=>typeof window.__v5Release==='function');
  await p.click('#dlg-ok');await p.waitForFunction(()=>!SICHERUNGEN_UI&&!$('dlg').open);
  assert.equal(await p.evaluate(()=>BILD_SCHREIB_AKTIV),true);
  const stillBusy=await p.evaluate(()=>dispatch({type:'DOSSIER_NOTIZ',id:'P-0003',text:'Nicht während ausstehendem Readback'}));
  assert.equal(stillBusy?.ok,false);
  await p.evaluate(()=>{File.prototype.arrayBuffer=window.__v5Read;window.__v5Release();delete window.__v5Release;});
  await p.waitForFunction(()=>!BILD_SCHREIB_AKTIV&&!SICHERUNGEN_UI&&!$('nutzlast-verwaltung'));
  assert.deepEqual(await keys(),afterImage);assert.deepEqual(await pair(),baseline);
  // Real session lock during a pending proof; independent confirmation
  // after reauthentication is necessary, external file remains usable.
  await open();await sel.selectOption(fileSel);await proof(file);await confirm.check();
  await p.evaluate(()=>{
   const original=File.prototype.arrayBuffer;window.__v5Read=original;
   File.prototype.arrayBuffer=function(){if(this.name!=='nutzlast.json')return original.call(this);
    const read=original.call(this);return new Promise((ok,no)=>{window.__v5Release=()=>read.then(ok,no);});};
  });
  await remove.click();await p.waitForFunction(()=>typeof window.__v5Release==='function');
  await p.evaluate(()=>Zugang.sperren('V5 Regression'));
  await p.evaluate(()=>{File.prototype.arrayBuffer=window.__v5Read;window.__v5Release();delete window.__v5Release;});
  await p.waitForFunction(()=>!BILD_SCHREIB_AKTIV&&!SICHERUNGEN_UI&&!$('dlg').open);
  assert.deepEqual(await keys(),afterImage);assert.equal(await p.evaluate(()=>!!Store.sperrgrund),false);
  await unlock();await nav();await open();await sel.selectOption(fileSel);
  assert.equal(await remove.isEnabled(),false);await proof(file);await confirm.check();const postAuth=await pair();
  await remove.click();await p.waitForFunction(()=>$('nutzlast-status')?.textContent.includes('Entfernung bestätigt')&&!SICHERUNGEN_UI?.aktiv);
  assert.deepEqual(await pair(),postAuth);assert.deepEqual(await options(),[otherSel]);
  const afterFile=await keys();assert.deepEqual(afterFile.dateien,initial.dateien.filter(k=>k!==fixture.file));
  // After commit revoke the actual session in the transaction event.
  // The adapter must set write protection despite the closed dialog.
  await sel.selectOption(otherSel);const other=await download();await proof(other);await confirm.check();
  assert.match(await modal.innerText(),/nicht in die Anwendung zurückgespielt; der Inhalt lässt sich bei Bedarf mit tools\/nutzlast-extrahieren\.py entnehmen/);
  // A confirmed rollback (file read fails inside the write transaction)
  // says that nothing was removed and does not lock the store.
  await p.evaluate(()=>{
   // Earlier cases restored File.prototype.arrayBuffer as an own property; patch both.
   const tx=IDBDatabase.prototype.transaction,ab=Blob.prototype.arrayBuffer,fab=Object.getOwnPropertyDescriptor(File.prototype,'arrayBuffer');
   window.__v5Tx=tx;window.__v5Ab=ab;window.__v5Fab=fab;window.__v5Rw=false;
   IDBDatabase.prototype.transaction=function(names,mode,...rest){const t=tx.call(this,names,mode,...rest);
    if(this.name==='fieldterminal.recherche'&&mode==='readwrite'){window.__v5Rw=true;const off=()=>{window.__v5Rw=false;};t.addEventListener('complete',off);t.addEventListener('abort',off);}
    return t;};
   const fail=function(){return window.__v5Rw?Promise.reject(Error('Testfehler Dateilesung')):ab.call(this);};
   Blob.prototype.arrayBuffer=fail;if(fab)File.prototype.arrayBuffer=fail;
  });
  await remove.click();
  await p.waitForFunction(()=>/^Keine Nutzlast entfernt: /.test($('nutzlast-status')?.textContent||'')&&!SICHERUNGEN_UI?.aktiv);
  await p.evaluate(()=>{IDBDatabase.prototype.transaction=window.__v5Tx;Blob.prototype.arrayBuffer=window.__v5Ab;
   if(window.__v5Fab)Object.defineProperty(File.prototype,'arrayBuffer',window.__v5Fab);});
  assert.equal(await p.evaluate(()=>!!Store.sperrgrund),false);assert.deepEqual(await keys(),afterFile);assert.deepEqual(await options(),[otherSel]);
  await proof(other);await confirm.check();
  await p.evaluate(()=>{
   const original=IDBDatabase.prototype.transaction;window.__v5Tx=original;
   IDBDatabase.prototype.transaction=function(names,mode,...rest){
    const t=original.call(this,names,mode,...rest);
    if(this.name==='fieldterminal.recherche'&&mode==='readwrite')t.addEventListener('complete',()=>{window.__v5Committed=true;Zugang.sperren('V5 unbestätigt');});
    return t;
   };
  });
  await remove.click();
  await p.waitForFunction(()=>window.__v5Committed&&!!Store.sperrgrund&&!BILD_SCHREIB_AKTIV&&!SICHERUNGEN_UI);
  await p.evaluate(()=>{IDBDatabase.prototype.transaction=window.__v5Tx;});
  assert.match(await p.evaluate(()=>Store.sperrgrund),/Entfernung nicht bestätigt/);
  assert.equal(await p.evaluate(()=>bildSchreibFreigabe()),false);
  assert.deepEqual((await keys()).dateien,initial.dateien.filter(k=>![fixture.file,fixture.other].includes(k)));
  // Restart, new session, protected active/migration images and inbox
  // bytes intact; no orphan candidates, no automatic retry.
  await p.reload();await p.waitForFunction(()=>!!window.K5_STARTSTATUS);await unlock();await nav();
  const final=await p.evaluate(async f=>{
   const db=await PROFIL_BILD_IDB.oeffnen(indexedDB,undefined,{nurVorhanden:true});
   try{
    const img=await PROFIL_BILD_IDB.bildLesen(db,PROFIL.bilder['P-0003']);
    const inbox=await RIDB.get(f.inbox);
    return {exact:bildSchreibRohGleich(bildSchreibPaar()),v:PROFIL.v,image:img.roh,inbox:await inbox.text(),sperre:!!Store.sperrgrund};
   }finally{db.close();}
  },fixture);
  assert.deepEqual(final,{exact:true,v:3,image:fixture.activeRaw,inbox:'Aktiver Eingang',sperre:false});
  assert.deepEqual((await keys()).bilder,afterImage.bilder);
  await open();assert.deepEqual(await options(),[]);await close();
  // Shared S3 lifecycle remains usable and a locked dossier blocks V5.
  await p.click('#btn-profil-sicherungen');await p.locator('#sicherung-auswahl').waitFor({state:'visible'});await p.click('#dlg-ok');
  await p.waitForFunction(()=>!SICHERUNGEN_UI&&!$('dlg').open);
  const locked=await p.evaluate(()=>dispatch({type:'DOSSIER_SPERREN',id:'P-0003'}));assert.equal(locked.ok,true);await idle();
  await button.click();assert.equal(await modal.count(),0);assert.equal(await p.evaluate(()=>BILD_SCHREIB_AKTIV),false);
  assert.deepEqual(errors,[]);await c.close();
  console.log('V5d: migrated live profile, real downloads and file picker, explicit single retirement, exclusive busy gate, close/lock/restart and uncertain commit protection');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
