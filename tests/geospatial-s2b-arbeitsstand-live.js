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
   const orig=snapshot();
   const call=async a=>{const r=await dispatch(a);if(!r?.ok)throw Error(r?.grund||a.type);if(!exact())throw Error('Rohpaar '+a.type);return r;};
   const dos='P-0003';
   await call({type:'DOSSIER_GEOEFFNET',id:dos,navigieren:true});
   const pin=await call({type:'PIN_ANGELEGT',ll:[52,13],name:'Standpin'});
   Object.assign(VIEW.karte,{lat:52,lon:13,zoom:11,auswahl:pin.id});
   X_VIEW.id=fixtureFall.id;VIEW.dtab='sichtungen';
   const beforeSave=snapshot(),rawSet=Storage.prototype.setItem;let fail=true;
   Storage.prototype.setItem=function(k,v){if(fail&&k===PROFIL_KEY){fail=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;try{quota=await asSpeichern();}finally{Storage.prototype.setItem=rawSet;}
   const saveRollback=!fail&&!quota.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(beforeSave);
   const saved=await asSpeichern(),stand=JSON.stringify(PROFIL.arbeitsstand);
   const savedOk=saved.ok&&exact()&&PROFIL.arbeitsstand.dossier===dos&&PROFIL.arbeitsstand.karte.auswahl===pin.id;
   await call({type:'NAVIGATION',modul:'akten'});
   Object.assign(VIEW.karte,{lat:40,lon:5,zoom:6,auswahl:null});
   const beforeRestore=snapshot();fail=true;
   Storage.prototype.setItem=function(k,v){if(fail&&k===STORAGE_KEY){fail=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let restore;try{restore=await asWiederherstellen();}finally{Storage.prototype.setItem=rawSet;}
   const restoreRollback=!fail&&!restore.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(beforeRestore)&&VIEW.karte.zoom===6;
   const loaded=await asWiederherstellen();
   const restored=loaded.ok&&exact()&&snapshot().profil===beforeRestore.profil&&STATE.ui.modul==='dossier'&&VIEW.karte.zoom===11&&JSON.stringify(PROFIL.arbeitsstand)===stand;
   await call({type:'PIN_ENTFERNT',id:pin.id});
   await call({type:'DOSSIER_SPERREN',id:dos});
   const skipped=await asWiederherstellen();
   const skips=skipped.ok&&exact()&&!VIEW.karte.auswahl;
   const beforeAuth=snapshot();
   document.body.classList.add('locked');bildSchreibWiderrufen();bildUiWiderrufen();
   authLog('Sitzung gesperrt','Fixture');authLog('Authentifizierung fehlgeschlagen','Fixture');
   const blocked=!(await authNachfuehrenV3()).ok&&AUTH_PENDING.length===2&&JSON.stringify(snapshot())===JSON.stringify(beforeAuth);
   document.body.classList.remove('locked');
   const authBefore=snapshot();fail=true;
   Storage.prototype.setItem=function(k,v){if(fail&&k===STORAGE_KEY){fail=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let authQuota;try{authQuota=await authNachfuehrenV3();}finally{Storage.prototype.setItem=rawSet;}
   const authRollback=!fail&&!authQuota.ok&&AUTH_PENDING.length===2&&exact()&&JSON.stringify(snapshot())===JSON.stringify(authBefore);
   const log=await authNachfuehrenV3(),again=await authNachfuehrenV3();
   const authOk=log.ok&&!again.ok&&AUTH_PENDING.length===0&&exact()&&snapshot().profil===authBefore.profil&&STATE.log.filter(x=>x.detail==='Fixture'&&x.aktion==='Sitzung gesperrt').length===1&&STATE.log.filter(x=>x.detail==='Fixture'&&x.aktion==='Authentifizierung fehlgeschlagen').length===1;
   return {saveRollback,savedOk,restoreRollback,restored,skips,blocked,authRollback,authOk,bindings:JSON.stringify(PROFIL.bilder)===JSON.stringify(JSON.parse(orig.profil).bilder)};
  });
  assert.deepEqual(result,{saveRollback:true,savedOk:true,restoreRollback:true,restored:true,skips:true,blocked:true,authRollback:true,authOk:true,bindings:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-4c5a: work stand, postcommit view, quota rollback and deferred authentication log');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
