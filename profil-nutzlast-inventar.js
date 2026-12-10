/* V5a: isolated read-only payload inventory. No UI, export, delete,
   repair, schema creation or entitlement to delete a candidate. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./karte-geometrie-profil'),require('./profil-bild-codec'),require('./profil-bild-migration'),require('./profil-zustand-validierung'));
 else root.PROFIL_NUTZLAST_INVENTAR=factory(root.KARTE_GEOMETRIE_PROFIL,root.PROFIL_BILD_CODEC,root.PROFIL_BILD_MIGRATION,root.PROFIL_ZUSTAND_VALIDIERUNG);
})(typeof globalThis==='object'?globalThis:this,function(P,C,M,V){
 'use strict';
 const BASIS='fieldterminal.v1',PROFIL=BASIS+'.profil',EINGANG=PROFIL+'.ablage-eingang',
  MARKER=[BASIS+'.bildmigration',BASIS+'.geometrie-transaktion'];
 const schemas=Object.freeze({
  'fieldterminal.bilder':{version:2,stores:{bilder:'ref.id',migrationen:'id',abschluesse:'id'}},
  'fieldterminal.recherche':{version:1,stores:{dateien:null}}
 });
 const otherDB=new Set(['fieldterminal.dok','fieldterminal.kacheln','fieldterminal.vfs','fieldterminal.exporte']);
 const otherKeys=new Set([BASIS+'.auth',BASIS+'.auth-ausstehend',BASIS+'.erkennung',BASIS+'.dienste',BASIS+'.kartenwahl','fieldterminal.vfs.sysStand']);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),own=(x,k)=>Object.hasOwn(x,k);
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=grund=>({ok:false,grund});
 const imageKey=k=>typeof k==='string'&&/^B1-[a-f0-9]{64}$/.test(k);
 const fileKey=k=>typeof k==='string'&&/^(?:ANH-(?:V3|ID|E)-[a-f0-9]{32}|ANH-PAKET-[a-f0-9]{64})$/.test(k);
 const hashOk=h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h);
 const MAX=20*1024*1024;
 const validID=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
 const blobOk=x=>typeof Blob!=='undefined'&&x instanceof Blob&&Number.isSafeInteger(x.size)&&x.size>=0&&x.size<=MAX;
 const fileMeta=b=>({groesse:b.size,typ:b.type||'application/octet-stream',
  blobTyp:b.type,dateiname:typeof File!=='undefined'&&b instanceof File?b.name:null,
  lastModified:typeof File!=='undefined'&&b instanceof File?b.lastModified:null});
 function entries(rows){
  if(!Array.isArray(rows))throw Error('Inventurliste fehlt');
  const map=new Map();
  for(const x of rows){
   if(!obj(x)||!own(x,'key')||!own(x,'wert'))throw Error('Inventurzeile ungültig');
   if(typeof x.key==='string'){if(map.has(x.key))throw Error('Doppelte Inventurkennung');map.set(x.key,x.wert);}
  }
  return map;
 }
 function rawMap(rows){
  if(!Array.isArray(rows))throw Error('Rohinventar fehlt');
  const map=new Map();
  for(const x of rows){
   if(!Array.isArray(x)||x.length!==2||typeof x[0]!=='string'||typeof x[1]!=='string'||map.has(x[0]))throw Error('Rohinventar ungültig');
   map.set(x[0],x[1]);
  }
  return map;
 }
 function roots(){
  const m=new Map();
  return {add(k,why){if(typeof k!=='string')return;if(!m.has(k))m.set(k,new Set());m.get(k).add(why);},
   get:k=>[...(m.get(k)||[])].sort(),has:k=>m.has(k)};
 }
 // Additional conservative protection: even historical/unknown fields
 // containing canonical keys prevent their classification as candidates.
 // This can over-protect (e.g. references in text) but never authorizes delete.
 function scan(x,why,br,dr){
  const text=t=>{
   for(const m of t.matchAll(/B1-[a-f0-9]{64}|ANH-(?:V3|ID|E)-[a-f0-9]{32}|ANH-PAKET-[a-f0-9]{64}/g)){
    if(imageKey(m[0]))br.add(m[0],why);else dr.add(m[0],why);
   }
  };
  if(typeof x==='string'){text(x);return;}
  if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){text(k);scan(v,why,br,dr);}
 }
 async function digest(b){
  if(!globalThis.crypto?.subtle)throw Error('Dateiprüfsummen nicht verfügbar');
  const h=await globalThis.crypto.subtle.digest('SHA-256',await b.arrayBuffer());
  return Array.from(new Uint8Array(h),n=>n.toString(16).padStart(2,'0')).join('');
 }
 // Detached inputs are provided only by the reader or test fixtures.
 // validieren is the existing full primary-pair validator at the caller.
 // No payload or raw root text is returned.
 async function planen({vor,roh,bild,datei,dbs,freigabe,validieren}={}){
  const check=()=>{if(typeof freigabe!=='function'||freigabe()!==true)throw Error('Inventur widerrufen');};
  try{
   check();
   if(!vor||typeof vor.zustand!=='string'||typeof vor.profil!=='string'||typeof validieren!=='function'||
      !obj(bild)||!obj(datei)||!Array.isArray(dbs))return fail('Inventurauftrag unvollständig');
   const raw=rawMap(roh),bm=entries(bild.bilder),mm=entries(bild.migrationen),am=entries(bild.abschluesse),dm=entries(datei.dateien);
   if(raw.get(BASIS)!==vor.zustand||raw.get(PROFIL)!==vor.profil||MARKER.some(k=>raw.has(k)))return fail('Primärpaar oder Recoverygrenze nicht bestätigt');
   const st=JSON.parse(vor.zustand),pr=JSON.parse(vor.profil),p=C.referenzen(vor.profil);
   if(!p.ok||st?.version!==5||!Array.isArray(pr.gesperrt)||pr.gesperrt.length||validieren(st,pr)!==true)
    return fail('Vollständiger entsperrter Profilbestand nicht bestätigt');
   const br=roots(),dr=roots(),bs=new Set(),ds=new Set(),profile=[pr],aktive=new Map();
   const block=grund=>{bs.add(grund);ds.add(grund);};
   const addProfile=(q,why)=>{
    profile.push(q);scan(q,why,br,dr);
    if(own(q,'recherche')&&!V.rechercheGraphGueltig(q.recherche)){block('Historischer Recherchegraph unbestätigt');return;}
    const x=V.dateireferenzen([q]);
    if(!x){ds.add('Historische Dateireferenzen unbestätigt');return;}
    for(const f of x.referenzen)dr.add(f.key,why);
   };
   const active=V.dateireferenzen([pr]);
   if(!active)return fail('Aktive Dateireferenzen ungültig');
   for(const f of active.referenzen){dr.add(f.key,'Aktives Profil');aktive.set(f.key,f);}
   for(const ref of p.referenzen){
    br.add(ref.id,'Aktives Profil');
    const d=bm.get(ref.id);
    if(!C.datensatzOk(d)||!same(d.ref,ref))bs.add('Aktive Bildreferenz nicht bestätigt');
   }
   for(const [k,v] of raw){
    const why=k===BASIS||k===PROFIL?'Aktives Primärpaar':k===EINGANG?'Ablage-Rohbestand':'Erhaltener Rohbestand';
    scan(k,why,br,dr);scan(v,why,br,dr);
    let q;try{q=JSON.parse(v);scan(q,why,br,dr);}catch(e){q=undefined;}
    if(k===BASIS||k===PROFIL)continue;
    if(k===EINGANG){
     if(!Array.isArray(q)){ds.add('Ablage-Rohbestand nicht lesbar');continue;}
     const seen=new Set();
     for(const f of q){
      if(!obj(f)||typeof f.anhang!=='string'||!f.anhang.startsWith('ANH-')||seen.has(f.anhang)||!V.dateimetadatenGueltig(f)){
       ds.add('Ablage-Rohbestand nicht bestätigt');continue;
      }
      seen.add(f.anhang);dr.add(f.anhang,why);
      const alt=aktive.get(f.anhang);
      if(alt&&(alt.groesse!==f.groesse||alt.typ!==f.typ||alt.hash!==null&&f.hash!==null&&alt.hash!==f.hash))
       ds.add('Ablage und Profil widersprechen sich');
      else aktive.set(f.anhang,{...f,key:f.anhang,hash:f.hash??alt?.hash??null});
     }
     continue;
    }
    if(/^fieldterminal\.v1\.profil\.v1-sicherung(?:\.[1-9]\d?)?$/.test(k)){
     const old=C.auslagern(v),g=obj(q)&&q.v===1&&P.vorbereiten(q);
     // A damaged/partial historical record is not a trusted absence proof.
     if(!old.ok||!g?.ok||!same(g.profil,q)||q.idv!==2||
        !['eigene','eigeneKanten','ausgang','pins','zonen','gesperrt'].every(n=>Array.isArray(q[n])&&q[n].every(x=>n==='gesperrt'?typeof x==='string':obj(x)))||
        !['seq','bilder','galerie','daten','koord','dossierDaten'].every(n=>obj(q[n]))){block('Historische Profilsicherung unbestätigt');continue;}
     for(const d of old.datensaetze)br.add(d.ref.id,'Historische Profilsicherung');
     addProfile(q,'Historische Profilsicherung');continue;
    }
    if(/^fieldterminal\.v1\.v4-sicherung(?:\.[1-9]\d{0,15})?$/.test(k)){
     // Old state formats have no full v3 validator. Keep opaque states
     // protected rather than infer an empty reference set.
     if(!obj(q)||![2,3,4].includes(q.version)||!obj(q.dossiers)||!Array.isArray(q.log))block('Historischer Zustandsrohstand unbestätigt');
     continue;
    }
    if(k===BASIS+'.defekt'){block('Defekter Zustandsrohstand vorhanden');continue;}
    if(k.startsWith('fieldterminal.')&&!otherKeys.has(k))block('Unbekannter Anwendungsspeicherschlüssel');
   }
   for(const d of dbs){
    if(!obj(d)||typeof d.name!=='string'||!Number.isSafeInteger(d.version))return fail('Datenbankinventar ungültig');
    if(d.name.startsWith('fieldterminal.')&&!own(schemas,d.name)&&!otherDB.has(d.name))block('Unbekannte Anwendungsdatenbank');
   }
   const dbMap=new Map(dbs.map(d=>[d.name,d.version]));
   if(dbMap.size!==dbs.length||Object.entries(schemas).some(([name,schema])=>dbMap.has(name)&&dbMap.get(name)!==schema.version)||bild.vorhanden!==(dbMap.get('fieldterminal.bilder')===2)||
      datei.vorhanden!==(dbMap.get('fieldterminal.recherche')===1)||
      (!bild.vorhanden&&(bild.bilder.length||bild.migrationen.length||bild.abschluesse.length))||
      (!datei.vorhanden&&datei.dateien.length))return fail('Datenbankinventar widersprüchlich');
   if(bild.migrationen.length!==mm.size||bild.abschluesse.length!==am.size)block('Unbekannter Migrationsdatensatz');
   for(const [id,m] of mm){
    check();
    const why='Migrationssicherung';
    scan(m,why,br,dr);
    if(!validID(id)||!obj(m)||m.id!==id){block('Migrationsmanifest unbestätigt');continue;}
    const plan=M.vorbereiten(m.vor,id),a=am.get(id);
    if(!plan.ok||!same(plan.manifest,m)){block('Migrationsmanifest unbestätigt');continue;}
    const daten=plan.datensaetze.map(d=>bm.get(d.ref.id));
    if(!M.pruefen(m,plan.journal,daten).ok||!obj(a)||Object.keys(a).length!==4||a.v!==1||
       a.id!==id||a.journal!==plan.journal||!['alt','neu'].includes(a.status)){block('Migrationsbestand oder Abschluss unbestätigt');continue;}
    for(const d of plan.datensaetze)br.add(d.ref.id,why);
    scan(m.vor.zustand,why,br,dr);scan(JSON.parse(m.vor.zustand),why,br,dr);
    addProfile(JSON.parse(m.vor.profil),why);addProfile(JSON.parse(m.nach),why);
   }
   for(const id of am.keys())if(!mm.has(id))block('Migrationsabschluss ohne Manifest');
   if(!V.dateireferenzen(profile))ds.add('Dateireferenzen der Schutzwurzeln widersprüchlich');
   // Verify active/inbox bindings against actual file bytes. Historical
   // references remain protected even where their external bytes are absent.
   for(const [key,f] of aktive){
    check();const b=dm.get(key);
    if(!blobOk(b)||b.size!==f.groesse||fileMeta(b).typ!==f.typ){ds.add('Aktive Datei oder Eingangsdatei nicht bestätigt');continue;}
    if(f.hash!==null){const h=await digest(b);check();if(h!==f.hash)ds.add('Aktive Dateiprüfsumme abweichend');}
   }
   const bildZeilen=[],dateiZeilen=[];
   const status=(ref,kanon,blocker)=>ref.length?'referenziert':!kanon||blocker.size?'geschuetzt':'kandidat';
   for(const row of bild.bilder){
    check();const k=row.key,d=row.wert,ref=br.get(k),ok=imageKey(k)&&C.datensatzOk(d)&&d.ref.id===k;
    bildZeilen.push({key:typeof k==='string'?k:null,status:status(ref,ok,bs),wurzeln:ref,
     grund:!ok?'Unbekannter oder beschädigter Bilddatensatz':bs.size?'Schutzwurzel unbestätigt':null,
     bytesUtf16:ok?d.roh.length*2:null,sha256:ok?d.ref.hash:null});
   }
   for(const row of datei.dateien){
    check();const k=row.key,b=row.wert,ref=dr.get(k),ok=fileKey(k)&&blobOk(b),meta=ok?fileMeta(b):null;
    let h=null;
    if(ok&&!ref.length&&!ds.size){h=await digest(b);check();if(!hashOk(h))throw Error('Dateiprüfsumme ungültig');}
    dateiZeilen.push({key:typeof k==='string'?k:null,status:status(ref,ok,ds),wurzeln:ref,
     grund:!ok?'Alt-, unbekannter oder beschädigter Dateidatensatz':ds.size?'Schutzwurzel unbestätigt':null,
     ...(meta||{groesse:null}),sha256:h});
   }
   const sum=(rows,field)=>({anzahl:rows.length,kandidaten:rows.filter(x=>x.status==='kandidat').length,
    kandidatenBytes:rows.filter(x=>x.status==='kandidat').reduce((n,x)=>n+x[field],0)});
   check();
   return {ok:true,status:'inventar',loeschfreigabe:false,bilder:{vorhanden:bild.vorhanden,blocker:[...bs],eintraege:bildZeilen,...sum(bildZeilen,'bytesUtf16')},
    dateien:{vorhanden:datei.vorhanden,blocker:[...ds],eintraege:dateiZeilen,...sum(dateiZeilen,'groesse')}};
  }catch(e){return fail(e.message||'Nutzlastinventar nicht bestätigt');}
 }
 // No write API. Abort an attempted upgrade even if the DB disappeared
 // between databases() and open(). Validate schema before cursor reads.
 function openExisting(idb,name,schema){
  return new Promise((ok,no)=>{
   let q,abgelehnt=false;
   try{q=idb.open(name,schema.version);}catch(e){no(e);return;}
   q.onupgradeneeded=()=>{abgelehnt=true;q.transaction.abort();};
   q.onblocked=()=>{abgelehnt=true;no(Error('Nutzlastspeicher belegt'));};
   q.onerror=()=>no(q.error||Error('Nutzlastspeicher nicht lesbar'));
   q.onsuccess=()=>{
    const db=q.result;
    if(abgelehnt){db.close();no(Error('Nutzlastspeicher nicht bestätigt'));return;}
    const names=Object.keys(schema.stores);
    if(db.version!==schema.version||db.objectStoreNames.length!==names.length||!names.every(n=>db.objectStoreNames.contains(n))){
     db.close();no(Error('Nutzlastschema unbekannt'));return;
    }
    ok(db);
   };
  });
 }
 function readStores(db,schema,check){
  return new Promise((ok,no)=>{
   const names=Object.keys(schema.stores),rows=Object.fromEntries(names.map(n=>[n,[]]));
   let t,problem;
   try{check();t=db.transaction(names,'readonly');}
   catch(e){no(e);return;}
   const stop=e=>{problem=e;try{t.abort();}catch(x){no(e);}};
   t.onabort=()=>no(problem||t.error||Error('Nutzlastlesung abgebrochen'));
   t.oncomplete=()=>{try{check();ok(rows);}catch(e){no(e);}};
   for(const n of names){
    const store=t.objectStore(n);
    if(store.keyPath!==schema.stores[n]||store.autoIncrement||store.indexNames.length){stop(Error('Nutzlaststore unbekannt'));return;}
    const q=store.openCursor();
    q.onsuccess=()=>{try{check();const c=q.result;if(!c)return;
     // Bound a single inventory request; no partial candidate list.
     if(rows[n].length>=16384)throw Error('Inventurgrenze überschritten');
     rows[n].push({key:c.primaryKey,wert:c.value});c.continue();
    }catch(e){stop(e);}};
   }
  });
 }
 function rawSnapshot(s){
  const rows=[];
  for(let i=0;i<s.length;i++){const k=s.key(i),v=s.getItem(k);if(typeof k!=='string'||typeof v!=='string')throw Error('Rohinventar verändert');rows.push([k,v]);}
  rawMap(rows);return rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
 }
 async function dbSnapshot(idb){
  if(typeof idb?.databases!=='function')throw Error('Datenbankinventar nicht verfügbar');
  return (await idb.databases()).map(x=>({name:x.name,version:x.version})).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
 }
 async function inventar(s,idb,opt={}){
  const vor=Object.freeze({zustand:opt.vor?.zustand,profil:opt.vor?.profil});
  const check=()=>{
   if(typeof vor.zustand!=='string'||typeof vor.profil!=='string'||typeof opt.freigabe!=='function'||opt.freigabe()!==true||
      s.getItem(BASIS)!==vor.zustand||s.getItem(PROFIL)!==vor.profil||MARKER.some(k=>s.getItem(k)!==null))throw Error('Inventurkontext widerrufen');
  };
  let db,versionChange=false;
  try{
   check();const roh=rawSnapshot(s),dbs=await dbSnapshot(idb);check();
   const snapshots={};
   for(const [name,schema] of Object.entries(schemas)){
    const rows=Object.fromEntries(Object.keys(schema.stores).map(n=>[n,[]]));
    const hit=dbs.find(d=>d.name===name);
    if(!hit){snapshots[name]={vorhanden:false,...rows};continue;}
    if(hit.version!==schema.version)throw Error('Nutzlastdatenbankversion unbekannt');
    db=await openExisting(idb,name,schema);
    const opened=db;db.onversionchange=()=>{versionChange=true;opened.close();};
    try{check();snapshots[name]={vorhanden:true,...await readStores(db,schema,check)};}
    finally{db.close();db=null;}
   }
   const stable=()=>{check();if(versionChange||!same(roh,rawSnapshot(s)))throw Error('Inventurwurzel verändert');};
   stable();
   const result=await planen({vor,roh,bild:snapshots['fieldterminal.bilder'],datei:snapshots['fieldterminal.recherche'],dbs,
    freigabe:()=>{check();return !versionChange;},validieren:opt.validieren});
   stable();const after=await dbSnapshot(idb);stable();
   if(!same(dbs,after))return fail('Datenbankinventar verändert');
   return result;
  }catch(e){return fail(e.message||'Nutzlastinventar nicht bestätigt');}
  finally{if(db)db.close();}
 }
 return Object.freeze({planen,inventar});
});
