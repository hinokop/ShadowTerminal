'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {run,assertCamera,assertFlatNorth}=require('./_geospatial-k2-anbindung');
run("Basiskarten und Anbieterfehler",async({p,f,ka,kb,key,hit,click,ready,anfragen,bildAnfragen,wetterAnfragen,provider,providerDrain,wmtsAnfragen})=>{
  await click([52.51,13.41],kb);
  const status=text=>p.waitForFunction(text=>$('k-v2-status')?.textContent.includes(text),text);
  const stilAbrufe=()=>anfragen.filter(x=>x.art==='stil').length;
  const detailAnfragen=()=>bildAnfragen.filter(a=>new URL(a.url).hostname!=='tiles.maps.eox.at').length;
  const grundAnfragen=()=>bildAnfragen.length-detailAnfragen();
  const grundBereit=()=>status('Grundabdeckung: Sentinel-2 2016/2017, grobe historische Übersicht (Kacheln geladen)');
  const fixtureKey='K2C_FIXTURE+/k';
  // K6d: the local image archive is on by default. The network and RAM
  // contracts below are exercised with an explicitly stored opt-out (the
  // production writer); W3g switches it back on through the UI.
  assert.equal(await p.evaluate(()=>VIEW.karte.bildspeicher),true,'archive on by default');
  assert.equal(await p.evaluate(()=>{VIEW.karte.bildspeicher=false;return karteWahlSpeichern('bildspeicher')&&JSON.parse(localStorage.getItem(STORAGE_KEY+'.kartenwahl')).bildspeicher===false;}),true);
  // Frisches Browserprofil: die echte Datei-Quelle wird schon beim Appstart aufgelöst.
  const dateiKey=await p.evaluate(()=>window.KARTEN_SCHLUESSEL?.carto?.trim()||'');
  if(process.env.CI)assert.ok(dateiKey,'CI-Datei-Fixture fehlt');
  if(dateiKey){
    assert.ok(await p.evaluate(()=>VIEW.karte.cartoKey===window.KARTEN_SCHLUESSEL.carto.trim()));
    assert.ok(await p.evaluate(()=>!JSON.parse(localStorage.getItem(STORAGE_KEY+'.kartenwahl')||'{}').cartoKey));
    await p.click('#k-v2-voyager');await status('Voyager bereit');
    assert.ok(anfragen.length>0&&anfragen.every(x=>x.key===dateiKey&&!x.referer),'Dateiquelle und Referrer');
    await p.click('#k-v2-leer');await status('Ohne Basiskarte');
    anfragen.length=0;
  }
  await p.evaluate(()=>{window.KARTEN_SCHLUESSEL={carto:''};VIEW.karte.cartoKey='';VIEW.karte.anbieter='carto';renderModule();});
  await ready();
  const ohne=anfragen.length;await p.click('#k-v2-voyager');await status('Kein lokaler CARTO-Schlüssel');
  assert.equal(anfragen.length,ohne);
  await p.click('#k-v2-hybrid');await status('Kein lokaler CARTO-Schlüssel');await status('Bildkacheln geladen');
  assert.equal(anfragen.length,ohne,'Hybrid ohne Key nur Luftbild');
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');
  // Tatsächliches bestehendes Eingabefeld, Datei leer, keine neue V2-Persistenz.
  await p.locator('#k-carto-key').evaluate(el=>{el.closest('details').open=true;});
  await p.fill('#k-carto-key',fixtureKey);await p.locator('#k-carto-key').blur();
  await p.evaluate(()=>{VIEW.karte.ebenen.kacheln=false;VIEW.karte.messen=true;VIEW.karte.messPts=[[52.51,13.41]];karteRendererDatenAktualisieren();});
  await ready();
  assert.ok(await p.evaluate(k=>VIEW.karte.cartoKey===k&&!window.KARTEN_SCHLUESSEL.carto,fixtureKey));
  assert.ok(await p.evaluate(k=>JSON.parse(localStorage.getItem(STORAGE_KEY+'.kartenwahl')).cartoKey===k,fixtureKey));
  // Eine widersprechende Datei darf den bereits aufgelösten Browser-Key nicht übersteuern.
  await p.evaluate(()=>{window.KARTEN_SCHLUESSEL={carto:'K2C_OTHER_FILE'};});
  const cam=await p.evaluate(()=>KARTE_V2_DEV.adapter().camera());
  await p.click('#k-v2-voyager');await status('Voyager bereit');
  assert.ok(anfragen.some(x=>x.art==='tile'),'echter Vektorabruf über Fixture');
  assert.equal((await hit([52.51,13.41])).renderKey,kb);
  assert.equal(await p.evaluate(()=>karteAuswahlSchluessel()),kb);
  assert.deepEqual(await p.evaluate(()=>VIEW.karte.messPts),[[52.51,13.41]]);
  assert.equal(await p.locator('#k-v2-gebaeude').isEnabled(),true);
  assert.equal(await p.locator('#k-v2-gebaeude').getAttribute('aria-pressed'),'false');
  await p.click('#k-v2-gebaeude');
  assert.equal(await p.locator('#k-v2-gebaeude').getAttribute('aria-pressed'),'true');
  await p.click('#k-v2-geneigt');
  await p.waitForFunction(()=>Math.abs(KARTE_V2_DEV.adapter().camera().pitch-60)<0.001);
  assert.equal((await p.evaluate(()=>KARTE_V2_DEV.adapter().camera())).zoom,cam.zoom);
  await p.click('#k-v2-flach');
  await p.waitForFunction(()=>KARTE_V2_DEV.adapter().camera().pitch===0&&KARTE_V2_DEV.adapter().camera().bearing===0);
  assert.equal(await p.locator('#k-v2-gebaeude').getAttribute('aria-pressed'),'true','unabhängig von Neigung');
  await p.click('#k-v2-shadow');await status('Shadow bereit');
  assert.equal(await p.locator('#k-v2-gebaeude').getAttribute('aria-pressed'),'true','Gebäudewunsch über Stilwechsel');
  assert.equal(await p.locator('#k-v2-shadow').getAttribute('aria-pressed'),'true');
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
  assert.equal((await hit([52.51,13.41])).renderKey,kb);
  assert.equal(await p.evaluate(()=>karteAuswahlSchluessel()),kb);
  assert.deepEqual(await p.evaluate(()=>VIEW.karte.messPts),[[52.51,13.41]]);
  await p.click('#k-v2-voyager');await status('Voyager bereit');
  await p.click('#k-v2-gebaeude');
  assert.equal(await p.locator('#k-v2-gebaeude').getAttribute('aria-pressed'),'false');
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
  assert.equal((await hit([52.51,13.41])).renderKey,kb);
  assert.ok(anfragen.every(x=>x.key===fixtureKey&&!x.referer),'Schlüssel und Referrer');
  assert.ok(!(await p.locator('body').innerText()).includes(fixtureKey));
  assert.equal(await p.evaluate(k=>Object.keys(localStorage).some(n=>n!==STORAGE_KEY+'.kartenwahl'&&localStorage.getItem(n).includes(k)),fixtureKey),false,'keine zusätzliche Schlüsselpersistenz');
  // ready() bedeutet Layer installiert, nicht GeoJSON-Worker fertig.
  // Auf einen tatsächlich gerenderten Treffer warten, nicht nur auf Registrierung.
  const rueckfallTreffer=async()=>{
    await p.waitForFunction(({ll,k})=>{
      const a=KARTE_V2_DEV.adapter();
      return a?.ready()&&a.hitTest(a.project(ll))?.renderKey===k;
    },{ll:[52.51,13.41],k:kb});
    assert.equal((await hit([52.51,13.41]))?.renderKey,kb);
    assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
    assert.equal(await p.evaluate(()=>karteAuswahlSchluessel()),kb);
    assert.deepEqual(await p.evaluate(()=>VIEW.karte.messPts),[[52.51,13.41]]);
    assert.equal(await p.locator('#k-v2-leer').getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('#k-v2-gebaeude').isDisabled(),true);
  };
  // Teilstörung beim Stilstart: eine echte HTTP-500-Kachel, übrige gültig.
  provider.netz='einzelfehler';await p.click('#k-v2-voyager');await status('Voyager bereit');
  await status('Einzelne Kacheln nicht verfügbar');
  assert.equal(provider.einzelFehler,1);assert.equal(await p.locator('#k-v2-voyager').getAttribute('aria-pressed'),'true');
  await p.waitForFunction(k=>{const a=KARTE_V2_DEV.adapter();return a?.ready()&&a.hitTest(a.project([52.51,13.41]))?.renderKey===k;},kb);
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
  provider.netz='stilfehler';await p.click('#k-v2-shadow');await status('CARTO-Stil nicht verfügbar');
  await rueckfallTreffer();
  assert.equal(await p.evaluate(()=>karteOnlineFreigegeben()&&JSON.parse(localStorage.getItem(STORAGE_KEY+'.kartenwahl')).onlineFreigabe.wert===true),true,'provider failure does not revoke permission');
  provider.netz='kachelfehler';await p.click('#k-v2-shadow');await status('CARTO-Ressource nicht verfügbar');
  await rueckfallTreffer();
  // Amtliches Luftbild in der echten Anwendungsansicht: kein CARTO-Abruf,
  // lokale Objekte, Kamera und Messung erhalten; kein automatischer Providerwechsel.
  provider.netz='ok';
  const vorBild=anfragen.length, vorherBild=bildAnfragen.length;
  assert.equal(await p.locator('#k-v2-luftbild').innerText(),'Luftbild');
  assert.equal(await p.locator('#k-v2-berlin2024').count(),0);
  assert.equal(await p.locator('#k-v2-bildwahl').isVisible(),false);
  await p.click('#k-v2-luftbild');
  try{await status('Bildkacheln geladen');}
  catch(e){throw Error('Anwendungs-Luftbild: '+await p.locator('#k-v2-status').innerText()+'; WMS-Anfragen: '+bildAnfragen.length,{cause:e});}
  assert.ok(bildAnfragen.length>vorherBild);assert.equal(anfragen.length,vorBild,'kein CARTO-Abruf bei Bildwahl');
  assert.equal(await p.locator('#k-v2-gebaeude').isDisabled(),true);
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
  await p.waitForFunction(k=>{const a=KARTE_V2_DEV.adapter();return a?.ready()&&a.hitTest(a.project([52.51,13.41]))?.renderKey===k;},kb);
  assert.deepEqual(await p.evaluate(()=>VIEW.karte.messPts),[[52.51,13.41]]);
  await p.evaluate(()=>{window.__alt=KARTE_V2_DEV.adapter();KARTE_V2_DEV.unmount(true,true);renderModule();});
  await status('Bildkacheln geladen');
  assert.equal(await p.evaluate(()=>__alt.ready()),false);
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
  assert.equal(await p.locator('#k-v2-luftbild').getAttribute('aria-pressed'),'true');
  await p.evaluate(()=>KARTE_V2_DEV.adapter().flyTo({center:[14.33,51.76],zoom:14,duration:0}));
  await status('Brandenburg / Berlin DOP20');await status('Bildkacheln geladen');await grundBereit();
  assert.equal(await p.locator('#k-v2-bildwahl').inputValue(),'auto');
  await p.selectOption('#k-v2-bildwahl','berlin2024');await status('Mittelpunkt außerhalb des Anfragebereichs');
  await p.evaluate(()=>renderModule());await status('Mittelpunkt außerhalb des Anfragebereichs');
  assert.equal(await p.locator('#k-v2-bildwahl').inputValue(),'berlin2024');
  await p.selectOption('#k-v2-bildwahl','auto');await status('Brandenburg / Berlin DOP20');await status('Bildkacheln geladen');
  await p.evaluate(()=>KARTE_V2_DEV.adapter().flyTo({center:[7.596,50.359],zoom:14,duration:0}));
  await status('Rheinland-Pfalz DOP20');await status('Bildkacheln geladen');await grundBereit();
  assert.ok(bildAnfragen.some(a=>new URL(a.url).hostname==='geo4.service24.rlp.de'));
  await p.evaluate(()=>KARTE_V2_DEV.adapter().flyTo({center:[6.168,51.37],zoom:14,duration:0}));
  await status('Sentinel-2 Übersicht (EOX)');await status('Bildkacheln geladen');
  await p.evaluate(()=>KARTE_V2_DEV.adapter().flyTo({center:[6.56,51.3],zoom:16,duration:0}));
  await status('Nordrhein-Westfalen DOP10');await status('Bildkacheln geladen');await grundBereit();await status('nominal 10 cm');
  assert.ok(bildAnfragen.some(a=>new URL(a.url).hostname==='www.wms.nrw.de'));
  await p.evaluate(()=>KARTE_V2_DEV.adapter().flyTo({center:[151.21,-33.87],zoom:16,duration:0}));
  await status('Sentinel-2 Übersicht (EOX)');await status('Bildkacheln geladen');
  await status('nominal 10 m');await status('keine Gebäudedetailauflösung');await status('Overzoom');
  assert.ok(bildAnfragen.some(a=>new URL(a.url).hostname==='tiles.maps.eox.at'));
  await p.selectOption('#k-v2-bildwahl','rheinlandPfalz');await status('Mittelpunkt außerhalb des Anfragebereichs');
  await p.selectOption('#k-v2-bildwahl','auto');await status('Bildkacheln geladen');
  assert.equal(await p.locator('#k-v2-luftbild').getAttribute('aria-pressed'),'true');
  await p.evaluate(cam=>KARTE_V2_DEV.adapter().flyTo({...cam,duration:0}),cam);
  await p.waitForFunction(()=>KARTE_V2_DEV.adapter().camera().center[0]>13);
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');
  // Automatischer Rückfall auf die zweite zugelassene Quelle.
  provider.berlinFehler=true;
  await p.click('#k-v2-luftbild');await status('Brandenburg / Berlin DOP20');
  await status('Bildkacheln geladen');await status('Automatischer Quellenrückfall');
  provider.bildFehler=true;
  await p.selectOption('#k-v2-bildwahl','berlin2024');await status('Luftbild nicht verfügbar');
  provider.berlinFehler=false;
  await rueckfallTreffer();
  // Automatik: alle drei Kandidaten am Berliner Mittelpunkt fallen aus.
  // Keine Schleife, kein CARTO-Wechsel; Luftbild bleibt als Modus erhalten.
  // Der manuelle Fehler hat gerade auf "leer" zurückgeschaltet. Bei sofort
  // erneutem Fehler kann der manuelle Modus schon wieder verlassen sein,
  // bevor Playwright die Quellenauswahl erreicht. Erst reproduzierbar einen
  // funktionierenden manuellen Modus herstellen, dann den Totalausfall auslösen.
  provider.bildFehler=false;
  await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');
  assert.equal(await p.locator('#k-v2-luftbild').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#k-v2-bildwahl').inputValue(),'berlin2024');
  const vorTotalAusfall=bildAnfragen.length;
  provider.bildFehler=true;
  // K6d: tiles of this extent are now held in session RAM and would keep
  // the source alive despite the provider failure (intended). Request a
  // new zoom level in the same JS turn as the automatic selection, so the
  // candidates are actually asked; the camera is restored afterwards.
  await p.evaluate(cam=>{KARTE_V2_DEV.adapter().flyTo({...cam,zoom:cam.zoom+1,duration:0});
    const s=$('k-v2-bildwahl');s.value='auto';s.dispatchEvent(new Event('change',{bubbles:true}));},cam);
  await status('Keine geeignete Bildquelle verfügbar');
  const ausfallHosts=new Set(bildAnfragen.slice(vorTotalAusfall).map(a=>new URL(a.url).hostname));
  for(const host of ['gdi.berlin.de','isk.geobasis-bb.de','tiles.maps.eox.at'])
    assert.ok(ausfallHosts.has(host),'Automatik muss Kandidaten tatsächlich anfragen: '+host);
  assert.equal(await p.locator('#k-v2-luftbild').getAttribute('aria-pressed'),'true');
  await p.waitForFunction(k=>{const a=KARTE_V2_DEV.adapter();return a?.ready()&&a.hitTest(a.project([52.51,13.41]))?.renderKey===k;},kb);
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');
  await p.evaluate(cam=>KARTE_V2_DEV.adapter().flyTo({...cam,duration:0}),cam);
  provider.bildFehler=false;
  for(const a of bildAnfragen){
    const u=new URL(a.url);
    if(u.hostname==='tiles.maps.eox.at'){
      const m=u.pathname.match(/^\/wmts\/1\.0\.0\/s2cloudless_3857\/default\/g\/(\d+)\/(\d+)\/(\d+)\.jpg$/);
      assert.ok(m,'WMTS-Matrixpfad');const [z,y,x]=m.slice(1).map(Number);
      assert.ok(z<=14&&x>=0&&y>=0&&x<2**z&&y<2**z);
    }else{
      const bb=u.searchParams.get('bbox').split(',').map(Number);
      assert.ok(bb.length===4&&bb.every(Number.isFinite)&&bb[0]<bb[2]&&bb[1]<bb[3]);
      const pfade={'gdi.berlin.de':'/services/wms/truedop_2024','isk.geobasis-bb.de':'/mapproxy/dop20c/service/wms','geo4.service24.rlp.de':'/wms/rp_dop20.fcgi','www.wms.nrw.de':'/geobasis/wms_nw_dop'};
      assert.equal(u.pathname,pfade[u.hostname]);
      if(u.hostname==='geo4.service24.rlp.de'){assert.equal(u.searchParams.get('srs'),'EPSG:3857');assert.equal(u.searchParams.get('layers'),'rp_dop20');}
      if(u.hostname==='www.wms.nrw.de'){assert.equal(u.searchParams.get('crs'),'EPSG:3857');assert.equal(u.searchParams.get('layers'),'nw_dop_rgb');}
    }
    assert.ok(!u.searchParams.has('key')&&!a.referer);
  }
  assert.equal(anfragen.length,vorBild,'kein automatischer CARTO-Rückfall');
  // Hybrid in der gemeinsamen Ansicht: beide Quellen unabhängig, ein Modus.
  const hybridBereit=async()=>{await status('Bildkacheln geladen');await status('Vektorkacheln geladen');};
  const hybridTreffer=()=>p.waitForFunction(k=>{const a=KARTE_V2_DEV.adapter();return a?.ready()&&a.hitTest(a.project([52.51,13.41]))?.renderKey===k;},kb);
  await p.click('#k-v2-hybrid');await hybridBereit();await hybridTreffer();
  assert.equal(await p.locator('#k-v2-hybrid').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#k-v2-bildwahl').inputValue(),'auto');
  assert.equal(await p.locator('#k-v2-gebaeude').isDisabled(),true);
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
  assert.deepEqual(await p.evaluate(()=>VIEW.karte.messPts),[[52.51,13.41]]);
  await p.locator('#k-v2-qualitaet').evaluate(el=>{el.closest('details').open=true;});
  await p.click('#k-v2-qualitaet');
  const bericht=await p.locator('#k-v2-qualitaetsbericht').inputValue();
  assert.ok(bericht.includes('Modus: Hybrid')&&bericht.includes('Bildquelle: Berlin TrueDOP 2024'));
  assert.match(bericht,/Kartenfläche: \d+ × \d+ CSS-Pixel · DPR [\d.]+ · Vollbild nein/);
  assert.ok(bericht.includes('Hausnummern:')&&bericht.includes('Extrusion: 0 aktive Layer'));
  assert.ok(!bericht.includes(fixtureKey)&&!bericht.includes('https://')&&!bericht.includes('K2 Sued')&&!bericht.includes('13.405'));
  const vorHybridRemount=stilAbrufe();
  await p.evaluate(()=>{window.__alt=KARTE_V2_DEV.adapter();KARTE_V2_DEV.unmount(true,true);renderModule();});
  await hybridBereit();await hybridTreffer();
  assert.equal(await p.evaluate(()=>__alt.ready()),false);
  assert.equal(stilAbrufe(),vorHybridRemount,'Hybrid-Stil im Sitzungs-RAM');
  await p.evaluate(()=>KARTE_V2_DEV.adapter().flyTo({center:[6.56,51.3],zoom:16,duration:0}));
  await status('Nordrhein-Westfalen DOP10');await hybridBereit();
  assert.equal(stilAbrufe(),vorHybridRemount,'kein neuer Stilabruf bei Bildquellenwechsel');
  await p.evaluate(cam=>KARTE_V2_DEV.adapter().flyTo({...cam,duration:0}),cam);
  await status('Berlin TrueDOP 2024');await hybridBereit();
  // Manueller Bildausfall: Vektoroverlay bleibt, keine automatische Ersatzquelle.
  // K6d: request a not yet cached zoom level in the same JS turn (see below).
  provider.bildFehler=true;
  await p.evaluate(cam=>{KARTE_V2_DEV.adapter().flyTo({...cam,zoom:cam.zoom+1,duration:0});
    const s=$('k-v2-bildwahl');s.value='berlin2024';s.dispatchEvent(new Event('change',{bubbles:true}));},cam);
  await status('Keine geeignete Bildquelle verfügbar');await status('Vektorkacheln geladen');
  assert.equal(await p.locator('#k-v2-hybrid').getAttribute('aria-pressed'),'true');await hybridTreffer();
  provider.bildFehler=false;await p.selectOption('#k-v2-bildwahl','auto');await hybridBereit();
  await p.evaluate(cam=>KARTE_V2_DEV.adapter().flyTo({...cam,duration:0}),cam);await hybridBereit();
  // Vektor-Stil- und Kachelausfälle: Raster und Objektlayer bleiben, kein Moduswechsel.
  for(const [fehler,grund] of [['stilfehler','CARTO-Stil nicht verfügbar'],['kachelfehler','CARTO-Vektorkacheln nicht verfügbar']]){
    provider.netz=fehler;
    if(fehler==='kachelfehler'){
      // M3: no idle delivery at all during the failure phase. MapLibre still
      // processes tile errors and render events. Recovery must not wait 25 s.
      await p.evaluate(()=>{
        const proto=maplibregl.Map.prototype, fire=proto.fire;
        window.__idleUnterdrueckt=0;
        window.__idleRestore=()=>{proto.fire=fire;delete window.__idleRestore;};
        proto.fire=function(e,...args){if((typeof e==='string'?e:e?.type)==='idle'){window.__idleUnterdrueckt++;return this;}return fire.call(this,e,...args);};
      });
    }
    await p.click('#k-v2-hybrid');
    try{
      await p.waitForFunction(text=>$('k-v2-status')?.textContent.includes(text),grund,{timeout:15000});
      await status('Bildkacheln geladen');
    }finally{if(fehler==='kachelfehler')await p.evaluate(()=>window.__idleRestore?.());}
    // Whether MapLibre attempted to emit idle or not, none was delivered during the failure phase.
    assert.equal(await p.locator('#k-v2-hybrid').getAttribute('aria-pressed'),'true');await hybridTreffer();
    const vor=stilAbrufe();await p.evaluate(()=>renderModule());await status(grund);await status('Bildkacheln geladen');
    assert.equal(stilAbrufe(),vor,'kein automatischer CARTO-Neuversuch nach Fehler');
  }
  provider.netz='ok';await p.click('#k-v2-hybrid');await hybridBereit();
  // K6d: session RAM would keep every candidate alive; "Ohne Basiskarte"
  // clears it, so the following Hybrid selection meets the provider failure.
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');
  provider.bildFehler=true;await p.click('#k-v2-hybrid');await status('Keine geeignete Bildquelle verfügbar');await status('Vektorkacheln geladen');await hybridTreffer();
  provider.bildFehler=false;await p.click('#k-v2-leer');await status('Ohne Basiskarte');
  // W3e: actual map/source identity plus provider counts, not a mock
  // renderer or CSS-only visibility test. The additional RAM respects
  // no-store; the identical source/adapter/style counters (checkLive)
  // are the decisive evidence for the live overlay transitions.
  await p.evaluate(()=>{
    const proto=maplibregl.Map.prototype,orig=proto.setStyle;
    window.__w3eStyleCalls=0;
    proto.setStyle=function(...args){window.__w3eMap=this;__w3eStyleCalls++;return orig.apply(this,args);};
    window.__w3eRestore=()=>{proto.setStyle=orig;};
  });
  const settled=async()=>{
    await p.waitForFunction(()=>__w3eMap.loaded()&&__w3eMap.areTilesLoaded()&&!__w3eMap.isMoving()&&KARTE_V2_DEV.adapter()?.ready());
    await providerDrain();
  };
  const bildBereit=async()=>{await status('Bildkacheln geladen');await settled();};
  try{
    provider.bildCache='no-store';
    await p.click('#k-v2-shadow');await status('Shadow bereit');await settled();
    const shadowStile=stilAbrufe(),shadowCalls=await p.evaluate(()=>__w3eStyleCalls);
    await p.click('#k-v2-hybrid');await hybridBereit();await settled();await hybridTreffer();
    assert.equal(stilAbrufe(),shadowStile,'healthy Shadow raw style reused for Hybrid');
    assert.equal(await p.evaluate(()=>__w3eStyleCalls),shadowCalls+1,'single combined style install');
    await p.evaluate(()=>{
      const id=Object.keys(__w3eMap.getStyle().sources).find(id=>id.startsWith('shadow-v2-bild-'));
      if(!id)throw Error('real raster source missing');
      window.__w3eRaster={id,source:__w3eMap.getSource(id),adapter:KARTE_V2_DEV.adapter(),calls:__w3eStyleCalls};
    });
    const checkLive=()=>p.evaluate(()=>__w3eMap.getSource(__w3eRaster.id)===__w3eRaster.source&&
      KARTE_V2_DEV.adapter()===__w3eRaster.adapter&&__w3eStyleCalls===__w3eRaster.calls);
    const beforeOverlay=bildAnfragen.length;
    await p.click('#k-v2-luftbild');await bildBereit();await hybridTreffer();
    assert.equal(await checkLive(),true,'removing overlay keeps real raster and local adapter');
    assert.equal(bildAnfragen.length,beforeOverlay,'no raster requests on overlay removal');
    await p.click('#k-v2-hybrid');await hybridBereit();await settled();await hybridTreffer();
    assert.equal(await checkLive(),true,'adding overlay keeps real raster and local adapter');
    assert.equal(bildAnfragen.length,beforeOverlay,'no raster requests on overlay installation');

    // "Ohne Basiskarte" clears the RAM, so the next selection is cold.
    // Playwright routing disables the ordinary browser HTTP cache; zero
    // repeated provider requests therefore demonstrate application RAM reuse.
    provider.bildCache='public, max-age=600';
    await p.click('#k-v2-leer');await status('Ohne Basiskarte');await settled();
    const kalt=bildAnfragen.length;
    await p.click('#k-v2-luftbild');await bildBereit();
    assert.ok(bildAnfragen.length>kalt,'positive cold raster request control');
    const warm=bildAnfragen.length;
    for(const mode of ['shadow','voyager']){
      await p.click('#k-v2-'+mode);await status(mode==='shadow'?'Shadow bereit':'Voyager bereit');await settled();
      const vor=bildAnfragen.length;
      await p.click('#k-v2-hybrid');await hybridBereit();await settled();await hybridTreffer();
      assert.equal(bildAnfragen.length,vor,'HTTP-fresh image tiles reused after '+mode);
      assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
      await p.click('#k-v2-luftbild');await bildBereit();
      assert.equal(bildAnfragen.length,warm,'same extent stays warm through all modes');
    }
    await p.click('#k-v2-leer');await status('Ohne Basiskarte');await settled();
    const nachOffline=bildAnfragen.length;
    provider.bildCache='no-store';
    await p.click('#k-v2-luftbild');await bildBereit();
    assert.ok(bildAnfragen.length>nachOffline,'offline revocation discards image RAM');
    await p.click('#k-v2-voyager');await status('Voyager bereit');await settled();
    const noStore=bildAnfragen.length;
    await p.click('#k-v2-luftbild');await bildBereit();
    assert.ok(bildAnfragen.length>noStore,'no-store images are not served from extra RAM');
    await p.click('#k-v2-leer');await status('Ohne Basiskarte');await settled();
  }finally{await p.evaluate(()=>window.__w3eRestore?.());}
  // W3f: negotiate the actual raster tile matrix through real browser
  // fetch/XML parsing; no hardcoded matrix IDs or guessed alignment.
  await p.evaluate(cam=>KARTE_V2_DEV.adapter().flyTo({...cam,duration:0}),cam);
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');await providerDrain();
  provider.bildCache='public, max-age=600';provider.wmts='ok';
  let vorWMTS=wmtsAnfragen.length,vorWMS=detailAnfragen();
  await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');
  await settled();await status(' · WMTS · ');
  let requests=wmtsAnfragen.slice(vorWMTS);
  assert.equal(requests.filter(x=>x.request==='GetCapabilities').length,1,'one capabilities probe for concurrent tiles');
  assert.ok(requests.some(x=>x.request==='GetTile'),'compatible WMTS actually used');
  assert.equal(detailAnfragen(),vorWMS,'no WMS request for verified tile grid');
  for(const a of requests.filter(x=>x.request==='GetTile')){
    const q=a.params,z=Number(q.TILEMATRIX.split(':')[1]);
    assert.equal(q.LAYER,'truedop_2024');assert.equal(q.TILEMATRIXSET,'fixture');
    assert.equal(q.FORMAT,'image/png');assert.equal(q.STYLE,'default');
    assert.ok(z>=10&&z<=20&&Number(q.TILEROW)>=0&&Number(q.TILEROW)<2**z&&Number(q.TILECOL)>=0&&Number(q.TILECOL)<2**z);
    assert.ok(!q.key&&!a.referer);
  }
  await p.click('#k-v2-shadow');await status('Shadow bereit');await providerDrain();
  vorWMTS=wmtsAnfragen.length;
  await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');await settled();
  assert.equal(wmtsAnfragen.slice(vorWMTS).filter(x=>x.request==='GetTile').length,0,'fresh WMTS bytes reused across vector switch');
  assert.equal(detailAnfragen(),vorWMS);
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
  for(const mode of ['falschesRaster','tileFehler','xmlFehler']){
    await p.click('#k-v2-leer');await status('Ohne Basiskarte');await providerDrain();
    provider.wmts=mode;vorWMS=detailAnfragen();vorWMTS=wmtsAnfragen.length;
    await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');await settled();
    requests=wmtsAnfragen.slice(vorWMTS);
    assert.equal(requests.filter(x=>x.request==='GetCapabilities').length,1);
    assert.equal(requests.some(x=>x.request==='GetTile'),mode!=='falschesRaster');
    assert.ok(detailAnfragen()>vorWMS,'same dataset WMS fallback: '+mode);
    assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
  }
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');await providerDrain();
  provider.wmts='aus';provider.bildCache='no-store';
  // W3g: separate user-authorized local image library. Real provider
  // responses still say no-store and WMTS is unavailable. The HTTP RAM
  // cache tests above remain unchanged with the new option disabled.
  assert.equal(await p.evaluate(()=>VIEW.karte.bildspeicher),false);
  await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');await settled();
  await p.check('#k-v2-bildspeicher');
  await p.click('#k-v2-bildspeicher-leeren');
  await p.waitForFunction(()=>($('sys-msg')?.textContent||'').includes('Bildspeicher beider Karten geleert'));
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem(STORAGE_KEY+'.kartenwahl')).bildspeicher),true);
  const vorArchiv=bildAnfragen.length;
  await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');await settled();
  assert.ok(bildAnfragen.length>vorArchiv,'cold local image archive');
  await p.waitForFunction(async()=>await KCACHE.anzahl()>0);
  const gespeicherte=await p.evaluate(()=>KCACHE.anzahl());
  assert.ok(gespeicherte>0,'real IndexedDB image copies');
  const archivCounts=()=>[detailAnfragen(),wmtsAnfragen.length];
  const grundVorArchiv=grundAnfragen();
  const warmArchiv=archivCounts();
  // W3h: actual browser decode instrumentation, only for the fixture
  // image blobs (vector sprites and local map symbols do not count).
  // The protocol must return the already decoded bitmap to MapLibre.
  await p.evaluate(()=>{
    const orig=window.createImageBitmap;
    window.__w3hDecodes=0;
    window.createImageBitmap=function(source,...args){
      if(source instanceof Blob&&source.size===window.__w3hFixtureSize)window.__w3hDecodes++;
      return orig.call(this,source,...args);
    };
    window.__w3hRestore=()=>{window.createImageBitmap=orig;};
  });
  const tileSize=await p.evaluate(async()=>{
    const db=await KCACHE.oeffnen();
    return new Promise((ok,no)=>{
      const req=db.transaction('k').objectStore('k').openCursor();
      req.onsuccess=()=>ok(req.result?.value?.blob?.size||0);req.onerror=()=>no(req.error);
    });
  });
  assert.ok(tileSize>0,'fixture archive blob');
  await p.evaluate(n=>window.__w3hFixtureSize=n,tileSize);
  for(const mode of ['shadow','voyager']){
    await p.click('#k-v2-'+mode);await status(mode==='shadow'?'Shadow bereit':'Voyager bereit');await settled();
    await p.click('#k-v2-hybrid');await hybridBereit();await settled();await hybridTreffer();
    await status('Lokaler Bildspeicher');
    assert.deepEqual(archivCounts(),warmArchiv,'no raster/capabilities request on archive return '+mode);
    const statusText=await p.locator('#k-v2-status').textContent();
    const counts=statusText.match(/Bildspeicher: (\d+) lokal, (\d+) fehlt, (\d+) Bildabrufe, (\d+) gespeichert, (\d+) Speicherabweichungen/);
    assert.ok(counts&&Number(counts[1])>0,'redacted per-selection image statistics');
    assert.deepEqual(counts.slice(2).map(Number),[0,0,0,0],'all visible requests from local archive');
    const decoded=await p.evaluate(()=>{const n=window.__w3hDecodes;window.__w3hDecodes=0;return n;});
    assert.equal(decoded,Number(counts[1]),'exactly one image decode per archive hit '+mode);
  }
  await p.evaluate(()=>window.__w3hRestore());
  // Destroy the complete live map and both RAM helpers. Reopen IndexedDB
  // from disk, then test the exact same camera and persisted preference.
  await p.evaluate(()=>{
    const proto=maplibregl.Map.prototype,orig=proto.setStyle;
    proto.setStyle=function(...args){window.__w3eMap=this;return orig.apply(this,args);};
    window.__w3gRestore=()=>{proto.setStyle=orig;};
    KARTE_V2_DEV.unmount(true,true);KCACHE.db?.close();KCACHE.db=null;renderModule();
  });
  await hybridBereit();await settled();await status('Lokaler Bildspeicher');
  await p.evaluate(()=>window.__w3gRestore?.());
  assert.deepEqual(archivCounts(),warmArchiv,'no raster request after full remount and IndexedDB reopen');
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),cam);
  // A real page reload removes all JS state, not just MapLibre.
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');await settled();
  // Offline stops new raster work; the IDB read is ordered after any
  // already queued write transactions. Compare the actual pre-reload keys.
  const archivKeys=()=>p.evaluate(async()=>{
    const db=await KCACHE.oeffnen();
    return new Promise((ok,no)=>{const r=db.transaction('k').objectStore('k').getAllKeys();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
  });
  const vorReload=(await archivKeys()).sort();
  assert.ok(vorReload.length>=gespeicherte,'previously written copies retained before reload');
  await p.reload();
  await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');await p.click('#gate-go');
  await p.waitForFunction(()=>!document.body.classList.contains('locked'));
  await p.evaluate(cam=>{
    dispatch({type:'NAVIGATION',modul:'karte'});
    Object.assign(VIEW.karte,{reiter:'karte',lat:cam.center[1],lon:cam.center[0],zoom:cam.zoom+KARTE_V2_KAMERA.zoomOffset,ansicht3d:false,init:true,wetter:false});
    VIEW.karte.ebenen.kacheln=false;
    renderModule();
  },cam);
  await ready();
  assert.equal(await p.evaluate(()=>VIEW.karte.bildspeicher),true,'explicit preference after reload');
  assert.deepEqual((await archivKeys()).sort(),vorReload,'exact persistent archive keys survive reload');
  await p.evaluate(()=>{
    const proto=maplibregl.Map.prototype,orig=proto.setStyle;
    proto.setStyle=function(...args){window.__w3eMap=this;return orig.apply(this,args);};
    window.__w3gRestore=()=>{proto.setStyle=orig;};
  });
  await p.evaluate(()=>{
    const orig=KCACHE.get;
    window.__w3hKeys=new Set();
    KCACHE.get=function(key){window.__w3hKeys.add(key);return orig.call(this,key);};
    window.__w3hGetRestore=()=>{KCACHE.get=orig;};
  });
  await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');await status('Lokaler Bildspeicher');await settled();
  assert.deepEqual(archivCounts(),warmArchiv,'no detail raster/capabilities request after document reload');
  assert.ok(grundAnfragen()>grundVorArchiv,'non-archived ground is requested separately');
  // Inject one bad entry from the exact visible requests, not a random
  // offscreen key. The next selection must repair only that entry.
  await p.evaluate(async()=>{
    window.__w3hGetRestore();
    const key=[...window.__w3hKeys][0];
    if(!key)throw Error('missing visible archive key');
    const db=await KCACHE.oeffnen();
    await new Promise((ok,no)=>{
      const tx=db.transaction('k','readwrite');
      tx.oncomplete=ok;tx.onerror=tx.onabort=()=>no(tx.error);
      tx.objectStore('k').put({t:Date.now(),blob:new Blob(['invalid image'],{type:'image/png'})},key);
    });
  });
  await p.click('#k-v2-shadow');await status('Shadow bereit');await settled();
  const badBefore=detailAnfragen();
  await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');await settled();
  assert.equal(detailAnfragen(),badBefore+1,'only the corrupt visible detail archive entry is fetched again');
  const repair=(await p.locator('#k-v2-status').textContent()).match(/Bildspeicher: (\d+) lokal, (\d+) fehlt, (\d+) Bildabrufe, (\d+) gespeichert, (\d+) Speicherabweichungen/);
  assert.ok(repair&&Number(repair[1])>0);
  assert.deepEqual(repair.slice(2).map(Number),[1,1,1,1],'one miss, one fetch, one repair, one invalid entry');
  await p.click('#k-v2-shadow');await status('Shadow bereit');await settled();
  const repairedBefore=detailAnfragen();
  await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');await settled();
  assert.equal(detailAnfragen(),repairedBefore,'repaired detail archive is fully warm again');
  // Expiry is a data-age bound, not a sliding lifetime on each read.
  await p.evaluate(async()=>{
    const db=await KCACHE.oeffnen();
    await new Promise((ok,no)=>{
      const tx=db.transaction('k','readwrite'),st=tx.objectStore('k');
      tx.oncomplete=ok;tx.onerror=tx.onabort=()=>no(tx.error);
      st.openCursor().onsuccess=e=>{
        const cur=e.target.result;if(!cur)return;
        cur.update({...cur.value,t:Date.now()-KCACHE.TTL-1000});cur.continue();
      };
    });
  });
  await p.click('#k-v2-shadow');await status('Shadow bereit');await settled();
  const expiredBefore=bildAnfragen.length;
  await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');await settled();
  assert.ok(bildAnfragen.length>expiredBefore,'expired local data refreshed');
  const clearedBefore=bildAnfragen.length;
  // Explicit clear must be honored. No persistence when off.
  await p.click('#k-v2-bildspeicher-leeren');
  await p.waitForFunction(async()=>await KCACHE.anzahl()===0);
  await p.uncheck('#k-v2-bildspeicher');
  await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');await settled();
  assert.ok(bildAnfragen.length>clearedBefore,'cleared and disabled archive causes real raster fetch');
  assert.equal(await p.evaluate(()=>KCACHE.anzahl()),0,'no disk writes without opt-in');
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');await settled();
  await p.evaluate(()=>window.__w3gRestore?.());

  // K6a: real browser IndexedDB + decoder, exact production rasterLaden.
  // Synthetic copies of the fixed register differ only in archive policy.
  // Never publish them to the live map or make provider requests.
  await providerDrain();
  const quellen=fs.readFileSync(path.join(__dirname,'..','karte-v2-quellen.js'),'utf8');
  const anbindung=fs.readFileSync(path.join(__dirname,'..','karte-v2-anbindung.js'),'utf8');
  const start=anbindung.indexOf('  async function rasterLaden('),end=anbindung.indexOf('  const v2Aktiv=',start);
  assert.ok(start>=0&&end>start,'production raster loader anchor');
  const policy=/speichern:\{erlaubt:true,ttlTage:30,jahresKey:(true|false),grund:'Bisherige W3g-Freigabe unverändert'\}/g;
  assert.equal([...quellen.matchAll(policy)].length,5,'five qualified sources in test baseline');
  const denied=quellen.replace(policy,"speichern:{erlaubt:false,ttlTage:0,jahresKey:false,grund:'K6a test only'}");
  const short=quellen.replace(policy,"speichern:{erlaubt:true,ttlTage:1,jahresKey:$1,grund:'K6a test only'}");
  const beforeK6a=[bildAnfragen.length,wmtsAnfragen.length];
  const contract=await p.evaluate(async({original,denied,short,loader})=>{
    const check=(v,label)=>{if(!v)throw Error('K6a archive: '+label);};
    const moduleFrom=code=>{const m={exports:{}};new Function('module',code)(m);return m.exports;};
    const Q=moduleFrom(original),N=moduleFrom(denied),S=moduleFrom(short);
    const day=86400000,view={karte:{bildspeicher:true}};
    const w=20037508.342789244,z=14,n=2**z,g=2*w/n,x=8802,y=5373;
    const bbox=[-w+x*g,w-(y+1)*g,-w+(x+1)*g,w-y*g].join(',');
    let requests=0,online=true,release=null;
    const ctx={bildQuelle:'',bildSourceId:'fixture',bildStat:null};
    const writes=[];
    const store={get epoch(){return KCACHE.epoch;},get:(...args)=>KCACHE.get(...args),
      put:(...args)=>{const done=KCACHE.put(...args);writes.push(done);return done;}};
    const create=q=>new Function('KARTE_V2_QUELLEN','VIEW','KCACHE','rasterAktiv',loader+'\nreturn rasterLaden;')(q,view,store,(c,url)=>online&&q.bildKachelURL(c.bildQuelle,url));
    const yes=create(Q),no=create(N),shortLoad=create(S);
    const data={};
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const draw=canvas.getContext('2d');draw.fillStyle='#3875a0';draw.fillRect(0,0,256,256);
    for(const format of ['image/png','image/jpeg']){
      const blob=await new Promise(ok=>canvas.toBlob(ok,format,.9));check(blob&&blob.type===format,'fixture '+format);
      data[format]=await blob.arrayBuffer();
    }
    const router={load:async(id,url,signal,valid)=>{
      check(valid(),'router called without permission');requests++;
      return {data:data[Q.bildSpeicherFormat(id)].slice(0)};
    }};
    const signal=new AbortController().signal;
    const load=async(fn,url,r=router)=>{
      const result=await fn(ctx,url,signal,null,r);
      if(result.data instanceof ImageBitmap)result.data.close();
      else check(result.data instanceof ArrayBuffer,'renderable response');
      // Production intentionally returns before archive commit; this
      // isolated fixture checks persisted state, so await real writes.
      for(const saved of await Promise.all(writes.splice(0)))check(saved,'expected archive write completed');
      return result;
    };
    const age=async(key,ms)=>{
      const db=await KCACHE.oeffnen();
      await new Promise((ok,no)=>{
        const tx=db.transaction('k','readwrite'),st=tx.objectStore('k'),req=st.get(key);
        tx.oncomplete=ok;tx.onerror=tx.onabort=()=>no(tx.error);
        req.onsuccess=()=>{if(!req.result){tx.abort();return;}st.put({...req.result,t:Date.now()-ms},key);};
      });
    };
    const ids=[];
    try{
      check(await KCACHE.anzahl()===0,'initial archive empty');
      for(const row of Q.bildRegister().filter(q=>q.id!=='hamburg2026')){
        const id=row.id;ctx.bildQuelle=id;
        const url=row.url.replace('{bbox-epsg-3857}',bbox).replace('{z}',z).replace('{x}',x).replace('{y}',y);
        const key=Q.bildSpeicherKey(id,url);
        check(key&&N.bildKachelURL(id,url)&&N.bildSpeicherKey(id,url)===null&&N.bildSpeicherTTL(id)===0,id+' denied source still renderable');
        check(S.bildSpeicherKey(id,url)===key&&S.bildSpeicherTTL(id)===day,id+' short TTL preserves key');
        const prior=requests;
        await load(no,url);check(requests===prior+1&&await KCACHE.anzahl()===0,id+' denied cold write');
        await load(yes,url);check(requests===prior+2&&await KCACHE.anzahl()===1,id+' positive real archive write');
        const stored=await KCACHE.get(key);check(stored?.type===row.format,id+' real decoded blob format');
        await load(yes,url);check(requests===prior+2,id+' positive warm archive read');
        await load(no,url);check(requests===prior+3&&await KCACHE.anzahl()===1,id+' denied source cannot use existing archive');
        await age(key,2*day);
        await load(yes,url);check(requests===prior+3,id+' old 30-day policy hit');
        await load(shortLoad,url);check(requests===prior+4,id+' per-source one-day TTL expires');
        await load(shortLoad,url);check(requests===prior+4,id+' renewed short-TTL archive hit');
        online=false;
        let cancelled=false;try{await load(yes,url);}catch(e){cancelled=e.name==='AbortError';}
        check(cancelled&&requests===prior+4,id+' no router request after permission revocation');online=true;
        check(await KCACHE.leeren()&&await KCACHE.anzahl()===0,id+' cleanup');
        // In-flight response after permission loss must not persist.
        const late={load:()=>new Promise(ok=>{release=ok;})};
        const pending=load(yes,url,late).then(()=>false,e=>e.name==='AbortError');
        // Await a deterministic signal from the actual asynchronous IDB lookup.
        const limit=performance.now()+5000;
        while(!release){if(performance.now()>limit)throw Error('K6a fixture: delayed router not entered');await new Promise(ok=>setTimeout(ok,0));}
        online=false;release({data:data[row.format].slice(0)});release=null;
        check(await pending&&await KCACHE.anzahl()===0,id+' revoked in-flight response cannot persist');
        online=true;ids.push(id);
      }
      return {ids,requests};
    }finally{if(release)release({data:data['image/png'].slice(0)});await KCACHE.leeren();}
  },{original:quellen,denied,short,loader:anbindung.slice(start,end)});
  assert.equal(contract.ids.length,5);assert.equal(contract.requests,20);
  assert.equal(await p.evaluate(()=>KCACHE.anzahl()),0);
  assert.deepEqual([bildAnfragen.length,wmtsAnfragen.length],beforeK6a,'K6a contract never contacts a real provider or map fixture route');
  console.log('K6a browser archive: '+contract.ids.join(', ')+' – PNG/JPEG, prohibited storage, TTL, revocation, actual IndexedDB');
  assert.ok(bildAnfragen.every(a=>!new URL(a.url).searchParams.has('key')&&!a.referer));
  assert.ok(anfragen.every(a=>a.key===fixtureKey&&!a.referer));
},{vergleich:true}).catch(e=>{console.error(e);process.exitCode=1;});
