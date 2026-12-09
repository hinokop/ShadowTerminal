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
   const id='P-0003',e0=entitaet(id),name=e0.name,orig=snapshot();
   const call=async a=>{const r=await dispatch(a);if(!r?.ok)throw Error(r?.grund||a.type);if(!exact())throw Error('Rohpaar '+a.type);return r;};
   const edit={type:'DOSSIER_BEARBEITET',id,name:'S2b v3 Name',land:e0.land,aliase:e0.aliase.join(','),rolle:e0.rolle,eckdaten:e0.eckdaten.join('\n')};
   const pending=dispatch(edit),detached=e0.name===name;
   const edited=await pending;if(!edited.ok)throw Error(edited.grund);
   const standard=exact()&&entitaet(id)===e0&&e0.name===edit.name&&PROFIL.aenderungen[id].name===edit.name;
   await call({type:'DOSSIER_ZURUECKGESETZT',id});
   const restored=exact()&&e0.name===name&&!PROFIL.aenderungen[id];
   const n=await call({type:'DOSSIER_ANGELEGT',typ:'Person',name:'Eigener Test',land:'DE'});
   const own=entitaet(n.id);await call({type:'DOSSIER_BEARBEITET',id:n.id,name:'Eigener Test neu',land:'DE'});
   const ownEdit=exact()&&entitaet(n.id)===own&&own.name==='Eigener Test neu';
   await call({type:'NAVIGATION',modul:'karte'});
   const form={geometrie:{v:1,typ:'rechteck',ecken:[[52,13],[52.01,13.01]]}},kp=PROFIL.kartenProtokoll.seq;
   const z=await zoneGeometrieExklusiv({art:'anlegen',form,name:'v3 Form'},()=>true);
   if(!z.ok)throw Error(z.grund);
   const zz=PROFIL.zonen.find(x=>x.id===z.id),created=exact()&&PROFIL.v===3&&zz.geometrie.typ==='rechteck'&&PROFIL.kartenProtokoll.seq===kp+1;
   const revision=KARTE_GEOMETRIE_PROFIL.zoneRevision(zz),change={art:'bearbeiten',id:z.id,revision,form:{geometrie:{v:1,typ:'rechteck',ecken:[[52,13],[52.02,13.02]]}}};
   const before=snapshot(),rawSet=Storage.prototype.setItem;let fault=true;
   Storage.prototype.setItem=function(k,v){if(fault&&k===PROFIL_KEY){fault=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;try{quota=await zoneGeometrieExklusiv(change,()=>true);}finally{Storage.prototype.setItem=rawSet;}
   const rollback=!quota.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(before);
   const revoked=!(await zoneGeometrieExklusiv(change,()=>false)).ok;
   const changed=await zoneGeometrieExklusiv(change,()=>true);
   const update=changed.ok&&exact()&&KARTE_GEOMETRIE_PROFIL.zoneRevision(PROFIL.zonen.find(x=>x.id===z.id))!==revision;
   const stale=!(await zoneGeometrieExklusiv(change,()=>true)).ok;
   const denied=!(await dispatch({type:'V3_GEOMETRIE',auftrag:{art:'anlegen',form}})).ok;
   return {detached,standard,restored,ownEdit,created,rollback,revoked,update,stale,denied,bindings:JSON.stringify(PROFIL.bilder)===JSON.stringify(JSON.parse(orig.profil).bilder)};
  });
  assert.deepEqual(result,{detached:true,standard:true,restored:true,ownEdit:true,created:true,rollback:true,revoked:true,update:true,stale:true,denied:true,bindings:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-4b3b: detached dossier edits, standard reset, geometry v3 editor adapter, stale revisions and quota rollback');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
