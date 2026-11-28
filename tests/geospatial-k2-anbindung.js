'use strict';
const assert=require('node:assert/strict');
const {run,assertCamera,assertFlatNorth}=require('./_geospatial-k2-anbindung');
run("Oberfläche",async({p,f,ka,kb,key,click,anfragen,bildAnfragen,wetterAnfragen})=>{
  await click([52.51,13.41],kb);assert.equal(await p.evaluate(()=>karteAuswahlSchluessel()),kb);
  assert.match(await p.locator('#k-auswahl').innerText(),/K2 Sued/);
  assert.equal(await p.locator('#k-v2-paneele #k-auswahl').count(),1);
  assert.equal(await p.locator('#k-v2-paneele #k-status').count(),1);
  assert.equal(await p.locator('#k-auswahl').count(),1);
  assert.equal(await p.locator('#k-status').count(),1);
  assert.match(await p.locator('#k-st-objekt').innerText(),/K2 Sued/);
  // K3f-2: panels are overlay siblings, not MapLibre children or a lower dock.
  const overlayBounds=()=>p.evaluate(()=>{
    const r=id=>{const b=$(id).getBoundingClientRect();return {left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height};};
    return {map:r('k-v2-map'),lage:r('k-status'),inspektor:r('k-auswahl')};
  });
  const panelsInside=()=>p.evaluate(()=>{
    const m=$('k-v2-map').getBoundingClientRect(), within=e=>{
      const r=e.getBoundingClientRect();return r.left>=m.left&&r.top>=m.top&&r.right<=m.right&&r.bottom<=m.bottom;
    };
    return within($('k-status'))&&within($('k-auswahl'));
  });
  assert.equal(await p.locator('#k-v2-buehne > #k-v2-paneele').count(),1);
  assert.equal(await p.locator('#k-v2-map #k-status, #k-v2-map #k-auswahl').count(),0);
  assert.equal(await panelsInside(),true);
  const ov=await overlayBounds();
  assert.ok(ov.lage.top-ov.map.top<20&&ov.map.right-ov.lage.right<65&&ov.lage.left>ov.map.left+ov.map.width/2,'Lage oben rechts, Navigation frei');
  assert.ok(ov.inspektor.left-ov.map.left<20&&ov.inspektor.top-ov.map.top<20,'Inspektor frei über Karte');
  assert.equal(await p.evaluate(()=>getComputedStyle($('k-v2-paneele')).pointerEvents),'none');
  const dragCam=await p.evaluate(()=>{window.__panelAdapter=KARTE_V2_DEV.adapter();return __panelAdapter.camera();});
  const dragNet=[anfragen.length,bildAnfragen.length,wetterAnfragen.length];
  const kopf=p.locator('#k-auswahl .k-pop-kopf strong');
  await kopf.scrollIntoViewIfNeeded();
  const dr=await kopf.boundingBox();assert.ok(dr);
  await p.mouse.move(dr.x+dr.width/2,dr.y+dr.height/2);
  await p.mouse.down();await p.mouse.move(dr.x+dr.width/2+24,dr.y+dr.height/2+32,{steps:5});await p.mouse.up();
  const gezogen=await overlayBounds();
  assert.ok(Math.abs((gezogen.inspektor.left-gezogen.map.left)-(ov.inspektor.left-ov.map.left)-24)<=2);
  assert.ok(Math.abs((gezogen.inspektor.top-gezogen.map.top)-(ov.inspektor.top-ov.map.top)-32)<=2);
  assert.equal(await panelsInside(),true);
  assert.equal(await p.evaluate(()=>karteAuswahlSchluessel()),kb);
  assert.equal(await p.evaluate(()=>__panelAdapter===KARTE_V2_DEV.adapter()),true);
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),dragCam);
  await p.evaluate(()=>karteAuswahlAnzeige());
  const neu=await overlayBounds();assert.ok(Math.abs(neu.inspektor.left-gezogen.inspektor.left)<=2&&Math.abs(neu.inspektor.top-gezogen.inspektor.top)<=2,'same object retains window position');
  assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],dragNet);
  assert.equal(await p.evaluate(({si})=>kartePanelObjekt(si,null),f),null,'duplicate ID without typed key');
  await click([52.505,13.395],key('pin',f.pin));
  assert.match(await p.locator('#k-auswahl').innerText(),/K2 Pin/);
  assert.ok(await p.locator('#pin-export').isVisible());
  assert.ok(await p.locator('#k-st-protokoll').isVisible());
  await click([52.505,13.415],key('zone',f.zone));
  assert.ok(await p.locator('#oz-name').isVisible());
  assert.ok(await p.locator('#oz-protokoll').isVisible());
  await click([52.51,13.41],kb);
  assert.match(await p.locator('#k-st-objekt').innerText(),/K2 Sued/);
  // K3e: collapsing the inspector is not deselection or a new weather query.
  const vorKlapp=[anfragen.length,bildAnfragen.length,wetterAnfragen.length];
  const klapp=p.locator('#k-v2-inspektor-klapp'), body=p.locator('#k-v2-inspektor-body');
  assert.equal(await klapp.getAttribute('aria-expanded'),'true');
  await klapp.click();
  assert.equal(await body.isVisible(),false);
  assert.equal(await klapp.getAttribute('aria-expanded'),'false');
  assert.equal(await p.evaluate(()=>karteAuswahlSchluessel()),kb);
  await p.evaluate(()=>karteAuswahlAnzeige());
  assert.equal(await body.isVisible(),false,'same selection retains collapse');
  await klapp.click();
  assert.equal(await body.isVisible(),true);
  assert.equal(await klapp.getAttribute('aria-expanded'),'true');
  assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],vorKlapp);
  // A different selection opens its own inspector.
  await klapp.click();
  await click([52.505,13.395],key('pin',f.pin));
  assert.equal(await body.isVisible(),true);
  assert.equal(await klapp.getAttribute('aria-expanded'),'true');
  assert.equal(await p.evaluate(()=>VIEW.karte.auswahl),f.pin,'new pin selected');
  // The pin name is in the inspector header and the input value, not body.innerText().
  assert.equal(await p.locator('#k-auswahl .k-pop-kopf strong').innerText(),'K2 Pin');
  assert.equal(await body.locator('#pin-name').inputValue(),'K2 Pin');
  await click([52.51,13.41],kb);
  // K3c-1: the legend is a real filter control, not a second data store.
  assert.equal(await p.locator('#k-v2-legendenliste input').count(),8);
  assert.ok(await p.locator('#k-v2-kamera').innerText().then(s=>s.includes('Zoom')));
  assert.equal(await p.locator('#k-v2-map .maplibregl-ctrl-scale').count(),1);
  await p.locator('#k-v2-legende summary').click();
  assert.equal(await p.locator('#k-v2-legendenliste canvas[data-symbol]').count(),6);
  assert.equal(await p.evaluate(()=>{
    const canvases=[...document.querySelectorAll('#k-v2-legendenliste canvas[data-symbol]')];
    return canvases.every(c=>{
      const b=KARTE_V2_RENDERER.symbolBild(c.dataset.symbol),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      return c.width===b.width&&c.height===b.height&&d.every((v,i)=>i%4===3||b.data[i-i%4+3]===255?v===b.data[i]:true);
    });
  }),true,'Legende nutzt dieselbe Silhouette und opake Farbe wie Renderer');
  const legendCam=await p.evaluate(()=>{window.__legendenAdapter=KARTE_V2_DEV.adapter();return __legendenAdapter.camera();});
  const legendVorNetz=[anfragen.length,bildAnfragen.length,wetterAnfragen.length];
  await p.uncheck('#k-v2-eb-pins');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem(STORAGE_KEY+'.kartenwahl')).ebenen.pins),false);
  assert.equal(await p.evaluate(()=>Object.hasOwn(JSON.parse(localStorage.getItem(STORAGE_KEY+'.kartenwahl')),'cartoKey')),false,'file-only key stays out of browser storage');
  await p.waitForFunction(ll=>{const a=KARTE_V2_DEV.adapter();return a?.ready()&&a.hitTest(a.project(ll))===null;},[52.505,13.395]);
  assert.equal(await p.evaluate(()=>VIEW.karte.ebenen.pins),false);
  await p.check('#k-v2-eb-pins');
  await p.waitForFunction(({ll,id})=>{const a=KARTE_V2_DEV.adapter();return a?.hitTest(a.project(ll))?.id===id;},{ll:[52.505,13.395],id:f.pin});
  await p.uncheck('#k-v2-eb-sichtungen');
  await p.waitForFunction(ll=>{const a=KARTE_V2_DEV.adapter();return a?.hitTest(a.project(ll))===null;},[52.51,13.41]);
  assert.equal(await p.locator('#k-auswahl').isVisible(),false);
  assert.ok(!(await p.locator('#k-status').innerText()).includes('K2 Sued'));
  await p.check('#k-v2-eb-sichtungen');
  await p.waitForFunction(({ll,key})=>{const a=KARTE_V2_DEV.adapter();return a?.hitTest(a.project(ll))?.renderKey===key;},{ll:[52.51,13.41],key:kb});
  assert.equal(await p.evaluate(()=>__legendenAdapter===KARTE_V2_DEV.adapter()),true);
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),legendCam);
  assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],legendVorNetz);
  await p.locator('#k-v2-legende summary').click();
  await click([52.51,13.41],kb);
  assert.equal(await p.evaluate(()=>karteAuswahlSchluessel()),kb,'selection before fullscreen');
  // K3c-2: enlarge the same MapLibre instance, retain camera and selection.
  const layoutVor=await p.evaluate(()=>{window.__layoutAdapter=KARTE_V2_DEV.adapter();return {cam:__layoutAdapter.camera(),h:$('k-v2-map').clientHeight};});
  const layoutNetz=[anfragen.length,bildAnfragen.length,wetterAnfragen.length];
  await p.click('#k-v2-voll');
  assert.equal(await p.locator('#k-v2-voll').getAttribute('aria-pressed'),'true');
  assert.ok(await p.evaluate(h=>$('k-v2-map').clientHeight>h,layoutVor.h));
  assert.equal(await p.evaluate(()=>__layoutAdapter===KARTE_V2_DEV.adapter()),true);
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),layoutVor.cam);
  assert.equal(await p.evaluate(()=>karteAuswahlSchluessel()),kb);
  assert.equal(await p.locator('#k-v2-paneele #k-status').count(),1);
  assert.equal(await panelsInside(),true);
  // Actual layout at small viewport, then restore before camera comparisons.
  await p.setViewportSize({width:800,height:600});
  await p.waitForFunction(()=>Math.abs($('k-v2-panel').getBoundingClientRect().width-innerWidth)<=2);
  assert.ok(await p.locator('#k-v2-voll').isVisible());
  assert.ok(await p.evaluate(()=>{const a=$('k-v2-map').getBoundingClientRect(),b=$('k-v2-panel').getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1;}),'Karte bleibt im Vollbildrahmen');
  assert.equal(await panelsInside(),true,'both overlays stay within map on small viewport');
  await p.setViewportSize({width:1500,height:1100});
  await p.locator('#k-v2-voll').focus();await p.keyboard.press('Escape');
  assert.equal(await p.locator('#k-v2-voll').getAttribute('aria-pressed'),'false');
  assert.equal(await p.evaluate(()=>__layoutAdapter===KARTE_V2_DEV.adapter()),true);
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),layoutVor.cam);
  assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],layoutNetz);
}).catch(e=>{console.error(e);process.exitCode=1;});
