'use strict';
const assert=require('node:assert/strict');
const {run,assertCamera}=require('./_geospatial-k2-anbindung');
run('W3c Parkgrenzen',async({p,ready,status,hybridBereit,anfragen,bildAnfragen,wetterAnfragen,providerDrain,testKey})=>{
  await testKey();
  const counts=()=>[anfragen.filter(x=>x.art==='stil').length,anfragen.filter(x=>x.art==='tile').length,bildAnfragen.length,wetterAnfragen.length];
  const observe=async()=>{
    const cam=await p.evaluate(()=>{
      const a=KARTE_V2_DEV.adapter(),orig=maplibregl.Map.prototype.flyTo;
      let m;maplibregl.Map.prototype.flyTo=function(...args){m=this;return orig.apply(this,args);};
      try{a.flyTo({...a.camera(),duration:0});}finally{maplibregl.Map.prototype.flyTo=orig;}
      if(!m)throw Error('real map not observed');
      if(window.__w3cMap!==m)m.on('remove',()=>{if(window.__w3cMap===m)window.__w3cRemoved++;});
      window.__w3cMap=m;window.__w3cOld=a;window.__w3cRemoved=0;
      window.__w3cSources=Object.entries(m.getStyle().sources).filter(([,s])=>s.type==='vector'||s.type==='raster').map(([id])=>[id,m.getSource(id)]);
      return a.camera();
    });
    await p.waitForFunction(()=>__w3cMap.loaded()&&__w3cMap.areTilesLoaded()&&!__w3cMap.isMoving());
    await providerDrain();return cam;
  };
  const away=()=>p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'dossier'}));
  const back=()=>p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'karte'}));
  const parked=async()=>assert.equal(await p.evaluate(()=>KARTE_V2_DEV.adapter()===null&&!__w3cOld.ready()&&__w3cRemoved===0&&
    __w3cMap.getContainer()===$('k-v2-geparkt')&&KARTE_V2_RENDERER.quellenIds.every(id=>!__w3cMap.getSource(id))&&
    __w3cSources.every(([id,src])=>__w3cMap.getSource(id)===src)),true,'parked, no private sources');
  const gone=async()=>{assert.equal(await p.evaluate(()=>__w3cRemoved),1);assert.equal(await p.locator('#k-v2-geparkt').count(),0);};
  await p.click('#k-v2-hybrid');await hybridBereit();
  const cam=await observe(),before=counts();
  await p.click('#ktab-protokoll');await parked();
  await providerDrain();assert.deepEqual(counts(),before);
  await p.click('#ktab-karte');await hybridBereit();
  await p.waitForFunction(()=>__w3cMap.loaded()&&__w3cMap.areTilesLoaded());
  await providerDrain();
  assert.equal(await p.evaluate(()=>__w3cMap.getContainer()===$('k-v2-map')&&__w3cRemoved===0&&__w3cSources.every(([id,src])=>__w3cMap.getSource(id)===src)),true,'same hybrid after protocol');
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
  assert.deepEqual(counts(),before,'protocol tab does not reload providers at unchanged extent');

  // Capture the real park deadline callback, without waiting ten minutes or
  // changing global wall-clock time. Schedule it normally as well; invoke
  // it in a later browser turn to exercise the exact production teardown.
  await p.click('#k-v2-shadow');await status('Shadow bereit');await observe();
  const deadline=await p.evaluate(()=>{
    const orig=window.setTimeout;window.__w3cExpiry=null;window.__w3cDelay=null;
    window.setTimeout=function(fn,ms,...args){
      if(ms>300000&&ms<=600000){window.__w3cExpiry=()=>fn(...args);window.__w3cDelay=ms;}
      return orig.call(this,fn,ms,...args);
    };
    try{dispatch({type:'NAVIGATION',modul:'dossier'});}finally{window.setTimeout=orig;}
    return window.__w3cDelay;
  });
  assert.ok(Number.isFinite(deadline)&&deadline>300000&&deadline<=600000,'bounded expiry scheduled');
  await parked();const expiryCounts=counts();
  await p.evaluate(()=>{const expire=window.__w3cExpiry;if(typeof expire!=='function')throw Error('expiry not scheduled');expire();delete window.__w3cExpiry;});
  await gone();await providerDrain();assert.deepEqual(counts(),expiryCounts,'expiry does not fetch while absent');
  await back();await status('Shadow bereit');await observe();
  assert.ok(counts()[0]>expiryCounts[0],'expired style fetched again');

  await away();await parked();const revoked=counts();
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(false));await gone();
  await back();await ready();await providerDrain();
  assert.deepEqual(counts(),revoked,'revocation returns locally without provider requests');
  assert.equal(await p.evaluate(()=>VIEW.karte.onlineFreigabe),false);

  // Pending style transition has not settled: it must never park. Click
  // and navigate within one browser turn, before the fetch can complete.
  await observe();
  await p.evaluate(()=>{$('k-v2-voyager').click();dispatch({type:'NAVIGATION',modul:'dossier'});});
  await gone();assert.equal(await p.evaluate(()=>KARTE_V2_DEV.adapter()),null);
  await providerDrain();await back();await status('Voyager bereit');
  await observe();await away();await parked();
  await p.evaluate(()=>dispatch({type:'PROFIL_LEEREN'}));await gone();
  assert.equal(await p.evaluate(()=>KARTE_V2_DEV.adapter()),null);
}).catch(e=>{console.error(e);process.exitCode=1;});
