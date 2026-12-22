'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_PRODUCTION}=require('./_pfad');
// 32x32 blue synthetic VP8 WebM, 1s, generated offline; no real media in CI.
const clip=Buffer.from('GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAJdEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggJH7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAj0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIA20eryR9qUacgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QL68IA4JCwgSC6gSCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WIA20eryR9qUZnyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAxLjAwMDAwMDAwMAAfQ7Z1QJ7ngQCjvYEAAIDQAgCdASogACAAAEcIhYWIhYSIAgICdaoD+AIIIQg9AP7/TRL//FhX8WFfxYV/8WFf/PzO7cX85gCjlYEAyACxAQAFEKwAGAAYWC/0AAhwAKOVgQGQALEBAAUQrAAYABhYL/QACHAAo5WBAlgAsQEABRCsABgAGFgv9AAIcACjlYEDIACxAQAFEKwAGAAYWC/0AAhwABxTu2uRu4+zgQC3iveBAfGCAaPwgQM=','base64');
const mediaUrl='https://developer.mozilla.org/shared-assets/videos/flower.webm';
const sourceUrl='https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video';
const archiveUrl='https://upload.wikimedia.org/wikipedia/commons/9/98/DreibornerHochfl%C3%A4cheSchafherde.webm';
const archiveSource='https://commons.wikimedia.org/wiki/File:DreibornerHochfl%C3%A4cheSchafherde.webm';
const berlinUrl='https://upload.wikimedia.org/wikipedia/commons/a/ab/Berlin-Zehlendorf_Schweizerhofpark.webm';
const berlinSource='https://commons.wikimedia.org/wiki/File:Berlin-Zehlendorf_Schweizerhofpark.webm';
async function main(){
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await b.newContext({viewport:{width:1200,height:800}});
  const p=await c.newPage(),videoRequests=[],errors=[],liveRequests=[],archiveRequests=[];let mediaFailure=false;
  const bridgePort=49161, playerUrl='http://127.0.0.1:49162/player/'+'p'.repeat(32);
  const ytUrl='https://www.youtube-nocookie.com/embed/1NnJYU17ulc?autoplay=1';
  const extra={sen:{url:'http://127.0.0.1:49162/player/'+'s'.repeat(32),yt:'https://www.youtube-nocookie.com/embed/fO9e9jnhYK8?autoplay=1'},kilauea:{url:'http://127.0.0.1:49162/player/'+'k'.repeat(32),yt:'https://www.youtube-nocookie.com/embed/HggWKlZv9yk?autoplay=1'},'kilauea-v2':{url:'http://127.0.0.1:49162/player/'+'v'.repeat(32),yt:'https://www.youtube-nocookie.com/embed/JH8npQ8FhjA?autoplay=1'}};
  p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));
  await c.route(/^https?:/,r=>{
    const u=new URL(r.request().url());
    if(u.href==='http://127.0.0.1:'+bridgePort+'/db'){
      const h={'access-control-allow-origin':'null','access-control-allow-methods':'POST','access-control-allow-headers':'Content-Type, X-Shadow-Token','access-control-allow-private-network':'true'};
      if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:h});
      const data=r.request().postDataJSON();
      if(data?.op==='video-player'){const e=extra[data.source];liveRequests.push(e?'bridge:'+data.source:'bridge');return r.fulfill({status:200,headers:h,json:{ok:true,url:e?e.url:playerUrl}});}
      return r.fulfill({status:200,headers:h,json:{ok:true}});
    }
    if(u.href===playerUrl){liveRequests.push('local');return r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><iframe title="fixture" src="'+ytUrl+'" allow="autoplay"></iframe>'});}
    if(u.href===ytUrl){liveRequests.push('youtube');return r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><p>isolated player fixture</p>'});}
    for(const [key,e] of Object.entries(extra)){
      if(u.href===e.url){liveRequests.push('local:'+key);return r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><iframe src="'+e.yt+'" allow="autoplay"></iframe>'});}
      if(u.href===e.yt){liveRequests.push('youtube:'+key);return r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><p>'+key+' fixture</p>'});}
    }
    if(u.href===archiveUrl||u.href===berlinUrl){archiveRequests.push(u.href);return r.fulfill({status:200,body:clip,contentType:'video/webm',headers:{'cache-control':'no-store'}});}
    if(u.hostname==='commons.wikimedia.org'||u.hostname==='upload.wikimedia.org'){archiveRequests.push(u.href);return r.abort();}
    if(u.href===mediaUrl){
      videoRequests.push(u.href);
      if(mediaFailure)return r.abort('failed');
      return r.fulfill({status:200,body:clip,contentType:'video/webm',headers:{'cache-control':'no-store'}});
    }
    if(u.hostname==='developer.mozilla.org'||u.hostname==='www.usgs.gov'||u.hostname==='usgs-ocapsv2-public-input-media.s3.us-west-2.amazonaws.com')videoRequests.push(u.href);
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
  const details=p.locator('#k-v2-video'),panel=p.locator('#k-v2-video-host section'),summary=details.locator(':scope > summary');
  const diagnose=p.locator('#k-v2-video-diagnose');
  const open=async()=>{if(!await diagnose.evaluate(el=>el.open))await diagnose.locator(':scope > summary').click();await p.click('#k-v2-video-open');};
  assert.equal(await details.evaluate(el=>el.open),false);
  assert.equal(await panel.count(),0);assert.deepEqual(videoRequests,[]);
  const mapSize=await p.locator('#k-v2-map').boundingBox();
  const initialScroll=await p.evaluate(()=>({x:window.scrollX,y:window.scrollY}));
  await summary.click();
  await p.waitForFunction(()=>{const d=$('k-v2-video-dock');return d.style.maxHeight.includes('px')&&d.getBoundingClientRect().bottom<=window.innerHeight;});
  assert.equal(await p.locator('#k-v2-video-live-status').textContent(),'BEREIT');
  assert.equal(await p.locator('#k-v2-video-name').textContent(),'ORBITAL-01 / ISS');
  assert.match(await diagnose.textContent(),/Quelle: NASA \/ ISS · YouTube/);
  assert.ok(await p.locator('#k-v2-video-live-stop').isDisabled());
  assert.deepEqual(liveRequests,[]);
  assert.equal(await p.locator('#k-v2-video-dock').isVisible(),true);
  assert.equal(await summary.locator('svg').count(),1);
  assert.deepEqual(await details.locator('[data-video-category]').allTextContents(),['ORBITAL · 2','TERRA · 2','CAM · 1']);
  assert.match(await p.locator('#k-v2-video-cam').textContent(),/VIS-CAM-001 · Lokale Aufzeichnung/);
  assert.equal(await p.locator('#k-v2-video-provider-note').isVisible(),false);
  assert.equal(await diagnose.locator('#k-v2-video-provider-note a').count(),2);
  assert.equal(await p.locator('#k-v2-video-category-terra').locator('#k-v2-video-archive-open,#k-v2-video-berlin-open').count(),0);
  assert.equal(await p.locator('#k-v2-video-archive-open').isVisible(),false);
  for(const name of ['orbital','terra','cam']){
    const group=p.locator('#k-v2-video-category-'+name),head=group.locator(':scope > summary');
    assert.equal(await group.evaluate(e=>e.open),true);await head.click();
    assert.equal(await group.evaluate(e=>e.open),false);await head.click();
    assert.equal(await group.evaluate(e=>e.open),true);
  }
  const search=p.locator('#k-v2-video-search'),clearSearch=p.locator('#k-v2-video-search-clear');
  const terraGroup=p.locator('#k-v2-video-category-terra');
  await terraGroup.locator(':scope > summary').click();
  await search.fill('kilauea');
  assert.ok(await p.locator('#k-v2-video-kilauea-open').isVisible(),'accent-insensitive search opens matching group');
  assert.ok(await p.locator('#k-v2-video-kilauea-v2-open').isVisible());
  assert.equal(await p.locator('#k-v2-video-kilauea-v2-open').textContent(),'Wiedergabe prüfen');
  await search.fill('VIS-LIVE-004');
  assert.ok(await p.locator('#k-v2-video-kilauea-v2-open').isVisible());
  assert.equal(await p.locator('#k-v2-video-kilauea-open').isVisible(),false);
  assert.equal(await p.locator('#k-v2-video-sen-open').isVisible(),false);
  assert.equal(await p.locator('#k-v2-video-cam-open').isVisible(),false);
  await search.fill('VIS-ORB-002');
  assert.ok(await p.locator('#k-v2-video-sen-open').isVisible());
  assert.equal(await p.locator('#k-v2-video-live-open').isVisible(),false);
  await search.fill('Eifel');
  assert.ok(await p.locator('#k-v2-video-search-empty').isVisible(),'historical media excluded from regular search');
  assert.ok(await diagnose.locator(':scope > summary').isVisible(),'diagnosis always reachable');
  await clearSearch.click();
  assert.equal(await terraGroup.evaluate(e=>e.open),false,'clear restores previous category expansion');
  await terraGroup.locator(':scope > summary').click();
  assert.deepEqual(await details.locator('[data-video-category]').allTextContents(),['ORBITAL · 2','TERRA · 2','CAM · 1']);
  assert.deepEqual(liveRequests,[]);assert.deepEqual(archiveRequests,[]);
  assert.match(await details.textContent(),/VIS-ORB-001 · Orbital · Livekanal/);
  assert.equal(await p.locator('#k-v2-video-size').getAttribute('aria-pressed'),'false');
  const dockLayout=await p.evaluate(()=>{const d=$('k-v2-video-dock'),c=$('k-v2-video-catalog');return {scroll:{x:window.scrollX,y:window.scrollY},bottom:d.getBoundingClientRect().bottom,viewport:window.innerHeight,maxHeight:d.style.maxHeight,catalogHeight:c.clientHeight,catalogScrollHeight:c.scrollHeight};});
  assert.ok(dockLayout.bottom<=dockLayout.viewport,'expanded catalog stays inside viewport: '+JSON.stringify(dockLayout));
  assert.deepEqual(dockLayout.scroll,initialScroll,'catalog interactions must not scroll the page: '+JSON.stringify(dockLayout));
  assert.deepEqual(await p.locator('#k-v2-map').boundingBox(),mapSize,'dock does not resize or move map: '+JSON.stringify(dockLayout));
  assert.equal(await panel.count(),0);assert.deepEqual(videoRequests,[]);
  await open();
  assert.equal(await panel.count(),0);assert.match(await p.locator('#k-v2-video-status').textContent(),/Onlinefreigabe/);
  await p.evaluate(()=>{karteOnlineFreigabeWaehlen(true);window.__videoAdapter=KARTE_V2_DEV.adapter();});
  await open();assert.equal(await panel.count(),1);
  assert.equal(await panel.locator('iframe').count(),0);
  assert.equal(await panel.locator('a').getAttribute('href'),sourceUrl);
  assert.equal(await panel.locator('video').getAttribute('src'),mediaUrl);
  assert.match(await details.textContent(),/TESTMEDIUM · WEBM/);
  assert.equal(await panel.locator('video').count(),1);
  assert.equal(await panel.locator('a').getAttribute('rel'),'noopener noreferrer');
  await open();assert.equal(await panel.count(),1);
  assert.equal(await p.evaluate(()=>__videoAdapter===KARTE_V2_DEV.adapter()),true);
  // Native playback must decode a real media fixture, not merely mount DOM.
  await panel.getByRole('button',{name:'Abspielen / erneut versuchen'}).click();
  await p.waitForFunction(()=>{const v=$('k-v2-video-host').querySelector('video');return v?.videoWidth===32&&v.videoHeight===32&&v.currentTime>0;});
  assert.ok(videoRequests.length>0&&videoRequests.every(u=>u===mediaUrl));
  await p.evaluate(()=>{window.__closedVideo=$('k-v2-video-host').querySelector('video');});
  await panel.getByRole('button',{name:'Schließen'}).click();assert.equal(await panel.count(),0);
  assert.equal(await p.locator('#k-v2-video-status').textContent(),'Bereit');
  assert.ok(await p.evaluate(()=>__closedVideo.paused&&!__closedVideo.hasAttribute('src')&&!__closedVideo.isConnected));
  // Negative case: real browser request failure, terminal status must survive pause.
  mediaFailure=true;await open();
  await panel.getByRole('button',{name:'Abspielen / erneut versuchen'}).click();
  await p.waitForFunction(()=>/\(E[1-4]\)|Wiedergabestart fehlgeschlagen/.test($('k-v2-video-host').querySelector('output')?.textContent||''));
  const failure=await panel.locator('output').textContent();
  await panel.locator('video').evaluate(v=>{v.pause();v.dispatchEvent(new Event('pause'));});
  assert.equal(await panel.locator('output').textContent(),failure,'failure cannot be masked by pause');
  mediaFailure=false;
  await panel.getByRole('button',{name:'Abspielen / erneut versuchen'}).click();
  await p.waitForFunction(()=>{const v=$('k-v2-video-host').querySelector('video');return v?.videoWidth===32&&v.currentTime>0;});
  await summary.click();await p.waitForFunction(()=>!$('k-v2-video-host').querySelector('section'));
  await summary.click();await open();
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(false));
  await p.waitForFunction(()=>!$('k-v2-video').open&&!$('k-v2-video-host').querySelector('section'));
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(true));
  assert.equal(await panel.count(),0,'no automatic reopen');
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(false));
  await summary.click();
  if(!await diagnose.evaluate(el=>el.open))await diagnose.locator(':scope > summary').click();
  const beforeLocal=videoRequests.length;
  await p.click('#k-v2-video-test');
  assert.equal(await panel.locator('a').count(),0);
  await panel.getByRole('button',{name:'Abspielen / erneut versuchen'}).click();
  await p.waitForFunction(()=>{const v=$('k-v2-video-host').querySelector('video');return v?.videoWidth===32&&v.currentTime>0;});
  assert.equal(videoRequests.length,beforeLocal,'local diagnostic requires no provider request');
  // MP4 is a separate codec/container probe. Some CI Chromium builds do
  // not provide H.264; only assert decoding when support is advertised.
  const mp4Supported=await p.evaluate(()=>document.createElement('video').canPlayType('video/mp4; codecs="avc1.42C00A"')!=='');
  await p.click('#k-v2-video-test-mp4');
  assert.equal(await panel.locator('video').count(),1);
  assert.match(await panel.locator('video').getAttribute('src'),/^data:video\/mp4;base64,/);
  if(mp4Supported){
    await panel.getByRole('button',{name:'Abspielen / erneut versuchen'}).click();
    await p.waitForFunction(()=>{const v=$('k-v2-video-host').querySelector('video');return v?.videoWidth===32&&v.currentTime>0;});
  }
  console.log('V0d MP4 diagnostic: '+(mp4Supported?'decoded':'codec not advertised in CI'));
  assert.equal(videoRequests.length,beforeLocal,'MP4 diagnostic also offline');
  await p.click('#k-v2-video-dock-close');await p.waitForFunction(()=>!$('k-v2-video').open&&!$('k-v2-video-host').querySelector('section'));
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(true));
  await summary.click();await open();
  await p.evaluate(()=>renderModule());await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready()&&!!$('k-v2-video'));
  assert.equal(await panel.count(),0,'no player across full render');
  await summary.click();await open();assert.equal(await panel.count(),1);
  await nav('dossier');await p.waitForFunction(()=>!$('k-v2-video'));
  await nav('karte');await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready()&&!!$('k-v2-video'));
  assert.equal(await details.evaluate(el=>el.open),false);assert.equal(await panel.count(),0);
  assert.ok(videoRequests.every(u=>u===mediaUrl));
  // One explicit source action, no checkbox or intermediate provider dialog.
  await summary.click();
  await p.click('#k-v2-video-live-open');
  assert.match(await p.locator('#k-v2-video-status').textContent(),/Terminalstart mit Python/);
  assert.deepEqual(liveRequests,[]);
  await p.evaluate(port=>{history.replaceState(null,'','#db='+port+'.'+'x'.repeat(43));},bridgePort);
  await p.click('#k-v2-video-live-open');
  const live=p.locator('#k-v2-video-live-frame');
  await p.waitForFunction(url=>$('k-v2-video-live-frame')?.getAttribute('src')===url,playerUrl);
  await p.frameLocator('#k-v2-video-live-frame').frameLocator('iframe').getByText('isolated player fixture').waitFor();
  assert.deepEqual(liveRequests,['bridge','local','youtube']);
  const size=p.locator('#k-v2-video-size'),dock=p.locator('#k-v2-video-dock');
  const normalWidth=(await dock.boundingBox()).width,frameMap=await p.locator('#k-v2-map').boundingBox();
  await live.evaluate(f=>{window.__sameLiveFrame=f;});
  await size.click();
  assert.equal(await size.getAttribute('aria-pressed'),'true');
  assert.ok((await dock.boundingBox()).width>normalWidth,'expanded dock must actually grow at test viewport');
  assert.deepEqual(await p.locator('#k-v2-map').boundingBox(),frameMap);
  assert.ok(await live.evaluate(f=>f===window.__sameLiveFrame),'resize must preserve iframe identity');
  assert.equal(await live.getAttribute('src'),playerUrl);
  await size.click();
  assert.equal(await size.getAttribute('aria-pressed'),'false');
  assert.equal((await dock.boundingBox()).width,normalWidth);
  assert.ok(await live.evaluate(f=>f===window.__sameLiveFrame));
  assert.deepEqual(liveRequests,['bridge','local','youtube'],'resizing must not reconnect');
  assert.equal(await live.getAttribute('referrerpolicy'),'no-referrer');
  assert.match(await live.getAttribute('sandbox'),/allow-same-origin/);
  assert.equal(await p.locator('#k-v2-video-live-status').textContent(),'PLAYER OFFEN');
  assert.equal(await p.locator('#k-v2-video-live-open').getAttribute('aria-disabled'),'true');
  assert.ok(!await p.locator('#k-v2-video-live-stop').isDisabled());
  await p.locator('#k-v2-video-live-open').evaluate(b=>b.click());
  assert.deepEqual(liveRequests,['bridge','local','youtube']);
  await p.click('#k-v2-video-live-stop');assert.equal(await live.count(),0);
  assert.equal(await p.locator('#k-v2-video-live-status').textContent(),'BEREIT');
  assert.ok(await p.locator('#k-v2-video-live-stop').isDisabled());
  await p.click('#k-v2-video-live-open');
  await p.waitForFunction(url=>$('k-v2-video-live-frame')?.getAttribute('src')===url,playerUrl);
  await size.click();
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(false));
  await p.waitForFunction(()=>!$('k-v2-video').open&&!$('k-v2-video-live-frame')&&$('k-v2-video-size').getAttribute('aria-pressed')==='false');
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(true));
  assert.equal(await live.count(),0);
  assert.deepEqual(archiveRequests,[],'no archive requests during ordinary map/player use');
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(false));
  await summary.click();
  if(!await diagnose.evaluate(el=>el.open))await diagnose.locator(':scope > summary').click();
  const legacy=p.locator('#k-v2-video-legacy');
  if(!await legacy.evaluate(el=>el.open))await legacy.locator(':scope > summary').click();
  assert.ok(await p.locator('#k-v2-video-provider-note').isVisible());
  const archive=p.locator('#k-v2-video-archive'),archiveOpen=p.locator('#k-v2-video-archive-open');
  assert.match(await archive.textContent(),/VIS-ARC-001 · Aufzeichnung · 15.05.2013/);
  assert.match(await archive.textContent(),/ACBahn/);
  assert.equal(await archive.getByText('CC BY 3.0',{exact:true}).getAttribute('href'),'https://creativecommons.org/licenses/by/3.0/');
  assert.equal(await archive.getByText('Originalquelle',{exact:true}).getAttribute('href'),archiveSource);
  const berlin=p.locator('#k-v2-video-berlin'),berlinOpen=p.locator('#k-v2-video-berlin-open');
  assert.match(await berlin.textContent(),/VIS-ARC-002 · Aufzeichnung · 07.10.2014/);
  assert.equal(await berlinOpen.textContent(),'Aufzeichnung öffnen');
  assert.match(await berlin.textContent(),/Assenmacher/);
  assert.equal(await berlin.getByText('CC BY-SA 4.0',{exact:true}).getAttribute('href'),'https://creativecommons.org/licenses/by-sa/4.0/');
  assert.equal(await berlin.getByText('Originalquelle',{exact:true}).getAttribute('href'),berlinSource);
  await berlinOpen.click();assert.equal(await panel.count(),0);assert.deepEqual(archiveRequests,[]);
  await archiveOpen.click();assert.equal(await panel.count(),0);assert.deepEqual(archiveRequests,[]);
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(true));
  // Explicit source action starts recorded media; no second click.
  await archiveOpen.click();
  assert.equal(await panel.locator('video').getAttribute('src'),archiveUrl);
  assert.equal(await panel.locator('a').getAttribute('href'),archiveSource);
  await p.waitForFunction(()=>{const v=$('k-v2-video-host').querySelector('video');return v?.videoWidth===32&&v.currentTime>0;});
  const directRetry=panel.locator('button').filter({hasText:'Abspielen / erneut versuchen'});
  assert.equal(await directRetry.count(),1);
  assert.equal(await directRetry.evaluate(el=>el.hidden),true);
  assert.equal(await directRetry.isVisible(),false);
  await panel.getByRole('button',{name:'Schließen'}).click();
  // Force a browser-policy rejection once; native retry must be recoverable.
  await p.evaluate(()=>{window.__originalMediaPlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){return Promise.reject(new DOMException('fixture','NotAllowedError'));};});
  await archiveOpen.click();
  await p.waitForFunction(()=>/vom Browser blockiert/.test($('k-v2-video-host').querySelector('output')?.textContent||''));
  await p.evaluate(()=>{HTMLMediaElement.prototype.play=window.__originalMediaPlay;delete window.__originalMediaPlay;});
  const retry=panel.getByRole('button',{name:'Abspielen / erneut versuchen'});
  assert.ok(await retry.isVisible());
  await retry.click();
  await p.waitForFunction(()=>{const v=$('k-v2-video-host').querySelector('video');return v?.videoWidth===32&&v.currentTime>0;});
  assert.ok(archiveRequests.length>0&&archiveRequests.every(u=>u===archiveUrl));
  await panel.locator('video').evaluate(v=>{window.__eifelVideo=v;});
  await berlinOpen.click();
  assert.equal(await panel.count(),1);
  assert.equal(await panel.locator('video').getAttribute('src'),berlinUrl);
  assert.equal(await panel.locator('a').getAttribute('href'),berlinSource);
  assert.ok(await p.evaluate(()=>__eifelVideo.paused&&!__eifelVideo.hasAttribute('src')&&!__eifelVideo.isConnected));
  await p.waitForFunction(()=>{const v=$('k-v2-video-host').querySelector('video');return v?.videoWidth===32&&v.currentTime>0;});
  // Active native player appears before the growing source catalog.
  assert.ok(await p.evaluate(()=>{const d=$('k-v2-video-dock').getBoundingClientRect(),v=$('k-v2-video-host').querySelector('video').getBoundingClientRect();return v.top>=d.top&&v.bottom<=d.bottom+1;}));
  const repeat=panel.getByRole('button',{name:'Wiederholen: aus'});
  await repeat.click();assert.equal(await panel.locator('video').evaluate(v=>v.loop),true);
  assert.match(await panel.locator('output').textContent(),/Aufzeichnung.*Schleife/);
  await panel.getByRole('button',{name:'Wiederholen: an'}).click();assert.equal(await panel.locator('video').evaluate(v=>v.loop),false);
  assert.ok(archiveRequests.includes(berlinUrl));
  assert.ok(archiveRequests.every(u=>u===archiveUrl||u===berlinUrl));
  await panel.locator('video').evaluate(v=>{window.__archiveVideo=v;});
  await p.click('#k-v2-video-live-open');
  await p.waitForFunction(url=>$('k-v2-video-live-frame')?.getAttribute('src')===url,playerUrl);
  assert.equal(await panel.count(),0);
  assert.ok(await p.evaluate(()=>__archiveVideo.paused&&!__archiveVideo.hasAttribute('src')&&!__archiveVideo.isConnected));
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(false));
  await p.waitForFunction(()=>!$('k-v2-video').open&&!$('k-v2-video-live-frame'));
  // Multiple fixed live sources, one active player and per-source status.
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(true));await summary.click();
  const beforeExtra=liveRequests.length;
  await p.click('#k-v2-video-sen-open');
  await p.frameLocator('#k-v2-video-live-frame').frameLocator('iframe').getByText('sen fixture').waitFor();
  assert.equal(await live.getAttribute('src'),extra.sen.url);
  assert.equal(await p.locator('#k-v2-video-sen-status').textContent(),'PLAYER OFFEN');
  assert.ok(await live.evaluate(f=>{const d=document.getElementById('k-v2-video-dock').getBoundingClientRect(),r=f.getBoundingClientRect();return r.top>=d.top&&r.bottom<=d.bottom+1;}));
  await live.evaluate(f=>{window.__senFrame=f;});
  const orbitalGroup=p.locator('#k-v2-video-category-orbital');
  const countBeforeCollapse=liveRequests.length;
  await search.fill('CAM');
  assert.equal(await p.locator('#k-v2-video-sen-open').isVisible(),false);
  assert.ok(await live.evaluate(f=>f===window.__senFrame&&f.isConnected),'search preserves active frame');
  assert.equal(liveRequests.length,countBeforeCollapse,'search does not reconnect');
  await clearSearch.click();
  await orbitalGroup.locator(':scope > summary').click();
  assert.equal(await orbitalGroup.evaluate(e=>e.open),false);
  assert.ok(await live.evaluate(f=>f===window.__senFrame&&f.isConnected));
  assert.equal(liveRequests.length,countBeforeCollapse);
  await orbitalGroup.locator(':scope > summary').click();
  assert.equal(await orbitalGroup.evaluate(e=>e.open),true);
  const catalog=p.locator('#k-v2-video-catalog'),kilauea=p.locator('#k-v2-video-kilauea-open');
  await kilauea.scrollIntoViewIfNeeded();
  assert.ok(await catalog.evaluate(el=>el.scrollHeight>el.clientHeight&&el.contains($('k-v2-video-kilauea-open'))),'catalog scrolls independently');
  assert.ok(await live.evaluate(f=>{const d=$('k-v2-video-dock').getBoundingClientRect(),r=f.getBoundingClientRect();return r.top>=d.top&&r.bottom<=d.bottom+1;}),'scrolling catalog keeps the active frame visible');
  await p.evaluate(()=>{window.__videoClickTrace=[];for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,e=>window.__videoClickTrace.push({type,id:e.target?.id,tag:e.target?.tagName}),{capture:true});});
  try{
    await kilauea.click();
    await p.waitForFunction(url=>$('k-v2-video-live-frame')?.getAttribute('src')===url,extra.kilauea.url);
    await p.frameLocator('#k-v2-video-live-frame').frameLocator('iframe').getByText('kilauea fixture').waitFor();
  }catch(e){
    console.error('Kilauea switch diagnostic',JSON.stringify({requests:liveRequests.slice(beforeExtra),errors,dom:await p.evaluate(()=>{
      const f=$('k-v2-video-live-frame'),d=$('k-v2-video-dock');
      return {status:$('k-v2-video-status')?.textContent,src:f?.getAttribute('src'),frame:f?.getBoundingClientRect().toJSON(),dock:d?.getBoundingClientRect().toJSON(),scrollTop:d?.scrollTop,catalogScroll:$('k-v2-video-catalog')?.scrollTop,clicks:window.__videoClickTrace,active:document.activeElement?.id,visibility:document.visibilityState};
    })}));throw e;
  }
  assert.equal(await live.count(),1);assert.equal(await live.getAttribute('src'),extra.kilauea.url);
  assert.ok(await p.evaluate(()=>!__senFrame.isConnected));
  assert.equal(await p.locator('#k-v2-video-sen-status').textContent(),'BEREIT');
  assert.equal(await p.locator('#k-v2-video-kilauea-status').textContent(),'PLAYER OFFEN');
  assert.deepEqual(liveRequests.slice(beforeExtra),['bridge:sen','local:sen','youtube:sen','bridge:kilauea','local:kilauea','youtube:kilauea']);
  await live.evaluate(f=>{window.__v1Frame=f;});
  await search.fill('VIS-LIVE-004');
  await p.locator('#k-v2-video-kilauea-v2-open').click();
  await p.waitForFunction(url=>$('k-v2-video-live-frame')?.getAttribute('src')===url,extra['kilauea-v2'].url);
  await p.frameLocator('#k-v2-video-live-frame').frameLocator('iframe').getByText('kilauea-v2 fixture').waitFor();
  assert.equal(await live.count(),1);
  assert.ok(await p.evaluate(()=>!__v1Frame.isConnected));
  assert.equal(await p.locator('#k-v2-video-kilauea-status').textContent(),'BEREIT');
  assert.equal(await p.locator('#k-v2-video-kilauea-v2-status').textContent(),'PLAYER OFFEN');
  assert.deepEqual(liveRequests.slice(beforeExtra),['bridge:sen','local:sen','youtube:sen','bridge:kilauea','local:kilauea','youtube:kilauea','bridge:kilauea-v2','local:kilauea-v2','youtube:kilauea-v2']);
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(false));
  await p.waitForFunction(()=>!$('k-v2-video').open&&!$('k-v2-video-live-frame'));
  // Historical markers retired; no qualified live regional marker yet.
  const legend=p.locator('#k-v2-legende'),layer=p.locator('#k-v2-video-layer'),marker=p.locator('#k-v2-video-marker-terra'),berlinMarker=p.locator('#k-v2-video-marker-berlin');
  const beforeSource=archiveRequests.length,beforeLive=liveRequests.length;
  if(!await legend.evaluate(e=>e.open))await legend.locator(':scope > summary').click();
  assert.equal(await layer.isChecked(),false);assert.ok(await layer.isDisabled());
  assert.equal(await marker.count(),0);assert.equal(await berlinMarker.count(),0);
  await p.evaluate(()=>KARTE_V2_DEV.kameraSetzen(50.56,6.42,10));
  await p.evaluate(()=>{const e=$('k-v2-video-layer');e.checked=true;e.dispatchEvent(new Event('change'));});
  assert.equal(await layer.isChecked(),false);assert.equal(await marker.count(),0);assert.equal(await berlinMarker.count(),0);
  await nav('dossier');await nav('karte');await p.waitForFunction(()=>KARTE_V2_DEV.adapter()?.ready()&&!!$('k-v2-video'));
  assert.equal(await layer.isChecked(),false);assert.ok(await layer.isDisabled());
  assert.equal(await marker.count(),0);assert.equal(await berlinMarker.count(),0);
  assert.equal(archiveRequests.length,beforeSource);assert.equal(liveRequests.length,beforeLive);
  // Fixed local scenario, no geographical camera or external connection.
  await p.evaluate(()=>karteOnlineFreigabeWaehlen(false));
  await summary.click();
  const camMap=p.locator('#k-v2-video-scenario-map'),camSymbol=p.locator('#k-v2-video-cam-symbol');
  await camMap.locator(':scope > summary').click();
  // Decision 08.12./22.12.2026: no simulation/fiction labels anywhere in the
  // console, including attributes; the documentation states what is staged.
  const hinweise=()=>details.evaluate(e=>[e.textContent,...[...e.querySelectorAll('*')].flatMap(x=>['title','aria-label','placeholder','data-video-entry'].map(a=>x.getAttribute(a)||''))].filter(t=>/simul|fiktiv|synthet|inszen|szenario/i.test(t)));
  assert.deepEqual(await hinweise(),[]);
  // Existing map provider work may be draining; assert scenario emits no media or external URL.
  const sourceBefore=archiveRequests.length,liveBefore=liveRequests.length,videoBefore=videoRequests.length;
  await camSymbol.click();
  const sim=panel.locator('video');
  await p.waitForFunction(()=>{const v=$('k-v2-video-host').querySelector('video');return v?.videoWidth===192&&v.videoHeight===108&&v.currentTime>0;});
  assert.match(await sim.getAttribute('src'),/^data:video\/webm;base64,/);
  assert.match(await panel.locator('output').textContent(),/^Lokal.*Schleife/);
  assert.equal(await panel.getAttribute('data-presentation'),'cam');
  assert.deepEqual(await sim.evaluate(v=>({controls:v.controls,loop:v.loop,muted:v.muted})),{controls:false,loop:true,muted:true});
  assert.equal(await panel.locator('h3').textContent(),'CAM-01 / INNENHOF');assert.deepEqual(await hinweise(),[]);
  assert.doesNotMatch(await details.textContent(),/CAM-01[^·]*LIVE/i);
  await panel.getByRole('button',{name:'Pause',exact:true}).click();
  assert.ok(await sim.evaluate(v=>v.paused));
  await panel.getByRole('button',{name:'Fortsetzen',exact:true}).click();
  await p.waitForFunction(()=>!$('k-v2-video-host').querySelector('video').paused);
  assert.equal(await panel.locator('a').count(),0);
  assert.equal(await live.count(),0);
  await sim.evaluate(v=>{window.__simVideo=v;});
  await p.click('#k-v2-video-cam-open');assert.ok(await sim.evaluate(v=>v===window.__simVideo));
  // Seek near the end and observe a real native loop, not a new player.
  await sim.evaluate(v=>{v.currentTime=v.duration-.15;});
  await p.waitForFunction(()=>{const v=$('k-v2-video-host').querySelector('video');return v&&v===window.__simVideo&&!v.paused&&!v.ended&&v.currentTime<1;});
  await nav('dossier');await p.waitForFunction(()=>!$('k-v2-video'));
  assert.ok(await p.evaluate(()=>__simVideo.paused&&!__simVideo.hasAttribute('src')&&!__simVideo.isConnected));
  assert.equal(archiveRequests.length,sourceBefore);assert.equal(liveRequests.length,liveBefore);assert.equal(videoRequests.length,videoBefore);
  assert.deepEqual(errors,[]);
  console.log('V0c GUI: production start, actual decoded media fixture, explicit selection, singleton, close, revoke, render, navigation');
 }finally{await b.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
