/* V0 player contract; no default sources or production startup hooks. */
(function(root){
  'use strict';
  // Fixed offline diagnostic clip; no arbitrary data/file URLs admitted.
  // Generated VP8 WebM, 32x32, 1 second, no provider content.
  const TEST_CLIP='data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAJdEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggJH7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAj0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIA20eryR9qUacgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QL68IA4JCwgSC6gSCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WIA20eryR9qUZnyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAxLjAwMDAwMDAwMAAfQ7Z1QJ7ngQCjvYEAAIDQAgCdASogACAAAEcIhYWIhYSIAgICdaoD+AIIIQg9AP7/TRL//FhX8WFfxYV/8WFf/PzO7cX85gCjlYEAyACxAQAFEKwAGAAYWC/0AAhwAKOVgQGQALEBAAUQrAAYABhYL/QACHAAo5WBAlgAsQEABRCsABgAGFgv9AAIcACjlYEDIACxAQAFEKwAGAAYWC/0AAhwABxTu2uRu4+zgQC3iveBAfGCAaPwgQM=';
  // Fixed H.264/MP4 diagnostic: green 32x32, 2 seconds, faststart.
  const MP4_TEST='data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAANKbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAB9AAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAnV0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAB9AAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAACAAAAAgAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAfQAAAAAAABAAAAAAHtbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAAAoAAAAUABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABmG1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAVhzdGJsAAAAuHN0c2QAAAAAAAAAAQAAAKhhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAACAAIABIAAAASAAAAAAAAAABFUxhdmM2MS4xOS4xMDEgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAALmF2Y0MBQsAK/+EAFmdCwArZCWwEQAAAAwBAAAADAoPEiZIBAAVoy4PLIAAAABBwYXNwAAAAAQAAAAEAAAAUYnRydAAAAAAAAAucAAAAAAAAABhzdHRzAAAAAAAAAAEAAAAKAAAIAAAAABRzdHNzAAAAAAAAAAEAAAABAAAAHHN0c2MAAAAAAAAAAQAAAAEAAAAKAAAAAQAAADxzdHN6AAAAAAAAAAAAAAAKAAACjgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACQAAABRzdGNvAAAAAAAAAAEAAAN6AAAAYXVkdGEAAABZbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAsaWxzdAAAACSpdG9vAAAAHGRhdGEAAAABAAAAAExhdmY2MS43LjEwMwAAAAhmcmVlAAAC721kYXQAAAJwBgX//2zcRem95tlIt5Ys2CDZI+7veDI2NCAtIGNvcmUgMTY0IHIzMTA4IDMxZTE5ZjkgLSBILjI2NC9NUEVHLTQgQVZDIGNvZGVjIC0gQ29weWxlZnQgMjAwMy0yMDIzIC0gaHR0cDovL3d3dy52aWRlb2xhbi5vcmcveDI2NC5odG1sIC0gb3B0aW9uczogY2FiYWM9MCByZWY9MyBkZWJsb2NrPTE6MDowIGFuYWx5c2U9MHgxOjB4MTExIG1lPWhleCBzdWJtZT03IHBzeT0xIHBzeV9yZD0xLjAwOjAuMDAgbWl4ZWRfcmVmPTEgbWVfcmFuZ2U9MTYgY2hyb21hX21lPTEgdHJlbGxpcz0xIDh4OGRjdD0wIGNxbT0wIGRlYWR6b25lPTIxLDExIGZhc3RfcHNraXA9MSBjaHJvbWFfcXBfb2Zmc2V0PS0yIHRocmVhZHM9MSBsb29rYWhlYWRfdGhyZWFkcz0xIHNsaWNlZF90aHJlYWRzPTAgbnI9MCBkZWNpbWF0ZT0xIGludGVybGFjZWQ9MCBibHVyYXlfY29tcGF0PTAgY29uc3RyYWluZWRfaW50cmE9MCBiZnJhbWVzPTAgd2VpZ2h0cD0wIGtleWludD0yNTAga2V5aW50X21pbj01IHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhlYWQ9NDAgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4wMACAAAAAFmWIhAR8RigACknHAAEimOAAJZMnXXgAAAAGQZo4CPlgAAAABkGaVAI+WAAAAAZBmmAR8sAAAAAGQZqAEfLAAAAABkGaoBHywAAAAAZBmsAR8sAAAAAGQZrgEfLAAAAABkGbABDywAAAAAVBmyA/yw==';
  // Original synthetic courtyard animation, 192x108 VP8, 4s, no audio.
  // SHA256 c6a789952be5700d6f28d120d9c8912d4ab27ce93316bb97682f2070b42a93f7
  const SCENARIO_CLIP='data:video/webm;base64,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';
  const diagnostic=mode=>mode==='diagnostic'||mode==='diagnostic-mp4';
  const localMedia=mode=>diagnostic(mode)||mode==='scenario';
  function create({host, sources, origins, permitted}){
    if(!host || !host.ownerDocument || !Array.isArray(sources) ||
       !Array.isArray(origins) || typeof permitted !== 'function') throw new TypeError('Video contract');
    const doc=host.ownerDocument, approved=new Set(origins), catalog=new Map();
    function exactUrl(raw){
      if(typeof raw!=='string') throw new TypeError('Video URL');
      const u=new URL(raw);
      if(u.protocol!=='https:' || u.username || u.password || u.port || u.hash ||
         u.href!==raw || !approved.has(u.origin)) throw new TypeError('Unapproved video URL');
      return u.href;
    }
    for(const s of sources){
      if(!s || typeof s.id!=='string' || !/^CAM-[A-Z0-9]{1,24}$/.test(s.id) || catalog.has(s.id) ||
         typeof s.name!=='string' || !s.name.trim() || s.name.length>160 ||
         !['embed','external','recorded','diagnostic','diagnostic-mp4','scenario'].includes(s.mode)) throw new TypeError('Video source');
      if(localMedia(s.mode)&&s.sourceUrl!==undefined)throw new TypeError('Local source URL');
      const sourceUrl=localMedia(s.mode)?null:exactUrl(s.sourceUrl);
      if((s.mode!=='embed' && s.embedUrl!==undefined)||(s.mode!=='recorded' && s.mediaUrl!==undefined)) throw new TypeError('Unexpected media URL');
      catalog.set(s.id,Object.freeze({id:s.id,name:s.name,mode:s.mode,sourceUrl,
        embedUrl:s.mode==='embed'?exactUrl(s.embedUrl):null,
        mediaUrl:s.mode==='recorded'?exactUrl(s.mediaUrl):s.mode==='diagnostic'?TEST_CLIP:s.mode==='diagnostic-mp4'?MP4_TEST:s.mode==='scenario'?SCENARIO_CLIP:null}));
    }
    let panel=null, frame=null, media=null, active=null, stopMediaTimer=null;
    function allowed(){try{return host.isConnected===true && permitted()===true;}catch(e){return false;}}
    function state(){return active?Object.freeze({id:active.id,mode:active.mode}):null;}
    function close(){
      if(stopMediaTimer){stopMediaTimer();stopMediaTimer=null;}
      if(media){const old=media;media=null;old.pause();old.removeAttribute('src');old.load();old.remove();}
      if(frame)frame.remove();
      if(panel)panel.remove();
      frame=null;panel=null;active=null;
    }
    function sync(){if(!allowed() || (panel && !panel.isConnected))close();return state();}
    function open(id,{autoplay=false,presentation='standard'}={}){
      if(!allowed()){close();return null;}
      const s=catalog.get(id);
      if(!s){close();return null;}
      if(presentation!=='standard'&&(presentation!=='cam'||s.mode!=='scenario'))throw new TypeError('Simulation presentation only');
      const operative=presentation==='cam';
      if(active===s && panel && panel.isConnected)return state();
      close();
      let autoStart=null;
      try{
        panel=doc.createElement('section');
        panel.setAttribute('aria-label','Videoquelle');
        panel.style.cssText='display:grid;gap:8px;min-width:0;';
        const heading=doc.createElement('h3');heading.textContent=s.name;panel.append(heading);
        if(operative){
          panel.setAttribute('data-presentation','cam');
          panel.style.cssText+='background:#0b1015;border:1px solid #536775;padding:8px;';
          heading.style.cssText='font:600 12px monospace;letter-spacing:.07em;margin:0;color:#bdd8ea;';
        }
        const stop=doc.createElement('button');stop.type='button';stop.textContent='Schließen';
        stop.addEventListener('click',close);if(!operative)panel.append(stop);
        if(s.sourceUrl){
          const link=doc.createElement('a');link.textContent='Originalquelle öffnen';link.style.color='inherit';
          link.href=s.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';
          link.addEventListener('click',e=>{if(!allowed()){e.preventDefault();close();}});panel.append(link);
        }
        if(s.mode==='recorded'||localMedia(s.mode)){
          const player=doc.createElement('video');
          media=player;
          player.controls=!operative;player.preload='none';player.playsInline=true;
          if(operative){player.loop=true;player.muted=true;}
          player.setAttribute('aria-label',s.name);
          player.style.cssText='width:100%;aspect-ratio:16/9;background:#080c10;object-fit:contain;display:block;';
          const status=doc.createElement('output'),start=doc.createElement('button');
          const label=s.mode==='scenario'?'Simulation':diagnostic(s.mode)?(s.mode==='diagnostic-mp4'?'MP4-Test':'WebM-Test'):'Aufzeichnung';
          status.setAttribute('role','status');status.textContent=label+' · bereit zum Abspielen';
          start.type='button';start.textContent='Abspielen / erneut versuchen';
          const direct=operative||(autoplay===true&&(s.mode==='recorded'||s.mode==='scenario'));
          start.hidden=direct;
          let timer=null,failed=false,attempt=0,progress=0;
          const repeat=!operative&&(s.mode==='recorded'||s.mode==='scenario')?doc.createElement('button'):null;
          const pause=operative?doc.createElement('button'):null;
          if(operative){
            status.style.cssText='font:11px monospace;letter-spacing:.04em;color:#bdd8ea;';
            pause.type='button';pause.textContent='Pause';pause.disabled=true;
          }
          const current=()=>media===player&&active===s&&allowed();
          const publish=text=>{if(current())status.textContent=label+' · '+text+(player.loop?' · Schleife':'');};
          if(repeat){
            repeat.type='button';repeat.textContent='Wiederholen: aus';repeat.setAttribute('aria-pressed','false');
            repeat.addEventListener('click',()=>{
              if(!current())return;
              player.loop=!player.loop;repeat.setAttribute('aria-pressed',String(player.loop));
              repeat.textContent='Wiederholen: '+(player.loop?'an':'aus');
              const base=status.textContent.replace(/ · Schleife$/,'');
              status.textContent=base+(player.loop?' · Schleife':'');
            });
          }
          const clear=()=>{if(timer!==null){clearTimeout(timer);timer=null;}};
          stopMediaTimer=clear;
          const diagnose=()=>{
            const code=player.error?.code;
            return ({1:'Abruf abgebrochen (E1)',2:'Netzwerkfehler (E2)',3:'Dekodierfehler (E3)',4:'Quelle oder Format nicht unterstützt (E4)'})[code]||'Wiedergabe nicht verfügbar';
          };
          const fail=text=>{if(!current())return;failed=true;clear();player.controls=false;start.hidden=false;if(pause)pause.disabled=true;publish(text);};
          const arm=()=>{
            if(!current())return;
            clear();const n=attempt;
            timer=setTimeout(()=>{
              timer=null;
              if(!current()||failed||n!==attempt||player.ended||player.paused)return;
              fail('Keine Mediendaten / kein Fortschritt (T15)');player.pause();
              // Stop the pending media resource selection; explicit retry only.
              player.removeAttribute('src');player.load();
            },15000);
          };
          player.addEventListener('play',()=>{
            if(media!==player)return;
            if(!allowed()){close();return;}
            if(failed){player.pause();return;}
            if(pause){pause.disabled=false;pause.textContent='Pause';}
            progress=player.currentTime;publish('verbindet');arm();
          });
          player.addEventListener('loadedmetadata',()=>{if(!failed)publish('Metadaten geladen');});
          player.addEventListener('playing',()=>{if(current()&&!failed){publish('Wiedergabe');arm();}});
          for(const event of ['waiting','stalled'])player.addEventListener(event,()=>{
            if(current()&&!failed&&!player.paused){publish('wartet auf Mediendaten');if(timer===null)arm();}
          });
          player.addEventListener('timeupdate',()=>{
            if(current()&&!failed&&!player.paused&&(player.currentTime>progress||(player.loop&&player.currentTime<progress))){
              progress=player.currentTime;publish('Wiedergabe');arm();
            }
          });
          player.addEventListener('pause',()=>{
            clear();if(pause&&!failed){pause.disabled=false;pause.textContent='Fortsetzen';}
            if(!failed&&!player.ended)publish(player.readyState<2?'pausiert · noch kein Bild':'pausiert');
          });
          player.addEventListener('ended',()=>{clear();if(!failed)publish('beendet');});
          player.addEventListener('error',()=>{if(!failed&&player.error)fail(diagnose());});
          const play=()=>{
            if(!current())return;
            if(direct)start.hidden=true;
            ++attempt;
            if(failed||player.error||!player.hasAttribute('src')){
              failed=false;player.controls=!operative;player.src=s.mediaUrl;player.load();
            }
            const n=attempt;
            progress=player.currentTime;publish('verbindet');arm();
            try{
              Promise.resolve(player.play()).catch(e=>{
                if(current()&&n===attempt&&!failed){
                  if(e?.name==='AbortError'&&player.paused&&!player.error){clear();return;}
                  fail(player.error?diagnose():e?.name==='NotAllowedError'?'Wiedergabe vom Browser blockiert':'Wiedergabestart fehlgeschlagen');
                }
              });
            }catch(e){if(current()&&n===attempt&&!failed)fail(diagnose());}
          };
          start.addEventListener('click',play);
          if(direct)autoStart=play;
          player.src=s.mediaUrl;
          if(operative){
            pause.addEventListener('click',()=>{if(!current()||failed)return;if(player.paused)play();else player.pause();});
            stop.textContent='Schließen';
            const controls=doc.createElement('div');controls.style.cssText='display:flex;gap:8px;flex-wrap:wrap;';
            controls.append(pause,stop);panel.append(player,status,start,controls);
          }else{panel.prepend(player,status,start);if(repeat)panel.append(repeat);}

        }
        if(s.mode==='embed'){
          frame=doc.createElement('iframe');frame.title=s.name;
          frame.setAttribute('sandbox','allow-scripts');
          frame.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; display-capture 'none'");
          frame.referrerPolicy='no-referrer';
          frame.src=s.embedUrl;panel.append(frame);
        }
        if(!allowed()){close();return null;}
        host.append(panel);active=s;
        if(autoStart)autoStart(); // synchronous explicit source action; no implicit autoplay on mount elsewhere
        return state();
      }catch(e){close();throw e;}
    }
    return Object.freeze({open,close,sync,state});
  }
  // Dedicated fixed loopback player, not a generic URL loader.
  function createLive({host,permitted,onStatus,source='nasa'}){
    if(!['nasa','sen','kilauea','kilauea-v2'].includes(source))throw new TypeError('Live source');
    if(!host?.ownerDocument?.defaultView||typeof permitted!=='function'||typeof onStatus!=='function')throw new TypeError('Live player contract');
    const doc=host.ownerDocument,win=doc.defaultView;
    let active=null;
    const allowed=()=>{try{return host.isConnected&&permitted()===true;}catch(e){return false;}};
    function close(){
      const run=active;active=null;
      if(!run)return;
      run.abort.abort();win.clearTimeout(run.timer);run.observer?.disconnect();
      doc.removeEventListener('visibilitychange',run.visible);
      win.removeEventListener('hashchange',close);win.removeEventListener('pagehide',close);
      run.frame?.remove();
      onStatus('Bereit','idle');
    }
    const state=()=>!!active;
    const phase=()=>active?.phase||'idle';
    async function connect(){
      if(active)return;
      const hash=win.location.hash,match=/^#db=(\d{1,5})\.([\w-]{43})$/.exec(hash);
      if(!allowed()){onStatus('Onlinefreigabe erforderlich','idle');return;}
      if(win.location.protocol!=='file:'||!match||+match[1]<1||+match[1]>65535){onStatus('Lokalen Terminalstart mit Python verwenden','idle');return;}
      const run={abort:new win.AbortController(),frame:null,observer:null,visible:null,timer:null,phase:'connecting'};
      active=run;
      const current=()=>active===run&&allowed()&&win.location.hash===hash;
      function fail(text){if(active!==run)return;close();onStatus(text,'idle');}
      win.addEventListener('hashchange',close);win.addEventListener('pagehide',close);
      onStatus('Verbindet …',run.phase);
      run.timer=win.setTimeout(()=>fail('Lokaler Player nicht erreichbar'),10000);
      try{
        const res=await win.fetch('http://127.0.0.1:'+match[1]+'/db',{
          method:'POST',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
          headers:{'Content-Type':'application/json','X-Shadow-Token':match[2]},
          body:JSON.stringify(source==='nasa'?{op:'video-player'}:{op:'video-player',source}),signal:run.abort.signal});
        const data=res.ok?await res.json():null;
        if(!current()){if(active===run)close();return;}
        const url=data?.ok===true&&typeof data.url==='string'?data.url:'';
        const m=/^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})\/player\/[A-Za-z0-9_-]{32}$/.exec(url);
        if(!m||+m[1]>65535||+m[1]===+match[1]){fail('Lokaler Player nicht verfügbar');return;}
        win.clearTimeout(run.timer);run.timer=null;
        const f=doc.createElement('iframe');run.frame=f;
        f.id='k-v2-video-live-frame';f.title='Externe visuelle Quelle – offizieller Player';
        f.referrerPolicy='no-referrer';
        f.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation');
        f.allow="autoplay; fullscreen; encrypted-media; camera 'none'; microphone 'none'; geolocation 'none'; display-capture 'none'";
        f.allowFullscreen=true;
        f.style.cssText='display:block;width:100%;min-height:270px;aspect-ratio:16/9;border:0;background:#080c10;';
        host.append(f);
        // No YouTube request while the player is hidden or too small.
        // The local page requests official autoplay only after this gate.
        let ratio=0;
        const begin=()=>{
          if(!current()){if(active===run)close();return;}
          if(doc.visibilityState!=='visible'||ratio<.6||f.clientWidth<200||f.clientHeight<200)return;
          if(f.hasAttribute('src'))return;
          run.observer?.disconnect();doc.removeEventListener('visibilitychange',run.visible);
          f.src=url;run.phase='opened';onStatus('Player geöffnet · Status im Player',run.phase);
        };
        run.visible=begin;
        run.observer=new win.IntersectionObserver(entries=>{ratio=entries[entries.length-1]?.intersectionRatio||0;begin();},{threshold:[0,.6,1]});
        doc.addEventListener('visibilitychange',begin);
        run.observer.observe(f);
        onStatus('Player wird geöffnet',run.phase);
        f.scrollIntoView({block:'nearest',inline:'nearest'});
      }catch(e){if(active===run)fail('Lokaler Player nicht erreichbar');}
    }
    return Object.freeze({connect,close,state,phase});
  }
  const api=Object.freeze({create,createLive});
  if(typeof module==='object' && module.exports)module.exports=api;
  else root.VIDEO_V0=api;
})(typeof globalThis==='object'?globalThis:this);
