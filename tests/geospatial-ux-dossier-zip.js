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
   ['outer directory',archive([{...base,name:'package/dossier.json'}]),true],
   ['images outer directory',archive([{...dir,name:'package/'},{...dir,name:'package/bilder/'},{...imageJson,name:'package/dossier.json'},{...image,name:'package/'+image.name}]),true],
   ['mixed roots',archive([{...base,name:'package/dossier.json'},image]),false],
   ['two dossier roots',archive([base,{...base,name:'package/dossier.json'}]),false],
   ['nested outer folder',archive([{...base,name:'package/sub/dossier.json'}]),false],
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
  const stray='bilder/ShadowTerminal-test.zip';
  const strayResult=await p.evaluate(async a=>DOSSIER_PAKET_ZIP.pruefen(Uint8Array.from(a),['DE']),[...archive([imageJson,image,{name:stray,raw:archive([base])}])]);
  assert.equal(strayResult.ok,false);assert.ok(strayResult.grund.includes(stray),strayResult.grund);
  const extraResult=await p.evaluate(async a=>DOSSIER_PAKET_ZIP.pruefen(Uint8Array.from(a),['DE']),[...archive([imageJson,image,{name:'belege/test.txt',raw:Buffer.from('unused')}])]);
  assert.equal(extraResult.ok,false);assert.ok(extraResult.grund.includes('belege/test.txt'),extraResult.grund);
  const png=Buffer.from(await p.evaluate(async()=>{
   const c=document.createElement('canvas');c.width=19;c.height=13;c.getContext('2d').fillRect(0,0,19,13);
   return [...new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer())];
  }));
  const pngArchive=archive([imageJson,{...image,raw:png}]);
  const converted=await p.evaluate(async a=>DOSSIER_PAKET_ZIP.pruefen(Uint8Array.from(a),['DE']),[...pngArchive]);
  assert.equal(converted.ok,true,converted.grund);assert.equal(converted.bilder[0].quellformat,'png');assert.equal(converted.dateien.find(f=>f.pfad===image.name).sha256,sha(png));
  // UX2a: actual ZIP+JPEG+evidence bytes, actual IDB and common writer
  // on a separate local test origin. No live application publication.
  const txpage=await browser.newPage();
  txpage.on('pageerror',e=>errors.push(e.message));
  await txpage.route('https://dossier-import.invalid/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Dossier import</title>'}));
  await txpage.goto('https://dossier-import.invalid/');
  for(const f of ['karte-geometrie.js','karte-geometrie-profil.js','profil-zustand-validierung.js','profil-bild-codec.js','profil-bild-migration.js','profil-bild-koordinator.js','profil-bild-idb.js','profil-bild-start.js','profil-bild-schreiben.js','dossier-paket-karte.js','dossier-paket-belege.js','dossier-paket-referenzen.js','dossier-paket-struktur.js','dossier-paket-bytes.js','vendor/zipjs/zip-core.min.js','dossier-paket-zip.js','dossier-paket-reserve.js','dossier-paket-import.js','dossier-paket-projektion.js','dossier-paket-export.js'])
   await txpage.addScriptTag({path:path.join(__dirname,'..',f)});
  const combinedRaw=Buffer.from(JSON.stringify({...pack,bilder:[{art:'hauptbild',datei:image.name}],belege:[evidence]}));
  const combinedZip=archive([{name:'dossier.json',raw:combinedRaw},image,belegEntry]);
  // Checked-in user examples, not generated test substitutes.
  const fs=require('node:fs'),exampleRoot=path.join(__dirname,'..','beispiele','dossier');
  const exampleJson=fs.readFileSync(path.join(exampleRoot,'beispiel.json')),exampleZip=fs.readFileSync(path.join(exampleRoot,'beispiel.zip'));
  assert.equal(sha(exampleZip),'fc3e0dec1f1a17a1b56b3b8fe0192fb4e9ecb2af21e3c803ccd76e5e43296872');
  const tx=await txpage.evaluate(async({zip,expected,raw,jpeg,exampleJson,exampleZip})=>{
   const A=DOSSIER_PAKET_IMPORT,V=PROFIL_ZUSTAND_VALIDIERUNG,C=PROFIL_BILD_CODEC,I=PROFIL_BILD_IDB,K=PROFIL_BILD_KOORDINATOR.schluessel;
   const t='2026-12-11T00:00:00.000Z',sid='P-0017',sc={entitaeten:[{id:sid,typ:'Person'}],standard:{dossiers:[],verbindungen:[]},verbindungen:[],laender:{DE:'Deutschland'},missionen:[{legenden:[{id:'leg'}]}]};
   const st={version:5,idv:2,t0:t,ui:{modul:'dossier'},seq:{log:0,eigen:0,kante:0},agent:{status:'Aktiv',legende:'leg',checkin:{t},dokumente:{},notizen:'',einschraenkungen:''},log:[],dossiers:{eigene:[],eigeneKanten:[],auswahl:sid,entitaeten:{[sid]:{notizen:[],sichtungen:[]}}}};
   const pr={v:3,idv:2,eigene:[],eigeneKanten:[],daten:{},dossierDaten:{},pins:[],zonen:[],koord:{},gesperrt:[],bilder:{},galerie:{},aenderungen:{},seq:{eigen:0,kante:0,zone:0},recherche:{faelle:[],quellen:[],fassungen:[],beobachtungen:[],aussagen:[],seq:{fall:0,quelle:0,fassung:0,beobachtung:0,aussage:0}}};
   const vor={zustand:JSON.stringify(st),profil:JSON.stringify(pr)},map=new Map([[K.zustand,vor.zustand],[K.profil,vor.profil]]);
   let writes=0,failKey=null,allowed=true;
   const store={getItem:x=>map.get(x)??null,setItem(x,y){if(x===failKey){failKey=null;throw new DOMException('Quota','QuotaExceededError');}writes++;map.set(x,y);},removeItem(x){writes++;map.delete(x);}};
   const db=await I.oeffnen(indexedDB);db.close();
   const same=p=>map.get(K.zustand)===p.zustand&&map.get(K.profil)===p.profil&&!map.has(K.k5)&&!map.has(K.marker);
   const valid=(st,pr)=>V.gueltig(st,sc)&&V.v3BezuegeGueltig(pr)&&!!V.dateireferenzen([pr]);
   const actual=new Blob([Uint8Array.from(zip)],{type:'application/zip'});
   const args={vor,datei:actual,modus:'zip',scenario:sc,option:{zeit:t,register:'REG-12345678-00000001',akteur:{cn:'Fixture',fp:'fp'},ziele:new Map()},freigabe:()=>allowed,validieren:valid,kanonisch:()=>true};
   const noDB=async()=>!(await indexedDB.databases()).some(x=>x.name==='fieldterminal.recherche');
   let beforeConfirm=false;
   const cancelled=await A.ausfuehren(store,indexedDB,{...args,bestaetigen:async x=>{beforeConfirm=same(vor)&&writes===0&&await noDB()&&x.paket.dossier.name==='Beispiel Ö'&&x.dateien.length===3;return false;}});
   const cancel=!cancelled.ok&&beforeConfirm&&same(vor)&&writes===0&&await noDB();
   const revoked=await A.ausfuehren(store,indexedDB,{...args,bestaetigen:()=>{allowed=false;return true;}});
   const revoke=!revoked.ok&&same(vor)&&writes===0&&await noDB();allowed=true;
   let called=false;
   const rejected=await A.ausfuehren(store,indexedDB,{...args,kanonisch:()=>false,bestaetigen:()=>{called=true;return true;}});
   const dom=!rejected.ok&&!called&&same(vor)&&writes===0&&await noDB();
   const forged=await A.ausfuehren(store,indexedDB,{...args,datei:{ok:true,status:'bytes-geprueft'},bestaetigen:()=>true});
   const noForged=!forged.ok&&same(vor)&&writes===0;
   // Force the common primary transaction to roll back after both stores
   // have staged; the staged payload stays available but unreferenced.
   failKey=K.profil;
   const failed=await A.ausfuehren(store,indexedDB,{...args,bestaetigen:()=>true});
   const rollback=!failed.ok&&failKey===null&&same(vor);
   const readKeys=async()=>{
    const q=indexedDB.open('fieldterminal.recherche',1);
    const db=await new Promise((ok,no)=>{q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);});
    try{return await new Promise((ok,no)=>{const t=db.transaction('dateien','readonly'),r=t.objectStore('dateien').getAllKeys();t.oncomplete=()=>ok(r.result);t.onabort=()=>no(t.error);});}finally{db.close();}
   };
   const orphan=await readKeys();
   const retained=orphan.length===1;
   let previewStable=false;
   const imported=await A.ausfuehren(store,indexedDB,{...args,bestaetigen:x=>{previewStable=same(vor)&&x.vorschau.belegdateien===1&&x.vorschau.hauptbilder===1;x.paket.dossier.name='MUTATED';return true;}});
   if(!imported.ok)throw Error(imported.grund);
   const target=JSON.parse(imported.paar.profil),ts=JSON.parse(imported.paar.zustand),did=imported.umfang.dossier,ref=target.recherche.fassungen[0],keys=await readKeys();
   const db2=await I.oeffnen(indexedDB,undefined,{nurVorhanden:true});
   const image=(await I.bildLesen(db2,target.bilder[did])).roh;db2.close();
   const fileDB=await new Promise((ok,no)=>{const q=indexedDB.open('fieldterminal.recherche',1);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);});
   const blob=await new Promise((ok,no)=>{const t=fileDB.transaction('dateien','readonly'),q=t.objectStore('dateien').get(ref.anhang);t.oncomplete=()=>ok(q.result);t.onabort=()=>no(t.error);});fileDB.close();
   const commit=previewStable&&same(imported.paar)&&ts.dossiers.eigene[0].name==='Beispiel Ö'&&target.dossierImporte.eintraege.length===1&&ref.anhang!==orphan[0]&&keys.length===2&&keys.includes(orphan[0])&&image===jpeg&&ref.typ===blob.type&&JSON.stringify([...new Uint8Array(await blob.arrayBuffer())])===JSON.stringify(expected);
   const n=writes,dup=await A.ausfuehren(store,indexedDB,{...args,vor:imported.paar,bestaetigen:()=>{called=true;return true;}});
   const duplicate=JSON.stringify(dup)===JSON.stringify({ok:true,status:'bereits-importiert'})&&!called&&writes===n&&same(imported.paar)&&JSON.stringify(await readKeys())===JSON.stringify(keys);
   // A JSON-only package uses the same internal verification boundary.
   const json=await A.ausfuehren(store,indexedDB,{...args,vor:imported.paar,datei:new Blob([Uint8Array.from(raw)]),modus:'json',option:{...args.option,register:'REG-12345678-00000002'},bestaetigen:()=>true});
   const jsonCommit=json.ok&&same(json.paar)&&JSON.parse(json.paar.profil).dossierImporte.eintraege.length===2&&JSON.stringify(await readKeys())===JSON.stringify(keys);
   // Export actual persisted images and evidence, then independently read
   // the returned archive. Do not copy any orphan or local store key.
   const X=DOSSIER_PAKET_EXPORT,Z=DOSSIER_PAKET_ZIP;
   const snap=json.paar,oldWrites=writes;
   const opts={vor:snap,id:did,scenario:sc,freigabe:()=>allowed,validieren:valid,kanonisch:()=>true};
   let output=null,preview=null,reviewed=false,outputCount=0;
   const out=(b,x)=>{output=b;outputCount++;return true;};
   const cancelledEx=await X.ausfuehren(store,indexedDB,{...opts,bestaetigen:()=>false,ausgeben:out});
   const revokedEx=await X.ausfuehren(store,indexedDB,{...opts,bestaetigen:()=>{allowed=false;return true;},ausgeben:out});
   allowed=true;
   const noOutput=!cancelledEx.ok&&!revokedEx.ok&&outputCount===0&&writes===oldWrites&&same(snap);
   const ex=await X.ausfuehren(store,indexedDB,{...opts,bestaetigen:async(x,files)=>{
    preview=x;reviewed=files.length===2&&files.every(f=>f.blob instanceof Blob)&&x.manifestGeprueft&&x.modus==='zip';
    x.paket.dossier.name='MUTATED';files.length=0;return true;
   },ausgeben:out});
   if(!ex.ok)throw Error(ex.grund);
   const z=await Z.pruefen(new Uint8Array(await output.arrayBuffer()),['DE']);
   const exportZip=reviewed&&z.ok&&z.manifestGeprueft&&z.identitaet===ex.umfang.identitaet&&z.paket.dossier.name==='Beispiel Ö'&&
    z.bilder[0].roh===jpeg&&JSON.stringify([...z.belegdateien[0].bytes])===JSON.stringify(expected)&&
    !JSON.stringify(z.paket).includes(ref.anhang)&&!JSON.stringify(z.paket).includes(orphan[0])&&same(snap)&&writes===oldWrites&&JSON.stringify(await readKeys())===JSON.stringify(keys);
   const jsonId=json.umfang.dossier;
   const exJson=await X.ausfuehren(store,indexedDB,{...opts,id:jsonId,bestaetigen:x=>x.modus==='json',ausgeben:out});
   const exportJson=exJson.ok&&output.type==='application/json'&&JSON.parse(await output.text()).dossier.name==='Beispiel Ö'&&same(snap)&&writes===oldWrites;
   // Actual wrong byte content with unchanged size and MIME. Never deliver
   // a partial package even though the source metadata is still valid.
   const corruptDB=await new Promise((ok,no)=>{const q=indexedDB.open('fieldterminal.recherche',1);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);});
   const mutate=b=>new Promise((ok,no)=>{const t=corruptDB.transaction('dateien','readwrite');t.objectStore('dateien').put(b,ref.anhang);t.oncomplete=ok;t.onabort=()=>no(t.error);});
   await mutate(new Blob([new Uint8Array(expected.length).fill(65)],{type:ref.typ}));
   const oldOutputs=outputCount;
   const corrupt=await X.ausfuehren(store,indexedDB,{...opts,bestaetigen:()=>true,ausgeben:out});
   await mutate(blob);corruptDB.close();
   const corruptDenied=!corrupt.ok&&outputCount===oldOutputs&&same(snap)&&writes===oldWrites;
   const lockedProfile=JSON.parse(snap.profil);lockedProfile.gesperrt.push(did);
   const locked={...snap,profil:JSON.stringify(lockedProfile)};map.set(K.profil,locked.profil);
   const blocked=await X.ausfuehren(store,indexedDB,{...opts,vor:locked,bestaetigen:()=>true,ausgeben:out});
   map.set(K.profil,snap.profil);
   const lockedDenied=!blocked.ok&&outputCount===oldOutputs&&same(snap);
   const standardScenario={...sc,entitaeten:[{id:sid,typ:'Person',land:'DE',name:'Standardbild',bild:'bilder/test.jpg'}]};
   let requested=null;
   const standardOpts={...opts,id:sid,scenario:standardScenario,bestaetigen:()=>true,ausgeben:out};
   const noReader=await X.ausfuehren(store,indexedDB,standardOpts);
   const noReaderDenied=!noReader.ok&&outputCount===oldOutputs;
   const standard=await X.ausfuehren(store,indexedDB,{...standardOpts,standardbild:(p,gate)=>{
     requested=p;return gate()?Uint8Array.from(atob(jpeg.slice(23)),c=>c.charCodeAt(0)):null;
   }});
   const standardRead=standard.ok&&requested==='bilder/test.jpg'&&
    (await Z.pruefen(new Uint8Array(await output.arrayBuffer()),['DE'])).bilder[0].roh===jpeg&&same(snap)&&writes===oldWrites;
   // Both examples travel through the actual byte verifier, writer and
   // export adapter. Compare graph semantics and original payload bytes,
   // not package identity (new local provenance is expected on export).
   const demoJson=await DOSSIER_PAKET_BYTES.pruefen([{pfad:'dossier.json',bytes:Uint8Array.from(exampleJson)}],{modus:'json',laender:['DE']});
   const demoZip=await Z.pruefen(Uint8Array.from(exampleZip),['DE']);
   if(!demoJson.ok||!demoZip.ok)throw Error(demoJson.grund||demoZip.grund);
   let demoPair=snap,exampleRoundtrip=true;
   for(const [idx,demo,bytes,modus] of [[3,demoJson,exampleJson,'json'],[4,demoZip,exampleZip,'zip']]){
    const a={...args,vor:demoPair,datei:new Blob([Uint8Array.from(bytes)]),modus,option:{...args.option,register:'REG-12345678-0000000'+idx}};
    const before=demoPair,im=await A.ausfuehren(store,indexedDB,{...a,bestaetigen:(v,files)=>same(before)&&v.paket.dossier.name===demo.paket.dossier.name&&files.length===(modus==='zip'?3:0)});
    if(!im.ok)throw Error(im.grund);
    demoPair=im.paar;
    const id=im.umfang.dossier,pp=JSON.parse(demoPair.profil),ss=JSON.parse(demoPair.zustand),dd=ss.dossiers.entitaeten[id];
    exampleRoundtrip=exampleRoundtrip&&same(demoPair)&&JSON.stringify(pp.koord[id])==='[52.52,13.405]'&&dd.notizen.some(n=>n.text==='Fiktive Testnotiz');
    const cnt=pp.pins.filter(p=>p.dossier===id).length;
    if(modus==='zip'){
     const pin=pp.pins.find(p=>p.dossier===id),si=dd.sichtungen[0],zone=pp.zonen.find(z=>z.dossier===id);
     const f=pp.recherche.faelle.find(f=>f.dossiers.includes(id)),obs=pp.recherche.beobachtungen.find(b=>b.dossiers.includes(id));
     exampleRoundtrip=exampleRoundtrip&&cnt===1&&pin.sichtung===si.id&&si.pin===pin.id&&si.zone===zone.id&&zone.unterlagen.includes(obs.id)&&f.pins.includes(pin.id)&&dd.kurzlage.includes('data-unterlage="'+obs.id+'"')&&pp.galerie[id].length===1;
    }else exampleRoundtrip=exampleRoundtrip&&cnt===0;
    const count=writes,dup=await A.ausfuehren(store,indexedDB,{...a,vor:demoPair,bestaetigen:()=>{throw Error('Duplicate confirmation');}});
    exampleRoundtrip=exampleRoundtrip&&dup.ok&&dup.status==='bereits-importiert'&&same(demoPair)&&writes===count;
    const ex=await X.ausfuehren(store,indexedDB,{...opts,vor:demoPair,id,bestaetigen:()=>true,ausgeben:out});
    if(!ex.ok)throw Error(ex.grund);
    const rb=new Uint8Array(await output.arrayBuffer());
    const reread=modus==='zip'?await Z.pruefen(rb,['DE']):await DOSSIER_PAKET_BYTES.pruefen([{pfad:'dossier.json',bytes:rb}],{modus:'json',laender:['DE']});
    if(!reread.ok)throw Error(reread.grund);
    exampleRoundtrip=exampleRoundtrip&&same(demoPair)&&writes===count&&reread.paket.dossier.name===demo.paket.dossier.name&&JSON.stringify(reread.paket.dossier.position)===JSON.stringify(demo.paket.dossier.position);
    if(modus==='zip'){
     const images=q=>q.bilder.map(b=>b.roh).sort(),p=reread.paket;
     exampleRoundtrip=exampleRoundtrip&&reread.manifestGeprueft&&JSON.stringify(images(reread))===JSON.stringify(images(demoZip))&&reread.belegdateien[0].sha256===demoZip.belegdateien[0].sha256&&p.kartenobjekte.length===1&&p.sichtungen.length===1&&p.zonen.length===1&&p.sichtungen[0].pin===p.kartenobjekte[0].id&&p.kartenobjekte[0].sichtung===p.sichtungen[0].id&&p.sichtungen[0].zone===p.zonen[0].id;
    }
   }
   return {cancel,revoke,dom,noForged,rollback,retained,commit,duplicate,jsonCommit,noOutput,exportZip,exportJson,corruptDenied,lockedDenied,noReaderDenied,standardRead,exampleRoundtrip};
  },{zip:[...combinedZip],expected:[...belegBytes],raw:[...raw],jpeg:'data:image/jpeg;base64,'+jpeg.toString('base64'),exampleJson:[...exampleJson],exampleZip:[...exampleZip]});
  assert.deepEqual(tx,{cancel:true,revoke:true,dom:true,noForged:true,rollback:true,retained:true,commit:true,duplicate:true,jsonCommit:true,noOutput:true,exportZip:true,exportJson:true,corruptDenied:true,lockedDenied:true,noReaderDenied:true,standardRead:true,exampleRoundtrip:true});
  await txpage.close();
  assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
  console.log('UX1c-2: '+cases.length+' ZIP cases passed (native inflate, CRC, exact image/hash, ambiguous archives, bounded output)');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
