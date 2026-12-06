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
   const id='P-0003',other=alleEntitaeten().find(x=>x.id!==id&&!dossierGesperrt(x)).id,A=DOSSIER_ENTSPERR_AUTH_V3;
   const call=async a=>{const r=await dispatch(a);if(!r?.ok)throw Error(r?.grund||a.type);if(!exact())throw Error('Rohpaar '+a.type);return r;};
   await call({type:'DOSSIER_SPERREN',id});
   const before=snapshot(),wrong=await A.pruefen(A.kontext(id),'wrong'),direct=await dispatch({type:'DOSSIER_ENTSPERREN',id,freigabe:{}});
   const denied=!wrong&&!direct.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(before);
   const token=await A.pruefen(A.kontext(id),'pw-test-123');
   if(!token)throw Error('No token');
   const mismatch=await dispatch({type:'DOSSIER_ENTSPERREN',id:other,freigabe:token});
   const replay=await dispatch({type:'DOSSIER_ENTSPERREN',id,freigabe:token});
   const bound=!mismatch.ok&&!replay.ok&&PROFIL.gesperrt.includes(id);
   const stale=await A.pruefen(A.kontext(id),'pw-test-123');
   await call({type:'AUTH_EREIGNIS',liste:[{modul:'System',aktion:'Fixture',detail:'Changed',t:new Date().toISOString()}]});
   const staleResult=await dispatch({type:'DOSSIER_ENTSPERREN',id,freigabe:stale});
   const revoked=!staleResult.ok&&PROFIL.gesperrt.includes(id);
   const rawSet=Storage.prototype.setItem,quotaToken=await A.pruefen(A.kontext(id),'pw-test-123'),saved=snapshot();let fault=true;
   Storage.prototype.setItem=function(k,v){if(fault&&k===PROFIL_KEY){fault=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;try{quota=await dispatch({type:'DOSSIER_ENTSPERREN',id,freigabe:quotaToken});}finally{Storage.prototype.setItem=rawSet;}
   const rollback=!quota.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(saved)&&PROFIL.gesperrt.includes(id);
   const request=terminalSudoKennwort(id);TERMINAL_ZUSTAND.sudo.puffer='pw-test-123';await terminalSudoEingabe();
   const sudoToken=await request;
   if(!sudoToken||typeof sudoToken!=='object')throw Error('Sudo grant missing');
   await call({type:'DOSSIER_ENTSPERREN',id,freigabe:sudoToken});
   const unlocked=!PROFIL.gesperrt.includes(id)&&!TERMINAL_ZUSTAND.sudo;
   await call({type:'DOSSIER_SPERREN',id});
   const once=await dispatch({type:'DOSSIER_ENTSPERREN',id,freigabe:sudoToken});
   const used=!once.ok;
   await call({type:'DOSSIER_ENTSPERREN',id,freigabe:await A.pruefen(A.kontext(id),'pw-test-123')});
   const note=await dossierNotizDauerhaft(id,'Terminal test','Terminal');
   const appended=note.ok&&exact()&&STATE.dossiers.entitaeten[id].notizen.some(n=>n.id===note.id&&n.text==='Terminal test');
   return {denied,bound,revoked,rollback,unlocked,used,appended};
  });
  assert.deepEqual(result,{denied:true,bound:true,revoked:true,rollback:true,unlocked:true,used:true,appended:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-4b3a: one-use dossier authorization, sudo prompt, stale/foreign grants, quota rollback and durable note append');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
