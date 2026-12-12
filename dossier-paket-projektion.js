/* UX1d-2: detached, selected dossier projection and read inventory.
   NOT a complete export: no payload read, no authorization, no ZIP. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./dossier-paket-struktur'),require('./dossier-paket-belege'),require('./dossier-paket-referenzen'));
 else root.DOSSIER_PAKET_PROJEKTION=factory(root.DOSSIER_PAKET_STRUKTUR,root.DOSSIER_PAKET_BELEGE,root.DOSSIER_PAKET_REFERENZEN);
})(typeof globalThis==='object'?globalThis:this,function(P,E,R){
 'use strict';
 const own=(x,k)=>Object.hasOwn(x,k),obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const copy=x=>JSON.parse(JSON.stringify(x));
 const need=(x,msg)=>{if(!x)throw Error(msg);};
 const fail=grund=>({ok:false,grund});
 const list=(x)=>{need(Array.isArray(x),'Exportbestand unvollständig');return x;};
 const pick=(x,fields)=>Object.fromEntries(fields.filter(k=>own(x,k)).map(k=>[k,x[k]]));
 const only=(x,keys)=>obj(x)&&Object.keys(x).every(k=>keys.includes(k));
 function position(ll){need(Array.isArray(ll)&&ll.length===2,'Kartenposition ungültig');return {breite:ll[0],laenge:ll[1]};}
 function planen(roh,id,S,{gemeinsam=[]}={}){
  try{
   need(typeof roh?.zustand==='string'&&typeof roh?.profil==='string'&&typeof id==='string'&&/^[POL]-\d{4}$/.test(id),'Exportauftrag ungültig');
   const st=JSON.parse(roh.zustand),pr=JSON.parse(roh.profil),D=st.dossiers;
   need(st.version===5&&[1,2,3].includes(pr.v)&&obj(D?.entitaeten)&&obj(pr.koord)&&obj(pr.bilder)&&obj(pr.galerie)&&obj(pr.aenderungen)&&obj(pr.recherche),'Exportbestand unvollständig');
   need(!list(pr.gesperrt).includes(id),'Dossierexport nicht freigegeben');
   const standards=list(S.entitaeten).concat(list(S.standard.dossiers)),ownRows=list(D.eigene),matches=standards.concat(ownRows).filter(x=>x.id===id);
   need(matches.length===1&&obj(D.entitaeten[id]),'Dossier nicht eindeutig');
   const original=matches[0],d=D.entitaeten[id],standard=standards.includes(original);
   // The scenario may be the live, overridden scenario. Use _orig when
   // available and only the persisted override from this detached pair.
   const basis=standard&&original._orig?{...original,...original._orig}:original;
   const override=standard?pr.aenderungen[id]:undefined;
   need(override===undefined||only(override,['name','aliase','land','rolle','eckdaten','bedrohung']),'Dossieränderung nicht vollständig darstellbar');
   need(standard||!own(pr.aenderungen,id),'Dossieränderung mehrdeutig');
   const e={...basis,...override};
   need(only(e,['id','typ','land','mission','name','bild','aliase','rolle','eckdaten','bedrohung','reg','verteiler','aktMin','nachtraege','eigen','_orig','landHinweis']),'Dossier enthält nicht unterstützte Stammdaten');
   need(only(d,['status','statusAm','notizen','sichtungen','reg','kurzlage','erkenntnis','durch','aktualisiert','selbstBearbeitet']),'Dossier enthält nicht unterstützte Zustandsdaten');
   const pins=list(pr.pins).filter(x=>x.dossier===id);
   const edges=list(S.verbindungen).concat(list(S.standard.verbindungen)).filter(x=>!list(pr.ausgeblendeteKanten??[]).includes(x.id)).concat(list(D.eigeneKanten));
   // Do not leak foreign names, notes, identifiers or attachment keys in
   // the error. No partial package if any required scope is not supported.


   const dossier={typ:e.typ,name:e.name,land:e.land,...pick(e,['aliase','eckdaten','bedrohung','landHinweis'])};
   if(own(e,'rolle'))dossier.beschreibung=e.rolle;
   if(own(d,'status'))dossier.status=d.status;
   if(d.statusAm!=null)dossier.statusAm=d.statusAm;
   if(own(d,'erkenntnis'))dossier.erkenntnis=d.erkenntnis;
   if(own(d,'kurzlage')){dossier.kurzlage=d.kurzlage;dossier.kurzlageFormat='html-basis';}
   const reg=[e.reg,d.reg].find(x=>typeof x==='string'&&x.trim()&&!/^(ohne|–|-)$/i.test(x.trim()));
   // Source metadata is not a trusted local audit stamp or local ID.
   dossier.herkunft={quellkennung:id,...(reg?{register:reg}:{}),...pick(d,['aktualisiert','durch'])};
   dossier.notizen=list(d.notizen).map(n=>{
    need(only(n,['id','t','text']),'Notiz enthält nicht unterstützte Metadaten');return pick(n,['text','t']);
   });
   const ll=own(pr.koord,id)?pr.koord[id]:pr.karteBlanko?null:S.karte?.koord?.[id];
   if(ll!=null)dossier.position=position(ll);
   const ss=list(d.sichtungen??[]),pm=new Map(),sm=new Map();
   pins.forEach((p,i)=>{need(typeof p.id==='string'&&!pm.has(p.id),'Pin-Kennung mehrdeutig');pm.set(p.id,'p'+(i+1));});
   ss.forEach((s,i)=>{need(typeof s.id==='string'&&!sm.has(s.id),'Sichtungskennung mehrdeutig');sm.set(s.id,'s'+(i+1));});
   const kartenobjekte=pins.map(p=>{
    need(only(p,['id','dossier','name','ll','zwecke','umgebung','notiz','t','stand','sichtung']),'Pin enthält nicht unterstützte Metadaten');
    const x={id:pm.get(p.id),art:'pin',name:p.name,position:position(p.ll),...pick(p,['zwecke','umgebung','notiz','t','stand'])};
    if(p.sichtung!=null){need(sm.has(p.sichtung),'Pin/Sichtung nicht auflösbar');x.sichtung=sm.get(p.sichtung);}
    return x;
   });
   const sichtungen=ss.map(s=>{
    need(only(s,['id','uid','t','ort','text','guete','quelle','pin','zone']),'Sichtung enthält nicht unterstützte Metadaten');
    const x={id:sm.get(s.id),...pick(s,['t','ort','text','guete','quelle'])};
    if(s.pin!=null){need(pm.has(s.pin),'Sichtung/Pin nicht auflösbar');x.pin=pm.get(s.pin);}
    return x;
   });
   // The read plan holds selected payload sources only. A later adapter
   // must check the lease, read and hash the actual bytes and revalidate.
   const beleg=E.projektion(pr,id,pm,{zonenFolgen:true,gemeinsam,bekannteDossiers:new Set(standards.concat(ownRows).map(e=>e.id))});need(beleg.ok,beleg.grund);
   const sz=new Set(ss.filter(s=>own(s,'zone')).map(s=>s.zone));
   for(const zid of sz){
    need(typeof zid==='string'&&/^ZO-\d{3,15}$/.test(zid)&&list(pr.zonen??[]).filter(z=>z.id===zid).length===1,'Historische Sichtungszone nicht eindeutig darstellbar');
    need(!Object.entries(D.entitaeten).some(([d,r])=>d!==id&&(r.sichtungen??[]).some(s=>s.zone===zid)),'Gemeinsame Sichtungszone nicht freigegeben');
   }
   const refs=R.projektion(pr,id,edges,standards.concat(ownRows),beleg.beobMap,sz);need(refs.ok,refs.grund);
   for(let i=0;i<ss.length;i++)if(own(ss[i],'zone')){
    need(refs.zonenMap.has(ss[i].zone),'Sichtungszone nicht auflösbar');sichtungen[i].zone=refs.zonenMap.get(ss[i].zone);
   }
   if(own(d,'kurzlage')){
    const direct=new Map([...beleg.beobMap].filter(([b])=>list(pr.recherche.beobachtungen??[]).some(x=>x.id===b&&(x.dossiers??[]).includes(id))));
    const v=P.kurzlageUmschreiben(d.kurzlage,'export',direct);need(v.ok,v.grund);
    dossier.kurzlage=v.html;dossier.kurzlageFormat=v.anzahl?'html-belege':'html-basis';
   }
   const bilder=[],leseplan=[];
   function bild(art,quelle,meta={}){
    const datei=art==='hauptbild'?'bilder/profil.jpg':'bilder/aufnahme-'+String(bilder.filter(b=>b.art==='galerie').length+1).padStart(2,'0')+'.jpg';
    bilder.push({art,datei,...meta});leseplan.push({pfad:datei,...quelle});
   }
   function verwaltet(x){
    if(pr.v===3){need(only(x,['v','typ','id','laenge','hash'])&&Object.keys(x).length===5&&x.v===1&&x.typ==='jpeg-data-url'&&typeof x.hash==='string'&&/^[a-f0-9]{64}$/.test(x.hash)&&x.id==='B1-'+x.hash&&Number.isInteger(x.laenge)&&x.laenge>=23&&x.laenge<450000,'Bildreferenz ungültig');return {art:'bild-idb',ref:x};}
    need(typeof x==='string'&&x.startsWith('data:image/jpeg;base64,')&&x.length<450000,'Bildrohtext ungültig');return {art:'bild-roh',roh:x};
   }
   if(own(pr.bilder,id))bild('hauptbild',verwaltet(pr.bilder[id]));
   else{
    const path=e.bild||(S.bilder?.automatisch?(S.bilder.ordner||'bilder/')+id.toLowerCase()+'.'+(S.bilder.endung||'jpg'):null);
    if(path){need(typeof path==='string'&&/^bilder\/[A-Za-z0-9_-]+\.jpg$/.test(path),'Standardbildpfad nicht unterstützt');bild('hauptbild',{art:'lokales-standardbild',pfadQuelle:path});}
   }
   for(const g of list(pr.galerie[id]??[])){
    need(only(g,['id','t','bild','text']),'Galerie enthält nicht unterstützte Metadaten');bild('galerie',verwaltet(g.bild),pick(g,['t','text']));
   }
   const paket={format:P.FORMAT,v:1,dossier,kartenobjekte,sichtungen,bilder,belege:beleg.belege,zonen:refs.zonen,beziehungen:refs.beziehungen};
   leseplan.push(...beleg.leseplan);
   // Verify the exact portable structure with placeholder image sizes:
   // actual byte/inventory/decoder verification is a distinct later step.
   const raw=JSON.stringify(paket),laender=Object.keys(S.laender),groesse=Array.from(raw).reduce((n,c)=>n+(c.codePointAt(0)<128?1:c.codePointAt(0)<2048?2:c.codePointAt(0)<65536?3:4),0);
   const v=P.pruefen(raw,leseplan.length?{modus:'zip',laender,eintraege:[{pfad:'dossier.json',groesse},...leseplan.map(x=>({pfad:x.pfad,groesse:x.art==='beleg-idb'?x.bindung.groesse:1}))]}:{modus:'json',laender});
   need(v.ok,v.grund);
   return {ok:true,status:'projektion-teilplan',paket:copy(paket),leseplan:copy(leseplan),vorschau:v.vorschau,...(beleg.teilumfang?{teilumfang:copy(beleg.teilumfang)}:{})};
  }catch(e){return fail(e.message||'Dossierprojektion ungültig');}
 }
 return Object.freeze({planen});
});
