'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_PRODUCTION}=require('./_pfad');
async function main(){
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await b.newContext({viewport:{width:1200,height:800}});
  const p=await c.newPage(),videoRequests=[],errors=[];
  p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));
  await c.route(/^https?:/,r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='www.hamburg.de')videoRequests.push(u.href);
    return r.fulfill({status:404,headers:{'access-control-allow-origin':'*'}});
  });
  await p.goto(APP_PRODUCTION);
  await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');await p.click('#gate-go');
  await p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  assert.equal(await p.evaluate(()=>PROFIL.v),3);
  await p.evaluate(()=>{VIEW.karte.wetter=false;karteOnlineFreigabeWaehlen(false);Object.assign(VIEW.karte,{reiter:'karte',ansicht3d:false});});
  const nav=async modul=>{
    await p.evaluate(modul=>{window.__videoNav=Promise.resolve(dispatch({type:'NAVIGATION',modul}));},modul);
    await p.waitForFunction(modul=>{
      if(STATE.ui.modul===modul)return true;
      if(!window.__videoNavRetry)window.__videoNavRetry=Promise.resolve(dispatch({type:'NAVIGATION',modul})).finally(()=>{window.__videoNavRetry=null;});
      return false;
    },modul,{polling:200});
  };
  await nav('karte');await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready()&&!!$('k-v2-video'));
  const details=p.locator('#k-v2-video'),panel=p.locator('#k-v2-video-host section'),summary=details.locator('summary');
  const open=()=>p.click('#k-v2-video-open');
  assert.equal(await details.evaluate(el=>el.open),false);
  assert.equal(await panel.count(),0);assert.deepEqual(videoRequests,[]);
  await summary.click();await open();
  assert.equal(await panel.count(),0);assert.match(await p.locator('#k-v2-video-status').textContent(),/Onlinefreigabe/);
  await p.evaluate(()=>{karteOnlineFreigabeWaehlen(true);window.__videoAdapter=KARTE_V2_DEV.adapter();});
  await open();assert.equal(await panel.count(),1);
  assert.equal(await panel.locator('iframe').count(),0);
  assert.equal(await panel.locator('a').getAttribute('href'),'https://www.hamburg.de/tourismus/hamburg-erkunden/webcam/michel-339164');
  assert.equal(await panel.locator('a').getAttribute('rel'),'noopener noreferrer');
  await open();assert.equal(await panel.count(),1);
  assert.equal(await p.evaluate(()=>__videoAdapter===KARTE_V2_DEV.adapter()),true);
  assert.deepEqual(videoRequests,[]);
  await panel.getByRole('button',{name:'Schließen'}).click();assert.equal(await panel.count(),0);
  assert.equal(await p.locator('#k-v2-video-status').textContent(),'Quelle nicht geöffnet.');
  await open();await summary.click();await p.waitForFunction(()=>!$('k-v2-video-host').querySelector('section'));
  await summary.click();await open();
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(false));
  await p.waitForFunction(()=>!$('k-v2-video').open&&!$('k-v2-video-host').querySelector('section'));
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(true));
  assert.equal(await panel.count(),0,'no automatic reopen');
  await summary.click();await open();
  await p.evaluate(()=>renderModule());await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready()&&!!$('k-v2-video'));
  assert.equal(await panel.count(),0,'no player across full render');
  await summary.click();await open();assert.equal(await panel.count(),1);
  await nav('dossier');await p.waitForFunction(()=>!$('k-v2-video'));
  await nav('karte');await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready()&&!!$('k-v2-video'));
  assert.equal(await details.evaluate(el=>el.open),false);assert.equal(await panel.count(),0);
  assert.deepEqual(videoRequests,[]);assert.deepEqual(errors,[]);
  console.log('V0b GUI: production start, explicit selection, no network, singleton, close, revoke, render, navigation');
 }finally{await b.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
