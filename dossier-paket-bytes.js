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
 // PNG and WebP admission is content-based, never inferred from the
 // archive suffix or supplied MIME. Bound native decode before allocation;
 // only static images, no animation, alternative payload or trailing data.
 const u32be=(b,i)=>b[i]*16777216+b[i+1]*65536+b[i+2]*256+b[i+3];
 const u32le=(b,i)=>(b[i]+b[i+1]*256+b[i+2]*65536+b[i+3]*16777216)>>>0;
 const u24le=(b,i)=>b[i]+b[i+1]*256+b[i+2]*65536;
 const tag=(b,i)=>String.fromCharCode(...b.subarray(i,i+4));
 const bounded=(w,h)=>Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=MAX_DIM&&h<=MAX_DIM&&w*h<=MAX_PIXELS;
 const pngSignature=[137,80,78,71,13,10,26,10];
 const crcTable=Uint32Array.from({length:256},(_,x)=>{for(let j=0;j<8;j++)x=(x>>>1)^((x&1)?0xedb88320:0);return x>>>0;});
 function crc32(b,start,end){
  let x=0xffffffff;
  for(let i=start;i<end;i++)x=(x>>>8)^crcTable[(x^b[i])&255];
  return (x^0xffffffff)>>>0;
 }
 function pngInfo(b){
  need(b.length>=45&&pngSignature.every((x,i)=>b[i]===x),'PNG-Signatur ungültig');
  let i=8,w=0,h=0,ct=-1,plte=false,data=0,dataEnd=false,n=0;
  while(i<b.length){
   need(++n<=4096&&i+12<=b.length,'PNG-Chunk unvollständig oder zu viele Chunks');
   const size=u32be(b,i),type=tag(b,i+4),start=i+8,end=start+size;
   need(/^[A-Za-z]{2}[A-Z][A-Za-z]$/.test(type)&&end+4<=b.length&&crc32(b,i+4,end)===u32be(b,end),'PNG-Chunk oder CRC ungültig');
   if(n===1){
    need(type==='IHDR'&&size===13,'PNG-Bildkopf fehlt');
    w=u32be(b,start);h=u32be(b,start+4);ct=b[start+9];
    const allowed={0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]};
    need(bounded(w,h)&&allowed[ct]?.includes(b[start+8])&&b[start+10]===0&&b[start+11]===0&&[0,1].includes(b[start+12]),'PNG-Abmessungen oder Farbmodell nicht unterstützt');
   }else if(type==='PLTE'){
    need(!plte&&!data&&![0,4].includes(ct)&&size>0&&size<=768&&size%3===0,'PNG-Farbpalette ungültig');plte=true;
   }else if(type==='IDAT'){
    need(!dataEnd&&(ct!==3||plte),'PNG-Bilddaten ungültig');data+=size;
   }else if(type==='IEND'){
    need(size===0&&data>0&&end+4===b.length,'PNG-Ende oder Bilddaten ungültig');
    return {ok:true,format:'png',breite:w,hoehe:h};
   }else{
    need(type!=='IHDR'&&!['acTL','fcTL','fdAT'].includes(type)&&/^[a-z]/.test(type),'Animiertes PNG oder unbekannter kritischer PNG-Chunk nicht unterstützt');
    if(data)dataEnd=true;
   }
   i=end+4;
  }
  throw Error('PNG-Endmarke fehlt');
 }
 function webpInfo(b){
  need(b.length>=20&&tag(b,0)==='RIFF'&&tag(b,8)==='WEBP'&&u32le(b,4)+8===b.length,'WebP-RIFF-Größe ungültig');
  let i=12,n=0,ext=null,frame=null;
  const seen=new Set();
  while(i<b.length){
   need(++n<=128&&i+8<=b.length,'WebP-Chunk unvollständig');
   const type=tag(b,i),size=u32le(b,i+4),start=i+8,end=start+size,padded=end+(size&1);
   need(padded<=b.length&&(!(size&1)||b[end]===0)&&!seen.has(type),'WebP-Chunkgröße oder Mehrfacheintrag ungültig');
   seen.add(type);
   if(type==='VP8X'){
    need(n===1&&size===10&&(b[start]&0xc3)===0&&b[start+1]===0&&b[start+2]===0&&b[start+3]===0,'Animiertes WebP oder WebP-Kopf ungültig');
    ext={w:u24le(b,start+4)+1,h:u24le(b,start+7)+1};need(bounded(ext.w,ext.h),'WebP-Abmessungen nicht unterstützt');
   }else if(type==='VP8 '){
    need(!frame&&size>=10&&(b[start]&1)===0&&b[start+3]===157&&b[start+4]===1&&b[start+5]===42,'WebP-VP8-Bildrahmen ungültig');
    frame={w:(b[start+6]+256*b[start+7])&16383,h:(b[start+8]+256*b[start+9])&16383};
   }else if(type==='VP8L'){
    need(!frame&&size>=5&&b[start]===47&&!seen.has('ALPH'),'WebP-VP8L-Bildrahmen ungültig');
    const bits=u32le(b,start+1);need((bits>>>29)===0,'WebP-VP8L-Version ungültig');
    frame={w:(bits&16383)+1,h:((bits>>>14)&16383)+1};
   }else{
    need(ext&&['ICCP','ALPH','EXIF','XMP '].includes(type)&&size>0,'Animierter oder unbekannter WebP-Chunk nicht unterstützt');
    if(type==='ALPH')need(!frame,'WebP-Alpha-Reihenfolge ungültig');
   }
   if(frame)need(bounded(frame.w,frame.h)&&(!ext||ext.w===frame.w&&ext.h===frame.h),'WebP-Abmessungen nicht bestätigt');
   i=padded;
  }
  need(frame&&i===b.length,'WebP-Bilddaten fehlen');
  return {ok:true,format:'webp',breite:frame.w,hoehe:frame.h};
 }
 function bildInfo(b){
  try{
   need(b instanceof Uint8Array&&b.length>0&&b.length<=P.MAX_SOURCE_IMAGE,'Bildquelle zu groß oder ungültig (maximal 8 MiB)');
   if(b[0]===255&&b[1]===216){const j=jpegInfo(b);need(j.ok,j.grund);return {...j,format:'jpeg'};}
   if(pngSignature.every((x,i)=>b[i]===x))return pngInfo(b);
   if(tag(b,0)==='RIFF'&&tag(b,8)==='WEBP')return webpInfo(b);
   throw Error('Tatsächliches Bildformat nicht unterstützt. Erlaubt: JPEG, PNG oder statisches WebP.');
  }catch(e){return fail(e.message||'Bildformat ungültig');}
 }
 async function jpegKonvertieren(bitmap){
  need(root.document?.createElement,'Lokale Bildkonvertierung nicht verfügbar');
  const c=root.document.createElement('canvas');
  try{
   const max=Math.max(bitmap.width,bitmap.height),f=Math.min(1,1600/max);
   let w=Math.max(1,Math.round(bitmap.width*f)),h=Math.max(1,Math.round(bitmap.height*f));
   for(let pass=0;pass<4;pass++){
    c.width=w;c.height=h;
    const ctx=c.getContext('2d',{alpha:false});need(ctx&&typeof c.toBlob==='function','Lokaler JPEG-Encoder nicht verfügbar');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(bitmap,0,0,w,h);
    for(const q of [.88,.75,.62]){
     const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',q));
     need(blob&&blob.type==='image/jpeg','JPEG-Konvertierung fehlgeschlagen');
     if(blob.size>P.MAX_IMAGE)continue;
     const bytes=new Uint8Array(await blob.arrayBuffer()),info=jpegInfo(bytes);
     need(info.ok&&info.breite===w&&info.hoehe===h,'Konvertiertes JPEG nicht bestätigt');
     return {bytes,breite:w,hoehe:h};
    }
    w=Math.max(1,Math.floor(w*.75));h=Math.max(1,Math.floor(h*.75));
   }
   throw Error('Bild konnte nicht innerhalb der Profilbildgrenze konvertiert werden');
  }finally{c.width=0;c.height=0;}
 }
 async function bildPruefen(b){
  const info=bildInfo(b);need(info.ok,info.grund);
  need(typeof root.createImageBitmap==='function'&&typeof root.Blob==='function','Lokaler Bilddecoder nicht verfügbar');
  const bitmap=await root.createImageBitmap(new root.Blob([b],{type:'image/'+info.format}));
  let bytes=b,breite=info.breite,hoehe=info.hoehe;
  try{
   const w=bitmap.width,h=bitmap.height;
   need(w===info.breite&&h===info.hoehe||w===info.hoehe&&h===info.breite,'Bildabmessungen nach Dekodierung abweichend');
   if(info.format!=='jpeg')({bytes,breite,hoehe}=await jpegKonvertieren(bitmap));
  }finally{bitmap.close();}
  let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  const roh='data:image/jpeg;base64,'+root.btoa(s);
  need(roh.length<450000,'JPEG überschreitet Profilbildgrenze');
  return {roh,breite,hoehe,...(info.format!=='jpeg'?{quellformat:info.format}:{})};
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
    need(e.bytes.length>0&&e.bytes.length<=P.dateiLimit(e.pfad),'Dateigröße oder Pfad ungültig: '+e.pfad);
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
   const bilder=[],hinweise=[...(s.hinweise||[])];
   for(const pfad of s.inventar.referenzen){
    let bild;try{bild=await bildPruefen(m.get(pfad));}catch(e){throw Error(pfad+': '+(e.message||'Bildprüfung fehlgeschlagen'));}
    if(bild.quellformat)hinweise.push(pfad+': '+bild.quellformat.toUpperCase()+' anhand der Dateibytes erkannt und für den Bildspeicher in JPEG umgewandelt (ggf. verkleinert; Transparenz weiß). Originalbytes nicht als Bild gespeichert.');
    else if(!/\.jpe?g$/i.test(pfad))hinweise.push(pfad+': JPEG-Inhalt erkannt; unverändert als JPEG gespeichert.');
    bilder.push({pfad,...bild});
   }
   const identitaet=await digest(new root.TextEncoder().encode(kanonisch({
    format:'shadow-terminal-dossieridentitaet',v:1,paket:s.paket,
    dateien:hashes.filter(d=>d.pfad!=='dossier.json')
   })));
   return {ok:true,status:'bytes-geprueft',identitaet,paket:s.paket,kartenteil:s.kartenteil,
    vorschau:s.vorschau,manifestGeprueft:!!manifest,dateien:hashes,bilder,belegdateien,...(hinweise.length?{hinweise}:{})};
  }catch(e){return fail(e.message||'Dateibytes ungültig');}
 }
 return Object.freeze({pruefen,jpegInfo,bildInfo,MAX_DIM,MAX_PIXELS});
});
