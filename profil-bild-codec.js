/* S1a: isolierter Bildcodec. Keine Speicherzugriffe, kein produktiver Loader. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./karte-geometrie-profil'));
 else root.PROFIL_BILD_CODEC=factory(root.KARTE_GEOMETRIE_PROFIL);
})(typeof globalThis==='object'?globalThis:this,function(P){
 'use strict';
 const PREFIX='data:image/jpeg;base64,', LIMIT=450000;
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const keys=(x,ks)=>obj(x)&&Object.keys(x).length===ks.length&&ks.every(k=>own(x,k));
 const fail=grund=>({ok:false,grund});
 // Same eligibility as the historical bildGueltig; no new JPEG decoding
 // requirement or normalization during migration of accepted legacy text.
 const payloadOk=b=>typeof b==='string'&&b.startsWith(PREFIX)&&b.length<LIMIT;
 function referenz(b){
  if(!payloadOk(b))return fail('Bildrohtext ungültig');
  const hash=P.rohHash(b);
  return {ok:true,ref:{v:1,typ:'jpeg-data-url',id:'B1-'+hash,laenge:b.length,hash}};
 }
 const refOk=P.bildRefOk;
 function datensatzOk(d){
  return keys(d,['ref','roh'])&&refOk(d.ref)&&payloadOk(d.roh)&&
   d.roh.length===d.ref.laenge&&P.rohHash(d.roh)===d.ref.hash;
 }
 const gleicheRef=(a,b)=>refOk(a)&&refOk(b)&&a.id===b.id&&a.laenge===b.laenge;
 // Only these two existing dictionaries contain managed image payloads.
 // Keep metadata and unknown JSON fields exactly as parsed; reject malformed
 // containers rather than quietly dropping old entries. No ID remapping.
 function bildfelder(q,fn){
  if(own(q,'bilder')){
   if(!obj(q.bilder))throw 0;
   for(const k of Object.keys(q.bilder))q.bilder[k]=fn(q.bilder[k]);
  }
  if(own(q,'galerie')){
   if(!obj(q.galerie))throw 0;
   for(const k of Object.keys(q.galerie)){
    const liste=q.galerie[k];
    if(!Array.isArray(liste))throw 0;
    for(const f of liste){
     if(!obj(f)||!own(f,'bild'))throw 0;
     f.bild=fn(f.bild);
    }
   }
  }
 }
 // Input is a detached JSON text, never the live PROFIL object. The
 // exact original raw string must separately be backed up in S1b.
 function auslagern(roh){
  try{
   if(typeof roh!=='string')return fail('Profilrohtext fehlt');
   const q=JSON.parse(roh);
   if(!obj(q)||![1,2].includes(q.v))return fail('Altprofilversion ungültig');
   const altversion=q.v, daten=new Map();
   bildfelder(q,b=>{
    const a=referenz(b);if(!a.ok)throw 0;
    const d=daten.get(a.ref.id);
    // Never treat equal digest as proof of equal payload during staging.
    if(d&&d.roh!==b)throw 0;
    if(!d)daten.set(a.ref.id,{ref:{...a.ref},roh:b});
    return {...a.ref};
   });
   q.v=3;
   return {ok:true,altversion,profil:q,datensaetze:[...daten.values()]};
  }catch(e){return fail('Bildprofil konnte nicht verlustfrei vorbereitet werden');}
 }
 // All-or-nothing hydration for roundtrip/export experiments only.
 // A caller must explicitly supply the desired compatible legacy version.
 function einbetten(roh,datensaetze,version){
  try{
   if(typeof roh!=='string'||!Array.isArray(datensaetze)||![1,2].includes(version))return fail('Rückumwandlungsauftrag ungültig');
   const q=JSON.parse(roh);
   if(!obj(q)||q.v!==3)return fail('Referenzprofilversion ungültig');
   if(version===1&&Array.isArray(q.zonen)&&q.zonen.some(z=>obj(z)&&own(z,'geometrie')))return fail('Geometrie erfordert Profilversion 2');
   const daten=new Map();
   for(const d of datensaetze){
    if(!datensatzOk(d)||daten.has(d.ref.id))return fail('Bilddatensatz ungültig oder mehrfach');
    daten.set(d.ref.id,d);
   }
   bildfelder(q,r=>{
    if(!refOk(r))throw 0;
    const d=daten.get(r.id);
    if(!d||!gleicheRef(r,d.ref))throw 0;
    return d.roh;
   });
   q.v=version;
   return {ok:true,profil:q};
  }catch(e){return fail('Bildprofil konnte nicht vollständig aufgelöst werden');}
 }
 // Validate the compact profile and collect unique references without
 // touching payloads. Geometry retains its K5 v2 canonical contract.
 function referenzen(roh){
  try{
   if(typeof roh!=='string')return fail('Referenzprofil fehlt');
   const p=JSON.parse(roh);
   if(!obj(p)||p.v!==3)return fail('Referenzprofilversion ungültig');
   const g=P.vorbereiten(p,{v3:true});
   if(!g.ok||JSON.stringify(g.profil)!==JSON.stringify(p))return fail('Referenzprofil oder Geometrie ungültig');
   const refs=P.bildReferenzen(p);
   if(!refs)return fail('Bildreferenzen ungültig');
   return {ok:true,profil:p,...refs};
  }catch(e){return fail('Bildreferenzen ungültig');}
 }
 // Local gallery high-water marks live in the existing numeric seq map.
 // No mutation in the reader, no inferred historical numbers beyond the
 // surviving gallery. Only a detached transaction may persist the reserve.
 const GALERIE_PREFIX='galerie:';
 const galerieNr=id=>{
  const m=typeof id==='string'&&/^G-(\d+)$/.exec(id),n=m?Number(m[1]):NaN;
  return Number.isSafeInteger(n)&&n>0?n:null;
 };
 const galerieKey=k=>typeof k==='string'&&k.length>0&&k.length<=128&&
  /^[A-Za-z0-9_-]+$/.test(k)&&!['__proto__','prototype','constructor'].includes(k);
 function galerieReserven(p){
  try{
   if(!obj(p)||!obj(p.seq)||own(p,'galerie')&&!obj(p.galerie))return null;
   const out=new Map();
   for(const [key,n] of Object.entries(p.seq)){
    if(!key.startsWith(GALERIE_PREFIX))continue;
    const k=key.slice(GALERIE_PREFIX.length);
    if(!galerieKey(k)||!Number.isSafeInteger(n)||n<0)return null;
    out.set(k,n);
   }
   for(const [k,l] of Object.entries(p.galerie||{})){
    if(!galerieKey(k)||!Array.isArray(l))return null;
    const seen=new Set();let max=0;
    for(const f of l){
     const n=galerieNr(f?.id);
     if(n===null||seen.has(n))return null;
     seen.add(n);max=Math.max(max,n);
    }
    // A missing reserve is a legacy baseline; an existing lower reserve
    // is contradictory and must not silently be repaired.
    if(out.has(k)&&out.get(k)<max)return null;
    if(max&&!out.has(k))out.set(k,max);
   }
   return out;
  }catch(e){return null;}
 }
 function galerieReservieren(p){
  const r=galerieReserven(p);if(!r)return false;
  for(const [k,n] of r)p.seq[GALERIE_PREFIX+k]=n;
  return true;
 }
 return Object.freeze({payloadOk,referenz,refOk,datensatzOk,auslagern,einbetten,referenzen,galerieNr,galerieReserven,galerieReservieren,GALERIE_PREFIX});
});
