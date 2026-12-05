'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await b.newContext({viewport:{width:1400,height:1000},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
  const attach=q=>{q.on('pageerror',e=>errors.push(e.message));};
  await c.route(/^https?:/,r=>r.abort());attach(p);
  const login=async q=>{await q.goto(APP_STANDARD);await q.fill('#gate-pw','pw-test-123');if(await q.isVisible('#gate-pw2'))await q.fill('#gate-pw2','pw-test-123');await q.click('#gate-go');await q.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));};
  await login(p);
  const rect={art:'anlegen',form:{geometrie:{v:1,typ:'rechteck',ecken:[[52.5,13.4],[52.51,13.41]]}}};
  await p.evaluate(()=>{dispatch({type:'NAVIGATION',modul:'karte'});VIEW.karte.ebenen.kacheln=false;});
  // Real quota: fill this isolated origin until setItem fails, then leave
  // 128 Ki code units for routine writes, too little for the v1 backup.
  const photos=await p.evaluate(()=>{
   const ids=SCENARIO.standard.dossiers.slice(0,4).map(e=>e.id);
   for(let i=0;i<3;i++){const data=BILD_PREFIX+String(i).repeat(440000-BILD_PREFIX.length);if(!bildGueltig(data))throw Error('photo fixture');PROFIL.bilder[ids[i]]=data;}
   if(!profilSpeichern())throw Error('fixture profile');
   const key=PROFIL_KEY+'.v1-sicherung';localStorage.setItem(key,'independent legacy backup');
   let lo=0,hi=8000000;
   while(hi-lo>1){const mid=Math.floor((lo+hi)/2);try{localStorage.setItem('k5f-quota-fixture','x'.repeat(mid));lo=mid;}catch(e){hi=mid;}}
   if(lo<131072||hi===8000000)throw Error('quota measurement inconclusive');
   localStorage.setItem('k5f-quota-fixture','x'.repeat(lo-131072));
   return {ids,lo};
  });
  assert.equal(photos.ids.length,4);assert.ok(photos.lo>131072);
  for(let i=0;i<2;i++){
   const denied=await p.evaluate(async ({rect,id,i})=>{
    dispatch({type:'DOSSIER_NOTIZ',id,text:'K5f quota note '+i});
    const before=[localStorage.getItem(STORAGE_KEY),localStorage.getItem(PROFIL_KEY)];
    const r=await zoneGeometrieExklusiv(rect);
    return {r,mode:K5_SCHREIBZUGRIFF.modus,lock:Store.sperrgrund,unchanged:before[0]===localStorage.getItem(STORAGE_KEY)&&before[1]===localStorage.getItem(PROFIL_KEY),journal:localStorage.getItem(STORAGE_KEY+'.geometrie-transaktion'),backups:Object.keys(localStorage).filter(k=>k.startsWith(PROFIL_KEY+'.v1-sicherung')).sort(),key:PROFIL_KEY+'.v1-sicherung'};
   },{rect,id:photos.ids[0],i});
   assert.equal(denied.r.ok,false);assert.match(denied.r.grund,/einmalige Profilumstellung/);assert.match(denied.r.grund,/extern sichern/);assert.equal(denied.r.speicherknapp,true);assert.match(denied.r.speicherDetail,/Spitzenbedarf/);assert.equal(denied.mode,'geteilt');assert.equal(denied.lock,null);assert.equal(denied.unchanged,true);assert.equal(denied.journal,null);assert.deepEqual(denied.backups,[denied.key]);
  }
  const quick=await p.evaluate(()=>dispatch({type:'OZONE_ANGELEGT',ll:[52.5,13.4],name:'K5f Alt-Kreis'}));
  assert.ok(quick.ok,'legacy quick circle remains possible under quota');
  const sharedDenied=await p.evaluate(()=>{
   const filler='k5f-quota-fixture';
   let lo=localStorage.getItem(filler).length,hi=8000000;
   while(hi-lo>1){const mid=Math.floor((lo+hi)/2);try{localStorage.setItem(filler,'x'.repeat(mid));lo=mid;}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=mid;}}
   if(hi===8000000||lo<20)throw Error('quota measurement inconclusive');
   localStorage.setItem(filler,'x'.repeat(lo-20));
   try{
    const before=JSON.stringify([STATE,PROFIL,localStorage.getItem(STORAGE_KEY),localStorage.getItem(PROFIL_KEY)]);
    const r=dispatch({type:'OZONE_ANGELEGT',ll:[52.51,13.41],name:'X'.repeat(200)});
    return {r,msg:$('sys-msg').textContent,detail:$('sys-msg').title,unchanged:before===JSON.stringify([STATE,PROFIL,localStorage.getItem(STORAGE_KEY),localStorage.getItem(PROFIL_KEY)]),mode:K5_SCHREIBZUGRIFF.modus,lock:Store.sperrgrund,journal:localStorage.getItem(STORAGE_KEY+'.geometrie-transaktion')};
   }finally{localStorage.removeItem(filler);}
  });
  assert.equal(sharedDenied.r.ok,false);
  assert.match(sharedDenied.r.grund,/Browserspeicher reicht nicht aus/);assert.match(sharedDenied.r.grund,/extern sichern/);assert.doesNotMatch(sharedDenied.r.grund,/Profilumstellung/);
  assert.ok(sharedDenied.msg.endsWith(sharedDenied.r.grund));assert.equal(sharedDenied.detail,sharedDenied.r.speicherDetail);assert.match(sharedDenied.detail,/Belegt nach Rücknahme/);assert.doesNotMatch(sharedDenied.detail,/Spitzenbedarf/);
  assert.equal(sharedDenied.unchanged,true);assert.equal(sharedDenied.mode,'geteilt');assert.equal(sharedDenied.lock,null);assert.equal(sharedDenied.journal,null);
  assert.ok(await p.evaluate(()=>dispatch({type:'OZONE_GEAENDERT',id:PROFIL.zonen[0].id,name:'K5f Alt-Kreis nach Quotenfehler'}).ok),'shared write after quota release');
  // Deterministic action during the lease gap: rejected before mutation,
  // not a permanently nonpersistent session.
  const migration=await p.evaluate(async rect=>{
   const old=localStorage.getItem(PROFIL_KEY);
   const lauf=zoneGeometrieExklusiv(rect);
   const during=K5_SCHREIBZUGRIFF.modus;
   const nav=dispatch({type:'NAVIGATION',modul:'dossier'});
   const r=await lauf;
   return {r,during,nav,mode:K5_SCHREIBZUGRIFF.modus,lock:Store.sperrgrund,version:PROFIL.v,backup:localStorage.getItem(PROFIL_KEY+'.v1-sicherung.1')===old,older:localStorage.getItem(PROFIL_KEY+'.v1-sicherung'),journal:localStorage.getItem(STORAGE_KEY+'.geometrie-transaktion')};
  },rect);
  assert.equal(migration.during,'wechsel');assert.equal(migration.nav.ok,false);assert.ok(migration.r.ok);assert.equal(migration.mode,'exklusiv');assert.equal(migration.lock,null);assert.equal(migration.version,2);assert.equal(migration.backup,true);assert.equal(migration.older,'independent legacy backup');assert.equal(migration.journal,null);
  const result=await p.evaluate(async ({id,quick,fourth})=>{
   const imported=await dispatch({type:'PROFIL_IMPORT',datei:'k5f-large-v2.json',profil:{v:2,eigene:[],eigeneKanten:[],seq:{zone:950},bilder:{[fourth]:BILD_PREFIX+'3'.repeat(440000-BILD_PREFIX.length)},zonen:[{id:'ZO-950',name:'K5f Quota Import',ll:[0,0],geometrie:{v:1,typ:'rechteck',ecken:[[52.5,13.4],[52.51,13.41]]},unterlagen:[]}]}});
   const z=PROFIL.zonen.find(x=>x.id===id);
   const edit=await zoneGeometrieExklusiv({art:'bearbeiten',id,revision:KARTE_GEOMETRIE_PROFIL.zoneRevision(z),form:{geometrie:{v:1,typ:'rechteck',ecken:[[52.5,13.4],[52.52,13.42]]}}});
   const radius=dispatch({type:'OZONE_GEAENDERT',id:quick,r:500});
   const del=dispatch({type:'OZONE_ENTFERNT',id});
   return {edit,radius,del,imported,exact:localStorage.getItem(PROFIL_KEY)===dossierProfilText()&&localStorage.getItem(STORAGE_KEY)===JSON.stringify(STATE),images:Object.values(PROFIL.bilder).filter(x=>x.length===440000).length,version:PROFIL.v,journal:localStorage.getItem(STORAGE_KEY+'.geometrie-transaktion')};
  },{id:migration.r.id,quick:quick.id,fourth:photos.ids[3]});
  for(const k of ['edit','radius','del','imported'])assert.ok(result[k].ok,k+': '+JSON.stringify(result[k]));
  assert.equal(result.exact,true);assert.equal(result.images,4);assert.equal(result.version,2);assert.equal(result.journal,null);
  // Timings are diagnostic only; no flaky hardware-specific pass limit.
  const timings=await p.evaluate(id=>{
   const ms=[];
   for(const r of [300,500,300,500]){
    const t=performance.now(),res=dispatch({type:'OZONE_GEAENDERT',id,r});
    if(!res?.ok)throw Error(JSON.stringify(res));ms.push(Math.round((performance.now()-t)*10)/10);
   }
   return ms;
  },quick.id);
  console.log('V1 browser four-photo radius changes ms: '+JSON.stringify(timings));
  await login(p);
  assert.deepEqual(await p.evaluate(({id,quick})=>({version:PROFIL.v,lock:Store.sperrgrund,images:Object.values(PROFIL.bilder).filter(x=>x.length===440000).length,deleted:!PROFIL.zonen.some(z=>z.id===id),radius:PROFIL.zonen.find(z=>z.id===quick).r,imported:PROFIL.zonen.some(z=>z.id==='ZO-950'&&z.geometrie?.typ==='rechteck')}),{id:migration.r.id,quick:quick.id}),{version:2,lock:null,images:4,deleted:true,radius:500,imported:true});
  await c.close();
  // Fresh shared-v1 origin with two cooperating live documents.
  const c2=await b.newContext({viewport:{width:1400,height:1000},reducedMotion:'reduce'});await c2.route(/^https?:/,r=>r.abort());
  const a=await c2.newPage();attach(a);await login(a);
  const z=await a.evaluate(async()=>{
   dispatch({type:'NAVIGATION',modul:'karte'});
   const dossier=SCENARIO.standard.dossiers[0].id,r=dispatch({type:'OZONE_ANGELEGT',ll:[52.5,13.4],name:'K5f Shared',dossier});
   if(!r.ok)throw Error(JSON.stringify(r));
   dispatch({type:'OZONE_GEAENDERT',id:r.id,dossier});
   const exp=await EXPORTE.anlegen('zone',r.id,null,'shared export');
   if(exp.fehler)throw Error(JSON.stringify(exp));
   return {id:r.id,dossier,pfad:exp.rec.pfad};
  });
  const q=await c2.newPage();attach(q);await login(q);
  assert.equal(await a.evaluate(()=>K5_SCHREIBZUGRIFF.modus),'geteilt');assert.equal(await q.evaluate(()=>K5_SCHREIBZUGRIFF.modus),'geteilt');
  // Startup writes in B may already invalidate A's geometry baseline.
  // Measurement must still start and survive a subsequent real write.
  assert.ok(await a.evaluate(()=>karteMessungStart('strecke')));
  assert.ok(await a.evaluate(()=>karteMessungKlick(VIEW.karte.messErweitert,{ll:[52.5,13.4]})));
  const measure=await a.evaluate(()=>JSON.stringify(VIEW.karte.messErweitert));
  await a.evaluate(()=>{window.__k5fStorageEvents=0;window.addEventListener('storage',e=>{if(e.storageArea===localStorage&&e.key===STORAGE_KEY)window.__k5fStorageEvents++;});});
  await q.evaluate(()=>dispatch({type:'NAVIGATION',modul:'dossier'}));
  await a.waitForFunction(()=>K5_FREMDSTAND&&window.__k5fStorageEvents>0);
  assert.equal(await a.evaluate(()=>K5_FREMDSPERRE),false);
  const hint=await a.evaluate(()=>{const w=$('k-v2-form-wahl')||$('k-form-wahl');return {disabled:w?.disabled,title:w?.title,expected:k5EditorFremdhinweis()};});
  assert.equal(hint.disabled,true);assert.match(hint.title,/Andere Fenster schließen und Anwendung neu laden/);assert.equal(hint.title,hint.expected);
  assert.equal(await a.evaluate(()=>JSON.stringify(VIEW.karte.messErweitert)),measure);
  const readWrite=await a.evaluate(async ({id,pfad})=>({read:(await EXPORTE.lesen(pfad.split('/').slice(2))).text,write:(await EXPORTE.anlegen('zone',id,null,'shared export 2')).modus}),z);
  assert.deepEqual(readWrite,{read:'shared export',write:'neu'});
  await q.close();
  assert.equal(await a.evaluate(()=>karteEntwurfStart('rechteck')),false,'closed second window does not silently reauthorize stale editor');
  assert.ok(await a.evaluate(()=>karteMessungKlick(VIEW.karte.messErweitert,{ll:[52.51,13.41]})));
  await a.evaluate(id=>dispatch({type:'DOSSIER_SPERREN',id}),z.dossier);
  assert.deepEqual(await a.evaluate(async ({id,pfad})=>({read:(await EXPORTE.lesen(pfad.split('/').slice(2))).fehler,write:(await EXPORTE.anlegen('zone',id,null,'denied')).fehler}),z),{read:'ENOENT',write:'herkunft'});
  assert.deepEqual(errors,[]);
  console.log('OK: real quota, failed migration lease return, v2 four-photo operations, shared-v1 measurement and export, lease-gap action');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
