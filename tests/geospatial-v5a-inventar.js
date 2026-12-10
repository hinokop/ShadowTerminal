'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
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
   const identity='ANH-ID-'+'6'.repeat(32),retiredIdentity='ANH-ID-'+'7'.repeat(32);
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
   let verified,unknown,revoked,markers,changed,guard,unchanged;
   try{
    const x=await N.inventar(localStorage,indexedDB,opt);
    if(!x.ok)throw Error(x.grund);
    const bi=k=>x.bilder.eintraege.find(y=>y.key===k),fi=k=>x.dateien.eintraege.find(y=>y.key===k);
    verified=x.loeschfreigabe===false&&x.bilder.kandidaten===1&&bi(orphan.ref.id).status==='kandidat'&&bi(orphan.ref.id).bytesUtf16===orphan.roh.length*2&&
     [live.ref.id,history.ref.id,m.datensaetze[0].ref.id].every(k=>bi(k).status==='referenziert')&&
     x.dateien.kandidaten===2&&fi(retiredIdentity).status==='kandidat'&&fi(candidate).status==='kandidat'&&fi(candidate).sha256===h&&fi(candidate).dateiname==='a.txt'&&fi(candidate).lastModified===123&&
     [active,historic,entry,missing,identity].every(k=>fi(k).status==='referenziert')&&fi('identitaet:haupt:H-01').status==='geschuetzt'&&fi('ANH-legacy').status==='geschuetzt';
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
   // Deliberate fixture corruption, after the read-only instrumentation.
   const broken=await I.oeffnen(indexedDB);
   await new Promise((ok,no)=>{const t=broken.transaction('abschluesse','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('abschluesse').delete(m.manifest.id);});broken.close();
   const uncertain=await N.inventar(localStorage,indexedDB,opt);
   const noCompletion=uncertain.ok&&uncertain.bilder.kandidaten===0&&uncertain.dateien.kandidaten===0;
   gate=false;const denied=await N.inventar(localStorage,indexedDB,opt);
   return {verified,unknown,revoked,markers,changed,guard,unchanged,noCompletion,denied:!denied.ok,empty:empty.ok};
  });
  assert.deepEqual(result,{verified:true,unknown:true,revoked:true,markers:true,changed:true,guard:true,unchanged:true,noCompletion:true,denied:true,empty:true});
  assert.deepEqual(errors,[]);
  console.log('V5a: read-only inventory, primary and historical roots, immutable manifests, file bytes, unknown keys, revocation and no writes');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
