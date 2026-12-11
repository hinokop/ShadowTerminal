'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const k='fieldterminal.v1',pk=k+'.profil',jk=k+'.geometrie-transaktion',mk=k+'.bildmigration';
 try{
  for(const version of [1,2]){
   const c=await b.newContext({viewport:{width:1400,height:1000},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));await c.route(/^https?:/,r=>r.abort());
   const raw=()=>p.evaluate(({k,pk,jk,mk})=>({zustand:localStorage.getItem(k),profil:localStorage.getItem(pk),journal:localStorage.getItem(jk),marker:localStorage.getItem(mk)}),{k,pk,jk,mk});
   const idle=()=>p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked')&&!BILD_SCHREIB_AKTIV&&!AUTH_V3_AKTIV&&!AUTH_PENDING.length&&!PROFIL_AUSTAUSCH_UI_AKTIV);
   const unlock=async()=>{
    await p.locator('#gate-pw').waitFor({state:'visible'});
    await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');await p.click('#gate-go');await idle();
   };
   const modal=p.locator('#dlg'),nav=async modul=>{
    await p.evaluate(async modul=>{const r=await dispatch({type:'NAVIGATION',modul});if(r?.ok===false)throw Error(r.grund);},modul);await idle();
   };
   const migrationDialog=async()=>{
    await p.click('#btn-profil-v3');await modal.waitFor({state:'visible'});
    assert.match(await p.locator('#dlg-title').innerText(),/Bildspeicher umstellen/);
    // S4 2.1: lasting limits of the one-way step are named before consent.
    const grenzen=await p.locator('#dlg-v3-grenzen').innerText();
    for(const rx of [/nicht umkehrbar/,/keine vollständige Sicherung/,/Zustandsimport nur noch im Format 5/,/Dossierbestand dem des Exports genau entspricht/,
      /Ältere Formate werden abgelehnt/,/Solange ein Dossier gesperrt ist: kein Zustandsexport, kein Fallpaketimport, kein Profilexport oder -import/,
      /Identitätsanlagen/,/ausdrücklich fehlenden Belegdateien/,/nicht in Format 3 importiert werden/,/älteren Programmversion/,/keine physische Nutzlast/])assert.match(grenzen,rx);
    assert.equal(await p.locator('#dlg-ok').isEnabled(),false);
   };
   await p.goto(APP_STANDARD);await unlock();
   // Real ordinary profile actions. For v2 use the actual K5 geometry
   // adapter before creating the large payload fixture (no fixture writes
   // to the primary pair or forced live profile version).
   if(version===2){
    await nav('karte');
    const r=await p.evaluate(()=>zoneGeometrieExklusiv({art:'anlegen',form:{geometrie:{v:1,typ:'rechteck',ecken:[[52.5,13.4],[52.51,13.41]]}}}));
    assert.equal(r.ok,true,r.grund);await idle();
   }
   await nav('profil');
   const seed=await p.evaluate(async version=>{
    const make=seed=>{
     const canvas=document.createElement('canvas');canvas.width=400;canvas.height=400;
     const ctx=canvas.getContext('2d'),im=ctx.createImageData(400,400);
     let n=seed;
     for(let i=0;i<im.data.length;i+=4){
      for(let j=0;j<3;j++){n=(Math.imul(n,1664525)+1013904223)>>>0;im.data[i+j]=n>>>24;}
      im.data[i+3]=255;
     }
     ctx.putImageData(im,0,0);return canvas.toDataURL('image/jpeg',.88);
    };
    const pics=version===2?[make(1),make(2),make(3),make(4)]:[make(1),make(2)];
    if(pics.some(x=>x.length>=450000||x.length<30000))throw Error('JPEG fixture size');
    for(let i=0;i<pics.length-1;i++)dispatch({type:'DOSSIER_BILD',id:'P-'+String(i+3).padStart(4,'0'),bild:pics[i]});
    dispatch({type:'DOSSIER_FOTO_HINZU',id:'P-0003',bild:pics.at(-1),text:'ROUNDTRIP_CAPTION'});
    dispatch({type:'DOSSIER_NOTIZ',id:'P-0003',text:'ROUNDTRIP_NOTE'});
    dispatch({type:'PIN_ANGELEGT',dossier:'P-0003',ll:[52.51,13.41],name:'ROUNDTRIP_PIN'});
    // A real independent payload must survive migration, reset and
    // profile clear; no active binding added to the portable fixture.
    await RIDB.put('ANH-S2C-side',new Blob(['side payload'],{type:'text/plain'}));
    if(!bildSchreibRohGleich(bildSchreibPaar())||PROFIL.v!==version)throw Error('Legacy fixture not confirmed');
    const valid=PROFIL_BILD_START.vorbereiten(bildSchreibPaar(),'1'.repeat(32),SCENARIO);
    if(!valid.ok)throw Error(valid.grund);
    if(!profilStartZielV3(STATE,JSON.parse(valid.manifest.nach)))throw Error('Migration target not admissible');
    return {pics,version};
   },version);
   const sample=()=>p.evaluate(async()=>{
    // Same dossier metadata action, same view and same payloads. Cold
    // means first measured call in this phase, not OS/cache cold boot.
    const ms=[],counts=[],get=IDBObjectStore.prototype.get,put=IDBObjectStore.prototype.put,add=IDBObjectStore.prototype.add;
    let reads=0,writes=0;
    IDBObjectStore.prototype.get=function(...a){if(this.name==='bilder')reads++;return get.apply(this,a);};
    IDBObjectStore.prototype.put=function(...a){if(this.name==='bilder')writes++;return put.apply(this,a);};
    IDBObjectStore.prototype.add=function(...a){if(this.name==='bilder')writes++;return add.apply(this,a);};
    try{
     for(let i=0;i<5;i++){
      const before=reads,w=writes,t=performance.now(),ll=[52.1+i*.001,13.1+i*.001];
      const r=await dispatch({type:'DOSSIER_ORT',id:'P-0003',ll});
      ms.push(performance.now()-t);
      // DOSSIER_ORT stores coordinates rounded to five decimal places.
      // Compare against that contract, not the binary sum used as input.
      const expected=ll.map(x=>Math.round(x*1e5)/1e5),actual=PROFIL.koord['P-0003'];
      const exact=bildSchreibRohGleich(bildSchreibPaar());
      if(r?.ok===false||JSON.stringify(actual)!==JSON.stringify(expected)||!exact)
       throw Error('Metadata write failed: '+JSON.stringify({version:PROFIL.v,i,expected,actual,exact,reason:r?.grund||null}));
      counts.push({reads:reads-before,writes:writes-w});
     }
    }finally{IDBObjectStore.prototype.get=get;IDBObjectStore.prototype.put=put;IDBObjectStore.prototype.add=add;}
    return {ms,counts,chars:dossierProfilText().length};
   });
   // Both timed samples must use the ordinary agent profile, not Wartung.
   assert.equal(await p.evaluate(()=>STATE.ui.modul==='profil'&&VIEW.profilReiter==='agent'),true);
   const legacyPerf=version===2?await sample():null;
   await nav('profil');await p.click('#reiter-wartung');
   const before=await raw();
   assert.equal(JSON.parse(before.profil).v,version);
   await migrationDialog();await p.click('#dlg-cancel');assert.deepEqual(await raw(),before);
   // No native confirmation fallback may bypass the required checkbox.
   await p.evaluate(()=>{const d=$('dlg'),f=d.showModal;d.showModal=undefined;try{profilMigrationUiV3();}finally{d.showModal=f;}});
   assert.deepEqual(await raw(),before);
   // A live terminal/chat is incompatible with migration; no primaries
   // change. Inject the real legacy XMPP reader and writer immediately
   // after the coordinator's v3 write, at the dangerous boundary.
   const quiet=await p.evaluate(()=>{
     TERMINAL_ZUSTAND.offen=true;
     try{profilMigrationUiV3();return !$('dlg').open;}finally{TERMINAL_ZUSTAND.offen=false;}
   });
   assert.equal(quiet,true);assert.deepEqual(await raw(),before);
   // UX3d-1: order preparation is read-only and the exact authenticated
   // snapshot is checked again on execution, independently of the dialog.
   const stale=await p.evaluate(async()=>{
     const a=profilMigrationAuftragV3();
     if(!a.ok)return {prepared:false,grund:a.grund};
     if(Object.hasOwn(VIEW.draft,'UX3d-probe'))throw Error('Fixture draft collision');
     let rejected;
     VIEW.draft['UX3d-probe']='unsaved fixture';
     try{rejected=await a.ausfuehren();}finally{delete VIEW.draft['UX3d-probe'];}
     const repeated=await a.ausfuehren();
     TERMINAL_ZUSTAND.offen=true;
     let busy;
     try{busy=profilMigrationAuftragV3();}finally{TERMINAL_ZUSTAND.offen=false;}
     return {prepared:true,rejected:!rejected.ok,repeated:!repeated.ok,busy:!busy.ok,active:V3_MIGRATION_AKTIV,dialog:$('dlg').open};
   });
   assert.deepEqual(stale,{prepared:true,rejected:true,repeated:true,busy:true,active:false,dialog:false});
   assert.deepEqual(await raw(),before);
   await migrationDialog();await p.check('#dlg-pflicht');assert.equal(await p.locator('#dlg-ok').isEnabled(),true);
   await p.evaluate(()=>{
     const set=Storage.prototype.setItem;
     Storage.prototype.setItem=function(key,value){
       const result=set.call(this,key,value);
       if(this===localStorage&&key===PROFIL_KEY&&JSON.parse(value).v===3&&V3_MIGRATION_AKTIV){
         Storage.prototype.setItem=set;
         const before=dossierProfilText();
         const x=terminalXmppProfil();x.ausstehend.push({text:'fixture must stay detached'});
         // Legacy document deadline path (writes a missing deadline).
         dokZeile({id:'DOK-S4-MIGRATION',dokument:'Prüfdokument',land:'DE',nummer:'S4',gueltigTage:30,zustand:'gültig'},Date.now());
         const refused=profilSpeichern()===false;
         sessionStorage.setItem('S4-migration-race',JSON.stringify({refused,unchanged:dossierProfilText()===before&&!Object.hasOwn(PROFIL.dokFristen,'DOK-S4-MIGRATION'),primary:localStorage.getItem(PROFIL_KEY)===value,marker:localStorage.getItem(STORAGE_KEY+'.bildmigration')!==null}));
       }
       return result;
     };
   });
   await p.click('#dlg-ok');
   // An unconfirmed outcome does not reload; report the race record then.
   await p.waitForFunction(()=>!!window.K5_STARTSTATUS||(typeof Store!=='undefined'&&Store.sperrgrund==='Profilumstellung nicht bestätigt'),{},{timeout:60000});
   const compact=await raw();
   assert.deepEqual(await p.evaluate(()=>JSON.parse(sessionStorage.getItem('S4-migration-race'))),{refused:true,unchanged:true,primary:true,marker:true});
   assert.equal(compact.zustand,before.zustand);assert.equal(compact.marker,null);assert.equal(compact.journal,null);
   assert.equal(JSON.parse(compact.profil).v,3);assert.ok(!compact.profil.includes('data:image/jpeg;base64,'));
   assert.ok(compact.profil.length<before.profil.length/2);
   const backup=await p.evaluate(async()=>{
    const I=PROFIL_BILD_IDB,db=await I.oeffnen(indexedDB,undefined,{nurVorhanden:true});
    try{
     return await new Promise((ok,no)=>{
      const t=db.transaction(['migrationen','abschluesse'],'readonly'),m=t.objectStore('migrationen').getAll(),a=t.objectStore('abschluesse').getAll();
      t.oncomplete=()=>ok({manifests:m.result,ends:a.result});t.onabort=()=>no(t.error);
     });
    }finally{db.close();}
   });
   assert.equal(backup.manifests.length,1);assert.deepEqual(backup.manifests[0].vor,{zustand:before.zustand,profil:before.profil});
   assert.equal(backup.manifests[0].nach,compact.profil);assert.equal(backup.ends.length,1);assert.equal(backup.ends[0].status,'neu');
   assert.equal(backup.ends[0].id,backup.manifests[0].id);
   assert.equal(await p.evaluate(()=>APP_BEREIT),false);
   // A second cooperating document cannot load the primary pair.
   const other=await c.newPage();await other.goto(APP_STANDARD);
   await other.waitForFunction(()=>K5_SCHREIBZUGRIFF.modus==='gesperrt');
   assert.match(await other.locator('#gate-msg').innerText(),/Exklusiver Profilzugriff/);
   await other.close();assert.deepEqual(await raw(),compact);
   await unlock();
   const check=()=>p.evaluate(async()=>{
    const q=bildSchreibPaar(),side=await RIDB.get('ANH-S2C-side');
    const result=await PROFIL_BILD_EXPORT.planen(localStorage,indexedDB,{vor:q,umfang:'legacy-profil-v2',validieren:bildSchreibValidieren,freigabe:()=>true});
    if(!result.ok)throw Error(result.grund);
    const ex=JSON.parse(result.text);
    return {exact:bildSchreibRohGleich(q),v:PROFIL.v,pics:Object.values(ex.bilder).concat(ex.galerie['P-0003'].map(f=>f.bild)),note:STATE.dossiers.entitaeten['P-0003'].notizen.some(n=>n.text==='ROUNDTRIP_NOTE'),pin:PROFIL.pins.some(x=>x.name==='ROUNDTRIP_PIN'),side:await side.text(),gallery:ex.galerie['P-0003'].length};
   });
   assert.deepEqual(await check(),{exact:true,v:3,pics:seed.pics,note:true,pin:true,side:'side payload',gallery:1});
   const edge=await p.evaluate(async()=>{
    const v=dossierRechercheKanten()[0],before=STATE.seq.log,r=await dispatch({type:'KANTE_BESTAETIGT',id:v.id});
    return {ok:r.ok,exact:bildSchreibRohGleich(bildSchreibPaar()),stand:typeof STATE.dossiers.kantenStand[v.id]==='string',log:STATE.seq.log===before+1&&STATE.log.at(-1).aktion==='Verbindung bestätigt'};
   });
   assert.deepEqual(edge,{ok:true,exact:true,stand:true,log:true});
   // The actual portable download, followed by old and new exports
   // through the maintenance file picker and confirmation.
   await nav('profil');await p.click('#reiter-wartung');
   await p.click('#btn-profil-ex');await modal.waitFor({state:'visible'});
   const downloaded=p.waitForEvent('download');await p.click('#dlg-ok');
   const dl=await downloaded,stream=await dl.createReadStream(),parts=[];
   for await(const part of stream)parts.push(part);
   const portable=Buffer.concat(parts).toString('utf8');await idle();
   assert.equal(JSON.parse(portable).v,2);
   for(const [name,text] of [['legacy.json',before.profil],['portable.json',portable]]){
    await p.locator('#file-profil').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(text)});
    await modal.waitFor({state:'visible'});await p.click('#dlg-ok');await idle();
    assert.match(await p.locator('#sys-msg').innerText(),/Profil übernommen/);
    assert.deepEqual(await check(),{exact:true,v:3,pics:seed.pics,note:true,pin:true,side:'side payload',gallery:1});
   }
   const terminal=await p.evaluate(async()=>{
    const path=INTEL.pfad('dossier','P-0003').split('/').filter(Boolean).concat('images');
    const rel=path.slice(1),listed=INTEL.stat(rel),x=await TERMINAL_FS.readFile(path);
    const dep=x.deps?.find(d=>d.art==='bildstand');
    bildUiWiderrufen();
    return {stat:listed.eintrag?.bytes===null,ok:!x.fehler&&x.text.includes('ROUNDTRIP_CAPTION'),revoked:!!dep&&INTEL.gesperrt(dep)};
   });
   assert.deepEqual(terminal,{stat:true,ok:true,revoked:true});
   // Profile import retires the writer. With Wartung now inside the
   // profile module, NAVIGATION('profil') alone would be a no-op. Use
   // actual different-module navigation before measuring the warm path.
   // Akten has no dossier portrait rendering, so this is not an image
   // cache warmup or a test-only initialization of the writer.
   await nav('akten');
   await nav('profil');await p.click('#reiter-agent');await idle();
   assert.equal(await p.evaluate(()=>STATE.ui.modul==='profil'&&VIEW.profilReiter==='agent'&&!!BILD_SCHREIBER&&bildSchreibRohGleich(bildSchreibPaar())),true,'Confirmed warm writer and matching measurement view');
   if(version===2){
    // All five measured metadata mutations, including the first, must
    // have zero image reads and writes with the confirmed warm writer.
    const v3=await sample();
    assert.ok(v3.counts.every(x=>x.reads===0&&x.writes===0),JSON.stringify(v3.counts));
    assert.ok(v3.chars<legacyPerf.chars/2);
    const summary=x=>({firstMs:+x.ms[0].toFixed(2),warmMedianMs:+x.ms.slice(1).sort((a,b)=>a-b).slice(1,3).reduce((a,b)=>a+b/2,0).toFixed(2),profileChars:x.chars,imageReads:x.counts.reduce((n,x)=>n+x.reads,0),imageWrites:x.counts.reduce((n,x)=>n+x.writes,0)});
    console.log('S2c V4 Vergleich: '+JSON.stringify({fixtureJpegChars:seed.pics.reduce((n,x)=>n+x.length,0),v2:summary(legacyPerf),v3:summary(v3)}));
   }
   // Revocation and restart: profile exact before auth, all data intact
   // after auth. The reset is through the real confirmation dialog.
   const stable=await raw();await p.reload();await p.waitForFunction(()=>!!window.K5_STARTSTATUS);
   assert.deepEqual(await raw(),stable);await unlock();
   assert.deepEqual(await check(),{exact:true,v:3,pics:seed.pics,note:true,pin:true,side:'side payload',gallery:1});
   const preReset=await raw();await p.click('#btn-reset');await modal.waitFor({state:'visible'});await p.click('#dlg-cancel');await idle();assert.deepEqual(await raw(),preReset);
   await p.click('#btn-reset');await modal.waitFor({state:'visible'});await p.check('#dlg-pflicht');await p.click('#dlg-ok');await idle();
   assert.match(await p.locator('#sys-msg').innerText(),/Zustand zurückgesetzt/);
   assert.deepEqual(await check(),{exact:true,v:3,pics:seed.pics,note:true,pin:true,side:'side payload',gallery:1});
   const resetPair=await raw();assert.equal(resetPair.profil,preReset.profil);
   await p.reload();await p.waitForFunction(()=>!!window.K5_STARTSTATUS);assert.deepEqual(await raw(),resetPair);await unlock();
   assert.deepEqual(await check(),{exact:true,v:3,pics:seed.pics,note:true,pin:true,side:'side payload',gallery:1});
   // A second browser run must also be able to change data, not just
   // display it. Leave the fixture intact for inspection.
   const written=await p.evaluate(async()=>{const r=await dispatch({type:'DOSSIER_NOTIZ',id:'P-0003',text:'AFTER_RESTART'});return {ok:r.ok,exact:bildSchreibRohGleich(bildSchreibPaar()),note:STATE.dossiers.entitaeten['P-0003'].notizen.some(n=>n.text==='AFTER_RESTART')};});
   assert.deepEqual(written,{ok:true,exact:true,note:true});assert.deepEqual(errors,[]);
   console.log('S2c migration v'+version+' -> v3: actual confirmation, backup, reload, portable roundtrip, lock, terminal, reset and restart');
   await c.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
