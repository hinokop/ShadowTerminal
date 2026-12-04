/* K5d-1: local, transient measurement contract. No DOM, I/O, profile,
   timestamps, routing, IDs or snap authorization. Caller owns live access. */
(function(root,factory){
 'use strict';
 const api=factory(typeof module!=='undefined'&&module.exports?require('./karte-geometrie'):root.KARTE_GEOMETRIE);
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.KARTE_MESSUNG=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(G){
 'use strict';
 const {MAXPTS,MAXLAT,MAXR}=G.grenzen;
 const modi=Object.freeze({strecke:MAXPTS,flaeche:MAXPTS,radius:2,winkel:3,koordinaten:1});
 const hat=m=>Object.prototype.hasOwnProperty.call(modi,m);
 const llOk=x=>Array.isArray(x)&&x.length===2&&x.every(Number.isFinite)&&Math.abs(x[0])<=MAXLAT&&Math.abs(x[1])<=180;
 const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
 const fail=grund=>({ok:false,grund});
 const eigen=new WeakSet(),cache=new WeakMap();
 const state=(modus,punkte=[],fertig=false)=>{
  const s=freeze({modus,punkte:punkte.map(p=>p.slice()),fertig});
  eigen.add(s);return s;
 };
 function gueltig(s){return !!s&&hat(s.modus)&&Array.isArray(s.punkte)&&s.punkte.length<=modi[s.modus]&&s.punkte.every(llOk)&&typeof s.fertig==='boolean';}
 function start(modus){return hat(modus)?{ok:true,messung:state(modus)}:fail('Messmodus unbekannt');}
 function punkt(s,ll){
  if(!gueltig(s)||s.fertig)return fail('Keine aktive Messung');
  if(!llOk(ll))return fail('Messkoordinaten ungültig');
  if(s.punkte.length>=modi[s.modus])return fail('Punktgrenze erreicht; abschließen oder letzten Punkt zurücknehmen');
  return {ok:true,messung:state(s.modus,s.punkte.concat([ll]))};
 }
 function zurueck(s){
  if(!gueltig(s))return fail('Keine Messung');
  return {ok:true,messung:state(s.modus,s.punkte.slice(0,-1))};
 }
 // Returns raw, unrounded metrics and renderer geometries, including
 // partial points/paths, but never a filled invalid area or radius.
 // No metadata or persistent feature key enters these geometries.
 function auswerten(s){
  if(eigen.has(s)){
   if(cache.has(s))return cache.get(s);
   const a=freeze(berechnen(s));cache.set(s,a);return a;
  }
  return berechnen(s);
 }
 function berechnen(s){
  if(!gueltig(s))return {...fail('Messung ungültig'),werte:{},geometrien:[]};
  const p=s.punkte,mod=s.modus,werte={},geometrien=p.map(ll=>({type:'Point',coordinates:[ll[1],ll[0]]}));
  const bad=grund=>({ok:false,grund,werte,geometrien});
  const good=()=>({ok:true,werte,geometrien});
  if(!p.length)return bad('Ersten Messpunkt wählen.');
  if(mod==='koordinaten'){
   werte.koordinaten=p[0].slice();return good();
  }
  if(p.length<2)return bad('Zweiten Messpunkt wählen.');
  const pfad=G.messPfad(p);
  if(!pfad.ok)return bad(pfad.grund);
  geometrien.push(pfad.linie);
  if(mod==='strecke'){
   werte.abschnitte=pfad.abschnitte;werte.gesamt=pfad.gesamt;return good();
  }
  if(mod==='winkel'){
   // For two points show initial bearing A -> B. With three points
   // the angle is at B; retain the initial bearing as a separate value.
   const peilung=G.peilung(p[0],p[1]);if(peilung===null)return bad('Peilung nicht eindeutig');
   werte.peilung=peilung;
   if(p.length===3){
    const winkel=G.winkel(p[0],p[1],p[2]);if(winkel===null)return bad('Winkel nicht eindeutig');
    werte.winkel=winkel;
   }
   return good();
  }
  let n;
  if(mod==='radius'){
   const radius=pfad.gesamt;
   if(radius<1||radius>MAXR)return bad('Radius außerhalb 1–1 000 000 m');
   n=G.normalisieren({ll:p[0],r:radius});
   if(!n.ok)return bad(n.grund);
   werte.radius=radius;
  }else{
   if(p.length<3)return bad('Mindestens drei Eckpunkte für eine Fläche wählen.');
   n=G.normalisieren({geometrie:{v:1,typ:'polygon',punkte:p}});
   if(!n.ok)return bad(n.grund);
   // Valid polygon boundary is the canonical geodesic ring, not an
   // additional open path along the unrounded input vertices.
   geometrien.pop();
  }
  Object.assign(werte,G.masse(n.geometrie));geometrien.push(G.ring(n.geometrie));return good();
 }
 function abschliessen(s){
  if(!gueltig(s))return fail('Keine Messung');
  const a=auswerten(s);
  return a.ok?{ok:true,messung:state(s.modus,s.punkte,true)}:fail(a.grund);
 }
 // Display formatting only. Three significant digits, appropriate
 // units, exact stored values unaffected. No estimated road/time values.
 const zahl=x=>Number(x.toPrecision(3)).toString().replace('.',',');
 const dist=x=>zahl(x>=1000?x/1000:x)+' '+(x>=1000?'km':'m');
 const area=x=>x>=1e6?zahl(x/1e6)+' km²':x>=1e4?zahl(x/1e4)+' ha':zahl(x)+' m²';
 const bearing=x=>zahl(Number(x.toPrecision(3))===360?0:x)+'°';
 function text(s){
  const a=auswerten(s);if(!a.ok)return a.grund;
  const w=a.werte;
  if(s.modus==='strecke')return 'Gesamt: '+dist(w.gesamt)+' · '+w.abschnitte.length+' Abschnitt'+(w.abschnitte.length===1?'':'e');
  if(s.modus==='flaeche')return 'Fläche: '+area(w.flaeche)+' · Umfang: '+dist(w.umfang);
  if(s.modus==='radius')return 'Radius: '+dist(w.radius)+' · Fläche: '+area(w.flaeche)+' · Umfang: '+dist(w.umfang);
  if(s.modus==='winkel')return 'Peilung A→B: '+bearing(w.peilung)+(w.winkel===undefined?'':' · Winkel bei B: '+zahl(w.winkel)+'°');
  return 'Breite: '+w.koordinaten[0].toFixed(7).replace('.',',')+'° · Länge: '+w.koordinaten[1].toFixed(7).replace('.',',')+'°';
 }
 return Object.freeze({start,punkt,zurueck,abschliessen,auswerten,text,dist,area,modi});
});
