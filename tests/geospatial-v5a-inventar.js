'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--no-sandbox']});
 try{
  const c=await b.newContext(),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://v5-inventar.invalid/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>V5a</title>'}));
  await p.goto('https://v5-inventar.invalid/');
  for(const name of ['karte-geometrie.js','karte-geometrie-profil.js','profil-bild-codec.js','profil-bild-migration.js','profil-bild-idb.js','profil-zustand-validierung.js','profil-nutzlast-inventar.js'])
   await p.addScriptTag({path:path.join(__dirname,'..',name)});
  const result=await p.evaluate(async()=>{
   const N=PROFIL_NUTZLAST_INVENTAR,C=PROFIL_BILD_CODEC,M=PROFIL_BILD_MIGRATION,I=PROFIL_BILD_IDB;
   const basis='fieldterminal.v1',pk=basis+'.profil',ek=pk+'.ablage-eingang';
   const q={v:1,idv:2,eigene:[],eigeneKanten:[],ausgang:[],pins:[],gesperrt:[],daten:{},dossierDaten:{},koord:{},bilder:{'P-0003':'data:image/jpeg;base64,YQ=='},galerie:{},zonen:[],seq:{zone:0}};
   const st='{"version":5}',m=M.vorbereiten({zustand:st,profil:JSON.stringify(q)},'a'.repeat(32));
   if(!m.ok)throw Error(m.grund);
   const img=roh=>({roh,ref:C.referenz(roh).ref}),live=img('data:image/jpeg;base64,Yg=='),orphan=img('data:image/jpeg;base64,Yw=='),history=img('data:image/jpeg;base64,ZA==');
   const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');
   const payload=new File(['Beleg'],'a.txt',{type:'text/plain',lastModified:123}),h=await hash(payload);
   const key=n=>'ANH-V3-'+n.repeat(32),active=key('1'),historic=key('2'),entry=key('3'),candidate=key('4'),missing=key('5');
   const ref=k=>({anhang:k,dateiname:'a.txt',groesse:payload.size,typ:'text/plain',hash:h});
   const identity='ANH-ID-'+'6'.repeat(32),retiredIdentity='ANH-ID-'+'7'.repeat(32),blobKey='ANH-E-'+'8'.repeat(32);
   const blobPayload=new Blob([Uint8Array.of(0,255,1,128,10,13)]);
   const pr={...JSON.parse(m.manifest.nach),bilder:{},recherche:{faelle:[],quellen:[],fassungen:[],beobachtungen:[],aussagen:[],seq:{}}};
   localStorage.setItem(basis,st);localStorage.setItem(pk,JSON.stringify(pr));
   let vor={zustand:st,profil:JSON.stringify(pr)},gate=true;
   const opt={get vor(){return vor;},freigabe:()=>gate,validieren:(s,p)=>s.version===5&&p.v===3};
   const empty=await N.inventar(localStorage,indexedDB,opt);
   if(!empty.ok||empty.bilder.vorhanden||empty.dateien.vorhanden||(await indexedDB.databases()).length)throw Error('V5a empty created storage');
   const db=await I.oeffnen(indexedDB);await I.staging(db,m);await I.abschliessen(db,m.manifest.id,m.journal,'neu');await I.bilderStaging(db,[live,orphan,history]);db.close();
   pr.bilder={'P-0003':live.ref};pr.recherche={faelle:[{id:'F-001'}],quellen:[{id:'Q-001',fall:'F-001',aktuelleFassung:'V-001'}],fassungen:[
    {id:'V-001',quelle:'Q-001',...ref(active)},{id:'V-002',quelle:'Q-001',...ref(missing),anhang:false,dateiAusstehend:{v:1,grund:'nicht-mitgeliefert',quellschluessel:missing}}],beobachtungen:[],aussagen:[],seq:{}};
   pr.identitaetAnlagen={'identitaet:haupt:H-01':ref(identity),'identitaet:haupt:H-02':false};
   vor={zustand:st,profil:JSON.stringify(pr)};localStorage.setItem(pk,vor.profil);
   const alt={...q,bilder:{'P-0003':history.roh},recherche:{faelle:[{id:'F-001'}],quellen:[{id:'Q-001',fall:'F-001',aktuelleFassung:'V-001'}],fassungen:[{id:'V-001',quelle:'Q-001',...ref(historic)}]}};
   localStorage.setItem(pk+'.v1-sicherung',JSON.stringify(alt));
   localStorage.setItem(ek,JSON.stringify([{...ref(active),erfasst:'2026-12-10'},{...ref(entry),erfasst:'2026-12-10'}]));
   const d=await new Promise((ok,no)=>{const a=indexedDB.open('fieldterminal.recherche',1);a.onupgradeneeded=()=>a.result.createObjectStore('dateien');a.onsuccess=()=>ok(a.result);a.onerror=()=>no(a.error);});
   await new Promise((ok,no)=>{const t=d.transaction('dateien','readwrite'),s=t.objectStore('dateien');t.oncomplete=ok;t.onabort=()=>no(t.error);
    for(const k of [active,historic,entry,candidate,missing,identity,retiredIdentity,'identitaet:haupt:H-01','ANH-legacy'])s.add(payload,k);
    s.add(blobPayload,blobKey);
   });d.close();
   const set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,open=IDBFactory.prototype.open,tx=IDBDatabase.prototype.transaction;
   const methods=['add','put','delete','clear'],original=Object.fromEntries(methods.map(k=>[k,IDBObjectStore.prototype[k]]));
   const snap=()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]));
   const before=snap();let writes=0,opens=0,readwrites=0;
   Storage.prototype.setItem=function(...a){writes++;return set.apply(this,a)};
   Storage.prototype.removeItem=function(...a){writes++;return remove.apply(this,a)};
   for(const k of methods)IDBObjectStore.prototype[k]=function(...a){writes++;return original[k].apply(this,a)};
   IDBDatabase.prototype.transaction=function(...a){if(a[1]==='readwrite')readwrites++;return tx.apply(this,a)};
   IDBFactory.prototype.open=function(...a){opens++;return open.apply(this,a)};
   let budget,verified,unknown,revoked,markers,changed,guard,unchanged,backup,backupDenied,backupRevoked,backupRebound,proofText,imageProof,blobProof,identityProof;
   try{
    const x=await N.inventar(localStorage,indexedDB,opt);
    if(!x.ok)throw Error(x.grund);
    const bi=k=>x.bilder.eintraege.find(y=>y.key===k),fi=k=>x.dateien.eintraege.find(y=>y.key===k);
    // Cumulative budget: a lowered limit refuses the whole inventory and
    // any export; a larger value cannot raise the built-in limit.
    const small=await N.inventar(localStorage,indexedDB,{...opt,inventurBudget:64}),
     large=await N.inventar(localStorage,indexedDB,{...opt,inventurBudget:Number.MAX_SAFE_INTEGER}),
     smallExport=await N.exportieren(localStorage,indexedDB,{art:'bilder',key:orphan.ref.id},{...opt,inventurBudget:64});
    budget=!small.ok&&/^Inventurgrenze überschritten: Bestand zu groß/.test(small.grund)&&!('bilder' in small)&&!('dateien' in small)&&
     large.ok&&JSON.stringify(large)===JSON.stringify(x)&&!smallExport.ok&&!('text' in smallExport);
    verified=x.loeschfreigabe===false&&x.bilder.kandidaten===1&&bi(orphan.ref.id).status==='kandidat'&&bi(orphan.ref.id).bytesUtf16===orphan.roh.length*2&&
     [live.ref.id,history.ref.id,m.datensaetze[0].ref.id].every(k=>bi(k).status==='referenziert')&&
     x.dateien.kandidaten===3&&fi(retiredIdentity).status==='kandidat'&&fi(candidate).status==='kandidat'&&fi(candidate).sha256===h&&fi(candidate).dateiname==='a.txt'&&fi(candidate).lastModified===123&&
     [active,historic,entry,missing,identity].every(k=>fi(k).status==='referenziert')&&fi('identitaet:haupt:H-01').status==='geschuetzt'&&fi('ANH-legacy').status==='geschuetzt';
    // V5b: real candidate exports and independent File readback, not a
    // checksum supplied by the file itself. No store write or delete.
    const aBild={art:'bilder',key:orphan.ref.id},aDatei={art:'dateien',key:candidate},aBlob={art:'dateien',key:blobKey};
    const bBild=await N.exportieren(localStorage,indexedDB,aBild,opt),bDatei=await N.exportieren(localStorage,indexedDB,aDatei,opt),bBlob=await N.exportieren(localStorage,indexedDB,aBlob,opt);
    if(!bBild.ok||!bDatei.ok||!bBlob.ok)throw Error('V5b export '+[bBild.grund,bDatei.grund,bBlob.grund].join('/'));
    const external=(text)=>new File([text],'sicherung.json',{type:'application/json'});
    const envelope=r=>JSON.parse(r.text),e1=envelope(bBild),e2=envelope(bDatei),e3=envelope(bBlob);
    const exactDigest=e=>{const {pruefsumme,...body}=e;return pruefsumme.verfahren==='SHA-256 UTF-16LE'&&pruefsumme.sha256===KARTE_GEOMETRIE_PROFIL.rohHash(JSON.stringify(body));};
    const decoded=e=>Uint8Array.from(atob(e.daten.base64),c=>c.charCodeAt(0));
    const fileProof=external(bDatei.text);proofText=bDatei.text;imageProof=bBild.text;blobProof=bBlob.text;
    const proofs=await Promise.all([[aBild,bBild],[aDatei,bDatei],[aBlob,bBlob]].map(([sel,r])=>N.wiederlesen(localStorage,indexedDB,sel,external(r.text),opt)));
    backup=[e1,e2,e3].every(e=>e.format==='shadow-terminal-nutzlastsicherung'&&e.v===1&&exactDigest(e))&&
      JSON.stringify(e1.daten.ref)===JSON.stringify(orphan.ref)&&e1.daten.roh===orphan.roh&&
      e2.daten.objekt==='File'&&e2.daten.dateiname==='a.txt'&&e2.daten.lastModified===123&&e2.daten.blobTyp==='text/plain'&&e2.daten.sha256===h&&
      JSON.stringify([...decoded(e2)])===JSON.stringify([...new Uint8Array(await payload.arrayBuffer())])&&
      e3.daten.objekt==='Blob'&&e3.daten.blobTyp===''&&e3.daten.dateiname===null&&e3.daten.lastModified===null&&
      JSON.stringify([...decoded(e3)])===JSON.stringify([0,255,1,128,10,13])&&
      proofs.every(z=>z.ok&&z.status==='extern-wiederlesen-bestaetigt'&&!z.loeschfreigabe&&!Object.hasOwn(z,'text'))&&
      bDatei.umfang.bytesUtf8===fileProof.size&&!bDatei.loeschfreigabe;
    const altered={...e2,daten:{...e2.daten,dateiname:'fremd.txt'}};delete altered.pruefsumme;
    const rehashed=JSON.stringify({...altered,pruefsumme:{verfahren:'SHA-256 UTF-16LE',sha256:KARTE_GEOMETRIE_PROFIL.rohHash(JSON.stringify(altered))}});
    const denials=await Promise.all([
      N.exportieren(localStorage,indexedDB,{art:'bilder',key:live.ref.id},opt),
      N.exportieren(localStorage,indexedDB,{art:'dateien',key:active},opt),
      N.exportieren(localStorage,indexedDB,{art:'dateien',key:'identitaet:haupt:H-01'},opt),
      N.exportieren(localStorage,indexedDB,{art:'dateien',key:key('9')},opt),
      N.exportieren(localStorage,indexedDB,{...aDatei,extra:true},opt),
      N.wiederlesen(localStorage,indexedDB,aDatei,external(bDatei.text+' '),opt),
      N.wiederlesen(localStorage,indexedDB,aDatei,external('\uFEFF'+bDatei.text),opt),
      N.wiederlesen(localStorage,indexedDB,aDatei,external(rehashed),opt),
      N.wiederlesen(localStorage,indexedDB,aBlob,fileProof,opt),
      N.wiederlesen(localStorage,indexedDB,aDatei,new File([Uint8Array.of(0xc0,0x80)],'bad'),opt),
      N.wiederlesen(localStorage,indexedDB,aDatei,new Blob([bDatei.text]),opt)
    ]);
    backupDenied=denials.every(z=>!z.ok&&!Object.hasOwn(z,'text'));
    class RevokedFile extends File{async arrayBuffer(){gate=false;return super.arrayBuffer();}}
    const staleProof=await N.wiederlesen(localStorage,indexedDB,aDatei,new RevokedFile([bDatei.text],'revoked.json'),opt);
    gate=true;backupRevoked=!staleProof.ok&&!Object.hasOwn(staleProof,'text');
    const oldInbox=localStorage.getItem(ek);set.call(localStorage,ek,JSON.stringify([...JSON.parse(oldInbox),ref(candidate)]));
    const rebound=await N.wiederlesen(localStorage,indexedDB,aDatei,fileProof,opt);
    set.call(localStorage,ek,oldInbox);backupRebound=!rebound.ok;
    set.call(localStorage,basis+'.defekt','broken');
    const bad=await N.inventar(localStorage,indexedDB,opt);remove.call(localStorage,basis+'.defekt');
    set.call(localStorage,basis+'.unknown','{}');
    const bad2=await N.inventar(localStorage,indexedDB,opt);remove.call(localStorage,basis+'.unknown');
    const oldKey=pk+'.v1-sicherung',oldText=localStorage.getItem(oldKey);
    const malformed=JSON.parse(oldText);malformed.recherche.quellen=[];set.call(localStorage,oldKey,JSON.stringify(malformed));
    const badGraph=await N.inventar(localStorage,indexedDB,opt);set.call(localStorage,oldKey,oldText);
    unknown=[bad,bad2,badGraph].every(z=>z.ok&&z.bilder.kandidaten===0&&z.dateien.kandidaten===0&&z.bilder.blocker.length&&z.dateien.blocker.length);
    set.call(localStorage,ek,'invalid');
    const brokenInbox=await N.inventar(localStorage,indexedDB,opt);
    set.call(localStorage,ek,JSON.parse(before).find(a=>a[0]===ek)[1]);
    guard=brokenInbox.ok&&brokenInbox.bilder.kandidaten===1&&brokenInbox.dateien.kandidaten===0;
    set.call(localStorage,basis+'.bildmigration','fixture');const marker=await N.inventar(localStorage,indexedDB,opt);remove.call(localStorage,basis+'.bildmigration');
    set.call(localStorage,basis+'.geometrie-transaktion','fixture');const marker2=await N.inventar(localStorage,indexedDB,opt);remove.call(localStorage,basis+'.geometrie-transaktion');
    markers=!marker.ok&&!marker2.ok;
    const o=opens;const rev=await N.inventar(localStorage,indexedDB,{...opt,freigabe:()=>opens===o});
    revoked=!rev.ok&&!Object.hasOwn(rev,'bilder');
    let modified=false;const temp=basis+'.auth';
    const ch=await N.inventar(localStorage,indexedDB,{...opt,freigabe:()=>{if(!modified&&opens>o+1){modified=true;set.call(localStorage,temp,'{}');}return true;}});
    if(modified)remove.call(localStorage,temp);
    changed=modified&&!ch.ok;
    unchanged=writes===0&&readwrites===0&&snap()===before;
   }finally{
    Storage.prototype.setItem=set;Storage.prototype.removeItem=remove;IDBDatabase.prototype.transaction=tx;IDBFactory.prototype.open=open;
    for(const k of methods)IDBObjectStore.prototype[k]=original[k];
   }
   // Replace a candidate with different bytes at the same key, then
   // restore it. A previous external proof cannot authorize the new bytes.
   const fileDB=await new Promise((ok,no)=>{const a=indexedDB.open('fieldterminal.recherche',1);a.onsuccess=()=>ok(a.result);a.onerror=()=>no(a.error);});
   const putFixture=blob=>new Promise((ok,no)=>{const t=fileDB.transaction('dateien','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('dateien').put(blob,candidate);});
   let changedProof,changedMeta,restoredProof;
   try{
    await putFixture(new File(['X'.repeat(payload.size)],payload.name,{type:payload.type,lastModified:payload.lastModified}));
    changedProof=await N.wiederlesen(localStorage,indexedDB,{art:'dateien',key:candidate},new File([proofText],'old.json'),opt);
    await putFixture(new File([payload],payload.name,{type:payload.type,lastModified:payload.lastModified+1}));
    changedMeta=await N.wiederlesen(localStorage,indexedDB,{art:'dateien',key:candidate},new File([proofText],'old.json'),opt);
   }finally{await putFixture(payload);fileDB.close();}
   restoredProof=await N.wiederlesen(localStorage,indexedDB,{art:'dateien',key:candidate},new File([proofText],'old.json'),opt);
   const backupStale=!changedProof.ok&&!changedMeta.ok&&restoredProof.ok;
   // V5c: actual strictly scoped deletion transactions on synthetic data.
   const selection={art:'dateien',key:candidate},imageSel={art:'bilder',key:orphan.ref.id},blobSel={art:'dateien',key:blobKey},identitySel={art:'dateien',key:retiredIdentity};
   const ext=text=>new File([text],'sicherung.json',{type:'application/json'});
   const idProof=await N.exportieren(localStorage,indexedDB,identitySel,opt);
   if(!idProof.ok)throw Error('V5c identity fixture '+idProof.grund);identityProof=idProof.text;
   const allow={...opt,einzelfreigabe:()=>true};
   const allKeys=async(name,store)=>{
    const db=await new Promise((ok,no)=>{const a=indexedDB.open(name,name==='fieldterminal.bilder'?2:1);a.onsuccess=()=>ok(a.result);a.onerror=()=>no(a.error);});
    try{return await new Promise((ok,no)=>{const t=db.transaction(store,'readonly'),q=t.objectStore(store).getAllKeys();t.oncomplete=()=>ok(q.result);t.onabort=()=>no(t.error);});}finally{db.close();}
   };
   const fk=()=>allKeys('fieldterminal.recherche','dateien'),bk=()=>allKeys('fieldterminal.bilder','bilder'),mk=()=>allKeys('fieldterminal.bilder','migrationen'),ak=()=>allKeys('fieldterminal.bilder','abschluesse');
   const initialFiles=await fk(),initialImages=await bk(),initialM=await mk(),initialA=await ak(),initialRaw=snap();
   const sameKeys=async()=>JSON.stringify(await fk())===JSON.stringify(initialFiles)&&JSON.stringify(await bk())===JSON.stringify(initialImages)&&snap()===initialRaw;
   let denies=[];
   for(const [sel,file,o] of [[selection,ext(proofText),opt],[selection,ext(proofText+' '),allow],
     [imageSel,ext(proofText),allow],[{art:'dateien',key:active},ext(proofText),allow],
     [{art:'bilder',key:live.ref.id},ext(imageProof),allow],[selection,ext(proofText),{...allow,einzelfreigabe:()=>false}]])
    denies.push(await N.platzFreigeben(localStorage,indexedDB,sel,file,o));
   const oldInbox=localStorage.getItem(ek);localStorage.setItem(ek,JSON.stringify([...JSON.parse(oldInbox),ref(candidate)]));
   const bound=await N.platzFreigeben(localStorage,indexedDB,selection,ext(proofText),allow);localStorage.setItem(ek,oldInbox);
   const deleteDenied=denies.every(z=>!z.ok&&!z.sperren)&&!bound.ok&&await sameKeys();
   // Hold the initial external read open, so a second invocation cannot
   // race the first; revoke the first before its read completes.
   let release;
   class HeldFile extends File{async arrayBuffer(){await new Promise(ok=>{release=ok;});return super.arrayBuffer();}}
   const pending=N.platzFreigeben(localStorage,indexedDB,selection,new HeldFile([proofText],'held.json'),allow);
   const parallel=await N.platzFreigeben(localStorage,indexedDB,imageSel,ext(imageProof),allow);
   gate=false;release();const cancelled=await pending;gate=true;
   const deleteConcurrent=!parallel.ok&&!cancelled.ok&&await sameKeys();
   // Inject a late same-key replacement before the actual write tx starts.
   // The fresh snapshot had the correct bytes; the tx must compare exact
   // current bytes, not just its key or length.
   const realTx=IDBDatabase.prototype.transaction,realDelete=IDBObjectStore.prototype.delete;
   let inject=true;
   const newBytes=new File(['X'.repeat(payload.size)],payload.name,{type:payload.type,lastModified:payload.lastModified});
   IDBDatabase.prototype.transaction=function(names,mode,...rest){
    if(inject&&this.name==='fieldterminal.recherche'&&mode==='readwrite'){
     inject=false;const t=realTx.call(this,'dateien','readwrite');t.objectStore('dateien').put(newBytes,candidate);
    }
    return realTx.call(this,names,mode,...rest);
   };
   let late;
   try{late=await N.platzFreigeben(localStorage,indexedDB,selection,ext(proofText),allow);}
   finally{IDBDatabase.prototype.transaction=realTx;}
   const restoreDB=await new Promise((ok,no)=>{const a=indexedDB.open('fieldterminal.recherche',1);a.onsuccess=()=>ok(a.result);a.onerror=()=>no(a.error);});
   const latePayload=await new Promise((ok,no)=>{const t=restoreDB.transaction('dateien','readonly'),q=t.objectStore('dateien').get(candidate);t.oncomplete=()=>ok(q.result);t.onabort=()=>no(t.error);});
   const latePreserved=latePayload instanceof File&&await latePayload.text()===await newBytes.text()&&latePayload.lastModified===newBytes.lastModified;
   await new Promise((ok,no)=>{const t=restoreDB.transaction('dateien','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('dateien').put(payload,candidate);});restoreDB.close();
   const lateBytes=!inject&&!late.ok&&!late.sperren&&latePreserved&&await sameKeys();
   // Unknown structured clone values are not JSON records or single
   // file handles. Refuse all operations, including deletion with an
   // otherwise valid external proof; never expose a partial plan.
   const alienKey='ANH-legacy-unbekannt';
   const fixtureDB=await new Promise((ok,no)=>{const a=indexedDB.open('fieldterminal.recherche',1);a.onsuccess=()=>ok(a.result);a.onerror=()=>no(a.error);});
   const fixtureWrite=(v,remove=false)=>new Promise((ok,no)=>{
    const t=fixtureDB.transaction('dateien','readwrite'),st=t.objectStore('dateien');
    t.oncomplete=ok;t.onabort=()=>no(t.error);
    if(remove)st.delete(alienKey);else st.put(v,alienKey);
   });
   const cycle={};cycle.self=cycle;
   const unknownResults=[];
   try{
    for(const v of [new ArrayBuffer(16),new Map([['x',1]]),new Set([1]),new Uint8Array(8),cycle,new Array(3)]){
     await fixtureWrite(v);
     const inv=await N.inventar(localStorage,indexedDB,opt),
      out=await N.exportieren(localStorage,indexedDB,selection,opt),
      read=await N.wiederlesen(localStorage,indexedDB,selection,ext(proofText),opt),
      del=await N.platzFreigeben(localStorage,indexedDB,selection,ext(proofText),allow);
     unknownResults.push(!inv.ok&&/unbekannte Speicherwertform/.test(inv.grund)&&!('bilder' in inv)&&!('dateien' in inv)&&
      !out.ok&&!('text' in out)&&!read.ok&&!del.ok&&!del.sperren&&(await fk()).includes(candidate)&&(await fk()).includes(alienKey));
    }
   }finally{await fixtureWrite(null,true);fixtureDB.close();}
   const structuredGuard=unknownResults.length===6&&unknownResults.every(Boolean)&&await sameKeys();
   const lowRead=await N.wiederlesen(localStorage,indexedDB,selection,ext(proofText),{...opt,inventurBudget:64}),
    lowDelete=await N.platzFreigeben(localStorage,indexedDB,selection,ext(proofText),{...allow,inventurBudget:64});
   const budgetAll=!lowRead.ok&&!lowDelete.ok&&!lowDelete.sperren&&await sameKeys();
   // A second manifest/abschluss appearing after planning invalidates the
   // image write transaction, even if the target bytes still match.
   let lateRoot=true;
   IDBDatabase.prototype.transaction=function(names,mode,...rest){
    if(lateRoot&&this.name==='fieldterminal.bilder'&&mode==='readwrite'){
     lateRoot=false;const t=realTx.call(this,'abschluesse','readwrite');t.objectStore('abschluesse').put({v:1,id:'b'.repeat(32),journal:'fixture',status:'neu'});
    }
    return realTx.call(this,names,mode,...rest);
   };
   let lateImage;
   try{lateImage=await N.platzFreigeben(localStorage,indexedDB,imageSel,ext(imageProof),allow);}
   finally{IDBDatabase.prototype.transaction=realTx;}
   const rootDB=await I.oeffnen(indexedDB);
   await new Promise((ok,no)=>{const t=rootDB.transaction('abschluesse','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('abschluesse').delete('b'.repeat(32));});rootDB.close();
   const lateManifest=!lateRoot&&!lateImage.ok&&!lateImage.sperren&&await sameKeys();
   // Explicit abort after delete request succeeds: rollback is confirmed.
   let abortHit=false;
   IDBObjectStore.prototype.delete=function(k){
    const q=realDelete.call(this,k);
    if(this.name==='dateien'&&k===candidate)q.addEventListener('success',()=>{abortHit=true;gate=false;});
    return q;
   };
   let aborted;
   try{aborted=await N.platzFreigeben(localStorage,indexedDB,selection,ext(proofText),allow);}
   finally{IDBObjectStore.prototype.delete=realDelete;gate=true;}
   const deleteRollback=abortHit&&!aborted.ok&&!aborted.sperren&&await sameKeys();
   // Post-commit revocation cannot be reported as a successful removal or
   // rolled back blindly. The external proof remains usable independently.
   let committedHit=false;
   IDBDatabase.prototype.transaction=function(names,mode,...rest){
    const t=realTx.call(this,names,mode,...rest);
    if(this.name==='fieldterminal.recherche'&&mode==='readwrite')t.addEventListener('complete',()=>{committedHit=true;gate=false;});
    return t;
   };
   let unconfirmed;
   try{unconfirmed=await N.platzFreigeben(localStorage,indexedDB,identitySel,ext(identityProof),allow);}
   finally{IDBDatabase.prototype.transaction=realTx;gate=true;}
   const deleteUncertain=committedHit&&!unconfirmed.ok&&unconfirmed.sperren===true&&unconfirmed.status==='ausgang-unbestaetigt'&&!(await fk()).includes(retiredIdentity);
   // Successful operations: exactly one selected image, File and Blob,
   // no changes to primary, inbox, other keys, manifest or completion.
   const okImage=await N.platzFreigeben(localStorage,indexedDB,imageSel,ext(imageProof),allow),
    okFile=await N.platzFreigeben(localStorage,indexedDB,selection,ext(proofText),allow),
    okBlob=await N.platzFreigeben(localStorage,indexedDB,blobSel,ext(blobProof),allow);
   const after=await N.inventar(localStorage,indexedDB,opt),again=await N.platzFreigeben(localStorage,indexedDB,selection,ext(proofText),allow);
   const removedExactly=[okImage,okFile,okBlob].every(z=>z.ok&&z.status==='lokale-nutzlast-entfernt'&&!z.loeschfreigabe)&&
    JSON.stringify(await fk())===JSON.stringify(initialFiles.filter(k=>![candidate,blobKey,retiredIdentity].includes(k)))&&
    JSON.stringify(await bk())===JSON.stringify(initialImages.filter(k=>k!==orphan.ref.id))&&
    JSON.stringify(await mk())===JSON.stringify(initialM)&&JSON.stringify(await ak())===JSON.stringify(initialA)&&
    snap()===initialRaw&&after.ok&&after.bilder.kandidaten===0&&after.dateien.kandidaten===0&&!again.ok;
   // Deliberate fixture corruption, after the read-only instrumentation.
   const broken=await I.oeffnen(indexedDB);
   // Restage the synthetic orphan and file so the missing-completion
   // regression cannot pass merely because all candidates were removed.
   await I.bilderStaging(broken,[orphan]);
   const againDB=await new Promise((ok,no)=>{const a=indexedDB.open('fieldterminal.recherche',1);a.onsuccess=()=>ok(a.result);a.onerror=()=>no(a.error);});
   await new Promise((ok,no)=>{const t=againDB.transaction('dateien','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('dateien').add(payload,candidate);});againDB.close();
   const beforeCorruption=await N.inventar(localStorage,indexedDB,opt);
   await new Promise((ok,no)=>{const t=broken.transaction('abschluesse','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('abschluesse').delete(m.manifest.id);});broken.close();
   const uncertain=await N.inventar(localStorage,indexedDB,opt);
   const noCompletion=beforeCorruption.ok&&beforeCorruption.bilder.kandidaten===1&&beforeCorruption.dateien.kandidaten===1&&uncertain.ok&&uncertain.bilder.kandidaten===0&&uncertain.dateien.kandidaten===0&&uncertain.bilder.blocker.length>0&&uncertain.dateien.blocker.length>0;
   gate=false;const denied=await N.inventar(localStorage,indexedDB,opt);
   return {texts:{bild:imageProof,datei:proofText,blob:blobProof},structuredGuard,budgetAll,budget,verified,unknown,revoked,markers,changed,guard,unchanged,noCompletion,denied:!denied.ok,empty:empty.ok,backup,backupDenied,backupRevoked,backupRebound,backupStale,deleteDenied,deleteConcurrent,lateBytes,lateManifest,deleteRollback,deleteUncertain,removedExactly};
  });
  // Offline recoverability: the read-only tool restores exact bytes from
  // the real browser-generated external backups (V5 review P2-2).
  const {texts,...flags}=result,dir=fs.mkdtempSync(path.join(os.tmpdir(),'v5-extrakt-')),tool=path.join(__dirname,'..','tools','nutzlast-extrahieren.py');
  try{
   const run=(name,text)=>{const f=path.join(dir,name+'.json');fs.writeFileSync(f,text);
    return execFileSync('python3',['-I',tool,f],{encoding:'utf8',stdio:['ignore','pipe','pipe']});};
   assert.match(run('datei',texts.datei),/^Entnommen: .*datei-a\.txt \(File · 5 Bytes · MIME 'text\/plain' · lastModified 123\)/);
   assert.equal(fs.readFileSync(path.join(dir,'datei-a.txt'),'utf8'),'Beleg');
   assert.match(run('blob',texts.blob),/\(Blob · 6 Bytes · MIME '' · lastModified None\)/);
   assert.deepEqual([...fs.readFileSync(path.join(dir,'blob-'+JSON.parse(texts.blob).key+'.bin'))],[0,255,1,128,10,13]);
   const bild=JSON.parse(texts.bild);run('bild',texts.bild);
   assert.equal(fs.readFileSync(path.join(dir,'bild-'+bild.key+'.jpg')).toString('base64'),'Yw==');
   // Never overwrite; reject a payload change even with a re-computed envelope digest.
   assert.throws(()=>run('bild',texts.bild),/Command failed/);
   const bad={...bild,daten:{...bild.daten,roh:'data:image/jpeg;base64,Yg=='}};
   const {pruefsumme,...inhalt}=bad;
   bad.pruefsumme={verfahren:'SHA-256 UTF-16LE',sha256:require('node:crypto').createHash('sha256').update(Buffer.from(JSON.stringify(inhalt),'utf16le')).digest('hex')};
   assert.throws(()=>run('manipuliert',JSON.stringify(bad)),/Command failed/);
   assert.equal(fs.existsSync(path.join(dir,'manipuliert-'+bild.key+'.jpg')),false);
   // Exact JS serialization of valid-format envelopes, based on the
   // actual File export, with unusual but admissible filename metadata.
   const originalFile=JSON.parse(texts.datei);
   const edgeText=(name,key=originalFile.key)=>{
    const {pruefsumme,...body}=originalFile;
    body.key=key;body.daten={...body.daten,dateiname:name};
    return JSON.stringify({...body,pruefsumme:{verfahren:'SHA-256 UTF-16LE',
     sha256:require('node:crypto').createHash('sha256').update(Buffer.from(JSON.stringify(body),'utf16le')).digest('hex')}});
   };
   const unicodeName='a\u0001\uD800\uDC00\uD800\u2028\uDC00.txt';
   const unicodeText=edgeText(unicodeName);
   const beforeUnicode=new Set(fs.readdirSync(dir));
   assert.match(run('unicode',unicodeText),/^Entnommen:/);
   const newUnicode=fs.readdirSync(dir).filter(n=>!beforeUnicode.has(n)&&n!=='unicode.json');
   assert.equal(newUnicode.length,1);
   assert.equal(newUnicode[0],'unicode-a_\u{10000}_\u2028_.txt');
   assert.equal(fs.readFileSync(path.join(dir,newUnicode[0]),'utf8'),'Beleg');
   assert.equal(fs.readFileSync(path.join(dir,'unicode.json'),'utf8'),unicodeText);
   const longKey='ANH-PAKET-'+'a'.repeat(64),longStem='shadow-nutzlast-'+longKey;
   const longText=edgeText('ä😀'.repeat(98)+'.txt',longKey);
   const beforeLong=new Set(fs.readdirSync(dir));
   assert.match(run(longStem,longText),/^Entnommen:/);
   const newLong=fs.readdirSync(dir).filter(n=>!beforeLong.has(n)&&n!==longStem+'.json');
   assert.equal(newLong.length,1);
   const component=newLong[0];
   assert.ok(component.startsWith(longKey+'-')&&component.endsWith('.txt')&&component.length<=240&&Buffer.byteLength(component,'utf8')<=240);
   assert.equal(fs.readFileSync(path.join(dir,component),'utf8'),'Beleg');
   assert.throws(()=>run(longStem,longText),/Command failed/);
   assert.equal(fs.readFileSync(path.join(dir,component),'utf8'),'Beleg');
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
  assert.deepEqual(flags,{structuredGuard:true,budgetAll:true,budget:true,verified:true,unknown:true,revoked:true,markers:true,changed:true,guard:true,unchanged:true,noCompletion:true,denied:true,empty:true,backup:true,backupDenied:true,backupRevoked:true,backupRebound:true,backupStale:true,deleteDenied:true,deleteConcurrent:true,lateBytes:true,lateManifest:true,deleteRollback:true,deleteUncertain:true,removedExactly:true});
  assert.deepEqual(errors,[]);
  console.log('V5a/b/c: inventory, backup, exact readback, transactional single-payload retirement and rollback');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
