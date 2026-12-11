'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({args:['--no-sandbox']});
 try{
  const c=await b.newContext(),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://profilexport.invalid/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Export plan</title>'}));
  await p.goto('https://profilexport.invalid/');
  for(const f of ['karte-geometrie.js','karte-geometrie-profil.js','profil-bild-codec.js','profil-bild-migration.js','profil-bild-koordinator.js','profil-bild-idb.js','profil-bild-export.js'])
   await p.addScriptTag({path:path.join(__dirname,'..',f)});
  const result=await p.evaluate(async()=>{
   const P=KARTE_GEOMETRIE_PROFIL,C=PROFIL_BILD_CODEC,I=PROFIL_BILD_IDB,E=PROFIL_BILD_EXPORT,k=PROFIL_BILD_KOORDINATOR.schluessel;
   const state=JSON.stringify({version:5,seq:{log:0},log:[]});
   const a='data:image/jpeg;base64,YQ==',b='data:image/jpeg;base64,YWI=';
   const empty={v:2,idv:2,eigene:[],eigeneKanten:[],seq:{zone:0},gesperrt:[],bilder:{},galerie:{},zonen:[],recherche:{fassungen:[]}};
   const legacy={...empty,bilder:{'P-0003':a,'legende-haupt':b},galerie:{'P-0003':[{id:'G-001',bild:a,t:'2026-12-01T00:00:00Z',text:'Ä',importVon:'G-009'},{id:'G-002',bild:b,text:'B'}]},unbekannt:{text:'erhalten'},recherche:{fassungen:[{id:'V-001',anhang:'ANH-E-fixture',hash:null}]}};
   const g=P.vorbereiten({...legacy,zonen:[{id:'ZO-001',name:'Test',ll:[52,13],geometrie:{v:1,typ:'rechteck',ecken:[[52,13],[52.01,13.01]]}}]},{v2:true});
   if(!g.ok)throw Error(g.grund);
   const canonical=g.profil,stage=C.auslagern(JSON.stringify(canonical)),zero=C.auslagern(JSON.stringify(empty));
   if(!stage.ok||!zero.ok)throw Error('fixture codec');
   const pair=x=>({zustand:state,profil:JSON.stringify(x)});
   const set=x=>{localStorage.setItem(k.zustand,x.zustand);localStorage.setItem(k.profil,x.profil);};
   const opt={umfang:'legacy-profil-v2',validieren:(st,pr)=>st.version===5&&pr.v===3&&pr.idv===2&&Array.isArray(pr.eigene)&&Array.isArray(pr.eigeneKanten),freigabe:()=>true};
   const plan=(vor,extra={})=>E.planen(localStorage,indexedDB,{...opt,vor,...extra});
   const exact=x=>localStorage.getItem(k.zustand)===x.zustand&&localStorage.getItem(k.profil)===x.profil&&localStorage.getItem(k.k5)===null&&localStorage.getItem(k.marker)===null;
   const z=pair(zero.profil);set(z);
   const zResult=await plan(z),emptyOK=zResult.ok&&zResult.text===JSON.stringify(empty)&&zResult.umfang.bilddatensaetze===0&&exact(z)&&!(await indexedDB.databases()).some(x=>x.name==='fieldterminal.bilder');
   const vor=pair(stage.profil);set(vor);
   const missingDB=await plan(vor),noCreate=!missingDB.ok&&!Object.hasOwn(missingDB,'text')&&!(await indexedDB.databases()).some(x=>x.name==='fieldterminal.bilder')&&exact(vor);
   const db=await I.oeffnen(indexedDB);await I.bilderStaging(db,stage.datensaetze);db.close();
   let reads=[],writes=0,opens=0;
   const get=IDBObjectStore.prototype.get,put=IDBObjectStore.prototype.put,add=IDBObjectStore.prototype.add,del=IDBObjectStore.prototype.delete,clear=IDBObjectStore.prototype.clear,open=IDBFactory.prototype.open,lsSet=Storage.prototype.setItem,lsRemove=Storage.prototype.removeItem;
   IDBObjectStore.prototype.get=function(key){if(this.name==='bilder')reads.push(key);return get.call(this,key);};
   IDBObjectStore.prototype.put=function(...x){writes++;return put.apply(this,x);};
   IDBObjectStore.prototype.add=function(...x){writes++;return add.apply(this,x);};
   IDBObjectStore.prototype.delete=function(...x){writes++;return del.apply(this,x);};
   IDBObjectStore.prototype.clear=function(...x){writes++;return clear.apply(this,x);};
   IDBFactory.prototype.open=function(...x){opens++;return open.apply(this,x);};
   Storage.prototype.setItem=function(...x){writes++;return lsSet.apply(this,x);};
   Storage.prototype.removeItem=function(...x){writes++;return lsRemove.apply(this,x);};
   let full,blocked,marker,stale,denied,invalid,attachment,locked,scope,revoked,firstReads,opensBefore,readOnly;
   try{
    full=await plan(vor);firstReads=reads.slice();opensBefore=opens;
    denied=await plan(vor,{freigabe:()=>false});
    invalid=await plan(vor,{validieren:()=>false});
    scope=await plan(vor,{umfang:'vollsicherung'});
    stale=await plan({...vor,zustand:'{}'});
    lsSet.call(localStorage,k.k5,'fixture');blocked=await plan(vor);lsRemove.call(localStorage,k.k5);
    lsSet.call(localStorage,k.marker,'fixture');marker=await plan(vor);lsRemove.call(localStorage,k.marker);
    const withSlot=pair({...stage.profil,identitaetAnlagen:{'identitaet:haupt:H-01':false}});
    lsSet.call(localStorage,k.profil,withSlot.profil);attachment=await plan(withSlot);
    const withLock=pair({...stage.profil,gesperrt:['P-0003']});
    lsSet.call(localStorage,k.profil,withLock.profil);locked=await plan(withLock);
    lsSet.call(localStorage,k.profil,vor.profil);
    const initialReads=reads.length;
    revoked=await plan(vor,{freigabe:()=>reads.length===initialReads});
    readOnly=writes===0&&exact(vor)&&opens===opensBefore+1;
   }finally{
    IDBObjectStore.prototype.get=get;IDBObjectStore.prototype.put=put;IDBObjectStore.prototype.add=add;IDBObjectStore.prototype.delete=del;IDBObjectStore.prototype.clear=clear;IDBFactory.prototype.open=open;Storage.prototype.setItem=lsSet;Storage.prototype.removeItem=lsRemove;
   }
   const roundtrip=full.ok&&full.text===JSON.stringify(canonical)&&JSON.stringify(C.auslagern(full.text).profil)===vor.profil;
   const reserveProfile=JSON.parse(vor.profil);reserveProfile.seq['galerie:P-0003']=11;
   const reservePair={...vor,profil:JSON.stringify(reserveProfile)};
   set(reservePair);
   let reserveExport;
   try{reserveExport=await plan(reservePair);}finally{set(vor);}
   const reserveScope=reserveExport.ok&&!Object.hasOwn(JSON.parse(reserveExport.text).seq,'galerie:P-0003')&&reserveExport.umfang.nichtEnthalten.includes('Lokale Galeriereserven')&&exact(vor);
   const receiptProfile=JSON.parse(vor.profil);receiptProfile.dossierImporte={v:1,eintraege:[{identitaet:'a'.repeat(64),dossier:'P-8999',zeit:'2026-12-11T00:00:00Z',bewertungUebermittelt:false,herkunft:{register:'PRIVATE-FIXTURE'}}]};
   const receiptPair={...vor,profil:JSON.stringify(receiptProfile)};
   set(receiptPair);let receiptScope;
   try{
    const receiptExport=await plan(receiptPair);
    receiptScope=receiptExport.ok&&!Object.hasOwn(JSON.parse(receiptExport.text),'dossierImporte')&&
     !receiptExport.text.includes('PRIVATE-FIXTURE')&&receiptExport.umfang.nichtEnthalten.includes('Lokale Dossierimporthistorie')&&exact(receiptPair)&&
     JSON.parse(localStorage.getItem(k.profil)).dossierImporte.eintraege[0].herkunft.register==='PRIVATE-FIXTURE';
   }finally{set(vor);}
   const counts=full.ok&&full.umfang.bilddatensaetze===2&&full.umfang.bildbindungen===4&&full.umfang.externeFassungen===1&&!full.umfang.vollsicherung&&full.umfang.nichtEnthalten.includes('Recherchedateien');
   const once=JSON.stringify(firstReads)===JSON.stringify(stage.datensaetze.map(d=>d.ref.id))&&opensBefore===1;
   const noPartial=x=>!x.ok&&!Object.hasOwn(x,'text');
   const refused=[blocked,marker,stale,denied,invalid,attachment,locked,scope,revoked].every(noPartial);
   const db2=await I.oeffnen(indexedDB),record=stage.datensaetze[0];
   const mutate=fn=>new Promise((ok,no)=>{const t=db2.transaction('bilder','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);fn(t.objectStore('bilder'));});
   await mutate(s=>s.put({...record,roh:'data:image/jpeg;base64,broken'}));
   const corrupt=noPartial(await plan(vor));
   await mutate(s=>s.delete(record.ref.id));
   const missing=noPartial(await plan(vor));
   await mutate(s=>s.add(record));db2.close();
   const restored=await plan(vor);
   return {receiptScope,reserveScope,emptyOK,noCreate,roundtrip,counts,once,refused,readOnly,corrupt,missing,recovered:restored.ok&&restored.text===full.text&&exact(vor)};
  });
  assert.deepEqual(result,{receiptScope:true,reserveScope:true,emptyOK:true,noCreate:true,roundtrip:true,counts:true,once:true,refused:true,readOnly:true,corrupt:true,missing:true,recovered:true});
  assert.deepEqual(errors,[]);
  console.log('S2c-1: isolated v2 export, exact image roundtrip, geometry, scope and revoked/missing/corrupt reads');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
