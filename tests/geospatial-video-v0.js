'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {create}=require('../video-v0.js');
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
assert.doesNotThrow(()=>create({...cfg,sources:[diagnostic],origins:[]}));
assert.doesNotThrow(()=>create({...cfg,sources:[{...diagnostic,mode:'diagnostic-mp4'}],origins:[]}));
for(const bad of [{...diagnostic,mediaUrl:'data:video/webm;base64,AAAA'},{...diagnostic,sourceUrl:origin+'/source/r'},{...diagnostic,embedUrl:origin+'/embed/a'}])
  assert.throws(()=>create({...cfg,sources:[bad]}));
for(const bad of [{...recorded,mediaUrl:undefined},{...recorded,mediaUrl:'file:///tmp/x'},{...recorded,mediaUrl:'https://evil.invalid/x'},{...recorded,embedUrl:origin+'/embed/a'},{...recorded,mode:'external'}])
  assert.throws(()=>create({...cfg,sources:[bad]}));
async function run(){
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
