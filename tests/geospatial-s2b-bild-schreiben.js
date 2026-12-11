'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--no-sandbox']});
 try{
  const c=await b.newContext(),p=await c.newPage();
  await p.route('https://bildschreiben.invalid/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));
  await p.goto('https://bildschreiben.invalid/');
  for(const f of ['karte-geometrie.js','karte-geometrie-profil.js','profil-bild-codec.js','profil-bild-migration.js','profil-bild-idb.js','profil-zustand-validierung.js','profil-bild-schreiben.js'])await p.addScriptTag({path:path.join(__dirname,'..',f)});
  const result=await p.evaluate(async()=>{
   const C=PROFIL_BILD_CODEC,M=PROFIL_BILD_MIGRATION,I=PROFIL_BILD_IDB,W=PROFIL_BILD_SCHREIBEN;
   const k='fieldterminal.v1',pk=k+'.profil',jk=k+'.geometrie-transaktion';
   const raw='data:image/jpeg;base64,YQ==',make=roh=>({ref:C.referenz(roh).ref,roh});
   const a=make(raw),b=make('data:image/jpeg;base64,YWI='),d=make('data:image/jpeg;base64,YWJj'),e=make('data:image/jpeg;base64,YWJjZA==');
   const plan=M.vorbereiten({zustand:'{"version":5}',profil:JSON.stringify({v:1,bilder:{P:raw}})},'a'.repeat(32));
   const db=await I.oeffnen(indexedDB);await I.staging(db,plan);db.close();
   let vor={zustand:plan.manifest.vor.zustand,profil:plan.manifest.nach};
   const m=new Map([[k,vor.zustand],[pk,vor.profil]]),events=[];
   let quota=false;
   const s={getItem:x=>m.get(x)??null,setItem(x,v){if(quota&&x===pk){quota=false;throw new DOMException('Quota','QuotaExceededError');}events.push(x);m.set(x,v);},removeItem(x){events.push(x);m.delete(x);}};
   let allowed=true;
   const w=await W.erstellen(s,indexedDB,{vor,freigabe:()=>allowed,validieren:(z,p)=>z.version===5&&p.v===3});
   if(!w.ok)throw Error(w.grund);
   const next=(p,bilder)=>({zustand:JSON.stringify({...JSON.parse(p.zustand),seq:(JSON.parse(p.zustand).seq||0)+1}),profil:JSON.stringify({...JSON.parse(p.profil),bilder})});
   const write=(nach,datensaetze=[],gate=()=>true)=>w.schreiben({vor,nach,datensaetze,freigabe:gate});
   const nach=next(vor,{P:b.ref});
   const missing=await write(nach);const noWrite=!missing.ok&&events.length===0;
   const wrong=await write(nach,[d]);const noUnbound=!wrong.ok&&events.length===0;
   const x=await write(nach,[b,b]);if(!x.ok)throw Error(x.grund);
   const committed=m.get(pk)===nach.profil&&m.get(k)===nach.zustand&&!m.has(jk);vor=nach;
   const original=IDBObjectStore.prototype.get,reads=[];
   IDBObjectStore.prototype.get=function(k){if(this.name==='bilder')reads.push(k);return original.call(this,k);};
   try{
    const meta=next(vor,{P:b.ref}),y=await write(meta);
    const noPayloadRead=y.ok&&reads.length===0;vor=meta;
    const removal=next(vor,{}),z=await write(removal);
    const removed=z.ok&&m.get(pk)===removal.profil&&reads.length===0;vor=removal;
    // Old references no longer in the live inventory must be staged
    // with an exact payload again; IDB never physically removes them.
    const reuse=next(vor,{P:a.ref}),without=await write(reuse);
    const reuseDenied=!without.ok;
    const re=await write(reuse,[a]);if(!re.ok)throw Error(re.grund);vor=reuse;
    const quotaTarget=next(vor,{P:d.ref});quota=true;
    const q=await write(quotaTarget,[d]);
    const rollback=!q.ok&&m.get(pk)===vor.profil&&m.get(k)===vor.zustand&&!m.has(jk);
    const pendingTarget=next(vor,{P:e.ref});
    let checks=0;const ev=events.length;
    const revoked=await write(pendingTarget,[e],()=>++checks<3);
    const revokedSafe=!revoked.ok&&events.length===ev&&m.get(pk)===vor.profil;
    const db=await I.oeffnen(indexedDB);
    const retained=(await I.bildLesen(db,a.ref)).roh===a.roh&&(await I.bildLesen(db,b.ref)).roh===b.roh&&(await I.bildLesen(db,d.ref)).roh===d.roh;
    // Collision/corruption must abort the whole new batch, including
    // any earlier newly inserted key.
    await new Promise((ok,no)=>{const t=db.transaction('bilder','readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);t.objectStore('bilder').put({...a,roh:b.roh});});
    const fresh=make('data:image/jpeg;base64,YWJjZGU=');
    let collision=false,atomic=false;
    try{await I.bilderStaging(db,[fresh,a]);}catch(err){collision=true;}
    try{await I.bildLesen(db,fresh.ref);}catch(err){atomic=true;}
    const bad=await W.erstellen(s,indexedDB,{vor,freigabe:()=>true,validieren:()=>true});
    db.close();w.widerrufen();
    const blocked=!(await write(next(vor,{}))).ok;
    const empty={zustand:vor.zustand,profil:JSON.stringify({...JSON.parse(vor.profil),bilder:{}})};
    const m2=new Map([[k,empty.zustand],[pk,empty.profil]]);let access=true;
    const s2={getItem:x=>m2.get(x)??null,setItem(x,v){m2.set(x,v);},removeItem(x){m2.delete(x);if(x===jk)access=false;}};
    const w2=await W.erstellen(s2,indexedDB,{vor:empty,freigabe:()=>access,validieren:(z,p)=>z.version===5&&p.v===3});
    if(!w2.ok)throw Error(w2.grund);
    const target=next(empty,{}),late=await w2.schreiben({vor:empty,nach:target,freigabe:()=>true});
    const postCommit=!late.ok&&late.sperren&&late.gespeichert&&m2.get(k)===target.zustand&&m2.get(pk)===target.profil&&!m2.has(jk);
    // Exercise the new receipt guard through the real writer, not a
    // mock validator. Use an empty image inventory independent of the
    // earlier collision fixture. No new payload stage is required.
    let old={zustand:empty.zustand,profil:JSON.stringify({...JSON.parse(empty.profil),eigene:[],daten:{}})};
    const m3=new Map([[k,old.zustand],[pk,old.profil]]),events3=[];
    const s3={getItem:x=>m3.get(x)??null,setItem(x,v){events3.push(x);m3.set(x,v);},removeItem(x){events3.push(x);m3.delete(x);}};
    const w3=await W.erstellen(s3,indexedDB,{vor:old,freigabe:()=>true,validieren:(z,p)=>z.version===5&&p.v===3});
    if(!w3.ok)throw Error(w3.grund);
    const change=(mut)=>{const p=JSON.parse(old.profil);mut(p);return {zustand:old.zustand,profil:JSON.stringify(p)};};
    const commit=async(nach)=>w3.schreiben({vor:old,nach,freigabe:()=>true});
    const receipt={identitaet:'a'.repeat(64),dossier:'P-0041',zeit:'2026-12-11T00:00:00Z',bewertungUebermittelt:false,herkunft:{register:'ALT-FIXTURE',durch:{cn:'Fixture',fp:'fp'}}};
    const append=change(p=>{p.eigene=[{id:receipt.dossier}];p.daten[receipt.dossier]={};p.dossierImporte={v:1,eintraege:[receipt]};});
    const added=await commit(append);const receiptAdded=added.ok&&m3.get(pk)===append.profil&&!m3.has(jk);if(added.ok)old=append;
    const ev3=events3.length;
    const lost=await commit(change(p=>delete p.dossierImporte));
    const receiptLossDenied=!lost.ok&&events3.length===ev3&&m3.get(pk)===old.profil&&!m3.has(jk);
    const changed=await commit(change(p=>p.dossierImporte.eintraege[0].identitaet='b'.repeat(64)));
    const receiptChangeDenied=!changed.ok&&events3.length===ev3&&m3.get(pk)===old.profil&&!m3.has(jk);
    const unredacted=await commit(change(p=>{p.eigene=[];p.daten={};}));
    const receiptUnredactedDenied=!unredacted.ok&&events3.length===ev3&&m3.get(pk)===old.profil;
    const tomb=change(p=>{p.eigene=[];p.daten={};if(!PROFIL_ZUSTAND_VALIDIERUNG.dossierImportHerkunftEntfernen(p,new Set([receipt.dossier])))throw Error('redaction fixture');});
    const del=await commit(tomb);const receiptDeletion=del.ok&&m3.get(pk)===tomb.profil&&!m3.has(jk)&&!Object.hasOwn(JSON.parse(tomb.profil).dossierImporte.eintraege[0],'herkunft');if(del.ok)old=tomb;
    const ev4=events3.length;
    const resurrect=await commit(change(p=>{p.eigene=[{id:receipt.dossier}];p.daten[receipt.dossier]={};}));
    const receiptReuseDenied=!resurrect.ok&&events3.length===ev4&&m3.get(pk)===old.profil&&!m3.has(jk);
    w3.widerrufen();
    return {receiptAdded,receiptLossDenied,receiptChangeDenied,receiptUnredactedDenied,receiptDeletion,receiptReuseDenied,postCommit,noWrite,noUnbound,committed,noPayloadRead,removed,reuseDenied,rollback,revokedSafe,retained,collision,atomic,bad:!bad.ok,blocked};
   }finally{IDBObjectStore.prototype.get=original;}
  });
  assert.deepEqual(result,{receiptAdded:true,receiptLossDenied:true,receiptChangeDenied:true,receiptUnredactedDenied:true,receiptDeletion:true,receiptReuseDenied:true,postCommit:true,noWrite:true,noUnbound:true,committed:true,noPayloadRead:true,removed:true,reuseDenied:true,rollback:true,revokedSafe:true,retained:true,collision:true,atomic:true,bad:true,blocked:true});
  console.log('S2b-3a: immutable batch, verified current inventory, exact K5 commit, no payload reads on metadata/removal, rollback, revocation and collision atomicity');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
