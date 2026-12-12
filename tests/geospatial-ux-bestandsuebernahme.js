'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {mkdtemp,rm}=require('node:fs/promises'),{tmpdir}=require('node:os'),{randomUUID}=require('node:crypto');
const {APP_LEGACY,APP_PRODUCTION}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const k='fieldterminal.v1',pk=k+'.profil',ak=k+'.auth',mk=k+'.bildmigration',pw='pw-test-123';
 const root=path.join(__dirname,'..','beispiele','dossier');
 const examples=['json','zip'].map(mode=>({mode,bytes:[...fs.readFileSync(path.join(root,'beispiel.'+mode))]}));
 async function context(){const c=await b.newContext({reducedMotion:'reduce'});await c.route(/^https?:/,r=>r.abort());return c;}
 async function start(p,app=APP_PRODUCTION){await p.goto(app);await p.locator('#gate-pw').waitFor({state:'visible'});}
 async function login(p,first=false){await p.fill('#gate-pw',pw);assert.equal(await p.isVisible('#gate-pw2'),first);if(first)await p.fill('#gate-pw2',pw);await p.click('#gate-go');}
 async function idle(p){await p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked')&&!BILD_SCHREIB_AKTIV&&!AUTH_V3_AKTIV&&!AUTH_PENDING.length&&!PROFIL_AUSTAUSCH_UI_AKTIV);}
 async function raw(p){return p.evaluate(({k,pk,ak,mk})=>({zustand:localStorage.getItem(k),profil:localStorage.getItem(pk),auth:localStorage.getItem(ak),marker:localStorage.getItem(mk)}),{k,pk,ak,mk});}
 async function seed(version){
  const c=await context(),p=await c.newPage();
  try{
   await start(p,APP_LEGACY);await login(p,true);await idle(p);
   if(version===2){
    await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'karte'}));
    const r=await p.evaluate(()=>zoneGeometrieExklusiv({art:'anlegen',form:{geometrie:{v:1,typ:'rechteck',ecken:[[52.5,13.4],[52.51,13.41]]}}}));assert.equal(r.ok,true,r.grund);
    await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'profil'}));
   }
   return await p.evaluate(version=>{
    dispatch({type:'DOSSIER_ANGELEGT',typ:'Person',name:'AUTO-TESTDOSSIER',land:'DE'});
    const id=STATE.dossiers.eigene.find(e=>e.name==='AUTO-TESTDOSSIER').id;
    const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;const ctx=canvas.getContext('2d');ctx.fillStyle='#3875a0';ctx.fillRect(0,0,32,32);
    const bild=canvas.toDataURL('image/jpeg',.9);
    dispatch({type:'DOSSIER_BILD',id,bild});
    dispatch({type:'DOSSIER_FOTO_HINZU',id,bild,text:'AUTO-GALERIE'});
    dispatch({type:'DOSSIER_NOTIZ',id,text:'AUTO-NOTIZ'});
    if(PROFIL.v!==version||!bildSchreibRohGleich(bildSchreibPaar()))throw Error('Legacy seed not confirmed');
    const entries=Object.fromEntries(Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).map(key=>[key,localStorage.getItem(key)]));
    const plan=PROFIL_BILD_START.autoVorbereiten(bildSchreibPaar(),localStorage.getItem(AUTH_KEY),SCENARIO,profilStartZielV3);
    if(!plan.ok)throw Error('Automatic seed rejected: '+plan.grund);
    return {entries,id,bild,nach:plan.nach};
   },version);
  }finally{await c.close();}
 }
 // Match the launcher with a separate persistent browser profile.
 // Seed only the explicitly authorized first navigation, in that same
 // document before application code. All later navigations are read-only.
 // A one-use URL fragment is consumed before any localStorage write;
 // it is absent from the canonical URL used for every subsequent reload.
 function fixturePrestart({entries,href,initialHref,k,pk,ak,mk}){
  if(location.protocol!=='file:')return;
  if(location.href===initialHref){
   if(window.__uxSeedApplied||sessionStorage.getItem('shadow-ux-fixture-used')!==null||localStorage.length!==0)
    throw Error('UX fixture: initial navigation must have virgin storage');
   // Same-document fragment removal. Never navigate away or reload to seed.
   history.replaceState(history.state,'',href);
   if(location.href!==href)throw Error('UX fixture: seed URL was not consumed');
   sessionStorage.setItem('shadow-ux-fixture-used','1');
   for(const [key,value] of Object.entries(entries))localStorage.setItem(key,value);
   for(const [key,value] of Object.entries(entries))
    if(localStorage.getItem(key)!==value)throw Error('UX fixture: initial readback differs: '+key);
   window.__uxSeedApplied=true;
  }
  window.__uxPrestart={zustand:localStorage.getItem(k),profil:localStorage.getItem(pk),auth:localStorage.getItem(ak),marker:localStorage.getItem(mk)};
 }
 function sameRaw(actual,expected,label){
  assert.ok(actual&&expected,label+': missing snapshot');
  const summary=x=>Object.fromEntries(['zustand','profil','auth','marker'].map(k=>[k,x[k]===null?'null':typeof x[k]==='string'?x[k].length:'missing']));
  for(const key of ['zustand','profil','auth','marker'])
   assert.ok(actual[key]===expected[key],label+': '+key+' differs; actual '+JSON.stringify(summary(actual))+' expected '+JSON.stringify(summary(expected)));
 }
 async function prestart(p,initial=false){
  const capture=await p.evaluate(()=>({raw:window.__uxPrestart,seeded:window.__uxSeedApplied===true,href:location.href}));
  assert.equal(capture.href,APP_PRODUCTION,'canonical URL without seed authorization');
  assert.equal(capture.seeded,initial,initial?'legacy seed must run in the first document':'legacy seed must not run in any subsequent document');
  assert.ok(capture.raw,'read-only preloader snapshot missing');
  return capture.raw;
 }
 async function fixture(seed,fn,edit){
  const profile=await mkdtemp(path.join(tmpdir(),'shadow-ux-adoption-'));
  let c;
  try{
   c=await chromium.launchPersistentContext(profile,{headless:true,reducedMotion:'reduce',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
   await c.route(/^https?:/,r=>r.abort());
   const p=c.pages()[0]||await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.stack||e.message));
   const entries={...seed.entries};if(edit)edit(entries);
   const initialHref=APP_PRODUCTION+'#shadow-ux-seed-'+randomUUID();
   // Use the ordinary Playwright init hook already used by the suite,
   // not CDP. Seed and capture have one explicit execution order.
   await p.addInitScript(fixturePrestart,{entries,href:APP_PRODUCTION,initialHref,k,pk,ak,mk});
   await start(p,initialHref);
   const expected={zustand:entries[k]??null,profil:entries[pk]??null,auth:entries[ak]??null,marker:entries[mk]??null};
   sameRaw(await prestart(p,true),expected,'initial legacy seed before application');
   sameRaw(await raw(p),expected,'initial legacy seed after preloader');
   assert.equal(await p.evaluate(async()=> (await indexedDB.databases()).length),0,'fresh fixture has no prior IDB');
   await fn(p,c,entries);
   assert.deepEqual(errors,[]);
  }finally{try{if(c)await c.close();}finally{await rm(profile,{recursive:true,force:true});}}
 }
 try{
  const seeds={1:await seed(1),2:await seed(2)};
  for(const version of [1,2])await fixture(seeds[version],async(p,c,entries)=>{
   const s=seeds[version],before=await raw(p);
   assert.equal(before.zustand,entries[k]);assert.equal(before.profil,entries[pk]);
   assert.equal(await p.evaluate(()=>PROFIL.v),version);
   assert.equal(await p.evaluate(async()=> (await indexedDB.databases()).some(x=>x.name==='fieldterminal.bilder')),false);
   await login(p);await idle(p);
   const result=await p.evaluate(async({id,bild})=>{
    const I=PROFIL_BILD_IDB,db=await I.oeffnen(indexedDB,undefined,{nurVorhanden:true});
    try{
     const backup=await new Promise((ok,no)=>{const t=db.transaction(['migrationen','abschluesse'],'readonly'),m=t.objectStore('migrationen').getAll(),a=t.objectStore('abschluesse').getAll();t.oncomplete=()=>ok({manifests:m.result,ends:a.result});t.onabort=()=>no(t.error);});
     return {v:PROFIL.v,mode:K5_SCHREIBZUGRIFF.modus,exact:bildSchreibRohGleich(bildSchreibPaar()),status:window.K5_STARTSTATUS,backup,
       same:(await I.bildLesen(db,PROFIL.bilder[id])).roh===bild&&(await I.bildLesen(db,PROFIL.galerie[id][0].bild)).roh===bild,
       note:STATE.dossiers.entitaeten[id].notizen.some(n=>n.text==='AUTO-NOTIZ'),nav:performance.getEntriesByType('navigation')[0]?.type};
    }finally{db.close();}
   },{id:s.id,bild:s.bild});
   assert.equal(result.v,3);assert.equal(result.mode,'exklusiv');assert.equal(result.exact,true);assert.match(result.status,/Profil übernommen/);assert.equal(result.same,true);assert.equal(result.note,true);assert.equal(result.nav,'navigate');
   assert.equal(result.backup.manifests.length,1);assert.deepEqual(result.backup.manifests[0].vor,{zustand:before.zustand,profil:before.profil});assert.equal(result.backup.manifests[0].nach,s.nach);assert.equal(result.backup.ends.length,1);assert.equal(result.backup.ends[0].status,'neu');assert.equal(result.backup.ends[0].id,result.backup.manifests[0].id);
   for(const [key,value] of Object.entries(entries))if(key.includes('.v1-sicherung'))assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),value);
   assert.equal((await raw(p)).marker,null);assert.equal(await p.locator('#dlg').isVisible(),false);
   if(version===1){
    // Real checked-in examples through the actual live import and export
    // boundary, not the detached planner or a substitute byte fixture.
    for(const example of examples){
     const x=await p.evaluate(async({mode,bytes})=>{
      const ids=new Set(PROFIL.eigene.map(e=>e.id)),blob=new Blob([Uint8Array.from(bytes)],{type:mode==='zip'?'application/zip':'application/json'});
      const r=await dossierImportLiveV3(blob,mode,{bestaetigen:()=>true});
      if(!r.ok)return {ok:false,grund:r.grund};
      const e=PROFIL.eigene.find(e=>!ids.has(e.id));if(!e)return {ok:false,grund:'Import did not publish dossier'};
      let output=null;
      const ex=await dossierExportLiveV3(e.id,{bestaetigen:()=>true,ausgeben:b=>{output=b;return true;}});
      if(!ex.ok||!output)return {ok:false,grund:ex.grund||'Export missing'};
      const checked=mode==='zip'?await DOSSIER_PAKET_ZIP.pruefen(new Uint8Array(await output.arrayBuffer()),Object.keys(SCENARIO.laender)):
       await DOSSIER_PAKET_BYTES.pruefen([{pfad:'dossier.json',bytes:new Uint8Array(await output.arrayBuffer())}],{modus:'json',laender:Object.keys(SCENARIO.laender)});
      const dup=await dossierImportLiveV3(blob,mode,{bestaetigen:()=>true});
      return {ok:true,checked:checked.ok,mode:ex.umfang.modus,dup:dup.status,exact:bildSchreibRohGleich(bildSchreibPaar()),name:e.name};
     },example);
     assert.equal(x.ok,true,x.grund);assert.equal(x.checked,true);assert.equal(x.mode,example.mode);assert.equal(x.dup,'bereits-importiert');assert.equal(x.exact,true);
    }
   }
   if(version===1){
    await p.evaluate(async()=>{const r=await dispatch({type:'NAVIGATION',modul:'dossier'});if(!r.ok)throw Error(r.grund);renderModule();});
    const prior=await p.evaluate(()=>PROFIL.eigene.map(e=>e.id));
    const zip=examples.find(x=>x.mode==='zip');
    // Delete the example imported above and retain its receipt/ID.
    const old=await p.evaluate(()=>PROFIL.dossierImporte.eintraege.at(-1).dossier);
    const del=await p.evaluate(id=>dispatch({type:'DOSSIER_GELOESCHT',id}),old);assert.equal(del.ok,true,del.grund);await idle(p);
    await p.click('#btn-dalle-sperren');await p.click('#dlg-ok');await idle(p);
    assert.equal(await p.evaluate(()=>dossierRechercheBestand().every(dossierGesperrt)),true);
    assert.equal(await p.locator('#file-dossier-paket').count(),0);
    await p.click('#btn-dneu');await p.locator('#file-dossier-paket').setInputFiles({name:'beispiel.zip',mimeType:'application/zip',buffer:Buffer.from(zip.bytes)});
    await p.locator('#dossier-paket-vorschau').waitFor({state:'visible'});
    assert.equal(await p.locator('[id^="dossier-paket-datei-"]').count(),0);
    assert.equal(await p.evaluate(()=>document.getElementById('dlg-body').oninput===null),true,'no validator from the previous new-dossier form');
    assert.equal(await p.locator('#dlg-ok').isDisabled(),true);
    await p.check('#dlg-pflicht');
    assert.equal(await p.locator('#dlg-ok').isEnabled(),true);await p.click('#dlg-ok');await idle(p);
    const again=await p.evaluate(()=>({entry:PROFIL.dossierImporte.eintraege.at(-1),exact:bildSchreibRohGleich(bildSchreibPaar()),ids:PROFIL.eigene.map(e=>e.id),locked:PROFIL.gesperrt.slice()}));
    assert.notEqual(again.entry.dossier,old);assert.ok(!prior.includes(again.entry.dossier)&&again.ids.includes(again.entry.dossier));assert.ok(!again.locked.includes(again.entry.dossier));assert.equal(again.exact,true);
    const locked=await raw(p);
    await p.click('#btn-dalle-entsperren');
    assert.equal(await p.locator('#dalle-pw').getAttribute('type'),'password');
    assert.equal(await p.locator('#dlg-ok').isDisabled(),true);
    await p.fill('#dalle-pw','wrong');await p.click('#dlg-cancel');
    await p.waitForFunction(()=>document.getElementById('dalle-pw').value==='');
    assert.deepEqual(await raw(p),locked);
    await p.click('#btn-dalle-entsperren');await p.fill('#dalle-pw','wrong');await p.click('#dlg-ok');
    await p.waitForFunction(()=>document.getElementById('sys-msg').textContent.includes('Entsperrung nicht bestätigt'));
    assert.deepEqual(await raw(p),locked);
    await p.click('#btn-dalle-entsperren');await p.fill('#dalle-pw',pw);await p.click('#dlg-ok');
    await p.waitForFunction(()=>dossierRechercheBestand().every(e=>!dossierGesperrt(e)));
    await idle(p);
    assert.equal(await p.evaluate(()=>bildSchreibRohGleich(bildSchreibPaar())&&STATE.log.at(-1).aktion==='Alle Dossiers entsperrt'),true);
    assert.equal(await p.locator('#btn-dalle-entsperren').isDisabled(),true);
    // Real UI, synthetic mixed package reproduces the Windows failure:
    // a WebP stored under profil.jpg, three JPEG gallery files, no file
    // evidence. Build actual ZIP through the pinned writer, not a mock.
    const mixed=await p.evaluate(async()=>{
      const c=document.createElement('canvas');c.width=80;c.height=64;
      const ctx=c.getContext('2d');ctx.fillStyle='#426987';ctx.fillRect(0,0,80,64);ctx.fillStyle='#a5c1a8';ctx.fillRect(2,3,33,27);
      const bytes=async mime=>{const b=await new Promise(ok=>c.toBlob(ok,mime,.9));if(b.type!==mime)throw Error('Fixture encoder');return new Uint8Array(await b.arrayBuffer());};
      const webp=await bytes('image/webp'),jpeg=await bytes('image/jpeg');
      const pack={format:'shadow-terminal-dossierpaket',v:1,dossier:{typ:'Person',name:'UX-KONVERTIERUNG-FIKTIV',land:'DE'},bilder:[{art:'hauptbild',datei:'bilder/profil.jpg'},...['aufnahme.jpg','aufnahme_2.jpg','aufnahme_3.jpg'].map(n=>({art:'galerie',datei:'bilder/'+n}))]};
      const files=[{pfad:'dossier.json',bytes:new TextEncoder().encode(JSON.stringify(pack))},...pack.bilder.map((b,i)=>({pfad:b.datei,bytes:i?jpeg:webp}))];
      const verified=await DOSSIER_PAKET_BYTES.pruefen(files,{modus:'zip',laender:Object.keys(SCENARIO.laender)});
      if(!verified.ok)throw Error(verified.grund);
      const pic=verified.bilder.find(x=>x.pfad==='bilder/profil.jpg'),converted=Uint8Array.from(atob(pic.roh.slice(23)),x=>x.charCodeAt(0));
      if(converted.length===webp.length)throw Error('Fixture must reproduce different sizes');
      const writer=new zip.ZipWriter(new zip.Uint8ArrayWriter(),{useWebWorkers:false});
      for(const f of files)await writer.add(f.pfad,new zip.Uint8ArrayReader(f.bytes),{level:0,zip64:false,useWebWorkers:false,extendedTimestamp:false,dataDescriptor:false,bufferedWrite:true,msDosCompatible:true});
      const archive=await writer.close();
      return {archive:[...archive],roh:pic.roh,source:webp.length,converted:converted.length};
    });
    const beforeMixed=await raw(p);
    const chooseMixed=async()=>{await p.click('#btn-dneu');await p.locator('#file-dossier-paket').setInputFiles({name:'mixed.zip',mimeType:'application/zip',buffer:Buffer.from(mixed.archive)});};
    await chooseMixed();await p.locator('#dossier-paket-vorschau').waitFor({state:'visible'});
    assert.match(await p.locator('#dossier-paket-normalisierung').innerText(),/WEBP/);
    assert.equal(await p.locator('#dossier-paket-vorschau img').count(),4);
    assert.equal(await p.locator('#dlg-ok').isDisabled(),true);
    await p.click('#dlg-cancel');await idle(p);assert.deepEqual(await raw(p),beforeMixed);
    await chooseMixed();await p.locator('#dossier-paket-vorschau').waitFor({state:'visible'});
    await p.check('#dlg-pflicht');await p.click('#dlg-ok');await idle(p);
    const mixedResult=await p.evaluate(async()=>{
      const id=PROFIL.eigene.find(e=>e.name==='UX-KONVERTIERUNG-FIKTIV')?.id;
      if(!id)return {ok:false,grund:$('sys-msg').textContent};
      const db=await PROFIL_BILD_IDB.oeffnen(indexedDB,undefined,{nurVorhanden:true});
      let roh;try{roh=(await PROFIL_BILD_IDB.bildLesen(db,PROFIL.bilder[id])).roh;}finally{db.close();}
      let output=null;
      const ex=await dossierExportLiveV3(id,{bestaetigen:(s,files)=>dossierVorschauDateienGueltigV3(s,files,true),ausgeben:b=>{output=b;return true;}});
      if(!ex.ok||!output)return {ok:false,grund:ex.grund};
      const checked=await DOSSIER_PAKET_ZIP.pruefen(new Uint8Array(await output.arrayBuffer()),Object.keys(SCENARIO.laender));
      return {ok:checked.ok,roh,galerie:PROFIL.galerie[id].length,manifest:checked.manifestGeprueft,exact:bildSchreibRohGleich(bildSchreibPaar())};
    });
    assert.equal(mixedResult.ok,true,mixedResult.grund);assert.equal(mixedResult.roh,mixed.roh);
    assert.equal(mixedResult.galerie,3);assert.equal(mixedResult.manifest,true);assert.equal(mixedResult.exact,true);
    // A malformed ZIP gets an actual error dialog, not just status text.
    const afterMixed=await raw(p);
    await p.click('#btn-dneu');await p.locator('#file-dossier-paket').setInputFiles({name:'broken.zip',mimeType:'application/zip',buffer:Buffer.from([1,2,3])});
    await p.locator('#dossier-paket-fehler').waitFor({state:'visible'});
    assert.match(await p.locator('#dossier-paket-fehler').innerText(),/ZIP-Größe/);
    await p.click('#dlg-ok');await idle(p);assert.deepEqual(await raw(p),afterMixed);
   }
   const migrated=await raw(p);
   assert.equal(JSON.parse(migrated.profil).v,3,'confirmed migration before reload');
   await p.reload();
   sameRaw(await prestart(p),migrated,'confirmed v'+version+' adoption: browser storage before application');
   await p.locator('#gate-pw').waitFor({state:'visible'});
   sameRaw(await raw(p),migrated,'confirmed v'+version+' adoption: after preloader');
   // A confirmed new profile may never fall back to the old pair.
   // Preserve the exact comparison across reload, including auth and marker.
   await login(p);await idle(p);assert.equal(await p.evaluate(()=>PROFIL.v===3&&bildSchreibRohGleich(bildSchreibPaar())),true);
   assert.equal(await p.evaluate(async()=>{const db=await PROFIL_BILD_IDB.oeffnen(indexedDB,undefined,{nurVorhanden:true});try{return await new Promise((ok,no)=>{const t=db.transaction('migrationen','readonly'),q=t.objectStore('migrationen').count();t.oncomplete=()=>ok(q.result);t.onabort=()=>no(t.error);});}finally{db.close();}}),1);
  });
  // Historical / locked / attachment / unknown storage exceptions do not
  // create a migration DB or change the format. Old profile stays usable.
  for(const mode of ['backup','locked','history','unknown','database'])await fixture(seeds[1],async(p,c,entries)=>{
   if(mode==='database')await p.evaluate(()=>new Promise((ok,no)=>{const q=indexedDB.open('fieldterminal.dok',1);q.onupgradeneeded=()=>q.result.createObjectStore('fixture');q.onsuccess=()=>{q.result.close();ok();};q.onerror=()=>no(q.error);}));
   await login(p);await idle(p);
   const out=await p.evaluate(async()=>({v:PROFIL.v,notice:AUTO_PROFIL_HINWEIS,db:(await indexedDB.databases()).some(x=>x.name==='fieldterminal.bilder'),marker:localStorage.getItem(STORAGE_KEY+'.bildmigration')}));
   assert.equal(out.v,1,mode);assert.match(out.notice,/Speicherumstellung bleibt aus/,mode);assert.equal(out.db,false);assert.equal(out.marker,null);
   await p.evaluate(()=>dispatch({type:'NAVIGATION',modul:'profil'}));await p.click('#reiter-wartung');assert.equal(await p.locator('#btn-profil-v3').isVisible(),true);
  },entries=>{
   if(mode==='backup')entries[k+'.v4-sicherung']=entries[k];
   if(mode==='locked'){const pr=JSON.parse(entries[pk]);pr.gesperrt=[seeds[1].id];entries[pk]=JSON.stringify(pr);}
   if(mode==='history'){const st=JSON.parse(entries[k]);st.log[0].aktion='Zustand exportiert';entries[k]=JSON.stringify(st);}
   if(mode==='unknown')entries[k+'.unknown']='preserve';
  });
  // Another cooperating legacy reader denies the exclusive lease.
  await fixture(seeds[1],async(p,c)=>{
   const q=await c.newPage();await start(q);
   assert.equal(await q.evaluate(()=>K5_SCHREIBZUGRIFF.modus),'geteilt');
   await login(p);await idle(p);
   assert.equal(await p.evaluate(()=>PROFIL.v),1);assert.match(await p.evaluate(()=>AUTO_PROFIL_HINWEIS),/Andere Fenster/);assert.equal((await raw(p)).marker,null);
   await q.close();
  });
  // Interrupt after the verified manifest and marker, before or after
  // primary profile write. Next start must resolve exact old/new pair.
  for(const after of [false,true])await fixture(seeds[1],async(p)=>{
   const before=await raw(p);
   await p.evaluate(({pk,after})=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(this===localStorage&&key===pk){if(after)set.call(this,key,value);throw new DOMException('Fixture quota','QuotaExceededError');}return set.call(this,key,value);};},{pk,after});
   await login(p);await p.waitForFunction(()=>document.getElementById('gate-form').hidden&&document.getElementById('gate-msg').textContent.includes('nicht sicher übernommen'));
   const fault=await raw(p);assert.ok(fault.marker);assert.equal(fault.zustand,before.zustand);assert.equal(fault.profil,after?seeds[1].nach:before.profil);
   assert.equal(await p.evaluate(()=>!APP_BEREIT&&document.body.classList.contains('locked')&&!Store.schreibenErlaubt()),true);
   // The injected exception deliberately leaves the write outcome
   // unconfirmed. Renderer-local readback above is NOT a durable commit.
   // Observe the actual raw pair before any recovery code runs in the
   // next document; never reseed, repair or choose that pair in this probe.
   await p.reload();
   const input=await prestart(p);
   await p.locator('#gate-pw').waitFor({state:'visible'});
   assert.ok(input,'preloader input captured');
   assert.equal(input.marker,fault.marker,'exact interrupted migration marker survives');
   assert.equal(input.zustand,before.zustand);assert.equal(input.auth,before.auth);
   assert.ok(input.profil===before.profil||(after&&input.profil===seeds[1].nach),'only exact permitted primary at restart');
   const neu=input.profil===seeds[1].nach;
   assert.deepEqual(await raw(p),{...input,marker:null},'recovery must preserve the observed primary, not choose or rewrite it');
   // Verify the exact immutable manifest, all staged image bytes and
   // the completion decision against the independently observed pair.
   const receipt=await p.evaluate(async marker=>{
    const id=JSON.parse(marker).id,I=PROFIL_BILD_IDB,db=await I.oeffnen(indexedDB,undefined,{nurVorhanden:true});
    try{
     const staged=await I.lesen(db,id,marker);
     const end=await new Promise((ok,no)=>{const tx=db.transaction('abschluesse','readonly'),q=tx.objectStore('abschluesse').get(id);tx.oncomplete=()=>ok(q.result);tx.onabort=()=>no(tx.error);});
     return {manifest:staged.manifest,images:staged.datensaetze.map(d=>d.roh),end};
    }finally{db.close();}
   },fault.marker);
   assert.deepEqual(receipt.manifest.vor,{zustand:before.zustand,profil:before.profil});
   assert.equal(receipt.manifest.nach,seeds[1].nach);
   assert.deepEqual(receipt.images,[seeds[1].bild]);
   assert.deepEqual(receipt.end,{v:1,id:JSON.parse(fault.marker).id,journal:fault.marker,status:neu?'neu':'alt'});
   console.log('UX migration interruption '+(after?'after':'before')+' write: observed restart primary '+(neu?'neu':'alt'));
   await login(p);await idle(p);assert.equal(await p.evaluate(()=>PROFIL.v),neu?3:1);
   if(!neu)assert.match(await p.evaluate(()=>AUTO_PROFIL_HINWEIS),/Speicherumstellung bleibt aus/);
  });
  console.log('UX3d-3/4: automatic v1/v2 adoption, original manifests and JPEGs, real JSON/ZIP exchange, exceptions, competing lease and interrupted recovery');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
