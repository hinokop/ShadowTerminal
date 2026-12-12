/* UX1d-4: portable zone geometry and explicit foreign relationship targets.
   No target lookup from imported IDs, no live mutation or authorization. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./karte-geometrie'));
 else root.DOSSIER_PAKET_REFERENZEN=factory(root.KARTE_GEOMETRIE);
})(typeof globalThis==='object'?globalThis:this,function(G){
 'use strict';
 const own=(x,k)=>Object.hasOwn(x,k),obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
 const keys=(x,req,opt=[])=>obj(x)&&req.every(k=>own(x,k))&&Object.keys(x).every(k=>req.includes(k)||opt.includes(k));
 const text=(x,n,required=false)=>typeof x==='string'&&x.length<=n&&!x.includes('\0')&&(!required||!!x.trim());
 const list=(x,n)=>Array.isArray(x)&&x.length<=n&&Object.keys(x).length===x.length;
 const need=(x,msg)=>{if(!x)throw Error(msg);};
 const fail=grund=>({ok:false,grund});
 const copy=x=>JSON.parse(JSON.stringify(x));
 const pick=(x,ks)=>Object.fromEntries(ks.filter(k=>own(x,k)).map(k=>[k,x[k]]));
 const id=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(x)&&!['constructor','prototype'].includes(x);
 const utc=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(Date.parse(x)).toISOString()===(x.length===20?x.slice(0,-1)+'.000Z':x);
 const TYPEN=['Leitung','Beschäftigung','Unterstellung','Finanzierung','Zugehörigkeit','Kontakt','Nutzung','Aufenthalt','Transport'];
 const ll=x=>{need(keys(x,['breite','laenge'])&&Number.isFinite(x.breite)&&Number.isFinite(x.laenge),'Zonenkoordinate ungültig');return [x.breite,x.laenge];};
 const pos=x=>({breite:x[0],laenge:x[1]});
 function form(f){
  need(obj(f),'Zonenform fehlt');
  let raw;
  if(f.typ==='kreis'){
   need(keys(f,['typ','position','radius'])&&f.radius>=1,'Kreisform ungültig');
   raw={ll:ll(f.position),r:f.radius};
  }else if(f.typ==='rechteck'){
   need(keys(f,['typ','ecken'])&&list(f.ecken,2)&&f.ecken.length===2,'Rechteckform ungültig');
   raw={geometrie:{v:1,typ:'rechteck',ecken:f.ecken.map(ll)}};
  }else{
   need(keys(f,['typ','punkte'])&&f.typ==='polygon'&&list(f.punkte,G.grenzen.MAXPTS),'Polygonform ungültig');
   raw={geometrie:{v:1,typ:'polygon',punkte:f.punkte.map(ll)}};
  }
  const n=G.normalisieren(raw);need(n.ok,n.grund);
  return n;
 }
 function portable(n){
  const g=n.geometrie;
  if(g.typ==='kreis')return {typ:'kreis',position:pos(g.ll),radius:g.r};
  const k=g.typ==='rechteck'?'ecken':'punkte';
  return {typ:g.typ,[k]:g[k].map(pos)};
 }
 function pruefen(zonen,beziehungen,belege=[],pins=[],sichtungen=[],sichtungszonen=[]){
  try{
   need(list(zonen,100)&&list(beziehungen,1000)&&list(belege,1000),'Referenzliste ungültig');
   need(list(sichtungszonen,1000)&&sichtungszonen.every(id),'Sichtungszonen ungültig');
   const sz=new Set(sichtungszonen),ids=new Set(pins.concat(sichtungen)),obs=new Set(),ziele=new Map();
   for(const f of belege){ids.add(f.id);for(const a of f.aussagen??[])ids.add(a.id);for(const q of f.quellen){ids.add(q.id);for(const v of q.fassungen){ids.add(v.id);for(const b of v.beobachtungen){ids.add(b.id);obs.add(b.id);}}}}
   const add=x=>{need(id(x)&&!ids.has(x),'Referenzkennung ungültig oder mehrfach');ids.add(x);};
   for(const z of zonen){
    need(keys(z,['id','name','form','dossierbezug','unterlagen'],['notiz','t','stand','standBemerkung'])&&text(z.name,60,true)&&typeof z.dossierbezug==='boolean'&&list(z.unterlagen,1000)&&new Set(z.unterlagen).size===z.unterlagen.length&&z.unterlagen.every(b=>obs.has(b))&&(z.dossierbezug||z.unterlagen.length>0||sz.has(z.id)),'Zone oder Unterlagenbezug ungültig');
    add(z.id);form(z.form);
    for(const k of ['t','stand'])if(own(z,k))need(utc(z[k]),'Zonenzeit ungültig');
    if(own(z,'notiz'))need(text(z.notiz,1500),'Zonennotiz ungültig');
    if(own(z,'standBemerkung'))need(text(z.standBemerkung,300),'Zonenstand ungültig');
   }
   need([...sz].every(id=>zonen.some(z=>z.id===id)),'Sichtungszone fehlt');
   for(const b of beziehungen){
    need(keys(b,['id','ziel','typ','richtung','bezug','bewertung','quelle'],['t'])&&TYPEN.includes(b.typ)&&['gerichtet','beidseitig'].includes(b.richtung)&&['von','nach'].includes(b.bezug)&&/^[A-F][1-6]$/.test(b.bewertung)&&text(b.quelle,32000),'Beziehung ungültig');
    add(b.id);
    const z=b.ziel;need(keys(z,['id','typ','name','land'],['quellkennung'])&&id(z.id)&&['Person','Organisation','Ort'].includes(z.typ)&&text(z.name,200,true)&&/^[A-Z]{2}$/.test(z.land),'Beziehungsziel ungültig');
    if(own(z,'quellkennung'))need(typeof z.quellkennung==='string'&&/^[POL]-\d{4}$/.test(z.quellkennung),'Quellkennung ungültig');
    if(own(b,'t'))need(utc(b.t),'Beziehungszeit ungültig');
    const alt=ziele.get(z.id);
    if(alt)need(['typ','name','land','quellkennung'].every(k=>alt[k]===z[k]),'Beziehungsziel widersprüchlich');
    else{add(z.id);ziele.set(z.id,z);}
   }
   return {ok:true,vorschau:{zonen:zonen.length,beziehungen:beziehungen.length,beziehungsziele:ziele.size}};
  }catch(e){return fail(e.message||'Referenzen ungültig');}
 }
 function projektion(pr,id,edges,entitaeten,beobMap,sichtungszonen=new Set()){
  try{
   need(Array.isArray(pr.gesperrt)&&Array.isArray(pr.zonen??[])&&Array.isArray(edges)&&Array.isArray(entitaeten)&&beobMap instanceof Map&&sichtungszonen instanceof Set,'Referenzbestand ungültig');
   const zonen=[],beziehungen=[],ziele=new Map(),zonenMap=new Map();
   for(const z of pr.zonen??[]){
    if(z.dossier!==id&&!(z.unterlagen??[]).some(b=>beobMap.has(b))&&!sichtungszonen.has(z.id))continue;
    need(keys(z,['id','name','ll'],['r','geometrie','dossier','unterlagen','notiz','t','stand','standBemerkung'])&&(!z.dossier||z.dossier===id)&&Array.isArray(z.unterlagen??[])&&(z.unterlagen??[]).every(b=>beobMap.has(b)),'Zone enthält fremde oder nicht unterstützte Bezüge');
    need(typeof z.id==='string'&&!zonenMap.has(z.id),'Zonenkennung mehrdeutig');
    if(own(z,'geometrie'))need(keys(z.geometrie,['typ','v',z.geometrie.typ==='rechteck'?'ecken':'punkte']),'Geometrie enthält unbekannte Felder');
    const n=G.normalisieren(z);need(n.ok,n.grund);
    const zid='z'+(zonen.length+1);zonenMap.set(z.id,zid);
    zonen.push({id:zid,name:z.name,form:portable(n),dossierbezug:z.dossier===id,unterlagen:(z.unterlagen??[]).map(b=>beobMap.get(b)),...pick(z,['notiz','t','stand','standBemerkung'])});
   }
   need([...sichtungszonen].every(id=>zonenMap.has(id)),'Sichtungszone nicht vollständig darstellbar');
   const seen=new Set();
   for(const v of edges){
    if(v.von!==id&&v.nach!==id)continue;
    need(keys(v,['id','von','nach','typ','richtung','bewertung','quelle'],['mission','t'])&&v.von!==v.nach&&!seen.has(v.id),'Beziehung nicht vollständig darstellbar');
    seen.add(v.id);
    const fremd=v.von===id?v.nach:v.von,hits=entitaeten.filter(e=>e.id===fremd);
    need(hits.length===1&&!pr.gesperrt.includes(fremd),'Beziehungsziel nicht freigegeben oder nicht eindeutig');
    let ziel=ziele.get(fremd);
    if(!ziel){
     const e=hits[0],a=pr.aenderungen?.[fremd];
     ziel={id:'ziel'+(ziele.size+1),typ:e.typ,name:a?.name??e._orig?.name??e.name,land:a?.land??e._orig?.land??e.land,quellkennung:fremd};
     ziele.set(fremd,ziel);
    }
    beziehungen.push({id:'rel'+(beziehungen.length+1),ziel:{...ziel},bezug:v.von===id?'von':'nach',...pick(v,['typ','richtung','bewertung','quelle','t'])});
   }
   return {ok:true,zonen:copy(zonen),beziehungen:copy(beziehungen),zonenMap};
  }catch(e){return fail(e.message||'Referenzprojektion ungültig');}
 }
 // Import-side mapping uses only explicitly supplied destination IDs.
 // No fuzzy/name/source-ID matching and no auto-creation of foreign dossiers.
 function abbilden(zonen,beziehungen,auftrag){
  try{
   need(obj(auftrag)&&/^[POL]-\d{4}$/.test(auftrag.dossier)&&auftrag.zonen instanceof Map&&auftrag.beobachtungen instanceof Map&&auftrag.ziele instanceof Map&&auftrag.kanten instanceof Map&&Array.isArray(auftrag.entitaeten)&&Array.isArray(auftrag.gesperrt),'Referenzabbildung ungültig');
   // Validate all portable values again, including observation references.
   // The caller supplies the complete validated evidence graph and pin/sighting IDs.
   const checked=pruefen(zonen,beziehungen,auftrag.belege??[],auftrag.pins??[],auftrag.sichtungen??[],auftrag.sichtungszonen??[]);need(checked.ok,checked.grund);
   const used=new Set(),zz=[],kk=[];
   const mapId=(m,k,re)=>{const v=m.get(k);need(typeof v==='string'&&re.test(v)&&!used.has(v),'Zielkennung nicht reserviert oder mehrfach');used.add(v);return v;};
   for(const z of zonen){
    const n=form(z.form),out={id:mapId(auftrag.zonen,z.id,/^ZO-\d{3,15}$/),name:z.name,ll:n.ll,...pick(z,['notiz','t','stand','standBemerkung'])};
    if(n.geometrie.typ==='kreis')out.r=n.geometrie.r;else out.geometrie=n.geometrie;
    if(z.dossierbezug)out.dossier=auftrag.dossier;
    out.unterlagen=z.unterlagen.map(b=>{const x=auftrag.beobachtungen.get(b);need(typeof x==='string'&&/^B-\d+$/.test(x),'Unterlagenabbildung fehlt');return x;});
    zz.push(out);
   }
   const mapped=new Map(),inverse=new Map();
   for(const b of beziehungen){
    const ziel=auftrag.ziele.get(b.ziel.id),hits=auftrag.entitaeten.filter(e=>e.id===ziel);
    need(typeof ziel==='string'&&/^[POL]-\d{4}$/.test(ziel)&&ziel!==auftrag.dossier&&hits.length===1&&hits[0].typ===b.ziel.typ&&!auftrag.gesperrt.includes(ziel),'Beziehungsziel muss ausdrücklich zugeordnet und zugänglich sein');
    need(!mapped.has(b.ziel.id)||mapped.get(b.ziel.id)===ziel,'Beziehungsziel widersprüchlich');
    need(!inverse.has(ziel)||inverse.get(ziel)===b.ziel.id,'Unterschiedliche Beziehungsziele dürfen nicht verschmolzen werden');
    mapped.set(b.ziel.id,ziel);inverse.set(ziel,b.ziel.id);
    kk.push({id:mapId(auftrag.kanten,b.id,/^V-E[1-9]\d*$/),mission:'STD',von:b.bezug==='von'?auftrag.dossier:ziel,nach:b.bezug==='von'?ziel:auftrag.dossier,...pick(b,['typ','richtung','bewertung','quelle','t'])});
   }
   return {ok:true,status:'referenz-teilplan',zonen:copy(zz),kanten:copy(kk)};
  }catch(e){return fail(e.message||'Referenzabbildung ungültig');}
 }
 return Object.freeze({pruefen,projektion,abbilden});
});
