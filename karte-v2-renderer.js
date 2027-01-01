/* K2b-2a: lokale Objektlayer. Eingang ausschließlich bereits zugangsgefiltertes
   Rendermodell aus K1. Kein Profilzugriff, kein Anbieterabruf, keine Dispatch-Aktion. */
(function(root){
  'use strict';
  const G=typeof module!=='undefined'&&module.exports?require('./karte-geometrie'):root.KARTE_GEOMETRIE;
  const M=typeof module!=='undefined'&&module.exports?require('./karte-messung'):root.KARTE_MESSUNG;
  const P='shadow-v2-', ids={punkte:P+'punkte',zonen:P+'zonen',kanten:P+'kanten',mess:P+'mess',unsicherheit:P+'unsicherheit',leit:P+'leit',gruppen:P+'gruppen',entwurf:P+'entwurf',meldungen:P+'meldungen'};
  const farben={pin:'#2e9d4f',sichtung:'#d13b2f',person:'#2f7fd1',org:'#7a4fc9',ort:'#8e5bd6',ausgang:'#2e9d4f',standort:'#0f8a8a',zugriff:'#e08a00'};
  const linienfarben=Object.freeze({zone:'#e08a00',kante:'#879fb6',unsicherheit:farben.sichtung,auswahl:'#ffe66a',mess:'#fff'});
  // K3d-2: shared local symbol vocabulary, independent of provider sprites.
  const formen=Object.freeze({person:'kreis',org:'quadrat',ort:'raute',pin:'pin',sichtung:'dreieck',ausgang:'kreuz',standort:'raute',zugriff:'quadrat',sonstige:'kreis'});
  const symbolKat=k=>Object.prototype.hasOwnProperty.call(formen,k)?k:'sonstige';
  const symbolId=k=>P+'icon-'+symbolKat(k);
  const polygon=Object.freeze({
    quadrat:[[-.82,-.82],[.82,-.82],[.82,.82],[-.82,.82]],
    raute:[[0,-1],[1,0],[0,1],[-1,0]],
    pin:[[-.8,-.85],[.8,-.85],[.8,.15],[0,1],[-.8,.15]],
    dreieck:[[0,-1],[.96,.82],[-.96,.82]],
    kreuz:[[-.33,-.95],[.33,-.95],[.33,-.33],[.95,-.33],[.95,.33],[.33,.33],[.33,.95],[-.33,.95],[-.33,.33],[-.95,.33],[-.95,-.33],[-.33,-.33]]
  });
  function innen(form,x,y){
    if(form==='kreis')return x*x+y*y<=.9*.9;
    const p=polygon[form];if(!p)return false;
    let hit=false;
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const [a,b]=p[i],[c,d]=p[j];
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
    }
    return hit;
  }
  // 20 CSS pixels, 2x raster; white contour and 4x coverage sampling.
  function symbolBild(k){
    k=symbolKat(k);const form=formen[k],farbe=farben[k]||'#758696';
    const rgb=[1,3,5].map(i=>parseInt(farbe.slice(i,i+2),16));
    const width=40,height=40,data=new Uint8Array(width*height*4);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      let a=0,fill=0;
      for(const dy of [.25,.75])for(const dx of [.25,.75]){
        const u=(x+dx-20)/18,v=(y+dy-20)/18;
        if(innen(form,u,v)){a++;if(innen(form,u/.76,v/.76))fill++;}
      }
      const i=(y*width+x)*4;
      if(a){for(let c=0;c<3;c++)data[i+c]=Math.round((rgb[c]*fill+255*(a-fill))/a);data[i+3]=Math.round(a*255/4);}
    }
    return {width,height,data};
  }
  const legende=Object.freeze([
    ['personen','Personen',formen.person,farben.person,'person'],
    ['organisationen','Organisationen',formen.org,farben.org,'org'],
    ['orte','Orte',formen.ort,farben.ort,'ort'],
    ['pins','Pins',formen.pin,farben.pin,'pin'],
    ['zonen','Eigene Zonen','zone',linienfarben.zone],
    ['sichtungen','Sichtungen',formen.sichtung,farben.sichtung,'sichtung'],
    ['verbindungen','Verbindungen','linie',linienfarben.kante],
    ['ausgang','Ausgangsorte',formen.ausgang,farben.ausgang,'ausgang'],
    [null,'Sammelmarker (Anzahl sichtbarer Objekte)','ring','#8fbcd4'],
    [null,'Unschärfering','ring',linienfarben.unsicherheit],
    [null,'Auswahl','ring',linienfarben.auswahl],
    [null,'Messung','linie',linienfarben.mess]
  ].map(([filter,name,form,farbe,symbol])=>Object.freeze({filter,name,form,farbe,symbol:symbol||null})));
  const fc=features=>({type:'FeatureCollection',features});
  const gueltig=ll=>Array.isArray(ll)&&ll.length===2&&ll.every(Number.isFinite)&&Math.abs(ll[0])<=85.051129&&Math.abs(ll[1])<=180;
  const xy=ll=>[ll[1],ll[0]];
  const key=x=>x&&typeof x.renderKey==='string'&&x.renderKey.length>0&&typeof x.id==='string';
  const arr=x=>Array.isArray(x)?x:[];
  function feature(x,geometry,extra){
    return {type:'Feature',properties:Object.assign({id:x.id,renderKey:x.renderKey},extra||{}),geometry};
  }
  /* Großkreisring, kontinuierliche Längengrade auch an der Datumsgrenze.
     Im Mercator nicht darstellbare Ringe auslassen, statt Koordinaten zu verfälschen. */
  function ring(ll,r){
    if(!gueltig(ll)||!Number.isFinite(r)||r<=0||r>1000000)return null;
    const rad=Math.PI/180, lat=ll[0]*rad, lon=ll[1], d=r/6371000, p=[];
    for(let i=0;i<64;i++){
      const a=i/64*2*Math.PI, phi=Math.asin(Math.sin(lat)*Math.cos(d)+Math.cos(lat)*Math.sin(d)*Math.cos(a));
      const y=phi/rad, x=lon+Math.atan2(Math.sin(a)*Math.sin(d)*Math.cos(lat),Math.cos(d)-Math.sin(lat)*Math.sin(phi))/rad;
      if(Math.abs(y)>85.051129)return null;
      p.push([x,y]);
    }
    p.push(p[0].slice()); return {type:'Polygon',coordinates:[p]};
  }
  function linie(a,b){
    const c=xy(a),d=xy(b);
    while(d[0]-c[0]>180)d[0]-=360;
    while(d[0]-c[0]<-180)d[0]+=360;
    return {type:'LineString',coordinates:[c,d]};
  }
  const KEINE_MELDUNGEN=fc([]);
  function daten(modell,optionen){
    const m=modell||{}, o=optionen||{}, marker=arr(m.marker), zonen=arr(m.zonen), kanten=arr(m.kanten);
    const counts=new Map();
    for(const x of marker.concat(zonen,kanten))if(key(x))counts.set(x.renderKey,(counts.get(x.renderKey)||0)+1);
    const eindeutig=x=>key(x)&&counts.get(x.renderKey)===1;
    const punkte=[], flaechen=[], verbindungen=[], unsicherheit=[], mess=[], treffer=new Map(), dossier=new Map();
    for(const x of marker){
      if(!eindeutig(x)||!gueltig(x.ll))continue;
      const kat=x.kat==='figur'?(x.typ==='Organisation'?'org':'person'):x.kat;
      const p=feature(x,{type:'Point',coordinates:xy(x.ll)},{kat:String(kat||''),farbe:farben[symbolKat(kat)]||'#758696',symbol:symbolId(kat)});
      punkte.push(p); treffer.set(x.renderKey,{id:x.id,renderKey:x.renderKey,art:'marker',ll:x.ll.slice()});
      if(x.entitaet){if(dossier.has(x.id))dossier.set(x.id,null);else dossier.set(x.id,x.ll);}
      const g=x.kat==='sichtung'&&x.unM?ring(x.ll,x.unM.m):null;
      if(g)unsicherheit.push(feature(x,g));
    }
    for(const z of zonen){
      if(!eindeutig(z))continue;
      // Profile geometries and standalone local zone fixtures use the same
      // validated ring as SVG. Historical/uncertainty rings stay separate.
      if(!G)continue;
      const n=G.normalisieren(z);if(!n.ok)continue;
      const g=G.ring(n.geometrie);
      flaechen.push(feature(z,g));treffer.set(z.renderKey,{id:z.id,renderKey:z.renderKey,art:'zone',ll:n.ll.slice()});
    }
    for(const v of kanten){
      if(!eindeutig(v)||!dossier.get(v.von)||!dossier.get(v.nach))continue;
      verbindungen.push(feature(v,linie(dossier.get(v.von),dossier.get(v.nach))));
      treffer.set(v.renderKey,{id:v.id,renderKey:v.renderKey,art:'verbindung'});
    }
    if(o.messung&&M){
      for(const geometry of M.renderGeometrien(o.messung))mess.push({type:'Feature',properties:{},geometry});
    }else{
      const mp=arr(o.mess).slice(0,2).filter(gueltig);
      mp.forEach(ll=>mess.push({type:'Feature',properties:{},geometry:{type:'Point',coordinates:xy(ll)}}));
      if(mp.length===2)mess.push({type:'Feature',properties:{},geometry:linie(mp[0],mp[1])});
    }
    const entwurf=[];
    const v=o.entwurf;
    if(v&&G){
      const n=v.form?G.normalisieren(v.form):null;
      if(n?.ok)entwurf.push({type:'Feature',properties:{},geometry:G.ring(n.geometrie)});
      for(const ll of arr(v.punkte).slice(0,G.grenzen.MAXPTS).filter(gueltig))
        entwurf.push({type:'Feature',properties:{},geometry:{type:'Point',coordinates:xy(ll)}});
    }
    return {quellen:{punkte:fc(punkte),zonen:fc(flaechen),kanten:fc(verbindungen),mess:fc(mess),unsicherheit:fc(unsicherheit),leit:fc([]),gruppen:fc([]),entwurf:fc(entwurf),
      // Foreign reports: an already checked collection from meldungen-karte.js.
      // Passed by reference (identity avoids comparing large outlines).
      meldungen:o.meldungen?.type==='FeatureCollection'&&Array.isArray(o.meldungen.features)?o.meldungen:KEINE_MELDUNGEN},treffer};
  }
  // Fixed local bitmap labels: no glyph service, no dynamic sprite cache.
  // Exact counts are in the accessible member list; large badges use bands.
  const gruppenLabels=Object.freeze(['2','3','4','5','6','7','8','9','10+','100+','1k+']);
  const glyph=Object.freeze({
    '0':['111','101','101','101','111'],'1':['010','110','010','010','111'],
    '2':['111','001','111','100','111'],'3':['111','001','111','001','111'],
    '4':['101','101','111','001','001'],'5':['111','100','111','001','111'],
    '6':['111','100','111','101','111'],'7':['111','001','010','010','010'],
    '8':['111','101','111','101','111'],'9':['111','101','111','001','111'],
    '+':['000','010','111','010','000'],'k':['100','101','110','101','101']
  });
  const gruppenSymbol=n=>P+'gruppe-'+(n<10?String(n):n<100?'10+':n<1000?'100+':'1k+');
  function gruppenBild(label){
    const width=48,height=48,data=new Uint8Array(width*height*4);
    const pixel=(x,y,r,g,b)=>{if(x<0||y<0||x>=width||y>=height)return;data.set([r,g,b,255],(y*width+x)*4);};
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const d=Math.hypot(x-23.5,y-23.5);
      if(d<=23)pixel(x,y,...(d>20?[225,240,250]:[32,72,99]));
    }
    const scale=label.length===1?4:label.length<=3?3:2;
    const left=Math.floor((width-(label.length*4-1)*scale)/2),top=Math.floor((height-5*scale)/2);
    [...label].forEach((ch,i)=>glyph[ch].forEach((line,y)=>[...line].forEach((v,x)=>{
      if(v==='1')for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++)pixel(left+(i*4+x)*scale+dx,top+y*scale+dy,255,255,255);
    })));
    return {width,height,data};
  }
  /* K3f-3: circle layout in screen space; only the displayed point source
     changes. Geographic hit registry, measurements, edges and rings stay true.
     Recompute during camera movement at a bounded rate, and exactly on
     moveend/resize. No change to the authoritative geographic snapshot. */
  function entflechten(quellen,map){
    const original=quellen.punkte.features;
    if(original.length<2||typeof map.project!=='function'||typeof map.unproject!=='function'||typeof map.getCanvas!=='function')return quellen;
    const canvas=map.getCanvas(),w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return quellen;
    const mitte=map.getCenter().lng, abstand=20;
    const weltkopien=typeof map.getRenderWorldCopies!=='function'||map.getRenderWorldCopies();
    const proj=original.map((f,i)=>{
      const [lon,lat]=f.geometry.coordinates;
      const p=map.project([weltkopien?lon+360*Math.round((mitte-lon)/360):lon,lat]);
      return {i,f,x:p.x,y:p.y};
    }).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=-30&&p.y>=-30&&p.x<=w+30&&p.y<=h+30);
    // Complete-link local groups: every pair must overlap. Stable order.
    proj.sort((a,b)=>a.x-b.x||a.y-b.y||(a.f.properties.renderKey<b.f.properties.renderKey?-1:a.f.properties.renderKey>b.f.properties.renderKey?1:0));
    const gruppen=[],grid=new Map(),grenzen=new Map();
    for(const p of proj){
      const gx=Math.floor(p.x/abstand),gy=Math.floor(p.y/abstand);
      let g=null,best=Infinity;
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
        for(const candidate of grid.get((gx+dx)+':'+(gy+dy))||[]){
          const dist=Math.hypot(p.x-candidate[0].x,p.y-candidate[0].y);
          const b=grenzen.get(candidate);
          const passt=candidate.length<6?candidate.every(q=>Math.hypot(p.x-q.x,p.y-q.y)<abstand):
            Math.hypot(Math.max(b.maxX,p.x)-Math.min(b.minX,p.x),Math.max(b.maxY,p.y)-Math.min(b.minY,p.y))<abstand;
          if(dist<best&&passt){g=candidate;best=dist;}
        }
      }
      if(g){g.push(p);const b=grenzen.get(g);b.minX=Math.min(b.minX,p.x);b.maxX=Math.max(b.maxX,p.x);b.minY=Math.min(b.minY,p.y);b.maxY=Math.max(b.maxY,p.y);}
      else{
        g=[p];gruppen.push(g);grenzen.set(g,{minX:p.x,maxX:p.x,minY:p.y,maxY:p.y});
        const key=gx+':'+gy;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(g);
      }
    }
    // Anchor the CSS-pixel lattice to a fixed geographic projection rather
    // than the viewport. A flat pan translates both the objects and lattice;
    // only cells entering/leaving the viewport need membership changes.
    // Pitch/rotation/zoom can still change the projected layout.
    function raster(){
      const pitch=28,anker=map.project([0,0]),cells=new Map();
      function achse(a,extent){
        // Keep lattice centers on screen (merge only the outer partial
        // cells); clamping individual centers would create overlapping hits.
        // Fall back to the centered lattice for a non-finite projection.
        const origin=Number.isFinite(a)?a:(extent-Math.floor(extent/pitch)*pitch)/2;
        const phase=((origin+pitch/2)%pitch+pitch)%pitch;
        const min=Math.ceil(-phase/pitch),max=Math.floor((extent-phase)/pitch);
        if(min>max)return {index:()=>0,mitte:()=>extent/2};
        return {index:v=>Math.max(min,Math.min(max,Math.floor((v-phase)/pitch+.5+1e-8))),
          mitte:i=>phase+i*pitch};
      }
      const ax=achse(anker?.x,w),ay=achse(anker?.y,h);
      for(const p of proj){
        // Counts and selectable members remain exactly the visible objects.
        // Offscreen-only objects must not become artificial on-screen hits.
        if(p.x<0||p.y<0||p.x>w||p.y>h)continue;
        const ix=ax.index(p.x),iy=ay.index(p.y),k=ix+':'+iy;
        if(!cells.has(k))cells.set(k,{x:ax.mitte(ix),y:ay.mitte(iy),member:[]});
        cells.get(k).member.push(p);
      }
      const punkte=[],leit=[],gruppen=[],gruppenMitglieder=new Map();
      // Keep isolated singletons at their true geographic positions, even
      // when a remote dense patch triggers the raster layout. Reserve the
      // centers of all other occupied cells and already accepted positions.
      const belegteZellen=new Map(cells),platz=new Map();
      for(const [k,c] of cells){
        if(c.member.length!==1)continue;
        const p=c.member[0],ij=k.split(':').map(Number);
        let frei=true;
        for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){
          const nach=(ij[0]+dx)+':'+(ij[1]+dy);if(nach===k)continue;
          const b=platz.get(nach)||belegteZellen.get(nach);
          if(b&&Math.hypot(p.x-b.x,p.y-b.y)<24)frei=false;
        }
        if(frei)platz.set(k,{x:p.x,y:p.y});
      }
      for(const [k,c] of cells){
        const member=c.member.sort((a,b)=>a.f.properties.renderKey<b.f.properties.renderKey?-1:a.f.properties.renderKey>b.f.properties.renderKey?1:0);
        const ziel=platz.get(k)||c;
        const q=map.unproject([Math.max(0,Math.min(w,ziel.x)),Math.max(0,Math.min(h,ziel.y))]);
        const ll=[q.lat,weltkopien?((q.lng+180)%360+360)%360-180:q.lng];
        const coord=platz.has(k)?member[0].f.geometry.coordinates:gueltig(ll)?xy(ll):member[0].f.geometry.coordinates;
        if(member.length===1){
          const p=member[0],trueLL=[p.f.geometry.coordinates[1],p.f.geometry.coordinates[0]];
          punkte.push({...p.f,geometry:{type:'Point',coordinates:coord}});
          if(!platz.has(k)&&Math.hypot(p.x-c.x,p.y-c.y)>0.1&&gueltig(ll))leit.push({type:'Feature',properties:{},geometry:linie(trueLL,ll)},
            {type:'Feature',properties:{},geometry:{type:'Point',coordinates:xy(trueLL)}});
        }else{
          // This layout-local key is only a lookup handle. The adapter
          // substitutes a collision-free, lifetime-local token before any
          // GeoJSON goes to MapLibre's worker.
          const key='r'+k;
          gruppenMitglieder.set(key,member.map(p=>p.f.properties.renderKey));
          gruppen.push({type:'Feature',properties:{gruppenKey:key,anzahl:member.length,symbol:gruppenSymbol(member.length)},geometry:{type:'Point',coordinates:coord}});
        }
      }
      return {...quellen,punkte:fc(punkte),leit:fc(leit),gruppen:fc(gruppen),gruppenMitglieder};
    }
    if(gruppen.some(g=>g.length>5))return raster();
    const punkte=original.slice(),leit=[],positionen=[];
    for(const g of gruppen){
      if(g.length<2){positionen.push({x:g[0].x,y:g[0].y,g});continue;}
      g.sort((a,b)=>a.f.properties.renderKey<b.f.properties.renderKey?-1:a.f.properties.renderKey>b.f.properties.renderKey?1:0);
      let cx=g.reduce((s,p)=>s+p.x,0)/g.length,cy=g.reduce((s,p)=>s+p.y,0)/g.length;
      const radius=Math.max(24,15+2*g.length,28/(2*Math.sin(Math.PI/g.length)));
      // Keep a fully visible group's ring inside the viewport if it fits.
      // Never pull an entirely offscreen group into view.
      const rand=radius+13;
      if(g.every(p=>p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h)&&2*rand<=w&&2*rand<=h){
        cx=Math.max(rand,Math.min(w-rand,cx));
        cy=Math.max(rand,Math.min(h-rand,cy));
      }
      // Pairs spread perpendicular to their original axis.
      const dx=g[1].x-g[0].x,dy=g[1].y-g[0].y;
      const start=g.length===2&&Math.hypot(dx,dy)>0.01?Math.atan2(dy,dx)-Math.PI/2:-Math.PI/2;
      const ziele=g.map((p,i)=>{
        const a=start+2*Math.PI*i/g.length;
        const q=map.unproject([cx+radius*Math.cos(a),cy+radius*Math.sin(a)]);
        const lon=weltkopien?((q.lng+180)%360+360)%360-180:q.lng;
        return [q.lat,lon];
      });
      // Very high pitch / projection horizon can produce invalid targets:
      // retain the original geography rather than invent a display position.
      if(ziele.some(ll=>!gueltig(ll))){for(const p of g)positionen.push({x:p.x,y:p.y,g});continue;}
      g.forEach((p,i)=>{
        const ll=ziele[i],trueLL=[p.f.geometry.coordinates[1],p.f.geometry.coordinates[0]];
        punkte[p.i]={...p.f,geometry:{type:'Point',coordinates:xy(ll)}};
        const a=start+2*Math.PI*i/g.length;positionen.push({x:cx+radius*Math.cos(a),y:cy+radius*Math.sin(a),g});
        leit.push({type:'Feature',properties:{},geometry:linie(trueLL,ll)},
          {type:'Feature',properties:{},geometry:{type:'Point',coordinates:xy(trueLL)}});
      });
    }
    // Two individually valid fans can still overlap each other. Detect
    // inter-group display collisions in a bounded neighbor grid.
    const belegung=new Map();
    for(const p of positionen){
      const ix=Math.floor(p.x/abstand),iy=Math.floor(p.y/abstand);
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)
        if((belegung.get((ix+dx)+':'+(iy+dy))||[]).some(q=>q.g!==p.g&&Math.hypot(q.x-p.x,q.y-p.y)<abstand-1e-6))return raster();
      const k=ix+':'+iy;if(!belegung.has(k))belegung.set(k,[]);belegung.get(k).push(p);
    }
    return leit.length?{...quellen,punkte:fc(punkte),leit:fc(leit)}:quellen;
  }
  // Reports lie below every own object. They are neither pins nor zones and
  // never enter the hit registry. Property s: 0 no level, 1 minor .. 4 extreme.
  const meldungsfarbe=['match',['get','s'],4,'#d13b2f',3,'#e0a030',2,'#5b8fc0','#8a98a5'];
  const layer=[
    {id:P+'meldung-flaeche',type:'fill',source:ids.meldungen,filter:['!=',['geometry-type'],'Point'],paint:{'fill-color':meldungsfarbe,'fill-opacity':['case',['get','alt'],.05,.13]}},
    {id:P+'meldung-rand',type:'line',source:ids.meldungen,filter:['!=',['geometry-type'],'Point'],paint:{'line-color':meldungsfarbe,'line-width':1.2,'line-opacity':['case',['get','alt'],.4,.8]}},
    {id:P+'meldung-punkt',type:'circle',source:ids.meldungen,filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':['+',5,['get','s']],'circle-color':meldungsfarbe,'circle-opacity':['case',['get','alt'],.12,.35],'circle-stroke-width':1.5,'circle-stroke-color':meldungsfarbe,'circle-stroke-opacity':['case',['get','alt'],.5,1]}},
    {id:P+'zone-fill',type:'fill',source:ids.zonen,paint:{'fill-color':linienfarben.zone,'fill-opacity':0.18}},
    {id:P+'zone-line',type:'line',source:ids.zonen,paint:{'line-color':linienfarben.zone,'line-width':2,'line-dasharray':[3,2]}},
    {id:P+'unsicherheit-line',type:'line',source:ids.unsicherheit,paint:{'line-color':linienfarben.unsicherheit,'line-width':2,'line-dasharray':[2,2]}},
    {id:P+'kante',type:'line',source:ids.kanten,paint:{'line-color':linienfarben.kante,'line-width':3}},
    {id:P+'mess-fill',type:'fill',source:ids.mess,filter:['==',['geometry-type'],'Polygon'],paint:{'fill-color':linienfarben.mess,'fill-opacity':.10}},
    {id:P+'mess-ring',type:'line',source:ids.mess,filter:['==',['geometry-type'],'Polygon'],paint:{'line-color':linienfarben.mess,'line-width':2,'line-dasharray':[2,2]}},
    {id:P+'mess-line',type:'line',source:ids.mess,filter:['==',['geometry-type'],'LineString'],paint:{'line-color':linienfarben.mess,'line-width':3}},
    {id:P+'mess-point',type:'circle',source:ids.mess,filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':5,'circle-color':linienfarben.mess,'circle-stroke-width':2,'circle-stroke-color':'#101820'}},
    {id:P+'entwurf-fill',type:'fill',source:ids.entwurf,filter:['==',['geometry-type'],'Polygon'],paint:{'fill-color':'#75d9e8','fill-opacity':.14}},
    {id:P+'entwurf-line',type:'line',source:ids.entwurf,filter:['==',['geometry-type'],'Polygon'],paint:{'line-color':'#75d9e8','line-width':2,'line-dasharray':[2,2]}},
    {id:P+'entwurf-punkt',type:'circle',source:ids.entwurf,filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':5,'circle-color':'#75d9e8','circle-stroke-width':2,'circle-stroke-color':'#101820'}},
    {id:P+'auswahl-zone',type:'line',source:ids.zonen,filter:['==',['get','renderKey'],''],paint:{'line-color':linienfarben.auswahl,'line-width':4}},
    {id:P+'auswahl-kante',type:'line',source:ids.kanten,filter:['==',['get','renderKey'],''],paint:{'line-color':linienfarben.auswahl,'line-width':5}},
    {id:P+'leit-kontur',type:'line',source:ids.leit,filter:['==',['geometry-type'],'LineString'],paint:{'line-color':'#101820','line-width':3,'line-opacity':.8}},
    {id:P+'leit-line',type:'line',source:ids.leit,filter:['==',['geometry-type'],'LineString'],paint:{'line-color':'#b8c5ce','line-width':1.25}},
    {id:P+'leit-punkt',type:'circle',source:ids.leit,filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':2.5,'circle-color':'#b8c5ce','circle-stroke-width':1,'circle-stroke-color':'#101820'}},
    {id:P+'auswahl',type:'circle',source:ids.punkte,filter:['==',['get','renderKey'],''],paint:{'circle-radius':13,'circle-color':linienfarben.auswahl,'circle-stroke-width':2,'circle-stroke-color':'#fff'}},
    {id:P+'punkt',type:'symbol',source:ids.punkte,layout:{'icon-image':['get','symbol'],'icon-allow-overlap':true,'icon-ignore-placement':true,'icon-pitch-alignment':'viewport','icon-rotation-alignment':'viewport'}},
    {id:P+'gruppe',type:'symbol',source:ids.gruppen,layout:{'icon-image':['get','symbol'],'icon-allow-overlap':true,'icon-ignore-placement':true,'icon-pitch-alignment':'viewport','icon-rotation-alignment':'viewport'}}
  ];
  // Sub-millimetre tolerance only for camera-derived display geometry, never
  // for authoritative object changes. Compare against the last sent source
  // (not the last computed frame), so small differences cannot accumulate.
  const layoutToleranz=1e-9;
  function koordinatenGleich(a,b){
    if(a===b)return true;
    if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>koordinatenGleich(v,b[i]));
    return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=layoutToleranz;
  }
  function quelleGleich(a,b,layout){
    if(a===b)return true;
    if(!layout)return JSON.stringify(a)===JSON.stringify(b);
    if(a.features.length!==b.features.length)return false;
    return a.features.every((f,i)=>{
      const g=b.features[i];
      return f===g||(f.geometry.type===g.geometry.type&&
        (f.properties===g.properties||JSON.stringify(f.properties)===JSON.stringify(g.properties))&&
        koordinatenGleich(f.geometry.coordinates,g.geometry.coordinates));
    });
  }
  function adapter(map,optionen){
    const o=optionen||{};let aktiv=true, snapshot=daten(null), anzeige=snapshot.quellen, auswahl=null, installiert=false, markiert=undefined;
    let letzteBewegung=-Infinity,fehlerhaft=false,meldungenDefekt=null,punktBasis=snapshot.quellen.punkte;
    const eigeneQuellen=new Set(Object.values(ids));
    const bildIds=Object.keys(formen).map(symbolId).concat(gruppenLabels.map(l=>P+'gruppe-'+l));
    let gruppenIndex=new Map(),gruppenSignaturen=new Map(),gruppenSeq=0,punktIndex=new Set();
    function vorbereiten(layout){
      const index=new Map(),signaturen=new Map();
      const features=layout.gruppen.features.map(f=>{
        const keys=layout.gruppenMitglieder?.get(f.properties.gruppenKey);
        if(!keys||keys.length!==f.properties.anzahl)throw Error('invalid group membership');
        // Compare exact canonical membership locally; never hash or recycle
        // a token for a different group, even after filtering/worker lag.
        const sig=JSON.stringify(keys);
        let token=gruppenSignaturen.get(sig);
        if(!token){
          if(gruppenSeq>=Number.MAX_SAFE_INTEGER)throw Error('group sequence exhausted');
          token='g'+(++gruppenSeq).toString(36);
        }
        if(index.has(token))throw Error('duplicate group membership');
        index.set(token,keys);signaturen.set(sig,token);
        return {...f,properties:{...f.properties,gruppenKey:token}};
      });
      const {gruppenMitglieder,...quellen}=layout;
      return {quellen:{...quellen,gruppen:fc(features)},index,signaturen};
    }
    function indexieren(v){
      gruppenIndex=v?.index||new Map();gruppenSignaturen=v?.signaturen||new Map();
      punktIndex=new Set(anzeige.punkte.features.map(f=>f.properties.renderKey));
    }
    function gruppe(k){
      if(!aktiv||!installiert||!gruppenIndex.has(k))return null;
      const keys=gruppenIndex.get(k),mitglieder=keys.map(key=>snapshot.treffer.get(key));
      if(mitglieder.some(h=>!h||h.art!=='marker'))return null;
      return {art:'gruppe',gruppenKey:k,anzahl:mitglieder.length,mitglieder:mitglieder.map(h=>({...h,ll:h.ll.slice()}))};
    }
    const bewegungsIntervall=100; // at most 10 local point-layout updates/s while moving
    /* MapLibre BoxZoom unterdrückt auch einen stationären Shift-Klick (mouseupWindow).
       Shift ist im K1-Klickvertrag reserviert; die übrigen Kameragesten bleiben unverändert. */
    const boxZoomWarAktiv=!!map.boxZoom?.isEnabled();
    if(boxZoomWarAktiv)map.boxZoom.disable();
    const fehler=(phase='layer',e)=>{
      if(!aktiv||fehlerhaft)return;
      fehlerhaft=true;installiert=false;
      if(typeof o.onError==='function')o.onError('Eigene Kartenlayer konnten nicht aufgebaut werden.',phase,e);
    };
    // The report layer may fail on its own, synchronously or in the worker.
    // It is emptied and reported, and recovers with the next changed data.
    function meldungenMelden(gut){if(typeof o.onMeldungen==='function')o.onMeldungen(gut);}
    function meldungenAus(daten){
      meldungenDefekt=daten;anzeige.meldungen=KEINE_MELDUNGEN;
      try{map.getSource(ids.meldungen)?.setData(KEINE_MELDUNGEN);}catch(x){}
      meldungenMelden(false);
    }
    function meldungenSetzen(neu){
      const erholt=meldungenDefekt&&neu!==KEINE_MELDUNGEN;
      try{map.getSource(ids.meldungen).setData(neu);}catch(x){meldungenAus(neu);return;}
      anzeige.meldungen=neu;
      if(erholt){meldungenDefekt=null;meldungenMelden(true);}
    }
    function meldungenAufbauen(daten){
      const quelle=d=>map.addSource(ids.meldungen,{type:'geojson',data:d,tolerance:1.5}); // coarser display outline for foreign areas only
      try{quelle(daten);}
      catch(x){
        try{if(map.getSource(ids.meldungen))map.getSource(ids.meldungen).setData(KEINE_MELDUNGEN);else quelle(KEINE_MELDUNGEN);}catch(y){}
        meldungenAus(daten);
      }
    }
    function quellFehler(e){
      // Exact local IDs, not the shared shadow-v2 prefix of imagery/hybrid.
      if(!aktiv||!installiert||!eigeneQuellen.has(e?.sourceId))return;
      // A defect in foreign report data only drops that layer's content;
      // it must never take down the map with the user's own objects.
      if(e.sourceId===ids.meldungen){
        if(anzeige.meldungen!==KEINE_MELDUNGEN)meldungenAus(anzeige.meldungen);
        return;
      }
      fehler('source',e.error);
    }
    function markieren(){
      if(!installiert||markiert===auswahl)return;
      for(const id of ['auswahl','auswahl-zone','auswahl-kante']){
        map.setFilter(P+id,['==',['get','renderKey'],auswahl||'']);
        if(fehlerhaft)return;
      }
      markiert=auswahl;
    }
    function installieren(){
      if(!aktiv||fehlerhaft)return;
      installiert=false;markiert=undefined;letzteBewegung=-Infinity;
      /* Keine fremden Layer oder Quellen mit kollidierenden Kennungen verändern. */
      if(Object.values(ids).some(id=>map.getSource(id))||layer.some(l=>map.getLayer(l.id))||bildIds.some(id=>map.hasImage(id))){fehler();return;}
      try{
        for(const k of Object.keys(formen))map.addImage(symbolId(k),symbolBild(k),{pixelRatio:2});
        for(const label of gruppenLabels)map.addImage(P+'gruppe-'+label,gruppenBild(label),{pixelRatio:2});
        const v=vorbereiten(entflechten(snapshot.quellen,map));
        anzeige=v.quellen;punktBasis=snapshot.quellen.punkte;indexieren(v);
        for(const [k,id] of Object.entries(ids))if(k!=='meldungen')map.addSource(id,{type:'geojson',data:anzeige[k]});else{meldungenAufbauen(anzeige[k]);if(!meldungenDefekt)meldungenMelden(true);}
        for(const l of layer){
          if(l.source!==ids.meldungen)map.addLayer(JSON.parse(JSON.stringify(l)));
          else try{map.addLayer(JSON.parse(JSON.stringify(l)));}catch(x){if(anzeige.meldungen!==KEINE_MELDUNGEN)meldungenAus(anzeige.meldungen);}
        }
        installiert=true;markieren();
        if(aktiv&&!fehlerhaft&&installiert&&typeof o.onReadinessChange==='function')o.onReadinessChange(true);
      }catch(e){fehler('layer',e);}
    }
    function setData(modell,opts){
      if(!aktiv||fehlerhaft)return;
      snapshot=daten(modell,opts);
      if(meldungenDefekt&&snapshot.quellen.meldungen===meldungenDefekt)snapshot.quellen.meldungen=KEINE_MELDUNGEN;
      else if(meldungenDefekt&&!snapshot.quellen.meldungen.features.length){meldungenDefekt=null;meldungenMelden(true);}
      // The hit registry always reflects the new authorized model immediately.
      // Only changed GeoJSON sources need a worker update; selection and tool
      // changes must not invalidate unchanged rendered symbols.
      if(!snapshot.treffer.has(auswahl))auswahl=null;
      aktualisieren();
    }
    function aktualisieren(nurPunkte=false){
      if(!aktiv||!installiert)return;
      try{
        const v=vorbereiten(entflechten(snapshot.quellen,map)),neu=v.quellen;
        const keys=nurPunkte===true?['punkte','leit','gruppen']:Object.keys(ids);
        const gleicheBasis=quelleGleich(punktBasis,snapshot.quellen.punkte,false);
        for(const k of keys){
          const layout=gleicheBasis&&(k==='punkte'||k==='leit'||k==='gruppen');
          if(!quelleGleich(anzeige[k],neu[k],layout)){
            if(k==='meldungen'){meldungenSetzen(neu[k]);continue;}
            map.getSource(ids[k]).setData(neu[k]);
            if(fehlerhaft)return;
            anzeige[k]=neu[k];
          }
          if(fehlerhaft)return;
        }
        punktBasis=snapshot.quellen.punkte;indexieren(v);
        if(nurPunkte!==true)markieren();
      }catch(e){fehler('update',e);}
    }
    function bewegung(){
      if(!aktiv||!installiert||snapshot.quellen.punkte.features.length<2||map.isMoving?.()!==true)return;
      const jetzt=performance.now();
      if(jetzt-letzteBewegung<bewegungsIntervall)return;
      letzteBewegung=jetzt;aktualisieren(true);
    }
    function bewegungEnde(){
      letzteBewegung=-Infinity;aktualisieren();
    }
    function setSelection(k){
      if(!aktiv||fehlerhaft)return false;
      auswahl=snapshot.treffer.has(k)?k:null;
      try{markieren();}catch(e){fehler('update',e);}
      return !fehlerhaft&&auswahl!==null;
    }
    function trefferauskunft(p){
      if(!aktiv||!installiert)return {treffer:null};
      const g=map.queryRenderedFeatures(p,{layers:[P+'gruppe']});
      if(g.length){const t=gruppe(g[0].properties.gruppenKey);return {treffer:t,blockiert:!t};}
      const groups=[P+'punkt',P+'kante',P+'zone-fill'];
      for(const id of groups){
        const hits=map.queryRenderedFeatures(p,{layers:[id]});
        for(const f of hits){
          const h=snapshot.treffer.get(f.properties.renderKey);
          if(h&&(h.art!=='marker'||punktIndex.has(h.renderKey)))return {treffer:Object.assign({},h,h.ll?{ll:h.ll.slice()}:{} )};
        }
        if(id===P+'punkt'&&hits.length)return {treffer:null,blockiert:true};
      }
      return {treffer:null};
    }
    function hitTest(p){return trefferauskunft(p).treffer;}
    // Reports at a position, points first; own objects always take precedence.
    function meldungenBei(p){
      if(!aktiv||!installiert||!anzeige.meldungen.features.length||!map.getLayer(P+'meldung-punkt')||!map.getLayer(P+'meldung-flaeche'))return [];
      const f=map.queryRenderedFeatures([[p.x-5,p.y-5],[p.x+5,p.y+5]],{layers:[P+'meldung-punkt']})
        .concat(map.queryRenderedFeatures(p,{layers:[P+'meldung-flaeche']}));
      return [...new Set(f.map(x=>x.properties.k))];
    }
    function click(e){
      if(!aktiv||!installiert||typeof o.onClick!=='function')return;
      const ev=e.originalEvent,t=trefferauskunft(e.point);
      if(t.blockiert)return;
      const m=t.treffer?[]:meldungenBei(e.point);
      o.onClick({ll:[e.lngLat.lat,e.lngLat.lng],treffer:t.treffer,mehr:!!(ev&&(ev.shiftKey||ev.ctrlKey||ev.metaKey)),...(m.length?{meldungen:m}:{})});
    }
    function stilwechsel(stil){
      if(!aktiv||fehlerhaft)return;installiert=false;
      if(typeof o.onReadinessChange==='function')o.onReadinessChange(false);
      map.setStyle(stil,{diff:false});
    }
    map.on('style.load',installieren);map.on('error',quellFehler);map.on('click',click);map.on('move',bewegung);map.on('moveend',bewegungEnde);map.on('resize',bewegungEnde);
    // Only the controller's verified, unchanged parked local style may
    // install immediately despite dirty source-removal bookkeeping.
    if(o.installNow===true||map.isStyleLoaded())installieren();
    return {setData,setSelection,hitTest,gruppe,setStyle:stilwechsel,
      camera:()=>aktiv?{center:map.getCenter().toArray(),zoom:map.getZoom(),pitch:map.getPitch(),bearing:map.getBearing()}:null,
      project:ll=>aktiv&&gueltig(ll)?map.project(xy(ll)):null,
      unproject:p=>{if(!aktiv)return null;const q=map.unproject(p).wrap();return [q.lat,q.lng];},
      resize:()=>{if(aktiv)map.resize();},
      flyTo:opts=>{if(aktiv)map.flyTo(opts);},
      ready:()=>aktiv&&installiert,
      unmount:()=>{if(!aktiv)return;aktiv=false;map.off('style.load',installieren);map.off('error',quellFehler);map.off('click',click);map.off('move',bewegung);map.off('moveend',bewegungEnde);map.off('resize',bewegungEnde);if(boxZoomWarAktiv)map.boxZoom.enable();if(installiert){for(const l of layer.slice().reverse())if(map.getLayer(l.id))map.removeLayer(l.id);for(const id of Object.values(ids))if(map.getSource(id))map.removeSource(id);for(const id of bildIds)if(map.hasImage(id))map.removeImage(id);}snapshot=daten(null);anzeige=snapshot.quellen;punktBasis=snapshot.quellen.punkte;indexieren();auswahl=null;markiert=undefined;installiert=false;}
    };
  }
  const api=Object.freeze({daten,adapter,legende,symbolBild,entflechten,quellenIds:Object.freeze(Object.values(ids))});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.KARTE_V2_RENDERER=api;
})(typeof globalThis!=='undefined'?globalThis:this);
