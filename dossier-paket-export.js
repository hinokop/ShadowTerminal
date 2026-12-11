/* UX2c: selected dossier, read-only verified export. No download/UI.
   Trusted caller owns session/lease and explicit confirmation/output.
   No implicit fetch, file creation, database creation or metadata repair. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./dossier-paket-projektion'),require('./dossier-paket-struktur'),require('./dossier-paket-bytes'),require('./dossier-paket-zip'),require('./profil-bild-idb'),require('./profil-bild-codec'),require('./profil-bild-koordinator'),require('./vendor/zipjs/zip-core.min.js'),root);
 else root.DOSSIER_PAKET_EXPORT=factory(root.DOSSIER_PAKET_PROJEKTION,root.DOSSIER_PAKET_STRUKTUR,root.DOSSIER_PAKET_BYTES,root.DOSSIER_PAKET_ZIP,root.PROFIL_BILD_IDB,root.PROFIL_BILD_CODEC,root.PROFIL_BILD_KOORDINATOR,root.zip,root);
})(typeof globalThis==='object'?globalThis:this,function(X,P,B,Z,I,C,K,zip,root){
 'use strict';
 const k=K.schluessel,busy=new WeakSet(),copy=x=>JSON.parse(JSON.stringify(x));
 const need=(x,msg)=>{if(!x)throw Error(msg);};
 const fail=grund=>({ok:false,grund});
 const encode=s=>new root.TextEncoder().encode(s);
 const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 async function hash(bytes){
  const h=new Uint8Array(await root.crypto.subtle.digest('SHA-256',bytes));
  return Array.from(h,x=>x.toString(16).padStart(2,'0')).join('');
 }
 function bildBytes(roh){
  need(typeof roh==='string'&&roh.startsWith('data:image/jpeg;base64,')&&roh.length<450000,'Bildrohtext ungültig');
  const b64=roh.slice(23),s=root.atob(b64);
  need(root.btoa(s)===b64,'Bildkodierung nicht kanonisch');
  return Uint8Array.from(s,c=>c.charCodeAt(0));
 }
 function dateiDb(idb,gate){
  return new Promise((ok,no)=>{
   const q=idb.open('fieldterminal.recherche',1);let block=false;
   q.onupgradeneeded=()=>q.transaction.abort();
   q.onblocked=()=>{block=true;no(Error('Belegspeicher belegt'));};
   q.onerror=()=>no(Error('Belegspeicher nicht bestätigt'));
   q.onsuccess=()=>{
    const db=q.result;
    try{
     need(!block&&gate()&&db.objectStoreNames.length===1&&db.objectStoreNames.contains('dateien'),'Belegspeicher nicht bestätigt');
     const store=db.transaction('dateien','readonly').objectStore('dateien');
     need(store.keyPath===null&&!store.autoIncrement,'Belegspeicherschema ungültig');
     db.onversionchange=()=>db.close();ok(db);
    }catch(e){db.close();no(e);}
   };
  });
 }
 function dateiLesen(db,key){
  return new Promise((ok,no)=>{
   const t=db.transaction('dateien','readonly'),q=t.objectStore('dateien').get(key);
   t.oncomplete=()=>ok(q.result);t.onabort=t.onerror=()=>no(Error('Belegdatei nicht lesbar'));
  });
 }
 async function zipErzeugen(dateien,gate){
  // Stored ZIP32 avoids compressing already-compressed JPEG/opaque files.
  // Bound exact overhead before allocation; no ZIP64, workers or temp files.
  const budget=22+dateien.reduce((n,d)=>n+d.bytes.length+30+46+2*d.pfad.length,0);
  need(budget<=Z.MAX_ARCHIVE&&typeof zip?.ZipWriter==='function','ZIP-Ausgabebudget oder Writer nicht verfügbar');
  const writer=new zip.ZipWriter(new zip.Uint8ArrayWriter(),{level:0,zip64:false,useWebWorkers:false,extendedTimestamp:false,dataDescriptor:false,bufferedWrite:true});
  for(const d of dateien){
   need(gate(),'Export widerrufen');
   await writer.add(d.pfad,new zip.Uint8ArrayReader(d.bytes),{level:0,zip64:false,useWebWorkers:false,extendedTimestamp:false,dataDescriptor:false,bufferedWrite:true,msDosCompatible:true});
  }
  const bytes=await writer.close();
  need(gate()&&bytes instanceof Uint8Array&&bytes.length<=Z.MAX_ARCHIVE,'ZIP-Ausgabe nicht bestätigt');
  return bytes;
 }
 async function ausfuehren(s,idb,{vor,id,scenario,gemeinsam=[],freigabe,validieren,kanonisch,bestaetigen,ausgeben,standardbild}={}){
  if(!s||typeof s!=='object'||busy.has(s))return fail('Dossierexport bereits aktiv oder Speicher fehlt');
  busy.add(s);let bildDb,belegDb;
  try{
   need(typeof vor?.zustand==='string'&&typeof vor?.profil==='string'&&[freigabe,validieren,kanonisch,bestaetigen,ausgeben].every(f=>typeof f==='function')&&
    (standardbild===undefined||typeof standardbild==='function'),'Dossierexportauftrag ungültig');
   const alt=Object.freeze({zustand:vor.zustand,profil:vor.profil}),sc=copy(scenario),wahl=copy(gemeinsam);
   const auth=s.getItem(k.zustand+'.auth'),outbox=s.getItem(k.zustand+'.auth-ausstehend');
   const gate=()=>freigabe()===true&&s.getItem(k.k5)===null&&s.getItem(k.marker)===null&&s.getItem(k.zustand)===alt.zustand&&s.getItem(k.profil)===alt.profil&&
    s.getItem(k.zustand+'.auth')===auth&&s.getItem(k.zustand+'.auth-ausstehend')===outbox;
   const st=JSON.parse(alt.zustand),pr=JSON.parse(alt.profil);
   need(gate()&&pr.v===3&&validieren(st,pr)===true,'Exportstand nicht bestätigt');
   const plan=X.planen(alt,id,sc,{gemeinsam:wahl});
   need(plan.ok,plan.grund);
   need(gate()&&kanonisch(st,pr,id,copy(plan.paket))===true,'Exportformat nicht bestätigt');
   const paket=plan.paket,laender=Object.keys(sc.laender),dateien=[],hashes=new Map(),cache=new Map();
   need(plan.leseplan.length<=61,'Zu viele Paketdateien einschließlich Manifest');
   let total=0;
   for(const d of plan.leseplan){
    need(gate(),'Export widerrufen');
    let bytes;
    if(d.art==='bild-idb'){
     if(!bildDb)bildDb=await I.oeffnen(idb,undefined,{nurVorhanden:true});
     need(gate(),'Export widerrufen');
     const key=d.ref.id;
     if(!cache.has(key)){
      const row=await I.bildLesen(bildDb,d.ref);need(gate()&&C.datensatzOk(row),'Bildbestand nicht bestätigt');
      cache.set(key,bildBytes(row.roh));
     }
     bytes=cache.get(key);
    }else if(d.art==='lokales-standardbild'){
     // No automatic URL resolution or canvas re-encoding. An explicit,
     // trusted local byte reader must prove the selected packaged asset.
     need(typeof standardbild==='function','Lokales Standardbild benötigt bestätigten Bytezugriff');
     const b=await standardbild(d.pfadQuelle,gate);
     need(gate()&&b instanceof Uint8Array&&b.length<=P.MAX_IMAGE,'Standardbild nicht bestätigt');
     bytes=new Uint8Array(b);
    }else if(d.art==='beleg-idb'){
     if(!belegDb)belegDb=await dateiDb(idb,gate);
     need(gate(),'Export widerrufen');
     const f=d.bindung,b=await dateiLesen(belegDb,f.anhang);
     need(gate()&&b instanceof root.Blob&&b.size===f.groesse&&(b.type||'application/octet-stream')===f.typ&&b.size<=P.dateiLimit(d.pfad),'Belegdatei nicht bestätigt');
     bytes=new Uint8Array(await b.arrayBuffer());need(gate()&&bytes.length===f.groesse,'Belegdatei nicht bestätigt');
     const digest=await hash(bytes);need(gate()&&(f.hash===null||f.hash===digest),'Belegprüfsumme abweichend');
     hashes.set(d.pfad,digest);
    }else throw Error('Exportquelle nicht unterstützt');
    total+=bytes.length;need(gate()&&bytes.length>0&&bytes.length<=P.dateiLimit(d.pfad)&&total<=P.MAX_TOTAL,'Exportbudget überschritten');
    dateien.push({pfad:d.pfad,bytes});
   }
   // Hashless legacy files become explicitly hashed in this portable
   // copy only; the original profile remains byte-for-byte unchanged.
   for(const f of paket.belege)for(const q of f.quellen)for(const v of q.fassungen)if(v.datei){
    need(hashes.has(v.datei.pfad),'Belegdatei nicht bestätigt');v.datei.hash=hashes.get(v.datei.pfad);
   }
   const raw=encode(JSON.stringify(paket,null,2));
   need(raw.length<=P.MAX_JSON&&total+raw.length<=P.MAX_TOTAL,'Exportbudget überschritten');
   dateien.unshift({pfad:'dossier.json',bytes:raw});
   const modus=dateien.length===1?'json':'zip';
   const checked=await B.pruefen(dateien,{modus,laender});
   need(gate()&&checked.ok,checked.grund||'Exportbytes nicht bestätigt');
   let bytes=raw,verified=checked;
   if(modus==='zip'){
    const manifest=encode(JSON.stringify({format:'shadow-terminal-dossiermanifest',v:1,dateien:checked.dateien},null,2));
    need(manifest.length<=P.dateiLimit('manifest.json')&&total+raw.length+manifest.length<=P.MAX_TOTAL,'Manifestbudget überschritten');
    bytes=await zipErzeugen([...dateien,{pfad:'manifest.json',bytes:manifest}],gate);
    verified=await Z.pruefen(bytes,laender);
    need(gate()&&verified.ok&&verified.manifestGeprueft&&verified.identitaet===checked.identitaet&&
     JSON.stringify(verified.dateien)===JSON.stringify(checked.dateien),'ZIP-Wiederleseprüfung fehlgeschlagen');
    // Byte-by-byte comparisons for opaque payloads in addition to digest.
    need(verified.belegdateien.every(b=>eq(b.bytes,dateien.find(d=>d.pfad===b.pfad).bytes))&&
     verified.bilder.every(b=>eq(bildBytes(b.roh),dateien.find(d=>d.pfad===b.pfad).bytes)),'ZIP-Nutzlast abweichend');
   }
   const umfang={art:'dossier-export',modus,paket:copy(paket),vorschau:copy(verified.vorschau),dateien:copy(verified.dateien),
    manifestGeprueft:verified.manifestGeprueft,identitaet:verified.identitaet,groesse:bytes.length,...(plan.teilumfang?{teilumfang:copy(plan.teilumfang)}:{})};
   // Review copies of selected original files only, not a local IDB key
   // or a mutable reference to the output archive. Never auto-open.
   const review=dateien.filter(d=>d.pfad!=='dossier.json').map(d=>({pfad:d.pfad,blob:new root.Blob([d.bytes],{type:d.pfad.startsWith('bilder/')?'image/jpeg':'application/octet-stream'})}));
   need(gate()&&await bestaetigen(copy(umfang),review)===true&&gate(),'Export nicht bestätigt');
   const blob=new root.Blob([bytes],{type:modus==='zip'?'application/zip':'application/json'});
   need(gate()&&ausgeben(blob,copy(umfang))===true,'Exportausgabe nicht bestätigt');
   return {ok:true,status:'ausgegeben',umfang:{art:'dossier-export',modus,vorschau:umfang.vorschau,groesse:blob.size,identitaet:umfang.identitaet}};
  }catch(e){return fail(e.message||'Dossierexport nicht bestätigt');}
  finally{if(bildDb)bildDb.close();if(belegDb)belegDb.close();busy.delete(s);}
 }
 return Object.freeze({ausfuehren});
});
