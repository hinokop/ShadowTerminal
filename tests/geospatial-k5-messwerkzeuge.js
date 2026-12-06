'use strict';
const assert=require('node:assert/strict');
const {run}=require('./_geospatial-k2-anbindung');
run('K5d Messwerkzeuge',async({p,f,ka,click,ready,hit,anfragen,bildAnfragen,wetterAnfragen,sperren,testKey,status,providerDrain})=>{
 const snapshot=()=>p.evaluate(()=>({s:localStorage.getItem(STORAGE_KEY),p:localStorage.getItem(PROFIL_KEY),n:STATE.seq.log}));
 const before=await snapshot(),choose=mod=>p.selectOption('#k-v2-mess-wahl',mod);
 const pts=()=>p.evaluate(()=>VIEW.karte.messErweitert?.messung.punkte);
 const result=()=>p.locator('#k-v2-mess-ergebnis').innerText();
 // Positive readiness contract, not an extra sync/render to enable the
 // control. The real browser must deliver its own style-load transition.
 await ready();
 await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready()&&$('k-v2-mess-wahl')&&!$('k-v2-mess-wahl').disabled);
 assert.equal(await p.locator('#k-v2-mess-wahl').isEnabled(),true,'measurement enabled after asynchronous layer installation');
 await choose('strecke');await click([52.5,13.4],ka);await click([52.503,13.403]);await click([52.507,13.407]);
 assert.deepEqual((await pts())[0],[52.5,13.4]);assert.equal((await pts()).length,3);
 assert.match(await result(),/Gesamt: .*2 Abschnitte/);
 await p.locator('#k-v2-mess-abschnitte summary').click();assert.equal(await p.locator('#k-v2-mess-abschnitte li').count(),2);
 await click([52.503,13.407]);assert.equal((await pts()).length,4);
 assert.equal(await p.locator('#k-v2-mess-abschnitte').evaluate(e=>e.open),true,'expanded list stays open');
 assert.equal(await p.locator('#k-v2-mess-abschnitte li').count(),3);
 await p.click('#k-v2-mess-undo');assert.equal((await pts()).length,3);
 assert.equal(await p.locator('#k-v2-mess-abschnitte').evaluate(e=>e.open),true);
 const text=await result();await p.click('#k-v2-mess-fertig');assert.equal(await p.evaluate(()=>VIEW.karte.messErweitert.messung.fertig),true);
 assert.equal(await p.locator('#k-v2-mess-abschnitte').evaluate(e=>e.open),true);
 // Neigung uses the real map camera; measurement values and geographic
 // inputs remain exact, including the completed measurement's provenance.
 const geo=await p.evaluate(()=>JSON.stringify(VIEW.karte.messErweitert));
 await p.click('#k-v2-geneigt');await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.camera()?.pitch>=59);
 assert.equal(await result(),text);assert.equal(await p.evaluate(()=>JSON.stringify(VIEW.karte.messErweitert)),geo);
 await p.click('#k-v2-flach');await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.camera()?.pitch===0&&KARTE_V2_DEV.adapter()?.camera()?.bearing===0);
 assert.equal(await result(),text);assert.equal(await p.evaluate(()=>JSON.stringify(VIEW.karte.messErweitert)),geo);
 await click([52.503,13.407]);assert.equal(await result(),text);assert.equal((await pts()).length,3);
 await p.click('#k-v2-mess-undo');assert.equal((await pts()).length,2);assert.equal(await p.evaluate(()=>VIEW.karte.messErweitert.messung.fertig),false);
 await p.click('#k-v2-mess-clear');assert.equal(await p.locator('#k-v2-mess-editor').isVisible(),false);
 // Measurements never enter the feature registry or persist.
 await choose('flaeche');for(const q of [[52.503,13.403],[52.503,13.407],[52.507,13.407]])await click(q);
 assert.match(await result(),/Fläche: .*Umfang:/);assert.equal(await p.locator('#k-v2-mess-fertig').isEnabled(),true);
 assert.equal(await p.evaluate(()=>KARTE_V2_DEV.adapter().hitTest(KARTE_V2_DEV.adapter().project([52.504,13.406]))?.id||null),null);
 await p.click('#k-v2-mess-clear');
 await choose('radius');await click([52.503,13.403]);await click([52.507,13.407]);assert.match(await result(),/Radius: .*Fläche: .*Umfang:/);
 await choose('winkel');for(const q of [[52.503,13.403],[52.503,13.407],[52.507,13.407]])await click(q);assert.match(await result(),/Peilung A→B: .*Winkel bei B:/);
 await choose('koordinaten');await click([52.5,13.4],ka);assert.match(await result(),/52,5000000°.*13,4000000°/);
 await p.locator('#k-v2-mess-clear').focus();await p.keyboard.press('Escape');
 assert.equal(await p.locator('#k-v2-mess-editor').isVisible(),false);
 assert.deepEqual(await snapshot(),before,'no primary writes/log for measurement');
 // A real legend filter must revoke both coordinates and result; enabling
 // it again never revives the previous measurement. Settings storage may
 // legitimately change, the primary pair/log must not.
 await choose('koordinaten');await click([52.5,13.4],ka);await p.click('#k-v2-mess-fertig');
 await p.locator('#k-v2-legende summary').click();await p.uncheck('#k-v2-eb-sichtungen');
 assert.equal(await p.evaluate(()=>VIEW.karte.messErweitert),null);
 assert.equal(await p.locator('#k-v2-mess-editor').isVisible(),false);
 await p.check('#k-v2-eb-sichtungen');await p.locator('#k-v2-legende summary').click();
 assert.equal(await p.evaluate(()=>VIEW.karte.messErweitert),null);
 assert.deepEqual(await snapshot(),before,'layer setting does not persist measurement');
 // Explicit provider-fixture style transitions while a completed
 // measurement is visible. No application-level sync forced by the test.
 assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],[0,0,0]);
 await testKey();await ready();
 const styleBefore=await snapshot();
 await choose('strecke');await click([52.503,13.403]);await click([52.507,13.407]);await p.click('#k-v2-mess-fertig');
 const styleGeo=await p.evaluate(()=>JSON.stringify(VIEW.karte.messErweitert)),styleText=await result();
 for(const [modus,erwartet] of [['shadow','Shadow bereit'],['voyager','Voyager bereit'],['leer','Ohne Basiskarte']]){
  await p.click('#k-v2-'+modus);await status(erwartet);
  await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready()&&!$('k-v2-mess-wahl').disabled);
  assert.equal(await result(),styleText);
  assert.equal(await p.evaluate(()=>JSON.stringify(VIEW.karte.messErweitert)),styleGeo);
 }
 await ready();await providerDrain();
 assert.ok(anfragen.some(q=>q.art==='tile'),'positive explicit provider control');
 assert.equal(wetterAnfragen.length,0,'measurement does not enable weather');
 assert.deepEqual(await snapshot(),styleBefore,'style change does not persist measurement');
 const netAfterStyle=[anfragen.length,bildAnfragen.length,wetterAnfragen.length];
 await p.click('#k-v2-mess-clear');
 // Real snap identity, including completed result, is revoked on dossier lock.
 await choose('koordinaten');await click([52.5,13.4],ka);await p.click('#k-v2-mess-fertig');await sperren();
 assert.equal(await p.evaluate(()=>VIEW.karte.messErweitert),null);
 assert.equal(await p.locator('#k-v2-mess-editor').isVisible(),false);
 // Real renderer fallback preserves an authorized free-point measurement.
 await choose('flaeche');for(const q of [[52.503,13.403],[52.503,13.407],[52.507,13.407]])await click(q);
 const measure=await result(),raw=await snapshot();
 await p.evaluate(()=>{
   const a=KARTE_V2_DEV.adapter(),orig=maplibregl.Map.prototype.flyTo;let map;
   maplibregl.Map.prototype.flyTo=function(...args){map=this;return orig.apply(this,args);};
   try{a.flyTo({...a.camera(),duration:0});}finally{maplibregl.Map.prototype.flyTo=orig;}
   if(!map)throw Error('real map not observed');
   map.fire('error',{sourceId:'shadow-v2-mess',error:new Error('K5 fixture: measurement source')});
 });
 await p.waitForSelector('#k-v2-rueckfall');await p.waitForSelector('#k-svg .k-messung-erweitert path',{state:'attached'});
 assert.equal(await p.locator('#k-mess-ergebnis').innerText(),measure);
 await p.click('#k-mess-undo');assert.equal(await p.locator('#k-mess-fertig').isEnabled(),false);
 await p.locator('#k-svg').scrollIntoViewIfNeeded();
 const pt=await p.evaluate(()=>{const svg=$('k-svg'),P=karteProj(),q=new DOMPoint(P.px(13.407),P.py(52.507)).matrixTransform(svg.getScreenCTM());return [q.x,q.y];});
 await p.mouse.click(...pt);assert.equal(await p.locator('#k-mess-fertig').isEnabled(),true);
 await p.click('#k-mess-fertig');assert.deepEqual(await snapshot(),raw);
 // A rejected direct import must clear even the completed SVG result,
 // despite its lack of a normal render path.
 await p.evaluate(()=>dispatch({type:'PROFIL_IMPORT',profil:{v:99},datei:'invalid.json'}));
 assert.equal(await p.evaluate(()=>VIEW.karte.messErweitert),null);
 assert.equal(await p.locator('#k-mess-editor').isVisible(),false);
 assert.equal(await p.locator('#k-svg .k-messung-erweitert').count(),0);
 assert.deepEqual(await snapshot(),raw);
 await p.selectOption('#k-mess-wahl','koordinaten');
 await p.locator('#k-svg').scrollIntoViewIfNeeded();
 const point=await p.evaluate(()=>{const svg=$('k-svg'),P=karteProj(),q=new DOMPoint(P.px(13.403),P.py(52.503)).matrixTransform(svg.getScreenCTM());return [q.x,q.y];});
 await p.mouse.click(...point);assert.equal(await p.locator('#k-mess-fertig').isEnabled(),true);
 await p.evaluate(()=>Zugang.sperren('K5 Messprobe'));
 assert.equal(await p.evaluate(()=>VIEW.karte.messErweitert),null);
 await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');await p.click('#gate-go');
 await p.waitForFunction(()=>!document.body.classList.contains('locked'));
 assert.equal(await p.evaluate(()=>VIEW.karte.messErweitert),null);
 // Module departure with a newly started actual measurement.
 const prefix=await p.locator('#k-mess-wahl').isVisible()?'k':'k-v2';
 await p.locator('#'+prefix+'-mess-wahl').selectOption('koordinaten');
 assert.ok(await p.evaluate(()=>VIEW.karte.messErweitert));
 await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'dossier'}));assert.equal(await p.evaluate(()=>VIEW.karte.messErweitert),null);
 await providerDrain();assert.deepEqual([anfragen.length,bildAnfragen.length,wetterAnfragen.length],netAfterStyle,'offline remainder performs no new provider requests');
}).catch(e=>{console.error(e);process.exitCode=1;});
