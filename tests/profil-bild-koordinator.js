'use strict';
const assert=require('node:assert/strict');
const K=require('../profil-bild-koordinator'),M=require('../profil-bild-migration');
const k=K.schluessel,id='a'.repeat(32);
let n=0;function check(x,l){n++;assert.ok(x,l);}function eq(a,b,l){n++;assert.deepStrictEqual(a,b,l);}
const vor={zustand:'{ "version":5 }',profil:JSON.stringify({v:2,bilder:{P:'data:image/jpeg;base64,'+'A'.repeat(10000)}})};
const plan=M.vorbereiten(vor,id),neu=plan.manifest.nach;
function env(fault=()=>{}){
 const m=new Map([[k.zustand,vor.zustand],[k.profil,vor.profil]]),events=[],stages=new Map(),ends=new Map();
 let erlaubt=true;
 const s={getItem(key){fault('get',key,m);return m.get(key)??null;},setItem(key,v){events.push(key);fault('before',key,m);m.set(key,v);fault('after',key,m);},removeItem(key){events.push('remove:'+key);fault('remove-before',key,m);m.delete(key);fault('remove-after',key,m);}};
 const db={async staging(p){fault('stage-before','',m);stages.set(p.manifest.id,structuredClone(p));fault('stage-after','',m);return structuredClone(p);},async lesen(id,j){fault('read-stage','',m);const p=stages.get(id);if(!p||p.journal!==j)throw 0;return structuredClone(p);},async abschliessen(id,journal,status){fault('end-before','',m);const x={v:1,id,journal,status};if(ends.has(id))assert.deepStrictEqual(ends.get(id),x);else ends.set(id,x);fault('end-after','',m);return structuredClone(x);}};
 return {s,db,m,events,stages,ends,revoke:()=>{erlaubt=false;},args:{vor,id,freigabe:()=>erlaubt}};
}
(async()=>{
 let e=env();eq(await K.migrieren(e.s,e.db,e.args),{ok:true,status:'neu'},'success');eq(e.m.get(k.zustand),vor.zustand,'state intact');eq(e.m.get(k.profil),neu,'new profile');eq(e.events,[k.marker,k.profil,'remove:'+k.marker],'one primary write');eq(e.ends.get(id).status,'neu','durable conclusion');
 for(const [op,key,expected,marker] of [
 ['stage-before','',vor.profil,false],['stage-after','',vor.profil,false],
 ['before',k.marker,vor.profil,false],['after',k.marker,vor.profil,true],
 ['before',k.profil,vor.profil,true],['after',k.profil,neu,true],
 ['end-before','',neu,true],['end-after','',neu,true],
 ['remove-before',k.marker,neu,true],['remove-after',k.marker,neu,false]
 ]){
  let once=true;e=env((a,b)=>{if(once&&a===op&&b===key){once=false;throw new Error('simulated interruption or quota');}});
  check((await K.migrieren(e.s,e.db,e.args)).sperren,'failure blocked '+op+key);
  eq(e.m.get(k.profil),expected,'primary unchanged or exact target');eq(e.m.has(k.marker),marker,'marker retained if durable');
  eq(e.m.get(k.zustand),vor.zustand,'no state mutation');
  const before=e.events.length,d=await K.wiederanlauf(e.s,e.db,e.args);
  eq(d.status,marker?(expected===neu?'neu':'alt'):(expected===neu?'v3-gesondert-pruefen':'alt-ohne-marker'),'recovery status');
  check(e.events.slice(before).every(x=>x==='remove:'+k.marker),'recovery never rewrites primary');
  check(!e.m.has(k.marker),'marker absent after recovery');
 }
 for(const change of [e=>e.revoke(),e=>e.m.set(k.k5,'foreign'),e=>e.m.set(k.profil,'foreign'),e=>e.m.set(k.marker,'foreign')]){
  e=env((op)=>{if(op==='stage-after')change(e);});check((await K.migrieren(e.s,e.db,e.args)).sperren,'stale async stage');eq(e.events,[],'no storage writes after changed gate');
 }
 e=env();e.m.set(k.marker,'{}');check((await K.wiederanlauf(e.s,e.db,e.args)).sperren,'unknown marker');eq(e.events,[],'unknown retained');
 e=env((op,key)=>{if(op==='before'&&key===k.profil)throw 0;});
 check((await K.migrieren(e.s,e.db,e.args)).sperren,'old marked');
 e.stages.clear();check((await K.wiederanlauf(e.s,e.db,e.args)).sperren,'missing durable stage');check(e.m.has(k.marker),'marker retained');
 e=env();const a=K.migrieren(e.s,e.db,e.args),b=K.migrieren(e.s,e.db,e.args);check((await b).sperren,'concurrent blocked');check((await a).ok,'first confirmed');
 console.log('S1b Koordinator: '+n+' Prüfungen grün');
})().catch(e=>{console.error(e);process.exitCode=1;});
