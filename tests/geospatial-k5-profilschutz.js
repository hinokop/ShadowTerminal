'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await b.newContext({viewport:{width:1400,height:1000},reducedMotion:'reduce'});
  await c.addInitScript(()=>{
   const get=Storage.prototype.getItem;
   window.__roh=k=>get.call(localStorage,k);
   Storage.prototype.getItem=function(k){
    if(this===localStorage&&k==='fieldterminal.v1.profil'&&sessionStorage.getItem('k5-lesefehler')==='1')throw Error('Profil-Lesefehler (Test)');
    return get.call(this,k);
   };
  });
  const p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>r.abort());
  const login=async()=>{
   await p.goto(APP_STANDARD);
   await p.fill('#gate-pw','pw-test-123');
   if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');
   await p.click('#gate-go');
   await p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  };
  await login();
  const base=await p.evaluate(()=>{
   dispatch({type:'OZONE_ANGELEGT',ll:[52.5,13.4],name:'K5 Altprobe'});
   return {state:__roh(STORAGE_KEY),profil:__roh(PROFIL_KEY)};
  });
  assert.equal(JSON.parse(base.profil).v,1);
  assert.ok(JSON.parse(base.profil).zonen.some(z=>z.name==='K5 Altprobe'&&z.r===200));
  const unknown=JSON.stringify({...JSON.parse(base.profil),v:99});
  const v2=JSON.stringify({...JSON.parse(base.profil),v:2});
  const futureV1=JSON.stringify({...JSON.parse(base.profil),zonen:[{id:'ZO-999',geometrie:{v:1,typ:'rechteck',ecken:[[52,13],[52.01,13.01]]}}]});
  for(const [raw,lesefehler] of [[unknown,false],[v2,false],[futureV1,false],['',false],['{defekt',false],[base.profil,true]]){
   await p.evaluate(({state,raw,lesefehler})=>{
    localStorage.setItem(STORAGE_KEY,state);localStorage.setItem(PROFIL_KEY,raw);
    if(lesefehler)sessionStorage.setItem('k5-lesefehler','1');else sessionStorage.removeItem('k5-lesefehler');
   },{state:base.state,raw,lesefehler});
   await login();
   const result=await p.evaluate(()=>{
    const grund=Store.sperrgrund,persist=Store.isPersistent();
    dispatch({type:'OZONE_ANGELEGT',ll:[52.51,13.41],name:'Nicht speichern'});
    return {grund,persist,save:profilSpeichern(),state:__roh(STORAGE_KEY),profil:__roh(PROFIL_KEY)};
   });
   assert.ok(result.grund,'protected session');assert.equal(result.persist,false);assert.equal(result.save,false);
   assert.equal(result.state,base.state,'original state retained');assert.equal(result.profil,raw,'original raw profile retained');
  }
  await p.evaluate(base=>{sessionStorage.removeItem('k5-lesefehler');localStorage.setItem(STORAGE_KEY,base.state);localStorage.setItem(PROFIL_KEY,base.profil);},base);
  await login();
  assert.equal(await p.evaluate(()=>Store.sperrgrund),null,'valid v1 recovers on restart');
  assert.ok(await p.evaluate(()=>PROFIL.zonen.some(z=>z.name==='K5 Altprobe'&&z.r===200)));
  const rejected=await p.evaluate(raw=>{
   const before=JSON.stringify([STATE,PROFIL]),state=__roh(STORAGE_KEY),profil=__roh(PROFIL_KEY);
   const incoming=JSON.parse(raw);
   dispatch({type:'PROFIL_IMPORT',profil:incoming,datei:'future.json'});
   return {memory:JSON.stringify([STATE,PROFIL])===before,state:__roh(STORAGE_KEY)===state,profil:__roh(PROFIL_KEY)===profil};
  },futureV1);
  assert.deepEqual(rejected,{memory:true,state:true,profil:true},'incompatible import before mutation');
  assert.deepEqual(errors,[]);
  console.log('OK: K5b-1 produktiver Profilschutz, Neustart und Import');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
