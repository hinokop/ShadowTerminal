'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
// Mercator-Projektion und Rückprojektion beim Neigungswechsel verursachen
// Rundungsreste. 1e-9 Grad (< 0,12 mm) toleriert nur numerisches Rauschen;
// Zoom, Neigung, Drehung und beide Mittelpunktkoordinaten bleiben geprüft.
function assertCamera(actual,expected){
 const {center:a,...restA}=actual,{center:e,...restE}=expected;
 // Numerische Gleichheit statt Object.is: +0 und -0 sind dieselbe Kamera.
 // Alle drei Parameter bleiben exakt und müssen endlich sein.
 assert.deepEqual(Object.keys(restA).sort(),Object.keys(restE).sort(),'Kameraeigenschaften');
 for(const k of ['zoom','pitch','bearing']){
  assert.ok(Number.isFinite(restA[k])&&Number.isFinite(restE[k])&&restA[k]===restE[k],
   'Kamera '+k+': '+restA[k]+' statt '+restE[k]);
 }
 assert.equal(a.length,2);assert.equal(e.length,2);
 for(let i=0;i<2;i++){
  assert.ok(Number.isFinite(a[i])&&Number.isFinite(e[i])&&Math.abs(a[i]-e[i])<=1e-9,
   'Kameramittelpunkt Achse '+i+': '+a[i]+' statt '+e[i]);
 }
}

// Flat and north-up: both signs of zero denote exactly the same angle.
function assertFlatNorth(camera){
 assert.ok(camera.pitch===0&&camera.bearing===0,'flat north-up camera: pitch '+camera.pitch+', bearing '+camera.bearing);
}

// Selbstprüfung der Vergleichsfunktion: nur numerisch identische Nullwerte akzeptieren.
{
 const cam={center:[13.4,52.5],zoom:14.25,pitch:0,bearing:0};
 assertCamera({...cam,bearing:-0},cam);
 assertFlatNorth(cam);assertFlatNorth({...cam,pitch:-0,bearing:-0});
 for(const k of ['pitch','bearing'])for(const v of [.001,-.001,NaN,Infinity,'0',null,undefined]){
  assert.throws(()=>assertFlatNorth({...cam,[k]:v}),assert.AssertionError);
 }
 // Actual numerical residuals from the K4b-2 pitch regression.
 assertCamera({...cam,center:[13.395000000001517,52.50500000000022],pitch:60},
   {...cam,center:[13.395,52.50500000000002],pitch:60});
 for(const k of ['zoom','pitch','bearing']){
  assert.throws(()=>assertCamera({...cam,[k]:cam[k]+0.001},cam),assert.AssertionError);
  assert.throws(()=>assertCamera({...cam,[k]:NaN},cam),assert.AssertionError);
 }
 assert.throws(()=>assertCamera({...cam,center:[13.4000001,52.5]},cam),assert.AssertionError);
}

async function rasterFixtures(p){
    const data=await p.evaluate(async()=>{
      const Q=KARTE_V2_QUELLEN,canvas=document.createElement('canvas');
      canvas.width=canvas.height=256;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const result={};
      for(const [name,type] of [['grund','image/jpeg'],['transparent','image/png']]){
        ctx.clearRect(0,0,256,256);
        if(name==='grund'){ctx.fillStyle='rgb(32,110,180)';ctx.fillRect(0,0,256,256);}
        const blob=await new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('fixture encoder failed')),type,.9));
        if(blob.type!==type)throw Error('fixture encoder returned wrong MIME: '+blob.type);
        const raw=await blob.arrayBuffer(),decoded=await Q.bildDekodieren(raw,type);
        if(!decoded)throw Error('production decoder rejected generated '+name+' fixture');
        try{
          if(decoded.bild.width!==256||decoded.bild.height!==256)throw Error('fixture dimensions');
          ctx.clearRect(0,0,256,256);ctx.drawImage(decoded.bild,0,0);
          const pixel=Array.from(ctx.getImageData(128,128,1,1).data);
          if(name==='grund'&&(![32,110,180].every((v,i)=>Math.abs(v-pixel[i])<12)||pixel[3]!==255))
            throw Error('fixture JPEG color '+pixel.join(','));
          if(name==='transparent'&&pixel[3]!==0)throw Error('fixture alpha not zero');
          result[name]=Array.from(new Uint8Array(raw));
        }finally{decoded.bild.close();}
      }
      return result;
    });
    const hamburgBilder={grund:Buffer.from(data.grund),transparent:Buffer.from(data.transparent)};
    assert.ok(hamburgBilder.grund.length>8&&hamburgBilder.transparent.length>24);
    return hamburgBilder;
}

// Default: the real production entry. Use comparison mode only for
// assertions that deliberately require the legacy DOM / SVG renderer.
async function run(name,scenario,{vergleich=false}={}){
 if(typeof vergleich!=='boolean')throw TypeError('invalid comparison option');
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const p=await b.newPage({viewport:{width:1500,height:1100},reducedMotion:'reduce'});p.setDefaultTimeout(25000);
  await p.addInitScript(()=>{Element.prototype.requestFullscreen=function(){return Promise.resolve();};});
  const errors=[],anfragen=[],bildAnfragen=[],wetterAnfragen=[],wmtsAnfragen=[];const provider={wmts:'aus',netz:'ok',einzelFehler:0,bildFehler:false,berlinFehler:false,hamburgModus:'ok',hamburgRand:0,hamburgGrund:false,grundFehler:false,bildCache:'no-store'};p.on('pageerror',e=>errors.push(e.message));
  const Q=require('../karte-v2-quellen');
  // Generate fixtures in the actual browser, then validate the exact
  // bytes with the production decoder before enabling any HH scenario.
  // No hand-copied base64 image payloads or real provider data.
  let hamburgBilder=null;
  const hamburgFixture=async()=>{
    if(hamburgBilder){provider.hamburgGrund=true;return;}
    hamburgBilder=await rasterFixtures(p);
    provider.hamburgGrund=true;
    console.log('HH fixtures: production-decoded 256x256 JPEG/PNG, blue and transparent pixels verified');
  };
  const tile='https://tiles.basemaps.cartocdn.com/v/fixture/vectortiles/test/{z}/{x}/{y}.mvt';
  // Leere, aber gültige MVT-Layer (Name buildings, Version 2, Extent 4096).
  const layer=Buffer.concat([Buffer.from([10,9]),Buffer.from('buildings'),Buffer.from([120,2,40,128,32])]);
  const mvt=Buffer.concat([Buffer.from([26,layer.length]),layer]);
  const stil={version:8,sources:{protomaps:{type:'vector',tiles:[tile],maxzoom:15,attribution:'© CARTO'}},layers:[
    {id:'bg',type:'background',paint:{'background-color':'#304050'}},
    {id:'buildings',source:'protomaps','source-layer':'buildings',type:'fill',paint:{'fill-color':'#888'}},
    {id:'roads',source:'protomaps','source-layer':'roads',type:'line',paint:{'line-color':'#555','line-width':2}}
  ]};
  const route=async r=>{
    const u=new URL(r.request().url()),bare=u.origin+u.pathname;
    if(u.hostname==='api.open-meteo.com'){
      wetterAnfragen.push({lat:u.searchParams.get('latitude'),lon:u.searchParams.get('longitude')});
      return r.fulfill({json:{current:{temperature_2m:12,precipitation:0,weather_code:3,cloud_cover:80,wind_speed_10m:5,wind_direction_10m:90,wind_gusts_10m:6,visibility:20000,time:'2026-11-27T12:00'}},headers:{'access-control-allow-origin':'*'}});
    }
    if(['/services/wmts/truedop_2024','/mapproxy/dop20c_wmts/service','/geobasis/wmts_nw_dop'].includes(u.pathname)){
      const request=u.searchParams.get('REQUEST');
      wmtsAnfragen.push({host:u.hostname,request,params:Object.fromEntries(u.searchParams),referer:r.request().headers().referer||''});
      const headers={'access-control-allow-origin':'*'};
      if(provider.wmts==='aus'||u.pathname!=='/services/wmts/truedop_2024')return r.fulfill({status:404,headers});
      if(request==='GetCapabilities'){
        const world=20037508.342789244;
        const matrices=Array.from({length:11},(_,i)=>{
          const z=i+10,n=2**z,origin=provider.wmts==='falschesRaster'?'0 0':-world+' '+world;
          return '<TileMatrix><ows:Identifier>grid:'+z+'</ows:Identifier><ScaleDenominator>'+2*world/(n*256*.00028)+'</ScaleDenominator><TopLeftCorner>'+origin+'</TopLeftCorner><TileWidth>256</TileWidth><TileHeight>256</TileHeight><MatrixWidth>'+n+'</MatrixWidth><MatrixHeight>'+n+'</MatrixHeight></TileMatrix>';
        }).join('');
        const xml='<Capabilities xmlns="http://www.opengis.net/wmts/1.0" xmlns:ows="http://www.opengis.net/ows/1.1" version="1.0.0"><Contents><Layer><ows:Identifier>truedop_2024</ows:Identifier><Style isDefault="true"><ows:Identifier>default</ows:Identifier></Style><Format>image/png</Format><TileMatrixSetLink><TileMatrixSet>fixture</TileMatrixSet></TileMatrixSetLink></Layer><TileMatrixSet><ows:Identifier>fixture</ows:Identifier><ows:SupportedCRS>urn:ogc:def:crs:EPSG::3857</ows:SupportedCRS>'+matrices+'</TileMatrixSet></Contents></Capabilities>';
        return r.fulfill({body:xml,contentType:'application/xml',headers});
      }
      if(request==='GetTile'){
        if(provider.wmts==='tileFehler')return r.fulfill({status:500,headers});
        if(provider.wmts==='xmlFehler')return r.fulfill({body:'<Exception/>',contentType:'application/xml',headers});
        return r.fulfill({body:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAQAAAAEAAQMAAABmvDolAAAABlBMVEU/fFsAAABwZYnaAAAAH0lEQVR42u3BAQ0AAADCoPdPbQ43oAAAAAAAAAAAvg0hAAABYOSdlwAAAABJRU5ErkJggg==",'base64'),contentType:'image/png',headers:{...headers,'cache-control':provider.bildCache}});
      }
      return r.fulfill({status:400,headers});
    }
    if(['gdi.berlin.de','isk.geobasis-bb.de','geo4.service24.rlp.de','www.wms.nrw.de','tiles.maps.eox.at','geodienste.hamburg.de'].includes(u.hostname)){
      bildAnfragen.push({url:u.href,referer:r.request().headers().referer||''});
      if(u.hostname==='geodienste.hamburg.de'){
        const headers={'access-control-allow-origin':'*','cache-control':'no-store'};
        if(!Q.bildKachelURL('hamburg2026',u.href))return r.fulfill({status:400,headers});
        if(provider.hamburgModus==='xml')return r.fulfill({body:'<ServiceExceptionReport><ServiceException>fixture</ServiceException></ServiceExceptionReport>',contentType:'text/xml',headers});
        if(provider.hamburgModus==='gross')return r.fulfill({body:Buffer.alloc(2*1024*1024+1),contentType:'image/png',headers});
        if(provider.hamburgModus==='einzel'&&provider.hamburgRand++===0)return r.fulfill({status:500,body:'fixture',headers});
        if(provider.hamburgModus==='transparent'||(provider.hamburgModus==='rand'&&provider.hamburgRand++===0)){
          assert.ok(hamburgBilder,'initialize decoded HH fixture before serving transparent tiles');
          return r.fulfill({body:hamburgBilder.transparent,contentType:'image/png',headers});
        }
      }
      if(provider.bildFehler||(provider.berlinFehler&&u.hostname==='gdi.berlin.de'))return r.fulfill({status:500,body:'fixture',headers:{'access-control-allow-origin':'*'}});
      if(u.hostname==='tiles.maps.eox.at'){
        const headers={'access-control-allow-origin':'*','cache-control':provider.bildCache};
        if(provider.grundFehler)return r.fulfill({status:500,headers});
        // Synthetic blue 256x256 JPEG, deliberately distinguishable from
        // the green detail fixture in the screenshot coverage assertion.
        assert.ok(hamburgBilder,'initialize decoded HH fixture before serving ground tiles');
        return r.fulfill({body:hamburgBilder.grund,contentType:'image/jpeg',headers});
      }
      return r.fulfill({body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAQAAAAEAAQMAAABmvDolAAAABlBMVEU/fFsAAABwZYnaAAAAH0lEQVR42u3BAQ0AAADCoPdPbQ43oAAAAAAAAAAAvg0hAAABYOSdlwAAAABJRU5ErkJggg==','base64'),contentType:'image/png',headers:{'access-control-allow-origin':'*','cache-control':provider.bildCache}});
    }
    if(bare===Q.stil('voyager')||bare===Q.stil('dunkel')){
      anfragen.push({art:'stil',key:u.searchParams.get('key'),referer:r.request().headers().referer||''});
      if(provider.netz==='stilfehler')return r.abort();
      return r.fulfill({json:stil,headers:{'access-control-allow-origin':'*'}});
    }
    if(u.hostname==='tiles.basemaps.cartocdn.com'&&u.pathname.startsWith('/v/fixture/')){
      anfragen.push({art:'tile',key:u.searchParams.get('key'),referer:r.request().headers().referer||''});
      if(provider.netz==='kachelfehler')return r.abort();
      if(provider.netz==='einzelfehler'&&provider.einzelFehler===0){provider.einzelFehler++;return r.fulfill({status:500,body:'fixture',headers:{'access-control-allow-origin':'*'}});}
      return r.fulfill({body:mvt,contentType:'application/vnd.mapbox-vector-tile',headers:{'access-control-allow-origin':'*'}});
    }
    return r.abort();
  };
  // Track actual outstanding provider requests, including aborted requests
  // from the preliminary raster-only hybrid style.
  const providerHosts=new Set(['gdi.berlin.de','isk.geobasis-bb.de','geo4.service24.rlp.de','www.wms.nrw.de','www.wmts.nrw.de','tiles.maps.eox.at','geodienste.hamburg.de','basemaps.cartocdn.com','tiles.basemaps.cartocdn.com']);
  const pendingProvider=new Set(),providerWaiters=new Set(),routeState=new WeakMap(),requestStart=new WeakMap(),responseStatus=new WeakMap();
  p.on('response',res=>responseStatus.set(res.request(),res.status()));
  p.on('request',req=>{if(providerHosts.has(new URL(req.url()).hostname)){
    pendingProvider.add(req);requestStart.set(req,Date.now());
  }});
  const providerDone=req=>{
    pendingProvider.delete(req);
    if(!pendingProvider.size)for(const done of providerWaiters)done();
  };
  p.on('requestfinished',providerDone);p.on('requestfailed',providerDone);
  function providerDrain(phase='unbenannt'){
    if(!pendingProvider.size)return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const done=()=>{clearTimeout(timer);providerWaiters.delete(done);resolve();};
      const timer=setTimeout(()=>{
        providerWaiters.delete(done);
        // Keep the original strict drain gate. Report only fixed fixture
        // host, transport phase and age, never complete URLs or query values.
        const details=[...pendingProvider].map(req=>({
          host:new URL(req.url()).hostname,resource:req.resourceType(),
          route:routeState.get(req)||'not-entered',http:responseStatus.get(req)??null,
          responseEnd:req.timing().responseEnd,ageMs:Date.now()-(requestStart.get(req)||Date.now())
        }));
        reject(Error('Provider requests still pending: '+pendingProvider.size+' phase='+phase+' '+JSON.stringify(details)));
      },25000);
      providerWaiters.add(done);
    });
  }
  await p.route(/^https?:/,async r=>{
    const req=r.request();routeState.set(req,'entered');
    try{await route(r);routeState.set(req,'settled');}
    catch(e){routeState.set(req,'handler-rejected');throw e;}
  });
  await p.goto(vergleich?APP_STANDARD+'?geospatial-v2=1':APP_STANDARD);
  await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');await p.click('#gate-go');
  await p.waitForFunction(()=>!document.body.classList.contains('locked'));
  const f=await p.evaluate(()=>{
   // Keep basemap/lifecycle assertions isolated from unrelated weather
   // requests. The dedicated weather test re-enables the real default.
   VIEW.karte.wetter=false;
   dispatch({type:'DOSSIER_ANGELEGT',typ:'Person',name:'K2 Nord'});const a=STATE.dossiers.auswahl;
   dispatch({type:'DOSSIER_ANGELEGT',typ:'Person',name:'K2 Sued'});const b=STATE.dossiers.auswahl;
   dispatch({type:'SICHTUNG_HINZU',id:a,ort:'52.5000, 13.4000',text:'Nord'});
   dispatch({type:'SICHTUNG_HINZU',id:b,ort:'52.5100, 13.4100',text:'Sued'});
   const si=STATE.dossiers.entitaeten[a].sichtungen.at(-1).id;
   STATE.dossiers.entitaeten[b].sichtungen.at(-1).id=si;
   dispatch({type:'PIN_ANGELEGT',ll:[52.505,13.395],name:'K2 Pin',dossier:a});const pin=PROFIL.pins.at(-1).id;
   dispatch({type:'OZONE_ANGELEGT',ll:[52.505,13.415]});const zone=PROFIL.zonen.at(-1).id;
   dispatch({type:'OZONE_GEAENDERT',id:zone,dossier:a});
   dispatch({type:'NAVIGATION',modul:'karte'});
   Object.assign(VIEW.karte,{reiter:'karte',lat:52.505,lon:13.405,zoom:14,ansicht3d:false,auswahl:null});
   Object.assign(VIEW.karte.ebenen,{kacheln:false,sichtungen:true,zonen:true,pins:true});renderModule();
   return {a,b,si,pin,zone};
  });
  const ready=()=>p.waitForFunction(()=>$('k-v2-leer')?.getAttribute('aria-pressed')==='true'&&/Objektlayer bereit|Ohne Basiskarte|Kein lokaler CARTO-Schlüssel/.test($('k-v2-status')?.textContent||'')&&KARTE_V2_DEV.adapter()?.ready());
  const startKey=await p.evaluate(()=>VIEW.karte.cartoKey);
  if(process.env.CI)assert.ok(startKey,'CI default-style key fixture missing');
  await ready();
  assert.equal(await p.evaluate(()=>VIEW.karte.onlineFreigabe),null,'legacy/default values do not authorize V2');
  assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],[0,0,0],'no implicit network on first visit');
  if(startKey&&name==='Oberfläche'){
    await p.click('#k-v2-shadow');
    await p.waitForFunction(()=>$('k-v2-status')?.textContent.includes('Shadow bereit'));
    assert.equal(await p.locator('#k-v2-shadow').getAttribute('aria-pressed'),'true');
    assert.ok(anfragen.some(x=>x.art==='tile'&&x.key===startKey),'Shadow lädt nach ausdrücklicher Auswahl');
    assert.equal(await p.locator('#k-v2-gebaeude').getAttribute('aria-pressed'),'true','Shadow-Gebäudestandard');
    await p.click('#k-v2-leer');
  }
  await ready();
  assert.equal(await p.locator('#k-v2-dunkel').count(),0,'Shadow ersetzt Dark Matter');
  assert.equal(await p.evaluate(()=>KARTE_V2_DEV.solo),!vergleich,'expected renderer mode');
  if(vergleich)assert.ok(await p.locator('#k-svg').isVisible(),'SVG remains present for comparison');
  else {
    assert.equal(await p.locator('#k-svg').count(),0,'production map must have no SVG DOM');
    assert.equal(await p.evaluate(()=>KARTE_ST===null),true,'no parallel legacy adapter');
    assert.equal(new URL(p.url()).search,'','parameterless production entry');
  }
  assert.equal(bildAnfragen.length,0,'keine Bildanfrage vor expliziter Wahl');
  const key=(...x)=>JSON.stringify(x), ka=key('sichtung',f.a,f.si),kb=key('sichtung',f.b,f.si);
  const hit=ll=>p.evaluate(ll=>{const a=KARTE_V2_DEV.adapter();return a.hitTest(a.project(ll));},ll);
  // Identical sighting numbers must remain separate search results.
  await p.selectOption('#k-v2-suchtyp','sichtung');
  await p.fill('#k-v2-suche',f.si);
  assert.deepEqual((await p.locator('#k-v2-suchergebnisse button').evaluateAll(bs=>bs.map(b=>b.dataset.renderKey))).sort(),[ka,kb].sort());
  await p.fill('#k-v2-suche','');await p.selectOption('#k-v2-suchtyp','alle');
  // Style registration precedes the asynchronous GeoJSON worker update.
  // Wait for real rendered hits, not just adapter.ready(), after Voyager -> local.
  await p.waitForFunction(({ka,kb,pin,zone})=>{
    const a=KARTE_V2_DEV.adapter();
    if(!a?.ready())return false;
    const hit=ll=>a.hitTest(a.project(ll));
    return hit([52.5,13.4])?.renderKey===ka&&hit([52.51,13.41])?.renderKey===kb&&
      hit([52.505,13.395])?.id===pin&&hit([52.505,13.415])?.id===zone;
  },{ka,kb,pin:f.pin,zone:f.zone});
  assert.equal((await hit([52.5,13.4])).renderKey,ka);assert.equal((await hit([52.51,13.41])).renderKey,kb);
  assert.equal((await hit([52.505,13.415])).id,f.zone);
  const click=async (ll,expected=null)=>{
   const canvas=p.locator('#k-v2-map canvas.maplibregl-canvas');
   await canvas.scrollIntoViewIfNeeded();
   // Projection is relative to the canvas, not the bordered outer container.
   // Assert a genuine rendered hit before clicking a known object, without
   // retrying the click or replacing the application selection.
   await p.waitForFunction(({ll,expected})=>{
     const a=KARTE_V2_DEV.adapter(),el=$('k-v2-map')?.querySelector('canvas.maplibregl-canvas');
     if(!a?.ready()||!el)return false;
     const q=a.project(ll),r=el.getBoundingClientRect();
     if(!q||!Number.isFinite(q.x)||!Number.isFinite(q.y))return false;
     const x=r.left+q.x,y=r.top+q.y;
     if(document.elementFromPoint(x,y)!==el)return false;
     return !expected||a.hitTest(q)?.renderKey===expected;
   },{ll,expected});
   const pt=await p.evaluate(ll=>{const a=KARTE_V2_DEV.adapter(),q=a.project(ll),r=$('k-v2-map').querySelector('canvas.maplibregl-canvas').getBoundingClientRect();return [r.left+q.x,r.top+q.y];},ll);
   await p.mouse.click(pt[0],pt[1]);
  };
  const status=text=>p.waitForFunction(text=>$('k-v2-status')?.textContent.includes(text),text);
  const stilAbrufe=()=>anfragen.filter(x=>x.art==='stil').length;
  const hybridBereit=async()=>{await status('Bildkacheln geladen');await status('Vektorkacheln geladen');};
  // Every scenario starts with a fresh browser, real application model,
  // local map and rendered hits. Additional prerequisites are explicit.
  const testKey=async()=>{
    await p.evaluate(()=>{karteSchluesselWaehlen('K2C_FIXTURE+/k');VIEW.karte.ebenen.kacheln=false;});
  };
  const sperren=async()=>{
    await p.evaluate(id=>dispatch({type:'DOSSIER_SPERREN',id}),f.a);
    await ready();
    assert.equal(await p.evaluate(id=>zielZugang(id)?.gesperrt,f.pin),true,'locked linked pin fixture');
    await p.waitForFunction(k=>{const a=KARTE_V2_DEV.adapter();return a?.ready()&&a.hitTest(a.project([52.51,13.41]))?.renderKey===k;},kb);
  };
  await hamburgFixture();
  await scenario({p,f,ka,kb,key,hit,click,ready,status,stilAbrufe,hybridBereit,providerDrain,anfragen,bildAnfragen,wetterAnfragen,wmtsAnfragen,provider,testKey,sperren,hamburgFixture});
  await p.close();
  assert.deepEqual(errors,[]);
 }finally{await b.close();}
 console.log('OK: K2-Anbindung '+name+' ['+(vergleich?'Vergleich':'Standard')+']');
}
module.exports={run,assertCamera,assertFlatNorth,rasterFixtures};
