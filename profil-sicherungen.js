/* S3a: read-only inventory and exact portable backup proof.
   Caller supplies authenticated exclusive lease and content access policy.
   No UI, primary mutation, restore or deletion. */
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
   try{if(v!==1||!P.vorbereiten(JSON.parse(roh)).ok)status='Unbekannt oder beschädigt; geschützt';}catch(e){status='Unbekannt oder beschädigt; geschützt';}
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
    eintraege.push({...metaRoh(key,roh),exportierbar:inhaltErlaubt(opt,art(key),{roh})});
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
      eintraege.push({art:'bildmigration',id,version:version(data.manifest.vor.profil,'profil-v1'),zeichen,bytesUtf16:zeichen*2,
       status:data.abschluss?'Manifest und Payloads bestätigt ('+data.abschluss.status+')':'Staging bestätigt; Abschluss fehlt',exportierbar:inhaltErlaubt(opt,'bildmigration',data)});
     }catch(e){check();eintraege.push({art:'bildmigration',id,version:null,zeichen:null,bytesUtf16:null,status:'Nicht bestätigt; geschützt',exportierbar:false});}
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
   return {ok:true,text,umfang:{art:typ,id,zeichen:text.length,bytesUtf16:text.length*2,vollsicherung:false}};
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
 return Object.freeze({art,inventar,exportieren,wiederlesen});
});
