/* UX1a: detached map slice of a single dossier package.
   No UI, storage, network, authorization, ID allocation or live mutation.
   Local IDs must come from the confirmed v3 reservation contracts. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DOSSIER_PAKET_KARTE=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const MAX_PINS=1000,MAX_SICHTUNGEN=1000,MAX_ID=999999999999999;
 const ZWECKE=Object.freeze(['Treffpunkt','Beobachtungspunkt','Übergabe','Unterstand','Fluchtweg','Parkmöglichkeit','Sammelpunkt','Sonstiges']);
 const UMGEBUNG=Object.freeze(['zufahrt','sicht','flucht','publikum','kameras','nachbarn']);
 const GUETE=Object.freeze(['unbewertet','gesichert','plausibel','unbestaetigt','widerspruechlich','veraltet']);
 const own=(x,k)=>Object.hasOwn(x,k);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
 const keys=(x,required,optional=[])=>obj(x)&&required.every(k=>own(x,k))&&Object.keys(x).every(k=>required.includes(k)||optional.includes(k));
 const text=(x,max,nonempty=false)=>typeof x==='string'&&x.length<=max&&!/[\u0000]/.test(x)&&(!nonempty||x.trim().length>0);
 const id=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(x)&&!['constructor','prototype'].includes(x);
 const need=(x,msg)=>{if(!x)throw new Error(msg);};
 const list=(x,n)=>Array.isArray(x)&&x.length<=n&&Object.keys(x).length===x.length&&Array.from(x).every(v=>v!==undefined);
 const copy=x=>JSON.parse(JSON.stringify(x));
 const fail=grund=>({ok:false,grund});
 function utc(x){
  if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(x))return false;
  const n=Date.parse(x);
  return Number.isFinite(n)&&new Date(n).toISOString()===(x.length===20?x.slice(0,-1)+'.000Z':x);
 }
 function position(x){
  // Point limits of DOSSIER_ORT / PIN_ANGELEGT, not the zone geometry
  // normalizer. Preserve the supplied numeric precision and orientation.
  need(keys(x,['breite','laenge'])&&Number.isFinite(x.breite)&&Number.isFinite(x.laenge)&&
   Math.abs(x.breite)<=85&&Math.abs(x.laenge)<=180,'Kartenposition ungültig');
  return [x.breite,x.laenge];
 }
 function lesen(teil,zonen=[]){
  need(list(zonen,100)&&zonen.every(id)&&new Set(zonen).size===zonen.length,'Zonenkennungen ungültig');
  const zSet=new Set(zonen);
  need(keys(teil,[],['position','kartenobjekte','sichtungen']),'Kartenteil enthält unbekannte Felder');
  const ps=own(teil,'kartenobjekte')?teil.kartenobjekte:[],ss=own(teil,'sichtungen')?teil.sichtungen:[];
  need(list(ps,MAX_PINS)&&list(ss,MAX_SICHTUNGEN),'Kartenobjekt- oder Sichtungsliste ungültig');
  const ll=own(teil,'position')?position(teil.position):null,ids=new Set(),pins=new Map(),sichtungen=new Map();
  function aufnehmen(x,map){
   need(id(x.id)&&!ids.has(x.id),'Paketlokale Kennung ungültig oder mehrfach');
   ids.add(x.id);map.set(x.id,x);
  }
  for(const p of ps){
   need(keys(p,['id','art','name','position'],['notiz','zwecke','umgebung','t','stand','sichtung']),'Pin enthält nicht unterstützte Felder');
   need(p.art==='pin'&&text(p.name,60,true),'Pinart oder Name ungültig');
   position(p.position);
   if(own(p,'notiz'))need(text(p.notiz,1500),'Pinnotiz ungültig');
   if(own(p,'zwecke'))need(list(p.zwecke,ZWECKE.length)&&p.zwecke.every(x=>ZWECKE.includes(x))&&new Set(p.zwecke).size===p.zwecke.length,'Pinzwecke ungültig');
   if(own(p,'umgebung'))need(keys(p.umgebung,[],UMGEBUNG)&&Object.values(p.umgebung).every(x=>text(x,300)),'Pinumgebung ungültig');
   if(own(p,'t'))need(utc(p.t),'Pinzeit ungültig');
   if(own(p,'stand'))need(utc(p.stand),'Pinstand ungültig');
   if(own(p,'sichtung'))need(id(p.sichtung),'Pin-Sichtungsreferenz ungültig');
   aufnehmen(p,pins);
  }
  for(const s of ss){
   need(keys(s,['id','t','ort','text'],['guete','quelle','pin','zone']),'Sichtung enthält nicht unterstützte Felder');
   need(utc(s.t)&&text(s.ort,160)&&text(s.text,400)&&(s.ort.trim()||s.text.trim()),'Sichtungszeit oder Inhalt ungültig');
   if(own(s,'guete'))need(GUETE.includes(s.guete),'Sichtungsgüte ungültig');
   if(own(s,'quelle'))need(text(s.quelle,160,true),'Sichtungsquelle ungültig');
   if(own(s,'pin'))need(id(s.pin),'Sichtungs-Pinreferenz ungültig');
   if(own(s,'zone'))need(id(s.zone)&&zSet.has(s.zone),'Sichtungs-Zonenreferenz nicht auflösbar');
   aufnehmen(s,sichtungen);
  }
  // Both directions are mandatory. Never infer a sighting from a pin,
  // guess a reverse link, resolve by proximity, or refer to local IDs.
  for(const p of pins.values())if(own(p,'sichtung'))
   need(sichtungen.get(p.sichtung)?.pin===p.id,'Pin/Sichtung nicht gegenseitig verbunden');
  for(const s of sichtungen.values())if(own(s,'pin'))
   need(pins.get(s.pin)?.sichtung===s.id,'Sichtung/Pin nicht gegenseitig verbunden');
  return {ll,pins:copy(ps),sichtungen:copy(ss)};
 }
 function vorschau(x){
  return {dossierposition:x.ll?x.ll.slice():null,dossiermarker:x.ll?1:0,
   pins:x.pins.map(p=>({paketId:p.id,name:p.name,ll:position(p.position),sichtung:p.sichtung??null})),
   sichtungen:x.sichtungen.map(s=>({paketId:s.id,ort:s.ort,t:s.t,pin:s.pin??null,guete:s.guete??'unbewertet',...(own(s,'zone')?{zone:s.zone}:{})})),
   gekoppelt:x.pins.filter(p=>own(p,'sichtung')).length};
 }
 function pruefen(teil,zonen=[]){
  try{return {ok:true,vorschau:vorschau(lesen(teil,zonen))};}
  catch(e){return fail(e.message||'Kartenteil ungültig');}
 }
 const lokalId=(x,prefix)=>{
  if(typeof x!=='string'||!x.startsWith(prefix)||!/^\d{3,15}$/.test(x.slice(prefix.length)))return false;
  const n=Number(x.slice(prefix.length));
  return Number.isSafeInteger(n)&&n>0&&n<=MAX_ID&&x===prefix+String(n).padStart(3,'0');
 };
 const dossierId=x=>typeof x==='string'&&/^[POL]-\d{4}$/.test(x)&&Number(x.slice(2))>0&&Number(x.slice(2))<9000;
 function zuordnung(m,records,valid){
  const wanted=records.map(x=>x.id);
  need(keys(m,wanted)&&wanted.every(k=>valid(m[k]))&&new Set(wanted.map(k=>m[k])).size===wanted.length,'Lokale Zuordnung unvollständig, ungültig oder mehrfach');
 }
 function abbilden(teil,auftrag){
  try{
   need(keys(auftrag,['dossier','pins','sichtungen','uids','zeit'],['zonen'])&&dossierId(auftrag.dossier)&&utc(auftrag.zeit),'Lokaler Kartenauftrag ungültig');
   const z=auftrag.zonen??{};need(obj(z),'Zonenabbildung ungültig');
   const x=lesen(teil,Object.keys(z));
   zuordnung(z,[...new Set(x.sichtungen.filter(s=>own(s,'zone')).map(s=>s.zone))].map(id=>({id})),v=>lokalId(v,'ZO-'));
   zuordnung(auftrag.pins,x.pins,v=>lokalId(v,'PIN-'));
   zuordnung(auftrag.sichtungen,x.sichtungen,v=>lokalId(v,'SI-'));
   zuordnung(auftrag.uids,x.sichtungen,v=>typeof v==='string'&&/^[a-f0-9]{12}$/.test(v));
   const pins=x.pins.map(p=>{
    const out={id:auftrag.pins[p.id],dossier:auftrag.dossier,name:p.name,ll:position(p.position),
     zwecke:p.zwecke??[],umgebung:p.umgebung??{},notiz:p.notiz??'',t:p.t??auftrag.zeit};
    if(own(p,'stand'))out.stand=p.stand;
    if(own(p,'sichtung'))out.sichtung=auftrag.sichtungen[p.sichtung];
    return out;
   });
   const sichtungen=x.sichtungen.map(s=>{
    const out={id:auftrag.sichtungen[s.id],uid:auftrag.uids[s.id],t:s.t,ort:s.ort,text:s.text,guete:s.guete??'unbewertet'};
    // Missing source stays missing in the slice; the eventual adapter
    // must not invent a source or a historical observation time.
    if(own(s,'quelle'))out.quelle=s.quelle;
    if(own(s,'pin'))out.pin=auftrag.pins[s.pin];
    if(own(s,'zone'))out.zone=z[s.zone];
    return out;
   });
   return {ok:true,status:'teilplan',dossier:auftrag.dossier,koord:x.ll,pins,sichtungen,vorschau:vorschau(x)};
  }catch(e){return fail(e.message||'Kartenzuordnung ungültig');}
 }
 return Object.freeze({pruefen,abbilden,MAX_PINS,MAX_SICHTUNGEN});
});
