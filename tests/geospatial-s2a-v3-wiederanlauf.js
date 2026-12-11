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
  const k='fieldterminal.v1',pk=k+'.profil',jk=k+'.geometrie-transaktion',mk=k+'.bildmigration';
  const base=await p.evaluate(({k,pk,jk})=>{
   dispatch({type:'OZONE_ANGELEGT',ll:[52,13],name:'S2a Journal'});
   const state=localStorage.getItem(k),q=JSON.parse(localStorage.getItem(pk));
   q.bilder={'P-0003':'data:image/jpeg;base64,YWJj','P-0004':'data:image/jpeg;base64,ZGVm'};
   return (async()=>{
    const B=PROFIL_BILD_START,I=PROFIL_BILD_IDB,P=KARTE_GEOMETRIE_PROFIL;
    const plan=B.vorbereiten({zustand:state,profil:JSON.stringify(q)},'f'.repeat(32),SCENARIO);
    if(!plan.ok)throw new Error(plan.grund);
    const db=await I.oeffnen(indexedDB);await I.staging(db,plan);db.close();
    const pr=JSON.parse(plan.manifest.nach),removed=pr.bilder['P-0003'];
    const vor={zustand:state,profil:plan.manifest.nach};
    delete pr.bilder['P-0003'];
    const nach={zustand:JSON.stringify({...JSON.parse(state),s2aTest:1}),profil:JSON.stringify(pr)};
    const map=new Map([[k,vor.zustand],[pk,vor.profil]]);let journal=null;
    const storage={getItem:x=>map.get(x)??null,setItem(x,v){if(x===jk)journal=v;map.set(x,v);},removeItem:x=>map.delete(x)};
    const result=P.transaktion(storage,k,vor,nach,{v3:true,bilderGueltig:refs=>refs.every(r=>plan.datensaetze.some(d=>d.ref.id===r.id&&d.ref.laenge===r.laenge))});
    if(!result.ok)throw new Error(result.grund);
    return {vor,nach,journal,removed:plan.datensaetze.find(d=>d.ref.id===removed.id)};
   })();
  },{k,pk,jk});
  assert.equal(JSON.parse(base.journal).v,3);
  const inject=async(pair,marker=null,journal=base.journal)=>p.evaluate(({k,pk,jk,mk,pair,marker,journal})=>{
   localStorage.setItem(k,pair.zustand);localStorage.setItem(pk,pair.profil);localStorage.setItem(jk,journal);
   if(marker===null)localStorage.removeItem(mk);else localStorage.setItem(mk,marker);
  },{k,pk,jk,mk,pair,marker,journal});
  const read=()=>p.evaluate(({k,pk,jk,mk})=>({zustand:localStorage.getItem(k),profil:localStorage.getItem(pk),journal:localStorage.getItem(jk),marker:localStorage.getItem(mk),loaded:typeof APP_BEREIT,reason:window.K5_STARTSTATUS||document.getElementById('gate-msg').textContent}),{k,pk,jk,mk});
  async function restart(expected,pair,journal=null,marker=null){
   const good=['Referenzbestand geprüft','Vorheriger Primärstand wiederhergestellt','modulübergreifende Bezüge sind nicht auflösbar'].includes(expected);
   await p.goto(APP_STANDARD);await p.waitForFunction(good=>good?!!window.K5_STARTSTATUS:K5_SCHREIBZUGRIFF.modus==='gesperrt',good);
   const x=await read();assert.deepEqual({zustand:x.zustand,profil:x.profil,journal:x.journal,marker:x.marker,loaded:x.loaded},{...pair,journal,marker,loaded:good?'boolean':'undefined'});
   assert.ok(x.reason.includes(expected),x.reason);
  }
  for(const zustand of [base.vor.zustand,base.nach.zustand])for(const profil of [base.vor.profil,base.nach.profil]){
   await inject({zustand,profil});await restart('Referenzbestand geprüft',base.vor);
  }
  // Old-only payload missing: current primary would pass by itself.
  await p.evaluate(async record=>{
   const db=await PROFIL_BILD_IDB.oeffnen(indexedDB);
   await new Promise((ok,no)=>{const t=db.transaction('bilder','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('bilder').delete(record.ref.id);});db.close();
  },base.removed);
  await inject(base.nach);await restart('v3-Transaktionsjournal nicht bestätigt',base.nach,base.journal);
  await p.evaluate(async record=>{
   const db=await PROFIL_BILD_IDB.oeffnen(indexedDB);
   await new Promise((ok,no)=>{const t=db.transaction('bilder','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('bilder').add(record);});db.close();
  },base.removed);
  await inject(base.nach,'foreign');await restart('Wiederanlauf nicht bestätigt',base.nach,base.journal,'foreign');
  await inject(base.nach);
  // Revocation and exact snapshot check across asynchronous DB open:
  // injected gate changes only test state; the adapter must not undo it.
  const stale=await p.evaluate(async({k,pk,jk})=>{
   let n=0;
   const r=await PROFIL_BILD_START.v3Wiederanlauf(localStorage,indexedDB,{scenario:SCENARIO,freigabe:()=>++n<3});
   return {ok:r.ok,journal:localStorage.getItem(jk),state:localStorage.getItem(k),profile:localStorage.getItem(pk)};
  },{k,pk,jk});
  assert.deepEqual(stale,{ok:false,journal:base.journal,state:base.nach.zustand,profile:base.nach.profil});
  await restart('Referenzbestand geprüft',base.vor);
  // S2c-3e1: an interrupted auth receipt transaction is undoable only
  // while the same durable queue still covers both journal watermarks.
  const auth=await p.evaluate(({k,pk,jk,base})=>{
   const P=KARTE_GEOMETRIE_PROFIL,V=PROFIL_ZUSTAND_VALIDIERUNG,strom='a'.repeat(32);
   const before=JSON.parse(base.vor.zustand),after=JSON.parse(base.nach.zustand);
   before.authNachweis={strom,nr:1};after.authNachweis={strom,nr:2};
   const vor={zustand:JSON.stringify(before),profil:base.vor.profil};
   const nach={zustand:JSON.stringify(after),profil:base.nach.profil};
   const e={nr:2,uid:'b'.repeat(32),modul:'System',aktion:'Sitzung gesperrt',detail:'Fixture',t:'2026-12-08T00:00:00Z'};
   const box={v:1,strom,seq:2,eintraege:[e]},roh=JSON.stringify(box);
   const cut=JSON.stringify({...box,eintraege:[]});
   const map=new Map([[k,vor.zustand],[pk,vor.profil]]);let journal=null;
   const s={getItem:x=>map.get(x)??null,setItem(x,y){if(x===jk)journal=y;map.set(x,y);},removeItem:x=>map.delete(x)};
   if(!P.transaktion(s,k,vor,nach,{v3:true,bilderGueltig:()=>true}).ok)throw Error('Auth journal fixture');
   const pure=!!V.authJournalGueltig(roh,before,after)&&!V.authJournalGueltig(cut,before,after)&&
      !V.authJournalGueltig(roh,after,before)&&!V.authJournalGueltig(null,before,after)&&
      !V.authJournalGueltig(JSON.stringify({...box,strom:'c'.repeat(32)}),before,after);
   return {vor,nach,journal,roh,cut,pure};
  },{k,pk,jk,base});
  assert.equal(auth.pure,true);
  const outboxKey=k+'.auth-ausstehend';
  const queue=raw=>p.evaluate(({outboxKey,raw})=>raw===null?localStorage.removeItem(outboxKey):localStorage.setItem(outboxKey,raw),{outboxKey,raw});
  const readQueue=()=>p.evaluate(key=>localStorage.getItem(key),outboxKey);
  await queue(auth.cut);await inject(auth.nach,null,auth.journal);
  await restart('v3-Transaktionsjournal nicht bestätigt',auth.nach,auth.journal);
  assert.equal(await readQueue(),auth.cut);
  await queue(auth.roh);await restart('Referenzbestand geprüft',auth.vor);
  assert.equal(await readQueue(),auth.roh);
  // A concurrent side-store change across the async read must not undo
  // a primary pair, even when both receipts would otherwise be valid.
  await inject(auth.nach,null,auth.journal);
  const revoked=await p.evaluate(async({k,pk,jk,outboxKey,cut})=>{
   const open=IDBFactory.prototype.open;let changed=false;
   IDBFactory.prototype.open=function(...args){
    if(!changed){changed=true;localStorage.setItem(outboxKey,cut);}
    return open.apply(this,args);
   };
   try{
    const x=await PROFIL_BILD_START.v3Wiederanlauf(localStorage,indexedDB,{scenario:SCENARIO,freigabe:()=>true});
    return {ok:x.ok,changed,zustand:localStorage.getItem(k),profil:localStorage.getItem(pk),journal:localStorage.getItem(jk)};
   }finally{IDBFactory.prototype.open=open;}
  },{k,pk,jk,outboxKey,cut:auth.cut});
  assert.deepEqual(revoked,{ok:false,changed:true,...auth.nach,journal:auth.journal});
  await queue(auth.roh);await restart('Referenzbestand geprüft',auth.vor);
  // Even without a journal, a receipt without its queue is not an
  // admissible start state. No recovery writes or implicit default.
  await queue(null);await restart('Lokaler Zugangs-Zwischenspeicher widersprüchlich',auth.vor);
  assert.equal(await readQueue(),null);
  await queue(auth.roh);await restart('Referenzbestand geprüft',auth.vor);
  assert.equal(await readQueue(),auth.roh);
  // S2c-3e2: genuine separate file DB; both sides of the undo journal
  // are required, not just the current primary's references.
  const files=await p.evaluate(async({k,pk,jk,auth})=>{
   const P=KARTE_GEOMETRIE_PROFIL,V=PROFIL_ZUSTAND_VALIDIERUNG;
   const make=async(key,text,legacy=false)=>{
    const blob=new Blob([text],{type:'text/plain'});
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');
    return {f:{anhang:key,dateiname:'fixture.txt',groesse:blob.size,typ:blob.type,hash:legacy?null:hash},text};
   };
   const research=await make('ANH-V3-'+'d'.repeat(32),'Research');
   const identity=await make('ANH-ID-'+'e'.repeat(32),'Identity');
   const legacy=await make('ANH-legacy-fixture','Legacy',true);
   const p=JSON.parse(auth.vor.profil);
   // Complete relationship fixture; previously only the file bindings were needed.
   p.recherche={faelle:[{id:'F-901'}],quellen:[{id:'Q-901',fall:'F-901',aktuelleFassung:'V-901'},{id:'Q-902',fall:'F-901',aktuelleFassung:'V-902'}],
     fassungen:[{id:'V-901',quelle:'Q-901',...research.f},{id:'V-902',quelle:'Q-902',...legacy.f}],
     beobachtungen:[{id:'B-901',fassung:'V-901'}],aussagen:[{id:'A-901',fall:'F-901',stuetzend:[{beob:'B-901'}],widersprechend:[]}],
     seq:{fall:901,quelle:902,fassung:902,beobachtung:901,aussage:901}};
   p.identitaetAnlagen={'identitaet:haupt:H-01':identity.f,'identitaet:haupt:H-02':false};
   const vor={zustand:auth.vor.zustand,profil:JSON.stringify(p)};
   const q=JSON.parse(vor.profil);
   q.recherche.fassungen[0]={...q.recherche.fassungen[0],anhang:false,dateiAusstehend:{v:1,grund:'nicht-mitgeliefert',quellschluessel:research.f.anhang}};
   q.identitaetAnlagen['identitaet:haupt:H-01']=false;
   const nach={zustand:auth.nach.zustand,profil:JSON.stringify(q)};
   const map=new Map([[k,vor.zustand],[pk,vor.profil]]);let journal=null;
   const s={getItem:x=>map.get(x)??null,setItem(x,y){if(x===jk)journal=y;map.set(x,y);},removeItem:x=>map.delete(x)};
   if(!P.transaktion(s,k,vor,nach,{v3:true,bilderGueltig:()=>true}).ok)throw Error('File journal fixture');
   const plan=V.dateireferenzen([p,q]),bad=JSON.parse(vor.profil);
   bad.recherche.fassungen[0].hash=null;
   const conflict=JSON.parse(vor.profil);conflict.recherche.fassungen[0].hash='0'.repeat(64);
   const pure=plan?.referenzen.length===3&&plan.ohneHash===2&&plan.fehlend===1&&plan.anlagen===1&&
     !V.dateireferenzen([bad])&&!V.dateireferenzen([p,conflict])&&
     !V.dateireferenzen([{...p,identitaetAnlagen:{'unknown':false}}]);
   return {vor,nach,journal,research,identity,legacy,pure};
  },{k,pk,jk,auth});
  assert.equal(files.pure,true);
  await inject(files.nach,null,files.journal);
  // Missing required database must not be created by preflight.
  await restart('v3-Transaktionsjournal nicht bestätigt',files.nach,files.journal);
  assert.equal(await p.evaluate(async()=>!(await indexedDB.databases()).some(x=>x.name==='fieldterminal.recherche')),true);
  const writeFiles=async(entries,create=false)=>p.evaluate(async({entries,create})=>{
   const db=await new Promise((ok,no)=>{
    const q=indexedDB.open('fieldterminal.recherche',1);
    q.onupgradeneeded=()=>{if(!create)q.transaction.abort();else q.result.createObjectStore('dateien');};
    q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);
   });
   try{await new Promise((ok,no)=>{
    const t=db.transaction('dateien','readwrite'),s=t.objectStore('dateien');t.oncomplete=ok;t.onabort=t.onerror=()=>no(t.error);
    for(const x of entries){if(x.remove)s.delete(x.f.anhang);else s.put(new Blob([x.text],{type:x.f.typ}),x.f.anhang);}
   });}finally{db.close();}
  },{entries,create});
  await writeFiles([files.research,files.legacy],true);
  await restart('v3-Transaktionsjournal nicht bestätigt',files.nach,files.journal);
  await writeFiles([files.identity]);
  await writeFiles([{...files.research,text:'XXXXXXXX'}]); // same length, wrong hash
  await restart('Aktive Dateireferenzen nicht bestätigt',files.nach,files.journal);
  assert.ok(!(await read()).reason.includes(files.research.f.anhang));
  await writeFiles([files.research]);
  await restart('Vorheriger Primärstand wiederhergestellt',files.vor);
  assert.match((await read()).reason,/Referenzbestand geprüft/);
  const stats=await p.evaluate(async()=>{
   const r=await PROFIL_BILD_START.v3Laden(localStorage,indexedDB,{scenario:SCENARIO,freigabe:()=>true});
   return {ok:r.ok,dateien:r.dateien};
  });
  assert.deepEqual(stats,{ok:true,dateien:{dateien:3,ohneHash:1,fehlend:0,anlagen:1}});
  await writeFiles([{...files.identity,remove:true}]);
  await restart('Referenzbestand nicht bestätigt',files.vor);
  await writeFiles([files.identity]);
  // Explicit missing metadata and tombstones do not read retired keys.
  await writeFiles([{...files.research,remove:true},{...files.identity,remove:true}]);
  await p.evaluate(({k,pk,pair})=>{localStorage.setItem(k,pair.zustand);localStorage.setItem(pk,pair.profil);},{k,pk,pair:files.nach});
  await restart('Referenzbestand geprüft',files.nach);
  assert.match((await read()).reason,/vom vollständigen Inhaltsnachweis ausgenommen/);
  assert.ok(!(await read()).reason.includes(files.research.f.anhang));
  const metadata=await p.evaluate(async()=>{
   const r=await PROFIL_BILD_START.v3Laden(localStorage,indexedDB,{scenario:SCENARIO,freigabe:()=>true});return r.dateien;
  });
  assert.deepEqual(metadata,{dateien:1,ohneHash:1,fehlend:1,anlagen:0});
  assert.equal(await readQueue(),auth.roh);
  // S2c-3e3b: reference admission precedes physical reads and undo.
  const graph=await p.evaluate(({k,pk,jk,files})=>{
   const V=PROFIL_ZUSTAND_VALIDIERUNG,P=KARTE_GEOMETRIE_PROFIL;
   const good=JSON.parse(files.nach.profil),bad=JSON.parse(files.nach.profil);
   bad.recherche.quellen[0].aktuelleFassung='V-902'; // points into another source
   const broken=JSON.parse(files.nach.profil);broken.recherche.aussagen[0].stuetzend=[{beob:'B-999'}];
   const duplicate=JSON.parse(files.nach.profil);duplicate.recherche.fassungen.push({...duplicate.recherche.fassungen[0]});
   const malformed=JSON.parse(files.nach.profil);malformed.recherche.aussagen=null;
   const pin=JSON.parse(files.nach.profil);pin.pins=[{id:'PIN-001',ll:[52,13]},{id:'PIN-001',ll:[51,12]}];
   const stale=JSON.parse(files.nach.profil);stale.recherche.seq.fassung=-1;
   const legacy=JSON.parse(files.nach.profil);delete legacy.recherche;
   const pure=V.v3BezuegeGueltig(good)&&V.v3BezuegeGueltig(legacy)&&
    [bad,broken,duplicate,malformed,pin,stale].every(x=>!V.v3BezuegeGueltig(x));
   // Build an undo journal whose old side has a broken relation while
   // the current/target side is structurally good. No real store writes.
   const vor={zustand:files.nach.zustand,profil:JSON.stringify(bad)},nach=files.nach;
   const map=new Map([[k,vor.zustand],[pk,vor.profil]]);let journal=null;
   const s={getItem:x=>map.get(x)??null,setItem(x,y){if(x===jk)journal=y;map.set(x,y);},removeItem:x=>map.delete(x)};
   if(!P.transaktion(s,k,vor,nach,{v3:true,bilderGueltig:()=>true}).ok||!journal)throw Error('Graph journal fixture');
   return {vor,nach,journal,pure};
  },{k,pk,jk,files});
  assert.equal(graph.pure,true);
  await inject(graph.nach,null,graph.journal);
  await restart('Recherche- oder Kartenbezüge nicht bestätigt',graph.nach,graph.journal);
  const graphEarly=await p.evaluate(async()=>{
   const open=IDBFactory.prototype.open;let reads=0;
   IDBFactory.prototype.open=function(...args){reads++;return open.apply(this,args);};
   try{
    const r=await PROFIL_BILD_START.v3Wiederanlauf(localStorage,indexedDB,{scenario:SCENARIO,freigabe:()=>true});
    return {ok:r.ok,code:r.code,reads};
   }finally{IDBFactory.prototype.open=open;}
  });
  assert.deepEqual(graphEarly,{ok:false,code:'REFERENCE_INVALID',reads:0});
  await p.evaluate(({k,pk,jk,pair})=>{localStorage.removeItem(jk);localStorage.setItem(k,pair.zustand);localStorage.setItem(pk,pair.profil);},{k,pk,jk,pair:graph.vor});
  await restart('Recherche- oder Kartenbezüge nicht bestätigt',graph.vor);
  await p.evaluate(({k,pk,pair})=>{localStorage.setItem(k,pair.zustand);localStorage.setItem(pk,pair.profil);},{k,pk,pair:graph.nach});
  await restart('Referenzbestand geprüft',graph.nach);
  assert.equal(await readQueue(),auth.roh);
  const oldCross=await p.evaluate(({k,pk,pair})=>{
   const V=PROFIL_ZUSTAND_VALIDIERUNG,st=JSON.parse(pair.zustand),pr=JSON.parse(pair.profil);
   pr.recherche.faelle[0].pins=['PIN-999999'];
   pr.arbeitsstand={dossier:'P-8888',fall:'F-999999',karte:{auswahl:'PIN-888888'}};
   const vor=V.querbezuege(st,pr,SCENARIO);
   const stable=V.querbezuegeNichtErweitert(vor,st,pr,SCENARIO);
   const changed=JSON.parse(JSON.stringify(pr));changed.recherche.faelle[0].pins.push('PIN-999998');
   const pure=vor.length===1&&stable&&!V.querbezuegeNichtErweitert(vor,st,changed,SCENARIO);
   const profil=JSON.stringify(pr);localStorage.setItem(pk,profil);
   return {pair:{zustand:pair.zustand,profil},pure};
  },{k,pk,pair:graph.nach});
  assert.equal(oldCross.pure,true);
  await restart('modulübergreifende Bezüge sind nicht auflösbar',oldCross.pair);
  const crossStats=await p.evaluate(async()=>{
   const r=await PROFIL_BILD_START.v3Laden(localStorage,indexedDB,{scenario:SCENARIO,freigabe:()=>true});return {ok:r.ok,querbezuege:r.querbezuege};
  });
  assert.deepEqual(crossStats,{ok:true,querbezuege:1});
  assert.ok(!(await read()).reason.includes('PIN-999999'));
  // UX1 closeout: real v3 recovery and preloader with receipt-bearing
  // raw pairs, separate fixture storage, real existing image DB.
  const receipts=await p.evaluate(async({k,pk,jk,base})=>{
   const P=KARTE_GEOMETRIE_PROFIL,V=PROFIL_ZUSTAND_VALIDIERUNG,B=PROFIL_BILD_START;
   const st=JSON.parse(base.vor.zustand),pr=JSON.parse(base.vor.profil),known=new Set(SCENARIO.entitaeten.concat(SCENARIO.standard.dossiers,st.dossiers.eigene).map(x=>x.id));
   let id='P-8999';for(let n=8999;known.has(id)&&n>1;)id='P-'+String(--n).padStart(4,'0');
   const receipt={identitaet:'c'.repeat(64),dossier:id,zeit:'2026-12-11T00:00:00Z',bewertungUebermittelt:false,herkunft:{register:'ALT',durch:{cn:'Fixture',fp:'fp'}}};
   const row={id,typ:'Person',name:'Receipt fixture',land:'DE',eigen:true},d={notizen:[],sichtungen:[]};
   const vor=base.vor;
   st.dossiers.eigene.push(row);st.dossiers.entitaeten[id]=d;
   pr.eigene.push(row);pr.daten=pr.daten||{};pr.daten[id]=d;pr.dossierImporte={v:1,eintraege:[receipt]};
   const active={zustand:JSON.stringify(st),profil:JSON.stringify(pr)};
   const gone=JSON.parse(active.profil),gs=JSON.parse(active.zustand);
   gone.eigene=gone.eigene.filter(e=>e.id!==id);delete gone.daten[id];
   gs.dossiers.eigene=gs.dossiers.eigene.filter(e=>e.id!==id);delete gs.dossiers.entitaeten[id];
   if(!V.dossierImportHerkunftEntfernen(gone,new Set([id])))throw Error('fixture redaction');
   const deleted={zustand:JSON.stringify(gs),profil:JSON.stringify(gone)};
   function fixture(a,b){
    const map=new Map([[k,a.zustand],[pk,a.profil]]);let journal=null,writes=0;
    const s={getItem:x=>map.get(x)??null,setItem(x,y){writes++;if(x===jk)journal=y;map.set(x,y);},removeItem(x){writes++;map.delete(x);}};
    if(!P.transaktion(s,k,a,b,{v3:true,bilderGueltig:()=>true}).ok||!journal)throw Error('Receipt journal fixture');
    const exact=(pair,j)=>map.get(k)===pair.zustand&&map.get(pk)===pair.profil&&(map.get(jk)??null)===j;
    return {s,map,journal,exact,writes:()=>writes};
   }
   const opt={scenario:SCENARIO,freigabe:()=>true};
   const append=fixture(vor,active);
   const started=await B.v3Laden(append.s,indexedDB,opt);
   const activeStart=started.ok&&started.profil.dossierImporte.eintraege[0].herkunft.register==='ALT'&&append.exact(active,null);
   append.map.set(jk,append.journal);
   const a=await B.v3Wiederanlauf(append.s,indexedDB,opt);
   const appendUndo=a.ok&&append.exact(vor,null);
   const removal=fixture(active,deleted);
   const tomb=await B.v3Laden(removal.s,indexedDB,opt);
   const tombStart=tomb.ok&&!Object.hasOwn(tomb.profil.dossierImporte.eintraege[0],'herkunft')&&removal.exact(deleted,null);
   removal.map.set(jk,removal.journal);
   const del=await B.v3Wiederanlauf(removal.s,indexedDB,opt);
   const deletionUndo=del.ok&&removal.exact(active,null);
   const bad=JSON.parse(active.profil);bad.dossierImporte.eintraege[0].identitaet='d'.repeat(64);
   const forged={...active,profil:JSON.stringify(bad)},wrong=fixture(active,forged);wrong.map.set(jk,wrong.journal);
   const count=wrong.writes(),open=IDBFactory.prototype.open;let opens=0;
   IDBFactory.prototype.open=function(...args){opens++;return open.apply(this,args);};
   let refusal,invalidStart;
   try{
    const x=await B.v3Wiederanlauf(wrong.s,indexedDB,opt);
    refusal=!x.ok&&x.code==='REFERENCE_INVALID'&&opens===0&&wrong.writes()===count&&wrong.exact(forged,wrong.journal);
    const q=JSON.parse(active.profil);q.dossierImporte.eintraege[0].dossier=SCENARIO.entitaeten[0].id;
    wrong.map.delete(jk);wrong.map.set(pk,JSON.stringify(q));
    const y=await B.v3Laden(wrong.s,indexedDB,opt);
    invalidStart=!y.ok&&y.code==='REFERENCE_INVALID'&&opens===0&&wrong.writes()===count;
   }finally{IDBFactory.prototype.open=open;}
   return {activeStart,appendUndo,tombStart,deletionUndo,refusal,invalidStart};
  },{k,pk,jk,base});
  assert.deepEqual(receipts,{activeStart:true,appendUndo:true,tombStart:true,deletionUndo:true,refusal:true,invalidStart:true});
  assert.deepEqual(errors,[]);
  console.log('S2a-4: real v3 journal recovery, four interruption states, old-only payload, conflicting marker and revoked gate');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
