'use strict';
const assert=require('node:assert/strict');
const {run}=require('./_geospatial-k2-anbindung');
run('N1 Sammelmarker und Zugriff',async({p,f,ready,anfragen,bildAnfragen,wetterAnfragen})=>{
  // Center the real application camera on the linked fixture before the
  // dense update. The comparison view has a different canvas extent from
  // the standalone load fixture; no offscreen marker may satisfy this test.
  const center=await p.evaluate(pinId=>{
    const pin=PROFIL.pins.find(x=>x.id===pinId);
    if(!pin)throw Error('missing linked fixture');
    if(!KARTE_V2_DEV.kameraSetzen(pin.ll[0],pin.ll[1],16.5,false))throw Error('fixture camera not set');
    return pin.ll.slice();
  },f.pin);
  const observe=()=>p.evaluate(()=>{
    const a=KARTE_V2_DEV.adapter(),orig=maplibregl.Map.prototype.flyTo;
    let map;
    // Capture the real receiver without initiating another camera movement.
    maplibregl.Map.prototype.flyTo=function(){map=this;return this;};
    try{a.flyTo({});}finally{maplibregl.Map.prototype.flyTo=orig;}
    if(!map)throw Error('real map not observed');window.__groupMap=map;
  });
  await observe();
  await p.waitForFunction(()=>__groupMap.loaded()&&__groupMap.areTilesLoaded()&&!__groupMap.isMoving());
  const fixtureProjection=await p.evaluate(ll=>{
    const m=__groupMap,q=KARTE_V2_DEV.adapter().project(ll),canvas=m.getCanvas();
    return {x:q.x,y:q.y,w:canvas.clientWidth,h:canvas.clientHeight,center:m.getCenter().toArray(),zoom:m.getZoom()};
  },center);
  assert.ok(fixtureProjection.w>56&&fixtureProjection.h>56&&
    Math.abs(fixtureProjection.x-fixtureProjection.w/2)<1&&Math.abs(fixtureProjection.y-fixtureProjection.h/2)<1,
    'dense fixture centered: '+JSON.stringify(fixtureProjection));
  const fixture=await p.evaluate(pinId=>{
    const pin=PROFIL.pins.find(x=>x.id===pinId);
    if(!pin)throw Error('missing linked fixture');
    const ids=[];
    for(let i=0;i<45;i++){
      const id='PIN-'+(900+i);ids.push(id);
      PROFIL.pins.push({id,name:'Dichte Probe '+i,ll:pin.ll.slice(),zwecke:[],umgebung:{},notiz:'',t:nowIso()});
    }
    // Exercise the real legacy SVG renderer against the shared model. It
    // must never leak its visual fan-out into another renderer's input.
    const model=karteRenderModell(),before=JSON.stringify(model);
    zeichneKarte($('k-svg'),model);
    const unchanged=JSON.stringify(model)===before;
    karteRendererDatenAktualisieren();return {ids,unchanged};
  },f.pin);
  assert.equal(fixture.unchanged,true,'SVG rendering preserves the shared authoritative model');
  const {ids}=fixture;
  const modelIds=await p.evaluate(()=>karteRenderModell().marker.map(x=>x.id));
  assert.ok(ids.every(id=>modelIds.includes(id))&&modelIds.includes(f.pin),'all authorized fixture pins in actual model');
  const locate=async id=>{
    await observe();
    await p.locator('#k-v2-map canvas.maplibregl-canvas').scrollIntoViewIfNeeded();
    const planned=await p.evaluate(id=>{
      const map=__groupMap,R=KARTE_V2_RENDERER,model=karteRenderModell(),marker=model.marker.find(x=>x.id===id);
      if(!marker)return {error:'marker missing in authorized model',markers:model.marker.length};
      const canvas=map.getCanvas(),q=map.project([marker.ll[1],marker.ll[0]]);
      const layout=R.entflechten(R.daten(model).quellen,map);
      const group=layout.gruppen.features.find(g=>layout.gruppenMitglieder.get(g.properties.gruppenKey).includes(marker.renderKey));
      return {marker:marker.renderKey,position:[q.x,q.y],extent:[canvas.clientWidth,canvas.clientHeight],
        center:map.getCenter().toArray(),zoom:map.getZoom(),groups:layout.gruppen.features.length,
        group:group?{members:layout.gruppenMitglieder.get(group.properties.gruppenKey),count:group.properties.anzahl}:null};
    },id);
    assert.ok(planned.group&&planned.group.count>=45,'expected visible dense layout: '+JSON.stringify(planned));
    let token;
    try{
      const handle=await p.waitForFunction(members=>{
        const a=KARTE_V2_DEV.adapter(),map=__groupMap;
        if(!a?.ready()||!map.loaded()||!map.areTilesLoaded()||map.isMoving())return false;
        // Use the actually submitted source rather than recomputing layout
        // every polling frame. The registry and actual rendered hit must
        // both agree with the independent planned membership.
        const data=map.getSource('shadow-v2-gruppen')?.serialize().data;
        const group=data?.features?.find(g=>JSON.stringify(a.gruppe(g.properties.gruppenKey)?.mitglieder.map(x=>x.renderKey))===JSON.stringify(members));
        if(!group)return false;
        const key=group.properties.gruppenKey,h=a.hitTest(map.project(group.geometry.coordinates));
        return h?.art==='gruppe'&&h.gruppenKey===key?key:false;
      },planned.group.members);
      token=await handle.jsonValue();await handle.dispose();
      assert.match(token,/^g[0-9a-z]+$/,'compact worker token');
      assert.ok(token.length<=12);
    }catch(e){
      const diagnose=await p.evaluate(members=>{
        const a=KARTE_V2_DEV.adapter(),m=__groupMap,source=m.getSource('shadow-v2-gruppen');
        const groups=source?.serialize().data?.features||[];
        const expected=groups.find(g=>JSON.stringify(a?.gruppe(g.properties.gruppenKey)?.mitglieder.map(x=>x.renderKey))===JSON.stringify(members));
        const key=expected?.properties.gruppenKey;
        const point=expected?m.project(expected.geometry.coordinates):null;
        const rendered=m.getLayer('shadow-v2-gruppe')?m.queryRenderedFeatures({layers:['shadow-v2-gruppe']}):[];
        const registry=a?.gruppe(key),hit=point&&a?.hitTest(point);
        return {ready:a?.ready(),loaded:m.loaded(),tilesLoaded:m.areTilesLoaded(),moving:m.isMoving(),
          sourceGroups:groups.map(g=>({count:g.properties.anzahl,key:g.properties.gruppenKey})),
          renderedGroups:rendered.map(g=>({count:g.properties.anzahl,key:g.properties.gruppenKey,type:typeof g.properties.gruppenKey})),
          registeredCount:registry?.anzahl??null,hit:hit?.art??null,hitCount:hit?.anzahl??null,
          status:$('k-v2-status')?.textContent};
      },planned.group.members);
      throw Error('dense rendered hit missing: '+JSON.stringify({planned,diagnose}),{cause:e});
    }
    return p.evaluate(key=>{
      const a=KARTE_V2_DEV.adapter(),map=__groupMap;
      const g=map.getSource('shadow-v2-gruppen').serialize().data.features.find(x=>x.properties.gruppenKey===key);
      const q=map.project(g.geometry.coordinates),r=map.getCanvas().getBoundingClientRect();
      if(document.elementFromPoint(r.left+q.x,r.top+q.y)!==map.getCanvas())throw Error('group target obscured: '+JSON.stringify({x:r.left+q.x,y:r.top+q.y,element:document.elementFromPoint(r.left+q.x,r.top+q.y)?.id}));
      const h=a.hitTest(q);
      if(h?.gruppenKey!==key)throw Error('group changed before click');
      const model=karteRenderModell();
      const trueCoordinates=h.mitglieder.every(x=>{
        const m=model.marker.find(m=>m.renderKey===x.renderKey);
        return m&&m.ll[0]===x.ll[0]&&m.ll[1]===x.ll[1];
      });
      if(!trueCoordinates)throw Error('group registry must retain authoritative coordinates');
      return {point:[r.left+q.x,r.top+q.y],key,ids:h.mitglieder.map(x=>x.id),members:h.mitglieder.map(x=>x.renderKey)};
    },token);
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
  assert.deepEqual(first.concat(second).sort(),g.members.slice().sort(),'every member accessible, no duplicate');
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
