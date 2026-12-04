'use strict';
const assert=require('node:assert/strict');
const {run}=require('./_geospatial-k2-anbindung');
run('K5e Protokoll und Archivquittung',async({p,f,ready,anfragen,bildAnfragen,wetterAnfragen})=>{
 const z=await p.evaluate(async ({a,b})=>{
  const r=await zoneGeometrieExklusiv({art:'anlegen',form:{geometrie:{v:1,typ:'rechteck',ecken:[[52.503,13.403],[52.507,13.407]]}}});
  if(!r.ok)throw Error(JSON.stringify(r));
  const id=r.id;
  dispatch({type:'OZONE_GEAENDERT',id,dossier:a,name:'K5e HISTORISCH A'});
  dispatch({type:'OZONE_STAND',id,bemerkung:'K5e HISTORISCH A Prüfung'});
  dispatch({type:'OZONE_GEAENDERT',id,dossier:b,name:'K5e AKTUELL B'});
  dispatch({type:'OZONE_STAND',id,bemerkung:'K5e AKTUELL B Prüfung'});
  const old=PROFIL.kartenProtokoll.eintraege.find(x=>x.objekt===id&&x.text.includes('HISTORISCH A Prüfung'));
  const current=PROFIL.kartenProtokoll.eintraege.find(x=>x.objekt===id&&x.text.includes('AKTUELL B Prüfung'));
  return {id,old,current};
 },f);
 assert.deepEqual(z.old.zonenSchutz,{id:z.id,dossiers:[f.a]});
 assert.deepEqual(z.current.zonenSchutz,{id:z.id,dossiers:[f.b]});
 await p.evaluate(id=>dispatch({type:'DOSSIER_SPERREN',id}),f.a);
 await p.click('#ktab-protokoll');await p.selectOption('#kp-objekt',z.id);
 const main=p.locator('#main');
 assert.doesNotMatch(await main.innerText(),/HISTORISCH A/);
 assert.match(await main.innerText(),/AKTUELL B Prüfung/);
 assert.doesNotMatch(await p.locator('#log-body').innerText(),/HISTORISCH A/);
 assert.ok(await p.evaluate(({id,old})=>PROFIL.kartenProtokoll.eintraege.some(x=>x.id===old.id&&x.text===old.text),z));
 await p.evaluate(id=>dispatch({type:'DOSSIER_ENTSPERREN',id}),f.a);
 assert.match(await main.innerText(),/HISTORISCH A Prüfung/);
 // Simulate only the local bridge boundary, retaining actual dialog,
 // exporter, pending promise, live dispatch and receipt handling.
 await p.evaluate(()=>{
  window.__k5eBridge=terminalBruecke;window.__k5eAdr=terminalBrueckenAdresse;
  terminalBrueckenAdresse=()=>({port:12345});
  terminalBruecke=(op,parts,hidden,data)=>op==='export-txt'?new Promise(resolve=>{window.__k5ePending={data,resolve};}):window.__k5eBridge(op,parts,hidden,data);
 });
 const begin=async()=>{
  await p.evaluate(id=>kartenTxtExport('zone',id),z.id);
  await p.selectOption('#k-txt-ordner','ops');await p.click('#dlg-ok');
  await p.waitForFunction(()=>!!window.__k5ePending);
  const payload=await p.evaluate(()=>window.__k5ePending.data);
  assert.match(payload.text,/Form: Rechteck/);assert.equal(payload.id,z.id);
 };
 const finish=async()=>{
  await p.evaluate(id=>{const x=window.__k5ePending;delete window.__k5ePending;x.resolve({folder:'ops',name:'zone-'+id+'.txt',sha256:'a'.repeat(64),mode:'neu'});},z.id);
 };
 await begin();
 await p.evaluate(id=>dispatch({type:'DOSSIER_SPERREN',id}),f.b);
 await finish();
 await p.waitForFunction(()=>$('sys-msg').textContent.includes('nicht bereitgestellt'));
 assert.doesNotMatch(await p.locator('#sys-msg').innerText(),/\/pgcl|zone-ZO-/);
 assert.equal(await p.evaluate(id=>!!PROFIL.exporte?.['zone:'+id+':ops'],z.id),false);
 await p.evaluate(id=>dispatch({type:'DOSSIER_ENTSPERREN',id}),f.b);
 await begin();await finish();
 await p.waitForFunction(id=>PROFIL.exporte?.['zone:'+id+':ops']?.sha==='a'.repeat(64),z.id);
 assert.match(await p.locator('#sys-msg').innerText(),/TXT gespeichert/);
 await p.evaluate(()=>{terminalBruecke=window.__k5eBridge;terminalBrueckenAdresse=window.__k5eAdr;delete window.__k5eBridge;delete window.__k5eAdr;});
 await p.evaluate(id=>dispatch({type:'OZONE_ENTFERNT',id}),z.id);
 await p.evaluate(id=>dispatch({type:'DOSSIER_SPERREN',id}),f.a);
 assert.doesNotMatch(await main.innerText(),/HISTORISCH A/);
 assert.match(await main.innerText(),/AKTUELL B Prüfung/);
 await p.evaluate(id=>dispatch({type:'DOSSIER_SPERREN',id}),f.b);
 assert.doesNotMatch(await main.innerText(),/HISTORISCH A|AKTUELL B/);
 assert.doesNotMatch(await p.locator('#log-body').innerText(),/HISTORISCH A|AKTUELL B/);
 assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],[0,0,0]);
}).catch(e=>{console.error(e);process.exitCode=1;});
