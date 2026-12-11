'use strict';
const E=require('../dossier-paket-belege'),P=require('../dossier-paket-struktur');
let n=0;const check=(x,m)=>{n++;if(!x)throw Error(m);};
const same=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m+' '+JSON.stringify(a));
const copy=x=>JSON.parse(JSON.stringify(x));
const t='2026-12-11T00:00:00Z',id='O-0010',other='P-0040',path='belege/beleg-001.bin',hash='a'.repeat(64);
const R={faelle:[{id:'F-001',titel:'Fall',frage:'Frage',zustand:'sammlung',erfasst:t,dossiers:[id],pins:['PIN-005']},{id:'F-002',titel:'Fremd',frage:'',zustand:'sammlung',erfasst:t,dossiers:[other]}],
 quellen:[{id:'Q-001',fall:'F-001',art:'Datei',herkunft:'Quelle',erfasst:t,notiz:'Notiz',aktuelleFassung:'V-001'},{id:'Q-002',fall:'F-001',art:'Text',herkunft:'Textquelle',erfasst:t,notiz:'',aktuelleFassung:'V-002'}],
 fassungen:[{id:'V-001',quelle:'Q-001',erfasst:t,dateiname:'Test.pdf',groesse:5,typ:'application/pdf',hash,anhang:'ANH-source'},{id:'V-002',quelle:'Q-002',erfasst:t,dateiname:null,groesse:4,typ:'text/plain',hash:null,anhang:false}],
 beobachtungen:[{id:'B-001',fassung:'V-001',erfasst:t,fundstelle:{typ:'Seite',wert:'2'},zitat:'Zitat',ereignis:null,dossiers:[id],pruefung:{nuetzlich:true,am:t,notiz:'Prüfung'}},{id:'B-002',fassung:'V-002',erfasst:t,fundstelle:null,zitat:'Text',ereignis:null,dossiers:[id]}],
 aussagen:[]};
const pr={recherche:R,zonen:[],gesperrt:[other]},pm=new Map([['PIN-005','p1']]),raw=JSON.stringify(pr);
const p=E.projektion(pr,id,pm);check(p.ok,p.grund);same(p.vorschau,{faelle:1,quellen:2,fassungen:2,beobachtungen:2,belegdateien:1},'scope');
same(p.belege[0].pins,['p1'],'pin remap');same(p.belege[0].quellen[0].aktuelleFassung,'v1','version remap');
same(p.belege[0].quellen[0].fassungen[0].beobachtungen[0].pruefung,R.beobachtungen[0].pruefung,'review metadata');
same(p.leseplan,[{pfad:path,art:'beleg-idb',bindung:{anhang:'ANH-source',dateiname:'Test.pdf',groesse:5,typ:'application/pdf',hash}}],'selected file read descriptor');
check(!JSON.stringify(p.belege).includes('ANH-source')&&!JSON.stringify(p.belege).includes(other)&&!JSON.stringify(p.belege).includes('Fremd'),'no local keys or foreign metadata');
const pack={format:P.FORMAT,v:1,dossier:{typ:'Organisation',name:'Beispiel',land:'DE'},kartenobjekte:[{id:'p1',art:'pin',name:'Pin',position:{breite:52,laenge:13}}],belege:p.belege};
const body=JSON.stringify(pack),options={modus:'zip',laender:['DE'],eintraege:[{pfad:'dossier.json',groesse:body.length+1},{pfad:path,groesse:5}]};
// One non-ASCII word (Prüfung) contributes one extra UTF-8 byte; use actual general count below.
const size=s=>Array.from(s).reduce((n,c)=>n+(c.codePointAt(0)<128?1:c.codePointAt(0)<2048?2:c.codePointAt(0)<65536?3:4),0);
options.eintraege[0].groesse=size(body);
const v=P.pruefen(body,options);check(v.ok,v.grund);same(v.inventar.belegreferenzen[0].hash,hash,'file hash metadata');
check(!P.pruefen(body,{modus:'json',laender:['DE']}).ok,'missing binary JSON');
check(!P.pruefen(body,{...options,eintraege:[options.eintraege[0]]}).ok,'missing attachment');
check(!P.pruefen(body,{...options,eintraege:[options.eintraege[0],{pfad:path,groesse:6}]}).ok,'wrong size');
for(const [label,mut] of [
 ['shared case',q=>q.recherche.faelle[0].dossiers.push(other)],
 ['shared obs',q=>q.recherche.beobachtungen[0].dossiers.push(other)],
 ['foreign pin',q=>q.recherche.faelle[0].pins.push('PIN-006')],
 ['dangling source',q=>q.recherche.fassungen[0].quelle='Q-999'],
 ['dangling current',q=>q.recherche.quellen[0].aktuelleFassung='V-999'],
 ['statement',q=>q.recherche.aussagen.push({fall:'F-001'})],
 ['external statement',q=>q.recherche.aussagen.push({fall:'F-002',stuetzend:[{beob:'B-001'}]})],
 ['zone ref',q=>q.zonen.push({unterlagen:['B-001']})],
 ['missing file',q=>q.recherche.fassungen[0].anhang=false],
 ['unknown provenance',q=>q.recherche.fassungen[0].importVon='V-020'],
 ['duplicate id',q=>q.recherche.fassungen.push(q.recherche.fassungen[0])]
]){const q=copy(pr);mut(q);const o=E.projektion(q,id,pm);check(!o.ok&&!Object.hasOwn(o,'leseplan')&&!Object.hasOwn(o,'belege'),label);}
for(const [label,mut] of [
 ['foreign pin',q=>q[0].pins=['PIN-005']],
 ['duplicate',q=>q[0].quellen[0].id='p1'],
 ['current cross source',q=>q[0].quellen[0].aktuelleFassung='v2'],
 ['path traversal',q=>q[0].quellen[0].fassungen[0].datei.pfad='belege/../x.pdf'],
 ['oversize',q=>q[0].quellen[0].fassungen[0].datei.groesse=E.MAX_DATEI+1],
 ['local key',q=>q[0].quellen[0].fassungen[0].datei.anhang='ANH-source'],
 ['bad hash',q=>q[0].quellen[0].fassungen[0].datei.hash='x'],
 ['unattached case',q=>{q[0].dossierbezug=false;q[0].pins=[];q[0].quellen=[];}]
]){const q=copy(p.belege);mut(q);check(!E.pruefen(q,['p1']).ok,label);}
for(const q of ['belege/CON.pdf','belege/a..pdf','belege/a.pdf\n','belege/a .pdf','belege/a\\b.pdf','belege/'+ 'a'.repeat(120)+'.longextension'])check(!E.dateiPfad(q),'bad path '+q);
check(E.dateiPfad('belege/Anlage 01.pdf'),'normal file path');
const textOnly=copy(p.belege);textOnly[0].quellen.shift();
const textPack={...pack,belege:textOnly};check(P.pruefen(JSON.stringify(textPack),{modus:'json',laender:['DE']}).ok,'text evidence JSON');
same(JSON.stringify(pr),raw,'source unchanged');
console.log('UX1d-3: '+n+' assertions passed (closed evidence scope, metadata, local refs, inventory, fail closed)');
