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
   const first=dispatch({type:'DOSSIER_BILD',id:'P-0003',bild:b});
   const before=JSON.stringify(snapshot())===JSON.stringify(orig);
   const parallel=await dispatch({type:'DOSSIER_FOTO_HINZU',id:'P-0003',bild:d});
   const x=await first;if(!x.ok)throw Error(x.grund);
   const replace=exact()&&PROFIL.bilder['P-0003'].id===C.referenz(b).ref.id&&STATE.seq.log===seq+1;
   const y=await dispatch({type:'DOSSIER_FOTO_HINZU',id:'P-0003',bild:d,text:'Regression'});
   if(!y.ok)throw Error(y.grund);
   const gallery=exact()&&y.foto==='G-001'&&PROFIL.galerie['P-0003'][0].text==='Regression'&&
     PROFIL.seq['galerie:P-0003']===1&&JSON.parse(localStorage.getItem(PROFIL_KEY)).seq['galerie:P-0003']===1;
   const id=Object.keys(ARBEITS_IDENTITAETEN)[0];
   const identity=await dispatch({type:'LEGENDE_BILD',id,bild:d});
   if(!identity.ok)throw Error(identity.grund);
   const identityOk=exact()&&PROFIL.bilder['legende-'+id].id===C.referenz(d).ref.id;
   const removal=await dispatch({type:'DOSSIER_FOTO_ENTFERNT',id:'P-0003',foto:y.foto});
   const removed=removal.ok&&exact()&&!Object.hasOwn(PROFIL.galerie,'P-0003')&&PROFIL.seq['galerie:P-0003']===1;
   const next=await dispatch({type:'DOSSIER_FOTO_HINZU',id:'P-0003',bild:d,text:'Neue Aufnahme'});
   const nonReuse=next.ok&&next.foto==='G-002'&&PROFIL.seq['galerie:P-0003']===2&&exact();
   const retainedDb=await I.oeffnen(indexedDB);
   const retained=(await I.bildLesen(retainedDb,C.referenz(d).ref)).roh===d;retainedDb.close();
   const previous=snapshot();
   const rawSet=Storage.prototype.setItem;let fault=true;
   Storage.prototype.setItem=function(k,v){if(fault&&k===PROFIL_KEY){fault=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;
   try{quota=await dispatch({type:'DOSSIER_FOTO_HINZU',id:'P-0003',bild:e,text:'Quota'});}
   finally{Storage.prototype.setItem=rawSet;}
   const rolledBack=!quota.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(previous)&&PROFIL.seq['galerie:P-0003']===2&&localStorage.getItem(STORAGE_KEY+'.geometrie-transaktion')===null;
   const retried=await dispatch({type:'DOSSIER_FOTO_HINZU',id:'P-0003',bild:e,text:'Quota retry'});
   const reserveRetry=retried.ok&&retried.foto==='G-003'&&PROFIL.seq['galerie:P-0003']===3&&exact();
   const afterRetry=snapshot();
   const pending=dispatch({type:'DOSSIER_BILD',id:'P-0003',bild:b});bildSchreibWiderrufen();
   const stale=await pending;
   const revoked=!stale.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(afterRetry);
   const blocked=!Store.save(STATE)&&!profilSpeichern()&&!dispatch({type:'RESET'}).ok;
   return {before,parallel:!parallel.ok,replace,gallery,identityOk,removed,nonReuse,retained,rolledBack,reserveRetry,revoked,blocked,compact:!snapshot().profil.includes('data:image/jpeg;base64,')};
  });
  assert.deepEqual(result,{before:true,parallel:true,replace:true,gallery:true,identityOk:true,removed:true,nonReuse:true,retained:true,rolledBack:true,reserveRetry:true,revoked:true,blocked:true,compact:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-3c: actual app dispatch, IDB, raw pair publication, gallery, identity, quota rollback and revocation');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
