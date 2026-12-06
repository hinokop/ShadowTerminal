'use strict';
const assert=require('node:assert/strict');
const {run}=require('./_geospatial-k2-anbindung');
run('K5f Zonenexport Sitzungsgrenzen',async({p,f,ready,anfragen,bildAnfragen,wetterAnfragen})=>{
 const z=await p.evaluate(async a=>{
  const r=await zoneGeometrieExklusiv({art:'anlegen',form:{geometrie:{v:1,typ:'rechteck',ecken:[[52.503,13.403],[52.507,13.407]]}}});
  if(!r.ok)throw Error(JSON.stringify(r));
  dispatch({type:'OZONE_GEAENDERT',id:r.id,dossier:a,name:'K5f Export',notiz:'K5F-EXPORT-SENTINEL'});
  const text=eigeneZoneText(PROFIL.zonen.find(x=>x.id===r.id))+'\n';
  const exp=await EXPORTE.anlegen('zone',r.id,null,text);
  if(exp.fehler)throw Error(JSON.stringify(exp));
  return {id:r.id,text,rec:exp.rec};
 },f.a);
 const raw=()=>p.evaluate(()=>new Promise((ok,no)=>{
  const req=indexedDB.open('fieldterminal.exporte');
  req.onerror=()=>no(req.error);
  req.onsuccess=()=>{const db=req.result,t=db.transaction(['exporte','texte']),a=t.objectStore('exporte').count(),b=t.objectStore('texte').count();t.oncomplete=()=>{ok([a.result,b.result]);db.close();};t.onabort=()=>{db.close();no(t.error);};};
 }));
 const before=await raw();assert.deepEqual(before,[1,1]);
 const unlock=async()=>{
  await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');
  await p.click('#gate-go');await p.waitForFunction(()=>!document.body.classList.contains('locked'));
 };
 await p.evaluate(()=>{
  const orig=crypto.subtle.digest.bind(crypto.subtle);
  window.__k5fDigest=orig;
  crypto.subtle.digest=function(alg,data){
   const h=window.__k5fHash;if(!h)return orig(alg,data);
   window.__k5fHash=null;return new Promise(ok=>{h.weiter=()=>ok(orig(alg,data));h.erreicht=true;});
  };
  window.__k5fStart=(fn)=>{const halt=window.__k5fHash={};window.__k5fExport={halt,promise:fn()};};
  window.__k5fFinish=async()=>{const r=window.__k5fExport;r.halt.weiter();const value=await r.promise;delete window.__k5fExport;return value;};
 });
 const pause=async(mode)=>{await p.evaluate(({mode,id,text,pfad})=>{
  __k5fStart(()=>mode==='read'?EXPORTE.lesen(pfad.split('/').slice(2)):kartenExportSpeichern('zone',id,null,text+'VERSION 2'));
 },{mode,id:z.id,text:z.text,pfad:z.rec.pfad});await p.waitForFunction(()=>window.__k5fExport?.halt.erreicht);};
 // The direct download route is a real UI function; substitute only the
 // final browser anchor click so no fixture file is downloaded.
 const clicks=await p.evaluate(id=>{
  const orig=HTMLAnchorElement.prototype.click;let clicks=0;
  HTMLAnchorElement.prototype.click=function(){clicks++;};
  try{kartenTxtExport('zone',id,null,'download');return clicks;}finally{HTMLAnchorElement.prototype.click=orig;}
 },z.id);
 assert.equal(clicks,1);
 await pause('write');
 await p.evaluate(()=>Zugang.sperren('K5f Export-Sitzungsprobe'));
 const denied=await p.evaluate(async ({id,pfad,text})=>{
  const orig=HTMLAnchorElement.prototype.click;let clicks=0;
  HTMLAnchorElement.prototype.click=function(){clicks++;};
  try{
   kartenTxtExport('zone',id,null,'download');
   const a=await EXPORTE.anlegen('zone',id,null,text+'LOCKED');
   const b=await EXPORTE.lesen(pfad.split('/').slice(2));
   return {clicks,a,b};
  }finally{HTMLAnchorElement.prototype.click=orig;}
 },{id:z.id,pfad:z.rec.pfad,text:z.text});
 assert.deepEqual(denied,{clicks:0,a:{fehler:'herkunft'},b:{fehler:'ENOENT'}});
 await unlock();
 assert.deepEqual(await p.evaluate(()=>__k5fFinish()),{fehler:'herkunft'},'old write denied even after unlock');
 assert.deepEqual(await raw(),before);
 await pause('read');await p.evaluate(()=>Zugang.sperren('K5f Export-Leseprobe'));await unlock();
 assert.deepEqual(await p.evaluate(()=>__k5fFinish()),{fehler:'ENOENT'},'old read denied even after unlock');
 assert.deepEqual(await raw(),before);
 // Also invalidate a pending export on an explicit data-change request,
 // even if the request itself is invalid and leaves the profile intact.
 await pause('write');
 await p.evaluate(()=>dispatch({type:'PROFIL_IMPORT',profil:{v:99},datei:'invalid.json'}));
 assert.deepEqual(await p.evaluate(()=>__k5fFinish()),{fehler:'herkunft'});
 assert.deepEqual(await raw(),before);
 // Fresh operations remain allowed with unchanged session and zone.
 const good=await p.evaluate(async ({id,text,pfad})=>{
  const read=await EXPORTE.lesen(pfad.split('/').slice(2));
  const same=await EXPORTE.anlegen('zone',id,null,text);
  const neu=await EXPORTE.anlegen('zone',id,null,text+'VERSION 2');
  return {text:read.text,same:same.modus,newMode:neu.modus};
 },{id:z.id,text:z.text,pfad:z.rec.pfad});
 assert.deepEqual(good,{text:z.text,same:'unveraendert',newMode:'neu'});
 assert.deepEqual(await raw(),[2,2]);
 await p.evaluate(()=>{crypto.subtle.digest=window.__k5fDigest;delete window.__k5fDigest;delete window.__k5fStart;delete window.__k5fFinish;delete window.__k5fHash;});
 assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],[0,0,0]);
}).catch(e=>{console.error(e);process.exitCode=1;});
