/* V5a/b/c: isolated inventory, external backup and explicitly authorized
   single-payload retirement. No UI, automatic cleanup or schema creation. */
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
 const otherDB=new Set(['fieldterminal.dok','fieldterminal.kacheln','fieldterminal.vfs','fieldterminal.exporte','fieldterminal.meldungen','fieldterminal.texte']);
 const otherKeys=new Set([BASIS+'.auth',BASIS+'.auth-ausstehend',BASIS+'.erkennung',BASIS+'.dienste',BASIS+'.kartenwahl','fieldterminal.vfs.sysStand','fieldterminal.meldungen.freigabe','fieldterminal.meldungen.rev']);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),own=(x,k)=>Object.hasOwn(x,k);
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=grund=>({ok:false,grund});
 const imageKey=k=>typeof k==='string'&&/^B1-[a-f0-9]{64}$/.test(k);
 const fileKey=k=>typeof k==='string'&&/^(?:ANH-(?:V3|ID|E)-[a-f0-9]{32}|ANH-PAKET-[a-f0-9]{64})$/.test(k);
 const hashOk=h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h);
 const MAX=20*1024*1024;
 // Cumulative logical budget over every value read into memory (UTF-16
 // bytes of strings and keys; Blob handles count as 0 because their bytes
 // stay outside the heap until read one at a time). Exceeding it refuses
 // the whole inventory: never a partial candidate list. Measured removal
 // peaks were about 2-3x the logical image bytes (Claude review on #147).
 const BUDGET=512*1024*1024;
 const budgetFuer=opt=>{const x=opt?.inventurBudget;return {rest:Number.isSafeInteger(x)&&x>0&&x<BUDGET?x:BUDGET};};
 // Only the JSON record shape and individual Blob/File handles are
 // understood. Do not silently budget arbitrary structured-clone types
 // (ArrayBuffer, Map, Set, typed arrays, cycles, etc.) as empty objects.
 // Bound traversal before accumulating a large temporary worklist.
 function umfang(v,budget,blobErlaubt=false){
  const charge=n=>{
   budget.rest-=n;
   if(budget.rest<0)throw Error('Inventurgrenze überschritten: Bestand zu groß für eine vollständige Prüfung');
  };
  if(blobErlaubt&&typeof Blob!=='undefined'&&v instanceof Blob){
   // Bytes are external to the retained string snapshot; metadata is not.
   charge(v.type.length*2);
   if(typeof File!=='undefined'&&v instanceof File)charge(v.name.length*2);
   return;
  }
  const seen=new Set(),stack=[v];let knoten=1;
  const unbekannt=()=>{throw Error('Inventur verweigert: unbekannte Speicherwertform');};
  while(stack.length){
   const x=stack.pop();
   if(typeof x==='string'){charge(x.length*2);continue;}
   if(x===null||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x))continue;
   if(!x||typeof x!=='object'||seen.has(x))unbekannt();
   const proto=Object.getPrototypeOf(x),array=Array.isArray(x);
   if(array?proto!==Array.prototype:proto!==Object.prototype&&proto!==null)unbekannt();
   if(array&&x.length>100000)throw Error('Inventurgrenze überschritten: Wertstruktur zu groß für eine vollständige Prüfung');
   seen.add(x);
   let felder=0;
   for(const k in x)if(own(x,k)){
    if(array&&(!/^(?:0|[1-9]\d*)$/.test(k)||Number(k)>=x.length))unbekannt();
    if(++knoten>100000)throw Error('Inventurgrenze überschritten: Wertstruktur zu groß für eine vollständige Prüfung');
    felder++;charge(k.length*2);stack.push(x[k]);
   }
   if(array&&felder!==x.length)unbekannt();
  }
 }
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
 async function digestBytes(bytes){
  if(!globalThis.crypto?.subtle)throw Error('Dateiprüfsummen nicht verfügbar');
  const h=await globalThis.crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(h),n=>n.toString(16).padStart(2,'0')).join('');
 }
 async function digest(b){return digestBytes(await b.arrayBuffer());}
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
 // Abort an attempted upgrade even if the DB disappeared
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
 function readStores(db,schema,check,budget){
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
     umfang(c.primaryKey,budget);
     umfang(c.value,budget,n==='dateien');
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
 // A single immutable selection; neither a supplied inventory result nor
 // an external checksum is a trust source. Use the same detached snapshot
 // for classification and serialization, then verify the context again.
 const FORMAT='shadow-terminal-nutzlastsicherung',MAX_TEXT=29*1024*1024;
 function auswahlKopie(x){
  if(!obj(x)||Object.keys(x).length!==2||!own(x,'art')||!own(x,'key')||
     !(x.art==='bilder'?imageKey(x.key):x.art==='dateien'&&fileKey(x.key)))return null;
  return Object.freeze({art:x.art,key:x.key});
 }
 function base64(bytes){
  const chunks=[];
  for(let i=0;i<bytes.length;i+=0x4000)chunks.push(String.fromCharCode(...bytes.subarray(i,i+0x4000)));
  return btoa(chunks.join(''));
 }
 async function paket(a,result,snapshots,check){
  check();
  if(!result.ok)return result;
  const row=result[a.art].eintraege.find(x=>x.key===a.key&&x.status==='kandidat');
  if(!row||result[a.art].blocker.length)return fail('Nutzlast nicht als Kandidat bestätigt');
  const rows=a.art==='bilder'?snapshots['fieldterminal.bilder'].bilder:snapshots['fieldterminal.recherche'].dateien;
  const d=rows.find(x=>x.key===a.key)?.wert;
  let daten;
  if(a.art==='bilder'){
   if(!C.datensatzOk(d)||d.ref.id!==a.key||d.ref.hash!==row.sha256||d.roh.length*2!==row.bytesUtf16)return fail('Bildsicherung nicht bestätigt');
   daten={ref:{v:d.ref.v,typ:d.ref.typ,id:d.ref.id,laenge:d.ref.laenge,hash:d.ref.hash},roh:d.roh};
  }else{
   if(!blobOk(d))return fail('Dateisicherung nicht bestätigt');
   const m=fileMeta(d),isFile=typeof File!=='undefined'&&d instanceof File;
   if(!same(m,{groesse:row.groesse,typ:row.typ,blobTyp:row.blobTyp,dateiname:row.dateiname,lastModified:row.lastModified})||
      m.blobTyp.length>1024||isFile&&(typeof m.dateiname!=='string'||m.dateiname.length>1024||!Number.isSafeInteger(m.lastModified)))return fail('Dateimetadaten nicht sicher darstellbar');
   const bytes=new Uint8Array(await d.arrayBuffer());check();
   if(bytes.length!==m.groesse||await digestBytes(bytes)!==row.sha256)return fail('Dateibytes stimmen nicht mit Inventur überein');
   check();
   daten={objekt:isFile?'File':'Blob',groesse:m.groesse,blobTyp:m.blobTyp,dateiname:m.dateiname,lastModified:m.lastModified,sha256:row.sha256,base64:base64(bytes)};
  }
  // Digest covers format/version/selection as well as payload and metadata.
  // It is a corruption check, not an authenticity or deletion credential.
  const inhalt={format:FORMAT,v:1,art:a.art,key:a.key,daten},roh=JSON.stringify(inhalt);
  const text=JSON.stringify({...inhalt,pruefsumme:{verfahren:'SHA-256 UTF-16LE',sha256:P.rohHash(roh)}});
  const bytesUtf8=new TextEncoder().encode(text).byteLength;
  if(bytesUtf8>MAX_TEXT)return fail('Externe Nutzlastsicherung überschreitet Formatgrenze');
  check();
  return {ok:true,status:'sicherung-vorbereitet',text,umfang:{art:a.art,key:a.key,
   nutzlastBytes:a.art==='bilder'?row.bytesUtf16:row.groesse,bytesUtf8,sha256:row.sha256,vollsicherung:false},loeschfreigabe:false};
 }
 // A mutation is internal to the operation, never a reusable proof token.
 // The caller must own the exclusive cooperative lease throughout.
 const laufend=new WeakSet();
 const uncertain=()=>({ok:false,status:'ausgang-unbestaetigt',sperren:true,grund:'Entfernung nicht bestätigt; Bestand nach Neustart prüfen, nicht wiederholen'});
 function bytesEqual(a,b){return a.length===b.length&&a.every((x,i)=>x===b[i]);}
 function storeOK(t,name,schema){
  const store=t.objectStore(name);
  if(store.keyPath!==schema.stores[name]||store.autoIncrement||store.indexNames.length)throw Error('Nutzlaststore unbekannt');
  return store;
 }
 // Hold the write transaction active using bounded key-only requests
 // while Blob.arrayBuffer() resolves. The actual delete is queued only
 // in an IDB callback, never after an unrelated await.
 function entfernenTx(db,idb,schema,name,a,snapshot,expected,check,stand){
  return new Promise((ok,no)=>{
   let t,problem;
   try{check();t=db.transaction(Object.keys(schema.stores),'readwrite',{durability:'strict'});}
   catch(e){no(e);return;}
   const stop=e=>{problem=e;try{t.abort();}catch(x){/* oncomplete or onabort establishes outcome */}};
   const step=fn=>{try{check();fn();}catch(e){stop(e);}};
   t.onabort=()=>{stand.versucht=false;stand.abgebrochen=true;no(problem||t.error||Error('Entfernung abgebrochen'));};
   t.oncomplete=()=>{stand.commit=stand.versucht;try{check();if(!stand.commit)throw Error('Keine Entfernung ausgeführt');ok();}catch(e){no(e);}};
   try{
    const stores=Object.fromEntries(Object.keys(schema.stores).map(n=>[n,storeOK(t,n,schema)])),target=stores[a.art];
    const equalKey=(x,y)=>idb.cmp(x,y)===0;
    const del=()=>{
     check();stand.versucht=true;
     const q=target.delete(a.key);
     q.onsuccess=()=>step(()=>{
      const r=target.getKey(a.key);
      r.onsuccess=()=>step(()=>{if(r.result!==undefined)throw Error('Entfernung innerhalb der Transaktion nicht bestätigt');});
     });
    };
    // Verify the exact store key inventory in the write transaction.
    // In the image DB also compare every record, including manifests,
    // completions and the entire retained image payload set.
    const names=Object.keys(stores);
    let at=0;
    function nextStore(){
     if(at===names.length){
      if(a.art==='bilder'){del();return;}
      const q=target.get(a.key);
      q.onsuccess=()=>step(()=>{
       const blob=q.result;
       if(!blobOk(blob)||!same(fileMeta(blob),expected.meta))throw Error('Dateimetadaten verändert');
       let done=false,bytes=null,err=null,calls=0;
       const deadline=Date.now()+15000;
       Promise.resolve().then(()=>blob.arrayBuffer()).then(b=>{bytes=new Uint8Array(b);done=true;},e=>{err=e;done=true;});
       function wait(){
        if(err)throw err;
        if(done){
         if(!bytesEqual(bytes,expected.bytes))throw Error('Dateibytes verändert');
         del();return;
        }
        if(++calls>8192||Date.now()>deadline)throw Error('Transaktionale Dateiprüfung nicht abgeschlossen');
        const q=target.getKey(a.key);
        q.onsuccess=()=>step(()=>{if(q.result!==a.key)throw Error('Dateischlüssel verändert');wait();});
       }
       wait();
      });
      return;
     }
     const n=names[at++],rows=snapshot[n],store=stores[n];
     if(!Array.isArray(rows))throw Error('Inventurbestand fehlt');
     const q=store.openCursor();let i=0;
     q.onsuccess=()=>step(()=>{
      const c=q.result;
      if(!c){if(i!==rows.length)throw Error('Nutzlastbestand verändert');nextStore();return;}
      const row=rows[i++];
      if(!row||!equalKey(c.primaryKey,row.key))throw Error('Nutzlastschlüsselbestand verändert');
      if(a.art==='bilder'&&!same(c.value,row.wert))throw Error('Bild- oder Migrationsbestand verändert');
      c.continue();
     });
    }
    nextStore();
   }catch(e){stop(e);}
  });
 }
 function abwesenheit(db,schema,art,key,check){
  return new Promise((ok,no)=>{
   let t,absent=false;
   try{
    check();t=db.transaction([art],'readonly');
    t.onabort=()=>no(t.error||Error('Entfernungslesung abgebrochen'));
    t.oncomplete=()=>{try{check();if(!absent)throw Error('Nutzlast weiterhin vorhanden');ok();}catch(e){no(e);}};
    const q=storeOK(t,art,schema).getKey(key);
    q.onsuccess=()=>{absent=q.result===undefined;};
   }catch(e){try{t?.abort();}catch(x){}no(e);}
  });
 }
 async function entfernen(s,idb,a,out,snapshots,stable,auftrag,stand){
  if(!out.ok||out.text!==auftrag.text||out.umfang.bytesUtf8!==auftrag.bytesUtf8)return fail('Externe Sicherungsdatei oder Kandidat nicht bestätigt');
  stable();
  const name=a.art==='bilder'?'fieldterminal.bilder':'fieldterminal.recherche',schema=schemas[name],snapshot=snapshots[name];
  if(!snapshot.vorhanden)return fail('Nutzlastspeicher fehlt');
  const row=snapshot[a.art].find(x=>x.key===a.key);
  if(!row)return fail('Nutzlast fehlt');
  let expected=null,db;
  try{
   if(a.art==='dateien'){
    const b=row.wert;
    if(!blobOk(b))return fail('Nutzlastdatei nicht bestätigt');
    expected={meta:fileMeta(b),bytes:new Uint8Array(await b.arrayBuffer())};
    stable();
    // Bind exact bytes to the already freshly generated external proof,
    // not merely to its digest or the selected key.
    const e=JSON.parse(out.text).daten;
    if(expected.bytes.length!==expected.meta.groesse||base64(expected.bytes)!==e.base64)return fail('Sicherungsbytes verändert');
   }
   stable();db=await openExisting(idb,name,schema);
   let versionChange=false;db.onversionchange=()=>{versionChange=true;db.close();};
   const check=()=>{stable();if(versionChange)throw Error('Nutzlastspeicher verändert');};
   check();
   await entfernenTx(db,idb,schema,name,a,snapshot,expected,check,stand);check();
   await abwesenheit(db,schema,a.art,a.key,check);check();
   return {ok:true,status:'lokale-nutzlast-entfernt',umfang:out.umfang,loeschfreigabe:false};
  }finally{if(db)db.close();}
 }
 async function lesenUndPlanen(s,idb,opt={},auswahl=null,auftrag=null,stand=null){
  const vor=Object.freeze({zustand:opt.vor?.zustand,profil:opt.vor?.profil});
  const check=()=>{
   if(typeof vor.zustand!=='string'||typeof vor.profil!=='string'||typeof opt.freigabe!=='function'||opt.freigabe()!==true||
      s.getItem(BASIS)!==vor.zustand||s.getItem(PROFIL)!==vor.profil||MARKER.some(k=>s.getItem(k)!==null))throw Error('Inventurkontext widerrufen');
  };
  let db,versionChange=false;
  try{
   check();const roh=rawSnapshot(s),dbs=await dbSnapshot(idb);check();
   const snapshots={},budget=budgetFuer(opt);
   for(const [name,schema] of Object.entries(schemas)){
    const rows=Object.fromEntries(Object.keys(schema.stores).map(n=>[n,[]]));
    const hit=dbs.find(d=>d.name===name);
    if(!hit){snapshots[name]={vorhanden:false,...rows};continue;}
    if(hit.version!==schema.version)throw Error('Nutzlastdatenbankversion unbekannt');
    db=await openExisting(idb,name,schema);
    const opened=db;db.onversionchange=()=>{versionChange=true;opened.close();};
    try{check();snapshots[name]={vorhanden:true,...await readStores(db,schema,check,budget)};}
    finally{db.close();db=null;}
   }
   const stable=()=>{check();if(versionChange||!same(roh,rawSnapshot(s)))throw Error('Inventurwurzel verändert');};
   stable();
   const result=await planen({vor,roh,bild:snapshots['fieldterminal.bilder'],datei:snapshots['fieldterminal.recherche'],dbs,
    freigabe:()=>{check();return !versionChange;},validieren:opt.validieren});
   stable();
   const out=auswahl?await paket(auswahl,result,snapshots,stable):result;
   stable();const after=await dbSnapshot(idb);stable();
   if(!same(dbs,after))return fail('Datenbankinventar verändert');
   if(auftrag){
    const removed=await entfernen(s,idb,auswahl,out,snapshots,stable,auftrag,stand);
    if(!removed.ok)return removed;
    stable();const finalDBs=await dbSnapshot(idb);stable();
    if(!same(dbs,finalDBs))return uncertain();
    return removed;
   }
   return out;
  }catch(e){return stand&&(stand.versucht||stand.commit)?uncertain():fail(e.message||'Nutzlastinventar nicht bestätigt');}
  finally{if(db)db.close();}
 }
 async function inventar(s,idb,opt={}){return lesenUndPlanen(s,idb,opt);}
 async function exportieren(s,idb,auswahl,opt={}){
  const a=auswahlKopie(auswahl);
  if(!a)return fail('Einzelne Nutzlast auswählen');
  return lesenUndPlanen(s,idb,opt,a);
 }
 async function wiederlesen(s,idb,auswahl,datei,opt={}){
  const a=auswahlKopie(auswahl);
  // Capture the original operation context before reading the selected
  // File. No success on a newly supplied or changed primary pair.
  const vor=Object.freeze({zustand:opt.vor?.zustand,profil:opt.vor?.profil}),gate=opt.freigabe,validator=opt.validieren;
  const check=()=>{
   if(!a||typeof vor.zustand!=='string'||typeof vor.profil!=='string'||typeof gate!=='function'||gate()!==true||
      s.getItem(BASIS)!==vor.zustand||s.getItem(PROFIL)!==vor.profil||MARKER.some(k=>s.getItem(k)!==null))throw Error('Wiederlesekontext widerrufen');
  };
  try{
   check();
   if(typeof File==='undefined'||!(datei instanceof File)||datei.size<=0||datei.size>MAX_TEXT)return fail('Externe Sicherungsdatei fehlt oder überschreitet Formatgrenze');
   const bytes=new Uint8Array(await datei.arrayBuffer());check();
   if(bytes.length!==datei.size)return fail('Externe Datei nicht vollständig gelesen');
   // Strict UTF-8 including BOM as a literal character; never normalize
   // whitespace, key ordering, escapes or line endings.
   const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
   const aktuell=await lesenUndPlanen(s,idb,{vor,freigabe:()=>{check();return true;},validieren:validator,inventurBudget:opt.inventurBudget},a);
   check();
   if(!aktuell.ok||aktuell.text!==text||aktuell.umfang.bytesUtf8!==bytes.length)return fail('Externe Sicherungsdatei stimmt nicht exakt mit dem aktuellen Kandidaten überein');
   return {ok:true,status:'extern-wiederlesen-bestaetigt',umfang:aktuell.umfang,loeschfreigabe:false};
  }catch(e){return fail('Externe Nutzlastsicherung nicht bestätigt');}
 }
 // One explicitly selected payload and a freshly read external File.
 // No authorization from prior export/readback. No retry or compensation.
 async function platzFreigeben(s,idb,auswahl,datei,opt={}){
  const a=auswahlKopie(auswahl);
  if(!a||!s||typeof s!=='object'||laufend.has(s))return fail('Einzelfreigabe fehlt oder Vorgang bereits aktiv');
  laufend.add(s);
  const stand={versucht:false,commit:false,abgebrochen:false};
  try{
   const vor=Object.freeze({zustand:opt.vor?.zustand,profil:opt.vor?.profil}),gate=opt.freigabe,validator=opt.validieren,confirm=opt.einzelfreigabe;
   const check=()=>{
    if(typeof vor.zustand!=='string'||typeof vor.profil!=='string'||typeof gate!=='function'||gate()!==true||
       typeof confirm!=='function'||confirm(a)!==true||s.getItem(BASIS)!==vor.zustand||s.getItem(PROFIL)!==vor.profil||
       MARKER.some(k=>s.getItem(k)!==null))throw Error('Einzelfreigabe fehlt oder widerrufen');
   };
   check();
   if(typeof File==='undefined'||!(datei instanceof File)||datei.size<=0||datei.size>MAX_TEXT)return fail('Externe Sicherungsdatei fehlt oder überschreitet Formatgrenze');
   const bytes=new Uint8Array(await datei.arrayBuffer());check();
   if(bytes.length!==datei.size)return fail('Externe Datei nicht vollständig gelesen');
   const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
   const r=await lesenUndPlanen(s,idb,{vor,freigabe:()=>{check();return true;},validieren:validator,inventurBudget:opt.inventurBudget},a,
    Object.freeze({text,bytesUtf8:bytes.length}),stand);
   if(r.ok)check();
   return r;
  }catch(e){return stand.versucht||stand.commit?uncertain():fail('Nutzlastfreigabe verweigert; keine bestätigte Entfernung');}
  finally{laufend.delete(s);}
 }
 return Object.freeze({planen,inventar,exportieren,wiederlesen,platzFreigeben});
});
