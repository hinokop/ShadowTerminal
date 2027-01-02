/* S2a-1: verified migration recovery before the normal application loader.
   No v3 publication or new migration is enabled here. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./profil-zustand-validierung'),require('./profil-bild-migration'),require('./profil-bild-koordinator'),require('./profil-bild-idb'),require('./profil-bild-codec'),require('./karte-geometrie-profil'));
 else root.PROFIL_BILD_START=factory(root.PROFIL_ZUSTAND_VALIDIERUNG,root.PROFIL_BILD_MIGRATION,root.PROFIL_BILD_KOORDINATOR,root.PROFIL_BILD_IDB,root.PROFIL_BILD_CODEC,root.KARTE_GEOMETRIE_PROFIL);
})(typeof globalThis==='object'?globalThis:this,function(V,M,K,I,C,P){
 'use strict';
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const fail=(grund,code='START_UNCONFIRMED')=>({ok:false,grund,sperren:true,code});
 const k=K.schluessel;
 const authKey=k.zustand+'.auth',outboxKey=k.zustand+'.auth-ausstehend';
 const authSnapshot=s=>({auth:s.getItem(authKey),outbox:s.getItem(outboxKey)});
 const authGleich=(s,a)=>s.getItem(authKey)===a.auth&&s.getItem(outboxKey)===a.outbox;
 // Migration admission is deliberately narrower than ordinary legacy load.
 // Preserve unknown fields; validate known outer containers and use the
 // existing exact K5 geometry + image codec/roundtrip checks.
 function strukturOk(p){
  return obj(p)&&p.idv===2&&Array.isArray(p.eigene)&&Array.isArray(p.eigeneKanten)&&obj(p.seq)&&
   ['ausgeblendeteKanten','ausgang','pins','zonen','gesperrt'].every(f=>!own(p,f)||Array.isArray(p[f]))&&
   ['daten','bilder','galerie','koord','idmap','aenderungen','dossierDaten','tausch','dokFristen'].every(f=>!own(p,f)||obj(p[f]))&&
   p.eigene.every(e=>obj(e)&&typeof e.id==='string')&&p.eigeneKanten.every(obj);
 }
 function vorbereiten(vor,id,scenario){
  try{
   if(!V.gueltig(JSON.parse(vor.zustand),scenario))return fail('Zustand entspricht nicht dem produktiven Format 5');
   const p=JSON.parse(vor.profil);
   if(!strukturOk(p)||own(p,'dossierImporte'))return fail('Profilstruktur ungültig');
   return M.vorbereiten(vor,id);
  }catch(e){return fail('Migrationsbestand nicht prüfbar');}
 }
 async function wiederanlauf(s,idb,{scenario,freigabe}={}){
  let db;
  try{
   if(typeof freigabe!=='function'||freigabe()!==true||s.getItem(k.k5)!==null)return fail('Exklusive Wiederanlaufgrenze fehlt');
   const marker=s.getItem(k.marker);
   if(typeof marker!=='string'||marker.length>512)return fail('Bildmarker ungültig');
   const j=JSON.parse(marker);
   if(!j||j.v!==1||typeof j.id!=='string'||!/^[a-f0-9]{32}$/.test(j.id))return fail('Bildmarker ungültig');
   const paar={zustand:s.getItem(k.zustand),profil:s.getItem(k.profil)};
   const gate=()=>freigabe()===true&&s.getItem(k.k5)===null;
   const unveraendert=()=>gate()&&s.getItem(k.marker)===marker&&s.getItem(k.zustand)===paar.zustand&&s.getItem(k.profil)===paar.profil;
   if(!unveraendert())return fail('Rohstand nicht bestätigt');
   db=await I.oeffnen(idb,undefined,{nurVorhanden:true});
   if(!unveraendert())return fail('Rohstand während Datenbanköffnung geändert');
   const adapter={
    async lesen(id,raw){
     const x=await I.lesen(db,id,raw);
     const p=vorbereiten(x.manifest.vor,id,scenario);
     if(!p.ok||p.journal!==raw||p.manifest.nach!==x.manifest.nach)throw new Error('Produktiver Ausgangsstand ungültig');
     return x;
    },
    abschliessen:(...args)=>I.abschliessen(db,...args)
   };
   return await K.wiederanlauf(s,adapter,{freigabe:gate});
  }catch(e){return fail('Bildmigration konnte nicht sicher abgeschlossen werden');}
  finally{if(db)db.close();}
 }
 // Only active explicit bindings require a physical payload. Missing
 // import metadata and identity tombstones never trigger a database read.
 // The legacy identity fallback is optional, not an explicit v3 binding.
 async function dateibestandPruefen(idb,profile,aktuell){
  let db;
  try{
   const plan=V.dateireferenzen(profile);
   if(!plan||aktuell()!==true)return null;
   const refs=plan.referenzen;
   if(refs.length){
    db=await new Promise((ok,no)=>{
     const q=idb.open('fieldterminal.recherche',1);let block=false;
     q.onupgradeneeded=()=>q.transaction.abort();
     q.onblocked=()=>{block=true;no(Error('Dateispeicher belegt'));};
     q.onerror=()=>no(q.error||Error('Dateispeicher fehlt'));
     q.onsuccess=()=>{if(block)q.result.close();else ok(q.result);};
    });
    if(!aktuell()||db.objectStoreNames.length!==1||!db.objectStoreNames.contains('dateien'))return null;
    for(const ref of refs){
     if(!aktuell())return null;
     const blob=await new Promise((ok,no)=>{
      const t=db.transaction('dateien','readonly'),q=t.objectStore('dateien').get(ref.key);
      t.oncomplete=()=>ok(q.result);t.onabort=t.onerror=()=>no(t.error||Error('Dateilesung fehlgeschlagen'));
     });
     if(!aktuell()||!(blob instanceof Blob)||blob.size!==ref.groesse||(blob.type||'application/octet-stream')!==ref.typ)return null;
     const bytes=await blob.arrayBuffer();
     if(!aktuell()||bytes.byteLength!==ref.groesse)return null;
     const digest=await crypto.subtle.digest('SHA-256',bytes);
     if(!aktuell())return null;
     const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
     if(ref.hash!==null&&hash!==ref.hash)return null;
    }
   }
   if(!aktuell())return null;
   return {dateien:refs.length,ohneHash:plan.ohneHash,fehlend:plan.fehlend,anlagen:plan.anlagen};
  }catch(e){return null;}
  finally{if(db)db.close();}
 }
 // S2a-4: verify both sides of a v3 K5 undo journal, including
 // references no longer present in the current primary. No migration
 // journal, no DB creation, no authorization or normal loader.
 async function v3Wiederanlauf(s,idb,{scenario,freigabe}={}){
  let db;
  try{
   const gate=()=>typeof freigabe==='function'&&freigabe()===true&&s.getItem(k.marker)===null;
   if(!gate())return fail('Exklusive v3-Wiederanlaufgrenze fehlt','LEASE_OR_MARKER');
   const zustandGueltig=z=>V.gueltig(z,scenario);
   const p=P.journalVorbereiten(s,k.zustand,{v3:true,zustandGueltig});
   if(!p.ok||p.status!=='vorbereitet'||p.j.v!==3)return fail('v3-Transaktionsjournal ungültig','JOURNAL_INVALID');
   const profile=[],querbezuege=[];
   for(const paar of [p.j.vor,p.j.nach]){
    const pr=C.referenzen(paar.profil);
    if(!pr.ok||!strukturOk(pr.profil))return fail('Journalprofil ungültig','PROFILE_INVALID');
    if(!V.v3BezuegeGueltig(pr.profil)||!V.dossierImportHistorie(pr.profil,scenario)||!C.galerieReserven(pr.profil))return fail('Journalbezugsbestand ungültig','REFERENCE_INVALID');
    profile.push(pr.profil);
    querbezuege.push(V.querbezuege(JSON.parse(paar.zustand),pr.profil,scenario).length);
   }
   if(!V.dossierImportUebergang(profile[0],profile[1],scenario))return fail('Journalimporthistorie widersprüchlich','REFERENCE_INVALID');
   const auth=authSnapshot(s);
   if(!V.authJournalGueltig(auth.outbox,JSON.parse(p.j.vor.zustand),JSON.parse(p.j.nach.zustand)))return fail('Zugangs-Zwischenspeicher widerspricht Journal','AUTH_OUTBOX');
   const aktuell=()=>gate()&&authGleich(s,auth)&&s.getItem(k.k5)===p.raw&&s.getItem(k.zustand)===p.ist.zustand&&s.getItem(k.profil)===p.ist.profil;
   if(!aktuell())return fail('Journalstand geändert','SNAPSHOT_CHANGED');
   try{db=await I.oeffnen(idb,undefined,{nurVorhanden:true});}catch(e){return fail('Bildspeicher nicht bestätigt','IMAGE_UNCONFIRMED');}
   if(!aktuell())return fail('Journalstand während Datenbanköffnung geändert','SNAPSHOT_CHANGED');
   const x=await I.referenzenPruefen(db,p.referenzen);
   if(!aktuell())return fail('Journalstand geändert','SNAPSHOT_CHANGED');
   if(!x.ok||x.anzahl!==p.referenzen.length)return fail('Journalbildbestand nicht bestätigt','IMAGE_UNCONFIRMED');
   const dateien=await dateibestandPruefen(idb,profile,aktuell);
   if(!aktuell())return fail('Journalstand geändert','SNAPSHOT_CHANGED');
   if(!dateien)return fail('Journaldateibestand nicht bestätigt','FILE_UNCONFIRMED');
   // Exact same journal and primary pair, not just equal reference count.
   // Core reconstructs again and uses the verified union synchronously.
   const bestaetigt=new Map(p.referenzen.map(r=>[r.id,r.laenge]));
   const bilderGueltig=refs=>aktuell()&&refs.length===bestaetigt.size&&
     refs.every(r=>bestaetigt.get(r.id)===r.laenge);
   const ergebnis=P.wiederanlauf(s,k.zustand,{v3:true,zustandGueltig,bilderGueltig});
   if(!ergebnis.ok)return fail('v3-Rücknahme nicht bestätigt','ROLLBACK_UNCONFIRMED');
   if(!gate()||!authGleich(s,auth)||s.getItem(k.k5)!==null||s.getItem(k.zustand)!==p.j.vor.zustand||s.getItem(k.profil)!==p.j.vor.profil)
    return fail('v3-Rücknahme nicht bestätigt','ROLLBACK_UNCONFIRMED');
   return {ok:true,status:'zurueckgenommen',dateien,querbezuege:{vor:querbezuege[0],nach:querbezuege[1]}};
  }catch(e){return fail('v3-Transaktionsjournal konnte nicht sicher zurückgenommen werden','ROLLBACK_UNCONFIRMED');}
  finally{if(db)db.close();}
 }
 // Protected v3 preloader: only return a detached compact profile.
 // No live publication, no authorization, no legacy loader or writes.
 async function v3Laden(s,idb,{scenario,freigabe}={}){
  let db;
  try{
   const gate=()=>typeof freigabe==='function'&&freigabe()===true&&s.getItem(k.k5)===null&&s.getItem(k.marker)===null;
   if(!gate())return fail('Exklusive Profilgrenze fehlt','LEASE_OR_MARKER');
   const paar={zustand:s.getItem(k.zustand),profil:s.getItem(k.profil)};
   const auth=authSnapshot(s);
   const aktuell=()=>gate()&&authGleich(s,auth)&&s.getItem(k.zustand)===paar.zustand&&s.getItem(k.profil)===paar.profil;
   let st;
   try{st=JSON.parse(paar.zustand);}catch(e){return fail('Zustand nicht lesbar','STATE_INVALID');}
   if(!V.gueltig(st,scenario))return fail('Zustand ungültig','STATE_INVALID');
   if(!V.authOutboxPruefen(auth.outbox,st))return fail('Zugangs-Zwischenspeicher widersprüchlich','AUTH_OUTBOX');
   const p=C.referenzen(paar.profil);
   if(!p.ok||!strukturOk(p.profil))return fail('Referenzprofil ungültig','PROFILE_INVALID');
   if(!V.v3BezuegeGueltig(p.profil)||!V.dossierImportHistorie(p.profil,scenario)||!C.galerieReserven(p.profil))return fail('Bezugsbestand ungültig','REFERENCE_INVALID');
   if(!aktuell())return fail('Profilstand geändert','SNAPSHOT_CHANGED');
   try{db=await I.oeffnen(idb,undefined,{nurVorhanden:true});}catch(e){return fail('Bildspeicher nicht bestätigt','IMAGE_UNCONFIRMED');}
   if(!aktuell())return fail('Profilstand geändert','SNAPSHOT_CHANGED');
   const x=await I.referenzenPruefen(db,p.referenzen);
   if(!aktuell())return fail('Profilstand geändert','SNAPSHOT_CHANGED');
   if(!x.ok||x.anzahl!==p.referenzen.length)return fail('Bildbestand nicht bestätigt','IMAGE_UNCONFIRMED');
   const dateien=await dateibestandPruefen(idb,[p.profil],aktuell);
   if(!aktuell())return fail('Profilstand geändert','SNAPSHOT_CHANGED');
   if(!dateien)return fail('Dateibestand nicht bestätigt','FILE_UNCONFIRMED');
   return {ok:true,status:'v3-geprueft',profil:p.profil,paar:Object.freeze(paar),aktuell,bindungen:p.bindungen,referenzen:x.anzahl,dateien,querbezuege:V.querbezuege(st,p.profil,scenario).length};
  }catch(e){return fail('Referenzprofil nicht vollständig prüfbar','START_UNCONFIRMED');}
  finally{if(db)db.close();}
 }
 // Explicit authenticated caller only; the coordinator owns the marker
 // and exact primary transition. Check active file/auth contracts first.
 async function migrieren(s,idb,{vor,id,scenario,freigabe,zielPruefen}={}){
  let db;
  try{
   const gate=()=>typeof freigabe==='function'&&freigabe()===true;
   if(!gate()||s.getItem(k.marker)!==null||s.getItem(k.k5)!==null)return fail('Migrationsgrenze nicht bestätigt','LEASE_OR_MARKER');
   const auth=authSnapshot(s);
   const aktuell=()=>gate()&&authGleich(s,auth);
   const alt=()=>aktuell()&&s.getItem(k.marker)===null&&s.getItem(k.k5)===null&&s.getItem(k.zustand)===vor.zustand&&s.getItem(k.profil)===vor.profil;
   if(!alt())return fail('Migrationsstand verändert','SNAPSHOT_CHANGED');
   const p=vorbereiten(vor,id,scenario);
   if(!p.ok)return p;
   const st=JSON.parse(vor.zustand),pr=JSON.parse(p.manifest.nach);
   if(!V.authOutboxPruefen(auth.outbox,st)||!V.v3BezuegeGueltig(pr)||!C.galerieReserven(pr)||
      typeof zielPruefen!=='function'||zielPruefen(st,pr)!==true)return fail('Migrationsziel nicht kompatibel','PROFILE_INVALID');
   const dateien=await dateibestandPruefen(idb,[pr],alt);
   if(!dateien||!alt())return fail('Aktiver Dateibestand nicht bestätigt','FILE_UNCONFIRMED');
   db=await I.oeffnen(idb);
   if(!alt())return fail('Migrationsstand verändert','SNAPSHOT_CHANGED');
   return await K.migrieren(s,{staging:p=>I.staging(db,p),abschliessen:(...a)=>I.abschliessen(db,...a)},{vor,id,freigabe:aktuell});
  }catch(e){return fail('Migration nicht bestätigt; Rohstand und Sicherung prüfen');}
  finally{if(db)db.close();}
 }
 // UX3d-2a: first-setup transaction, independent of the legacy migration.
 // No caller may infer an empty installation from missing dossier rows.
 // The complete origin inventory and a continuous exclusive lease are required.
 const neuMarker=k.zustand+'.ersteinrichtung-v3',NEU_MAX=512*1024;
 const neuFelder=Object.freeze([authKey,k.zustand,k.profil]);
 const neuBusy=new WeakSet();
 const neuGate=f=>typeof f==='function'&&f()===true;
 function neuSchluessel(s,erwartet){
  if(!Number.isSafeInteger(s.length)||s.length!==erwartet.length)return false;
  const gesehen=new Set();
  for(let i=0;i<s.length;i++){
   const name=s.key(i);
   if(!erwartet.includes(name)||gesehen.has(name)||s.getItem(name)===null)return false;
   gesehen.add(name);
  }
  return gesehen.size===erwartet.length&&s.length===erwartet.length;
 }
 async function neuDatenbanken(idb){
  if(typeof idb?.databases!=='function')throw Error('Datenbankinventur nicht verfügbar');
  const dbs=await idb.databases();
  if(!Array.isArray(dbs)||dbs.some(d=>typeof d?.name!=='string'||!d.name||!Number.isSafeInteger(d.version)||d.version<1)||
     new Set(dbs.map(d=>d.name)).size!==dbs.length)throw Error('Datenbankinventur nicht bestätigt');
  return dbs;
 }
 async function neuLeer(s,idb,{freigabe}={}){
  try{
   if(!neuGate(freigabe))return fail('Exklusive Erstinstallationsgrenze fehlt','LEASE_OR_MARKER');
   if(!neuSchluessel(s,[]))return {ok:false,status:'bestand'};
   const dbs=await neuDatenbanken(idb);
   if(!neuGate(freigabe)||!neuSchluessel(s,[]))return fail('Erstinstallationsstand verändert','SNAPSHOT_CHANGED');
   return dbs.length?{ok:false,status:'bestand'}:{ok:true,status:'leer'};
  }catch(e){return fail('Leerer Speicherbestand nicht bestätigt');}
 }
 function neuAuftrag(raw,scenario){
  try{
   if(typeof raw!=='string'||raw.length>NEU_MAX)return null;
   const n=JSON.parse(raw);
   if(!obj(n)||Object.keys(n).length!==4||n.v!==1||
      !['auth','zustand','profil'].every(f=>typeof n[f]==='string')||JSON.stringify(n)!==raw)return null;
   const a=JSON.parse(n.auth),st=JSON.parse(n.zustand),p=C.referenzen(n.profil);
   if(!obj(a)||Object.keys(a).length!==8||a.v!==1||!['pbkdf2','fb'].includes(a.algo)||
      typeof a.salt!=='string'||!/^[a-f0-9]{32}$/.test(a.salt)||typeof a.hash!=='string'||
      !(a.algo==='pbkdf2'?/^[a-f0-9]{64}$/:/^[a-f0-9]{1,14}$/).test(a.hash)||
      a.fehl!==0||a.stufe!==0||a.sperreBis!==0||typeof a.erstellt!=='string'||!Number.isFinite(Date.parse(a.erstellt))||JSON.stringify(a)!==n.auth)return null;
   if(!V.gueltig(st,scenario)||st.idv!==2||st.ui.modul!=='profil'||st.log.length||st.seq.log!==0||
      own(st,'altbestand')||own(st,'authNachweis')||st.dossiers.eigene.length||st.dossiers.eigeneKanten.length||
      st.agent.notizen||st.agent.einschraenkungen||Object.values(st.dossiers.entitaeten).some(d=>d.notizen.length||d.sichtungen?.length)||
      !V.authOutboxPruefen(null,st)||JSON.stringify(st)!==n.zustand)return null;
   if(!p.ok||!strukturOk(p.profil)||p.referenzen.length||p.bindungen||p.profil.eigene.length||p.profil.eigeneKanten.length||
      ['pins','zonen','ausgang','gesperrt'].some(f=>!Array.isArray(p.profil[f])||p.profil[f].length)||
      !V.v3BezuegeGueltig(p.profil)||!C.galerieReserven(p.profil)||V.dossierImportHistorie(p.profil,scenario)?.eintraege.length!==0||
      V.querbezuege(st,p.profil,scenario).length)return null;
   const dateien=V.dateireferenzen([p.profil]);
   if(!dateien||dateien.referenzen.length||dateien.fehlend||dateien.anlagen)return null;
   return {n,st,pr:p.profil,werte:[n.auth,n.zustand,n.profil]};
  }catch(e){return null;}
 }
 // A legal interrupted transaction has exactly one durable marker and
 // a prefix of the three exact candidate primaries. Never replace a
 // different value, adopt foreign keys, or compensate an uncertain write.
 function neuPraefix(s,raw,werte,freigabe){
  if(!neuGate(freigabe)||s.getItem(neuMarker)!==raw)return -1;
  let nr=0;
  for(let i=0;i<neuFelder.length;i++){
   const ist=s.getItem(neuFelder[i]);
   if(ist===null)continue;
   if(i!==nr||ist!==werte[i])return -1;
   nr++;
  }
  return neuSchluessel(s,[neuMarker,...neuFelder.slice(0,nr)])?nr:-1;
 }
 async function neuAbschliessen(s,idb,raw,auftrag,scenario,freigabe){
  let db;
  try{
   let nr=neuPraefix(s,raw,auftrag.werte,freigabe);
   if(nr<0)return fail('Ersteinrichtungsstand widersprüchlich','SNAPSHOT_CHANGED');
   const aktuell=()=>neuPraefix(s,raw,auftrag.werte,freigabe)===nr;
   const dbs=await neuDatenbanken(idb);
   if(!aktuell())return fail('Ersteinrichtungsstand verändert','SNAPSHOT_CHANGED');
   const vorhanden=dbs.length===1&&dbs[0].name==='fieldterminal.bilder'&&dbs[0].version===2;
   if((dbs.length&&!vorhanden)||(!vorhanden&&nr>0))return fail('Bildspeicherbestand widersprüchlich','IMAGE_UNCONFIRMED');
   db=await I.oeffnen(idb,undefined,vorhanden?{nurVorhanden:true}:{nurNeu:true});
   if(!aktuell()||!await I.leerPruefen(db)||!aktuell())return fail('Leerer Bildspeicher nicht bestätigt','IMAGE_UNCONFIRMED');
   const nach=await neuDatenbanken(idb);
   if(!aktuell()||nach.length!==1||nach[0].name!=='fieldterminal.bilder'||nach[0].version!==2)
    return fail('Ersteinrichtungsinventur verändert','IMAGE_UNCONFIRMED');
   for(;nr<neuFelder.length;){
    if(!aktuell())return fail('Ersteinrichtungsstand verändert','SNAPSHOT_CHANGED');
    s.setItem(neuFelder[nr],auftrag.werte[nr]);
    nr++;
    if(!aktuell())return fail('Ersteinrichtung nicht bestätigt','SNAPSHOT_CHANGED');
   }
   const geprueft=await v3Laden(s,idb,{scenario,freigabe:aktuell});
   if(!geprueft.ok||!geprueft.aktuell()||!aktuell())return fail('Ersteinrichtungsziel nicht bestätigt');
   s.removeItem(neuMarker);
   if(!neuGate(freigabe)||s.getItem(neuMarker)!==null||!neuSchluessel(s,neuFelder)||
      neuFelder.some((f,i)=>s.getItem(f)!==auftrag.werte[i]))return fail('Ersteinrichtungsabschluss nicht bestätigt');
   return {ok:true,status:'neu'};
  }catch(e){return fail('Ersteinrichtung unterbrochen; Speicherbestand prüfen');}
  finally{if(db)db.close();}
 }
 async function neuExklusiv(s,fn){
  if(!s||typeof s!=='object'||neuBusy.has(s))return fail('Ersteinrichtung bereits aktiv');
  neuBusy.add(s);
  try{return await fn();}catch(e){return fail('Ersteinrichtung nicht bestätigt');}
  finally{neuBusy.delete(s);}
 }
 function neuAnlegen(s,idb,{paar,auth,scenario,freigabe,zielPruefen}={}){
  return neuExklusiv(s,async()=>{
   const raw=JSON.stringify({v:1,auth,zustand:paar?.zustand,profil:paar?.profil});
   const auftrag=neuAuftrag(raw,scenario);
   if(!auftrag||typeof zielPruefen!=='function'||zielPruefen(auftrag.st,auftrag.pr)!==true)return fail('Ersteinrichtungsziel ungültig','PROFILE_INVALID');
   const leer=await neuLeer(s,idb,{freigabe});
   if(!leer.ok)return leer;
   if(!neuGate(freigabe)||!neuSchluessel(s,[]))return fail('Erstinstallationsstand verändert','SNAPSHOT_CHANGED');
   s.setItem(neuMarker,raw);
   if(neuPraefix(s,raw,auftrag.werte,freigabe)!==0)return fail('Ersteinrichtungsmarker nicht bestätigt');
   return neuAbschliessen(s,idb,raw,auftrag,scenario,freigabe);
  });
 }
 function neuWiederanlauf(s,idb,{scenario,freigabe}={}){
  return neuExklusiv(s,async()=>{
   if(!neuGate(freigabe))return fail('Exklusive Erstinstallationsgrenze fehlt','LEASE_OR_MARKER');
   const raw=s.getItem(neuMarker),auftrag=neuAuftrag(raw,scenario);
   if(!auftrag)return fail('Ersteinrichtungsmarker ungültig');
   return neuAbschliessen(s,idb,raw,auftrag,scenario,freigabe);
  });
 }
 // UX3d-3: automatic admission is narrower than deliberate migration.
 const autoGrund=grund=>({ok:false,status:'ausnahme',grund});
 const autoFelder=new Set(['v','eigene','eigeneKanten','ausgeblendeteKanten','daten','seq','bilder','galerie','koord','ausgang','pins','zonen','idv','idmap','karteBlanko','gesperrt','aenderungen','dossierDaten','tausch','identitaet','dokFristen','xmpp','profiltexte','recherche','kartenProtokoll','arbeitsstand','agentPsycho','agentRadar','arbeitsstatus','assessmentRotation','exporte']);
 const autoNebenKeys=new Set([authKey,k.zustand+'.erkennung',k.zustand+'.dienste',k.zustand+'.kartenwahl','fieldterminal.vfs.sysStand','fieldterminal.meldungen.freigabe','fieldterminal.meldungen.rev']);
 function autoVorbereiten(vor,auth,scenario,zielPruefen){
  try{
   const st=JSON.parse(vor.zustand),pr=JSON.parse(vor.profil),a=JSON.parse(auth);
   if(!a||a.v!==1||!['pbkdf2','fb'].includes(a.algo)||!/^[a-f0-9]{32}$/.test(a.salt||'')||
      !(a.algo==='pbkdf2'?/^[a-f0-9]{64}$/:/^[a-f0-9]{1,14}$/).test(a.hash||'')||
      JSON.stringify(a)!==auth)return autoGrund('Die Zugangsdaten müssen zuerst geprüft werden.');
   if(![1,2].includes(pr?.v)||!V.gueltig(st,scenario)||st.idv!==2||pr.idv!==2||
      JSON.stringify(st)!==vor.zustand||JSON.stringify(pr)!==vor.profil||own(st,'altbestand')||own(st,'authNachweis'))
    return autoGrund('Ein älterer oder nicht eindeutig bestätigter Arbeitsstand ist vorhanden.');
   if(Object.keys(pr).some(f=>!autoFelder.has(f))||!Array.isArray(pr.gesperrt)||pr.gesperrt.length||
      Object.keys(pr.tausch||{}).length||Object.keys(pr.exporte||{}).length)
    return autoGrund('Besondere Profil- oder Austauschdaten benötigen eine bewusste Prüfung.');
   if(st.seq.log>st.log.length||st.log.some(e=>typeof e?.aktion!=='string'||/import|export|übernommen|eingelesen|ausgegeben/i.test(e.aktion)))
    return autoGrund('Frühere Austauschvorgänge oder ein unvollständiges Protokoll müssen berücksichtigt werden.');
   const p=vorbereiten(vor,'0'.repeat(32),scenario);
   if(!p.ok)return autoGrund('Das vorhandene Profil lässt sich nicht eindeutig übernehmen.');
   const nach=JSON.parse(p.manifest.nach);
   const dateien=V.dateireferenzen([nach]);
   if(!dateien||dateien.referenzen.length||dateien.fehlend||dateien.anlagen||own(nach,'identitaetAnlagen'))
    return autoGrund('Vorhandene Datei- oder Identitätsanlagen müssen zuerst geprüft werden.');
   if(!V.v3BezuegeGueltig(nach)||!V.dossierImportHistorie(nach,scenario)||!C.galerieReserven(nach)||
      V.querbezuege(st,nach,scenario).length||typeof zielPruefen!=='function'||zielPruefen(st,nach)!==true)
    return autoGrund('Die Verknüpfungen des vorhandenen Profils müssen zuerst geprüft werden.');
   // Only the format field and image binding containers may change.
   const erwartet={...pr,v:3,bilder:nach.bilder,galerie:nach.galerie};
   if(JSON.stringify(erwartet)!==p.manifest.nach)return autoGrund('Die Speicherumstellung würde weitere Profilfelder verändern.');
   return {ok:true,status:'kompatibel',nach:p.manifest.nach};
  }catch(e){return autoGrund('Das vorhandene Profil konnte nicht eindeutig geprüft werden.');}
 }
 // No write or DB creation. Verified historical v1 geometry backups
 // remain; other historical or unknown stores require explicit review.
 function autoNebenbestand(s,version){
  try{
   const neben=new Map(),l=s.length;
   if(!Number.isSafeInteger(l)||l<0)return null;
   for(let i=0;i<l;i++){
    const name=s.key(i),raw=s.getItem(name);
    if(typeof name!=='string'||typeof raw!=='string')return null;
    if(name===k.zustand||name===k.profil)continue;
    if(neben.has(name))return null;
    if(!autoNebenKeys.has(name)){
     if(version!==2||!/^fieldterminal\.v1\.profil\.v1-sicherung(?:\.[1-9]\d?)?$/.test(name))return null;
     const q=JSON.parse(raw),p=P.vorbereiten(q,{v2:false});
     if(!p.ok||q.v!==1||!strukturOk(q)||JSON.stringify(q)!==raw||JSON.stringify(p.profil)!==raw||
        !Array.isArray(q.gesperrt)||q.gesperrt.length||own(q,'identitaetAnlagen')||!C.auslagern(raw).ok)return null;
     const d=V.dateireferenzen([q]);if(!d||d.referenzen.length||d.fehlend||d.anlagen)return null;
    }
    neben.set(name,raw);
   }
   if(s.length!==l||neben.size!==l-2||!neben.has(authKey))return null;
   return neben;
  }catch(e){return null;}
 }
 function autoNebenGleich(s,neben){
  try{
   const gesehen=new Set(),l=s.length;
   for(let i=0;i<l;i++){
    const name=s.key(i);
    if(name===k.zustand||name===k.profil||name===k.marker)continue;
    if(!neben.has(name)||gesehen.has(name)||s.getItem(name)!==neben.get(name))return false;
    gesehen.add(name);
   }
   return s.length===l&&gesehen.size===neben.size;
  }catch(e){return false;}
 }
 async function autoDatenbanken(idb){
  try{
   const dbs=await neuDatenbanken(idb);
   return dbs.every(d=>['fieldterminal.kacheln','fieldterminal.vfs','fieldterminal.meldungen','fieldterminal.texte'].includes(d.name));
  }catch(e){return false;}
 }
 return Object.freeze({vorbereiten,wiederanlauf,v3Wiederanlauf,v3Laden,migrieren,neuLeer,neuAnlegen,neuWiederanlauf,neuMarker,autoVorbereiten,autoNebenbestand,autoNebenGleich,autoDatenbanken});
});
