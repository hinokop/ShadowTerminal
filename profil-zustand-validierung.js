/* Shared state-v5 validation, available before the application loader.
   The existing validation semantics are retained; no storage or live STATE. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.PROFIL_ZUSTAND_VALIDIERUNG=factory();
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const MODULE_IDS=Object.freeze(['profil','mission','dossier','komm','extraktion','karte','akten','x','verstaerkung','freigabe']);
 const STATUS=Object.freeze(['Ruhend','Standby','Aktiv','Erhöhtes Risiko','Extraktion ausstehend']);
 function gueltig(x,S) {
  try {
    const iso = function (t) { return typeof t === 'string' && !isNaN(Date.parse(t)); };
    const obj = function (o) { return !!o && typeof o === 'object' && !Array.isArray(o); };
    const D = x && x.dossiers;
    return !!x && x.version === 5 && iso(x.t0) &&
      obj(x.ui) && MODULE_IDS.includes(x.ui.modul) &&
      obj(x.seq) && typeof x.seq.log === 'number' &&
      obj(x.agent) && STATUS.includes(x.agent.status) && S.missionen.some(m=>m.legenden.some(l=>l.id===x.agent.legende)) &&
      obj(x.agent.checkin) && iso(x.agent.checkin.t) && obj(x.agent.dokumente) &&
      typeof x.agent.notizen === 'string' && typeof x.agent.einschraenkungen === 'string' &&
      obj(D) && obj(D.entitaeten) && Array.isArray(D.eigene) && Array.isArray(D.eigeneKanten) &&
      D.eigene.every(function (e) { return obj(e) && typeof e.id === 'string'; }) &&
      /* Nur der zu prüfende Snapshot zählt; STATE ist beim Journal-Wiederanlauf noch nicht initialisiert. */
      (S.entitaeten.concat(S.standard.dossiers, D.eigene).some(function (e) { return e.id === D.auswahl; })) &&
      S.entitaeten.concat(S.standard.dossiers).every(function (e) { return obj(D.entitaeten[e.id]) && Array.isArray(D.entitaeten[e.id].notizen); }) &&
      Array.isArray(x.log) && (x.authNachweis === undefined || (obj(x.authNachweis) && typeof x.authNachweis.strom==='string' && /^[a-f0-9]{32}$/.test(x.authNachweis.strom) && Number.isSafeInteger(x.authNachweis.nr) && x.authNachweis.nr>0)) && (x.alterung === undefined || obj(x.alterung)) &&
      (x.altbestand === undefined || obj(x.altbestand));
  } catch (e) { return false; }
}

function authOutboxPruefen(roh,st){
  try{
    const n=st?.authNachweis;
    if(n!==undefined&&(!n||!/^[a-f0-9]{32}$/.test(n.strom||'')||!Number.isSafeInteger(n.nr)||n.nr<1))return null;
    if(roh===null)return n===undefined?{v:1,strom:null,seq:0,eintraege:[]}:null;
    const q=JSON.parse(roh),l=q?.eintraege;
    if(q?.v!==1||!/^[a-f0-9]{32}$/.test(q.strom||'')||!Number.isSafeInteger(q.seq)||q.seq<0||
       !Array.isArray(l)||l.length>1024||l.length>q.seq||(n&&n.strom!==q.strom))return null;
    const nr=n?.nr||0;
    if(nr>q.seq||q.seq-l.length>nr)return null;
    const ids=new Set();
    for(let i=0;i<l.length;i++){
      const e=l[i];
      if(!e||e.nr!==q.seq-l.length+i+1||!/^[a-f0-9]{32}$/.test(e.uid||'')||ids.has(e.uid)||
        e.modul!=='System'||typeof e.aktion!=='string'||e.aktion.length>120||typeof e.detail!=='string'||e.detail.length>1000||
        typeof e.t!=='string'||!Number.isFinite(Date.parse(e.t)))return null;
      ids.add(e.uid);
    }
    return q;
  }catch(e){return null;}
}
 // A pending undo journal may contain a newer receipt, but must never
 // roll the local receipt stream backward as a committed target.
 function authJournalGueltig(roh,vor,nach){
  if(!authOutboxPruefen(roh,vor)||!authOutboxPruefen(roh,nach))return false;
  const a=vor.authNachweis,b=nach.authNachweis;
  return !a||!!b&&a.strom===b.strom&&b.nr>=a.nr;
 }
 // Shared file metadata contract, available before the normal loader.
 const DATEI_MAX=20*1024*1024;
 const slots=Object.freeze(['identitaet:haupt:H-01','identitaet:haupt:H-02','identitaet:ausweich:A-01','identitaet:ausweich:A-02','identitaet:grenz:G-01','identitaet:grenz:G-02']);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const hashOk=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 function dateimetadatenGueltig(f){
  return !!f&&typeof f.dateiname==='string'&&f.dateiname.length<=1024&&
   typeof f.typ==='string'&&f.typ.length<=1024&&Number.isSafeInteger(f.groesse)&&
   f.groesse>=0&&f.groesse<=DATEI_MAX&&(f.hash===null||hashOk(f.hash));
 }
 function fehlendeDateiGueltig(f){
  const m=f?.dateiAusstehend;
  return obj(m)&&Object.keys(m).length===3&&m.v===1&&m.grund==='nicht-mitgeliefert'&&
   typeof m.quellschluessel==='string'&&m.quellschluessel.length>0&&m.quellschluessel.length<=1024&&
   f.anhang===false&&dateimetadatenGueltig(f);
 }
 function identitaetAnlageRef(f){
  return obj(f)&&Object.keys(f).length===5&&['anhang','dateiname','groesse','typ','hash'].every(k=>own(f,k))&&
   typeof f.anhang==='string'&&/^ANH-ID-[a-f0-9]{32}$/.test(f.anhang)&&dateimetadatenGueltig(f)&&hashOk(f.hash);
 }
 function identitaetAnlagenGueltig(p,keys=slots){
  if(!own(p,'identitaetAnlagen'))return true;
  if(!obj(p.identitaetAnlagen))return false;
  const refs=new Set(),allowed=new Set(keys);
  for(const [k,f] of Object.entries(p.identitaetAnlagen)){
   if(!allowed.has(k))return false;
   if(f===false)continue;
   if(!identitaetAnlageRef(f)||refs.has(f.anhang))return false;
   refs.add(f.anhang);
  }
  return true;
 }
 // Union over both journal sides. A legacy null hash is not a verified
 // digest; do not silently assign a new baseline or follow provenance keys.
 function dateireferenzen(profile){
  try{
   if(!Array.isArray(profile)||!profile.length)return null;
   const refs=new Map();let ohneHash=0,fehlend=0,anlagen=0;
   const add=(f,art)=>{
    const alt=refs.get(f.anhang);
    if(alt&&(alt.art!==art||alt.groesse!==f.groesse||alt.typ!==f.typ||
      alt.hash!==null&&f.hash!==null&&alt.hash!==f.hash))throw Error('Dateireferenzkonflikt');
    refs.set(f.anhang,{key:f.anhang,art,groesse:f.groesse,typ:f.typ,hash:f.hash??alt?.hash??null});
   };
   for(const p of profile){
    if(!obj(p)||!identitaetAnlagenGueltig(p))return null;
    const R=p.recherche;
    if(own(p,'recherche')&&(!obj(R)||own(R,'fassungen')&&!Array.isArray(R.fassungen)))return null;
    for(const f of R?.fassungen||[]){
     if(!obj(f))return null;
     if(own(f,'dateiAusstehend')){
      if(!fehlendeDateiGueltig(f))return null;
      fehlend++;continue;
     }
     if(f.anhang===false||f.anhang===null||f.anhang===undefined)continue;
     if(typeof f.anhang!=='string'||!f.anhang.startsWith('ANH-')||f.anhang.length>1024||
        f.anhang.startsWith('ANH-ID-')||!dateimetadatenGueltig(f))return null;
     if(f.anhang.startsWith('ANH-V3-')&&(!/^ANH-V3-[a-f0-9]{32}$/.test(f.anhang)||!hashOk(f.hash)))return null;
     if(f.hash===null)ohneHash++;
     add(f,'recherche');
    }
    for(const f of Object.values(p.identitaetAnlagen||{})){
     if(f===false)continue;
     anlagen++;add(f,'identitaet');
    }
   }
   return {referenzen:[...refs.values()],ohneHash,fehlend,anlagen};
  }catch(e){return null;}
 }
 return Object.freeze({gueltig,authOutboxPruefen,authJournalGueltig,dateimetadatenGueltig,fehlendeDateiGueltig,identitaetAnlageRef,identitaetAnlagenGueltig,dateireferenzen,DATEI_MAX,MODULE_IDS,STATUS});
});
