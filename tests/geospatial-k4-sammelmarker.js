'use strict';
const assert=require('node:assert/strict');
const {run}=require('./_geospatial-k2-anbindung');
run('N1 Sammelmarker und Zugriff',async({p,f,ready,anfragen,bildAnfragen,wetterAnfragen})=>{
  const ids=await p.evaluate(pinId=>{
    const pin=PROFIL.pins.find(x=>x.id===pinId);
    if(!pin)throw Error('missing linked fixture');
    const ids=[];
    for(let i=0;i<45;i++){
      const id='PIN-'+(900+i);ids.push(id);
      PROFIL.pins.push({id,name:'Dichte Probe '+i,ll:pin.ll.slice(),zwecke:[],umgebung:{},notiz:'',t:nowIso()});
    }
    karteRendererDatenAktualisieren();return ids;
  },f.pin);
  const observe=()=>p.evaluate(()=>{
    const a=KARTE_V2_DEV.adapter(),orig=maplibregl.Map.prototype.flyTo;
    let map;maplibregl.Map.prototype.flyTo=function(...args){map=this;return orig.apply(this,args);};
    try{a.flyTo({...a.camera(),duration:0});}finally{maplibregl.Map.prototype.flyTo=orig;}
    if(!map)throw Error('real map not observed');window.__groupMap=map;
  });
  const locate=async id=>{
    await observe();
    await p.waitForFunction(id=>{
      const a=KARTE_V2_DEV.adapter(),map=__groupMap,R=KARTE_V2_RENDERER;
      if(!a?.ready()||!map.loaded()||!map.areTilesLoaded()||map.isMoving())return false;
      const model=karteRenderModell(),marker=model.marker.find(x=>x.id===id);
      if(!marker)return false;
      const layout=R.entflechten(R.daten(model).quellen,map);
      const group=layout.gruppen.features.find(g=>JSON.parse(g.properties.gruppenKey).includes(marker.renderKey));
      if(!group)return false;
      const q=map.project(group.geometry.coordinates);
      const h=a.hitTest(q);return h?.art==='gruppe'&&h.gruppenKey===group.properties.gruppenKey;
    },id);
    await p.locator('#k-v2-map canvas.maplibregl-canvas').scrollIntoViewIfNeeded();
    return p.evaluate(id=>{
      const a=KARTE_V2_DEV.adapter(),map=__groupMap,R=KARTE_V2_RENDERER,m=karteRenderModell(),key=m.marker.find(x=>x.id===id).renderKey;
      const g=R.entflechten(R.daten(m).quellen,map).gruppen.features.find(x=>JSON.parse(x.properties.gruppenKey).includes(key));
      const q=map.project(g.geometry.coordinates),r=map.getCanvas().getBoundingClientRect();
      if(document.elementFromPoint(r.left+q.x,r.top+q.y)!==map.getCanvas())throw Error('group target obscured');
      return {point:[r.left+q.x,r.top+q.y],key:g.properties.gruppenKey,ids:a.gruppe(g.properties.gruppenKey).mitglieder.map(x=>x.id)};
    },id);
  };
  const open=async id=>{
    const g=await locate(id);await p.mouse.click(...g.point);
    await p.waitForFunction(()=>$('k-v2-gruppe')&&!$('k-v2-gruppe').hidden);
    return g;
  };
  const g=await open(ids[0]);
  assert.ok(ids.every(id=>g.ids.includes(id))&&g.ids.includes(f.pin),'all synthetic pins and accessible linked pin represented');
  assert.match(await p.locator('#k-v2-gruppe-titel').innerText(),new RegExp('^'+g.ids.length+' sichtbare Objekte'));
  const listed=()=>p.locator('#k-v2-gruppe-liste button').evaluateAll(bs=>bs.map(b=>b.dataset.renderKey));
  const first=await listed();assert.equal(first.length,40);
  await p.click('#k-v2-gruppe-weiter');const second=await listed();
  assert.equal(new Set(first.concat(second)).size,g.ids.length);
  assert.deepEqual(first.concat(second).sort(),JSON.parse(g.key).sort(),'every member accessible, no duplicate');
  // Select a real member from page two and use the normal inspector path.
  const key=second.at(-1),selected=await p.evaluate(key=>karteRenderModell().marker.find(x=>x.renderKey===key).id,key);
  await p.locator('#k-v2-gruppe-liste button').last().click();
  assert.equal(await p.evaluate(()=>VIEW.karte.auswahl),selected);
  assert.equal(await p.locator('#k-v2-gruppe').isVisible(),false);
  await p.waitForFunction(()=>!__groupMap.isMoving());
  if(await p.locator('#k-pop-x').isVisible())await p.click('#k-pop-x');
  // Tools must never silently use the bundle centre as a real object or
  // placement point. No accidental pin created by the genuine click.
  await p.click('#k-v2-werkzeug-pin');const target=await locate(ids[0]);
  const n=await p.evaluate(()=>PROFIL.pins.length);
  await p.mouse.click(...target.point);
  assert.equal(await p.evaluate(()=>PROFIL.pins.length),n);
  assert.equal(await p.evaluate(()=>VIEW.karte.pinSetzen),true);
  assert.equal(await p.locator('#k-v2-gruppe').isVisible(),false);
  await p.click('#k-v2-werkzeug-pin');
  const g2=await open(ids[0]);
  await p.locator('#k-v2-legende summary').click();await p.uncheck('#k-v2-eb-pins');
  assert.equal(await p.locator('#k-v2-gruppe').isVisible(),false);
  assert.equal(await p.evaluate(k=>KARTE_V2_DEV.adapter().gruppe(k),g2.key),null,'filtered group invalid synchronously');
  await p.check('#k-v2-eb-pins');await p.locator('#k-v2-legende summary').click();
  const g3=await open(ids[0]);assert.ok(g3.ids.includes(f.pin));
  await p.evaluate(id=>dispatch({type:'DOSSIER_SPERREN',id}),f.a);await ready();
  assert.equal(await p.locator('#k-v2-gruppe').isVisible(),false);
  const g4=await open(ids[0]);
  assert.ok(ids.every(id=>g4.ids.includes(id))&&!g4.ids.includes(f.pin),'locked member removed from count and list');
  assert.equal(await p.evaluate(k=>KARTE_V2_DEV.adapter().gruppe(k),g3.key),null);
  assert.equal(await p.locator('#k-v2-gruppe-liste').innerText().then(x=>x.includes('K2 Pin')),false);
  assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],[0,0,0]);
}).catch(e=>{console.error(e);process.exitCode=1;});
