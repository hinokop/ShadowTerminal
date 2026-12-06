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

 // Raw two-key transaction: inject write, readback and rollback faults.
 const stateKey='fieldterminal.v1',journal=stateKey+'.geometrie-transaktion';
 const before={zustand:'{"v":5,"test":1}',profil:roh};
 const after={zustand:'{"v":5,"test":2}',profil:JSON.stringify(P.vorbereiten(v2,{v2:true}).profil)};
 const original={[stateKey]:before.zustand,[key]:before.profil};
 function txStore(entries=original,hook=()=>{}){
  const data=new Map(Object.entries(entries)),writes=[];
  return {data,writes,getItem(k){hook('get',k,data);return data.has(k)?data.get(k):null;},
   setItem(k,v){hook('set',k,data);writes.push(['set',k]);data.set(k,String(v));},
   removeItem(k){hook('remove',k,data);writes.push(['remove',k]);data.delete(k);}};
 }
 function pair(s,p,label){equal(s.getItem(stateKey),p.zustand,label+' state');equal(s.getItem(key),p.profil,label+' profile');}
 function clean(s,label){equal(s.getItem(journal),null,label+' journal cleared');}
 s=txStore();check(P.transaktion(s,stateKey,before,after).ok,'transaction success');pair(s,after,'committed');clean(s,'commit');equal(s.getItem(backup),roh,'migration backup exact');
 check(s.writes.findIndex(x=>x[1]===backup)<s.writes.findIndex(x=>x[1]===stateKey),'backup before primary');
 s=txStore();check(P.transaktion(s,stateKey,before,before).ok,'no-op');equal(s.writes,[],'no-op no writes');
 s=txStore({...original,[stateKey]:'{"v":5,"foreign":true}'});check(!P.transaktion(s,stateKey,before,after).ok,'stale pair rejected');equal(s.writes,[],'stale pair no writes');
 s=txStore();check(!P.transaktion(s,stateKey,before,{...after,profil:s2}).ok,'noncanonical after rejected');equal(s.writes,[],'invalid no writes');
 s=txStore();check(!P.transaktion(s,stateKey,before,{...after,profil:JSON.stringify({...alt,v:2})}).ok,'no empty migration');equal(s.writes,[],'empty migration no writes');
 s=txStore({[stateKey]:after.zustand,[key]:after.profil});check(!P.transaktion(s,stateKey,after,before).ok,'no downgrade');equal(s.writes,[],'downgrade no writes');
 for(const bad of [backup,journal,stateKey,key]){
  let once=true;s=txStore(original,(op,k)=>{if(once&&op==='set'&&k===bad){once=false;throw Error('quota');}});
  check(!P.transaktion(s,stateKey,before,after).ok,'write failure '+bad);pair(s,before,'rollback '+bad);clean(s,'failure '+bad);
 }
 let reads=0;s=txStore(original,(op,k,data)=>{if(op==='get'&&k===key&&data.get(k)===after.profil&&++reads===1)throw Error('readback');});
 check(P.transaktion(s,stateKey,before,after).zurueckgenommen,'readback failure rolls back');pair(s,before,'readback');clean(s,'readback');
 let failed=false;s=txStore(original,(op,k)=>{if(op==='set'&&k===key){failed=true;throw Error('quota');}if(failed&&op==='set'&&k===stateKey)throw Error('rollback');});
 check(P.transaktion(s,stateKey,before,after).sperren,'failed rollback requires lock');check(s.data.has(journal),'journal retained on failed rollback');
 let recovered=txStore(Object.fromEntries(s.data));check(P.wiederanlauf(recovered,stateKey).ok,'restart recovers partial write');pair(recovered,before,'restart');clean(recovered,'restart');
 const jr=JSON.stringify({v:1,vor:before,nach:after});
 for(const st of [before.zustand,after.zustand])for(const pr of [before.profil,after.profil]){
  s=txStore({[stateKey]:st,[key]:pr,[journal]:jr});check(P.wiederanlauf(s,stateKey).ok,'recover every interruption');pair(s,before,'recover');clean(s,'recover');
 }
 s=txStore({...original,[journal]:jr,[stateKey]:'foreign'});check(P.wiederanlauf(s,stateKey).sperren,'foreign data blocks recovery');equal(s.writes,[],'foreign data not overwritten');
 s=txStore({...original,[journal]:'broken'});check(P.wiederanlauf(s,stateKey).sperren,'corrupt journal blocks recovery');equal(s.writes,[],'corrupt journal retained');
 check(P.transaktion(s,stateKey,before,after).sperren,'open journal blocks new transaction');
 s=txStore();check(P.wiederanlauf(s,stateKey).ok,'no journal');equal(s.writes,[],'no recovery writes');
 let noRemove=true;s=txStore(original,(op,k)=>{if(op==='remove'&&k===journal&&noRemove){noRemove=false;throw Error('remove');}});
 check(P.transaktion(s,stateKey,before,after).zurueckgenommen,'journal cleanup failure rolls back');pair(s,before,'cleanup failure');clean(s,'cleanup failure');
 const empty={zustand:null,profil:null};
 s=txStore({},(op,k)=>{if(op==='set'&&k===key)throw Error('quota');});
 check(P.transaktion(s,stateKey,empty,after).zurueckgenommen,'new profile failure');pair(s,empty,'missing keys restored');clean(s,'missing keys');

// The production caller supplies the real state schema before undo.
 s=txStore({...original,[journal]:jr});check(P.wiederanlauf(s,stateKey,{zustandGueltig:()=>false}).sperren,'state schema gate');equal(s.writes,[],'invalid state journal not touched');
 s=txStore({...original,[journal]:jr});let validated=0;check(P.wiederanlauf(s,stateKey,{zustandGueltig:x=>{validated++;return x.v===5;}}).ok,'valid state schema accepted');equal(validated,2,'both state snapshots validated');clean(s,'schema accepted');
 // Detached authorization/revision and real journal integration.
 const zeit='2026-12-01T12:00:00.000Z';
 const ap={...alt,seq:{zone:2},gesperrt:[],kartenProtokoll:{seq:0,frist:0,eintraege:[]}};
 ap.zonen=ap.zonen.map((z,i)=>i===0?{...z,name:'Altzone',dossier:'P-001',t:'2026-01-01T00:00:00Z',stand:'2026-02-01T00:00:00Z',unterlagen:['B-001']}:z);
 const ast={version:5,seq:{log:0},log:[]},av={zustand:JSON.stringify(ast),profil:JSON.stringify(ap)};
 const valid=x=>x.version===5&&Number.isSafeInteger(x.seq.log)&&Array.isArray(x.log);
 const revision=P.zoneRevision(ap.zonen[0]), edit={art:'bearbeiten',id:'ZO-001',revision,form:{ll:[52,13],r:321}};
 const editPlan=P.zoneVorbereiten(ap,edit,{zeit});
 check(editPlan.ok,'edit staged');equal(editPlan.profil.v,1,'circle stays v1');
 equal(editPlan.profil.zonen[0],{...ap.zonen[0],r:321},'metadata/check time preserved');
 equal(JSON.stringify(ap),av.profil,'no live mutation');
 equal(P.zoneRevision({...ap.zonen[0]}),revision,'stable revision');
 equal(P.zoneRevision(Object.fromEntries(Object.entries(ap.zonen[0]).reverse())),revision,'key order independent');
 check(!P.zoneVorbereiten({...ap,gesperrt:['P-001']},edit,{zeit}).ok,'linked lock rechecked');
 check(!P.zoneVorbereiten({...ap,zonen:[{...ap.zonen[0],notiz:'changed'},...ap.zonen.slice(1)]},edit,{zeit}).ok,'stale metadata rejected');
 check(!P.zoneVorbereiten({...ap,zonen:ap.zonen.concat(ap.zonen[0])},edit,{zeit}).ok,'duplicate rejected');
 check(!P.zoneVorbereiten(ap,{...edit,form:{ll:[52,13],r:.5}},{zeit}).ok,'minimum new radius');
 check(!P.zoneVorbereiten(ap,{...edit,form:{ll:[52,13],r:321,dossier:'P-002'}},{zeit}).ok,'metadata injection');
 const create={art:'anlegen',form:{geometrie:{v:1,typ:'rechteck',ecken:[[52.01,13.01],[52,13]]}}};
 check(!P.zoneVorbereiten(ap,create,{zeit}).ok,'v2 gated by default');
 const cp=P.zoneVorbereiten(ap,create,{zeit,v2:true});check(cp.ok,'rectangle staged');
 equal(cp.id,'ZO-004','allocation includes actual highest id');equal(cp.profil.v,2,'first shape stages v2');
 equal(cp.profil.zonen.slice(0,3),ap.zonen,'all old records intact');
 check(!('r' in cp.profil.zonen[3]),'no fake radius');
 check(!P.zoneVorbereiten(ap,{...edit,form:create.form},{zeit,v2:true}).ok,'no implicit conversion');
 check(!P.zoneVorbereiten(ap,{...create,id:'ZO-900'},{zeit,v2:true}).ok,'no caller-supplied ID');
 const entries={[stateKey]:av.zustand,[key]:av.profil};
 s=txStore(entries);let ar=P.zoneTransaktion(s,stateKey,av,edit,{zeit,zustandGueltig:valid});
 check(ar.ok,'circle transaction');equal(ar.profil.zonen[0].r,321,'committed radius');
 equal(ar.zustand.log.length,1,'one state event');equal(ar.profil.kartenProtokoll.eintraege.length,1,'one map event');
 equal(ar.profil.kartenProtokoll.eintraege[0].objekt,'ZO-001','stable protocol identity');clean(s,'circle commit');
 equal(s.getItem(backup),null,'no v1 backup for circle-only edit');
 equal(JSON.parse(s.getItem(key)),ar.profil,'published profile exact');equal(JSON.parse(s.getItem(stateKey)),ar.zustand,'published state exact');
 s=txStore(entries);ar=P.zoneTransaktion(s,stateKey,av,{...edit,form:{ll:[52,13],r:200}},{zeit,zustandGueltig:valid});
 equal(ar.status,'unveraendert','no-op');equal(s.writes,[],'no-op no journal or log');
 s=txStore(entries);ar=P.zoneTransaktion(s,stateKey,av,create,{zeit,v2:true,zustandGueltig:valid});check(ar.ok,'v2 journal commit');
 equal(s.getItem(backup),av.profil,'v1 raw backup exact');equal(ar.profil.v,2,'v2 committed');clean(s,'v2 commit');
 s=txStore(entries,(op,k)=>{if(op==='set'&&k===key)throw Error('quota');});
 ar=P.zoneTransaktion(s,stateKey,av,edit,{zeit,zustandGueltig:valid});check(!ar.ok&&ar.zurueckgenommen,'action rollback');pair(s,av,'action rollback');clean(s,'action rollback');
 s=txStore({...entries,[key]:JSON.stringify({...ap,gesperrt:['P-001']})});check(!P.zoneTransaktion(s,stateKey,av,edit,{zeit,zustandGueltig:valid}).ok,'stale raw pair blocked');equal(s.writes,[],'stale action no writes');
 s=txStore(entries);check(!P.zoneTransaktion(s,stateKey,av,edit,{zeit,zustandGueltig:()=>false}).ok,'state schema rejected');equal(s.writes,[],'invalid state no writes');
 equal(JSON.stringify(ap),av.profil,'original profile unchanged after all actions');
 // Canonical, detached import plan before any full-profile mutation.
 const lp={v:1,seq:{zone:9},zonen:[{id:'ZO-004',name:'Altzone',ll:[52,13],r:200,unterlagen:[]},{id:'ZO-008',name:'Unverändert',ll:[52,13],r:'200'}],eigene:[]};
 const shape={...neu,name:'Flächenprobe',dossier:'P-001',unterlagen:['B-001','B-002','B-003']};
 const src={v:2,seq:{zone:12},zonen:[shape],eigene:[]};
 const lraw=JSON.stringify(lp),sraw=JSON.stringify(src);
 const map={dossierZuordnen:id=>id==='P-001'?'P-010':null,unterlageZuordnen:id=>id==='B-003'?null:'B-010'};
 let imp=P.zonenImportPlan(lp,src,map);
 check(imp.ok,'detached v2 import plan');equal(imp.profil.v,2,'first imported area stages v2');
 equal(imp.profil.zonen.slice(0,2),lp.zonen,'existing circles exactly retained');
 equal(imp.konflikte,1,'circle/area ID conflict');equal(imp.profil.seq.zone,13,'reserve all incoming and local IDs');
 equal(imp.abbildung,[{von:'ZO-004',nach:'ZO-013'}],'stable remapping');
 const imported=imp.profil.zonen[2];equal(imported.dossier,'P-010','mapped dossier');equal(imported.unterlagen,['B-010'],'mapped and deduplicated observations');
 equal(imp.verworfen,2,'lost/duplicate references counted');check(!('r' in imported),'no invented radius');
 check(G.enthaelt(imported.geometrie,imported.ll),'derived reference point');
 const rotated={...src,zonen:[{...shape,ll:[0,0],geometrie:{...shape.geometrie,punkte:shape.geometrie.punkte.slice(1).concat(shape.geometrie.punkte.slice(0,1))}}]};
 const repeat=P.zonenImportPlan(imp.profil,rotated,map);
 check(repeat.ok,'canonical repeat');equal(repeat.doppelt,1,'rotated ring same import');equal(repeat.profil,imp.profil,'repeat no additional copy');
 equal(repeat.abbildung,imp.abbildung,'repeat same remapping');
 const renamed=P.zonenImportPlan(imp.profil,{...src,zonen:[{...shape,name:'Andere Bezeichnung'}]},map);
 check(renamed.ok&&renamed.konflikte===1,'renamed source is separate revision');
 equal(renamed.profil.zonen.at(-1).id,'ZO-014','new name receives fresh monotone ID');
 const onlyCircles=P.zonenImportPlan(lp,{v:2,zonen:[],seq:{zone:10}},map);
 check(onlyCircles.ok&&onlyCircles.profil.v===1,'empty v2 source does not migrate v1');
 const existingV2=P.zonenImportPlan({...lp,v:2},{v:1,zonen:[]},map);
 check(existingV2.ok&&existingV2.profil.v===2,'no local version downgrade');
 for(const bad of [{...src,v:1},{...src,zonen:[{...shape,r:200}]},{...src,zonen:[shape,shape]},{...src,seq:{zone:1000000000000000}},{...src,seq:{zone:999999999999999}}]){
  const raw=JSON.stringify(bad);check(!P.zonenImportPlan(lp,bad,map).ok,'invalid or exhausted candidate rejected');equal(JSON.stringify(bad),raw,'invalid source unchanged');
 }
 check(!P.zonenImportPlan(lp,src,{...map,dossierZuordnen:()=>{throw Error('mapping');}}).ok,'failed mapping atomic');
 equal(JSON.stringify(lp),lraw,'local input unchanged');equal(JSON.stringify(src),sraw,'source input unchanged');
// K5f: synchronous shared-v1 write boundary (no exclusive journal).
{
 const k='s',before={zustand:JSON.stringify({log:[]}),profil:JSON.stringify({v:1,zonen:[]})};
 const after={zustand:JSON.stringify({log:[1]}),profil:JSON.stringify({v:1,zonen:[{id:'ZO-001',ll:[0,0],r:200}]})};
 const make=(bad,afterWrite=false,quota=false)=>{
  const raw=new Map([[k,before.zustand],[k+'.profil',before.profil]]),writes=[];let once=true;
  const s={getItem:x=>raw.has(x)?raw.get(x):null,setItem(x,v){writes.push(x);if(x===bad&&once){once=false;if(afterWrite)raw.set(x,v);const e=Error('fixture');if(quota)e.name='QuotaExceededError';throw e;}raw.set(x,v);},removeItem:x=>raw.delete(x)};
  Object.defineProperty(s,'length',{get:()=>raw.size});s.key=i=>[...raw.keys()][i]??null;
  return {raw,writes,s};
 };
 for(const key of [k,k+'.profil'])for(const afterWrite of [false,true]){
  const x=make(key,afterWrite),r=P.transaktionGeteilt(x.s,k,before,after);
  check(!r.ok&&r.zurueckgenommen,'shared v1 rollback');
  equal(x.raw.get(k),before.zustand,'state rollback');equal(x.raw.get(k+'.profil'),before.profil,'profile rollback');
  check(!x.writes.includes(k+'.geometrie-transaktion'),'no shared journal');
  check(!r.speicherknapp&&r.grund.includes('Schreibzugriff')&&!r.speicherDetail.includes('Spitzenbedarf'),'shared non-quota diagnostic');
  const q=make(key,afterWrite,true),v=P.transaktionGeteilt(q.s,k,before,after);
  check(!v.ok&&v.zurueckgenommen&&v.speicherknapp,'shared quota confirmed');
  check(v.grund.includes('Browserspeicher')&&v.grund.includes('extern sichern')&&!v.grund.includes('Profilumstellung'),'shared quota actionable message');
  equal(v.belegt,[...q.raw].reduce((n,[x,y])=>n+x.length+y.length,0),'shared measured occupancy');
  check(v.speicherDetail.includes('Belegt nach Rücknahme')&&!v.speicherDetail.includes('Spitzenbedarf'),'shared quota detail no invented reserve');
  equal(q.raw.get(k),before.zustand,'quota state rollback');equal(q.raw.get(k+'.profil'),before.profil,'quota profile rollback');
  check(!q.writes.includes(k+'.geometrie-transaktion'),'no shared quota journal');
 }
 const x=make();check(P.transaktionGeteilt(x.s,k,before,after).ok,'shared success');
 equal(x.raw.get(k),after.zustand,'state commit');equal(x.raw.get(k+'.profil'),after.profil,'profile commit');
 check(!P.transaktionGeteilt(x.s,k,before,after).ok,'stale pair');
 const y=make();y.raw.set(k+'.geometrie-transaktion','foreign');
 check(P.transaktionGeteilt(y.s,k,before,after).sperren,'foreign journal');equal(y.writes,[],'no writes with journal');
 const z=make();check(!P.transaktionGeteilt(z.s,k,before,{...after,profil:JSON.stringify({v:2,zonen:[]})}).ok,'shared v2 forbidden');
 const w=make();w.s.setItem=(key,val)=>{if(key===k+'.profil')throw Error('quota');if(val===before.zustand)throw Error('rollback');w.raw.set(key,val);};
 check(P.transaktionGeteilt(w.s,k,before,after).sperren,'unconfirmed rollback locks');
}

// K5f-3 P1-1/P2-1: actual aggregate quota model, no compression assumptions.
{
 const quota=5234375;
 const pic=i=>Array.from({length:440000},(_,j)=>'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'[(Math.imul(j+1,2654435761)>>>((j+i)%23))&63]).join('');
 const large={...alt,bilder:{a:pic(1),b:pic(2),c:pic(3)}};
 const va={zustand:before.zustand,profil:JSON.stringify(large)};
 const vb={zustand:after.zustand,profil:JSON.stringify(P.vorbereiten({...large,v:2,zonen:v2.zonen},{v2:true}).profil)};
 function capped(entries,limit=quota,hook=()=>{}){
  const s=txStore(entries,hook),set=s.setItem;
  Object.defineProperty(s,'length',{get:()=>s.data.size});s.key=i=>[...s.data.keys()][i]??null;
  s.setItem=(k,v)=>{const a=new Map(s.data);a.set(k,String(v));if([...a].reduce((n,[k,v])=>n+k.length+v.length,0)>limit){const e=Error('quota');e.name='QuotaExceededError';throw e;}set(k,v);};
  return s;
 }
 const initial={[stateKey]:va.zustand,[key]:va.profil};
 let maxJournal=0;
 let s=capped(initial,quota,(op,k,data)=>{if(op==='set'&&k===key&&data.has(journal))maxJournal=Math.max(maxJournal,data.get(journal).length);});
 check(P.transaktion(s,stateKey,va,vb).ok,'three photographs migrate under aggregate quota');pair(s,vb,'large migration');
 equal(s.getItem(backup),va.profil,'large backup exact');check(maxJournal>0&&maxJournal<20000,'journal excludes unchanged images');clean(s,'large migration');
 const four={zustand:vb.zustand,profil:JSON.stringify({...JSON.parse(vb.profil),bilder:{...large.bilder,d:pic(4)}})};
 check(P.transaktion(s,stateKey,vb,four).ok,'v2 import of fourth photograph keeps other images out of journal');pair(s,four,'fourth photograph import');check(maxJournal<500000,'nested image delta bounded');
 const del={...four,profil:JSON.stringify({...JSON.parse(four.profil),zonen:[]})};
 check(P.transaktion(s,stateKey,four,del).ok,'four photographs permit zone deletion');pair(s,del,'large deletion');
 const edit={...del,profil:JSON.stringify({...JSON.parse(del.profil),zonen:JSON.parse(vb.profil).zonen})};
 check(P.transaktion(s,stateKey,del,edit).ok,'four photographs permit zone edit');pair(s,edit,'large edit');
 const older='existing independent backup';
 s=capped({...initial,[backup]:older},quota,(op,k)=>{if(op==='set'&&k===key)throw Error('fixture primary quota');});
 for(let i=0;i<3;i++){
  const a={...va,profil:JSON.stringify({...large,notiz:'iteration '+i})};
  const b={...vb,profil:JSON.stringify({...JSON.parse(vb.profil),notiz:'iteration '+i})};
  s.data.set(key,a.profil);
  const r=P.transaktion(s,stateKey,a,b);check(!r.ok&&r.zurueckgenommen,'failed large attempt rollback');pair(s,a,'failed attempt exact');
  equal(s.getItem(backup),older,'old backup kept');equal(s.getItem(backup+'.1'),null,'new backup removed');clean(s,'failed attempt');
 }
 const used=Object.entries(initial).reduce((n,[k,v])=>n+k.length+v.length,0);
 s=capped(initial,used+300);
 const deny=P.transaktion(s,stateKey,va,vb);check(!deny.ok&&deny.mehr>va.profil.length,'capacity diagnostic');check(deny.speicherknapp&&deny.grund.includes('einmalige Profilumstellung')&&deny.grund.includes('extern sichern')&&!deny.grund.includes('UTF-16'),'migration capacity message');check(deny.speicherDetail.includes('Spitzenbedarf')&&deny.speicherDetail.includes('MB Text'),'capacity detail');pair(s,va,'capacity denial');clean(s,'capacity');equal(s.getItem(backup),null,'no leaked backup');
 let saved;
 s=capped(initial,quota,(op,k,data)=>{if(op==='set'&&k===stateKey)saved=data.get(journal);});
 check(P.transaktion(s,stateKey,va,vb).ok,'capture journal');check(JSON.parse(saved).v===2,'new journal version');
 for(const st of [va.zustand,vb.zustand])for(const pr of [va.profil,vb.profil]){
  const q=capped({[stateKey]:st,[key]:pr,[journal]:saved,[backup]:va.profil});
  check(P.wiederanlauf(q,stateKey).ok,'compact journal interruption');pair(q,va,'compact recovery');clean(q,'compact recovery');equal(q.getItem(backup),null,'owned backup removed');
 }
 const q=capped({...initial,[journal]:saved,[key]:JSON.stringify({...large,bilder:{...large.bilder,a:'foreign'}})});
 check(P.wiederanlauf(q,stateKey).sperren,'foreign unchanged field denied');equal(q.writes,[],'foreign preserved');
 const bad=JSON.parse(saved);bad.profil.fp[1][1]='0'.repeat(64);
 const x=capped({...initial,[journal]:JSON.stringify(bad)});check(P.wiederanlauf(x,stateKey).sperren,'tampered fingerprint denied');equal(x.writes,[],'tampered journal preserved');
 const v2Initial={[stateKey]:vb.zustand,[key]:vb.profil,[backup]:va.profil};
 const full=capped(v2Initial,Object.entries(v2Initial).reduce((n,[k,v])=>n+k.length+v.length,0));
 const lack=P.transaktion(full,stateKey,vb,four);check(!lack.ok&&lack.speicherknapp&&lack.grund.includes('Browserspeicher')&&!lack.grund.includes('Profilumstellung'),'v2 capacity message');check(lack.speicherDetail.includes('Spitzenbedarf'),'v2 detail');pair(full,vb,'v2 capacity deny');clean(full,'v2 capacity deny');equal(full.getItem(backup),va.profil,'v2 existing backup retained');
 const missing=capped({...initial,[journal]:saved});check(P.wiederanlauf(missing,stateKey).ok,'interruption before backup');pair(missing,va,'before backup');
 // Capture the real reserved journal at the shrink boundary. A browser
 // interruption here has not created a backup or touched either primary.
 let reservation;
 s=capped(initial,quota,(op,k,data)=>{if(op==='set'&&k===journal&&data.has(journal))reservation=data.get(journal);});
 check(P.transaktion(s,stateKey,va,vb).ok,'capture peak reservation');
 check(reservation.length>saved.length+va.profil.length-1000,'actual peak reservation');
 const reserveRecovery=capped({...initial,[journal]:reservation});
 check(P.wiederanlauf(reserveRecovery,stateKey).ok,'reserved journal restart');pair(reserveRecovery,va,'reservation recovery');clean(reserveRecovery,'reservation recovery');
 // A failure shrinking the reservation must also leave no residue.
 let reserveWrites=0;
 s=capped(initial,quota,(op,k)=>{if(op==='set'&&k===journal&&++reserveWrites===2)throw Error('shrink fault');});
 const shr=P.transaktion(s,stateKey,va,vb);check(!shr.ok&&shr.zurueckgenommen,'reservation shrink rollback');check(!shr.speicherknapp&&shr.grund.includes('Schreibzugriff')&&!shr.grund.includes('reicht nicht aus'),'non-quota error distinguished');check(!shr.speicherDetail.includes('Spitzenbedarf')&&!shr.speicherDetail.includes('Freie Browserquote'),'non-quota detail distinguished');pair(s,va,'shrink fault');clean(s,'shrink fault');equal(s.getItem(backup),null,'no backup on shrink fault');
}

// V6: capture the durable image at every actual write boundary. A
// snapshot represents process termination without running the interrupted
// transaction's catch/finally. Recovery uses a new storage instance.
// Small image strings here keep the exhaustive matrix deterministic;
// the preceding real-size quota fixture covers 440000-character images.
{
 const quota=5234375;
 const pic=i=>'data:image/jpeg;base64,'+String(i).repeat(4096);
 const large={...ap,bilder:{a:pic(1),b:pic(2),c:pic(3)}};
 const a={zustand:av.zustand,profil:JSON.stringify(large)};
 const plan=P.zoneVorbereiten(large,create,{zeit,v2:true});
 check(plan.ok,'V6 actual migration candidate');
 const b={zustand:after.zustand,profil:JSON.stringify(plan.profil)};
 const c={zustand:b.zustand,profil:JSON.stringify({...plan.profil,bilder:{...large.bilder,d:pic(4)}})};
 const changed=P.zoneVorbereiten(JSON.parse(c.profil),{...edit,revision:P.zoneRevision(JSON.parse(c.profil).zonen[0])},{zeit,v2:true});
 check(changed.ok,'V6 actual edit candidate');
 const d={zustand:'{"v":5,"test":3}',profil:JSON.stringify(changed.profil)};
 function capture(entries,record=true){
  const data=new Map(Object.entries(entries)),steps=[{op:'initial',entries:Object.fromEntries(data)}];
  const snapshot=(op,k)=>{if(record)steps.push({op,k,entries:Object.fromEntries(data)});};
  const store={getItem:k=>data.get(k)??null,setItem(k,v){
   const next=new Map(data);next.set(k,String(v));
   if([...next].reduce((n,[x,y])=>n+x.length+y.length,0)>quota)throw Error('quota');
   data.set(k,String(v));snapshot('set',k);
  },removeItem(k){data.delete(k);snapshot('remove',k);},
  get length(){return data.size;},key:i=>[...data.keys()][i]??null};
  return {store,data,steps};
 }
 const cases=[
  {name:'migration',a,b,extra:{},owned:backup},
  {name:'migration distinct backup',a,b,extra:{[backup]:'independent backup'},owned:backup+'.1'},
  {name:'migration existing equal backup',a,b,extra:{[backup]:a.profil},owned:null},
  {name:'v2 fourth image',a:b,b:c,extra:{[backup]:a.profil},owned:null},
  {name:'v2 radius edit',a:c,b:d,extra:{[backup]:a.profil},owned:null}
 ];
 let count=0,restarts=0;
 for(const f of cases){
  const original={[stateKey]:f.a.zustand,[key]:f.a.profil,...f.extra};
  const x=capture(original);
  check(P.transaktion(x.store,stateKey,f.a,f.b).ok,f.name+' baseline commit');
  check(x.steps.length>=5,f.name+' actual writes captured');
  for(let i=0;i<x.steps.length;i++){
   const snap=x.steps[i],committed=i===x.steps.length-1,expected=committed?f.b:f.a;
   const verify=q=>{
    check(q.store.getItem(stateKey)===expected.zustand&&q.store.getItem(key)===expected.profil,f.name+' exact pair at '+i);
    check(q.store.getItem(journal)===null,f.name+' journal cleared at '+i);
    for(const [k,v] of Object.entries(f.extra))check(q.store.getItem(k)===v,f.name+' original backup retained at '+i);
    if(f.owned)check(q.store.getItem(f.owned)===(committed?f.a.profil:null),f.name+' owned backup at '+i);
    const expectedKeys=Object.keys(original).concat(committed&&f.owned?[f.owned]:[]).sort();
    equal([...q.data.keys()].sort(),expectedKeys,f.name+' no extra durable keys');
   };
   const q=capture(snap.entries);
   check(P.wiederanlauf(q.store,stateKey).ok,f.name+' restart at '+i+' '+snap.op+' '+(snap.k||''));
   verify(q);count++;
   // Recovery itself may be interrupted at any durable write.
   for(const step of q.steps.slice(1)){
    const r=capture(step.entries,false);
    check(P.wiederanlauf(r.store,stateKey).ok,f.name+' repeated restart at '+i);
    verify(r);restarts++;
   }
  }
 }
 console.log('V6: '+count+' commit snapshots, '+restarts+' recovery snapshots recovered');
}

// V1: count actual calls at the hash boundary, not milliseconds on
// variable CI hardware. Recovery always checks its own fingerprints.
{
 const fs=require('node:fs'),path=require('node:path');
 const src=fs.readFileSync(path.join(__dirname,'..','karte-geometrie-profil.js'),'utf8');
 check(src.split('function rohHash(s){').length===2,'hash probe anchor');
 let hashes=0;
 const mod={exports:{}};
 new Function('module','exports','require','countHash',src.replace('function rohHash(s){','function rohHash(s){if(s!==null)countHash();'))(mod,mod.exports,()=>G,()=>hashes++);
 const Q=mod.exports;
 const a={zustand:before.zustand,profil:after.profil};
 const next=(v,i)=>({zustand:JSON.stringify({v:5,test:i}),profil:JSON.stringify({...JSON.parse(v.profil),notiz:'V1 '+i})});
 const b=next(a,10),c=next(b,11),d=next(c,12);
 const entries={[stateKey]:a.zustand,[key]:a.profil};
 let scans=0,lastJournal=null,deny=false;
 const q=txStore(entries,(op,k,data)=>{if(op==='set'&&k===key){if(deny)throw Error('quota');lastJournal=data.get(journal);}});
 Object.defineProperty(q,'length',{get(){scans++;return q.data.size;}});
 q.key=i=>[...q.data.keys()][i]??null;
 const verify=(r,n,label)=>{check(r.ok,label);equal(hashes,n,label+' hash count');hashes=0;};
 verify(Q.transaktion(q,stateKey,a,b),4,'cold commit');
 verify(Q.transaktion(q,stateKey,b,c),2,'warm commit');
 const j=JSON.parse(lastJournal);
 equal(j.profil.fp,[[b.profil.length,P.rohHash(b.profil)],[c.profil.length,P.rohHash(c.profil)]],'warm journal exact fingerprint');
 const profileOnly={zustand:c.zustand,profil:d.profil};
 verify(Q.transaktion(q,stateKey,c,profileOnly),1,'unchanged state hashed zero times');
 equal(scans,0,'successful commits do not enumerate storage');
 // A legitimate external write has a different raw string.
 const fremd={...profileOnly,profil:JSON.stringify({...JSON.parse(profileOnly.profil),notiz:'external'})};
 q.data.set(key,fremd.profil);
 check(!Q.transaktion(q,stateKey,profileOnly,d).ok,'cached fingerprint cannot authorize stale write');equal(hashes,0,'stale denied before hashing');
 const e=next(fremd,13);
 verify(Q.transaktion(q,stateKey,fremd,e),3,'changed raw profile not cached');
 const fresh=txStore({[stateKey]:e.zustand,[key]:e.profil});
 verify(Q.transaktion(fresh,stateKey,e,next(e,14)),4,'separate storage instance not cached');
 const f=next(e,15);deny=true;
 check(Q.transaktion(q,stateKey,e,f).zurueckgenommen,'warm failure rolled back');equal(scans>0,true,'diagnostic enumeration only on failure');
 deny=false;hashes=0;verify(Q.transaktion(q,stateKey,e,f),4,'failed commit cache discarded');
 pair(q,f,'final exact pair');clean(q,'final');
}

// Cross-check the raw fingerprint against Node's independent SHA-256.
// UTF-16LE preserves lone surrogates, unlike a lossy UTF-8 conversion.
{
 const {createHash}=require('node:crypto');
 const blockVectors=Array.from({length:131},(_,i)=>Array.from({length:i},(_,j)=>String.fromCharCode((j*1937+i*301)&65535)).join(''));
 for(const v of ['', 'abc', 'äΩ😀', '\ud800', '\udc00', 'a'.repeat(27), 'a'.repeat(28), 'a'.repeat(32), 'a'.repeat(1000), '{"x":"'+ 'a'.repeat(440000)+'"}',...blockVectors]){
  equal(P.rohHash(v),createHash('sha256').update(v,'utf16le').digest('hex'),'SHA-256 independent UTF-16LE vector');
 }
}
 console.log('OK: K5 Profilvertrag '+n+' assertions');
