'use strict';
const assert=require('node:assert/strict');
const {run}=require('./_geospatial-k2-anbindung');
run('K5e Terminal- und Exportparität',async({p,f,ready,anfragen,bildAnfragen,wetterAnfragen})=>{
 const z=await p.evaluate(async ({a,b})=>{
  const r=await zoneGeometrieExklusiv({art:'anlegen',form:{geometrie:{v:1,typ:'rechteck',ecken:[[52.503,13.403],[52.507,13.407]]}}});
  if(!r.ok)throw Error(JSON.stringify(r));
  const id=r.id;
  dispatch({type:'OZONE_GEAENDERT',id,dossier:a,name:'K5e Ursprung A',notiz:'K5e-ALT-NOTIZ'});
  dispatch({type:'RECHERCHE_BELEG',dossier:b,neuerFall:{titel:'K5e Schutzbeleg'},fassung:{},zitat:'K5e Beleg B',art:'Text'});
  const beob=PROFIL.recherche.beobachtungen.at(-1).id;
  dispatch({type:'OZONE_UNTERLAGE',id,unterlage:beob,op:'verknuepfen'});
  const zone=PROFIL.zonen.find(x=>x.id===id),text=eigeneZoneText(zone)+'\n';
  const exp=await kartenExportSpeichern('zone',id,null,text);
  if(exp.fehler)throw Error(JSON.stringify(exp));
  const gleich=await EXPORTE.anlegen('zone',id,null,text);
  return {id,beob,text,rec:exp.rec,gleich,record:INTEL.readFile(['geospatial','zones',id,'record']),coords:INTEL.readFile(['geospatial','zones',id,'coordinates'])};
 },f);
 assert.equal(z.gleich.modus,'unveraendert');assert.equal(z.gleich.rec.id,z.rec.id);
 assert.match(z.text,/^Form: Rechteck$/m);assert.match(z.text,/^Referenzpunkt: /m);assert.match(z.text,/^Fläche: /m);assert.match(z.text,/^Umfang: /m);
 assert.match(z.text,/^Ecken \(SW, NO\):\n1\. 52\.5030000, 13\.4030000\n2\. 52\.5070000, 13\.4070000$/m);
 assert.doesNotMatch(z.text,/^Radius:/m);
 assert.match(z.record.text,/^Shape: Rectangle$/m);assert.match(z.record.text,/^Area: /m);assert.match(z.record.text,/^Perimeter: /m);
 assert.match(z.record.text,/^Corners \(SW, NE\):$/m);assert.match(z.record.text,/^Note: K5e-ALT-NOTIZ$/m);
 assert.match(z.coords.text,/^Reference point:\n/);assert.doesNotMatch(z.record.text,/^Radius:/m);
 const read=rec=>p.evaluate(async path=>{const r=await EXPORTE.lesen(path.split('/').slice(2));return r.fehler?{fehler:r.fehler}:{text:r.text};},rec.pfad);
 assert.deepEqual(await read(z.rec),{text:z.text});
 // Locked underlying observation must not be unlinked through a retained handler.
 const raw=()=>p.evaluate(()=>JSON.stringify([STATE,PROFIL,localStorage.getItem(STORAGE_KEY),localStorage.getItem(PROFIL_KEY)]));
 await p.evaluate(id=>dispatch({type:'DOSSIER_SPERREN',id}),f.b);
 const before=await raw();
 await p.evaluate(({id,beob})=>dispatch({type:'OZONE_UNTERLAGE',id,unterlage:beob,op:'loesen'}),z);
 assert.equal(await raw(),before);
 await p.evaluate(id=>dispatch({type:'DOSSIER_ENTSPERREN',id}),f.b);
 // Actual terminal commands with old origin. No reliance on text masking.
 await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'profil'}));
 await p.click('#profil-terminal-oeffnen');
 const inp=p.locator('#profil-terminal-eingabe'),out=p.locator('#profil-terminal-ausgabe');
 const lauf=async cmd=>{
  const old=await out.textContent(),n=old===''?0:old.split('\n').length;
  await inp.fill(cmd);await inp.press('Enter');
  await p.waitForFunction(()=>!TERMINAL_ZUSTAND.kette&&!TERMINAL_ZUSTAND.dateiLaeuft);
  return (await out.textContent()).split('\n').slice(n+1).join('\n');
 };
 const path='/intel/geospatial/zones/'+z.id,scroll=()=>p.evaluate(()=>TERMINAL_ZUSTAND.ausgabe.join('\n'));
 assert.match(await lauf('map zones'),/K5e Ursprung A · Rectangle/);
 assert.match(await lauf('cat '+path+'/record'),/K5e-ALT-NOTIZ/);
 assert.match(await lauf('cat /intel/geospatial/zones/index'),/K5e Ursprung A/);
 assert.match(await lauf('cat '+z.rec.pfad),/K5e-ALT-NOTIZ/);
 // Move the live zone to a different dossier. The previous snapshot
 // still belongs to A. B receives a separately versioned export.
 const newer=await p.evaluate(async ({id,b})=>{
  dispatch({type:'OZONE_GEAENDERT',id,dossier:b,name:'K5e Aktuell B',notiz:'K5e-NEU-NOTIZ'});
  const text=eigeneZoneText(PROFIL.zonen.find(x=>x.id===id))+'\n';
  const r=await EXPORTE.anlegen('zone',id,null,text);
  if(r.fehler)throw Error(JSON.stringify(r));return {rec:r.rec,text};
 },{id:z.id,b:f.b});
 assert.notEqual(newer.rec.id,z.rec.id);assert.deepEqual(await read(z.rec),{text:z.text});
 assert.match(await lauf('cat '+path+'/record'),/K5e-NEU-NOTIZ/);
 assert.match(await lauf('cat '+newer.rec.pfad),/K5e-NEU-NOTIZ/);
 await p.evaluate(id=>dispatch({type:'DOSSIER_SPERREN',id}),f.a);
 const locked=await scroll();assert.doesNotMatch(locked,/K5e Ursprung A|K5e-ALT-NOTIZ/,'original dossier snapshot purged');
 assert.match(locked,/K5e-NEU-NOTIZ/,'current B snapshot survives');
 assert.deepEqual(await read(z.rec),{fehler:'ENOENT'});assert.deepEqual(await read(newer.rec),{text:newer.text});
 assert.match(await lauf('map zones'),/K5e Aktuell B/);
 // Current lock: direct legacy mutation handlers must not modify the zone.
 await p.evaluate(id=>dispatch({type:'DOSSIER_SPERREN',id}),f.b);
 const snapshot=await raw();
 await p.evaluate(({id,beob})=>{
  dispatch({type:'OZONE_GEAENDERT',id,name:'FORBIDDEN',notiz:'FORBIDDEN',dossier:null});
  dispatch({type:'OZONE_STAND',id,bemerkung:'FORBIDDEN'});
  dispatch({type:'OZONE_UNTERLAGE',id,unterlage:beob,op:'loesen'});
  dispatch({type:'OZONE_ENTFERNT',id});
 },z);
 assert.equal(await raw(),snapshot,'all locked mutations are no-ops');
 assert.doesNotMatch(await scroll(),/K5e Aktuell B|K5e-NEU-NOTIZ|K5e-ALT-NOTIZ/);
 assert.equal(await p.evaluate(id=>INTEL.readFile(['geospatial','zones',id,'record']).fehler,z.id),'Permission denied');
 assert.deepEqual(await read(newer.rec),{fehler:'ENOENT'});
 // Unlock B only: A remains protected, B may be read. Remove B zone
 // with its normal handler: live text invalidates, exports orphan only
 // once their original dossier is unlocked. No auto-delete.
 await p.evaluate(id=>dispatch({type:'DOSSIER_ENTSPERREN',id}),f.b);
 assert.match(await lauf('cat '+path+'/record'),/K5e-NEU-NOTIZ/);
 assert.deepEqual(await read(newer.rec),{text:newer.text});
 await p.evaluate(id=>dispatch({type:'OZONE_ENTFERNT',id}),z.id);
 assert.doesNotMatch(await scroll(),/K5e-NEU-NOTIZ/,'deleted live snapshot purged');
 assert.deepEqual(await read(newer.rec),{fehler:'ENOENT'});
 const cleanup=await p.evaluate(async()=>await EXPORTE.bereinigen());
 assert.equal(cleanup.geloescht,1,'only unlocked orphan removed');
 await p.evaluate(id=>dispatch({type:'DOSSIER_ENTSPERREN',id}),f.a);
 const cleanupA=await p.evaluate(async()=>await EXPORTE.bereinigen());
 assert.equal(cleanupA.geloescht,1,'former protected orphan removable after unlock');
 assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],[0,0,0]);
}).catch(e=>{console.error(e);process.exitCode=1;});
