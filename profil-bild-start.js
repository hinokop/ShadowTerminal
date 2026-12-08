/* S2a-1: verified migration recovery before the normal application loader.
   No v3 publication or new migration is enabled here. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./profil-zustand-validierung'),require('./profil-bild-migration'),require('./profil-bild-koordinator'),require('./profil-bild-idb'),require('./profil-bild-codec'),require('./karte-geometrie-profil'));
 else root.PROFIL_BILD_START=factory(root.PROFIL_ZUSTAND_VALIDIERUNG,root.PROFIL_BILD_MIGRATION,root.PROFIL_BILD_KOORDINATOR,root.PROFIL_BILD_IDB,root.PROFIL_BILD_CODEC,root.KARTE_GEOMETRIE_PROFIL);
})(typeof globalThis==='object'?globalThis:this,function(V,M,K,I,C,P){
 'use strict';
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const fail=grund=>({ok:false,grund,sperren:true});
 const k=K.schluessel;
 const authKey=k.zustand+'.auth',outboxKey=k.zustand+'.auth-ausstehend';
 const authSnapshot=s=>({auth:s.getItem(authKey),outbox:s.getItem(outboxKey)});
 const authGleich=(s,a)=>s.getItem(authKey)===a.auth&&s.getItem(outboxKey)===a.outbox;
 // Migration admission is deliberately narrower than ordinary legacy load.
 // Preserve unknown fields; validate known outer containers and use the
 // existing exact K5 geometry + image codec/roundtrip checks.
 function strukturOk(p){
  return obj(p)&&p.idv===2&&Array.isArray(p.eigene)&&Array.isArray(p.eigeneKanten)&&obj(p.seq)&&
   ['ausgeblendeteKanten','ausgang','pins','zonen','gesperrt'].every(f=>!own(p,f)||Array.isArray(p[f]))&&
   ['daten','bilder','galerie','koord','idmap','aenderungen','dossierDaten','tausch','dokFristen'].every(f=>!own(p,f)||obj(p[f]))&&
   p.eigene.every(e=>obj(e)&&typeof e.id==='string')&&p.eigeneKanten.every(obj);
 }
 function vorbereiten(vor,id,scenario){
  try{
   if(!V.gueltig(JSON.parse(vor.zustand),scenario))return fail('Zustand entspricht nicht dem produktiven Format 5');
   const p=JSON.parse(vor.profil);
   if(!strukturOk(p))return fail('Profilstruktur ungültig');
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
 // S2a-4: verify both sides of a v3 K5 undo journal, including
 // references no longer present in the current primary. No migration
 // journal, no DB creation, no authorization or normal loader.
 async function v3Wiederanlauf(s,idb,{scenario,freigabe}={}){
  let db;
  try{
   const gate=()=>typeof freigabe==='function'&&freigabe()===true&&s.getItem(k.marker)===null;
   if(!gate())return fail('Exklusive v3-Wiederanlaufgrenze fehlt');
   const zustandGueltig=z=>V.gueltig(z,scenario);
   const p=P.journalVorbereiten(s,k.zustand,{v3:true,zustandGueltig});
   if(!p.ok||p.status!=='vorbereitet'||p.j.v!==3)return fail('v3-Transaktionsjournal ungültig');
   for(const paar of [p.j.vor,p.j.nach]){
    const pr=C.referenzen(paar.profil);
    if(!pr.ok||!strukturOk(pr.profil))return fail('Journalprofil ungültig');
   }
   const auth=authSnapshot(s);
   if(!V.authJournalGueltig(auth.outbox,JSON.parse(p.j.vor.zustand),JSON.parse(p.j.nach.zustand)))return fail('Zugangs-Zwischenspeicher widerspricht Journal');
   const aktuell=()=>gate()&&authGleich(s,auth)&&s.getItem(k.k5)===p.raw&&s.getItem(k.zustand)===p.ist.zustand&&s.getItem(k.profil)===p.ist.profil;
   if(!aktuell())return fail('Journalstand geändert');
   db=await I.oeffnen(idb,undefined,{nurVorhanden:true});
   if(!aktuell())return fail('Journalstand während Datenbanköffnung geändert');
   const x=await I.referenzenPruefen(db,p.referenzen);
   if(!x.ok||x.anzahl!==p.referenzen.length||!aktuell())return fail('Journalbildbestand nicht bestätigt');
   // Exact same journal and primary pair, not just equal reference count.
   // Core reconstructs again and uses the verified union synchronously.
   const bestaetigt=new Map(p.referenzen.map(r=>[r.id,r.laenge]));
   const bilderGueltig=refs=>aktuell()&&refs.length===bestaetigt.size&&
     refs.every(r=>bestaetigt.get(r.id)===r.laenge);
   const ergebnis=P.wiederanlauf(s,k.zustand,{v3:true,zustandGueltig,bilderGueltig});
   if(!ergebnis.ok)return ergebnis;
   if(!gate()||!authGleich(s,auth)||s.getItem(k.k5)!==null||s.getItem(k.zustand)!==p.j.vor.zustand||s.getItem(k.profil)!==p.j.vor.profil)
    return fail('v3-Rücknahme nicht bestätigt');
   return {ok:true,status:'zurueckgenommen'};
  }catch(e){return fail('v3-Transaktionsjournal konnte nicht sicher zurückgenommen werden');}
  finally{if(db)db.close();}
 }
 // Protected v3 preloader: only return a detached compact profile.
 // No live publication, no authorization, no legacy loader or writes.
 async function v3Laden(s,idb,{scenario,freigabe}={}){
  let db;
  try{
   const gate=()=>typeof freigabe==='function'&&freigabe()===true&&s.getItem(k.k5)===null&&s.getItem(k.marker)===null;
   if(!gate())return fail('Exklusive Profilgrenze fehlt');
   const paar={zustand:s.getItem(k.zustand),profil:s.getItem(k.profil)};
   const auth=authSnapshot(s);
   const aktuell=()=>gate()&&authGleich(s,auth)&&s.getItem(k.zustand)===paar.zustand&&s.getItem(k.profil)===paar.profil;
   const st=JSON.parse(paar.zustand);
   if(!V.gueltig(st,scenario))return fail('Zustand ungültig');
   if(!V.authOutboxPruefen(auth.outbox,st))return fail('Zugangs-Zwischenspeicher widersprüchlich');
   const p=C.referenzen(paar.profil);
   if(!p.ok||!strukturOk(p.profil)||!aktuell())return fail('Referenzprofil ungültig');
   db=await I.oeffnen(idb,undefined,{nurVorhanden:true});
   if(!aktuell())return fail('Profilstand geändert');
   const x=await I.referenzenPruefen(db,p.referenzen);
   if(!x.ok||x.anzahl!==p.referenzen.length||!aktuell())return fail('Bildbestand nicht bestätigt');
   return {ok:true,status:'v3-geprueft',profil:p.profil,bindungen:p.bindungen,referenzen:x.anzahl};
  }catch(e){return fail('Referenzprofil nicht vollständig prüfbar');}
  finally{if(db)db.close();}
 }
 return Object.freeze({vorbereiten,wiederanlauf,v3Wiederanlauf,v3Laden});
});
