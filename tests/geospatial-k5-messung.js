'use strict';
const G=require('../karte-geometrie'),M=require('../karte-messung'),R=require('../karte-v2-renderer');
let n=0;const ck=(x,msg)=>{n++;if(!x)throw Error('assert '+n+' '+msg);};
const eq=(a,b,msg)=>ck(JSON.stringify(a)===JSON.stringify(b),msg);
const near=(a,b,t,msg)=>ck(Number.isFinite(a)&&Math.abs(a-b)<=t,msg+' '+a+' vs '+b);
const make=(mod,p)=>{let s=M.start(mod).messung;for(const ll of p){const r=M.punkt(s,ll);ck(r.ok,'point '+mod);s=r.messung;}return s;};
const R0=G.grenzen.R,D=Math.PI/180,one=R0*D;
let s=make('strecke',[[0,0],[0,1],[1,1]]),a=M.auswerten(s);
ck(a.ok,'path valid');near(a.werte.gesamt,2*one,1e-6,'sum');near(a.werte.abschnitte[0],one,1e-6,'leg A');near(a.werte.abschnitte[1],one,1e-6,'leg B');
ck(M.text(s).includes('222 km')&&!/Straße|Fahrzeit/.test(M.text(s)),'measurement only');
const done=M.abschliessen(s).messung;ck(done.fertig&&Object.isFrozen(done)&&Object.isFrozen(done.punkte[0]),'immutable finished');
ck(!M.punkt(done,[2,1]).ok,'no accidental append');eq(M.zurueck(done).messung.punkte,[[0,0],[0,1]],'undo completed');ck(!M.zurueck(done).messung.fertig,'undo reopens');
eq(s.punkte,[[0,0],[0,1],[1,1]],'original immutable');
s=make('strecke',[[0,179],[0,-179]]);a=M.auswerten(s);near(a.werte.gesamt,2*one,1e-6,'antimeridian exact');const line=a.geometrien.at(-1).coordinates;near(line.at(-1)[0],181,1e-9,'unwrapped endpoint');ck(line.every((p,i)=>!i||Math.abs(p[0]-line[i-1][0])<1),'continuous minor arc');
const samples=G.messPfad([[60,10],[60,14]]);ck(samples.ok&&samples.linie.coordinates.length>4,'long arc sampled');ck(samples.linie.coordinates.some(p=>p[1]>60),'great circle bulge');
for(let i=1;i<samples.linie.coordinates.length;i++){const ll=samples.linie.coordinates.slice(i-1,i+1).map(p=>[p[1],p[0]]);ck(G.laenge(ll)<=G.grenzen.STEP+1e-6,'sample spacing');}
for(const p of [[[0,0],[0,0]],[[0,0],[0,180]],[[85,0],[85,180]],[[0,0],[0,179],[0,0],[0,179]],[[0,0],[0,179],[0,0],[0,179],[0,0]]]){
 a=M.auswerten(make('strecke',p));ck(!a.ok,'reject ambiguous/polar/oversize');ck(a.geometrien.every(g=>g.type==='Point'),'no invented path');
}
s=make('flaeche',[[0,0],[0,1],[1,0]]);a=M.auswerten(s);ck(a.ok,'area valid');
near(a.werte.flaeche,2*R0*R0*Math.atan(Math.tan(D/2)**2),.01,'spherical triangle area');
near(a.werte.umfang,R0*(2*D+Math.acos(Math.cos(D)**2)),.00001,'spherical perimeter');
eq(a.geometrien.at(-1),G.ring(G.normalisieren({geometrie:{v:1,typ:'polygon',punkte:s.punkte}}).geometrie),'same canonical ring');
for(const p of [[[0,0],[0,1]],[[0,0],[1,1],[0,1],[1,0]],[[0,179],[1,-179],[0,-179]],[[0,0],[0,5],[1,0]]]){
 const v=make('flaeche',p),a=M.auswerten(v);ck(!a.ok&&!M.abschliessen(v).ok,'invalid area cannot finish');ck(!a.geometrien.some(g=>g.type==='Polygon'),'no bogus fill');
}
s=make('radius',[[0,0],[0,1]]);a=M.auswerten(s);ck(a.ok,'radius valid');near(a.werte.radius,one,1e-6,'radius distance');near(a.werte.flaeche,4*Math.PI*R0*R0*Math.sin(D/2)**2,.01,'circle area');near(a.werte.umfang,2*Math.PI*R0*Math.sin(D),.000001,'circle circumference');
ck(!M.punkt(s,[0,2]).ok,'radius point limit');ck(!M.auswerten(make('radius',[[0,0],[0,10]])).ok,'radius too large');ck(!M.auswerten(make('radius',[[85,0],[84.9,0]])).ok,'circle polar bound');
s=make('winkel',[[1,0],[0,0]]);a=M.auswerten(s);near(a.werte.peilung,180,1e-9,'south');ck(a.werte.winkel===undefined&&M.abschliessen(s).ok,'bearing only');
s=M.punkt(s,[0,1]).messung;a=M.auswerten(s);near(a.werte.winkel,90,1e-9,'angle at B');near(a.werte.peilung,180,1e-9,'bearing distinct');ck(M.text(s).includes('Winkel bei B: 90°'),'angle text');
s=make('koordinaten',[[52.123456789,-13.987654321]]);a=M.auswerten(s);eq(a.werte.koordinaten,[52.123456789,-13.987654321],'raw coordinates');ck(M.text(s).includes('52,1234568')&&!M.punkt(s,[0,0]).ok,'coordinate formatting/limit');
ck(!M.start('toString').ok&&!M.start('unknown').ok,'mode whitelist');
for(const p of [[null,0],['0',0],[86,0],[0,181],[0,0,0],[]])ck(!M.punkt(M.start('strecke').messung,p).ok,'strict point');
ck(!M.auswerten({modus:'strecke',punkte:[[0,0]],fertig:'no'}).ok,'malformed state');
ck(!M.abschliessen(M.start('strecke').messung).ok,'empty');
eq(M.dist(1234.567),'1,23 km','length formatting');eq(M.area(12345),'1,23 ha','ha formatting');eq(M.area(1234567),'1,23 km²','km² formatting');
let max=M.start('strecke').messung;for(let i=0;i<256;i++)max=M.punkt(max,[0,i*.001]).messung;ck(max.punkte.length===256&&!M.punkt(max,[0,.3]).ok,'bounded input');
ck(M.auswerten(max).ok,'max local path');
const model={marker:[],zonen:[],kanten:[]},before=JSON.stringify(model),poly=make('flaeche',[[0,0],[0,.01],[.01,0]]);
const v=R.daten(model,{messung:poly}),geo=M.auswerten(poly).geometrien;
eq(v.quellen.mess.features.map(x=>x.geometry),geo,'V2 same geometries');ck(v.treffer.size===0&&v.quellen.mess.features.every(f=>Object.keys(f.properties).length===0),'no hit/metadata');eq(JSON.stringify(model),before,'model unchanged');
eq(R.daten(model,{mess:[[0,0],[0,1]]}).quellen.mess.features.length,3,'legacy two points unchanged');
eq(R.daten(model,{}).quellen.mess.features,[],'clear');
const invalid=make('flaeche',[[0,0],[1,1],[0,1],[1,0]]);
ck(R.daten(model,{messung:invalid}).quellen.mess.features.every(f=>f.geometry.type!=='Polygon'),'V2 no invalid area');
{
 const fs=require('node:fs'),path=require('node:path');
 const src=fs.readFileSync(path.join(__dirname,'..','karte-modul.js'),'utf8'),start=src.indexOf('function karteMessungSVG('),end=src.indexOf('function zeichneKarte(',start);
 ck(start>=0&&end>start,'SVG helper found');
 const draw=new Function('KARTE_MESSUNG','KW','s',src.slice(start,end)+';return karteMessungSVG;')(M,1000,(tag,attrs,...children)=>({tag,attrs,children}));
 const P={px:x=>x*10,py:y=>-y*10,lon:()=>0};
 const svg=draw(poly,P);
 ck(svg.attrs.style==='pointer-events:none','SVG noninteractive');
 eq(svg.children.length,geo.length,'SVG same geometry count');
 ck(svg.children.at(-1).tag==='path'&&svg.children.at(-1).attrs.d.endsWith(' Z'),'SVG closed polygon');
 ck(!draw(invalid,P).children.some(n=>n.attrs.d?.endsWith(' Z')),'SVG no invalid fill');
 eq(draw(null,P),null,'SVG clear');
}
{
 const fs=require('node:fs'),path=require('node:path');
 const src=fs.readFileSync(path.join(__dirname,'..','karte-modul.js'),'utf8'),start=src.indexOf('function karteMessungVerwerfen('),end=src.indexOf('function karteMessungWahl(',start);
 ck(start>=0&&end>start,'controller found');
 // Actual controller uses marker registry and immutable kernel; fake only UI and session boundaries.
 const K={},VIEW={karte:K},STATE={ui:{modul:'karte'}};
 let locked=false,markers=[{id:'SI-001',key:'A',ll:[52,13]},{id:'SI-001',key:'B',ll:[53,14]}];
 const factory=new Function('VIEW','STATE','APP_BEREIT','document','Zugang','KARTE_MESSUNG','karteMarker','karteMarkerFinden','karteMarkerSchluessel','karteEntwurfVerwerfen','karteWerkzeugAktualisieren','renderModule','karteMessungAnzeige','karteRendererDatenAktualisieren','let K5_FREMDSTAND=false,K5_FREMDSPERRE=false;'+src.slice(start,end)+';return {karteMessungStart,karteMessungAktuell,karteMessungAktiv,karteMessungKlick,karteMessungAktion,karteMessungVerwerfen,fremdstand(hart){K5_FREMDSTAND=true;K5_FREMDSPERRE=hart;}};');
 const find=(id,key,list=markers)=>{const a=list.filter(m=>m.id===id&&(!key||m.key===key));return a.length===1?a[0]:null;};
 const api=factory(VIEW,STATE,true,{body:{classList:{contains:()=>locked}}},{beendet:()=>false},M,()=>markers,find,m=>m.key,()=>{K.formEditor=null;},()=>true,()=>{},()=>{},()=>{});
 ck(api.karteMessungStart('strecke'),'start');let e=K.messErweitert;
 ck(!api.karteMessungKlick(e,{markerId:'SI-001',ll:[0,0]}),'ambiguous snap not free point');
 eq(e.messung.punkte,[],'no stale point');
 ck(api.karteMessungKlick(e,{markerId:'SI-001',markerKey:'A',ll:[0,0]}),'identity snap');
 eq(e.messung.punkte,[[52,13]],'true position');
 ck(api.karteMessungKlick(e,{ll:[52.01,13.01]}),'free point');
 ck(api.karteMessungAktion(e,'fertig')&&!api.karteMessungAktiv(),'finish');
 ck(!api.karteMessungKlick(e,{ll:[52.02,13.02]}),'finished no append');
 ck(api.karteMessungAktion(e,'zurueck')&&api.karteMessungAktiv(),'undo reopens');
 eq(e.refs,[{id:'SI-001',key:'A'}],'undo aligned provenance');
 markers=markers.slice(1);eq(api.karteMessungAktuell(),null,'revoked exact marker, same number remains');
 ck(!api.karteMessungAktion(e,'loeschen'),'stale callback');
 ck(api.karteMessungStart('koordinaten'),'new mode');e=K.messErweitert;
 ck(api.karteMessungKlick(e,{markerId:'SI-001',markerKey:'B',ll:[0,0]}),'snap B');
 markers=[{...markers[0],ll:[53,14.01]}];eq(api.karteMessungAktuell(),null,'position changed');
 ck(api.karteMessungStart('koordinaten'),'start free');e=K.messErweitert;ck(api.karteMessungKlick(e,{ll:[1,1]}),'free');
 locked=true;eq(api.karteMessungAktuell(),null,'session lock');locked=false;
 ck(api.karteMessungStart('radius'),'restart');STATE.ui.modul='dossier';eq(api.karteMessungAktuell(),null,'module exit');
 STATE.ui.modul='karte';
 ck(api.karteMessungStart('strecke'),'start before shared foreign write');e=K.messErweitert;
 ck(api.karteMessungKlick(e,{ll:[52,13]}),'first point before shared write');
 api.fremdstand(false);
 ck(api.karteMessungAktuell()===e,'ordinary shared foreign write preserves active measurement');
 ck(api.karteMessungKlick(e,{ll:[52.01,13.01]}),'continue after shared write');
 ck(api.karteMessungStart('radius'),'new measurement allowed after ordinary shared write');
 e=K.messErweitert;
 api.fremdstand(true);
 eq(api.karteMessungAktuell(),null,'hard foreign access revokes active measurement');
 ck(!api.karteMessungStart('strecke'),'hard foreign access denies new measurement');
 ck(!api.karteMessungKlick(e,{ll:[52,13]}),'revoked callback cannot add point');
}
// Delayed style.load reproduces the real initial toolbar race. The
// readiness signal is a renderer contract, not a periodic polling timer.
{
 const handlers=new Map(),sources=new Map(),layers=new Map(),images=new Set(),events=[];
 let loaded=false;
 const map={on:(e,f)=>handlers.set(e,f),off:e=>handlers.delete(e),
  isStyleLoaded:()=>loaded,getSource:k=>sources.get(k),getLayer:k=>layers.get(k),hasImage:k=>images.has(k),
  addSource:(k,v)=>sources.set(k,{data:v.data,setData(data){this.data=data;}}),addLayer:l=>layers.set(l.id,l),addImage:k=>images.add(k),
  removeSource:k=>sources.delete(k),removeLayer:k=>layers.delete(k),removeImage:k=>images.delete(k),setFilter:()=>{},
  setStyle:()=>{loaded=false;sources.clear();layers.clear();images.clear();}};
 const a=R.adapter(map,{onReadinessChange:ready=>events.push(ready)});
 ck(!a.ready(),'initial style pending');eq(events,[],'no premature readiness');
 a.setData({marker:[],zonen:[],kanten:[]},{messung:M.punkt(M.start('koordinaten').messung,[52,13]).messung});
 loaded=true;handlers.get('style.load')();
 ck(a.ready(),'style load installs layers');eq(events,[true],'positive readiness edge');
 eq(sources.get('shadow-v2-mess').data.features[0].geometry.coordinates,[13,52],'pending snapshot retained');
 a.setStyle({version:8,sources:{},layers:[]});ck(!a.ready(),'style switch not ready');eq(events,[true,false],'negative readiness edge');
 loaded=true;handlers.get('style.load')();ck(a.ready(),'new style ready');eq(events,[true,false,true],'repeated positive edge');
 const old=handlers.get('style.load');a.unmount();old();
 ck(!a.ready()&&!handlers.has('style.load'),'unmounted cannot install');eq(events,[true,false,true],'no detached event');
}
// Same generated state can share a frozen analytical result safely.
{
 const s=M.punkt(M.punkt(M.punkt(M.start('flaeche').messung,[52,13]).messung,[52,13.01]).messung,[52.01,13]).messung;
 const a=M.auswerten(s);
 ck(a.ok&&a===M.auswerten(s),'immutable state result reused');
 ck(Object.isFrozen(a)&&Object.isFrozen(a.werte)&&Object.isFrozen(a.geometrien[0].coordinates),'deep frozen result');
 const before=JSON.stringify(a);
 try{a.werte.flaeche=0;}catch(e){}
 try{a.geometrien[0].coordinates[0]=0;}catch(e){}
 eq(JSON.stringify(M.auswerten(s)),before,'cache cannot be poisoned');
 const undo=M.zurueck(s).messung;ck(M.auswerten(undo)!==a&&!M.auswerten(undo).ok,'new state independent');
 const copy={modus:'koordinaten',punkte:[[52,13]],fertig:false};
 const old=M.auswerten(copy);copy.punkte[0][0]=53;
 eq(M.auswerten(copy).werte.koordinaten,[53,13],'foreign mutable inputs not cached');
 eq(old.werte.koordinaten,[52,13],'old external result detached');
 const shallow=Object.freeze({modus:'koordinaten',punkte:[[52,13]],fertig:false});
 M.auswerten(shallow);shallow.punkte[0][0]=54;
 eq(M.auswerten(shallow).werte.koordinaten,[54,13],'shallow frozen foreign state not cached');
 ck(!M.auswerten(null).ok&&!M.auswerten(1).ok,'invalid inputs remain safe');
 const Rv=R.daten({marker:[],zonen:[],kanten:[]},{messung:s});
 eq(Rv.quellen.mess.features.map(f=>f.geometry),a.geometrien,'frozen result accepted by renderer');
}
{
 const cases=[[[0,179],[0,-179]],[[0,-179],[0,179]],[[10,179],[10,-180],[10,-179]],[[10,-179],[10,180],[10,179]],[[10,179],[10,-179],[11,179]]];
 for(const p of cases){
  const s=make('strecke',p),a=M.auswerten(s),raw=JSON.stringify(a),geo=M.renderGeometrien(s);
  ck(a.ok,'valid seam measurement');
  const legs=geo.filter(g=>g.type==='LineString');
  ck(legs.length>=2,'seam split into fragments');
  ck(legs.every(l=>l.coordinates.length>=2&&l.coordinates.every((v,i)=>v[0]>=-180&&v[0]<=180&&(!i||Math.abs(v[0]-l.coordinates[i-1][0])<180))),'canonical local fragments');
  for(let i=1;i<legs.length;i++){
   const x=legs[i-1].coordinates.at(-1),y=legs[i].coordinates[0];
   near(Math.abs(x[0]-y[0]),360,1e-8,'opposite seam edges');near(x[1],y[1],1e-9,'same seam latitude');
  }
  eq(JSON.stringify(M.auswerten(s)),raw,'render split never changes measurement');
  ck(M.renderGeometrien(s)===geo&&Object.isFrozen(geo),'bounded cached presentation');
  eq(R.daten({marker:[],zonen:[],kanten:[]},{messung:s}).quellen.mess.features.map(f=>f.geometry),geo,'V2 uses fragments');
 }
 const fs=require('node:fs'),path=require('node:path');
 const src=fs.readFileSync(path.join(__dirname,'..','karte-modul.js'),'utf8'),start=src.indexOf('function karteMessungSVG('),end=src.indexOf('function zeichneKarte(',start);
 const draw=new Function('KARTE_MESSUNG','KW','s',src.slice(start,end)+';return karteMessungSVG;')(M,1000,(tag,attrs,...children)=>({tag,attrs,children}));
 const s=make('strecke',[[0,179],[0,-179]]);
 const svg=draw(s,{px:x=>x,py:y=>-y,lon:()=>0}),paths=svg.children.filter(x=>x.tag==='path');
 ck(paths.length===2,'SVG no world-spanning path');
 for(const p of paths){
  const xx=Array.from(p.attrs.d.matchAll(/[ML](-?[\d.]+) /g),m=>Number(m[1]));
  ck(xx.length>=2&&Math.max(...xx)-Math.min(...xx)<=1.0000001,'SVG each fragment local');
 }
 const same=draw(s,{px:x=>x,py:y=>-y,lon:()=>180}).children.filter(x=>x.tag==='path');
 ck(same.every(p=>Array.from(p.attrs.d.matchAll(/[ML](-?[\d.]+) /g),m=>Number(m[1])).every(x=>x>=179&&x<=181)),'SVG adjacent at centered seam');
}
console.log('OK: K5d Messvertrag '+n+' assertions');
