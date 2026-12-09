'use strict';
const assert=require('node:assert/strict');
const P=require('../karte-geometrie-profil'),C=require('../profil-bild-codec');
const k='fieldterminal.v1',pk=k+'.profil',jk=k+'.geometrie-transaktion',mk=k+'.bildmigration';
const a=C.referenz('data:image/jpeg;base64,YWJj').ref,b=C.referenz('data:image/jpeg;base64,ZGVm').ref;
const profil={v:3,seq:{zone:0},zonen:[],gesperrt:[],bilder:{P:a},galerie:{P:[{id:'G-001',bild:a}]},kartenProtokoll:{seq:0,frist:0,eintraege:[]}};
const state={version:5,seq:{log:0},log:[]},zeit='2026-12-06T00:00:00.000Z';
const vor={zustand:JSON.stringify(state),profil:JSON.stringify(profil)};
const nach={zustand:JSON.stringify({...state,test:1}),profil:JSON.stringify({...profil,bilder:{P:b}})};
const verified=refs=>refs.every(r=>[a,b].some(x=>x.id===r.id&&x.laenge===r.laenge));
const opt={v3:true,bilderGueltig:verified,zustandGueltig:x=>x.version===5};
function env(pair=vor,hook=()=>{}){
 const m=new Map([[k,pair.zustand],[pk,pair.profil]]),events=[];
 return {m,events,getItem(key){return m.get(key)??null;},setItem(key,v){hook(key,v);events.push([key,v]);m.set(key,v);},removeItem(key){hook(key,null);events.push([key,null]);m.delete(key);}};
}
assert.ok(!P.vorbereiten(profil,{v2:true}).ok);
assert.ok(P.vorbereiten(profil,{v3:true}).ok);
assert.equal(P.laden(env(),pk,{v2:true}).status,'gesperrt');
assert.deepEqual(P.bildReferenzen(profil),{referenzen:[a],bindungen:2});
assert.deepEqual(C.referenzen(vor.profil).referenzen,[a]);
const bad={...profil,bilder:{P:'data:image/jpeg;base64,YWJj'}};
assert.ok(!P.vorbereiten(bad,{v3:true}).ok);
assert.ok(!C.referenzen(JSON.stringify(bad)).ok);
assert.ok(!P.vorbereiten({...profil,bilder:{P:{...a,laenge:a.laenge+1}}},{v3:true}).ok);
for(const [x,y,o] of [[vor,nach,{}],[vor,nach,{v3:true}],[vor,nach,{v3:true,bilderGueltig:()=>false}],[vor,{...nach,profil:JSON.stringify({...profil,v:2})},opt],[{...vor,profil:JSON.stringify({...profil,v:2})},nach,opt]]){
 const s=env(x);assert.ok(!P.transaktion(s,k,x,y,o).ok);assert.deepEqual(s.events,[]);
}
let s=env();s.m.set(mk,'open');assert.ok(P.transaktion(s,k,vor,nach,opt).sperren);assert.deepEqual(s.events,[]);
s=env();assert.ok(!P.transaktionGeteilt(s,k,vor,nach).ok);assert.deepEqual(s.events,[]);
s=env();assert.ok(P.transaktion(s,k,vor,nach,opt).ok);assert.equal(s.getItem(pk),nach.profil);assert.equal(s.getItem(jk),null);
const journal=s.events.find(([key,v])=>key===jk&&typeof v==='string')[1];
assert.equal(JSON.parse(journal).v,3);assert.equal(JSON.parse(journal).sicherung,null);assert.ok(!journal.includes('data:image/jpeg;base64,'));assert.ok(journal.length<5000);
for(const zustand of [vor.zustand,nach.zustand])for(const profil of [vor.profil,nach.profil]){
 s=env({zustand,profil});s.m.set(jk,journal);
 const x=P.journalVorbereiten(s,k,opt);assert.ok(x.ok);assert.deepEqual(x.referenzen,[a,b]);assert.deepEqual(s.events,[]);
 assert.ok(P.wiederanlauf(s,k).sperren);assert.ok(P.wiederanlauf(s,k,{v3:true,bilderGueltig:()=>false}).sperren);assert.deepEqual(s.events,[]);
 assert.ok(P.wiederanlauf(s,k,opt).ok);assert.equal(s.getItem(k),vor.zustand);assert.equal(s.getItem(pk),vor.profil);assert.equal(s.getItem(jk),null);
}
s=env();s.m.set(jk,journal);s.m.set(mk,'open');assert.ok(P.wiederanlauf(s,k,opt).sperren);assert.deepEqual(s.events,[]);
s=env();const wrong=JSON.parse(journal);wrong.v=2;s.m.set(jk,JSON.stringify(wrong));assert.ok(P.wiederanlauf(s,k,opt).sperren);assert.deepEqual(s.events,[]);
for(const key of [jk,k,pk]){
 let once=true;s=env(vor,(x,v)=>{if(once&&x===key&&v!==null){once=false;throw Object.assign(new Error('quota'),{name:'QuotaExceededError'});}});
 assert.ok(!P.transaktion(s,k,vor,nach,opt).ok);assert.equal(s.getItem(k),vor.zustand);assert.equal(s.getItem(pk),vor.profil);assert.equal(s.getItem(jk),null);
}
const action={art:'anlegen',form:{geometrie:{v:1,typ:'rechteck',ecken:[[52,13],[52.01,13.01]]}}};
s=env();const z=P.zoneTransaktion(s,k,vor,action,{...opt,zeit});
assert.ok(z.ok);assert.equal(z.profil.v,3);assert.deepEqual(z.profil.bilder,profil.bilder);assert.equal(z.profil.zonen[0].geometrie.typ,'rechteck');
const imported=P.zonenImportPlan(profil,{v:2,seq:{zone:1},zonen:z.profil.zonen},{v3:true});
assert.ok(imported.ok);assert.equal(imported.profil.v,3);assert.deepEqual(imported.profil.bilder,profil.bilder);
assert.ok(!P.zonenImportPlan(profil,{v:2,seq:{zone:1},zonen:z.profil.zonen}).ok);
assert.ok(!P.zonenImportPlan(profil,z.profil,{v3:true}).ok);
console.log('S2a-3: explicit v3 transaction and recovery, legacy isolation, union verification, quota and zone parity');
