'use strict';
// UX1a: pure map contract, plus parity with existing active-reference validation.
const K=require('../dossier-paket-karte'),V=require('../profil-zustand-validierung');
let checks=0;
function check(v,msg){checks++;if(!v)throw new Error(msg);}
function same(a,b,msg){check(JSON.stringify(a)===JSON.stringify(b),msg);}
const clone=x=>JSON.parse(JSON.stringify(x));
const time='2026-12-10T12:00:00.000Z',later='2026-12-10T13:00:00.000Z';
const pos={breite:52.52,laenge:13.405};
const base={position:pos,kartenobjekte:[
 {id:'p1',art:'pin',name:'Punkt 1',position:{breite:52.5201234,laenge:13.4051234},notiz:'Notiz',zwecke:['Sonstiges'],umgebung:{nachbarn:'Beispiel'},t:time,stand:later,sichtung:'s1'},
 {id:'p2',art:'pin',name:'Punkt 2',position:pos}
],sichtungen:[{id:'s1',t:time,ort:'52.52012, 13.40512',text:'Beispiel',guete:'unbewertet',quelle:'Eintrag',pin:'p1'},
 {id:'s2',t:time,ort:'Ort ohne bestätigte Koordinate',text:''}]};
const assignment={dossier:'O-0042',pins:{p1:'PIN-912',p2:'PIN-913'},sichtungen:{s1:'SI-801',s2:'SI-802'},uids:{s1:'0123456789ab',s2:'abcdef012345'},zeit:later};
const raw=JSON.stringify(base),aRaw=JSON.stringify(assignment);
const preview=K.pruefen(base);check(preview.ok,'valid preview');same(preview.vorschau.dossierposition,[52.52,13.405],'explicit coordinate order');
same(preview.vorschau.dossiermarker,1,'one dossier marker');same(preview.vorschau.pins.length,2,'only explicit pins');
same(preview.vorschau.sichtungen.length,2,'only explicit sightings');same(preview.vorschau.gekoppelt,1,'one confirmed pair');
const out=K.abbilden(base,assignment);check(out.ok&&out.status==='teilplan','valid detached plan');
same(out.pins[0],{id:'PIN-912',dossier:'O-0042',name:'Punkt 1',ll:[52.5201234,13.4051234],zwecke:['Sonstiges'],umgebung:{nachbarn:'Beispiel'},notiz:'Notiz',t:time,stand:later,sichtung:'SI-801'},'preserve precise pin and map both IDs');
same(out.sichtungen[0],{id:'SI-801',uid:'0123456789ab',t:time,ort:'52.52012, 13.40512',text:'Beispiel',guete:'unbewertet',quelle:'Eintrag',pin:'PIN-912'},'reciprocal sighting remap');
same(out.pins[1].t,later,'missing pin creation time uses explicit import time');
check(!Object.hasOwn(out.pins[1],'sichtung')&&!Object.hasOwn(out.sichtungen[1],'pin')&&!Object.hasOwn(out.sichtungen[1],'quelle'),'no invented relation or source');
same(out.vorschau,preview.vorschau,'plan/preview same semantics');
const S={entitaeten:[],standard:{dossiers:[]}},st={dossiers:{eigene:[{id:'O-0042'},{id:'P-0007'}],entitaeten:{'O-0042':{sichtungen:out.sichtungen},'P-0007':{sichtungen:[]}},eigeneKanten:[]}},pr={pins:out.pins.concat([{id:'PIN-001',dossier:'P-0007',ll:[1,2]}])};
same(V.querbezuege(st,pr,S),[],'actual cross-module validator accepts reciprocal plan');
const broken=clone(pr);broken.pins[0].dossier='P-0007';check(V.querbezuege(st,broken,S).length>0,'actual validator catches cross-dossier link');
out.pins[0].umgebung.nachbarn='changed';out.koord[0]=0;preview.vorschau.pins[0].ll[0]=0;
same(JSON.stringify(base),raw,'no source mutation or shared arrays');same(JSON.stringify(assignment),aRaw,'no assignment mutation');
for(const t of [{},{position:{breite:0,laenge:0}},{position:{breite:-85,laenge:180}}]){
 const q=K.abbilden(t,{dossier:'L-0010',pins:{},sichtungen:{},uids:{},zeit:later});
 check(q.ok,'position/no-position valid');same(q.pins,[],'no synthetic pin');same(q.sichtungen,[],'no synthetic sighting');
 same(q.vorschau.dossiermarker,t.position?1:0,'dossier marker only');
}
const invalid=[
 x=>{x.position.breite=85.00001;},x=>{x.position.laenge=180.01;},x=>{x.position.breite='52.52';},
 x=>{x.position={lat:52,lon:13};},x=>{x.position.breite=NaN;},x=>{x.position.laenge=Infinity;},
 x=>{x.position=null;},x=>{x.kartenobjekte[0].position.breite=100;},x=>{x.kartenobjekte[0].id='p2';},
 x=>{x.sichtungen[0].id='p2';},x=>{delete x.sichtungen[0].pin;},x=>{delete x.kartenobjekte[0].sichtung;},
 x=>{x.kartenobjekte[0].sichtung='s2';},x=>{x.sichtungen[0].pin='PIN-001';},x=>{x.sichtungen[1].pin='p1';},
 x=>{x.kartenobjekte[1].sichtung='s1';},x=>{x.kartenobjekte[0].dossier='P-0007';},
 x=>{x.kartenobjekte[0].art='zone';},x=>{x.sichtungen[0].zone='ZO-001';},
 x=>{x.kartenobjekte[0].umgebung.extra='unbekannt';},x=>{x.kartenobjekte[0].zwecke=['Sonstiges','Sonstiges'];},
 x=>{x.sichtungen[0].guete='unbekannt';},x=>{x.sichtungen[0].t='2026-02-30T12:00:00Z';},
 x=>{delete x.sichtungen[0].t;},x=>{x.sichtungen[0].ort='';x.sichtungen[0].text='';},
 x=>{x.kartenobjekte[0].name='x'.repeat(61);},x=>{x.kartenobjekte[0].notiz='x'.repeat(1501);},
 x=>{x.kartenobjekte=new Array(1001).fill(x.kartenobjekte[0]);},x=>{x.sichtungen=new Array(2);},
 x=>{x.kartenobjekte[0].umgebung=JSON.parse('{"__proto__":{}}');},x=>{x.extra=true;}
];
for(const [i,change] of invalid.entries()){
 const x=clone(base);change(x);const before=JSON.stringify(x);
 check(!K.pruefen(x).ok,'invalid map accepted '+i);check(!K.abbilden(x,assignment).ok,'invalid plan accepted '+i);
 same(JSON.stringify(x),before,'invalid source mutation '+i);
}
const badAssignments=[
 x=>{delete x.pins.p1;},x=>{x.pins.extra='PIN-999';},x=>{x.pins.p2=x.pins.p1;},x=>{x.pins.p1='PIN-0912';},
 x=>{x.pins.p1='SI-801';},x=>{x.sichtungen.s2=x.sichtungen.s1;},x=>{x.uids.s2=x.uids.s1;},
 x=>{x.uids.s1='not-a-uid';},x=>{x.dossier='P-9000';},x=>{x.zeit='unknown';}
];
for(const [i,change] of badAssignments.entries()){
 const a=clone(assignment);change(a);const before=JSON.stringify(a);
 check(!K.abbilden(base,a).ok,'bad assignment accepted '+i);same(JSON.stringify(a),before,'assignment mutated '+i);
}
console.log('UX1a: '+checks+' assertions passed (detached map slice, reciprocal remap, reference validator, fail-closed)');

/* UX1d-6d: explicit zone context, no synthetic dossier/zone relation. */
const zt=clone(base);zt.sichtungen[0].zone='z1';zt.sichtungen[1].zone='z1';
check(!K.pruefen(zt).ok,'zone without inventory');
check(K.pruefen(zt,['z1']).ok,'zone in portable inventory');
const za={...assignment,zonen:{z1:'ZO-070'}},zo=K.abbilden(zt,za);check(zo.ok,zo.grund);
same(zo.sichtungen.map(s=>s.zone),['ZO-070','ZO-070'],'both sighting refs remapped');
same(zo.vorschau.sichtungen[0].zone,'z1','zone context in preview');
check(!K.abbilden(zt,assignment).ok,'zone mapping mandatory');
check(!K.abbilden(zt,{...za,zonen:{z1:'ZO-0070'}}).ok,'noncanonical zone mapping');
check(!K.abbilden(zt,{...za,zonen:{z1:'ZO-070',extra:'ZO-071'}}).ok,'extra map refused');
console.log('UX1d-6d: '+checks+' total map assertions passed');
