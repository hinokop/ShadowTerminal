'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await b.newContext({viewport:{width:1400,height:1000},reducedMotion:'reduce'});
  await c.addInitScript(()=>{
   if(sessionStorage.getItem('bild-no-lock')==='1')Object.defineProperty(navigator,'locks',{value:undefined});
   // Select the fixture from the document URL, including on an actual reload.
   if(new URLSearchParams(location.search).get('b1-presence')==='1'&&navigator.locks){
    const locks=navigator.locks,request=locks.request.bind(locks);
    let release;const barrier=new Promise(ok=>{release=ok;});
    const probe=window.__b1LockProbe={requests:[],released:false};
    window.__b1ReleaseLock=()=>{probe.released=true;release();};
    Object.defineProperty(locks,'request',{value:(...args)=>{
     probe.requests.push({name:args[0],mode:args[1]?.mode,ifAvailable:args[1]?.ifAvailable});
     return barrier.then(()=>request(...args));
    }});
   }
   const get=Storage.prototype.getItem;
   window.__raw=k=>get.call(localStorage,k);
   Storage.prototype.getItem=function(k){
    if(this===localStorage&&k==='fieldterminal.v1.bildmigration'&&sessionStorage.getItem('bild-readfail')==='1')throw new Error('marker read failure');
    return get.call(this,k);
   };
  });
  const p=await c.newPage(),errors=[],signals=[];
  const presenceUrl='http://127.0.0.1:38473/db',token='c'.repeat(43);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>{
   if(r.request().url()!==presenceUrl)return r.abort();
   signals.push({body:r.request().postDataJSON(),token:r.request().headers()['x-shadow-token']});
   return r.fulfill({json:{ok:true}});
  });
  const presenceBeforeLoader=async (navigate,navType)=>{
   const before=signals.length;
   const [reply]=await Promise.all([
    p.waitForResponse(r=>r.url()===presenceUrl&&r.request().method()==='POST'),navigate()
   ]);
   assert.ok(reply.ok(),'presence fixture response');
   // The synchronous startup script must have requested its first lock by load.
   // Inspect the actual document rather than polling an opaque conjunction.
   const observed=await p.evaluate(()=>({
    fixture:new URLSearchParams(location.search).get('b1-presence'),
    navigation:performance.getEntriesByType('navigation')[0]?.type??null,
    probe:window.__b1LockProbe??null,release:typeof window.__b1ReleaseLock,
    mode:window.K5_SCHREIBZUGRIFF?.modus??null,loader:typeof APP_BEREIT,
    hidden:document.getElementById('gate-form')?.hidden??null,
    startError:document.getElementById('startfehler')?.textContent??null,
    reason:document.getElementById('gate-msg')?.textContent??null
   }));
   assert.deepEqual(observed,{fixture:'1',navigation:navType,
    probe:{requests:[{name:'shadow-terminal.fieldterminal.v1',mode:'shared',ifAvailable:true}],released:false},
    release:'function',mode:'wartet',loader:'undefined',hidden:true,startError:null,reason:''},
    'presence before lease: '+JSON.stringify({observed,errors}));
   assert.deepEqual(signals.slice(before),[{body:{op:'signal',name:'anwesend'},token}]);
   assert.equal(await p.evaluate(()=>typeof APP_BEREIT),'undefined','presence must not wait for lease/recovery/module load');
   assert.equal(await p.locator('#gate-form').isVisible(),false);
   await p.evaluate(()=>window.__b1ReleaseLock());
  };
  const login=async()=>{await p.goto(APP_STANDARD);await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');await p.click('#gate-go');await p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));};
  await login();
  const base=await p.evaluate(()=>{dispatch({type:'OZONE_ANGELEGT',ll:[52,13],name:'S2a Altprobe'});return {state:__raw('fieldterminal.v1'),profile:__raw('fieldterminal.v1.profil')};});
  assert.equal(JSON.parse(base.profile).v,1);
  const v3=JSON.stringify({...JSON.parse(base.profile),v:3});
  const k='fieldterminal.v1';
  for(const [profile,marker,k5,noLock,readFail] of [
   [base.profile,'{}',null,false,false],[v3,null,null,false,false],
   [v3,'{}','existing K5 journal',false,false],
   [base.profile,'',null,true,false],[v3,null,null,true,false],
   [base.profile,null,null,false,true],[base.profile,null,null,true,true]
  ]){
   await p.evaluate(({k,base,profile,marker,k5,noLock,readFail})=>{
    localStorage.setItem(k,base.state);localStorage.setItem(k+'.profil',profile);
    for(const [key,value] of [[k+'.bildmigration',marker],[k+'.geometrie-transaktion',k5]])if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
    sessionStorage.setItem('bild-no-lock',noLock?'1':'0');sessionStorage.setItem('bild-readfail',readFail?'1':'0');
   },{k,base,profile,marker,k5,noLock,readFail});
   // The first real blocked marker case also proves that the window
   // registers before the lease is released, both on entry and reload.
   if(marker==='{}'&&profile===base.profile){
    await presenceBeforeLoader(()=>p.goto(APP_STANDARD+'?b1-presence=1#db=38473.'+token,{waitUntil:'load'}),'navigate');
    await p.waitForFunction(()=>window.K5_SCHREIBZUGRIFF?.modus==='gesperrt');
    await presenceBeforeLoader(()=>p.reload({waitUntil:'load'}),'reload');
    await p.waitForFunction(()=>window.K5_SCHREIBZUGRIFF?.modus==='gesperrt');
    assert.deepEqual(signals,[{body:{op:'signal',name:'anwesend'},token},{body:{op:'signal',name:'anwesend'},token}]);
   }else await p.goto(APP_STANDARD);
   await p.waitForFunction(()=>window.K5_SCHREIBZUGRIFF?.modus==='gesperrt');
   const actual=await p.evaluate(k=>({state:__raw(k),profile:__raw(k+'.profil'),marker:__raw(k+'.bildmigration'),k5:__raw(k+'.geometrie-transaktion'),loader:typeof APP_BEREIT,hidden:document.getElementById('gate-form').hidden,reason:document.getElementById('gate-msg').textContent}),k);
   assert.deepEqual({state:actual.state,profile:actual.profile,marker:actual.marker,k5:actual.k5,loader:actual.loader,hidden:actual.hidden},{state:base.state,profile,marker,k5,loader:'undefined',hidden:true});
   assert.match(actual.reason,/Bildmigration oder Profilformat 3/);
   assert.equal(await p.locator('#gate-service').isVisible(),false);
   assert.equal(await p.locator('#gate-seq').isVisible(),false);
  }
  await p.evaluate(({k,base})=>{sessionStorage.removeItem('bild-no-lock');sessionStorage.removeItem('bild-readfail');localStorage.setItem(k,base.state);localStorage.setItem(k+'.profil',base.profile);localStorage.removeItem(k+'.bildmigration');localStorage.removeItem(k+'.geometrie-transaktion');},{k,base});
  await login();assert.equal(await p.evaluate(()=>K5_SCHREIBZUGRIFF.modus),'geteilt');
  assert.ok(await p.evaluate(()=>PROFIL.zonen.some(z=>z.name==='S2a Altprobe')));assert.deepEqual(errors,[]);
  console.log('S2a-0: marker/v3 preloader barrier, lockless fallback and unchanged legacy raw pair verified');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
