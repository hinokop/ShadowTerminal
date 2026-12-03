'use strict';
const assert=require('node:assert/strict');
const {run}=require('./_geospatial-k2-anbindung');
// Preserve the specific regression from N1b: the SVG renderer must not
// mutate a shared authoritative snapshot used by the V2 renderer.
run('N1b SVG-Modellvertrag',async({p,f,ready,anfragen,bildAnfragen,wetterAnfragen})=>{
  const result=await p.evaluate(pinId=>{
    const pin=PROFIL.pins.find(x=>x.id===pinId);
    if(!pin)throw Error('missing linked fixture');
    if(!KARTE_V2_DEV.kameraSetzen(pin.ll[0],pin.ll[1],16.5,false))throw Error('fixture camera not set');
    const ids=[];
    for(let i=0;i<45;i++){
      const id='PIN-'+(900+i);ids.push(id);
      PROFIL.pins.push({id,name:'Dichte Probe '+i,ll:pin.ll.slice(),zwecke:[],umgebung:{},notiz:'',t:nowIso()});
    }
    const model=karteRenderModell(),before=JSON.stringify(model);
    zeichneKarte($('k-svg'),model);
    return {unchanged:JSON.stringify(model)===before,all:ids.every(id=>model.marker.some(m=>m.id===id))};
  },f.pin);
  assert.deepEqual(result,{unchanged:true,all:true},'SVG rendering preserves the shared authoritative model');
  const shapes=await p.evaluate(()=>{
    const G=KARTE_GEOMETRIE,P=karteProj(),K=VIEW.karte;
    const old=PROFIL.zonen,oldLayer=K.ebenen.zonen;
    const f=[
      {id:'ZO-9101',name:'Rechteckprobe',ll:[0,0],geometrie:{v:1,typ:'rechteck',ecken:[[K.lat-.0005,K.lon-.0005],[K.lat+.0005,K.lon+.0005]]}},
      {id:'ZO-9102',name:'Polygonprobe',ll:[0,0],geometrie:{v:1,typ:'polygon',punkte:[[K.lat-.0005,K.lon-.0005],[K.lat-.0005,K.lon+.0005],[K.lat+.0005,K.lon]]}},
      {id:'ZO-9103',name:'Ungültig',ll:[K.lat,K.lon],r:'200'}
    ];
    try{
      K.ebenen.zonen=true;PROFIL.zonen=old.concat(f);
      const before=JSON.stringify(PROFIL.zonen),model=karteRenderModell(),snapshot=JSON.stringify(model);
      zeichneKarte($('k-svg'),model);
      const exact=f.slice(0,2).every(z=>{
        const n=G.normalisieren(z),p=G.ring(n.geometrie).coordinates[0].map(([lon,lat],i)=>(i?'L':'M')+P.px(lon)+' '+P.py(lat)).join(' ')+' Z';
        const group=[...document.querySelectorAll('.k-zone')].find(x=>x.getAttribute('data-id')===z.id);
        return group?.querySelector('.k-zone-fl')?.getAttribute('d')===p&&group?.querySelector('.k-zone-hit')?.getAttribute('d')===p;
      });
      const invalid=!model.zonen.some(z=>z.id===f[2].id)&&![...document.querySelectorAll('.k-zone')].some(x=>x.getAttribute('data-id')===f[2].id);
      const frame=karte3dDaten(model);
      const frameExact=f.slice(0,2).every(z=>{
        const x=frame.zonen.find(y=>y.id===z.id),n=G.normalisieren(z);
        return x?.profil===true&&!('r' in x)&&!('dossier' in x)&&!('notiz' in x)&&
          JSON.stringify(x.geometrie)===JSON.stringify(n.geometrie)&&JSON.stringify(x.ll)===JSON.stringify(n.ll);
      })&&!frame.zonen.some(x=>x.id===f[2].id);
      const intact=JSON.stringify(model)===snapshot;
      model.zonen.find(z=>z.id===f[0].id).geometrie.ecken[0][0]=0;
      const detached=JSON.stringify(PROFIL.zonen)===before;
      const tx=eigeneZoneText(f[0]),invalidText=eigeneZoneText(f[2]);
      const text=tx.includes('Form: Rechteck')&&tx.includes('Referenzpunkt:')&&tx.includes('Fläche:')&&tx.includes('Umfang:')&&tx.includes('Ecken (SW, NO):')&&!tx.includes('Radius:')&&invalidText.includes('Nicht darstellbar')&&!invalidText.includes('undefined');
      const warning=zoneNichtDarstellbarHinweis()?.textContent.includes(f[2].id);
      const large={ll:[0,0],geometrie:{v:1,typ:'rechteck',ecken:[[49,8],[51,11]]}};
      const camera=karteZoneKamera(large,KW,KH,256,1.6,19);
      const oldCamera={lat:K.lat,lon:K.lon,zoom:K.zoom};
      Object.assign(K,camera);
      const ring=karteZonenPfad(large,karteProj());
      const fits=ring.xmin>=0&&ring.ymin>=0&&ring.xmax<=KW&&ring.ymax<=KH&&camera.zoom<8;
      Object.assign(K,oldCamera);
      K.ebenen.zonen=false;
      const filtered=!karteRenderModell().zonen.length;
      return {exact,invalid,intact,detached,filtered,text,warning,fits,frameExact};
    }finally{PROFIL.zonen=old;K.ebenen.zonen=oldLayer;zeichneKarte($('k-svg'));}
  });
  assert.deepEqual(shapes,{exact:true,invalid:true,intact:true,detached:true,filtered:true,text:true,warning:true,fits:true,frameExact:true});
  assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],[0,0,0]);
},{vergleich:true}).catch(e=>{console.error(e);process.exitCode=1;});
