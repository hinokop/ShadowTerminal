/* Register every cooperating document BEFORE the primary loaders run.
   Existing v1 applications share the lock (including VFS multiwindow use).
   Recovery and v2 require exclusive ownership of the same lock.
   A held lock lasts for the document lifetime; no heartbeat can steal it. */
(function(root){
  'use strict';
  let modus='wartet',freigeben=null,geteiltFertig=null,exklusivFertig=null;
  const BASIS='fieldterminal.v1',NAME='shadow-terminal.'+BASIS,NEU=BASIS+'.ersteinrichtung-v3';
  root.K5_SCHREIBZUGRIFF=Object.freeze({
    speicherBasis:BASIS,
    get modus(){return modus;},
    get exklusiv(){return modus==='exklusiv';},
    get automatischeUebernahme(){return bestandsUebernahmeAktiv();},
    get schreibbar(){return ['geteilt','exklusiv','altbrowser'].includes(modus);},
    exklusivWechseln,geteiltWechseln
  });
  const doc=root.document;
  const form=doc.getElementById('gate-form'),msg=doc.getElementById('gate-msg');
  const sperre=text=>{
    modus='gesperrt';form.hidden=true;
    // Also cover partial loader failures after the gate was initialized.
    const service=doc.getElementById('gate-service');if(service)service.hidden=true;
    msg.textContent=text;msg.setAttribute('role','alert');
  };
  // Pre-authentication diagnostics: fixed public categories only.
  const START_DIAG=Object.freeze({
    LEASE_OR_MARKER:'Exklusive Speichergrenze nicht bestätigt.',
    JOURNAL_INVALID:'Transaktionsjournal ungültig.',
    PROFILE_INVALID:'Profilstruktur ungültig.',
    REFERENCE_INVALID:'Recherche- oder Kartenbezüge nicht bestätigt.',
    STATE_INVALID:'Zustandsstruktur ungültig.',
    AUTH_OUTBOX:'Lokaler Zugangs-Zwischenspeicher widersprüchlich.',
    SNAPSHOT_CHANGED:'Speicherstand während der Prüfung verändert.',
    IMAGE_UNCONFIRMED:'Bildspeicher oder Bildreferenzen nicht bestätigt.',
    FILE_UNCONFIRMED:'Aktive Dateireferenzen nicht bestätigt.',
    ROLLBACK_UNCONFIRMED:'Rücknahme nicht bestätigt.',
    START_UNCONFIRMED:'Vorstartprüfung nicht vollständig bestätigt.'
  });
  const startDiagnose=r=>Object.hasOwn(START_DIAG,r?.code)?START_DIAG[r.code]:START_DIAG.START_UNCONFIRMED;
  // Classic scripts (including the main inline script) must retain their
  // shared global lexical scope, execution order and normal src base URL.
  async function laden(v3=null){
    if(v3){if(!v3.aktuell())throw Error('Startstand verändert');root.K5_V3_START=Object.freeze(v3);}
    for(const alt of doc.querySelectorAll('script[type="application/x-shadow-start"]')){
      const s=doc.createElement('script'),src=alt.getAttribute('src');
      if(src){
        await new Promise((ok,no)=>{
          s.onload=ok;s.onerror=()=>no(Error('Startdatei nicht geladen: '+src));
          s.async=false;s.src=src;alt.replaceWith(s);
        });
      }else{
        s.textContent=alt.textContent;alt.replaceWith(s);
      }
    }
    if(v3&&!v3.aktuell())throw Error('Startstand verändert');
    form.hidden=false;
    root.shadowAnwendungStarten();
    if(v3){delete root.K5_V3_START;root.K5_STARTSTATUS=v3.hinweis;}
  }
  // Only inspect format/journal under a shared lock. No recovery or
  // application initialization runs until the appropriate lock is held.
  // Read failures also require exclusivity, then the real loader reports
  // its established protected-session diagnostic.
  // A genuinely empty origin must acquire the exclusive lease before
  // a loader may display its first credential form. Existing origins
  // keep their established storage and recovery contracts.
  function bestandsUebernahmeAktiv(){return true;}
  function ersteinrichtungMoeglich(){
    try{return root.localStorage.length===0;}catch(e){return false;}
  }
  function brauchtExklusiv(){
    try{
      const s=root.localStorage;
      if(s.getItem(NEU)!==null||s.getItem(BASIS+'.bildmigration')!==null||s.getItem(BASIS+'.geometrie-transaktion')!==null||ersteinrichtungMoeglich())return true;
      const raw=s.getItem(BASIS+'.profil');
      if(raw===null)return false;
      try{return [2,3].includes(JSON.parse(raw)?.v);}catch(e){return false;}
    }catch(e){return true;}
  }
  // S2a-0: until the v3 loader/recovery path exists, no ordinary
  // loader may open a migration marker or v3 profile, even without locks.
  // Leave the entire raw pair and both journal kinds untouched.
  function bildmigrationBlockiert(){
    try{
      if(root.localStorage.getItem(BASIS+'.bildmigration')!==null)return true;
    }catch(e){return true;}
    // Existing K5 profile read failures/corruption retain their diagnostic.
    try{return JSON.parse(root.localStorage.getItem(BASIS+'.profil'))?.v===3;}
    catch(e){return false;}
  }
  function bildmigrationSperre(){
    if(!bildmigrationBlockiert())return false;
    sperre('Bildmigration oder Profilformat 3 erkannt. Der erforderliche sichere Profilzugriff konnte nicht bestätigt werden. Profilordner sichern; keine Daten löschen.');
    return true;
  }
  // A first-setup marker owns all three initial primaries. It must
  // be handled before either legacy or v3 loaders and before any login.
  function ersteinrichtungBlockiert(){
    try{return root.localStorage.getItem(NEU)!==null;}catch(e){return true;}
  }
  function ersteinrichtungSperre(){
    if(!ersteinrichtungBlockiert())return false;
    sperre('Ersteinrichtung nicht bestätigt. Profilordner sichern, andere Fenster schließen und Anwendung neu starten; keine Daten löschen.');
    return true;
  }
  async function halten(m){
    modus=m;
    let erstWiederanlauf=false;
    if(ersteinrichtungBlockiert()){
      if(m!=='exklusiv'){ersteinrichtungSperre();return;}
      try{
        const s=root.localStorage;
        if(!root.PROFIL_BILD_START||!root.indexedDB)throw Error('Ersteinrichtungsprüfung fehlt');
        const r=await root.PROFIL_BILD_START.neuWiederanlauf(s,root.indexedDB,{
          scenario:typeof SCENARIO==='object'?SCENARIO:null,freigabe:()=>modus==='exklusiv'
        });
        if(!r.ok||r.status!=='neu'||ersteinrichtungBlockiert()||JSON.parse(s.getItem(BASIS+'.profil'))?.v!==3)
          throw Error('Ersteinrichtungsabschluss nicht bestätigt');
        erstWiederanlauf=true;
      }catch(e){
        sperre('Ersteinrichtung nicht bestätigt. Profilordner sichern und Anwendung neu starten; keine Daten löschen.');return;
      }
    }
    if(bildmigrationBlockiert()){
      // Recovery is the only allowed operation before the normal loader.
      // Keep the exclusive Web Lock continuously throughout all awaits.
      if(m!=='exklusiv'){bildmigrationSperre();return;}
      try{
        const s=root.localStorage,marker=s.getItem(BASIS+'.bildmigration');
        if(marker!==null&&root.PROFIL_BILD_START&&root.indexedDB){
          const r=await root.PROFIL_BILD_START.wiederanlauf(s,root.indexedDB,{
            scenario:typeof SCENARIO==='object'?SCENARIO:null,
            freigabe:()=>modus==='exklusiv'
          });
          // Only a verified OLD pair may enter the legacy loaders.
          // A verified v3 stays blocked until its own consumers exist.
          if(!r.ok||!['alt','neu'].includes(r.status)){sperre('Bildmigration oder Profilformat 3 erkannt. Wiederanlauf nicht bestätigt. Profilordner sichern; keine Daten löschen.');return;}
        }
      }catch(e){bildmigrationSperre();return;}
      try{
        const s=root.localStorage;
        if(s.getItem(BASIS+'.bildmigration')===null&&JSON.parse(s.getItem(BASIS+'.profil'))?.v===3&&root.PROFIL_BILD_START&&root.indexedDB){
          let wiederhergestellt=false;
          if(s.getItem(BASIS+'.geometrie-transaktion')!==null){
            const w=await root.PROFIL_BILD_START.v3Wiederanlauf(s,root.indexedDB,{
              scenario:typeof SCENARIO==='object'?SCENARIO:null,freigabe:()=>modus==='exklusiv'
            });
            if(!w.ok){sperre('Bildmigration oder Profilformat 3 erkannt. v3-Transaktionsjournal nicht bestätigt. '+startDiagnose(w)+' Profilordner sichern; keine Daten löschen.');return;}
            wiederhergestellt=w.status==='zurueckgenommen';
          }
          const r=await root.PROFIL_BILD_START.v3Laden(s,root.indexedDB,{
            scenario:typeof SCENARIO==='object'?SCENARIO:null,freigabe:()=>modus==='exklusiv'
          });
          const hinweis=(r.ok&&r.dateien&&(r.dateien.ohneHash||r.dateien.fehlend)?' Historische Dateien ohne Prüfsumme oder nicht mitgelieferte Belegdateien sind vom vollständigen Inhaltsnachweis ausgenommen.':'')+
            (r.ok&&r.querbezuege?' Einzelne vorhandene modulübergreifende Bezüge sind nicht auflösbar; der Bestand wurde nicht verändert.':'');
          if(!r.ok){sperre('Bildmigration oder Profilformat 3 erkannt. Referenzbestand nicht bestätigt. '+startDiagnose(r)+' Profilordner sichern; keine Daten löschen.');return;}
          const text=(erstWiederanlauf?'Ersteinrichtung abgeschlossen. ':'')+(wiederhergestellt?'Vorheriger Primärstand wiederhergestellt. ':'')+'Referenzbestand geprüft.'+hinweis;
          try{await laden({...r,hinweis:text,wiederhergestellt});}catch(e){delete root.K5_V3_START;sperre('Bildmigration oder Profilformat 3 erkannt. Startstand nicht kompatibel. Profilordner sichern; keine Daten löschen.');return;}
          await new Promise(frei=>{freigeben=frei;});freigeben=null;
          return;
        }
      }catch(e){bildmigrationSperre();return;}
      if(bildmigrationSperre())return;
    }
    if(erstWiederanlauf){sperre('Ersteinrichtung nicht bestätigt. Profilordner sichern und Anwendung neu starten; keine Daten löschen.');return;}
    if(ersteinrichtungSperre())return;
    if(ersteinrichtungMoeglich()){
      const ablehnen=()=>sperre('Neues Profil konnte nicht sicher eingerichtet werden. Lokalen Speicher und Browser prüfen, andere Fenster schließen und Anwendung neu starten. Keine Daten löschen.');
      if(m!=='exklusiv'||!root.PROFIL_BILD_START||!root.indexedDB){ablehnen();return;}
      try{
        const s=root.localStorage;
        const aktuell=()=>modus==='exklusiv'&&ersteinrichtungMoeglich()&&!ersteinrichtungBlockiert();
        const leer=await root.PROFIL_BILD_START.neuLeer(s,root.indexedDB,{freigabe:aktuell});
        if(!leer.ok||!aktuell()){ablehnen();return;}
        root.K5_ERSTSTART=Object.freeze({aktuell});
        try{await laden();}finally{delete root.K5_ERSTSTART;}
      }catch(e){ablehnen();return;}
    }else{
      try{await laden();}catch(e){sperre('Start fehlgeschlagen. Alle Anwendungsdateien prüfen und neu laden.');return;}
    }
    // Browser releases the lock on document destruction, not on logout.
    // Only the explicit upgrade may release an ordinary shared lease.
    await new Promise(frei=>{freigeben=frei;});
    freigeben=null;
  }
  // Acquire a replacement lease without executing the loaders a second time.
  // Validation runs synchronously under the new lease, while all primary
  // writes are still disabled. No waiting queue and no stealing.
  function ersatzSperre(m,pruefen){
    return new Promise(antwort=>{
      let fertig;
      try{
        fertig=root.navigator.locks.request(NAME,{mode:m==='exklusiv'?'exclusive':'shared',ifAvailable:true},async lock=>{
          if(!lock){antwort('belegt');return;}
          let sicher=false;
          try{sicher=(m==='exklusiv'||!brauchtExklusiv())&&pruefen()===true;}catch(e){}
          if(!sicher){modus='gesperrt';antwort('veraltet');return;}
          modus=m;
          const leben=new Promise(frei=>{freigeben=frei;});
          antwort('ok');
          await leben;freigeben=null;
        });
      }catch(e){antwort('fehler');return;}
      if(m==='geteilt')geteiltFertig=fertig;else exklusivFertig=fertig;
      fertig.catch(()=>antwort('fehler'));
    });
  }
  async function exklusivWechseln(pruefen){
    if(typeof pruefen!=='function')return {ok:false,status:'ungueltig'};
    if(modus==='exklusiv')return {ok:true,status:'exklusiv'};
    if(modus!=='geteilt'||!freigeben||!geteiltFertig)return {ok:false,status:'nicht-verfuegbar'};
    modus='wechsel'; // disable writes BEFORE releasing the original lease
    try{
      const alt=geteiltFertig;freigeben();await alt;
      const ex=await ersatzSperre('exklusiv',pruefen);
      if(ex==='ok')return {ok:true,status:'exklusiv'};
      if(ex==='belegt'){
        const geteilt=await ersatzSperre('geteilt',pruefen);
        if(geteilt==='ok')return {ok:false,status:'belegt'};
      }
    }catch(e){}
    // No reliable current lease or snapshot: never resume old writes.
    modus='gesperrt';
    return {ok:false,status:'gesperrt'};
  }
  // Only for a newly upgraded, still unchanged v1 session. The caller
  // validates the exact original pair and journal absence under the new
  // shared lease. Never downgrade a durable v2/v3 session or an open marker.
  async function geteiltWechseln(pruefen){
    if(typeof pruefen!=='function'||modus!=='exklusiv'||!freigeben||!exklusivFertig||brauchtExklusiv())return {ok:false,status:'nicht-verfuegbar'};
    modus='wechsel';
    try{
      const alt=exklusivFertig;freigeben();await alt;
      if(await ersatzSperre('geteilt',pruefen)==='ok')return {ok:true,status:'geteilt'};
    }catch(e){}
    modus='gesperrt';return {ok:false,status:'gesperrt'};
  }
  async function starten(){
    if(!root.navigator?.locks?.request){
      modus='altbrowser';
      if(ersteinrichtungSperre()||bildmigrationSperre())return;
      if(ersteinrichtungMoeglich()){
        sperre('Neues Profil benötigt sicheren exklusiven Speicherzugriff. Browser aktualisieren und Anwendung neu starten.');return;
      }
      await laden();return;
    }
    const belegt=()=>sperre('Exklusiver Profilzugriff ist in einem anderen Fenster belegt oder erforderlich. Andere Fenster schließen und hier neu laden.');
    let exklusivNoetig=false;
    geteiltFertig=root.navigator.locks.request(NAME,{mode:'shared',ifAvailable:true},async lock=>{
      if(!lock){belegt();return;}
      if(brauchtExklusiv()){exklusivNoetig=true;return;}
      await halten('geteilt');
    });
    await geteiltFertig;
    if(!exklusivNoetig)return;
    // The shared lease was released without running any loader. Reacquire
    // exclusive ownership before looking at or changing the raw pair.
    // The real recovery/loader re-reads current data, not the earlier probe.
    exklusivFertig=root.navigator.locks.request(NAME,{mode:'exclusive',ifAvailable:true},async lock=>{
      if(!lock){belegt();return;}
      await halten('exklusiv');
    });
    await exklusivFertig;
  }
  starten().catch(()=>sperre('Exklusiver Profilzugriff nicht verfügbar. Browser und Profil prüfen; anschließend neu laden.'));
})(window);
