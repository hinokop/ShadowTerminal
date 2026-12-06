/* S2a-1: verified migration recovery before the normal application loader.
   No v3 publication or new migration is enabled here. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./profil-zustand-validierung'),require('./profil-bild-migration'),require('./profil-bild-koordinator'),require('./profil-bild-idb'));
 else root.PROFIL_BILD_START=factory(root.PROFIL_ZUSTAND_VALIDIERUNG,root.PROFIL_BILD_MIGRATION,root.PROFIL_BILD_KOORDINATOR,root.PROFIL_BILD_IDB);
})(typeof globalThis==='object'?globalThis:this,function(V,M,K,I){
 'use strict';
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const fail=grund=>({ok:false,grund,sperren:true});
 const k=K.schluessel;
 // Migration admission is deliberately narrower than ordinary legacy load.
 // Preserve unknown fields; validate known outer containers and use the
 // existing exact K5 geometry + image codec/roundtrip checks.
 function vorbereiten(vor,id,scenario){
  try{
   if(!V.gueltig(JSON.parse(vor.zustand),scenario))return fail('Zustand entspricht nicht dem produktiven Format 5');
   const p=JSON.parse(vor.profil);
   if(!obj(p)||p.idv!==2||!Array.isArray(p.eigene)||!Array.isArray(p.eigeneKanten)||!obj(p.seq))return fail('Profil muss zuerst im bisherigen Format vollständig geladen sein');
   for(const f of ['ausgeblendeteKanten','ausgang','pins','zonen','gesperrt'])if(own(p,f)&&!Array.isArray(p[f]))return fail('Profilliste ungültig');
   for(const f of ['daten','bilder','galerie','koord','idmap','aenderungen','dossierDaten','tausch','dokFristen'])if(own(p,f)&&!obj(p[f]))return fail('Profilfeld ungültig');
   if(!p.eigene.every(e=>obj(e)&&typeof e.id==='string')||!p.eigeneKanten.every(obj))return fail('Dossierbestand ungültig');
   return M.vorbereiten(vor,id);
  }catch(e){return fail('Migrationsbestand nicht prüfbar');}
 }
 async function wiederanlauf(s,idb,{scenario,freigabe}={}){
  let db;
  try{
   if(typeof freigabe!=='function'||freigabe()!==true||s.getItem(k.k5)!==null)return fail('Exklusive Wiederanlaufgrenze fehlt');
   const marker=s.getItem(k.marker);
   if(typeof marker!=='string'||marker.length>512)return fail('Bildmarker ungültig');
   const j=JSON.parse(marker);
   if(!j||j.v!==1||typeof j.id!=='string'||!/^[a-f0-9]{32}$/.test(j.id))return fail('Bildmarker ungültig');
   const paar={zustand:s.getItem(k.zustand),profil:s.getItem(k.profil)};
   const gate=()=>freigabe()===true&&s.getItem(k.k5)===null;
   const unveraendert=()=>gate()&&s.getItem(k.marker)===marker&&s.getItem(k.zustand)===paar.zustand&&s.getItem(k.profil)===paar.profil;
   if(!unveraendert())return fail('Rohstand nicht bestätigt');
   db=await I.oeffnen(idb,undefined,{nurVorhanden:true});
   if(!unveraendert())return fail('Rohstand während Datenbanköffnung geändert');
   const adapter={
    async lesen(id,raw){
     const x=await I.lesen(db,id,raw);
     const p=vorbereiten(x.manifest.vor,id,scenario);
     if(!p.ok||p.journal!==raw||p.manifest.nach!==x.manifest.nach)throw new Error('Produktiver Ausgangsstand ungültig');
     return x;
    },
    abschliessen:(...args)=>I.abschliessen(db,...args)
   };
   return await K.wiederanlauf(s,adapter,{freigabe:gate});
  }catch(e){return fail('Bildmigration konnte nicht sicher abgeschlossen werden');}
  finally{if(db)db.close();}
 }
 return Object.freeze({vorbereiten,wiederanlauf});
});
