'use strict';
const assert=require('node:assert/strict');
const {run,assertCamera,assertFlatNorth}=require('./_geospatial-k2-anbindung');
run("Werkzeuge und Wetter",async({p,f,kb,click,ready,status,stilAbrufe,hybridBereit,providerDrain,anfragen,bildAnfragen,wetterAnfragen,testKey,sperren})=>{
  await testKey();await sperren();
  await p.evaluate(()=>{
    const K=VIEW.karte;K.auswahl=null;K.bezug=null;K.bezugRenderKey=null;
    KARTE_V2_DEV.adapter().flyTo({center:[13.406,52.506],zoom:14.25,pitch:0,bearing:0,duration:0});
    karteAuswahlAnzeige();
  });
  await ready();
  // Weather is enabled by default for explicitly authorized online
  // basemaps. The offline selection revokes both provider permissions.
  const vorWetter=wetterAnfragen.length;
  await p.evaluate(()=>{
    const K=VIEW.karte;K.wetter=true;K.ebenen.kacheln=false;K.statusOffen=true;
    K.bezug=null;K.bezugRenderKey=null;K.lat=52.505;K.lon=13.405;
    clearTimeout(WETTER.retry);WETTER.retry=null;WETTER.cache={};WETTER.zuletzt=0;
    KARTE_V2_DEV.sync();karteStatusAkt();
  });
  assert.match(await p.locator('#k-st-wetter').innerText(),/Offline, keine Abfrage/);
  assert.equal(wetterAnfragen.length,vorWetter);
  assert.equal(await p.locator('#k-v2-wetter-online').count(),0,'no separate weather row');
  await p.click('#k-v2-shadow');await status('Shadow bereit');
  await p.waitForFunction(()=>$('k-st-wetter')?.textContent.includes('12 °C')&&!WETTER.laufend);
  assert.equal(wetterAnfragen.length,vorWetter+1,'weather positive control');
  const wetterVorStil=wetterAnfragen.length;
  const wetterTextVor=await p.locator('#k-st-wetter').innerText();
  for(const [modus,erwartet] of [['voyager','Voyager bereit'],['shadow','Shadow bereit'],['luftbild','Bildkacheln geladen'],['hybrid','Vektorkacheln geladen']]){
    await p.click('#k-v2-'+modus);await status(erwartet);
    // Refresh through the real shared panel, e.g. after camera/UI updates.
    await p.evaluate(()=>karteStatusAkt());
    assert.equal(await p.locator('#k-st-wetter').innerText(),wetterTextVor);
    assert.equal(wetterAnfragen.length,wetterVorStil,'no weather fetch on basemap '+modus);
  }
  // Position changes remain a real trigger (bypass only the time throttle,
  // not the cache/position selection). Without this control, a disabled
  // weather implementation would falsely pass the negative assertion.
  await p.evaluate(()=>{
    const a=KARTE_V2_DEV.adapter(),cam=a.camera();WETTER.zuletzt=0;
    a.flyTo({...cam,center:[cam.center[0],cam.center[1]+0.2],duration:0});
  });
  await p.waitForFunction(()=>!WETTER.laufend&&$('k-st-wetter')?.textContent.includes('12 °C')&&WETTER.zuletzt>0);
  assert.equal(wetterAnfragen.length,wetterVorStil+1);
  assert.notEqual(wetterAnfragen.at(-1).lat,wetterAnfragen.at(-2).lat);
  // A single offline selection revokes map and weather access; no
  // separate control. Re-authorizing the map automatically restores weather.
  const wetterVorAus=wetterAnfragen.length;
  const wetterCam=await p.evaluate(()=>{window.__wetterAdapter=KARTE_V2_DEV.adapter();return __wetterAdapter.camera();});
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');
  assert.match(await p.locator('#k-st-wetter').innerText(),/Offline, keine Abfrage/);
  const offline=await p.evaluate(()=>{
    clearTimeout(WETTER.retry);WETTER.retry=null;WETTER.cache={};WETTER.zuletzt=0;
    const r=wetterStand(52.5,13.4);karteStatusAkt();return r;
  });
  assert.deepEqual(offline,{offline:true});assert.equal(wetterAnfragen.length,wetterVorAus);
  await p.click('#k-v2-shadow');await status('Shadow bereit');
  await p.waitForFunction(()=>!WETTER.laufend&&$('k-st-wetter')?.textContent.includes('12 °C'));
  assert.equal(wetterAnfragen.length,wetterVorAus+1,'weather follows explicit online basemap permission');
  assert.equal(await p.evaluate(()=>VIEW.karte.ebenen.kacheln),false,'weather does not enable legacy tiles');
  assert.equal(await p.evaluate(()=>__wetterAdapter===KARTE_V2_DEV.adapter()),true);
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),wetterCam);
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');
  assert.match(await p.locator('#k-st-wetter').innerText(),/Offline, keine Abfrage/);
  await p.evaluate(()=>{VIEW.karte.wetter=false;karteStatusAkt();});
  // Observe the actual MapLibre instance, setStyle calls and source instances.
  // "Bildkacheln geladen" only confirms one tile, not a fully settled viewport.
  await p.evaluate(()=>{
    const proto=maplibregl.Map.prototype,original=proto.setStyle;
    window.__werkMap=null;window.__werkStyleCalls=0;window.__werkIdle=0;
    const idle=()=>{window.__werkIdle++;};
    proto.setStyle=function(...args){
      if(this.getContainer().id==='k-v2-map'){
        if(window.__werkMap!==this){
          window.__werkMap?.off('idle',idle);window.__werkMap=this;this.on('idle',idle);
        }
        window.__werkStyleCalls++;
      }
      return original.apply(this,args);
    };
    window.__restoreWerk=()=>{proto.setStyle=original;window.__werkMap?.off('idle',idle);delete window.__restoreWerk;};
  });
  const werkSettled=async()=>{
    const idle=await p.evaluate(()=>{const n=window.__werkIdle;window.__werkMap.triggerRepaint();return n;});
    await p.waitForFunction(n=>{
      const m=window.__werkMap;
      return window.__werkIdle>n&&m.loaded()&&m.areTilesLoaded()&&!m.isMoving();
    },idle);
    await providerDrain();
  };
  const werkCounts=()=>[stilAbrufe(),anfragen.filter(x=>x.art==='tile').length,bildAnfragen.length];
  try{
    await p.click('#k-v2-hybrid');await hybridBereit();await werkSettled();
    const werkNetz=werkCounts();
    const werkOnlineCam=await p.evaluate(()=>{
      const m=window.__werkMap;
      window.__werkzeugAdapter=KARTE_V2_DEV.adapter();
      window.__werkStyleBaseline=window.__werkStyleCalls;
      window.__werkSources=Object.entries(m.getStyle().sources).filter(([,s])=>s.type==='raster'||s.type==='vector').map(([id])=>[id,m.getSource(id)]);
      return window.__werkzeugAdapter.camera();
    });
    assert.ok(await p.evaluate(()=>{
      const m=window.__werkMap,Q=KARTE_V2_QUELLEN,ids=window.__werkSources.map(([id])=>id);
      const ground=ids.filter(id=>id.startsWith(Q.GRUND_ID+'-'));
      const detail=ids.filter(id=>id.startsWith(Q.BILD_ID+'-'));
      const vector=ids.filter(id=>m.getSource(id)?.type==='vector');
      return window.__werkStyleBaseline>=1&&ids.length===3&&ground.length===1&&detail.length===1&&vector.length===1&&
        Q.bildKachelAbdeckung(m,ground[0]).geladen>0;
    }),'positive control: real hybrid style, ground texture, detail and vector sources');
    assert.equal(await p.evaluate(()=>window.__werkMap.getRenderWorldCopies()),false,'no repeating worlds');
    for(const art of ['pin','zone','messen']){
      const b=p.locator('#k-v2-werkzeug-'+art);
      for(const pressed of ['true','false']){
        await b.click();assert.equal(await b.getAttribute('aria-pressed'),pressed);
        await werkSettled();
        assert.equal(await p.evaluate(()=>window.__werkzeugAdapter===KARTE_V2_DEV.adapter()&&
          window.__werkStyleCalls===window.__werkStyleBaseline&&window.__werkSources.every(([id,src])=>window.__werkMap.getSource(id)===src)),true,
          'Hybrid-Werkzeug '+art+' '+pressed+': Adapter, Style und Quellen unverändert');
        assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),werkOnlineCam);
        assert.deepEqual(werkCounts(),werkNetz,'kein neuer Stil-/Vektor-/Bildabruf durch '+art+' '+pressed);
      }
    }
    // Real creation on settled hybrid. Keep the same network/source baseline.
    // Close the overlay before selecting the next point to preserve free canvas.
    const center=werkOnlineCam.center.slice().reverse();
    for(const [art,list,field,action,delta] of [
      ['pin','pins','#pin-name','Pin gesetzt',[0.002,0]],
      ['zone','zonen','#oz-name','Zone angelegt',[0.003,0]]
    ]){
      const old=await p.evaluate(list=>({count:PROFIL[list].length,seq:STATE.seq.log}),list);
      await p.click('#k-v2-werkzeug-'+art);
      await click([center[0]+delta[0],center[1]+delta[1]]);
      await werkSettled();
      const created=await p.evaluate(({list,action})=>{
        const item=PROFIL[list].at(-1),saved=JSON.parse(localStorage.getItem(PROFIL_KEY)||'{}');
        return {count:PROFIL[list].length,selected:VIEW.karte.auswahl,id:item.id,
          persisted:JSON.stringify(saved[list]?.find(x=>x.id===item.id))===JSON.stringify(item),
          log:STATE.log.findLast(x=>x.aktion===action)?.id,seq:STATE.seq.log};
      },{list,action});
      assert.equal(created.count,old.count+1);
      assert.equal(created.selected,created.id);
      assert.equal(created.persisted,true,'object persisted');
      assert.ok(created.log>old.seq&&created.seq>old.seq,'creation recorded');
      assert.equal(await p.locator('#ktab-protokoll').innerText(),await p.evaluate(()=>kartenProtokollReiterText()),'protocol counter after creation');
      assert.ok(await p.locator(field).isVisible(),'new object inspector');
      assert.equal(await p.locator('#k-v2-werkzeug-'+art).getAttribute('aria-pressed'),'false');
      assert.equal(await p.evaluate(()=>window.__werkzeugAdapter===KARTE_V2_DEV.adapter()&&
        window.__werkStyleCalls===window.__werkStyleBaseline&&window.__werkSources.every(([id,src])=>window.__werkMap.getSource(id)===src)),true,
        'creation '+art+': unchanged adapter, style and sources');
      assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),werkOnlineCam);
      assert.deepEqual(werkCounts(),werkNetz,'no new provider requests on '+art+' creation');
      if(art==='zone'){
        await p.selectOption('#oz-r','100');
        assert.equal(await p.evaluate(()=>PROFIL.zonen.at(-1).r),100,'radius in authoritative profile');
        assert.match(await p.locator('#oz-koordinaten').innerText(),/Radius 100 m/);
        await p.fill('#oz-name','K3 Radiusprobe');await p.locator('#oz-name').blur();
        assert.equal(await p.locator('#k-auswahl .k-pop-kopf strong').innerText(),'K3 Radiusprobe');
        await p.fill('#oz-bem','K3 Prüfnachweis');
        const seq=await p.evaluate(()=>STATE.seq.log);
        await p.click('#oz-stand');await werkSettled();
        assert.match(await p.locator('#oz-stand-text').innerText(),/K3 Prüfnachweis/);
        assert.equal(await p.locator('#oz-bem').inputValue(),'');
        assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem(PROFIL_KEY)).zonen.at(-1).standBemerkung),'K3 Prüfnachweis');
        assert.ok(await p.evaluate(seq=>STATE.log.some(x=>x.id>seq&&x.aktion==='Stand der Zone aktualisiert'),seq));
        assert.equal(await p.locator('#ktab-protokoll').innerText(),await p.evaluate(()=>kartenProtokollReiterText()));
        assert.equal(await p.evaluate(()=>window.__werkzeugAdapter===KARTE_V2_DEV.adapter()&&window.__werkStyleCalls===window.__werkStyleBaseline&&window.__werkSources.every(([id,src])=>window.__werkMap.getSource(id)===src)),true);
        assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),werkOnlineCam);
        assert.deepEqual(werkCounts(),werkNetz,'no provider requests on radius or status update');
      }
      if(art==='pin'){
        const id=created.id;
        const beforeDelete=await p.evaluate(async id=>{
          const pin=PROFIL.pins.find(x=>x.id===id),fall=xAnlegen({titel:'W2 Löschprobe'});
          if(!pin||!fall||!xPinUebernehmen(fall,pin))throw Error('case fixture failed');
          const exp=await EXPORTE.anlegen('pin',id,null,'W2 synthetic export');
          if(exp.fehler)throw Error('export fixture failed');
          karteBezugSetzen(id);
          return {ll:pin.ll,fall:fall.id,seq:STATE.seq.log,vor:(await EXPORTE.verwaiste()).anzahl};
        },id);
        await p.waitForFunction(({id,ll})=>{const a=KARTE_V2_DEV.adapter();return a.hitTest(a.project(ll))?.id===id;},{id,ll:beforeDelete.ll});
        await p.fill('#k-v2-suche',id);
        assert.equal(await p.locator('#k-v2-suchergebnisse button').count(),1);
        await p.click('#pin-weg');
        // Confirmation alone must not alter model or source identity.
        assert.equal(await p.evaluate(id=>PROFIL.pins.some(x=>x.id===id),id),true);
        await p.click('#pin-weg-ja');
        const nach=await p.evaluate(({id,ll,fall,seq})=>{
          const K=VIEW.karte,a=KARTE_V2_DEV.adapter(),saved=JSON.parse(localStorage.getItem(PROFIL_KEY));
          return {absent:!PROFIL.pins.some(x=>x.id===id)&&!saved.pins.some(x=>x.id===id),
            hit:a.hitTest(a.project(ll))?.id===id,auswahl:K.auswahl,identitaet:K.auswahlIdentitaet,bezug:K.bezug,
            caseRemoved:!xPins(xFall(fall)).includes(id)&&!saved.recherche.faelle.find(f=>f.id===fall).pins.includes(id),
            log:STATE.log.some(x=>x.id>seq&&x.aktion==='Pin entfernt'),
            proto:PROFIL.kartenProtokoll.eintraege.some(x=>x.objekt===id&&x.aktion==='Pin entfernt')};
        },{id,...beforeDelete});
        assert.deepEqual(nach,{absent:true,hit:false,auswahl:null,identitaet:null,bezug:null,caseRemoved:true,log:true,proto:true});
        assert.equal(await p.locator('#k-auswahl').isVisible(),false);
        assert.equal(await p.locator('#k-v2-suchergebnisse button').count(),0);
        await p.fill('#k-v2-suche','');
        await p.waitForFunction(n=>$('k-export-verwaist-leiste')&&!$('k-export-verwaist-leiste').hidden&&$('k-export-verwaist-leiste').textContent.includes('('+n+')'),beforeDelete.vor+1);
        assert.equal(await p.locator('#ktab-protokoll').innerText(),await p.evaluate(()=>kartenProtokollReiterText()));
        await werkSettled();
        assert.equal(await p.evaluate(()=>window.__werkzeugAdapter===KARTE_V2_DEV.adapter()&&window.__werkStyleCalls===window.__werkStyleBaseline&&window.__werkSources.every(([id,src])=>window.__werkMap.getSource(id)===src)),true,'deletion preserves adapter, style and sources');
        assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),werkOnlineCam);
        assert.deepEqual(werkCounts(),werkNetz,'no new provider requests on confirmed pin deletion');
      }else await p.click('#k-pop-x');
      await werkSettled();
    }
  }finally{await p.evaluate(()=>window.__restoreWerk?.());}
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');
  // Real actions in the expanded map. Same application state and click contract.
  await p.click('#k-v2-voll');
  const werkCam=await p.evaluate(()=>{window.__werkzeugAdapter=KARTE_V2_DEV.adapter();return __werkzeugAdapter.camera();});
  const pos=werkCam.center.slice().reverse();
  const pins=await p.evaluate(()=>PROFIL.pins.length),zonen=await p.evaluate(()=>PROFIL.zonen.length);
  await p.click('#k-v2-werkzeug-pin');await ready();
  assert.equal(await p.locator('#k-v2-voll').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#k-v2-werkzeug-pin').getAttribute('aria-pressed'),'true');
  assert.equal(await p.evaluate(()=>__werkzeugAdapter===KARTE_V2_DEV.adapter()),true,'Werkzeugwahl ohne Neuaufbau');
  await click(pos);await ready();
  assert.equal(await p.evaluate(()=>PROFIL.pins.length),pins+1);
  assert.equal(await p.evaluate(()=>__werkzeugAdapter===KARTE_V2_DEV.adapter()),true,'Pinanlage ohne Neuaufbau im Vollbild');
  assert.equal(await p.locator('#k-v2-werkzeug-pin').getAttribute('aria-pressed'),'false');
  await p.click('#k-v2-werkzeug-zone');await ready();
  await click([pos[0]+0.001,pos[1]]);await ready();
  assert.equal(await p.evaluate(()=>PROFIL.zonen.length),zonen+1);
  assert.equal(await p.evaluate(()=>__werkzeugAdapter===KARTE_V2_DEV.adapter()),true,'Zonenanlage ohne Neuaufbau im Vollbild');
  await p.click('#k-v2-werkzeug-messen');await ready();
  assert.match(await p.locator('#k-v2-messwert').innerText(),/Ersten Messpunkt/);
  await click(pos);assert.match(await p.locator('#k-v2-messwert').innerText(),/Zweiten Messpunkt/);
  // A second point far enough from the first pin cannot snap to the same icon.
  await click([pos[0]+0.005,pos[1]+0.005]);await ready();
  const messung=await p.evaluate(()=>{
    const [a,b]=VIEW.karte.messPts;return {a,b,m:Math.round(karteDistanz(a,b)*1000)};
  });
  assert.ok(messung.m>100&&messung.m<1000,'non-zero short distance: '+JSON.stringify(messung));
  assert.equal(await p.locator('#k-v2-messwert').innerText(),'Luftlinie: '+messung.m+' m');
  assert.equal(await p.evaluate(()=>__werkzeugAdapter===KARTE_V2_DEV.adapter()),true,'Messabschluss ohne Neuaufbau');
  assert.equal(await p.evaluate(()=>VIEW.karte.messPts.length),2);
  assert.equal(await p.locator('#k-v2-werkzeug-messen').innerText(),'Messung löschen');
  await p.click('#k-v2-werkzeug-messen');await ready();
  assert.equal(await p.evaluate(()=>VIEW.karte.messPts.length),0);
  assert.equal(await p.locator('#k-v2-messwert').isVisible(),false);
  assert.equal(await p.evaluate(()=>__werkzeugAdapter===KARTE_V2_DEV.adapter()),true,'Messung löschen ohne Neuaufbau');
  assert.equal(await p.locator('#k-v2-voll').getAttribute('aria-pressed'),'true');
  assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),werkCam);
  await p.click('#k-v2-voll');
}).catch(e=>{console.error(e);process.exitCode=1;});
