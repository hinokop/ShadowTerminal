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
   const dateiKey='s2b-fall-fixture';await RIDB.put(dateiKey,new Blob(['Beleg'],{type:'text/plain'}));
   dispatch({type:'RECHERCHE_BELEG',dossier:'P-0003',neuerFall:{titel:'Fall mit Beleg'},art:'Datei',fassung:{dateiname:'beleg.txt',groesse:5,typ:'text/plain',hash:null,anhang:dateiKey}});
   const fixtureFall=PROFIL.recherche.faelle.at(-1),fixtureBeob=PROFIL.recherche.beobachtungen.at(-1);
   if(!fixtureFall||!fixtureBeob)throw Error('Belegfixture fehlt');
   fixtureFall.naechsterSchritt={text:'Alter Schritt',am:'2026-01-01T00:00:00Z'};
   PROFIL.zonen[0].unterlagen=[fixtureBeob.id];if(!profilSpeichern())throw Error('Fixture nicht gespeichert');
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
   const orig=snapshot(),rawSet=Storage.prototype.setItem;
   document.body.classList.add('locked');bildSchreibWiderrufen();bildUiWiderrufen();
   authLog('Sitzung gesperrt','Outbox Regression');
   const saved=authOutboxLesenV3(),durable=saved.box.eintraege.length===1&&exact()&&JSON.stringify(snapshot())===JSON.stringify(orig);
   const locked=!(await authNachfuehrenV3()).ok;
   // Simulate loss of volatile events. The productive v3 loader is still blocked.
   AUTH_PENDING.length=0;document.body.classList.remove('locked');
   const recovered=authOutboxOffenV3()&&authOutboxLesenV3().roh===saved.roh;
   let fail=true;
   Storage.prototype.setItem=function(k,v){if(fail&&k===STORAGE_KEY){fail=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;try{quota=await authNachfuehrenV3();}finally{Storage.prototype.setItem=rawSet;}
   const rollback=!fail&&!quota.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(orig)&&authOutboxLesenV3().roh===saved.roh;
   fail=true;
   Storage.prototype.setItem=function(k,v){if(fail&&k===AUTH_V3_OUTBOX_KEY&&!JSON.parse(v).eintraege.length){fail=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let committed;try{committed=await authNachfuehrenV3();}finally{Storage.prototype.setItem=rawSet;}
   const count=()=>STATE.log.filter(e=>e.detail==='Outbox Regression').length;
   const ackFailure=!fail&&committed.ok&&exact()&&STATE.authNachweis.nr===saved.box.seq&&authOutboxLesenV3().roh===saved.roh&&count()===1;
   // Detached reset must preserve a pending or already receipted local
   // queue without advancing its receipt or touching the live stores.
   const resetZeit='2026-12-08T00:00:00Z',beforeReset=snapshot();
   const pendingReset=zustandResetPlanV3(orig,saved.roh,resetZeit);
   const ackReset=zustandResetPlanV3(beforeReset,saved.roh,resetZeit);
   if(!pendingReset.ok||!ackReset.ok)throw Error('Resetplan: '+(pendingReset.grund||ackReset.grund));
   const pendingTarget=JSON.parse(pendingReset.nach.zustand),ackTarget=JSON.parse(ackReset.nach.zustand);
   const resetPlan=pendingReset.nach.profil===orig.profil&&ackReset.nach.profil===beforeReset.profil&&
     pendingTarget.authNachweis===undefined&&JSON.stringify(ackTarget.authNachweis)===JSON.stringify(STATE.authNachweis)&&
     authOutboxPruefenV3(saved.roh,pendingTarget).eintraege.length===1&&authOutboxPruefenV3(saved.roh,ackTarget).eintraege.length===1&&
     ackTarget.log.length===1&&ackTarget.log[0].aktion==='Zustand zurückgesetzt'&&ackTarget.seq.log===STATE.seq.log+1&&
     JSON.stringify(ackTarget.dossiers.entitaeten)===JSON.stringify(STATE.dossiers.entitaeten)&&
     ackReset.datensaetze.length===0&&ackReset.umfang.dateibestaendeErhalten&&
     !zustandResetPlanV3(beforeReset,null,resetZeit).ok&&
     !zustandResetPlanV3(beforeReset,JSON.stringify({...saved.box,seq:0}),resetZeit).ok&&
     exact()&&JSON.stringify(snapshot())===JSON.stringify(beforeReset)&&authOutboxLesenV3().roh===saved.roh;
   const again=await authNachfuehrenV3();
   const once=again.ok&&again.status==='unveraendert'&&count()===1&&exact()&&!authOutboxOffenV3()&&authOutboxLesenV3().box.seq===saved.box.seq;
   const badRaw=JSON.stringify({...authOutboxLesenV3().box,seq:0});
   localStorage.setItem(AUTH_V3_OUTBOX_KEY,badRaw);
   const before=snapshot(),bad=await authNachfuehrenV3();
   const corrupt=!bad.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(before)&&localStorage.getItem(AUTH_V3_OUTBOX_KEY)===badRaw;
   localStorage.setItem(AUTH_V3_OUTBOX_KEY,JSON.stringify({...saved.box,eintraege:[]}));
   fail=true;
   Storage.prototype.setItem=function(k,v){if(fail&&k===AUTH_V3_OUTBOX_KEY){fail=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   try{authLog('Sitzung beendet','Outbox Regression 2');}finally{Storage.prototype.setItem=rawSet;}
   const volatile=!fail&&authOutboxRAMOffenV3()&&AUTH_PENDING.length===1;
   const retry=await authNachfuehrenV3(),done=retry.ok&&exact()&&!authOutboxOffenV3()&&STATE.authNachweis.nr===saved.box.seq+1;
   // A storage read can fail after the queue update itself succeeded.
   authLog('Sitzung beendet','Outbox Readback Regression');
   const prior=STATE.authNachweis.nr,rawGet=Storage.prototype.getItem;
   let written=false,readFailed=false;
   Storage.prototype.setItem=function(k,v){
     const result=rawSet.call(this,k,v);
     if(k===AUTH_V3_OUTBOX_KEY&&JSON.parse(v).eintraege.length===0)written=true;
     return result;
   };
   Storage.prototype.getItem=function(k){
     if(k===AUTH_V3_OUTBOX_KEY&&written&&!readFailed){readFailed=true;throw new Error('simulated readback failure');}
     return rawGet.call(this,k);
   };
   let late;
   try{late=await authNachfuehrenV3();}finally{Storage.prototype.setItem=rawSet;Storage.prototype.getItem=rawGet;}
   const second=await authNachfuehrenV3();
   const lateAck=written&&readFailed&&late.ok&&!second.ok&&exact()&&!authOutboxOffenV3()&&STATE.authNachweis.nr===prior+1&&STATE.log.filter(e=>e.detail==='Outbox Readback Regression').length===1;
   const importBase=snapshot(),importRaw=localStorage.getItem(AUTH_V3_OUTBOX_KEY),source=JSON.parse(importBase.zustand);
   source.authNachweis={strom:'0'.repeat(32),nr:999};source.agent.status='Standby';source.agent.notizen='Importtext';
   const imported=zustandImportPlanV3(importBase,JSON.stringify(source),'Historie.json',importRaw,resetZeit);
   if(!imported.ok)throw Error(imported.grund);
   const target=JSON.parse(imported.nach.zustand),targetProfile=JSON.parse(imported.nach.profil),localState=JSON.parse(importBase.zustand);
   const changed=JSON.parse(JSON.stringify(source));changed.dossiers.entitaeten['P-0003'].notizen.push({id:'DN-999',text:'Fremd'});
   const dup=JSON.parse(JSON.stringify(source));dup.log.push({...dup.log[0]});
   const importPlan=JSON.stringify(target.authNachweis)===JSON.stringify(localState.authNachweis)&&target.agent.status==='Standby'&&
     JSON.stringify(target.agent.dokumente)===JSON.stringify(localState.agent.dokumente)&&target.log.every(e=>e.id>localState.seq.log)&&
     target.log[0].importLogId===source.log[0].id&&target.log[0].importQuelle==='Historie.json'&&
     imported.umfang.fremderAuthNachweisVerworfen&&JSON.stringify(targetProfile.bilder)===JSON.stringify(PROFIL.bilder)&&
     !zustandImportPlanV3(importBase,JSON.stringify(changed),'Historie.json',importRaw,resetZeit).ok&&
     !zustandImportPlanV3(importBase,JSON.stringify(dup),'Historie.json',importRaw,resetZeit).ok&&
     !zustandImportPlanV3(importBase,JSON.stringify(source),'Historie.json',null,resetZeit).ok&&
     exact()&&JSON.stringify(snapshot())===JSON.stringify(importBase)&&localStorage.getItem(AUTH_V3_OUTBOX_KEY)===importRaw;
   const denied=!(await dispatch({type:'V3_AUTH_NACHFUEHRUNG',modulDaten:{roh:saved.roh}})).ok;
   return {importPlan,resetPlan,durable,locked,recovered,rollback,ackFailure,once,corrupt,volatile,done,lateAck,denied,bindings:JSON.stringify(PROFIL.bilder)===JSON.stringify(JSON.parse(orig.profil).bilder)};
  });
  assert.deepEqual(result,{importPlan:true,resetPlan:true,durable:true,locked:true,recovered:true,rollback:true,ackFailure:true,once:true,corrupt:true,volatile:true,done:true,lateAck:true,denied:true,bindings:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-4c5c: durable auth outbox, volatile loss, quota rollback, idempotent ack and corruption refusal');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
