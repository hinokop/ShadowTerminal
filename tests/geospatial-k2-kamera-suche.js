'use strict';
const assert=require('node:assert/strict');
const {run,assertCamera,assertFlatNorth}=require('./_geospatial-k2-anbindung');
run("Kamera, Platzierung und Suche",async({p,f,ka,kb,key,hit,click,ready,status,stilAbrufe,providerDrain,anfragen,bildAnfragen,wetterAnfragen,sperren})=>{
  await sperren();
  {
    // Shared camera in both directions; explicit navigation wins on remount.
    await p.evaluate(()=>{VIEW.karte.ebenen.kacheln=false;KARTE_V2_DEV.adapter().flyTo({center:[13.405,52.505],zoom:13.5,pitch:0,bearing:0,duration:0});});
    await p.waitForFunction(()=>Math.abs(VIEW.karte.lat-52.505)<1e-6&&Math.abs(VIEW.karte.lon-13.405)<1e-6&&Math.abs(VIEW.karte.zoom-14)<1e-6);
    const gemeinsameCam=async()=>{
      const a=await p.evaluate(()=>({v:KARTE_V2_DEV.adapter().camera(),k:{lat:VIEW.karte.lat,lon:VIEW.karte.lon,zoom:VIEW.karte.zoom}}));
      assert.ok(Math.abs(a.v.center[0]-a.k.lon)<1e-6&&Math.abs(a.v.center[1]-a.k.lat)<1e-6&&Math.abs(a.v.zoom+.5-a.k.zoom)<1e-6);
      return a.v;
    };
    await gemeinsameCam();
    // Baseline of actual flat-map CSS pixel scales, not an assertion that
    // the historical half-zoom offset guarantees physical scale parity.
    const massstab=await p.evaluate(()=>{
      const svg=$('k-svg'),m=svg.getScreenCTM(),P=karteProj(),K=VIEW.karte,a=KARTE_V2_DEV.adapter();
      const ll1=[K.lat,K.lon],ll2=[K.lat,K.lon+.001];
      const s1=new DOMPoint(P.px(ll1[1]),P.py(ll1[0])).matrixTransform(m),s2=new DOMPoint(P.px(ll2[1]),P.py(ll2[0])).matrixTransform(m);
      const v1=a.project(ll1),v2=a.project(ll2),cam=a.camera();
      return {svgPx:Math.hypot(s2.x-s1.x,s2.y-s1.y),v2Px:Math.hypot(v2.x-v1.x,v2.y-v1.y),
        svgFaktor:Math.hypot(m.a,m.b),svgWelt:P.Wd,v2Zoom:cam.zoom,pitch:cam.pitch,bearing:cam.bearing,
        svgBreite:svg.getBoundingClientRect().width,v2Breite:$('k-v2-map').clientWidth};
    });
    assertFlatNorth(massstab);
    for(const k of ['svgPx','v2Px','svgFaktor','svgWelt','svgBreite','v2Breite'])assert.ok(Number.isFinite(massstab[k])&&massstab[k]>0,'scale '+k);
    const sollSvg=massstab.svgWelt*.001/360*massstab.svgFaktor,sollV2=512*2**massstab.v2Zoom*.001/360;
    assert.ok(Math.abs(massstab.svgPx-sollSvg)<1e-6,'SVG projection/CTM');
    assert.ok(Math.abs(massstab.v2Px-sollV2)<1e-6,'MapLibre CSS projection');
    console.log('K4 Maßstabsbaseline (CSS-Pixel): '+JSON.stringify({...massstab,verhaeltnis:massstab.v2Px/massstab.svgPx}));
    await p.click('#k-eu');await p.waitForFunction(()=>Math.abs(KARTE_V2_DEV.adapter().camera().zoom-3.9)<1e-6);
    const europa=await gemeinsameCam();
    // f.pin belongs to the dossier explicitly locked earlier in this test.
    // A denied jump must not move either camera; never unlock it for this test.
    assert.equal(await p.evaluate(id=>zielZugang(id)?.gesperrt,f.pin),true,'locked pin fixture');
    assert.equal(await p.evaluate(id=>kartenObjektZeigen(id),f.pin),false,'locked pin jump denied');
    assertCamera(await gemeinsameCam(),europa);
    // Independent authorized fixture with the same known reference coordinates.
    const kameraPin=await p.evaluate(()=>{
      dispatch({type:'PIN_ANGELEGT',ll:[52.505,13.395],name:'K4 Kamera-Testpin'});
      const pin=PROFIL.pins.at(-1);
      return {id:pin.id,accessible:zielZugang(pin.id)?.gesperrt===false,ll:pin.ll};
    });
    assert.equal(kameraPin.accessible,true);
    assert.deepEqual(kameraPin.ll,[52.505,13.395]);
    await ready();
    assert.equal(await p.evaluate(id=>kartenObjektZeigen(id),kameraPin.id),true,'authorized pin jump accepted');
    await ready();
    await p.waitForFunction(()=>Math.abs(KARTE_V2_DEV.adapter().camera().center[0]-13.395)<1e-6);
    assert.equal(await p.evaluate(()=>VIEW.karte.auswahl),kameraPin.id);
    assert.equal(await p.locator('#pin-name').inputValue(),'K4 Kamera-Testpin');
    const vorher=await gemeinsameCam();
    await p.click('#pin-zentrum');
    await p.waitForFunction(()=>Math.abs(KARTE_V2_DEV.adapter().camera().zoom-16)<1e-6);
    const zentriert=await gemeinsameCam();
    assert.ok(zentriert.zoom>vorher.zoom&&Math.abs(zentriert.center[1]-52.505)<1e-6);
    await p.click('#k-plus');await gemeinsameCam();
    const zurueck=await gemeinsameCam();
    await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'dossier'}));
    await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'karte'}));await ready();
    assertCamera(await gemeinsameCam(),zurueck);
    await p.evaluate(()=>{window.__k4Adapter=KARTE_V2_DEV.adapter();});
    await providerDrain();
    const stilVor=stilAbrufe(),bildVor=bildAnfragen.length,frameVor=await p.locator('#k-3d-frame').count();
    await p.click('#k-3d');
    await p.waitForFunction(()=>Math.abs(KARTE_V2_DEV.adapter().camera().pitch-60)<1e-6&&$('k-3d').textContent==='2D');
    assert.equal(await p.locator('#k-v2-geneigt').getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('#k-3d-frame').count(),frameVor,'no new legacy iframe');
    assert.equal(await p.evaluate(()=>VIEW.karte.ansicht3d),false,'legacy renderer stays flat');
    const geneigt=await gemeinsameCam();
    // Pitch changes reproject the center, leaving sub-millimeter
    // floating-point noise. Keep the existing strict camera contract.
    assertCamera(geneigt,{...zurueck,pitch:60});
    await p.click('#k-v2-flach');
    await p.waitForFunction(()=>KARTE_V2_DEV.adapter().camera().pitch===0&&$('k-3d').textContent==='3D');
    assertCamera(await gemeinsameCam(),zurueck);
    await p.click('#k-v2-geneigt');
    await p.waitForFunction(()=>KARTE_V2_DEV.adapter().camera().pitch===60&&$('k-3d').textContent==='2D');
    // The pinned MapLibre 4.7.1 transform constrains both longitude and
    // latitude and may raise minimum zoom when world copies are disabled.
    // Observe the actual requested target separately from the attainable
    // camera. The isolated transform is an oracle for MapLibre's policy,
    // not a call to our production camera controller or a second map.
    await p.evaluate(()=>{
      const proto=maplibregl.Map.prototype,original=proto.jumpTo;
      window.__overviewJumps=[];
      proto.jumpTo=function(opts,...args){
        if(this.getContainer().id==='k-v2-map'&&Array.isArray(opts?.center)&&Number.isFinite(opts.zoom)){
          const tr=this.transform.clone();
          tr.zoom=opts.zoom;
          tr.center=maplibregl.LngLat.convert(opts.center);
          if(opts.bearing!==undefined)tr.bearing=opts.bearing;
          if(opts.pitch!==undefined)tr.pitch=opts.pitch;
          window.__overviewJumps.push({
            request:{center:opts.center.slice(),zoom:opts.zoom,pitch:opts.pitch??this.getPitch(),bearing:opts.bearing??this.getBearing()},
            expected:{center:tr.center.toArray(),zoom:tr.zoom,pitch:tr.pitch,bearing:tr.bearing},
            size:{width:tr.width,height:tr.height},singleWorld:!this.getRenderWorldCopies()
          });
        }
        return original.call(this,opts,...args);
      };
      window.__restoreOverview=()=>{proto.jumpTo=original;delete window.__restoreOverview;};
    });
    try{
      const uebersicht=async(selector,target)=>{
        await p.evaluate(()=>{window.__overviewJumps=[];});
        await p.click(selector);
        // reducedMotion=reduce: production uses synchronous jumpTo.
        const jumps=await p.evaluate(()=>window.__overviewJumps);
        assert.equal(jumps.length,1,selector+' exactly one camera command: '+JSON.stringify(jumps));
        const j=jumps[0],actual=await gemeinsameCam();
        assert.equal(j.singleWorld,true,'single world retained');
        assert.ok(j.size.width>0&&j.size.height>0,'real viewport');
        if(target)assertCamera(j.request,target);
        if(j.request.zoom<4){
          assert.equal(j.request.pitch,0,selector+' requested flat overview');
          assert.ok(j.request.bearing===0,selector+' requested north-up overview');
        }
        // Compare every parameter; allow only numerical projection residue.
        // The constrained minimum zoom may differ from the requested zoom.
        assert.ok(Math.abs(actual.zoom-j.expected.zoom)<1e-9,selector+' zoom '+JSON.stringify(j)+' actual '+JSON.stringify(actual));
        assertCamera(actual,{...j.expected,zoom:actual.zoom});
        return {actual,request:j.request};
      };
      await uebersicht('#k-v2-welt',{center:[20,25],zoom:1.9-.5,pitch:0,bearing:0});
      await uebersicht('#k-v2-europa',{center:[10,50],zoom:4.4-.5,pitch:0,bearing:0});
      // Region depends on the existing profile. Both controls must issue
      // identical requests and reach the same constrained real camera.
      const region=await uebersicht('#k-raum');
      await uebersicht('#k-v2-europa',{center:[10,50],zoom:4.4-.5,pitch:0,bearing:0});
      const v2Region=await uebersicht('#k-v2-region');
      assertCamera(v2Region.request,region.request);
      assertCamera(v2Region.actual,region.actual);
    }finally{await p.evaluate(()=>window.__restoreOverview?.());}
    await providerDrain();
    assert.equal(await p.evaluate(()=>__k4Adapter===KARTE_V2_DEV.adapter()),true,'overview/orientation preserve map');
    assert.equal(stilAbrufe(),stilVor);assert.equal(bildAnfragen.length,bildVor);
  }
  {
    // Placement masks must be visible in the new surface even in fullscreen.
    // Use the existing authorized and locked synthetic dossiers from above.
    await p.evaluate(id=>{
      Object.assign(VIEW.karte,{pick:'SI:'+id,lat:52.505,lon:13.405,zoom:15,auswahl:null});
      renderModule();
    },f.b);
    await ready();
    assert.equal(await p.locator('#k-v2-platzierung #k-pick-x').count(),1);
    assert.equal(await p.locator('#k-pick-x').count(),1);
    assert.match(await p.locator('#k-v2-platzierung').innerText(),/Sichtungsentwurf.*K2 Sued/);
    assert.ok(await p.locator('#k-v2-werkzeug-pin').isDisabled());
    await p.click('#k-v2-voll');
    assert.ok(await p.locator('#k-v2-platzierung').isVisible());
    const before=await p.evaluate(()=>{window.__pickAdapter=KARTE_V2_DEV.adapter();return {pins:PROFIL.pins.length,cam:__pickAdapter.camera()};});
    await p.click('#k-pick-x');
    assert.equal(await p.evaluate(()=>VIEW.karte.pick),null);
    assert.equal(await p.locator('#k-v2-platzierung').isVisible(),false);
    assert.equal(await p.locator('#k-v2-werkzeug-pin').isDisabled(),false);
    assert.equal(await p.evaluate(()=>__pickAdapter===KARTE_V2_DEV.adapter()),true);
    assert.equal(await p.evaluate(()=>PROFIL.pins.length),before.pins);
    assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),before.cam);
    await p.click('#k-v2-voll');
    // Actual dossier location placement via the common click contract.
    // Chromium delivers mouse coordinates at CSS-pixel precision. Capture
    // the native click BEFORE the map's handler rebuilds the module, then
    // independently unproject its actual position (not the requested point
    // or the application's stored result).
    const platzierungKlick=async ll=>{
      await p.evaluate(ll=>{
        window.__platzierungKlick=null;
        const el=$('k-v2-map').querySelector('.maplibregl-canvas-container');
        el.addEventListener('click',ev=>{
          const a=KARTE_V2_DEV.adapter(),r=el.getBoundingClientRect();
          const x=(ev.clientX-r.left)/(r.width/el.offsetWidth||1)-el.clientLeft;
          const y=(ev.clientY-r.top)/(r.height/el.offsetHeight||1)-el.clientTop;
          const ziel=a.project(ll);
          window.__platzierungKlick={trusted:ev.isTrusted,delta:Math.hypot(x-ziel.x,y-ziel.y),ll:a.unproject([x,y])};
        },{capture:true,once:true});
      },ll);
      await click(ll);
      const event=await p.evaluate(()=>window.__platzierungKlick);
      assert.ok(event?.trusted&&Number.isFinite(event.delta)&&event.delta<=2,
        'real native placement click within 2 CSS pixels: '+JSON.stringify(event));
      assert.ok(Array.isArray(event.ll)&&event.ll.length===2&&event.ll.every(Number.isFinite));
      return event.ll.map(v=>Math.round(v*1e5)/1e5);
    };
    await p.evaluate(id=>{VIEW.karte.pick=id;VIEW.karte.auswahl=null;renderModule();},f.b);
    await ready();
    assert.match(await p.locator('#k-v2-platzierung').innerText(),/Position.*K2 Sued/);
    const koordVor=await p.evaluate(id=>PROFIL.koord[id]||null,f.b);
    const erwartet=await platzierungKlick([52.505,13.405]);
    assert.notDeepEqual(koordVor,erwartet,'placement must actually change dossier position');
    await ready();
    assert.deepEqual(await p.evaluate(id=>PROFIL.koord[id],f.b),erwartet,'stored position matches rounded real click');
    assert.equal(await p.locator('#k-v2-platzierung').isVisible(),false);
    // Stale locked sighting placement must not disclose a name or write a pin.
    await p.evaluate(id=>{VIEW.karte.pick='SI:'+id;VIEW.karte.auswahl=null;renderModule();},f.a);
    await ready();
    assert.match(await p.locator('#k-v2-platzierung').innerText(),/Ziel nicht zugänglich/);
    const pinsVor=await p.evaluate(()=>PROFIL.pins.length);
    assert.equal(await p.evaluate(id=>dossierGesperrt(entitaet(id)),f.a),true,'locked fixture remains locked');
    await platzierungKlick([52.505,13.405]);await ready();
    assert.equal(await p.evaluate(()=>PROFIL.pins.length),pinsVor);
    assert.equal(await p.evaluate(()=>VIEW.karte.pick),null);
    assert.equal(await p.locator('#k-v2-platzierung').isVisible(),false);
  }
  {
    // Search after the earlier access-lock and real placement fixtures.
    const z=await p.evaluate(()=>{
      dispatch({type:'OZONE_ANGELEGT',ll:[52.51,13.42]});
      const id=PROFIL.zonen.at(-1).id;
      dispatch({type:'OZONE_GEAENDERT',id,name:'K4 Suchzone'});
      Object.assign(VIEW.karte.ebenen,{personen:true,zonen:true,pins:true,sichtungen:true});
      karteRendererDatenAktualisieren();
      return id;
    });
    await ready();await providerDrain();
    const netzVor=[anfragen.length,bildAnfragen.length,wetterAnfragen.length];
    const a=await p.evaluate(()=>{window.__suchAdapter=KARTE_V2_DEV.adapter();return __suchAdapter.camera();});
    const buttons=p.locator('#k-v2-suchergebnisse button');
    await p.fill('#k-v2-suche','K2 Nord');
    assert.equal(await buttons.count(),0,'locked name not searchable');
    await p.fill('#k-v2-suche',f.pin);
    assert.equal(await buttons.count(),0,'locked linked pin not searchable');
    await p.fill('#k-v2-suche',f.si);
    assert.deepEqual(await buttons.evaluateAll(bs=>bs.map(b=>b.dataset.renderKey)),[kb]);
    await p.selectOption('#k-v2-suchtyp','dossier');await p.fill('#k-v2-suche','k2 sued');assert.equal(await buttons.count(),1);
    await p.selectOption('#k-v2-suchtyp','zone');await p.fill('#k-v2-suche','K4 Suchzone');
    assert.equal(await buttons.count(),1);
    await p.evaluate(()=>{window.__alterSuchTreffer=$('k-v2-suchergebnisse').querySelector('button');});
    await p.locator('#k-v2-legende summary').click();await p.uncheck('#k-v2-eb-zonen');
    assert.equal(await buttons.count(),0,'filtered zone disappears immediately');
    await p.evaluate(()=>__alterSuchTreffer.click());
    assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),a);
    await p.check('#k-v2-eb-zonen');assert.equal(await buttons.count(),1);
    await p.locator('#k-v2-legende summary').click();
    assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],netzVor,'query/filter never contacts provider');
    await buttons.first().click();
    assert.equal(await p.evaluate(()=>VIEW.karte.auswahl),z);
    await p.waitForFunction(()=>Math.abs(KARTE_V2_DEV.adapter().camera().center[0]-13.42)<1e-6&&Math.abs(KARTE_V2_DEV.adapter().camera().center[1]-52.51)<1e-6);
    assert.equal(await p.locator('#oz-name').inputValue(),'K4 Suchzone');
    assert.equal(await p.evaluate(()=>__suchAdapter===KARTE_V2_DEV.adapter()),true);
    await p.selectOption('#k-v2-suchtyp','pin');await p.fill('#k-v2-suche','K4 Kamera-Testpin');
    assert.equal(await buttons.count(),1);await p.locator('#k-v2-suche').press('Enter');
    assert.equal(await p.locator('#pin-name').inputValue(),'K4 Kamera-Testpin');
    await p.selectOption('#k-v2-suchtyp','sichtung');await p.fill('#k-v2-suche',f.si);
    assert.equal(await buttons.count(),1);await buttons.first().click();
    assert.equal(await p.evaluate(()=>karteAuswahlSchluessel()),kb);
    assert.match(await p.locator('#k-auswahl').innerText(),/K2 Sued/);
    await p.selectOption('#k-v2-suchtyp','dossier');await p.fill('#k-v2-suche','K2 Sued');
    assert.equal(await buttons.count(),1);await buttons.first().click();
    assert.equal(await p.evaluate(()=>VIEW.karte.auswahl),f.b);
    assert.equal(await p.evaluate(()=>__suchAdapter===KARTE_V2_DEV.adapter()),true);
    await p.fill('#k-v2-suche','K2 Sued');await p.locator('#k-v2-suche').press('Escape');
    assert.equal(await p.locator('#k-v2-suche').inputValue(),'');assert.equal(await buttons.count(),0);
  }
  {
    // K4d-1: the existing export control is present once, in V2, even if
    // hidden because this profile has no orphaned exports.
    assert.equal(await p.locator('#k-export-verwaist-leiste').count(),1);
    assert.equal(await p.locator('#k-v2-panel #k-export-verwaist-leiste').count(),1);
    const before=await p.evaluate(()=>{
      window.__presetAdapter=KARTE_V2_DEV.adapter();
      return {cam:__presetAdapter.camera(),filters:{...VIEW.karte.ebenen}};
    });
    await providerDrain();
    const netzVor=[anfragen.length,bildAnfragen.length,wetterAnfragen.length];
    const details=p.locator('#k-v2-legende');
    if(!await details.evaluate(el=>el.open))await details.locator('summary').click();
    await p.click('#k-v2-preset-netzwerk');
    assert.equal(await p.locator('#k-v2-preset-netzwerk').getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('#k-v2-preset-gesamt').getAttribute('aria-pressed'),'false');
    assert.equal(await p.locator('#k-v2-eb-sichtungen').isChecked(),false);
    assert.equal(await p.locator('#k-v2-eb-ausgang').isChecked(),false);
    assert.equal(await p.locator('#ke-sichtungen').isChecked(),false);
    assert.equal(await p.evaluate(()=>karteRenderModell().marker.some(m=>m.kat==='sichtung')),false);
    await p.click('#k-v2-preset-gesamt');
    assert.equal(await p.locator('#k-v2-preset-gesamt').getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('#k-v2-eb-sichtungen').isChecked(),true);
    assert.equal(await p.locator('#ke-sichtungen').isChecked(),true);
    assert.equal(await p.evaluate(()=>karteRenderModell().marker.some(m=>m.kat==='sichtung')),true);
    for(const key of ['pins','zonen','kacheln']){
      assert.equal(await p.evaluate(key=>VIEW.karte.ebenen[key],key),before.filters[key],'unrelated filter '+key);
    }
    await p.uncheck('#k-v2-eb-personen');
    assert.equal(await p.locator('#k-v2-preset-gesamt').getAttribute('aria-pressed'),'false');
    await p.check('#k-v2-eb-personen');
    assert.equal(await p.locator('#k-v2-preset-gesamt').getAttribute('aria-pressed'),'true');
    assert.equal(await p.evaluate(()=>__presetAdapter===KARTE_V2_DEV.adapter()),true);
    assertCamera(await p.evaluate(()=>KARTE_V2_DEV.adapter().camera()),before.cam);
    await providerDrain();
    assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],netzVor,'preset changes are local');
  }
},{vergleich:true}).catch(e=>{console.error(e);process.exitCode=1;});
