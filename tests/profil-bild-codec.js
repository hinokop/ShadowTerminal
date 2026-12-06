'use strict';
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const C=require('../profil-bild-codec');
let n=0;
function check(v,label){n++;assert.ok(v,label);}
function eq(a,b,label){n++;assert.deepStrictEqual(a,b,label);}
const prefix='data:image/jpeg;base64,', a=prefix+'YWJj', b=prefix+'ZGVm';
const hash=s=>crypto.createHash('sha256').update(s,'utf16le').digest('hex');
for(const s of [a,b,prefix,prefix+'A'.repeat(449999-prefix.length)]){
 const x=C.referenz(s);check(x.ok,'legacy payload');eq(x.ref.hash,hash(s),'UTF16LE SHA256');check(C.datensatzOk({ref:x.ref,roh:s}),'record verification');
}
for(const s of [null,12,'',{},'data:image/png;base64,AAA',prefix+'A'.repeat(450000-prefix.length)])check(!C.referenz(s).ok,'bad payload rejected');
for(const v of [1,2]){
 const p={v,seq:{zone:7},bilder:{'P-001':a,'legende-L1':b},galerie:{'P-001':[{id:'G-001',t:'2026-01-01',text:'ä',bild:a,importVon:'G-009'},{id:'G-002',bild:a}], 'P-002':[{id:'G-001',bild:b}]},unbekannt:{bild:'unverändert'},zonen:[{id:'ZO-001',ll:[52,13],r:200}]};
 const raw=JSON.stringify(p), x=C.auslagern(raw);
 check(x.ok,'stage');eq(x.altversion,v,'legacy version');eq(x.profil.v,3,'v3');eq(x.datensaetze.length,2,'dedup');eq(x.profil.bilder['P-001'],x.profil.galerie['P-001'][0].bild,'same payload reference');
 check(x.profil.bilder['P-001']!==x.datensaetze[0].ref,'detached reference');
 check(!JSON.stringify(x.profil).includes(a),'no inline managed image');
 const back=C.einbetten(JSON.stringify(x.profil),x.datensaetze,v);check(back.ok,'hydrate');eq(back.profil,p,'legacy roundtrip');eq(JSON.stringify(back.profil),raw,'canonical JSON order');
 check(!C.einbetten(JSON.stringify(x.profil),x.datensaetze.slice(0,1),v).ok,'missing record');
 check(!C.einbetten(JSON.stringify(x.profil),[...x.datensaetze,x.datensaetze[0]],v).ok,'duplicate record');
 const broken=JSON.parse(JSON.stringify(x.datensaetze));broken[0].roh=b;
 check(!C.einbetten(JSON.stringify(x.profil),broken,v).ok,'changed payload');
 for(const patch of [{v:2},{typ:'other'},{id:'B1-'+ '0'.repeat(64)},{laenge:1},{hash:'0'.repeat(64)},{extra:true},{laenge:x.profil.bilder['P-001'].laenge+1}]){
  const q=JSON.parse(JSON.stringify(x.profil));Object.assign(q.bilder['P-001'],patch);
  check(!C.einbetten(JSON.stringify(q),x.datensaetze,v).ok,'invalid reference');
 }
 eq(JSON.stringify(p),raw,'source unchanged');
}
for(const p of [{v:1},{v:2,bilder:{},galerie:{P:[]}},{v:1,bilder:JSON.parse('{"__proto__":"'+a+'","constructor":"'+b+'"}')} ]){
 const x=C.auslagern(JSON.stringify(p));check(x.ok,'empty or special own keys');const y=C.einbetten(JSON.stringify(x.profil),x.datensaetze,p.v);check(y.ok,'restore');eq(y.profil,p,'exact keys preserved');
}
for(const p of [null,[],{v:3},{v:99},{v:1,bilder:null},{v:1,bilder:{P:null}},{v:2,galerie:{P:{}}},{v:2,galerie:{P:[{}]}},{v:2,galerie:{P:[{bild:'wrong'}]}}])check(!C.auslagern(JSON.stringify(p)).ok,'bad legacy input blocked');
check(!C.auslagern('{').ok,'invalid JSON');
const q={v:2,zonen:[{id:'ZO-002',geometrie:{typ:'linie'}}]};const x=C.auslagern(JSON.stringify(q));check(x.ok,'codec leaves geometry alone');check(!C.einbetten(JSON.stringify(x.profil),[],1).ok,'no geometry downgrade');eq(C.einbetten(JSON.stringify(x.profil),[],2).profil,q,'geometry retained');
const big={v:2,bilder:{P:prefix+'A'.repeat(440000-prefix.length)},galerie:{}};
const z=C.auslagern(JSON.stringify(big));check(z.ok,'large payload');check(JSON.stringify(z.profil).length<500,'compact profile');eq(C.einbetten(JSON.stringify(z.profil),z.datensaetze,2).profil,big,'large roundtrip');
console.log('S1a Bildcodec: '+n+' Prüfungen grün');
