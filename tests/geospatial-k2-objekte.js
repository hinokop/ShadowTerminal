'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {ROOT}=require('./_pfad');
const R=require('../karte-v2-renderer');
const key=(...a)=>JSON.stringify(a);
const a=key('sichtung','P-1','SI-1'),b=key('sichtung','P-2','SI-1'),pin=key('pin','PIN-1'),zone=key('zone','ZO-1'),p1=key('dossier','P-1'),p2=key('dossier','P-2'),edge=key('verbindung','V-1');
const model={marker:[
  {id:'SI-1',renderKey:a,kat:'sichtung',ll:[52.52,13.4],unM:{m:80},name:'NICHT-IM-GEOJSON'},
  {id:'SI-1',renderKey:b,kat:'sichtung',ll:[52.52,13.41]},
  {id:'PIN-1',renderKey:pin,kat:'pin',ll:[52.524,13.4]},
  {id:'P-1',renderKey:p1,kat:'figur',entitaet:true,typ:'Person',ll:[52.516,13.4]},
  {id:'P-2',renderKey:p2,kat:'figur',entitaet:true,typ:'Organisation',ll:[52.516,13.41]}
],zonen:[{id:'ZO-1',renderKey:zone,ll:[52.524,13.41],r:150}],kanten:[{id:'V-1',renderKey:edge,von:'P-1',nach:'P-2'}]};
const s=R.daten(model,{mess:[[52.52,179.99],[52.52,-179.99]]});
assert.equal(R.legende.filter(l=>l.filter).length,8);
assert.equal(new Set(R.legende.filter(l=>l.filter).map(l=>l.filter)).size,8);
assert.ok(Object.isFrozen(R.legende)&&R.legende.every(Object.isFrozen));
for(const [i,k] of ['sichtungen','sichtungen','pins','personen','organisationen'].entries())
  assert.equal(s.quellen.punkte.features[i].properties.farbe,R.legende.find(l=>l.filter===k).farbe);
const punktLegende=R.legende.filter(l=>l.symbol);
assert.equal(punktLegende.length,6);
assert.equal(new Set(punktLegende.map(l=>l.form)).size,6);
assert.equal(new Set(punktLegende.map(l=>l.symbol)).size,6);
const masken=punktLegende.map(l=>{
  const b=R.symbolBild(l.symbol);
  assert.deepEqual([b.width,b.height,b.data.length],[40,40,6400]);
  assert.ok(b.data.some((v,i)=>i%4===3&&v===255));
  assert.ok(b.data.some((v,i)=>i%4===3&&v===0));
  return Buffer.from(b.data.filter((v,i)=>i%4===3)).toString('base64');
});
assert.equal(new Set(masken).size,6,'tatsächlich unterschiedliche Silhouetten');
assert.deepEqual(R.symbolBild('toString'),R.symbolBild('sonstige'),'unbekannte Kategorie sicher');
for(const [i,k] of ['sichtungen','sichtungen','pins','personen','organisationen'].entries())
  assert.equal(s.quellen.punkte.features[i].properties.symbol,'shadow-v2-icon-'+R.legende.find(l=>l.filter===k).symbol);
assert.equal(s.treffer.size,7);
assert.equal(s.quellen.punkte.features.length,5);
assert.deepEqual(s.quellen.punkte.features[0].geometry.coordinates,[13.4,52.52]);
assert.equal(s.quellen.unsicherheit.features.length,1);
assert.equal(s.quellen.zonen.features[0].geometry.coordinates[0].length,65);
assert.equal(s.quellen.kanten.features.length,1);
assert.ok(Math.abs(s.quellen.mess.features[2].geometry.coordinates[1][0]-179.99)<0.03);
assert.ok(!JSON.stringify(s.quellen).includes('NICHT-IM-GEOJSON'));
s.treffer.get(a).ll[0]=0;assert.equal(model.marker[0].ll[0],52.52);
const dup=R.daten({...model,marker:model.marker.concat(model.marker[0])});
assert.equal(dup.treffer.has(a),false);assert.equal(dup.treffer.has(b),true);
assert.equal(R.daten({...model,marker:model.marker.filter(x=>x.id!=='P-1')}).quellen.kanten.features.length,0);

/* K5: exact common geographic ring, canonical reference, invalid records
   rejected before source/hit creation; no new persistent data. */
{
 const G=require('../karte-geometrie');
 const shapes=[
  {id:'ZO-101',renderKey:'rectangle',ll:[0,0],geometrie:{v:1,typ:'rechteck',ecken:[[52.51,13.42],[52.50,13.4]]}},
  {id:'ZO-102',renderKey:'polygon',ll:[0,0],geometrie:{v:1,typ:'polygon',punkte:[[52.5,13.4],[52.5,13.42],[52.51,13.41]]}},
  {id:'ZO-103',renderKey:'large',ll:[0,179.5],r:250000},
  {id:'ZO-104',renderKey:'bad',ll:[52,13],r:'200'},
  {id:'ZO-105',renderKey:'conflict',ll:[52,13],r:200,geometrie:{v:1,typ:'rechteck',ecken:[[52,13],[52.01,13.01]]}}
 ];
 const before=JSON.stringify(shapes),d=R.daten({zonen:shapes});
 assert.equal(d.quellen.zonen.features.length,3);assert.equal(d.treffer.size,3);
 for(const z of shapes.slice(0,3)){
  const n=G.normalisieren(z);
  assert.deepEqual(d.quellen.zonen.features.find(f=>f.properties.renderKey===z.renderKey).geometry,G.ring(n.geometrie));
  assert.deepEqual(d.treffer.get(z.renderKey).ll,n.ll);
 }
 assert.ok(d.quellen.zonen.features[2].geometry.coordinates[0].some(p=>p[0]>180));
 assert.equal(d.treffer.has('bad'),false);assert.equal(d.treffer.has('conflict'),false);
 assert.equal(JSON.stringify(shapes),before);
}

/* K3f-3: deterministic screen layout and strict geography invariants. */
const ringMarker=[
  {id:'PIN-R1',renderKey:key('pin','PIN-R1'),kat:'pin',ll:[52.52,13.405]},
  {id:'PIN-R2',renderKey:key('pin','PIN-R2'),kat:'pin',ll:[52.52,13.405]},
  {id:'PIN-R3',renderKey:key('pin','PIN-R3'),kat:'pin',ll:[52.52005,13.40505]}
];
{
 const base=R.daten({...model,marker:ringMarker});
 const before=JSON.stringify(base.quellen);
 const fake=(scale)=>({
   getCanvas:()=>({clientWidth:1000,clientHeight:800}),getCenter:()=>({lng:13.405}),
   project:([x,y])=>({x:500+(x-13.405)*scale,y:400-(y-52.52)*scale}),
   unproject:([x,y])=>({lng:13.405+(x-500)/scale,lat:52.52-(y-400)/scale})
 });
 const out=R.entflechten(base.quellen,fake(10000));
 assert.equal(out.leit.features.filter(f=>f.geometry.type==='LineString').length,3);
 const points=out.punkte.features.map(f=>fake(10000).project(f.geometry.coordinates));
 for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)
   assert.ok(Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)>=27.9);
 assert.equal(JSON.stringify(base.quellen),before,'display never mutates snapshot');
 for(const m of ringMarker)assert.deepEqual(base.treffer.get(m.renderKey).ll,m.ll);
 for(const k of ['mess','zonen','kanten','unsicherheit'])assert.equal(out[k],base.quellen[k]);
 const reverse=R.entflechten(R.daten({marker:ringMarker.slice().reverse()}).quellen,fake(10000));
 for(const f of out.punkte.features)assert.deepEqual(f.geometry,reverse.punkte.features.find(g=>g.properties.renderKey===f.properties.renderKey).geometry);
 const zoom=R.entflechten(base.quellen,fake(1000000));
 assert.equal(zoom.leit.features.filter(f=>f.geometry.type==='LineString').length,2);
 assert.deepEqual(zoom.punkte.features[2].geometry.coordinates,[13.40505,52.52005],'separated point returns to true position');
 // A 30-point chain at 15 px spacing must remain local, not one giant ring.
 const chain=Array.from({length:30},(_,i)=>({id:'C'+i,renderKey:'C'+i,kat:'pin',ll:[52.52,13.405+(i-15)*.0015]}));
 const chainData=R.daten({marker:chain}), chainOut=R.entflechten(chainData.quellen,fake(10000));
 assert.ok(chainOut.leit.features.length>0);
 const drawn=chainOut.punkte.features.map(f=>fake(10000).project(f.geometry.coordinates));
 for(let i=0;i<chain.length;i++){
   const orig=fake(10000).project(chainData.quellen.punkte.features[i].geometry.coordinates);
   assert.ok(Math.hypot(drawn[i].x-orig.x,drawn[i].y-orig.y)<30,'local displacement '+i);
   for(let j=0;j<i;j++)assert.ok(Math.hypot(drawn[i].x-drawn[j].x,drawn[i].y-drawn[j].y)>=20,'distinct adjacent targets');
 }
 const single=R.daten({marker:[ringMarker[0]]});
 assert.equal(R.entflechten(single.quellen,fake(10000)),single.quellen);
 // The entire ring of a visible group near the top left remains clickable.
 const randMap={...fake(10000),project:([x,y])=>({x:8+(x-13.405)*10000,y:9-(y-52.52)*10000}),
   unproject:([x,y])=>({lng:13.405+(x-8)/10000,lat:52.52-(y-9)/10000})};
 const rand=R.entflechten(base.quellen,randMap);
 assert.equal(rand.leit.features.filter(f=>f.geometry.type==='LineString').length,3);
 for(const f of rand.punkte.features){
   const q=randMap.project(f.geometry.coordinates);
   assert.ok(q.x>=12.99&&q.y>=12.99&&q.x<=987.01&&q.y<=787.01,'ring inside viewport');
 }
 // Single-world maps must not project the other side of the date line
 // as a neighboring visible copy.
 const seam=R.daten({marker:[
   {id:'A',kat:'pin',renderKey:'seam-a',ll:[0,179.99]},
   {id:'B',kat:'pin',renderKey:'seam-b',ll:[0,-179.99]}
 ]});
 const seamMap={getCanvas:()=>({clientWidth:1000,clientHeight:800}),getCenter:()=>({lng:179.99}),
   getRenderWorldCopies:()=>false,project:([x,y])=>({x:500+(x-179.99)*100,y:400-y*100}),
   unproject:([x,y])=>({lng:179.99+(x-500)/100,lat:(400-y)/100})};
 assert.equal(R.entflechten(seam.quellen,seamMap),seam.quellen,'no phantom world copy');
 // A ring crossing the single-world seam is not wrapped to the other side.
 const same=R.daten({marker:[
   {id:'A',kat:'pin',renderKey:'seam-a',ll:[0,179.99]},
   {id:'B',kat:'pin',renderKey:'seam-b',ll:[.01,179.99]}
 ]});
 assert.equal(R.entflechten(same.quellen,seamMap),same.quellen,'invalid ring retains true geography');
}
// Dense groups: preserve exact authorized identities, bound projection
// displacement, and retain deterministic groups without exposing names.
{
 const fake={
   getCanvas:()=>({clientWidth:1000,clientHeight:800}),getCenter:()=>({lng:13.405}),
   project:([x,y])=>({x:500+(x-13.405)*10000,y:400-(y-52.52)*10000}),
   unproject:([x,y])=>({lng:13.405+(x-500)/10000,lat:52.52-(y-400)/10000})
 };
 for(const step of [0,.00015]){
   const marker=Array.from({length:800},(_,i)=>({id:'D'+i,renderKey:'D'+i,kat:'pin',name:'PRIVATE-NAME',ll:[52.52+Math.floor(i/40)*step,13.405+(i%40)*step]}));
   const snapshot=R.daten({marker}),before=JSON.stringify(snapshot.quellen),d=R.entflechten(snapshot.quellen,fake);
   const rev=R.entflechten(R.daten({marker:marker.slice().reverse()}).quellen,fake);
   const keys=d.punkte.features.map(f=>f.properties.renderKey).concat(d.gruppen.features.flatMap(f=>d.gruppenMitglieder.get(f.properties.gruppenKey)));
   assert.equal(keys.length,800);assert.equal(new Set(keys).size,800);assert.equal(snapshot.treffer.size,800);
   assert.ok(d.gruppen.features.length>0&&d.gruppen.features.length<800);
   assert.equal(JSON.stringify(snapshot.quellen),before);assert.ok(!JSON.stringify(d).includes('PRIVATE-NAME'));
   assert.deepEqual(d.gruppen,rev.gruppen,'stable bundle membership and coordinates');
   for(const f of d.gruppen.features){
     const q=fake.project(f.geometry.coordinates),members=d.gruppenMitglieder.get(f.properties.gruppenKey);
     assert.equal(f.properties.anzahl,members.length);
     for(const k of members){
       const ll=snapshot.treffer.get(k).ll,p=fake.project([ll[1],ll[0]]);
       assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<=42,'dense display displacement bounded');
     }
   }
 }
}
// N1b: small flat pans move the geographic lattice, not its membership.
{
 let dx=0,dy=0;
 const mock={
   getCanvas:()=>({clientWidth:1000,clientHeight:800}),getCenter:()=>({lng:13.405}),
   project:([x,y])=>({x:300+dx+(x-13.405)*10000,y:300+dy-(y-52.52)*10000}),
   unproject:([x,y])=>({lng:13.405+(x-300-dx)/10000,lat:52.52-(y-300-dy)/10000})
 };
 const marker=Array.from({length:800},(_,i)=>({id:'ST'+i,renderKey:'ST'+i,kat:'pin',ll:[52.52-Math.floor(i/40)*.0007,13.405+(i%40)*.0007]}));
 const snapshot=R.daten({marker}),membership=d=>d.gruppen.features.map(f=>JSON.stringify(d.gruppenMitglieder.get(f.properties.gruppenKey))).sort();
 const baseline=R.entflechten(snapshot.quellen,mock),expected=membership(baseline);
 assert.ok(expected.length>20,'positive control: numerous distinct groups');
 for(let i=1;i<=60;i++){
   dx=i*3;dy=i*.7;
   const d=R.entflechten(snapshot.quellen,mock);
   assert.deepEqual(membership(d),expected,'stable interior grouping at pan step '+i);
   const represented=d.punkte.features.map(f=>f.properties.renderKey).concat(d.gruppen.features.flatMap(f=>d.gruppenMitglieder.get(f.properties.gruppenKey)));
   assert.equal(represented.length,800);assert.equal(new Set(represented).size,800);
 }
 // Edges may change membership, but never lose a visible identity or
 // pull an offscreen-only object into a clickable group.
 dx=-305;dy=-308;
 const d=R.entflechten(snapshot.quellen,mock);
 const visible=marker.filter(m=>{const p=mock.project([m.ll[1],m.ll[0]]);return p.x>=0&&p.x<=1000&&p.y>=0&&p.y<=800;}).map(m=>m.renderKey).sort();
 const keys=d.punkte.features.map(f=>f.properties.renderKey).concat(d.gruppen.features.flatMap(f=>d.gruppenMitglieder.get(f.properties.gruppenKey))).sort();
 assert.ok(visible.length>0&&visible.length<800&&d.gruppen.features.length>0);
 assert.deepEqual(keys,visible,'exact visible membership at partial edge cells');
 const positions=d.punkte.features.concat(d.gruppen.features).map(f=>mock.project(f.geometry.coordinates));
 for(let i=0;i<positions.length;i++){
   const p=positions[i];assert.ok(p.x>=-1e-6&&p.x<=1000+1e-6&&p.y>=-1e-6&&p.y<=800+1e-6);
   for(let j=0;j<i;j++)assert.ok(Math.hypot(p.x-positions[j].x,p.y-positions[j].y)>=23.9,'edge targets remain distinct');
 }
}
/* Adapter-level regression without browser timing: equivalent snapshots must
   not cause worker refreshes, but changed or removed objects must. */
{
 const sources=new Map(),layers=new Map(),images=new Set(),handlers=new Map(),writes=[],filters=[];
 const mock={
   on:(e,fn)=>handlers.set(e,fn),off:e=>handlers.delete(e),
   isStyleLoaded:()=>true,getSource:id=>sources.get(id),getLayer:id=>layers.get(id),hasImage:id=>images.has(id),
   addSource:(id,s)=>sources.set(id,{data:s.data,setData(data){this.data=data;writes.push(id);}}),
   addLayer:l=>layers.set(l.id,l),addImage:id=>images.add(id),
   setFilter:(id,f)=>filters.push([id,f]),
   queryRenderedFeatures:(p,{layers})=>layers[0]==='shadow-v2-punkt'?[{properties:{renderKey:a}}]:[],
   removeSource:id=>sources.delete(id),removeLayer:id=>layers.delete(id),removeImage:id=>images.delete(id)
 };
 const fehler=[];
 const adapter=R.adapter(mock,{onError:(_text,phase)=>fehler.push(phase)});adapter.setData(model);adapter.setSelection(a);
 writes.length=0;filters.length=0;
 adapter.setData(JSON.parse(JSON.stringify(model)));adapter.setSelection(a);
 assert.deepEqual(writes,[],'identical model no source writes');
 assert.deepEqual(filters,[],'identical selection no filter writes');
 adapter.setData(model,{mess:[[52.52,13.4]]});
 assert.deepEqual(writes,['shadow-v2-mess'],'measurement only refreshes measurement source');
 assert.deepEqual(filters,[]);
 writes.length=0;adapter.setSelection(b);
 assert.equal(filters.length,3);assert.deepEqual(writes,[],'selection does not update sources');
 adapter.setData({...model,marker:model.marker.filter(x=>x.renderKey!==a)},{mess:[[52.52,13.4]]});
 assert.ok(writes.includes('shadow-v2-punkte'));
 assert.equal(adapter.hitTest({x:0,y:0}),null,'stale removed hit immediately rejected');
 handlers.get('error')({sourceId:'shadow-v2-hybrid-2'});
 assert.equal(adapter.ready(),true);assert.deepEqual(fehler,[]);
 mock.setFilter=()=>{throw new TypeError('fixture selection failure');};
 assert.equal(adapter.setSelection(null),false);assert.equal(adapter.ready(),false);
 assert.equal(adapter.hitTest({x:0,y:0}),null);assert.deepEqual(fehler,['update']);
 handlers.get('error')({sourceId:'shadow-v2-punkte'});assert.deepEqual(fehler,['update'],'no second notification');
 adapter.unmount();
 assert.equal(handlers.has('error'),false,'source error listener removed');
 assert.equal(handlers.has('move'),false,'movement listener removed');
 assert.equal(handlers.has('moveend'),false);
}
// N1b: worker payload is bounded even for 5000 members. Exact local
// membership determines token identity, including equal-size substitutions.
{
 const sources=new Map(),layers=new Map(),images=new Set(),handlers=new Map(),writes=[];
 let dx=0,workerKey=null;
 const mock={
   on:(e,fn)=>handlers.set(e,fn),off:e=>handlers.delete(e),
   isStyleLoaded:()=>true,getSource:id=>sources.get(id),getLayer:id=>layers.get(id),hasImage:id=>images.has(id),
   addSource:(id,s)=>sources.set(id,{data:s.data,setData(data){this.data=data;writes.push(id);}}),
   addLayer:l=>layers.set(l.id,l),addImage:id=>images.add(id),setFilter:()=>{},
   removeSource:id=>sources.delete(id),removeLayer:id=>layers.delete(id),removeImage:id=>images.delete(id),
   getCanvas:()=>({clientWidth:1000,clientHeight:800}),getCenter:()=>({lng:13.405}),
   project:([x,y])=>({x:500+dx+(x-13.405)*10000,y:400-(y-52.52)*10000}),
   unproject:([x,y])=>({lng:13.405+(x-500-dx)/10000,lat:52.52-(y-400)/10000}),
   queryRenderedFeatures:(p,{layers})=>layers[0]==='shadow-v2-gruppe'&&workerKey?[{properties:{gruppenKey:workerKey}}]:[]
 };
 const marker=Array.from({length:5000},(_,i)=>({id:'N'+i,renderKey:'N'+i+'-PRIVATE-IDENTITY',kat:'pin',ll:[52.52,13.405]}));
 const a=R.adapter(mock),group=()=>sources.get('shadow-v2-gruppen').data.features[0];
 a.setData({marker});
 const first=group().properties.gruppenKey;
 assert.match(first,/^g[0-9a-z]+$/);assert.ok(first.length<=12);
 assert.ok(JSON.stringify(sources.get('shadow-v2-gruppen').data).length<500,'bounded GeoJSON');
 assert.ok(!JSON.stringify(sources.get('shadow-v2-gruppen').data).includes('PRIVATE-IDENTITY'));
 assert.equal(a.gruppe(first).mitglieder.length,5000);
 writes.length=0;dx=3;handlers.get('moveend')();
 assert.equal(group().properties.gruppenKey,first);assert.deepEqual(writes,[],'flat pan need not refresh unchanged geography');
 const replacement={...marker[0],id:'new',renderKey:'replacement'};
 workerKey=first;a.setData({marker:[replacement,...marker.slice(1)]});
 const second=group().properties.gruppenKey;
 assert.notEqual(first,second);assert.equal(a.gruppe(first),null);assert.equal(a.hitTest({x:0,y:0}),null,'stale worker hit rejected despite equal count');
 assert.equal(a.gruppe(second).anzahl,5000);
 a.setData({marker:[]});assert.equal(a.gruppe(second),null);
 a.setData({marker});const third=group().properties.gruppenKey;
 assert.notEqual(third,first);assert.notEqual(third,second);assert.equal(a.gruppe(first),null);
 workerKey=third;assert.equal(a.hitTest({x:0,y:0}).anzahl,5000);
 a.unmount();assert.equal(a.gruppe(third),null);
}
// Controlled clock: intermediate motion updates only local points/leader
// lines; rapid events are throttled, moveend settles the exact final layout.
{
 const sources=new Map(),layers=new Map(),images=new Set(),handlers=new Map(),writes=[];
 let scale=10000,zeit=0,moving=false,offset=0,rauschen=0;
 const mock={
   on:(e,fn)=>handlers.set(e,fn),off:e=>handlers.delete(e),
   isStyleLoaded:()=>true,getSource:id=>sources.get(id),getLayer:id=>layers.get(id),hasImage:id=>images.has(id),
   addSource:(id,s)=>sources.set(id,{data:s.data,setData(data){this.data=data;writes.push(id);}}),
   addLayer:l=>layers.set(l.id,l),addImage:id=>images.add(id),setFilter:()=>{},
   removeSource:id=>sources.delete(id),removeLayer:id=>layers.delete(id),removeImage:id=>images.delete(id),
   getCanvas:()=>({clientWidth:1000,clientHeight:800}),getCenter:()=>({lng:13.405}),isMoving:()=>moving,
   project:([x,y])=>({x:500+offset+(x-13.405)*scale,y:400-(y-52.52)*scale}),
   unproject:([x,y])=>({lng:13.405+(x-500-offset)/scale+rauschen,lat:52.52-(y-400)/scale})
 };
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'performance');
 Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>zeit}});
 try{
   const adapter=R.adapter(mock);adapter.setData({marker:ringMarker});
   writes.length=0;scale=15000;handlers.get('move')();
   assert.deepEqual(writes,[],'not moving');
   moving=true;handlers.get('move')();
   assert.deepEqual(writes,['shadow-v2-punkte','shadow-v2-leit']);
   writes.length=0;scale=18000;zeit=50;handlers.get('move')();
   assert.deepEqual(writes,[],'burst throttled');
   zeit=100;handlers.get('move')();
   assert.deepEqual(writes,['shadow-v2-punkte','shadow-v2-leit']);
   writes.length=0;scale=1000000;zeit=110;moving=false;handlers.get('moveend')();
   assert.deepEqual(writes,['shadow-v2-punkte','shadow-v2-leit'],'final layout not throttled');
   const expected=R.entflechten(R.daten({marker:ringMarker}).quellen,mock);
   assert.deepEqual(sources.get('shadow-v2-punkte').data,expected.punkte);
   assert.deepEqual(sources.get('shadow-v2-leit').data,expected.leit);
   // Flat pan with inverse-projection noise: no redundant worker writes.
   scale=10000;handlers.get('moveend')();writes.length=0;
   moving=true;offset=30;rauschen=4.5e-12;zeit=300;handlers.get('move')();
   assert.deepEqual(writes,[],'pan noise does not refresh sources');
   // The reference is the last submitted payload, not the last skipped frame.
   rauschen=.75e-9;zeit=400;handlers.get('move')();assert.deepEqual(writes,[]);
   rauschen=1.5e-9;zeit=500;handlers.get('move')();assert.deepEqual(writes,['shadow-v2-punkte','shadow-v2-leit'],'accumulated deviation is eventually submitted');
   // Edge clamping must still update actual display positions.
   writes.length=0;offset=-490;rauschen=0;moving=false;handlers.get('moveend')();
   assert.deepEqual(writes,['shadow-v2-punkte','shadow-v2-leit'],'edge layout is not suppressed');
   // Even a true change below the display tolerance must be transmitted.
   adapter.setData({marker:[ringMarker[0]]});writes.length=0;
   const changed={...ringMarker[0],ll:[ringMarker[0].ll[0],ringMarker[0].ll[1]+1e-10]};
   adapter.setData({marker:[changed]});assert.deepEqual(writes,['shadow-v2-punkte']);
   assert.deepEqual(sources.get('shadow-v2-punkte').data.features[0].geometry.coordinates,[changed.ll[1],changed.ll[0]]);
   adapter.unmount();assert.equal(handlers.size,0);
 }finally{
   if(descriptor)Object.defineProperty(globalThis,'performance',descriptor);
   else delete globalThis.performance;
 }
}
(async()=>{
 const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const p=await browser.newPage({viewport:{width:1100,height:800},reducedMotion:'reduce'});p.setDefaultTimeout(20000);
  const errors=[],net=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{net.push(r.request().url());return r.abort();});
  await p.goto(pathToFileURL(path.join(ROOT,'karte-v2-prototyp.html')).href);
  await p.waitForFunction(()=>document.getElementById('meldung').textContent.includes('Keine Kachelquelle aktiv'));
  // Zweite unabhängige MapLibre-Instanz mit demselben produktiven Adapter.
  await p.evaluate(model=>{
   const el=document.createElement('div');Object.assign(el.style,{position:'fixed',inset:'0',zIndex:'100'});document.body.appendChild(el);
   window.__map=new maplibregl.Map({container:el,style:KARTE_V2_QUELLEN.leererStil(),center:[13.405,52.52],zoom:14,attributionControl:false});
   window.__boxZoomVorher=__map.boxZoom.isEnabled();
   window.__clicks=[];window.__adapter=KARTE_V2_RENDERER.adapter(__map,{onClick:e=>__clicks.push(e)});
   __adapter.setData(model);__adapter.setSelection(model.marker[0].renderKey);
  },model);
  const warten=()=>p.waitForFunction(()=>__adapter.ready()&&__map.loaded()&&__map.areTilesLoaded());
  await warten();
  const hit=async ll=>p.evaluate(ll=>__adapter.hitTest(__adapter.project(ll)),ll);
  assert.equal(await p.evaluate(()=>__map.getLayer('shadow-v2-punkt').type),'symbol');
  assert.equal(await p.evaluate(()=>__map.hasImage('shadow-v2-icon-sichtung')),true);
  for(const marker of model.marker)assert.equal((await hit(marker.ll)).renderKey,marker.renderKey);
  await p.evaluate(()=>__map.jumpTo({pitch:45,bearing:25}));await warten();
  for(const marker of model.marker)assert.equal((await hit(marker.ll)).renderKey,marker.renderKey,'Treffer auch geneigt');
  await p.evaluate(()=>__map.jumpTo({pitch:0,bearing:0}));await warten();
  assert.equal((await hit(model.marker[0].ll)).renderKey,a);
  assert.equal((await hit(model.marker[1].ll)).renderKey,b);
  assert.equal((await hit(model.zonen[0].ll)).renderKey,zone);
  const pt=await p.evaluate(ll=>{const x=__adapter.project(ll);return{x:x.x,y:x.y};},model.marker[1].ll);
  assert.deepEqual(await p.evaluate(()=>[__boxZoomVorher,__map.boxZoom.isEnabled(),__map.dragPan.isEnabled(),__map.scrollZoom.isEnabled(),__map.dragRotate.isEnabled()]),[true,false,true,true,true]);
  await p.mouse.click(pt.x,pt.y);
  assert.equal(await p.evaluate(()=>__clicks.at(-1).treffer.renderKey),b);
  assert.equal(await p.evaluate(()=>__clicks.at(-1).mehr),false);
  for(const taste of ['Shift','Control','Meta']){
    const vorher=await p.evaluate(()=>__clicks.length);
    await p.keyboard.down(taste);
    try{await p.mouse.click(pt.x,pt.y);}finally{await p.keyboard.up(taste);}
    assert.equal(await p.evaluate(()=>__clicks.length),vorher+1,taste+' erzeugt genau einen neuen Klick');
    assert.deepEqual(await p.evaluate(()=>[__clicks.at(-1).treffer.renderKey,__clicks.at(-1).mehr]),[b,true],taste+' wird weitergereicht');
  }
  // Ein eigener Bereich über der Verbindung: Marker > Verbindung > Zone.
  await p.evaluate(model=>__adapter.setData({...model,zonen:[...model.zonen,{id:'ZO-2',renderKey:'zone-overlap',ll:[52.516,13.405],r:400}]}),model);
  await warten();
  assert.equal((await hit([52.516,13.405])).renderKey,edge,'Verbindung innerhalb einer Zone');
  assert.equal((await hit(model.marker[3].ll)).renderKey,p1,'Marker vor Verbindung und Zone');
  assert.equal((await hit([52.517,13.405])).renderKey,'zone-overlap','Zone außerhalb der Verbindung');
  const areaZones=[
    {id:'ZO-111',renderKey:'rectangle-hit',geometrie:{v:1,typ:'rechteck',ecken:[[52.520,13.400],[52.521,13.402]]}},
    {id:'ZO-112',renderKey:'polygon-hit',geometrie:{v:1,typ:'polygon',punkte:[[52.520,13.405],[52.520,13.408],[52.522,13.405]]}}
  ];
  await p.evaluate(zonen=>__adapter.setData({zonen}),areaZones);await warten();
  assert.equal((await hit([52.5205,13.401]))?.renderKey,'rectangle-hit');
  assert.equal((await hit([52.5204,13.4054]))?.renderKey,'polygon-hit');
  assert.equal(await hit([52.5218,13.4078]),null,'outside polygon, inside its bounds');
  // Removing the selected marker must clear selection. Reintroducing it
  // must not silently restore a stale selection. Explicitly select again
  // before the original style-switch/selection regression continues.
  assert.deepEqual(await p.evaluate(()=>__map.getFilter('shadow-v2-auswahl')),['==',['get','renderKey'],'']);
  await p.evaluate(model=>__adapter.setData(model),model);await warten();
  assert.deepEqual(await p.evaluate(()=>__map.getFilter('shadow-v2-auswahl')),['==',['get','renderKey'],'']);
  await p.evaluate(key=>__adapter.setSelection(key),a);
  assert.deepEqual(await p.evaluate(()=>__map.getFilter('shadow-v2-auswahl')),['==',['get','renderKey'],a]);
  const round=await p.evaluate(ll=>__adapter.unproject(__adapter.project(ll)),model.marker[0].ll);
  assert.ok(Math.abs(round[0]-52.52)<1e-6&&Math.abs(round[1]-13.4)<1e-6);
  await p.evaluate(()=>__adapter.setStyle(KARTE_V2_QUELLEN.leererStil()));
  await warten();
  assert.equal(await p.evaluate(()=>__map.hasImage('shadow-v2-icon-sichtung')),true,'lokales Sprite nach Stilwechsel');
  // loaded()/areTilesLoaded() guarantee neither a completed symbol placement
  // nor a current rendered-symbol hit index after a fresh style. Wait for the
  // real adapter hit (bounded by the test timeout), never substitute source data.
  try{
    await p.waitForFunction(marker=>marker.every(m=>
      __adapter.hitTest(__adapter.project(m.ll))?.renderKey===m.renderKey),model.marker,{timeout:10000});
  }catch(e){
    const diagnose=await p.evaluate(marker=>({
      ready:__adapter.ready(),loaded:__map.loaded(),tilesLoaded:__map.areTilesLoaded(),
      layer:__map.getLayer('shadow-v2-punkt')?.type,
      rendered:__map.queryRenderedFeatures({layers:['shadow-v2-punkt']}).map(f=>f.properties.renderKey),
      hits:marker.map(m=>({expected:m.renderKey,actual:__adapter.hitTest(__adapter.project(m.ll))?.renderKey??null}))
    }),model.marker);
    throw Error('Stilwechsel: Symboltreffer nicht wiederhergestellt: '+JSON.stringify(diagnose),{cause:e});
  }
  assert.equal((await hit(model.marker[0].ll))?.renderKey,a,'Stilwechsel erhält Snapshot');
  assert.deepEqual(await p.evaluate(()=>__map.getFilter('shadow-v2-auswahl')),['==',['get','renderKey'],a]);
  await p.evaluate(model=>__adapter.setData(model),{...model,marker:model.marker.filter(x=>x.renderKey!==a)});
  assert.equal(await hit(model.marker[0].ll),null,'entfernter Treffer sofort ungültig, auch vor Worker-Update');
  await warten();
  assert.deepEqual(await p.evaluate(()=>__map.getFilter('shadow-v2-auswahl')),['==',['get','renderKey'],'']);
  assert.equal((await hit(model.marker[1].ll)).renderKey,b);
  // Real browser: overlapping pins are individually clickable; clicks
  // report the original position, not the fanned-out display coordinate.
  await p.evaluate(marker=>{__adapter.setData({marker});__adapter.setSelection(marker[0].renderKey);},ringMarker);
  const ringReady=()=>p.waitForFunction(marker=>{
    const d=KARTE_V2_RENDERER.entflechten(KARTE_V2_RENDERER.daten({marker}).quellen,__map);
    return d.leit.features.filter(f=>f.geometry.type==='LineString').length===3&&
      d.punkte.features.every(f=>__adapter.hitTest(__map.project(f.geometry.coordinates))?.renderKey===f.properties.renderKey);
  },ringMarker);
  await ringReady();
  // Z2: actual flat MapLibre pan, with all overlapping markers well inside
  // the viewport. Count actual calls to the worker-facing setData methods.
  const pan=await p.evaluate(async()=>{
    const map=__map,ids=['shadow-v2-punkte','shadow-v2-leit'],counts=[0,0],restore=[];
    for(const [i,id] of ids.entries()){
      const src=map.getSource(id),orig=src.setData;
      src.setData=function(...args){counts[i]++;return orig.apply(this,args);};
      restore.push(()=>{src.setData=orig;});
    }
    let frames=0;const frame=()=>{frames++;};const start=map.getCenter().toArray(),zoom=map.getZoom();
    map.on('move',frame);
    try{
      await new Promise(resolve=>{map.once('moveend',resolve);map.panBy([35,20],{duration:1500,essential:true});});
      const ende=map.getCenter().toArray(),panWrites=counts.slice(),panFrames=frames;
      map.jumpTo({zoom:zoom+.5});const zoomWrites=counts.map((n,i)=>n-panWrites[i]);
      map.jumpTo({center:start,zoom});
      return {panWrites,zoomWrites,panFrames,changed:Math.hypot(ende[0]-start[0],ende[1]-start[1])>1e-6};
    }finally{map.off('move',frame);restore.forEach(f=>f());}
  });
  assert.ok(pan.changed&&pan.panFrames>1,'actual animated pan: '+JSON.stringify(pan));
  assert.deepEqual(pan.panWrites,[0,0],'flat pan without edge/group change: '+JSON.stringify(pan));
  assert.ok(pan.zoomWrites.every(n=>n>0),'zoom must still update both sources');
  console.log('K4 Z2 GeoJSON-Aktualisierungen: '+JSON.stringify(pan));
  await ringReady();
  for(const m of ringMarker){
    const pnt=await p.evaluate(({marker,key})=>{
      const d=KARTE_V2_RENDERER.entflechten(KARTE_V2_RENDERER.daten({marker}).quellen,__map);
      const q=__map.project(d.punkte.features.find(f=>f.properties.renderKey===key).geometry.coordinates);
      return {x:q.x,y:q.y};
    },{marker:ringMarker,key:m.renderKey});
    await p.mouse.click(pnt.x,pnt.y);
    assert.deepEqual(await p.evaluate(()=>__clicks.at(-1).treffer.ll),m.ll);
    assert.equal(await p.evaluate(()=>__clicks.at(-1).treffer.renderKey),m.renderKey);
  }
  await p.evaluate(()=>__map.jumpTo({pitch:45,bearing:25}));await ringReady();
  await p.evaluate(()=>__adapter.setStyle(KARTE_V2_QUELLEN.leererStil()));await ringReady();
  await p.evaluate(marker=>__adapter.setData({marker}),[ringMarker[0]]);
  await p.waitForFunction(m=>__adapter.hitTest(__adapter.project(m.ll))?.renderKey===m.renderKey,ringMarker[0]);
  assert.equal(await p.evaluate(()=>__map.queryRenderedFeatures({layers:['shadow-v2-leit-line']}).length),0);
  await p.evaluate(()=>{__adapter.unmount();__adapter.setData({});});
  assert.equal(await p.evaluate(()=>!!__map.getSource('shadow-v2-punkte')),false);
  assert.equal(await p.evaluate(()=>__map.hasImage('shadow-v2-icon-sichtung')),false);
  assert.equal(await p.evaluate(()=>__map.boxZoom.isEnabled()),true,'vorherige BoxZoom-Einstellung nach unmount wiederhergestellt');
  assert.equal(await hit(model.marker[1].ll),null);
  await p.evaluate(()=>__map.remove());
  assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
  console.log('OK: K2b-2a lokale Objektlayer, Identitäten, echte Klicks, Stilwechsel und Freigabe');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
