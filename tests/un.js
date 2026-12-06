const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'OK   ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1500,height:1000}})).newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto(require('./_pfad.js').APP);await p.waitForTimeout(5200);await p.fill('#gate-pw','pw-test-123');await p.fill('#gate-pw2','pw-test-123');await p.click('#gate-go');
await p.waitForFunction(()=>!document.body.classList.contains('locked'),null,{timeout:20000});
await p.evaluate(()=>{dispatch({type:'STATUS_GESETZT',status:'Standby'});dispatch({type:'MISSION_ZUGEWIESEN',id:'M1'});dispatch({type:'MISSION_ANGENOMMEN',id:'M1'});});
const r=await p.evaluate(()=>{const id='P-0015';dispatch({type:'SICHTUNG_HINZU',id,ort:'Ludwigsfelde',text:'Fahrzeug gesehen',guete:'gesichert',quelle:'Eintrag'});
 const d=STATE.dossiers.entitaeten[id];const si=d.sichtungen[d.sichtungen.length-1];
 const out={};
 [0,6,24,72].forEach(h=>{si.t=new Date(Date.now()-h*3600000).toISOString();const m=karteMarker().find(x=>x.id===si.id);out[h]=m?{m:m.unM.m,genau:m.genau}:'kein Marker'});
 // Rendering is read-only. Explicitly supply the optional aging setting
 // for the disabled-aging case and restore the original state afterwards.
 const hatteAlterung=Object.prototype.hasOwnProperty.call(STATE,'alterung'),altAlterung=STATE.alterung;
 try {
  STATE.alterung={...altAlterung,faktor:0};
  si.t=new Date(Date.now()-48*3600000).toISOString();const m0=karteMarker().find(x=>x.id===si.id);out.ohneAlterung=m0&&m0.unM.m;
 } finally {
  if(hatteAlterung)STATE.alterung=altAlterung;else delete STATE.alterung;
 }
 return out});
console.log(JSON.stringify(r));
ok(r[0]&&r[0].m&&r[72].m>r[0].m&&r[24].m>r[6].m,'Radius wächst mit Alter');ok(r[72].m<=r[0].m+1200,'Obergrenze');ok(r.ohneAlterung===r[0].m,'ohne Alterung nur Grundwert');
await p.evaluate(()=>{dispatch({type:'NAVIGATION',modul:'karte'})});await p.waitForTimeout(600);
const px=await p.evaluate(()=>{const c=[...document.querySelectorAll('.k-unsicher')].map(x=>+x.getAttribute('r'));return c});console.log('Ring-Radien px',px.join());
console.log(e.join()||'keine Fehler');await b.close()})();
