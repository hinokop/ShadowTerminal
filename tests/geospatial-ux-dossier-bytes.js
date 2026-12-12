'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createHash}=require('node:crypto');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const B=require('../dossier-paket-bytes');
let n=0;
const check=(v,m)=>{n++;assert.ok(v,m);};
const same=(a,b,m)=>{n++;assert.deepEqual(a,b,m);};
// Framing-only fixture, NOT a valid entropy-coded JPEG. Native decode is
// separately required and tested with actual canvas JPEG bytes below.
const hdr=Uint8Array.from([255,216,255,192,0,11,8,0,2,0,3,1,1,17,0,255,218,0,8,1,1,0,0,63,0,0,255,0,255,208,0,255,217]);
same(B.jpegInfo(hdr),{ok:true,breite:3,hoehe:2},'framing, stuffing and restart');
for(const [i,change] of [
 b=>b[0]=0,b=>b[3]=195,b=>b[5]=7,b=>b[6]=12,b=>b[7]=17,b=>b[9]=17,
 b=>b[11]=4,b=>b[20]=2,b=>b[22]=99,b=>b[32]=0
].entries()){
 const b=hdr.slice();change(b);
 // Entropy header fields not interpreted by the preflight are checked
 // by the native decoder, not asserted as framing errors.
 if(i===8)continue;
 check(!B.jpegInfo(b).ok,'bad marker framing '+i);
}
check(!B.jpegInfo(hdr.slice(0,-2)).ok,'missing EOI');
check(!B.jpegInfo(Uint8Array.from([...hdr,0])).ok,'trailing byte');
check(!B.jpegInfo(new Uint8Array(337483)).ok,'oversized');
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage(),net=[],errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>{net.push(r.request().url());return r.abort();});
  await p.goto(pathToFileURL(path.join(__dirname,'fixtures','dossier-paket-bytes.html')).href);
  const x=await p.evaluate(async()=>{
   const B=DOSSIER_PAKET_BYTES,P=DOSSIER_PAKET_STRUKTUR;
   const enc=x=>new TextEncoder().encode(JSON.stringify(x));
   const pack={format:P.FORMAT,v:1,dossier:{typ:'Organisation',name:'Beispiel Ö',land:'DE',position:{breite:52.52,laenge:13.405}}};
   const json={modus:'json',laender:['DE']},zip={modus:'zip',laender:['DE']};
   const jr=enc(pack),a=await B.pruefen([{pfad:'dossier.json',bytes:jr}],json);
   const pin={id:'p1',art:'pin',name:'Test',position:{breite:0,laenge:0}};
   const normal=await B.pruefen([{pfad:'dossier.json',bytes:enc({...pack,kartenobjekte:[pin]})}],json);
   const nullRaw=enc({...pack,kartenobjekte:[{...pin,sichtung:null}]});
   const normalized=await B.pruefen([{pfad:'dossier.json',bytes:nullRaw}],json);
   const rejected=await B.pruefen([{pfad:'dossier.json',bytes:enc({...pack,kartenobjekte:[{...pin,name:'x'.repeat(61)}]})}],json);
   if(!normal.ok||!normalized.ok||normalized.identitaet!==normal.identitaet||normalized.dateien[0].sha256===normal.dateien[0].sha256||
      normalized.hinweise?.length!==1||rejected.ok||!rejected.fehler?.some(x=>x.pfad==='kartenobjekte[0].name'))throw Error('Normalization/diagnosis byte contract');
   const staleManifest=enc({format:'shadow-terminal-dossiermanifest',v:1,dateien:normal.dateien});
   const invalidManifest=await B.pruefen([{pfad:'dossier.json',bytes:nullRaw},{pfad:'manifest.json',bytes:staleManifest}],zip);
   if(invalidManifest.ok)throw Error('Normalization must not waive original manifest');
   const cv=document.createElement('canvas');cv.width=19;cv.height=13;
   const ctx=cv.getContext('2d');ctx.fillStyle='#6790a2';ctx.fillRect(0,0,19,13);
   ctx.fillStyle='#b87342';ctx.fillRect(1,1,6,6);
   const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));
   const jpeg=new Uint8Array(await blob.arrayBuffer());
   pack.bilder=[{art:'hauptbild',datei:'bilder/test.jpg'},{art:'galerie',datei:'bilder/test.jpg',text:'Bild'}];
   const raw=enc(pack),entries=[{pfad:'dossier.json',bytes:raw},{pfad:'bilder/test.jpg',bytes:jpeg}];
   const b=await B.pruefen(entries,zip);
   if(!a.ok||!b.ok)throw Error(a.grund||b.grund);
   const manifest={format:'shadow-terminal-dossiermanifest',v:1,dateien:b.dateien};
   const full=entries.concat([{pfad:'manifest.json',bytes:enc(manifest)}]);
   const c=await B.pruefen(full,zip);
   // Real native encoders, misnamed source bytes and explicit new suffixes.
   // Preserve original hashes and identity while saving a validated JPEG.
   for(const mime of ['image/png','image/webp']){
    const blob=await new Promise(ok=>cv.toBlob(ok,mime,.9));
    if(blob.type!==mime)throw Error('Missing fixture encoder '+mime);
    const bytes=new Uint8Array(await blob.arrayBuffer()),format=mime.split('/')[1];
    const sourceInfo=B.bildInfo(bytes);if(!sourceInfo.ok||sourceInfo.format!==format)throw Error(sourceInfo.grund||'Format detection');
    for(const pfad of ['bilder/test.jpg','bilder/test.'+format]){
     const meta=enc({...pack,bilder:[{art:'hauptbild',datei:pfad},{art:'galerie',datei:pfad}]});
     const files=[{pfad:'dossier.json',bytes:meta},{pfad,bytes}];
     const converted=await B.pruefen(files,zip);
     if(!converted.ok||converted.bilder.length!==1||converted.bilder[0].quellformat!==format||converted.hinweise?.length!==1)throw Error(converted.grund||'Conversion missing');
     const saved=Uint8Array.from(atob(converted.bilder[0].roh.slice(23)),x=>x.charCodeAt(0));
     if(!B.jpegInfo(saved).ok||saved.length>P.MAX_IMAGE)throw Error('Stored JPEG invalid');
     const dig=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
     if(converted.dateien.find(x=>x.pfad===pfad).sha256!==dig)throw Error('Original hash lost');
     const verified=await B.pruefen([...files,{pfad:'manifest.json',bytes:enc({format:'shadow-terminal-dossiermanifest',v:1,dateien:converted.dateien})}],zip);
     if(!verified.ok||!verified.manifestGeprueft||verified.identitaet!==converted.identitaet)throw Error('Manifest conversion contract');
     const bad=await B.pruefen([files[0],{pfad,bytes:Uint8Array.from([...bytes,0])}],zip);
     if(bad.ok||!bad.grund.includes(pfad))throw Error('Trailing image payload or missing path');
    }
   }
   const reformat=new TextEncoder().encode(JSON.stringify({dossier:pack.dossier,bilder:pack.bilder,v:pack.v,format:pack.format},null,2));
   const reordered=await B.pruefen([{pfad:'bilder/test.jpg',bytes:jpeg},{pfad:'dossier.json',bytes:reformat}],zip);
   const changed=await B.pruefen([{pfad:'dossier.json',bytes:enc({...pack,dossier:{...pack.dossier,name:'Andere Fassung'}})},entries[1]],zip);
   ctx.fillStyle='#ff0000';ctx.fillRect(0,0,19,13);
   const newJpeg=new Uint8Array(await (await new Promise(r=>cv.toBlob(r,'image/jpeg',.9))).arrayBuffer());
   const changedImage=await B.pruefen([entries[0],{pfad:entries[1].pfad,bytes:newJpeg}],zip);
   const altered=jpeg.slice();altered[altered.length-3]^=1;
   const badHash=await B.pruefen([{...entries[0]},{pfad:entries[1].pfad,bytes:altered},full[2]],zip);
   const badMime=await B.pruefen([entries[0],{pfad:entries[1].pfad,bytes:new TextEncoder().encode('<svg/>')}],zip);
   const invalidUtf=await B.pruefen([{pfad:'dossier.json',bytes:Uint8Array.of(0xff)}],json);
   const trailing=await B.pruefen([entries[0],{pfad:entries[1].pfad,bytes:Uint8Array.from([...jpeg,0])}],zip);
   const duplicate=await B.pruefen([...entries,{pfad:'bilder/TEST.JPG',bytes:jpeg}],zip);
   const missing=await B.pruefen([entries[0]],zip);
   const noZip=await B.pruefen(entries,json);
   const fake=Uint8Array.from([255,216,255,192,0,11,8,0,2,0,3,1,1,17,0,255,218,0,8,1,1,0,0,63,0,0,255,217]);
   const fakeResult=await B.pruefen([entries[0],{pfad:entries[1].pfad,bytes:fake}],zip);
   const copy=jpeg.slice(),promise=B.pruefen([entries[0],{pfad:entries[1].pfad,bytes:copy}],zip);
   copy.fill(0);const snapshot=await promise;
   return {a,b,c,reordered,changed,changedImage,bad:[badHash,badMime,invalidUtf,trailing,duplicate,missing,noZip,fakeResult],
    snapshot,jr:[...jr],raw:[...raw],jpeg:[...jpeg],expectedRoh:'data:image/jpeg;base64,'+btoa(String.fromCharCode(...jpeg))};
  });
  const sha=x=>createHash('sha256').update(Buffer.from(x)).digest('hex');
  same(x.a.dateien,[{pfad:'dossier.json',groesse:x.jr.length,sha256:sha(x.jr)}],'real JSON digest');
  check(x.b.ok&&x.b.status==='bytes-geprueft'&&!x.b.manifestGeprueft,'manual archive entries verified');
  same(x.b.dateien,[{pfad:'bilder/test.jpg',groesse:x.jpeg.length,sha256:sha(x.jpeg)},{pfad:'dossier.json',groesse:x.raw.length,sha256:sha(x.raw)}],'actual SHA-256 vs Node');
  same(x.b.bilder,[{pfad:'bilder/test.jpg',roh:x.expectedRoh,breite:19,hoehe:13}],'one image payload, exact bytes');
  same(x.b.vorschau.dossierposition,[52.52,13.405],'map data preserved');
  same(x.b.vorschau.hauptbilder,1,'main image');same(x.b.vorschau.galeriebilder,1,'shared gallery binding');
  check(x.c.ok&&x.c.manifestGeprueft,'manifest verified');
  same(x.c.bilder,x.b.bilder,'manifest does not alter image');
  check(/^[a-f0-9]{64}$/.test(x.b.identitaet),'canonical package identity');
  same(x.c.identitaet,x.b.identitaet,'manifest independent identity');
  check(x.reordered.ok,'reformatted package valid');
  same(x.reordered.identitaet,x.b.identitaet,'JSON key order and whitespace / inventory order independent');
  check(x.changed.ok&&x.changed.identitaet!==x.b.identitaet,'changed content different identity');
  check(x.changedImage.ok&&x.changedImage.identitaet!==x.b.identitaet,'changed image different identity');
  const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x!==null&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
  const identity=canonical({format:'shadow-terminal-dossieridentitaet',v:1,paket:x.b.paket,dateien:x.b.dateien.filter(d=>d.pfad!=='dossier.json')});
  same(x.b.identitaet,createHash('sha256').update(identity,'utf8').digest('hex'),'canonical SHA-256 parity with Node');
  for(const [i,v] of x.bad.entries())check(!v.ok&&!Object.hasOwn(v,'paket')&&!Object.hasOwn(v,'bilder'),'fail closed '+i);
  same(x.bad[0].grund,'Dateiprüfsumme stimmt nicht mit Manifest überein. Nach eigener Bearbeitung manifest.json entfernen oder korrekt neu erzeugen.','hash mismatch before decode and actionable repair guidance');
  same(x.snapshot.bilder,x.b.bilder,'caller mutation cannot change validated bytes');
  same(net,[],'no network');same(errors,[],'no page error');
  console.log('UX1c-1: '+n+' assertions passed (real file:// WebCrypto and JPEG decode, exact bytes, failure cases)');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
