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
   const ok=await arbeitsProfilSpeichern('arbeitsstatus','Aktiv');
   const radar=Object.fromEntries(AGENT_RADAR.map(k=>[k[0],42]));
   const saved=await arbeitsProfilSpeichern('agentRadar',radar);
   const fields=ok&&saved&&exact()&&PROFIL.arbeitsstatus==='Aktiv'&&JSON.stringify(PROFIL.agentRadar)===JSON.stringify(radar);
   const invalid=!(await arbeitsProfilSpeichern('bilder',{}))&&!(await arbeitsProfilSpeichern('agentRadar',{sprache:101}))&&exact();
   const f=await call({type:'V3_FALL_ANLEGEN',modulDaten:{titel:'Test Fall',dossier:id}});
   const live=xFall(f.id);
   await call({type:'V3_FALL_BEARBEITEN',modulDaten:{id:f.id,titel:'Test Fall neu',html:'<p>Kurzlage</p>',zustand:'laufend',bewertung:'belastbar',begruendung:'Test'}});
   const edited=live===xFall(f.id)&&live.titel==='Test Fall neu'&&live.frage==='Kurzlage';
   const pin=await call({type:'PIN_ANGELEGT',ll:[52,13],name:'Fallpin',dossier:id});
   const linked=await xVerknuepfen(live,'pins',pin.id,false);
   const links=linked&&exact()&&live.pins.includes(pin.id)&&live.dossiers.includes(id);
   const before=snapshot(),rawSet=Storage.prototype.setItem;let fault=true;
   Storage.prototype.setItem=function(k,v){if(fault&&k===PROFIL_KEY){fault=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;try{quota=await xVerknuepfen(live,'pins',pin.id,true);}finally{Storage.prototype.setItem=rawSet;}
   const rollback=!quota&&exact()&&JSON.stringify(snapshot())===JSON.stringify(before)&&live.pins.includes(pin.id);
   const unlinked=await xVerknuepfen(live,'pins',pin.id,true);
   const removed=unlinked&&exact()&&!live.pins.includes(pin.id);
   const forbidden=!(await dispatch({type:'V3_FALL_BEZUG',modulDaten:{id:f.id,art:'titel',ziel:id,loesen:false}})).ok;
   let invoked=false;const blocked=!xSchreiben(()=>{invoked=true;return true;})&&!invoked;
   const beforeSwitch=snapshot();
   const refusals=['IMPORT','RESET','PROFIL_IMPORT','PROFIL_LEEREN'].every(type=>dispatch({type})?.ok===false);
   const fake=new File(['{}'],'fixture.json',{type:'application/json'});
   const invalidProfile=await profilImportieren(fake);const profileMessage=!invalidProfile.ok&&document.getElementById('sys-msg').textContent.includes('Profil nicht übernommen');
   importFile(fake);const stateMessage=document.getElementById('sys-msg').textContent.includes('Zustandsimport für Format 3 noch nicht freigegeben');
   const dataSwitch=refusals&&profileMessage&&stateMessage&&exact()&&JSON.stringify(snapshot())===JSON.stringify(beforeSwitch);
   const own=await call({type:'DOSSIER_ANGELEGT',typ:'Person',name:'Bereinigung Test',land:'DE',aliase:'',rolle:'Test',eckdaten:'X',koord:'52.5, 13.4',bild:b});
   await call({type:'V3_FALL_ANLEGEN',modulDaten:{titel:'Eigener Bezug',dossier:own.id}});
   const clearBase=snapshot(),clearRaw=localStorage.getItem(AUTH_V3_OUTBOX_KEY),clearTime='2026-12-08T00:00:00Z';
   const cleared=profilLeerenPlanV3(clearBase,clearRaw,clearTime);
   if(!cleared.ok)throw Error(cleared.grund);
   const cp=JSON.parse(cleared.nach.profil),cs=JSON.parse(cleared.nach.zustand),bp=JSON.parse(clearBase.profil);
   const clearPlan=cp.v===3&&!cp.eigene.length&&!Object.keys(cp.bilder).length&&!cp.pins.length&&!cp.zonen.length&&
     !cs.dossiers.entitaeten[own.id]&&cp.seq['dossier'+own.id[0]]>=Number(own.id.slice(2))&&cp.seq.pin>=bp.seq.pin&&cp.seq.zone>=bp.seq.zone&&
     cp.recherche.faelle.length===bp.recherche.faelle.length&&cp.recherche.faelle.every(f=>!xDossiers(f).includes(own.id)&&!xPins(f).length)&&
     cleared.datensaetze.length===0&&cleared.umfang.dateibestaendeErhalten&&exact()&&JSON.stringify(snapshot())===JSON.stringify(clearBase);
   const lockedProfile={...bp,gesperrt:[id]};
   const clearRefused=!profilLeerenPlanV3({...clearBase,profil:JSON.stringify(lockedProfile)},clearRaw,clearTime).ok;
   const badProfile=JSON.parse(beforeSwitch.profil);badProfile.identitaetAnlagen={'invalid-slot':false};
   const invalidImagePlan=!bildAktionsplanV3({zustand:beforeSwitch.zustand,profil:JSON.stringify(badProfile)},{type:'DOSSIER_BILD',id,bild:b}).ok;
   return {fields,invalid,edited,links,rollback,removed,forbidden,blocked,dataSwitch,invalidImagePlan,clearPlan,clearRefused,bindings:JSON.stringify(PROFIL.bilder[id])===JSON.stringify(JSON.parse(orig.profil).bilder[id])};
  });
  assert.deepEqual(result,{fields:true,invalid:true,edited:true,links:true,rollback:true,removed:true,forbidden:true,blocked:true,dataSwitch:true,invalidImagePlan:true,clearPlan:true,clearRefused:true,bindings:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-4c1: work profile and case metadata, allowlist, preserved aliases, quota rollback');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
