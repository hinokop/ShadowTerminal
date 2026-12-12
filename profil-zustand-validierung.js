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
 // The same detached graph contract is used during import and before
 // loading a v3 profile. Missing legacy containers are not materialized here.
 const RECHERCHE_ID=Object.freeze({fall:['F-','fall'],quelle:['Q-','quelle'],fassung:['V-','fassung'],beobachtung:['B-','beobachtung'],aussage:['A-','aussage']});
 const RECHERCHE_LISTE=Object.freeze({fall:'faelle',quelle:'quellen',fassung:'fassungen',beobachtung:'beobachtungen',aussage:'aussagen'});
function rechercheGraphGueltig(R){
  if(!obj(R)||own(R,'seq')&&!obj(R.seq))return false;
  const maps={};
  for(const [art,[prefix,counter]] of Object.entries(RECHERCHE_ID)){
    const list=own(R,RECHERCHE_LISTE[art])?R[RECHERCHE_LISTE[art]]:[];
    if(!Array.isArray(list))return false;
    const seq=R.seq?.[counter];
    if(seq!==undefined&&(!Number.isSafeInteger(seq)||seq<0||seq>=Number.MAX_SAFE_INTEGER-list.length-1))return false;
    const m=new Map();maps[art]=m;
    for(const x of list){
      if(!obj(x)||typeof x.id!=='string'||!x.id.startsWith(prefix)||!/^\d+$/.test(x.id.slice(prefix.length))||
        !Number.isSafeInteger(Number(x.id.slice(prefix.length)))||Number(x.id.slice(prefix.length))<1||
        Number(x.id.slice(prefix.length))>=Number.MAX_SAFE_INTEGER-list.length-1||m.has(x.id))return false;
      m.set(x.id,x);
    }
  }
  for(const q of maps.quelle.values()){
    if(!maps.fall.has(q.fall)||q.aktuelleFassung!=null&&maps.fassung.get(q.aktuelleFassung)?.quelle!==q.id)return false;
  }
  for(const f of maps.fassung.values())if(!maps.quelle.has(f.quelle))return false;
  for(const b of maps.beobachtung.values())if(!maps.fassung.has(b.fassung))return false;
  for(const x of maps.aussage.values()){
    if(!maps.fall.has(x.fall))return false;
    for(const k of ['stuetzend','widersprechend'])if(x[k]!==undefined&&(!Array.isArray(x[k])||x[k].some(l=>!l||!maps.beobachtung.has(l.beob))))return false;
  }
  return true;
}
function pinsGueltig(p){
  const l=p.pins===undefined?[]:p.pins;
  return Array.isArray(l)&&new Set(l.map(x=>x?.id)).size===l.length&&
    l.every(x=>x&&typeof x.id==='string'&&/^PIN-\d+$/.test(x.id)&&Number.isSafeInteger(Number(x.id.slice(4)))&&
      Number(x.id.slice(4))>0&&Number(x.id.slice(4))<Number.MAX_SAFE_INTEGER-l.length-1&&
      Array.isArray(x.ll)&&x.ll.length===2&&x.ll.every(Number.isFinite))&&
    (p.seq?.pin===undefined||Number.isSafeInteger(p.seq.pin)&&p.seq.pin>=0&&p.seq.pin<Number.MAX_SAFE_INTEGER-l.length-1);
}

 const need=(x,msg)=>{if(!x)throw Error(msg);};
 const sha=hashOk;
 const text=(x,n)=>typeof x==='string'&&x.length<=n&&!x.includes('\0');
 const utc=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(x)&&
  Number.isFinite(Date.parse(x))&&new Date(Date.parse(x)).toISOString()===(x.length===20?x.slice(0,-1)+'.000Z':x);
 function dossierImportHistorie(pr,S){
  try{
   if(!obj(pr))return null;
  const l=own(pr,'dossierImporte')?pr.dossierImporte:{v:1,eintraege:[]};
  need(obj(l)&&Object.keys(l).length===2&&l.v===1&&Array.isArray(l.eintraege)&&l.eintraege.length<=10000,'Importhistorie ungültig');
  const hashes=new Set(),ids=new Set(),standards=new Set(S?S.entitaeten.concat(S.standard.dossiers).map(e=>e.id):[]);
  const aktiv=new Set(Array.isArray(pr.eigene)?pr.eigene.map(e=>e?.id):[]);
  for(const x of l.eintraege){
   need(obj(x)&&Object.keys(x).every(k=>['identitaet','dossier','zeit','herkunft','bewertungUebermittelt'].includes(k))&&
    sha(x.identitaet)&&/^[POL]-\d{4}$/.test(x.dossier)&&Number(x.dossier.slice(2))>0&&Number(x.dossier.slice(2))<9000&&
    !standards.has(x.dossier)&&utc(x.zeit)&&typeof x.bewertungUebermittelt==='boolean'&&
    (!aktiv.has(x.dossier)||!hashes.has(x.identitaet))&&!ids.has(x.dossier),'Importhistorie widersprüchlich');
   if(own(x,'herkunft')){
    const h=x.herkunft;
    need(obj(h)&&Object.keys(h).length>0&&Object.keys(h).every(k=>['quellkennung','register','aktualisiert','durch'].includes(k))&&
     (!own(h,'quellkennung')||text(h.quellkennung,64)&&h.quellkennung.trim())&&(!own(h,'register')||text(h.register,200)&&h.register.trim())&&
     (!own(h,'aktualisiert')||utc(h.aktualisiert))&&(!own(h,'durch')||obj(h.durch)&&Object.keys(h.durch).length===2&&
      text(h.durch.cn,200)&&h.durch.cn.trim()&&text(h.durch.fp,200)&&h.durch.fp.trim()),'Importherkunft ungültig');
   }
   if(aktiv.has(x.dossier))hashes.add(x.identitaet);ids.add(x.dossier);
  }
   return JSON.parse(JSON.stringify(l));
  }catch(e){return null;}
 }
 // Append-only receipts. Deleted dossier IDs remain reserved; content
 // identities may be imported again only after all previous copies are
 // deleted. Active duplicates and ID resurrection remain forbidden.
 function dossierImportAktiv(pr,identitaet){
  const l=dossierImportHistorie(pr);
  return !!l&&Array.isArray(pr.eigene)&&l.eintraege.some(e=>e.identitaet===identitaet&&pr.eigene.some(d=>d.id===e.dossier));
 }
 function dossierImportHerkunftEntfernen(pr,ids){
  try{
   if(!(ids instanceof Set)||!dossierImportHistorie(pr))return false;
   if(own(pr,'dossierImporte'))for(const e of pr.dossierImporte.eintraege)
    if(ids.has(e.dossier))delete e.herkunft;
   return true;
  }catch(e){return false;}
 }
 function dossierImportUebergang(vor,nach,S){
  try{
   const a=dossierImportHistorie(vor,S),b=dossierImportHistorie(nach,S);
   if(!a||!b||b.eintraege.length<a.eintraege.length||b.eintraege.length>a.eintraege.length+1)return false;
   if(own(vor,'dossierImporte')&&!own(nach,'dossierImporte'))return false;
   if(a.eintraege.length&&(!Array.isArray(vor.eigene)||!Array.isArray(nach.eigene)))return false;
   for(const [i,e] of a.eintraege.entries()){
    const alt=vor.eigene.some(x=>x.id===e.dossier),neu=nach.eigene.some(x=>x.id===e.dossier);
    if(!alt&&neu)return false;
    const erwartet={...e};
    if(alt&&!neu)delete erwartet.herkunft;
    if(JSON.stringify(erwartet)!==JSON.stringify(b.eintraege[i]))return false;
   }
   if(b.eintraege.length===a.eintraege.length)return true;
   const e=b.eintraege.at(-1),old=vor.eigene,newRows=nach.eigene;
   return Array.isArray(old)&&Array.isArray(newRows)&&!dossierImportAktiv(vor,e.identitaet)&&!old.some(x=>x.id===e.dossier)&&
    newRows.filter(x=>x.id===e.dossier).length===1&&obj(nach.daten)&&own(nach.daten,e.dossier);
  }catch(e){return false;}
 }
 function v3BezuegeGueltig(p){
  try{return obj(p)&&pinsGueltig(p)&&(!own(p,'recherche')||rechercheGraphGueltig(p.recherche))&&!!dossierImportHistorie(p);}
  catch(e){return false;}
 }
 // Active cross-module relationships. Historical prose, export records,
 // sighting.zone (context), old statements and saved views are not
 // mandatory live targets. Report unresolved legacy edges without repair.
 function querbezuege(st,p,S){
  const fehler=new Set(),add=(art,id,ziel)=>fehler.add(JSON.stringify([art,id,typeof ziel==='string'?ziel:null]));
  const list=x=>Array.isArray(x)?x:[];
  const d=st.dossiers,R=p.recherche||{};
  const dos=new Set(S.entitaeten.concat(S.standard.dossiers,d.eigene).map(x=>x.id));
  const pins=new Map(list(p.pins).map(x=>[x?.id,x]));
  const beob=new Set(list(R.beobachtungen).map(x=>x?.id));
  const pruefeListe=(x,k,ziele,art)=>{
   if(x[k]===undefined)return;
   if(!Array.isArray(x[k])){add(art,x.id,null);return;}
   for(const id of x[k])if(typeof id!=='string'||!ziele.has(id))add(art,x.id,id);
  };
  for(const f of list(R.faelle)){
   pruefeListe(f,'dossiers',dos,'fall-dossier');
   pruefeListe(f,'pins',pins,'fall-pin');
  }
  for(const b of list(R.beobachtungen))pruefeListe(b,'dossiers',dos,'beobachtung-dossier');
  for(const z of list(p.zonen)){
   if(z.dossier&&!dos.has(z.dossier))add('zone-dossier',z.id,z.dossier);
   pruefeListe(z,'unterlagen',beob,'zone-unterlage');
  }
  for(const x of pins.values()){
   if(!x)continue;
   if(x.dossier&&!dos.has(x.dossier))add('pin-dossier',x.id,x.dossier);
   if(x.sichtung){
    const hits=list(d.entitaeten[x.dossier]?.sichtungen).filter(si=>si.id===x.sichtung&&si.pin===x.id);
    if(!dos.has(x.dossier)||hits.length!==1)add('pin-sichtung',x.id,x.sichtung);
   }
  }
  for(const [id,record] of Object.entries(d.entitaeten)){
   for(const si of list(record?.sichtungen)){
    if(!si.pin)continue;
    const px=pins.get(si.pin);
    if(!dos.has(id)||!px||px.dossier!==id||px.sichtung!==si.id)
     add('sichtung-pin',JSON.stringify([id,si.id,si.uid||null]),si.pin);
   }
  }
  for(const e of list(d.eigeneKanten)){
   if(!dos.has(e.von))add('kante-von',e.id,e.von);
   if(!dos.has(e.nach))add('kante-nach',e.id,e.nach);
  }
  return [...fehler].sort();
 }
 function querbezuegeNichtErweitert(vor,st,p,S){
  const alt=new Set(vor);
  return querbezuege(st,p,S).every(x=>alt.has(x));
 }
 return Object.freeze({dossierImportHistorie,dossierImportAktiv,dossierImportHerkunftEntfernen,dossierImportUebergang,gueltig,authOutboxPruefen,authJournalGueltig,dateimetadatenGueltig,fehlendeDateiGueltig,identitaetAnlageRef,identitaetAnlagenGueltig,dateireferenzen,rechercheGraphGueltig,pinsGueltig,v3BezuegeGueltig,querbezuege,querbezuegeNichtErweitert,DATEI_MAX,MODULE_IDS,STATUS});
});
