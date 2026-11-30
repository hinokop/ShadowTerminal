'use strict';
const P=require('../karte-geometrie-profil');
const G=require('../karte-geometrie');
let n=0;
function check(v,label){n++;if(!v)throw new Error(label);}
function equal(a,b,label){check(JSON.stringify(a)===JSON.stringify(b),label+': '+JSON.stringify(a));}
const key='fieldterminal.v1.profil',backup=key+'.v1-sicherung';
const alt={v:1,eigene:[],eigeneKanten:[],zonen:[{id:'ZO-001',ll:[52,13],r:200,notiz:'Alt'},{id:'ZO-002',ll:['52',13],r:'200'},{id:'ZO-003',ll:[51,9]}]};
const roh=JSON.stringify(alt);
const neu={id:'ZO-004',name:'Fläche',ll:[0,0],geometrie:{v:1,typ:'polygon',punkte:[[52.01,13],[52,13.01],[52,13]]}};
const v2={...alt,v:2,zonen:alt.zonen.concat(neu)};
const s2=JSON.stringify(v2);
function store(entries={},opts={}){
 const data=new Map(Object.entries(entries)),writes=[];
 return {data,writes,getItem(k){if(opts.readFail===k)throw Error('read');if(opts.unconfirmed===k&&writes.includes(k))return 'different';return data.has(k)?data.get(k):null;},
 setItem(k,v){if(opts.writeFail===k)throw Error('quota');writes.push(k);data.set(k,String(v));if(opts.staleOnWrite===k)data.set(key,'changed');}};
}
let p=P.vorbereiten(alt);
check(p.ok,'legacy accepted');equal(p.profil,alt,'legacy field-identical including malformed circles');check(p.profil!==alt&&p.profil.zonen[0]!==alt.zonen[0],'detached');
equal(P.laden(store(),key).status,'fehlt','missing');
for(const raw of ['', 'null','[]','{}','{bad',JSON.stringify({v:99}),s2]){
 const s=store({[key]:raw});
 equal(P.laden(s,key).status,'gesperrt','unknown/corrupt blocked');equal(s.data.get(key),raw,'raw retained');equal(s.writes,[],'no writes on load');
}
equal(P.laden(store({[key]:roh},{readFail:key}),key).status,'lesefehler','read failure');
equal(P.laden(store({[key]:roh}),key).profil,alt,'legacy load');
check(!P.vorbereiten({...v2,v:1}).ok,'v1 cannot carry new geometry');
check(!P.vorbereiten(v2).ok,'v2 still gated');
p=P.vorbereiten(v2,{v2:true});
check(p.ok&&p.neueGeometrien===1,'future version preflight');
equal(p.profil.zonen.slice(0,3),alt.zonen,'all old records intact');
equal(JSON.stringify(v2),s2,'input not mutated');
check(G.enthaelt(p.profil.zonen[3].geometrie,p.profil.zonen[3].ll),'derived anchor inside');
check(p.profil.zonen[3].ll[0]>52,'untrusted reference replaced');
equal(P.vorbereiten(p.profil,{v2:true}).profil,p.profil,'canonical idempotence');
for(const z of [{...neu,r:200},{...neu,id:'bad'},{...neu,id:'ZO-001'},{...neu,geometrie:null},{...neu,geometrie:{v:99,typ:'polygon'}},{...neu,geometrie:{v:1,typ:'polygon',punkte:[[0,0],[1,1],[0,1],[1,0]]}}]){
 const q={...alt,v:2,zonen:alt.zonen.concat(z)},before=JSON.stringify(q);
 check(!P.vorbereiten(q,{v2:true}).ok,'atomic reject invalid new record');
 equal(JSON.stringify(q),before,'preflight leaves entire input unchanged');
}
let s=store({[key]:roh});
equal(P.v1Sichern(s,key,roh),{ok:true,schluessel:backup},'backup created');equal(s.data.get(backup),roh,'exact original text');equal(s.data.get(key),roh,'original untouched');
equal(P.v1Sichern(s,key,roh),{ok:true,schluessel:backup},'reuse identical backup');equal(s.writes,[backup],'no redundant writes');
s=store({[key]:roh,[backup]:'older'});
equal(P.v1Sichern(s,key,roh),{ok:true,schluessel:backup+'.1'},'distinct backup kept');equal(s.data.get(backup),'older','older retained');
for(const opts of [{writeFail:backup},{unconfirmed:backup},{readFail:backup},{readFail:key},{staleOnWrite:backup}]){
 s=store({[key]:roh},opts);check(!P.v1Sichern(s,key,roh).ok,'backup fails closed');check(!s.writes.includes(key),'never modifies primary profile');
}
s=store({[key]:'changed'});check(!P.v1Sichern(s,key,roh).ok,'stale lease refused');equal(s.writes,[],'no stale writes');
equal(P.v1Sichern(store(),key,null),{ok:true,schluessel:null},'no existing raw profile');
check(!P.v1Sichern(store({[key]:s2}),key,s2).ok,'do not back up v2 as v1');
console.log('OK: K5b-1 Profilvertrag '+n+' assertions');
