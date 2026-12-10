const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext()).newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
const t=Date.now();await p.goto(require('./_pfad.js').APP);await p.locator('#gate-form').waitFor({state:'visible'});
console.log('Gate bedienbar nach',Date.now()-t,'ms:',await p.locator('#gate-service').innerText());
await p.fill('#gate-pw','pw-test-123');await p.fill('#gate-pw2','pw-test-123');await p.click('#gate-go');
await p.waitForFunction(()=>!document.getElementById('gate-seq').hidden||!document.body.classList.contains('locked'));console.log('Aufbau:',await p.locator('#gate-seq-list').textContent());
const t0=Date.now();await p.keyboard.press('Space');await p.waitForFunction(()=>!document.body.classList.contains('locked'),null,{timeout:20000});console.log('entsperrt nach',Date.now()-t0,'ms (nach Leertaste)');
console.log(e.join()||'keine Fehler');await b.close()})();
