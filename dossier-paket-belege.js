/* UX1d-3: closed, dossier-local evidence graph. Detached metadata only.
   Shared cases, statements and zone links require a separate scope contract. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.DOSSIER_PAKET_BELEGE=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const MAX_DATEI=20*1024*1024,MAX_KNOTEN=1000;
 const own=(x,k)=>Object.hasOwn(x,k),obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
 const keys=(x,req,opt=[])=>obj(x)&&req.every(k=>own(x,k))&&Object.keys(x).every(k=>req.includes(k)||opt.includes(k));
 const text=(x,n,required=false)=>typeof x==='string'&&x.length<=n&&!x.includes('\0')&&(!required||!!x.trim());
 const list=(x,n=MAX_KNOTEN)=>Array.isArray(x)&&x.length<=n&&Object.keys(x).length===x.length;
 const need=(x,msg)=>{if(!x)throw Error(msg);};
 const fail=grund=>({ok:false,grund});
 const copy=x=>JSON.parse(JSON.stringify(x));
 const pick=(x,ks)=>Object.fromEntries(ks.filter(k=>own(x,k)).map(k=>[k,x[k]]));
 const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const id=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(x)&&!['constructor','prototype'].includes(x);
 const utc=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(Date.parse(x)).toISOString()===(x.length===20?x.slice(0,-1)+'.000Z':x);
 function dateiPfad(p){
  if(typeof p!=='string'||p.length>130||!/^belege\/[A-Za-z0-9][A-Za-z0-9 _.-]{0,119}\.[A-Za-z0-9]{1,12}$/.test(p)||/[\r\n]/.test(p))return false;
  const n=p.slice(7);return !n.includes('..')&&!/[ .]\./.test(n)&&!/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(n.split('.')[0]);
 }
 // Conservative portable subset of the existing briefing sanitizer.
 // No links, attributes, embedded B IDs or DOM-dependent repair.
 // Reject ambiguous HTML and unknown entities; preserve exact markup.
 function briefingPlain(html){
  need(text(html,24000),'Briefingformat ungültig');
  const re=/<\/?(?:b|strong|i|em|u|div|p|ul|li)>|<br>|[^<]+/gy,stack=[];
  const block=new Set(['div','p','ul','li']);
  const line=s=>s&&!s.endsWith('\n')?s+'\n':s;
  let i=0,out='';
  while(i<html.length){
   re.lastIndex=i;const m=re.exec(html);need(m,'Briefingformat nicht unterstützt');i=re.lastIndex;
   const tok=m[0];
   if(tok==='<br>'){out+='\n';continue;}
   if(tok[0]==='<'){
    const close=tok[1]==='/',tag=tok.slice(close?2:1,-1);
    if(close){need(stack.pop()===tag,'Briefingformat mehrdeutig');if(block.has(tag))out=line(out);}
    else{
     // Exclude HTML implied-end-tag repair in the portable subset.
     need(stack.length<32&&!(stack.includes('p')&&block.has(tag))&&!(tag==='li'&&stack.at(-1)!=='ul')&&
      !(stack.at(-1)==='ul'&&tag!=='li'),'Briefingstruktur nicht unterstützt');
     if(block.has(tag))out=line(out);stack.push(tag);
    }
   }else{
    need(stack.at(-1)!=='ul'||!tok.trim(),'Listentext nicht unterstützt');
    const parts=tok.split(/(&[^;]*;)/);
    for(const part of parts){
     if(!part.startsWith('&')){need(!part.includes('&'),'Briefingzeichen mehrdeutig');out+=part;continue;}
     const codes={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'",'&nbsp;':' '};
     need(own(codes,part),'Briefingentität nicht unterstützt');out+=codes[part];
    }
   }
  }
  need(!stack.length,'Briefingformat unvollständig');
  return out.replace(/\u00a0/g,' ').trim();
 }
 function briefingPruefen(f){
  if(own(f,'frageFormat'))need(!!f.frage&&briefingPlain(f.frageFormat)===f.frage,'Formatierte Leitfrage weicht vom Klartext ab');
  if(own(f,'eintraege')){
   need(list(f.eintraege,200),'Briefingeinträge ungültig');
   for(const x of f.eintraege){
    need(keys(x,['art','text','erfasst'],['geaendert'])&&['lage','schritt','frage'].includes(x.art)&&utc(x.erfasst)&&
     (!own(x,'geaendert')||utc(x.geaendert)),'Briefingeintrag ungültig');
    const klar=briefingPlain(x.text);need(klar.length>0&&klar.length<=500,'Briefingeintrag zu lang oder leer');
   }
  }
 }
 function pruefen(belege,pins=[],andere=[]){
  try{
   need(list(belege)&&list(pins)&&list(andere),'Belegliste ungültig');
   const ids=new Set(pins.concat(andere)),pinSet=new Set(pins),refs=new Map();
   let knoten=0,quellen=0,fassungen=0,beobachtungen=0,aussagen=0,teilfaelle=0;
   function add(x){need(id(x)&&!ids.has(x)&&++knoten<=MAX_KNOTEN,'Belegkennung mehrfach oder ungültig');ids.add(x);}
   for(const f of belege){
    need(keys(f,['id','titel','frage','zustand','erfasst','dossierbezug','pins','quellen'],['bewertung','begruendung','frageFormat','eintraege','aussagen','ausschnitt'])&&text(f.titel,120,true)&&text(f.frage,300)&&
     ['sammlung','laufend','on-hold','ruhend','abgeschlossen'].includes(f.zustand)&&utc(f.erfasst)&&typeof f.dossierbezug==='boolean'&&list(f.pins)&&new Set(f.pins).size===f.pins.length&&f.pins.every(p=>pinSet.has(p))&&list(f.quellen),'Fall ungültig');
    add(f.id);
    if(own(f,'ausschnitt')){need(f.ausschnitt===true,'Fallumfang ungültig');teilfaelle++;}
    if(own(f,'bewertung'))need(['unbewertet','duenn','vorlaeufig','belastbar'].includes(f.bewertung),'Fallbewertung ungültig');
    if(own(f,'begruendung'))need(text(f.begruendung,500),'Fallbegründung ungültig');
    briefingPruefen(f);
    let hatBeobachtung=false,hatAussage=false;const fallObs=new Set();
    for(const q of f.quellen){
     need(keys(q,['id','art','herkunft','erfasst','notiz','aktuelleFassung','fassungen'])&&['Text','Datei'].includes(q.art)&&text(q.herkunft,300)&&utc(q.erfasst)&&text(q.notiz,300)&&list(q.fassungen)&&q.fassungen.length>0,'Quelle ungültig');
     add(q.id);quellen++;
     need(q.aktuelleFassung===null||q.fassungen.some(v=>v.id===q.aktuelleFassung),'Aktuelle Fassung nicht auflösbar');
     for(const v of q.fassungen){
      need(keys(v,['id','erfasst','beobachtungen'],q.art==='Datei'?['datei']:['textgroesse'])&&utc(v.erfasst)&&list(v.beobachtungen),'Fassung ungültig');
      add(v.id);fassungen++;
      if(q.art==='Datei'){
       const d=v.datei;
       need(keys(d,['pfad','dateiname','typ'],['groesse','hash'])&&dateiPfad(d.pfad)&&text(d.dateiname,1024,true)&&text(d.typ,1024,true)&&
        (!own(d,'groesse')||Number.isSafeInteger(d.groesse)&&d.groesse>0&&d.groesse<=MAX_DATEI)&&(!own(d,'hash')||d.hash===null||sha(d.hash)),'Belegdatei ungültig');
       const alt=refs.get(d.pfad);
       // Multiple versions may reference exactly the same bytes. Each
       // supplied size/hash assertion is validated independently later.
       if(alt){need(!own(alt,'groesse')||!own(d,'groesse')||alt.groesse===d.groesse,'Belegdateigrößen widersprüchlich');
        need(!alt.hash||!d.hash||alt.hash===d.hash,'Belegprüfsummen widersprüchlich');}
       refs.set(d.pfad,{...alt,...d,...((alt?.hash||d.hash)?{hash:alt?.hash||d.hash}:{})});
      }else need(Number.isSafeInteger(v.textgroesse)&&v.textgroesse>=0&&v.textgroesse<=MAX_DATEI,'Textfassung ungültig');
      for(const b of v.beobachtungen){
       need(keys(b,['id','erfasst','fundstelle','zitat'],['pruefung','dossierbezug'])&&utc(b.erfasst)&&text(b.zitat,2000)&&
        (b.fundstelle===null||keys(b.fundstelle,['typ','wert'])&&text(b.fundstelle.typ,40,true)&&text(b.fundstelle.wert,120)),'Beobachtung ungültig');
       need(!own(b,'dossierbezug')||typeof b.dossierbezug==='boolean','Beobachtungsbezug ungültig');
       add(b.id);fallObs.add(b.id);beobachtungen++;if(b.dossierbezug!==false)hatBeobachtung=true;
       if(own(b,'pruefung'))need(keys(b.pruefung,['nuetzlich','am','notiz'])&&typeof b.pruefung.nuetzlich==='boolean'&&
        (b.pruefung.am===null||utc(b.pruefung.am))&&text(b.pruefung.notiz,500),'Belegprüfung ungültig');
      }
     }
    }
    if(own(f,'aussagen')){
     need(list(f.aussagen),'Aussagenliste ungültig');
     for(const a of f.aussagen){
      // Historic status/assessment strings are opaque metadata, never
      // re-evaluate or "repair" them under modern evidence rules.
      need(keys(a,['id','text','status','einschaetzung','begruendung','dossierbezug','stuetzend','widersprechend','erfasst'],['geaendert'])&&
       text(a.text,32000)&&text(a.status,80,true)&&text(a.einschaetzung,80,true)&&text(a.begruendung,32000)&&
       typeof a.dossierbezug==='boolean'&&utc(a.erfasst)&&(!own(a,'geaendert')||a.geaendert===null||utc(a.geaendert)),'Alte Aussage ungültig');
      add(a.id);aussagen++;hatAussage=hatAussage||a.dossierbezug;
      for(const k of ['stuetzend','widersprechend']){
       need(list(a[k]),'Aussagenbezüge ungültig');const seen=new Set();
       for(const l of a[k]){
        need(keys(l,['beob','pruefstand','geprueftAm'])&&fallObs.has(l.beob)&&!seen.has(l.beob)&&
         text(l.pruefstand,80,true)&&(l.geprueftAm===null||utc(l.geprueftAm)),'Aussagenbezug nicht geschlossen oder ungültig');
        seen.add(l.beob);
       }
      }
     }
    }
    need(f.dossierbezug||f.pins.length>0||hatBeobachtung||hatAussage,'Fall hat keinen Dossierbezug');
   }
   return {ok:true,referenzen:[...refs.values()].map(copy),vorschau:{faelle:belege.length,quellen,fassungen,beobachtungen,belegdateien:refs.size,...(aussagen?{aussagen}:{}),...(teilfaelle?{teilfaelle}:{})}};
  }catch(e){return fail(e.message||'Beleggraph ungültig');}
 }
 // Selected whole-case closure, not a transitive export of other dossiers.
 // Never resolve a supplied file path to a RIDB key; only the internal
 // read descriptors produced here carry confirmed source keys.
 // Discovery shares the same access/scope traversal; cannot authorize export.
 const AUSWAHL=Symbol('shared-case-discovery');
 function auswahl(pr,id,pm,bekannteDossiers){
  return projektion(pr,id,pm,{bekannteDossiers},AUSWAHL);
 }
 function projektion(pr,id,pm,{zonenFolgen=false,gemeinsam=[],bekannteDossiers=new Set()}={},modus){
  try{
   const R=pr.recherche;
   need(list(gemeinsam)&&bekannteDossiers instanceof Set,'Gemeinsamer Fallauftrag ungültig');
   const freigaben=new Map(),teilumfang=[],auswahl=[];
   for(const x of gemeinsam){
    need(keys(x,['fall','falltext','beobachtungen','fassungen','aussagen'])&&typeof x.fall==='string'&&x.falltext===true&&
     !freigaben.has(x.fall)&&['beobachtungen','fassungen','aussagen'].every(k=>list(x[k])&&x[k].every(v=>typeof v==='string')&&new Set(x[k]).size===x[k].length),
     'Gemeinsamer Fallauftrag ungültig');freigaben.set(x.fall,x);
   }
   for(const k of ['faelle','quellen','fassungen','beobachtungen','aussagen'])need(list(R[k]??[],100000),'Recherchebestand ungültig');
   const all=k=>R[k]??[],maps={};
   for(const k of ['faelle','quellen','fassungen','beobachtungen','aussagen']){
    const m=new Map();for(const x of all(k)){need(obj(x)&&typeof x.id==='string'&&!m.has(x.id),'Recherchekennung mehrdeutig');m.set(x.id,x);}maps[k]=m;
   }
   const selected=new Set();
   for(const f of all('faelle'))if((f.dossiers||[]).includes(id)||(f.pins||[]).some(p=>pm.has(p)))selected.add(f.id);
   for(const b of all('beobachtungen'))if((b.dossiers||[]).includes(id)){
    const v=maps.fassungen.get(b.fassung),q=maps.quellen.get(v?.quelle),f=maps.faelle.get(q?.fall);
    need(f,'Belegkette nicht auflösbar');selected.add(f.id);
   }
   for(const a of all('aussagen'))if((a.dossiers??[]).includes(id)){need(maps.faelle.has(a.fall),'Aussagenfall nicht auflösbar');selected.add(a.fall);}
   const belege=[],leseplan=[],files=new Map(),beobMap=new Map();let qn=0,vn=0,bn=0,an=0;
   need(selected.size<=MAX_KNOTEN,'Zu viele ausgewählte Fälle');
   for(const fid of selected){
    const f=maps.faelle.get(fid);
    need(keys(f,['id','titel','frage','zustand','erfasst'],['dossiers','pins','bewertung','begruendung','frageFormat','eintraege','ausschnitt'])&&list(f.dossiers??[])&&list(f.pins??[])&&
     (!own(f,'ausschnitt')||f.ausschnitt===true),'Gemeinsamer oder erweiterter Fall benötigt eigenen Austauschvertrag');
    const fq=all('quellen').filter(q=>q.fall===fid),qids=new Set(fq.map(q=>q.id)),
     fv=all('fassungen').filter(v=>qids.has(v.quelle)),vids=new Set(fv.map(v=>v.id)),
     fb=all('beobachtungen').filter(b=>vids.has(b.fassung)),fa=all('aussagen').filter(a=>a.fall===fid);
    const dos=[f,...fb,...fa].flatMap(x=>{
     need(list(x.dossiers??[])&&new Set(x.dossiers??[]).size===(x.dossiers??[]).length,'Fallbezug ungültig');
     return x.dossiers??[];
    });
    const fremdPins=(f.pins??[]).filter(x=>!pm.has(x)),geteilt=dos.some(x=>x!==id)||fremdPins.length>0;
    let useB=null,useV=null,useA=null;
    if(geteilt){
     // A shared fall with any locked/unresolved binding is refused even
     // if the row would have been omitted. Do not expose its text/counts.
     need(Array.isArray(pr.gesperrt)&&Array.isArray(pr.pins)&&bekannteDossiers.has(id)&&!pr.gesperrt.includes(id)&&
      dos.every(d=>bekannteDossiers.has(d)&&!pr.gesperrt.includes(d)),'Gemeinsamer Fall nicht freigegeben');
     for(const pin of fremdPins){
      const hits=pr.pins.filter(p=>p.id===pin);
      need(hits.length===1&&bekannteDossiers.has(hits[0].dossier)&&!pr.gesperrt.includes(hits[0].dossier),'Gemeinsamer Fall nicht freigegeben');
     }
     if(modus===AUSWAHL){
      const bs=fb.filter(b=>(b.dossiers??[]).includes(id)),as=fa.filter(a=>(a.dossiers??[]).includes(id));
      need(bs.length+as.length<=MAX_KNOTEN&&text(f.titel,200,true)&&bs.every(b=>text(b.id,128,true)&&text(b.zitat,32000)&&maps.fassungen.has(b.fassung))&&
       as.every(a=>text(a.id,128,true)&&text(a.text,32000)),'Gemeinsame Fallauswahl ungültig');
      auswahl.push({fall:fid,titel:f.titel,beobachtungen:bs.map(b=>({id:b.id,fassung:b.fassung,zitat:b.zitat})),
       aussagen:as.map(a=>({id:a.id,text:a.text}))});
      continue;
     }
     const x=freigaben.get(fid);
     need(x,'Gemeinsamer Fall benötigt ausdrückliche Auswahl');
     useB=new Set(x.beobachtungen);useV=new Set(x.fassungen);useA=new Set(x.aussagen);
     const bs=fb.filter(b=>useB.has(b.id)),as=fa.filter(a=>useA.has(a.id)),vs=new Set(bs.map(b=>b.fassung));
     need(bs.length===useB.size&&bs.every(b=>(b.dossiers??[]).includes(id))&&as.length===useA.size&&
      as.every(a=>(a.dossiers??[]).includes(id))&&vs.size===useV.size&&[...vs].every(v=>useV.has(v)),
      'Gemeinsamer Fallauftrag enthält fremde oder nicht freigegebene Inhalte');
     // Source/attachment selection is exact: no unselected version even
     // when it is marked current. An entire original file may contain
     // unrelated material and must be reviewed before actual output.
     teilumfang.push({fall:fid,beobachtungen:bs.length,ausgelasseneBeobachtungen:fb.length-bs.length,
      fassungen:vs.size,ausgelasseneFassungen:fv.length-vs.size,aussagen:as.length,ausgelasseneAussagen:fa.length-as.length,
      ausgelasseneDossierbezuege:new Set(dos.filter(d=>d!==id)).size,ausgelassenePins:fremdPins.length});
     freigaben.delete(fid);
    }else need(!freigaben.has(fid),'Auswahl für nicht gemeinsamen Fall');
    if(modus===AUSWAHL)continue;
    const fall={id:'f'+(belege.length+1),...pick(f,['titel','frage','zustand','erfasst','bewertung','begruendung','frageFormat']),
     ...((geteilt||f.ausschnitt)?{ausschnitt:true}:{}),dossierbezug:(f.dossiers??[]).includes(id),pins:(f.pins??[]).filter(x=>pm.has(x)).map(x=>pm.get(x)),quellen:[]};
    if(own(f,'eintraege')){
     need(list(f.eintraege,200),'Briefingbestand ungültig');
     const seen=new Set();
     fall.eintraege=f.eintraege.map(x=>{
      need(keys(x,['uid','art','text','erfasst'],['geaendert'])&&text(x.uid,128,true)&&!seen.has(x.uid),'Briefingkennung mehrdeutig');
      seen.add(x.uid);return pick(x,['art','text','erfasst','geaendert']);
     });
    }
    for(const q of fq.filter(q=>!useV||fv.some(v=>v.quelle===q.id&&useV.has(v.id)))){
     need(keys(q,['id','fall','art','herkunft','erfasst','notiz','aktuelleFassung']),'Quellenmetadaten nicht vollständig darstellbar');
     const quelle={id:'q'+(++qn),...pick(q,['art','herkunft','erfasst','notiz']),aktuelleFassung:null,fassungen:[]};
     for(const v of fv.filter(v=>v.quelle===q.id&&(!useV||useV.has(v.id)))){
      need(keys(v,['id','quelle','erfasst','dateiname','groesse','typ','hash','anhang']),'Fassung enthält nicht unterstützte Metadaten');
      const fassung={id:'v'+(++vn),erfasst:v.erfasst,beobachtungen:[]};
      if(q.aktuelleFassung===v.id)quelle.aktuelleFassung=fassung.id;
      if(q.art==='Datei'){
       need(typeof v.anhang==='string'&&v.anhang.startsWith('ANH-'),'Belegdatei fehlt oder ist nicht bestätigt');
       let path=files.get(v.anhang);
       const meta=pick(v,['dateiname','groesse','typ','hash']);
       if(path)need(JSON.stringify(path.meta)===JSON.stringify(meta),'Gemeinsame Dateimetadaten widersprüchlich');
       else{
        const pfad='belege/beleg-'+String(files.size+1).padStart(3,'0')+'.bin';
        path={pfad,meta};files.set(v.anhang,path);
        leseplan.push({pfad,art:'beleg-idb',bindung:{anhang:v.anhang,...meta}});
       }
       fassung.datei={pfad:path.pfad,...meta};
      }else{
       need(q.art==='Text'&&v.anhang===false&&v.dateiname===null&&v.typ==='text/plain'&&v.hash===null,'Textfassung nicht vollständig darstellbar');
       fassung.textgroesse=v.groesse;
      }
      for(const b of fb.filter(b=>b.fassung===v.id&&(!useB||useB.has(b.id)))){
       need(keys(b,['id','fassung','fundstelle','zitat','ereignis','dossiers','erfasst'],['pruefung'])&&b.ereignis===null&&
        list(b.dossiers)&&(geteilt?b.dossiers.includes(id):b.dossiers.length<=1&&b.dossiers.every(x=>x===id)),'Gemeinsame oder erweiterte Beobachtung benötigt eigenen Austauschvertrag');
       need(!all('aussagen').some(a=>a.fall!==fid&&['stuetzend','widersprechend'].some(k=>(a[k]??[]).some(x=>x.beob===b.id)))&&
        (zonenFolgen||!(pr.zonen??[]).some(z=>(z.unterlagen??[]).includes(b.id))),'Beobachtung besitzt weitere Referenzen');
       const bid='b'+(++bn);beobMap.set(b.id,bid);
       fassung.beobachtungen.push({id:bid,...pick(b,['fundstelle','zitat','erfasst','pruefung']),...(b.dossiers.length?{}:{dossierbezug:false})});
      }
      quelle.fassungen.push(fassung);
     }
     need(q.aktuelleFassung===null||quelle.aktuelleFassung!==null||geteilt&&fv.some(v=>v.id===q.aktuelleFassung&&v.quelle===q.id&&!useV.has(v.id)),'Aktuelle Fassung nicht auflösbar');
     fall.quellen.push(quelle);
    }
    const altA=fa.filter(a=>!useA||useA.has(a.id));
    if(altA.length)fall.aussagen=altA.map(a=>{
     need(keys(a,['id','fall','text','status','einschaetzung','begruendung','dossiers','stuetzend','widersprechend','erfasst'],['geaendert'])&&
      list(a.dossiers)&&(geteilt?a.dossiers.includes(id):a.dossiers.length<=1&&a.dossiers.every(x=>x===id)),'Gemeinsame oder erweiterte Aussage nicht darstellbar');
     const out={id:'a'+(++an),...pick(a,['text','status','einschaetzung','begruendung','erfasst','geaendert']),dossierbezug:a.dossiers.includes(id)};
     for(const k of ['stuetzend','widersprechend']){
      need(list(a[k]),'Aussagenbezüge ungültig');out[k]=a[k].map(l=>{
       need(keys(l,['beob','pruefstand','geprueftAm'])&&beobMap.has(l.beob),'Aussagenbezug nicht auflösbar');
       return {beob:beobMap.get(l.beob),...pick(l,['pruefstand','geprueftAm'])};
      });
     }
     return out;
    });
    belege.push(fall);
   }
   if(modus===AUSWAHL){
    need(auswahl.reduce((n,f)=>n+1+f.beobachtungen.length+f.aussagen.length,0)<=MAX_KNOTEN,'Gemeinsame Fallauswahl zu groß');
    return {ok:true,status:'auswahl-entwurf',faelle:copy(auswahl)};
   }
   need(!freigaben.size,'Gemeinsamer Fallauftrag enthält zusätzliche Fälle');
   const result=pruefen(belege,[...pm.values()]);
   need(result.ok,result.grund);
   return {ok:true,belege:copy(belege),leseplan:copy(leseplan),beobMap,vorschau:result.vorschau,...(teilumfang.length?{teilumfang:copy(teilumfang)}:{})};
  }catch(e){return fail(e.message||'Belegprojektion ungültig');}
 }
 // Detached import projection. File descriptors come from the later trusted
 // byte/staging adapter; never derive storage keys from paths.
 // No byte read, hash, stage, publication or authorization here.
 function abbilden(belege,auftrag){
  try{
   need(obj(auftrag)&&/^[POL]-\d{4}$/.test(auftrag.dossier)&&
    obj(auftrag.zuordnung)&&auftrag.pins instanceof Map&&Array.isArray(auftrag.sichtungen)&&
    Array.isArray(auftrag.dateien)&&auftrag.altKennungen instanceof Set&&auftrag.altDateien instanceof Set,
    'Belegabbildung ungültig');
   const pids=[...auftrag.pins.keys()],geprueft=pruefen(belege,pids,auftrag.sichtungen);
   need(geprueft.ok,geprueft.grund);
   const z=auftrag.zuordnung,used=new Set(auftrag.altKennungen),usedFiles=new Set(auftrag.altDateien);
   const local=(art,id,prefix)=>{
    need(obj(z[art])&&own(z[art],id),'Belegkennung nicht reserviert');
    const x=z[art][id],n=typeof x==='string'&&x.startsWith(prefix)?Number(x.slice(prefix.length)):NaN;
    need(Number.isSafeInteger(n)&&n>0&&n<Number.MAX_SAFE_INTEGER-1002&&x===prefix+String(n).padStart(3,'0')&&!used.has(x),
     'Belegkennung kollidiert oder ist ungültig');used.add(x);return x;
   };
   const rows={faelle:[],quellen:[],fassungen:[],beobachtungen:[],aussagen:[]},dateien=new Map(),pinZiele=new Set(),dateinamen=new Map();
   for(const [p,x] of auftrag.pins){
    const n=typeof x==='string'&&/^PIN-\d{3,15}$/.test(x)?Number(x.slice(4)):NaN;
    need(id(p)&&Number.isSafeInteger(n)&&n>0&&x==='PIN-'+String(n).padStart(3,'0')&&!pinZiele.has(x),'Pinabbildung ungültig');pinZiele.add(x);
   }
   for(const d of auftrag.dateien){
    need(keys(d,['pfad','anhang','groesse','hash','typ'])&&dateiPfad(d.pfad)&&typeof d.anhang==='string'&&/^ANH-V3-[a-f0-9]{32}$/.test(d.anhang)&&
     Number.isSafeInteger(d.groesse)&&d.groesse>0&&d.groesse<=MAX_DATEI&&sha(d.hash)&&text(d.typ,1024,true)&&
     !dateien.has(d.pfad)&&!usedFiles.has(d.anhang),'Dateibindung ungültig oder kollidierend');
    dateien.set(d.pfad,d);usedFiles.add(d.anhang);
   }
   need(dateien.size===geprueft.referenzen.length&&geprueft.referenzen.every(d=>dateien.has(d.pfad)),'Dateibindungsinventar unvollständig');
   const brief=auftrag.eintragUids??{},briefUsed=new Set(auftrag.altKennungen);
   need(obj(brief),'Briefingkennungsplan ungültig');
   for(const f of belege){
    const fid=local('faelle',f.id,'F-');
    const fall={id:fid,...pick(f,['titel','frage','zustand','erfasst','bewertung','begruendung','frageFormat','ausschnitt']),
     dossiers:f.dossierbezug?[auftrag.dossier]:[],pins:f.pins.map(p=>auftrag.pins.get(p))};
    if(own(f,'eintraege')){
     const u=brief[f.id];
     need(own(brief,f.id)&&Array.isArray(u)&&u.length===f.eintraege.length,'Briefingkennungsplan unvollständig');
     fall.eintraege=f.eintraege.map((x,i)=>{
      const uid=u[i];need(typeof uid==='string'&&/^[a-f0-9]{12}$/.test(uid)&&!briefUsed.has(uid),'Briefingkennung kollidiert');
      briefUsed.add(uid);return {uid,...pick(x,['art','text','erfasst','geaendert'])};
     });
    }
    rows.faelle.push(fall);
    for(const q of f.quellen){
     const qid=local('quellen',q.id,'Q-'),quelle={id:qid,fall:fid,...pick(q,['art','herkunft','erfasst','notiz']),aktuelleFassung:null};
     rows.quellen.push(quelle);
     for(const v of q.fassungen){
      const vid=local('fassungen',v.id,'V-');
      if(v.id===q.aktuelleFassung)quelle.aktuelleFassung=vid;
      let meta;
      if(q.art==='Datei'){
       const d=v.datei,b=dateien.get(d.pfad);
       need(b&&b.typ===d.typ&&(!own(d,'groesse')||b.groesse===d.groesse)&&(!d.hash||b.hash===d.hash),'Dateibindung weicht von Fassung ab');
       need(!dateinamen.has(d.pfad)||dateinamen.get(d.pfad)===d.dateiname,'Gemeinsame Dateinamen widersprüchlich');
       dateinamen.set(d.pfad,d.dateiname);
       meta={dateiname:d.dateiname,groesse:b.groesse,typ:b.typ,hash:b.hash,anhang:b.anhang};
      }else meta={dateiname:null,groesse:v.textgroesse,typ:'text/plain',hash:null,anhang:false};
      rows.fassungen.push({id:vid,quelle:qid,erfasst:v.erfasst,...meta});
      for(const b of v.beobachtungen)rows.beobachtungen.push({id:local('beobachtungen',b.id,'B-'),fassung:vid,
       ...pick(b,['erfasst','fundstelle','zitat','pruefung']),ereignis:null,dossiers:b.dossierbezug===false?[]:[auftrag.dossier]});
     }
    }
   }
   const bMap=new Map(Object.entries(z.beobachtungen));
   for(const f of belege)for(const a of f.aussagen??[]){
    const out={id:local('aussagen',a.id,'A-'),fall:z.faelle[f.id],...pick(a,['text','status','einschaetzung','begruendung','erfasst','geaendert']),
     dossiers:a.dossierbezug?[auftrag.dossier]:[]};
    for(const k of ['stuetzend','widersprechend'])out[k]=a[k].map(l=>({beob:bMap.get(l.beob),...pick(l,['pruefstand','geprueftAm'])}));
    rows.aussagen.push(out);
   }
   need((!own(z,'aussagen')&&!rows.aussagen.length)||obj(z.aussagen)&&Object.keys(z.aussagen).length===rows.aussagen.length,'Aussagenkennungsplan unvollständig oder zusätzlich');
   need(Object.keys(brief).length===belege.filter(f=>own(f,'eintraege')).length,'Briefingkennungsplan enthält zusätzliche Einträge');
   for(const k of ['faelle','quellen','fassungen','beobachtungen'])
    need(obj(z[k])&&Object.keys(z[k]).length===rows[k].length,'Kennungsplan enthält zusätzliche Einträge');
   return {ok:true,status:'beleg-teilplan',recherche:copy(rows)};
  }catch(e){return fail(e.message||'Belegabbildung ungültig');}
 }
 return Object.freeze({pruefen,projektion,auswahl,abbilden,dateiPfad,MAX_DATEI});
});
