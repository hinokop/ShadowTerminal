/* S3: allowlisted inventory, exact portable backup proof and explicitly
   confirmed single-backup retirement. No primary mutation, restore or
   physical image cleanup. Caller owns the authenticated exclusive lease. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./karte-geometrie-profil'),require('./profil-bild-migration'),require('./profil-bild-idb'),require('./profil-bild-koordinator'));
 else root.PROFIL_SICHERUNGEN=factory(root.KARTE_GEOMETRIE_PROFIL,root.PROFIL_BILD_MIGRATION,root.PROFIL_BILD_IDB,root.PROFIL_BILD_KOORDINATOR);
})(typeof globalThis==='object'?globalThis:this,function(P,M,I,K){
 'use strict';
 const k=K.schluessel,format='shadow-terminal-sicherung',idOk=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
 const fail=grund=>({ok:false,grund}),obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 function art(key){
  if(typeof key!=='string')return null;
  if(/^fieldterminal\.v1\.profil\.v1-sicherung(?:\.[1-9]\d?)?$/.test(key))return 'profil-v1';
  if(/^fieldterminal\.v1\.v4-sicherung(?:\.[1-9]\d{0,15})?$/.test(key))return 'zustand-alt';
  if(key===k.zustand+'.defekt')return 'zustand-defekt';
  return null;
 }
 function kontext(s,opt){
  const vor=Object.freeze({zustand:opt?.vor?.zustand,profil:opt?.vor?.profil});
  const gate=()=>typeof vor.zustand==='string'&&typeof vor.profil==='string'&&
   typeof opt.freigabe==='function'&&opt.freigabe()===true&&
   s.getItem(k.zustand)===vor.zustand&&s.getItem(k.profil)===vor.profil&&
   s.getItem(k.marker)===null&&s.getItem(k.k5)===null;
  const check=()=>{if(!gate())throw Error('Sicherungszugriff widerrufen oder Ausgangsstand verändert');};
  check();return check;
 }
 const fp=raw=>({zeichen:raw.length,sha256:P.rohHash(raw)});
 function version(raw,typ){
  try{const x=JSON.parse(raw),v=x[typ==='profil-v1'?'v':'version'];return obj(x)&&Number.isSafeInteger(v)?v:null;}catch(e){return null;}
 }
 function metaRoh(key,roh){
  const typ=art(key),v=version(roh,typ);
  let status='Rohtext; ursprüngliche Prüfsumme fehlt';
  if(typ==='zustand-defekt')status='Defekter Rohstand; geschützt';
  else if(typ==='profil-v1'){
   try{if(v!==1||!P.vorbereiten(JSON.parse(roh)).ok)status='Unbekannt oder beschädigt; geschützt'; else if(!altstruktur(JSON.parse(roh)))status='Struktur nicht vollständig bestätigt; geschützt';}catch(e){status='Unbekannt oder beschädigt; geschützt';}
  }else if(![2,3,4].includes(v))status='Unbekannt oder beschädigt; geschützt';
  return {art:typ,id:key,version:v,zeichen:roh.length,bytesUtf16:roh.length*2,status};
 }
 function read(db,store,key,all=false){
  return new Promise((ok,no)=>{
   const t=db.transaction(store,'readonly'),s=t.objectStore(store),q=all?s.getAllKeys():s.get(key);
   t.oncomplete=()=>ok(q.result);t.onabort=()=>no(t.error||Error('Sicherungslesung abgebrochen'));t.onerror=()=>{};
  });
 }
 async function dbVorhanden(idb,check){
  check();
  if(!idb||typeof idb.databases!=='function')throw Error('Bildspeicherinventar nicht verfügbar');
  const dbs=await idb.databases();check();
  if(!dbs.some(d=>d.name==='fieldterminal.bilder'))return null;
  const db=await I.oeffnen(idb,undefined,{nurVorhanden:true});
  try{check();return db;}catch(e){db.close();throw e;}
 }
 async function migration(db,id,check){
  check();
  const m=await read(db,'migrationen',id);check();
  if(!m||m.id!==id)throw Error('Migrationsmanifest fehlt');
  const p=M.vorbereiten(m.vor,id);
  if(!p.ok||JSON.stringify(m)!==JSON.stringify(p.manifest))throw Error('Migrationsmanifest ungültig');
  const a=await read(db,'abschluesse',id);check();
  if(a!==undefined&&(!obj(a)||Object.keys(a).length!==4||a.v!==1||a.id!==id||
    a.journal!==p.journal||!['alt','neu'].includes(a.status)))throw Error('Migrationsabschluss ungültig');
  const x=await I.lesen(db,id,p.journal);check();
  const daten=x.datensaetze.slice().sort((a,b)=>a.ref.id.localeCompare(b.ref.id));
  const result={manifest:x.manifest,abschluss:a??null,journal:p.journal,datensaetze:daten};
  if(JSON.stringify(m)!==JSON.stringify(await read(db,'migrationen',id)))throw Error('Migrationssicherung verändert');
  check();
  if(JSON.stringify(a)!==JSON.stringify(await read(db,'abschluesse',id)))throw Error('Migrationsabschluss verändert');
  check();return result;
 }
 function inhaltErlaubt(opt,typ,daten){try{return typeof opt.inhaltFreigabe==='function'&&opt.inhaltFreigabe(typ,daten)===true;}catch(e){return false;}}
 // A roundtrip proves image/geometry encoding, not the contents of
 // every historical record. Keep unrecognized or unusable structures
 // protected from retirement, while allowing exact raw preservation.
 function altstruktur(p){
  const id=x=>obj(x)&&typeof x.id==='string'&&x.id.length>0;
  const text=x=>typeof x==='string'&&x.length>0;
  const record=d=>obj(d)&&['notizen','sichtungen'].every(k=>d[k]===undefined||Array.isArray(d[k])&&d[k].every(id));
  return obj(p)&&[1,2].includes(p.v)&&p.idv===2&&Array.isArray(p.gesperrt)&&!p.gesperrt.length&&
    ['eigene','eigeneKanten','ausgang','pins','zonen'].every(f=>Array.isArray(p[f])&&p[f].every(id)&&new Set(p[f].map(x=>x.id)).size===p[f].length)&&
    p.eigene.every(e=>text(e.name)&&['Person','Organisation','Ort'].includes(e.typ))&&
    p.eigeneKanten.every(e=>text(e.von)&&text(e.nach)&&text(e.bewertung))&&
    ['seq','bilder','galerie','daten','koord','dossierDaten'].every(f=>obj(p[f]))&&
    Object.values(p.seq).every(n=>Number.isSafeInteger(n)&&n>=0)&&
    Object.values(p.daten).every(record)&&Object.values(p.dossierDaten).every(record);
 }
 // Retire only recognizable complete legacy profiles or confirmed
 // migration attempts. An exportable opaque raw text is not deletable.
 function entfernbar(typ,daten){
  try{
   if(typ==='bildmigration')return !!daten.abschluss&&['alt','neu'].includes(daten.abschluss.status)&&
      altstruktur(JSON.parse(daten.manifest.vor.profil))&&M.pruefen(daten.manifest,daten.journal,daten.datensaetze).ok;
   if(typ!=='profil-v1')return false;
   const p=JSON.parse(daten.roh);
   return p.v===1&&altstruktur(p)&&M.vorbereiten({zustand:'{"version":5}',profil:daten.roh},'0'.repeat(32)).ok;
  }catch(e){return false;}
 }
 function pack(typ,id,daten){
  const roh=JSON.stringify(daten);
  return JSON.stringify({format,v:1,art:typ,id,daten,pruefsumme:{verfahren:'SHA-256 UTF-16LE',...fp(roh)}});
 }
 async function inventar(s,idb,opt){
  let db;
  try{
   const check=kontext(s,opt),keys=[];
   for(let i=0;i<s.length;i++){const key=s.key(i);if(art(key))keys.push(key);}
   const eintraege=[];
   for(const key of [...new Set(keys)].sort()){
    check();const roh=s.getItem(key);if(typeof roh!=='string')throw Error('Sicherung verändert');
    const exportierbar=inhaltErlaubt(opt,art(key),{roh});
    eintraege.push({...metaRoh(key,roh),exportierbar,entfernbar:exportierbar&&entfernbar(art(key),{roh})});
   }
   let bildspeicher='nicht vorhanden',unbekannte=0;
   try{db=await dbVorhanden(idb,check);}catch(e){check();bildspeicher='nicht bestätigt';}
   if(db){
    bildspeicher='vorhanden';
    const ids=await read(db,'migrationen',null,true);check();
    const ends=await read(db,'abschluesse',null,true);check();
    unbekannte=ids.filter(id=>!idOk(id)).length+ends.filter(id=>!ids.includes(id)).length;
    for(const id of ids.filter(idOk).sort()){
     try{
      const data=await migration(db,id,check),zeichen=JSON.stringify(data).length;
      const exportierbar=inhaltErlaubt(opt,'bildmigration',data);
      eintraege.push({art:'bildmigration',id,version:version(data.manifest.vor.profil,'profil-v1'),zeichen,bytesUtf16:zeichen*2,
       status:data.abschluss?'Manifest und Payloads bestätigt ('+data.abschluss.status+')':'Staging bestätigt; Abschluss fehlt',exportierbar,entfernbar:exportierbar&&entfernbar('bildmigration',data)});
     }catch(e){check();eintraege.push({art:'bildmigration',id,version:null,zeichen:null,bytesUtf16:null,status:'Nicht bestätigt; geschützt',exportierbar:false,entfernbar:false});}
    }
   }
   check();return {ok:true,eintraege,bildspeicher,unbekannte};
  }catch(e){return fail('Sicherungsinventar nicht bestätigt');}
  finally{if(db)db.close();}
 }
 async function exportieren(s,idb,auswahl,opt){
  let db;
  try{
   const check=kontext(s,opt),typ=auswahl?.art,id=auswahl?.id;
   if(typeof opt.inhaltFreigabe!=='function')return fail('Inhaltsfreigabe fehlt');
   let daten;
   if(typ==='bildmigration'&&idOk(id)){
    db=await dbVorhanden(idb,check);if(!db)return fail('Bildspeicher fehlt');
    daten=await migration(db,id,check);
   }else if(art(id)!==null&&art(id)===typ){
    const roh=s.getItem(id);if(typeof roh!=='string')return fail('Sicherung fehlt');
    daten={roh};
   }else return fail('Unbekannter Sicherungstyp');
   check();
   if(!inhaltErlaubt(opt,typ,daten))return fail('Sicherungsinhalt nicht freigegeben');
   const text=pack(typ,id,daten);check();
   if(typ!=='bildmigration'&&s.getItem(id)!==daten.roh)return fail('Sicherung verändert');
   return {ok:true,text,umfang:{art:typ,id,zeichen:text.length,bytesUtf16:text.length*2,vollsicherung:false,entfernbar:entfernbar(typ,daten)}};
  }catch(e){return fail('Sicherungsexport nicht bestätigt');}
  finally{if(db)db.close();}
 }
 // Compare with a fresh local source, not a self-reported file checksum.
 async function wiederlesen(s,idb,auswahl,text,opt){
  if(typeof text!=='string')return fail('Externe Datei fehlt');
  const r=await exportieren(s,idb,auswahl,opt);
  if(!r.ok||r.text!==text)return fail('Externe Datei stimmt nicht exakt mit der aktuellen Sicherung überein');
  return {ok:true,status:'extern-wiederlesen-bestaetigt',umfang:r.umfang};
 }
 // Separate one-shot operation. No persisted proof/token, no bulk action.
 // Caller must re-read the explicitly selected external File immediately
 // before invocation. Recompute the exact envelope from current storage.
 const laufend=new WeakSet();
 async function platzFreigeben(s,idb,auswahl,text,opt){
  if(!s||typeof s!=='object'||laufend.has(s))return fail('Platzfreigabe bereits aktiv oder Speicher fehlt');
  laufend.add(s);
  let db,versucht=false;
  try{
   const typ=auswahl?.art,id=auswahl?.id,selection=Object.freeze({art:typ,id});
   const basis=kontext(s,opt);
   const check=()=>{
    basis();
    if(typeof opt.einzelfreigabe!=='function'||opt.einzelfreigabe(selection)!==true)throw Error('Einzelfreigabe fehlt oder widerrufen');
   };
   check();
   if(typeof text!=='string'||!['profil-v1','bildmigration'].includes(typ))return fail('Sicherung nicht zur Platzfreigabe vorgesehen');
   const r=await exportieren(s,idb,selection,opt);check();
   if(!r.ok||r.text!==text||!r.umfang.entfernbar)return fail('Externe Datei oder Sicherung nicht zur Platzfreigabe bestätigt');
   const daten=JSON.parse(r.text).daten;
   const zugriff=()=>{check();if(!inhaltErlaubt(opt,typ,daten))throw Error('Inhaltsfreigabe widerrufen');};
   zugriff();
   if(typ==='profil-v1'){
    // Exact backup key only; neither primary nor any journal is eligible.
    if(art(id)!==typ||s.getItem(id)!==daten.roh)throw Error('Sicherung verändert');
    zugriff();versucht=true;s.removeItem(id);
    zugriff();if(s.getItem(id)!==null)throw Error('Entfernung nicht bestätigt');
   }else{
    if(!idOk(id)||!daten.abschluss)throw Error('Abgeschlossene Migration erforderlich');
    db=await dbVorhanden(idb,zugriff);if(!db)throw Error('Bildspeicher fehlt');
    zugriff();
    // Atomic removal of the selected manifest AND completion. Re-read
    // both and every required image in the SAME transaction. Never
    // delete an image, even if it is currently unbound. The exclusive
    // lease + absent journals exclude all cooperating recovery users.
    await new Promise((ok,no)=>{
     const tx=db.transaction(['migrationen','abschluesse','bilder'],'readwrite',{durability:'strict'});
     const m=tx.objectStore('migrationen'),a=tx.objectStore('abschluesse'),b=tx.objectStore('bilder');
     const expected=daten.datensaetze,actual=[];
     let problem=null;
     const stop=e=>{problem=e;try{tx.abort();}catch(err){}};
     tx.onabort=()=>{versucht=false;no(problem||tx.error||Error('Platzfreigabe abgebrochen'));};
     tx.oncomplete=ok;
     const step=(fn)=>{try{zugriff();fn();}catch(e){stop(e);}};
     const qm=m.get(id);
     qm.onsuccess=()=>step(()=>{
      if(JSON.stringify(qm.result)!==JSON.stringify(daten.manifest))throw Error('Manifest verändert');
      const qa=a.get(id);
      qa.onsuccess=()=>step(()=>{
       if(JSON.stringify(qa.result)!==JSON.stringify(daten.abschluss))throw Error('Abschluss verändert');
       function weiter(){
        if(actual.length===expected.length){
         if(!M.pruefen(qm.result,daten.journal,actual).ok||
            JSON.stringify(actual)!==JSON.stringify(expected))throw Error('Bildbestand verändert');
         zugriff();versucht=true;m.delete(id);a.delete(id);return;
        }
        const q=b.get(expected[actual.length].ref.id);
        q.onsuccess=()=>step(()=>{actual.push(q.result);weiter();});
       }
       weiter();
      });
     });
    });
    // Independent readback; on uncertain outcome never compensate/retry.
    zugriff();const m=await read(db,'migrationen',id);zugriff();
    const a=await read(db,'abschluesse',id);zugriff();
    if(m!==undefined||a!==undefined)throw Error('Entfernung nicht bestätigt');
   }
   return {ok:true,status:'lokale-sicherung-entfernt',art:typ,id};
  }catch(e){
   return versucht?{ok:false,sperren:true,grund:'Platzfreigabe nicht bestätigt; Bestand nach Neustart prüfen, nicht wiederholen'}:fail('Platzfreigabe abgelehnt; keine bestätigte Entfernung');
  }finally{if(db)db.close();laufend.delete(s);}
 }
 return Object.freeze({art,inventar,exportieren,wiederlesen,platzFreigeben});
});
