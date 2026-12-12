'use strict';
// Exact production functions, deterministic virtual clock, no network.
// The existing startprofile/renderer browser suites cover real permission
// wiring; this probe isolates timeout and stale asynchronous completion.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','karte-modul.js'),'utf8');
const code=src.slice(src.indexOf('const WMO_TEXT ='),src.indexOf('/* Objektkontext der Lage-Box:'));
const current={temperature_2m:12,precipitation:0,weather_code:3,cloud_cover:80,wind_speed_10m:5,wind_direction_10m:90,wind_gusts_10m:6,visibility:20000,time:'2026-12-12T12:00'};
async function run(){
 let now=100000,id=0,updates=0,locked=false,ended=false,online=true,requests=[];
 const jobs=new Map(),VIEW={karte:{wetter:true,ebenen:{kacheln:true}}},STATE={ui:{modul:'karte'}};
 const timer=(fn,ms)=>{jobs.set(++id,{fn,at:now+ms});return id;},clear=i=>jobs.delete(i);
 const tick=ms=>{const target=now+ms;while(true){const x=[...jobs].filter(([i,j])=>j.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!x)break;now=x[1].at;jobs.delete(x[0]);x[1].fn();}now=target;};
 const flush=async()=>{for(let i=0;i<16;i++)await Promise.resolve();};
 const fetch=(url,opt)=>new Promise((resolve,reject)=>requests.push({url,opt,resolve,reject}));
 const api=new Function('VIEW','STATE','document','Zugang','karteRueckfallOffline','karteV2RechercheAktiv','karteOnlineFreigegeben','Date','setTimeout','clearTimeout','fetch','AbortController','karteStatusAkt',
  code+';return {WETTER,wetterAntwort,wetterStand,wetterWiderrufen,wetterText};')(VIEW,STATE,{body:{classList:{contains:()=>locked}}},{beendet:()=>ended},()=>false,()=>true,()=>online,
   class extends Date{static now(){return now;}},timer,clear,fetch,AbortController,()=>updates++);
 const {WETTER,wetterStand:stand,wetterAntwort:validate,wetterWiderrufen:revoke,wetterText}=api;
 const result=j=>({ok:true,json:()=>Promise.resolve(j)});
 assert.ok(validate({current}));assert.equal(validate({current:{...current,visibility:null,wind_gusts_10m:null}}).visibility,null);
 for(const bad of [{},{current:null},{current:{...current,temperature_2m:null}},{current:{...current,wind_speed_10m:'5'}},{current:{...current,wind_direction_10m:361}},{current:{...current,weather_code:4}},{current:{...current,visibility:-1}},{current:{...current,time:'2026-02-31T12:00'}},{current:{...current,precipitation:NaN}}])assert.equal(validate(bad),null);
 online=false;assert.deepEqual(stand(52.52,13.405),{offline:true});await flush();assert.equal(requests.length,0);
 online=true;assert.deepEqual(stand(52.52,13.405),{laden:true});await flush();assert.equal(requests.length,1);
 assert.match(requests[0].url,/latitude=52.5&longitude=13.4&/);assert.equal(requests[0].opt.credentials,'omit');
 stand(50,8);await flush();assert.equal(requests.length,1);assert.equal(jobs.size,1);
 // Hung headers timeout; ignored abort cannot overwrite a failure.
 tick(10000);assert.equal(requests[0].opt.signal.aborted,true);assert.equal(WETTER.laufend,null);assert.equal(wetterText(stand(52.52,13.405)),'nicht erreichbar');
 requests[0].resolve(result({current}));await flush();assert.equal(WETTER.cache['52.5,13.4'].fehler,true);
 stand(50,8);await flush();assert.equal(requests.length,2);
 // Hung body timeout, then a late body. No extra publication.
 let body;requests[1].resolve({ok:true,json:()=>new Promise(ok=>body=ok)});await flush();assert.equal(typeof body,'function');
 tick(10000);assert.equal(requests[1].opt.signal.aborted,true);const u=updates;body({current});await flush();assert.equal(updates,u);assert.equal(WETTER.cache['50.0,8.0'].fehler,true);
 stand(51,9);await flush();assert.equal(requests.length,3);requests[2].resolve(result({current}));await flush();
 assert.equal(WETTER.laufend,null);assert.match(wetterText(stand(51,9)),/12 °C/);assert.equal(requests.length,3);
 stand(51.5,9);assert.ok(WETTER.retry!==null);tick(8000);assert.equal(WETTER.retry,null);
 stand(51.5,9);await flush();assert.equal(requests.length,4);online=false;revoke();assert.ok(requests[3].opt.signal.aborted);assert.equal(Object.keys(WETTER.cache).length,0);
 online=true;tick(8000);stand(51.5,9);await flush();assert.equal(requests.length,5);const active=WETTER.laufend;
 requests[3].resolve(result({current}));await flush();assert.equal(WETTER.laufend,active);assert.equal(Object.keys(WETTER.cache).length,0);
 requests[4].resolve(result({current:{...current,temperature_2m:'12'}}));await flush();assert.equal(WETTER.cache['51.5,9.0'].fehler,true);
 tick(8000);stand(51.6,9);await flush();assert.equal(requests.length,6);locked=true;revoke();assert.ok(requests[5].opt.signal.aborted);
 requests[5].resolve(result({current}));await flush();assert.equal(Object.keys(WETTER.cache).length,0);assert.deepEqual(stand(51.6,9),{offline:true});
 locked=false;tick(8000);stand(51.6,9);await flush();assert.equal(requests.length,7);STATE.ui.modul='dossier';revoke(false);assert.ok(requests[6].opt.signal.aborted);
 requests[6].resolve(result({current}));await flush();assert.deepEqual(stand(51.6,9),{offline:true});assert.equal(jobs.size,0);
 STATE.ui.modul='karte';ended=true;assert.deepEqual(stand(51.6,9),{offline:true});
 console.log('Wettervertrag: Antwortprüfung, Offline, Rundung, Single-flight, 8-s-Pause, Header-/Body-Timeout, Widerruf, späte Antwort, Sitzungsgrenzen grün');
}
if(typeof module==='object')run().catch(e=>{console.error(e);process.exitCode=1;});
