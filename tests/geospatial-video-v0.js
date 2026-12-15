'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {create,createLive}=require('../video-v0.js');
const origin='https://video-v0.invalid',a={id:'CAM-A',name:'<img src=x>',mode:'embed',sourceUrl:origin+'/source/a',embedUrl:origin+'/embed/a'};
const cfg={host:{ownerDocument:{}},sources:[a],origins:[origin],permitted:()=>true};
for(const url of ['http://video-v0.invalid/embed/a','https://evil.invalid/embed/a','https://u@video-v0.invalid/embed/a','https://video-v0.invalid:444/embed/a',origin+'/embed/a#x',origin+'/x/../embed/a']){
  assert.throws(()=>create({...cfg,sources:[{...a,embedUrl:url}]}));
}
assert.throws(()=>create({...cfg,sources:[a,a]}));
assert.throws(()=>create({...cfg,sources:[{...a,mode:'external'}]}));
const recorded={id:'CAM-R',name:'Recorded nature clip',mode:'recorded',sourceUrl:origin+'/source/r',mediaUrl:origin+'/clip.webm'};
assert.doesNotThrow(()=>create({...cfg,sources:[recorded]}));
const diagnostic={id:'CAM-TEST',name:'Offline diagnostic',mode:'diagnostic'};
const scenario={id:'CAM-SIM01',name:'CAM-01 / INNENHOF · SIMULATION',mode:'scenario'};
assert.doesNotThrow(()=>create({...cfg,sources:[diagnostic],origins:[]}));
assert.doesNotThrow(()=>create({...cfg,sources:[scenario],origins:[]}));
for(const bad of [{...scenario,sourceUrl:origin+'/source/r'},{...scenario,mediaUrl:'data:video/webm;base64,AAAA'},{...scenario,embedUrl:origin+'/embed/a'},{...scenario,mediaUrl:'file:///tmp/x'}])assert.throws(()=>create({...cfg,sources:[bad],origins:[]}));
assert.doesNotThrow(()=>create({...cfg,sources:[{...diagnostic,mode:'diagnostic-mp4'}],origins:[]}));
for(const bad of [{...diagnostic,mediaUrl:'data:video/webm;base64,AAAA'},{...diagnostic,sourceUrl:origin+'/source/r'},{...diagnostic,embedUrl:origin+'/embed/a'}])
  assert.throws(()=>create({...cfg,sources:[bad]}));
for(const bad of [{...recorded,mediaUrl:undefined},{...recorded,mediaUrl:'file:///tmp/x'},{...recorded,mediaUrl:'https://evil.invalid/x'},{...recorded,embedUrl:origin+'/embed/a'},{...recorded,mode:'external'}])
  assert.throws(()=>create({...cfg,sources:[bad]}));
// Deterministic production controller test: native URL, fake DOM and
// clock only. The separate browser suite still must decode real bytes.
function mediaLifecycle(){
 const timers=new Map();let seq=0,permit=true;
 class El{
  constructor(tag){this.tagName=tag.toUpperCase();this.ownerDocument=doc;this.children=[];this.events={};this.attrs={};this.style={};this.paused=true;this.ended=false;this.readyState=0;this.currentTime=0;this.error=null;this.isConnected=false;}
  set src(v){this.attrs.src=v;} get src(){return this.attrs.src;}
  setAttribute(k,v){this.attrs[k]=v;} hasAttribute(k){return k in this.attrs;} removeAttribute(k){delete this.attrs[k];}
  append(...nodes){for(const n of nodes){n.parent=this;n.isConnected=this.isConnected;this.children.push(n);}}
  prepend(...nodes){this.append(...nodes);this.children.unshift(...this.children.splice(-nodes.length));}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}this.isConnected=false;}
  addEventListener(k,f){(this.events[k]??=[]).push(f);} emit(k){for(const f of this.events[k]||[])f({});}
  pause(){this.paused=true;this.emit('pause');}
  load(){this.error=null;this.readyState=0;this.currentTime=0;}
  play(){this.paused=false;this.emit('play');return Promise.resolve();}
 }
 const doc={createElement:t=>new El(t)};
 const mod={exports:{}};
 const source=fs.readFileSync(path.join(__dirname,'..','video-v0.js'),'utf8');
 new Function('module','setTimeout','clearTimeout',source)(mod,(f,ms)=>{
   assert.equal(ms,15000);timers.set(++seq,f);return seq;
 },id=>timers.delete(id));
 const host=new El('div');host.isConnected=true;
 const player=mod.exports.create({host,sources:[recorded,diagnostic,{...diagnostic,id:'CAM-MP4',mode:'diagnostic-mp4'},scenario],origins:[origin],permitted:()=>permit});
 player.open(recorded.id);
 const panel=host.children[0],v=panel.children.find(x=>x.tagName==='VIDEO'),status=panel.children.find(x=>x.tagName==='OUTPUT'),start=panel.children.find(x=>x.textContent==='Abspielen / erneut versuchen');
 start.emit('click');assert.equal(timers.size,1);
 v.error={code:4};v.emit('error');v.pause();assert.match(status.textContent,/E4/);assert.equal(v.controls,false);assert.equal(timers.size,0);
 start.emit('click');assert.equal(v.controls,true);v.readyState=4;v.emit('playing');v.currentTime=.5;v.emit('timeupdate');
 assert.match(status.textContent,/Wiedergabe$/);assert.equal(timers.size,1);
 const [key,fire]=[...timers][0];timers.delete(key);fire();
 assert.match(status.textContent,/T15/);assert.ok(v.paused&&!v.hasAttribute('src'));assert.equal(timers.size,0);
 start.emit('click');assert.ok(v.hasAttribute('src'));assert.equal(timers.size,1);
 player.close();
 player.open(recorded.id,{autoplay:true});
 const autoPanel=host.children[0],auto=autoPanel.children.find(x=>x.tagName==='VIDEO'),retry=autoPanel.children.find(x=>x.textContent==='Abspielen / erneut versuchen');
 assert.equal(auto.paused,false);assert.equal(retry.hidden,true);assert.equal(timers.size,1);
 player.open(recorded.id,{autoplay:true});assert.equal(host.children[0],autoPanel);
 auto.error={code:4};auto.emit('error');assert.equal(retry.hidden,false);assert.equal(timers.size,0);
 retry.emit('click');assert.equal(retry.hidden,true);assert.equal(auto.paused,false);
 const repeat=autoPanel.children.find(x=>x.textContent==='Wiederholen: aus');
 assert.ok(repeat);repeat.emit('click');assert.equal(auto.loop,true);assert.equal(repeat.attrs['aria-pressed'],'true');
 auto.currentTime=.8;auto.emit('timeupdate');const oldTimer=[...timers.keys()][0];
 auto.currentTime=.1;auto.emit('timeupdate');assert.equal(timers.size,1);assert.ok(!timers.has(oldTimer),'loop wrap must reset watchdog');
 repeat.emit('click');assert.equal(auto.loop,false);assert.equal(repeat.attrs['aria-pressed'],'false');
 player.open('CAM-MP4',{autoplay:true});assert.ok(!v.hasAttribute('src'));assert.ok(!auto.hasAttribute('src'));assert.equal(timers.size,0);
 v.emit('playing');assert.equal(timers.size,0,'late removed-media event must not arm a timer');
 const local=host.children[0].children.find(x=>x.tagName==='VIDEO');assert.ok(local.src.startsWith('data:video/mp4;base64,'));
 assert.throws(()=>player.open(recorded.id,{presentation:'cam'}));
 player.open(scenario.id,{presentation:'cam'});assert.ok(!local.hasAttribute('src'));
 const sim=host.children[0].children.find(x=>x.tagName==='VIDEO');
 assert.ok(sim.src.startsWith('data:video/webm;base64,'));assert.equal(sim.paused,false);
 const cam=host.children[0],camStatus=cam.children.find(x=>x.tagName==='OUTPUT'),camRetry=cam.children.find(x=>x.textContent==='Abspielen / erneut versuchen'),camPause=cam.children.find(x=>x.tagName==='DIV').children[0];
 assert.equal(cam.attrs['data-presentation'],'cam');assert.equal(sim.controls,false);assert.equal(sim.loop,true);assert.equal(sim.muted,true);assert.equal(camRetry.hidden,true);assert.match(camStatus.textContent,/Simulation.*Schleife/);
 camPause.emit('click');assert.ok(sim.paused);assert.equal(camPause.textContent,'Fortsetzen');assert.equal(timers.size,0);
 camPause.emit('click');assert.equal(sim.paused,false);assert.equal(camPause.textContent,'Pause');
 sim.error={code:4};sim.emit('error');assert.equal(camRetry.hidden,false);assert.equal(camPause.disabled,true);camRetry.emit('click');assert.equal(sim.controls,false);assert.equal(sim.loop,true);assert.equal(camRetry.hidden,true);
 assert.equal(require('node:crypto').createHash('sha256').update(Buffer.from(sim.src.split(',')[1],'base64')).digest('hex'),'c6a789952be5700d6f28d120d9c8912d4ab27ce93316bb97682f2070b42a93f7');
 permit=false;player.sync();assert.ok(!sim.hasAttribute('src'));assert.equal(host.children.length,0);assert.equal(timers.size,0);assert.ok(!local.hasAttribute('src'));
 console.log('V0d deterministic media: error, retry, timeout, stale event, revoke');
}
mediaLifecycle();
// Deterministic visibility and discovery-race contract; no actual network.
async function liveLifecycle(){
 const endpoint='http://127.0.0.1:49162/player/'+'p'.repeat(32);
 const timers=new Map(), listeners=new Map(),children=[],statuses=[];
 let next=0,permit=true,observer,respond,request,visible='visible';
 class Observer{
   constructor(callback){this.callback=callback;this.closed=false;observer=this;}
   observe(frame){this.frame=frame;}
   disconnect(){this.closed=true;}
   show(ratio){this.callback([{intersectionRatio:ratio}]);}
 }
 const win={
   location:{protocol:'file:',hash:'#db=49161.'+'x'.repeat(43)},AbortController,IntersectionObserver:Observer,
   setTimeout(f){timers.set(++next,f);return next;},clearTimeout(id){timers.delete(id);},
   addEventListener(k,f){listeners.set(k,f);},removeEventListener(k){listeners.delete(k);},
   fetch(url,options){request={url,options};return new Promise(resolve=>{respond=resolve;});}
 };
 const doc={defaultView:win,get visibilityState(){return visible;},
   addEventListener(k,f){listeners.set(k,f);},removeEventListener(k){listeners.delete(k);},
   createElement(){
     const attrs=new Map();
     return {clientWidth:480,clientHeight:270,style:{},setAttribute(k,v){attrs.set(k,v);},hasAttribute(k){return attrs.has(k);},
       set src(v){attrs.set('src',v);},get src(){return attrs.get('src');},scrollIntoView(){},
       remove(){const i=children.indexOf(this);if(i>=0)children.splice(i,1);}};
   }
 };
 const host={ownerDocument:doc,isConnected:true,append(f){children.push(f);}};
 const player=createLive({host,permitted:()=>permit,onStatus:(text,phase)=>statuses.push({text,phase})});
 function result(url){return {ok:true,json:async()=>({ok:true,url})};}
 permit=false;await player.connect();assert.equal(request,undefined);assert.equal(player.phase(),'idle');assert.equal(statuses.at(-1).phase,'idle');
 permit=true;
 const stale=player.connect();assert.equal(player.phase(),'connecting');assert.equal(statuses.at(-1).phase,'connecting');const old=request;player.close();assert.ok(old.options.signal.aborted);assert.equal(statuses.at(-1).phase,'idle');
 respond(result(endpoint));await stale;assert.equal(children.length,0);assert.equal(timers.size,0);
 for(const bad of ['https://evil.invalid/player/'+'p'.repeat(32),'http://127.0.0.1:49161/player/'+'p'.repeat(32),endpoint+'?x=1']){
   const pending=player.connect();respond(result(bad));await pending;assert.equal(children.length,0);assert.equal(player.state(),false);assert.equal(statuses.at(-1).phase,'idle');assert.equal(statuses.at(-1).text,'Lokaler Player nicht verfügbar');
 }
 const pending=player.connect();
 assert.equal(request.url,'http://127.0.0.1:49161/db');
 assert.equal(request.options.headers['X-Shadow-Token'],'x'.repeat(43));
 assert.deepEqual(JSON.parse(request.options.body),{op:'video-player'});
 respond(result(endpoint));await pending;
 assert.equal(children.length,1);const frame=children[0];
 observer.show(.5);assert.equal(frame.src,undefined);assert.equal(player.phase(),'connecting');
 visible='hidden';observer.show(.8);assert.equal(frame.src,undefined);
 visible='visible';frame.clientWidth=199;listeners.get('visibilitychange')();assert.equal(frame.src,undefined);
 frame.clientWidth=480;observer.show(.8);assert.equal(frame.src,endpoint);assert.ok(observer.closed);
 assert.equal(player.phase(),'opened');assert.equal(statuses.at(-1).phase,'opened');
 listeners.get('hashchange')();assert.equal(children.length,0);assert.equal(timers.size,0);assert.equal(listeners.size,0);assert.equal(player.phase(),'idle');assert.equal(statuses.at(-1).phase,'idle');
 assert.throws(()=>createLive({host,permitted:()=>true,onStatus:()=>{},source:'https://example.invalid'}));
 const other=createLive({host,permitted:()=>true,onStatus:()=>{},source:'sen'});
 const q=other.connect();
 assert.deepEqual(JSON.parse(request.options.body),{op:'video-player',source:'sen'});
 respond(result(endpoint));await q;other.close();assert.equal(children.length,0);
 console.log('V1b live deterministic: denied, late response, strict loopback URL, visibility, cleanup');
}
async function run(){
  await liveLifecycle();
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'video-v0-'));
  let browser;
  try{
    const fixture=path.join(dir,'fixture.html');
    fs.writeFileSync(fixture,'<!doctype html><meta charset="utf-8"><main id="host"><p id="keep">keep</p></main>');
    browser=await chromium.launch({headless:true});
    const page=await browser.newPage();
    const requests=[],unexpected=[];
    await page.route('https://**/*',async r=>{
      const u=r.request().url();
      if([origin+'/embed/a',origin+'/embed/b'].includes(u)){
        requests.push(u);
        await r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><body><script>try { parent.document.body; document.body.textContent="unsafe"; } catch(e) { document.body.textContent="isolated"; }</script>'});
      }else{unexpected.push(u);await r.abort();}
    });
    await page.goto(pathToFileURL(fixture).href);
    await page.addScriptTag({path:path.join(__dirname,'..','video-v0.js')});
    await page.evaluate(({origin,a})=>{
      window.allowed=false;
      window.host=document.querySelector('#host');
      window.cfg={host,sources:[a,{...a,id:'CAM-B',embedUrl:origin+'/embed/b'},
        {id:'CAM-C',name:'External',mode:'external',sourceUrl:origin+'/source/c'}],origins:[origin],permitted:()=>window.allowed};
      window.player=VIDEO_V0.create(cfg);
      a.embedUrl='https://evil.invalid/';
    },{origin,a});
    assert.equal(await page.evaluate(()=>player.open('CAM-A')),null);
    assert.deepEqual(requests,[]);
    await page.evaluate(()=>{window.allowed=true;});
    assert.deepEqual(await page.evaluate(()=>player.open('CAM-A')),{id:'CAM-A',mode:'embed'});
    const ready=async()=>{await page.frameLocator('iframe').getByText('isolated',{exact:true}).waitFor({timeout:10000});};
    await ready();
    assert.equal(await page.locator('iframe').getAttribute('sandbox'),'allow-scripts');
    assert.equal(await page.locator('iframe').getAttribute('referrerpolicy'),'no-referrer');
    assert.equal(await page.locator('h3').innerText(),'<img src=x>');
    assert.equal(await page.locator('img').count(),0);
    assert.equal((await page.evaluate(()=>player.open('CAM-A'))).id,'CAM-A');
    assert.deepEqual(requests,[origin+'/embed/a']);
    assert.equal((await page.evaluate(()=>player.open('CAM-B'))).id,'CAM-B');
    await ready();
    assert.equal(await page.locator('iframe').count(),1);
    assert.deepEqual(requests,[origin+'/embed/a',origin+'/embed/b']);
    assert.equal(await page.evaluate(()=>{window.allowed=false;return player.sync();}),null);
    assert.equal(await page.locator('iframe').count(),0);
    assert.equal(await page.locator('#keep').count(),1);
    assert.equal(await page.evaluate(()=>{window.allowed=true;return player.sync();}),null);
    assert.deepEqual(await page.evaluate(()=>player.open('CAM-C')),{id:'CAM-C',mode:'external'});
    assert.equal(await page.locator('iframe').count(),0);
    assert.equal(await page.locator('a').getAttribute('rel'),'noopener noreferrer');
    await page.getByRole('button',{name:'Schließen'}).click();
    assert.equal(await page.evaluate(()=>player.state()),null);
    assert.equal(await page.evaluate(()=>player.open('https://evil.invalid/')),null);
    assert.equal(await page.evaluate(()=>{host.remove();return player.open('CAM-A');}),null);
    assert.deepEqual(requests,[origin+'/embed/a',origin+'/embed/b']);
    assert.deepEqual(unexpected,[]);
    console.log('V0: URL-Vertrag, file://, Sandbox, Einzelplayer, Widerruf, externe Quelle und Abbau grün.');
  }finally{if(browser)await browser.close();fs.rmSync(dir,{recursive:true,force:true});}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
