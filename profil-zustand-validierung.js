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
 return Object.freeze({gueltig,authOutboxPruefen,authJournalGueltig,MODULE_IDS,STATUS});
});
