/* K5c: renderer-independent, detached geometry draft.
   No DOM, storage, time, network, authorization or persistent ID allocation.
   The caller owns session/target authorization and the commit lifecycle. */
(function(root,factory){
 'use strict';
 const api=factory(typeof module!=='undefined'&&module.exports?require('./karte-geometrie'):root.KARTE_GEOMETRIE,
   typeof module!=='undefined'&&module.exports?require('./karte-geometrie-profil'):root.KARTE_GEOMETRIE_PROFIL);
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.KARTE_GEOMETRIE_ENTWURF=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(G,P){
 'use strict';
 const typen=['kreis','rechteck','polygon'], {MAXLAT,MAXR,MAXPTS}=G.grenzen;
 const llOk=x=>Array.isArray(x)&&x.length===2&&x.every(Number.isFinite)&&Math.abs(x[0])<=MAXLAT&&Math.abs(x[1])<=180;
 const kopie=x=>JSON.parse(JSON.stringify(x));
 const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
 const fail=grund=>({ok:false,grund});
 const limit=t=>t==='kreis'?1:t==='rechteck'?2:MAXPTS;
 const radiusOk=r=>Number.isFinite(r)&&r>=1&&r<=MAXR;
 // Only module-owned, deeply immutable drafts can reuse an evaluation.
 // Never infer trust from Object.isFrozen on an external object. Cache
 // lifetime follows the draft; the caller must still check live access.
 const eigen=new WeakSet(),cache=new WeakMap();
 function intern(d){freeze(d);eigen.add(d);return d;}
 const neu=(typ,meta,punkte=[],radius=null)=>intern({typ,...meta,punkte:kopie(punkte),radius,verlauf:[]});
 const nachfolger=(d,q)=>eigen.has(d)?intern(q):freeze(q);
 function anlegen(typ){
  return typen.includes(typ)?{ok:true,entwurf:neu(typ,{art:'anlegen'})}:fail('Form unbekannt');
 }
 function bearbeiten(z){
  const n=G.normalisieren(z),revision=P.zoneRevision(z);
  if(!n.ok||!revision||typeof z?.id!=='string'||!/^ZO-\d{3,15}$/.test(z.id))return fail('Zone nicht bearbeitbar');
  const g=n.geometrie;
  return {ok:true,entwurf:neu(g.typ,{art:'bearbeiten',id:z.id,revision},g.typ==='kreis'?[g.ll]:g.typ==='rechteck'?g.ecken:g.punkte,g.typ==='kreis'?g.r:null)};
 }
 function aendern(d,punkte,radius){
  if(JSON.stringify([punkte,radius])===JSON.stringify([d.punkte,d.radius]))return {ok:true,entwurf:d};
  const verlauf=d.verlauf.slice(-31).concat([{punkte:d.punkte,radius:d.radius}]);
  return {ok:true,entwurf:nachfolger(d,{...d,punkte:kopie(punkte),radius,verlauf})};
 }
 function schritt(d,a){
  if(!d||!typen.includes(d.typ)||!a)return fail('Kein Entwurf');
  const p=d.punkte.slice(),i=a.index;
  switch(a.art){
   case 'klick':
    if(!llOk(a.ll))return fail('Koordinaten ungültig');
    if(d.typ==='kreis'&&p.length===1){
     const r=G.laenge([p[0],a.ll]);if(!radiusOk(r))return fail('Radius außerhalb 1–1 000 000 m');
     return aendern(d,p,r);
    }
    if(p.length>=limit(d.typ))return fail('Punktgrenze erreicht; vorhandene Punkte bearbeiten');
    return aendern(d,p.concat([a.ll]),d.radius);
   case 'punkt':
    if(!Number.isInteger(i)||i<0||i>p.length||i>=limit(d.typ)||!llOk(a.ll))return fail('Punkt ungültig');
    p[i]=a.ll;return aendern(d,p,d.radius);
   case 'einfuegen':
    if(d.typ!=='polygon'||p.length>=MAXPTS||!Number.isInteger(i)||i<0||i>p.length||!llOk(a.ll))return fail('Punkt kann nicht eingefügt werden');
    p.splice(i,0,a.ll);return aendern(d,p,d.radius);
   case 'entfernen':
    if(!Number.isInteger(i)||i<0||i>=p.length)return fail('Punkt fehlt');
    p.splice(i,1);return aendern(d,p,d.radius);
   case 'radius':
    if(d.typ!=='kreis'||!radiusOk(a.radius))return fail('Radius außerhalb 1–1 000 000 m');
    return aendern(d,p,a.radius);
   case 'zurueck':{
    const v=d.verlauf.at(-1);
    return {ok:true,entwurf:v?nachfolger(d,{...d,punkte:v.punkte,radius:v.radius,verlauf:d.verlauf.slice(0,-1)}):d};
   }
   default:return fail('Entwurfsaktion unbekannt');
  }
 }
 function berechnen(d){
  if(!d||!typen.includes(d.typ))return fail('Kein Entwurf');
  if(d.typ==='kreis'&&(d.punkte.length!==1||!radiusOk(d.radius)))return fail('Mittelpunkt und Radius erforderlich');
  if(d.typ==='rechteck'&&d.punkte.length!==2)return fail('Zwei Rechteckecken erforderlich');
  if(d.typ==='polygon'&&d.punkte.length<3)return fail('Mindestens drei Eckpunkte erforderlich');
  const form=d.typ==='kreis'?{ll:d.punkte[0],r:d.radius}:{geometrie:{v:1,typ:d.typ,[d.typ==='rechteck'?'ecken':'punkte']:d.punkte}};
  const n=G.normalisieren(form);if(!n.ok)return n;
  const g=n.geometrie;
  return {ok:true,form:g.typ==='kreis'?{ll:g.ll.slice(),r:g.r}:{geometrie:kopie(g)},masse:G.masse(g),ring:G.ring(g)};
 }
 function bewertung(d){
  if(!eigen.has(d))return berechnen(d);
  if(!cache.has(d))cache.set(d,freeze(berechnen(d)));
  return cache.get(d);
 }
 // Preserve the public detached, mutable result contract. Cached data
 // and nested coordinates never escape; no public consumer can poison it.
 function pruefen(d){return kopie(bewertung(d));}
 // Only geometry and editable point positions leave the draft. No identity,
 // revision, names or metadata in the preview. Invalid/unfinished shapes
 // show handles only (no invented or self-crossing filled area).
 function vorschau(d){
  if(!d)return null;
  const n=bewertung(d);
  return {punkte:kopie(d.punkte),form:n.ok?kopie(n.form):null};
 }
 function auftrag(d){
  const n=bewertung(d);if(!n.ok)return kopie(n);
  return {ok:true,aktion:{art:d.art,...(d.art==='bearbeiten'?{id:d.id,revision:d.revision}:{}),form:kopie(n.form)}};
 }
 return Object.freeze({anlegen,bearbeiten,schritt,pruefen,vorschau,auftrag});
});
