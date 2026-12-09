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
   const id='P-0003',orig=snapshot();
   const call=async a=>{const r=await dispatch(a);if(!r?.ok)throw Error(r?.grund||a.type);if(!exact())throw Error('Rohpaar '+a.type);return r;};
   const ao=await call({type:'AUSGANG_ANGELEGT',name:'Test Ausgang',art:ART_AUSGANG[0],adresse:'Test',ll:[52,13]});
   await call({type:'AUSGANG_ORT',id:ao.id,ll:[53,14]});
   const location=PROFIL.ausgang.find(x=>x.id===ao.id).ll[0]===53;
   const pin=await call({type:'PIN_ANGELEGT',ll:[52,13],name:'Test Pin',dossier:id});
   await call({type:'SICHTUNG_HINZU',id,ort:'Test',pin:pin.id,guete:'plausibel'});
   await call({type:'DOSSIER_ORT',id,ll:[52,13]});
   const k='pin:'+pin.id+':ops';
   await call({type:'EXPORT_VERMERKT',schluessel:k,name:'test.txt',sha:'a'.repeat(64)});
   const exportOk=PROFIL.exporte[k].sha==='a'.repeat(64);
   const bad=await dispatch({type:'EXPORT_VERMERKT',schluessel:'pin:PIN-999999:ops',name:'test.txt',sha:'a'.repeat(64)});
   const exportDenied=!bad.ok&&exact();
   const f=PROFIL.kartenProtokoll.frist===24?48:24;
   await call({type:'KARTENPROTOKOLL_FRIST',stunden:f});
   const frist=PROFIL.kartenProtokoll.frist===f;
   await call({type:'KARTENPROTOKOLL_LEEREN'});
   const cleared=PROFIL.kartenProtokoll.eintraege.length===0&&PROFIL.pins.some(x=>x.id===pin.id);
   const before=snapshot(),rawSet=Storage.prototype.setItem;let fault=true;
   Storage.prototype.setItem=function(k,v){if(fault&&k===PROFIL_KEY){fault=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;try{quota=await dispatch({type:'KARTE_BEREINIGEN'});}finally{Storage.prototype.setItem=rawSet;}
   const rollback=!quota.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(before);
   await call({type:'KARTE_BEREINIGEN'});
   const cleanup=!PROFIL.pins.length&&!PROFIL.zonen.length&&!Object.keys(PROFIL.koord).length&&PROFIL.karteBlanko&&PROFIL.ausgang.every(x=>x.ll===null)&&Object.values(STATE.dossiers.entitaeten).every(d=>!d.sichtungen?.length)&&PROFIL.exporte[k].sha==='a'.repeat(64);
   await call({type:'AUSGANG_GELOESCHT',id:ao.id});
   const deleted=!PROFIL.ausgang.some(x=>x.id===ao.id);
   return {location,exportOk,exportDenied,frist,cleared,rollback,cleanup,deleted,bindings:JSON.stringify(PROFIL.bilder)===JSON.stringify(JSON.parse(orig.profil).bilder)};
  });
  assert.deepEqual(result,{location:true,exportOk:true,exportDenied:true,frist:true,cleared:true,rollback:true,cleanup:true,deleted:true,bindings:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-4b4: map metadata, export reference, protocol management and atomic cleanup');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
