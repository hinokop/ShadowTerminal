'use strict';
const assert=require('node:assert/strict');
const C=require('../profil-bild-codec'),A=require('../profil-bild-aufloesung');
const make=roh=>({ref:C.referenz(roh).ref,roh});
const a=make('data:image/jpeg;base64,YQ=='),b=make('data:image/jpeg;base64,YWI=');
const binding={art:'portrait',id:'P-0003'};
function env(){
 let erlaubt=true,revision=1,record=a,reads=0;
 const pending=[],values=new Map();
 const controller=A.erstellen({freigabe:x=>erlaubt&&x.id==='P-0003',bindungLesen:()=>({ref:record.ref,revision}),quelle:(ref,gate)=>{reads++;return new Promise(ok=>pending.push({ok,ref,gate}));}});
 const sink=(slot,modus='bild')=>({modus,setzen:x=>values.set(slot,x),leeren:()=>values.delete(slot)});
 return {controller,pending,values,sink,reads:()=>reads,deny:()=>{erlaubt=false;},allow:()=>{erlaubt=true;},change:x=>{record=x;revision++;},rev:()=>revision++};
}
(async()=>{
 let e=env(),c=e.controller;
 let p=c.anfordern('one',binding,e.sink('one'));assert.equal(e.reads(),1);e.pending.shift().ok(a);assert.ok((await p).ok);assert.equal(e.values.get('one'),a.roh);
 p=c.anfordern('bytes',binding,e.sink('bytes','bytes'));e.pending.shift().ok(a);assert.ok((await p).ok);assert.equal(e.values.get('bytes'),1);
 assert.ok(c.widerrufen());assert.equal(e.values.size,0);
 p=c.anfordern('one',binding,e.sink('one'));const old=e.pending.shift();e.change(b);
 const newer=c.anfordern('one',binding,e.sink('one'));const next=e.pending.shift();next.ok(b);assert.ok((await newer).ok);old.ok(a);assert.equal((await p).status,'widerrufen');assert.equal(e.values.get('one'),b.roh);
 p=c.anfordern('rev',binding,e.sink('rev'));const rev=e.pending.shift();e.rev();rev.ok(b);assert.equal((await p).status,'widerrufen');assert.ok(!e.values.has('rev'));
 p=c.anfordern('late',binding,e.sink('late'));const late=e.pending.shift();assert.ok(late.gate());e.deny();assert.ok(c.widerrufen());e.allow();assert.ok(!late.gate());late.ok(b);assert.equal((await p).status,'widerrufen');assert.equal(e.values.size,0);
 p=c.anfordern('bad',binding,e.sink('bad'));e.pending.shift().ok({...b,roh:a.roh});assert.equal((await p).status,'bildbestand-ungueltig');assert.equal(e.values.size,0);
 e.deny();const before=e.reads();assert.equal((await c.anfordern('denied',binding,e.sink('denied'))).status,'gesperrt');assert.equal(e.reads(),before);e.allow();
 assert.equal((await c.anfordern('invalid',{art:'galerie',id:'P-0003'},e.sink('invalid'))).status,'ungueltig');
 assert.equal(e.reads(),before);
 p=c.anfordern('remove',{art:'galerie',id:'P-0003',foto:'G-001'},e.sink('remove'));const removed=e.pending.shift();c.entfernen('remove');removed.ok(b);assert.equal((await p).status,'widerrufen');assert.equal(e.values.size,0);
 assert.equal(A.bytes(a.roh),1);assert.equal(A.bytes(b.roh),2);assert.equal(A.bytes('data:image/jpeg;base64,YWJj'),3);
 console.log('S2b-1: targeted consumer slots, revision, replacement, revocation, corruption and terminal bytes');
})().catch(e=>{console.error(e);process.exitCode=1;});
