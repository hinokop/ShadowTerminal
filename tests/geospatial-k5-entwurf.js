'use strict';
const G=require('../karte-geometrie'),P=require('../karte-geometrie-profil'),D=require('../karte-geometrie-entwurf'),R=require('../karte-v2-renderer');
let n=0;
function ck(x,msg){n++;if(!x)throw new Error('assert '+n+' '+msg);}
function eq(a,b,msg){ck(JSON.stringify(a)===JSON.stringify(b),msg);}
function step(d,a){const r=D.schritt(d,a);ck(r.ok,'step '+a.art);return r.entwurf;}
const x=[52.5,13.4],y=[52.51,13.41],z=[52.51,13.4];
let d=D.anlegen('kreis').entwurf;ck(!D.auftrag(d).ok,'empty');
d=step(d,{art:'klick',ll:x});ck(!D.auftrag(d).ok,'center only');
d=step(d,{art:'klick',ll:y});ck(D.pruefen(d).ok,'radius by map');
eq(D.auftrag(d).aktion.form,{ll:x,r:G.laenge([x,y])},'canonical circle');
ck(Object.isFrozen(d)&&Object.isFrozen(d.punkte[0]),'immutable');
d=step(d,{art:'radius',radius:321});eq(D.auftrag(d).aktion.form.r,321,'numeric radius');
d=step(d,{art:'zurueck'});eq(d.radius,G.laenge([x,y]),'undo');
for(const radius of [0,-1,Infinity,NaN,'200',1000001])ck(!D.schritt(d,{art:'radius',radius}).ok,'reject radius');
for(const ll of [[0,181],[86,0],[null,0],['52',13],[1,2,3]])ck(!D.schritt(d,{art:'klick',ll}).ok,'reject coordinates');
let rect=D.anlegen('rechteck').entwurf;
rect=step(rect,{art:'klick',ll:y});rect=step(rect,{art:'klick',ll:x});
eq(rect.punkte,[y,x],'draft click order');
eq(D.auftrag(rect).aktion.form.geometrie.ecken,[x,y],'canonical save order');
ck(!D.schritt(rect,{art:'klick',ll:z}).ok,'rectangle limit');
const view=D.vorschau(rect);view.punkte[0][0]=0;eq(rect.punkte,[y,x],'preview detached');
let poly=D.anlegen('polygon').entwurf;
for(const ll of [x,y,z])poly=step(poly,{art:'klick',ll});
ck(D.auftrag(poly).ok,'triangle');
let invalid=step(poly,{art:'punkt',index:2,ll:x});ck(!D.auftrag(invalid).ok,'duplicate');
eq(D.vorschau(invalid).form,null,'invalid no fill');
invalid=step(invalid,{art:'zurueck'});eq(invalid.punkte,poly.punkte,'restore');
poly=step(poly,{art:'einfuegen',index:1,ll:[52.5,13.41]});ck(D.auftrag(poly).ok,'insert');
poly=step(poly,{art:'entfernen',index:1});eq(poly.punkte,[x,y,z],'remove');
const original={id:'ZO-004',name:'PRIVATE',dossier:'P-001',notiz:'SECRET',geometrie:D.auftrag(poly).aktion.form.geometrie,ll:[0,0]};
const raw=JSON.stringify(original),edited=D.bearbeiten(original).entwurf;
eq(JSON.stringify(original),raw,'source unchanged');
eq(D.auftrag(edited).aktion.revision,P.zoneRevision(original),'full revision');
eq(D.auftrag(edited).aktion.id,original.id,'target id');
ck(!JSON.stringify(D.vorschau(edited)).includes('PRIVATE')&&!JSON.stringify(D.vorschau(edited)).includes('ZO-004'),'preview no metadata');
const profile={v:2,zonen:[original],gesperrt:[],seq:{zone:4}};
let plan=P.zoneVorbereiten(profile,D.auftrag(edited).aktion,{v2:true,zeit:'2026-12-03T00:00:00Z'});
ck(plan.ok&&plan.status==='unveraendert','unchanged edit');
const changed=step(edited,{art:'punkt',index:1,ll:[52.52,13.41]});
plan=P.zoneVorbereiten(profile,D.auftrag(changed).aktion,{v2:true,zeit:'2026-12-03T00:00:00Z'});
ck(plan.ok&&plan.profil.zonen[0].notiz==='SECRET','metadata preserved');
ck(!P.zoneVorbereiten({...profile,zonen:[{...original,notiz:'new'}]},D.auftrag(changed).aktion,{v2:true,zeit:'2026-12-03T00:00:00Z'}).ok,'stale full revision rejected');
ck(!P.zoneVorbereiten({...profile,gesperrt:['P-001']},D.auftrag(changed).aktion,{v2:true,zeit:'2026-12-03T00:00:00Z'}).ok,'locked target rejected');
ck(!D.bearbeiten({id:'ZO-005',ll:[0,0],r:'200'}).ok,'invalid legacy');
let many=D.anlegen('polygon').entwurf;
for(let i=0;i<256;i++)many=step(many,{art:'klick',ll:[52+i*.00001,13]});
eq(many.verlauf.length,32,'bounded undo');
ck(!D.schritt(many,{art:'klick',ll:y}).ok,'max points');
const model={marker:[],zonen:[{...original,renderKey:'zone:4'}],kanten:[]},before=JSON.stringify(model);
const render=R.daten(model,{entwurf:D.vorschau(edited)});
eq(render.quellen.entwurf.features[0].geometry,D.pruefen(edited).ring,'same geometry ring');
eq(render.treffer.size,1,'no preview hit');
ck(render.quellen.entwurf.features.every(f=>Object.keys(f.properties).length===0),'no metadata');
eq(JSON.stringify(model),before,'renderer no mutation');
eq(R.daten(model,{entwurf:D.vorschau(invalid)}).treffer.size,1,'preview registry isolated');
eq(R.daten(model,{}).quellen.entwurf.features,[],'clear preview');
// Execute the actual production gesture factory with a controlled
// pointer surface. Revocation may synchronously cancel the same gesture.
{
 const fs=require('node:fs'),path=require('node:path');
 const src=fs.readFileSync(path.join(__dirname,'..','karte-modul.js'),'utf8');
 const start=src.indexOf('function karteEntwurfDragFabrik('),end=src.indexOf('function karteEntwurfGueltig(',start);
 ck(start>=0&&end>start,'production drag factory found');
 const handlers=new Map(),win=new Map();let cap=null,raf=null,redraws=0,revoked=false,e;
 const surface={addEventListener:(k,f)=>handlers.set(k,f),removeEventListener:k=>handlers.delete(k),setPointerCapture:p=>cap=p,hasPointerCapture:p=>cap===p,releasePointerCapture:()=>{cap=null;}};
 let base=D.anlegen('rechteck').entwurf;
 for(const ll of [[52,13],[52.01,13.01]])base=D.schritt(base,{art:'klick',ll}).entwurf;
 e={draft:base,index:0,busy:false};
 const make=new Function('KARTE_GEOMETRIE_ENTWURF','karteEntwurfAktuell','karteEntwurfAnzeige','karteEntwurfAktualisieren','karteRendererDatenAktualisieren','requestAnimationFrame','cancelAnimationFrame','window',src.slice(start,end)+';return karteEntwurfDragFabrik;');
 const factory=make(D,()=>{if(revoked){e?.drag?.cancel();return null;}return e;},()=>{},()=>redraws++,()=>redraws++,f=>{raf=f;return 1},()=>{raf=null},{addEventListener:(k,f)=>win.set(k,f),removeEventListener:k=>win.delete(k)});
 const ctrl=factory(surface,{aktiv:()=>true,akzeptiert:()=>true,project:ll=>[ll[1]*10000,ll[0]*10000],unproject:xy=>[xy[1]/10000,xy[0]/10000]});
 const ev=(k,x,y,extra={})=>{let stopped=false;handlers.get(k)?.({clientX:x,clientY:y,pointerId:1,pointerType:'mouse',button:0,isPrimary:true,preventDefault(){},stopImmediatePropagation(){stopped=true},...extra});return stopped;};
 ck(!ev('pointerdown',0,0),'ordinary click untouched');
 ck(ev('pointerdown',130100,520100)&&cap===1,'grip capture');
 ev('pointermove',130110,520110);ev('pointermove',130120,520120);
 ck(e.draft===base&&e.drag.candidate.verlauf.length===base.verlauf.length+1&&!!raf,'detached candidate and one undo');
 ev('pointerup',130120,520120);
 ck(!e.drag&&cap===null&&raf===null&&e.draft.verlauf.length===base.verlauf.length+1,'release and one undo');
 ck(ev('click',130120,520120),'gesture click consumed');
 const old=e.draft;
 ck(ev('pointerdown',130120,520120),'new drag');ev('pointermove',130140,520140);ev('pointercancel',130140,520140);
 ck(e.draft===old&&!e.drag&&cap===null,'pointercancel no edit');
 ck(ev('pointerdown',130120,520120),'revocable drag');revoked=true;ev('pointermove',130140,520140);
 ck(!e.drag&&cap===null&&e.draft===old,'revocation in move');
 revoked=false;ck(ev('pointerdown',130120,520120),'revocable frame');ev('pointermove',130140,520140);
 revoked=true;const pending=raf;pending();
 ck(!e.drag&&cap===null&&e.draft===old,'revocation in frame');
 revoked=false;ck(!ev('pointerdown',130120,520120,{pointerType:'touch'}),'touch not hijacked');
 ck(ev('pointerdown',130120,520120),'dispose gesture');ctrl.dispose();
 ck(!e.drag&&cap===null&&handlers.size===0&&win.size===0,'dispose releases all handlers');
}
// Real coordinate conversion with a simulated affine screen matrix.
// Includes letterboxing and nonuniform scaling, invalid and absent matrix.
{
 const fs=require('node:fs'),path=require('node:path');
 const src=fs.readFileSync(path.join(__dirname,'..','karte-modul.js'),'utf8');
 const start=src.indexOf('function karteEntwurfSVGKoordinaten('),end=src.indexOf('function karteEntwurfSVG(',start);
 ck(start>=0&&end>start,'SVG conversion found');
 class Point{constructor(x,y){this.x=x;this.y=y;}matrixTransform(m){return {x:this.x*m.a+this.y*m.c+m.e,y:this.x*m.b+this.y*m.d+m.f};}}
 const mx={a:1.5,b:0,c:0,d:2,e:31,f:57,inverse:()=>({a:2/3,b:0,c:0,d:.5,e:-31*2/3,f:-57*.5})};
 const conv=new Function('DOMPoint',src.slice(start,end)+';return karteEntwurfSVGKoordinaten;')(Point),svg={getScreenCTM:()=>mx};
 eq(conv(svg,[20,30],false),[61,117],'screen matrix');
 const back=conv(svg,[61,117],true);ck(Math.abs(back[0]-20)<1e-10&&Math.abs(back[1]-30)<1e-10,'inverse matrix');
 eq(conv(svg,[NaN,30],true),null,'reject nonfinite');
 eq(conv({getScreenCTM:()=>null},[0,0],true),null,'detached');
 eq(conv({getScreenCTM:()=>({...mx,inverse(){throw Error('singular');}})},[0,0],true),null,'singular');
}
// K5f: repeated calculations may reuse immutable internal drafts only.
// Load the actual module factory against a counting geometry boundary,
// not a mocked validation result. No wall-clock threshold in CI.
{
 const fs=require('node:fs'),path=require('node:path');
 const src=fs.readFileSync(path.join(__dirname,'..','karte-geometrie-entwurf.js'),'utf8');
 let calls=0;
 const geom={...G,normalisieren(z){calls++;return G.normalisieren(z);}};
 const mod={exports:{}};
 new Function('module','exports','require',src)(mod,mod.exports,k=>k.endsWith('profil')?P:geom);
 const C=mod.exports;
 let d=C.anlegen('polygon').entwurf;
 for(let i=0;i<256;i++){
  const phi=2*Math.PI*i/256;
  d=C.schritt(d,{art:'klick',ll:[52.5+.05*Math.sin(phi),13.4+.08*Math.cos(phi)]}).entwurf;
 }
 const initial=C.pruefen(d);ck(initial.ok,'valid max-size polygon');
 const baseline=JSON.stringify(initial);
 const startCalls=calls;
 for(let i=0;i<12;i++){
  eq(C.pruefen(d),initial,'cached evaluation matches original');
  eq(C.vorschau(d).form,initial.form,'cached preview');
  eq(C.auftrag(d).aktion.form,initial.form,'cached commit form');
 }
 eq(calls,startCalls,'no duplicate validation of same immutable draft');
 const leaked=C.pruefen(d);leaked.form.geometrie.punkte[0][0]=0;
 leaked.ring.coordinates[0][0][0]=0;leaked.masse.flaeche=0;
 const preview=C.vorschau(d);preview.form.geometrie.punkte[0][0]=0;preview.punkte[0][0]=0;
 const action=C.auftrag(d);action.aktion.form.geometrie.punkte[0][0]=0;
 eq(JSON.stringify(C.pruefen(d)),baseline,'mutating detached results cannot poison cache');
 const invalid=C.schritt(d,{art:'punkt',index:0,ll:d.punkte[1]}).entwurf;
 const prev=calls;ck(!C.pruefen(invalid).ok,'new invalid successor checked');
 eq(C.vorschau(invalid).form,null,'invalid successor no fill');
 ck(!C.auftrag(invalid).ok,'invalid successor cannot save');eq(calls,prev+1,'invalid result cached');
 const undo=C.schritt(invalid,{art:'zurueck'}).entwurf;
 const prevUndo=calls;eq(C.pruefen(undo),initial,'undo restores geometry');eq(calls,prevUndo+1,'new undo state validated');
 ck(C.auftrag(undo).ok,'undo save');eq(calls,prevUndo+1,'undo result cached');
 const ext=JSON.parse(JSON.stringify(d));
 const externalBefore=calls;ck(C.pruefen(ext).ok,'foreign draft accepted for evaluation');
 ext.punkte[0]=ext.punkte[1].slice();
 ck(!C.pruefen(ext).ok,'foreign mutation not cached');eq(calls,externalBefore+2,'foreign draft always revalidated');
 const shallow=Object.freeze({...JSON.parse(JSON.stringify(d))});
 ck(C.pruefen(shallow).ok,'shallow-frozen external draft');
 shallow.punkte[0]=shallow.punkte[1].slice();
 ck(!C.auftrag(shallow).ok,'shallow freeze cannot confer cache trust');
 const outsider=C.schritt(JSON.parse(JSON.stringify(d)),{art:'punkt',index:0,ll:d.punkte[0]}).entwurf;
 const beforeOut=calls;ck(C.pruefen(outsider).ok&&C.pruefen(outsider).ok,'foreign no-op');
 eq(calls,beforeOut+2,'foreign no-op not promoted');
}
console.log('OK: K5c Entwurfsvertrag '+n+' assertions');
