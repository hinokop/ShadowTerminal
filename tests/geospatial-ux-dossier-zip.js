'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {deflateRawSync}=require('node:zlib');
const {createHash}=require('node:crypto');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
// Independent fixture writer: ordinary ZIP32 stored/deflated, optional
// streaming descriptors; can deliberately emit contradictory metadata.
function crc(b){let c=0xffffffff;for(const x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function archive(files){
 const locals=[],central=[];let offset=0;
 for(const f of files){
  const name=Buffer.from(f.name),localName=Buffer.from(f.localName??f.name),raw=Buffer.from(f.raw),method=f.method??8,
   compressed=method===8?deflateRawSync(raw):raw,flags=f.flags??0x800,
   size=f.size??raw.length,checksum=f.crc??crc(raw),extra=Buffer.from(f.extra??[]),localExtra=Buffer.from(f.localExtra??extra);
  const l=Buffer.alloc(30),c=Buffer.alloc(46);
  l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt16LE(flags,6);l.writeUInt16LE(method,8);
  c.writeUInt32LE(0x02014b50);c.writeUInt16LE(0x314,4);c.writeUInt16LE(20,6);c.writeUInt16LE(flags,8);c.writeUInt16LE(method,10);
  if(!(flags&8)){l.writeUInt32LE(checksum,14);l.writeUInt32LE(compressed.length,18);l.writeUInt32LE(size,22);}
  l.writeUInt16LE(localName.length,26);l.writeUInt16LE(localExtra.length,28);
  c.writeUInt32LE(checksum,16);c.writeUInt32LE(compressed.length,20);c.writeUInt32LE(size,24);c.writeUInt16LE(name.length,28);c.writeUInt16LE(extra.length,30);
  c.writeUInt32LE(f.attrs??(f.name.endsWith('/')?0x41ed0010:0x81a40000),38);c.writeUInt32LE(f.offset??offset,42);
  const desc=Buffer.alloc(flags&8?16:0);
  if(desc.length){desc.writeUInt32LE(0x08074b50);desc.writeUInt32LE(checksum,4);desc.writeUInt32LE(compressed.length,8);desc.writeUInt32LE(size,12);}
  const entry=Buffer.concat([l,localName,localExtra,compressed,desc]);locals.push(entry);offset+=entry.length;
  central.push(Buffer.concat([c,name,extra]));
 }
 const cd=Buffer.concat(central),end=Buffer.alloc(22);
 end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...locals,cd,end]);
}
const pack={format:'shadow-terminal-dossierpaket',v:1,dossier:{typ:'Organisation',name:'Beispiel Ö',land:'DE',position:{breite:52.52,laenge:13.405}}};
const raw=Buffer.from(JSON.stringify(pack)),base={name:'dossier.json',raw},sha=b=>createHash('sha256').update(b).digest('hex');
const dir={name:'bilder/',raw:Buffer.alloc(0),method:0};
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage(),errors=[],net=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>{net.push(r.request().url());return r.abort();});
  await p.goto(pathToFileURL(path.join(__dirname,'fixtures','dossier-paket-bytes.html')).href);
  const jpeg=Buffer.from(await p.evaluate(async()=>{
   const c=document.createElement('canvas');c.width=19;c.height=13;
   c.getContext('2d').fillRect(0,0,19,13);
   return [...new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/jpeg',.9))).arrayBuffer())];
  }));
  const withImage=Buffer.from(JSON.stringify({...pack,bilder:[{art:'hauptbild',datei:'bilder/test.jpg'}]}));
  const image={name:'bilder/test.jpg',raw:jpeg},imageJson={name:'dossier.json',raw:withImage};
  const manifest={name:'manifest.json',raw:Buffer.from(JSON.stringify({format:'shadow-terminal-dossiermanifest',v:1,dateien:[imageJson,image].map(f=>({pfad:f.name,groesse:f.raw.length,sha256:sha(f.raw)}))}))};
  const belegBytes=Buffer.from('Belegbytes mit Umlaut Ö'),belegPath='belege/anlage.pdf';
  const evidence={id:'f1',titel:'Fall',frage:'',zustand:'sammlung',erfasst:'2026-12-11T00:00:00Z',dossierbezug:true,pins:[],quellen:[{id:'q1',art:'Datei',herkunft:'Quelle',erfasst:'2026-12-11T00:00:00Z',notiz:'',aktuelleFassung:'v1',fassungen:[{id:'v1',erfasst:'2026-12-11T00:00:00Z',datei:{pfad:belegPath,dateiname:'anlage.pdf',typ:'application/pdf',groesse:belegBytes.length,hash:sha(belegBytes)},beobachtungen:[{id:'b1',erfasst:'2026-12-11T00:00:00Z',fundstelle:null,zitat:'Beleg'}]}]}]};
  const belegJson=Buffer.from(JSON.stringify({...pack,belege:[evidence]})),belegEntry={name:belegPath,raw:belegBytes};
  const belegDir={name:'belege/',raw:Buffer.alloc(0),method:0};
  const belegArchive=archive([{name:'dossier.json',raw:belegJson},belegDir,belegEntry]);
  const eResult=await p.evaluate(async a=>{const r=await DOSSIER_PAKET_ZIP.pruefen(Uint8Array.from(a),['DE']);return r.ok?{...r,belegdateien:r.belegdateien.map(d=>({...d,bytes:[...d.bytes]}))}:r;},[...belegArchive]);
  assert.equal(eResult.ok,true,eResult.grund);assert.deepEqual(eResult.belegdateien,[{pfad:belegPath,bytes:[...belegBytes],groesse:belegBytes.length,sha256:sha(belegBytes)}]);
  assert.equal(eResult.vorschau.belegdateien,1);assert.deepEqual(eResult.bilder,[]);
  for(const [label,bytes] of [
   ['missing evidence',archive([{name:'dossier.json',raw:belegJson}])],
   ['changed evidence',archive([{name:'dossier.json',raw:belegJson},{...belegEntry,raw:Buffer.alloc(belegBytes.length,65)}])],
   ['oversized evidence',archive([{name:'dossier.json',raw:belegJson},{...belegEntry,size:20*1024*1024+1}])],
   ['unreferenced evidence',archive([base,belegEntry])]
  ]){const r=await p.evaluate(async a=>DOSSIER_PAKET_ZIP.pruefen(Uint8Array.from(a),['DE']),[...bytes]);assert.equal(r.ok,false,label);assert.ok(!Object.hasOwn(r,'belegdateien'),label);}
  const cases=[
   ['stored',archive([{...base,method:0}]),true],
   ['deflate',archive([base]),true],
   ['descriptor',archive([{...base,flags:0x808}]),true],
   ['images directory and manifest',archive([dir,imageJson,image,manifest]),true],
   ['images no explicit directory',archive([imageJson,image]),true],
   ['traversal',archive([{...base,name:'../dossier.json'}]),false],
   ['backslash',archive([imageJson,{...image,name:'bilder\\test.jpg'}]),false],
   ['case collision',archive([imageJson,image,{...image,name:'bilder/TEST.JPG'}]),false],
   ['duplicate',archive([base,base]),false],
   ['local name mismatch',archive([{...base,localName:'other.json'}]),false],
   ['encrypted',archive([{...base,flags:0x801}]),false],
   ['symlink',archive([{...base,attrs:0xa1ff0000}]),false],
   ['unknown compression',archive([{...base,method:99}]),false],
   ['unknown extra',archive([{...base,extra:[0x75,0x70,0,0]}]),false],
   ['local unknown extra',archive([{...base,localExtra:[0x75,0x70,0,0]}]),false],
   ['bad CRC',archive([{...base,crc:0}]),false],
   ['false output size',archive([{...base,raw:Buffer.alloc(200000,65),size:50}]),false],
   ['declared oversized',archive([{...base,size:1048577}]),false],
   ['entry count limit',archive(Array.from({length:66},(_,i)=>({...base,name:'file'+i+'.json'}))),false],
   ['directory mismatch',archive([{...dir,localName:'badxxx/'},imageJson,image]),false],
   ['overlap',archive([imageJson,{...image,offset:0}]),false],
   ['unreferenced',archive([base,image]),false],
   ['missing image',archive([imageJson]),false],
   ['manifest mismatch',archive([imageJson,image,{...manifest,raw:Buffer.from(manifest.raw.toString().replace(sha(jpeg),'0'.repeat(64)))}]),false],
   ['outer directory',archive([{...base,name:'package/dossier.json'}]),false],
   ['nested zip',archive([base,{name:'nested.zip',raw:archive([base])}]),false],
   ['prepended',Buffer.concat([Buffer.of(1),archive([base])]),false],
   ['appended',Buffer.concat([archive([base]),Buffer.of(1)]),false],
   ['truncated',archive([base]).subarray(0,-1),false]
  ];
  let plainIdentity=null,imageIdentity=null;
  for(const [name,b,valid] of cases){
   const result=await p.evaluate(async a=>DOSSIER_PAKET_ZIP.pruefen(Uint8Array.from(a),['DE']),[...b]);
   assert.equal(result.ok,valid,name+': '+(result.grund||''));
   if(valid){
    assert.equal(result.status,'zip-bytes-geprueft',name);
    assert.match(result.identitaet,/^[a-f0-9]{64}$/);
    if(name.startsWith('images')){if(imageIdentity===null)imageIdentity=result.identitaet;else assert.equal(result.identitaet,imageIdentity,'manifest and directory independent');}
    else{if(plainIdentity===null)plainIdentity=result.identitaet;else assert.equal(result.identitaet,plainIdentity,'compression and descriptor independent');}
    assert.deepEqual(result.vorschau.dossierposition,[52.52,13.405]);
    assert.equal(result.dateien.find(x=>x.pfad==='dossier.json').sha256,sha(name.startsWith('images')?withImage:raw));
    if(name.startsWith('images')){
     assert.equal(result.bilder[0].roh,'data:image/jpeg;base64,'+jpeg.toString('base64'));
     assert.equal(result.manifestGeprueft,name.includes('manifest'));
    }
   }else assert.ok(!Object.hasOwn(result,'paket')&&!Object.hasOwn(result,'bilder'),name+' no partial result');
  }
  assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
  console.log('UX1c-2: '+cases.length+' ZIP cases passed (native inflate, CRC, exact image/hash, ambiguous archives, bounded output)');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
