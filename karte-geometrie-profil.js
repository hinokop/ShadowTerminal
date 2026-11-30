/* K5b-1: profile format boundary, preparation and verified raw backup.
   No UI, no state writes. A later integration owns the two-key commit. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./karte-geometrie'));
 else root.KARTE_GEOMETRIE_PROFIL=factory(root.KARTE_GEOMETRIE);
})(typeof globalThis==='object'?globalThis:this,function(G){
 'use strict';
 const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const neu=z=>object(z)&&own(z,'geometrie');
 const kopie=x=>JSON.parse(JSON.stringify(x));
 const idOk=z=>typeof z.id==='string'&&/^ZO-\d{3,15}$/.test(z.id);
 const fail=(grund,id)=>({ok:false,grund,...(id?{id}: {})});
 // Reject the whole incoming new-geometry profile before ID remapping,
 // merging or attachment writes. Old circles are not normalized or deleted.
 function vorbereiten(p,{v2=false}={}){
  if(!object(p))return fail('Profil ist kein Objekt');
  if(p.v!==1&&!(v2&&p.v===2))return fail('Profilversion nicht unterstützt');
  if(own(p,'zonen')&&!Array.isArray(p.zonen))return fail('Zonenliste ungültig');
  const z=p.zonen||[], counts=new Map();
  for(const x of z)if(object(x)&&typeof x.id==='string')counts.set(x.id,(counts.get(x.id)||0)+1);
  const geos=new Map();
  for(let i=0;i<z.length;i++){
   const x=z[i];if(!neu(x))continue;
   if(p.v!==2)return fail('Geometrie erfordert Profilversion 2');
   if(!idOk(x)||counts.get(x.id)!==1)return fail('Geometrie-Kennung ungültig oder mehrfach',idOk(x)?x.id:null);
   const r=G.normalisieren(x);
   if(!r.ok||r.geometrie.typ==='kreis')return fail('Neue Geometrie ungültig',x.id);
   geos.set(i,r);
  }
  let q;try{q=kopie(p);}catch(e){return fail('Profil nicht serialisierbar');}
  for(const [i,r] of geos){
   q.zonen[i].geometrie=r.geometrie;
   q.zonen[i].ll=r.ll.slice();
  }
  return {ok:true,profil:q,neueGeometrien:geos.size};
 }
 // Read once. Missing is distinct from empty, invalid or inaccessible.
 // Until renderers and consumers support v2 the production loader passes
 // v2:false; it must not present future shapes as editable legacy circles.
 function laden(speicher,key,{v2=false}={}){
  let roh;
  try{roh=speicher.getItem(key);}catch(e){return {status:'lesefehler',roh:null,grund:'Das gespeicherte Profil konnte nicht gelesen werden'};}
  if(roh===null)return {status:'fehlt',roh:null};
  let p;try{p=JSON.parse(roh);}catch(e){return {status:'gesperrt',roh,grund:'Das gespeicherte Profil ist nicht lesbar'};}
  const r=vorbereiten(p,{v2});
  if(!r.ok)return {status:'gesperrt',roh,grund:r.grund,id:r.id};
  return {status:'vorhanden',roh,profil:r.profil};
 }
 // Preserve the original v1 text before a later verified v2 commit. An
 // existing distinct backup is never overwritten; a readback is mandatory.
 // A stale original, full storage or inaccessible backup fails closed.
 function v1Sichern(speicher,key,erwartet){
  if(erwartet!==null&&typeof erwartet!=='string')return fail('Ungültiger erwarteter Rohtext');
  try{
   if(speicher.getItem(key)!==erwartet)return fail('Profil wurde zwischenzeitlich geändert');
   if(erwartet===null)return {ok:true,schluessel:null};
   const p=JSON.parse(erwartet);
   if(!vorbereiten(p).ok)return fail('Kein gültiger v1-Ausgangsstand');
   const basis=key+'.v1-sicherung';
   for(let i=0;i<100;i++){
    const k=basis+(i?'.'+i:'');const vor=speicher.getItem(k);
    if(vor===erwartet)return {ok:true,schluessel:k};
    if(vor!==null)continue;
    speicher.setItem(k,erwartet);
    if(speicher.getItem(k)!==erwartet)return fail('Profilsicherung nicht bestätigt');
    if(speicher.getItem(key)!==erwartet)return fail('Profil wurde zwischenzeitlich geändert');
    return {ok:true,schluessel:k};
   }
   return fail('Kein freier Sicherungsschlüssel');
  }catch(e){return fail('Profilsicherung fehlgeschlagen');}
 }
 return Object.freeze({vorbereiten,laden,v1Sichern});
});
