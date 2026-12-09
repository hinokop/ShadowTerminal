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
   // Test-only detached live fixture. No productive v3 startup or dispatch
   // of a v3 write action; restore before normal app resumes.
   const k=STORAGE_KEY,old={v:PROFIL.v,bilder:PROFIL.bilder,galerie:PROFIL.galerie,gesperrt:PROFIL.gesperrt};
   const raw=[localStorage.getItem(k),localStorage.getItem(PROFIL_KEY)];
   const lock=await K5_SCHREIBZUGRIFF.exklusivWechseln(()=>true);
   if(!lock.ok)throw Error('Fixture lease unavailable');
   const id=Object.keys(ARBEITS_IDENTITAETEN)[0],C=PROFIL_BILD_CODEC,I=PROFIL_BILD_IDB,M=PROFIL_BILD_MIGRATION;
   const roh='data:image/jpeg;base64,YQ==',plan=M.vorbereiten({zustand:'{"version":5}',profil:JSON.stringify({v:1,bilder:{'P-0003':roh,['legende-'+id]:roh},galerie:{'P-0003':[{id:'G-001',bild:roh}]}})},'e'.repeat(32));
   const db=await I.oeffnen(indexedDB);await I.staging(db,plan);db.close();
   const q=JSON.parse(plan.manifest.nach),e=entitaet('P-0003'),host=document.createElement('div');document.body.appendChild(host);
   const wait=async(pred)=>{for(let i=0;i<100;i++){if(pred())return true;await new Promise(r=>setTimeout(r,10));}return false;};
   try{
    PROFIL.v=3;PROFIL.bilder=q.bilder;PROFIL.galerie=q.galerie;
    const portrait=bildFeld(bildPfad(e,e.id),'Portrait','Leer'),identity=bildFeld(bildPfad({},'legende-'+id),'Identität','Leer');
    const gallery=bildUiGalerie(e,q.galerie[e.id][0],{alt:'Galerie'},'main');
    const svg=s('svg',null,bildUiSvg(bildPfad(e,e.id),{width:30,height:30}));
    host.append(portrait,identity,gallery,svg);
    const all=await wait(()=>[portrait.querySelector('img'),identity.querySelector('img'),gallery].every(x=>x.getAttribute('src')===roh)&&svg.querySelector('image').getAttribute('href')===roh);
    bildUiWiderrufen('main');
    const cleared=[portrait.querySelector('img'),identity.querySelector('img'),gallery].every(x=>!x.hasAttribute('src'))&&!svg.querySelector('image').hasAttribute('href');
    PROFIL.gesperrt=[...old.gesperrt,e.id];
    const denied=bildFeld(bildPfad(e,e.id),'Denied','Leer');host.append(denied);
    await new Promise(r=>setTimeout(r,80));
    const blocked=!denied.querySelector('img').hasAttribute('src');
    PROFIL.gesperrt=old.gesperrt;
    const stale=bildFeld(bildPfad(e,e.id),'Stale','Leer');host.append(stale);bildUiWiderrufen();
    await new Promise(r=>setTimeout(r,80));
    const cancelled=!stale.querySelector('img').hasAttribute('src');
    const modal=bildUiGalerie(e,q.galerie[e.id][0],{alt:'Dialog'},'dialog');
    bestaetigen('Test',modal,'Schließen',()=>{});
    const dialogShown=await wait(()=>modal.getAttribute('src')===roh);
    $('dlg').close();
    const dialogCleared=await wait(()=>!modal.hasAttribute('src'));
    return {all,cleared,blocked,cancelled,dialogShown,dialogCleared,unchanged:raw[0]===localStorage.getItem(k)&&raw[1]===localStorage.getItem(PROFIL_KEY)};
   }finally{bildUiWiderrufen();Object.assign(PROFIL,old);host.remove();}
  });
  assert.deepEqual(result,{all:true,cleared:true,blocked:true,cancelled:true,dialogShown:true,dialogCleared:true,unchanged:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-2a: actual HTML, SVG, identity and gallery adapters, detached fixture, revoked and blocked consumers');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
