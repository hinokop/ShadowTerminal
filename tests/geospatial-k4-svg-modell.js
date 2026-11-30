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
  assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],[0,0,0]);
},{vergleich:true}).catch(e=>{console.error(e);process.exitCode=1;});
