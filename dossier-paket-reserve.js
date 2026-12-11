/* UX1d-1: reservation and detached map plan on a confirmed candidate pair.
   No live lease, durable allocation, storage, identity ledger or commit. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./dossier-paket-karte'),require('./profil-zustand-validierung'),require('./dossier-paket-belege'),require('./dossier-paket-referenzen'),require('./dossier-paket-struktur'),require('./profil-bild-codec'));
 else root.DOSSIER_PAKET_RESERVE=factory(root.DOSSIER_PAKET_KARTE,root.PROFIL_ZUSTAND_VALIDIERUNG,root.DOSSIER_PAKET_BELEGE,root.DOSSIER_PAKET_REFERENZEN,root.DOSSIER_PAKET_STRUKTUR,root.PROFIL_BILD_CODEC);
})(typeof globalThis==='object'?globalThis:this,function(K,V,E,R,P,C){
 'use strict';
 const MAX=999999999999999,BASE=Object.freeze({P:17,O:5,L:9,PIN:0,SI:0,DN:0});
 const EXTRA=Object.freeze({ZO:['zone','profil',MAX],KE:['kante','zustand',Number.MAX_SAFE_INTEGER],F:['fall','recherche',Number.MAX_SAFE_INTEGER],Q:['quelle','recherche',Number.MAX_SAFE_INTEGER],V:['fassung','recherche',Number.MAX_SAFE_INTEGER],B:['beobachtung','recherche',Number.MAX_SAFE_INTEGER],A:['aussage','recherche',Number.MAX_SAFE_INTEGER]});
 const typ=Object.freeze({Person:'P',Organisation:'O',Ort:'L'});
 const own=(x,k)=>Object.hasOwn(x,k);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
 const need=(x,msg)=>{if(!x)throw Error(msg);};
 const fail=grund=>({ok:false,grund});
 const copy=x=>JSON.parse(JSON.stringify(x));
 const utc=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(x)&&
  Number.isFinite(Date.parse(x))&&new Date(Date.parse(x)).toISOString()===(x.length===20?x.slice(0,-1)+'.000Z':x);
 // Reserve even dangling structured references, not just extant rows.
 // Includes exact ID strings in historical data: conservative, never
 // parse IDs embedded in prose. Legacy dossier numbers >=9000 are distinct.
 function bestand(st,pr,S,extra=false){
  need(obj(st)&&st.version===5&&obj(st.seq)&&obj(st.dossiers)&&obj(st.dossiers.entitaeten)&&
   Array.isArray(st.dossiers.eigene)&&Array.isArray(st.dossiers.eigeneKanten)&&
   obj(pr)&&pr.v===3&&pr.idv===2&&obj(pr.seq)&&Array.isArray(pr.eigene)&&obj(pr.daten)&&
   Array.isArray(pr.pins)&&obj(pr.koord)&&Array.isArray(pr.gesperrt)&&
   Array.isArray(S?.entitaeten)&&Array.isArray(S?.standard?.dossiers),'Kennungsbestand nicht vollständig');
  need(V.pinsGueltig(pr),'Lokaler Pinbestand ungültig');
  const hoch={...BASE},uids=new Set();
  function reserve(k,n,limit){
   need(Number.isSafeInteger(n)&&n>=0&&n<=limit,'Kennungsreserve ungültig: '+k);
   hoch[k]=Math.max(hoch[k],n);
  }
  for(const p of ['P','O','L'])reserve(p,pr.seq['dossier'+p]??0,8999);
  for(const [key,p] of [['pin','PIN'],['sichtung','SI'],['notiz','DN']]){
   const limit=p==='DN'?Number.MAX_SAFE_INTEGER:MAX;
   // Both copies may retain a higher counter; never lower either.
   reserve(p,st.seq[key]??0,limit);reserve(p,pr.seq[key]??0,limit);
  }
  if(extra){
   need(obj(pr.recherche)&&obj(pr.recherche.seq)&&Array.isArray(pr.zonen)&&
    ['faelle','quellen','fassungen','beobachtungen','aussagen'].every(k=>Array.isArray(pr.recherche[k])),
    'Erweiterter Kennungsbestand nicht vollständig');
   for(const [p,[key,ort,max]] of Object.entries(EXTRA)){
    hoch[p]=0;
    if(ort==='recherche')reserve(p,pr.recherche.seq[key]??0,max);
    else{reserve(p,st.seq[key]??0,max);reserve(p,pr.seq[key]??0,max);}
   }
  }
  const add=s=>{
   if(typeof s!=='string')return;
   const d=/^([POL])-(\d{4})$/.exec(s);
   if(d){const n=Number(d[2]);if(n<9000)reserve(d[1],n,8999);return;}
   const m=/^(PIN|SI|DN)-(\d+)$/.exec(s);
   if(m)reserve(m[1],Number(m[2]),m[1]==='DN'?Number.MAX_SAFE_INTEGER:MAX);
   if(extra){
    const e=/^(ZO|F|Q|V|B|A)-(\d+)$/.exec(s),k=/^V-E(\d+)$/.exec(s);
    if(e)reserve(e[1],Number(e[2]),EXTRA[e[1]][2]);
    if(k)reserve('KE',Number(k[1]),EXTRA.KE[2]);
   }
   if(/^[a-f0-9]{12}$/.test(s))uids.add(s);
  };
  // Inputs are detached JSON snapshots, not arbitrary objects. Use
  // iterative traversal with one entry per depth (no huge spread/call).
  const stack=[st,pr];
  while(stack.length){
   const x=stack.pop();
   if(typeof x==='string')add(x);
   else if(x&&typeof x==='object')for(const k of Object.keys(x)){add(k);stack.push(x[k]);}
  }
  // Existing standards may not have been written into a profile.
  for(const e of S.entitaeten.concat(S.standard.dossiers)){
   need(e&&typeof e.id==='string'&&/^[POL]-\d{4}$/.test(e.id),'Standardkennung ungültig');add(e.id);
  }
  if(extra){
   need(Array.isArray(S.verbindungen)&&Array.isArray(S.standard.verbindungen),'Standardkanten fehlen');
   for(const e of S.verbindungen.concat(S.standard.verbindungen)){need(typeof e?.id==='string','Standardkante ungültig');add(e.id);}
  }
  return {hoch,uids};
 }
 function planen(roh,paket,S,option){
  try{
   need(obj(roh)&&typeof roh.zustand==='string'&&typeof roh.profil==='string'&&
    obj(paket)&&obj(paket.dossier)&&own(typ,paket.dossier.typ)&&
    obj(option)&&utc(option.zeit)&&typeof option.uid==='function','Reservierungsauftrag ungültig');
   const st=JSON.parse(roh.zustand),pr=JSON.parse(roh.profil);
   const extra=['belege','zonen','beziehungen'].some(k=>own(paket,k));
   const {hoch,uids}=bestand(st,pr,S,extra);
   const d=paket.dossier,p=typ[d.typ],teil={};
   if(own(d,'position'))teil.position=d.position;
   for(const k of ['kartenobjekte','sichtungen'])if(own(paket,k))teil[k]=paket[k];
   const zz=own(paket,'zonen')?paket.zonen:[];need(Array.isArray(zz),'Zonenliste ungültig');
   const k=K.pruefen(teil,zz.map(z=>z.id));need(k.ok,k.grund);
   const notes=d.notizen??[];
   need(Array.isArray(notes)&&notes.length<=1000&&Object.keys(notes).length===notes.length&&
    notes.every(n=>obj(n)&&typeof n.text==='string'&&n.text.trim()&&(!own(n,'t')||utc(n.t))),'Notizen ungültig');
   function next(key,max,pad){
    need(hoch[key]<max,'Kennungsreserve erschöpft: '+key);
    return (key==='KE'?'V-E':key+'-')+String(++hoch[key]).padStart(pad,'0');
   }
   const id=next(p,8999,4),pins=Object.create(null),sichtungen=Object.create(null),siUids=Object.create(null);
   for(const pin of teil.kartenobjekte||[])pins[pin.id]=next('PIN',MAX,3);
   function neueUid(){
    let uid=null;
    for(let i=0;i<32;i++){
     const x=option.uid();need(typeof x==='string'&&/^[a-f0-9]{12}$/.test(x),'Sichtungs-UID ungültig');
     if(!uids.has(x)){uid=x;uids.add(x);break;}
    }
    need(uid!==null,'Sichtungs-UID nicht eindeutig');return uid;
   }
   for(const si of teil.sichtungen||[]){sichtungen[si.id]=next('SI',MAX,3);siUids[si.id]=neueUid();}
   const notizen=notes.map(n=>({id:next('DN',Number.MAX_SAFE_INTEGER,3),text:n.text,...(own(n,'t')?{t:n.t}:{})}));
   let erweitert=null;
   if(extra){
    const belege=paket.belege??[],zonen=paket.zonen??[],beziehungen=paket.beziehungen??[];
    const pids=(teil.kartenobjekte??[]).map(x=>x.id),sids=(teil.sichtungen??[]).map(x=>x.id);
    for(const key of ['belege','zonen','beziehungen'])if(own(paket,key))need(Array.isArray(paket[key]),'Referenzliste ungültig');
    const e=E.pruefen(belege,pids,sids);need(e.ok,e.grund);
    const r=R.pruefen(zonen,beziehungen,belege,pids,sids,(teil.sichtungen??[]).filter(s=>own(s,'zone')).map(s=>s.zone));need(r.ok,r.grund);
    const zuordnung=Object.fromEntries(['faelle','quellen','fassungen','beobachtungen','aussagen','zonen','kanten'].map(k=>[k,Object.create(null)]));
    const eintragUids=Object.create(null);
    for(const f of belege){
     zuordnung.faelle[f.id]=next('F',EXTRA.F[2],3);
     if(own(f,'eintraege'))eintragUids[f.id]=f.eintraege.map(()=>neueUid());
     for(const a of f.aussagen??[])zuordnung.aussagen[a.id]=next('A',EXTRA.A[2],3);
     for(const q of f.quellen){
      zuordnung.quellen[q.id]=next('Q',EXTRA.Q[2],3);
      for(const v of q.fassungen){
       zuordnung.fassungen[v.id]=next('V',EXTRA.V[2],3);
       for(const b of v.beobachtungen)zuordnung.beobachtungen[b.id]=next('B',EXTRA.B[2],3);
      }
     }
    }
    for(const z of zonen)zuordnung.zonen[z.id]=next('ZO',MAX,3);
    for(const k of beziehungen)zuordnung.kanten[k.id]=next('KE',EXTRA.KE[2],1);
    // Detached ID maps only; no target matching, byte allocation or writes.
    erweitert={zuordnung:copy(zuordnung),...(Object.keys(eintragUids).length?{eintragUids:copy(eintragUids)}:{}),reserve:{profil:{zone:hoch.ZO},zustand:{kante:hoch.KE},
     recherche:{fall:hoch.F,quelle:hoch.Q,fassung:hoch.V,beobachtung:hoch.B,aussage:hoch.A}},vorschau:{...e.vorschau,...r.vorschau}};
   }
   const zBezug=Object.fromEntries([...new Set((teil.sichtungen??[]).filter(s=>own(s,'zone')).map(s=>s.zone))].map(z=>[z,erweitert?.zuordnung.zonen[z]]));
   const out=K.abbilden(teil,{dossier:id,pins,sichtungen,uids:siUids,zeit:option.zeit,...(Object.keys(zBezug).length?{zonen:zBezug}:{})});need(out.ok,out.grund);
   // Confirm exact graph parity on detached copies. Reserve dangling
   // IDs above, so no old edge may be silently repaired by an import.
   const before=V.querbezuege(st,pr,S);
   st.dossiers.eigene.push({id,typ:d.typ});st.dossiers.entitaeten[id]={sichtungen:out.sichtungen,notizen};
   pr.pins.push(...out.pins);if(out.koord)pr.koord[id]=out.koord;
   need(JSON.stringify(V.querbezuege(st,pr,S))===JSON.stringify(before),'Altbezüge durch Import verändert');
   return {ok:true,status:'reserve-teilplan',dossier:id,koord:out.koord,pins:out.pins,sichtungen:out.sichtungen,notizen,
    zuordnung:{pins:copy(pins),sichtungen:copy(sichtungen),uids:copy(siUids)},
    reserve:{profil:{['dossier'+p]:hoch[p],pin:hoch.PIN},zustand:{sichtung:hoch.SI,notiz:hoch.DN}},
    vorschau:k.vorschau,...(erweitert?{erweitert}:{})};
  }catch(e){return fail(e.message||'Kennungsreservierung ungültig');}
 }
 // Combine the three detached graph projections and test them against
 // a single candidate snapshot. This is deliberately not a writable
 // dossier pair: the entity stub below is only a graph-validation node.
 function graphPlanen(roh,paket,S,option){
  try{
   need(obj(option)&&option.ziele instanceof Map&&Array.isArray(option.dateien)&&option.altDateien instanceof Set,
    'Graphplanauftrag ungültig');
   const st=JSON.parse(roh.zustand),pr=JSON.parse(roh.profil);
   need(V.v3BezuegeGueltig(pr)&&V.dateireferenzen([pr]),'Alter Recherche- oder Dateigraph ungültig');
   const before=V.querbezuege(st,pr,S);
   // Normalize only absent lists, not explicit null or malformed lists.
   const p={...paket};
   for(const k of ['belege','zonen','beziehungen'])if(!own(p,k))p[k]=[];
   const a=planen(roh,p,S,option);need(a.ok,a.grund);
   const m=a.erweitert.zuordnung,ext=a.erweitert.reserve,pins=new Map(Object.entries(a.zuordnung.pins)),
    si=(p.sichtungen??[]).map(x=>x.id);
   // All exact old strings, including keys and historical references,
   // remain reserved. Unreferenced stored file keys must be supplied by
   // the later storage adapter, then rechecked under its live lease.
   const alt=new Set(),dateien=new Set(option.altDateien),stack=[st,pr];
   const add=x=>{if(typeof x==='string'){alt.add(x);if(x.startsWith('ANH-'))dateien.add(x);}};
   while(stack.length){const x=stack.pop();if(typeof x==='string')add(x);
    else if(x&&typeof x==='object')for(const k of Object.keys(x)){add(k);stack.push(x[k]);}}
   const ziele=new Set(p.beziehungen.map(b=>b.ziel.id));
   need(option.ziele.size===ziele.size&&[...option.ziele.keys()].every(k=>ziele.has(k)),'Beziehungszielauftrag nicht vollständig oder zusätzlich');
   const e=E.abbilden(p.belege,{dossier:a.dossier,zuordnung:m,pins,sichtungen:si,dateien:option.dateien,
    altKennungen:new Set([...alt,...Object.values(a.zuordnung.uids)]),altDateien:dateien,eintragUids:a.erweitert.eintragUids});need(e.ok,e.grund);
   const r=R.abbilden(p.zonen,p.beziehungen,{dossier:a.dossier,zonen:new Map(Object.entries(m.zonen)),
    beobachtungen:new Map(Object.entries(m.beobachtungen)),kanten:new Map(Object.entries(m.kanten)),ziele:option.ziele,
    entitaeten:S.entitaeten.concat(S.standard.dossiers,st.dossiers.eigene),gesperrt:pr.gesperrt,
    belege:p.belege,pins:[...pins.keys()],sichtungen:si,sichtungszonen:(p.sichtungen??[]).filter(s=>own(s,'zone')).map(s=>s.zone)});need(r.ok,r.grund);
   need(a.sichtungen.every(s=>!own(s,'zone')||r.zonen.some(z=>z.id===s.zone)),'Lokale Sichtungszone nicht auflösbar');
   st.dossiers.eigene.push({id:a.dossier,typ:p.dossier.typ});
   st.dossiers.entitaeten[a.dossier]={sichtungen:a.sichtungen,notizen:a.notizen};
   pr.pins.push(...a.pins);if(a.koord)pr.koord[a.dossier]=a.koord;
   pr.zonen.push(...r.zonen);st.dossiers.eigeneKanten.push(...r.kanten);
   for(const k of ['faelle','quellen','fassungen','beobachtungen','aussagen'])pr.recherche[k].push(...e.recherche[k]);
   const reserve={profil:{...a.reserve.profil,...ext.profil,kante:ext.zustand.kante},
    zustand:{...a.reserve.zustand,...ext.zustand},recherche:ext.recherche};
   Object.assign(pr.seq,reserve.profil);Object.assign(st.seq,reserve.zustand);Object.assign(pr.recherche.seq,reserve.recherche);
   need(V.v3BezuegeGueltig(pr)&&V.dateireferenzen([pr]),'Neuer Recherche- oder Dateigraph ungültig');
   need(JSON.stringify(V.querbezuege(st,pr,S))===JSON.stringify(before),'Altbezüge verändert oder neue Bezüge offen');
   // Do not return the artificial pair or claim a complete import.
   return {ok:true,status:'graph-teilplan',dossier:a.dossier,koord:a.koord,pins:a.pins,sichtungen:a.sichtungen,notizen:a.notizen,
    recherche:e.recherche,zonen:r.zonen,kanten:r.kanten,reserve,zuordnung:{...a.zuordnung,...m},
    vorschau:{...a.vorschau,...a.erweitert.vorschau}};
  }catch(e){return fail(e.message||'Graphplan ungültig');}
 }
 // Proposed profile-local receipt ledger. No live consumer, import/export
 // or reset/delete lifecycle is wired yet. Retain tombstones to prevent
 // repeated import after deletion and reserve their dossier IDs.
 const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const pick=(x,ks)=>Object.fromEntries(ks.filter(k=>own(x,k)).map(k=>[k,x[k]]));
 const text=(x,n)=>typeof x==='string'&&x.length<=n&&!x.includes('\0');
 function historie(pr,S){
  const l=V.dossierImportHistorie(pr,S);need(l,'Importhistorie ungültig');return l;
 }
 // Input is the internal output of the byte validator, never a package
 // supplied by the UI. Recheck shape/inventory and bind the supplied
 // detached staging descriptors. No claim that these bytes have been
 // staged or that the caller holds the lease.
 function kandidatPlanen(roh,geprueft,S,option){
  try{
   need(obj(geprueft)&&geprueft.ok===true&&geprueft.status==='bytes-geprueft'&&sha(geprueft.identitaet)&&obj(geprueft.paket)&&
    Array.isArray(geprueft.dateien)&&Array.isArray(geprueft.bilder)&&Array.isArray(geprueft.belegdateien)&&obj(S?.laender)&&obj(option)&&
    utc(option.zeit)&&Array.isArray(option.dateien),'Kandidatenauftrag ungültig');
   const raw=JSON.stringify(geprueft.paket),size=Array.from(raw).reduce((n,c)=>n+(c.codePointAt(0)<128?1:c.codePointAt(0)<2048?2:c.codePointAt(0)<65536?3:4),0);
   const inventar=new Map();
   for(const x of geprueft.dateien){
    need(obj(x)&&Object.keys(x).length===3&&typeof x.pfad==='string'&&sha(x.sha256)&&Number.isSafeInteger(x.groesse)&&
     x.groesse>0&&x.groesse<=P.dateiLimit(x.pfad)&&!inventar.has(x.pfad)&&x.pfad!=='manifest.json','Byteinventar ungültig');
    inventar.set(x.pfad,x);
   }
   need(inventar.has('dossier.json'),'Byteinventar fehlt');
   const eintraege=[...inventar.values()].map(x=>({pfad:x.pfad,groesse:x.pfad==='dossier.json'?size:x.groesse}));
   const struktur=P.pruefen(raw,{modus:inventar.size===1?'json':'zip',laender:Object.keys(S.laender),...(inventar.size===1?{}:{eintraege})});
   need(struktur.ok,struktur.grund);
   const p=struktur.paket,d=p.dossier,st=JSON.parse(roh.zustand),pr=JSON.parse(roh.profil);
   need(st.idv===2&&pr.idv===2&&V.gueltig(st,S)&&V.v3BezuegeGueltig(pr)&&V.dateireferenzen([pr])&&C.referenzen(roh.profil).ok&&
    obj(pr.daten)&&obj(pr.bilder)&&obj(pr.galerie)&&obj(pr.dossierDaten)&&C.galerieReserven(pr)&&
    exact(pr.eigene,st.dossiers.eigene)&&exact(pr.eigeneKanten,st.dossiers.eigeneKanten)&&
    exact(pr.daten,Object.fromEntries(st.dossiers.eigene.filter(e=>own(st.dossiers.entitaeten,e.id)).map(e=>[e.id,st.dossiers.entitaeten[e.id]]))),
    'Ausgangsbestand oder Profilspiegel ungültig');
   const ledger=historie(pr,S);
   // No dossier ID, title or status in duplicate result, even if locked
   // or deleted. Identical receipt must never allocate or stage again.
   if(ledger.eintraege.some(x=>x.identitaet===geprueft.identitaet))return {ok:true,status:'bereits-importiert'};
   need(ledger.eintraege.length<10000,'Importhistorie voll');
   need(typeof option.register==='string'&&/^REG-[0-9A-F]{8}-[0-9A-F]{8}$/.test(option.register)&&
    obj(option.akteur)&&Object.keys(option.akteur).length===2&&text(option.akteur.cn,200)&&option.akteur.cn.trim()&&text(option.akteur.fp,200)&&option.akteur.fp.trim(),
    'Lokaler Register- oder Auditauftrag ungültig');
   for(const e of S.entitaeten.concat(S.standard.dossiers,st.dossiers.eigene))
    need(e.reg!==option.register&&st.dossiers.entitaeten[e.id]?.reg!==option.register,'Lokales Register bereits belegt');
   const fileRefs=new Map();
   for(const b of geprueft.belegdateien){
    const x=inventar.get(b?.pfad);
    need(x&&b.bytes instanceof Uint8Array&&b.bytes.length===b.groesse&&x.groesse===b.groesse&&x.sha256===b.sha256&&!fileRefs.has(b.pfad),'Belegbyteinventar widersprüchlich');
    fileRefs.set(b.pfad,b);
   }
   need(fileRefs.size===struktur.inventar.belegreferenzen.length&&option.dateien.length===fileRefs.size&&
    struktur.inventar.belegreferenzen.every(x=>fileRefs.has(x.pfad))&&option.dateien.every(x=>{
     const b=fileRefs.get(x.pfad);return b&&b.groesse===x.groesse&&b.sha256===x.hash;
    }),'Belegbindungen nicht vollständig bestätigt');
   const bilder=new Map(),datensaetze=new Map();
   for(const b of geprueft.bilder){
    need(b&&struktur.inventar.referenzen.includes(b.pfad)&&!bilder.has(b.pfad)&&typeof b.roh==='string','Bildinventar widersprüchlich');
    const x=C.referenz(b.roh);need(x.ok,x.grund);
    const row={ref:x.ref,roh:b.roh},alt=datensaetze.get(x.ref.id);
    need(C.datensatzOk(row)&&(!alt||alt.roh===row.roh),'Bilddatensatzkonflikt');
    datensaetze.set(x.ref.id,row);bilder.set(b.pfad,x.ref);
   }
   need(bilder.size===struktur.inventar.referenzen.length,'Bildinventar unvollständig');
   const g=graphPlanen(roh,p,S,option);need(g.ok,g.grund);
   const id=g.dossier,record={status:d.status??null,statusAm:d.statusAm??null,notizen:g.notizen,sichtungen:g.sichtungen,
    reg:option.register,aktualisiert:option.zeit,durch:copy(option.akteur)};
   if(own(d,'erkenntnis'))record.erkenntnis=d.erkenntnis;
   if(own(d,'kurzlage')){
    // Attribute-free HTML subset already checked by the portable parser.
    // Plain text is escaped, never interpreted as imported markup.
    if(d.kurzlageFormat==='html-belege'){
     const v=P.kurzlageUmschreiben(d.kurzlage,'import',new Map(Object.entries(g.zuordnung.beobachtungen)));need(v.ok,v.grund);record.kurzlage=v.html;
    }else record.kurzlage=d.kurzlageFormat==='html-basis'?d.kurzlage:d.kurzlage.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\r\n|\r|\n/g,'<br>');
    need(record.kurzlage.length<=24000,'Kurzlage nach Textkodierung zu groß');
   }
   const e={id,typ:d.typ,land:d.land,mission:'STD',name:d.name,bild:null,aliase:d.aliase??[],reg:'ohne',
    verteiler:'Eigener Eintrag',rolle:d.beschreibung??'',eckdaten:d.eckdaten??[],
    bedrohung:d.bedrohung??{stufe:2,begruendung:'Keine Bewertung übermittelt (technischer Standardwert).'},nachtraege:[],eigen:true,
    ...pick(d,['landHinweis'])};
   const before=V.querbezuege(st,pr,S);
   st.dossiers.eigene.push(e);st.dossiers.entitaeten[id]=record;st.dossiers.eigeneKanten.push(...g.kanten);
   pr.eigene.push(copy(e));pr.daten[id]=copy(record);pr.eigeneKanten.push(...g.kanten);
   pr.pins.push(...g.pins);if(g.koord)pr.koord[id]=g.koord;pr.zonen.push(...g.zonen);
   for(const k of ['faelle','quellen','fassungen','beobachtungen','aussagen'])pr.recherche[k].push(...g.recherche[k]);
   Object.assign(pr.seq,g.reserve.profil);Object.assign(st.seq,g.reserve.zustand);Object.assign(pr.recherche.seq,g.reserve.recherche);
   const eigen=Math.max(st.seq.eigen??0,pr.seq.eigen??0);
   need(Number.isSafeInteger(eigen)&&eigen>=0&&eigen<Number.MAX_SAFE_INTEGER,'Dossierzähler ungültig');
   st.seq.eigen=pr.seq.eigen=eigen+1;
   const galKey=C.GALERIE_PREFIX+id;need(!own(pr.seq,galKey),'Galeriereserve des neuen Dossiers bereits vorhanden');
   let nr=0;
   for(const b of p.bilder??[]){
    const ref=bilder.get(b.datei);
    if(b.art==='hauptbild')pr.bilder[id]=copy(ref);
    else{if(!own(pr.galerie,id))pr.galerie[id]=[];
     pr.galerie[id].push({id:'G-'+String(++nr).padStart(3,'0'),bild:copy(ref),...pick(b,['t','text'])});}
   }
   if(nr)pr.seq[galKey]=nr;
   ledger.eintraege.push({identitaet:geprueft.identitaet,dossier:id,zeit:option.zeit,bewertungUebermittelt:own(d,'bedrohung'),...pick(d,['herkunft'])});
   pr.dossierImporte=ledger;
   const nach={zustand:JSON.stringify(st),profil:JSON.stringify(pr)};
   need(V.gueltig(st,S)&&V.v3BezuegeGueltig(pr)&&V.dateireferenzen([pr])&&C.referenzen(nach.profil).ok&&C.galerieReserven(pr)&&
    exact(V.querbezuege(st,pr,S),before),'Importkandidat verletzt bestehenden Vertrag');
   historie(pr,S);
   need(V.dossierImportUebergang(JSON.parse(roh.profil),pr,S),'Importhistorie widersprüchlich');
   // Explicitly a proposed candidate. Live mirror/start validation,
   // receipt lifecycle, readback and joint transaction are mandatory.
   return {ok:true,status:'kandidat-entwurf',dossier:id,nach,bilddatensaetze:[...datensaetze.values()].map(copy),vorschau:struktur.vorschau};
  }catch(e){return fail(e.message||'Importkandidat ungültig');}
 }
 return Object.freeze({planen,graphPlanen,kandidatPlanen});
});
