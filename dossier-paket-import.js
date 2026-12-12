/* UX2a: dossier-specific transactional adapter; no live publication/UI.
   Caller owns the existing exclusive lease, authenticated session,
   revision, production semantic/DOM validators and explicit confirmation.
   Accept actual file bytes only. All persistence after confirmation. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./dossier-paket-struktur'),require('./dossier-paket-bytes'),require('./dossier-paket-zip'),require('./dossier-paket-reserve'),require('./profil-zustand-validierung'),require('./profil-bild-start'),require('./profil-bild-schreiben'),require('./profil-bild-koordinator'),root);
 else root.DOSSIER_PAKET_IMPORT=factory(root.DOSSIER_PAKET_STRUKTUR,root.DOSSIER_PAKET_BYTES,root.DOSSIER_PAKET_ZIP,root.DOSSIER_PAKET_RESERVE,root.PROFIL_ZUSTAND_VALIDIERUNG,root.PROFIL_BILD_START,root.PROFIL_BILD_SCHREIBEN,root.PROFIL_BILD_KOORDINATOR,root);
})(typeof globalThis==='object'?globalThis:this,function(P,B,Z,R,V,S,W,K,root){
 'use strict';
 const k=K.schluessel,busy=new WeakSet(),DB='fieldterminal.recherche',STORE='dateien';
 const need=(x,msg)=>{if(!x)throw Error(msg);};
 const copy=x=>JSON.parse(JSON.stringify(x));
 const fail=grund=>({ok:false,grund});
 const hex=n=>Array.from(root.crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
 const same=(a,b)=>a?.zustand===b?.zustand&&a?.profil===b?.profil;
 const bytesEqual=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
 const current=s=>({zustand:s.getItem(k.zustand),profil:s.getItem(k.profil)});
 function oeffnen(idb,erstellen,gate){
  return new Promise((ok,no)=>{
   const q=idb.open(DB,1);let block=false;
   q.onupgradeneeded=e=>{
    try{need(erstellen&&!block&&e.oldVersion===0&&gate(),'Dateispeicher nicht freigegeben');q.result.createObjectStore(STORE);}
    catch(e){q.transaction.abort();}
   };
   q.onblocked=()=>{block=true;no(Error('Dateispeicher belegt'));};
   q.onerror=()=>no(Error('Dateispeicher nicht bestätigt'));
   q.onsuccess=()=>{
    const db=q.result;
    try{
     need(!block&&gate()&&db.objectStoreNames.length===1&&db.objectStoreNames.contains(STORE),'Dateispeicher nicht bestätigt');
     const store=db.transaction(STORE,'readonly').objectStore(STORE);
     need(store.keyPath===null&&!store.autoIncrement,'Dateispeicherschema ungültig');
     db.onversionchange=()=>db.close();ok(db);
    }catch(e){db.close();no(e);}
   };
  });
 }
 function lesen(db,fn){
  return new Promise((ok,no)=>{
   const t=db.transaction(STORE,'readonly'),q=fn(t.objectStore(STORE));
   t.oncomplete=()=>ok(q.result);t.onabort=t.onerror=()=>no(Error('Dateilesung nicht bestätigt'));
  });
 }
 async function inventar(idb,gate){
  need(gate()&&typeof idb.databases==='function','Dateiinventar nicht verfügbar');
  const list=await idb.databases();need(gate(),'Dateiauftrag widerrufen');
  const hit=list.filter(x=>x.name===DB);
  need(hit.length<=1&&(!hit.length||hit[0].version===1),'Dateispeicher unbekannt');
  if(!hit.length)return {vorhanden:false,keys:[]};
  const db=await oeffnen(idb,false,gate);
  try{
   const keys=await lesen(db,s=>s.getAllKeys());
   need(gate()&&Array.isArray(keys)&&keys.every(x=>typeof x==='string'),'Dateiinventar ungültig');
   return {vorhanden:true,keys:keys.slice().sort()};
  }finally{db.close();}
 }
 async function staging(idb,stand,dateien,gate){
  if(!dateien.length)return;
  // No DB create before user confirmation. Recheck all actual orphan and
  // active keys; add cannot overwrite even if another key appears later.
  const now=await inventar(idb,gate);
  need(JSON.stringify(now)===JSON.stringify(stand)&&gate(),'Dateiinventar geändert');
  const db=await oeffnen(idb,!stand.vorhanden,gate);
  try{
   need(gate(),'Dateiauftrag widerrufen');
   const keys=await lesen(db,s=>s.getAllKeys());
   need(gate()&&JSON.stringify(keys.slice().sort())===JSON.stringify(stand.keys),'Dateiinventar geändert');
   await new Promise((ok,no)=>{
    const t=db.transaction(STORE,'readwrite',{durability:'strict'}),s=t.objectStore(STORE);
    t.oncomplete=()=>ok();t.onabort=t.onerror=()=>no(Error('Dateistaging nicht bestätigt'));
    try{
     for(const d of dateien){need(gate(),'Dateiauftrag widerrufen');s.add(d.blob,d.bindung.anhang);}
    }catch(e){try{t.abort();}catch(e){}no(e);}
   });
   for(const d of dateien){
    need(gate(),'Dateiauftrag widerrufen');
    const blob=await lesen(db,s=>s.get(d.bindung.anhang));
    need(gate()&&blob instanceof root.Blob&&blob.size===d.bindung.groesse&&(blob.type||'application/octet-stream')===d.bindung.typ,'Dateireadback nicht bestätigt');
    const actual=new Uint8Array(await blob.arrayBuffer());
    need(gate()&&bytesEqual(actual,d.bytes),'Dateireadback nicht bestätigt');
   }
  }finally{db.close();}
 }
 async function ausfuehren(s,idb,{vor,datei,modus,scenario,option,freigabe,validieren,kanonisch,bestaetigen,protokoll}={}){
  if(!s||typeof s!=='object'||busy.has(s))return fail('Dossierimport bereits aktiv oder Speicher fehlt');
  busy.add(s);let writer,committed=false;
  try{
   need(vor&&typeof vor.zustand==='string'&&typeof vor.profil==='string'&&datei instanceof root.Blob&&
    ['json','zip'].includes(modus)&&datei.size>0&&datei.size<=(modus==='json'?P.MAX_JSON:Z.MAX_ARCHIVE)&&
    option&&option.ziele instanceof Map&&[freigabe,validieren,kanonisch,bestaetigen].every(f=>typeof f==='function')&&(protokoll===undefined||typeof protokoll==='function'),'Dossierimportauftrag ungültig');
   const alt=Object.freeze({zustand:vor.zustand,profil:vor.profil}),sc=copy(scenario),
    opt={zeit:option.zeit,register:option.register,akteur:copy(option.akteur),ziele:new Map(option.ziele),uid:()=>hex(6)};
   const auth=s.getItem(k.zustand+'.auth'),outbox=s.getItem(k.zustand+'.auth-ausstehend');
   // The lease callback must remain true after commit. The precommit gate
   // additionally owns the exact raw pair and both side-store snapshots.
   const frei=()=>freigabe()===true&&s.getItem(k.zustand+'.auth')===auth&&s.getItem(k.zustand+'.auth-ausstehend')===outbox;
   const exakt=()=>frei()&&s.getItem(k.k5)===null&&s.getItem(k.marker)===null&&same(current(s),alt);
   need(exakt()&&validieren(JSON.parse(alt.zustand),JSON.parse(alt.profil))===true,'Dossierimportstand nicht bestätigt');
   const bytes=new Uint8Array(await datei.arrayBuffer());need(exakt()&&bytes.length===datei.size,'Dossierimport widerrufen');
   const laender=Object.keys(sc.laender),geprueft=modus==='zip'?await Z.pruefen(bytes,laender):await B.pruefen([{pfad:'dossier.json',bytes}],{modus:'json',laender});
   need(exakt()&&geprueft.ok,geprueft.grund||'Dossierimport widerrufen');
   const history=V.dossierImportHistorie(JSON.parse(alt.profil),sc);need(history,'Importhistorie ungültig');
   if(V.dossierImportAktiv(JSON.parse(alt.profil),geprueft.identitaet))return {ok:true,status:'bereits-importiert'};
   // Existing active image and file references must be readable before
   // the preview, and again after confirmation before any staging.
   const basis=await S.v3Laden(s,idb,{scenario:sc,freigabe:exakt});
   need(basis.ok&&same(basis.paar,alt)&&exakt(),'Ausgangsbestand nicht bestätigt');
   const paket=geprueft.paket;
   const refs=new Map();
   for(const f of paket.belege??[])for(const q of f.quellen)for(const v of q.fassungen)if(v.datei){
    const d=v.datei,old=refs.get(d.pfad);
    need(!old||old.typ===d.typ&&old.dateiname===d.dateiname,'Gemeinsame Dateimetadaten widersprüchlich');refs.set(d.pfad,d);
   }
   const bestand=geprueft.belegdateien.length?await inventar(idb,exakt):{vorhanden:false,keys:[]};
   need(exakt(),'Dossierimport widerrufen');
   const reserviert=new Set(bestand.keys),dateien=[];
   for(const b of geprueft.belegdateien){
    const ref=refs.get(b.pfad);need(ref,'Dateibindung fehlt');
    const blob=new root.Blob([b.bytes],{type:ref.typ});
    need(blob.size===b.groesse&&(blob.type||'application/octet-stream')===ref.typ,'Dateityp nicht verlustfrei darstellbar');
    let anhang=null;for(let i=0;i<32;i++){const x='ANH-V3-'+hex(16);if(!reserviert.has(x)){anhang=x;reserviert.add(x);break;}}
    need(anhang,'Dateikennung nicht verfügbar');
    dateien.push({blob,bytes:b.bytes,bindung:{pfad:b.pfad,anhang,groesse:b.groesse,typ:ref.typ,hash:b.sha256}});
   }
   // The ZIP adapter marks its own successful boundary; only this
   // internally verified return value is normalized for the planner.
   const plan=R.kandidatPlanen(alt,{...geprueft,status:'bytes-geprueft'},sc,{...opt,dateien:dateien.map(d=>d.bindung),altDateien:new Set(bestand.keys)});
   need(plan.ok&&plan.status==='kandidat-entwurf',plan.grund||'Dossierkandidat nicht bestätigt');
   let ziel=Object.freeze({zustand:plan.nach.zustand,profil:plan.nach.profil});
   if(protokoll){
    const st=JSON.parse(ziel.zustand),pr=JSON.parse(ziel.profil),vorLog=st.seq.log;
    protokoll(st,pr,plan.dossier);
    const check=JSON.parse(ziel.zustand),seq=st.seq.log,log=st.log;
    check.seq.log=seq;check.log=log;
    need(Number.isSafeInteger(seq)&&seq===vorLog+1&&Array.isArray(log)&&log.at(-1)?.id===seq&&
     JSON.stringify(check)===JSON.stringify(st)&&JSON.stringify(pr)===ziel.profil,'Importprotokoll ungültig');
    ziel=Object.freeze({zustand:JSON.stringify(st),profil:ziel.profil});
   }
   const zielOk=()=>validieren(JSON.parse(ziel.zustand),JSON.parse(ziel.profil))===true&&
    kanonisch(JSON.parse(ziel.zustand),JSON.parse(ziel.profil),plan.dossier,alt)===true;
   need(exakt()&&zielOk(),'Dossierkandidat oder DOM-Format nicht bestätigt');
   const umfang={art:'dossier-import',dossier:plan.dossier,vorschau:copy(plan.vorschau),paket:copy(paket),
    dateien:copy(geprueft.dateien),manifestGeprueft:geprueft.manifestGeprueft,ziele:[...opt.ziele],...(geprueft.hinweise?{hinweise:copy(geprueft.hinweise)}:{})};
   // Immutable review copies of the verified payload, not arbitrary
   // source URLs and not references to mutable staging buffers.
   const review=geprueft.bilder.map(b=>({pfad:b.pfad,blob:new root.Blob([Uint8Array.from(root.atob(b.roh.slice(23)),c=>c.charCodeAt(0))],{type:'image/jpeg'})}))
    .concat(geprueft.belegdateien.map(b=>({pfad:b.pfad,blob:new root.Blob([b.bytes],{type:'application/octet-stream'})})));
   // Original source inventory stays untouched for manifest and identity.
   // Preview JPEGs can differ in size from PNG/WebP source bytes; bind
   // their actual sizes separately to the exact internal image payload.
   umfang.bildvorschau=geprueft.bilder.map((b,i)=>({pfad:b.pfad,groesse:review[i].blob.size,...(b.quellformat?{quellformat:b.quellformat}:{})}));
   need(await bestaetigen(copy(umfang),review)===true&&exakt()&&zielOk(),'Dossierimport nicht bestätigt');
   const erneut=await S.v3Laden(s,idb,{scenario:sc,freigabe:exakt});
   need(erneut.ok&&same(erneut.paar,alt)&&exakt(),'Ausgangsbestand geändert');
   writer=await W.erstellen(s,idb,{vor:alt,freigabe:frei,validieren});
   if(!writer.ok)return writer;
   need(exakt(),'Dossierimport widerrufen');
   await staging(idb,bestand,dateien,exakt);
   need(exakt()&&zielOk(),'Dossierimport widerrufen');
   const result=await writer.schreiben({vor:alt,nach:ziel,datensaetze:plan.bilddatensaetze,freigabe:frei});
   if(!result.ok)return result;
   committed=true;
   // Same confirmed pair and actual IDB readback after the common writer.
   // No independent compensation and no blind retry on uncertainty.
   const fertig=await S.v3Laden(s,idb,{scenario:sc,freigabe:frei});
   need(fertig.ok&&same(fertig.paar,ziel)&&same(current(s),ziel)&&frei(),'Dossierimport gespeichert; Readback nicht bestätigt');
   return {...result,umfang:{art:'dossier-import',dossier:plan.dossier,vorschau:copy(plan.vorschau)}};
  }catch(e){
   return committed?{ok:false,sperren:true,gespeichert:true,grund:'Dossierimport gespeichert; Readback nicht bestätigt'}:fail(e.message||'Dossierimport nicht vorbereitet');
  }finally{if(writer?.ok)writer.widerrufen();busy.delete(s);}
 }
 return Object.freeze({ausfuehren});
});
