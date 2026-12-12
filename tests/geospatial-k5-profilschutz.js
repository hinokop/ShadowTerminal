'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await b.newContext({viewport:{width:1400,height:1000},reducedMotion:'reduce'});
  await c.addInitScript(()=>{
   if(sessionStorage.getItem('k5-ohne-lock')==='1')Object.defineProperty(navigator,'locks',{value:undefined});
   const get=Storage.prototype.getItem;
   window.__roh=k=>get.call(localStorage,k);
   Storage.prototype.getItem=function(k){
    if(this===localStorage&&k==='fieldterminal.v1.profil'&&sessionStorage.getItem('k5-lesefehler')==='1')throw Error('Profil-Lesefehler (Test)');
    if(this===localStorage&&k==='fieldterminal.v1.geometrie-transaktion'&&sessionStorage.getItem('k5-journal-lesefehler')==='1')throw Error('Journal-Lesefehler (Test)');
    return get.call(this,k);
   };
  });
  const p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>r.abort());
  const login=async()=>{
   await p.goto(APP_STANDARD);
   await p.fill('#gate-pw','pw-test-123');
   if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');
   await p.click('#gate-go');
   await p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  };
  await login();
  assert.equal(await p.evaluate(()=>K5_SCHREIBZUGRIFF.modus),'geteilt','ordinary v1 retains shared startup');
  const base=await p.evaluate(()=>{
   dispatch({type:'OZONE_ANGELEGT',ll:[52.5,13.4],name:'K5 Altprobe'});
   return {state:__roh(STORAGE_KEY),profil:__roh(PROFIL_KEY)};
  });
  // The validator must use only the candidate snapshot, even for an
  // own dossier that is absent from the currently running STATE.
  const snapshotCheck=await p.evaluate(raw=>{
    const x=JSON.parse(raw);
    const standard=isValidState(x);
    x.dossiers.eigene.push({id:'P-0999'});
    x.dossiers.auswahl='P-0999';
    const own=isValidState(x);
    x.dossiers.eigene=[];
    return {standard,own,missing:isValidState(x)};
  },base.state);
  assert.deepEqual(snapshotCheck,{standard:true,own:true,missing:false});
  assert.equal(JSON.parse(base.profil).v,1);
  assert.ok(JSON.parse(base.profil).zonen.some(z=>z.name==='K5 Altprobe'&&z.r===200));
  const unknown=JSON.stringify({...JSON.parse(base.profil),v:99});
  // v2 itself is now readable under an exclusive lease; invalid v2
  // geometry must still protect the original raw profile.
  const v2=JSON.stringify({...JSON.parse(base.profil),v:2,zonen:[{id:'ZO-999',r:200,geometrie:{v:1,typ:'rechteck',ecken:[[52,13],[52.01,13.01]]}}]});
  const futureV1=JSON.stringify({...JSON.parse(base.profil),zonen:[{id:'ZO-999',geometrie:{v:1,typ:'rechteck',ecken:[[52,13],[52.01,13.01]]}}]});
  for(const [raw,lesefehler] of [[unknown,false],[v2,false],[futureV1,false],['',false],['{defekt',false],[base.profil,true]]){
   await p.evaluate(({state,raw,lesefehler})=>{
    localStorage.setItem(STORAGE_KEY,state);localStorage.setItem(PROFIL_KEY,raw);
    if(lesefehler)sessionStorage.setItem('k5-lesefehler','1');else sessionStorage.removeItem('k5-lesefehler');
   },{state:base.state,raw,lesefehler});
   await login();
   const result=await p.evaluate(()=>{
    const grund=Store.sperrgrund,persist=Store.isPersistent();
    dispatch({type:'OZONE_ANGELEGT',ll:[52.51,13.41],name:'Nicht speichern'});
    return {grund,persist,save:profilSpeichern(),state:__roh(STORAGE_KEY),profil:__roh(PROFIL_KEY)};
   });
   assert.ok(result.grund,'protected session');assert.equal(result.persist,false);assert.equal(result.save,false);
   assert.equal(result.state,base.state,'original state retained');assert.equal(result.profil,raw,'original raw profile retained');
  }
  await p.evaluate(base=>{sessionStorage.removeItem('k5-lesefehler');localStorage.setItem(STORAGE_KEY,base.state);localStorage.setItem(PROFIL_KEY,base.profil);},base);
  await login();
  assert.equal(await p.evaluate(()=>Store.sperrgrund),null,'valid v1 recovers on restart');
  assert.ok(await p.evaluate(()=>PROFIL.zonen.some(z=>z.name==='K5 Altprobe'&&z.r===200)));
  const rejected=await p.evaluate(raw=>{
   const before=JSON.stringify([STATE,PROFIL]),state=__roh(STORAGE_KEY),profil=__roh(PROFIL_KEY);
   const incoming=JSON.parse(raw);
   dispatch({type:'PROFIL_IMPORT',profil:incoming,datei:'future.json'});
   return {memory:JSON.stringify([STATE,PROFIL])===before,state:__roh(STORAGE_KEY)===state,profil:__roh(PROFIL_KEY)===profil};
  },futureV1);
  assert.deepEqual(rejected,{memory:true,state:true,profil:true},'incompatible import before mutation');
  // Prepare the entire candidate (dossier, research, note, geometry,
  // protocol and mirror) on detached snapshots; neither success nor failure
  // may publish to live application state or write the primary pair.
  const staged=await p.evaluate(()=>{
    const before={zustand:__roh(STORAGE_KEY),profil:__roh(PROFIL_KEY)};
    const live=JSON.stringify([STATE,PROFIL,SCENARIO.entitaeten,SCENARIO.standard.dossiers]);
    const oldMap=rchProfilZusammenfuehren.abbildung;
    const t='2026-12-03T12:00:00.000Z';
    const incoming={v:2,eigene:[],eigeneKanten:[],seq:{zone:900},
      profiltexte:{notizen:{text:'K5 Importprobe',t}},
      recherche:{faelle:[{id:'F-901',titel:'K5 Importfall'}],quellen:[{id:'Q-901',fall:'F-901'}],fassungen:[{id:'V-901',quelle:'Q-901'}],beobachtungen:[{id:'B-901',fassung:'V-901',dossiers:['P-0003']}],aussagen:[]},
      zonen:[{id:'ZO-900',name:'K5 Importfläche',dossier:'P-0003',unterlagen:['B-901'],geometrie:{v:1,typ:'rechteck',ecken:[[52.51,13.41],[52.5,13.4]]}}]};
    const source=JSON.stringify(incoming);
    const p0=profilImportVorbereiten(before,incoming,'k5.json',{v2:true,zeit:t});
    const v1=profilImportVorbereiten(before,incoming,'k5.json',{zeit:t});
    const invalid=profilImportVorbereiten(before,{...incoming,zonen:[{...incoming.zonen[0],r:200}]},'bad.json',{v2:true,zeit:t});
    const malformed=profilImportVorbereiten(before,{...incoming,aenderungen:{'P-0003':null},recherche:{...incoming.recherche,beobachtungen:[null]}},'bad2.json',{v2:true,zeit:t});
    const z=p0.profil?.zonen.find(z=>z.id==='ZO-900');
    const again=p0.ok?profilImportVorbereiten(p0.nach,incoming,'k5.json',{v2:true,zeit:t}):null;
    return {ok:p0.ok,version:p0.profil?.v,zone:!!z&&!('r'in z)&&z.dossier==='P-0003'&&z.unterlagen.length===1&&p0.profil.recherche.beobachtungen.some(b=>b.id===z.unterlagen[0]),old:p0.profil?.zonen.some(z=>z.name==='K5 Altprobe'&&z.r===200),log:p0.zustand?.seq.log===STATE.seq.log+1&&p0.zustand.log.at(-1).aktion==='Profil geladen',repeat:again?.ok&&again.profil.zonen.filter(z=>z.name==='K5 Importfläche').length===1,notes:p0.profil?.profiltexte.notizen.text==='K5 Importprobe'||p0.profil?.profiltexte.notizen.verdraengt.some(x=>x.text==='K5 Importprobe'),gated:!v1.ok,invalid:!invalid.ok,malformed:!malformed.ok,source:JSON.stringify(incoming)===source,live:JSON.stringify([STATE,PROFIL,SCENARIO.entitaeten,SCENARIO.standard.dossiers])===live&&rchProfilZusammenfuehren.abbildung===oldMap,raw:before.zustand===__roh(STORAGE_KEY)&&before.profil===__roh(PROFIL_KEY)};
  });
  assert.deepEqual(staged,{ok:true,version:2,zone:true,old:true,log:true,repeat:true,notes:true,gated:true,invalid:true,malformed:true,source:true,live:true,raw:true});
  // Inject the exact raw journal at the real parameterless start.
  const journalKey='fieldterminal.v1.geometrie-transaktion';
  const vor={zustand:base.state,profil:base.profil};
  const changed=JSON.parse(base.state);changed.t0='2020-01-02T03:04:05.000Z';
  const changedProfile=JSON.parse(base.profil);
  changedProfile.zonen=changedProfile.zonen.filter(z=>z.name!=='K5 Altprobe');
  const nach={zustand:JSON.stringify(changed),profil:JSON.stringify(changedProfile)};
  const journal=JSON.stringify({v:1,vor,nach});
  const inject=async(state,profil,raw,readFail=false)=>p.evaluate(({state,profil,raw,readFail,journalKey})=>{
    localStorage.setItem(STORAGE_KEY,state);localStorage.setItem(PROFIL_KEY,profil);
    if(raw===null)localStorage.removeItem(journalKey);else localStorage.setItem(journalKey,raw);
    if(readFail)sessionStorage.setItem('k5-journal-lesefehler','1');else sessionStorage.removeItem('k5-journal-lesefehler');
  },{state,profil,raw,readFail,journalKey});
  for(const state of [vor.zustand,nach.zustand])for(const profil of [vor.profil,nach.profil]){
    await inject(state,profil,journal);await login();
    const r=await p.evaluate(k=>({status:K5_WIEDERANLAUF.status,lock:Store.sperrgrund,t0:STATE.t0,zone:PROFIL.zonen.some(z=>z.name==='K5 Altprobe'),journal:__roh(k)}),journalKey);
    assert.deepEqual(r,{status:'zurueckgenommen',lock:null,t0:JSON.parse(vor.zustand).t0,zone:true,journal:null});
  }
  const badSchema=JSON.stringify({v:1,vor:{...vor,zustand:'{}'},nach});
  const foreign=JSON.stringify({...changed, t0:'2021-01-02T03:04:05.000Z'});
  for(const [state,profil,raw,readFail] of [[vor.zustand,vor.profil,'{defekt',false],[foreign,nach.profil,journal,false],[nach.zustand,nach.profil,badSchema,false],[nach.zustand,nach.profil,journal,true]]){
    await inject(state,profil,raw,readFail);await login();
    const r=await p.evaluate(k=>{
      dispatch({type:'OZONE_ANGELEGT',ll:[52,13],name:'Nicht speichern'});
      return {ok:K5_WIEDERANLAUF.ok,lock:Store.sperrgrund,save:profilSpeichern(),state:__roh(STORAGE_KEY),profil:__roh(PROFIL_KEY),journal:__roh(k)};
    },journalKey);
    assert.equal(r.ok,false);assert.ok(r.lock);assert.equal(r.save,false);
    assert.equal(r.state,state);assert.equal(r.profil,profil);assert.equal(r.journal,raw);
  }
  await inject(vor.zustand,vor.profil,null);await login();
  assert.equal(await p.evaluate(()=>Store.sperrgrund),null);
  assert.equal(await p.evaluate(()=>K5_SCHREIBZUGRIFF.modus),'geteilt');
  // Normal v1 windows coexist. Neither may run the new journalled
  // geometry action until it has exclusive ownership.
  const legacy=await c.newPage(),legacyErrors=[];
  legacy.on('pageerror',e=>legacyErrors.push(e.message));
  await legacy.route(/^https?:/,r=>r.abort());
  await legacy.goto(APP_STANDARD);
  await legacy.fill('#gate-pw','pw-test-123');
  if(await legacy.isVisible('#gate-pw2'))await legacy.fill('#gate-pw2','pw-test-123');
  await legacy.click('#gate-go');
  await legacy.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  assert.equal(await legacy.evaluate(()=>K5_SCHREIBZUGRIFF.modus),'geteilt');
  assert.equal(await p.evaluate(()=>Store.sperrgrund),null,'legacy v1 foreign writes do not impose new global write lock');
  assert.equal(await legacy.evaluate(()=>{dispatch({type:'NAVIGATION',modul:'karte'});return zoneGeometrieDauerhaft({art:'anlegen',form:{ll:[52,13],r:321}}).ok;}),false,'shared session cannot start journalled geometry action');
  await legacy.close();
  assert.deepEqual(legacyErrors,[]);
  // Real shared-to-exclusive transition, not just an exclusive recovery
  // fixture. A concurrent ordinary (pre-login) document holds a shared lease.
  await inject(vor.zustand,vor.profil,null);await login();
  await p.evaluate(()=>{dispatch({type:'NAVIGATION',modul:'karte'});Store.save(STATE);profilSpeichern();});
  const blocker=await c.newPage(),blockerErrors=[];
  blocker.on('pageerror',e=>blockerErrors.push(e.message));
  await blocker.route(/^https?:/,r=>r.abort());
  await blocker.goto(APP_STANDARD);
  await blocker.locator('#gate-pw').waitFor({state:'visible'});
  assert.equal(await blocker.evaluate(()=>K5_SCHREIBZUGRIFF.modus),'geteilt');
  const blocked=await p.evaluate(async()=>{
    const z=PROFIL.zonen.find(z=>z.name==='K5 Altprobe');
    const before=[__roh(STORAGE_KEY),__roh(PROFIL_KEY)];
    const pending=zoneGeometrieExklusiv({art:'bearbeiten',id:z.id,revision:KARTE_GEOMETRIE_PROFIL.zoneRevision(z),form:{ll:z.ll,r:222}});
    const during=K5_SCHREIBZUGRIFF.modus==='wechsel'&&!Store.save(STATE)&&!profilSpeichern()&&!Store.wiederherstellen(before[0]);
    const r=await pending;
    return {ok:r.ok,grund:r.grund,during,modus:K5_SCHREIBZUGRIFF.modus,lock:Store.sperrgrund,unchanged:before[0]===__roh(STORAGE_KEY)&&before[1]===__roh(PROFIL_KEY)};
  });
  assert.equal(blocked.ok,false);assert.match(blocked.grund,/Andere Fenster/);
  assert.deepEqual({...blocked,grund:undefined},{ok:false,grund:undefined,during:true,modus:'geteilt',lock:null,unchanged:true});
  await blocker.close();assert.deepEqual(blockerErrors,[]);
  const upgraded=await p.evaluate(async()=>{
    const z=PROFIL.zonen.find(z=>z.name==='K5 Altprobe'),id=z.id,log=STATE.seq.log,kp=PROFIL.kartenProtokoll.seq;
    const action={art:'bearbeiten',id,revision:KARTE_GEOMETRIE_PROFIL.zoneRevision(z),form:{ll:z.ll.slice(),r:222}};
    const pending=zoneGeometrieExklusiv(action);
    action.form.r=999;
    const r=await pending;
    return {ok:r.ok,modus:K5_SCHREIBZUGRIFF.modus,r:PROFIL.zonen.find(x=>x.id===id).r,exact:__roh(STORAGE_KEY)===JSON.stringify(STATE)&&__roh(PROFIL_KEY)===dossierProfilText(),logs:STATE.seq.log===log+1&&PROFIL.kartenProtokoll.seq===kp+1};
  });
  assert.deepEqual(upgraded,{ok:true,modus:'exklusiv',r:222,exact:true,logs:true});
  // Foreign raw change in the lease gap: refuse the candidate and keep
  // every normal primary write/rollback blocked. No overwriting on retry.
  await inject(vor.zustand,vor.profil,null);await login();
  const drift=await p.evaluate(async()=>{
    dispatch({type:'NAVIGATION',modul:'karte'});Store.save(STATE);profilSpeichern();
    const z=PROFIL.zonen.find(z=>z.name==='K5 Altprobe'),state=__roh(STORAGE_KEY),raw=__roh(PROFIL_KEY);
    const pending=zoneGeometrieExklusiv({art:'bearbeiten',id:z.id,revision:KARTE_GEOMETRIE_PROFIL.zoneRevision(z),form:{ll:z.ll,r:333}});
    const fremd=JSON.parse(raw);fremd.zonen.find(x=>x.id===z.id).notiz='fremde Revision';
    localStorage.setItem(PROFIL_KEY,JSON.stringify(fremd));
    const r=await pending;
    return {ok:r.ok,modus:K5_SCHREIBZUGRIFF.modus,lock:!!Store.sperrgrund,blocked:!Store.save(STATE)&&!profilSpeichern()&&!Store.wiederherstellen(state),unchanged:__roh(STORAGE_KEY)===state&&__roh(PROFIL_KEY)===JSON.stringify(fremd)};
  });
  assert.deepEqual(drift,{ok:false,modus:'gesperrt',lock:true,blocked:true,unchanged:true});
  // Enter the real exclusive recovery path using the existing valid
  // interruption fixture. No test-only lock bypass or product flag.
  await inject(vor.zustand,vor.profil,journal);await login();
  assert.equal(await p.evaluate(()=>K5_SCHREIBZUGRIFF.exklusiv),true);
  assert.equal(await p.evaluate(()=>K5_WIEDERANLAUF.status),'zurueckgenommen');
  assert.equal(await p.evaluate(()=>Store.sperrgrund),null);
  // Real circle adapter; circle-only saves must remain v1.
  const commit=await p.evaluate(()=>{
    dispatch({type:'NAVIGATION',modul:'karte'});
    // Explicitly establish a current, fully saved fixture. The adapter
    // itself must never flush unrelated unsaved edits.
    Store.save(STATE);profilSpeichern();
    const z=PROFIL.zonen.find(z=>z.name==='K5 Altprobe'),id=z.id,rev=KARTE_GEOMETRIE_PROFIL.zoneRevision(z);
    const before={state:__roh(STORAGE_KEY),profil:__roh(PROFIL_KEY),log:STATE.seq.log,kp:PROFIL.kartenProtokoll.seq,stand:z.stand};
    const a={art:'bearbeiten',id,revision:rev,form:{ll:z.ll,r:321}};
    const r=zoneGeometrieDauerhaft(a);
    const neu=PROFIL.zonen.find(x=>x.id===id);
    const exact=__roh(STORAGE_KEY)===JSON.stringify(STATE)&&__roh(PROFIL_KEY)===dossierProfilText();
    const logs=STATE.seq.log===before.log+1&&PROFIL.kartenProtokoll.seq===before.kp+1;
    const metadata=neu.stand===before.stand&&neu.r===321;
    const saved=[__roh(STORAGE_KEY),__roh(PROFIL_KEY)];
    const stale=zoneGeometrieDauerhaft(a);
    const noop=zoneGeometrieDauerhaft({...a,revision:KARTE_GEOMETRIE_PROFIL.zoneRevision(neu)});
    const future=zoneGeometrieDauerhaft({art:'anlegen',form:{r:200,geometrie:{v:1,typ:'rechteck',ecken:[[52,13],[52.01,13.01]]}}});
    const unchanged=saved[0]===__roh(STORAGE_KEY)&&saved[1]===__roh(PROFIL_KEY);
    const next={...a,revision:KARTE_GEOMETRIE_PROFIL.zoneRevision(neu),form:{ll:neu.ll,r:456}};
    const set=Storage.prototype.setItem;
    let fault;
    try{
      Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===PROFIL_KEY)throw Error('quota');return set.call(this,k,v);};
      fault=zoneGeometrieDauerhaft(next);
    }finally{Storage.prototype.setItem=set;}
    const rollback=!fault.ok&&fault.zurueckgenommen&&saved[0]===__roh(STORAGE_KEY)&&saved[1]===__roh(PROFIL_KEY)&&PROFIL.zonen.find(x=>x.id===id).r===321;
    // Uncommitted memory change must be rejected, without flushing it.
    neu.notiz='ungespeichert';
    const dirty=zoneGeometrieDauerhaft({...next,revision:KARTE_GEOMETRIE_PROFIL.zoneRevision(neu)});
    delete neu.notiz;Object.assign(neu,JSON.parse(saved[1]).zonen.find(x=>x.id===id));
    const dirtyBlocked=!dirty.ok&&saved[1]===__roh(PROFIL_KEY);
    const foreign=JSON.parse(saved[1]);foreign.zonen.find(x=>x.id===id).notiz='fremd';
    localStorage.setItem(PROFIL_KEY,JSON.stringify(foreign));
    const conflict=zoneGeometrieDauerhaft(next);
    const conflictBlocked=!conflict.ok&&__roh(PROFIL_KEY)===JSON.stringify(foreign);
    localStorage.setItem(PROFIL_KEY,saved[1]);
    return {r,exact,logs,metadata,stale:!stale.ok,noop:noop.status,future:!future.ok,unchanged,rollback,dirtyBlocked,conflictBlocked,journal:__roh(STORAGE_KEY+'.geometrie-transaktion'),version:PROFIL.v};
  });
  assert.equal(commit.r.ok,true);
  assert.deepEqual({...commit,r:undefined},{r:undefined,exact:true,logs:true,metadata:true,stale:true,noop:'unveraendert',future:true,unchanged:true,rollback:true,dirtyBlocked:true,conflictBlocked:true,journal:null,version:1});
  // A second document must be refused before running even the profile
  // loader/recovery, and must not change the first document's raw pair.
  assert.equal(await p.evaluate(()=>K5_SCHREIBZUGRIFF.exklusiv),true);
  const primary=await p.evaluate(()=>[__roh(STORAGE_KEY),__roh(PROFIL_KEY)]);
  const q=await c.newPage(),qErrors=[];q.on('pageerror',e=>qErrors.push(e.message));
  await q.route(/^https?:/,r=>r.abort());
  await q.goto(APP_STANDARD);
  await q.waitForFunction(()=>window.K5_SCHREIBZUGRIFF?.modus==='gesperrt');
  assert.match(await q.locator('#gate-msg').textContent(),/anderen Fenster/);
  assert.equal(await q.evaluate(()=>typeof PROFIL), 'undefined','profile loader never executed');
  assert.equal(await q.evaluate(()=>typeof Store), 'undefined','state loader never executed');
  assert.deepEqual(await p.evaluate(()=>[__roh(STORAGE_KEY),__roh(PROFIL_KEY)]),primary);
  assert.deepEqual(qErrors,[]);
  // Lock lifetime is independent of authentication and tab visibility.
  await p.close();
  await q.reload();
  await q.fill('#gate-pw','pw-test-123');
  if(await q.isVisible('#gate-pw2'))await q.fill('#gate-pw2','pw-test-123');
  await q.click('#gate-go');
  await q.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  assert.equal(await q.evaluate(()=>K5_SCHREIBZUGRIFF.modus),'geteilt','released on document destruction; recovered v1 now shared');
  assert.ok(await q.evaluate(()=>PROFIL.zonen.some(z=>z.name==='K5 Altprobe'&&z.r===321)),'confirmed profile survives takeover');
  // A full v1 import through the new adapter uses the same shared-to-
  // exclusive gate and raw journal. Keep the public legacy import intact.
  const imported=await q.evaluate(async()=>{
    Store.save(STATE);profilSpeichern();
    const before=[__roh(STORAGE_KEY),__roh(PROFIL_KEY)],log=STATE.seq.log;
    const source={v:1,eigene:[],eigeneKanten:[],seq:{zone:950},
      profiltexte:{notizen:{text:'K5 Journalimport',t:'2026-12-03T12:00:00.000Z'}},
      zonen:[{id:'ZO-950',name:'K5 Journalzone',ll:[52.51,13.41],r:400,unterlagen:[]}]};
    const initial=JSON.stringify(source);
    // Acquire the actual exclusive lease; fail during the second raw
    // write. No candidate publication or duplicate protocol event.
    const set=Storage.prototype.setItem;
    let fault;
    try{
      Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===PROFIL_KEY)throw Error('quota');return set.call(this,k,v);};
      fault=await profilImportExklusiv(source,'k5-journal.json');
    }finally{Storage.prototype.setItem=set;}
    const rollback=!fault.ok&&fault.zurueckgenommen&&before[0]===__roh(STORAGE_KEY)&&before[1]===__roh(PROFIL_KEY)&&STATE.seq.log===log&&!PROFIL.zonen.some(z=>z.id==='ZO-950');
    const invalid=await profilImportExklusiv({...source,v:2,zonen:[{...source.zonen[0],geometrie:{v:1,typ:'rechteck',ecken:[[52,13],[52.01,13.01]]}}]},'invalid-v2.json');
    const invalidBlocked=!invalid.ok&&before[0]===__roh(STORAGE_KEY)&&before[1]===__roh(PROFIL_KEY);
    const ok=await profilImportExklusiv(source,'k5-journal.json');
    const committed=ok.ok&&PROFIL.zonen.some(z=>z.id==='ZO-950'&&z.r===400)&&STATE.seq.log===log+1&&STATE.log.at(-1).aktion==='Profil geladen';
    const aliases=PROFIL.eigene===STATE.dossiers.eigene&&PROFIL.eigeneKanten===STATE.dossiers.eigeneKanten;
    const exact=__roh(STORAGE_KEY)===JSON.stringify(STATE)&&__roh(PROFIL_KEY)===dossierProfilText();
    const repeated=await profilImportExklusiv(source,'k5-journal.json');
    return {rollback,invalidBlocked,committed,aliases,exact,repeat:repeated.ok&&PROFIL.zonen.filter(z=>z.id==='ZO-950').length===1,old:PROFIL.zonen.some(z=>z.name==='K5 Altprobe'&&z.r===321),source:JSON.stringify(source)===initial,modus:K5_SCHREIBZUGRIFF.modus,version:PROFIL.v,journal:__roh(STORAGE_KEY+'.geometrie-transaktion')};
  });
  assert.deepEqual(imported,{rollback:true,invalidBlocked:true,committed:true,aliases:true,exact:true,repeat:true,old:true,source:true,modus:'exklusiv',version:1,journal:null});
  await q.reload();
  await q.fill('#gate-pw','pw-test-123');
  if(await q.isVisible('#gate-pw2'))await q.fill('#gate-pw2','pw-test-123');
  await q.click('#gate-go');
  await q.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  assert.ok(await q.evaluate(()=>PROFIL.zonen.some(z=>z.id==='ZO-950'&&z.r===400)));
  assert.equal(await q.evaluate(()=>K5_SCHREIBZUGRIFF.modus),'geteilt');
  // First durable noncircle geometry: no eager migration on prepare,
  // verified raw backup BEFORE primary writes, rollback of both primaries.
  const migration=await q.evaluate(async()=>{
    dispatch({type:'NAVIGATION',modul:'karte'});Store.save(STATE);profilSpeichern();
    const before=[__roh(STORAGE_KEY),__roh(PROFIL_KEY)],bk=PROFIL_KEY+'.v1-sicherung',jk=STORAGE_KEY+'.geometrie-transaktion';
    const old=JSON.stringify(PROFIL.zonen),log=STATE.seq.log,kp=PROFIL.kartenProtokoll.seq;
    const action={art:'anlegen',name:'K5 Rechteck',form:{geometrie:{v:1,typ:'rechteck',ecken:[[52.51,13.41],[52.5,13.4]]}}};
    const plan=KARTE_GEOMETRIE_PROFIL.zoneVorbereiten(PROFIL,action,{zeit:nowIso(),v2:true});
    const staged=plan.ok&&plan.profil.v===2&&PROFIL.v===1&&__roh(PROFIL_KEY)===before[1]&&__roh(bk)===null;
    const set=Storage.prototype.setItem;
    let backupFault,profileFault;
    try{
      Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===bk)throw Error('backup quota');return set.call(this,k,v);};
      backupFault=await zoneGeometrieExklusiv(action);
    }finally{Storage.prototype.setItem=set;}
    const denied=!backupFault.ok&&PROFIL.v===1&&JSON.stringify(PROFIL.zonen)===old&&__roh(STORAGE_KEY)===before[0]&&__roh(PROFIL_KEY)===before[1]&&__roh(jk)===null;
    try{
      Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===PROFIL_KEY)throw Error('profile quota');return set.call(this,k,v);};
      profileFault=await zoneGeometrieExklusiv(action);
    }finally{Storage.prototype.setItem=set;}
    const rollback=!profileFault.ok&&profileFault.zurueckgenommen&&PROFIL.v===1&&JSON.stringify(PROFIL.zonen)===old&&__roh(STORAGE_KEY)===before[0]&&__roh(PROFIL_KEY)===before[1]&&__roh(bk)===null&&__roh(jk)===null;
    const r=await zoneGeometrieExklusiv(action),z=PROFIL.zonen.find(z=>z.id===r.id);
    const exact=__roh(STORAGE_KEY)===JSON.stringify(STATE)&&__roh(PROFIL_KEY)===dossierProfilText();
    const commit=r.ok&&PROFIL.v===2&&z?.geometrie.typ==='rechteck'&&!('r'in z)&&JSON.stringify(PROFIL.zonen.slice(0,-1))===old&&STATE.seq.log===log+1&&PROFIL.kartenProtokoll.seq===kp+1;
    return {staged,denied,rollback,exact,commit,backup:__roh(bk)===before[1],journal:__roh(jk),modus:K5_SCHREIBZUGRIFF.modus,id:r.id};
  });
  assert.match(migration.id,/^ZO-/);
  assert.deepEqual({...migration,id:undefined},{staged:true,denied:true,rollback:true,exact:true,commit:true,backup:true,journal:null,modus:'exklusiv',id:undefined});
  const loginQ=async()=>{
    await q.reload();await q.fill('#gate-pw','pw-test-123');
    if(await q.isVisible('#gate-pw2'))await q.fill('#gate-pw2','pw-test-123');
    await q.click('#gate-go');
    await q.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  };
  await loginQ();
  const afterReload=await q.evaluate(id=>{
    const z=PROFIL.zonen.find(z=>z.id===id);
    return {version:PROFIL.v,mode:K5_SCHREIBZUGRIFF.modus,lock:Store.sperrgrund,shape:z?.geometrie.typ,old:PROFIL.zonen.some(z=>z.name==='K5 Altprobe'&&z.r===321),noRadius:!!z&&!('r'in z)};
  },migration.id);
  assert.deepEqual(afterReload,{version:2,mode:'exklusiv',lock:null,shape:'rechteck',old:true,noRadius:true});
  // Ordinary persistence, edit, creation and removal retain local v2.
  const edits=await q.evaluate(async id=>{
    dispatch({type:'NAVIGATION',modul:'karte'});Store.save(STATE);profilSpeichern();
    const z=PROFIL.zonen.find(z=>z.id===id),rev=KARTE_GEOMETRIE_PROFIL.zoneRevision(z);
    const edit=await zoneGeometrieExklusiv({art:'bearbeiten',id,revision:rev,form:{geometrie:{v:1,typ:'rechteck',ecken:[[52.5,13.4],[52.52,13.42]]}}});
    const edited=PROFIL.zonen.find(z=>z.id===id),a={art:'bearbeiten',id,revision:KARTE_GEOMETRIE_PROFIL.zoneRevision(edited),form:{geometrie:edited.geometrie}};
    const noop=await zoneGeometrieExklusiv(a);
    const polygon=await zoneGeometrieExklusiv({art:'anlegen',name:'K5 Polygon',form:{geometrie:{v:1,typ:'polygon',punkte:[[52.5,13.4],[52.5,13.41],[52.51,13.4]]}}});
    const ring=PROFIL.zonen.find(z=>z.id===polygon.id);
    const ok=edit.ok&&noop.status==='unveraendert'&&polygon.ok&&ring?.geometrie.typ==='polygon'&&edited.geometrie.ecken[1][0]===52.52;
    dispatch({type:'OZONE_ENTFERNT',id});dispatch({type:'OZONE_ENTFERNT',id:polygon.id});
    return {ok,version:PROFIL.v,rawVersion:JSON.parse(__roh(PROFIL_KEY)).v,noncircles:PROFIL.zonen.some(z=>z.geometrie),old:PROFIL.zonen.some(z=>z.name==='K5 Altprobe'&&z.r===321)};
  },migration.id);
  assert.deepEqual(edits,{ok:true,version:2,rawVersion:2,noncircles:false,old:true});
  // No locks: even a v2 profile consisting entirely of circles remains
  // protected. The raw pair is not downgraded or overwritten.
  const v2Pair=await q.evaluate(()=>{sessionStorage.setItem('k5-ohne-lock','1');return [__roh(STORAGE_KEY),__roh(PROFIL_KEY)];});
  await loginQ();
  const noLocks=await q.evaluate(()=>({mode:K5_SCHREIBZUGRIFF.modus,lock:!!Store.sperrgrund,save:Store.save(STATE),profilSave:profilSpeichern(),pair:[__roh(STORAGE_KEY),__roh(PROFIL_KEY)]}));
  assert.deepEqual(noLocks,{mode:'altbrowser',lock:true,save:false,profilSave:false,pair:v2Pair});
  await q.evaluate(()=>sessionStorage.removeItem('k5-ohne-lock'));
  await loginQ();
  assert.deepEqual(await q.evaluate(()=>({version:PROFIL.v,mode:K5_SCHREIBZUGRIFF.modus,lock:Store.sperrgrund})),{version:2,mode:'exklusiv',lock:null});
  // Actual file picker: a v2 target must also journal v1 inputs.
  // Never let the old live handler bypass the version boundary.
  await q.click('#nav-dossier');
  const routed=await q.evaluate(async()=>{
    Store.save(STATE);profilSpeichern(); // establish exact committed fixture
    const before=[__roh(STORAGE_KEY),__roh(PROFIL_KEY)],log=STATE.seq.log;
    const source={v:1,eigene:[],eigeneKanten:[],zonen:[{id:'ZO-970',name:'V1 nach V2',ll:[52,13],r:555,unterlagen:[]}]};
    const direct=ACTIONS.PROFIL_IMPORT({type:'PROFIL_IMPORT',profil:source,datei:'bypass.json'});
    const blocked=direct===null&&before[0]===__roh(STORAGE_KEY)&&before[1]===__roh(PROFIL_KEY);
    const set=Storage.prototype.setItem;let fault;
    try{
      Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===PROFIL_KEY)throw Error('quota');return set.call(this,k,v);};
      fault=await dispatch({type:'PROFIL_IMPORT',profil:source,datei:'v1-in-v2.json'});
    }finally{Storage.prototype.setItem=set;}
    const rollback=!fault.ok&&fault.zurueckgenommen&&before[0]===__roh(STORAGE_KEY)&&before[1]===__roh(PROFIL_KEY)&&STATE.seq.log===log&&!PROFIL.zonen.some(z=>z.id==='ZO-970');
    const ok=await dispatch({type:'PROFIL_IMPORT',profil:source,datei:'v1-in-v2.json'});
    return {blocked,rollback,ok:ok.ok,version:PROFIL.v,rawVersion:JSON.parse(__roh(PROFIL_KEY)).v,zone:PROFIL.zonen.some(z=>z.id==='ZO-970'&&z.r===555),journal:__roh(STORAGE_KEY+'.geometrie-transaktion')};
  });
  assert.deepEqual(routed,{blocked:true,rollback:true,ok:true,version:2,rawVersion:2,zone:true,journal:null});
  const payload={v:2,eigene:[],eigeneKanten:[],seq:{zone:980},zonen:[{id:'ZO-980',name:'K5 Datei-Polygon',ll:[0,0],geometrie:{v:1,typ:'polygon',punkte:[[52.5,13.4],[52.5,13.41],[52.51,13.4]]},unterlagen:[]}]};
  const upload=async(page,obj,name)=>page.locator('#file-profil').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))});
  await q.click('#nav-profil');await q.click('#reiter-wartung');
  await upload(q,payload,'v2-in-v2.json');
  await q.waitForFunction(()=>document.getElementById('sys-msg').textContent.includes('Profil geladen: v2-in-v2.json'));
  assert.ok(await q.evaluate(()=>PROFIL.zonen.some(z=>z.id==='ZO-980'&&z.geometrie?.typ==='polygon'&&!('r'in z))));
  await upload(q,payload,'v2-wiederholung.json');
  await q.waitForFunction(()=>document.getElementById('sys-msg').textContent.includes('Profil geladen: v2-wiederholung.json'));
  assert.equal(await q.evaluate(()=>PROFIL.zonen.filter(z=>z.id==='ZO-980').length),1);
  // Real exported file, not just the live profile object.
  const download= q.waitForEvent('download');
  await q.click('#btn-profil-ex');
  const saved=JSON.parse(require('node:fs').readFileSync(await (await download).path(),'utf8'));
  assert.equal(saved.v,2);assert.ok(saved.zonen.some(z=>z.id==='ZO-980'&&z.geometrie?.typ==='polygon'&&!('r'in z)));
  // A separate fresh browser context demonstrates first migration through
  // the public import UI, independently of the first geometry-save test.
  const fresh=await b.newContext({viewport:{width:1400,height:1000},reducedMotion:'reduce'});
  const w=await fresh.newPage(),wErrors=[];w.on('pageerror',e=>wErrors.push(e.message));
  await w.route(/^https?:/,r=>r.abort());
  await w.goto(APP_STANDARD);await w.fill('#gate-pw','pw-test-123');
  if(await w.isVisible('#gate-pw2'))await w.fill('#gate-pw2','pw-test-123');
  await w.click('#gate-go');
  await w.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  await w.evaluate(()=>dispatch({type:'OZONE_ANGELEGT',ll:[52.5,13.4],name:'K5 Import-Altzone'}));
  // A fresh format-5 state may omit the optional aging setting. The
  // actual dossier graph calls frische during rendering. That read must
  // not create a new state field after dispatch has persisted its log.
  const freshness=await w.evaluate(()=>{
    const before=JSON.stringify(STATE),raw=localStorage.getItem(STORAGE_KEY);
    const missing=!Object.prototype.hasOwnProperty.call(STATE,'alterung');
    const f=frische('E',new Date(Date.now()-60000).toISOString());
    return {missing,pure:JSON.stringify(STATE)===before,raw:localStorage.getItem(STORAGE_KEY)===raw,factor:altS().faktor,positive:f.verhaeltnis>0};
  });
  assert.deepEqual(freshness,{missing:true,pure:true,raw:true,factor:1,positive:true});
  await w.click('#nav-dossier');await w.click('#nav-profil');await w.click('#reiter-wartung');
  const freshBefore=await w.evaluate(()=>{
    const state=localStorage.getItem(STORAGE_KEY),profil=localStorage.getItem(PROFIL_KEY);
    const liveState=JSON.stringify(STATE),liveProfile=dossierProfilText();
    // Field names only: a mismatch must remain a failed precondition,
    // never repaired by a test-only save or raw overwrite.
    const delta=(a,b)=>{if(!a)return ['<missing>'];const x=JSON.parse(a),y=JSON.parse(b);return [...new Set(Object.keys(x).concat(Object.keys(y)))].filter(k=>JSON.stringify(x[k])!==JSON.stringify(y[k]));};
    return {state,profil,exact:state===liveState&&profil===liveProfile,deltaState:delta(state,liveState),deltaProfil:delta(profil,liveProfile),mode:K5_SCHREIBZUGRIFF.modus};
  });
  assert.equal(freshBefore.exact,true,'fresh raw/live pair: '+JSON.stringify({state:freshBefore.deltaState,profil:freshBefore.deltaProfil}));assert.equal(freshBefore.mode,'geteilt');
  const collision={...payload,seq:{zone:980},zonen:[{...payload.zonen[0],id:JSON.parse(freshBefore.profil).zonen[0].id}]};
  // Invalid source cannot cause backup, lease upgrade or partial import.
  await upload(w,{...collision,zonen:[{...collision.zonen[0],r:250}]},'ungueltig.json');
  await w.waitForFunction(()=>document.getElementById('sys-msg').textContent.includes('Profil abgelehnt:'));
  assert.deepEqual(await w.evaluate(()=>({state:localStorage.getItem(STORAGE_KEY),profil:localStorage.getItem(PROFIL_KEY),backup:localStorage.getItem(PROFIL_KEY+'.v1-sicherung'),mode:K5_SCHREIBZUGRIFF.modus})),{state:freshBefore.state,profil:freshBefore.profil,backup:null,mode:'geteilt'});
  await upload(w,collision,'erste-v2-migration.json');
  await w.waitForFunction(()=>document.getElementById('sys-msg').textContent.includes('Profil geladen: erste-v2-migration.json'));
  const migrated=await w.evaluate(before=>{
    const z=PROFIL.zonen.find(z=>z.importVon===JSON.parse(before).zonen[0].id);
    return {version:PROFIL.v,mode:K5_SCHREIBZUGRIFF.modus,backup:localStorage.getItem(PROFIL_KEY+'.v1-sicherung')===before,old:JSON.stringify(PROFIL.zonen[0])===JSON.stringify(JSON.parse(before).zonen[0]),id:z?.id,shape:z?.geometrie.typ,noRadius:!!z&&!('r'in z),journal:localStorage.getItem(STORAGE_KEY+'.geometrie-transaktion')};
  },freshBefore.profil);
  assert.deepEqual(migrated,{version:2,mode:'exklusiv',backup:true,old:true,id:'ZO-981',shape:'polygon',noRadius:true,journal:null});
  await w.reload();await w.fill('#gate-pw','pw-test-123');
  if(await w.isVisible('#gate-pw2'))await w.fill('#gate-pw2','pw-test-123');
  await w.click('#gate-go');
  await w.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  assert.ok(await w.evaluate(()=>PROFIL.v===2&&K5_SCHREIBZUGRIFF.exklusiv&&PROFIL.zonen.some(z=>z.id==='ZO-981'&&z.geometrie?.typ==='polygon')));
  assert.deepEqual(wErrors,[]);await fresh.close();
  assert.deepEqual(qErrors,[]);
  await q.close();
  assert.deepEqual(errors,[]);
  console.log('OK: K5 produktiver Profilschutz, Neustart, Import und Journal-Wiederanlauf');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
