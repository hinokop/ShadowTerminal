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
   const old={v:PROFIL.v,bilder:PROFIL.bilder,galerie:PROFIL.galerie,gesperrt:PROFIL.gesperrt};
   const raw=[localStorage.getItem(STORAGE_KEY),localStorage.getItem(PROFIL_KEY)];
   const lock=await K5_SCHREIBZUGRIFF.exklusivWechseln(()=>true);
   if(!lock.ok)throw Error('Fixture lease unavailable');
   const id='P-0003',I=PROFIL_BILD_IDB,M=PROFIL_BILD_MIGRATION;
   const a='data:image/jpeg;base64,YQ==',b='data:image/jpeg;base64,YWI=';
   const plan=M.vorbereiten({zustand:'{"version":5}',profil:JSON.stringify({v:1,bilder:{[id]:a},galerie:{[id]:[{id:'G-001',bild:b,text:'S2B_CAPTION'}]}})},'e'.repeat(32));
   const db=await I.oeffnen(indexedDB);await I.staging(db,plan);db.close();
   const q=JSON.parse(plan.manifest.nach);
   const path=INTEL.pfad('dossier',id).split('/').filter(Boolean).concat('images'),rel=path.slice(1);
   const original=IDBObjectStore.prototype.get,reads=[];
   IDBObjectStore.prototype.get=function(k){if(this.name==='bilder')reads.push(k);return original.call(this,k);};
   try{
    PROFIL.v=3;PROFIL.bilder=q.bilder;PROFIL.galerie=q.galerie;
    const stat=INTEL.stat(rel),dir=INTEL.readdir(rel.slice(0,-1)),sync=INTEL.readFile(rel),send=INTEL.versand(rel);
    const noRead=reads.length===0&&stat.eintrag.bytes===null&&dir.eintraege.find(x=>x.name==='images').bytes===null&&!!sync.fehler&&!!send.fehler;
    const x=await TERMINAL_FS.readFile(path);
    const correct=!x.fehler&&/portrait\s+1\s+-/.test(x.text)&&/G-001\s+2\s+/.test(x.text)&&x.text.includes('S2B_CAPTION');
    const exactReads=JSON.stringify(reads)===JSON.stringify(plan.datensaetze.map(d=>d.ref.id));
    const dep=x.deps.find(d=>d.art==='bildstand');
    terminalAusgabe(x.text,{intel:x.deps});
    const shown=TERMINAL_ZUSTAND.ausgabe.some(t=>t.includes('S2B_CAPTION'));
    bildUiWiderrufen();
    const cleared=!TERMINAL_ZUSTAND.ausgabe.some(t=>t.includes('S2B_CAPTION'))&&INTEL.gesperrt(dep);
    const pending=TERMINAL_FS.readFile(path);
    bildUiWiderrufen();
    const stale=await pending;
    PROFIL.gesperrt=[...old.gesperrt,id];
    const denied=await TERMINAL_FS.readFile(path);
    PROFIL.gesperrt=old.gesperrt;
    const newRead=await TERMINAL_FS.readFile(path);
    terminalAusgabe(newRead.text,{intel:newRead.deps});
    terminalBildWiderrufen();
    const consoleCleared=!TERMINAL_ZUSTAND.ausgabe.some(t=>t.includes('S2B_CAPTION'));
    return {noRead,correct,exactReads,shown,cleared,stale:!!stale.fehler,denied:!!denied.fehler,consoleCleared,unchanged:raw[0]===localStorage.getItem(STORAGE_KEY)&&raw[1]===localStorage.getItem(PROFIL_KEY)};
   }finally{bildUiWiderrufen();Object.assign(PROFIL,old);IDBObjectStore.prototype.get=original;}
  });
  assert.deepEqual(result,{noRead:true,correct:true,exactReads:true,shown:true,cleared:true,stale:true,denied:true,consoleCleared:true,unchanged:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-2b: terminal provider single-key metadata, zero reads on listing, generation revocation and protected scrollback');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
