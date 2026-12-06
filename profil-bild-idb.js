/* S1b: isolated IDB staging adapter; never touches localStorage. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./profil-bild-migration'),require('./profil-bild-codec'));
 else root.PROFIL_BILD_IDB=factory(root.PROFIL_BILD_MIGRATION,root.PROFIL_BILD_CODEC);
})(typeof globalThis==='object'?globalThis:this,function(M,C){
 'use strict';
 const NAME='fieldterminal.bilder',STORES=['bilder','migrationen'];
 function oeffnen(idb,name=NAME){
  return new Promise((ok,no)=>{
   const q=idb.open(name,1);
   let abgelehnt=false;
   q.onupgradeneeded=()=>{
    q.result.createObjectStore('bilder',{keyPath:'ref.id'});
    q.result.createObjectStore('migrationen',{keyPath:'id'});
   };
   q.onblocked=()=>{abgelehnt=true;no(new Error('Bildspeicher belegt'));};
   q.onerror=()=>no(q.error);
   q.onsuccess=()=>{
    const db=q.result;
    if(abgelehnt){db.close();return;}
    if(db.objectStoreNames.length!==2||!STORES.every(s=>db.objectStoreNames.contains(s))){
     db.close();no(new Error('Bildspeicherschema ungültig'));return;
    }
    try{
     const t=db.transaction(STORES,'readonly');
     if(t.objectStore('bilder').keyPath!=='ref.id'||t.objectStore('migrationen').keyPath!=='id')throw 0;
    }catch(e){db.close();no(new Error('Bildspeicherschema ungültig'));return;}
    db.onversionchange=()=>db.close();ok(db);
   };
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
   const t=db.transaction(STORES,'readwrite',{durability:'strict'}),bilder=t.objectStore('bilder');
   let problem=null;
   const stop=()=>{problem=new Error('Bilddatensatz kollidiert oder ist beschädigt');try{t.abort();}catch(e){}};
   t.onabort=()=>no(problem||t.error||new Error('Bildstaging abgebrochen'));
   t.oncomplete=()=>ok();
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
 return Object.freeze({oeffnen,lesen,staging});
});
