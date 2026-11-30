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
 // Until renderers and consumers support v2 the production loader passes
 // v2:false; it must not present future shapes as editable legacy circles.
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
 return Object.freeze({vorbereiten,laden,v1Sichern,transaktion,wiederanlauf});
});
