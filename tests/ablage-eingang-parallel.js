'use strict';
/* S-Review1: two cooperating real file:// documents, actual date input,
   IndexedDB and localStorage. Deliberate overlap without timing guesses. */
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'shadow-inbox-'));
 let c;
 try{
  c=await chromium.launchPersistentContext(dir,{headless:true,reducedMotion:'reduce',viewport:{width:1400,height:1000}});
  await c.route(/^https?:/,r=>r.abort());
  const errors=[];
  async function start(p){
   await p.goto(APP_STANDARD);
   await p.fill('#gate-pw','pw-test-123');
   if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');
   await p.click('#gate-go');
   await p.click('#nav-akten');
   await p.waitForFunction(()=>PROFIL.v===1&&K5_SCHREIBZUGRIFF.modus==='geteilt'&&!AK_EINGANG.arbeit);
  }
  const p=c.pages()[0]||await c.newPage();p.on('pageerror',e=>errors.push(e.message));await start(p);
  const q=await c.newPage();q.on('pageerror',e=>errors.push(e.message));await start(q);
  const item=name=>({name,mimeType:'text/plain',buffer:Buffer.from('Bytes: '+name)});
  const choose=(page,name)=>page.locator('#ak-eingang-datei').setInputFiles(item(name));
  const idle=page=>page.waitForFunction(()=>!AK_EINGANG.arbeit);
  async function holdHash(page){
   await page.evaluate(()=>{
    const real=rchHash;
    window.__inboxEntered=false;
    const wait=new Promise(resolve=>window.__inboxRelease=resolve);
    rchHash=async blob=>{window.__inboxEntered=true;await wait;return real(blob);};
    window.__inboxRestore=()=>{rchHash=real;};
   });
  }
  async function overlap(first,second,n1,n2){
   await holdHash(first);
   await choose(first,n1);
   await first.waitForFunction(()=>window.__inboxEntered);
   await choose(second,n2);
   await second.waitForFunction(async()=>AK_EINGANG.arbeit&&(await navigator.locks.query()).pending.some(l=>l.name===AK_EINGANG_LOCK));
   await first.evaluate(()=>{window.__inboxRelease();window.__inboxRestore();});
   await Promise.all([idle(first),idle(second)]);
  }
  const verify=async(page,names)=>{
   const actual=await page.evaluate(async()=>{
    const rows=akEingangLesen(),blobs=await RIDB.schluessel();
    return {rows:await Promise.all(rows.map(async x=>{
      const b=await RIDB.get(x.anhang);
      return {name:x.dateiname,content:b&&await b.text(),hash:!!x.hash&&x.hash===await rchHash(b)};
    })),keys:rows.map(x=>x.anhang).sort(),blobs:blobs.sort()};
   });
   assert.deepEqual(actual.rows.map(x=>x.name).sort(),names.slice().sort());
   for(const x of actual.rows){assert.equal(x.content,'Bytes: '+x.name);assert.equal(x.hash,true);}
   assert.deepEqual(actual.keys,actual.blobs,'no lost reference or unexpected blob');
  };
  await overlap(p,q,'a.txt','b.txt');await verify(p,['a.txt','b.txt']);
  await overlap(q,p,'c.txt','d.txt');await verify(q,['a.txt','b.txt','c.txt','d.txt']);
  // A list-write failure under the lock must neither remove another entry
  // nor leave the next queued append based on a stale list.
  await p.evaluate(()=>{
   const real=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){if(k===AK_EINGANG_KEY)throw new DOMException('Quota','QuotaExceededError');return real.call(this,k,v);};
   window.__inboxSetRestore=()=>{Storage.prototype.setItem=real;};
  });
  await overlap(p,q,'quota.txt','e.txt');
  await p.evaluate(()=>window.__inboxSetRestore());
  const names=['a.txt','b.txt','c.txt','d.txt','e.txt'];
  await verify(q,names);
  // A queued request loses its admission even after the same page unlocks.
  await holdHash(p);await choose(p,'f.txt');await p.waitForFunction(()=>__inboxEntered);
  await choose(q,'revoked.txt');
  await q.waitForFunction(async()=>AK_EINGANG.arbeit&&(await navigator.locks.query()).pending.some(l=>l.name===AK_EINGANG_LOCK));
  await q.evaluate(()=>Zugang.sperren('Eingangsregression'));
  await q.fill('#gate-pw','pw-test-123');await q.click('#gate-go');
  await q.waitForFunction(()=>!document.body.classList.contains('locked'));
  await p.evaluate(()=>{__inboxRelease();__inboxRestore();});
  await Promise.all([idle(p),idle(q)]);
  names.push('f.txt');await verify(p,names);
  // Reload one page to obtain a current legacy profile snapshot. Assignment
  // uses that snapshot; an old item in the other page must never delete it.
  await start(q);
  const old=await p.evaluate(()=>akEingangLesen().find(x=>x.dateiname==='a.txt'));
  await q.evaluate(async row=>{
   const form={elements:{dossier:{value:'P-0004'},fall:{value:'__neu'},titel:{value:'Paralleltest'},notiz:{value:''},fundstelle:{value:''},ftTyp:{value:''}}};
   await akEingangZuordnen(row,form);
  },old);
  assert.equal(await q.evaluate(k=>PROFIL.recherche.fassungen.some(f=>f.anhang===k),old.anhang),true,'confirmed assignment');
  await p.evaluate(row=>akEingangLoeschen(row),old);
  assert.equal(await p.evaluate(async k=>(await RIDB.get(k))?.size>0,old.anhang),true,'stale deletion must preserve assigned bytes');
  assert.equal(await p.evaluate(k=>akEingangSichtbar(akEingangLesen()).some(f=>f.anhang===k),old.anhang),false);
  await p.close();await start(q);
  const rest=await q.evaluate(()=>akEingangSichtbar(akEingangLesen()).map(x=>x.dateiname).sort());
  assert.deepEqual(rest,names.filter(x=>x!=='a.txt').sort());
  assert.equal(await q.evaluate(async k=>await (await RIDB.get(k)).text(),old.anhang),'Bytes: a.txt');
  assert.deepEqual(errors,[]);
  console.log('OK: shared-v1 inbox, two real tabs, overlap in both orders, quota rollback, revoked request, stale delete, restart and byte/hash readback');
 }finally{if(c)await c.close();await fs.rm(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
