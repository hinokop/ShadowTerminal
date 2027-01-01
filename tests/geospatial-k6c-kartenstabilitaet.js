'use strict';
/* K6c: map availability under navigation, automatic source changes and
   movement, plus the fail-closed request gate (PR #154 review).
   Everything runs against the parameterless production entry with the
   shared provider fixture; no production test interface is added. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {run,rasterFixtures}=require('./_geospatial-k2-anbindung');
const {APP_PRODUCTION}=require('./_pfad');
const Q=require('../karte-v2-quellen');

// Node level: the derived WMTS plan (never a response body) is shared by
// map contexts for a bounded time, an explicit clear discards it, and an
// aborted probe is never retained as a result.
async function wmtsPlanVertrag(){
 const id='brandenburg',vorlage=Q.bildStil(id).sources[Q.BILD_ID].tiles[0];
 const url=vorlage.replace('{bbox-epsg-3857}','1490000,6890000,1490611.4962,6890611.4962');
 assert.ok(Q.bildKachelURL(id,url),'fixture tile URL');
 let caps=0,haengen=false,bodyAbbrueche=0;const offen=[];
 const original=globalThis.fetch;
 globalThis.fetch=async(u,o={})=>{
  if(String(u).includes('GetCapabilities')){
   caps++;
   if(haengen)return new Promise((_,no)=>{offen.push(no);o.signal?.addEventListener('abort',()=>no(new DOMException('aborted','AbortError')),{once:true});});
   return new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array([1]));},cancel(){bodyAbbrueche++;}}),{status:404});
  }
  throw Error('unexpected fetch '+u);
 };
 try{
  const cache={load:async()=>({data:new ArrayBuffer(8)})},signal=new AbortController().signal;
  const a=Q.wmtsRouter(),b=Q.wmtsRouter();
  await a.load(id,url,signal,()=>true,cache);
  assert.equal(caps,1,'first selection probes once');
  a.stop();await a.load(id,url,signal,()=>true,cache);
  await b.load(id,url,signal,()=>true,cache);
  assert.equal(caps,1,'negative plan shared across selections and contexts');
  a.clear();await b.load(id,url,signal,()=>true,cache);
  // b keeps its current selection; a new selection must probe again.
  b.stop();await b.load(id,url,signal,()=>true,cache);
  assert.equal(caps,2,'explicit clear discards the shared plan');
  a.clear();haengen=true;b.stop();
  const laufend=b.load(id,url,signal,()=>true,cache);
  await new Promise(r=>setTimeout(r,0));
  assert.equal(caps,3,'probe in flight');
  // Selection stop aborts the pending shared probe without publishing a plan.
  b.stop();await assert.rejects(laufend,{name:'AbortError'});
  haengen=false;const c=Q.wmtsRouter();await c.load(id,url,signal,()=>true,cache);
  assert.equal(caps,4,'an aborted probe is not retained as a negative result');
  assert.equal(bodyAbbrueche,3,'each rejected HTTP capabilities body explicitly cancelled');
  c.clear();
 }finally{globalThis.fetch=original;}
 console.log('K6c WMTS plan: shared, bounded, cleared explicitly, aborts not retained');
}

// Production entry (format-3 profile, asynchronous dispatch): module
// navigation must use the departure hook, also during user motion.
async function formatDreiNavigation(){
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const p=await b.newPage({viewport:{width:1200,height:800}});p.setDefaultTimeout(30000);
  const errors=[],bild=[],grund=[];let rasterBilder=null;p.on('pageerror',e=>errors.push(e.message));
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAQAAAAEAAQMAAABmvDolAAAABlBMVEU/fFsAAABwZYnaAAAAH0lEQVR42u3BAQ0AAADCoPdPbQ43oAAAAAAAAAAAvg0hAAABYOSdlwAAAABJRU5ErkJggg==','base64');
  await p.route(/^https?:/,r=>{
   const u=new URL(r.request().url());
   if(u.hostname==='www.wms.nrw.de'){bild.push(u.href);return r.fulfill({body:png,contentType:'image/png',headers:{'access-control-allow-origin':'*'}});}
   if(u.hostname==='tiles.maps.eox.at'){
    assert.ok(rasterBilder,'decoded ground fixture initialized');
    assert.ok(Q.bildKachelURL('sentinel2016',u.href)&&Number(u.pathname.split('/').at(-3))<=Q.GRUND_MAXZOOM,'exact coarse ground request');
    grund.push(u.href);return r.fulfill({body:rasterBilder.grund,contentType:'image/jpeg',headers:{'access-control-allow-origin':'*','cache-control':'no-store'}});
   }
   return r.fulfill({status:404,headers:{'access-control-allow-origin':'*'}});
  });
  await p.addInitScript(()=>{
   window.__k6c={maps:0,stile:0};let ml;
   Object.defineProperty(window,'maplibregl',{configurable:true,get(){return ml;},set(v){ml=v;if(v?.Map&&!v.__k6c){const O=v.Map;
    v.Map=class extends O{constructor(o){super(o);window.__k6c.maps++;window.__k6cMap=this;}setStyle(...a){window.__k6c.stile++;return super.setStyle(...a);}};v.__k6c=true;}}});
  });
  await p.goto(APP_PRODUCTION);
  await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');await p.click('#gate-go');
  await p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  assert.equal(await p.evaluate(()=>PROFIL.v),3,'production entry creates a format-3 profile');
  await p.evaluate(()=>{VIEW.karte.wetter=false;karteOnlineFreigabeWaehlen(true);
   Object.assign(VIEW.karte,{reiter:'karte',lat:51.2277,lon:6.7735,zoom:17,ansicht3d:false,init:true});dispatch({type:'NAVIGATION',modul:'karte'});});
  // The first format-3 write may still be waiting for the startup write
  // lease; repeat the regular navigation until it is published.
  await p.waitForFunction(()=>{
   if(STATE.ui.modul!=='karte'){if(!window.__k6cNav)window.__k6cNav=Promise.resolve(dispatch({type:'NAVIGATION',modul:'karte'})).finally(()=>{window.__k6cNav=null;});return false;}
   return KARTE_V2_DEV.adapter()?.ready();
  },null,{polling:200});
  rasterBilder=await rasterFixtures(p);
  await p.click('#k-v2-luftbild');
  const ruhig=()=>p.waitForFunction(()=>$('k-v2-status')?.textContent.includes('Bildkacheln geladen')&&$('k-v2-status')?.textContent.includes('Grundabdeckung: Sentinel-2 2016/2017, grobe historische Übersicht (Kacheln geladen)')&&!__k6cMap.isMoving()&&__k6cMap.loaded()&&__k6cMap.areTilesLoaded());
  await ruhig();
  assert.ok(grund.length>0,'production format-3 ground positive control');
  assert.ok(await p.evaluate(()=>{const Q=KARTE_V2_QUELLEN,id=Object.keys(__k6cMap.getStyle().sources).find(id=>id.startsWith(Q.GRUND_ID+'-'));return !!id&&Q.bildKachelAbdeckung(__k6cMap,id).geladen>0;}),'production format-3 real ground texture');
  // K6d: archive on by default for a fresh profile; written off the
  // critical path, so wait for the background writes.
  assert.equal(await p.evaluate(()=>VIEW.karte.bildspeicher),true,'archive on by default');
  await p.waitForFunction(()=>KCACHE.anzahl().then(n=>{window.__k6cArchiv=n;return n>0;})&&window.__k6cArchiv>0,null,{polling:200});
  // Fire-and-poll: the page sequence must not depend on a pending
  // Playwright evaluation while the map element is moved in the DOM.
  const seite=async src=>{
   await p.evaluate(src=>{window.__k6cFertig=false;(0,eval)('('+src+')')().then(()=>{window.__k6cFertig=true;},e=>{window.__k6cFertig='E '+e;});},src.toString());
   await p.waitForFunction(()=>window.__k6cFertig!==false);
   assert.equal(await p.evaluate(()=>window.__k6cFertig),true);
  };
  const vor=await p.evaluate(()=>({...__k6c})),anfragen=bild.length,grundVor=grund.length;
  await seite(async()=>{
   const r=dispatch({type:'NAVIGATION',modul:'dossier'});
   if(typeof r?.then!=='function')throw Error('format-3 dispatch expected');
   await r;
   if(STATE.ui.modul!=='dossier'||!document.getElementById('k-v2-geparkt'))throw Error('map not parked');
   await dispatch({type:'NAVIGATION',modul:'karte'});
  });
  await ruhig();
  assert.deepEqual(await p.evaluate(()=>({...__k6c})),vor,'no new map and no style rebuild after navigation');
  assert.equal(bild.length,anfragen,'no detail provider request after navigation');
  assert.equal(grund.length,grundVor,'no ground provider request after stationary navigation');
  // During ordinary motion (inertia/drag/wheel have no destination).
  await seite(async()=>{
   const m=__k6cMap;m.panBy([m.getCanvas().clientWidth*0.5,0],{duration:1500,essential:true});
   await new Promise(r=>setTimeout(r,300));
   if(!m.isMoving())throw Error('motion fixture');
   await dispatch({type:'NAVIGATION',modul:'dossier'});
   if(!document.getElementById('k-v2-geparkt'))throw Error('moving map not parked');
   await dispatch({type:'NAVIGATION',modul:'karte'});
  });
  await ruhig();
  const nach=await p.evaluate(()=>({...__k6c}));
  assert.deepEqual(nach,vor,'motion: no new map and no style rebuild');
  // A complete remount is served from the archive, not the provider.
  const vorRemount=bild.length,grundVorRemount=grund.length;
  await p.evaluate(()=>{KARTE_V2_DEV.unmount(true,true);renderModule();});
  await p.waitForFunction(()=>__k6c.maps===2&&KARTE_V2_DEV.adapter()?.ready());
  await ruhig();
  assert.equal(bild.length,vorRemount,'detail remount served from the local archive');
  assert.ok(grund.length>grundVorRemount,'non-archived ground requested after complete remount');
  assert.match(await p.evaluate(()=>$('k-v2-status').textContent),/Lokaler Bildspeicher/);
  assert.deepEqual(errors,[]);
  console.log('K6c format-3 navigation: parked and resumed, also during motion');
 }finally{await b.close();}
}

async function main(){
 await wmtsPlanVertrag();
 await formatDreiNavigation();
 await run('K6c Kartenstabilität',async({p,status,providerDrain,bildAnfragen,anfragen,testKey,provider,hamburgFixture})=>{
  // Counts the running completion checks of a source transition (P3, 01.01.2027).
  await p.evaluate(()=>{const s=window.setInterval,c=window.clearInterval,t=window.__k6cTakte=new Set();window.__k6cTakteMax=0;
   window.setInterval=function(f){const id=s.apply(this,arguments);if(/uebergangPruefen/.test(String(f))){t.add(id);window.__k6cTakteMax=Math.max(window.__k6cTakteMax,t.size);}return id;};
   window.clearInterval=function(id){t.delete(id);return c.call(this,id);};});
  await testKey();
  // Tile-cache reuse must not be explained by the (default-on) archive.
  await p.evaluate(()=>{VIEW.karte.bildspeicher=false;});
  await p.evaluate(()=>{
   const Original=maplibregl.Map;window.__k6c=[];
   maplibregl.Map=class extends Original{
    constructor(o){
     super(o);window.__k6c.push(this);this.__k6cTransform=o.transformRequest;this.__k6cStile=0;
     this.__k6cRemoved=false;this.on('remove',()=>{this.__k6cRemoved=true;});
     const setStyle=this.setStyle;this.setStyle=function(...a){this.__k6cStile++;return setStyle.apply(this,a);};
    }
   };
   // Observe all instances, including intentional local-mode teardown
   // and recreation. Never send a camera command to a removed renderer.
   window.__k6cAktuell=()=>{
    const m=window.__k6c.at(-1),el=document.getElementById('k-v2-map');
    return m&&!m.__k6cRemoved&&el?.isConnected&&m.getContainer()===el&&m.getStyle()?m:null;
   };
   window.__k6cRestore=()=>{maplibregl.Map=Original;};
   KARTE_V2_DEV.unmount(true,true);renderModule();
  });
  try{
  await p.waitForFunction(()=>window.__k6c.length===1&&__k6cAktuell()&&KARTE_V2_DEV.adapter()?.ready());
  const liveBereit=()=>p.waitForFunction(()=>!!__k6cAktuell()&&KARTE_V2_DEV.adapter()?.ready());
  const lokalBereit=()=>p.waitForFunction(()=>{
   const m=__k6cAktuell();
   return !!m&&KARTE_V2_DEV.adapter()?.ready()&&$('k-v2-leer')?.getAttribute('aria-pressed')==='true'&&
     m.getStyle().layers.every(l=>l.type!=='raster')&&m.areTilesLoaded();
  });
  const karte=()=>p.evaluate(()=>{
   const m=__k6cAktuell(),privat=KARTE_V2_RENDERER.quellenIds;
   if(!m)throw Error('K6c: no connected live map for snapshot');
   const raster=m.getStyle().layers.filter(l=>l.type==='raster'&&!privat.includes(l.source))
     .map(l=>({id:l.id,source:l.source,sichtbar:l.layout?.visibility!=='none'}));
   return {maps:__k6c.length,stile:m.__k6cStile,raster,status:$('k-v2-status').textContent};
  });
  const ruhig=async phase=>{
   try{
    // A real partial replacement may retain the prior source for the
    // full 25 s product deadline. Allow a small polling margin, not an
    // indefinite wait; the one-primary-source invariant stays strict.
    await p.waitForFunction(()=>{const m=__k6cAktuell();return !!m&&KARTE_V2_DEV.adapter()?.ready()&&!m.isMoving()&&m.areTilesLoaded()&&
      m.getStyle().layers.filter(l=>l.type==='raster'&&!String(l.source).startsWith(KARTE_V2_QUELLEN.GRUND_ID+'-')).filter(l=>l.layout?.visibility!=='none').length===1;},null,{timeout:30000});
   }catch(e){throw Error('K6c settle failed '+phase+' '+JSON.stringify(await karte()),{cause:e});}
   await providerDrain(phase);
   const k=await karte();console.log('K6c settled: '+phase+' (maps='+k.maps+', styles='+k.stile+')');
  };
  const sprung=async(lon,lat,zoom)=>{
   await liveBereit();
   await p.evaluate(([lon,lat,zoom])=>{
    const m=__k6cAktuell();if(!m)throw Error('K6c: map removed before camera command');
    m.jumpTo({center:[lon,lat],zoom});
   },[lon,lat,zoom]);
   await p.waitForFunction(([lon,lat,zoom])=>{
    const m=__k6cAktuell();if(!m)return false;
    const c=m.getCenter();return Math.abs(c.lng-lon)<1e-8&&Math.abs(c.lat-lat)<1e-8&&Math.abs(m.getZoom()-zoom)<1e-8;
   },[lon,lat,zoom]);
  };
  const grund=k=>k.raster.filter(r=>r.source.startsWith(Q.GRUND_ID+'-'));
  const sichtbar=k=>k.raster.filter(r=>r.sichtbar&&!r.source.startsWith(Q.GRUND_ID+'-'));
  const detail=()=>bildAnfragen.filter(a=>new URL(a.url).hostname!=='tiles.maps.eox.at').length;

  await sprung(13.40,52.52,16);
  await p.click('#k-v2-luftbild');await status('Berlin TrueDOP');await status('Bildkacheln geladen');await ruhig("Berlin start");
  const start=await karte();
  assert.equal(sichtbar(start).length,1);
  const berlin=sichtbar(start)[0];
  assert.equal(grund(start).length,1,'one coarse ground source');
  assert.ok(grund(start)[0].sichtbar);
  assert.ok(start.raster.indexOf(grund(start)[0])<start.raster.indexOf(berlin),'ground below detail');
  const basis=grund(start)[0];
  assert.match(start.status,/Grundabdeckung: Sentinel-2/);
  assert.ok((await p.evaluate(id=>KARTE_V2_QUELLEN.bildKachelAbdeckung(__k6cAktuell(),id),basis.source)).geladen>0,'real ground textures');

  // 1. Automatic regional change: no style rebuild; the previous raster
  //    becomes a hidden dormant source after the new one has loaded.
  await sprung(13.80,52.52,16);
  await status('Brandenburg');await status('Bildkacheln geladen');await ruhig("Brandenburg switch");
  const bb=await karte();
  assert.equal(bb.maps,1,'same map');
  assert.equal(bb.stile,start.stile,'no setStyle on an automatic source change');
  assert.equal(sichtbar(bb).length,1);
  const brandenburg=sichtbar(bb)[0];
  assert.deepEqual(grund(bb),[basis],'regional source change retains the same ground source');
  assert.notEqual(brandenburg.source,berlin.source);
  assert.deepEqual(bb.raster.find(r=>r.source===berlin.source),{...berlin,sichtbar:false},'previous source dormant');

  // 2. Returning reactivates the dormant source from MapLibre's tile cache.
  let vor=detail();
  await sprung(13.40,52.52,16);
  await status('Berlin TrueDOP');await status('Bildkacheln geladen');await ruhig("Berlin return");
  const zurueck=await karte();
  assert.equal(zurueck.stile,start.stile,'no setStyle on return');
  assert.equal(sichtbar(zurueck)[0].source,berlin.source,'dormant source reused');
  assert.equal(detail()-vor,0,'no detail provider request for a cached viewport');
  assert.deepEqual(grund(zurueck),[basis],'ground survives return across regional border');
  assert.equal(zurueck.raster.find(r=>r.source===brandenburg.source)?.sichtbar,false);

  // 3. Overview and back: still one map, one style, the detail source is
  //    reused (at most one dormant source is kept).
  await sprung(13.40,52.52,8.5);
  await status('Sentinel-2');await status('Bildkacheln geladen');await ruhig("Sentinel overview");
  const uebersicht=await karte();
  assert.equal(uebersicht.stile,start.stile);
  assert.equal(uebersicht.raster.length,2,'current plus one dormant source');
  assert.equal(grund(uebersicht).length,0,'no duplicate EOX in overview');
  assert.ok(!uebersicht.raster.some(r=>r.source===brandenburg.source),'oldest dormant source released');
  // MapLibre can finish loading without a final "idle" (seen under load):
  // the complete source must still be confirmed, not dropped after 25 s.
  vor=detail();
  await p.evaluate(()=>{const m=__k6cAktuell(),f=m.fire;window.__k6cIdle=0;m.fire=function(e){if((e?.type||e)==='idle'){window.__k6cIdle++;return this;}return f.apply(this,arguments);};window.__k6cFire=()=>{delete m.fire;if(m.fire!==f)m.fire=f;};});
  await sprung(13.40,52.52,16);
  await status('Berlin TrueDOP');await status('Bildkacheln geladen');await ruhig("Berlin detail return");
  assert.ok(!(await p.locator('#k-v2-status').textContent()).includes('Quellenrückfall'));assert.equal(await p.evaluate(()=>window.__k6cTakte.size),0,'confirmed transition stops its check');
  await p.evaluate(()=>window.__k6cFire());
  assert.equal(sichtbar(await karte())[0].source,berlin.source);
  assert.equal(detail()-vor,0,'detail tiles of the dormant source reused');
  assert.equal(grund(await karte()).length,1,'underlay restored beneath detail');

  // K6d: border hysteresis. Wechselstelle Berlin -> Brandenburg at 52.52 N;
  // probe ring radius = 15 % of the shorter viewport side.
  const grenze=await p.evaluate(()=>{const Q=KARTE_V2_QUELLEN;let last=null;for(let lon=13.6;lon<13.9;lon+=0.0002){const k=Q.bildKandidaten([lon,52.52],16)[0];if(last&&k!==last)return lon;last=k;}return null;});
  assert.ok(Number.isFinite(grenze),'border fixture');
  await sprung(grenze-0.02,52.52,16);await ruhig("border baseline");
  const r=await p.evaluate(()=>{const m=__k6cAktuell(),c=m.getCanvas(),rad=0.15*Math.min(c.clientWidth,c.clientHeight);
    return Math.abs(m.unproject([c.clientWidth/2+rad,c.clientHeight/2]).lng-m.getCenter().lng);});
  const quelle=async()=>(await karte()).status.split(' · ')[0];
  await sprung(grenze+r/3,52.52,16);await ruhig("border near east");
  assert.match(await quelle(),/Berlin/,'just across the border: current source kept');
  await sprung(grenze+3*r,52.52,16);await status('Brandenburg');await ruhig("border far east");
  assert.match(await quelle(),/Brandenburg/,'beyond the margin: switch');
  await sprung(grenze-r/3,52.52,16);await ruhig("border near west");
  assert.match(await quelle(),/Brandenburg/,'just back inside Berlin: current source kept');
  await sprung(grenze-3*r,52.52,16);await status('Berlin TrueDOP');await ruhig("border far west");
  assert.match(await quelle(),/Berlin/,'deep inside the preferred region: switch back');
  assert.equal((await karte()).stile,start.stile,'hysteresis without style rebuild');

  // 5. A full render during ordinary user motion ends the motion instead
  //    of discarding the map.
  await p.evaluate(()=>{
   const m=__k6cAktuell();
   m.panBy([m.getCanvas().clientWidth*0.5,0],{duration:1500,essential:true});
  });
  await p.waitForFunction(()=>__k6cAktuell()?.isMoving());
  await p.evaluate(()=>renderModule());
  await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready());
  const gerendert=await karte();
  assert.equal(gerendert.maps,1,'render during motion keeps the map');
  assert.equal(gerendert.stile,start.stile);
  assert.equal(await p.evaluate(()=>__k6cAktuell()?.isMoving()),false);
  await ruhig("render while moving");

  // A partial replacement is settled but does not cover the current
  // viewport. Keep the previous source rather than hiding it on idle.
  // Establish a fresh, settled overview at the same location instead of
  // mixing a long-distance camera jump and a regional replacement.
  // Cross-region navigation is already exercised above. Only the new
  // partial-replacement case is isolated here.
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');await lokalBereit();await providerDrain('before Hamburg fixture');
  await sprung(10.001,53.546,8.5);
  await p.click('#k-v2-luftbild');await status('Sentinel-2');await status('Bildkacheln geladen');await ruhig("Hamburg overview");
  const vorherQuelle=sichtbar(await karte())[0];
  await hamburgFixture();provider.hamburgModus='einzel';provider.hamburgRand=0;
  await sprung(10.001,53.546,10);
  await status('Hamburg DOP 2026');await status('Bildkacheln geladen');await status('Teil-/Ladefehler');
  // Assert the transition during its bounded lifetime, not after a
  // network-drain timeout could itself have expired that transition.
  await p.waitForFunction(()=>__k6cAktuell()?.areTilesLoaded());
  const teil=await karte();
  assert.ok(provider.hamburgRand>=2,'partial replacement had at least two actual requests');
  assert.equal(teil.raster.find(x=>x.source===vorherQuelle.source)?.sichtbar,true,'failed ideal tile must not retire old raster at idle');
  assert.match(teil.status,/Übergang/);
  console.log('K6c partial replacement: settled error, previous raster still visible');
  // The check ends with its transition, not at its own next tick: parking first.
  assert.equal(await p.evaluate(()=>window.__k6cTakte.size),1,'one check while the transition is open');
  assert.equal(await p.evaluate(()=>{document.querySelector('#nav-akten').click();return window.__k6cTakte.size;}),0,'parking stops the check');
  await p.click('#nav-karte');await p.waitForFunction(()=>!!__k6cAktuell());
  provider.hamburgModus='ok';
  await p.click('#k-v2-leer');await status('Ohne Basiskarte');await lokalBereit();await providerDrain('partial replacement teardown');
  console.log('K6c partial replacement teardown: drained and local map ready');
  await sprung(13.40,52.52,16);await p.click('#k-v2-luftbild');await status('Berlin TrueDOP');await status('Bildkacheln geladen');await ruhig("Berlin after partial case");

  // 6. Fail-closed gate: raster URLs never bypass the protocol, even when
  //    the raster style is not current (mode change in flight).
  const berlinURL=Q.bildStil('berlin2024').sources[Q.BILD_ID].tiles[0].replace('{bbox-epsg-3857}','1490000,6890000,1490611.4962,6890611.4962');
  await p.click('#k-v2-shadow');await status('Shadow bereit');await liveBereit();await providerDrain('Shadow gate');
  const tor=await p.evaluate(u=>{
   const t=__k6cAktuell().__k6cTransform;
   return {raster:t(u,'Tile').url,fremd:t(u,'Image').url,wmts:t('https://www.wmts.nrw.de/geobasis/wmts_nw_dop?SERVICE=WMTS','Tile').url,wmtsImage:t('https://www.wmts.nrw.de/geobasis/wmts_nw_dop?SERVICE=WMTS','Image').url,carto:t('https://tiles.basemaps.cartocdn.com/v/fixture/vectortiles/test/1/0/0.mvt','Tile').url};
  },berlinURL);
  assert.ok(tor.raster.startsWith('shadow-raster://'),'raster tile routed through the validated protocol');
  assert.ok(tor.fremd.startsWith('data:'),'raster host outside the tile path is blocked');
  assert.ok(tor.wmts.startsWith('shadow-raster://')&&tor.wmtsImage.startsWith('data:'),'distinct NRW WMTS hostname cannot bypass gate');
  assert.ok(tor.carto.startsWith('https://tiles.basemaps.cartocdn.com/')&&tor.carto.includes('key='),'vector tiles unchanged');

  // 7. Programmatic revocation: no remote request leaves the map and the
  //    provider style is replaced by the local one.
  await p.click('#k-v2-luftbild');await status('Bildkacheln geladen');await ruhig("before revocation");
  const vorWiderruf=[bildAnfragen.length,anfragen.length];
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(false));
  await status('Ohne Basiskarte');await lokalBereit();
  const gesperrt=await p.evaluate(u=>{
   const t=__k6cAktuell().__k6cTransform;
   return [t(u,'Tile').url,t('https://tiles.basemaps.cartocdn.com/v/fixture/vectortiles/test/1/0/0.mvt','Tile').url];
  },berlinURL);
  assert.ok(gesperrt.every(u=>u.startsWith('data:')),'no remote request without online approval');
  await p.evaluate(()=>{const m=__k6cAktuell();if(!m)throw Error('K6c: no live local map');m.panBy([300,0],{duration:0});});
  await providerDrain('after revocation');
  assert.deepEqual([bildAnfragen.length,anfragen.length],vorWiderruf,'no provider request after revocation');
  assert.equal((await karte()).raster.length,0,'provider raster removed');
  assert.deepEqual(await p.evaluate(()=>[window.__k6cTakte.size,window.__k6cTakteMax]),[0,1],'never more than one check, none left');
  }finally{await p.evaluate(()=>window.__k6cRestore()).catch(()=>{});}
 });
}
main().catch(e=>{console.error(e);process.exit(1);});
