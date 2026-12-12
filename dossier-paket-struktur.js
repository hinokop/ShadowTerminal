/* UX1b: detached JSON and decoded-entry inventory contract.
   No archive parsing, byte verification, storage or import authorization. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./dossier-paket-karte'),require('./dossier-paket-belege'),require('./dossier-paket-referenzen'));
 else root.DOSSIER_PAKET_STRUKTUR=factory(root.DOSSIER_PAKET_KARTE,root.DOSSIER_PAKET_BELEGE,root.DOSSIER_PAKET_REFERENZEN);
})(typeof globalThis==='object'?globalThis:this,function(K,E,R){
 'use strict';
 const FORMAT='shadow-terminal-dossierpaket',MAX_JSON=1024*1024,MAX_TOTAL=64*1024*1024,MAX_IMAGE=337482,MAX_SOURCE_IMAGE=8*1024*1024,MAX_NOTES=1000;
 const own=(o,k)=>Object.hasOwn(o,k),obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&[Object.prototype,null].includes(Object.getPrototypeOf(o));
 const keys=(o,req,opt=[])=>obj(o)&&req.every(k=>own(o,k))&&Object.keys(o).every(k=>req.includes(k)||opt.includes(k));
 const need=(x,msg)=>{if(!x)throw Error(msg);};
 const text=(x,max,required=false)=>typeof x==='string'&&x.length<=max&&!x.includes('\0')&&(!required||x.trim().length>0);
 const list=(x,n)=>Array.isArray(x)&&x.length<=n&&Object.keys(x).length===x.length&&Array.from(x).every(v=>v!==undefined);
 const fail=grund=>({ok:false,grund});
 const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const copy=x=>JSON.parse(JSON.stringify(x));
 // Bound UTF-8 bytes without requiring a platform encoder; reject lone
 // surrogates, which would otherwise collapse to replacement characters.
 function utf8Length(s){
  let n=0;
  for(let i=0;i<s.length;i++){
   const c=s.charCodeAt(i);
   if(c<128)n++;
   else if(c<2048)n+=2;
   else if(c>=0xd800&&c<=0xdbff){
    const d=s.charCodeAt(++i);need(d>=0xdc00&&d<=0xdfff,'Ungültiges Unicode');n+=4;
   }else{need(c<0xdc00||c>0xdfff,'Ungültiges Unicode');n+=3;}
  }
  return n;
 }
 // JSON.parse alone silently overwrites duplicate fields. Walk its valid
 // lexical grammar before admitting any values, rejecting decoded duplicate
 // keys (including escape aliases), dangerous names, deep nesting and
 // non-finite numbers. No custom evaluation or tolerant repair.
 function lesen(raw){
  need(typeof raw==='string'&&raw.length<=MAX_JSON&&utf8Length(raw)<=MAX_JSON,'JSON zu groß oder ungültig');
  const data=JSON.parse(raw);
  const lex=/"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"|true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}\[\],:]|[ \t\r\n]+/gy;
  let nodes=0;
  function next(){
   let m;do{m=lex.exec(raw);if(!m)return null;}while(/^[ \t\r\n]/.test(m[0]));
   return m[0];
  }
  let tok=next();
  const take=()=>{const t=tok;tok=next();return t;};
  function value(depth){
   need(depth<=32&&++nodes<=100000,'JSON zu tief oder zu viele Werte');
   const t=take();
   if(t==='{'){
    const seen=new Set();
    if(tok!=='}')while(true){
     need(tok?.startsWith('"'),'JSON-Schlüssel ungültig');
     const k=JSON.parse(take());utf8Length(k);
     need(!seen.has(k)&&!['__proto__','constructor','prototype'].includes(k),'JSON-Schlüssel mehrfach oder unzulässig');
     seen.add(k);need(take()===':','JSON ungültig');value(depth+1);
     if(tok!==',')break;take();
    }
    need(take()==='}','JSON ungültig');
   }else if(t==='['){
    if(tok!==']')while(true){value(depth+1);if(tok!==',')break;take();}
    need(take()===']','JSON ungültig');
   }else if(t?.startsWith('"'))utf8Length(JSON.parse(t));
   else need(['true','false','null'].includes(t)||t!==null&&Number.isFinite(Number(t)),'JSON-Wert ungültig');
  }
  value(0);need(tok===null,'JSON ungültig');return data;
 }
 function utc(x){
  if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(x))return false;
  const n=Date.parse(x);return Number.isFinite(n)&&new Date(n).toISOString()===(x.length===20?x.slice(0,-1)+'.000Z':x);
 }
 // Deliberately portable path subset, no filesystem access; an archive
 // adapter must separately validate raw ZIP headers/entry types and sizes.
 function bildPfad(p){
  if(typeof p!=='string'||!/^bilder\/[A-Za-z0-9][A-Za-z0-9 _.-]{0,119}\.(?:jpg|jpeg|png|webp)$/i.test(p)||!p.startsWith('bilder/'))return false;
  const n=p.slice(7),base=n.split('.')[0];
  return !n.includes('..')&&!/[ .]\./.test(n)&&!/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(base);
 }
 function dateiLimit(p){
  if(p==='dossier.json'||p==='manifest.json')return MAX_JSON;
  if(bildPfad(p)&&!/[\r\n]/.test(p))return MAX_SOURCE_IMAGE;
  return E.dateiPfad(p)?E.MAX_DATEI:-1;
 }
 function inventar(entries){
  need(list(entries,63),'Dateiinventar ungültig');
  const m=new Map(),fold=new Set();let total=0;
  for(const e of entries){
   need(keys(e,['pfad','groesse'])&&dateiLimit(e.pfad)>0&&
    Number.isSafeInteger(e.groesse)&&e.groesse>0&&e.groesse<=dateiLimit(e.pfad),'Dateipfad oder Größe ungültig');
   const key=e.pfad.toLowerCase();need(!fold.has(key),'Mehrfacher oder kollidierender Dateipfad');fold.add(key);
   total+=e.groesse;need(total<=MAX_TOTAL,'Entpacktes Paket zu groß');m.set(e.pfad,e.groesse);
  }
  return {m,total};
 }
 // References are separate from prose: only an exact canonical token
 // is remapped, never a B-like string in ordinary text.
 function kurzlageUmschreiben(html,modus,zuordnung=new Map()){
  try{
   need(text(html,24000)&&['basis','export','import','paket'].includes(modus)&&zuordnung instanceof Map,'Kurzlageauftrag ungültig');
   const lokal=/<span data-unterlage="(B-\d{1,12})" contenteditable="false" class="kl-verweis">\[\1\]<\/span>/gy;
   const portable=/<span data-beleg="([A-Za-z][A-Za-z0-9_-]{0,63})">\[\1\]<\/span>/gy;
   const tag=/<\/?(?:b|strong|i|em|u|div|p|ul|li)>|<br>|[^<]+/gy,stack=[];
   let i=0,out='',anzahl=0;
   while(i<html.length){
    const re=modus==='export'?lokal:modus==='basis'?null:portable;
    let m=null;if(re){re.lastIndex=i;m=re.exec(html);}
    if(m){
     const key=m[1],v=zuordnung.get(key);need(typeof v==='string','Kurzlagebeleg nicht auflösbar');
     if(modus==='import'){
      need(/^B-\d{1,12}$/.test(v),'Lokale Kurzlagekennung nicht darstellbar');
      out+='<span data-unterlage="'+v+'" contenteditable="false" class="kl-verweis">['+v+']</span>';
     }else{
      need(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(v)&&!['constructor','prototype'].includes(v),'Kurzlagebelegkennung ungültig');
      out+='<span data-beleg="'+v+'">['+v+']</span>';
     }
     i=re.lastIndex;anzahl++;continue;
    }
    tag.lastIndex=i;m=tag.exec(html);need(m,'Kurzlage enthält nicht unterstützte Formatierung');i=tag.lastIndex;
    const t=m[0];out+=t;if(t==='<br>'||!t.startsWith('<'))continue;
    if(t.startsWith('</'))need(stack.pop()===t.slice(2,-1),'Kurzlageformatierung mehrdeutig');
    else{need(stack.length<32,'Kurzlage zu tief');stack.push(t.slice(1,-1));}
   }
   need(!stack.length&&out.length<=24000,'Kurzlageformatierung unvollständig oder zu groß');
   return {ok:true,html:out,anzahl};
  }catch(e){return fail(e.message||'Kurzlageformat ungültig');}
 }
 function belegKennungen(belege){
  const m=new Map();
  for(const f of belege)for(const q of f.quellen)for(const v of q.fassungen)for(const b of v.beobachtungen)
   if(b.dossierbezug!==false)m.set(b.id,b.id);
  return m;
 }
 // Only these optional links use absence and null with identical
 // meaning. No date, required field, content or unknown key is repaired.
 function optionaleLinks(p){
  const hinweise=[];
  for(const [gruppe,felder] of [['kartenobjekte',['sichtung']],['sichtungen',['pin','zone']]]){
   if(!Array.isArray(p?.[gruppe]))continue;
   p[gruppe].forEach((x,i)=>{
    if(!obj(x))return;
    for(const k of felder)if(own(x,k)&&x[k]===null){
     delete x[k];hinweise.push(gruppe+'['+i+'].'+k+': leerer optionaler Verweis entfernt.');
    }
   });
  }
  return hinweise;
 }
 // Supplemental, bounded diagnosis for a safely parsed v1 tree. It
 // never admits a package or supplies data to the writer. Independent
 // field checks deliberately avoid guessing missing cross-references.
 function diagnose(p,auftrag,grund){
  const fehler=[],MAX=80,ids=new Map();
  const add=(pfad,hinweis)=>{if(fehler.length<MAX)fehler.push({pfad,hinweis});};
  const arr=x=>Array.isArray(x)?x:[];
  const val=(x)=>typeof x==='string'?JSON.stringify(x.slice(0,80))+(x.length>80?' …':''):x===null?'null':typeof x==='number'||typeof x==='boolean'?String(x):x===undefined?'fehlt':'kein Textwert';
  const limit=(x,n,pfad,pflicht=false)=>{
   if(!text(x,n,pflicht))add(pfad,typeof x==='string'&&x.length>n?x.length+' Zeichen; maximal '+n+'.':'Text '+(pflicht?'erforderlich, nicht leer; ':'')+'maximal '+n+' Zeichen.');
  };
  const datum=(x,pfad)=>{if(!utc(x))add(pfad,val(x)+' ist kein gültiger UTC-Zeitpunkt (YYYY-MM-DDTHH:mm:ssZ). Kein Datum erfinden.');};
  const enumCheck=(x,werte,pfad)=>{if(!werte.includes(x))add(pfad,val(x)+' ist unzulässig. Erlaubt: '+werte.join(', ')+'.');};
  const ident=(x,pfad,shared=false)=>{
   if(typeof x!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(x)||['constructor','prototype'].includes(x)){add(pfad,'Paketkennung: 1–64 ASCII-Zeichen, beginnt mit Buchstaben.');return;}
   if(ids.has(x)){if(!shared||ids.get(x).art!=='ziel')add(pfad,'Kennung '+x+' bereits verwendet bei '+ids.get(x).pfad+'.');}
   else ids.set(x,{pfad,art:shared?'ziel':'normal'});
  };
  const record=(x,path,fn)=>{if(!obj(x)){add(path,'Objekt erwartet.');return;}fn(x,path);};
  const checkDate=(x,fields,path)=>fields.forEach(k=>{if(own(x,k))datum(x[k],path+'.'+k);});
  const xy=(x,path)=>{if(!obj(x)||!Number.isFinite(x.breite)||!Number.isFinite(x.laenge)||Math.abs(x.breite)>85||Math.abs(x.laenge)>180)add(path,'Numerische Breite −85 bis 85 und Länge −180 bis 180 erwartet.');};
  const inv=Array.isArray(auftrag.eintraege)?new Map(auftrag.eintraege.filter(obj).map(x=>[x.pfad,x.groesse])):null;
  const refs=new Set();
  const file=(x,path,limitFn)=>{if(typeof x!=='string'||!limitFn(x)){add(path,'Ungültiger relativer Dateipfad.');return;}
   refs.add(x);if(auftrag.modus==='json')add(path,'Lokale Datei erfordert ein ZIP-Paket.');else if(inv&&!inv.has(x))add(path,'Datei fehlt im ZIP: '+x+'.');};
  if(!obj(p)||p.format!==FORMAT||p.v!==1)return [{pfad:'Paket',hinweis:grund}];
  record(p.dossier,'dossier',(d,path)=>{
   enumCheck(d.typ,['Person','Organisation','Ort'],path+'.typ');limit(d.name,200,path+'.name',true);
   if(!auftrag.laender.includes(d.land))add(path+'.land','Ländercode im Szenario nicht vorhanden.');
   if(own(d,'position'))xy(d.position,path+'.position');
   for(const k of ['beschreibung','erkenntnis','kurzlage'])if(own(d,k))limit(d[k],k==='kurzlage'?24000:32000,path+'.'+k);
   arr(d.notizen).forEach((n,i)=>record(n,path+'.notizen['+i+']',(n,q)=>{limit(n.text,32000,q+'.text',true);checkDate(n,['t'],q);}));
   checkDate(d,['statusAm'],path);
  });
  const pins=new Map(),sichtungen=new Map(),zonen=new Set(arr(p.zonen).filter(obj).map(z=>z.id));
  arr(p.kartenobjekte).forEach((x,i)=>record(x,'kartenobjekte['+i+']',(x,q)=>{
   ident(x.id,q+'.id');pins.set(x.id,x);enumCheck(x.art,['pin'],q+'.art');limit(x.name,60,q+'.name',true);xy(x.position,q+'.position');
   checkDate(x,['t','stand'],q);if(own(x,'notiz'))limit(x.notiz,1500,q+'.notiz');
  }));
  arr(p.sichtungen).forEach((x,i)=>record(x,'sichtungen['+i+']',(x,q)=>{
   ident(x.id,q+'.id');sichtungen.set(x.id,x);datum(x.t,q+'.t');limit(x.ort,160,q+'.ort');limit(x.text,400,q+'.text');
   if(own(x,'zone')&&!zonen.has(x.zone))add(q+'.zone','Zonenreferenz nicht auflösbar.');
   if(own(x,'quelle'))limit(x.quelle,160,q+'.quelle',true);
  }));
  arr(p.kartenobjekte).forEach((x,i)=>{if(obj(x)&&own(x,'sichtung')&&sichtungen.get(x.sichtung)?.pin!==x.id)add('kartenobjekte['+i+'].sichtung','Gegenverweis der Sichtung fehlt oder stimmt nicht überein.');});
  arr(p.sichtungen).forEach((x,i)=>{if(obj(x)&&own(x,'pin')&&pins.get(x.pin)?.sichtung!==x.id)add('sichtungen['+i+'].pin','Gegenverweis des Pins fehlt oder stimmt nicht überein.');});
  const obs=new Set();
  arr(p.belege).forEach((f,i)=>record(f,'belege['+i+']',(f,q)=>{
   ident(f.id,q+'.id');limit(f.titel,120,q+'.titel',true);limit(f.frage,300,q+'.frage');datum(f.erfasst,q+'.erfasst');
   enumCheck(f.zustand,['sammlung','laufend','on-hold','ruhend','abgeschlossen'],q+'.zustand');
   arr(f.pins).forEach((id,j)=>{if(!pins.has(id))add(q+'.pins['+j+']','Pinreferenz nicht auflösbar.');});
   arr(f.quellen).forEach((u,j)=>record(u,q+'.quellen['+j+']',(u,z)=>{
    ident(u.id,z+'.id');enumCheck(u.art,['Text','Datei'],z+'.art');limit(u.herkunft,300,z+'.herkunft');limit(u.notiz,300,z+'.notiz');datum(u.erfasst,z+'.erfasst');
    if(u.aktuelleFassung!==null&&!arr(u.fassungen).some(v=>v?.id===u.aktuelleFassung))add(z+'.aktuelleFassung','Fassungskennung nicht auflösbar.');
    arr(u.fassungen).forEach((v,k)=>record(v,z+'.fassungen['+k+']',(v,w)=>{
     ident(v.id,w+'.id');datum(v.erfasst,w+'.erfasst');
     if(obj(v.datei)){if(u.art==='Text')add(w+'.datei','Textquelle darf keine Datei enthalten.');file(v.datei.pfad,w+'.datei.pfad',E.dateiPfad);}
     else if(u.art==='Datei')add(w+'.datei','Dateibeschreibung erforderlich.');
     if(u.art==='Text'&&(!Number.isSafeInteger(v.textgroesse)||v.textgroesse<0||v.textgroesse>E.MAX_DATEI))add(w+'.textgroesse','Ganzzahl von 0 bis '+E.MAX_DATEI+' erforderlich.');
     arr(v.beobachtungen).forEach((b,l)=>record(b,w+'.beobachtungen['+l+']',(b,y)=>{ident(b.id,y+'.id');obs.add(b.id);datum(b.erfasst,y+'.erfasst');limit(b.zitat,2000,y+'.zitat');}));
    }));
   }));
   arr(f.aussagen).forEach((x,j)=>record(x,q+'.aussagen['+j+']',(x,z)=>{ident(x.id,z+'.id');datum(x.erfasst,z+'.erfasst');}));
  }));
  arr(p.zonen).forEach((z,i)=>record(z,'zonen['+i+']',(z,q)=>{
   ident(z.id,q+'.id');limit(z.name,60,q+'.name',true);checkDate(z,['t','stand'],q);
   arr(z.unterlagen).forEach((id,j)=>{if(!obs.has(id))add(q+'.unterlagen['+j+']','Belegreferenz nicht auflösbar.');});
  }));
  arr(p.beziehungen).forEach((b,i)=>record(b,'beziehungen['+i+']',(b,q)=>{ident(b.id,q+'.id');if(obj(b.ziel))ident(b.ziel.id,q+'.ziel.id',true);checkDate(b,['t'],q);}));
  arr(p.bilder).forEach((b,i)=>record(b,'bilder['+i+']',(b,q)=>{
   enumCheck(b.art,['hauptbild','galerie'],q+'.art');file(b.datei,q+'.datei',bildPfad);
   if(b.art==='hauptbild')for(const k of ['text','t'])if(own(b,k))add(q+'.'+k,'Nur bei Galeriebildern zulässig; Information ggf. in Dossiernotiz übernehmen.');
   if(b.art==='galerie'){if(own(b,'text'))limit(b.text,200,q+'.text');checkDate(b,['t'],q);}
  }));
  // Inventory extras are only conclusive when all file-bearing fields
  // are sufficiently well formed. The strict gate always checks them.
  if(inv&&fehler.length===0)for(const path of inv.keys())if(!['dossier.json','manifest.json'].includes(path)&&!refs.has(path))add('ZIP','Nicht referenzierte Datei: '+path+'.');
  if(fehler.length===MAX)fehler.push({pfad:'Weitere Prüfung',hinweis:'Anzeigelimit erreicht; nach Korrektur erneut prüfen.'});
  return fehler.length?fehler:[{pfad:'Paket',hinweis:grund}];
 }
 function pruefen(raw,auftrag){
  let p=null,hinweise=[];
  try{
   need(keys(auftrag,['modus','laender'],['eintraege'])&&['json','zip'].includes(auftrag.modus)&&
    list(auftrag.laender,300)&&auftrag.laender.every(x=>typeof x==='string'&&/^[A-Z]{2}$/.test(x)),'Prüfauftrag ungültig');
   p=lesen(raw);
   if(obj(p)&&p.format===FORMAT&&p.v===1)hinweise=optionaleLinks(p);
   need(keys(p,['format','v','dossier'],['bilder','kartenobjekte','sichtungen','beziehungen','belege','dateien','zonen'])&&p.format===FORMAT&&p.v===1,'Dossierformat oder Version ungültig');
   const d=p.dossier;
   need(keys(d,['typ','name','land'],['aliase','beschreibung','eckdaten','kurzlage','kurzlageFormat','erkenntnis','notizen','position','landHinweis','status','statusAm','bedrohung','herkunft'])&&
    ['Person','Organisation','Ort'].includes(d.typ)&&text(d.name,200,true)&&auftrag.laender.includes(d.land),'Dossierstammdaten ungültig');
   for(const k of ['aliase','eckdaten'])if(own(d,k))need(list(d[k],100)&&d[k].every(x=>text(x,1000,true)),k+' ungültig');
   for(const k of ['beschreibung','kurzlage','erkenntnis'])if(own(d,k))need(text(d[k],32000),k+' ungültig');
   if(own(d,'landHinweis'))need(text(d.landHinweis,1000),'Länderhinweis ungültig');
   if(own(d,'status'))need(d.status===null||['beobachtet','relevant','abgeschlossen','archiviert','beendet','eliminiert'].includes(d.status),'Status ungültig');
   if(own(d,'statusAm'))need(own(d,'status')&&d.status!==null&&utc(d.statusAm),'Statuszeit ungültig');
   if(own(d,'bedrohung'))need(keys(d.bedrohung,['stufe','begruendung'])&&Number.isInteger(d.bedrohung.stufe)&&d.bedrohung.stufe>=1&&d.bedrohung.stufe<=5&&text(d.bedrohung.begruendung,32000),'Bewertung ungültig');
   if(own(d,'herkunft')){
    const h=d.herkunft;
    need(keys(h,[],['quellkennung','register','aktualisiert','durch'])&&Object.keys(h).length>0,'Herkunft ungültig');
    if(own(h,'quellkennung'))need(text(h.quellkennung,64,true),'Quellkennung ungültig');
    if(own(h,'register'))need(text(h.register,200,true),'Quellregister ungültig');
    if(own(h,'aktualisiert'))need(utc(h.aktualisiert),'Quellzeit ungültig');
    if(own(h,'durch'))need(keys(h.durch,['cn','fp'])&&text(h.durch.cn,200,true)&&text(h.durch.fp,200,true),'Quellvermerk ungültig');
   }
   if(own(d,'kurzlage'))need(d.kurzlage.length<=24000,'Kurzlage zu groß');
   if(own(d,'kurzlageFormat'))need(['html-basis','html-belege'].includes(d.kurzlageFormat)&&own(d,'kurzlage'),'Kurzlageformat ungültig');
   const notes=own(d,'notizen')?d.notizen:[];
   need(list(notes,MAX_NOTES)&&notes.every(n=>keys(n,['text'],['t'])&&text(n.text,32000,true)&&(!own(n,'t')||utc(n.t))),'Notizen ungültig');
   // Explicit rejection until the ownership/attachment/zone contract is
   // implemented. Never accept these objects and then silently discard them.
   for(const k of ['dateien'])if(own(p,k))need(Array.isArray(p[k])&&p[k].length===0,k+' noch nicht unterstützt');
   const teil={};if(own(d,'position'))teil.position=d.position;
   for(const k of ['kartenobjekte','sichtungen'])if(own(p,k))teil[k]=p[k];
   const zz=own(p,'zonen')?p.zonen:[];need(Array.isArray(zz),'Zonenliste ungültig');
   const karte=K.pruefen(teil,zz.map(z=>z.id));need(karte.ok,karte.grund);
   const beleg=E.pruefen(own(p,'belege')?p.belege:[],(teil.kartenobjekte??[]).map(x=>x.id),(teil.sichtungen??[]).map(x=>x.id));need(beleg.ok,beleg.grund);
   const referenzen=R.pruefen(zz,own(p,'beziehungen')?p.beziehungen:[],own(p,'belege')?p.belege:[],(teil.kartenobjekte??[]).map(x=>x.id),(teil.sichtungen??[]).map(x=>x.id),(teil.sichtungen??[]).filter(s=>own(s,'zone')).map(s=>s.zone));need(referenzen.ok,referenzen.grund);
   let kurzlageBelege=0;
   if(own(d,'kurzlageFormat')){
    const v=kurzlageUmschreiben(d.kurzlage,d.kurzlageFormat==='html-basis'?'basis':'paket',belegKennungen(p.belege??[]));
    need(v.ok&&v.html===d.kurzlage&&(d.kurzlageFormat!=='html-belege'||v.anzahl>0),v.grund||'Kurzlagebeleg fehlt');kurzlageBelege=v.anzahl;
   }
   for(const b of p.beziehungen??[])need(auftrag.laender.includes(b.ziel.land),'Beziehungsland ungültig');
   const bilder=own(p,'bilder')?p.bilder:[];
   need(list(bilder,61),'Bildliste ungültig');
   let haupt=0,galerie=0;const refs=new Set();
   for(const b of bilder){
    need(keys(b,['art','datei'],['text','t'])&&['hauptbild','galerie'].includes(b.art)&&bildPfad(b.datei),'Bildreferenz ungültig');
    if(b.art==='hauptbild'){haupt++;need(!own(b,'text')&&!own(b,'t'),'Hauptbildmetadaten nicht unterstützt');}
    else{galerie++;if(own(b,'text'))need(text(b.text,200),'Galerietext ungültig');if(own(b,'t'))need(utc(b.t),'Galeriezeit ungültig');}
    refs.add(b.datei);
   }
   need(haupt<=1&&galerie<=60,'Zu viele Hauptbilder oder Aufnahmen');
   let total=utf8Length(raw),manifest=false;
   if(auftrag.modus==='json')need(!own(auftrag,'eintraege')&&refs.size===0&&beleg.referenzen.length===0,'Bilder und Belegdateien erfordern ZIP mit lokalen Dateien');
   else{
    const x=inventar(auftrag.eintraege),m=x.m;total=x.total;manifest=m.has('manifest.json');
    need(m.get('dossier.json')===utf8Length(raw),'dossier.json fehlt oder Größe abweichend');
    for(const f of refs)need(m.has(f),'Referenzierte Bilddatei fehlt: '+f);
    const belege=new Set(beleg.referenzen.map(x=>x.pfad));
    for(const x of beleg.referenzen)need(m.has(x.pfad)&&(!own(x,'groesse')||m.get(x.pfad)===x.groesse),'Belegdatei fehlt oder Größe abweichend: '+x.pfad);
    for(const f of m.keys())need(f==='dossier.json'||f==='manifest.json'||refs.has(f)||belege.has(f),'Nicht referenzierte Datei im Paket: '+f+'. Bitte aus dem ZIP entfernen oder korrekt in dossier.json referenzieren.');
   }
   return {ok:true,status:'struktur-geprueft',paket:copy(p),kartenteil:copy(teil),...(hinweise.length?{hinweise}:{}),
    inventar:{bytes:total,manifest,referenzen:[...refs].sort(),belegreferenzen:beleg.referenzen},
    vorschau:{typ:d.typ,name:d.name,land:d.land,notizen:notes.length,hauptbilder:haupt,galeriebilder:galerie,...karte.vorschau,...beleg.vorschau,...referenzen.vorschau,...(kurzlageBelege?{kurzlageBelege}:{})}};
  }catch(e){
   const grund=e.message||'Paketstruktur ungültig';
   let fehler;try{if(p&&auftrag&&Array.isArray(auftrag.laender))fehler=diagnose(p,auftrag,grund);}catch(e){/* strict rejection remains */}
   return {...fail(grund),...(fehler?{fehler}:{}),...(hinweise.length?{hinweise}:{} )};
  }
 }
 // Manifest semantics for native export, independently of archive bytes.
 // A later adapter must compute all digests from verified raw bytes,
 // including dossier.json, and compare. Never mark integrity confirmed here.
 function manifestPruefen(raw,eintraege){
  try{
   const p=lesen(raw),{m}=inventar(eintraege);
   need(m.get('manifest.json')===utf8Length(raw)&&keys(p,['format','v','dateien'])&&p.format==='shadow-terminal-dossiermanifest'&&p.v===1&&list(p.dateien,62),'Manifest ungültig');
   const seen=new Set(),dateien=[];
   for(const f of p.dateien){
    need(keys(f,['pfad','groesse','sha256'])&&f.pfad!=='manifest.json'&&m.has(f.pfad)&&m.get(f.pfad)===f.groesse&&sha(f.sha256)&&!seen.has(f.pfad),'Manifestdatei ungültig oder mehrfach');
    seen.add(f.pfad);dateien.push(copy(f));
   }
   need(m.has('dossier.json')&&seen.size===m.size-1,'Manifest nicht vollständig');
   return {ok:true,status:'manifest-struktur-geprueft',dateien};
  }catch(e){return fail(e.message||'Manifeststruktur ungültig');}
 }
 return Object.freeze({pruefen,kurzlageUmschreiben,manifestPruefen,dateiLimit,FORMAT,MAX_JSON,MAX_TOTAL,MAX_IMAGE,MAX_SOURCE_IMAGE});
});
