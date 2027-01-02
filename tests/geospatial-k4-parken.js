'use strict';
const assert=require('node:assert/strict');
const {run,assertCamera}=require('./_geospatial-k2-anbindung');
run('W3a lokaler Kartenlebenszyklus',async({p,f,kb,ready,anfragen,bildAnfragen,wetterAnfragen,providerDrain})=>{
  // Observe the actual map instance without exposing it through production API.
  const beobachten=()=>p.evaluate(()=>{
    const a=KARTE_V2_DEV.adapter(),cam=a.camera(),orig=maplibregl.Map.prototype.flyTo;
    let map;
    maplibregl.Map.prototype.flyTo=function(...args){map=this;return orig.apply(this,args);};
    try{a.flyTo({...cam,duration:0});}finally{maplibregl.Map.prototype.flyTo=orig;}
    if(!map)throw Error('real map not observed');
    if(window.__parkMap!==map)map.on('remove',()=>{if(window.__parkMap===map)window.__parkEntfernt++;});
    window.__parkMap=map;window.__parkAdapter=a;window.__parkEntfernt=0;
    return cam;
  });
  const fertig=async()=>{
    await p.waitForFunction(()=>__parkMap.loaded()&&__parkMap.areTilesLoaded()&&!__parkMap.isMoving());
    await providerDrain();
  };
  const verlassen=async(reiter=false)=>{
    if(reiter)await p.click('#ktab-protokoll');
    else await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'dossier'}));
    assert.equal(await p.locator('#k-v2-map').count(),0);
    assert.equal(await p.locator('#k-v2-geparkt').count(),1);
    assert.equal(await p.evaluate(()=>KARTE_V2_DEV.adapter()===null&&!__parkAdapter.ready()&&__parkAdapter.hitTest([0,0])===null&&
      __parkMap.getContainer()===$('k-v2-geparkt')&&$('k-v2-geparkt').hidden&&$('k-v2-geparkt').inert&&
      Object.keys(__parkMap.getStyle().sources).length===0&&__parkEntfernt===0),true,'hidden, no private sources or active adapter');
  };
  const cam=await beobachten();await fertig();
  // While the live map waits for a synchronous redraw of its own module, nothing of
  // it shows through either (see durchscheinend in geospatial-k4-parken-online.js).
  const umhaengen=await p.evaluate(()=>new Promise(ok=>{
    const o=new MutationObserver(()=>{const el=$('k-v2-umgehaengt');if(el){o.disconnect();ok(getComputedStyle(el).opacity);}});
    const ab=document.body.appendChild;
    document.body.appendChild=function(n){const r=ab.call(this,n);if(n.id==='k-v2-umgehaengt'){document.body.appendChild=ab;o.disconnect();ok(getComputedStyle(n).opacity);}return r;};
    renderModule();setTimeout(()=>ok('not reparented'),500);
  }));
  assert.equal(umhaengen,'0');await ready();
  assert.equal(await p.evaluate(()=>getComputedStyle($('k-v2-map')).opacity+getComputedStyle($('k-v2-map')).visibility),'1visible');
  await verlassen();
  // Normal actions in other modules may re-render; never resurrect a
  // hidden private snapshot. The current authorized model wins on return.
  await p.evaluate(id=>dispatch({type:'DOSSIER_SPERREN',id}),f.a);
  assert.equal(await p.locator('#k-v2-geparkt').count(),1);
  assert.equal(await p.evaluate(()=>Object.keys(__parkMap.getStyle().sources).length),0);
  await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'karte'}));await ready();
  assert.equal(await p.evaluate(()=>__parkMap.getContainer()===$('k-v2-map')&&__parkEntfernt===0&&KARTE_V2_DEV.adapter()!==__parkAdapter),true,'same map, newly authorized adapter');
  assert.equal(await p.locator('#k-v2-geparkt').count(),0);
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
  await p.waitForFunction(key=>{const a=KARTE_V2_DEV.adapter();return a?.ready()&&a.hitTest(a.project([52.51,13.41]))?.renderKey===key;},kb);
  assert.equal(await p.evaluate(()=>{const a=KARTE_V2_DEV.adapter();return a.hitTest(a.project([52.5,13.4]))===null&&a.hitTest(a.project([52.505,13.395]))===null;}),true,'locked data absent on return');
  await beobachten();await fertig();await verlassen(true);
  await p.click('#ktab-karte');await ready();
  assert.equal(await p.evaluate(()=>__parkMap.getContainer()===$('k-v2-map')&&__parkEntfernt===0&&KARTE_V2_DEV.adapter()!==__parkAdapter),true,'local protocol tab retains map');
  await beobachten();await fertig();await verlassen();
  // A newer authoritative working state must destroy the parked instance.
  await p.evaluate(()=>{asAnwenden({modul:'karte',karte:{lat:52.54,lon:13.46,zoom:15.5}});renderModule();});
  await ready();
  assert.equal(await p.evaluate(()=>__parkEntfernt),1);
  const neu=await p.evaluate(()=>KARTE_V2_DEV.adapter().camera());
  assert.ok(Math.abs(neu.center[0]-13.46)<1e-8&&Math.abs(neu.center[1]-52.54)<1e-8&&Math.abs(neu.zoom-15)<1e-8);
  await beobachten();await fertig();await verlassen();
  await p.evaluate(()=>Zugang.sperren('W3a Test'));
  assert.equal(await p.evaluate(()=>__parkEntfernt),1);
  assert.equal(await p.locator('#k-v2-geparkt').count(),0);
  assert.equal(await p.evaluate(()=>KARTE_V2_DEV.adapter()),null);
  assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],[0,0,0]);
}).catch(e=>{console.error(e);process.exitCode=1;});
