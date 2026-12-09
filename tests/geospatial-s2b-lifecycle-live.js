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
   VIEW.draft['ta-notizen']='Batch A';VIEW.draft['ta-einschr']='Batch B';
   let fail=true;
   Storage.prototype.setItem=function(k,v){if(fail&&k===PROFIL_KEY){fail=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;try{quota=await autosaveAlle();}finally{Storage.prototype.setItem=rawSet;}
   const rollback=!fail&&!quota.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(orig)&&VIEW.draft['ta-notizen']==='Batch A'&&VIEW.draft['ta-einschr']==='Batch B';
   const seq=STATE.seq.log,r=await autosaveAlle();
   const batch=r.ok&&exact()&&STATE.seq.log===seq+2&&STATE.agent.notizen==='Batch A'&&STATE.agent.einschraenkungen==='Batch B'&&!autosaveEntwuerfeV3().length;
   const bad=await dispatch({type:'V3_TEXT_BATCH',liste:[{feld:'notizen',wert:'x'},{feld:'notizen',wert:'y'}]});
   const invalid=!bad.ok&&exact()&&STATE.agent.notizen==='Batch A';
   const stable=snapshot(),restoreBlocked=!Store.wiederherstellen(JSON.stringify({...STATE,version:0}))&&JSON.stringify(snapshot())===JSON.stringify(stable)&&exact();
   VIEW.draft['ta-notizen']='Während Sperre behalten';
   Zugang.sperren('Lifecycle Regression');
   const blocked=!(await autosaveAlle()).ok&&document.body.classList.contains('locked')&&AUTH_PENDING.some(e=>e.aktion==='Sitzung gesperrt')&&VIEW.draft['ta-notizen']==='Während Sperre behalten'&&exact();
   return {rollback,batch,invalid,restoreBlocked,blocked,bindings:JSON.stringify(PROFIL.bilder)===JSON.stringify(JSON.parse(orig.profil).bilder)};
  });
  assert.deepEqual(result,{rollback:true,batch:true,invalid:true,restoreBlocked:true,blocked:true,bindings:true});
  await p.fill('#gate-pw','pw-test-123');await p.click('#gate-go');
  await p.waitForFunction(()=>!document.body.classList.contains('locked')&&!BILD_SCHREIB_AKTIV&&!BILD_TEXT_AKTIV&&!AUTH_PENDING.length&&STATE.agent.notizen==='Während Sperre behalten');
  const unlocked=await p.evaluate(()=>({exact:bildSchreibRohGleich(bildSchreibPaar()),draft:autosaveEntwuerfeV3().length,lock:STATE.log.filter(e=>e.aktion==='Sitzung gesperrt'&&e.detail==='Lifecycle Regression').length,unlock:STATE.log.filter(e=>e.aktion==='Sitzung wieder freigegeben').length}));
  assert.deepEqual(unlocked,{exact:true,draft:0,lock:1,unlock:1});
  assert.deepEqual(errors,[]);
  console.log('S2b-4c5b: batched text persistence, quota rollback, direct rollback boundary and real lock/unlock lifecycle');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
