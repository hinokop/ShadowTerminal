'use strict';
// B1.0–2: fixed offline service address, actual gate lifecycle and timing.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require('playwright'),{APP_STANDARD}=require('./_pfad');
const {mkdtemp,rm}=require('node:fs/promises'),{tmpdir}=require('node:os'),{join}=require('node:path');
const HOST='pvog3reunpptvqo6dhblsh3uhahup4osl62wxiws75papfyzqyugoxad.onion';
const decode32=s=>{
 let bits=0,v=0;const out=[];
 for(const c of s){const d='abcdefghijklmnopqrstuvwxyz234567'.indexOf(c);assert.ok(d>=0);v=(v<<5)|d;bits+=5;if(bits>=8){bits-=8;out.push((v>>>bits)&255);}}
 assert.equal(bits,0);return Buffer.from(out);
};
// Exercise the actual production function with a deterministic clock.
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const constants=html.match(/const AUFBAU_(?:NORMAL|KURZ|REDUZIERT)_MS = \d+;/g);
assert.equal(constants.length,3);
const source=html.slice(html.indexOf('  function aufbau(kurz, fertig) {'),html.indexOf('  /* Sitzung beenden:'));
function scheduler(kurz,rm,skip=false,late=false,allowed=true){
 let now=0,id=0,ended=0,finish=-1,listener=null;const jobs=new Map(),relays=[],nodes={};
 const $=k=>nodes[k]??={hidden:false,textContent:'',replaceChildren(...args){this.children=args;}};
 const h=(tag,attr,text)=>({tag,...attr,textContent:text,hidden:false});
 const Leiste={relais:n=>relays.push(n),balken(){},balkenAus(){}};
 const doc={addEventListener(n,f){listener=f;},removeEventListener(n,f){assert.equal(listener,f);listener=null;}};
 const add=(fn,ms)=>{jobs.set(++id,{fn,at:now+ms});return id;};
 const del=i=>jobs.delete(i);
 const run=new Function('$','h','Leiste','document','performance','setTimeout','clearTimeout','msg','reduziert','dienstAnzeigeErlaubt',
   constants.join('\n')+'\nlet seqTimer=null;\n'+source+'\nreturn aufbau;')($,h,Leiste,doc,{now:()=>now},add,del,()=>{},()=>rm,()=>allowed);
 run(kurz,()=>{ended++;finish=now;});
 if(skip){assert.ok(listener);let prevented=false;listener({key:' ',preventDefault(){prevented=true;}});assert.ok(prevented);}
 while(jobs.size){
  const [k,v]=[...jobs].sort((a,b)=>a[1].at-b[1].at)[0];jobs.delete(k);now=late?2000:Math.max(now,v.at);v.fn();
 }
 assert.equal(ended,1);assert.equal(listener,null);
 if(!allowed){assert.deepEqual(relays,[]);assert.equal(finish,0);assert.equal(nodes['gate-seq-list'],undefined);return;}
 assert.equal(relays[0],0);assert.equal(relays.at(-1),3);
 if(!skip&&!late)assert.deepEqual(relays,[0,1,2,3]);
 assert.equal(finish,skip?0:late?2000:kurz?240:rm?400:1200);
 assert.deepEqual(nodes['gate-seq-list'].children.map(n=>n.textContent),['Deskriptor wird entschlüsselt','Rendezvous hergestellt']);
 assert.ok(nodes['gate-seq-list'].children.every(n=>!n.hidden&&n.className==='ok'));
}
scheduler(false,false);scheduler(false,true);scheduler(true,false);scheduler(true,true);scheduler(false,false,true);scheduler(false,false,false,true);scheduler(false,false,false,false,false);
(async()=>{
 // Match the Windows launcher: an isolated, real browser user-data directory.
 // Do not seed or repair credentials; verify exact storage across navigation.
 const profile=await mkdtemp(join(tmpdir(),'shadow-b1-profile-'));
 let c;
 try{
  c=await chromium.launchPersistentContext(profile,{headless:true,viewport:{width:1400,height:1000},reducedMotion:'no-preference'});
  const p=c.pages()[0]||await c.newPage(),errors=[],network=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>{network.push(r.request().url());return r.abort();});
  const old='{"M1":{"host":"old.invalid","t":"2026-01-01T00:00:00.000Z"},"terminal":{"host":"also-old.invalid"}}';
  await p.addInitScript(raw=>{
   // Seed the synthetic legacy value once, never recreate it on reload.
   if(location.protocol==='file:'&&!sessionStorage.getItem('b1-fixture-seeded')){
    if(localStorage.getItem('fieldterminal.v1.dienste')===null)localStorage.setItem('fieldterminal.v1.dienste',raw);
    sessionStorage.setItem('b1-fixture-seeded','1');
   }
   window.__closeAttempts=0;window.close=()=>{window.__closeAttempts++;};
  },old);
  const t=Date.now();await p.goto(APP_STANDARD);
  await p.waitForFunction(()=>!!document.querySelector('#gate-form')&&!document.querySelector('#gate-form').hidden&&!document.querySelector('#gate-box').hidden);
  const gateMs=Date.now()-t;
  assert.equal(await p.locator('#gate-boot').count(),0);
  assert.equal(await p.locator('#gate-service').isVisible(),true);
  assert.equal(await p.locator('#gate-service-host').getAttribute('title'),HOST);
  assert.equal(await p.locator('#gate-service-host').innerText(),HOST.slice(0,16)+'….onion');
  assert.match(await p.locator('#gate-service').innerText(),/Dieser Dienst verlangt eine Authentifizierung/);
  assert.equal(await p.locator('#gate-sub').innerText(),'Erstkonfiguration');
  const start=await p.evaluate(()=>({host:document.querySelector('#tb-host').textContent,title:document.title,raw:localStorage.getItem('fieldterminal.v1.dienste'),
   schema:document.querySelector('.tb-sch').textContent,bar:document.querySelector('.tb-r').textContent,label:document.querySelector('#torbar').getAttribute('aria-label')}));
  assert.equal(start.host,HOST);assert.equal(start.title,HOST);assert.equal(start.raw,old);assert.equal(start.schema,'http://');
  assert.match(start.bar,/Onion-Dienst/);assert.equal(start.label,'Adressleiste');
  const raw=decode32(HOST.slice(0,-6));assert.equal(raw.length,35);assert.equal(raw[34],3);
  assert.deepEqual(raw.subarray(32,34),crypto.createHash('sha3-256').update(Buffer.concat([Buffer.from('.onion checksum'),raw.subarray(0,32),Buffer.from([3])])).digest().subarray(0,2));
  await p.fill('#gate-pw','pw-test-123');await p.fill('#gate-pw2','pw-test-123');
  const ready=()=>p.waitForFunction(()=>!document.body.classList.contains('locked')&&APP_BEREIT,{},{timeout:30000});
  const auth=Date.now();await p.click('#gate-go');await ready();
  const authMs=Date.now()-auth;
  const authRaw=()=>p.evaluate(()=>localStorage.getItem(AUTH_KEY));
  const setupRaw=await authRaw();
  assert.ok(setupRaw,'B1: initial credential must actually be persisted, not just held in AUTH_MEM');
  const setup=JSON.parse(setupRaw);
  assert.ok(setup.v===1&&typeof setup.hash==='string'&&setup.hash.length>0&&typeof setup.salt==='string'&&['pbkdf2','fb'].includes(setup.algo)&&setup.fehl===0,'B1: stored credential has valid shape');
  assert.ok(!setupRaw.includes('pw-test-123'),'B1: no plaintext credential in storage');
  const lines=()=>p.locator('#gate-seq-list li').allTextContents();
  assert.deepEqual(await lines(),['Deskriptor wird entschlüsselt','Rendezvous hergestellt']);
  assert.equal(await p.locator('#tb-n').textContent(),'3');
  await p.click('#tb-shield');
  const info=await p.locator('#tb-dl').innerText();
  assert.ok(info.includes(HOST)&&info.includes('Guard')&&info.includes('Rendezvous')&&info.includes('3 verborgene Relais'));
  assert.doesNotMatch(info,/Ausstieg|Profilschlüssel/);
  const w=await p.evaluate(()=>({log:terminalWgetProtokoll({name:'probe.bin',endpoint:'wrong.invalid'},['dossiers','probe.bin'],new Date(0),3),
   profanity:TERMINAL_XMPP_DOMAIN,raw:localStorage.getItem('fieldterminal.v1.dienste')}));
  assert.match(w.log[0],/^--1970-01-01 00:00:00Z--  http:\/\/pvog3reunpptvqo6dhblsh3uhahup4osl62wxiws75papfyzqyugoxad\.onion\/pgcl-eu3\.arch07\/dossiers\/probe\.bin$/);
  assert.match(w.log[1],/Connecting to .*\.onion:80/);assert.ok(w.log.every(x=>!x.includes('wrong.invalid')));assert.notEqual(w.profanity,HOST);assert.equal(w.raw,old);
  assert.ok((await authRaw())===setupRaw,'B1: initial credential changed before first reload');
  await p.reload();await p.waitForFunction(()=>!document.querySelector('#gate-form').hidden&&!document.querySelector('#gate-box').hidden);
  const reloadedRaw=await authRaw();
  assert.ok(reloadedRaw!==null,'B1: stored credential missing after reload');
  assert.ok(reloadedRaw===setupRaw,'B1: stored credential changed after reload');
  assert.equal(await p.title(),HOST);assert.equal(await p.evaluate(()=>localStorage.getItem('fieldterminal.v1.dienste')),old);
  assert.equal(await p.locator('#gate-sub').innerText(),'Zugang beschränkt');
  const login=async pw=>{await p.fill('#gate-pw',pw);await p.click('#gate-go');};
  await login('wrong-password');
  await p.waitForFunction(()=>document.querySelector('#gate-msg').textContent.includes('Verbleibende Versuche: 2'));
  assert.match(await p.locator('#gate-msg').innerText(),/Authentifizierung fehlgeschlagen\. \(0xF5\)/);
  assert.equal(await p.locator('#gate-seq').isVisible(),false);
  await login('wrong-password');await p.waitForFunction(()=>document.querySelector('#gate-msg').textContent.includes('Verbleibende Versuche: 1'));
  assert.match(await p.locator('#gate-msg').innerText(),/Kennung nicht akzeptiert\. \(0xF5\)/);
  await login('wrong-password');await p.waitForFunction(()=>document.querySelector('#gate-pw').disabled&&document.querySelector('#gate-msg').textContent.includes('Sitzung gesperrt'));
  assert.match(await p.locator('#gate-count').innerText(),/Verbleibend/);
  const rec=await p.evaluate(()=>JSON.parse(localStorage.getItem(AUTH_KEY)));
  assert.ok(rec.sperreBis>Date.now()&&rec.fehl===3);
  assert.ok(!JSON.stringify(rec).includes('pw-test-123'));
  const lockedRaw=await authRaw();
  await p.reload();await p.waitForFunction(()=>!document.querySelector('#gate-form').hidden&&!document.querySelector('#gate-box').hidden);
  assert.ok((await authRaw())===lockedRaw,'B1: stored lock state changed across reload');
  assert.match(await p.locator('#gate-msg').innerText(),/Sitzung gesperrt/);
  assert.equal(await p.locator('#gate-pw').isDisabled(),true);
  // Expire only this synthetic lock; real password verification follows.
  await p.evaluate(()=>{const a=JSON.parse(localStorage.getItem(AUTH_KEY));a.sperreBis=Date.now()-1;localStorage.setItem(AUTH_KEY,JSON.stringify(a));});
  await p.emulateMedia({reducedMotion:'reduce'});await p.reload();
  await p.waitForFunction(()=>!document.querySelector('#gate-form').hidden&&!document.querySelector('#gate-pw').disabled);
  assert.equal(await p.locator('#gate-sub').innerText(),'Zugang beschränkt');
  const reduced=Date.now();await login('pw-test-123');await ready();const reducedMs=Date.now()-reduced;
  assert.deepEqual(await lines(),['Deskriptor wird entschlüsselt','Rendezvous hergestellt']);
  await p.evaluate(()=>Zugang.sperren('B1 Regression'));
  await p.waitForFunction(()=>document.body.classList.contains('locked')&&!document.querySelector('#gate-form').hidden);
  assert.equal(await p.locator('#tb-n').textContent(),'0');
  const wieder=Date.now();await login('pw-test-123');await ready();const wiederMs=Date.now()-wieder;
  assert.equal(await p.locator('#tb-n').textContent(),'3');
  await p.keyboard.press('4');await p.waitForFunction(()=>$('tb-path').textContent!=='/');
  await p.evaluate(()=>{window.__endStufen=[];const l=$('gate-end-list');
   new MutationObserver(()=>window.__endStufen.push([...l.children].map(n=>n.textContent).join('|'))).observe(l,{childList:true,characterData:true,subtree:true});
   Zugang.beenden();});
  assert.equal(await p.locator('#tb-path').textContent(),'/','B1: no view path of the ended session in the address bar');
  await p.waitForFunction(()=>!document.querySelector('#gate-end-fertig').hidden,{},{timeout:15000});
  const end=await p.locator('#gate-end-list p').allTextContents();
  assert.deepEqual(end,['Kanal geschlossen.','Sitzungsschlüssel gelöscht.','Verbindung getrennt.']);
  const stufen=await p.evaluate(()=>window.__endStufen.filter(Boolean));
  assert.ok(stufen.includes('Kanal wird geschlossen …'),stufen.join(' / '));
  assert.ok(stufen.includes('Kanal geschlossen.|Sitzungsschlüssel werden gelöscht …'),stufen.join(' / '));
  assert.doesNotMatch(end.join(' '),/Sitzung wird gesichert|Schlüsselmaterial|…/);
  // Logout panel uses the gate surface; text lies on the panel, not on the dragonfly.
  const panel=await p.evaluate(()=>{const e=$('gate-end'),cs=getComputedStyle(e),r=e.getBoundingClientRect(),l=$('gate-end-list').getBoundingClientRect(),f=$('gate-end-fertig').getBoundingClientRect();
   return {bg:cs.backgroundColor,border:cs.borderTopStyle,inside:l.top>=r.top&&l.bottom<=r.bottom&&f.bottom<=r.bottom&&l.left>=r.left&&l.right<=r.right};});
  assert.deepEqual(panel,{bg:'rgba(14, 18, 24, 0.92)',border:'solid',inside:true});
  assert.equal(await p.locator('#gate-reconnect').isVisible(),true);
  const reconnectRaw=await authRaw();
  await p.click('#gate-reconnect');
  await p.waitForFunction(()=>!document.querySelector('#gate-form').hidden&&!document.querySelector('#gate-pw').disabled);
  assert.ok(reconnectRaw!==null&&(await authRaw())===reconnectRaw,'B1: credential changed across reconnect');
  assert.equal(await p.locator('#gate-sub').innerText(),'Zugang beschränkt');
  assert.equal(await p.locator('#gate-boot').count(),0);
  assert.equal(await p.locator('#gate-service').isVisible(),true);
  assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
  console.log('B1 Zeitmessung (Linux Chromium, file://, ohne Skip; Kennwortprüfung/Initialisierung enthalten): Gate '+gateMs+' ms, Erstkonfiguration '+authMs+' ms, Anmeldung reduced '+reducedMs+' ms, Entsperren '+wiederMs+' ms.');
  console.log('B1: scheduler 7 Fälle, Adresse/Prüfsumme, keine Netzwerkverbindung, Fehlversuche, persistente Sperre, Entsperren, Abmelden und Neuverbinden.');
 }finally{
  try{if(c)await c.close();}finally{await rm(profile,{recursive:true,force:true});}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
