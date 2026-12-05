/* K5: profile format boundary, verified backup and journalled raw commit.
   No UI or application-state mutation. Production integration remains gated. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./karte-geometrie'));
 else root.KARTE_GEOMETRIE_PROFIL=factory(root.KARTE_GEOMETRIE);
})(typeof globalThis==='object'?globalThis:this,function(G){
 'use strict';
 const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const neu=z=>object(z)&&own(z,'geometrie');
 const kopie=x=>JSON.parse(JSON.stringify(x));
 const idOk=z=>typeof z.id==='string'&&/^ZO-\d{3,15}$/.test(z.id);
 const fail=(grund,id)=>({ok:false,grund,...(id?{id}: {})});
 // Reject the whole incoming new-geometry profile before ID remapping,
 // merging or attachment writes. Old circles are not normalized or deleted.
 function vorbereiten(p,{v2=false}={}){
  if(!object(p))return fail('Profil ist kein Objekt');
  if(p.v!==1&&!(v2&&p.v===2))return fail('Profilversion nicht unterstützt');
  if(own(p,'zonen')&&!Array.isArray(p.zonen))return fail('Zonenliste ungültig');
  const z=p.zonen||[], counts=new Map();
  for(const x of z)if(object(x)&&typeof x.id==='string')counts.set(x.id,(counts.get(x.id)||0)+1);
  const geos=new Map();
  for(let i=0;i<z.length;i++){
   const x=z[i];if(!neu(x))continue;
   if(p.v!==2)return fail('Geometrie erfordert Profilversion 2');
   if(!idOk(x)||counts.get(x.id)!==1)return fail('Geometrie-Kennung ungültig oder mehrfach',idOk(x)?x.id:null);
   const r=G.normalisieren(x);
   if(!r.ok||r.geometrie.typ==='kreis')return fail('Neue Geometrie ungültig',x.id);
   geos.set(i,r);
  }
  let q;try{q=kopie(p);}catch(e){return fail('Profil nicht serialisierbar');}
  for(const [i,r] of geos){
   q.zonen[i].geometrie=r.geometrie;
   q.zonen[i].ll=r.ll.slice();
  }
  return {ok:true,profil:q,neueGeometrien:geos.size};
 }
 // Read once. Missing is distinct from empty, invalid or inaccessible.
 // Production enables v2 only under the exclusive document lease.
 // Default callers still accept v1 only.
 function laden(speicher,key,{v2=false}={}){
  let roh;
  try{roh=speicher.getItem(key);}catch(e){return {status:'lesefehler',roh:null,grund:'Das gespeicherte Profil konnte nicht gelesen werden'};}
  if(roh===null)return {status:'fehlt',roh:null};
  let p;try{p=JSON.parse(roh);}catch(e){return {status:'gesperrt',roh,grund:'Das gespeicherte Profil ist nicht lesbar'};}
  const r=vorbereiten(p,{v2});
  if(!r.ok)return {status:'gesperrt',roh,grund:r.grund,id:r.id};
  return {status:'vorhanden',roh,profil:r.profil};
 }
 // Preserve the original v1 text before a later verified v2 commit. An
 // existing distinct backup is never overwritten; a readback is mandatory.
 // A stale original, full storage or inaccessible backup fails closed.
 function v1Sichern(speicher,key,erwartet){
  if(erwartet!==null&&typeof erwartet!=='string')return fail('Ungültiger erwarteter Rohtext');
  try{
   if(speicher.getItem(key)!==erwartet)return fail('Profil wurde zwischenzeitlich geändert');
   if(erwartet===null)return {ok:true,schluessel:null};
   const p=JSON.parse(erwartet);
   if(!vorbereiten(p).ok)return fail('Kein gültiger v1-Ausgangsstand');
   const basis=key+'.v1-sicherung';
   for(let i=0;i<100;i++){
    const k=basis+(i?'.'+i:'');const vor=speicher.getItem(k);
    if(vor===erwartet)return speicher.getItem(key)===erwartet?{ok:true,schluessel:k}:fail('Profil wurde zwischenzeitlich geändert');
    if(vor!==null)continue;
    speicher.setItem(k,erwartet);
    if(speicher.getItem(k)!==erwartet)return fail('Profilsicherung nicht bestätigt');
    if(speicher.getItem(key)!==erwartet)return fail('Profil wurde zwischenzeitlich geändert');
    return {ok:true,schluessel:k};
   }
   return fail('Kein freier Sicherungsschlüssel');
  }catch(e){return fail('Profilsicherung fehlgeschlagen');}
 }

 // K5b-2a: synchronous two-key transaction with a durable undo journal.
 // Caller owns authorization, state-schema validation and the single-writer
 // lifecycle. No application state, UI or Store flags are changed here.
 const rohOk=x=>x===null||typeof x==='string';
 const paarOk=x=>object(x)&&own(x,'zustand')&&own(x,'profil')&&rohOk(x.zustand)&&rohOk(x.profil);
 const paarGleich=(a,b)=>a.zustand===b.zustand&&a.profil===b.profil;
 const schluessel=k=>({zustand:k,profil:k+'.profil',journal:k+'.geometrie-transaktion'});
 const lesen=(s,k)=>({zustand:s.getItem(k.zustand),profil:s.getItem(k.profil)});
 const sperre=grund=>({ok:false,grund,sperren:true});
 const schreiben=(s,k,v)=>{if(v===null)s.removeItem(k);else s.setItem(k,v);if(s.getItem(k)!==v)throw Error('Readback');};
 function pruefePaar(vor,nach){
  if(!paarOk(vor)||!paarOk(nach)||nach.zustand===null||nach.profil===null)return false;
  try{
   if(vor.zustand!==null&&!object(JSON.parse(vor.zustand)))return false;
   if(!object(JSON.parse(nach.zustand)))return false;
   const a=vor.profil===null?null:JSON.parse(vor.profil), b=JSON.parse(nach.profil);
   if(vor.profil!==null&&!vorbereiten(a,{v2:true}).ok)return false;
   const r=vorbereiten(b,{v2:true});
   if(!r.ok||JSON.stringify(r.profil)!==JSON.stringify(b))return false;
   if(a&&a.v===2&&b.v!==2)return false;
   if((!a||a.v===1)&&b.v===2&&r.neueGeometrien===0)return false;
   return true;
  }catch(e){return false;}
 }
 // Undo is conservative: refuse to overwrite unrelated values; never discard
 // a journal until both old values are confirmed. A remaining journal means
 // the action was not acknowledged, even when both new values reached disk.
 function ruecknahme(s,k,raw,j){
  try{
   if(s.getItem(k.journal)!==raw)return sperre('Transaktionsjournal verändert');
   const ist=lesen(s,k);
   for(const f of ['zustand','profil'])if(ist[f]!==j.vor[f]&&ist[f]!==j.nach[f])return sperre('Fremder Speicherstand neben Transaktionsjournal');
   for(const f of ['zustand','profil']){
    if(s.getItem(k.journal)!==raw)return sperre('Transaktionsjournal verändert');
    const v=s.getItem(k[f]);
    if(v===j.vor[f])continue;
    if(v!==j.nach[f])return sperre('Fremder Speicherstand neben Transaktionsjournal');
    schreiben(s,k[f],j.vor[f]);
   }
   if(!paarGleich(lesen(s,k),j.vor)||s.getItem(k.journal)!==raw)return sperre('Rücknahme nicht bestätigt');
   schreiben(s,k.journal,null);
   return {ok:true,status:'zurueckgenommen'};
  }catch(e){return sperre('Rücknahme nicht bestätigt; Transaktionsjournal prüfen');}
 }
 // Call before either production loader, never after automatic state writes.
 function wiederanlauf(s,k,{zustandGueltig}={}){
  const keys=schluessel(k);
  try{
   const raw=s.getItem(keys.journal);
   if(raw===null)return {ok:true,status:'kein-journal'};
   const j=JSON.parse(raw);
   if(!object(j)||j.v!==1||!pruefePaar(j.vor,j.nach))return sperre('Ungültiges Transaktionsjournal');
   if(zustandGueltig&&[j.vor.zustand,j.nach.zustand].some(v=>v!==null&&!zustandGueltig(JSON.parse(v))))return sperre('Zustandsformat im Transaktionsjournal ungültig');
   return ruecknahme(s,keys,raw,j);
  }catch(e){return sperre('Transaktionsjournal nicht lesbar');}
 }
 function transaktion(s,k,vor,nach){
  const keys=schluessel(k);
  if(!pruefePaar(vor,nach))return fail('Ungültiger Transaktionsstand');
  const j={v:1,vor:{...vor},nach:{...nach}},raw=JSON.stringify(j);
  let journalVersucht=false;
  try{
   if(s.getItem(keys.journal)!==null)return sperre('Offenes Transaktionsjournal');
   if(!paarGleich(lesen(s,keys),vor))return fail('Speicherstand wurde zwischenzeitlich geändert');
   if(paarGleich(vor,nach))return {ok:true,status:'unveraendert'};
   if(JSON.parse(nach.profil).v===2&&vor.profil!==null&&JSON.parse(vor.profil).v===1){
    const b=v1Sichern(s,keys.profil,vor.profil);
    if(!b.ok)return b;
   }
   if(s.getItem(keys.journal)!==null)return sperre('Offenes Transaktionsjournal');
   if(!paarGleich(lesen(s,keys),vor))return fail('Speicherstand wurde zwischenzeitlich geändert');
   journalVersucht=true;
   schreiben(s,keys.journal,raw);
   for(const f of ['zustand','profil']){
    if(s.getItem(keys.journal)!==raw||s.getItem(keys[f])!==vor[f])throw Error('Stale');
    if(vor[f]!==nach[f])schreiben(s,keys[f],nach[f]);
   }
   if(!paarGleich(lesen(s,keys),nach)||s.getItem(keys.journal)!==raw)throw Error('Readback');
   schreiben(s,keys.journal,null);
   return {ok:true,status:'gespeichert'};
  }catch(e){
   if(!journalVersucht)return fail('Speicherprüfung fehlgeschlagen');
   try{
    const aktuell=s.getItem(keys.journal);
    if(aktuell===null){
     // A failed journal write with untouched primaries is harmless. If
     // removal or readback failed after writes, do not claim a rollback.
     return paarGleich(lesen(s,keys),vor)?fail('Transaktion nicht gespeichert'):sperre('Transaktionsausgang nicht bestätigt');
    }
    if(aktuell!==raw)return sperre('Transaktionsjournal verändert');
    const r=ruecknahme(s,keys,raw,j);
    return r.ok?{ok:false,grund:'Transaktion zurückgenommen',zurueckgenommen:true}:r;
   }catch(ex){return sperre('Transaktionsausgang nicht bestätigt');}
  }
 }
 // Legacy shared-v1 mode cannot use a recovery journal while other
 // cooperating v1 documents hold shared leases. Preserve its synchronous
 // last-writer contract, but check the raw pair, verify each write and
 // roll back ONLY our own attempted values on an ordinary write failure.
 // This is not a crash-atomic or cross-document transaction.
 function transaktionGeteilt(s,k,vor,nach){
  if(!pruefePaar(vor,nach))return fail('Ungültiger Transaktionsstand');
  try{if(JSON.parse(nach.profil).v!==1||(vor.profil!==null&&JSON.parse(vor.profil).v!==1))return fail('Geteilter Zugriff nur für v1');}catch(e){return fail('Profilformat ungültig');}
  const keys=schluessel(k),attempted=[];
  let erwartet={...vor};
  try{
   if(s.getItem(keys.journal)!==null)return sperre('Offenes Transaktionsjournal');
   if(!paarGleich(lesen(s,keys),vor))return fail('Speicherstand wurde zwischenzeitlich geändert');
   for(const f of ['zustand','profil']){
    if(vor[f]===nach[f])continue;
    if(s.getItem(keys.journal)!==null||!paarGleich(lesen(s,keys),erwartet))throw Error('Fremdstand');
    attempted.push(f);schreiben(s,keys[f],nach[f]);erwartet[f]=nach[f];
   }
   if(s.getItem(keys.journal)!==null||!paarGleich(lesen(s,keys),nach))throw Error('Readback');
   return {ok:true,status:attempted.length?'gespeichert':'unveraendert'};
  }catch(e){
   try{
    if(s.getItem(keys.journal)!==null)return sperre('Offenes Transaktionsjournal');
    const ist=lesen(s,keys);
    for(const f of ['zustand','profil'])if(ist[f]!==vor[f]&&(!attempted.includes(f)||ist[f]!==nach[f]))return sperre('Fremder Speicherstand; Rücknahme nicht bestätigt');
    for(const f of attempted.reverse()){
     if(s.getItem(keys.journal)!==null)return sperre('Offenes Transaktionsjournal');
     const v=s.getItem(keys[f]);if(v===vor[f])continue;
     if(v!==nach[f])return sperre('Fremder Speicherstand; Rücknahme nicht bestätigt');
     schreiben(s,keys[f],vor[f]);
    }
    if(!paarGleich(lesen(s,keys),vor)||s.getItem(keys.journal)!==null)return sperre('Rücknahme nicht bestätigt');
    return {ok:false,grund:'Transaktion zurückgenommen',zurueckgenommen:true};
   }catch(ex){return sperre('Rücknahme nicht bestätigt');}
  }
 }
 // K5b-3: detached, authorized action preparation. The revision is
 // runtime-only, canonical and conservative (all record fields, not just
 // coordinates); an intervening note/check/link change invalidates a draft.
 function kanon(x){
  if(Array.isArray(x))return '['+x.map(kanon).join(',')+']';
  if(object(x))return '{'+Object.keys(x).sort().filter(k=>x[k]!==undefined).map(k=>JSON.stringify(k)+':'+kanon(x[k])).join(',')+'}';
  return JSON.stringify(x===undefined?null:x);
 }
 function zoneRevision(z){
  if(!object(z)||!idOk(z))return null;
  const n=G.normalisieren(z);if(!n.ok)return null;
  const q=kopie(z);q.ll=n.ll;
  if(n.geometrie.typ!=='kreis')q.geometrie=n.geometrie;
  return kanon(q);
 }
 // Input shape is only geometry, never a caller-controlled metadata patch.
 // New IDs are allocated from the latest profile; edits never change type.
 function zoneVorbereiten(p,a,{zeit,v2=false}={}){
  if(!object(a)||!['anlegen','bearbeiten'].includes(a.art)||typeof zeit!=='string'||!Number.isFinite(Date.parse(zeit)))return fail('Ungültige Zonenaktion');
  const b=vorbereiten(p,{v2});if(!b.ok)return b;
  const q=b.profil;
  if(!Array.isArray(q.zonen)||!object(q.seq)||!Array.isArray(q.gesperrt))return fail('Unvollständiger Profilstand');
  const form=a.form;
  if(!object(form)||Object.keys(form).some(k=>!['ll','r','geometrie'].includes(k)))return fail('Ungültige Form');
  const n=G.normalisieren(form);if(!n.ok)return fail('Geometrie ungültig');
  const typ=n.geometrie.typ;
  if(typ==='kreis'&&n.geometrie.r<1)return fail('Neuer Radius unter einem Meter');
  if(typ!=='kreis'&&!v2)return fail('Neue Geometrie noch nicht freigegeben');
  let z,alt=null;
  if(a.art==='bearbeiten'){
   if(!idOk(a))return fail('Ungültige Zonenkennung');
   const hits=q.zonen.filter(x=>object(x)&&x.id===a.id);
   if(hits.length!==1)return fail('Zone fehlt oder ist nicht eindeutig');
   z=hits[0];
   if(z.dossier&&q.gesperrt.includes(z.dossier))return fail('Zone gesperrt');
   const rev=zoneRevision(z);
   if(!rev||typeof a.revision!=='string'||rev!==a.revision)return fail('Zonenentwurf veraltet');
   alt=G.normalisieren(z);
   if(alt.geometrie.typ!==typ)return fail('Formumwandlung nicht unterstützt');
   if(kanon(alt.geometrie)===kanon(n.geometrie))return {ok:true,status:'unveraendert',id:z.id};
  }else{
   if(a.id!==undefined||a.revision!==undefined)return fail('Neuanlage darf keine Kennung vorgeben');
   const seq=q.seq.zone===undefined?0:q.seq.zone;
   if(!Number.isSafeInteger(seq)||seq<0)return fail('Ungültiger Zonenzähler');
   let max=seq;
   for(const x of q.zonen)if(object(x)&&idOk(x))max=Math.max(max,Number(x.id.slice(3)));
   if(max>=999999999999999)return fail('Zonenzähler erschöpft');
   let nr=1;const namen=new Set(q.zonen.filter(object).map(x=>x.name));
   while(namen.has('Zone '+nr))nr++;
   q.seq.zone=max+1;
   const name=typeof a.name==='string'&&a.name.trim()?a.name.trim().slice(0,60):'Zone '+nr;
   z={id:'ZO-'+String(q.seq.zone).padStart(3,'0'),name,notiz:'',unterlagen:[],t:zeit,stand:zeit};
   q.zonen.push(z);
  }
  z.ll=n.ll.slice();
  if(typ==='kreis'){delete z.geometrie;z.r=n.geometrie.r;}
  else{delete z.r;z.geometrie=n.geometrie;q.v=2;}
  const fertig=vorbereiten(q,{v2});if(!fertig.ok)return fertig;
  const aktion=alt?'Zone geändert':'Zone angelegt';
  const formName=typ==='kreis'?'Radius '+z.r+' m':typ==='rechteck'?'Rechteck':'Polygon';
  return {ok:true,status:'vorbereitet',id:z.id,profil:fertig.profil,ereignis:{modul:'Karte',aktion,objekt:z.id,objektName:z.name,zonenSchutz:{id:z.id,dossiers:[z.dossier].filter(Boolean)},detail:z.name+', '+formName}};
 }
 // Commit only from an explicitly supplied, current raw pair. No live
 // application mutation/rendering; caller must own single-writer lifecycle,
 // live authorization, schema validation and publication after success.
 function zoneTransaktion(s,k,vor,a,{zeit,v2=false,zustandGueltig,logLimit=600}={}){
  if(!paarOk(vor)||vor.zustand===null||vor.profil===null||typeof zustandGueltig!=='function'||!Number.isSafeInteger(logLimit)||logLimit<1)return fail('Unvollständiger Transaktionsauftrag');
  let st,pr,plan;
  try{
   st=JSON.parse(vor.zustand);pr=JSON.parse(vor.profil);
   if(!zustandGueltig(st)||!object(st.seq)||!Number.isSafeInteger(st.seq.log)||st.seq.log<0||st.seq.log>=Number.MAX_SAFE_INTEGER||!Array.isArray(st.log))return fail('Zustand ungültig');
   plan=zoneVorbereiten(pr,a,{zeit,v2});if(!plan.ok)return plan;
   // Check the expected pair even on no-op. No write or log on no-op.
   const keys=schluessel(k);
   if(s.getItem(keys.journal)!==null)return sperre('Offenes Transaktionsjournal');
   if(!paarGleich(lesen(s,keys),vor))return fail('Speicherstand wurde zwischenzeitlich geändert');
   if(plan.status==='unveraendert')return plan;
   const P=plan.profil.kartenProtokoll;
   if(!object(P)||!Number.isSafeInteger(P.seq)||P.seq<0||P.seq>=Number.MAX_SAFE_INTEGER||!Array.isArray(P.eintraege)||![0,24,48,72].includes(P.frist))return fail('Kartenprotokoll ungültig');
   const e=plan.ereignis;
   st.log.push({id:++st.seq.log,t:zeit,modul:e.modul,aktion:e.aktion,detail:e.detail,zonenSchutz:e.zonenSchutz});
   if(st.log.length>logLimit)st.log.splice(0,st.log.length-logLimit);
   P.eintraege.push({id:'KP-'+String(++P.seq).padStart(3,'0'),t:zeit,art:'Zone',aktion:e.aktion,text:e.detail,objekt:e.objekt,objektName:String(e.objektName||e.objekt).slice(0,60),zonenSchutz:e.zonenSchutz});
   if(P.frist){const grenze=Date.parse(zeit)-P.frist*3600000;P.eintraege=P.eintraege.filter(x=>Date.parse(x.t)>=grenze);}
   if(!zustandGueltig(st))return fail('Zielzustand ungültig');
   const nach={zustand:JSON.stringify(st),profil:JSON.stringify(plan.profil)};
   const r=transaktion(s,k,vor,nach);
   return r.ok?{...r,id:plan.id,zustand:st,profil:plan.profil}:r;
  }catch(e){return fail('Zonenaktion konnte nicht vorbereitet werden');}
 }
 // Detached zone-only import plan. The full profile import must first
 // resolve dossier and observation IDs, then pass those mappings here.
 // No live globals, no persistence, no mutation of either input.
 function zonenImportPlan(lokal,quelle,{dossierZuordnen=()=>null,unterlageZuordnen=()=>null}={}){
  const A=vorbereiten(lokal,{v2:true}),B=vorbereiten(quelle,{v2:true});
  if(!A.ok)return A;if(!B.ok)return B;
  if(typeof dossierZuordnen!=='function'||typeof unterlageZuordnen!=='function')return fail('Importabbildung ungültig');
  const q=A.profil,eing=B.profil.zonen||[];
  if(!object(q.seq))return fail('Lokaler Zonenzähler fehlt');
  const a=q.seq.zone===undefined?0:q.seq.zone,b=B.profil.seq?.zone===undefined?0:B.profil.seq.zone;
  const maxId=999999999999999;
  if(![a,b].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=maxId))return fail('Zonenzähler ungültig');
  q.zonen=q.zonen||[];
  const nummer=x=>object(x)&&idOk(x)?Number(x.id.slice(3)):0;
  let max=Math.max(a,b);
  for(const z of q.zonen.concat(eing))max=Math.max(max,nummer(z));
  let neuAnzahl=0,konflikte=0,doppelt=0,verworfen=0;
  const abbildung=[];
  const inhalt=z=>{const c={...z};for(const k of ['id','name','importVon','importName'])delete c[k];return c;};
  // Canonical comparisons for new shapes; existing circle comparisons
  // deliberately retain the original legacy JSON/order semantics.
  const gleich=(x,y)=>neu(x)||neu(y)?kanon(x)===kanon(y):JSON.stringify(x)===JSON.stringify(y);
  try{
   for(const x0 of eing){
    // Preserve the established incoming circle eligibility contract.
    // New shapes already have a derived, finite reference from preflight.
    if(!object(x0)||typeof x0.id!=='string'||!Array.isArray(x0.ll)||x0.ll.length!==2||!x0.ll.every(v=>isFinite(v)))continue;
    const x=kopie(x0),v0=verworfen;
    if(x.dossier){
     const id=dossierZuordnen(x.dossier);
     if(typeof id==='string'&&id)x.dossier=id;
     else{delete x.dossier;verworfen++;}
    }
    const u0=Array.isArray(x.unterlagen)?x.unterlagen:[];
    x.unterlagen=Array.from(new Set(u0.map(unterlageZuordnen).filter(u=>typeof u==='string'&&u)));
    verworfen+=u0.length-x.unterlagen.length;
    const hits=q.zonen.filter(y=>object(y)&&y.id===x.id);
    let id=x.id;
    if(!hits.length){q.zonen.push(x);neuAnzahl++;}
    else if(hits.length===1&&gleich(hits[0],x)){doppelt++;verworfen=v0;}
    else{
     const bereits=q.zonen.find(y=>object(y)&&y.importVon===x.id&&y.importName===(x.name||'Zone')&&gleich(inhalt(y),inhalt(x)));
     if(bereits){id=bereits.id;doppelt++;verworfen=v0;}
     else{
      if(max>=maxId)return fail('Zonenzähler erschöpft');
      id='ZO-'+String(++max).padStart(3,'0');
      q.zonen.push({...x,id,name:(x.name||'Zone')+' (Import '+x.id+')',importVon:x.id,importName:x.name||'Zone'});
      konflikte++;
     }
    }
    abbildung.push({von:x0.id,nach:id});
   }
   q.seq.zone=max;
   // A v2 source with only legacy circles does not force local migration.
   if(q.zonen.some(neu))q.v=2;
   const fertig=vorbereiten(q,{v2:true});if(!fertig.ok)return fertig;
   return {ok:true,profil:fertig.profil,neu:neuAnzahl,konflikte,doppelt,verworfen,abbildung};
  }catch(e){return fail('Zonenimport konnte nicht vorbereitet werden');}
 }
 return Object.freeze({vorbereiten,laden,v1Sichern,transaktion,transaktionGeteilt,wiederanlauf,zoneRevision,zoneVorbereiten,zoneTransaktion,zonenImportPlan});
});
