/* K4a: provider state machine, cache, requests and health. Factory has no
   network or DOM side effects; the controller owns the active context. */
(function(root){
  'use strict';
  function erstellen({namen,aktiv,hinweis,sync,knoepfe,gebaeudeKnoepfe,lokalFehler}){
  const lokalKey=()=>typeof VIEW.karte.cartoKey==='string'?VIEW.karte.cartoKey.trim():'';
  const STIL_RAM_MS=10*60*1000; // bounded reuse in session RAM
  function stop(c){
    if(c.abort)c.abort.abort();c.abort=null;
    clearTimeout(c.timer);c.timer=null;
    clearTimeout(c.fehlerTimer);c.fehlerTimer=null;
  }
  function hybridStop(c){
    const h=c.hyb;if(!h)return;c.hyb=null;
    h.abort?.abort();clearTimeout(h.abrufTimer);clearTimeout(h.tileTimer);
  }
  function kachelReset(c){
    c.bildArchivTreffer=false;c.bildStat={lokal:0,fehlt:0,fetch:0,gespeichert:0,ungueltig:0,keinKey:0,lesefehler:0,schreibfehler:0};c.quellen=new Set();c.kachelFehler=new Map();c.kachelGeladen=false;c.kachelErfolg=false;c.kachelWarnung=false;c.ressourcenWarnung=false;c.objektWarnung=false;
  }
  function kachelFehlerEintragen(c,e){
    // MapLibre 4.7.1 SourceCache liefert tile und sourceId im Fehlerereignis.
    // Nur Anbieter-Tiles; eigene GeoJSON-Quellen sind kein Basiskartenausfall.
    if(!e?.tile||!c.quellen.has(e.sourceId))return false;
    const jetzt=Date.now();
    for(const [id,t] of c.kachelFehler)if(jetzt-t>10000)c.kachelFehler.delete(id);
    const id=e.tile.tileID?.key;
    if(id!==undefined)c.kachelFehler.set(e.sourceId+':'+id,jetzt);
    c.kachelWarnung=true;
    if(c.phase==='bild'&&e.sourceId===c.bildSourceId){
      // Forget only the failed tile's bytes (exact MapLibre tile URL); fall
      // back to discarding the whole RAM cache if it cannot be derived.
      let url=null;
      try{const tpl=c.map.getSource(e.sourceId)?.tiles?.[0];url=tpl&&e.tile.tileID?.canonical?.url?.([tpl],1);}catch(err){}
      if(typeof url==='string'&&c.rasterCache){
        if(c.wmtsRouter?.vergessen)c.wmtsRouter.vergessen(url,c.rasterCache);else c.rasterCache.vergessen(url);
      }else c.rasterCache?.drop();
    }
    hinweis(c,namen[c.modus]+' · einzelne Kacheln nicht verfügbar.');
    return true;
  }
  /* K6c: automatic change of the regional raster source without a style
     rebuild. The previous raster stays visible underneath as a backdrop
     until the new source has confirmed current texture coverage (or a
     bounded deadline), then becomes a hidden,
     dormant source: MapLibre keeps its decoded tiles in its own tile cache,
     so returning to it (border back and forth, overview and back) needs
     no network. At most one dormant source, at most STIL_RAM_MS old; only
     sources that were confirmed and warning-free. No HTTP or archive
     storage is involved, and hidden sources request nothing. */
  const RUHEND_MAX=1,UEBERGANG_MS=25000;
  function rasterLayerId(c){return c.bildLayerId||KARTE_V2_QUELLEN.BILD_LAYER;}
  function uhrenStoppen(e){clearTimeout(e.timer);e.timer=null;clearInterval(e.takt);e.takt=null;}
  function rasterEntfernen(c,e){
    uhrenStoppen(e);
    try{if(c.map.getLayer(e.layerId))c.map.removeLayer(e.layerId);}catch(err){}
    try{if(c.map.getSource(e.sourceId))c.map.removeSource(e.sourceId);}catch(err){}
  }
  function ruhendBereinigen(c,jetzt=Date.now()){
    const rest=[];
    for(const r of c.ruhend||[]){
      if(r.zeit+STIL_RAM_MS>jetzt&&c.map.getSource(r.sourceId)&&c.map.getLayer(r.layerId))rest.push(r);
      else rasterEntfernen(c,r);
    }
    c.ruhend=rest;
  }
  function uebergangBeenden(c){
    const u=c.uebergang;if(!u)return;
    c.uebergang=null;uhrenStoppen(u);
    try{if(c.map.getLayer(u.layerId))c.map.setLayoutProperty(u.layerId,'visibility','none');else u.gesund=false;}
    catch(e){u.gesund=false;}
    // HH 2026 is now an application-library exception, not an HTTP
    // cache exception. Keep its extra dormant renderer policy unchanged.
    if(!u.gesund||u.quelle==='hamburg2026'||KARTE_V2_QUELLEN.bildSpeicherTTL(u.quelle)<=0){rasterEntfernen(c,u);return;}
    u.zeit=Date.now();
    c.ruhend=[u,...(c.ruhend||[]).filter(r=>r!==u)];
    u.timer=setTimeout(()=>{if(c.ruhend?.includes(u)){c.ruhend=c.ruhend.filter(r=>r!==u);rasterEntfernen(c,u);}},STIL_RAM_MS);
    while(c.ruhend.length>RUHEND_MAX)rasterEntfernen(c,c.ruhend.pop());
  }
  // K6e: same bounded underlay for every registered regional detail
  // source in automatic mode; no duplicate underlay for the overview.
  function grundGewuenscht(c){
    return c.phase==='bild'&&c.bildWahl==='auto'&&KARTE_V2_QUELLEN.grundBildQuelle(c.bildQuelle)&&
      !c.bildAusgefallen.includes('sentinel2016');
  }
  function grundNeu(c){
    const Q=KARTE_V2_QUELLEN,sourceId=Q.GRUND_ID+'-'+c.generation,layerId=sourceId+'-raster';
    const spec=Q.grundBildStil(sourceId,layerId);
    return {sourceId,layerId,token:c.generation,spec,geladen:false,warnung:false,abort:new AbortController()};
  }
  function grundEntfernen(c){
    const g=c.grund;c.grund=null;if(!g)return;
    g.abort.abort();
    try{if(c.map.getLayer(g.layerId))c.map.removeLayer(g.layerId);}catch(e){}
    try{if(c.map.getSource(g.sourceId))c.map.removeSource(g.sourceId);}catch(e){}
  }
  function grundAbgleichen(c){
    if(!grundGewuenscht(c)){grundEntfernen(c);c.grundFehler=false;return;}
    if(c.grund)return;
    const g=grundNeu(c),first=c.map.getStyle().layers.find(l=>l.type==='raster')?.id;
    if(!first)throw Error('ground layer order');
    c.grund=g;c.grundFehler=false;
    try{
      c.map.addSource(g.sourceId,g.spec.source);
      c.map.addLayer(g.spec.layer,first);
      if(c.map.getLayer(g.layerId)?.source!==g.sourceId)throw Error('ground source unavailable');
    }catch(e){grundEntfernen(c);c.grundFehler=true;}
  }
  // A full style replacement removes every provider source.
  function rasterZuruecksetzen(c){
    if(c.uebergang)uhrenStoppen(c.uebergang);
    for(const r of c.ruhend||[])uhrenStoppen(r);
    c.uebergang=null;c.ruhend=[];c.bildLayerId=null;
    c.grund?.abort.abort();c.grund=null;c.grundFehler=false;
  }
  function tauschMoeglich(c,id){
    const h=c.hyb;
    return !!(id&&c.bildQuelle&&id!==c.bildQuelle&&c.phase==='bild'&&c.a?.ready()&&!c.objektFehler&&c.bildSourceId&&
      c.map.getSource(c.bildSourceId)&&c.map.getLayer(rasterLayerId(c))?.source===c.bildSourceId&&(!h||!h.laden));
  }
  function rasterTausch(c,id){
    const Q=KARTE_V2_QUELLEN,map=c.map;
    const alt={quelle:c.bildQuelle,sourceId:c.bildSourceId,layerId:rasterLayerId(c),timer:null,
      gesund:!!(c.kachelGeladen&&!c.kachelWarnung&&!c.ressourcenWarnung&&!c.kachelFehler.size)};
    uebergangBeenden(c);ruhendBereinigen(c);
    const reihe=map.getStyle().layers.map(l=>l.id),darueber=reihe[reihe.indexOf(alt.layerId)+1];
    if(!darueber)throw Error('raster order');
    const r=c.ruhend.find(x=>x.quelle===id)||null;
    ++c.generation;stop(c);c.wmtsRouter?.stop();kachelReset(c);
    let neu;
    if(r){
      c.ruhend=c.ruhend.filter(x=>x!==r);clearTimeout(r.timer);r.timer=null;
      map.moveLayer(r.layerId,darueber);map.setLayoutProperty(r.layerId,'visibility','visible');
      neu=r;
    }else{
      const sourceId=Q.BILD_ID+'-'+c.generation,layerId=Q.BILD_LAYER+'-'+c.generation,s=Q.bildStil(id,sourceId);
      map.addSource(sourceId,s.sources[sourceId]);
      map.addLayer({...s.layers.find(l=>l.source===sourceId),id:layerId},darueber);
      if(!map.getSource(sourceId)||map.getLayer(layerId)?.source!==sourceId)throw Error('raster source unavailable');
      neu={quelle:id,sourceId,layerId};
    }
    c.bildQuelle=id;c.bildSourceId=neu.sourceId;c.bildLayerId=neu.layerId;c.quellen=new Set([neu.sourceId]);
    // A previously healthy source is not proof of this viewport's coverage.
    // The idle check below also confirms genuine restored renderer tiles.
    alt.timer=setTimeout(()=>{
      if(c.uebergang!==alt)return;
      if(aktiv(c)&&!c.kachelGeladen){bildAusfall(c,'Luftbild-Zeitlimit erreicht');return;}
      if(aktiv(c)&&!Q.bildKachelAbdeckung(c.map,c.bildSourceId).voll)c.kachelWarnung=true;
      uebergangBeenden(c);if(aktiv(c))bildStatus(c);
    },UEBERGANG_MS);
    // MapLibre sends "idle" only at the end of a rendered frame. If the last
    // texture arrives without a further frame, a complete map stays silent and
    // the deadline above would discard a fully loaded source. Check directly.
    alt.takt=setInterval(()=>{
      if(c.uebergang!==alt){clearInterval(alt.takt);return;}
      if(aktiv(c)&&!c.map.isMoving()&&c.map.areTilesLoaded())uebergangPruefen(c);
    },500);
    c.uebergang=alt;
    grundAbgleichen(c);
    sync();bildStatus(c);
  }
  // Confirmation by real textures of the current viewport, never by requests.
  function uebergangPruefen(c){
    if(!aktiv(c)||!c.uebergang||!c.bildSourceId)return;
    const abdeckung=KARTE_V2_QUELLEN.bildKachelAbdeckung(c.map,c.bildSourceId);
    if(abdeckung.geladen>0&&!c.kachelGeladen){c.kachelGeladen=true;bildStatus(c);}
    if(abdeckung.voll&&!c.ressourcenWarnung){uebergangBeenden(c);bildStatus(c);}
  }
  function onlineHinweis(c){
    hinweis(c,namen[c.modus]+' bereit · '+(c.objektWarnung?'Fehler in lokalen Objektlayern.':'lokale Objektlayer aktiv.')+
      (c.kachelWarnung?' Einzelne Kacheln nicht verfügbar.':'')+
      (c.ressourcenWarnung?' Kartenressource nicht verfügbar.':''));
  }
  function lokalBereit(c){
    if(!aktiv(c)||c.phase!=='lokal-laden'||!c.a.ready()||c.objektFehler)return;
    stop(c);c.phase='lokal';hinweis(c,c.lokalGrund+' · Lokale Objektlayer bleiben verfügbar.');
  }
  function rueckfall(c,grund){
    if(!aktiv(c)||!c.a||c.objektFehler)return;
    const g=++c.generation;stop(c);hybridStop(c);c.wmtsRouter?.clear();c.rasterCache?.clear();c.grundCache?.clear();c.modus='leer';c.phase='lokal-laden';c.lokalGrund=grund;c.bildQuelle=null;c.bildSourceId=null;c.key='';c.stilCache=null;c.stilKandidat=null;kachelReset(c);
    knoepfe(c);gebaeudeKnoepfe(c);hinweis(c,'Lokaler Kartenstil wird wiederhergestellt.');
    rasterZuruecksetzen(c);
    try{c.a.setStyle(KARTE_V2_QUELLEN.leererStil());}
    catch(e){lokalFehler(c,'style',e);return;}
    try{sync();}catch(e){lokalFehler(c,'update',e);return;}
    // style.load installs the adapter first. A local style that never
    // becomes ready must not leave the interface permanently unusable.
    if(c.phase==='lokal-laden'&&!c.objektFehler){
      c.timer=setTimeout(()=>{if(aktiv(c)&&c.generation===g&&c.phase==='lokal-laden')lokalFehler(c,'style');},25000);
      lokalBereit(c);
    }
  }
  /* K2d-2b: Modus unabhängig von der Quelle. Automatik wählt nur aus
     der freigegebenen Liste anhand Mittelpunkt/Zoom; keine Abdeckungsgarantie.
     Keine automatische Freischaltung weiterer Dienste oder Kostenquellen. */
  function bildPosition(c){return c.map.getCenter().wrap().toArray();}
  // Probe ring for the border hysteresis: 15 % of the shorter viewport side.
  function grenzRing(c){
    try{
      const el=c.map.getCanvas(),w=el.clientWidth,h=el.clientHeight;
      if(!w||!h)return [];
      const r=0.15*Math.min(w,h),ring=[];
      for(let i=0;i<8;i++){const a=i*Math.PI/4;ring.push(c.map.unproject([w/2+r*Math.cos(a),h/2+r*Math.sin(a)]).wrap().toArray());}
      return ring;
    }catch(e){return [];}
  }
  function bildKandidaten(c){
    const Q=KARTE_V2_QUELLEN, center=bildPosition(c), zoom=c.map.getZoom();
    if(c.bildWahl!=='auto')return !c.hyb?.bildManuellFehler&&Q.bildBereich(c.bildWahl,center,zoom)==='kandidat'?[c.bildWahl]:[];
    return Q.bildKandidatenStabil(center,zoom,c.bildAusgefallen,c.bildQuelle,grenzRing(c));
  }
  function bildStatus(c){
    if(!aktiv(c)||c.phase!=='bild')return;
    const Q=KARTE_V2_QUELLEN;
    if(!c.bildQuelle){
      const ids=c.bildWahl==='auto'?Q.bildListe().map(q=>q.id):[c.bildWahl];
      const bereiche=ids.map(id=>Q.bildBereich(id,bildPosition(c),c.map.getZoom()));
      const grund=bereiche.includes('kandidat')?'Keine geeignete Bildquelle verfügbar.':
        bereiche.includes('uebersicht')?'Weiter hineinzoomen.':'Mittelpunkt außerhalb des Anfragebereichs.';
      hinweis(c,namen[c.modus]+' · '+grund+' Lokale Objektlayer bleiben verfügbar.'+hybridZusatz(c));
      return;
    }
    const info=Q.bildInfo(c.bildQuelle);
    const bereich=Q.bildBereich(c.bildQuelle,bildPosition(c),c.map.getZoom());
    const over=c.map.getZoom()>info.maxzoom-Math.log2(512/info.tileSize);
    if(bereich!=='kandidat'||c.kachelGeladen){
      clearTimeout(c.timer);c.timer=null;
    }else if(c.timer===null){
      const g=c.generation;
      c.timer=setTimeout(()=>{
        if(aktiv(c)&&c.generation===g&&c.phase==='bild'&&!c.kachelGeladen)bildAusfall(c,'Luftbild-Zeitlimit erreicht');
      },25000);
    }
    const stand=bereich==='ausserhalb'?'Mittelpunkt außerhalb des Anfragebereichs.':
      bereich==='uebersicht'?'Weiter hineinzoomen.':
      c.kachelGeladen?'Bildkacheln geladen (seit Auswahl); tatsächliche Abdeckung visuell prüfen.':'Noch keine Bildkachel bestätigt.';
    const aufloesung=info.gsdHinweis||(info.gsd>=1?info.gsd+' m':Math.round(info.gsd*100)+' cm');
    hinweis(c,(c.modus==='hybrid'?'Hybrid · ':'')+info.name+' · '+info.aufnahme+' · nominal '+aufloesung+' · '+(c.wmtsRouter?.status()?c.wmtsRouter.status()+' · ':'')+(c.bildArchivTreffer?'Lokaler Bildspeicher · ':'')+stand+
      (VIEW.karte.bildspeicher===true&&c.bildStat?' Bildspeicher: '+c.bildStat.lokal+' lokal, '+c.bildStat.fehlt+' fehlt, '+c.bildStat.fetch+' Bildabrufe, '+c.bildStat.gespeichert+' gespeichert, '+(c.bildStat.ungueltig+c.bildStat.keinKey+c.bildStat.lesefehler+c.bildStat.schreibfehler)+' Speicherabweichungen.':'')+
      (info.art==='Satellitenübersicht'?' Historische Übersicht, keine Gebäudedetailauflösung.':'')+
      (c.grund?' Grundabdeckung: Sentinel-2 2016/2017, grobe historische Übersicht ('+(c.grund.warnung?'Teil-/Ladefehler':c.grund.geladen?'Kacheln geladen':'wird geladen')+').':c.grundFehler?' Grundabdeckung nicht verfügbar.':'')+
      (c.uebergang?' Übergang · bisherige Quelle: '+Q.bildInfo(c.uebergang.quelle).name+'.':'')+
       (c.bildAusgefallen.length?' Automatischer Quellenrückfall.':'')+
      (c.kachelWarnung||c.ressourcenWarnung?' Teil-/Ladefehler.':'')+
      (c.objektWarnung?' Fehler in lokalen Objektlayern.':'')+
      (over?' Overzoom, keine zusätzliche Bildinformation.':'')+hybridZusatz(c));
  }
  function bildAusfall(c,grund){
    if(!aktiv(c)||c.phase!=='bild')return;
    if(c.bildWahl==='auto'&&c.bildQuelle){
      if(!c.bildAusgefallen.includes(c.bildQuelle))c.bildAusgefallen.push(c.bildQuelle);
      bildAktualisieren(c);
    }else if(c.modus==='hybrid'&&c.bildQuelle){
      c.hyb.bildManuellFehler=true;bildAktualisieren(c,true);
    }else rueckfall(c,grund);
  }
  // A verified, still-installed raster can remain visible while only
  // its hybrid overlay is installed/removed. Never touch private layers.
  // For a pending/unavailable style retain the normal full rebuild path.
  function bildOverlayAnwenden(c,stil){
    const map=c.map,alt=map.getStyle();
    const ids=new Set(Object.keys(alt.sources).filter(id=>id.startsWith('shadow-v2-hybrid-')));
    const neu=Object.keys(stil.sources).filter(id=>id.startsWith('shadow-v2-hybrid-'));
    const layer=stil.layers.filter(l=>neu.includes(l.source));
    const privat=new Set(KARTE_V2_RENDERER.quellenIds);
    const davor=alt.layers.find(l=>privat.has(l.source))?.id;
    if(!davor||layer.some(l=>alt.layers.some(a=>a.id===l.id&&!ids.has(a.source))))throw Error('Hybrid layer conflict');
    for(const l of alt.layers.slice().reverse())if(ids.has(l.source))map.removeLayer(l.id);
    for(const id of ids)map.removeSource(id);
    if((alt.glyphs||null)!==(stil.glyphs||null))map.setGlyphs(stil.glyphs||null);
    for(const id of neu){
      map.addSource(id,stil.sources[id]);if(!map.getSource(id))throw Error('Hybrid source unavailable');
    }
    for(const l of layer){map.addLayer(l,davor);if(!map.getLayer(l.id))throw Error('Hybrid layer unavailable');}
    if(!map.getSource(c.bildSourceId)||map.getLayer(rasterLayerId(c))?.source!==c.bildSourceId)throw Error('Raster source unavailable');
  }
  function bildAktualisieren(c,erzwingen=false,behalten=false){
    if(!aktiv(c)||c.phase!=='bild')return;
    const Q=KARTE_V2_QUELLEN, id=bildKandidaten(c)[0]||null;
    if(!erzwingen&&id===c.bildQuelle){bildStatus(c);return;}
    if(!erzwingen&&!behalten&&tauschMoeglich(c,id)){
      try{rasterTausch(c,id);return;}catch(e){/* conservative full rebuild below */}
    }
    const rasterBleibt=!!(behalten&&id&&id===c.bildQuelle&&c.bildSourceId&&c.a.ready()&&!c.objektFehler&&
      !c.kachelWarnung&&!c.ressourcenWarnung&&!c.objektWarnung&&c.quellen.has(c.bildSourceId)&&
      c.map.getSource(c.bildSourceId)&&c.map.getLayer(rasterLayerId(c))?.source===c.bildSourceId);
    ++c.generation;stop(c);if(!rasterBleibt){c.wmtsRouter?.stop();kachelReset(c);}
    c.key=c.hyb?.stil&&c.hyb.key===lokalKey()?c.hyb.key:'';c.stilCache=null;c.stilKandidat=null;
    c.bildQuelle=id;if(!rasterBleibt)c.bildSourceId=id?Q.BILD_ID+'-'+c.generation:null;
    if(id)c.quellen=new Set([c.bildSourceId]);
    let stil;
    const h=c.hyb;
    if(h){
      clearTimeout(h.tileTimer);h.tileTimer=null;h.vektorId=null;h.geladen=false;h.erfolg=false;h.fehler=new Map();h.warnung=false;
      if(h.stil&&!c.key){h.stil=null;h.grund='CARTO-Schlüssel geändert';}
      if(h.stil){
        try{
          h.vektorId='shadow-v2-hybrid-'+c.generation;
          stil=Q.hybridStil(id,h.stil,c.bildSourceId||Q.BILD_ID,h.vektorId);
          const g=c.generation;
          h.tileTimer=setTimeout(()=>{if(aktiv(c)&&c.hyb===h&&c.generation===g&&!h.geladen)hybridAusfall(c,'CARTO-Kachelzeitlimit');},25000);
        }catch(e){h.stil=null;h.vektorId=null;h.grund='CARTO-Hybridstil nicht verfügbar';c.key='';}
      }
    }
    stil=stil||(id?Q.bildStil(id,c.bildSourceId):Q.leererStil());
    if(rasterBleibt){
      try{bildOverlayAnwenden(c,stil);grundAbgleichen(c);sync();bildStatus(c);return;}
      catch(e){bildAktualisieren(c,true,false);return;}
    }
    rasterZuruecksetzen(c);
    try{c.a.setStyle(stil);sync();bildStatus(c);}
    catch(e){if(h?.stil)hybridAusfall(c,'CARTO-Hybridstil nicht verfügbar');else if(id)bildAusfall(c,'Luftbild nicht verfügbar');else rueckfall(c,'Kartenstil nicht verfügbar');}
  }
  function bildWechseln(c,wieder=false){
    const rasterBleibt=c.modus==='hybrid'&&c.phase==='bild';
    hybridStop(c);c.modus='luftbild';c.phase='bild';
    if(!wieder)c.bildAusgefallen=[];
    knoepfe(c);gebaeudeKnoepfe(c);bildAktualisieren(c,true,rasterBleibt);
  }
  function bildManuell(c,wahl){
    if(!aktiv(c)||c.phase!=='bild'||(wahl!=='auto'&&!KARTE_V2_QUELLEN.bildInfo(wahl)))return;
    c.bildWahl=wahl;c.bildAusgefallen=[];if(c.hyb)c.hyb.bildManuellFehler=false;bildAktualisieren(c,true);
  }
  function hybridZusatz(c){
    const h=c.hyb;if(!h)return '';
    return h.laden?' CARTO-Stil wird geladen.':h.grund?' '+h.grund+'; ohne Vektoroverlay.':
      h.geladen?' Vektorkacheln geladen'+(h.warnung?' (Teil-/Ladefehler).':'.'):
      ' Vektorkacheln noch nicht bestätigt'+(h.warnung?' (Teil-/Ladefehler).':'.');
  }
  function hybridAusfall(c,grund){
    const h=c.hyb;if(!aktiv(c)||!h)return;
    h.abort?.abort();clearTimeout(h.abrufTimer);clearTimeout(h.tileTimer);
    h.abort=null;h.laden=false;h.stil=null;h.grund=grund;c.key='';
    bildAktualisieren(c,true,true);
  }
  async function hybridWechseln(c,wieder=false,alt=null){
    const rasterBleibt=c.modus==='luftbild'&&c.phase==='bild';
    // Shadow and Hybrid use the same validated raw Dark Matter style.
    // Reuse it only from a successfully loaded, healthy current Shadow
    // mode, not from explicit same-mode retries or failed states.
    if(!wieder&&c.modus==='shadow'&&c.phase==='online'&&parkFrist(c)!==null&&c.stilCache?.modus==='shadow')
      alt=c.stilCache;
    hybridStop(c);c.modus='hybrid';c.phase='bild';
    if(!wieder)c.bildAusgefallen=[];
    const key=lokalKey(),h={key,laden:!!key,grund:key?'':'Kein lokaler CARTO-Schlüssel',stil:null,zeit:0,abort:null,abrufTimer:null,tileTimer:null,bildManuellFehler:!!(wieder&&alt?.bildManuellFehler)};
    if(wieder&&alt?.grund){h.grund=alt.grund;h.laden=false;}
    else if(key&&alt?.stil&&Date.now()-alt.zeit<STIL_RAM_MS&&KARTE_V2_QUELLEN.styleCachebar(alt.stil,key)){
      h.stil=alt.stil;h.zeit=alt.zeit;h.laden=false;
    }
    c.hyb=h;knoepfe(c);gebaeudeKnoepfe(c);bildAktualisieren(c,true,rasterBleibt);
    if(!aktiv(c)||c.hyb!==h||!h.laden)return;
    const Q=KARTE_V2_QUELLEN,ac=new AbortController();h.abort=ac;
    h.abrufTimer=setTimeout(()=>{if(aktiv(c)&&c.hyb===h)hybridAusfall(c,'CARTO-Stilzeitlimit');},25000);
    try{
      const antwort=await fetch(Q.cartoRequest(Q.stil('dunkel'),key).url,{signal:ac.signal,referrerPolicy:'no-referrer',redirect:'error',credentials:'omit'});
      if(!antwort.ok)throw Error('Stilabruf');
      const s=await antwort.json();
      if(!aktiv(c)||c.hyb!==h||h.abort!==ac)return;
      // Kein Wiederverwenden eines Styles, der zu einem anderen Key geladen wurde.
      if(key!==lokalKey()){hybridAusfall(c,'CARTO-Schlüssel geändert');return;}
      h.stil=s;h.zeit=Date.now();h.laden=false;bildAktualisieren(c,true,true);
    }catch(e){if(aktiv(c)&&c.hyb===h&&h.abort===ac)hybridAusfall(c,'CARTO-Stil nicht verfügbar');}
    finally{clearTimeout(h.abrufTimer);if(h.abort===ac)h.abort=null;}
  }
  function hybridFehler(c,e){
    const h=c.hyb;if(!h)return false;
    if(e?.sourceId?.startsWith('shadow-v2-hybrid-')){
      if(e.sourceId!==h.vektorId)return true;
      h.warnung=true;
      const id=e.tile?.tileID?.key;
      const jetzt=Date.now();for(const [k,t] of h.fehler)if(jetzt-t>10000)h.fehler.delete(k);
      if(id!==undefined)h.fehler.set(id,jetzt);
      bildStatus(c);return true;
    }
    return false;
  }
  function hybridIdle(c,nurFehler=false){
    const h=c.hyb;if(!h?.stil||!h.vektorId)return false;
    for(const [id,t] of h.fehler)if(Date.now()-t>10000)h.fehler.delete(id);
    if((!h.geladen&&h.fehler.size)||(!h.erfolg&&h.fehler.size>=3)){
      hybridAusfall(c,'CARTO-Vektorkacheln nicht verfügbar');return true;
    }
    if(nurFehler)return false;
    if(h.erfolg){if(!h.fehler.size)h.warnung=false;h.fehler.clear();}
    h.erfolg=false;return false;
  }
  async function wechseln(c,n,cache=null,wieder=false){
    if(!aktiv(c)||!c.a||!Object.hasOwn(namen,n))return;
    if(n==='leer'){rueckfall(c,'Ohne Basiskarte');return;}
    if(!karteOnlineFreigegeben()){rueckfall(c,'Ohne Basiskarte · '+karteOnlineHinweis());return;}
    if(n==='luftbild'){bildWechseln(c,wieder);return;}
    if(n==='hybrid'){hybridWechseln(c,wieder,cache);return;}
    hybridStop(c);c.wmtsRouter?.stop();
    const key=lokalKey();
    if(!key){rueckfall(c,'Kein lokaler CARTO-Schlüssel');return;}
    const Q=KARTE_V2_QUELLEN, g=++c.generation;stop(c);kachelReset(c);
    // Default per vector style until the user deliberately overrides it.
    c.gebaeude=c.gebaeudeWahl??(n==='shadow');
    c.modus=n;c.phase='abruf';c.bildQuelle=null;c.bildSourceId=null;c.key=key;c.stilCache=null;c.stilKandidat=null;knopfhilfe();
    function knopfhilfe(){knoepfe(c);gebaeudeKnoepfe(c);hinweis(c,namen[n]+' wird geladen.');}
    const ac=new AbortController();c.abort=ac;
    c.timer=setTimeout(()=>{if(aktiv(c)&&c.generation===g)rueckfall(c,'CARTO-Zeitlimit erreicht');},25000);
    try{
      let s,zeit;
      const cacheTreffer=cache&&cache.modus===n&&Date.now()-cache.zeit<STIL_RAM_MS&&Q.styleCachebar(cache.stil,key);
      if(cacheTreffer){s=cache.stil;zeit=cache.zeit;}
      else{
        const antwort=await fetch(Q.cartoRequest(Q.stil(n==='shadow'?'dunkel':n),key).url,{signal:ac.signal,referrerPolicy:'no-referrer',redirect:'error',credentials:'omit'});
        if(!antwort.ok)throw Error('Stilabruf');
        s=await antwort.json();zeit=Date.now();
      }
      if(!aktiv(c)||c.generation!==g)return;
      if(!Q.vektorStil(s))throw Error('Vektorstil');
      const basis=Q.gebaeudeStil(s,n==='shadow',c.gebaeude);
      const stil=n==='shadow'?Q.shadowStil(basis):basis;
      if(Q.styleCachebar(s,key)){
        c.stilKandidat={modus:n,zeit,stil:s};
        if(cacheTreffer)c.stilCache=c.stilKandidat; // bereits in dieser Sitzung online bewährt
      }
      c.quellen=new Set(Object.entries(stil.sources).filter(([,q])=>q.type==='vector').map(([id])=>id));
      c.phase='kacheln';rasterZuruecksetzen(c);c.a.setStyle(stil);sync();
    }catch(e){if(aktiv(c)&&c.generation===g)rueckfall(c,'CARTO-Stil nicht verfügbar');}
  }
  // Fehler können nach dem letzten idle eintreffen. Erst nach Rückkehr
  // aus MapLibre's Ereigniskette prüfen; ein Repaint deckt noch laufende Tiles ab.
  // Nur Fehlerübergänge: Erfolgsfenster werden ausschließlich bei idle beendet.
  function fehlerAuswertungPlanen(c){
    if(!aktiv(c)||c.fehlerTimer!==null)return;
    const g=c.generation;
    c.fehlerTimer=setTimeout(()=>{
      c.fehlerTimer=null;
      if(!aktiv(c)||c.generation!==g)return;
      kachelAuswerten(c,true);
      if(aktiv(c)&&c.generation===g)c.map.triggerRepaint();
    },0);
  }
  function kachelAuswerten(c,nurFehler=false){
    if(!aktiv(c)||!c.a.ready())return;
    if(c.phase==='bild'){
      if(!c.map.areTilesLoaded())return;
      if(hybridIdle(c,nurFehler))return;
      if(!c.bildQuelle){bildStatus(c);return;}
      if(!c.kachelGeladen&&(c.kachelWarnung||c.ressourcenWarnung)&&
         KARTE_V2_QUELLEN.bildBereich(c.bildQuelle,bildPosition(c),c.map.getZoom())==='kandidat'){
        bildAusfall(c,'Luftbild nicht verfügbar');return;
      }
      // Wie beim Vektorstil einzelne Ausfälle tolerieren; nach erfolgreichem
      // Start erst bei einer Häufung ohne neuen Erfolg im Anfragebereich zurückfallen.
      const jetzt=Date.now();
      for(const [id,t] of c.kachelFehler)if(jetzt-t>10000)c.kachelFehler.delete(id);
      if(c.kachelGeladen&&!c.kachelErfolg&&c.kachelFehler.size>=3&&
         KARTE_V2_QUELLEN.bildBereich(c.bildQuelle,bildPosition(c),c.map.getZoom())==='kandidat'){
        bildAusfall(c,'Luftbild nicht verfügbar');return;
      }
      if(nurFehler)return;
      if(c.kachelErfolg){
        if(!c.kachelFehler.size)c.kachelWarnung=false;
        c.kachelFehler.clear();
      }
      c.kachelErfolg=false;bildStatus(c);return;
    }
    if(c.phase==='kacheln'||c.phase==='online'){
      if(!c.map.areTilesLoaded())return;
      const jetzt=Date.now();
      for(const [id,t] of c.kachelFehler)if(jetzt-t>10000)c.kachelFehler.delete(id);
      if(c.phase==='kacheln'){
        // Einzelne fehlende Tiles sind tolerierbar; ohne irgendeine geladene
        // Anbieter-Kachel darf der Stil nicht als online gemeldet werden.
        if(!c.kachelGeladen){
          if(c.kachelWarnung)rueckfall(c,'CARTO-Ressource nicht verfügbar');
          return; // ansonsten greift das bestehende Zeitlimit
        }
        if(nurFehler)return;
        stop(c);c.phase='online';c.stilCache=c.stilKandidat;c.stilKandidat=null;gebaeudeKnoepfe(c);
      }else if(!c.kachelErfolg&&c.kachelFehler.size>=3){
        rueckfall(c,'CARTO-Ressource nicht verfügbar');return;
      }
      if(nurFehler)return;
      if(c.kachelErfolg){
        if(!c.kachelFehler.size)c.kachelWarnung=false;
        c.kachelFehler.clear();
      }
      c.kachelErfolg=false;onlineHinweis(c);
    }else if(!nurFehler&&c.phase==='lokal'&&!c.status.textContent.includes('bleiben verfügbar'))hinweis(c,'Lokale Objektlayer bereit · keine Basiskarte · Kamera vorläufig unabhängig.');
  }
  // Only fully confirmed, warning-free provider states can be retained.
  // The existing ten-minute style cache lifetime also bounds live reuse.
  function parkFrist(c,jetzt=Date.now()){
    if(c.modus==='leer'&&c.phase==='lokal')return Infinity;
    if(!karteOnlineFreigegeben()||c.uebergang||(c.grund&&(!c.grund.geladen||c.grund.warnung))||c.abort||c.timer!==null||c.fehlerTimer!==null||
       c.kachelWarnung||c.ressourcenWarnung||c.objektWarnung||c.kachelFehler.size)return null;
    if(c.phase==='online'&&['shadow','voyager'].includes(c.modus)){
      const cache=c.stilCache;
      return c.kachelGeladen&&c.key===lokalKey()&&cache?.modus===c.modus&&
        KARTE_V2_QUELLEN.styleCachebar(cache.stil,c.key)&&cache.zeit+STIL_RAM_MS>jetzt?cache.zeit+STIL_RAM_MS:null;
    }
    if(c.phase==='bild'&&c.bildQuelle&&c.kachelGeladen){
      if(c.modus==='luftbild')return jetzt+STIL_RAM_MS;
      const h=c.hyb;
      if(c.modus==='hybrid'&&h?.stil&&h.geladen&&!h.laden&&!h.abort&&!h.warnung&&!h.grund&&
         !h.fehler.size&&h.tileTimer===null&&h.key===lokalKey()&&c.key===h.key&&
         KARTE_V2_QUELLEN.styleCachebar(h.stil,h.key)&&h.zeit+STIL_RAM_MS>jetzt)return h.zeit+STIL_RAM_MS;
    }
    return null;
  }
  function ereignisse(c){
      c.map.on('sourcedata',e=>{
        if(!aktiv(c)||!['kacheln','online','bild'].includes(c.phase))return;
        if((c.quellen.has(e.sourceId)||(c.hyb?.vektorId&&e.sourceId===c.hyb.vektorId))&&
           (c.kachelWarnung||c.ressourcenWarnung||c.hyb?.fehler?.size))fehlerAuswertungPlanen(c);
        if(e.tile?.state!=='loaded')return;
        if(e.sourceId===c.grund?.sourceId&&c.grund){c.grund.geladen=true;bildStatus(c);return;}
        if(c.hyb?.vektorId&&e.sourceId===c.hyb.vektorId){c.hyb.geladen=true;c.hyb.erfolg=true;clearTimeout(c.hyb.tileTimer);c.hyb.tileTimer=null;bildStatus(c);return;}
        if(!c.quellen.has(e.sourceId))return;
        c.kachelGeladen=true;c.kachelErfolg=true;
        if(c.phase==='bild')bildStatus(c);
      });
      c.map.on('error',e=>{
        if(!aktiv(c)||!['kacheln','online','bild'].includes(c.phase))return;
        if(e?.sourceId?.startsWith(KARTE_V2_QUELLEN.GRUND_ID+'-')){
          if(c.grund&&e.sourceId===c.grund.sourceId){c.grund.warnung=true;bildStatus(c);}
          return; // underlay failure must not discard the primary source
        }
        if(hybridFehler(c,e)){if(e.sourceId===c.hyb?.vektorId)fehlerAuswertungPlanen(c);return;}
        if(e?.sourceId?.startsWith('shadow-v2-hybrid-'))return;
        if(kachelFehlerEintragen(c,e)){if(c.phase==='bild')bildStatus(c);fehlerAuswertungPlanen(c);return;}
        if(e?.sourceId?.startsWith(KARTE_V2_QUELLEN.BILD_ID+'-')){
          if(c.phase==='bild'&&e.sourceId===c.bildSourceId){c.rasterCache?.drop();c.ressourcenWarnung=true;bildStatus(c);fehlerAuswertungPlanen(c);}return;
        }
        if(e?.sourceId?.startsWith('shadow-v2-')){
          c.objektWarnung=true;hinweis(c,'Eigene Kartenlayer konnten nicht aufgebaut werden.');return;
        }
        if(c.phase==='bild'){
          if(!e?.sourceId){if(c.hyb?.stil)c.hyb.warnung=true;else if(c.bildQuelle)c.ressourcenWarnung=true;bildStatus(c);}
          return;
        }
        if(c.phase==='kacheln')rueckfall(c,'CARTO-Ressource nicht verfügbar');
        else {c.ressourcenWarnung=true;hinweis(c,namen[c.modus]+' · Kartenressource nicht verfügbar.');}
      });
      c.map.on('style.load',()=>{
        lokalBereit(c);
        if(aktiv(c)&&c.phase==='bild'){
          try{grundAbgleichen(c);}catch(e){grundEntfernen(c);c.grundFehler=true;}
          bildStatus(c);
        }
      });
      c.map.on('idle',()=>{
        if(aktiv(c)&&c.grund&&c.phase==='bild'){
          const g=c.grund,abdeckung=KARTE_V2_QUELLEN.bildKachelAbdeckung(c.map,g.sourceId);
          if(abdeckung.geladen>0&&!g.geladen){g.geladen=true;bildStatus(c);}
        }
        uebergangPruefen(c);
        lokalBereit(c);kachelAuswerten(c);
      });
  }
  return Object.freeze({lokalKey,stop,hybridStop,kachelReset,bildPosition,bildAktualisieren,bildManuell,wechseln,parkFrist,ereignisse,uebergangBeenden,rasterZuruecksetzen});
  }
  root.KARTE_V2_QUELLENSTEUERUNG=Object.freeze({erstellen});
})(window);
