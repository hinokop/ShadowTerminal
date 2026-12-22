'use strict';
const assert=require('node:assert/strict');
const Q=require('../karte-v2-quellen');
const {run}=require('./_geospatial-k2-anbindung');
const id='hamburg2026',point=[10.001,53.546],row=Q.bildRegister().find(q=>q.id===id);
assert.ok(row&&Q.quelleGueltig(row));
assert.deepEqual(Q.bildKandidaten(point,17),[id,'sentinel2016']);
assert.deepEqual(Q.bildKandidaten(point,17,[id]),['sentinel2016']);
assert.deepEqual(Q.bildKandidaten(point,8),['sentinel2016']);
for(const ll of [[10.0,53.7],[9.8,53.4],[13.405,52.52]])assert.ok(!Q.bildKandidaten(ll,17).includes(id),'outside Hamburg polygon '+ll);
const url=row.url.replace('{bbox-epsg-3857}','1113228.879945,7084489.529583,1113534.628058,7084795.277696');
assert.equal(Q.bildKachelURL(id,url),true);
assert.equal(Q.bildSpeicherTTL(id),30*86400000);
const hhKey=Q.bildSpeicherKey(id,url);
assert.ok(hhKey?.startsWith(Q.HH_ARCHIV_PREFIX)&&hhKey.endsWith('&time=2026'));
assert.equal(Q.bildSpeicherKey(id,hhKey.slice(Q.HH_ARCHIV_PREFIX.length)),hhKey,'canonical fixed-year key round trip');
assert.equal(Q.bildSpeicherKey(id,url.replace('1113228.879945','1113229.879945')),null,'unaligned BBOX not archived');
for(const bad of [url.replace('&time=2026',''),url.replace('time=2026','time=2025'),url.replace('time=2026','time=2023'),url+'&time=2026',url+'&TIME=2026',url+'&key=PRIVATE']){
 assert.equal(Q.bildKachelURL(id,bad),false,bad);
 assert.equal(Q.bildSpeicherKey(id,bad),null);
}
for(const bad of [{...row,zeit:'2025'},{...row,url:row.url.replace('&time=2026','')},{...row,url:row.url+'&time=2026'},{...row,version:'2027-1'},{...row,lizenz:'unknown'},{...row,id:'other2026'},{...row,zeit:'2023',url:row.url.replace('time=2026','time=2023')},{...row,url:row.url.replace('geodienste.hamburg.de','other.invalid')},{...row,speichern:{...row.speichern,jahresKey:true}},{...row,wmts:{url:'https://example.invalid/wmts',layer:'x'}}])
 assert.equal(Q.quelleGueltig(bad),false);

async function streamVertrag(){
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAAABFUlEQVR42u3BMQEAAADCoPVP7WsIoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAMBPAAB2ClDBAAAAABJRU5ErkJggg==','base64');
 const headers={'content-type':'image/png','cache-control':'public, max-age=600'};
 let calls=0,mode='ok',cancelled=0,httpCancelled=0,lateCancelled=0,allowedNow=true;
 const cache=Q.bildCache({fetcher:async(u,opts)=>{
   calls++;assert.equal(u,url);assert.equal(opts.cache,'no-store');assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');assert.equal(opts.redirect,'error');
   if(mode==='http500'||mode==='late'){
     // The body intentionally never closes on its own. Rejection must
     // cancel it, not just throw after receiving headers.
     const late=mode==='late';
     const body=new ReadableStream({start(c){c.enqueue(new Uint8Array([1,2,3]));},cancel(){if(late)lateCancelled++;else httpCancelled++;}});
     if(late)allowedNow=false;
     return new Response(body,{status:late?200:500,headers});
   }
   if(mode==='xml')return new Response('<ServiceException/>',{headers:{'content-type':'text/xml'}});
   if(mode==='gross-header')return new Response(png,{headers:{...headers,'content-length':String(2*1024*1024+1)}});
   if(mode==='gross-stream'){
     let index=0;
     const body=new ReadableStream({pull(c){if(index++<3)c.enqueue(new Uint8Array(1024*1024));else c.close();},cancel(){cancelled++;}});
     return new Response(body,{headers});
   }
   if(mode==='bad-dim'){const bad=Buffer.from(png);bad.writeUInt32BE(128,16);return new Response(bad,{headers});}
   if(mode==='bad-signature')return new Response(new Uint8Array(24),{headers});
   return new Response(png,{headers});
 }});
 const router=Q.wmtsRouter(),signal=new AbortController().signal;
 const load=(u=url,allowed=()=>true)=>router.load(id,u,signal,allowed,cache);
 for(let i=0;i<2;i++){const result=await load();assert.equal(result.cacheControl,'no-store');assert.deepEqual(Buffer.from(result.data),png);}
 assert.equal(calls,2,'no extra RAM reuse even with public cache headers');
 await assert.rejects(load(url.replace('time=2026','time=2025')));assert.equal(calls,2);
 await assert.rejects(load(url,()=>false),{name:'AbortError'});assert.equal(calls,2);
 for(const m of ['xml','gross-header','gross-stream','bad-dim','bad-signature']){mode=m;cache.clear();await assert.rejects(load(),m);}
 assert.ok(cancelled<=1,'stream cleanup invoked at most once');
 mode='http500';
 await assert.rejects(load(),/Raster response unavailable/);
 assert.equal(httpCancelled,1,'non-OK response body explicitly cancelled');
 mode='late';allowedNow=true;
 await assert.rejects(load(url,()=>allowedNow),{name:'AbortError'});
 assert.equal(lateCancelled,1,'late response body explicitly cancelled');
 mode='ok';allowedNow=true;
 assert.deepEqual(Buffer.from((await load()).data),png,'valid request still works after rejected response bodies');
 console.log('K6b native stream: no-store, exact URL, MIME, size, signature, dimensions');
}
// The archive can finish already authorized offscreen requests after the
// visible tile set is ready. Prove provenance and retention independently.
function archivNachweis(vorher,nachher,erlaubt){
 const ist=new Set(nachher);
 assert.ok(vorher.every(k=>ist.has(k)),'no previously archived key lost');
 assert.ok(nachher.every(k=>erlaubt.has(k)),'no unrequested or foreign archive key');
}
archivNachweis(['a'],['a','b'],new Set(['a','b']));
assert.throws(()=>archivNachweis(['a'],['b'],new Set(['a','b'])),/lost/);
assert.throws(()=>archivNachweis(['a'],['a','c'],new Set(['a','b'])),/unrequested/);
async function main(){
 await streamVertrag();
 await run('K6b Hamburg',async({p,f,status,ready,provider,providerDrain,bildAnfragen,hamburgFixture,testKey})=>{
 const hh=()=>bildAnfragen.filter(a=>new URL(a.url).hostname==='geodienste.hamburg.de');
 const eox=()=>bildAnfragen.filter(a=>new URL(a.url).hostname==='tiles.maps.eox.at');
 await hamburgFixture();await testKey();
 await p.evaluate(()=>{
   const orig=maplibregl.Map.prototype.setStyle;
   window.__hhGroundErrors=[];
   maplibregl.Map.prototype.setStyle=function(...args){
     if(window.__hhGroundMap!==this){
       window.__hhGroundMap=this;
       this.on('error',e=>{if(e.sourceId?.startsWith('shadow-v2-grundbild-'))
         __hhGroundErrors.push({source:e.sourceId,error:String(e.error?.message||'').slice(0,160)});});
     }
     return orig.apply(this,args);
   };
   window.__hhGroundRestore=()=>{maplibregl.Map.prototype.setStyle=orig;};
 });
 const grundBereit=async()=>{
   try{await status('Grundabdeckung: Sentinel-2 2016/2017, grobe historische Übersicht (Kacheln geladen)');}
   catch(e){
     const state=await p.evaluate(()=>{
       const m=window.__hhGroundMap,Q=KARTE_V2_QUELLEN;
       return {status:$('k-v2-status')?.textContent,errors:__hhGroundErrors.slice(-8),
         sources:Object.entries(m?.getStyle()?.sources||{}).filter(([id])=>id.startsWith(Q.GRUND_ID+'-')).map(([id,q])=>({
           id,maxzoom:q.maxzoom,loaded:m.isSourceLoaded(id),coverage:Q.bildKachelAbdeckung(m,id)
         }))};
     });
     throw Error('Ground not ready: EOX='+eox().length+', HH='+hh().length+' '+JSON.stringify(state),{cause:e});
   }
 };
 try{
 await p.evaluate(point=>KARTE_V2_DEV.adapter().flyTo({center:point,zoom:17,duration:0}),point);
 await ready();await providerDrain();
 assert.equal(hh().length,0,'no requests while offline');
 const pin=await p.evaluate(({point,dossier})=>{
   dispatch({type:'PIN_ANGELEGT',ll:[point[1],point[0]],name:'K6b fixture',dossier});
   return PROFIL.pins.at(-1).id;
 },{point,dossier:f.a});
 await p.waitForFunction(({point,pin})=>{const a=KARTE_V2_DEV.adapter();return a?.ready()&&a.hitTest(a.project([point[1],point[0]]))?.id===pin;},{point,pin});
 await p.click('#k-v2-luftbild');await status('Hamburg DOP 2026');await status('Bildkacheln geladen');
 await grundBereit();
 await providerDrain('Hamburg ground initial');
 assert.ok(eox().length>0,'actual coarse EOX requests');
 assert.ok(eox().every(a=>Q.bildKachelURL('sentinel2016',a.url)&&Number(new URL(a.url).pathname.split('/').at(-3))<=12&&!a.referer),'bounded exact ground requests, local marker not transmitted');
 await p.check('#k-v2-bildspeicher');
 await p.click('#k-v2-bildspeicher-leeren');
 await p.waitForFunction(()=>($('sys-msg')?.textContent||'').includes('Bildspeicher beider Karten geleert'));
 await p.click('#k-v2-luftbild');await status('Hamburg DOP 2026');await status('Bildkacheln geladen');await providerDrain();
 assert.ok(hh().length>0,'positive HH network fixture');
 assert.ok(hh().every(a=>Q.bildKachelURL(id,a.url)&&!a.referer));
 // Actual visible ideal detail tiles must all be persisted before
 // testing warm style switches; request drain alone is not write completion.
 const hhArchivBereit=()=>p.waitForFunction(async()=>{
   const m=window.__hhGroundMap,Q=KARTE_V2_QUELLEN;
   const sid=Object.keys(m?.getStyle()?.sources||{}).find(id=>id.startsWith(Q.BILD_ID+'-'));
   if(!sid||!Q.bildKachelAbdeckung(m,sid).voll||!m.areTilesLoaded()||KCACHE.hhOffen)return false;
   const s=m.getSource(sid),tiles=m.transform.coveringTiles({tileSize:s.tileSize,minzoom:s.minzoom,
     maxzoom:s.maxzoom,roundZoom:s.roundZoom,reparseOverscaled:s.reparseOverscaled,terrain:m.terrain})
     .filter(coord=>!s.hasTile||s.hasTile(coord));
   const keys=tiles.map(coord=>Q.bildSpeicherKey('hamburg2026',coord.canonical.url(s.tiles,1,s.scheme)));
   return keys.length>0&&keys.every(Boolean)&&(await Promise.all(keys.map(k=>KCACHE.get(k)))).every(Boolean);
 });
 await hhArchivBereit();
 const archivKeys=()=>p.evaluate(async()=>{
   const db=await KCACHE.oeffnen();
   return new Promise((ok,no)=>{const r=db.transaction('k').objectStore('k').getAllKeys();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
 });
 const gespeichert=await archivKeys();
 assert.ok(gespeichert.length>0&&gespeichert.every(k=>k.startsWith(Q.HH_ARCHIV_PREFIX)&&k.endsWith('&time=2026')),
   'only fixed-year HH data persisted; no underlay archive');
 const warm=hh().length;
 const erlaubteKeys=new Set(hh().map(a=>Q.bildSpeicherKey(id,a.url)).filter(Boolean));
 archivNachweis([],gespeichert,erlaubteKeys);
 for(const [mode,label] of [['shadow','Shadow bereit'],['voyager','Voyager bereit']]){
   await p.click('#k-v2-'+mode);await status(label);await providerDrain('HH '+mode);
   await p.click('#k-v2-hybrid');await status('Hamburg DOP 2026');await status('Lokaler Bildspeicher');
   await status('Vektorkacheln geladen');await grundBereit();await hhArchivBereit();await providerDrain('HH warm '+mode);
   assert.equal(hh().length,warm,'zero HH requests after '+mode);
   await p.click('#k-v2-luftbild');await status('Hamburg DOP 2026');await hhArchivBereit();await providerDrain('HH overlay removal');
   assert.equal(hh().length,warm,'direct hybrid to raster preserves HH tiles');
 }
 await p.evaluate(()=>{KARTE_V2_DEV.unmount(true,true);KCACHE.db?.close();KCACHE.db=null;renderModule();});
 await status('Hamburg DOP 2026');await status('Lokaler Bildspeicher');await grundBereit();await hhArchivBereit();await providerDrain('HH remount');
 assert.equal(hh().length,warm,'complete renderer remount and IndexedDB reopen use local HH images');
 // No new provider requests above. A late commit for an already fetched
 // canonical 2026 tile is legal; an unrequested key or lost key is not.
 const nachWarm=await archivKeys();
 archivNachweis(gespeichert,nachWarm,erlaubteKeys);
 // Test the production eviction algorithm without allocating 128 MiB.
 await p.evaluate(()=>{
   const row=(i,size)=>({key:String(i).padStart(4,'0'),t:i,size});
   const byCount=Array.from({length:KCACHE.HH_MAX},(_,i)=>row(i,24));
   if(JSON.stringify(KCACHE.hhAuswahl(byCount,24))!=='["0000"]')throw Error('HH count budget');
   const byBytes=[row(0,64*1024*1024),row(1,64*1024*1024)];
   if(JSON.stringify(KCACHE.hhAuswahl(byBytes,24))!=='["0000"]')throw Error('HH byte budget');
 });
 console.log('K6b HH archive: zero detail requests after vector modes and DB reopen; fixed-year keys and budgets verified');
 const marker=()=>p.waitForFunction(({point,pin})=>{const a=KARTE_V2_DEV.adapter();return a?.ready()&&a.hitTest(a.project([point[1],point[0]]))?.id===pin;},{point,pin});
 await marker();
 // Opt-out must not serve existing HH data or create new entries.
 // Keep the existing fixture failure/alpha scenarios independent of the archive.
 await p.uncheck('#k-v2-bildspeicher');
 await p.waitForFunction(()=>VIEW.karte.bildspeicher===false&&KCACHE.hhOffen===0&&KCACHE.hhTx.size===0);
 const optOutKeys=await archivKeys();
 archivNachweis(nachWarm,optOutKeys,erlaubteKeys);
 await p.click('#k-v2-shadow');await status('Shadow bereit');await providerDrain('HH opt-out shadow');
 const optOutBefore=hh().length;
 await p.click('#k-v2-luftbild');await status('Hamburg DOP 2026');await status('Bildkacheln geladen');await providerDrain('HH opt-out');
 assert.ok(hh().length>optOutBefore,'opt-out bypasses HH application archive');
 assert.deepEqual((await archivKeys()).sort(),optOutKeys.sort(),'opt-out does not create or remove archive keys');
 assert.ok(!(await p.locator('#k-v2-status').textContent()).includes('Lokaler Bildspeicher'),'no archive status when off');
 // Isolated transaction regression, using a previously decoded archive
 // blob and synthetic grid keys only. No provider or profile data.
 await p.evaluate(async original=>{
   const Q=KARTE_V2_QUELLEN,blob=await KCACHE.get(original);
   if(!blob)throw Error('HH transaction fixture blob missing');
   if(!await KCACHE.leeren())throw Error('HH transaction fixture clear');
   const db=await KCACHE.oeffnen(),world=20037508.342789244,g=2*world/2**17;
   const template=Q.bildStil('hamburg2026').sources[Q.BILD_ID].tiles[0];
   const keys=Array.from({length:KCACHE.HH_MAX+3},(_,i)=>{
     const x=69160+i%24,y=42350+Math.floor(i/24);
     const bbox=[-world+x*g,world-(y+1)*g,-world+(x+1)*g,world-y*g].join(',');
     return Q.bildSpeicherKey('hamburg2026',template.replace('{bbox-epsg-3857}',bbox));
   });
   if(!keys.every(Boolean)||new Set(keys).size!==keys.length)throw Error('HH transaction fixture grid');
   const n=KCACHE.HH_MAX,now=Date.now(),foreign='fixture-unrelated-dataset';
   await new Promise((ok,no)=>{
     const tx=db.transaction('k','readwrite'),st=tx.objectStore('k');
     tx.oncomplete=ok;tx.onabort=tx.onerror=()=>no(tx.error);
     for(let i=0;i<n;i++)st.put({blob,t:now-100000+i},keys[i]);
     st.put({blob,t:now-KCACHE.TTL-1000},keys[n]);
     st.put({blob,t:now},foreign);
   });
   if(!await KCACHE.put(keys[n+1],blob))throw Error('HH actual bounded write');
   const after=await new Promise((ok,no)=>{
     const req=db.transaction('k').objectStore('k').getAllKeys();
     req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);
   });
   if(after.filter(k=>k.startsWith(Q.HH_ARCHIV_PREFIX)).length!==n||
      after.includes(keys[0])||after.includes(keys[n])||!after.includes(keys[n+1])||!after.includes(foreign))
     throw Error('HH atomic count, expiry, oldest-first or other dataset retention');
   // Abort an actual readwrite transaction before its first cursor event.
   const pending=KCACHE.put(keys[n+2],blob);
   await Promise.resolve();
   if(KCACHE.hhTx.size!==1)throw Error('HH active transaction fixture');
   KCACHE.hhAbbrechen();
   if(await pending||await KCACHE.get(keys[n+2])||KCACHE.hhOffen||KCACHE.hhTx.size)
     throw Error('HH aborted transaction must not publish tile');
 },gespeichert[0]);
 await p.click('#k-v2-bildspeicher-leeren');
 await p.waitForFunction(async()=>await KCACHE.anzahl()===0);
 await marker();
 await p.click('#k-v2-leer');await status('Ohne Basiskarte');await providerDrain();
 provider.hamburgModus='rand';provider.hamburgRand=0;
 await p.click('#k-v2-luftbild');await status('Hamburg DOP 2026');await status('Bildkacheln geladen');await providerDrain();
 assert.ok(provider.hamburgRand>=2,'transparent edge fixture plus at least one other tile');
 await marker();
 // Full alpha fixture: a real rendered screenshot must show the blue
 // underlay, not the dark background. This is pixel evidence, not just
 // a source loaded event or a layer count.
 await p.click('#k-v2-leer');await status('Ohne Basiskarte');await providerDrain('before transparent coverage');
 provider.hamburgModus='transparent';
 await p.click('#k-v2-luftbild');await status('Hamburg DOP 2026');await status('Bildkacheln geladen');
 await grundBereit();
 await providerDrain('transparent coverage');
 const blau=async()=>{
   const shot=await p.locator('#k-v2-map canvas.maplibregl-canvas').screenshot();
   return p.evaluate(async b64=>{
     const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'image/png'}));
     const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
     const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);bitmap.close();
     const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
     let hits=0,all=0;
     for(let i=0;i<pixels.length;i+=64){all++;if(Math.abs(pixels[i]-32)<12&&Math.abs(pixels[i+1]-110)<12&&Math.abs(pixels[i+2]-180)<12)hits++;}
     return hits/all;
   },shot.toString('base64'));
 };
 await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready());
 assert.ok(await blau()>.5,'transparent detail pixels reveal the actual blue EOX underlay');
 await marker();
 const vorManuell=eox().length;
 await p.selectOption('#k-v2-bildwahl','hamburg2026');await status('Bildkacheln geladen');await providerDrain('manual Hamburg');
 assert.ok(!(await p.locator('#k-v2-status').textContent()).includes('Grundabdeckung:'),'manual source remains exclusive');
 assert.equal(eox().length,vorManuell,'manual Hamburg never requests underlay');
 await p.selectOption('#k-v2-bildwahl','auto');await status('Grundabdeckung: Sentinel-2');
 await p.click('#k-v2-leer');await status('Ohne Basiskarte');await providerDrain('before ground failure');
 provider.hamburgModus='ok';provider.grundFehler=true;
 await p.click('#k-v2-luftbild');await status('Hamburg DOP 2026');await status('Bildkacheln geladen');
 await status('Grundabdeckung: Sentinel-2 2016/2017, grobe historische Übersicht (Teil-/Ladefehler)');
 await providerDrain('ground failure');await marker();
 provider.grundFehler=false;
 provider.hamburgModus='ok';
 for(const mode of ['xml','gross']){
   await p.click('#k-v2-leer');await status('Ohne Basiskarte');await providerDrain();
   provider.hamburgModus=mode;
   const before=hh().length;
   await p.click('#k-v2-luftbild');await status('Sentinel-2 Übersicht (EOX)');await status('Bildkacheln geladen');await status('Automatischer Quellenrückfall');
   assert.ok(hh().length>before,mode+' actually requested');await marker();
   provider.hamburgModus='ok';
 }
 await p.click('#k-v2-leer');await status('Ohne Basiskarte');await providerDrain();
 const before=hh().length,vorGrund=eox().length;
 assert.equal(await p.evaluate(()=>karteOnlineFreigabeWaehlen(false)&&!karteOnlineFreigegeben()),true);
 await p.evaluate(point=>KARTE_V2_DEV.adapter().flyTo({center:point,zoom:18,duration:0}),point);
 await providerDrain();assert.equal(hh().length,before,'no HH requests after revoke');
 assert.equal(eox().length,vorGrund,'no ground requests after revoke');
 console.log('K6b Hamburg: exact TIME, PNG rendering, local marker, fixed-year archive, XML/oversize fallback and offline');
 }finally{await p.evaluate(()=>window.__hhGroundRestore?.()).catch(()=>{});}
 });
}
main().catch(e=>{console.error(e);process.exitCode=1;});
