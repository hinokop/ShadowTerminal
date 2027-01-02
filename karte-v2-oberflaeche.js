/* K4a: V2 presentation and controls. No provider fetch, no independent
   session or object store. All state and commands come from the controller. */
(function(root){
  'use strict';
  function erstellen({dev,namen,aktiv,getKontext,getVoll,setVoll,wechseln,bildManuell,bildPosition}){
  // V0e: MDN reference clip confirmed in Windows standalone playback; no live feed.
  const videoQuelle=Object.freeze({id:'CAM-MDN01',name:'MDN · Referenzvideo',mode:'recorded',
    sourceUrl:'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video',
    mediaUrl:'https://developer.mozilla.org/shared-assets/videos/flower.webm'});
  // Fixed, openly licensed nature recording. No live or camera endpoint.
  const archivQuelle=Object.freeze({id:'CAM-EIFEL01',name:'TERRA-01 / EIFEL',mode:'recorded',
    sourceUrl:'https://commons.wikimedia.org/wiki/File:DreibornerHochfl%C3%A4cheSchafherde.webm',
    mediaUrl:'https://upload.wikimedia.org/wikipedia/commons/9/98/DreibornerHochfl%C3%A4cheSchafherde.webm'});
  const berlinQuelle=Object.freeze({id:'CAM-BERLIN01',name:'TERRA-02 / BERLIN',mode:'recorded',
    sourceUrl:'https://commons.wikimedia.org/wiki/File:Berlin-Zehlendorf_Schweizerhofpark.webm',
    mediaUrl:'https://upload.wikimedia.org/wikipedia/commons/a/ab/Berlin-Zehlendorf_Schweizerhofpark.webm'});
  const visuelleQuellen=Object.freeze({
    ORBITAL:Object.freeze([Object.freeze({kennung:'VIS-ORB-001',name:'ORBITAL-01 / ISS',typ:'Orbital · Livekanal',herkunft:'NASA / ISS · YouTube',medium:'live',kartenbezug:'global',liveKey:'nasa',prefix:'k-v2-video-live',abgenommen:true}),
      Object.freeze({kennung:'VIS-ORB-002',name:'ORBITAL-02 / SEN',typ:'Orbital · Livekanal',herkunft:'Sen · YouTube',medium:'live',kartenbezug:'global',liveKey:'sen',prefix:'k-v2-video-sen',abgenommen:true})]),
    TERRA:Object.freeze([Object.freeze({kennung:'VIS-ARC-001',name:archivQuelle.name,typ:'Aufzeichnung',datum:'15.05.2013',medium:'recorded',kartenbezug:'regional',region:'Nationalpark Eifel · Dreiborner Hochfläche',gebietspunkt:Object.freeze([6.42,50.56]),markerId:'k-v2-video-marker-terra',kurzname:'TERRA-01',quelle:archivQuelle,autor:'ACBahn',lizenz:'CC BY 3.0',lizenzUrl:'https://creativecommons.org/licenses/by/3.0/',aktion:'k-v2-video-archive-open',abgenommen:true}),
      Object.freeze({kennung:'VIS-ARC-002',name:berlinQuelle.name,typ:'Aufzeichnung',datum:'07.10.2014',medium:'recorded',kartenbezug:'regional',region:'Berlin · Schweizerhofpark',gebietspunkt:Object.freeze([13.26,52.43]),markerId:'k-v2-video-marker-berlin',kurzname:'TERRA-02',quelle:berlinQuelle,autor:'Assenmacher',lizenz:'CC BY-SA 4.0',lizenzUrl:'https://creativecommons.org/licenses/by-sa/4.0/',aktion:'k-v2-video-berlin-open',abgenommen:true}),
      Object.freeze({kennung:'VIS-LIVE-003',name:'TERRA-03 / KĪLAUEA',typ:'Vulkan · Livekanal',herkunft:'V1cam-Titel · YouTube; Betreiber-ID noch abzugleichen',medium:'live',kartenbezug:'regional',liveKey:'kilauea',prefix:'k-v2-video-kilauea',abgenommen:true}),
      Object.freeze({kennung:'VIS-LIVE-004',name:'TERRA-04 / KĪLAUEA OST',typ:'Vulkan · Livekanal-Kandidat',herkunft:'USGS V2cam; YouTube-ID und Wiedergabe noch zu bestätigen',medium:'live',kartenbezug:'regional',liveKey:'kilauea-v2',prefix:'k-v2-video-kilauea-v2',abgenommen:false})]),
    CAM:Object.freeze([Object.freeze({kennung:'VIS-CAM-001',name:'CAM-01 / INNENHOF',typ:'Lokale Aufzeichnung',medium:'scenario',kartenbezug:'keiner',quelle:Object.freeze({id:'CAM-LOCAL01',name:'CAM-01 / INNENHOF',mode:'scenario'})})])
  });
  let videoController=null,videoDetails=null,videoDockCleanup=null;
  const quellenMarker=new Map();
  function kameraIcon(){return s('svg',{viewBox:'0 0 20 20',width:'16',height:'16','aria-hidden':'true',focusable:'false',fill:'none',stroke:'currentColor','stroke-width':'1.4','stroke-linejoin':'round'},s('rect',{x:2,y:5,width:10,height:10,rx:1.5}),s('path',{d:'M12 8l5-3v10l-5-3'}));}
  function quellenEbeneAbbau(){
    const alt=[...quellenMarker.values()];quellenMarker.clear();
    for(const entry of alt)entry.marker.remove();
  }
  function quellenWerkzeugAktiv(){
    const K=VIEW.karte;return !!(K.pick||K.pinSetzen||K.zoneSetzen||K.zugriffSetzen||K.messen||K.formEditor||karteMessungAktiv());
  }
  function quellenEbeneSync(){
    const c=getKontext(),wahl=$('k-v2-video-layer');
    const quellen=visuelleQuellen.TERRA.filter(q=>q.abgenommen===true&&q.medium==='live'&&q.markerFreigabe===true&&q.kartenbezug==='regional'&&q.gebietspunkt&&q.markerId&&q.aktion);
    if(wahl){wahl.disabled=!aktiv(c)||!c.a||!c.map||!quellen.length;if(!quellen.length)wahl.checked=false;}
    if(!wahl?.checked||!aktiv(c)||!c.a||!c.map||quellenWerkzeugAktiv()||!$('k-v2-video')){quellenEbeneAbbau();return;}
    if(quellenMarker.size===quellen.length&&quellen.every(q=>quellenMarker.get(q.kennung)?.map===c.map))return;
    quellenEbeneAbbau();
    try{
      for(const q of quellen){
        const b=h('button',{id:q.markerId,type:'button',title:q.kurzname+' · Regionaler Umweltkanal',
          'aria-label':q.kurzname+': regionalen Umweltkanal auswählen',style:'display:flex;align-items:center;gap:3px;padding:4px 5px;background:#172a39;color:#bdd8ea;border:1px solid #79a8c7;border-radius:3px;box-shadow:0 1px 5px #000;white-space:nowrap;'},kameraIcon(),h('span',{style:'font-size:10px;font-weight:600;'},q.kurzname));
        for(const ev of ['mousedown','touchstart','dblclick'])b.addEventListener(ev,e=>e.stopPropagation());
        b.addEventListener('click',e=>{
          e.stopPropagation();
          const jetzt=getKontext();
          if(!aktiv(jetzt)||jetzt.map!==c.map||quellenMarker.get(q.kennung)?.element!==b||quellenWerkzeugAktiv()||!$('k-v2-video-layer')?.checked)return;
          const dock=$('k-v2-video'),action=$(q.aktion);
          if(!dock||!action)return;
          dock.open=true;
          const suche=$('k-v2-video-search');if(suche?.value){suche.value='';suche.dispatchEvent(new Event('input'));}
          const gruppe=$('k-v2-video-category-terra');if(gruppe)gruppe.open=true;
          action.focus({preventScroll:true});action.scrollIntoView({block:'nearest',inline:'nearest'});
        });
        const marker=new maplibregl.Marker({element:b,anchor:'center'}).setLngLat(q.gebietspunkt);
        quellenMarker.set(q.kennung,{marker,map:c.map,element:b});marker.addTo(c.map);
      }
    }catch(e){quellenEbeneAbbau();wahl.checked=false;meldung('Visuelle Quellenebene nicht verfügbar.');}
  }
  function videoSchliessen(){
    videoDockCleanup?.();videoDockCleanup=null;
    videoController?.close();videoController=null;
    const details=videoDetails||$('k-v2-video');if(details)details.open=false;
    videoDetails=null;
  }
  function videoAnsicht(){
    const host=h('div',{id:'k-v2-video-host',style:'display:grid;gap:6px;min-width:0;'});
    const status=h('p',{id:'k-v2-video-status',class:'note',role:'status',style:'margin:0;'},'Bereit');
    const kanal=visuelleQuellen.ORBITAL[0],szene=visuelleQuellen.CAM[0];
    const kategorie=(name,...zeilen)=>h('details',{id:'k-v2-video-category-'+name.toLowerCase(),open:true,style:'border-top:1px solid var(--border);padding-top:6px;'},
      h('summary',{'data-video-category':name,class:'mono',style:'cursor:pointer;color:var(--text-dim);letter-spacing:.1em;padding:3px 0;'},name+' · '+(name==='TERRA'?visuelleQuellen.TERRA.filter(q=>q.medium==='live').length:visuelleQuellen[name].length)),
      h('div',{style:'display:grid;gap:8px;padding:5px 0 0;'},...zeilen));
    const liveQuellen=[...visuelleQuellen.ORBITAL,...visuelleQuellen.TERRA.filter(q=>q.medium==='live')];
    let controller=null,local=null,live=null,liveQuelle=null,gross=false;
    function zustand(text,phase='idle'){
      status.textContent=text;
      for(const q of liveQuellen){
        const p=q===liveQuelle?phase:'idle';
        details.querySelector('#'+q.prefix+'-status').textContent=({idle:'BEREIT',connecting:'VERBINDET',opened:'PLAYER OFFEN'})[p]||'BEREIT';
        details.querySelector('#'+q.prefix+'-stop').disabled=p==='idle';
        details.querySelector('#'+q.prefix+'-open').setAttribute('aria-disabled',String(p!=='idle'));
      }
    }
    const suchText=(q,kategorie)=>[kategorie,q.name,q.kennung,q.typ].join(' ');
    function liveZeile(q){
      return h('div',{'data-video-entry':suchText(q,q.kennung.startsWith('VIS-ORB-')?'ORBITAL':'TERRA'),style:'display:grid;gap:4px;'},
        h('div',{style:'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;'},
          h('div',{style:'display:grid;gap:2px;'},h('strong',{id:q===kanal?'k-v2-video-name':q.prefix+'-name'},q.name),h('small',{class:'dim'},q.kennung+' · '+q.typ)),
          h('small',{id:q.prefix+'-status',style:'color:var(--text-dim);'},'BEREIT')),
        h('div',{style:'display:flex;gap:8px;align-items:center;flex-wrap:wrap;'},
          h('button',{id:q.prefix+'-open',type:'button','aria-disabled':'false','aria-describedby':'k-v2-video-provider-note',onclick:()=>liveOeffnen(q)},q.abgenommen?'Verbinden':'Wiedergabe prüfen'),
          h('button',{id:q.prefix+'-stop',type:'button',disabled:true,onclick:()=>liveTrennen(q)},'Trennen')),
        q.abgenommen?null:h('small',{class:'dim'},'Einbettung noch nicht bestätigt'));
    }
    function groesse(wert){
      gross=!!wert;
      const dock=details.querySelector('#k-v2-video-dock'),btn=details.querySelector('#k-v2-video-size');
      if(!dock||!btn)return;
      dock.style.width=gross?'min(840px, 100%)':'min(520px, 100%)';
      btn.setAttribute('aria-pressed',String(gross));
      btn.textContent=gross?'Verkleinern':'Vergrößern';
    }
    function bildFokus(){
      const dock=details.querySelector('#k-v2-video-dock');
      if(dock)dock.scrollTop=0;
      // Do not reset the independent catalog scroll position; the next source
      // remains reachable while the active player stays above it.
    }
    function liveOeffnen(q){
      if(!liveQuellen.includes(q)||liveQuelle===q&&live?.state())return;
      const erlaubt=()=>aktiv(getKontext())&&details.open&&host.isConnected&&karteOnlineFreigegeben();
      if(!erlaubt()){status.textContent='Onlinefreigabe erforderlich';return;}
      controller?.close();controller=null;
      live?.close();liveQuelle=q;
      live=root.VIDEO_V0.createLive({host,permitted:erlaubt,onStatus:(text,phase)=>{
        zustand(text,phase);
        // Re-focus the dock once the asynchronously mounted frame exists.
        if(phase==='connecting'&&host.querySelector('iframe'))bildFokus();
      },source:q.liveKey});
      videoController=live;videoDetails=details;bildFokus();live.connect();
    }
    function liveTrennen(q){if(!live||q!==liveQuelle)return;live.close();live=null;liveQuelle=null;zustand('Bereit');}
    function playerOeffnen(test,archiv=null,szenario=false){
      if(archiv&&(!visuelleQuellen.TERRA.includes(archiv)||archiv.medium!=='recorded'))return;
      const erlaubt=()=>aktiv(getKontext())&&details.open&&host.isConnected&&(!!test||szenario||karteOnlineFreigegeben());
      const wahl=szenario?'szenario':archiv?archiv.kennung:test;
      if(!erlaubt()){controller?.close();status.textContent='Onlinefreigabe oder aktiver Kartenkontext fehlt.';return;}
      live?.close();live=null;liveQuelle=null;zustand('Bereit');
      if(controller&&local!==wahl){controller.close();controller=null;}
      const quelle=szenario?szene.quelle:archiv?archiv.quelle:videoQuelle;
      if(!controller)controller=root.VIDEO_V0.create({host,sources:test?[{id:'CAM-TEST',name:test==='diagnostic-mp4'?'Lokaler MP4-Test (grün)':'Lokaler WebM-Test (blau)',mode:test}]:[quelle],
        origins:szenario?[]:archiv?['https://commons.wikimedia.org','https://upload.wikimedia.org']:['https://developer.mozilla.org'],permitted:erlaubt});
      local=wahl;videoController=controller;videoDetails=details;
      status.textContent=controller.open(test?'CAM-TEST':quelle.id,{autoplay:!!archiv||szenario,presentation:szenario?'cam':'standard'})?(szenario?'Aufzeichnung geöffnet':test?'Lokaler Test geöffnet':archiv?'Aufzeichnung geöffnet':'Player geöffnet'):'Bereit';
      if(controller.state())bildFokus();
    }
    const details=h('details',{id:'k-v2-video'},
      h('summary',{title:'Visuelle Quellen',style:'display:flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap;padding:4px 8px;border:1px solid var(--border-strong);background:var(--panel-raised);color:var(--text);'},kameraIcon(),'Video'),
      h('div',{id:'k-v2-video-dock',role:'region','aria-label':'Visuelle Quellen',style:'position:absolute;right:0;top:calc(100% + 8px);z-index:20;width:min(520px,100%);max-height:70vh;overflow:auto;overflow-anchor:none;overscroll-behavior:contain;box-sizing:border-box;display:grid;grid-template-rows:auto auto auto minmax(100px,1fr);gap:10px;padding:12px;background:var(--panel);border:1px solid var(--border-strong);box-shadow:0 6px 22px rgba(0,0,0,.55);'},
        h('div',{style:'display:flex;align-items:center;justify-content:space-between;gap:8px;'},
          h('div',{style:'display:flex;align-items:center;gap:6px;'},kameraIcon(),h('strong',{style:'font-size:12px;letter-spacing:.08em;text-transform:uppercase;'},'Visuelle Quellen')),
          h('div',{style:'display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;'},
            h('button',{id:'k-v2-video-size',type:'button','aria-pressed':'false',onclick:()=>groesse(!gross)},'Vergrößern'),
            h('button',{id:'k-v2-video-dock-close',type:'button',onclick:()=>{videoSchliessen();details.querySelector('summary')?.focus();}},'Schließen'))),
        status,host,
        h('div',{id:'k-v2-video-catalog',style:'display:grid;align-content:start;gap:10px;min-height:0;min-width:0;overflow:auto;overflow-anchor:none;overscroll-behavior:contain;'},
        h('div',{style:'display:flex;gap:6px;align-items:center;'},
          h('input',{id:'k-v2-video-search',type:'search','aria-label':'Visuelle Quellen suchen',placeholder:'Quelle oder Kennung',style:'flex:1;min-width:0;'}),
          h('button',{id:'k-v2-video-search-clear',type:'button',title:'Quellensuche zurücksetzen','aria-label':'Quellensuche zurücksetzen'},'×')),
        h('small',{id:'k-v2-video-search-empty',role:'status',style:'display:none;'},'Keine passenden Quellen'),
        kategorie('ORBITAL',...visuelleQuellen.ORBITAL.map(liveZeile)),
        kategorie('TERRA',...visuelleQuellen.TERRA.filter(q=>q.medium==='live').map(liveZeile)),
        kategorie('CAM',h('div',{id:'k-v2-video-cam','data-video-entry':suchText(szene,'CAM'),style:'display:grid;gap:5px;'},
          h('div',{style:'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;'},
            h('div',{style:'display:grid;gap:2px;'},h('strong',null,szene.name),h('small',null,szene.kennung+' · '+szene.typ)),
            h('button',{id:'k-v2-video-cam-open',type:'button',onclick:()=>playerOeffnen(null,null,true)},'Aufzeichnung öffnen')),
          h('details',{id:'k-v2-video-scenario-map'},h('summary',null,'Lageskizze'),
            h('div',{style:'position:relative;height:90px;background:#101820;border:1px dashed #7b8c96;margin-top:5px;'},
              s('svg',{viewBox:'0 0 280 90',width:'100%',height:'90','aria-hidden':'true',preserveAspectRatio:'none'},
                s('rect',{x:5,y:5,width:75,height:65,fill:'#303e46'}),s('rect',{x:200,y:5,width:75,height:65,fill:'#303e46'}),
                s('rect',{x:85,y:5,width:110,height:12,fill:'#303e46'}),s('path',{d:'M90 73H190M140 22V73',stroke:'#60717b','stroke-width':2,fill:'none'})),
              h('button',{id:'k-v2-video-cam-symbol',type:'button','aria-label':'CAM-01 öffnen',title:'CAM-01 öffnen',style:'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:4px;',onclick:()=>playerOeffnen(null,null,true)},kameraIcon(),'CAM-01'))))),
        h('details',{id:'k-v2-video-diagnose'},h('summary',null,'Quellenhinweise und Diagnose'),
          h('small',{id:'k-v2-video-provider-note',class:'note'},'Mit Verbinden gelten: ',h('a',{href:'https://www.youtube.com/t/terms',target:'_blank',rel:'noopener noreferrer',style:'color:var(--text);text-decoration:underline;'},'YouTube-Bedingungen'),' · ',h('a',{href:'https://policies.google.com/privacy',target:'_blank',rel:'noopener noreferrer',style:'color:var(--text);text-decoration:underline;'},'Datenschutz')),
          h('p',{class:'note'},kanal.kennung+' · '+kanal.name+' · Quelle: '+kanal.herkunft+'.'),
          h('p',{class:'note'},'Mit Verbinden gelten die hier verlinkten YouTube-Bedingungen und Datenschutzhinweise. NASA-Quelle über den offiziellen YouTube-Player. Google/YouTube erhält Verbindungsdaten (z. B. IP-Adresse und Browserinformationen); der Anbieter kann Cookies, andere Speichermechanismen und Werbung verwenden. Shadow Terminal übermittelt keine Profil-, Karten- oder Dossierdaten, zeichnet den Stream nicht auf und wertet ihn nicht aus. Trennen beendet die Einbettung.'),
          h('a',{href:'https://www.youtube.com/watch?v=1NnJYU17ulc',target:'_blank',rel:'noopener noreferrer',style:'color:var(--text);text-decoration:underline;'},'NASA-Originalquelle'),
          h('p',{class:'note'},'VIS-ORB-002: Sen, privates Betrachten über offiziellen YouTube-Player; https://www.sen.com/terms-of-use. VIS-LIVE-003: Kīlauea V1cam-Titel, neue Video-ID vom Eigentümer getestet, USGS-Betreiberlink noch nicht auf dieselbe ID abgeglichen. Beide Einbettungen in Windows 26 durch den Eigentümer als funktionsfähig bestätigt. Betreiber-ID-Abgleich V1cam weiterhin offen.'),
          h('a',{href:'https://www.youtube.com/watch?v=fO9e9jnhYK8',target:'_blank',rel:'noopener noreferrer'},'Sen-Originalvideo'),
          h('a',{href:'https://www.youtube.com/watch?v=HggWKlZv9yk',target:'_blank',rel:'noopener noreferrer'},'V1cam-Kandidat'),
          h('p',{class:'note'},'VIS-LIVE-004: USGS V2cam (östlicher Halemaʻumaʻu-Krater). Offizielle Betreiberseite bestätigt den Livekanal; der Suchtreffer JH8npQ8FhjA trägt den passenden Titel, die Zuordnung zur aktuellen Betreiber-Weiterleitung und die reale Einbettung sind noch nicht bestätigt. Kein Kartenmarker bis zur Qualifizierung.'),
          h('a',{href:'https://www.usgs.gov/volcanoes/kilauea/v2cam-kilauea-volcano-hawaii-east-halemaumau-crater',target:'_blank',rel:'noopener noreferrer'},'USGS V2cam · Betreiberseite'),
          h('a',{href:'https://www.youtube.com/watch?v=JH8npQ8FhjA',target:'_blank',rel:'noopener noreferrer'},'V2cam · Wiedergabekandidat'),
          h('details',{id:'k-v2-video-legacy'},h('summary',null,'Historische Referenzmedien'),
            h('div',{id:'k-v2-video-terra',style:'display:grid;gap:8px;'},
          ...visuelleQuellen.TERRA.filter(q=>q.medium==='recorded').map(q=>h('div',{id:q.aktion.replace(/-open$/,''),style:'display:grid;gap:4px;'},
            h('div',{style:'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;'},
              h('div',{style:'display:grid;gap:2px;'},h('strong',null,q.name),h('small',null,q.kennung+' · '+q.typ+' · '+q.datum)),
              h('button',{id:q.aktion,type:'button',onclick:()=>playerOeffnen(null,q)},q.abgenommen?'Aufzeichnung öffnen':'Wiedergabe prüfen')),
            q.abgenommen?null:h('small',{class:'dim'},q.region+' · Wiedergabe noch nicht bestätigt'),
            h('small',null,q.autor+' · ',h('a',{href:q.lizenzUrl,target:'_blank',rel:'noopener noreferrer',style:'color:inherit;text-decoration:underline;'},q.lizenz),' · ',h('a',{href:q.quelle.sourceUrl,target:'_blank',rel:'noopener noreferrer',style:'color:inherit;text-decoration:underline;'},'Originalquelle'),' · unverändert'))))),
          h('p',{class:'note'},'VIS-ARC-001: Dreiborner Hochfläche, Naturaufnahme von ACBahn (Wikimedia Commons), 15.05.2013, CC BY 3.0. Originaldatei WebM/VP8, 110,6 Sekunden, ca. 18 MB. Kein Livekanal und kein permanenter Kamerastandort. Bei Abruf erhält Wikimedia übliche Verbindungsdaten. Kein Downloadarchiv in Shadow Terminal.'),
          h('p',{class:'note'},'VIS-ARC-002: Schweizerhofpark, Berlin-Zehlendorf, Panorama von Assenmacher, 07.10.2014, CC BY-SA 4.0, VP8/Vorbis, 32 Sekunden, 18,05 MB laut Originalbeschreibung. Historische Aufnahme, keine Livekamera. Wiedergabe in Windows 26 bestätigt; bei Abruf erhält Wikimedia Verbindungsdaten.'),
          h('p',{class:'note'},'VIS-CAM-001: lokale Datei, WebM/VP8, 4 Sekunden, ohne Ton. Keine externe Verbindung.'),
          h('small',null,'TESTMEDIUM · WEBM · MDN Web Docs'),
          h('p',{class:'note'},'Referenzclip zur Prüfung des Players, keine Liveübertragung. Beim Abspielen wird die IP-Adresse an den Medienhost übertragen. Onlinefreigabe erforderlich. Keine Aufzeichnung durch die Anwendung.'),
          h('button',{id:'k-v2-video-open',type:'button',onclick:()=>playerOeffnen(null)},'Player öffnen'),
          h('button',{id:'k-v2-video-test',type:'button',onclick:()=>playerOeffnen('diagnostic')},'Lokaler WebM-Test (blau)'),
          h('button',{id:'k-v2-video-test-mp4',type:'button',onclick:()=>playerOeffnen('diagnostic-mp4')},'Lokaler MP4-Test (grün)')))));
    const suche=details.querySelector('#k-v2-video-search'),leer=details.querySelector('#k-v2-video-search-empty');
    const gruppen=[...details.querySelectorAll('[data-video-category]')].map(e=>({group:e.parentElement,summary:e,rows:[...e.parentElement.querySelectorAll('[data-video-entry]')],open:true}));
    const normalisieren=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('de');
    let suchAktiv=false;
    function quellenSuchen(){
      const tokens=normalisieren(suche.value).trim().split(/\s+/).filter(Boolean),aktiv=tokens.length>0;
      if(aktiv&&!suchAktiv)for(const g of gruppen)g.open=g.group.open;
      let treffer=0;
      for(const g of gruppen){
        let anzahl=0;
        for(const row of g.rows){const passt=tokens.every(t=>normalisieren(row.getAttribute('data-video-entry')).includes(t));row.style.display=passt?'grid':'none';if(passt)anzahl++;}
        g.group.style.display=anzahl?'':'none';
        g.summary.textContent=g.summary.getAttribute('data-video-category')+' · '+anzahl;
        if(aktiv&&anzahl)g.group.open=true;else if(!aktiv&&suchAktiv)g.group.open=g.open;
        treffer+=anzahl;
      }
      leer.style.display=treffer?'none':'block';suchAktiv=aktiv;
    }
    suche.addEventListener('input',quellenSuchen);
    details.querySelector('#k-v2-video-search-clear').addEventListener('click',()=>{suche.value='';quellenSuchen();suche.focus({preventScroll:true});});
    host.addEventListener('click',e=>{
      if(e.target?.tagName==='BUTTON'&&!controller?.state())status.textContent='Bereit';
    });
    // Keep the floating dock inside the available viewport, rather than
    // letting a longer catalog force the document to scroll to its bottom.
    const dock=details.querySelector('#k-v2-video-dock');
    let dockEvents=null;
    function dockHoehe(){
      if(!details.open||!details.isConnected)return;
      const platz=Math.max(180,Math.floor(window.innerHeight-Math.max(0,dock.getBoundingClientRect().top)-8));
      dock.style.maxHeight='min(70vh, '+platz+'px)';
    }
    function dockStop(){
      dockEvents?.abort();dockEvents=null;
      if(videoDockCleanup===dockStop)videoDockCleanup=null;
    }
    function dockStart(){
      dockStop();if(!details.isConnected)return;
      videoDockCleanup?.();videoDockCleanup=dockStop;
      dockHoehe();dockEvents=new AbortController();
      const signal=dockEvents.signal;
      window.addEventListener('resize',dockHoehe,{signal});
      window.addEventListener('scroll',e=>{
        if(!details.isConnected||!details.open){dockStop();return;}
        if(!dock.contains(e.target))dockHoehe();
      },{capture:true,passive:true,signal});
    }
    details.addEventListener('toggle',()=>{
      if(details.open){dockStart();}
      else{
        dockStop();
        controller?.close();controller=null;live?.close();live=null;liveQuelle=null;
        if(videoDetails===details){videoController=null;videoDetails=null;}
        zustand('Bereit');groesse(false);suche.value='';quellenSuchen();
      }
    });
    return details;
  }
  function knoepfe(c){
    if(!aktiv(c))return;
    for(const n of Object.keys(namen)){
      const el=$('k-v2-'+n);if(el){el.disabled=!c.a;el.setAttribute('aria-pressed',String(c.modus===n));}
    }
    const freigabe=$('k-v2-online-freigabe');if(freigabe)freigabe.textContent=karteOnlineHinweis()+' Auswahl einer Online-Karte erlaubt Anbieteranfragen; der Anbieter sieht IP-Adresse und Kartenausschnitt, bei CARTO auch den Schlüssel. Wetter ist dabei aktiv (Open-Meteo, auf 0,1° gerundeter Bezugspunkt). Ohne Basiskarte widerruft die Freigabe.';
    const row=$('k-v2-bildwahl-zeile'), sel=$('k-v2-bildwahl');
    const raster=['luftbild','hybrid'].includes(c.modus);
    if(row)row.hidden=!raster;
    if(sel){sel.disabled=!c.a||!raster;sel.value=c.bildWahl;}
  }
  function gebaeudeKnoepfe(c){
    if(!aktiv(c))return;
    const g=$('k-v2-gebaeude'), f=$('k-v2-flach'), n=$('k-v2-geneigt');
    if(g){g.disabled=!(c.phase==='online'&&c.map?.getLayer(KARTE_V2_QUELLEN.GEBAEUDE_ID));g.setAttribute('aria-pressed',String(c.gebaeude));}
    if(f){f.disabled=!c.map;f.setAttribute('aria-pressed',String(!!c.map&&c.map.getPitch()<1));}
    if(n){n.disabled=!c.map;n.setAttribute('aria-pressed',String(!!c.map&&c.map.getPitch()>=1));}
    const alt=$('k-3d');
    if(alt&&c.map&&!VIEW.karte.ansicht3d){
      const geneigt=c.map.getPitch()>=1;
      alt.classList.toggle('aktiv',geneigt);alt.setAttribute('aria-pressed',String(geneigt));
      alt.textContent=geneigt?'2D':'3D';alt.title='Wechselt die Neigung der V2-Karte';
    }
    for(const id of ['region','europa','welt']){
      const b=$('k-v2-'+id);if(b)b.disabled=!c.a;
    }
  }
  function neigung(c,grad){
    if(!aktiv(c)||!c.map)return;
    c.map.easeTo(grad===0?{pitch:0,bearing:0}:{pitch:60},{});
  }
  function gebaeudeUmschalten(c){
    if(!aktiv(c)||c.phase!=='online'||!c.map.getLayer(KARTE_V2_QUELLEN.GEBAEUDE_ID))return;
    c.gebaeude=!c.gebaeude;c.gebaeudeWahl=c.gebaeude;
    c.map.setLayoutProperty(KARTE_V2_QUELLEN.GEBAEUDE_ID,'visibility',c.gebaeude?'visible':'none');
    gebaeudeKnoepfe(c);
  }
  function gruppe(name,children){
    return h('div',{style:'display:flex;flex-direction:column;gap:4px;min-width:0;'},
      h('span',{style:'font-size:10px;letter-spacing:.08em;text-transform:uppercase;opacity:.72;'},name),
      h('div',{role:'group','aria-label':name,style:'display:flex;gap:5px;flex-wrap:wrap;align-items:center;min-width:0;'},children));
  }
  function legendeAktualisieren(){
    const box=$('k-v2-legendenliste');
    if(!box||typeof KARTE_V2_RENDERER==='undefined')return;
    if(!box.childElementCount){
      for(const l of KARTE_V2_RENDERER.legende){
        let symbol;
        if(l.symbol){
          const bild=KARTE_V2_RENDERER.symbolBild(l.symbol);
          symbol=h('canvas',{'aria-hidden':'true','data-symbol':l.symbol,width:bild.width,height:bild.height,
            style:'display:inline-block;flex:none;width:20px;height:20px;'});
          const ctx=symbol.getContext('2d');
          if(ctx){const pixel=ctx.createImageData(bild.width,bild.height);pixel.data.set(bild.data);ctx.putImageData(pixel,0,0);}
        }else{
          symbol=h('span',{'aria-hidden':'true',style:'display:inline-block;flex:none;width:20px;height:'+(l.form==='linie'?'3px':'20px')+
            ';border-radius:'+(l.form==='ring'||l.form==='zone'?'50%':'2px')+';background:'+(l.form==='linie'?l.farbe:'transparent')+
            ';border:'+(l.form==='ring'||l.form==='zone'?'2px '+(l.name==='Auswahl'?'solid ':'dashed ')+l.farbe:'0')+';box-sizing:border-box;'});
        }
        const input=l.filter?h('input',{type:'checkbox',id:'k-v2-eb-'+l.filter,checked:ebeneAktiv(l.filter),
          onchange:e=>ebeneWaehlen(l.filter,e.target.checked)}):null;
        box.appendChild(h(l.filter?'label':'div',{style:'display:flex;gap:8px;align-items:center;min-height:24px;'},
          input,symbol,h('span',null,l.name)));
      }
    }
    for(const l of KARTE_V2_RENDERER.legende){
      if(!l.filter)continue;const el=$('k-v2-eb-'+l.filter);
      if(el)el.checked=ebeneAktiv(l.filter);
    }
    for(const name of ['gesamt','netzwerk']){
      const b=$('k-v2-preset-'+name);
      if(!b)continue;
      const gesetzt=Object.entries(karteRecherchePreset(name)).every(([key,v])=>ebeneAktiv(key)===v);
      b.disabled=!getKontext()?.a;b.setAttribute('aria-pressed',String(gesetzt));b.classList.toggle('aktiv',gesetzt);
    }
  }
  function ebeneAktiv(key){
    const v=VIEW.karte.ebenen[key];
    return ['pins','zonen','sichtungen'].includes(key)?v!==false:!!v;
  }
  function ebenenWaehlen(werte){
    if(!aktiv(getKontext())||!getKontext().a||!werte)return;
    const erlaubte=new Set(KARTE_V2_RENDERER.legende.map(l=>l.filter).filter(Boolean));
    for(const [key,wert] of Object.entries(werte)){
      if(!erlaubte.has(key))continue;
      VIEW.karte.ebenen[key]=!!wert;
      if(key==='sichtungen'&&!wert)VIEW.karte.sichtungFokus=null;
      const alt=$('ke-'+key);if(alt)alt.checked=!!wert;
    }
    // Preserve the established settings record; never copy a file-only key.
    karteRechercheFilterSichern();
    karteRendererDatenAktualisieren();karteAuswahlAnzeige();karteStatusAkt();legendeAktualisieren();
  }
  function ebeneWaehlen(key,wert){ebenenWaehlen({[key]:wert});}
  function kameraAnzeige(c){
    if(!aktiv(c)||!c.map)return;
    const el=$('k-v2-kamera'),p=bildPosition(c);
    if(el)el.textContent=p[1].toFixed(5)+', '+p[0].toFixed(5)+' · Zoom '+c.map.getZoom().toFixed(2)+' · Neigung '+c.map.getPitch().toFixed(0)+'°';
  }
  function sucheAktualisieren(modell){
    const c=getKontext(),eingabe=$('k-v2-suche'),typ=$('k-v2-suchtyp'),liste=$('k-v2-suchergebnisse'),status=$('k-v2-suchstatus');
    if(!eingabe||!typ||!liste||!status)return;
    const K=VIEW.karte,gesperrt=!aktiv(c)||!c.a||!!(K.pick||K.pinSetzen||K.zoneSetzen||K.zugriffSetzen||K.messen||karteMessungAktiv());
    eingabe.disabled=typ.disabled=gesperrt;
    const q=eingabe.value.trim();
    const treffer=!gesperrt&&q?karteSuchTreffer(modell||karteRenderModell(),q,typ.value):[];
    // Places of the local gazetteer: a camera target only, never a selection.
    const orte=!gesperrt&&q&&(typ.value==='ort'||(typ.value==='alle'&&q.length>2))?ORTE.suche(q,typ.value==='ort'?30:8):[];
    const stand=JSON.stringify([treffer,orte]);
    if(liste.dataset.stand!==stand){
      liste.replaceChildren(...treffer.map(x=>h('li',null,
        h('button',{type:'button',class:'link','data-render-key':x.key,
          style:'display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;text-align:left;width:100%;padding:5px;',
          onclick:()=>{
            if(!aktiv(getKontext())||!getKontext().a)return;
            if(karteSuchSprung(x.id,x.key)){eingabe.value='';sucheAktualisieren();eingabe.focus({preventScroll:true});}
            else sucheAktualisieren();
          }},h('small',null,x.label+' · '+x.id+(x.entId?' / '+x.entId:'')),h('span',null,x.name)))),
        ...orte.map(o=>h('li',null,h('button',{type:'button',class:'link','data-ort':o.name,
          style:'display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;text-align:left;width:100%;padding:5px;',
          onclick:()=>{
            if(!aktiv(getKontext())||!getKontext().a)return;
            karteWaehlen(null,false);karteFlug(o.ll[0],o.ll[1],ORTE.zoom(o));
            eingabe.value='';sucheAktualisieren();eingabe.focus({preventScroll:true});
          }},h('small',null,'Ort'),h('span',null,o.name),h('small',null,ORTE.zusatz(o))))));
      liste.dataset.stand=stand;
    }
    liste.hidden=!treffer.length&&!orte.length;
    const hinweis=gesperrt?'Suche während aktiver Werkzeuge nicht verfügbar.':!q?'':!treffer.length&&!orte.length?'Keine sichtbaren Treffer.':(treffer.length===30||orte.length===30?'30 Treffer angezeigt – Suche eingrenzen.':treffer.length+orte.length+' Treffer')+(orte.length?' · '+ORTE.VERMERK:'');
    if(status.textContent!==hinweis)status.textContent=hinweis;
  }
  function gruppeAktualisieren(modell,fokus=false){
    const c=getKontext(),box=$('k-v2-gruppe'),K=VIEW.karte;
    if(!box)return;
    const w=c?.gruppenWahl;
    const g=aktiv(c)&&w&&!(K.pick||K.pinSetzen||K.zoneSetzen||K.zugriffSetzen||K.messen||karteMessungAktiv())?c.a?.gruppe(w.key):null;
    const schliessen=()=>{if(c)c.gruppenWahl=null;box.hidden=true;box.replaceChildren();};
    if(!g){schliessen();return;}
    const m=modell||karteRenderModell(),index=new Map();
    for(const x of m.marker.concat(m.zonen,m.kanten)){
      if(index.has(x.renderKey))index.set(x.renderKey,null);
      else index.set(x.renderKey,x);
    }
    const items=g.mitglieder.map(h=>index.get(h.renderKey));
    if(items.some((x,i)=>!x||x.id!==g.mitglieder[i].id)){schliessen();return;}
    const size=40,pages=Math.ceil(items.length/size);
    const page=Math.max(0,Math.min(pages-1,w.seite));w.seite=page;
    const titel=h('strong',{id:'k-v2-gruppe-titel',tabindex:'-1'},items.length+' sichtbare Objekte im Sammelmarker');
    const seite=delta=>{
      if(!aktiv(c)||c.gruppenWahl!==w)return;
      w.seite+=delta;gruppeAktualisieren(null,true);
    };
    box.replaceChildren(
      h('div',{style:'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;'},titel,
        h('button',{type:'button',id:'k-v2-gruppe-schliessen',onclick:schliessen},'Schließen')),
      h('small',null,'Objekt auswählen für Inspektor und Kartensprung. Sammelmarker sind keine Mess- oder Platzierungspunkte.'),
      h('ul',{id:'k-v2-gruppe-liste',style:'list-style:none;padding:0;margin:0;max-height:240px;overflow:auto;'},
        items.slice(page*size,(page+1)*size).map(x=>h('li',null,
          h('button',{type:'button',class:'link','data-render-key':x.renderKey,
            style:'display:flex;gap:8px;flex-wrap:wrap;text-align:left;width:100%;padding:5px;',
            onclick:()=>{
              if(!aktiv(c)||c.gruppenWahl!==w||!c.a?.gruppe(w.key)?.mitglieder.some(h=>h.id===x.id&&h.renderKey===x.renderKey))return;
              if(karteSuchSprung(x.id,x.renderKey))schliessen();else gruppeAktualisieren();
            }},h('small',null,x.kat+' · '+x.id+(x.entId?' / '+x.entId:'')),h('span',null,x.name||x.id))))),
      h('div',{style:'display:flex;gap:8px;align-items:center;flex-wrap:wrap;'},
        h('button',{id:'k-v2-gruppe-zurueck',type:'button',disabled:page===0,onclick:()=>seite(-1)},'Zurück'),
        h('small',null,(page*size+1)+'–'+Math.min((page+1)*size,items.length)+' von '+items.length),
        h('button',{id:'k-v2-gruppe-weiter',type:'button',disabled:page+1>=pages,onclick:()=>seite(1)},'Weiter')));
    box.hidden=false;
    if(fokus){titel.focus({preventScroll:true});box.scrollIntoView({block:'nearest'});}
  }
  function werkzeugAnzeige(){
    quellenEbeneSync();
    const K=VIEW.karte;
    const slot=$('k-v2-platzierung');
    if(slot){
      const maske=kartePlatzierungsMaske();
      slot.hidden=!maske;
      // Preserve the cancel button while the target remains unchanged.
      const stand=maske?maske.textContent:'';
      if(slot.dataset.stand!==stand){slot.replaceChildren(...(maske?[maske]:[]));slot.dataset.stand=stand;}
    }
    for(const [id,aktiv,txt] of [
      ['pin',K.pinSetzen,K.pinSetzen?'Pin: auf Karte klicken':'Pin setzen'],
      ['zone',K.zoneSetzen==='eigen',K.zoneSetzen==='eigen'?'Zone: auf Karte klicken':'Zone markieren'],
      ['messen',K.messen,K.messen?'Messen beenden':K.messPts.length?'Messung löschen':'Messen']
    ]){
      const b=$('k-v2-werkzeug-'+id);
      if(b){b.disabled=!getKontext()?.a||!!K.pick;b.textContent=txt;b.setAttribute('aria-pressed',String(!!aktiv));}
    }
    karteEntwurfAnzeige();karteMessungAnzeige();
    const mess=$('k-v2-messwert');
    if(mess){
      const pts=K.messPts;
      mess.hidden=!K.messen&&pts.length!==2;
      if(pts.length===2){
        const km=karteDistanz(pts[0],pts[1]);
        mess.textContent='Luftlinie: '+(km<1?Math.round(km*1000)+' m':km.toFixed(2).replace('.',',')+' km');
      }else mess.textContent=pts.length===1?'Zweiten Messpunkt wählen.':'Ersten Messpunkt wählen.';
    }
    if(getKontext()?.map)getKontext().map.getCanvas().style.cursor=(K.pick||K.pinSetzen||K.zoneSetzen||K.zugriffSetzen||K.messen||K.formEditor||karteMessungAktiv())?'crosshair':'';
  }
  const normalHoehe='clamp(420px,60vh,850px)';
  const vollHoehe='max(280px,calc(100vh - 230px))';
  function layout(c){
    const panel=$('k-v2-panel'),el=$('k-v2-map'),b=$('k-v2-voll');
    if(!panel||!el||!b)return;
    panel.style.cssText=getVoll()?'position:fixed;inset:30px 0 0;z-index:80;margin:0;overflow:auto;background:var(--panel);box-sizing:border-box;':'';
    panel.dataset.voll=String(getVoll());
    el.style.height=getVoll()?vollHoehe:normalHoehe;
    b.setAttribute('aria-pressed',String(getVoll()));
    b.textContent=getVoll()?'Vollbild verlassen (Esc)':'Vollbild';
    if(aktiv(c)&&c.a){c.a.resize();kameraAnzeige(c);}
    kartePopupPos();
  }
  function vollWaehlen(wert){
    const c=getKontext();if(!aktiv(c)||!c.a)return;
    setVoll(!!wert);layout(c);$('k-v2-voll')?.focus({preventScroll:true});
  }
  function ansicht(){
    if(!dev)return null;
    return h('section',{class:'panel',id:'k-v2-panel'},
      h('div',{class:'pad',style:'display:flex;flex-direction:column;gap:8px;min-width:0;'},
        h('div',{style:'position:relative;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;'},
          h('strong',null,'Lagekarte · MapLibre'),h('small',null,root.KARTE_V2_DEV?.solo?'Rechercheansicht':'Entwicklungsansicht (Vergleich)'),
          root.KARTE_V2_DEV?.solo&&root.VIDEO_V0?videoAnsicht():null,
          h('button',{type:'button',id:'k-v2-voll',disabled:true,'aria-pressed':String(getVoll()),onclick:()=>vollWaehlen(!getVoll())},getVoll()?'Vollbild verlassen (Esc)':'Vollbild')),
        h('div',{style:'display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start;'},
          gruppe('Basiskarte',Object.keys(namen).map(n=>h('button',{type:'button',id:'k-v2-'+n,disabled:true,'aria-pressed':String(n==='leer'),onclick:()=>{
            const c=getKontext();if(!aktiv(c)||!c.a)return;
            if(!karteOnlineFreigabeWaehlen(n!=='leer'))meldung('Online-Freigabe konnte nicht gespeichert werden; Wahl gilt in diesem Dokument.');
            if(n==='leer'&&WETTER.retry){clearTimeout(WETTER.retry);WETTER.retry=null;}
            wechseln(c,n);karteStatusAkt();
          }},namen[n]))),
          gruppe('Ausschnitt',[
            h('button',{type:'button',id:'k-v2-region',disabled:true,onclick:()=>karteRegionZeigen()},'Region'),
            h('button',{type:'button',id:'k-v2-europa',disabled:true,onclick:()=>karteFlug(50,10,4.4)},'Europa'),
            h('button',{type:'button',id:'k-v2-welt',disabled:true,onclick:()=>karteFlug(25,20,1.9)},'Welt')]),
          gruppe('Ansicht',[
            h('button',{type:'button',id:'k-v2-flach',disabled:true,'aria-pressed':'true',onclick:()=>neigung(getKontext(),0)},'2D'),
            h('button',{type:'button',id:'k-v2-geneigt',disabled:true,'aria-pressed':'false',onclick:()=>neigung(getKontext(),60)},'3D-Neigung'),
            h('button',{type:'button',id:'k-v2-gebaeude',disabled:true,'aria-pressed':'false',onclick:()=>gebaeudeUmschalten(getKontext())},'Gebäude')])),
        h('div',{id:'k-v2-bildwahl-zeile',hidden:true},
          h('label',{for:'k-v2-bildwahl'},'Bildquelle '),
          h('select',{id:'k-v2-bildwahl',disabled:true,onchange:e=>bildManuell(getKontext(),e.target.value)},h('option',{value:'auto'},'Automatisch')),
          h('label',{style:'margin-left:10px;',title:'Speichert ausdrücklich gewählte amtliche offene Bilddaten und Sentinel-2 2016 auf diesem Gerät. Nicht verschlüsselt; der Kartenausschnitt kann aus den Kacheln abgeleitet werden. Keine automatische Vorabladung.'},
            h('input',{id:'k-v2-bildspeicher',type:'checkbox',checked:VIEW.karte.bildspeicher===true,onchange:e=>{
              VIEW.karte.bildspeicher=e.target.checked;KCACHE.epoch++;KCACHE.hhAbbrechen();
              const ok=karteWahlSpeichern('bildspeicher');
              meldung((VIEW.karte.bildspeicher?'Lokaler Bildspeicher aktiv (30 Tage). Bereits gespeicherte Bilder werden bei der nächsten Bildkachelwahl verwendet.':'Lokaler Bildspeicher aus; gespeicherte Bilder können separat gelöscht werden.')+(ok?'':' Einstellung konnte nicht gespeichert werden.'));
            }}),' Lokaler Bildspeicher (30 Tage)'),
          h('button',{id:'k-v2-bildspeicher-leeren',type:'button',class:'link',title:'Löscht den gemeinsamen lokalen Bildspeicher der alten und neuen Karte',onclick:async()=>{
            const c=getKontext();if(!aktiv(c))return;
            const ok=await KCACHE.leeren();if(!ok){meldung('Bildspeicher konnte nicht geleert werden.');return;}
            KACHELN.clear();c.rasterCache?.clear();c.bildArchivTreffer=false;
            meldung('Lokaler Bildspeicher beider Karten geleert. Bereits sichtbare Bildkacheln bleiben bis zum nächsten Kartenwechsel erhalten.');
          }},'Leeren')),
        h('div',{id:'k-v2-platzierung',hidden:true}),
        h('div',{style:'display:flex;flex-direction:column;gap:5px;min-width:0;'},
          h('label',{for:'k-v2-suche',style:'font-size:10px;letter-spacing:.08em;text-transform:uppercase;opacity:.72;'},'Kartensuche'),
          h('div',{style:'display:flex;gap:6px;flex-wrap:wrap;'},
            h('input',{id:'k-v2-suche',type:'search',placeholder:'Name, Kennung oder Ort',autocomplete:'off',spellcheck:'false',disabled:true,
              style:'flex:1;min-width:min(180px,100%);',oninput:()=>sucheAktualisieren(),
              onkeydown:e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();e.target.value='';sucheAktualisieren();}
                else if(e.key==='Enter'){e.preventDefault();$('k-v2-suchergebnisse')?.querySelector('button')?.click();}}}),
            h('select',{id:'k-v2-suchtyp','aria-label':'Objekttyp',disabled:true,onchange:()=>sucheAktualisieren()},
              [['alle','Alle Objekte'],['pin','Pins'],['zone','Zonen'],['sichtung','Sichtungen'],['dossier','Dossiers'],['ort','Orte'],['sonstige','Sonstige']].map(([value,label])=>h('option',{value},label)))),
          h('small',{id:'k-v2-suchstatus',role:'status','aria-live':'polite'},''),
          h('ul',{id:'k-v2-suchergebnisse',hidden:true,style:'list-style:none;padding:0;margin:0;max-height:180px;overflow:auto;'})),
        gruppe('Werkzeuge',[
          ...['pin','zone','messen'].map((art,i)=>h('button',{type:'button',id:'k-v2-werkzeug-'+art,disabled:true,'aria-pressed':'false',
            onclick:()=>{if(aktiv(getKontext())&&getKontext().a)karteWerkzeugWaehlen(art);}},['Pin setzen','Zone markieren','Messen'][i])),karteEntwurfWahl('k-v2'),karteMessungWahl('k-v2')]),
        h('div',{id:'k-v2-form-editor',class:'pad',hidden:true}),
        h('div',{id:'k-v2-mess-editor',class:'pad',hidden:true}),
        kartenExportVerwaistKnopf('k-export-verwaist-leiste'),
        h('output',{id:'k-v2-messwert',role:'status',hidden:true,style:'font-size:13px;font-weight:600;font-variant-numeric:tabular-nums;'},''),
        h('details',{id:'k-v2-legende',style:'border:1px solid var(--border);padding:6px 10px;'},
          h('summary',{style:'cursor:pointer;'},'Rechercheebenen und Legende'),
          h('div',{role:'group','aria-label':'Ebenenvoreinstellungen',style:'display:flex;gap:6px;flex-wrap:wrap;margin:6px 0;'},
            ...[['gesamt','Gesamt'],['netzwerk','Netzwerk']].map(([name,label])=>h('button',{type:'button',id:'k-v2-preset-'+name,disabled:true,'aria-pressed':'false',onclick:()=>ebenenWaehlen(karteRecherchePreset(name))},label))),
          h('div',{id:'k-v2-legendenliste',style:'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(155px,100%),1fr));gap:4px 12px;margin:6px 0;'}),
          root.KARTE_V2_DEV?.solo&&root.VIDEO_V0?h('label',{style:'display:flex;gap:8px;align-items:center;margin:6px 0;'},h('input',{id:'k-v2-video-layer',type:'checkbox',disabled:true,onchange:quellenEbeneSync}),kameraIcon(),h('span',null,'Visuelle Quellen · Umweltkanäle')):null,
          MELDUNGEN_KARTE.schalter(),
          h('small',null,'Objekte werden nach den vorhandenen Zugriffs- und Ebenenfiltern angezeigt. Basiskartenbeschriftungen sind davon unabhängig.'))),
      h('div',{id:'k-v2-buehne'},
        h('div',{id:'k-v2-map',style:'position:relative;width:100%;box-sizing:border-box;height:clamp(420px,60vh,850px);min-height:240px;background:#101820;border:1px solid var(--border);'}),
        h('div',{id:'k-v2-paneele'},
          h('div',{class:'k-status',id:'k-status','aria-label':'Lage'}),
          h('div',{class:'k-popup',id:'k-auswahl',hidden:true,'aria-live':'polite',role:'region','aria-label':'Objektinspektor'}),
          h('div',{class:'k-popup',id:'k-v2-meldung',hidden:true,'aria-live':'polite',role:'region','aria-label':'Meldungen an dieser Stelle'}))),
      h('div',{id:'k-v2-gruppe',class:'pad',hidden:true,role:'region','aria-label':'Objekte im Sammelmarker',style:'border-top:1px solid var(--border);'}),
      h('div',{class:'pad',style:'display:flex;flex-direction:column;gap:4px;border-bottom:1px solid var(--border);'},
        h('div',{id:'k-v2-kamera',style:'font-size:11px;font-variant-numeric:tabular-nums;'},'Kamera wird geladen.'),
        h('p',{class:'note',id:'k-v2-status',role:'status',style:'margin:0;'},'Karte wird geladen. Shadow ist die bevorzugte Online-Karte.'),
        h('p',{class:'note',id:'k-v2-online-freigabe',style:'margin:0;'},karteOnlineHinweis()+' Auswahl einer Online-Karte erlaubt Anbieteranfragen; der Anbieter sieht IP-Adresse und Kartenausschnitt, bei CARTO auch den Schlüssel. Ohne Basiskarte widerruft die Freigabe.')),
      h('p',{id:'k-v2-systemmeldung',class:'note pad','aria-hidden':'true',style:'overflow-wrap:anywhere;'},$('sys-msg')?.textContent||''),
      h('details',{class:'pad',style:'border-top:1px solid var(--border);'},h('summary',null,'Technische Hinweise und Diagnose'),
        root.KARTE_V2_DEV?.solo?h('div',{style:'display:flex;gap:8px;align-items:center;flex-wrap:wrap;'},
          h('label',{for:'k-v2-carto-key'},'CARTO-Schlüssel'),
          h('input',{id:'k-v2-carto-key',type:'password',autocomplete:'off',spellcheck:'false',value:VIEW.karte.cartoKey||''}),
          h('button',{type:'button',onclick:()=>{
            const feld=$('k-v2-carto-key');if(!feld||!aktiv(getKontext()))return;
            const ok=karteSchluesselWaehlen(feld.value);
            feld.value=VIEW.karte.cartoKey||'';
            const status=$('k-v2-schluessel-herkunft');if(status)status.textContent=karteSchluesselHinweis();
            const c=getKontext();
            if(c.a&&['voyager','shadow','hybrid'].includes(c.modus))wechseln(c,c.modus);
            meldung(ok?'CARTO-Schlüssel aktualisiert.':'CARTO-Schlüsselwahl konnte nicht gespeichert werden.');}},'Übernehmen'),
          h('p',{class:'note',style:'flex-basis:100%'},'Eingabefeld leeren und übernehmen, um die Browserwahl zu entfernen und die Datei zu verwenden.')):null,
        h('p',{class:'note',id:'k-v2-schluessel-herkunft'},karteSchluesselHinweis()),
        h('p',{class:'note'},'Mitte, Zoom, Zentrieren und der 3D-Schalter der SVG-Lagekarte steuern die gemeinsame V2-Ansicht. Die alte 3D-Ansicht bleibt im Standardmodus verfügbar.'),
        h('p',{class:'note'},'3D-Gebäude ab Zoom 15: in Shadow standardmäßig aktiv, in Voyager zunächst aus. Eine manuelle Gebäudewahl gilt für beide Vektorstile bis zum Ende der entsperrten Sitzung. Anbieterhöhen (können geschätzt sein), fehlende oder unplausible Werte bleiben flach. Keine eigene Höhenschätzung.'),
        h('button',{type:'button',id:'k-v2-qualitaet',onclick:qualitaetsbericht},'Qualitätsbericht'),
        h('textarea',{id:'k-v2-qualitaetsbericht',hidden:true,readonly:true,rows:8,'aria-label':'Redigierter Qualitätsbericht',style:'display:none;width:100%;margin-top:8px;'}),
        h('p',null,'Shadow lädt beim Kartenstart mit lokalem Schlüssel. Bei Online-Karten sieht der Anbieter Kartenausschnitt und IP, CARTO zusätzlich den Schlüssel. Attributionen stehen auf der Karte. © OpenStreetMap-Mitwirkende, © CARTO.')));
  }
  function qualitaetsbericht(){
    const c=getKontext(),feld=$('k-v2-qualitaetsbericht');
    if(!aktiv(c)||!c.a||!feld)return;
    const out=['SHADOW / K3 – Qualitätsstichprobe','Modus: '+namen[c.modus],
      'Zoom: '+c.map.getZoom().toFixed(2)+' · Neigung: '+c.map.getPitch().toFixed(1),
      'Bildquelle: '+(KARTE_V2_QUELLEN.bildInfo(c.bildQuelle)?.name||'keine'),
      'Kartenfläche: '+c.el.clientWidth+' × '+c.el.clientHeight+' CSS-Pixel · DPR '+(root.devicePixelRatio||1)+' · Vollbild '+(getVoll()?'ja':'nein'),
      'Status: '+c.status.textContent,
      'Nur Renderfragmente; keine eindeutige Objektzählung oder Sichtbarkeits-/Qualitätsgarantie.'];
    try{
      const d=KARTE_V2_DIAGNOSE.renderDetails(c.map);
      if(d)for(const [k,v] of Object.entries(d))out.push(k+': '+v.layer+' aktive Layer; '+v.fragmente+' Renderfragmente');
      else out.push('Keine eindeutige Vektorquelle.');
      const a=KARTE_V2_DIAGNOSE.adressDetails(c.map);
      if(a){
        out.push('Adressdaten: '+a.geprueft+'/'+a.gesamt+' Gebäudefragmente geprüft; nummerierte Punkte '+a.punkt+', Polygone '+a.polygon+', sonstige '+a.sonstige+'; kind=address '+a.kindAddress);
        for(const [i,l] of a.layer.entries()){
          out.push('Adresslayer '+(i+1)+': Zoom '+l.min+'–'+l.max+', sichtbar '+(l.sichtbar?'ja':'nein')+', Geometriefilter '+(l.geometrieFilter?'ja':'nein')+', kind-Filter '+(l.kindFilter?'ja':'nein')+', Nummernfilter '+(l.nummerFilter?'ja':'nein'));
          const st=l.stil;
          out.push('Adressstil '+(i+1)+': text-color '+st.farbe+' · text-halo-color '+st.halo+' · text-halo-width '+st.haloBreite+' · text-opacity '+st.opazitaet+' · text-size '+st.groesse+' · text-pitch-alignment '+st.neigung);
        }
        for(const [i,l] of a.extrusion.entries())out.push('Extrusionsstil '+(i+1)+': sichtbar '+(l.sichtbar?'ja':'nein')+' · fill-extrusion-color '+l.farbe+' · fill-extrusion-opacity '+l.opazitaet);
      }
      out.push('Kartenressourcen geladen: '+(c.map.areTilesLoaded()?'ja':'nein'));
    }catch(e){out.push('Renderstichprobe nicht auswertbar.');}
    feld.value=out.join('\n');feld.hidden=false;feld.style.display='block';
  }
  return Object.freeze({knoepfe,gebaeudeKnoepfe,neigung,legendeAktualisieren,kameraAnzeige,werkzeugAnzeige,sucheAktualisieren,gruppeAktualisieren,layout,vollWaehlen,ansicht,videoSchliessen,quellenEbeneAbbau});
  }
  root.KARTE_V2_OBERFLAECHE=Object.freeze({erstellen});
})(window);
