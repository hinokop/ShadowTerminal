'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await b.newContext({viewport:{width:1400,height:1000},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>r.abort());
  await p.goto(APP_STANDARD);await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');await p.click('#gate-go');
  await p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  const result=await p.evaluate(async()=>{
   dispatch({type:'OZONE_ANGELEGT',ll:[52,13],name:'S2b Schreibgrenze'});
   const lock=await K5_SCHREIBZUGRIFF.exklusivWechseln(()=>true);
   if(!lock.ok)throw Error('Fixture lease unavailable');
   const old=bildSchreibPaar(),M=PROFIL_BILD_MIGRATION,I=PROFIL_BILD_IDB,C=PROFIL_BILD_CODEC;
   const a='data:image/jpeg;base64,YQ==',b='data:image/jpeg;base64,YWI=',d='data:image/jpeg;base64,YWJj',e='data:image/jpeg;base64,YWJjZA==';
   const q=JSON.parse(old.profil);q.bilder={'P-0003':a};q.galerie={};
   const plan=PROFIL_BILD_START.vorbereiten({zustand:old.zustand,profil:JSON.stringify(q)},'f'.repeat(32),SCENARIO);
   if(!plan.ok)throw Error(plan.grund);
   const db=await I.oeffnen(indexedDB);await I.staging(db,plan);db.close();
   // Only the test installs the v3 live pair; starter is still disabled.
   const initial=JSON.parse(plan.manifest.nach);
   PROFIL.v=3;PROFIL.bilder=initial.bilder;PROFIL.galerie=initial.galerie;
   localStorage.setItem(PROFIL_KEY,dossierProfilText());localStorage.setItem(STORAGE_KEY,JSON.stringify(STATE));
   const snapshot=()=>bildSchreibPaar(),exact=()=>bildSchreibRohGleich(snapshot());
   const orig=snapshot(),id='P-0003',other=alleEntitaeten().find(x=>x.id!==id&&!dossierGesperrt(x)).id;
   const call=async a=>{const r=await dispatch(a);if(!r?.ok)throw Error(r?.grund||a.type);if(!exact())throw Error('Rohpaar '+a.type);return r;};
   const p=await call({type:'PIN_ANGELEGT',ll:[52.51,13.41],name:'Test Pin',dossier:id});
   await call({type:'PIN_GEAENDERT',id:p.id,notiz:'Test'});
   const pin=PROFIL.pins.find(x=>x.id===p.id);
   await call({type:'SICHTUNG_HINZU',id,ort:'Test',pin:p.id,guete:'plausibel'});
   const si=STATE.dossiers.entitaeten[id].sichtungen.at(-1);
   const paired=pin.sichtung===si.id&&si.pin===p.id;
   await call({type:'SICHTUNG_BEWERTET',id,sid:si.id,guete:'gesichert'});
   await call({type:'SICHTUNG_ENTFERNT',id,sid:si.id});
   const unpaired=!pin.sichtung;
   await call({type:'PIN_ENTFERNT',id:p.id});
   const removed=!PROFIL.pins.some(x=>x.id===p.id);
   const p2=await call({type:'PIN_ANGELEGT',ll:[52,13],dossier:id});
   await call({type:'SICHTUNG_HINZU',id,ort:'52.00000, 13.00000',pin:p2.id,guete:'plausibel'});
   const sid=STATE.dossiers.entitaeten[id].sichtungen.at(-1).id;
   const otherPin=PROFIL.pins.find(x=>x.id===p2.id);
   await call({type:'PIN_GEAENDERT',id:p2.id,dossier:other});
   const rebind=otherPin.dossier===other&&!otherPin.sichtung&&!STATE.dossiers.entitaeten[id].sichtungen.find(x=>x.id===sid).pin;
   const p3=await call({type:'PIN_ANGELEGT',ll:[52,13],dossier:id});
   await call({type:'SICHTUNG_HINZU',id,ort:'52.00000, 13.00000',pin:p3.id,guete:'plausibel'});
   const sid3=STATE.dossiers.entitaeten[id].sichtungen.at(-1).id;
   await call({type:'PIN_ENTFERNT',id:p3.id});
   const pinDetach=!STATE.dossiers.entitaeten[id].sichtungen.find(x=>x.id===sid3).pin&&
     STATE.dossiers.entitaeten[id].sichtungen.find(x=>x.id===sid3).ort==='52.00000, 13.00000'&&
     PROFIL_ZUSTAND_VALIDIERUNG.querbezuege(STATE,PROFIL,SCENARIO).length===0;
   await call({type:'VERBINDUNG_ANGELEGT',von:id,nach:other,typ:SCENARIO.verbindungstypen[0],bewertung:'A1'});
   const v=STATE.dossiers.eigeneKanten.at(-1);
   await call({type:'VERBINDUNG_GELOESCHT',id:v.id,dossier:id});
   const edge=!STATE.dossiers.eigeneKanten.some(x=>x.id===v.id);
   VIEW.draft['dn-'+id]='Test Note';
   const n=await call({type:'DOSSIER_NOTIZ',id,text:'Test Note'});
   const note=STATE.dossiers.entitaeten[id].notizen.some(x=>x.id===n.id)&&VIEW.draft['dn-'+id]===undefined;
   const before=snapshot(),rawSet=Storage.prototype.setItem;let fault=true;
   Storage.prototype.setItem=function(k,v){if(fault&&k===PROFIL_KEY){fault=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;try{quota=await dossierNotizLoeschenDauerhaft(id,n.id,'Terminal');}finally{Storage.prototype.setItem=rawSet;}
   const rollback=!!quota.fehler&&exact()&&JSON.stringify(snapshot())===JSON.stringify(before);
   const gone=await dossierNotizLoeschenDauerhaft(id,n.id,'Terminal');
   const deleted=gone.ok&&exact()&&!STATE.dossiers.entitaeten[id].notizen.some(x=>x.id===n.id);
   await call({type:'DOSSIER_SPERREN',id});
   const denied=!(await dispatch({type:'DOSSIER_NOTIZ',id,text:'Denied'})).ok;
   return {paired,unpaired,removed,rebind,pinDetach,edge,note,rollback,deleted,denied,bindings:JSON.stringify(PROFIL.bilder)===JSON.stringify(JSON.parse(orig.profil).bilder)};
  });
  assert.deepEqual(result,{paired:true,unpaired:true,removed:true,rebind:true,pinDetach:true,edge:true,note:true,rollback:true,deleted:true,denied:true,bindings:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-4b2: pin/sighting pair, edges, notes, rollback and protected targets');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
