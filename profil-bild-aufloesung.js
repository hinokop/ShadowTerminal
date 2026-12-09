/* S2b-1: revocable, targeted image consumers. No live application
   integration, persistent cache, DOM ownership or storage writes.
   Trusted callers provide synchronous session/target authorization,
   current binding+revision and synchronous render/clear callbacks. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./profil-bild-codec'),require('./profil-bild-idb'));
 else root.PROFIL_BILD_AUFLOESUNG=factory(root.PROFIL_BILD_CODEC,root.PROFIL_BILD_IDB);
})(typeof globalThis==='object'?globalThis:this,function(C,I){
 'use strict';
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const same=(a,b)=>C.refOk(a)&&C.refOk(b)&&a.id===b.id&&a.laenge===b.laenge;
 const fail=status=>({ok:false,status});
 // This is the established terminal BYTES approximation, including
 // historical accepted base64 text. No new decoding/normalization.
 function bytes(roh){
  const m=/^data:[^,]*;base64,(.*)$/.exec(roh);
  return m?Math.floor(m[1].length*3/4)-(m[1].endsWith('==')?2:m[1].endsWith('=')?1:0):'-';
 }
 function selektor(x){
  if(!obj(x)||!['portrait','identitaet','galerie'].includes(x.art)||typeof x.id!=='string'||!x.id)return null;
  if(x.art==='galerie'){
   if(Object.keys(x).length!==3||typeof x.foto!=='string'||!x.foto)return null;
   return Object.freeze({art:x.art,id:x.id,foto:x.foto});
  }
  return Object.keys(x).length===2?Object.freeze({art:x.art,id:x.id}):null;
 }
 function erstellen({freigabe,bindungLesen,quelle}={}){
  if(typeof freigabe!=='function'||typeof bindungLesen!=='function'||typeof quelle!=='function')throw new Error('Bildzugriffsvertrag fehlt');
  const aktiv=new Map();
  let widerruf=false;
  function entfernen(slot,erwartet){
   const alt=aktiv.get(slot);
   if(!alt||erwartet&&alt!==erwartet)return true;
   aktiv.delete(slot);
   try{alt.leeren();return true;}catch(e){return false;}
  }
  function widerrufen(){
   // Delete all handles before clearing any sink; no reentrant start.
   if(widerruf)return false;
   widerruf=true;
   const alte=[...aktiv.values()];aktiv.clear();
   let ok=true;
   try{for(const a of alte)try{a.leeren();}catch(e){ok=false;}}
   finally{widerruf=false;}
   return ok;
  }
  function aktuell(a){
   try{
    if(widerruf||aktiv.get(a.slot)!==a||freigabe(a.bindung)!==true)return false;
    const jetzt=bindungLesen(a.bindung);
    return !!jetzt&&jetzt.revision===a.revision&&same(jetzt.ref,a.ref);
   }catch(e){return false;}
  }
  async function anfordern(slot,b,{setzen,leeren,modus='bild'}={}){
   if(widerruf||slot===null||slot===undefined||typeof setzen!=='function'||typeof leeren!=='function'||!['bild','bytes'].includes(modus))return fail('ungueltig');
   if(!entfernen(slot)||aktiv.has(slot))return fail('widerruf-nicht-bestaetigt');
   // Clear the new consumer before any asynchronous work. Callers must
   // use unique slots for independent DOM/terminal consumers.
   try{leeren();}catch(e){return fail('widerruf-nicht-bestaetigt');}
   const bindung=selektor(b);
   if(!bindung||widerruf||aktiv.has(slot))return fail('ungueltig');
   let a;
   try{
    if(freigabe(bindung)!==true)return fail('gesperrt');
    const x=bindungLesen(bindung);
    if(!x||!C.refOk(x.ref)||!(typeof x.revision==='string'||Number.isSafeInteger(x.revision)))return fail('bindung-fehlt');
    a={slot,bindung,revision:x.revision,ref:Object.freeze({...x.ref}),leeren};
    aktiv.set(slot,a);
    if(!aktuell(a)){entfernen(slot,a);return fail('widerrufen');}
    const d=await quelle(a.ref,()=>aktuell(a));
    if(!aktuell(a)){entfernen(slot,a);return fail('widerrufen');}
    if(!C.datensatzOk(d)||!same(d.ref,a.ref)){entfernen(slot,a);return fail('bildbestand-ungueltig');}
    if(!aktuell(a)){entfernen(slot,a);return fail('widerrufen');}
    // No payload returned through the promise. Publish synchronously,
    // with an active clearing handle retained until explicit removal.
    setzen(modus==='bytes'?bytes(d.roh):d.roh);
    if(!aktuell(a)){entfernen(slot,a);return fail('widerrufen');}
    return {ok:true,status:'gesetzt'};
   }catch(e){
    if(a){const warAktuell=aktuell(a);entfernen(slot,a);return fail(warAktuell?'bildbestand-nicht-lesbar':'widerrufen');}
    return fail('gesperrt');
   }
  }
  return Object.freeze({anfordern,entfernen:slot=>entfernen(slot),widerrufen});
 }
 const idbQuelle=idb=>(ref,aktuell)=>I.bildQuelle(idb,ref,aktuell);
 return Object.freeze({erstellen,idbQuelle,bytes});
});
