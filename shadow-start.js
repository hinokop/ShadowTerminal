/* Register every cooperating document BEFORE the primary loaders run.
   Existing v1 applications share the lock (including VFS multiwindow use).
   Recovery and v2 require exclusive ownership of the same lock.
   A held lock lasts for the document lifetime; no heartbeat can steal it. */
(function(root){
  'use strict';
  let modus='wartet';
  const NAME='shadow-terminal.fieldterminal.v1';
  root.K5_SCHREIBZUGRIFF=Object.freeze({
    get modus(){return modus;},
    get exklusiv(){return modus==='exklusiv';}
  });
  const doc=root.document;
  const form=doc.getElementById('gate-form'),msg=doc.getElementById('gate-msg');
  const sperre=text=>{
    modus='gesperrt';form.hidden=true;
    msg.textContent=text;msg.setAttribute('role','alert');
  };
  // Classic scripts (including the main inline script) must retain their
  // shared global lexical scope, execution order and normal src base URL.
  async function laden(){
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
    form.hidden=false;
    root.shadowAnwendungStarten();
  }
  // Only inspect format/journal under a shared lock. No recovery or
  // application initialization runs until the appropriate lock is held.
  // Read failures also require exclusivity, then the real loader reports
  // its established protected-session diagnostic.
  function brauchtExklusiv(){
    try{
      const s=root.localStorage;
      if(s.getItem('fieldterminal.v1.geometrie-transaktion')!==null)return true;
      const raw=s.getItem('fieldterminal.v1.profil');
      if(raw===null)return false;
      try{return JSON.parse(raw)?.v===2;}catch(e){return false;}
    }catch(e){return true;}
  }
  async function halten(m){
    modus=m;
    try{await laden();}catch(e){sperre('Start fehlgeschlagen. Alle Anwendungsdateien prüfen und neu laden.');return;}
    // Browser releases the lock on document destruction, not on logout.
    await new Promise(()=>{});
  }
  async function starten(){
    if(!root.navigator?.locks?.request){
      modus='altbrowser';await laden();return;
    }
    const belegt=()=>sperre('Exklusiver Profilzugriff ist in einem anderen Fenster belegt oder erforderlich. Andere Fenster schließen und hier neu laden.');
    let exklusivNoetig=false;
    await root.navigator.locks.request(NAME,{mode:'shared',ifAvailable:true},async lock=>{
      if(!lock){belegt();return;}
      if(brauchtExklusiv()){exklusivNoetig=true;return;}
      await halten('geteilt');
    });
    if(!exklusivNoetig)return;
    // The shared lease was released without running any loader. Reacquire
    // exclusive ownership before looking at or changing the raw pair.
    // The real recovery/loader re-reads current data, not the earlier probe.
    await root.navigator.locks.request(NAME,{mode:'exclusive',ifAvailable:true},async lock=>{
      if(!lock){belegt();return;}
      await halten('exklusiv');
    });
  }
  starten().catch(()=>sperre('Exklusiver Profilzugriff nicht verfügbar. Browser und Profil prüfen; anschließend neu laden.'));
})(window);
