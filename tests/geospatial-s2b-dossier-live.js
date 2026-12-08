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
   const action={type:'DOSSIER_ANGELEGT',typ:'Person',name:'S2b Dossier',land:'DE',aliase:'A, B',rolle:'Test',eckdaten:'X\nY',koord:'52.5, 13.4',bild:b};
   const pending=dispatch(action);
   const before=JSON.stringify(snapshot())===JSON.stringify(orig);
   const x=await pending;if(!x.ok)throw Error(x.grund);
   const id=x.id,created=exact()&&entitaet(id).name===action.name&&STATE.dossiers.entitaeten[id].reg.startsWith('REG-')&&
     PROFIL.bilder[id].id===C.referenz(b).ref.id&&PROFIL.koord[id][0]===52.5&&STATE.seq.log===seq+1&&STATE.dossiers.auswahl===id;
   const photo=await dispatch({type:'DOSSIER_FOTO_HINZU',id,bild:d,text:'Test'});if(!photo.ok)throw Error(photo.grund);
   const call=async a=>{const r=await dispatch(a);if(!r?.ok||!exact())throw Error(r?.grund||a.type);return r;};
   const f=await call({type:'V3_FALL_ANLEGEN',modulDaten:{titel:'Dossierbezug',dossier:id}});
   const pin=await call({type:'PIN_ANGELEGT',ll:[52,13],name:'Verknüpft',dossier:id,xFall:f.id});
   await call({type:'SICHTUNG_HINZU',id,ort:'52.00000, 13.00000',pin:pin.id,guete:'plausibel'});
   const zone=await call({type:'OZONE_ANGELEGT',ll:[52,13],name:'Dossierzone'});
   await call({type:'OZONE_GEAENDERT',id:zone.id,dossier:id});
   const file=new File(['Beleg erhalten'],'quer.txt',{type:'text/plain'});
   const obs=await call({type:'RECHERCHE_BELEG',dossier:id,fall:f.id,art:'Datei',dateiBlob:file});
   await call({type:'OZONE_UNTERLAGE',id:zone.id,unterlage:obs.id,op:'verknuepfen'});
   const fRef=xFall(f.id),pRef=PROFIL.pins.find(x=>x.id===pin.id),zRef=PROFIL.zonen.find(x=>x.id===zone.id),oRef=rchZuBeobachtung(obs.id).b;
   const fileKey=rchZuBeobachtung(obs.id).f.anhang;
   const V=PROFIL_ZUSTAND_VALIDIERUNG;
   if(V.querbezuege(STATE,PROFIL,SCENARIO).length)throw Error('Fixture cross-reference');
   const invalid=await dispatch({...action,bild:'bad'});
   const previous=snapshot(),rawSet=Storage.prototype.setItem;let fault=true;
   Storage.prototype.setItem=function(k,v){if(fault&&k===PROFIL_KEY){fault=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let quota;try{quota=await dispatch({type:'DOSSIER_GELOESCHT',id});}finally{Storage.prototype.setItem=rawSet;}
   const rolledBack=!quota.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(previous);
   const gone=await dispatch({type:'DOSSIER_GELOESCHT',id});if(!gone.ok)throw Error(gone.grund);
   const removed=exact()&&!entitaet(id)&&!Object.hasOwn(PROFIL.bilder,id)&&!Object.hasOwn(PROFIL.galerie,id)&&!Object.hasOwn(PROFIL.koord,id)&&STATE.dossiers.auswahl!==id&&PROFIL.seq['galerie:'+id]===1;
   const detached=fRef===xFall(f.id)&&pRef===PROFIL.pins.find(x=>x.id===pin.id)&&zRef===PROFIL.zonen.find(x=>x.id===zone.id)&&oRef===rchZuBeobachtung(obs.id).b&&
     !fRef.dossiers.includes(id)&&fRef.pins.includes(pin.id)&&!pRef.dossier&&!pRef.sichtung&&!zRef.dossier&&
     zRef.unterlagen.includes(obs.id)&&!oRef.dossiers.includes(id)&&(await (await RIDB.get(fileKey)).text())==='Beleg erhalten'&&V.querbezuege(STATE,PROFIL,SCENARIO).length===0&&exact();
   const db2=await I.oeffnen(indexedDB);
   const retained=(await I.bildLesen(db2,C.referenz(b).ref)).roh===b&&(await I.bildLesen(db2,C.referenz(d).ref)).roh===d;db2.close();
   const again=await dispatch({...action,name:'S2b Dossier neu',bild:null});if(!again.ok)throw Error(again.grund);
   const newId=again.id!==id&&Number(again.id.slice(2))>Number(id.slice(2))&&exact()&&!Object.hasOwn(PROFIL.bilder,again.id);
   const standard=await dispatch({type:'DOSSIER_GELOESCHT',id:'P-0003'});
   return {before,created,invalid:!invalid.ok,rolledBack,removed,detached,retained,newId,standard:!standard.ok,compact:!snapshot().profil.includes('data:image/jpeg;base64,')};
  });
  assert.deepEqual(result,{before:true,created:true,invalid:true,rolledBack:true,removed:true,detached:true,retained:true,newId:true,standard:true,compact:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-3d: detached dossier create/delete, image staging, rollback, binding retention and non-reused dossier ID');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
