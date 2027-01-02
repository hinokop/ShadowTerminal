'use strict';
const assert=require('node:assert/strict');
const {run,assertCamera}=require('./_geospatial-k2-anbindung');
run('W3b Online-Kartenlebenszyklus',async({p,f,kb,ready,status,hybridBereit,anfragen,bildAnfragen,wetterAnfragen,providerDrain,testKey})=>{
  await testKey();
  // Capture the real transform callback at construction, without exposing
  // the provider key or adding a production test interface.
  await p.evaluate(()=>{
    const Original=maplibregl.Map;
    maplibregl.Map=class extends Original{
      constructor(opts){super(opts);window.__w3Map=this;window.__w3Transform=opts.transformRequest;}
    };
    window.__w3Restore=()=>{maplibregl.Map=Original;};
    KARTE_V2_DEV.unmount(true,true);renderModule();
  });
  try{await ready();}finally{await p.evaluate(()=>window.__w3Restore());}
  const counts=()=>[anfragen.filter(x=>x.art==='stil').length,anfragen.filter(x=>x.art==='tile').length,bildAnfragen.length,wetterAnfragen.length];
  const settled=async()=>{
    await p.waitForFunction(()=>__w3Map.loaded()&&__w3Map.areTilesLoaded()&&!__w3Map.isMoving());
    await providerDrain();
  };
  await p.evaluate(()=>{
    const m=window.__w3Map;
    window.__w3Removed=0;m.on('remove',()=>window.__w3Removed++);
    window.__w3StyleCalls=0;const setStyle=m.setStyle;
    m.setStyle=function(...args){window.__w3StyleCalls++;return setStyle.apply(this,args);};
  });
  // Shadow, 02.01.2027: MapLibre's stylesheet sets the expanded attribution to
  // visibility:visible, so it stayed on screen in every other module. Every
  // element of the hidden container counts, whatever a stylesheet says.
  const durchscheinend=id=>p.evaluate(id=>{
    const el=document.getElementById(id),x=el.querySelector('.maplibregl-ctrl-attrib');
    if(!x)throw Error('attribution missing');
    x.classList.add('maplibregl-compact','maplibregl-compact-show');x.setAttribute('open','');
    if(getComputedStyle(x).visibility!=='visible')throw Error('fixture: attribution is not expanded');
    return [el,...el.querySelectorAll('*')].filter(e=>e.getClientRects().length&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(e=>e.className||e.tagName);
  },id);
  const startMode=async mode=>{
    await p.click('#k-v2-'+mode);
    if(mode==='hybrid')await hybridBereit();
    else if(mode==='luftbild')await status('Bildkacheln geladen');
    else await status(mode==='shadow'?'Shadow bereit':'Voyager bereit');
    await settled();
  };
  for(const mode of ['shadow','voyager','luftbild','hybrid']){
    await startMode(mode);
    const before=counts();
    const snapshot=await p.evaluate(()=>{
      const m=__w3Map,a=KARTE_V2_DEV.adapter();
      window.__w3OldAdapter=a;
      const privateIds=KARTE_V2_RENDERER.quellenIds;
      window.__w3Sources=Object.keys(m.getStyle().sources).filter(id=>!privateIds.includes(id)).map(id=>[id,m.getSource(id)]);
      return {cam:a.camera(),calls:__w3StyleCalls,sources:__w3Sources.length,w:m.getContainer().offsetWidth,h:m.getContainer().offsetHeight};
    });
    assert.ok(snapshot.sources>0,'positive provider control '+mode);
    if(mode==='hybrid')assert.equal(snapshot.sources,3,'detail + ground + vector');
    if(mode==='luftbild')assert.equal(snapshot.sources,2,'detail + ground');
    // W3d: actual full renders, terminal mutation and terminal navigation
    // must keep the same map AND adapter while the map module remains open.
    await p.evaluate(()=>{window.__w3Canvas=__w3Map.getCanvas();});
    for(const action of ['render','note','status','terminal-map']){
      await p.evaluate(async({action,id})=>{
        if(action==='render')renderModule();
        else if(action==='note'){
          const r=await dossierNotizDauerhaft(id,'W3d '+Date.now(),'Terminal');
          if(!r?.ok)throw Error('terminal note failed');
        }else if(action==='status'){
          const d=STATE.dossiers.entitaeten[id],st=SCENARIO.dossierStatus.find(x=>x.id!==d.status);
          if(!st)throw Error('missing status fixture');
          dispatch({type:'DOSSIER_STATUS',id,status:st.id});
        }else if(await terminalNavigation('map',[])!==0)throw Error('terminal map failed');
      },{action,id:f.b});
      await settled();
      assert.equal(await p.evaluate(n=>__w3Removed===0&&__w3StyleCalls===n&&__w3Map.getContainer()===$('k-v2-map')&&__w3Map.getCanvas()===__w3Canvas&&KARTE_V2_DEV.adapter()===__w3OldAdapter&&__w3Sources.every(([id,src])=>__w3Map.getSource(id)===src),snapshot.calls),true,'same instance on '+mode+' '+action);
      assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),snapshot.cam);
      assert.deepEqual(counts(),before,'no provider reload on '+mode+' '+action);
    }
    // W3g: use the real inspector's two-stage zone deletion, not a
    // synthetic map update. Creation and deletion must preserve the
    // actual provider sources, canvas, adapter, camera and request counts.
    const zone=await p.evaluate(()=>{
      dispatch({type:'OZONE_ANGELEGT',ll:[52.507,13.418],name:'W3g Zone'},{karteAnlage:true});
      return PROFIL.zonen.at(-1).id;
    });
    await p.locator('#oz-weg').waitFor();
    await p.click('#oz-weg');await p.click('#oz-weg-ja');
    await p.waitForFunction(id=>!PROFIL.zonen.some(z=>z.id===id)&&!karteRenderModell().zonen.some(z=>z.id===id),zone);
    await settled();
    assert.equal(await p.evaluate(n=>__w3Removed===0&&__w3StyleCalls===n&&__w3Map.getCanvas()===__w3Canvas&&KARTE_V2_DEV.adapter()===__w3OldAdapter&&__w3Sources.every(([id,src])=>__w3Map.getSource(id)===src),snapshot.calls),true,'zone deletion keeps provider and adapter '+mode);
    assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),snapshot.cam);
    assert.deepEqual(counts(),before,'zone deletion makes no new provider requests '+mode);
    await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'dossier'}));
    assert.equal(await p.evaluate(()=>KARTE_V2_DEV.adapter()===null&&!__w3OldAdapter.ready()&&__w3OldAdapter.hitTest([0,0])===null&&__w3Map.getContainer()===$('k-v2-geparkt')&&$('k-v2-geparkt').inert&&$('k-v2-geparkt').getAttribute('aria-hidden')==='true'&&
      KARTE_V2_RENDERER.quellenIds.every(id=>!__w3Map.getSource(id))&&__w3Sources.every(([id,src])=>__w3Map.getSource(id)===src)&&__w3Removed===0),true,'parked provider and no private sources '+mode);
    assert.deepEqual(await durchscheinend('k-v2-geparkt'),[],'nothing of the parked map shows in another module: '+mode);
    if(mode==='hybrid'){
      await p.evaluate(id=>dispatch({type:'DOSSIER_SPERREN',id}),f.a);
      assert.equal(await p.locator('#k-v2-geparkt').count(),1);
    }
    await providerDrain();assert.deepEqual(counts(),before,'no provider request while parked '+mode);
    assert.equal(await p.evaluate(()=>terminalNavigation('map',[])),0);
    await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready());
    await settled();
    assert.equal(await p.evaluate(n=>__w3Removed===0&&__w3StyleCalls===n&&__w3Map.getContainer()===$('k-v2-map')&&__w3Sources.every(([id,src])=>__w3Map.getSource(id)===src)&&KARTE_V2_DEV.adapter()!==__w3OldAdapter,snapshot.calls),true,'same map, style and provider source identity '+mode);
    assert.deepEqual(await p.evaluate(()=>[$('k-v2-map').offsetWidth,$('k-v2-map').offsetHeight]),[snapshot.w,snapshot.h],'same map extent '+mode);
    assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),snapshot.cam);
    assert.deepEqual(counts(),before,'no style/vector/raster/weather reload at unchanged extent '+mode);
    if(mode==='shadow'){
      await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'dossier'}));
      assert.equal(await p.locator('#k-v2-geparkt').count(),1);
      assert.equal(await p.evaluate(id=>terminalNavigation('map',[id]),f.pin),0);
      await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready());
      await settled();
      assert.equal(await p.evaluate(()=>__w3Removed===0&&__w3Map.getCanvas()===__w3Canvas&&__w3Map.getContainer()===$('k-v2-map')),true,'explicit new camera retains parked provider map');
      const target=await p.evaluate(()=>KARTE_V2_DEV.adapter().camera());
      assert.ok(Math.abs(target.center[0]-13.395)<1e-8&&Math.abs(target.center[1]-52.505)<1e-8&&target.zoom>=14.5,'terminal target wins');
      await p.evaluate(cam=>{VIEW.karte.bezug=null;VIEW.karte.auswahl=null;KARTE_V2_DEV.adapter().flyTo({...cam,duration:0});},snapshot.cam);
      await settled();
    }
  }
  await p.waitForFunction(key=>{const a=KARTE_V2_DEV.adapter();return a?.ready()&&a.hitTest(a.project([52.51,13.41]))?.renderKey===key;},kb);
  assert.equal(await p.evaluate(()=>{const a=KARTE_V2_DEV.adapter();return a.hitTest(a.project([52.5,13.4]))===null&&a.hitTest(a.project([52.505,13.395]))===null;}),true,'current access after hybrid return');
  // Exercise the real map constructor's request hook while parked. No
  // network is sent by this direct invocation; verify the locally
  // substituted URL and that the invalidated map is actually destroyed.
  await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'dossier'}));
  const before=counts();
  const blocked=await p.evaluate(()=>__w3Transform('https://tiles.basemaps.cartocdn.com/v/fixture/vectortiles/test/14/1/1.mvt'));
  assert.equal(blocked.url,'data:application/octet-stream;base64,');
  await p.waitForFunction(()=>__w3Removed===1&&!$('k-v2-geparkt'));
  assert.deepEqual(counts(),before);
  await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'karte'}));await hybridBereit();
  assert.ok(await p.evaluate(()=>KARTE_V2_DEV.adapter()!==__w3OldAdapter));
  // Observe another real MapLibre instance, now test that a changed
  // credential while absent forces a new style fetch with the new key.
  await p.click('#k-v2-shadow');await status('Shadow bereit');
  await p.evaluate(()=>{
    const a=KARTE_V2_DEV.adapter(),orig=maplibregl.Map.prototype.flyTo;
    maplibregl.Map.prototype.flyTo=function(...args){window.__w3Map=this;return orig.apply(this,args);};
    try{a.flyTo({...a.camera(),duration:0});}finally{maplibregl.Map.prototype.flyTo=orig;}
    window.__w3Removed=0;__w3Map.on('remove',()=>window.__w3Removed++);
  });
  await settled();
  await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'dossier'}));
  assert.equal(await p.locator('#k-v2-geparkt').count(),1);
  const old=anfragen.length,key='K2C_ROTATED_W3+/k';
  await p.evaluate(k=>karteSchluesselWaehlen(k),key);
  assert.equal(await p.evaluate(()=>__w3Removed),1,'key change destroys parked map immediately');
  assert.equal(await p.locator('#k-v2-geparkt').count(),0);
  await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'karte'}));await status('Shadow bereit');
  assert.equal(await p.evaluate(()=>__w3Removed),1);
  assert.equal(await p.locator('#k-v2-geparkt').count(),0);
  assert.ok(anfragen.slice(old).some(x=>x.art==='stil'&&x.key===key));
  assert.ok(anfragen.slice(old).some(x=>x.art==='tile'&&x.key===key));
}).catch(e=>{console.error(e);process.exitCode=1;});
