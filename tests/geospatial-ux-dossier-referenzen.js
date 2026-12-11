'use strict';
const R=require('../dossier-paket-referenzen'),P=require('../dossier-paket-struktur'),G=require('../karte-geometrie');
let n=0;const check=(x,m)=>{n++;if(!x)throw Error(m);};
const same=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m+' '+JSON.stringify(a));
const copy=x=>JSON.parse(JSON.stringify(x));
const t='2026-12-11T00:00:00Z',id='P-0021',other='O-0008';
const target={id:other,typ:'Organisation',name:'Beispiel',land:'DE',rolle:'Nicht übertragen'};
const edge={id:'V-E1',von:id,nach:other,typ:'Kontakt',richtung:'gerichtet',bewertung:'B2',quelle:'Angabe',t,mission:'STD'};
const pr={gesperrt:[],aenderungen:{},zonen:[
 {id:'ZO-003',name:'Kreis',ll:[52.5201234567,13.405],r:123.4,dossier:id,unterlagen:['B-001'],t,stand:t,standBemerkung:'Stand',notiz:'Notiz'},
 {id:'ZO-004',name:'Rechteck',ll:[52.51,13.41],geometrie:{v:1,typ:'rechteck',ecken:[[52.5,13.4],[52.52,13.42]]},dossier:id,unterlagen:[]},
 {id:'ZO-005',name:'Polygon',ll:[52.51,13.41],geometrie:{v:1,typ:'polygon',punkte:[[52.5,13.4],[52.5,13.42],[52.52,13.41]]},unterlagen:['B-001']},
 {id:'ZO-006',name:'Fremd',ll:[52,13],r:100,dossier:other}
]};
const bm=new Map([['B-001','b1']]);
const belege=[{id:'f1',titel:'Fall',frage:'',zustand:'sammlung',erfasst:t,dossierbezug:true,pins:[],quellen:[{id:'q1',art:'Text',herkunft:'',notiz:'',erfasst:t,aktuelleFassung:'v1',fassungen:[{id:'v1',erfasst:t,textgroesse:1,beobachtungen:[{id:'b1',erfasst:t,fundstelle:null,zitat:'X'}]}]}]}];
const raw=JSON.stringify(pr);
const p=R.projektion(pr,id,[edge],[target],bm);check(p.ok,p.grund);
same(p.zonen.length,3,'selected zones only');same(p.zonen[0].form,{typ:'kreis',position:{breite:52.5201234567,laenge:13.405},radius:123.4},'legacy circle exact');
same(p.zonen[0].unterlagen,['b1'],'evidence remap');same(p.zonen[2].dossierbezug,false,'indirect zone ownership');
same(p.beziehungen[0].ziel,{id:'ziel1',typ:'Organisation',name:'Beispiel',land:'DE',quellkennung:other},'minimal target');
check(!JSON.stringify(p.beziehungen).includes('Nicht übertragen'),'no foreign profile');
const packet={format:P.FORMAT,v:1,dossier:{typ:'Person',name:'Test',land:'DE'},belege,zonen:p.zonen,beziehungen:p.beziehungen};
const validate=q=>P.pruefen(JSON.stringify(q),{modus:'json',laender:['DE']});
const v=validate(packet);check(v.ok,v.grund);same(v.vorschau.zonen,3,'preview zones');same(v.vorschau.beziehungsziele,1,'preview targets');
const opts={dossier:'P-0060',zonen:new Map([['z1','ZO-090'],['z2','ZO-091'],['z3','ZO-092']]),beobachtungen:new Map([['b1','B-080']]),ziele:new Map([['ziel1','O-0090']]),kanten:new Map([['rel1','V-E80']]),entitaeten:[{id:'O-0090',typ:'Organisation',name:'Anderer Name'}],gesperrt:[],belege};
const out=R.abbilden(p.zonen,p.beziehungen,opts);check(out.ok,out.grund);
same(out.zonen[0].ll,pr.zonen[0].ll,'circle precision');same(out.zonen[0].r,123.4,'radius');
same(out.zonen[0].dossier,'P-0060','new owner');same(out.zonen[0].unterlagen,['B-080'],'new evidence ref');
check(!Object.hasOwn(out.zonen[2],'dossier'),'no invented owner');
for(let i=0;i<3;i++)same(G.normalisieren(out.zonen[i]).geometrie,G.normalisieren(pr.zonen[i]).geometrie,'geometry parity '+i);
same(out.kanten,[{id:'V-E80',mission:'STD',von:'P-0060',nach:'O-0090',typ:'Kontakt',richtung:'gerichtet',bewertung:'B2',quelle:'Angabe',t}],'explicit target only');
for(const [label,o] of [
 ['unmapped',{...opts,ziele:new Map()}],['locked',{...opts,gesperrt:['O-0090']}],['wrong type',{...opts,entitaeten:[{id:'O-0090',typ:'Person'}]}],
 ['missing evidence',{...opts,beobachtungen:new Map()}],['duplicate zone',{...opts,zonen:new Map([['z1','ZO-090'],['z2','ZO-090'],['z3','ZO-092']])}]
])check(!R.abbilden(p.zonen,p.beziehungen,o).ok,label);
for(const [label,change] of [
 ['zone null',q=>q.zonen=null],['relationship null',q=>q.beziehungen=null],['unbound',q=>{q.zonen[0].dossierbezug=false;q.zonen[0].unterlagen=[];}],
 ['foreign observation',q=>q.zonen[0].unterlagen=['B-001']],['duplicate ID',q=>q.zonen[0].id='b1'],['bad radius',q=>q.zonen[0].form.radius=0],
 ['extra form',q=>q.zonen[0].form.ll=[0,0]],['self-intersection',q=>q.zonen[2].form.punkte=[{breite:52.5,laenge:13.4},{breite:52.52,laenge:13.42},{breite:52.52,laenge:13.4},{breite:52.5,laenge:13.42}]],
 ['unknown relationship type',q=>q.beziehungen[0].typ='unknown'],['foreign field',q=>q.beziehungen[0].ziel.notizen=[]],
 ['target collision',q=>q.beziehungen[0].ziel.id='z1'],['unknown land',q=>q.beziehungen[0].ziel.land='ZZ'],
 ['inconsistent target',q=>q.beziehungen.push({...q.beziehungen[0],id:'rel2',ziel:{...q.beziehungen[0].ziel,name:'Other'}})]
]){const q=copy(packet);change(q);check(!validate(q).ok,label);}
check(!R.projektion({...pr,gesperrt:[other]},id,[edge],[target],bm).ok,'locked source target');
check(!R.projektion(pr,id,[edge],[],bm).ok,'missing source target');
const q=copy(pr);q.zonen[0].unterlagen.push('B-999');check(!R.projektion(q,id,[edge],[target],bm).ok,'unresolved zone');
const f=copy(pr);f.zonen[2].dossier=other;check(!R.projektion(f,id,[edge],[target],bm).ok,'foreign zone');
same(JSON.stringify(pr),raw,'source unchanged');
console.log('UX1d-4: '+n+' assertions passed (K5 geometry parity, scoped zones, explicit relationship mapping, fail closed)');
