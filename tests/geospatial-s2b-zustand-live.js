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
   const first=await dispatch({type:'NAVIGATION',modul:'dossier'});if(!first.ok)throw Error(first.grund);
   const nav=exact()&&STATE.ui.modul==='dossier'&&STATE.seq.log===seq+1;
   {
    const id=Object.keys(ARBEITS_IDENTITAETEN).find(x=>x!==aktiveLegendeId());
    const identity=await dispatch({type:'LEGENDE_GEWECHSELT',legende:id});
    const identityOk=identity.ok&&exact()&&PROFIL.identitaet===id&&STATE.agent.legende===id;
    const value='Transaktionaler Profiltext';
    const tx=await dispatch({type:'TEXT_GEAENDERT',feld:'notizen',wert:value});
    const text=tx.ok&&exact()&&PROFIL.profiltexte.notizen.text===value&&STATE.agent.notizen===value;
    const n=STATE.seq.log,unchanged=await dispatch({type:'TEXT_GEAENDERT',feld:'notizen',wert:value});
    const noOp=unchanged.ok&&unchanged.status==='unveraendert'&&STATE.seq.log===n;
    const event={modul:'System',aktion:'Fixture auth',detail:'Regression',t:new Date().toISOString()};
    const auth=await dispatch({type:'AUTH_EREIGNIS',liste:[event,{...event,aktion:'Fixture auth 2'}]});
    const logged=auth.ok&&exact()&&STATE.seq.log===n+2&&STATE.log.at(-2).aktion===event.aktion;
    const bad=await dispatch({type:'AUTH_EREIGNIS',liste:[{modul:'System'}]});
    const denied=!bad.ok&&exact();
    let ex=null;const logVor=STATE.seq.log;
    const ausgabe=await zustandExportLiveV3((text,datei)=>{ex={text,datei};return true;});
    if(!ausgabe.ok||!ex||JSON.stringify(JSON.parse(ex.text))!==JSON.stringify(STATE)||JSON.parse(ex.text).version!==5||
       STATE.seq.log!==logVor+1||STATE.log.at(-1).detail!==ex.datei||!exact())throw Error('S4 state export: '+(ausgabe.grund||'scope/log/readback'));
    const vorExport=snapshot(),exportSet=Storage.prototype.setItem;let exportFault=true,exportCalls=0;
    Storage.prototype.setItem=function(k,v){if(exportFault&&k===STORAGE_KEY){exportFault=false;throw new DOMException('Quota','QuotaExceededError');}return exportSet.call(this,k,v);};
    let failedExport;try{failedExport=await zustandExportLiveV3(()=>{exportCalls++;return true;});}finally{Storage.prototype.setItem=exportSet;}
    if(failedExport.ok||exportCalls||!exact()||JSON.stringify(snapshot())!==JSON.stringify(vorExport))throw Error('S4 state export quota');
    const historical=JSON.parse(snapshot().zustand);historical.version=4;
    const oldImport=zustandImportPlanV3(snapshot(),JSON.stringify(historical),'old.json',localStorage.getItem(AUTH_V3_OUTBOX_KEY));
    const foreign=JSON.parse(snapshot().zustand);foreign.dossiers.entitaeten['P-0003'].notizen.push({id:'DN-999',text:'Fremd'});
    const foreignImport=zustandImportPlanV3(snapshot(),JSON.stringify(foreign),'foreign.json',localStorage.getItem(AUTH_V3_OUTBOX_KEY));
    if(oldImport.ok||foreignImport.ok||!exact())throw Error('S4 historical/different dossier import must stay protected');
    if(!/^Dossierbestand weicht vom Export ab: Zustandsimport nur ohne zwischenzeitliche Dossieränderung möglich$/.test(foreignImport.grund))throw Error('S4 dossier import reason: '+foreignImport.grund);
    const expected=JSON.parse(orig.profil).bilder;
    const bindings=JSON.stringify(PROFIL.bilder)===JSON.stringify(expected);
    const previous=snapshot(),rawSet=Storage.prototype.setItem;let fault=true;
    Storage.prototype.setItem=function(k,v){if(fault&&k===PROFIL_KEY){fault=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
    VIEW.draft['ta-notizen']='Nicht verlieren';
    let quota;try{quota=await autosaveFlush('ta-notizen','notizen');}finally{Storage.prototype.setItem=rawSet;}
    const rollback=!quota.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(previous)&&VIEW.draft['ta-notizen']==='Nicht verlieren';
    const saved=await autosaveFlush('ta-notizen','notizen');
    const draft=saved.ok&&exact()&&VIEW.draft['ta-notizen']===undefined&&STATE.agent.notizen==='Nicht verlieren';
    return {nav,identityOk,text,noOp,logged,denied,bindings,rollback,draft,compact:!snapshot().profil.includes('data:image/jpeg;base64,')};
   }
  });
  assert.deepEqual(result,{nav:true,identityOk:true,text:true,noOp:true,logged:true,denied:true,bindings:true,rollback:true,draft:true,compact:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-4a: detached state actions, log batches, identity, text draft retention and quota rollback');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
