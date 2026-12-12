/* S2c-1: isolated read-only legacy profile export plan.
   No live integration, download, log entry, migration or storage write. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./profil-bild-codec'),require('./profil-bild-idb'),require('./karte-geometrie-profil'),require('./profil-bild-koordinator'));
 else root.PROFIL_BILD_EXPORT=factory(root.PROFIL_BILD_CODEC,root.PROFIL_BILD_IDB,root.KARTE_GEOMETRIE_PROFIL,root.PROFIL_BILD_KOORDINATOR);
})(typeof globalThis==='object'?globalThis:this,function(C,I,P,K){
 'use strict';
 const k=K.schluessel,own=(o,f)=>Object.prototype.hasOwnProperty.call(o,f);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const fail=grund=>({ok:false,grund});
 // Caller must explicitly request the historic metadata scope and supply
 // a session/lease/revision gate including exact live pair and draft policy.
 async function planen(s,idb,{vor,freigabe,validieren,umfang}={}){
  let db;
  try{
   if(umfang!=='legacy-profil-v2'||typeof freigabe!=='function'||typeof validieren!=='function'||
      !vor||typeof vor.zustand!=='string'||typeof vor.profil!=='string')return fail('Exportauftrag unvollständig');
   const paar=Object.freeze({zustand:vor.zustand,profil:vor.profil});
   const aktuell=()=>freigabe()===true&&s.getItem(k.k5)===null&&s.getItem(k.marker)===null&&
      s.getItem(k.zustand)===paar.zustand&&s.getItem(k.profil)===paar.profil;
   if(!aktuell())return fail('Exportstand nicht bestätigt');
   const st=JSON.parse(paar.zustand),r=C.referenzen(paar.profil);
   if(!r.ok||!obj(st)||st.version!==5)return fail('Exportbestand ungültig');
   const pr=r.profil;
   if(validieren(st,pr)!==true||!C.galerieReserven(pr)||JSON.stringify(pr)!==JSON.stringify(JSON.parse(paar.profil)))return fail('Exportbestand ungültig');
   if(!Array.isArray(pr.gesperrt)||pr.gesperrt.length)return fail('Gesperrte Dossiers: vollständiger Profilexport nicht freigegeben');
   // v2 cannot represent the new attachment/tombstone semantics. Do not
   // strip even a tombstone: that could resurrect an old slot on import.
   if(own(pr,'identitaetAnlagen')&&(!obj(pr.identitaetAnlagen)||Object.keys(pr.identitaetAnlagen).length))
      return fail('Identitätsanlagen erfordern einen erweiterten Austauschvertrag');
   let externeFassungen=0;
   if(own(pr,'recherche')){
    if(!obj(pr.recherche)||!Array.isArray(pr.recherche.fassungen))return fail('Recherchebestand ungültig');
    for(const f of pr.recherche.fassungen){
     if(!obj(f)||!(f.anhang===false||f.anhang===null||f.anhang===undefined||typeof f.anhang==='string'&&f.anhang.length>0))return fail('Dateibindung ungültig');
     if(own(f,'dateiAusstehend'))return fail('Fehlende Belegdateien erfordern einen erweiterten Austauschvertrag');
     if(typeof f.anhang==='string')externeFassungen++;
    }
   }
   const daten=[];
   // No need to open/create an image DB for a profile without references.
   if(r.referenzen.length){
    if(!aktuell())return fail('Export widerrufen');
    db=await I.oeffnen(idb,undefined,{nurVorhanden:true});
    if(!aktuell())return fail('Export widerrufen');
    for(const ref of r.referenzen){
     if(!aktuell())return fail('Export widerrufen');
     const d=await I.bildLesen(db,ref);
     if(!aktuell())return fail('Export widerrufen');
     daten.push(d);
    }
   }
   const x=C.einbetten(paar.profil,daten,2);
   if(!x.ok)return fail('Bildbestand nicht vollständig auflösbar');
   // Local retired-ID reserves belong to a full raw-profile backup, not
   // to the historical portable metadata contract. Explicitly excluded.
   for(const key of Object.keys(x.profil.seq||{}))if(key.startsWith(C.GALERIE_PREFIX))delete x.profil.seq[key];
   const importhistorie=own(x.profil,'dossierImporte');
   if(importhistorie)delete x.profil.dossierImporte;
   const q=P.vorbereiten(x.profil,{v2:true});
   const text=JSON.stringify(x.profil);
   if(!q.ok||JSON.stringify(q.profil)!==text||!aktuell())return fail('Exportziel nicht bestätigt');
   return {ok:true,status:'vorbereitet',text,umfang:{art:'legacy-profil-v2',vollsicherung:false,
     bildbindungen:r.bindungen,bilddatensaetze:r.referenzen.length,externeFassungen,
     nichtEnthalten:['Zustand','Recherchedateien','Identitätsanlagen','Eingang','VFS','Dokument-IDB','Exportarchiv','Zugangsdaten','Sicherungen','Karten-/Dienstnebenbestände','Lokale Galeriereserven',...(importhistorie?['Lokale Dossierimporthistorie']:[])]}};
  }catch(e){return fail('Profilexport nicht vollständig bestätigt');}
  finally{if(db)db.close();}
 }
 return Object.freeze({planen});
});
