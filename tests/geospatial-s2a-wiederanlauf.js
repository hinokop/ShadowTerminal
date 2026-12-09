'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await b.newContext({viewport:{width:1400,height:1000},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>r.abort());
  const login=async()=>{await p.goto(APP_STANDARD);await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');await p.click('#gate-go');await p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));};
  await login();
  const base=await p.evaluate(()=>{
   dispatch({type:'OZONE_ANGELEGT',ll:[52,13],name:'S2a Recovery'});
   dispatch({type:'DOSSIER_BILD',id:'P-0003',bild:'data:image/jpeg;base64,YWJj'});
   const k=PROFIL_BILD_KOORDINATOR.schluessel;
   const vor={zustand:localStorage.getItem(k.zustand),profil:localStorage.getItem(k.profil)};
   const a=PROFIL_ZUSTAND_VALIDIERUNG;
   return {vor,stateOk:isValidState(JSON.parse(vor.zustand)),parity:JSON.stringify(MODULES.map(m=>m.id))===JSON.stringify(a.MODULE_IDS)&&JSON.stringify(STATUS_LISTE)===JSON.stringify(a.STATUS)};
  });
  assert.ok(base.stateOk&&base.parity);assert.equal(JSON.parse(base.vor.zustand).version,5);
  assert.equal(JSON.parse(base.vor.profil).bilder['P-0003'],'data:image/jpeg;base64,YWJj');
  const k='fieldterminal.v1';
  async function stage(id,kind){
   return p.evaluate(async({vor,id,kind,k})=>{
    const B=PROFIL_BILD_START,M=PROFIL_BILD_MIGRATION,I=PROFIL_BILD_IDB;
    const good=B.vorbereiten(vor,id,SCENARIO);
    if(!good.ok)throw new Error(good.grund);
    const bad={...vor,zustand:'{"version":5}'};
    const invalid=B.vorbereiten(bad,id,SCENARIO);
    const p0=kind==='invalid'?M.vorbereiten(bad,id):good;
    const db=await I.oeffnen(indexedDB);await I.staging(db,p0);db.close();
    localStorage.setItem(k,p0.manifest.vor.zustand);
    localStorage.setItem(k+'.profil',kind==='neu'?p0.manifest.nach:p0.manifest.vor.profil);
    localStorage.setItem(k+'.bildmigration',p0.journal);
    return {marker:p0.journal,profile:p0.manifest.nach,rejectsInvalid:!invalid.ok};
   },{vor:base.vor,id,kind,k});
  }
  const alt=await stage('a'.repeat(32),'alt');assert.ok(alt.rejectsInvalid);
  await login();
  const recovered=await p.evaluate(k=>({marker:localStorage.getItem(k+'.bildmigration'),mode:K5_SCHREIBZUGRIFF.modus,zone:PROFIL.zonen.some(z=>z.name==='S2a Recovery'),bild:PROFIL.bilder['P-0003']}),k);
  assert.deepEqual(recovered,{marker:null,mode:'exklusiv',zone:true,bild:'data:image/jpeg;base64,YWJj'});
  const invalid=await stage('b'.repeat(32),'invalid');
  await p.goto(APP_STANDARD);await p.waitForFunction(()=>K5_SCHREIBZUGRIFF.modus==='gesperrt');
  assert.deepEqual(await p.evaluate(k=>({state:localStorage.getItem(k),marker:localStorage.getItem(k+'.bildmigration'),loaded:typeof APP_BEREIT}),k),{state:'{"version":5}',marker:invalid.marker,loaded:'undefined'});
  const neu=await stage('c'.repeat(32),'neu');
  await p.goto(APP_STANDARD);await p.waitForFunction(()=>!!window.K5_STARTSTATUS);
  assert.deepEqual(await p.evaluate(k=>({state:localStorage.getItem(k),profile:localStorage.getItem(k+'.profil'),marker:localStorage.getItem(k+'.bildmigration'),loaded:APP_BEREIT}),k),{state:base.vor.zustand,profile:neu.profile,marker:null,loaded:false});
  await p.goto(APP_STANDARD);await p.waitForFunction(()=>!!window.K5_STARTSTATUS);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k+'.profil'),k),neu.profile);
  await p.fill('#gate-pw','pw-test-123');await p.click('#gate-go');
  await p.waitForFunction(()=>APP_BEREIT&&!document.body.classList.contains('locked')&&!BILD_SCHREIB_AKTIV&&!AUTH_V3_AKTIV);
  assert.deepEqual(await p.evaluate(()=>({v:PROFIL.v,exact:bildSchreibRohGleich(bildSchreibPaar()),ref:PROFIL_BILD_CODEC.refOk(PROFIL.bilder['P-0003'])})),{v:3,exact:true,ref:true});
  assert.deepEqual(errors,[]);
  console.log('S2a-1: actual state schema, verified legacy recovery, invalid state and protected v3 restart');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
