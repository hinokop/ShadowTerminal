/* S2b-3a: isolated v3 pair writer. The caller owns authorization,
   exclusive Web Lock, full semantic validation and live publication.
   The inventory is private, tied to one exact verified raw pair.
   No physical deletion; an abandoned stage is a retained orphan. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./profil-bild-codec'),require('./profil-bild-idb'),require('./karte-geometrie-profil'),require('./profil-zustand-validierung'));
 else root.PROFIL_BILD_SCHREIBEN=factory(root.PROFIL_BILD_CODEC,root.PROFIL_BILD_IDB,root.KARTE_GEOMETRIE_PROFIL,root.PROFIL_ZUSTAND_VALIDIERUNG);
})(typeof globalThis==='object'?globalThis:this,function(C,I,P,V){
 'use strict';
 const BASIS='fieldterminal.v1',PROFIL=BASIS+'.profil',MARKER=BASIS+'.bildmigration',K5=BASIS+'.geometrie-transaktion';
 const busy=new WeakSet();
 const fail=(grund,sperren=false)=>({ok:false,grund,sperren});
 const same=(a,b)=>a.zustand===b.zustand&&a.profil===b.profil;
 const pair=x=>{if(!x||typeof x.zustand!=='string'||typeof x.profil!=='string')throw Error('Rohpaar fehlt');return {zustand:x.zustand,profil:x.profil};};
 const map=refs=>new Map(refs.map(r=>[r.id,{...r}]));
 const has=(m,r)=>C.refOk(r)&&m.get(r.id)?.laenge===r.laenge;
 function union(a,b){
  const u=map(a);
  for(const r of b){if(u.has(r.id)&&!has(u,r))throw Error('Referenzkonflikt');u.set(r.id,{...r});}
  return u;
 }
 function exakt(s,p,freigabe){
  return typeof freigabe==='function'&&freigabe()===true&&s.getItem(MARKER)===null&&s.getItem(K5)===null&&same({zustand:s.getItem(BASIS),profil:s.getItem(PROFIL)},p);
 }
 function pruefen(p,validieren){
  const r=C.referenzen(p.profil);
  if(!r.ok||!V.dossierImportHistorie(r.profil)||typeof validieren!=='function'||validieren(JSON.parse(p.zustand),JSON.parse(p.profil))!==true)throw Error('Rohpaar ungültig');
  return r.referenzen;
 }
 async function erstellen(s,idb,{vor,freigabe,validieren}={}){
  if(!s||typeof s!=='object'||busy.has(s))return fail('Bildschreibvorgang bereits aktiv oder Speicher fehlt');
  busy.add(s);
  let db,stand,inventar,geschlossen=false;
  try{
   stand=pair(vor);
   if(!exakt(s,stand,freigabe))return fail('Schreibgrenze nicht bestätigt',true);
   const refs=pruefen(stand,validieren);
   db=await I.oeffnen(idb,undefined,{nurVorhanden:true});
   if(!exakt(s,stand,freigabe))return fail('Schreibgrenze geändert',true);
   const x=await I.referenzenPruefen(db,refs);
   if(!x.ok||x.anzahl!==refs.length||!exakt(s,stand,freigabe))return fail('Ausgangsinventar nicht bestätigt',true);
   inventar=map(refs);
  }catch(e){return fail('Ausgangsinventar nicht prüfbar',true);}
  finally{if(db)db.close();busy.delete(s);}
  function widerrufen(){geschlossen=true;inventar.clear();}
  async function schreiben({vor,nach,datensaetze=[],freigabe:aktion}={}){
   if(geschlossen||busy.has(s))return fail('Bildschreibvorgang nicht verfügbar');
   busy.add(s);
   let db;
   try{
    const alt=pair(vor),neu=pair(nach);
    const gate=()=>!geschlossen&&typeof aktion==='function'&&aktion()===true&&exakt(s,alt,freigabe)&&same(alt,stand);
    if(!gate())return fail('Bildauftrag veraltet oder nicht freigegeben');
    if(!V.dossierImportUebergang(JSON.parse(alt.profil),JSON.parse(neu.profil)))return fail('Importhistorie widersprüchlich');
    const vorher=pruefen(alt,validieren),nachher=pruefen(neu,validieren),u=union(vorher,nachher);
    if(vorher.length!==inventar.size||!vorher.every(r=>has(inventar,r)))return fail('Ausgangsinventar widersprüchlich',true);
    if(!Array.isArray(datensaetze))return fail('Bildauftrag ungültig');
    const ziel=map(nachher),neuDaten=new Map();
    for(const d of datensaetze){
     if(!C.datensatzOk(d)||!has(ziel,d.ref))return fail('Nicht gebundener oder ungültiger Bilddatensatz');
     const altD=neuDaten.get(d.ref.id);
     if(altD&&altD.roh!==d.roh)return fail('Bilddatensatz kollidiert');
     if(!altD)neuDaten.set(d.ref.id,{ref:{...d.ref},roh:d.roh});
    }
    for(const r of nachher)if(!has(inventar,r)&&!neuDaten.has(r.id))return fail('Neuer Bilddatensatz fehlt');
    if(neuDaten.size){
     db=await I.oeffnen(idb,undefined,{nurVorhanden:true});
     if(!gate())return fail('Bildauftrag widerrufen');
     const staged=await I.bilderStaging(db,[...neuDaten.values()]);
     if(staged.length!==neuDaten.size||!staged.every(r=>has(ziel,r)&&neuDaten.has(r.id)))return fail('Bildstaging nicht bestätigt',true);
     if(!gate())return fail('Bildauftrag widerrufen');
    }
    // Ordinary metadata-only mutations never re-read every payload.
    // Previously verified current refs and independently staged refs
    // cover the union, including references removed by this commit.
    if(!gate())return fail('Bildauftrag widerrufen');
    const ergebnis=P.transaktion(s,BASIS,alt,neu,{v3:true,bilderGueltig:refs=>
      gate()&&refs.length===u.size&&refs.every(r=>has(u,r)&&(has(inventar,r)||neuDaten.has(r.id)))});
    if(!ergebnis.ok){if(ergebnis.sperren)widerrufen();return ergebnis;}
    if(geschlossen||freigabe()!==true||aktion()!==true||!exakt(s,neu,freigabe)){
     widerrufen();return {...fail('Transaktionsausgang nicht bestätigt',true),gespeichert:true};
    }
    stand=neu;inventar=ziel;
    return {...ergebnis,paar:{...stand}};
   }catch(e){
    // No K5 transaction has begun unless the core returned or threw.
    // Never attempt independent compensation here.
    widerrufen();return fail('Bildschreibausgang nicht bestätigt; Rohstand prüfen',true);
   }finally{if(db)db.close();busy.delete(s);}
  }
  return {ok:true,schreiben,widerrufen};
 }
 return Object.freeze({erstellen});
});
