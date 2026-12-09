'use strict';
const assert=require('node:assert/strict');
const M=require('../profil-bild-migration');
let n=0;
function check(v,label){n++;assert.ok(v,label);}
function eq(a,b,label){n++;assert.deepStrictEqual(a,b,label);}
const prefix='data:image/jpeg;base64,',id='a'.repeat(32);
function paar(v=2,count=2){
 const bilder={};for(let i=0;i<count;i++)bilder['P-'+i]=prefix+String(i).padStart(3,'0')+'A'.repeat(439970);
 return {zustand:'{ "version":5, "test":1 }',profil:JSON.stringify({v,bilder,galerie:{},zonen:[]},null,1)};
}
for(const v of [1,2])for(const count of [0,3,4,12]){
 const vor=paar(v,count),p=M.vorbereiten(vor,id);
 check(p.ok,'plan');eq(p.manifest.vor,vor,'raw backup exact');
 check(p.journal.length<=512,'bounded marker');check(!p.journal.includes(prefix),'no payload in marker');
 check(M.pruefen(p.manifest,p.journal,p.datensaetze).ok,'verified stage');
 const args={ist:vor,journal:p.journal,k5Journal:null,manifest:p.manifest,datensaetze:p.datensaetze,exklusiv:true};
 eq(M.entscheiden(args).status,'alt','interrupted before primary');
 const nach={zustand:vor.zustand,profil:p.manifest.nach};
 eq(M.entscheiden({...args,ist:nach}).status,'neu','interrupted after primary');
 eq(M.entscheiden({...args,journal:null}).status,'alt-ohne-marker','no marker before stage');
 eq(M.entscheiden({...args,journal:null,ist:nach}).status,'v3-gesondert-pruefen','no marker is not a v3 write grant');
 for(const patch of [{exklusiv:false},{k5Journal:'old'},{journal:'{}'},{manifest:null},{ist:{...nach,zustand:'{}'}},{ist:{...nach,profil:'{}'}},{manifest:{...p.manifest,nach:'{}'}},{manifest:{...p.manifest,vor:{...vor,zustand:'{"version":5}'}}}]){
  check(M.entscheiden({...args,...patch}).sperren,'foreign or unconfirmed state');
 }
 if(count)check(!M.pruefen(p.manifest,p.journal,p.datensaetze.slice(1)).ok,'missing image');
}
for(const vor of [null,{zustand:null,profil:'{}'},{zustand:'{"version":4}',profil:'{"v":1}'},{zustand:'{"version":5}',profil:'{"v":2,"x":1e999}'},{zustand:'{"version":5}',profil:'{"v":1,"x":-0}'},{zustand:'{"version":5}',profil:'{"v":3}'}])check(!M.vorbereiten(vor,id).ok,'invalid legacy pair');
check(!M.vorbereiten({...paar(),zustand:'{"v":5}'},id).ok,'wrong state field rejected');
check(!M.vorbereiten(paar(), 'bad').ok,'bad attempt id');
console.log('S1b Migrationsplan: '+n+' Prüfungen grün');
