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
 const zooms=[0,8,9,10,14,19,20,22],ids=Q.bildListe().map(x=>x.id);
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
  kandidaten:Q.bildKandidaten(point,zoom),ohne:ids.map(id=>Q.bildKandidaten(point,zoom,[id]))})));
 return {sources,matrix,unknown:{info:Q.bildInfo('unknown'),range:Q.bildBereich('unknown',[0,0],14),key:Q.bildSpeicherKey('unknown','https://example.invalid'),url:Q.bildKachelURL('unknown','https://example.invalid'),format:Q.bildSpeicherFormat('unknown')}};
}
assert.deepEqual(charakterisieren(Q),erwartet,'K6a public raster behavior differs from '+basis);
console.log('K6a baseline: '+erwartet.sources.length+' sources, '+erwartet.matrix.length+' position/zoom combinations, exact URLs, storage keys, WMTS and exclusion behavior');
