/* S1b: isolated IDB staging adapter; never touches localStorage. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./profil-bild-migration'),require('./profil-bild-codec'));
 else root.PROFIL_BILD_IDB=factory(root.PROFIL_BILD_MIGRATION,root.PROFIL_BILD_CODEC);
})(typeof globalThis==='object'?globalThis:this,function(M,C){
 'use strict';
 const NAME='fieldterminal.bilder',STORES=['bilder','migrationen'],ALLE=[...STORES,'abschluesse'];
 function oeffnen(idb,name=NAME,{nurVorhanden=false,nurNeu=false}={}){
  return new Promise((ok,no)=>{
   const q=idb.open(name,2);
   let abgelehnt=false,angelegt=false;
   q.onupgradeneeded=e=>{
    const db=q.result,t=q.transaction;
    try{
     // Recovery must not create an empty store or upgrade an unknown one.
     if(nurVorhanden||(nurNeu&&e.oldVersion!==0))throw 0;
     if(e.oldVersion===0){
      angelegt=true;
      db.createObjectStore('bilder',{keyPath:'ref.id'});
      db.createObjectStore('migrationen',{keyPath:'id'});
     }else if(e.oldVersion!==1||db.objectStoreNames.length!==2||
       !STORES.every(s=>db.objectStoreNames.contains(s))||
       t.objectStore('bilder').keyPath!=='ref.id'||t.objectStore('migrationen').keyPath!=='id')throw 0;
     db.createObjectStore('abschluesse',{keyPath:'id'});
    }catch(e){t.abort();}
   };
   q.onblocked=()=>{abgelehnt=true;no(new Error('Bildspeicher belegt'));};
   q.onerror=()=>no(q.error);
   q.onsuccess=()=>{
    const db=q.result;
    if(abgelehnt){db.close();return;}
    if(nurNeu&&!angelegt){db.close();no(new Error('Bildspeicher bereits vorhanden'));return;}
    if(db.objectStoreNames.length!==3||!ALLE.every(s=>db.objectStoreNames.contains(s))){
     db.close();no(new Error('Bildspeicherschema ungültig'));return;
    }
    try{
     const t=db.transaction(ALLE,'readonly');
     if(t.objectStore('bilder').keyPath!=='ref.id'||t.objectStore('migrationen').keyPath!=='id'||t.objectStore('abschluesse').keyPath!=='id')throw 0;
    }catch(e){db.close();no(new Error('Bildspeicherschema ungültig'));return;}
    db.onversionchange=()=>db.close();ok(db);
   };
  });
 }
 // Fresh setup may use only an empty, already schema-verified database.
 function leerPruefen(db){
  return new Promise((ok,no)=>{
   const t=db.transaction(ALLE,'readonly'),qs=ALLE.map(n=>t.objectStore(n).count());
   t.onabort=()=>no(t.error||Error('Bildspeicherinventur abgebrochen'));
   t.oncomplete=()=>ok(qs.every(q=>q.result===0));
  });
 }
 // Verify in a separate read transaction AFTER the staging commit.
 function lesen(db,id,journal){
  return new Promise((ok,no)=>{
   const t=db.transaction(STORES,'readonly'),bilder=t.objectStore('bilder');
   let m,daten=[],problem=null;
   const stop=()=>{problem=new Error('Bildmigrationsbestand nicht lesbar');try{t.abort();}catch(e){}};
   t.onabort=()=>no(problem||t.error||new Error('Bildlesung abgebrochen'));
   t.oncomplete=()=>{
    const p=M.pruefen(m,journal,daten);
    if(!p.ok)no(new Error(p.grund));else ok({manifest:m,datensaetze:daten});
   };
   const q=t.objectStore('migrationen').get(id);
   q.onsuccess=()=>{
    try{
     m=q.result;
     if(!m||m.id!==id){stop();return;}
     const p=M.vorbereiten(m.vor,m.id);
     if(!p.ok||p.journal!==journal||p.manifest.nach!==m.nach){stop();return;}
     for(const d of p.datensaetze){
      const read=bilder.get(d.ref.id);
      read.onsuccess=()=>{daten.push(read.result);};
     }
    }catch(e){stop();}
   };
  });
 }
 async function staging(db,plan){
  const p=M.pruefen(plan?.manifest,plan?.journal,plan?.datensaetze);
  if(!p.ok)throw new Error(p.grund);
  await new Promise((ok,no)=>{
   // No await inside an active IDB transaction; the request chain runs
   // exclusively in IDB callbacks. add never overwrites existing records.
   const t=db.transaction(ALLE,'readwrite',{durability:'strict'}),bilder=t.objectStore('bilder');
   let problem=null;
   const stop=()=>{problem=new Error('Bilddatensatz kollidiert oder ist beschädigt');try{t.abort();}catch(e){}};
   t.onabort=()=>no(problem||t.error||new Error('Bildstaging abgebrochen'));
   t.oncomplete=()=>ok();
   // A previous completion without its manifest is also a collision.
   // Reserve the attempt across all stores before any primary write.
   const ende=t.objectStore('abschluesse').get(p.manifest.id);
   ende.onsuccess=()=>{if(ende.result!==undefined)stop();};
   t.objectStore('migrationen').add(p.manifest);
   for(const d of p.datensaetze){
    const q=bilder.get(d.ref.id);
    q.onsuccess=()=>{
     try{
      const alt=q.result;
      if(alt===undefined)bilder.add(d);
      else if(!C.datensatzOk(alt)||alt.roh!==d.roh||alt.ref.laenge!==d.ref.laenge)stop();
     }catch(e){stop();}
    };
   }
  });
  return lesen(db,p.manifest.id,p.journal);
 }
 // Completion is immutable and idempotent. Verify the referenced stage
 // first; the coordinator must hold the exclusive application lease.
 async function abschliessen(db,id,journal,status){
  if(!['alt','neu'].includes(status))throw new Error('Abschlussstatus ungültig');
  await lesen(db,id,journal);
  const record={v:1,id,journal,status};
  const gleich=x=>x&&Object.keys(x).length===4&&x.v===1&&x.id===id&&x.journal===journal&&x.status===status;
  await new Promise((ok,no)=>{
   const t=db.transaction('abschluesse','readwrite',{durability:'strict'}),s=t.objectStore('abschluesse');
   t.oncomplete=ok;t.onabort=()=>no(t.error||new Error('Abschluss widersprüchlich'));
   const q=s.get(id);
   q.onsuccess=()=>{try{if(q.result===undefined)s.add(record);else if(!gleich(q.result))t.abort();}catch(e){t.abort();}};
  });
  return new Promise((ok,no)=>{
   const t=db.transaction('abschluesse','readonly'),q=t.objectStore('abschluesse').get(id);
   t.onabort=()=>no(t.error||new Error('Abschluss nicht lesbar'));
   t.oncomplete=()=>gleich(q.result)?ok(q.result):no(new Error('Abschluss nicht bestätigt'));
  });
 }
 // Read one payload at a time in a single readonly transaction. Do not
 // accumulate payloads or hydrate the profile. A verified ref is not a
 // permission to render it; callers must separately enforce access.
 function referenzenPruefen(db,refs){
  return new Promise((ok,no)=>{
   if(!Array.isArray(refs)||!refs.every(C.refOk)||new Set(refs.map(r=>r.id)).size!==refs.length){no(new Error('Bildreferenzliste ungültig'));return;}
   const t=db.transaction('bilder','readonly'),s=t.objectStore('bilder');
   let i=0,problem=null;
   const stop=()=>{problem=new Error('Bildreferenz fehlt oder ist beschädigt');try{t.abort();}catch(e){}};
   t.onabort=()=>no(problem||t.error||new Error('Bildprüfung abgebrochen'));
   t.oncomplete=()=>i===refs.length?ok({ok:true,anzahl:i}):no(new Error('Bildprüfung unvollständig'));
   function weiter(){
    if(i===refs.length)return;
    const r=refs[i],q=s.get(r.id);
    q.onsuccess=()=>{
     try{
      const d=q.result;
      if(!C.datensatzOk(d)||d.ref.id!==r.id||d.ref.laenge!==r.laenge){stop();return;}
      i++;weiter();
     }catch(e){stop();}
    };
   }
   weiter();
  });
 }
 // Targeted readonly access; never scan all image records or create DBs.
 function bildLesen(db,ref){
  return new Promise((ok,no)=>{
   if(!C.refOk(ref)){no(new Error('Bildreferenz ungültig'));return;}
   const erwartet={...ref},t=db.transaction('bilder','readonly'),q=t.objectStore('bilder').get(erwartet.id);
   t.onabort=()=>no(t.error||new Error('Bildlesung abgebrochen'));
   t.oncomplete=()=>{
    try{
     const d=q.result;
     if(!C.datensatzOk(d)||d.ref.id!==erwartet.id||d.ref.laenge!==erwartet.laenge)throw new Error('Bilddatensatz fehlt oder ist beschädigt');
     ok(d);
    }catch(e){no(e);}
   };
  });
 }
 // A late DB open must not trigger a payload read after revocation.
 async function bildQuelle(idb,ref,aktuell){
  let db;
  try{
   if(typeof aktuell!=='function'||aktuell()!==true)throw new Error('Bildzugriff widerrufen');
   db=await oeffnen(idb,undefined,{nurVorhanden:true});
   if(aktuell()!==true)throw new Error('Bildzugriff widerrufen');
   const d=await bildLesen(db,ref);
   if(aktuell()!==true)throw new Error('Bildzugriff widerrufen');
   return d;
  }finally{if(db)db.close();}
 }
 // Immutable batch staging for ordinary v3 edits. No migration
 // manifest, no overwrite/delete, exact equality even on digest match.
 async function bilderStaging(db,datensaetze){
  if(!Array.isArray(datensaetze))throw Error('Bildauftrag ungültig');
  const daten=new Map();
  for(const d of datensaetze){
   if(!C.datensatzOk(d))throw Error('Bilddatensatz ungültig');
   const alt=daten.get(d.ref.id);
   if(alt&&alt.roh!==d.roh)throw Error('Bilddatensatz kollidiert');
   if(!alt)daten.set(d.ref.id,{ref:{...d.ref},roh:d.roh});
  }
  if(!daten.size)return [];
  await new Promise((ok,no)=>{
   const t=db.transaction('bilder','readwrite',{durability:'strict'}),s=t.objectStore('bilder');
   let problem=null;
   const stop=()=>{problem=Error('Bilddatensatz kollidiert oder ist beschädigt');try{t.abort();}catch(e){}};
   t.onabort=()=>no(problem||t.error||Error('Bildstaging abgebrochen'));
   t.oncomplete=ok;
   for(const d of daten.values()){
    const q=s.get(d.ref.id);
    q.onsuccess=()=>{
     try{
      if(q.result===undefined)s.add(d);
      else if(!C.datensatzOk(q.result)||q.result.roh!==d.roh||q.result.ref.laenge!==d.ref.laenge)stop();
     }catch(e){stop();}
    };
   }
  });
  // Independent readback after durable transaction; return only refs.
  const refs=[];
  for(const d of daten.values()){
   const x=await bildLesen(db,d.ref);
   if(x.roh!==d.roh)throw Error('Bildstaging nicht bestätigt');
   refs.push({...d.ref});
  }
  return refs;
 }
 return Object.freeze({oeffnen,leerPruefen,lesen,staging,abschliessen,referenzenPruefen,bildLesen,bildQuelle,bilderStaging});
});
