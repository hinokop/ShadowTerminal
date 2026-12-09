/* S1b: detached migration/recovery plan. No production integration. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./karte-geometrie-profil'),require('./profil-bild-codec'));
 else root.PROFIL_BILD_MIGRATION=factory(root.KARTE_GEOMETRIE_PROFIL,root.PROFIL_BILD_CODEC);
})(typeof globalThis==='object'?globalThis:this,function(P,C){
 'use strict';
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const keys=(x,ks)=>obj(x)&&Object.keys(x).length===ks.length&&ks.every(k=>own(x,k));
 const idOk=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
 const fail=grund=>({ok:false,grund,sperren:true});
 const fp=s=>[s.length,P.rohHash(s)];
 const same=(a,b)=>a.zustand===b.zustand&&a.profil===b.profil;
 const pairOk=p=>keys(p,['zustand','profil'])&&typeof p.zustand==='string'&&typeof p.profil==='string';
 // Reject values that JSON serialization would silently normalize.
 function jsonOk(x){
  if(typeof x==='number')return Number.isFinite(x)&&!Object.is(x,-0);
  if(x&&typeof x==='object')return Object.values(x).every(jsonOk);
  return true;
 }
 function vorbereiten(vor,id){
  try{
   if(!idOk(id)||!pairOk(vor))return fail('Migrationsauftrag ungültig');
   const z=JSON.parse(vor.zustand),p=JSON.parse(vor.profil);
   if(!obj(z)||z.version!==5||!jsonOk(z)||!jsonOk(p))return fail('Rohstand ungültig');
   const valid=P.vorbereiten(p,{v2:true});
   if(!valid.ok||JSON.stringify(valid.profil)!==JSON.stringify(p))return fail('Altprofil nicht kanonisch');
   const x=C.auslagern(vor.profil);
   if(!x.ok)return fail('Bildprofil nicht vollständig vorbereitbar');
   const nach=JSON.stringify(x.profil);
   const back=C.einbetten(nach,x.datensaetze,x.altversion);
   if(!back.ok||JSON.stringify(back.profil)!==JSON.stringify(p))return fail('Rückumwandlung nicht gleichwertig');
   const manifest={v:1,id,vor:{...vor},nach};
   const journal=JSON.stringify({v:1,id,zustand:fp(vor.zustand),alt:fp(vor.profil),neu:fp(nach)});
   return {ok:true,manifest,journal,datensaetze:x.datensaetze};
  }catch(e){return fail('Migrationsauftrag nicht prüfbar');}
 }
 // No trust in an IDB manifest alone. Reconstruct the expected plan from
 // its exact raw backup and compare the candidate and every payload.
 function pruefen(m,j,daten){
  try{
   if(!keys(m,['v','id','vor','nach'])||m.v!==1||typeof m.nach!=='string'||
      typeof j!=='string'||j.length>512||!Array.isArray(daten))return fail('Manifest oder Marker ungültig');
   const p=vorbereiten(m.vor,m.id);
   if(!p.ok||p.journal!==j||p.manifest.nach!==m.nach||p.datensaetze.length!==daten.length)return fail('Manifest und Marker widersprechen sich');
   const erwartet=new Map(p.datensaetze.map(d=>[d.ref.id,d]));
   for(const d of daten){
    if(!C.datensatzOk(d))return fail('Bildbestand beschädigt');
    const e=erwartet.get(d.ref.id);
    if(!e||e.roh!==d.roh||e.ref.laenge!==d.ref.laenge)return fail('Bildbestand abweichend');
    erwartet.delete(d.ref.id);
   }
   if(erwartet.size)return fail('Bildbestand unvollständig');
   return p;
  }catch(e){return fail('Migrationsbestand nicht prüfbar');}
 }
 // Pure recovery decision; authorization/lease and actual storage reads
 // are the coordinator's responsibility. Never overwrite an unknown pair.
 function entscheiden({ist,journal,k5Journal,manifest,datensaetze,exklusiv}={}){
  if(exklusiv!==true||k5Journal!==null)return fail('Exklusiver Zugriff oder Journalgrenze fehlt');
  if(journal===null){
   try{
    if(!pairOk(ist))return fail('Rohpaar fehlt');
    const p=JSON.parse(ist.profil),r=P.vorbereiten(p,{v2:true});
    if(r.ok)return {ok:true,status:'alt-ohne-marker'};
    if(obj(p)&&p.v===3)return {ok:true,status:'v3-gesondert-pruefen'};
   }catch(e){}
   return fail('Unbekannter Primärstand');
  }
  const p=pruefen(manifest,journal,datensaetze);
  if(!p.ok||!pairOk(ist))return fail('Migrationsbestand nicht bestätigt');
  if(same(ist,p.manifest.vor))return {ok:true,status:'alt',aktion:'abbruch-bestaetigen'};
  if(same(ist,{zustand:p.manifest.vor.zustand,profil:p.manifest.nach}))return {ok:true,status:'neu',aktion:'abschluss-bestaetigen'};
  return fail('Fremder oder gemischter Primärstand');
 }
 return Object.freeze({vorbereiten,pruefen,entscheiden});
});
