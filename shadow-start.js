/* Acquire a browser-origin exclusive writer lock BEFORE loading any
   script which reads/recovers or writes the primary state/profile pair.
   A lock is held for the document lifetime, including login and lock screen.
   No localStorage lease, heartbeat or timeout can steal a live writer.
   Older browsers without Web Locks may use the old v1 path only. */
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
  async function starten(){
    if(!root.navigator?.locks?.request){
      modus='altbrowser';await laden();return;
    }
    // ifAvailable: a second window receives an explicit refusal rather
    // than quietly waiting and later acquiring stale application state.
    await root.navigator.locks.request(NAME,{mode:'exclusive',ifAvailable:true},async lock=>{
      if(!lock){sperre('Shadow Terminal ist bereits in einem anderen Fenster geöffnet. Dieses schließen und hier neu laden.');return;}
      modus='exklusiv';
      try{await laden();}catch(e){sperre('Start fehlgeschlagen. Alle Anwendungsdateien prüfen und neu laden.');return;}
      // Browser releases this lock when the owning document is destroyed.
      // Never release on visibilitychange, lock screen or session logout.
      await new Promise(()=>{});
    });
  }
  starten().catch(()=>sperre('Exklusiver Profilzugriff nicht verfügbar. Browser und Profil prüfen; anschließend neu laden.'));
})(window);
