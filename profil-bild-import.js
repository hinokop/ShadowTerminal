/* S2c-2b: isolated import transaction adapter.
   Loaded for guarded live integration; caller supplies scope confirmation.
   Caller owns exclusive lease,
   session/epoch/revision, semantic planner and publication of confirmed pair.
   No live mutation or independent compensation; retained staged orphans. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./profil-bild-schreiben'),require('./profil-bild-koordinator'));
 else root.PROFIL_BILD_IMPORT=factory(root.PROFIL_BILD_SCHREIBEN,root.PROFIL_BILD_KOORDINATOR);
})(typeof globalThis==='object'?globalThis:this,function(W,K){
 'use strict';
 const k=K.schluessel,busy=new WeakSet(),fail=grund=>({ok:false,grund});
 async function ausfuehren(s,idb,{vor,planen,freigabe,validieren,bestaetigen}={}){
  if(!s||typeof s!=='object'||busy.has(s))return fail('Import bereits aktiv oder Speicher fehlt');
  busy.add(s);
  let writer;
  try{
   if(!vor||typeof vor.zustand!=='string'||typeof vor.profil!=='string'||
     ![planen,freigabe,validieren,bestaetigen].every(f=>typeof f==='function'))return fail('Importauftrag unvollständig');
   const alt=Object.freeze({zustand:vor.zustand,profil:vor.profil});
   const exakt=()=>freigabe()===true&&s.getItem(k.k5)===null&&s.getItem(k.marker)===null&&s.getItem(k.zustand)===alt.zustand&&s.getItem(k.profil)===alt.profil;
   if(!exakt())return fail('Importstand nicht bestätigt');
   const plan=await planen(alt,exakt);
   if(!plan?.ok)return fail(plan?.grund||'Importplan nicht bestätigt');
   if(plan.status!=='vorbereitet'||typeof plan.nach?.zustand!=='string'||typeof plan.nach?.profil!=='string'||!Array.isArray(plan.datensaetze))return fail('Importplan ungültig');
   const nach=Object.freeze({zustand:plan.nach.zustand,profil:plan.nach.profil}),daten=JSON.parse(JSON.stringify(plan.datensaetze));
   const umfang=JSON.parse(JSON.stringify(plan.umfang));
   if(!exakt()||validieren(JSON.parse(nach.zustand),JSON.parse(nach.profil))!==true||
     (await bestaetigen(JSON.parse(JSON.stringify(umfang))))!==true||!exakt())return fail('Import nicht bestätigt');
   writer=await W.erstellen(s,idb,{vor:alt,freigabe,validieren});
   if(!writer.ok)return writer;
   if(!exakt())return fail('Import widerrufen');
   // The writer itself checks the old raw pair before staging/commit.
   // The supplied session callback remains valid after primary commit.
   const result=await writer.schreiben({vor:alt,nach,datensaetze:daten,freigabe});
   if(!result.ok)return result;
   return {...result,umfang};
  }catch(e){return fail('Importtransaktion nicht vorbereitet');}
  finally{if(writer?.ok)writer.widerrufen();busy.delete(s);}
 }
 return Object.freeze({ausfuehren});
});
