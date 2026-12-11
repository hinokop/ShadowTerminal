'use strict';
const X=require('../dossier-paket-projektion');
let n=0;const check=(x,m)=>{n++;if(!x)throw Error(m);};
const same=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m+' '+JSON.stringify(a));
const t='2026-12-11T00:00:00Z',id='P-0021',e={id,typ:'Person',name:'Beispiel',land:'DE',rolle:'Beschreibung',aliase:['A'],eckdaten:['Datum'],bedrohung:{stufe:2,begruendung:'Notiz'},eigen:true,bild:null,reg:'ohne',nachtraege:[]};
const S={entitaeten:[{...e,id:'P-0004',name:'Standard',eigen:false,bild:'bilder/p-9051.jpg'}],standard:{dossiers:[],verbindungen:[]},verbindungen:[],laender:{DE:'Deutschland'},karte:{koord:{'P-0004':[52,13]}}};
const d={status:'relevant',statusAm:t,notizen:[{id:'DN-007',text:'Notiz',t}],sichtungen:[{id:'SI-012',uid:'aabbccddeeff',t,ort:'Ort',text:'Sichtung',pin:'PIN-005'}],reg:'REG-12345678-ABCDEF00',kurzlage:'<b>Text</b><br>Zeile',durch:{cn:'A',fp:'B'},aktualisiert:t};
const st={version:5,dossiers:{eigene:[e],entitaeten:{[id]:d,'P-0004':{status:null,notizen:[]}},eigeneKanten:[]}};
const pr={v:1,gesperrt:[],aenderungen:{},koord:{[id]:[52.521234567,13.405]},bilder:{[id]:'data:image/jpeg;base64,YQ=='},galerie:{[id]:[{id:'G-001',bild:'data:image/jpeg;base64,Yg==',t,text:'Foto'}]},pins:[{id:'PIN-005',dossier:id,name:'Pin',ll:[52,13],sichtung:'SI-012',t}],zonen:[],recherche:{faelle:[],beobachtungen:[]}};
const raw={zustand:JSON.stringify(st),profil:JSON.stringify(pr)},before=JSON.stringify(raw);
const run=(p=pr,s=st,i=id,sc=S)=>X.planen({zustand:JSON.stringify(s),profil:JSON.stringify(p)},i,sc);
const x=run();check(x.ok,x.grund);same(x.status,'projektion-teilplan','not export');
same(x.paket.dossier.position,{breite:52.521234567,laenge:13.405},'coordinates');
same(x.paket.dossier.herkunft,{quellkennung:id,register:d.reg,aktualisiert:t,durch:d.durch},'source metadata');
same(x.paket.dossier.status,'relevant','status');same(x.paket.dossier.kurzlage,d.kurzlage,'rich text');
same(x.paket.kartenobjekte[0].sichtung,'s1','pin link');same(x.paket.sichtungen[0].pin,'p1','sighting link');
same(x.paket.dossier.notizen,[{text:'Notiz',t}],'note time');
same(x.leseplan,[{pfad:'bilder/profil.jpg',art:'bild-roh',roh:pr.bilder[id]},{pfad:'bilder/aufnahme-01.jpg',art:'bild-roh',roh:pr.galerie[id][0].bild}],'selected bytes only');
const y=run({...pr,aenderungen:{'P-0004':{name:'Geändert'}}},st,'P-0004');check(y.ok,y.grund);same(y.paket.dossier.name,'Geändert','snapshot override');same(y.paket.dossier.position,{breite:52,laenge:13},'scenario position');same(y.leseplan,[{pfad:'bilder/profil.jpg',art:'lokales-standardbild',pfadQuelle:'bilder/p-9051.jpg'}],'local standard image');
const z=run({...pr,karteBlanko:true},st,'P-0004');check(z.ok,z.grund);check(!Object.hasOwn(z.paket.dossier,'position'),'blank map respected');
for(const [label,mut] of [
 ['locked',p=>p.gesperrt=[id]],['zone',p=>p.zonen=[{dossier:id}]],['evidence',p=>p.recherche.beobachtungen=[{dossiers:[id]}]],['case pin',p=>p.recherche.faelle=[{pins:['PIN-005']}]],['case dossier',p=>p.recherche.faelle=[{dossiers:[id]}]],['pin missing',p=>p.pins=[]],['foreign pair',p=>p.pins[0].dossier='P-0004'],['unknown pin data',p=>p.pins[0].extra=true],['gallery metadata',p=>p.galerie[id][0].importVon='G-005']
]){const p=JSON.parse(raw.profil);mut(p);const q=run(p);check(!q.ok&&!Object.hasOwn(q,'paket')&&!Object.hasOwn(q,'leseplan'),label);}
for(const html of ['<script>x</script>','<b onclick="x">x</b>','<span data-unterlage="B-001">B</span>','<b>x</i>']){
 const s=JSON.parse(raw.zustand);s.dossiers.entitaeten[id].kurzlage=html;check(!run(pr,s).ok,'unsafe/unsupported HTML');
}
const s=JSON.parse(raw.zustand);s.dossiers.eigeneKanten.push({von:id,nach:'P-0004'});check(!run(pr,s).ok,'relationship blocked');
const p3=JSON.parse(raw.profil);p3.v=3;const ref={typ:'jpeg-data-url',id:'B1-'+'a'.repeat(64),v:1,laenge:30,hash:'a'.repeat(64)};
p3.bilder[id]=ref;p3.galerie[id][0].bild=ref;const v3=run(p3);check(v3.ok,v3.grund);same(v3.leseplan[0].ref,ref,'v3 read descriptor');
p3.bilder[id]={...ref,hash:'b'.repeat(64)};check(!run(p3).ok,'mismatched image ref');
// Full projection must not merely validate independently: it must carry
// the same evidence IDs into both directly and indirectly bound zones.
const cp=JSON.parse(raw.profil),cs=JSON.parse(raw.zustand);
cp.recherche={faelle:[{id:'F-001',titel:'Fall',frage:'',zustand:'sammlung',erfasst:t,dossiers:[id],pins:['PIN-005']}],
 quellen:[{id:'Q-001',fall:'F-001',art:'Text',herkunft:'',notiz:'',erfasst:t,aktuelleFassung:'V-001'}],
 fassungen:[{id:'V-001',quelle:'Q-001',erfasst:t,dateiname:null,groesse:1,typ:'text/plain',hash:null,anhang:false}],
 beobachtungen:[{id:'B-001',fassung:'V-001',erfasst:t,fundstelle:null,zitat:'X',ereignis:null,dossiers:[id]}],aussagen:[]};
cp.zonen=[{id:'ZO-001',name:'Direkt',ll:[52,13],r:100,dossier:id,unterlagen:['B-001']},{id:'ZO-002',name:'Indirekt',ll:[52,13],r:200,unterlagen:['B-001']}];
cs.dossiers.eigeneKanten=[{id:'V-E1',von:'P-0004',nach:id,typ:'Kontakt',richtung:'gerichtet',bewertung:'B2',quelle:'Angabe',t}];
const combined=run(cp,cs);check(combined.ok,combined.grund);
same(combined.paket.zonen.map(z=>z.unterlagen),[['b1'],['b1']],'zone evidence binding across modules');
same(combined.paket.zonen.map(z=>z.dossierbezug),[true,false],'distinct zone ownership');
same(combined.paket.beziehungen[0].bezug,'nach','incoming relationship direction');
same(combined.paket.beziehungen[0].ziel.quellkennung,'P-0004','minimal relationship source');
cp.gesperrt=['P-0004'];check(!run(cp,cs).ok,'locked related dossier');
cp.gesperrt=[];cp.zonen[1].unterlagen.push('B-999');check(!run(cp,cs).ok,'unresolved indirect zone');
x.paket.dossier.aliase[0]='changed';same(JSON.stringify(raw),before,'raw pair unchanged');same(e.aliase,['A'],'no alias to input');
console.log('UX1d-2: '+n+' assertions passed (detached projection, metadata, scope barriers, selected image inventory)');

/* Shared projection derives known IDs from the actual detached scenario. */
const shared=JSON.parse(JSON.stringify(cp));shared.zonen=[];shared.gesperrt=[];
shared.recherche.faelle[0].dossiers.push('P-0004');
shared.recherche.beobachtungen[0].dossiers.push('P-0004');
const sx={gemeinsam:[{fall:'F-001',falltext:true,beobachtungen:['B-001'],fassungen:['V-001'],aussagen:[]}]};
const sp=()=>X.planen({zustand:JSON.stringify(st),profil:JSON.stringify(shared)},id,S,sx);
check(!run(shared).ok,'default shared projection refused');
const shx=sp();check(shx.ok,shx.grund);same(shx.paket.belege[0].ausschnitt,true,'shared marker at package boundary');
same(shx.teilumfang[0].ausgelasseneDossierbezuege,1,'scope available for local confirmation');
check(!JSON.stringify(shx.paket.belege).includes('P-0004'),'no foreign structured identity');
shared.gesperrt.push('P-0004');check(!sp().ok,'locked shared case not exported');
console.log('UX1d-6c: '+n+' total projection assertions passed');

/* UX1d-6d: combined source projection for canonical reference and zone. */
const zPr=JSON.parse(JSON.stringify(cp)),zSt=JSON.parse(JSON.stringify(cs));zPr.gesperrt=[];
zPr.zonen=[{id:'ZO-007',name:'Historischer Kontext',ll:[52,13],r:100}];
zSt.dossiers.entitaeten[id].sichtungen[0].zone='ZO-007';
zSt.dossiers.entitaeten[id].kurzlage='<b>Text</b> <span data-unterlage="B-001" contenteditable="false" class="kl-verweis">[B-001]</span> [B-001]';
const zr=run(zPr,zSt);check(zr.ok,zr.grund);
same(zr.paket.sichtungen[0].zone,'z1','portable sighting zone');same(zr.paket.zonen[0].dossierbezug,false,'no invented ownership');
same(zr.paket.zonen[0].unterlagen,[],'no invented zone evidence');
same(zr.paket.dossier.kurzlageFormat,'html-belege','reference-bearing format');
same(zr.paket.dossier.kurzlage,'<b>Text</b> <span data-beleg="b1">[b1]</span> [B-001]','only canonical token remapped, prose unchanged');
same(zr.vorschau.kurzlageBelege,1,'reference count');
const zBad=JSON.parse(JSON.stringify(zSt));zBad.dossiers.entitaeten[id].sichtungen[0].zone='ZN-001';check(!run(zPr,zBad).ok,'mission zone not misbound');
zBad.dossiers.entitaeten[id].sichtungen[0].zone='ZO-999';check(!run(zPr,zBad).ok,'dangling zone not discarded');
const zOther=JSON.parse(JSON.stringify(zPr));zOther.zonen[0].dossier='P-0004';check(!run(zOther,zSt).ok,'foreign zone refused');
const zShared=JSON.parse(JSON.stringify(zSt));zShared.dossiers.entitaeten['P-0004'].sichtungen=[{zone:'ZO-007'}];check(!run(zPr,zShared).ok,'shared sighting zone refused');
const zRef=JSON.parse(JSON.stringify(zSt));zRef.dossiers.entitaeten[id].kurzlage=zRef.dossiers.entitaeten[id].kurzlage.replaceAll('B-001','B-999');check(!run(zPr,zRef).ok,'dangling B reference refused');
const zUnbound=JSON.parse(JSON.stringify(zPr));zUnbound.recherche.beobachtungen[0].dossiers=[];check(!run(zUnbound,zSt).ok,'unbound B refused');
console.log('UX1d-6d: '+n+' total projection assertions passed');
