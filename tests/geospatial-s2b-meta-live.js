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
   const seq=STATE.seq.log,orig=snapshot();
   const id='P-0003',status=SCENARIO.dossierStatus.find(x=>x.id!==STATE.dossiers.entitaeten[id].status).id;
   const s=await dispatch({type:'DOSSIER_STATUS',id,status});
   const statusOk=s.ok&&exact()&&STATE.dossiers.entitaeten[id].status===status&&STATE.seq.log===seq+1;
   const k=await dispatch({type:'DOSSIER_KURZLAGE',id,inhalt:'<p>Test Kurzlage</p>'});
   const kurz=k.ok&&exact()&&STATE.dossiers.entitaeten[id].kurzlage.includes('Test Kurzlage');
   const kp=PROFIL.kartenProtokoll.seq;
   const c=await dispatch({type:'DOSSIER_ORT',id,ll:[52.51,13.41]});
   const coord=c.ok&&exact()&&PROFIL.koord[id][0]===52.51&&PROFIL.kartenProtokoll.seq===kp+1;
   const z=await dispatch({type:'OZONE_ANGELEGT',ll:[52.6,13.5],name:'S2b v3 Zone'});
   if(!z.ok)throw Error(z.grund);
   const zoneId=z.id,zone=exact()&&PROFIL.zonen.some(x=>x.id===zoneId)&&PROFIL.kartenProtokoll.seq===kp+2;
   const edited=await dispatch({type:'OZONE_GEAENDERT',id:zoneId,name:'S2b Zone 2',dossier:id});
   const edit=edited.ok&&exact()&&PROFIL.zonen.find(x=>x.id===zoneId).dossier===id;
   const previous=snapshot(),rawSet=Storage.prototype.setItem;let fault=true;
   Storage.prototype.setItem=function(k,v){if(fault&&k===PROFIL_KEY){fault=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;try{quota=await dispatch({type:'DOSSIER_SPERREN',id});}finally{Storage.prototype.setItem=rawSet;}
   const rollback=!quota.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(previous)&&!PROFIL.gesperrt.includes(id);
   const lockResult=await dispatch({type:'DOSSIER_SPERREN',id});
   const locked=lockResult.ok&&exact()&&PROFIL.gesperrt.includes(id);
   const lockedPair=snapshot(),blocked=await dispatch({type:'OZONE_ENTFERNT',id:zoneId}),blocked2=await dispatch({type:'DOSSIER_ORT',id,ll:null}),unlock=await dispatch({type:'DOSSIER_ENTSPERREN',id});
   const denied=!blocked.ok&&!blocked2.ok&&!unlock.ok&&JSON.stringify(snapshot())===JSON.stringify(lockedPair);
   const opened=await dispatch({type:'DOSSIER_GEOEFFNET',id,navigieren:true});
   const open=opened.ok&&exact()&&STATE.dossiers.auswahl===id&&STATE.ui.modul==='dossier'&&PROFIL.gesperrt.includes(id);
   return {statusOk,kurz,coord,zone,edit,rollback,locked,denied,open,bindings:JSON.stringify(PROFIL.bilder)===JSON.stringify(JSON.parse(orig.profil).bilder)};
  });
  assert.deepEqual(result,{statusOk:true,kurz:true,coord:true,zone:true,edit:true,rollback:true,locked:true,denied:true,open:true,bindings:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-4b1: detached dossier metadata, zone protocol, lock commit and rollback, protected targets');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
