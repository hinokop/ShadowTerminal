'use strict';
const R=require('../dossier-paket-reserve'),V=require('../profil-zustand-validierung');
let n=0;
const check=(x,m)=>{n++;if(!x)throw Error(m);};
const same=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m+' '+JSON.stringify(a));
const time='2026-12-11T00:00:00.000Z',S={entitaeten:[{id:'P-0017'}],standard:{dossiers:[{id:'O-0005'},{id:'L-0009'}]}};
const st={version:5,seq:{sichtung:40,notiz:20},dossiers:{eigene:[{id:'P-0025',name:'Beispiel'}],
 entitaeten:{'P-0017':{sichtungen:[],notizen:[]},'O-0005':{sichtungen:[],notizen:[]},'L-0009':{sichtungen:[],notizen:[]},
 'P-0025':{sichtungen:[{id:'SI-012',uid:'aaaaaaaaaaaa',pin:'PIN-005'}],notizen:[{id:'DN-022'}]}},
 eigeneKanten:[{id:'V-E1',von:'P-0025',nach:'P-0040'}]}};
const pr={v:3,idv:2,seq:{dossierP:30,pin:10},eigene:st.dossiers.eigene.slice(),daten:{'P-0025':st.dossiers.entitaeten['P-0025']},
 pins:[{id:'PIN-005',ll:[52,13],dossier:'P-0025',sichtung:'SI-012'},{id:'PIN-015',ll:[51,7],dossier:'P-0040',sichtung:'SI-070'}],
 koord:{'P-0025':[52,13]},gesperrt:['P-0025'],recherche:{faelle:[{id:'X-001',pins:['PIN-040'],dossiers:['P-0040']}]},
 historisch:{'DN-042':true,uid:'bbbbbbbbbbbb'}};
const pack={dossier:{typ:'Person',name:'Beispiel',land:'DE',position:{breite:52.52,laenge:13.405},notizen:[{text:'Ohne Zeitpunkt'},{text:'Mit Zeitpunkt',t:time}]},
 kartenobjekte:[{id:'p',art:'pin',name:'Beispiel',position:{breite:52.521234567,laenge:13.405},sichtung:'s'}],
 sichtungen:[{id:'s',ort:'Ort',text:'Beispiel',t:time,pin:'p'},{id:'frei',ort:'Ort',text:'Ohne Pin',t:time}]};
const raw={zustand:JSON.stringify(st),profil:JSON.stringify(pr)},before=JSON.stringify(raw),packBefore=JSON.stringify(pack);
const uid=()=>{const v=['aaaaaaaaaaaa','bbbbbbbbbbbb','cccccccccccc','cccccccccccc','dddddddddddd'];let i=0;return ()=>v[i++];};
const run=(r=raw,p=pack,s=S,u=uid())=>R.planen(r,p,s,{zeit:time,uid:u});
const out=run();check(out.ok,out.grund);same(out.status,'reserve-teilplan','detached');
same(out.dossier,'P-0041','reserve dangling dossier above counter');same(out.koord,[52.52,13.405],'dossier position');
same(out.pins.length,1,'no synthetic pin');same(out.pins[0].id,'PIN-041','reserve dangling case pin');
same(out.pins[0].dossier,'P-0041','new dossier only');same(out.pins[0].ll,[52.521234567,13.405],'precision');
same(out.pins[0].sichtung,'SI-071','reserve dangling sighting');
same(out.sichtungen.map(x=>[x.id,x.uid,x.pin??null]),[['SI-071','cccccccccccc','PIN-041'],['SI-072','dddddddddddd',null]],'reciprocal and globally unique UIDs');
same(out.notizen,[{id:'DN-043',text:'Ohne Zeitpunkt'},{id:'DN-044',text:'Mit Zeitpunkt',t:time}],'note reserve without invented time');
same(out.reserve,{profil:{dossierP:41,pin:41},zustand:{sichtung:72,notiz:44}},'high water marks');
same(JSON.stringify(raw),before,'raw pair untouched');same(JSON.stringify(pack),packBefore,'package untouched');
const old=V.querbezuege(st,pr,S),s=JSON.parse(raw.zustand),p=JSON.parse(raw.profil);
s.dossiers.eigene.push({id:out.dossier});s.dossiers.entitaeten[out.dossier]={sichtungen:out.sichtungen};p.pins.push(...out.pins);
same(V.querbezuege(s,p,S),old,'actual validator preserves old unresolved edges exactly');
for(const [t,id] of [['Organisation','O-0006'],['Ort','L-0010']]){
 const x=run(raw,{dossier:{typ:t}});check(x.ok,x.grund);same(x.dossier,id,'type floor');same(x.pins,[],'no pins');same(x.koord,null,'no coordinates');
}
for(const [label,change] of [
 ['legacy',p=>p.v=2],['exhausted dossier',p=>p.seq.dossierP=8999],['exhausted pin',p=>p.seq.pin=999999999999999],
 ['exhausted sighting',p=>p.seq.sichtung=999999999999999],['invalid counter',p=>p.seq.pin=-1],
 ['duplicate pin',p=>p.pins.push(p.pins[0])],['unsafe dangling number',p=>p.recherche.faelle[0].pins=['PIN-99999999999999999']],
 ['invalid container',p=>delete p.daten]
]){
 const p=JSON.parse(raw.profil);change(p);const x=run({...raw,profil:JSON.stringify(p)});
 check(!x.ok&&!Object.hasOwn(x,'reserve'),label+' fail closed');
}
check(!run(raw,pack,S,()=> 'aaaaaaaaaaaa').ok,'UID retries exhausted');
check(!run(raw,pack,S,()=> 'bad').ok,'invalid UID');
const bad=JSON.parse(packBefore);delete bad.sichtungen[0].pin;check(!run(raw,bad).ok,'unpaired graph');
const oldNote=JSON.parse(raw.zustand);oldNote.seq.notiz=Number.MAX_SAFE_INTEGER;
check(!run({...raw,zustand:JSON.stringify(oldNote)}).ok,'note exhaustion');
out.pins[0].ll[0]=0;out.notizen[0].text='changed';
same(JSON.stringify(pack),packBefore,'output detached');
console.log('UX1d-1: '+n+' assertions passed (reserve dangling refs, new IDs, UID retries, no mutation, exact old graph)');
