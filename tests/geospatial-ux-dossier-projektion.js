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
x.paket.dossier.aliase[0]='changed';same(JSON.stringify(raw),before,'raw pair unchanged');same(e.aliase,['A'],'no alias to input');
console.log('UX1d-2: '+n+' assertions passed (detached projection, metadata, scope barriers, selected image inventory)');
