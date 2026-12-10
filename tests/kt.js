'use strict';
/* Required deterministic production-map acceptance, replacing the former
   SVG screenshot-only script. The other SVG comparison cases remain. */
const assert=require('node:assert/strict');
const {run,assertCamera}=require('./_geospatial-k2-anbindung');
run('Raster-Abnahme',async({p,f,kb,hit,status,bildAnfragen,anfragen,provider,providerDrain})=>{
 const cam=await p.evaluate(()=>KARTE_V2_DEV.adapter().camera());
 const view=async()=>{
  await p.waitForFunction(({pin,zone,kb})=>{
   const a=KARTE_V2_DEV.adapter();if(!a?.ready())return false;
   const hit=ll=>a.hitTest(a.project(ll));
   return hit([52.505,13.395])?.id===pin&&hit([52.505,13.415])?.id===zone&&hit([52.51,13.41])?.renderKey===kb;
  },{pin:f.pin,zone:f.zone,kb});
  assert.equal((await hit([52.51,13.41])).renderKey,kb);
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
 };
 await p.evaluate(()=>{
  const proto=maplibregl.Map.prototype,orig=proto.setStyle;
  proto.setStyle=function(...args){window.__ktMap=this;return orig.apply(this,args);};
  window.__ktRestore=()=>{proto.setStyle=orig;};
 });
 try{
  const before=bildAnfragen.length,vector=anfragen.length;
  await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');
  await p.waitForFunction(()=>{
   const m=window.__ktMap;if(!m?.loaded()||!m.areTilesLoaded()||m.isMoving())return false;
   const s=m.getStyle(),r=s.layers.filter(l=>l.type==='raster'&&typeof l.source==='string'&&l.source.startsWith('shadow-v2-bild'));
   return r.length===1&&m.isSourceLoaded(r[0].source)&&m.getLayoutProperty(r[0].id,'visibility')!=='none';
  });
  assert.ok(bildAnfragen.length>before,'real fixture raster request');
  assert.equal(anfragen.length,vector,'no vector request for imagery-only mode');
  await view();
  await p.screenshot({path:'k1.png'});
  await providerDrain();
  // Explicit manual source failure should leave a local-only map, not a
  // false success status. All important objects stay rendered.
  const failBefore=bildAnfragen.length;
  provider.bildFehler=true;
  await p.selectOption('#k-v2-bildwahl','brandenburg');
  await status('Luftbild nicht verfügbar');
  assert.ok(bildAnfragen.length>failBefore,'forced provider failure actually requested');
  assert.equal(await p.locator('#k-v2-leer').getAttribute('aria-pressed'),'true');
  await view();
  assert.ok(!(await p.locator('#k-v2-status').textContent()).includes('Bildkacheln geladen'));
  provider.bildFehler=false;
  await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');await view();
 }finally{await p.evaluate(()=>window.__ktRestore?.());}
}).catch(e=>{console.error(e);process.exitCode=1;});
