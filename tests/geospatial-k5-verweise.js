'use strict';
const assert=require('node:assert/strict');
const {run}=require('./_geospatial-k2-anbindung');
run('K5e Zonen-Rückverweise',async({p,f,ready,anfragen,bildAnfragen,wetterAnfragen})=>{
 const z=await p.evaluate(async ({a,b})=>{
  const plan=await zoneGeometrieExklusiv({art:'anlegen',name:'K5e Schutzpolygon',form:{geometrie:{v:1,typ:'polygon',punkte:[[52.503,13.403],[52.503,13.407],[52.507,13.407]]}}});
  if(!plan.ok)throw Error(JSON.stringify(plan));
  const id=plan.id;
  dispatch({type:'OZONE_GEAENDERT',id,dossier:a,notiz:'K5e geschützte Zonennotiz'});
  dispatch({type:'RECHERCHE_BELEG',dossier:b,neuerFall:{titel:'K5e Öffentlicher Fall'},fassung:{},zitat:'K5e lesbare Unterlage',art:'Text'});
  const fall=PROFIL.recherche.faelle.at(-1).id,beob=PROFIL.recherche.beobachtungen.at(-1).id;
  dispatch({type:'OZONE_UNTERLAGE',id,unterlage:beob,op:'verknuepfen'});
  return {id,fall,beob};
 },f);
 assert.ok(await p.evaluate(({id,beob})=>PROFIL.v===2&&PROFIL.zonen.find(z=>z.id===id).unterlagen.includes(beob),z));
 const dossier=async()=>{await p.evaluate(({b,beob})=>{xDossierOeffnen(b,beob);}, {b:f.b,beob:z.beob});await p.locator('#rch-u-'+z.beob).waitFor({state:'visible'});};
 const fall=async()=>{await p.evaluate(id=>xOeffnen(id),z.fall);await p.locator('#x-eintrag-'+z.beob).waitFor({state:'visible'});};
 const rch=p.locator('#rch-karte-'+z.beob),x=p.locator('#x-karte-'+z.beob);
 await dossier();assert.match(await rch.innerText(),/K5e Schutzpolygon · Polygon · /);
 await fall();assert.match(await x.innerText(),/K5e Schutzpolygon · Polygon · /);
 await x.locator('button').click();await ready();
 assert.equal(await p.evaluate(()=>VIEW.karte.auswahl),z.id);
 assert.match(await p.locator('#oz-koordinaten').innerText(),/Polygon/);
 // Keep a stale DOM callback, then verify it cannot navigate after lock.
 await dossier();
 await p.evaluate(({beob,a})=>{window.__k5eAlt=$('rch-karte-'+beob).querySelector('button').onclick;dispatch({type:'DOSSIER_SPERREN',id:a});},{beob:z.beob,a:f.a});
 assert.equal(await rch.count(),0);assert.doesNotMatch(await p.locator('#rch-u-'+z.beob).innerText(),/Schutzpolygon/);
 await p.evaluate(()=>window.__k5eAlt());
 assert.equal(await p.evaluate(()=>STATE.ui.modul),'dossier');
 await fall();assert.equal(await x.count(),0);assert.doesNotMatch(await p.locator('#x-eintrag-'+z.beob).innerText(),/Schutzpolygon/);
 // Locked zone mutation via stale unlink is denied without writes/log.
 const deny=await p.evaluate(({id,beob})=>{
  const before=JSON.stringify([STATE,PROFIL,localStorage.getItem(STORAGE_KEY),localStorage.getItem(PROFIL_KEY)]);
  dispatch({type:'OZONE_UNTERLAGE',id,unterlage:beob,op:'loesen'});
  return before===JSON.stringify([STATE,PROFIL,localStorage.getItem(STORAGE_KEY),localStorage.getItem(PROFIL_KEY)]);
 },z);
 assert.equal(deny,true);
 await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'karte'}));await ready();
 await p.click('#ktab-protokoll');await p.selectOption('#kp-objekt',z.id);
 const panel=p.locator('#kp-objekt').locator('..');
 assert.doesNotMatch(await panel.innerText(),/Schutzpolygon/);
 const main=await p.locator('#main').innerText();
 assert.doesNotMatch(main,/Schutzpolygon|geschützte Zonennotiz/);
 // Explicit controlled unlock; relationship and geometry were not removed.
 await p.evaluate(id=>dispatch({type:'DOSSIER_ENTSPERREN',id}),f.a);
 await p.evaluate(()=>{VIEW.karte.reiter='karte';});
 await dossier();assert.match(await rch.innerText(),/K5e Schutzpolygon · Polygon/);
 await fall();assert.match(await x.innerText(),/K5e Schutzpolygon · Polygon/);
 assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],[0,0,0]);
}).catch(e=>{console.error(e);process.exitCode=1;});
