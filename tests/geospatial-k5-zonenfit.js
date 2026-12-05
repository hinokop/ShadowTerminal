'use strict';
const assert=require('node:assert/strict');
const G=require('../karte-geometrie');
const {run,assertFlatNorth,assertCamera}=require('./_geospatial-k2-anbindung');
// Check the actual application helper against independent Mercator pixel
// distances. The 24% total margin is a contract, not a camera snapshot.
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','karte-modul.js'),'utf8');
const start=src.indexOf('function karteZoneKamera('),end=src.indexOf('function karteZoneZentrieren(',start);
assert.ok(start>=0&&end>start);
const fit=new Function('KARTE_GEOMETRIE',src.slice(start,end)+';return karteZoneKamera;')(G);
const rect={geometrie:{v:1,typ:'rechteck',ecken:[[48.001,11.001],[48.003,11.004]]}};
const poly={geometrie:{v:1,typ:'polygon',punkte:[[47,10],[47,12],[48,11]]}};
const seam={ll:[0,179.99],r:10000};
const merc=y=>Math.asinh(Math.tan(y*Math.PI/180))/(2*Math.PI);
let count=0;
for(const z of [rect,poly,seam])for(const [w,h] of [[1200,600],[600,900],[320,240]])for(const tile of [256,512]){
 const n=G.normalisieren(z);assert.ok(n.ok);
 const [west,south,east,north]=G.bounds(n.geometrie),c=fit(z,w,h,tile,0,19);
 assert.ok(c&&Number.isFinite(c.zoom));
 const world=tile*2**c.zoom;
 for(const x of [west,east])assert.ok(Math.abs((x-c.lon)/360*world)<=w*.38+1e-6);
 for(const y of [south,north])assert.ok(Math.abs((merc(y)-merc(c.lat))*world)<=h*.38+1e-6);
 assert.ok(Math.abs(c.lon-(west+east)/2)<1e-12);
 const ring=G.ring(n.geometrie).coordinates[0];
 for(const p of ring){
  assert.ok(Math.abs((p[0]-c.lon)/360*world)<=w*.38+1e-6);
  assert.ok(Math.abs((merc(p[1])-merc(c.lat))*world)<=h*.38+1e-6);
 }
 count++;
}
assert.equal(fit(rect,0,600),null);
assert.equal(fit(rect,600,0),null);
assert.equal(fit({ll:[85,0],r:10000},600,600),null);
assert.equal(fit(rect,600,600,512,10,9),null);
console.log('K5f fit: '+count+' analytical shape/viewport/tile combinations');
run('K5f Zonenfit und Renderer',async({p,f,ready,hit,anfragen,bildAnfragen,wetterAnfragen})=>{
 const created=await p.evaluate(async ({rect,poly,seam,b})=>{
  const ids=[];
  for(const [form,name] of [[rect,'K5f Fit Rechteck'],[poly,'K5f Fit Polygon'],[seam,'K5f Fit Datumsgrenze']]){
   const r=await zoneGeometrieExklusiv({art:'anlegen',form,name});
   if(!r.ok)throw Error(JSON.stringify(r));ids.push(r.id);
  }
  dispatch({type:'OZONE_GEAENDERT',id:ids[1],dossier:b});
  return ids;
 },{rect,poly,seam,b:f.b});
 await ready();
 const rawZones=()=>p.evaluate(()=>JSON.stringify([PROFIL.zonen,PROFIL.seq.zone,JSON.parse(localStorage.getItem(PROFIL_KEY)).zonen]));
 const before=await rawZones();
 const frame=async id=>p.evaluate(id=>{
  const a=KARTE_V2_DEV.adapter(),el=$('k-v2-map').querySelector('canvas.maplibregl-canvas'),cam=a.camera();
  const z=PROFIL.zonen.find(x=>x.id===id),n=KARTE_GEOMETRIE.normalisieren(z),ring=KARTE_GEOMETRIE.ring(n.geometrie).coordinates[0];
  const points=ring.map(q=>a.project([q[1],q[0]]));
  return {cam,w:el.clientWidth,h:el.clientHeight,xmin:Math.min(...points.map(q=>q.x)),xmax:Math.max(...points.map(q=>q.x)),ymin:Math.min(...points.map(q=>q.y)),ymax:Math.max(...points.map(q=>q.y)),ll:n.ll,selected:VIEW.karte.auswahl};
 },id);
 const assertFrame=async id=>{
  const v=await frame(id);assertFlatNorth(v.cam);assert.equal(v.selected,id);
  assert.ok(v.w>0&&v.h>0);
  // Real CSS-pixel viewport, 12% margins per edge. One pixel allows
  // integer container/canvas border rounding, not a clipped geometry.
  assert.ok(v.xmin>=v.w*.12-1&&v.xmax<=v.w*.88+1&&v.ymin>=v.h*.12-1&&v.ymax<=v.h*.88+1,'whole-zone fit '+JSON.stringify(v));
  await p.waitForFunction(({id,ll})=>{const a=KARTE_V2_DEV.adapter();return a?.ready()&&a.hitTest(a.project(ll))?.id===id;},{id,ll:v.ll});
  assert.equal((await hit(v.ll)).id,id);
  return v;
 };
 for(const id of created.slice(0,2)){
  await p.evaluate(()=>{KARTE_V2_DEV.adapter().flyTo({center:[13.4,52.5],zoom:14,pitch:45,bearing:25,duration:0});});
  await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.camera()?.pitch>=44);
  assert.equal(await p.evaluate(id=>kartenObjektZeigen(id),id),true);
  await ready();await assertFrame(id);
 }
 // Actual inspector action, after a viewport resize and a changed camera.
 await p.setViewportSize({width:1150,height:950});
 await p.evaluate(()=>KARTE_V2_DEV.adapter().flyTo({zoom:13,pitch:45,bearing:25,duration:0}));
 await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.camera()?.pitch>=44);
 await p.click('#oz-zentrum');await ready();await assertFrame(created[1]);
 // Force a real cold mount in the same JS task as the navigation. The
 // renderer promise has not run yet; no synthetic map or timer is needed.
 const cold=await p.evaluate(id=>{
  dispatch({type:'NAVIGATION',modul:'dossier'});KARTE_V2_DEV.parkVerwerfen(true);
  const ok=kartenObjektZeigen(id);return {ok,pending:KARTE_V2_DEV.adapter()===null};
 },created[0]);
 assert.deepEqual(cold,{ok:true,pending:true});
 await ready();await assertFrame(created[0]);
 // Revoke the target before the deferred library/map construction can
 // complete. No protected geometry, hit, reference or inspector survives.
 const revoked=await p.evaluate(({id,b})=>{
  dispatch({type:'NAVIGATION',modul:'dossier'});KARTE_V2_DEV.parkVerwerfen(true);
  const ok=kartenObjektZeigen(id),pending=KARTE_V2_DEV.adapter()===null;
  dispatch({type:'DOSSIER_SPERREN',id:b});
  return {ok,pending,locked:zielZugang(id).gesperrt};
 },{id:created[1],b:f.b});
 assert.deepEqual(revoked,{ok:true,pending:true,locked:true});
 await ready();
 assert.equal(await p.evaluate(id=>karteRenderModell().zonen.some(z=>z.id===id),created[1]),false);
 assert.equal(await p.locator('#oz-name').count(),0);
 assert.equal(await p.evaluate(id=>VIEW.karte.bezug===id,created[1]),false);
 const camera=await p.evaluate(()=>KARTE_V2_DEV.adapter().camera());
 assert.equal(await p.evaluate(id=>kartenObjektZeigen(id),created[1]),false);
 assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),camera);
 // renderWorldCopies:false: test each canonical side on its own actual
 // viewport. The mathematical fit across the seam was checked above;
 // this does not assert simultaneous visibility of two world copies.
 for(const lon of [179.97,-179.97]){
  await p.evaluate(lon=>KARTE_V2_DEV.adapter().flyTo({center:[lon>0?179.8:-179.8,0],zoom:10,pitch:0,bearing:0,duration:0}),lon);
  await p.waitForFunction(({id,lon})=>{const a=KARTE_V2_DEV.adapter(),q=a?.project([0,lon]);return a?.ready()&&q&&a.hitTest(q)?.id===id;},{id:created[2],lon});
  assert.equal((await hit([0,lon])).id,created[2]);
 }
 await p.evaluate(id=>dispatch({type:'DOSSIER_ENTSPERREN',id}),f.b);
 assert.equal(await rawZones(),before,'camera, viewport and authorization do not change zone records');
 assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],[0,0,0]);
}).catch(e=>{console.error(e);process.exitCode=1;});
