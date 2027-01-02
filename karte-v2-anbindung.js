/* K4g-2: MapLibre ist die reguläre Recherchekarte, auch ohne URL-Parameter.
   Explizite Test-URLs =1 (Vergleich), =svg (SVG-Regression), =solo (V2).
   Kein persistenter Renderer-Schalter; technischer SVG-Rückfall bleibt. */
(function(root){
  'use strict';
  const modus=new URLSearchParams(location.search).get('geospatial-v2');
  const dev=modus!=='svg',solo=dev&&modus!=='1';
  let kontext=null, laden=null, sitzung=null, voll=false, rueckfall=false, rueckfallGrund='',rasterProtokoll=false,rasterSeq=0;
  const RASTER_PROTO='shadow-raster://';
  function rasterAktiv(c,url){
    return aktiv(c)&&c.phase==='bild'&&karteOnlineFreigegeben()&&KARTE_V2_QUELLEN.bildKachelURL(c.bildQuelle,url);
  }
  function grundAktiv(c,g,url){
    const Q=KARTE_V2_QUELLEN;
    return !!(g&&aktiv(c)&&c.phase==='bild'&&c.bildWahl==='auto'&&Q.grundBildQuelle(c.bildQuelle)&&
      c.grund===g&&!g.abort.signal.aborted&&karteOnlineFreigegeben()&&
      c.map?.getSource(g.sourceId)&&c.map.getLayer(g.layerId)?.source===g.sourceId&&
      typeof url==='string'&&Q.grundBildURL(url+Q.GRUND_MARKER)===url);
  }
  async function grundLaden(c,g,url,signal){
    const Q=KARTE_V2_QUELLEN,ac=new AbortController(),valid=()=>!ac.signal.aborted&&!signal?.aborted&&grundAktiv(c,g,url);
    const abbruch=()=>new DOMException('Ground raster request cancelled','AbortError');
    if(!valid())throw abbruch();
    // Independent small HTTP-fresh RAM budget; no additional persistent
    // storage. The live renderer can keep its own textures. Reuse HTTP-
    // fresh bytes across authorized style changes within the same map.
    const cache=c.grundCache||(c.grundCache=Q.bildCache({maxBytes:8*1024*1024,maxTiles:32}));
    const cancel=()=>ac.abort();
    signal?.addEventListener('abort',cancel,{once:true});g.abort.signal.addEventListener('abort',cancel,{once:true});
    try{
      if(!valid())throw abbruch();
      const result=await cache.load(url,ac.signal,valid,'grund-jpeg');
      if(!valid())throw abbruch();
      const decoded=await Q.bildDekodieren(result.data,'image/jpeg');
      if(!decoded){cache.vergessen(url);throw Error('Grundbild nicht dekodierbar');}
      if(!valid()){decoded.bild.close();throw abbruch();}
      return {...result,data:decoded.bild};
    }finally{
      signal?.removeEventListener('abort',cancel);g.abort.signal.removeEventListener('abort',cancel);
    }
  }
  function rasterProtokollStart(){
    if(rasterProtokoll||typeof maplibregl.addProtocol!=='function')return;
    maplibregl.addProtocol('shadow-raster',(params,ac)=>{
      const c=kontext;
      let url;
      try{
        const prefix=RASTER_PROTO+c?.rasterId+'/';
        if(params.url.startsWith(prefix)){
          const rest=params.url.slice(prefix.length),g=c?.grund;
          if(rest.startsWith('grund/')){
            const mark='grund/'+g?.token+'/';
            if(!g||!rest.startsWith(mark))throw Error('obsolete ground request');
            const raw=decodeURIComponent(rest.slice(mark.length));
            if(!grundAktiv(c,g,raw))throw Error('ground request not authorized');
            return grundLaden(c,g,raw,ac.signal);
          }
          url=decodeURIComponent(rest);
        }
      }catch(e){}
      if(!rasterAktiv(c,url))return Promise.reject(new DOMException('Raster request cancelled','AbortError'));
      const cache=c.rasterCache||(c.rasterCache=KARTE_V2_QUELLEN.bildCache({fetcher:(...args)=>{
        if(c.bildStat)c.bildStat.fetch++;
        return fetch(...args);
      }}));
      const router=c.wmtsRouter||(c.wmtsRouter=KARTE_V2_QUELLEN.wmtsRouter());
      return rasterLaden(c,url,ac.signal,cache,router);
    });
    rasterProtokoll=true;
  }
  async function rasterLaden(c,url,signal,cache,router){
    const Q=KARTE_V2_QUELLEN,id=c.bildQuelle,source=c.bildSourceId,stat=c.bildStat;
    // A tile already in flight for the previous source of an automatic
    // transition may complete: that source stays visible as the backdrop
    // until the new one has loaded. New requests for it are rejected by
    // the protocol (rasterAktiv admits only the current source).
    const uebergang=()=>aktiv(c)&&c.phase==='bild'&&karteOnlineFreigegeben()&&c.uebergang?.sourceId===source&&
      c.uebergang.quelle===id&&KARTE_V2_QUELLEN.bildKachelURL(id,url);
    const valid=()=>!signal?.aborted&&(c.bildSourceId===source?rasterAktiv(c,url):uebergang());
    const key=VIEW.karte.bildspeicher===true?Q.bildSpeicherKey(id,url):null;
    const epoch=KCACHE.epoch,archiv=()=>valid()&&VIEW.karte.bildspeicher===true&&KCACHE.epoch===epoch;
    const abbruch=()=>new DOMException('Raster request cancelled','AbortError');
    const plus=k=>{if(stat)stat[k]++;};
    if(key){
      let blob=null;
      try{blob=await KCACHE.get(key,Q.bildSpeicherTTL(id));}catch(e){plus('lesefehler');}
      if(!valid())throw abbruch();
      if(blob&&archiv()){
        let decoded=null;
        try{
          if(blob.size<=2*1024*1024)decoded=await Q.bildDekodieren(await blob.arrayBuffer(),Q.bildSpeicherFormat(id));
          if(decoded&&archiv()){
            c.bildArchivTreffer=true;plus('lokal');
            // MapLibre 4.7.1 ImageRequest accepts an ImageBitmap from
            // addProtocol. Transfer the validated image, not its encoded
            // bytes, to avoid a second decode of every archived tile.
            return {data:decoded.bild};
          }
        }catch(e){}
        decoded?.bild.close();
        if(!valid())throw abbruch();
        if(archiv())plus('ungueltig');
      }
      if(archiv())plus('fehlt');
    }else if(VIEW.karte.bildspeicher===true)plus('keinKey');
    if(!valid())throw abbruch();
    const result=await router.load(id,url,signal,valid,cache);
    if(key&&archiv()){
      const decoded=await Q.bildDekodieren(result.data,Q.bildSpeicherFormat(id));
      if(decoded){
        // Archive write off the critical path (default-on archive): the tile
        // is shown immediately; the guarded write follows in the background.
        if(archiv())KCACHE.put(key,decoded.blob,archiv,epoch).then(ok=>{if(archiv())plus(ok?'gespeichert':'schreibfehler');});
        if(!valid()){decoded.bild.close();throw abbruch();}
        // The validated image is already decoded and can be uploaded
        // directly. Preserve HTTP response metadata on the network path.
        return {...result,data:decoded.bild};
      }
      if(archiv())plus('ungueltig');
    }
    if(!valid())throw abbruch();
    return result;
  }
  const v2Aktiv=()=>dev&&!rueckfall;
  /* Vor allen MapLibre-Netzanfragen; kein Referrer im V2-Standard. */
  if(dev){
    const meta=document.createElement('meta');meta.name='referrer';meta.content='no-referrer';document.head.appendChild(meta);
  }
  // Die Lagekarte hat Datei- und Browserquelle bereits aufgelöst (Browser hat Vorrang).
  const namen={voyager:'Voyager',shadow:'Shadow',luftbild:'Luftbild',hybrid:'Hybrid',leer:'Ohne Basiskarte'};
  // Factories are side-effect-free on creation. Cross-module commands are
  // resolved lazily, after both interfaces have been constructed.
  const quelle=KARTE_V2_QUELLENSTEUERUNG.erstellen({namen,aktiv,hinweis,sync,
    knoepfe:c=>ui.knoepfe(c),gebaeudeKnoepfe:c=>ui.gebaeudeKnoepfe(c),lokalFehler:(c,phase,e)=>objektFehler(c,phase,e)});
  const ui=KARTE_V2_OBERFLAECHE.erstellen({dev,namen,aktiv,
    getKontext:()=>kontext,getVoll:()=>voll,setVoll:v=>{voll=v;},
    wechseln:quelle.wechseln,bildManuell:quelle.bildManuell,bildPosition:quelle.bildPosition});
  const {lokalKey,stop,hybridStop,kachelReset,bildPosition,bildAktualisieren,wechseln,parkFrist}=quelle;
  const {knoepfe,gebaeudeKnoepfe,legendeAktualisieren,kameraAnzeige,werkzeugAnzeige,layout,vollWaehlen,ansicht}=ui;
  function aktiv(c){
    return c&&kontext===c&&!c.geparkt&&!c.umgehaengt&&c.el.isConnected&&!document.body.classList.contains('locked')&&STATE.ui.modul==='karte'&&VIEW.karte.reiter!=='protokoll';
  }
  function hinweis(c,text){if(aktiv(c))c.status.textContent=text;}
  function bibliothek(){
    if(laden)return laden;
    const script=src=>new Promise((ok,no)=>{
      const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s);
    });
    if(!document.getElementById('k-v2-css')){
      const css=document.createElement('link');css.id='k-v2-css';css.rel='stylesheet';css.href='vendor/maplibre-gl/maplibre-gl.css';document.head.appendChild(css);
    }
    laden=Promise.resolve().then(()=>typeof maplibregl==='undefined'?script('vendor/maplibre-gl/maplibre-gl.js'):null)
      .then(()=>typeof KARTE_V2_RENDERER==='undefined'?script('karte-v2-renderer.js'):null)
      .then(()=>typeof KARTE_V2_QUELLEN==='undefined'?script('karte-v2-quellen.js'):null)
      .then(()=>typeof KARTE_V2_DIAGNOSE==='undefined'?script('karte-v2-diagnose.js'):null)
      .then(()=>rasterProtokollStart())
      .catch(e=>{laden=null;throw e;});
    return laden;
  }
  function auswahl(modell){
    const K=VIEW.karte, id=K.auswahl, k=karteAuswahlSchluessel();
    if(!id)return null;
    const alle=modell.marker.concat(modell.zonen,modell.kanten);
    const t=alle.filter(x=>x.id===id&&(!k||x.renderKey===k));
    return t.length===1?t[0].renderKey:null;
  }
  function sync(modell){
    const c=kontext;if(!aktiv(c)||!c.a)return;
    const m=modell||karteRenderModell();
    c.a.setData(m,{mess:VIEW.karte.messPts,entwurf:karteEntwurfVorschau(),messung:karteMessungAktuell(m.marker)?.messung||null,meldungen:MELDUNGEN_KARTE.daten()});
    c.a.setSelection(auswahl(m));legendeAktualisieren();werkzeugAnzeige();ui.sucheAktualisieren(m);ui.gruppeAktualisieren(m);MELDUNGEN_KARTE.anzeigen();
  }
  // VIEW.karte owns geographic center and scale; V2 keeps its orientation.
  const normLon=lon=>lon>=-180&&lon<=180?lon:((lon%360+540)%360)-180;
  function zielKamera(lat,lon,zoom){
    if(![lat,lon,zoom].every(Number.isFinite))return null;
    const g=KARTE_V2_KAMERA;
    return {center:[normLon(lon),Math.max(-g.maxLat,Math.min(g.maxLat,lat))],
      zoom:Math.max(g.minZoom,Math.min(g.maxZoom,zoom-g.zoomOffset))};
  }
  function kameraTeilen(c,zeichnen=true){
    if(!aktiv(c)||!c.a||VIEW.karte.ansicht3d)return;
    const p=c.a.camera(),K=VIEW.karte;
    if(!p||!p.center.every(Number.isFinite)||!Number.isFinite(p.zoom))return;
    const lon=normLon(p.center[0]),lat=p.center[1],zoom=p.zoom+KARTE_V2_KAMERA.zoomOffset;
    const anders=K.lon!==lon||K.lat!==lat||K.zoom!==zoom;
    K.lon=lon;K.lat=lat;K.zoom=zoom;
    // Share the last visible frame even if navigation interrupts the gesture.
    // The comparison SVG is redrawn only on moveend, never for every frame.
    if(anders)c.kameraSvgOffen=true;
    if(zeichnen&&c.kameraSvgOffen){
      c.kameraSvgOffen=false;const svg=$('k-svg');if(svg)zeichneKarte(svg);
    }
  }
  // A deliberate module/tab change may complete an explicit destination,
  // but a generic remount must never overwrite a newly assigned VIEW camera.
  function zielBeimVerlassen(){
    const c=kontext,K=VIEW.karte,flug=c?.zielflug;
    if(!aktiv(c)||!c.a||!flug?.behalten||!c.map.isMoving()||K.ansicht3d)return;
    const p=c.a.camera(),z=flug.ziel;
    if(!p||K.lon!==normLon(p.center[0])||K.lat!==p.center[1]||K.zoom!==p.zoom+KARTE_V2_KAMERA.zoomOffset)return;
    if(flug.id){
      const x=kartePanelObjekt(flug.id,flug.key)?.objekt;
      if(!x||!Array.isArray(x.ll)||x.ll[0]!==flug.lat||x.ll[1]!==flug.lon||K.bezug!==flug.id)return;
    }
    c.zielflug=null;
    K.lon=z.center[0];K.lat=z.center[1];K.zoom=z.zoom+KARTE_V2_KAMERA.zoomOffset;K.init=true;
    // Orientation is session-only. No jumpTo, no moveend callback and no
    // additional provider requests on the departing map.
    c.abgangKamera={pitch:z.pitch??p.pitch,bearing:z.bearing??p.bearing};
    return true;
  }
  function kameraSetzen(lat,lon,zoom,animiert=false,fertig,bezugId){
    const c=kontext,z=zielKamera(lat,lon,zoom),K=VIEW.karte;
    if(!v2Aktiv()||!z||K.ansicht3d||!aktiv(c))return false;
    c.zoneFit=null;
    if(K.flug){cancelAnimationFrame(K.flug);K.flug=null;}
    if(!c.map||!c.a){
      K.lon=z.center[0];K.lat=z.center[1];K.zoom=z.zoom+KARTE_V2_KAMERA.zoomOffset;K.init=true;
      if(fertig)fertig();return true;
    }
    const reduziert=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    c.zielflug=null;
    c.map.stop();
    // Explicit overview jumps return to an unrotated flat map.
    if(z.zoom<4)Object.assign(z,{pitch:0,bearing:0});
    const p=c.a.camera(),gleich=Math.abs(p.center[0]-z.center[0])<1e-8&&Math.abs(p.center[1]-z.center[1])<1e-8&&Math.abs(p.zoom-z.zoom)<1e-8&&
      (z.pitch===undefined||p.pitch===z.pitch&&p.bearing===z.bearing);
    if(gleich){kameraTeilen(c);if(fertig)fertig();return true;}
    if(animiert&&!reduziert){
      const objekt=bezugId?kartePanelObjekt(bezugId,K.bezugRenderKey)?.objekt:null;
      const flug={ziel:z,id:bezugId||null,key:objekt?.renderKey||null,lat,lon,fertig};
      // A target without a unique authorized object is not retained on exit.
      c.zielflug=flug;flug.behalten=!bezugId||!!objekt?.renderKey;
      c.map.easeTo({...z,duration:550},{shadowZielflug:flug});
    }else{
      c.map.jumpTo(z);kameraTeilen(c);if(fertig)fertig();
    }
    return true;
  }
  /* Explicit whole-zone framing is a flat, north-up operation. It
     deliberately changes orientation, but leaves ordinary clicks/pan/zoom
     and non-zone destinations unchanged. Resolve authorization again on
     delayed first mount; never fit an obsolete or newly locked zone. */
  function kameraZone(id,fertig){
    const c=kontext,K=VIEW.karte;
    if(!v2Aktiv()||K.ansicht3d||!aktiv(c)||K.auswahl!==id)return false;
    const x=kartePanelObjekt(id,null);
    if(!x||x.art!=='zone'||!x.objekt.profil)return false;
    const w=c.el.clientWidth||320,h=c.el.clientHeight||240,g=KARTE_V2_KAMERA;
    const ziel=karteZoneKamera(x.objekt,w,h,512,g.minZoom,Math.min(g.maxZoom,Math.max(14.5,K.zoom-g.zoomOffset)));
    if(!ziel)return false;
    if(K.flug){cancelAnimationFrame(K.flug);K.flug=null;}
    if(!c.map||!c.a){
      c.zoneFit={id,fertig};
      K.lat=ziel.lat;K.lon=ziel.lon;K.zoom=ziel.zoom+g.zoomOffset;K.init=true;
      return true;
    }
    c.zoneFit=null;c.zielflug=null;c.map.stop();
    c.map.jumpTo({center:[normLon(ziel.lon),ziel.lat],zoom:ziel.zoom,pitch:0,bearing:0});
    kameraTeilen(c);kameraAnzeige(c);
    if(fertig)fertig();
    return true;
  }
  function ansichtUmschalten(){
    const c=kontext;
    if(!aktiv(c)||!c.a||!c.map||VIEW.karte.ansicht3d)return false;
    ui.neigung(c,c.map.getPitch()>=1?0:60);
    return true;
  }
  function mitte(){
    if(!v2Aktiv()||document.body.classList.contains('locked')||STATE.ui.modul!=='karte'||VIEW.karte.reiter==='protokoll')return null;
    const c=kontext;
    if(aktiv(c)&&c.map&&!VIEW.karte.ansicht3d){const p=bildPosition(c);return [p[1],p[0]];}
    const K=VIEW.karte;
    return [K.lat,K.lon].every(Number.isFinite)?[K.lat,K.lon]:null;
  }
  function klick(c,e){
    if(!aktiv(c)||!e||!Array.isArray(e.ll)||!e.ll.every(Number.isFinite))return;
    const m=karteRenderModell(), t=e.treffer;
    if(t?.art==='gruppe'){
      // A bundle is a display construct, never a pin, placement or measurement target.
      const K=VIEW.karte;
      if(K.pick||K.pinSetzen||K.zoneSetzen||K.zugriffSetzen||K.messen||K.formEditor||karteMessungAktiv()){meldung('Sammelmarker: Werkzeug beenden oder näher heranzoomen.');return;}
      if(!c.a?.gruppe(t.gruppenKey))return;
      c.gruppenWahl={key:t.gruppenKey,seite:0};ui.gruppeAktualisieren(m,true);return;
    }
    c.gruppenWahl=null;ui.gruppeAktualisieren(m);
    /* Autoritative Prüfung nochmals am Anwendungsmodell. Nie einen alten oder
       mehrdeutigen Treffer als einen anderen Treffer (oder Leerfläche) behandeln. */
    if(t&&m.marker.concat(m.zonen,m.kanten).filter(x=>x.id===t.id&&x.renderKey===t.renderKey).length!==1)return;
    const lon=e.ll[1], ll=[e.ll[0],lon>=-180&&lon<=180?lon:((lon%360+540)%360)-180];
    if(Math.abs(ll[0])>90)return;
    c.zielflug=null;
    const K=VIEW.karte, werkzeug=K.pick||K.pinSetzen||K.zoneSetzen||K.zugriffSetzen||K.messen||K.formEditor||karteMessungAktiv();
    karteKlickVerarbeiten({ll,markerId:t&&t.art==='marker'?t.id:null,markerKey:t&&t.art==='marker'?t.renderKey:null,
      zoneId:t&&t.art==='zone'?t.id:null,kanteId:t&&t.art==='verbindung'?t.id:null,mehr:!!e.mehr},karteRendererDatenAktualisieren);
    if(!werkzeug&&aktiv(c)){
      if(t&&K.auswahl===t.id)karteBezugSetzen(t.id);
      else if(!t&&!K.auswahl)karteBezugSetzen(null);
      if(!t)MELDUNGEN_KARTE.waehlen(e.meldungen||[]);
    }
    sync();
  }
  function sitzungSichern(c){
    if(c?.a&&c.map){
      // Auch bei fehlerhafter/entfernter Map muss der Abbau weiterlaufen.
      try{
        const aktuell=c.a.camera(),kamera=aktuell&&{...aktuell,...c.abgangKamera};
        if(kamera)sitzung={kamera,modus:c.modus,gebaeude:c.gebaeude,gebaeudeWahl:c.gebaeudeWahl,
          stilCache:c.key&&c.key===lokalKey()?c.stilCache:null,bildWahl:c.bildWahl,bildAusgefallen:c.bildAusgefallen.slice(),
          hybrid:c.hyb?{grund:c.hyb.grund,bildManuellFehler:c.hyb.bildManuellFehler,zeit:c.hyb.zeit,
            stil:c.hyb.geladen&&c.hyb.key===lokalKey()&&KARTE_V2_QUELLEN.styleCachebar(c.hyb.stil,c.hyb.key)?c.hyb.stil:null}:null};
      }catch(e){sitzung=null;}
    }
  }
  function unmount(erhalten=false,layoutErhalten=false){
    ui.videoSchliessen();ui.quellenEbeneAbbau();
    const c=kontext;kontext=null;
    if(!erhalten||!layoutErhalten||document.body.classList.contains('locked'))voll=false;
    if(c?.vollTaste)document.removeEventListener('keydown',c.vollTaste,true);
    if(!erhalten||document.body.classList.contains('locked'))sitzung=null;
    else sitzungSichern(c);
    if(!c)return;
    KCACHE.hhAbbrechen();
    clearTimeout(c.parkTimer);c.parkTimer=null;
    quelle.rasterZuruecksetzen(c);
    ++c.generation;stop(c);hybridStop(c);c.wmtsRouter?.clear();c.wmtsRouter=null;c.rasterCache?.clear();c.rasterCache=null;c.grundCache?.clear();c.grundCache=null;c.key='';c.stilCache=null;c.stilKandidat=null;
    /* Ein Fehler beim Aufräumen darf die bestehende Anwendung nicht blockieren. */
    try{c.formDrag?.dispose();c.formDrag=null;}catch(e){}
    try{if(c.a)c.a.unmount();}catch(e){}
    try{if(c.map)c.map.remove();}catch(e){}
    if(c.geparkt||c.umgehaengt)c.el.remove();
  }
  // Renderer callbacks can run inside style.load or even adapter construction.
  // Defer teardown until the MapLibre stack has returned; never tear down a
  // newer context because an old style or map failed.
  // Fixed diagnostic codes only: third-party exception messages and stacks
  // can contain provider URLs, credentials or application data.
  const startDiagnosen=Object.freeze({
    bibliothek:['V2-LIB','Lokale MapLibre-Bibliothek konnte nicht geladen werden.'],
    map:['V2-MAP','MapLibre-Karte konnte nicht erstellt werden (WebGL oder Kartenkonstruktion).'],
    initialisierung:['V2-INIT','MapLibre-Karte: Anwendungsaufbau fehlgeschlagen.']
  });
  function diagnoseAusgeben(code,e){
    const typ=e instanceof TypeError?'TypeError':e instanceof RangeError?'RangeError':e instanceof Error?'Error':'unbekannt';
    console.error('[Shadow V2] '+code+' ('+typ+')');
  }
  function startFehler(c,phase,e){
    if(!aktiv(c)||rueckfall)return;
    const [code,grund]=startDiagnosen[phase]||startDiagnosen.initialisierung;
    diagnoseAusgeben(code,e);
    zurueckfallen(c,grund+' Diagnose: '+code+'.');
  }
  function objektFehler(c,phase,e){
    if(!aktiv(c)||c.objektFehler)return;
    c.objektFehler=true;
    const [code,grund]=phase==='style'?['V2-STYLE','Lokaler MapLibre-Stil konnte nicht wiederhergestellt werden.']:
      phase==='source'?['V2-SOURCE','Lokale MapLibre-Objektquelle fehlgeschlagen.']:
      phase==='update'?['V2-UPDATE','Lokale MapLibre-Objektlayer konnten nicht aktualisiert werden.']:
      ['V2-LAYER','MapLibre-Objektlayer konnten nicht aufgebaut werden.'];
    hinweis(c,grund);
    queueMicrotask(()=>{
      if(aktiv(c)){
        diagnoseAusgeben(code,e);
        zurueckfallen(c,grund+' Diagnose: '+code+'.');
      }
    });
  }
  // Match the flat geographic scale at the actual SVG CSS-pixel size.
  // Keep the historical shared zoom convention elsewhere; the SVG fallback
  // has its own supported zoom interval and cannot preserve perspective.
  function rueckfallZoom(v2Zoom,svgFaktor){
    if(!Number.isFinite(v2Zoom)||!Number.isFinite(svgFaktor)||svgFaktor<=0)return null;
    return Math.max(1.6,Math.min(19,v2Zoom+1-Math.log2(svgFaktor)));
  }
  function zurueckfallen(c,grund='MapLibre konnte nicht gestartet werden.'){

    if(!aktiv(c)||rueckfall)return;
    // Keep the existing authorized application model, camera and placement
    // state. Do not activate a different online provider as a side effect.
    // No fabricated scale for failures before a working camera exists.
    let vorher=null;
    try{vorher=c.a?.camera()||null;}catch(e){}
    rueckfall=true;rueckfallGrund=grund;
    // The existing document-lifetime rueckfall flag is the effective offline
    // restriction. Do not modify the user's persisted layer preference.
    VIEW.karte.ansicht3d=false;
    wetterWiderrufen();
    unmount();
    // The full render now assigns the shared panels and export control back
    // to SVG. The session flag prevents automatic retry loops.
    renderModule();
    const svg=$('k-svg'),matrix=svg?.getScreenCTM();
    if(vorher&&matrix){
      const zoom=rueckfallZoom(vorher.zoom,Math.hypot(matrix.a,matrix.b));
      if(zoom!==null){VIEW.karte.zoom=zoom;zeichneKarte(svg);}
    }
  }
  function parkCacheVerwerfen(){
    if(sitzung){sitzung.stilCache=null;if(sitzung.hybrid)sitzung.hybrid.stil=null;}
  }
  function parkUngueltig(c){
    c.parkFehler=true;
    // Do not remove MapLibre inside a request or event callback.
    queueMicrotask(()=>{if(kontext===c&&c.geparkt){parkCacheVerwerfen();unmount(true,false);}});
  }
  function anfrage(c,url,typ){
    // No new remote request may be initiated through the parked map's
    // transform hook. Expiry or a hidden-map error invalidates reuse.
    if(c.geparkt){
      let remote=true;
      try{remote=!['file:','data:','blob:'].includes(new URL(url,location.href).protocol);}catch(e){}
      if(remote){parkUngueltig(c);return {url:'data:application/octet-stream;base64,'};}
    }
    // Fail-closed gate. Without online approval no remote request leaves
    // the map at all. A request to a registered raster provider is always
    // routed through the protocol, which admits only the current, active
    // raster source and rejects everything else without network access
    // (old styles during a mode change, hidden or departing sources).
    const sperre={url:'data:application/octet-stream;base64,'};
    let remote=false;
    try{remote=['http:','https:'].includes(new URL(url,location.href).protocol);}catch(e){return sperre;}
    if(remote&&!karteOnlineFreigegeben())return sperre;
    if(KARTE_V2_QUELLEN.bildEndpunkt(url)){
      const raw=KARTE_V2_QUELLEN.grundBildURL(url);
      if(raw){
        const g=c.grund;
        return rasterProtokoll&&typ==='Tile'&&grundAktiv(c,g,raw)?
          {url:RASTER_PROTO+c.rasterId+'/grund/'+g.token+'/'+encodeURIComponent(raw)}:sperre;
      }
      if(rasterProtokoll&&typ==='Tile')return {url:RASTER_PROTO+c.rasterId+'/'+encodeURIComponent(url)};
      return sperre; // no direct-provider fallback when protocol is unavailable
    }
    return KARTE_V2_QUELLEN.cartoRequest(url,c.key);
  }
  // Ordinary user motion (drag, wheel, inertia) has no destination
  // contract: end it at the current position instead of discarding the
  // whole map. Explicit destination flights keep their Z7 contract.
  // The shared VIEW camera follows every frame ('move'). A camera assigned
  // explicitly before this call (object jump, navigation target) differs
  // from it and must win over the position at which the motion is ended:
  // restore it after the synchronous moveend of stop().
  function bewegungBeenden(c){
    if(!c.map.isMoving())return true;
    if(c.zielflug)return false;
    const K=VIEW.karte,ziel={lat:K.lat,lon:K.lon,zoom:K.zoom,init:K.init};
    try{c.map.stop();}catch(e){return false;}
    Object.assign(K,ziel);
    return aktiv(c)&&!c.map.isMoving();
  }
  // Visible raster layers whose tiles are still loading. Hiding them makes
  // MapLibre itself abort the in-flight tiles (state "unloaded", no error)
  // and keep the loaded ones in its tile cache, so that a departure during
  // a slow provider load can still be parked instead of torn down.
  function rasterLaedt(c){
    const Q=KARTE_V2_QUELLEN;
    return c.map.getStyle().layers.filter(l=>l.type==='raster'&&(String(l.source).startsWith(Q.BILD_ID+'-')||l.source===c.grund?.sourceId)&&
      l.layout?.visibility!=='none'&&!c.map.isSourceLoaded(l.source)).map(l=>l.id);
  }
  // Only provider sources involve the network. Private GeoJSON layers are
  // rebuilt from the authorized model on return (installNow + sync), so a
  // local worker update triggered by the final moveend does not block.
  function anbieterGeladen(c){
    const privat=new Set(KARTE_V2_RENDERER.quellenIds);
    return Object.keys(c.map.getStyle().sources).every(id=>privat.has(id)||c.map.isSourceLoaded(id));
  }
  function parkbereit(c){
    // Process pending layout and source updates now, while the map is still
    // active: a container resize not yet observed (e.g. leaving fullscreen
    // in the same turn) would otherwise request tiles on the parked map and
    // invalidate the park. map.loaded() covered this implicitly before.
    try{
      const cv=c.map.getCanvas(),box=c.map.getContainer();
      if(cv.clientWidth!==box.clientWidth||cv.clientHeight!==box.clientHeight)c.map.resize();
      c.map.redraw();
    }catch(e){return false;}
    if(!aktiv(c)||c.map.isMoving())return false;
    if(anbieterGeladen(c))return true;
    if(c.phase!=='bild')return false;
    const ids=rasterLaedt(c);
    if(!ids.length)return false;
    try{
      for(const id of ids)c.map.setLayoutProperty(id,'visibility','none');
      // Synchronous frame: recompute source usage and abort hidden tiles
      // now, while the map is still active and before it is parked.
      c.map.redraw();
      if(anbieterGeladen(c)){c.parkVersteckt=ids;return true;}
    }catch(e){}
    try{for(const id of ids)if(c.map.getLayer(id))c.map.setLayoutProperty(id,'visibility','visible');}catch(e){}
    return false;
  }
  function modulVerlassen(){
    ui.videoSchliessen();ui.quellenEbeneAbbau();
    const zielUebernommen=zielBeimVerlassen()===true;
    const c=kontext;
    if(!aktiv(c)||!c.a?.ready()||c.objektFehler||karteAuftragsansicht()||VIEW.karte.ansicht3d)return;
    // A destination consumed by zielBeimVerlassen is already the new VIEW
    // camera; stopping would publish the intermediate position instead.
    if(zielUebernommen&&c.map.isMoving())return;
    if(!bewegungBeenden(c))return;
    const frist=parkFrist(c);
    if(frist===null)return;
    quelle.uebergangBeenden(c);
    if(!parkbereit(c))return;
    c.wmtsRouter?.stop(); // abort any pending capabilities probe before parking
    sitzungSichern(c);
    try{
      c.parkKamera=c.a.camera();c.parkStatus=c.status.textContent;
      c.parkFrist=frist;c.parkKey=c.key;
      const privat=new Set(KARTE_V2_RENDERER.quellenIds);
      const basis=Object.keys(c.map.getStyle().sources).filter(id=>!privat.has(id));
      const w=c.el.offsetWidth,h=c.el.offsetHeight;
      c.geparkt=true;voll=false;c.gruppenWahl=null;
      c.formDrag?.dispose();c.formDrag=null;
      c.a.unmount();c.a=null;
      // Preserve exactly the provider sources, never private application data.
      const rest=Object.keys(c.map.getStyle().sources);
      if(rest.some(id=>privat.has(id))||rest.length!==basis.length||basis.some(id=>!rest.includes(id)))throw Error('parked source mismatch');
      c.el.id='k-v2-geparkt';c.el.hidden=true;c.el.inert=true;c.el.setAttribute('aria-hidden','true');
      if(c.modus==='leer')c.el.style.display='none';
      else{
        // Stable CSS dimensions keep native resize tracking from shrinking
        // the cached tile extent to a hidden zero-sized canvas. Opacity as
        // well: MapLibre's stylesheet sets its expanded attribution to
        // visibility:visible, which would show through the hidden parent.
        c.el.style.cssText='position:fixed;left:0;top:0;width:'+w+'px;height:'+h+'px;box-sizing:border-box;border:1px solid transparent;display:block;visibility:hidden;opacity:0;pointer-events:none;';
      }
      document.body.appendChild(c.el);c.status=null;
      if(Number.isFinite(frist))c.parkTimer=setTimeout(()=>{if(kontext===c&&c.geparkt){parkCacheVerwerfen();unmount(true,false);}},Math.max(0,frist-Date.now()));
    }catch(e){unmount(true,false);}
  }
  // A synchronous module redraw is not a departure: preserve the live map
  // and its adapter, but hide the container until the new authorized model
  // has been installed. Never retain it across lock, mission or reset.
  function vorRender(karteOffen){
    ui.videoSchliessen();ui.quellenEbeneAbbau();
    const c=kontext, sicher=!document.body.classList.contains('locked')&&!karteAuftragsansicht()&&!VIEW.karte.ansicht3d;
    if(c?.geparkt&&sicher)return;
    // Departure guards remain strict; active reparenting has different
    // requirements and retains the current provider state.
    // A visible stationary map is not a parked map. In particular a
    // partial tile failure or an in-progress provider load must not turn
    // unrelated object edits into full basemap reloads.
    const quelleSicher=c&&(c.modus==='leer'||(karteOnlineFreigegeben()&&(!c.key||c.key===lokalKey())&&(!c.hyb?.key||c.hyb.key===lokalKey())));
    // In-flight camera animations have their own cancellation/target
    // contract (Z7). Retain only stationary contexts on a full render.
    if(karteOffen&&sicher&&aktiv(c)&&c.a?.ready()&&!c.objektFehler&&quelleSicher&&bewegungBeenden(c)){
      try{
        const w=c.el.offsetWidth,h=c.el.offsetHeight;
        if(!w||!h)throw Error('map dimensions');
        c.renderStatus=c.status.textContent;
        c.renderSuche=$('k-v2-suche')?.value||'';
        c.renderSuchtyp=$('k-v2-suchtyp')?.value||'alle';
        c.renderLegende=!!$('k-v2-legende')?.open;
        c.umgehaengt=true;
        c.el.id='k-v2-umgehaengt';c.el.inert=true;c.el.setAttribute('aria-hidden','true');
        c.el.style.cssText='position:fixed;left:0;top:0;width:'+w+'px;height:'+h+'px;box-sizing:border-box;border:1px solid transparent;visibility:hidden;opacity:0;pointer-events:none;';
        document.body.appendChild(c.el);
        return;
      }catch(e){}
    }
    unmount(true,karteOffen);
  }
  function renderAbbruch(){
    if(kontext?.umgehaengt)unmount(true,true);
  }
  function parkVerwerfen(alles=false){
    if(alles||kontext?.geparkt)unmount();
  }
  function umhaengenWieder(c,el,status){
    const K=VIEW.karte,z=zielKamera(K.lat,K.lon,K.zoom);
    if(!z||K.ansicht3d||karteAuftragsansicht()||c.objektFehler){unmount(true,true);return false;}
    try{
      // Keep visibility hidden until sync has replaced any revoked data.
      c.el.style.cssText=el.style.cssText+';visibility:hidden;';
      c.el.id='k-v2-map';el.replaceWith(c.el);c.status=status;c.status.textContent=c.renderStatus;
      c.umgehaengt=false;
      bildOptionen();
      if($('k-v2-suche'))$('k-v2-suche').value=c.renderSuche;
      if($('k-v2-suchtyp'))$('k-v2-suchtyp').value=c.renderSuchtyp;
      if($('k-v2-legende'))$('k-v2-legende').open=c.renderLegende;
      sync();
      const p=c.a.camera();
      if(Math.abs(normLon(p.center[0])-z.center[0])>1e-8||Math.abs(p.center[1]-z.center[1])>1e-8||Math.abs(p.zoom-z.zoom)>1e-8)
        kameraSetzen(K.lat,K.lon,K.zoom);
      knoepfe(c);gebaeudeKnoepfe(c);$('k-v2-voll').disabled=false;
      layout(c);kameraTeilen(c);karteAuswahlAnzeige();karteStatusAkt();kameraAnzeige(c);
      c.el.inert=false;c.el.removeAttribute('aria-hidden');c.el.style.visibility='';
      return true;
    }catch(e){
      // A failure after replacement must use the existing safe fallback.
      if(c.umgehaengt){unmount(true,true);return false;}
      queueMicrotask(()=>startFehler(c,'initialisierung',e));return true;
    }
  }
  // A programmatic or future revocation path must not leave an installed
  // provider style behind. Deferred so that a caller which switches the
  // basemap itself (UI "Ohne Basiskarte") is not followed by a second
  // rebuild; the request gate above already blocks in the meantime.
  function onlineWiderrufen(){
    ui.videoSchliessen();
    KCACHE.hhAbbrechen();
    const c=kontext;
    c?.wmtsRouter?.clear();c?.rasterCache?.clear();c?.grund?.abort.abort();c?.grundCache?.clear();
    queueMicrotask(()=>{if(aktiv(c)&&c.a&&c.modus!=='leer'&&!karteOnlineFreigegeben())wechseln(c,c.modus);});
  }
  function parkEinstellungenPruefen(){
    const c=kontext;
    if(c?.geparkt&&c.modus!=='leer'&&
       (!karteOnlineFreigegeben()||(c.parkKey&&c.parkKey!==lokalKey()))){
      parkCacheVerwerfen();unmount(true,false);
    }
  }
  function bildOptionen(){
    const sel=$('k-v2-bildwahl');
    if(sel)for(const q of KARTE_V2_QUELLEN.bildListe())sel.appendChild(h('option',{value:q.id},q.name));
  }
  function neuerAdapter(c,installNow=false){
    c.formDrag?.dispose();
    c.formDrag=karteEntwurfDragFabrik(c.el,{
      aktiv:()=>aktiv(c)&&!!c.a?.ready(),
      akzeptiert:ev=>ev.target===c.map.getCanvas(),
      project:ll=>{const q=c.a.project(ll),r=c.map.getCanvas().getBoundingClientRect();return q?[r.left+q.x,r.top+q.y]:null;},
      unproject:xy=>{const r=c.map.getCanvas().getBoundingClientRect();return c.a.unproject([xy[0]-r.left,xy[1]-r.top]);}
    });
    // style.load installs the object sources asynchronously, after the
    // initial sync. Re-evaluate the tools on both readiness edges, without
    // rebuilding sources or publishing state. The microtask also covers
    // synchronous installNow during construction; detached adapters cannot
    // update a replacement or a parked/locked map.
    const adapter=KARTE_V2_RENDERER.adapter(c.map,{installNow,onClick:e=>klick(c,e),
      onError:(_text,phase,e)=>objektFehler(c,phase,e),onMeldungen:gut=>MELDUNGEN_KARTE.darstellung(gut),
      onReadinessChange:()=>queueMicrotask(()=>{if(aktiv(c)&&c.a===adapter)werkzeugAnzeige();})});
    return adapter;
  }
  function parkWieder(c,el,status){
    const K=VIEW.karte,z=zielKamera(K.lat,K.lon,K.zoom),p=c.parkKamera;
    // Explicit navigation may reuse provider resources, but its new VIEW
    // camera wins. Working-state imports separately invalidate the park.
    if(c.modus!=='leer'&&(c.parkKey&&c.parkKey!==lokalKey()||c.parkFrist<=Date.now()||parkFrist(c)===null)){parkCacheVerwerfen();return false;}
    if(c.parkFehler){parkCacheVerwerfen();return false;}
    if(!z||!p||K.ansicht3d||karteAuftragsansicht())return false;
    const ziel={...p,...z,...(z.zoom<4?{pitch:0,bearing:0}:{})};
    try{
      clearTimeout(c.parkTimer);c.parkTimer=null;
      c.el.style.cssText=el.style.cssText;c.el.id='k-v2-map';c.el.hidden=false;c.el.inert=false;c.el.removeAttribute('aria-hidden');
      el.replaceWith(c.el);c.geparkt=false;c.status=status;c.status.textContent=c.parkStatus;
      c.parkKamera=null;c.parkStatus=null;c.parkKey=null;c.parkFrist=null;
      // Layers hidden for the departure resume from MapLibre's tile cache;
      // only tiles that were still missing are requested again.
      const versteckt=c.parkVersteckt||[];c.parkVersteckt=null;
      for(const id of versteckt)if(c.map.getLayer(id))c.map.setLayoutProperty(id,'visibility','visible');
      bildOptionen();layout(c);c.map.resize();
      const aktuell=c.map.getCenter().toArray();
      if(aktuell.some((v,i)=>Math.abs(v-ziel.center[i])>1e-9)||Math.abs(c.map.getZoom()-ziel.zoom)>1e-9||c.map.getPitch()!==ziel.pitch||c.map.getBearing()!==ziel.bearing)c.map.jumpTo(ziel);
      c.a=neuerAdapter(c,true);
      knoepfe(c);gebaeudeKnoepfe(c);sync();kameraTeilen(c);karteAuswahlAnzeige();karteStatusAkt();kameraAnzeige(c);
      $('k-v2-voll').disabled=false;layout(c);bildAktualisieren(c);
    }catch(e){
      if(c.geparkt){unmount(true,true);return false;}
      queueMicrotask(()=>startFehler(c,'initialisierung',e));
    }
    return true;
  }
  function mount(){
    if(!v2Aktiv())return;
    const el=$('k-v2-map'),status=$('k-v2-status');
    if(!el||!status||document.body.classList.contains('locked')){renderAbbruch();return;}
    if(kontext?.umgehaengt&&umhaengenWieder(kontext,el,status))return;
    if(kontext?.geparkt&&parkWieder(kontext,el,status))return;
    if(kontext)unmount(true,true);
    const alt=sitzung;
    const c={el,status,rasterId:++rasterSeq,map:null,a:null,modus:'leer',phase:'lokal',gebaeude:alt?.gebaeude||false,gebaeudeWahl:alt?.gebaeudeWahl??null,bildWahl:alt?.bildWahl||'auto',bildAusgefallen:alt?.bildAusgefallen?.slice()||[],bildQuelle:null,bildSourceId:null,hyb:null,key:'',stilCache:null,stilKandidat:null,generation:0,abort:null,timer:null,fehlerTimer:null};
    kontext=c;
    try{
      kachelReset(c);layout(c);
      c.vollTaste=e=>{
      if(!aktiv(c)||!c.a||e.key!=='Escape'||e.defaultPrevented||$('dlg')?.open||$('regie')?.open)return;
      if(['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)&&e.target.type!=='checkbox'&&e.target.type!=='radio')return;
      if(!voll&&!$('k-v2-panel')?.contains(e.target))return;
      const K=VIEW.karte;
      if(K.formEditor){e.preventDefault();e.stopPropagation();karteEntwurfAbbrechen();return;}
      if(K.messErweitert){e.preventDefault();e.stopPropagation();karteMessungVerwerfen();karteMessungAktualisieren();return;}
      if(K.pick||K.pinSetzen||K.zoneSetzen||K.zugriffSetzen||K.messen||K.formEditor||karteMessungAktiv()){
        e.preventDefault();e.stopPropagation();
        K.pick=null;K.pinSetzen=false;K.zoneSetzen=false;K.zugriffSetzen=false;K.messen=false;K.messPts=[];
        if(!karteWerkzeugAktualisieren())renderModule();
        return;
      }
      if(voll){e.preventDefault();e.stopPropagation();vollWaehlen(false);}
    };
      document.addEventListener('keydown',c.vollTaste,true);
    }catch(e){
      // Do not reenter renderModule while its post-render hook is running.
      queueMicrotask(()=>startFehler(c,'initialisierung',e));return;
    }
    let startPhase='bibliothek';
    Promise.resolve().then(()=>aktiv(c)?bibliothek():null).then(()=>{
      if(!aktiv(c))return;
      startPhase='initialisierung';
      const K=VIEW.karte;bildOptionen();
      const stil=KARTE_V2_QUELLEN.leererStil();
      startPhase='map';
      c.map=new maplibregl.Map({container:el,style:stil,
        ...zielKamera(K.lat,K.lon,K.zoom),pitch:alt?.kamera?.pitch||0,bearing:alt?.kamera?.bearing||0,
        minZoom:KARTE_V2_KAMERA.minZoom,maxZoom:KARTE_V2_KAMERA.maxZoom,attributionControl:true,renderWorldCopies:false,
        // Decoded tiles of up to eight zoom levels per source (default five),
        // bounded per source; GPU memory only, no HTTP or archive storage.
        maxTileCacheZoomLevels:8,maxTileCacheSize:400,
        transformRequest:(url,typ)=>anfrage(c,url,typ)});
      startPhase='initialisierung';
      c.map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),'top-right');
      c.map.addControl(new maplibregl.ScaleControl({maxWidth:100,unit:'metric'}),'bottom-left');
      let letzteMitte=mitte();
      c.map.on('resize',()=>{if(aktiv(c))kartePopupPos();});
      for(const typ of ['error','webglcontextlost','style.load'])c.map.on(typ,()=>{if(c.geparkt)parkUngueltig(c);});
      c.map.on('dragstart',()=>{if(aktiv(c)){c.zielflug=null;VIEW.karte.bezug=null;VIEW.karte.bezugRenderKey=null;}});
      c.map.on('movestart',e=>{if(aktiv(c)){if(e.originalEvent)c.zielflug=null;c.gruppenWahl=null;ui.gruppeAktualisieren();}});
      c.map.on('move',()=>kameraTeilen(c,false));
      c.map.on('moveend',e=>{
        if(!aktiv(c)||!c.a)return;
        gebaeudeKnoepfe(c);bildAktualisieren(c);kameraAnzeige(c);
        kameraTeilen(c);
        const jetzt=mitte();
        if(jetzt&&(!letzteMitte||jetzt.some((v,i)=>Math.abs(v-letzteMitte[i])>1e-9))){
          letzteMitte=jetzt;karteStatusAkt();
        }
        const flug=e.shadowZielflug;
        if(flug&&c.zielflug===flug){c.zielflug=null;if(flug.fertig)flug.fertig();}
      });
      c.a=neuerAdapter(c);
      if(c.zoneFit){const f=c.zoneFit;c.zoneFit=null;karteBezugSetzen(f.id);kameraZone(f.id,f.fertig);}
      quelle.ereignisse(c);
      knoepfe(c);gebaeudeKnoepfe(c);
      sync();kameraTeilen(c);karteAuswahlAnzeige();karteStatusAkt();kameraAnzeige(c);
      $('k-v2-voll').disabled=false;layout(c);
      if(alt&&alt.modus!=='leer')wechseln(c,alt.modus,alt.modus==='hybrid'?alt.hybrid:alt.stilCache,true);
      else if(!alt)wechseln(c,'shadow');
    }).catch(e=>startFehler(c,startPhase,e));
  }
  /* Interne Renderer-Schnittstelle; Rückgabe der Adapterreferenz zur Prüfung
     tatsächlicher Treffer und des Lebenszyklus, kein zusätzlicher Datenbestand. */
  root.KARTE_V2_DEV=Object.freeze({ansicht:()=>v2Aktiv()?ansicht():null,mount,unmount,vorRender,renderAbbruch,modulVerlassen,parkVerwerfen,parkEinstellungenPruefen,onlineWiderrufen,sync,mitte,kameraSetzen,kameraZone,zielBeimVerlassen,ansichtUmschalten,
    get aktiviert(){return v2Aktiv();},get solo(){return solo&&v2Aktiv();},get rueckfall(){return rueckfall;},get rueckfallGrund(){return rueckfallGrund;},adapter:()=>aktiv(kontext)?kontext.a:null});
})(window);
