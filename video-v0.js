/* V0 player contract; no default sources or production startup hooks. */
(function(root){
  'use strict';
  // Fixed offline diagnostic clip; no arbitrary data/file URLs admitted.
  // Generated VP8 WebM, 32x32, 1 second, no provider content.
  const TEST_CLIP='data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAJdEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggJH7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAj0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIA20eryR9qUacgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QL68IA4JCwgSC6gSCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WIA20eryR9qUZnyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAxLjAwMDAwMDAwMAAfQ7Z1QJ7ngQCjvYEAAIDQAgCdASogACAAAEcIhYWIhYSIAgICdaoD+AIIIQg9AP7/TRL//FhX8WFfxYV/8WFf/PzO7cX85gCjlYEAyACxAQAFEKwAGAAYWC/0AAhwAKOVgQGQALEBAAUQrAAYABhYL/QACHAAo5WBAlgAsQEABRCsABgAGFgv9AAIcACjlYEDIACxAQAFEKwAGAAYWC/0AAhwABxTu2uRu4+zgQC3iveBAfGCAaPwgQM=';
  // Fixed H.264/MP4 diagnostic: green 32x32, 2 seconds, faststart.
  const MP4_TEST='data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAANKbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAB9AAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAnV0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAB9AAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAACAAAAAgAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAfQAAAAAAABAAAAAAHtbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAAAoAAAAUABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABmG1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAVhzdGJsAAAAuHN0c2QAAAAAAAAAAQAAAKhhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAACAAIABIAAAASAAAAAAAAAABFUxhdmM2MS4xOS4xMDEgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAALmF2Y0MBQsAK/+EAFmdCwArZCWwEQAAAAwBAAAADAoPEiZIBAAVoy4PLIAAAABBwYXNwAAAAAQAAAAEAAAAUYnRydAAAAAAAAAucAAAAAAAAABhzdHRzAAAAAAAAAAEAAAAKAAAIAAAAABRzdHNzAAAAAAAAAAEAAAABAAAAHHN0c2MAAAAAAAAAAQAAAAEAAAAKAAAAAQAAADxzdHN6AAAAAAAAAAAAAAAKAAACjgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACQAAABRzdGNvAAAAAAAAAAEAAAN6AAAAYXVkdGEAAABZbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAsaWxzdAAAACSpdG9vAAAAHGRhdGEAAAABAAAAAExhdmY2MS43LjEwMwAAAAhmcmVlAAAC721kYXQAAAJwBgX//2zcRem95tlIt5Ys2CDZI+7veDI2NCAtIGNvcmUgMTY0IHIzMTA4IDMxZTE5ZjkgLSBILjI2NC9NUEVHLTQgQVZDIGNvZGVjIC0gQ29weWxlZnQgMjAwMy0yMDIzIC0gaHR0cDovL3d3dy52aWRlb2xhbi5vcmcveDI2NC5odG1sIC0gb3B0aW9uczogY2FiYWM9MCByZWY9MyBkZWJsb2NrPTE6MDowIGFuYWx5c2U9MHgxOjB4MTExIG1lPWhleCBzdWJtZT03IHBzeT0xIHBzeV9yZD0xLjAwOjAuMDAgbWl4ZWRfcmVmPTEgbWVfcmFuZ2U9MTYgY2hyb21hX21lPTEgdHJlbGxpcz0xIDh4OGRjdD0wIGNxbT0wIGRlYWR6b25lPTIxLDExIGZhc3RfcHNraXA9MSBjaHJvbWFfcXBfb2Zmc2V0PS0yIHRocmVhZHM9MSBsb29rYWhlYWRfdGhyZWFkcz0xIHNsaWNlZF90aHJlYWRzPTAgbnI9MCBkZWNpbWF0ZT0xIGludGVybGFjZWQ9MCBibHVyYXlfY29tcGF0PTAgY29uc3RyYWluZWRfaW50cmE9MCBiZnJhbWVzPTAgd2VpZ2h0cD0wIGtleWludD0yNTAga2V5aW50X21pbj01IHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhlYWQ9NDAgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4wMACAAAAAFmWIhAR8RigACknHAAEimOAAJZMnXXgAAAAGQZo4CPlgAAAABkGaVAI+WAAAAAZBmmAR8sAAAAAGQZqAEfLAAAAABkGaoBHywAAAAAZBmsAR8sAAAAAGQZrgEfLAAAAABkGbABDywAAAAAVBmyA/yw==';
  // Original synthetic courtyard animation, 192x108 VP8, 4s, no audio.
  // SHA256 a421780d6796d1215df23a6396c573e57fe06f1f1d3ffcb27dd1c8a7e8292660
  const SCENARIO_CLIP='data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAvuEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHGTbuMU6uEElTDZ1OsggETTbuMU6uEHFO7a1OsggvY7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmoCrXsYMPQkBNgIRMYXZmV0GETGF2ZkSJiECvQAAAAAAAFlSua8iuAQAAAAAAAD/XgQFzxYgAAAAAAAAAAZyBACK1nIN1bmSIgQCGhVZfVlA4g4EBI+ODhA7msoDgkLCBwLqBbJqBAlWwhFW5gQESVMNn0HNzzWPAi2PFiAAAAAAAAAABZ8iYRaOHRU5DT0RFUkSHi0xhdmMgbGlidnB4Z8ihRaOIRFVSQVRJT05Eh5MwMDowMDowNC4wMDAwMDAwMDAAH0O2dUpq54EAo0ezgQAAgHArAJ0BKsAAbAAABwiFhYiFhIgCAgNBSZF2lcgdvP+N/IDolPYTlydNdnz73+U35S/G3+S/GbzX90+gh/I/63+PH7s/4zkdc+8wj1B+c/3X+v/uTzCdx3/rvy1+Fv754Bv1H/IewD+Wv8n9tfxa/5v3Re1b80/xH+8/vvwD/yX+i/4T+2f4P/gf3D/9+GT9uvYq/WrQuwsx6Thwj7F2vF+en7ZAniDfBIiyjmdeXidOAfWuG7X4+ZgBXDqM9MSM+EB5UnnTZes02qJzvHlO67rfasa0QhFIEE/l4l0palge1uhFQEzOlsDWT5pJ63mA7IDrmn1K6PFC8BhxC/7/kxIN6sLoP2xBp7FpIXO+2myALMS7niq//j1b/8hC23uQ7eQQTCIiuLKDvs3lDuYQxPLi/tBnyLFGGjhbl4o/bwkVpxUMpvzaEfMfpty7Qkfy7OhiqtlY1a0aZ8guDU2Rr4JSmtW0AP7/8+XJmm647jyJoczzHgTdMJSU7O98qBWWEyPCjZmEl+qeshqyl3PcXpbIZtEsgaiApQpB/5EwYowKb6q//8qhKdEe0zv4So3QSn/GdTxtg3rrKfA4Bns6PMdB18OLpH5xKXrq5G699v2bB/r7ne+jm2naJW5US2pzFTCQZoB6y7bRuOQXgVFfwfudX73/XEOTUbOB/8ypyaAQjKtV3Sfx2/q+wkUhkJpGjiU23yFhqnEtvB5af69K0ZWKKu+nLWc574KfxafQOery1SH/sdUNhaLz6hVO3yL7Ih+JtrsogF+FihDXwTj7ptcnsObwSysuxDA9jQYA3x8XzcqpoUzJoKjpln5vW459FEFPiwbzOIhBeWRe4d4yUyiGEb2vnMaO2OF/y2dg8a18rhf5x5f4Y0mOjeSf44mdfZIZ+7rchOZKeori/4oH8udvUYJoL+NRIYnfgI1kQdZYE4+6bb0BvUl86xNz1BZEMvJULFzT3z77La27JpliKv8RY5vZbdm1OaOJPFj5oZl7Z/OP5qUTQSP/Rmn5p9ANq7C1crPi8IxY7IgYIJAallXVcyKWM16iRXlwHvmg8W2lY/k7/Qy4TMA/W3GwE2gjuyZZT9fOpQzR1UOFxfgMJiGRdEbnpXsixOaosQF0Z28qh71JoHYp051WUsUlxyCj1naxQbAgX3zr8S0iMfLI7miW2aHvqe5FPp8pPIG1AWqzl6fDPEJ5KPnuWj30PM67clbyKA/dVcz+9m13UE3JQasy+ftIkkLv7YgJJaypN9Fj0SX/YbLxNrwtzYYC6ljvmC9kORslrBwNBhOqCNOGcq+IVhmyTLkLPOyZ4zXloAud7xKoCNiSRJGTRBCtSttfjB1lwbTGRYZ+5B1qBP4GjGPYXVS+UAAbpAiL/Pq83gUpHTGxdSn14IqFwYiy+DI72FFJJSOXUIpnsosN+xIKAlLW8hBFDQ2psxxGJgMzvHou8J5ABRix1t+uj1b82CXlfygqHrPeCJp/IqlAEZeG0OSJAEsE9EKb/brwwH5f05uBHw81zUXYd1XzewDlIBj4hr6mQQuKHGTgM0znBTBYBzK7iwqbv9raK8MQQXeB/f5nzA40LB3O65aPJV5uI3eq23QxEFJiT9SLOusoznXaAC9BTsXIKYUEshfx8xBXxFdVv/64sdizPKvNOqUK+QZkCwCuCNoNz3i2WLctCG9ocrUJU7GRyAArNEj77ALlwSKgcJXfB0jFB2B13HfRF1Ua82g44D3ZGiWQoTISCVFqi77sQnVLYwiepOoFlkem+TrHjHtPEJnZ8Ar8j03ydY8dAAxrROkPUGuMLNkUr3s3OVYrk4Wbiz+aJDOWiVx55qyu2fvArEkgFdwIX0H9FiJ4PjXcjU0mKlXnOP6Aftk9OZGB0Proti/n5yfRDUip+tHVM0CtYDwufmENf0ULG0D5kvx954DTvZfnb8n9AxDJrXyVyLJboGPbZ66xckeoD775gBKGTfbTmHSscf8KSo/3l1wWKmGt0vsZK9yIPVU0rBCeZ+v+Et/y2V87hzupbnqSIjAPLPcs2N4v8JWqJLTbT2mCA5UrFOT4bKD3oWzN0Ql+RydFrYd8qemc11GUR7ACAR4QTCMoiTLs4TWvELTElSRFdrUn9iLBl5Pab83X/nzZrf1Yi2ljg+wntmI/Yluk4m+mkT9IfK2tNGz1lMw92S8d4tIsiTm+UeUoTo77tXvZM0awrktU82ihrQHCLSHI2Ex+kP5AMhb01rgS2ENA6O/wpn57EmAUV4hlv8zHyUUtoykJeXmF8OPrXXtcPWlyQv3384UlDwz8cH1Ru2jZmfl/2B1qTcUpBHMGbi7SjR+ahrLGDPH/r21ZqPWLhLdBcan/hnqZzHpJrvqCi+gpR6x+8YgClkx20KV/eUjXVmTq4ycE37eL5Nt9hCelHUBAPvK14AT18/KKMO+uQL9mHOUz2cP5BX0/Ob6o8slbAc9TX2+resM4tatBC8IouolbsWhQJkAeTH4V7J2u3yGc486/pR5zJ4/qMGhilp5eAL9lef8rchPclzsb1R0rtiH4XnZbjg2NWecI9eAhDQqiijxsSKJ947u+sb3cEfheQVkcv+Iv8DukvFvQbD4F4UGZM6D2XjCGyInVQmP08uQAo6CBAPoAsQIADRBkABgAGIgv9AAQyDJD9IlKdzNgLoLAAKOjgQH0AHEDAAkQZAAYABhYLRfoCHjAuyVzJ7Z2b/iVeQhLIACjn4EC7gDxAgAHEGQAGAAYWC436Ah/+BPUMw24S6yFXACjo4ED6ABxAwAHEGQAGAAYWF436BC+m1ddv+RQ9ieHC8dV6AAAo52BBOIAsQIADRBkABgAGFgvV+gIgmkehFIJncWgAKOegQXcANECAAkQZAAYABhYLsfoCIHe1mXrxxQHcsgAo0DTgQbWAPEFAAAQEBR63XH/GacV5xxM8L5HOk2ezNXNJ/ag1wqc22q86UbtIj4fJHE60E/q/FjAPIxg7IlAoZL3RS0B2oFnxF66z19V9ed4G6spgo9X8l6tvtTEhm3NRb+IMjcVWk/mwHUzuIpv00JfR2ijDTeVDGbEUgTA2MfzX+tKLpRIPul/bxjNW8D7D788w4iAsQPrqSPsival7bb/5kMRIhBOVGSAT/qhzsiSuGw/GV11gHIx9xnWCgjCgQCOPXQBFVjeW2oAlbDNd3VYD5BAgKOcgQfQAJECAAsQZAAYABhYL4gYCIF4qT2nC31QAKOfgQjKAPECAAkQZAAYABhYLnsgCIEqk13Zo8LQXgsgAKOggQnEABEDAAkQZAAYABhYLivoCH/4NExQQFt7hrbRgACjnoEKvgDRAgAJEGQAGAAYWC8H8AiCXcZDtV1qMDlAAKOdgQu4ALECAAMQZAAYABhYL0voCIJuJcYLTgVM2ACjnoEMsgDRAgAOEGQAGAAYWC7/+AiAEZTvF9aIXJ0AAKOggQ2sABEDAA0QZAAYABhYLi/wCH/7FqUdxhK25eqGEACjq4EOpgCxAwALEGQAGAAY0C3scBk0ZYWwCVNXStxbXCGih6IZQCROBOLFQAAcU7trkbuPs4EAt4r3gQHxggFo8IED';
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
      if(presentation!=='standard'&&(presentation!=='cam'||s.mode!=='scenario'))throw new TypeError('Local presentation only');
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
          const label=s.mode==='scenario'?'Lokal':diagnostic(s.mode)?(s.mode==='diagnostic-mp4'?'MP4-Test':'WebM-Test'):'Aufzeichnung';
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
