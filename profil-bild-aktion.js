/* S2b-3b: detached image actions and confirmed publication boundary.
   No access to DOM, storage or live objects except trusted callbacks.
   Dossier creation/deletion and import are deliberately separate. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./profil-bild-codec'));
 else root.PROFIL_BILD_AKTION=factory(root.PROFIL_BILD_CODEC);
})(typeof globalThis==='object'?globalThis:this,function(C){
 'use strict';
 const TYPEN=Object.freeze(['DOSSIER_BILD','LEGENDE_BILD','DOSSIER_FOTO_HINZU','DOSSIER_FOTO_ENTFERNT']);
 const own=(o,k)=>o&&Object.prototype.hasOwnProperty.call(o,k);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const fail=(grund,sperren=false)=>({ok:false,grund,sperren});
 const same=(a,b)=>a&&b&&a.zustand===b.zustand&&a.profil===b.profil;
 const kuerzen=(t,n)=>t.length>n?t.slice(0,n-1)+'…':t;
 function vorbereiten(vor,a,{ziel,zeit,protokoll,spiegeln,validieren}={}){
  try{
   if(!vor||typeof vor.zustand!=='string'||typeof vor.profil!=='string'||!obj(a)||!TYPEN.includes(a.type)||
      typeof a.id!=='string'||!a.id||typeof ziel!=='function'||typeof protokoll!=='function'||typeof spiegeln!=='function'||typeof validieren!=='function'||
      typeof zeit!=='string'||!Number.isFinite(Date.parse(zeit)))return fail('Bildaktionsauftrag ungültig');
   const st=JSON.parse(vor.zustand),r=C.referenzen(vor.profil);
   if(!r.ok||!obj(st)||!validieren(st,r.profil))return fail('Ausgangsbestand ungültig');
   const pr=r.profil,L=a.type==='LEGENDE_BILD',g=a.type.startsWith('DOSSIER_FOTO_');
   const z=ziel(a.type,a.id,st,pr);
   if(!obj(z)||z.id!==a.id||typeof z.name!=='string'||(L&&typeof z.bezeichnung!=='string')||(!L&&(pr.gesperrt||[]).includes(a.id)))return fail('Bildziel nicht freigegeben');
   if(!obj(pr.bilder)||!obj(pr.galerie))return fail('Bildcontainer ungültig');
   const k=L?'legende-'+a.id:a.id,datensaetze=[];
   let e,foto=null;
   const bild=()=>{
    const x=C.referenz(a.bild);
    if(!x.ok)throw Error('Bildrohtext ungültig');
    datensaetze.push({ref:x.ref,roh:a.bild});
    return {...x.ref};
   };
   const kb=()=>Math.round(a.bild.length/1024)+' kB';
   if(!g){
    const detail=L?z.bezeichnung+' ('+z.name+')':z.id+' '+z.name;
    if(a.bild===null){
     if(!own(pr.bilder,k))return {ok:true,status:'unveraendert'};
     delete pr.bilder[k];
     e={modul:L?'Profil':'Dossier',aktion:L?'Lichtbild der Identität entfernt':'Lichtbild entfernt',detail};
    }else{
     Object.defineProperty(pr.bilder,k,{value:bild(),enumerable:true,writable:true,configurable:true});
     e={modul:L?'Profil':'Dossier',aktion:L?'Lichtbild der Identität gesetzt':'Lichtbild gesetzt',detail:detail+(L?', '+kb():' ('+kb()+')')};
    }
   }else{
    const l=own(pr.galerie,k)?pr.galerie[k]:[];
    if(!Array.isArray(l))return fail('Galerie ungültig');
    const ids=new Set();
    let nr=0;
    for(const f of l){
     const m=f&&typeof f.id==='string'&&/^G-(\d+)$/.exec(f.id),n=m?Number(m[1]):NaN;
     if(!Number.isSafeInteger(n)||n<1||ids.has(f.id))return fail('Galeriekennung ungültig oder mehrdeutig');
     ids.add(f.id);nr=Math.max(nr,n);
    }
    if(a.type==='DOSSIER_FOTO_HINZU'){
     if(l.length>=60)return fail('Höchstens 60 Aufnahmen je Dossier');
     if(nr>=Number.MAX_SAFE_INTEGER)return fail('Galeriekennungen erschöpft');
     foto='G-'+String(nr+1).padStart(3,'0');
     const f={id:foto,t:zeit,bild:bild(),text:String(a.text||'').trim().slice(0,200)};
     Object.defineProperty(pr.galerie,k,{value:l.concat(f),enumerable:true,writable:true,configurable:true});
     e={modul:'Dossier',aktion:'Aufnahme hinzugefügt',detail:z.id+' '+z.name+': '+foto+(f.text?' ('+kuerzen(f.text,80)+')':'')+', '+kb()};
    }else{
     if(typeof a.foto!=='string'||!ids.has(a.foto))return {ok:true,status:'unveraendert'};
     foto=a.foto;
     const rest=l.filter(f=>f.id!==foto);
     if(rest.length)pr.galerie[k]=rest;else delete pr.galerie[k];
     e={modul:'Dossier',aktion:'Aufnahme entfernt',detail:z.id+' '+z.name+': '+foto};
    }
   }
   e.t=zeit;protokoll(st,pr,e,a.type);spiegeln(st,pr);
   const nach={zustand:JSON.stringify(st),profil:JSON.stringify(pr)};
   if(!C.referenzen(nach.profil).ok||validieren(st,pr)!==true)return fail('Zielbestand ungültig');
   return {ok:true,status:'vorbereitet',nach,datensaetze,ereignis:e,foto};
  }catch(e){return fail('Bildaktion konnte nicht vorbereitet werden: '+(e.message||''));}
 }
 // No direct publication until the writer confirms the exact prepared pair.
 // "aktuell" is the caller's synchronous live snapshot+authorization guard.
 // The caller must serialize every other writer during this operation.
 async function ausfuehren(writer,vor,plan,{aktuell,publizieren}={}){
  if(!plan?.ok||plan.status!=='vorbereitet'||typeof writer?.schreiben!=='function'||
     typeof aktuell!=='function'||typeof publizieren!=='function')return fail('Bildaktionsgrenze fehlt');
  try{
   const alt={...vor},neu={...plan.nach};
   if(aktuell()!==true)return fail('Bildauftrag veraltet');
   const r=await writer.schreiben({vor:alt,nach:neu,datensaetze:plan.datensaetze,freigabe:aktuell});
   if(!r.ok)return r;
   if(!same(r.paar,neu)||aktuell()!==true)return {...fail('Gespeicherter Bildstand nicht zur Übernahme bestätigt',true),gespeichert:true};
   if(publizieren(neu)!==true)return {...fail('Bildstand gespeichert, Sitzungsübernahme nicht bestätigt',true),gespeichert:true};
   return {ok:true,status:r.status,foto:plan.foto};
  }catch(e){return fail('Bildaktionsausgang nicht bestätigt',true);}
 }
 return Object.freeze({TYPEN,vorbereiten,ausfuehren});
});
