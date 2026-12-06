/* S1b-2: isolated single-primary migration coordinator.
   The production loader must later supply exclusive lease, session/auth
   checks, complete legacy validation and an IDB adapter. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./profil-bild-migration'));
 else root.PROFIL_BILD_KOORDINATOR=factory(root.PROFIL_BILD_MIGRATION);
})(typeof globalThis==='object'?globalThis:this,function(M){
 'use strict';
 const BASIS='fieldterminal.v1',PROFIL=BASIS+'.profil',MARKER=BASIS+'.bildmigration',K5=BASIS+'.geometrie-transaktion';
 const busy=new WeakSet();
 const fail=grund=>({ok:false,grund,sperren:true});
 const same=(a,b)=>a.zustand===b.zustand&&a.profil===b.profil;
 const lesen=s=>({zustand:s.getItem(BASIS),profil:s.getItem(PROFIL)});
 function gate(s,freigabe,marker,paar){
  if(typeof freigabe!=='function'||freigabe()!==true||
     s.getItem(K5)!==null||s.getItem(MARKER)!==marker||
     !same(lesen(s),paar))throw new Error('Schreibgrenze nicht bestätigt');
 }
 function idAusMarker(raw){
  if(typeof raw!=='string'||raw.length>512)throw 0;
  const j=JSON.parse(raw);
  if(!j||j.v!==1||typeof j.id!=='string'||!/^[a-f0-9]{32}$/.test(j.id))throw 0;
  return j.id;
 }
 async function abgeschlossen(s,db,freigabe,marker,paar,id,status){
  gate(s,freigabe,marker,paar);
  const x=await db.abschliessen(id,marker,status);
  if(!x||Object.keys(x).length!==4||x.v!==1||x.id!==id||x.journal!==marker||x.status!==status)throw 0;
  gate(s,freigabe,marker,paar);
  // Only release the exact transient marker; all durable records remain.
  s.removeItem(MARKER);
  gate(s,freigabe,null,paar);
  return {ok:true,status};
 }
 async function exklusiv(s,fn){
  if(!s||typeof s!=='object'||busy.has(s))return fail('Migrationsvorgang bereits aktiv oder Speicher fehlt');
  busy.add(s);
  try{return await fn();}catch(e){return fail('Migrationsausgang nicht bestätigt; Rohstand und Sicherung prüfen');}
  finally{busy.delete(s);}
 }
 function migrieren(s,db,{vor,id,freigabe}={}){
  return exklusiv(s,async()=>{
   const p=M.vorbereiten(vor,id);
   if(!p.ok)return p;
   // Detached expected pair, no caller-owned mutable object after await.
   const alt=p.manifest.vor,neu={zustand:alt.zustand,profil:p.manifest.nach};
   gate(s,freigabe,null,alt);
   const staged=await db.staging(p);
   const v=M.pruefen(staged?.manifest,p.journal,staged?.datensaetze);
   if(!v.ok||!same(v.manifest.vor,alt)||v.manifest.nach!==neu.profil)throw 0;
   gate(s,freigabe,null,alt);
   s.setItem(MARKER,p.journal);
   gate(s,freigabe,p.journal,alt);
   // Exactly one primary write. A throw even after effect is ambiguous:
   // no compensating write and no marker removal here.
   s.setItem(PROFIL,neu.profil);
   gate(s,freigabe,p.journal,neu);
   return abgeschlossen(s,db,freigabe,p.journal,neu,id,'neu');
  });
 }
 function wiederanlauf(s,db,{freigabe}={}){
  return exklusiv(s,async()=>{
   if(typeof freigabe!=='function'||freigabe()!==true||s.getItem(K5)!==null)return fail('Wiederanlaufgrenze fehlt');
   const marker=s.getItem(MARKER),ist=lesen(s);
   if(marker===null){
    gate(s,freigabe,null,ist);
    return M.entscheiden({ist,journal:null,k5Journal:null,exklusiv:true});
   }
   const id=idAusMarker(marker);
   gate(s,freigabe,marker,ist);
   const x=await db.lesen(id,marker);
   gate(s,freigabe,marker,ist);
   const d=M.entscheiden({ist,journal:marker,k5Journal:null,manifest:x?.manifest,datensaetze:x?.datensaetze,exklusiv:true});
   if(!d.ok)return d;
   return abgeschlossen(s,db,freigabe,marker,ist,id,d.status);
  });
 }
 return Object.freeze({migrieren,wiederanlauf,schluessel:Object.freeze({zustand:BASIS,profil:PROFIL,marker:MARKER,k5:K5})});
});
