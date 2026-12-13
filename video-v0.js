/* V0 player contract; no default sources or production startup hooks. */
(function(root){
  'use strict';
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
         !['embed','external','recorded'].includes(s.mode)) throw new TypeError('Video source');
      const sourceUrl=exactUrl(s.sourceUrl);
      if((s.mode!=='embed' && s.embedUrl!==undefined)||(s.mode!=='recorded' && s.mediaUrl!==undefined)) throw new TypeError('Unexpected media URL');
      catalog.set(s.id,Object.freeze({id:s.id,name:s.name,mode:s.mode,sourceUrl,
        embedUrl:s.mode==='embed'?exactUrl(s.embedUrl):null,
        mediaUrl:s.mode==='recorded'?exactUrl(s.mediaUrl):null}));
    }
    let panel=null, frame=null, media=null, active=null;
    function allowed(){try{return host.isConnected===true && permitted()===true;}catch(e){return false;}}
    function state(){return active?Object.freeze({id:active.id,mode:active.mode}):null;}
    function close(){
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
        const link=doc.createElement('a');link.textContent='Originalquelle öffnen';link.style.color='inherit';
        link.href=s.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';
        link.addEventListener('click',e=>{if(!allowed()){e.preventDefault();close();}});panel.append(link);
        if(s.mode==='recorded'){
          const player=doc.createElement('video');
          media=player;
          player.controls=true;player.preload='none';player.playsInline=true;
          player.setAttribute('aria-label',s.name);
          player.style.cssText='width:100%;aspect-ratio:16/9;background:#080c10;object-fit:contain;display:block;';
          const status=doc.createElement('output');
          status.setAttribute('role','status');status.textContent='Aufzeichnung · bereit zum Abspielen';
          const publish=text=>{if(media===player&&active===s&&allowed())status.textContent=text;};
          player.addEventListener('playing',()=>publish('Aufzeichnung · Wiedergabe'));
          player.addEventListener('waiting',()=>publish('Aufzeichnung · lädt'));
          player.addEventListener('pause',()=>publish('Aufzeichnung · pausiert'));
          player.addEventListener('ended',()=>publish('Aufzeichnung · beendet'));
          player.addEventListener('error',()=>publish('Aufzeichnung · nicht verfügbar'));
          player.addEventListener('play',()=>{if(media===player&&!allowed())close();});
          player.src=s.mediaUrl;panel.prepend(player,status);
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
