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

 return Object.freeze({gueltig,MODULE_IDS,STATUS});
});
