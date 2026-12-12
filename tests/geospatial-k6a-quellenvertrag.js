'use strict';
const assert=require('node:assert/strict');
const Q=require('../karte-v2-quellen');
const {basis,...erwartet}=require('./fixtures/k6a-quellen-baseline.json');
// Captured before the refactor. Never regenerate in CI.
assert.equal(typeof URL,'function','native URL implementation required');
assert.equal(typeof URLSearchParams,'function','native URLSearchParams implementation required');
assert.ok(erwartet.sources.every(x=>x.valid===true&&typeof x.storageKey==='string'),'positive URL/storage controls required');
assert.equal(erwartet.sources.filter(x=>x.wmts!==null).length,3,'positive WMTS controls required');
function charakterisieren(Q){
 const points={berlin:[13.405,52.52],potsdam:[13.06,52.4],mainz:[8.247,49.993],duesseldorf:[6.77,51.23],brooktorkai:[10.002,53.543],atlantik:[-30,40],berlinerRand:[13.1,52.34],ausserhalb:[0,89]};
 const zooms=[0,8,9,10,14,19,20,22],ids=erwartet.sources.map(x=>x.id);
 const w=20037508.342789244,z=14,n=2**z,g=2*w/n,x=8802,y=5373;
 const bbox=[-w+x*g,w-(y+1)*g,-w+(x+1)*g,w-y*g].join(',');
 const norm=v=>typeof v==='string'?v.replace(/LVermGeoRP \(\d{4}\)/g,'LVermGeoRP (YEAR)').replace(/^v2-amtlich:\d{4}:/,'v2-amtlich:YEAR:'):v;
 const sources=ids.map(id=>{
  const info=Q.bildInfo(id);info.attribution=norm(info.attribution);
  const style=Q.bildStil(id).sources[Q.BILD_ID];style.attribution=norm(style.attribution);
  const url=style.tiles[0].replace('{bbox-epsg-3857}',bbox).replace('{z}',z).replace('{x}',x).replace('{y}',y);
  const plan={layer:'fixture',style:'default',format:Q.bildSpeicherFormat(id),setId:'fixture-grid',matrix:new Map([[z,{key:String(z),range:[0,n-1,0,n-1]}]])};
  return {id,info,style,format:Q.bildSpeicherFormat(id),url,valid:Q.bildKachelURL(id,url),storageKey:norm(Q.bildSpeicherKey(id,url)),wmts:Q.wmtsKachel(id,url,plan),
    rejected:[url+'#private',url+(url.includes('?')?'&':'?')+'key=PRIVATE',url.replace('https://','http://'),url.replace('https://','https://user@')].map(u=>[Q.bildKachelURL(id,u),Q.bildSpeicherKey(id,u)]),
    other:ids.filter(x=>x!==id).map(other=>Q.bildKachelURL(other,url))};
 });
 const matrix=Object.entries(points).flatMap(([ort,point])=>zooms.map(zoom=>({ort,zoom,bereiche:ids.map(id=>Q.bildBereich(id,point,zoom)),
  kandidaten:Q.bildKandidaten(point,zoom,['hamburg2026']),ohne:ids.map(id=>Q.bildKandidaten(point,zoom,['hamburg2026',id]))})));
 return {sources,matrix,unknown:{info:Q.bildInfo('unknown'),range:Q.bildBereich('unknown',[0,0],14),key:Q.bildSpeicherKey('unknown','https://example.invalid'),url:Q.bildKachelURL('unknown','https://example.invalid'),format:Q.bildSpeicherFormat('unknown')}};
}
assert.deepEqual(charakterisieren(Q),erwartet,'K6a public raster behavior differs from '+basis);
console.log('K6a baseline: '+erwartet.sources.length+' sources, '+erwartet.matrix.length+' position/zoom combinations, exact URLs, storage keys, WMTS and exclusion behavior');

const registry=Q.bildRegister();
assert.equal(registry.length,erwartet.sources.length+1);
assert.deepEqual(registry.filter(q=>q.id!=='hamburg2026').map(q=>q.id),erwartet.sources.map(x=>x.id));
const invalid=[];
for(const q of registry){
 assert.equal(Q.quelleGueltig(q),true);
 assert.equal(Q.bildSpeicherTTL(q.id),q.id==='hamburg2026'?0:30*86400000);
 assert.equal(q.format,Q.bildSpeicherFormat(q.id));
 assert.equal(q.url,Q.bildStil(q.id).sources[Q.BILD_ID].tiles[0]);
 const variants=[
  {...q,extra:'unknown'}, {...q,id:'__proto__',version:''}, {...q,gsd:0}, {...q,url:q.url.replace('https://','http://')},
  {...q,url:q.url.replace('https://','https://user@')}, {...q,url:q.url+(q.url.includes('?')?'&':'?')+'key=PRIVATE'},
  {...q,format:'image/gif'}, {...q,tileSize:512}, {...q,gebiet:{...q.gebiet,polygonId:'unknown'}},
  {...q,speichern:{...q.speichern,ttlTage:31}}, {...q,pruefung:{...q.pruefung,datum:'2026-02-31'}}
 ];
 for(const bad of variants)assert.equal(Q.quelleGueltig(bad),false,q.id+' invalid entry');
 const disabled={...q,speichern:{erlaubt:false,ttlTage:0,jahresKey:false,grund:'fixture'}};
 assert.equal(Q.quelleGueltig(disabled),true);
 invalid.push({...q,url:'http://example.invalid'});
}
assert.equal(Q.bildSpeicherTTL('unknown'),0);
const dropped=[],one=Q.registerBauen({[registry[0].id]:registry[0],bad:invalid[1]},id=>dropped.push(id));
assert.deepEqual(Object.keys(one),[registry[0].id]);assert.deepEqual(dropped,['bad']);
assert.ok(Object.isFrozen(one[registry[0].id].gebiet.bounds));
registry[0].gebiet.bounds[0]=0;
assert.deepEqual(charakterisieren(Q),erwartet,'detached metadata cannot mutate live register');
console.log('K6a register validation, detached metadata and unchanged storage policy');
