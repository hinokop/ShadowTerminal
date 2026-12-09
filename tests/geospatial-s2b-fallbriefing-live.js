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
   const id=fixtureFall.id,bid=fixtureBeob.id,orig=snapshot();
   const call=async a=>{const r=await dispatch(a);if(!r?.ok)throw Error(r?.grund||a.type);if(!exact())throw Error('Rohpaar '+a.type);return r;};
   await call({type:'V3_FALL_ALTSCHRITT',modulDaten:{}});
   const migrated=!fixtureFall.naechsterSchritt&&fixtureFall.eintraege.some(e=>e.uid==='altschritt'&&e.erfasst==='2026-01-01T00:00:00Z');
   const noOp=await dispatch({type:'V3_FALL_ALTSCHRITT',modulDaten:{}});
   const repeat=noOp.ok&&noOp.status==='unveraendert';
   const n=await call({type:'V3_FALL_EINTRAG',modulDaten:{id,op:'anlegen',art:'frage',text:'<p>Test Frage</p>'}});
   const uid=n.id;
   await call({type:'V3_FALL_EINTRAG',modulDaten:{id,op:'bearbeiten',uid,text:'<p>Neue Frage</p>'}});
   await call({type:'V3_FALL_EINTRAG',modulDaten:{id,op:'erledigt',uid,wert:true}});
   const edited=fixtureFall.eintraege.some(e=>e.uid===uid&&e.erledigt&&xTextPlain(e.text)==='Neue Frage');
   const invalid=!(await dispatch({type:'V3_FALL_EINTRAG',modulDaten:{id,op:'anlegen',art:'frage',text:'x'.repeat(501)}})).ok;
   await call({type:'V3_FALL_EINTRAG',modulDaten:{id,op:'loeschen',uid}});
   const removed=!fixtureFall.eintraege.some(e=>e.uid===uid);
   // S4: follow the actual navigation entrypoints, not merely awaited dispatch.
   const opened=await xOeffnen(id);
   const detail=await xDossierOeffnen('P-0003',bid);
   const unterlage=document.getElementById('rch-u-'+bid);
   if(!opened||!detail||STATE.ui.modul!=='dossier'||STATE.dossiers.auswahl!=='P-0003'||!unterlage||!VIEW.recherche.unterlagenOffen.has('P-0003')||!exact())throw Error('S4 case evidence navigation');
   const repeated=snapshot();
   if(!await xDossierOeffnen('P-0003',bid)||await terminalNavigation('open',['P-0003'])!==0||JSON.stringify(snapshot())!==JSON.stringify(repeated))throw Error('S4 repeated dossier navigation must be unchanged');
   if(!await xZurKarte(xFall(id)))throw Error('S4 case map navigation');
   const count=xPins(xFall(id)).length,beforePick=VIEW.karte.pick;
   if(beforePick!=='X:'+id)throw Error('S4 case pick missing');
   BILD_SCHREIB_AKTIV=true;
   try{
     if(await xPinSetzen(id,[52.1,13.1]))throw Error('S4 busy pin accepted');
     if(VIEW.karte.pick!==beforePick||xPins(xFall(id)).length!==count||!exact())throw Error('S4 busy pin lost draft');
   }finally{BILD_SCHREIB_AKTIV=false;}
   if(!await xPinSetzen(id,[52.1,13.1])||STATE.ui.modul!=='x'||X_VIEW.id!==id||xPins(xFall(id)).length!==count+1||!exact())throw Error('S4 case pin return');
   const navPin=xPins(xFall(id)).at(-1);
   BILD_SCHREIB_AKTIV=true;
   try{if(await terminalNavigation('map',[])!==1||STATE.ui.modul!=='x'||!exact())throw Error('S4 busy terminal map false success');}
   finally{BILD_SCHREIB_AKTIV=false;}
   if(await terminalNavigation('map',[navPin])!==0||STATE.ui.modul!=='karte'||!exact())throw Error('S4 terminal map pin');
   if(await terminalNavigation('map',[])!==0||STATE.ui.modul!=='karte'||!exact())throw Error('S4 terminal map');
   const pin=await call({type:'PIN_ANGELEGT',ll:[52,13],name:'Fallpin',dossier:'P-0003',xFall:id});
   const previous=snapshot(),rawSet=Storage.prototype.setItem;let fault=true;
   Storage.prototype.setItem=function(k,v){if(fault&&k===PROFIL_KEY){fault=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;try{quota=await dispatch({type:'V3_FALL_LOESCHEN',modulDaten:{id}});}finally{Storage.prototype.setItem=rawSet;}
   const rollback=!quota.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(previous)&&PROFIL.zonen[0].unterlagen.includes(bid);
   await xLoeschen(id);
   const gone=exact()&&!xFall(id)&&!PROFIL.recherche.beobachtungen.some(b=>b.id===bid)&&!PROFIL.zonen.some(z=>z.unterlagen?.includes(bid))&&PROFIL.pins.some(p=>p.id===pin.id)&&!!entitaet('P-0003');
   const retained=(await (await RIDB.get(dateiKey)).text())==='Beleg';
   const next=await call({type:'V3_FALL_ANLEGEN',modulDaten:{titel:'Nachfolger'}});
   const newId=Number(next.id.slice(2))>Number(id.slice(2));
   return {migrated,repeat,edited,invalid,removed,rollback,gone,retained,newId,bindings:JSON.stringify(PROFIL.bilder)===JSON.stringify(JSON.parse(orig.profil).bilder)};
  });
  assert.deepEqual(result,{migrated:true,repeat:true,edited:true,invalid:true,removed:true,rollback:true,gone:true,retained:true,newId:true,bindings:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-4c2: case briefing, legacy step, atomic case deletion, retained evidence file and ID reserve');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
