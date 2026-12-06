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
  const raw=()=>p.evaluate(()=>JSON.stringify([STATE,PROFIL,localStorage.getItem(STORAGE_KEY),localStorage.getItem(PROFIL_KEY)]));
  const fault=async(type,key)=>p.evaluate(({type,key})=>{
   const set=Storage.prototype.setItem,old=JSON.stringify([STATE,PROFIL,localStorage.getItem(STORAGE_KEY),localStorage.getItem(PROFIL_KEY)]);
   let once=true;Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===(key==='state'?STORAGE_KEY:PROFIL_KEY)&&once){once=false;throw Error('fixture quota');}return set.call(this,k,v);};
   let r;try{r=dispatch(type);}finally{Storage.prototype.setItem=set;}
   return {ok:r?.ok,unchanged:old===JSON.stringify([STATE,PROFIL,localStorage.getItem(STORAGE_KEY),localStorage.getItem(PROFIL_KEY)]),journal:localStorage.getItem(STORAGE_KEY+'.geometrie-transaktion'),lock:Store.sperrgrund};
  },{type,key});
  for(const key of ['state','profile'])assert.deepEqual(await fault({type:'OZONE_ANGELEGT',ll:[52,13]},key),{ok:false,unchanged:true,journal:null,lock:null});
  const old=await p.evaluate(()=>{const r=dispatch({type:'OZONE_ANGELEGT',ll:[85.04,0],name:'K5f Alt-Kreis'});return {id:r.id,mode:K5_SCHREIBZUGRIFF.modus};});
  assert.equal(old.mode,'geteilt');
  const snapshot=await raw();
  await p.evaluate(id=>{dispatch({type:'OZONE_ANGELEGT',ll:[85.05,0]});dispatch({type:'OZONE_GEAENDERT',id,r:2000,name:'INVALID'});},old.id);
  assert.equal(await raw(),snapshot,'invalid creation and combined radius/name patch do not mutate');
  await p.evaluate(id=>dispatch({type:'OZONE_GEAENDERT',id,r:1000,name:'K5f gültig'}),old.id);
  assert.ok(await p.evaluate(id=>PROFIL.zonen.some(z=>z.id===id&&z.r===1000&&KARTE_GEOMETRIE.normalisieren(z).ok),old.id));
  const exhausted=await p.evaluate(()=>{const seq=PROFIL.seq.zone;PROFIL.seq.zone=999999999999999;profilSpeichern();const before=JSON.stringify([STATE,PROFIL]);dispatch({type:'OZONE_ANGELEGT',ll:[0,0]});const same=JSON.stringify([STATE,PROFIL])===before;PROFIL.seq.zone=seq;profilSpeichern();return same;});
  assert.ok(exhausted,'counter exhausted');
  await p.evaluate(()=>{dispatch({type:'NAVIGATION',modul:'karte'});VIEW.karte.ebenen.kacheln=false;});
  const created=await p.evaluate(()=>zoneGeometrieExklusiv({art:'anlegen',form:{geometrie:{v:1,typ:'rechteck',ecken:[[52.5,13.4],[52.51,13.41]]}}}));
  assert.ok(created.ok);assert.equal(await p.evaluate(()=>PROFIL.v),2);
  for(const type of [{type:'OZONE_ANGELEGT',ll:[52,13]},{type:'OZONE_GEAENDERT',id:created.id,name:'INVALID'},{type:'OZONE_STAND',id:created.id,bemerkung:'INVALID'},{type:'OZONE_ENTFERNT',id:created.id}]){
   for(const key of ['state','profile'])assert.deepEqual(await fault(type,key),{ok:false,unchanged:true,journal:null,lock:null});
  }
  await p.evaluate(id=>{dispatch({type:'OZONE_GEAENDERT',id,name:'K5f Rechteck'});dispatch({type:'OZONE_STAND',id,bemerkung:'K5f geprüft'});},created.id);
  assert.ok(await p.evaluate(id=>PROFIL.zonen.some(z=>z.id===id&&z.name==='K5f Rechteck'&&z.standBemerkung==='K5f geprüft'),created.id));
  await p.evaluate(()=>IDB.put('k5f-sentinel','keep'));
  assert.deepEqual(await fault({type:'RESET'},'state'),{ok:false,unchanged:true,journal:null,lock:null});
  // Reset can be a state-only commit. Force a legitimate profile delta
  // so the profile-write fault is actually reached, not silently skipped.
  await p.evaluate(()=>{PROFIL.identitaet=null;profilSpeichern();Store.save(STATE);});
  assert.deepEqual(await fault({type:'RESET'},'profile'),{ok:false,unchanged:true,journal:null,lock:null});
  await p.evaluate(()=>{identitaetUebernehmen(STATE);profilSpeichern();Store.save(STATE);});
  assert.equal(await p.evaluate(()=>IDB.get('k5f-sentinel')),'keep');
  const valid=await p.evaluate(()=>({state:localStorage.getItem(STORAGE_KEY),profile:localStorage.getItem(PROFIL_KEY)}));
  // Actual protected startup, not just a simulated Store flag.
  await p.evaluate(raw=>localStorage.setItem(PROFIL_KEY,JSON.stringify({...JSON.parse(raw),v:99})),valid.profile);
  await login();assert.ok(await p.evaluate(()=>Store.sperrgrund));
  const protectedBefore=await raw();
  await p.click('#btn-reset');await p.click('#dlg-ok');
  assert.equal(await raw(),protectedBefore);
  assert.equal(await p.evaluate(()=>IDB.get('k5f-sentinel')),'keep');
  assert.equal(await p.evaluate(()=>dispatch({type:'RESET'}).ok),false);
  assert.equal(await raw(),protectedBefore);
  assert.equal(await p.evaluate(()=>IDB.get('k5f-sentinel')),'keep');
  await p.evaluate(()=>IDB.leeren().then(()=>false,()=>true)).then(x=>assert.equal(x,true));
  for(const type of ['PROFIL_LEEREN','KARTE_BEREINIGEN','IMPORT'])assert.equal(await p.evaluate(type=>dispatch({type}).ok,type),false);
  assert.equal(await raw(),protectedBefore);
  await p.evaluate(v=>{localStorage.setItem(STORAGE_KEY,v.state);localStorage.setItem(PROFIL_KEY,v.profile);},valid);
  await login();assert.equal(await p.evaluate(()=>Store.sperrgrund),null);
  assert.ok(await p.evaluate(id=>PROFIL.v===2&&PROFIL.zonen.some(z=>z.id===id&&z.name==='K5f Rechteck'),created.id));
  assert.equal(await p.evaluate(()=>IDB.get('k5f-sentinel')),'keep');
  const zonen=()=>p.evaluate(()=>({version:PROFIL.v,zonen:PROFIL.zonen,seq:PROFIL.seq.zone,rawVersion:JSON.parse(localStorage.getItem(PROFIL_KEY)).v,rawZonen:JSON.parse(localStorage.getItem(PROFIL_KEY)).zonen,rawSeq:JSON.parse(localStorage.getItem(PROFIL_KEY)).seq.zone}));
  const bestand=await zonen();
  assert.equal(bestand.version,2);assert.equal(bestand.rawVersion,2);
  assert.deepEqual(bestand.zonen,bestand.rawZonen);assert.equal(bestand.seq,bestand.rawSeq);
  assert.ok(bestand.zonen.some(z=>z.id===created.id&&z.name==='K5f Rechteck'&&z.geometrie?.typ==='rechteck'));
  assert.ok(bestand.zonen.some(z=>z.id===old.id&&z.r===1000&&!('geometrie'in z)));
  assert.equal(await p.evaluate(()=>dispatch({type:'RESET'}).ok),true);
  await p.waitForFunction(async()=>await IDB.get('k5f-sentinel')===undefined);
  assert.ok(await p.evaluate(id=>PROFIL.v===2&&PROFIL.zonen.some(z=>z.id===id),created.id),'saved rectangle survives reset');
  assert.deepEqual(await zonen(),bestand,'reset preserves both circles and noncircles, IDs and zone counter');
  await login();
  assert.equal(await p.evaluate(()=>Store.sperrgrund),null);
  assert.deepEqual(await zonen(),bestand,'confirmed zone records and counter survive restart');
  assert.equal(await p.evaluate(()=>IDB.get('k5f-sentinel')),undefined);
  const punctuation=await p.evaluate(()=>{
   const samples=['Ohne Punkt','Mit Punkt.','Frage?','Ausruf!'];
   return samples.map(s=>{k5Schreibfehler(s,false,'Testdetail');return {s,msg:$('sys-msg').textContent,detail:$('sys-msg').title};});
  });
  for(const x of punctuation){assert.ok(x.msg.endsWith(/[.!?]$/.test(x.s)?x.s:x.s+'.'));assert.equal(x.detail,'Testdetail');}
  const unconfirmed=await p.evaluate(id=>{
   const set=Storage.prototype.setItem;let phase=0;
   Storage.prototype.setItem=function(k,v){
    if(this===localStorage&&k===PROFIL_KEY&&phase===0){phase=1;throw Error('fixture primary');}
    if(this===localStorage&&k===STORAGE_KEY&&phase===1){phase=2;throw Error('fixture rollback');}
    return set.call(this,k,v);
   };
   let r;try{r=dispatch({type:'OZONE_GEAENDERT',id,name:'K5f Sperrmeldung'});}finally{Storage.prototype.setItem=set;}
   return {ok:r?.ok,phase,grund:Store.sperrgrund,zusatz:Store.sperrzusatz,msg:$('sys-msg').textContent,journal:localStorage.getItem(STORAGE_KEY+'.geometrie-transaktion')};
  },created.id);
  assert.equal(unconfirmed.ok,false);assert.equal(unconfirmed.phase,2);assert.ok(unconfirmed.journal);assert.ok(unconfirmed.grund&&unconfirmed.zusatz);
  assert.ok(unconfirmed.msg.endsWith(unconfirmed.grund+'. '+unconfirmed.zusatz),'sentence boundary before lock instructions');
  assert.doesNotMatch(unconfirmed.msg,/\.\./);
  assert.deepEqual(errors,[]);
  console.log('OK: K5f shared/exclusive zone transactions, invalid legacy circles, protected IDB/reset and confirmed reset');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
