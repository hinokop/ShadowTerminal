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
   const dateiKey='s2b-fall-fixture';await RIDB.put(dateiKey,new Blob(['Beleg'],{type:'text/plain'}));
   dispatch({type:'RECHERCHE_BELEG',dossier:'P-0003',neuerFall:{titel:'Fall mit Beleg'},art:'Datei',fassung:{dateiname:'beleg.txt',groesse:5,typ:'text/plain',hash:null,anhang:dateiKey}});
   const fixtureFall=PROFIL.recherche.faelle.at(-1),fixtureBeob=PROFIL.recherche.beobachtungen.at(-1);
   if(!fixtureFall||!fixtureBeob)throw Error('Belegfixture fehlt');
   fixtureFall.naechsterSchritt={text:'Alter Schritt',am:'2026-01-01T00:00:00Z'};
   PROFIL.zonen[0].unterlagen=[fixtureBeob.id];if(!profilSpeichern())throw Error('Fixture nicht gespeichert');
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
   const probe=terminalXmppPlanV3({}, {modulDaten:{op:'init',kontakt:'a'.repeat(14)}});
   if(probe?.aktion!=='XMPP-Stand gespeichert'||probe.detail!=='init')throw Error('B1 XMPP log wording');
   const orig=snapshot(),tstate=TERMINAL_ZUSTAND,link={bis:Date.now()+60000};
   const prevLink=tstate.satLink,prevChat=tstate.kanal;
   const chat={ui:'xmpp',phase:'eingabe',link,fenster:[{titel:'Console',log:[],neu:false}],aktiv:0,domain:TERMINAL_XMPP_DOMAIN,account:'ghost@'+TERMINAL_XMPP_DOMAIN};
   tstate.satLink=link;tstate.kanal=chat;
   const gate=()=>terminalXmppChatAktuellV3(chat);
   const op=async d=>{const r=await terminalXmppAktionV3(d,gate);if(!r?.ok)throw Error(r?.grund||d.op);if(!exact())throw Error('Rohpaar '+d.op);return r;};
   try{
    await op({op:'init'});
    const jid=terminalXmppProfil().kontakt+'@'+TERMINAL_XMPP_DOMAIN,contact=terminalXmppProfil().kontakt;
    const again=await op({op:'init'}),stable=again.status==='unveraendert'&&terminalXmppProfil().kontakt===contact;
    const invalid=!(await dispatch({type:'V3_XMPP',modulDaten:{op:'init'}})).ok&&!(await terminalXmppAktionV3({op:'omemo',jid:'__proto__',an:true},gate)).ok;
    const win={titel:jid,kontakt:jid,log:[],neu:false,omemo:false};chat.fenster.push(win);chat.aktiv=1;
    await terminalPppChatMeldung('/omemo start',chat);clearTimeout(win.omemoAufbau);win.omemoAufbau=null;
    const start=exact()&&win.omemo&&PROFIL.xmpp.omemo[jid]===true;
    await op({op:'session',jid});
    const session=TERMINAL_OMEMO_SITZUNGEN.has(jid);
    const beforeQuota=snapshot(),rawSet=Storage.prototype.setItem;let fail=true;
    Storage.prototype.setItem=function(k,v){if(fail&&k===PROFIL_KEY){fail=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
    let sent;try{sent=await terminalPppNachricht(chat,win,'Auftrag erledigt.');}finally{Storage.prototype.setItem=rawSet;}
    const rollback=sent===false&&exact()&&JSON.stringify(snapshot())===JSON.stringify(beforeQuota)&&!win.log.some(l=>String(l).includes('me: Auftrag'));
    const ok=await terminalPppNachricht(chat,win,'Auftrag erledigt.');
    clearTimeout(chat.zustellung);chat.zustellung=null;
    const queued=ok&&exact()&&PROFIL.xmpp.ausstehend.length===1&&win.log.some(l=>String(l).includes('me: Auftrag'));
    const cutoff=Date.now()-1;await op({op:'queue',jid,zeit:cutoff,omemo:true});
    const pending=snapshot();chat.phase='offline';
    const blocked=!(await terminalXmppFaelligeV3(chat,Date.now())).ok&&JSON.stringify(snapshot())===JSON.stringify(pending);
    chat.phase='eingabe';
    const saved=snapshot();fail=true;Storage.prototype.setItem=function(k,v){if(fail&&k===PROFIL_KEY){fail=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
    let delivery;try{delivery=await terminalXmppFaelligeV3(chat,cutoff);}finally{Storage.prototype.setItem=rawSet;}
    const deliveryRollback=!delivery.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(saved)&&!win.log.some(l=>String(l).includes('Verstanden.'));
    const delivered=await terminalXmppFaelligeV3(chat,cutoff),repeat=await terminalXmppFaelligeV3(chat,cutoff);
    const once=delivered.ok&&repeat.status==='unveraendert'&&exact()&&PROFIL.xmpp.ausstehend.length===1&&win.log.filter(l=>String(l).includes('Verstanden.')).length===1;
    await terminalPppChatMeldung('/omemo end',chat);
    const end=exact()&&!win.omemo&&PROFIL.xmpp.omemo[jid]===false&&TERMINAL_OMEMO_SITZUNGEN.has(jid);
    return {stable,invalid,start,session,rollback,queued,blocked,deliveryRollback,once,end,bindings:JSON.stringify(PROFIL.bilder)===JSON.stringify(JSON.parse(orig.profil).bilder)};
   }finally{clearTimeout(chat.zustellung);chat.fenster.forEach(f=>clearTimeout(f.omemoAufbau));tstate.kanal=prevChat;tstate.satLink=prevLink;}
  });
  assert.deepEqual(result,{stable:true,invalid:true,start:true,session:true,rollback:true,queued:true,blocked:true,deliveryRollback:true,once:true,end:true,bindings:true});
  assert.deepEqual(errors,[]);
  console.log('S2b-4c4: XMPP contact, OMEMO state, queue admission, offline delivery, quota rollback and single dequeue');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
