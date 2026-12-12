/* UX1c-1: validate actual detached bytes, not ZIP metadata.
   No archive parsing, local storage, network or authorization. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./dossier-paket-struktur'),root);
 else root.DOSSIER_PAKET_BYTES=factory(root.DOSSIER_PAKET_STRUKTUR,root);
})(typeof globalThis==='object'?globalThis:this,function(P,root){
 'use strict';
 const MAX_DIM=4096,MAX_PIXELS=16*1024*1024;
 const need=(x,msg)=>{if(!x)throw Error(msg);};
 const own=(x,k)=>Object.hasOwn(x,k);
 const keys=(x,ks)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&
  [Object.prototype,null].includes(Object.getPrototypeOf(x))&&Object.keys(x).length===ks.length&&ks.every(k=>own(x,k));
 const fail=grund=>({ok:false,grund});
 const u16=(b,i)=>b[i]*256+b[i+1];
 // Bound dimensions before calling the native JPEG decoder. Conservative
 // interoperable subset: 8-bit grayscale/RGB sequential/progressive JPEG.
 // Scan marker framing, including entropy byte stuffing/restart markers.
 // This is a preflight, not a JPEG entropy decoder.
 function jpegInfo(b){
  try{
   need(b instanceof Uint8Array&&b.length>=4&&b.length<=P.MAX_IMAGE&&b[0]===255&&b[1]===216,'JPEG-Signatur oder Größe ungültig');
   let i=2,frame=null,scans=0,entropy=false,marker=-1;
   while(i<b.length){
    if(entropy){
     if(b[i++]!==255)continue;
     while(i<b.length&&b[i]===255)i++;
     need(i<b.length,'JPEG unvollständig');
     marker=b[i++];
     if(marker===0||marker>=208&&marker<=215)continue;
     entropy=false;
    }else{
     need(b[i++]===255,'JPEG-Marker ungültig');
     while(i<b.length&&b[i]===255)i++;
     need(i<b.length,'JPEG unvollständig');marker=b[i++];
    }
    if(marker===217){
     need(frame&&scans>0&&i===b.length,'JPEG-Ende oder Bilddaten ungültig');
     return {ok:true,breite:frame.w,hoehe:frame.h};
    }
    need(i+2<=b.length,'JPEG-Segment unvollständig');
    const n=u16(b,i),end=i+n;
    need(n>=2&&end<=b.length,'JPEG-Segmentgröße ungültig');
    if([192,193,194].includes(marker)){
     need(!frame&&n>=8&&b[i+2]===8,'JPEG-Bildrahmen ungültig');
     const h=u16(b,i+3),w=u16(b,i+5),c=b[i+7];
     need([1,3].includes(c)&&n===8+3*c&&w>0&&h>0&&w<=MAX_DIM&&h<=MAX_DIM&&w*h<=MAX_PIXELS,'JPEG-Abmessungen oder Farbmodell nicht unterstützt');
     const components=new Set();
     for(let j=0;j<c;j++){const id=b[i+8+3*j];need(!components.has(id),'JPEG-Komponente doppelt');components.add(id);}
     frame={w,h,c,components};
    }else if(marker===218){
     need(frame&&n>=6,'JPEG-Scan ohne Bildrahmen');
     const c=b[i+2];need(c>=1&&c<=frame.c&&n===6+2*c,'JPEG-Scangröße ungültig');
     const seen=new Set();
     for(let j=0;j<c;j++){const id=b[i+3+2*j];need(frame.components.has(id)&&!seen.has(id),'JPEG-Scankomponente ungültig');seen.add(id);}
     need(++scans<=256,'JPEG enthält zu viele Scans');entropy=true;
    }else{
     // APPn, COM, quantization/Huffman tables, restart interval.
     // Reject alternative frames, DNL, arithmetic coding and unknown markers.
     need(marker>=224&&marker<=239||[254,219,196,221].includes(marker),'JPEG-Marker nicht unterstützt');
    }
    i=end;
   }
   throw Error('JPEG-Endmarke fehlt');
  }catch(e){return fail(e.message||'JPEG ungültig');}
 }
 async function bildPruefen(b){
  const info=jpegInfo(b);need(info.ok,info.grund);
  need(typeof root.createImageBitmap==='function'&&typeof root.Blob==='function','Lokaler JPEG-Decoder nicht verfügbar');
  const bitmap=await root.createImageBitmap(new root.Blob([b],{type:'image/jpeg'}));
  try{
   // Native decoder may apply EXIF orientation. Both valid orientations
   // must preserve the bounded dimensions; do not resize/re-encode bytes.
   const w=bitmap.width,h=bitmap.height;
   need(w===info.breite&&h===info.hoehe||w===info.hoehe&&h===info.breite,'JPEG-Abmessungen nach Dekodierung abweichend');
  }finally{bitmap.close();}
  let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));
  const roh='data:image/jpeg;base64,'+root.btoa(s);
  need(roh.length<450000,'JPEG überschreitet Profilbildgrenze');
  return {roh,breite:info.breite,hoehe:info.hoehe};
 }
 async function digest(b){
  need(root.crypto?.subtle,'SHA-256 lokal nicht verfügbar');
  const h=new Uint8Array(await root.crypto.subtle.digest('SHA-256',b));
  return Array.from(h,x=>x.toString(16).padStart(2,'0')).join('');
 }
 // Content identity is independent of JSON whitespace, member ordering,
 // archive encoding and the optional manifest. Array order and all values
 // remain significant. Only call on the strictly validated package tree.
 function kanonisch(x){
  if(Array.isArray(x))return '['+x.map(kanonisch).join(',')+']';
  if(x!==null&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+kanonisch(x[k])).join(',')+'}';
  return JSON.stringify(x);
 }
 function utf8(b){
  // Fatal decode; do not silently repair malformed input or strip BOM.
  return new root.TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);
 }
 async function pruefen(dateien,auftrag){
  try{
   need(keys(auftrag,['modus','laender'])&&['json','zip'].includes(auftrag.modus),'Byteprüfauftrag ungültig');
   need(Array.isArray(dateien)&&dateien.length>=1&&dateien.length<=63,'Dateianzahl ungültig');
   const m=new Map(),fold=new Set();let total=0;
   // Snapshot all actual bytes before any await. The caller must enforce
   // compressed-size/output limits while obtaining them, not afterwards.
   for(const e of dateien){
    need(keys(e,['pfad','bytes'])&&typeof e.pfad==='string'&&e.pfad.length<=130&&e.bytes instanceof Uint8Array,'Dateieintrag ungültig');
    need(e.bytes.length>0&&e.bytes.length<=P.dateiLimit(e.pfad),'Dateigröße ungültig');
    const f=e.pfad.toLowerCase();need(!fold.has(f),'Dateipfad mehrfach oder kollidierend');fold.add(f);
    total+=e.bytes.length;need(total<=P.MAX_TOTAL,'Paket zu groß');
    m.set(e.pfad,new Uint8Array(e.bytes));
   }
   need(m.has('dossier.json'),'dossier.json fehlt');
   if(auftrag.modus==='json')need(m.size===1,'JSON enthält zusätzliche Dateien');
   const inventar=[...m].map(([pfad,b])=>({pfad,groesse:b.length}));
   const s=P.pruefen(utf8(m.get('dossier.json')),{modus:auftrag.modus,laender:auftrag.laender,
    ...(auftrag.modus==='zip'?{eintraege:inventar}:{})});
   if(!s.ok)return s;
   let manifest=null;
   if(m.has('manifest.json')){
    manifest=P.manifestPruefen(utf8(m.get('manifest.json')),inventar);need(manifest.ok,'Manifest stimmt nicht mit dem Paket überein. Nach eigener Bearbeitung manifest.json entfernen oder korrekt neu erzeugen.');
   }
   const hashes=[];
   for(const pfad of [...m.keys()].filter(k=>k!=='manifest.json').sort()){
    const b=m.get(pfad),sha256=await digest(b);
    hashes.push({pfad,groesse:b.length,sha256});
   }
   if(manifest){
    const expected=new Map(manifest.dateien.map(d=>[d.pfad,d.sha256]));
    need(hashes.every(d=>expected.get(d.pfad)===d.sha256),'Dateiprüfsumme stimmt nicht mit Manifest überein. Nach eigener Bearbeitung manifest.json entfernen oder korrekt neu erzeugen.');
   }
   const belegdateien=[];
   for(const ref of s.inventar.belegreferenzen){
    const h=hashes.find(d=>d.pfad===ref.pfad);
    need(h&&(!ref.hash||h.sha256===ref.hash),'Belegprüfsumme stimmt nicht mit Metadaten überein');
    belegdateien.push({pfad:ref.pfad,bytes:m.get(ref.pfad),groesse:h.groesse,sha256:h.sha256});
   }
   const bilder=[];
   for(const pfad of s.inventar.referenzen){
    const bild=await bildPruefen(m.get(pfad));
    bilder.push({pfad,...bild});
   }
   const identitaet=await digest(new root.TextEncoder().encode(kanonisch({
    format:'shadow-terminal-dossieridentitaet',v:1,paket:s.paket,
    dateien:hashes.filter(d=>d.pfad!=='dossier.json')
   })));
   return {ok:true,status:'bytes-geprueft',identitaet,paket:s.paket,kartenteil:s.kartenteil,
    vorschau:s.vorschau,manifestGeprueft:!!manifest,dateien:hashes,bilder,belegdateien,...(s.hinweise?{hinweise:s.hinweise}:{})};
  }catch(e){return fail(e.message||'Dateibytes ungültig');}
 }
 return Object.freeze({pruefen,jpegInfo,MAX_DIM,MAX_PIXELS});
});
