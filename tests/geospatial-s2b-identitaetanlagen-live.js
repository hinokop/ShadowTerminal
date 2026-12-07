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
   const orig=snapshot(),key=identitaetDateiSchluessel('haupt','H-01');
   await RIDB.put(key,new File(['Altbestand'],'alt.txt',{type:'text/plain'}));
   const read=()=>identitaetDateiLesenV3('haupt','H-01',rchKontextV3());
   const legacy=await (await read()).text()==='Altbestand';
   const put=f=>identitaetAnlageAktionV3('haupt','H-01','setzen',f,rchKontextV3());
   const first=new File(['Version 1'],'eins.txt',{type:'text/plain'});
   const deny=!(await dispatch({type:'V3_IDENTITAET_ANLAGE',modulDaten:{id:'haupt',nr:'H-01',op:'entfernen'}})).ok&&
     !(await identitaetAnlageAktionV3('haupt','A-01','setzen',first,()=>true)).ok;
   const one=await put(first),ref1=PROFIL.identitaetAnlagen[key];
   const stored=one.ok&&exact()&&identitaetAnlageRefV3(ref1)&&ref1.hash===await rchHash(first)&&await (await read()).text()==='Version 1';
   const before=snapshot(),rawSet=Storage.prototype.setItem;let fail=true;
   const second=new File(['Version 2'],'zwei.txt',{type:'text/plain'});
   Storage.prototype.setItem=function(k,v){if(fail&&k===PROFIL_KEY){fail=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;try{quota=await put(second);}finally{Storage.prototype.setItem=rawSet;}
   const rollback=!fail&&!quota.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(before)&&await (await read()).text()==='Version 1';
   const two=await put(second),ref2=PROFIL.identitaetAnlagen[key];
   const replaced=two.ok&&exact()&&ref2.anhang!==ref1.anhang&&await (await read()).text()==='Version 2'&&await (await RIDB.get(ref1.anhang)).text()==='Version 1';
   await RIDB.put(ref2.anhang,new File(['Abweichung'],'zwei.txt',{type:'text/plain'}));
   let mismatch=false;try{await read();}catch(e){mismatch=true;}
   const invalid=!identitaetAnlagenGueltigV3({...PROFIL,identitaetAnlagen:{[key]:{...ref2,hash:null}}});
   const stale=!(await identitaetAnlageAktionV3('haupt','H-01','setzen',first,()=>false)).ok;
   const removed=await identitaetAnlageAktionV3('haupt','H-01','entfernen',null,rchKontextV3());
   const repeat=await identitaetAnlageAktionV3('haupt','H-01','entfernen',null,rchKontextV3());
   const tombstone=removed.ok&&repeat.status==='unveraendert'&&exact()&&PROFIL.identitaetAnlagen[key]===false&&await read()===null&&
      !!await RIDB.get(ref1.anhang)&&!!await RIDB.get(ref2.anhang)&&await (await RIDB.get(key)).text()==='Altbestand';
   const nav=await dispatch({type:'NAVIGATION',modul:'profil'});if(!nav.ok)throw Error(nav.grund);
   VIEW.profilReiter='tarn';renderModule();
   return {legacy,deny,stored,rollback,replaced,mismatch,invalid,stale,tombstone,bindings:JSON.stringify(PROFIL.bilder)===JSON.stringify(JSON.parse(orig.profil).bilder)};
  });
  assert.deepEqual(result,{legacy:true,deny:true,stored:true,rollback:true,replaced:true,mismatch:true,invalid:true,stale:true,tombstone:true,bindings:true});
  await p.waitForFunction(()=>!document.getElementById('id-nr-H-01').disabled);
  await p.locator('#id-datei-H-01').setInputFiles({name:'ui.txt',mimeType:'text/plain',buffer:Buffer.from('UI Version')});
  await p.waitForFunction(()=>!BILD_SCHREIB_AKTIV&&PROFIL.identitaetAnlagen?.['identitaet:haupt:H-01']?.dateiname==='ui.txt');
  await p.waitForFunction(()=>!document.getElementById('id-nr-H-01').disabled);
  const ui=await p.evaluate(async()=>({exact:bildSchreibRohGleich(bildSchreibPaar()),text:await (await identitaetDateiLesenV3('haupt','H-01',rchKontextV3())).text(),shown:document.getElementById('id-nr-H-01').closest('tr').innerText.includes('ui.txt')}));
  assert.deepEqual(ui,{exact:true,text:'UI Version',shown:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-4c5d: legacy attachment, immutable staged versions, tombstone, rollback, hash refusal and file picker');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
