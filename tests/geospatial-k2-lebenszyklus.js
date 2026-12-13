'use strict';
const assert=require('node:assert/strict');
const {run,assertCamera,assertFlatNorth}=require('./_geospatial-k2-anbindung');
run("Zugang und Lebenszyklus",async({p,f,ka,kb,key,hit,click,ready,status,stilAbrufe,hybridBereit,anfragen,bildAnfragen})=>{
  // Independent provider fixture, no earlier scenario state needed.
  await p.evaluate(()=>{karteSchluesselWaehlen('K2C_FIXTURE+/k');VIEW.karte.ebenen.kacheln=false;});
  await p.evaluate(()=>{VIEW.karte.messen=false;VIEW.karte.messPts=[];karteRendererDatenAktualisieren();});
  await p.evaluate(()=>{window.__alt=KARTE_V2_DEV.adapter();});
  await p.evaluate(({si,key})=>{karteWaehlen(si,false,key);karteBezugSetzen(si);},{si:f.si,key:ka});
  assert.match(await p.locator('#k-auswahl').innerText(),/K2 Nord/);
  await p.evaluate(id=>dispatch({type:'DOSSIER_SPERREN',id}),f.a);
  assert.equal(await p.locator('#k-auswahl').isVisible(),false,'locked selected object not rebound to other SI');
  assert.ok(!(await p.locator('#k-status').innerText()).includes('K2 Nord'));
  assert.equal(await p.evaluate(({si,key})=>karteBezugModell(si,key),{si:f.si,key:ka}),null);
  assert.equal(await p.evaluate(()=>__alt.ready()&&__alt===KARTE_V2_DEV.adapter()),true,'authorized snapshot updated in retained renderer');
  await ready();
  await p.waitForFunction(k=>{const a=KARTE_V2_DEV.adapter();return a?.ready()&&a.hitTest(a.project([52.51,13.41]))?.renderKey===k;},kb);
  assert.equal(await hit([52.5,13.4]),null);assert.equal(await hit([52.505,13.395]),null);assert.equal(await hit([52.505,13.415]),null);
  assert.equal((await hit([52.51,13.41])).renderKey,kb);
  await p.evaluate(()=>{VIEW.karte.sichtungFokus=null;VIEW.karte.ebenen.sichtungen=false;karteRendererDatenAktualisieren();});
  assert.equal(await hit([52.51,13.41]),null,'Treffer bereits vor Worker-Update ungültig');
  await p.evaluate(()=>{VIEW.karte.ebenen.sichtungen=true;karteRendererDatenAktualisieren();});
  await p.waitForFunction(()=>{const a=KARTE_V2_DEV.adapter();return !!a.hitTest(a.project([52.51,13.41]));});
  await p.evaluate(()=>{VIEW.karte.messen=true;VIEW.karte.messPts=[];});
  await click([52.51,13.41],kb);assert.deepEqual(await p.evaluate(()=>VIEW.karte.messPts),[[52.51,13.41]],'Messpunkt rastet an realer Sichtung ein');
  await p.evaluate(()=>{VIEW.karte.messen=false;VIEW.karte.messPts=[];karteRendererDatenAktualisieren();});
  // Echter Neuaufbau mit unabhängiger Kamera, Stil und Gebäudewunsch; neuer Key
  // wird aus VIEW aufgelöst, nicht aus dem alten Kontext übernommen.
  await p.click('#k-v2-voyager');await status('Voyager bereit');
  await p.click('#k-v2-gebaeude');
  await p.evaluate(()=>KARTE_V2_DEV.adapter().flyTo({center:[13.406,52.506],zoom:14.25,pitch:45,bearing:22,duration:0}));
  await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.camera()?.pitch===45);
  const neuCam=await p.evaluate(()=>KARTE_V2_DEV.adapter().camera());
  const neuKey='K2C_SECOND+/k', vorher=anfragen.length, vorKeywechsel=stilAbrufe();
  // T1: associate transformations with the newly constructed Map instance,
  // not with delivery time of an already queued request from the old map.
  await p.evaluate(k=>{
    const Original=maplibregl.Map;
    window.__neueTransforms=[];
    maplibregl.Map=class extends Original{
      constructor(opts){
        const transform=opts.transformRequest;
        super({...opts,transformRequest:(url,...args)=>{
          const result=transform(url,...args);
          const u=new URL(result.url,location.href);
          if(u.hostname==='basemaps.cartocdn.com'||u.hostname.endsWith('.basemaps.cartocdn.com'))
            window.__neueTransforms.push({key:u.searchParams.get('key'),art:u.pathname.endsWith('.mvt')?'tile':'sonst'});
          return result;
        }});
      }
    };
    window.__restoreMap=()=>{maplibregl.Map=Original;delete window.__restoreMap;};
    window.__alt=KARTE_V2_DEV.adapter();VIEW.karte.cartoKey=k;renderModule();
  },neuKey);
  try{await status('Voyager bereit');}
  finally{await p.evaluate(()=>window.__restoreMap?.());}
  assert.equal(await p.evaluate(()=>__alt.ready()),false);
  assert.equal(stilAbrufe(),vorKeywechsel+1,'Keywechsel verlangt frischen Stil');
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),neuCam);
  assert.equal(await p.locator('#k-v2-gebaeude').getAttribute('aria-pressed'),'true');
  const neueTransforms=await p.evaluate(()=>window.__neueTransforms);
  assert.ok(neueTransforms.some(x=>x.art==='tile'),'neue Map hat Vektorkacheln angefordert');
  assert.ok(neueTransforms.every(x=>x.key===neuKey),'ausschließlich neuer Schlüssel bei Transformation der neuen Map');
  const neuAnfragen=anfragen.slice(vorher);
  assert.ok(neuAnfragen.some(x=>x.art==='tile'&&x.key===neuKey),'neuer Schlüssel im tatsächlichen Tileabruf');
  assert.deepEqual(neuAnfragen.filter(x=>x.art==='stil'),[{art:'stil',key:neuKey,referer:''}]);
  assert.ok(neuAnfragen.every(x=>!x.referer),'kein Referrer auch bei auslaufenden Anfragen');
  assert.equal(await p.evaluate(k=>Object.values(localStorage).some(v=>v.includes(k)),neuKey),false);
  await p.click('#k-v2-flach');await p.waitForFunction(()=>KARTE_V2_DEV.adapter().camera().pitch===0&&KARTE_V2_DEV.adapter().camera().bearing===0);
  const pinCam=await p.evaluate(()=>KARTE_V2_DEV.adapter().camera());
  for(const [stil,bezeichnung,ll] of [['voyager','Voyager',[52.503,13.407]],['shadow','Shadow',[52.504,13.408]]]){
    if(stil==='shadow'){await p.click('#k-v2-shadow');await status('Shadow bereit');}
    await p.evaluate(()=>{window.__alt=KARTE_V2_DEV.adapter();VIEW.karte.pinSetzen=true;});
    const n=await p.evaluate(()=>PROFIL.pins.length), vorPin=stilAbrufe();
    await click(ll);assert.equal(await p.evaluate(()=>PROFIL.pins.length),n+1,'gemeinsame Pin-Aktion '+stil);
    await status(bezeichnung+' bereit');
    assert.equal(await p.evaluate(()=>__alt===KARTE_V2_DEV.adapter()&&__alt.ready()),true,'Renderer bleibt erhalten '+stil);
    assert.equal(stilAbrufe(),vorPin,'kein Stilabruf bei Pinanlage '+stil);
    assert.ok(await p.locator('#pin-name').isVisible(),'neuer Pin im Inspektor');
    assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),pinCam);
    assert.equal(await p.locator('#k-v2-gebaeude').getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('#k-v2-'+stil).getAttribute('aria-pressed'),'true');
  }
  const vorModulwechsel=stilAbrufe();
  // Leave fullscreen and the module in the same JS turn: the container
  // resize is not yet observed by MapLibre (deterministic worst case of the
  // former click-then-navigate timing; found by CI on K6d).
  await p.evaluate(()=>{$('k-v2-voll').click();window.__alt=KARTE_V2_DEV.adapter();dispatch({type:'NAVIGATION',modul:'dossier'});});
  assert.equal(await p.locator('#k-v2-map').count(),0);
  assert.equal(await p.evaluate(()=>__alt.ready()),false);
  await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'karte'}));await status('Shadow bereit');
  assert.equal(await p.locator('#k-v2-voll').getAttribute('aria-pressed'),'false','Modulwechsel beendet Vollbild');
  assert.ok(await p.evaluate(()=>KARTE_V2_DEV.adapter()!==__alt));
  assert.equal(stilAbrufe(),vorModulwechsel,'kein Stilabruf nach Modulwechsel');
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),pinCam);
  assert.equal(await p.locator('#k-v2-gebaeude').getAttribute('aria-pressed'),'true');
  await p.click('#k-v2-hybrid');await hybridBereit();
  await p.click('#k-v2-voll');
  /* Reale Zugangssperre und erneute Freigabe, ohne Navigation oder Neuladen. */
  await p.evaluate(()=>{window.__alt=KARTE_V2_DEV.adapter();Zugang.sperren('K2-Test');});
  assert.equal(await p.evaluate(()=>__alt.ready()),false);
  assert.equal(await p.locator('#k-v2-map canvas').count(),0);
  const gesperrt=anfragen.length, bildGesperrt=bildAnfragen.length;
  await p.fill('#gate-pw','pw-test-123');await p.click('#gate-go');
  await p.waitForFunction(()=>!document.body.classList.contains('locked'));
  await status('Shadow bereit');
  assert.ok(await p.evaluate(()=>KARTE_V2_DEV.adapter()!==__alt));
  assert.equal(await p.locator('#k-v2-shadow').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#k-v2-gebaeude').getAttribute('aria-pressed'),'true','neue entsperrte Sitzung nutzt Shadow-Gebäudestandard');
  assert.equal(await p.locator('#k-v2-voll').getAttribute('aria-pressed'),'false','Sperre verwirft Layoutzustand');
  assert.ok(anfragen.slice(gesperrt).some(x=>x.art==='tile'),'Shadow nach Entsperrung frisch geladen');
  assert.equal(bildAnfragen.length,bildGesperrt,'kein automatischer erneuter Bildabruf nach Sperre');
  const nachSperre=stilAbrufe();await p.click('#k-v2-voyager');await status('Voyager bereit');
  assert.equal(stilAbrufe(),nachSperre+1,'Stil nach Sperre frisch abrufen');
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');
}).catch(e=>{console.error(e);process.exitCode=1;});
