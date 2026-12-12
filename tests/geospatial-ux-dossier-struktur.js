'use strict';
const P=require('../dossier-paket-struktur');
let n=0;const ok=(x,m)=>{n++;if(!x)throw Error(m);};
const same=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),m),clone=x=>JSON.parse(JSON.stringify(x));
const t='2026-12-10T12:00:00Z',base={format:P.FORMAT,v:1,dossier:{typ:'Organisation',name:'Beispiel Ö',land:'DE',aliase:['A'],beschreibung:'Text',eckdaten:['Datum'],kurzlage:'',notizen:[{text:'Hinweis'},{text:'Alt',t}],position:{breite:52.52,laenge:13.405}},kartenobjekte:[{id:'p1',art:'pin',name:'Marker',position:{breite:52.52,laenge:13.405},sichtung:'s1'}],sichtungen:[{id:'s1',t,ort:'Ort',text:'Hinweis',pin:'p1'}]};
const json={modus:'json',laender:['DE','AT']},raw=JSON.stringify(base);
const bytes=s=>{let n=0;for(const c of s){const x=c.codePointAt(0);n+=x<128?1:x<2048?2:x<65536?3:4;}return n;};
const a=P.pruefen(raw,json);ok(a.ok&&a.status==='struktur-geprueft','JSON');same(a.vorschau.dossierposition,[52.52,13.405],'position');same(a.vorschau.gekoppelt,1,'linked graph');same(a.vorschau.notizen,2,'notes');
same(a.paket,base,'content preserved');ok(!Object.hasOwn(a.paket.dossier.notizen[0],'t'),'no invented historical time');
const z=clone(base);z.bilder=[{art:'hauptbild',datei:'bilder/profil.jpg'},{art:'galerie',datei:'bilder/aufnahme-01.jpeg',text:'Beschreibung',t}];
const zr=JSON.stringify(z),entries=[{pfad:'dossier.json',groesse:bytes(zr)},{pfad:'bilder/profil.jpg',groesse:1000},{pfad:'bilder/aufnahme-01.jpeg',groesse:1001}];
const zip={modus:'zip',laender:['DE','AT'],eintraege:entries};
const b=P.pruefen(zr,zip);ok(b.ok,'ZIP structure');same(b.vorschau.hauptbilder,1,'head image');same(b.vorschau.galeriebilder,1,'gallery');same(b.inventar.referenzen,['bilder/aufnahme-01.jpeg','bilder/profil.jpg'],'refs');same(b.inventar.bytes,bytes(zr)+2001,'bytes');
ok(!P.pruefen(zr,json).ok,'JSON cannot contain files');
const original=JSON.stringify(zip);b.paket.bilder[0].datei='changed';same(JSON.stringify(zip),original,'inventory not mutated');
for(const [i,change] of [
 x=>x.v=2,x=>x.format='fieldterminal-fallpaket',x=>x.extra=true,x=>x.dossier.typ='Sache',x=>x.dossier.land='ZZ',
 x=>x.dossier.name=' ',x=>x.dossier.name='x'.repeat(201),x=>x.dossier.aliase=[1],x=>x.dossier.notizen=[{text:'',t}],
 x=>x.dossier.notizen[0].t='2026-02-30T12:00:00Z',x=>x.dossier.position.breite=91,x=>delete x.sichtungen[0].pin,
 x=>x.belege=[{}],x=>x.dateien=[{}],x=>x.beziehungen=[{}],x=>x.dossier.id='P-0001',x=>x.dossier.beschreibung='\0'
].entries()){const q=clone(base);change(q);ok(!P.pruefen(JSON.stringify(q),json).ok,'invalid metadata '+i);}
for(const [i,s] of ['{"format":"x","format":"y"}','{"x":1,"\\u0078":2}','{"__proto__":{}}',
 '{"a":{"constructor":{}}}','{"a":1e999}','{"a":"\\ud800"}','['.repeat(34)+'0'+']'.repeat(34),
 ' '.repeat(P.MAX_JSON+1),raw.replace('"name":"Beispiel Ö"','"name":"X","name":"Beispiel Ö"'),
 raw.replace('"breite":52.52','"breite":0,"\\u0062reite":52.52')].entries())ok(!P.pruefen(s,json).ok,'strict JSON '+i);
for(const [i,change] of [
 x=>x.pop(),x=>x.push({pfad:'bilder/PROFIL.JPG',groesse:1000}),x=>x.push({pfad:'bilder/profil.jpg',groesse:1000}),
 x=>x.push({pfad:'bilder/extra.jpg',groesse:1000}),x=>x[0].groesse++,x=>x[1].groesse=P.MAX_SOURCE_IMAGE+1,x=>x[1].groesse=0,
 x=>x[1].pfad='../profil.jpg',x=>x[1].pfad='bilder/../profil.jpg',x=>x[1].pfad='bilder\\profil.jpg',
 x=>x[1].pfad='C:/profil.jpg',x=>x[1].pfad='bilder/CON.jpg',x=>x[1].pfad='bilder/profil.jpg.exe',x=>x[1].pfad='bilder/sub/profil.jpg',
 x=>x[1].groesse=1.5,x=>x[1].extra=true
].entries()){const q=clone(zip);change(q.eintraege);ok(!P.pruefen(zr,q).ok,'bad inventory '+i);}
for(const [i,change] of [x=>x.bilder[0].art='galerie2',x=>x.bilder[1].art='hauptbild',x=>x.bilder[0].text='x',
 x=>x.bilder[0].datei='bilder/a.svg',x=>x.bilder[1].text='x'.repeat(201),x=>x.bilder[1].t='unbekannt'].entries()){
 const q=clone(z);change(q);const raw=JSON.stringify(q),e=clone(zip);e.eintraege[0].groesse=bytes(raw);
 ok(!P.pruefen(raw,e).ok,'bad image metadata '+i);
}
const manifest={format:'shadow-terminal-dossiermanifest',v:1,dateien:entries.map(x=>({...x,sha256:'a'.repeat(64)}))};
const mr=JSON.stringify(manifest),inv=entries.concat([{pfad:'manifest.json',groesse:bytes(mr)}]);
const m=P.manifestPruefen(mr,inv);ok(m.ok&&m.status==='manifest-struktur-geprueft','manifest structural only');
ok(P.pruefen(zr,{...zip,eintraege:inv}).inventar.manifest,'manifest recognized not verified');
for(const [i,change] of [x=>x.dateien.pop(),x=>x.dateien[0].groesse++,x=>x.dateien[0].sha256='bad',
 x=>x.dateien.push(clone(x.dateien[0])),x=>x.dateien[0].pfad='manifest.json',x=>x.v=2].entries()){
 const q=clone(manifest);change(q);const s=JSON.stringify(q),e=clone(inv);e.at(-1).groesse=bytes(s);
 ok(!P.manifestPruefen(s,e).ok,'bad manifest '+i);
}
console.log('UX1b: '+n+' assertions passed (strict JSON, attachment inventory, map graph, manifest structure)');

/* UX4 follow-up: a single preflight reports independent generator errors.
 * Synthetic data only. No user dossier copied into the repository. */
const bad=clone(base);
bad.kartenobjekte[0].name='x'.repeat(75);
bad.kartenobjekte.push({id:'p2',art:'pin',name:'y'.repeat(85),position:{breite:52.52,laenge:13.405},sichtung:null});
bad.sichtungen[0].t='2022-00-00T00:00:00Z';
bad.bilder=[{art:'hauptbild',datei:'bilder/profil.jpg',text:'not allowed'}];
const makeSource=(i)=>({id:'f'+i,titel:'Test',frage:'',zustand:'sammlung',erfasst:t,dossierbezug:true,pins:[],quellen:[{id:'q'+i,art:'Web',herkunft:'Example',erfasst:t,notiz:'',aktuelleFassung:'v1',fassungen:[{id:'v1',erfasst:t,datei:{pfad:'belege/test'+i+'.txt',dateiname:'test'+i+'.txt',typ:'text/plain'},beobachtungen:[]}]}]});
bad.belege=[makeSource(1),makeSource(2)];
const br=JSON.stringify(bad),bi={modus:'zip',laender:['DE'],eintraege:[{pfad:'dossier.json',groesse:bytes(br)}]};
const rejected=P.pruefen(br,bi);
ok(!rejected.ok&&!Object.hasOwn(rejected,'paket'),'diagnosis never admits partial data');
for(const field of ['kartenobjekte[0].name','kartenobjekte[1].name','sichtungen[0].t','bilder[0].text','belege[0].quellen[0].art','belege[1].quellen[0].fassungen[0].id','bilder[0].datei','belege[0].quellen[0].fassungen[0].datei.pfad'])
 ok(rejected.fehler.some(e=>e.pfad===field),'diagnostic '+field);
ok(rejected.hinweise.length===1,'optional null reported');
const clean=clone(base);clean.kartenobjekte.push({id:'p2',art:'pin',name:'Punkt',position:{breite:0,laenge:0},sichtung:null});
clean.sichtungen.push({id:'s2',t,ort:'Ort',text:'Test',pin:null,zone:null});
const good=P.pruefen(JSON.stringify(clean),json);
ok(good.ok&&good.hinweise.length===3,'optional null accepted with notices');
ok(!Object.hasOwn(good.paket.kartenobjekte[1],'sichtung')&&!Object.hasOwn(good.paket.sichtungen[1],'pin')&&!Object.hasOwn(good.paket.sichtungen[1],'zone'),'links normalized only');
const broken=clone(base);broken.kartenobjekte[0].sichtung=null;
ok(!P.pruefen(JSON.stringify(broken),json).ok,'null never repairs nonreciprocal reference');
for(const mutate of [x=>x.sichtungen[0].t=null,x=>x.kartenobjekte[0].name=null,x=>x.kartenobjekte[0].t=null,x=>x.dossier.position=null,x=>x.kartenobjekte[0].unknown=null]){
 const q=clone(base);mutate(q);ok(!P.pruefen(JSON.stringify(q),json).ok,'other null rejected');
}
ok(!P.pruefen('{"format":"x","format":"y"}',json).ok,'duplicate JSON remains rejected');
console.log('UX4 diagnosis: '+n+' cumulative assertions passed');

for(const suffix of ['jpg','jpeg','png','webp'])ok(P.dateiLimit('bilder/aufnahme.'+suffix)===P.MAX_SOURCE_IMAGE,'image source path '+suffix);
ok(P.dateiLimit('bilder/aufnahme.svg')<0,'SVG excluded');
console.log('UX4 image paths: '+n+' cumulative assertions passed');
