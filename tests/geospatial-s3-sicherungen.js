'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--no-sandbox']});
 try{
  const c=await b.newContext(),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://sicherungen.invalid/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>S3</title>'}));
  await p.goto('https://sicherungen.invalid/');
  for(const f of ['karte-geometrie.js','karte-geometrie-profil.js','profil-bild-codec.js','profil-bild-migration.js','profil-bild-koordinator.js','profil-bild-idb.js','profil-sicherungen.js'])await p.addScriptTag({path:path.join(__dirname,'..',f)});
  const result=await p.evaluate(async()=>{
   const S=PROFIL_SICHERUNGEN,M=PROFIL_BILD_MIGRATION,I=PROFIL_BILD_IDB,P=KARTE_GEOMETRIE_PROFIL,k=PROFIL_BILD_KOORDINATOR.schluessel;
   const q={v:1,bilder:{'P-0003':'data:image/jpeg;base64,YQ=='},galerie:{},zonen:[],seq:{zone:0}},vor={zustand:'{"version":5}',profil:JSON.stringify(q)};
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
   return {legacy,migrated,unchanged,revoked,markers,changed,corrupt:corrupt.ok&&corrupt.eintraege.find(x=>x.id===id).status.includes('Nicht bestätigt')&&!blocked.ok&&!Object.hasOwn(blocked,'text')};
  });
  assert.deepEqual(result,{legacy:true,migrated:true,unchanged:true,revoked:true,markers:true,changed:true,corrupt:true});assert.deepEqual(errors,[]);
  console.log('S3a: readonly allowlisted inventory, exact raw and verified migration export, external readback, revocation and corrupt payload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
