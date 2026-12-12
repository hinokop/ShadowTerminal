/* UX1c-2: strict dossier ZIP profile, using pinned zip.js for parsing,
   CRC and decompression. No files written, no network, no live state. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./dossier-paket-struktur'),require('./dossier-paket-bytes'),require('./vendor/zipjs/zip-core.min.js'),root);
 else root.DOSSIER_PAKET_ZIP=factory(root.DOSSIER_PAKET_STRUKTUR,root.DOSSIER_PAKET_BYTES,root.zip,root);
})(typeof globalThis==='object'?globalThis:this,function(P,B,Z,root){
 'use strict';
 const MAX_ARCHIVE=64*1024*1024,MAX_ENTRIES=66;
 const need=(x,msg)=>{if(!x)throw Error(msg);};
 const fail=grund=>({ok:false,grund});
 const u16=(b,i)=>b[i]+b[i+1]*256;
 const u32=(b,i)=>(b[i]+b[i+1]*256+b[i+2]*65536+b[i+3]*16777216)>>>0;
 const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
 // Do not display unbounded or invisible filename controls in UI.
 const anzeigen=x=>typeof x==='string'?JSON.stringify(x.slice(0,180)).replace(/[^\x20-\x7e]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))+(x.length>180?'…':''):'(unlesbarer Pfad)';
 // Dossier packages use ordinary single-volume ZIP32 without comments,
 // prepended data or Zip64. Bound directory count before the library
 // allocates metadata; library remains the actual ZIP parser.
 function endRecord(b){
  need(b instanceof Uint8Array&&b.length>=22&&b.length<=MAX_ARCHIVE,'ZIP-Größe ungültig');
  const i=b.length-22;
  need(u32(b,i)===0x06054b50&&u16(b,i+20)===0,'ZIP-Endverzeichnis ungültig (Archivkommentar nicht unterstützt)');
  const n=u16(b,i+10),size=u32(b,i+12),off=u32(b,i+16);
  need(u16(b,i+4)===0&&u16(b,i+6)===0&&u16(b,i+8)===n&&n>=1&&n<=MAX_ENTRIES&&
   off>0&&size>=46*n&&size<=1024*1024&&off+size===i,'ZIP-Verzeichnis oder Anzahl ungültig');
  return {n,off};
 }
 function pfad(name){
  if(name==='bilder/'||name==='belege/')return 0;
  return P.dateiLimit(name);
 }
 // Only harmless time/owner extras from common ZIP tools. Reject
 // alternate Unicode paths, ZIP64, encryption and unknown semantics
 // in BOTH local and central records.
 function extras(b){
  need(b instanceof Uint8Array&&b.length<=4096,'ZIP-Zusatzfelder zu groß');
  let i=0;const seen=new Set();
  while(i<b.length){
   need(i+4<=b.length,'ZIP-Zusatzfeld unvollständig');
   const k=u16(b,i),n=u16(b,i+2);i+=4;
   need([0x000a,0x5455,0x7875,0x5855,0x7855].includes(k)&&!seen.has(k)&&i+n<=b.length,'ZIP-Zusatzfeld nicht unterstützt');
   seen.add(k);i+=n;
  }
 }
 // Accept one ordinary enclosing folder (Windows "Compress to ZIP").
 // Only normalize the *archive* prefix, never paths in dossier.json.
 // Physical header checks below still use the original raw filename.
 function paketPfade(entries){
  const roots=entries.filter(e=>e.filename==='dossier.json'||/^[A-Za-z0-9][A-Za-z0-9 _.-]{0,119}\/dossier\.json$/.test(e.filename));
  need(roots.length===1,'ZIP benötigt genau eine dossier.json (direkt oder in einem gemeinsamen Ordner).');
  const prefix=roots[0].filename.slice(0,-'dossier.json'.length);
  if(prefix){
   const name=prefix.slice(0,-1);
   need(!name.includes('..')&&!/[ .]$/.test(name)&&! /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(name),'ZIP-Paketordner ungültig');
  }
  const map=new Map();
  for(const e of entries){
   need(typeof e.filename==='string'&&(!prefix||e.filename.startsWith(prefix)),'ZIP enthält einen Eintrag außerhalb des Paketordners: '+anzeigen(e.filename));
   const name=prefix?e.filename.slice(prefix.length):e.filename;
   need(name!==''||prefix&&e.directory,'ZIP-Paketordner ungültig');
   map.set(e,name);
  }
  return map;
 }
 function admission(entries,b,dir){
  need(entries.length===dir.n,'ZIP-Dateianzahl abweichend');
  const paths=paketPfade(entries),names=new Set(),ranges=[];let total=0,files=0;
  for(const e of entries){
   const name=paths.get(e),max=name===''?0:pfad(name),raw=e.rawFilename;
   need(max>=0&&raw instanceof Uint8Array&&raw.length===e.filename.length&&
    raw.every((x,i)=>x<128&&x===e.filename.charCodeAt(i)),'ZIP-Dateipfad nicht unterstützt: '+anzeigen(e.filename)+'. Erlaubt: dossier.json, manifest.json, bilder/ (JPG, JPEG, PNG, WebP) und belege/; ein gemeinsamer Ordner ist zulässig. Fremde Dateien und Archive entfernen.');
   const f=name.toLowerCase();need(!names.has(f),'ZIP-Dateipfad mehrfach oder kollidierend: '+anzeigen(e.filename));names.add(f);
   const flags=e.rawBitFlag,method=e.compressionMethod,attrs=e.externalFileAttributes>>>0,type=(attrs>>>16)&0xf000;
   need(!e.encrypted&&!e.zip64&&!e.symlink&&!e.executable&&e.diskNumberStart===0&&
    Number.isInteger(flags)&&(flags&~0x080e)===0&&[0,8].includes(method)&&
    (method===8||(flags&6)===0)&&!(attrs&0x48)&&
    (type===0||type===(max===0?0x4000:0x8000))&&
    e.directory===(max===0),'ZIP-Eintragstyp oder Kompression nicht unterstützt');
   need(Number.isSafeInteger(e.uncompressedSize)&&Number.isSafeInteger(e.compressedSize)&&
    e.uncompressedSize>=0&&e.uncompressedSize<=max&&e.compressedSize>=0&&e.compressedSize<=MAX_ARCHIVE&&
    (method!==0||e.compressedSize===e.uncompressedSize)&&Number.isInteger(e.crc32),'ZIP-Eintragsgröße ungültig: '+anzeigen(e.filename));
   if(max===0)need(method===0&&e.uncompressedSize===0&&e.compressedSize===0&&e.crc32===0&&!(flags&8),'ZIP-Ordner nicht leer');
   else{need(e.uncompressedSize>0&&e.compressedSize>0&&++files<=63,'ZIP-Datei leer oder zu viele Dateien');total+=e.uncompressedSize;}
   need(total<=P.MAX_TOTAL,'ZIP-Entpackbudget überschritten');
   need(e.rawComment instanceof Uint8Array&&e.rawComment.length===0,'ZIP-Dateikommentar nicht unterstützt');
   extras(e.rawExtraField);
   // Restrict the physical layout to one contiguous set of entries.
   // Especially directory records have no getData() in zip.js, so
   // independently check their headers, and disallow hidden local records.
   const o=e.offset;
   need(Number.isSafeInteger(o)&&o>=0&&o+30<=dir.off&&u32(b,o)===0x04034b50,'ZIP-Lokalkopf ungültig');
   const nl=u16(b,o+26),el=u16(b,o+28),start=o+30+nl+el;
   need(start<=dir.off&&u16(b,o+6)===flags&&u16(b,o+8)===method&&same(b.subarray(o+30,o+30+nl),raw),'ZIP-Lokalkopf widersprüchlich');
   extras(b.subarray(o+30+nl,start));
   let end=start+e.compressedSize;
   need(end<=dir.off,'ZIP-Dateibereich ungültig');
   if(flags&8){
    // For ordinary ZIP32 streaming writers allow signed or unsigned
    // descriptors; validate all three fields, not just the signature.
    const local=[u32(b,o+14),u32(b,o+18),u32(b,o+22)],expected=[e.crc32,e.compressedSize,e.uncompressedSize];
    need(local.every((v,i)=>v===0||v===expected[i]),'ZIP-Lokalkopf widersprüchlich');
    if(u32(b,end)===0x08074b50)end+=4;
    need(end+12<=dir.off&&u32(b,end)===e.crc32&&u32(b,end+4)===e.compressedSize&&u32(b,end+8)===e.uncompressedSize,'ZIP-Datendeskriptor ungültig');end+=12;
   }else need(u32(b,o+14)===e.crc32&&u32(b,o+18)===e.compressedSize&&u32(b,o+22)===e.uncompressedSize,'ZIP-Lokalkopf widersprüchlich');
   ranges.push([o,end]);
  }
  need(names.has('dossier.json'),'dossier.json fehlt');
  ranges.sort((a,b)=>a[0]-b[0]);let end=0;
  for(const [a,z] of ranges){need(a===end,'ZIP-Dateibereiche überlappen oder enthalten Lücken');end=z;}
  need(end===dir.off,'ZIP enthält nicht zugeordnete Daten');
  return paths;
 }
 async function pruefen(bytes,laender){
  let reader=null;
  try{
   need(bytes instanceof Uint8Array&&bytes.length<=MAX_ARCHIVE,'ZIP-Größe ungültig');
   const b=new Uint8Array(bytes),dir=endRecord(b);
   need(Z&&typeof Z.ZipReader==='function'&&typeof root.WritableStream==='function'&&typeof root.DecompressionStream==='function','Lokaler ZIP-Decoder nicht verfügbar');
   // Core bundle has no fallback codec. No workers, remote code or WASM.
   reader=new Z.ZipReader(new Z.Uint8ArrayReader(b),{strictness:'strict',filenameValidation:'strict',
    checkLocalDirectory:true,checkLocalFilename:true,checkOverlappingEntry:true,checkCrc32:true,
    useWebWorkers:false,useCompressionStream:true});
   const entries=await reader.getEntries();
   need(!reader.warnings?.length,'ZIP-Verzeichnis mehrdeutig');
   const paths=admission(entries,b,dir);
   const dateien=[];let total=0;
   for(const e of entries){
    if(e.directory)continue;
    const out=new Uint8Array(e.uncompressedSize);let pos=0;
    // Actual output may exceed the claimed header size. Bound every
    // delivered chunk BEFORE copying; never use an unbounded BlobWriter.
    const sink=new root.WritableStream({write(chunk){
     need(chunk instanceof Uint8Array&&pos+chunk.length<=out.length&&total+chunk.length<=P.MAX_TOTAL,'ZIP-Entpackbudget überschritten');
     out.set(chunk,pos);pos+=chunk.length;total+=chunk.length;
    }});
    await e.getData(sink,{strictness:'strict',checkCrc32:true,checkOverlappingEntry:true,useWebWorkers:false,useCompressionStream:true});
    need(pos===out.length&&!e.warnings?.length,'ZIP-Dateigröße oder Lokalkopf ungültig');
    dateien.push({pfad:paths.get(e),bytes:out});
   }
   const result=await B.pruefen(dateien,{modus:'zip',laender});
   if(!result.ok)return result;
   return {...result,status:'zip-bytes-geprueft'};
  }catch(e){return fail(e.message||'ZIP-Paket ungültig');}
  finally{if(reader)try{await reader.close();}catch(e){/* detached reader */}}
 }
 return Object.freeze({pruefen,MAX_ARCHIVE});
});
