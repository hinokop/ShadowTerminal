'use strict';
// B1.0/1: old boot timing baseline, fixed service address and offline
// display contract. B1.2 reuses this probe for the revised boot timing.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require('playwright'),{APP_STANDARD}=require('./_pfad');
const HOST='pvog3reunpptvqo6dhblsh3uhahup4osl62wxiws75papfyzqyugoxad.onion';
const decode32=s=>{
 let bits=0,v=0;const out=[];
 for(const c of s){const d='abcdefghijklmnopqrstuvwxyz234567'.indexOf(c);assert.ok(d>=0);v=(v<<5)|d;bits+=5;if(bits>=8){bits-=8;out.push((v>>>bits)&255);}}
 assert.equal(bits,0);return Buffer.from(out);
};
(async()=>{
 const b=await chromium.launch();
 try{
  const c=await b.newContext({viewport:{width:1400,height:1000},reducedMotion:'no-preference'}),p=await c.newPage(),errors=[],network=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>{network.push(r.request().url());return r.abort();});
  const old='{"M1":{"host":"old.invalid","t":"2026-01-01T00:00:00.000Z"},"terminal":{"host":"also-old.invalid"}}';
  await p.addInitScript(raw=>{
   if(localStorage.getItem('fieldterminal.v1.dienste')===null)localStorage.setItem('fieldterminal.v1.dienste',raw);
  },old);
  const t=Date.now();await p.goto(APP_STANDARD);
  await p.waitForFunction(()=>!!document.querySelector('#gate-form')&&!document.querySelector('#gate-form').hidden&&!document.querySelector('#gate-box').hidden);
  const gateMs=Date.now()-t;
  const start=await p.evaluate(()=>({host:document.querySelector('#tb-host').textContent,title:document.title,raw:localStorage.getItem('fieldterminal.v1.dienste'),
   schema:document.querySelector('.tb-sch').textContent,bar:document.querySelector('.tb-r').textContent,label:document.querySelector('#torbar').getAttribute('aria-label')}));
  assert.equal(start.host,HOST);assert.equal(start.title,HOST);assert.equal(start.raw,old);assert.equal(start.schema,'http://');
  assert.match(start.bar,/Onion-Dienst/);assert.equal(start.label,'Adressleiste');
  const raw=decode32(HOST.slice(0,-6));assert.equal(raw.length,35);assert.equal(raw[34],3);
  assert.deepEqual(raw.subarray(32,34),crypto.createHash('sha3-256').update(Buffer.concat([Buffer.from('.onion checksum'),raw.subarray(0,32),Buffer.from([3])])).digest().subarray(0,2));
  await p.fill('#gate-pw','pw-test-123');await p.fill('#gate-pw2','pw-test-123');
  const auth=Date.now();await p.click('#gate-go');
  await p.waitForFunction(()=>!document.body.classList.contains('locked')&&APP_BEREIT,{},{timeout:30000});
  const authMs=Date.now()-auth;
  await p.click('#tb-shield');
  const info=await p.locator('#tb-dl').innerText();
  assert.ok(info.includes(HOST)&&info.includes('Guard')&&info.includes('Rendezvous')&&info.includes('3 verborgene Relais'));
  assert.doesNotMatch(info,/Ausstieg|Profilschlüssel/);
  const w=await p.evaluate(()=>({log:terminalWgetProtokoll({name:'probe.bin',endpoint:'wrong.invalid'},['dossiers','probe.bin'],new Date(0),3),
   profanity:TERMINAL_XMPP_DOMAIN,raw:localStorage.getItem('fieldterminal.v1.dienste')}));
  assert.match(w.log[0],/^--1970-01-01 00:00:00Z--  http:\/\/pvog3reunpptvqo6dhblsh3uhahup4osl62wxiws75papfyzqyugoxad\.onion\/pgcl-eu3\.arch07\/dossiers\/probe\.bin$/);
  assert.match(w.log[1],/Connecting to .*\.onion:80/);assert.ok(w.log.every(x=>!x.includes('wrong.invalid')));assert.notEqual(w.profanity,HOST);assert.equal(w.raw,old);
  await p.reload();await p.waitForFunction(()=>!document.querySelector('#gate-form').hidden&&!document.querySelector('#gate-box').hidden);
  assert.equal(await p.title(),HOST);assert.equal(await p.evaluate(()=>localStorage.getItem('fieldterminal.v1.dienste')),old);
  assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
  console.log('B1 browser baseline (normal motion, file://, Linux CI; no manual skip): gate '+gateMs+' ms, first authentication to ready '+authMs+' ms. Address/checksum, no network and retained old state confirmed.');
  await c.close();
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
