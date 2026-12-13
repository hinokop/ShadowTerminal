/* V0 player contract; no default sources or production startup hooks. */
(function(root){
  'use strict';
  // Fixed offline diagnostic clip; no arbitrary data/file URLs admitted.
  // Generated VP8 WebM, 32x32, 1 second, no provider content.
  const TEST_CLIP='data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAJdEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggJH7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAj0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIA20eryR9qUacgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QL68IA4JCwgSC6gSCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WIA20eryR9qUZnyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAxLjAwMDAwMDAwMAAfQ7Z1QJ7ngQCjvYEAAIDQAgCdASogACAAAEcIhYWIhYSIAgICdaoD+AIIIQg9AP7/TRL//FhX8WFfxYV/8WFf/PzO7cX85gCjlYEAyACxAQAFEKwAGAAYWC/0AAhwAKOVgQGQALEBAAUQrAAYABhYL/QACHAAo5WBAlgAsQEABRCsABgAGFgv9AAIcACjlYEDIACxAQAFEKwAGAAYWC/0AAhwABxTu2uRu4+zgQC3iveBAfGCAaPwgQM=';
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
         !['embed','external','recorded','diagnostic'].includes(s.mode)) throw new TypeError('Video source');
      if(s.mode==='diagnostic'&&s.sourceUrl!==undefined)throw new TypeError('Diagnostic source URL');
      const sourceUrl=s.mode==='diagnostic'?null:exactUrl(s.sourceUrl);
      if((s.mode!=='embed' && s.embedUrl!==undefined)||(s.mode!=='recorded' && s.mediaUrl!==undefined)) throw new TypeError('Unexpected media URL');
      catalog.set(s.id,Object.freeze({id:s.id,name:s.name,mode:s.mode,sourceUrl,
        embedUrl:s.mode==='embed'?exactUrl(s.embedUrl):null,
        mediaUrl:s.mode==='recorded'?exactUrl(s.mediaUrl):s.mode==='diagnostic'?TEST_CLIP:null}));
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
    function open(id){
      if(!allowed()){close();return null;}
      const s=catalog.get(id);
      if(!s){close();return null;}
      if(active===s && panel && panel.isConnected)return state();
      close();
      try{
        panel=doc.createElement('section');
        panel.setAttribute('aria-label','Videoquelle');
        panel.style.cssText='display:grid;gap:8px;min-width:0;';
        const heading=doc.createElement('h3');heading.textContent=s.name;panel.append(heading);
        const stop=doc.createElement('button');stop.type='button';stop.textContent='Schließen';
        stop.addEventListener('click',close);panel.append(stop);
        if(s.sourceUrl){
          const link=doc.createElement('a');link.textContent='Originalquelle öffnen';link.style.color='inherit';
          link.href=s.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';
          link.addEventListener('click',e=>{if(!allowed()){e.preventDefault();close();}});panel.append(link);
        }
        if(s.mode==='recorded'||s.mode==='diagnostic'){
          const player=doc.createElement('video');
          media=player;
          player.controls=true;player.preload='none';player.playsInline=true;
          player.setAttribute('aria-label',s.name);
          player.style.cssText='width:100%;aspect-ratio:16/9;background:#080c10;object-fit:contain;display:block;';
          const status=doc.createElement('output'),start=doc.createElement('button');
          const label=s.mode==='diagnostic'?'Lokaler Test':'Aufzeichnung';
          status.setAttribute('role','status');status.textContent=label+' · bereit zum Abspielen';
          start.type='button';start.textContent='Abspielen / erneut versuchen';
          let timer=null,failed=false,attempt=0,progress=0;
          const current=()=>media===player&&active===s&&allowed();
          const publish=text=>{if(current())status.textContent=label+' · '+text;};
          const clear=()=>{if(timer!==null){clearTimeout(timer);timer=null;}};
          stopMediaTimer=clear;
          const diagnose=()=>{
            const code=player.error?.code;
            return ({1:'Abruf abgebrochen (E1)',2:'Netzwerkfehler (E2)',3:'Dekodierfehler (E3)',4:'Quelle oder Format nicht unterstützt (E4)'})[code]||'Wiedergabe nicht verfügbar';
          };
          const fail=text=>{if(!current())return;failed=true;clear();publish(text);};
          const arm=()=>{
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
            if(failed)return;
            progress=player.currentTime;publish('verbindet');arm();
          });
          player.addEventListener('loadedmetadata',()=>{if(!failed)publish('Metadaten geladen');});
          player.addEventListener('playing',()=>{if(!failed){publish('Wiedergabe');arm();}});
          for(const event of ['waiting','stalled'])player.addEventListener(event,()=>{
            if(current()&&!failed&&!player.paused){publish('wartet auf Mediendaten');if(timer===null)arm();}
          });
          player.addEventListener('timeupdate',()=>{
            if(current()&&!failed&&!player.paused&&player.currentTime>progress){
              progress=player.currentTime;publish('Wiedergabe');arm();
            }
          });
          player.addEventListener('pause',()=>{
            clear();if(!failed&&!player.ended)publish(player.readyState<2?'pausiert · noch kein Bild':'pausiert');
          });
          player.addEventListener('ended',()=>{clear();if(!failed)publish('beendet');});
          player.addEventListener('error',()=>{if(!failed)fail(diagnose());});
          start.addEventListener('click',()=>{
            if(!current())return;
            ++attempt;
            if(failed||player.error||!player.hasAttribute('src')){
              failed=false;player.src=s.mediaUrl;player.load();
            }
            const n=attempt;
            progress=player.currentTime;publish('verbindet');arm();
            try{
              Promise.resolve(player.play()).catch(e=>{
                if(current()&&n===attempt&&!failed)fail(player.error?diagnose():
                  e?.name==='NotAllowedError'?'Wiedergabe vom Browser blockiert':'Wiedergabestart fehlgeschlagen');
              });
            }catch(e){if(current()&&n===attempt&&!failed)fail(diagnose());}
          });
          player.src=s.mediaUrl;panel.prepend(player,status,start);

        }
        if(s.mode==='embed'){
          frame=doc.createElement('iframe');frame.title=s.name;
          frame.setAttribute('sandbox','allow-scripts');
          frame.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; display-capture 'none'");
          frame.referrerPolicy='no-referrer';
          frame.src=s.embedUrl;panel.append(frame);
        }
        if(!allowed()){close();return null;}
        host.append(panel);active=s;return state();
      }catch(e){close();throw e;}
    }
    return Object.freeze({open,close,sync,state});
  }
  const api=Object.freeze({create});
  if(typeof module==='object' && module.exports)module.exports=api;
  else root.VIDEO_V0=api;
})(typeof globalThis==='object'?globalThis:this);
