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

/* UX1d-5a: actual extended graph validators and shared high-water plan. */
const sr=JSON.parse(raw.zustand),pp=JSON.parse(raw.profil);
sr.seq.kante=12;pp.seq.zone=9;pp.zonen=[];pp.recherche={faelle:[],quellen:[],fassungen:[],beobachtungen:[],aussagen:[],seq:{fall:10,quelle:20,fassung:30,beobachtung:40}};
pp.historisch.refs=['ZO-019','F-021','Q-031','V-041','B-051','V-E22'];
const sc={...S,verbindungen:[{id:'V-E30'}],standard:{...S.standard,verbindungen:[]}};
const ep={...pack,belege:[{id:'f',titel:'Fall',frage:'',zustand:'laufend',erfasst:time,dossierbezug:true,pins:['p'],quellen:[{id:'q',art:'Text',herkunft:'',erfasst:time,notiz:'',aktuelleFassung:'v',fassungen:[{id:'v',erfasst:time,textgroesse:1,beobachtungen:[{id:'b',erfasst:time,fundstelle:null,zitat:'x'}]}]}]}],
 zonen:[{id:'z',name:'Zone',form:{typ:'kreis',position:{breite:52,laenge:13},radius:20},dossierbezug:true,unterlagen:['b']}],
 beziehungen:[{id:'r',ziel:{id:'ziel',typ:'Organisation',name:'Ziel',land:'DE'},typ:'Kontakt',richtung:'beidseitig',bezug:'von',bewertung:'A1',quelle:''}]};
const rr={zustand:JSON.stringify(sr),profil:JSON.stringify(pp)},epBefore=JSON.stringify(ep),rrBefore=JSON.stringify(rr);
const x=run(rr,ep,sc);check(x.ok,x.grund);
same(x.erweitert.zuordnung,{faelle:{f:'F-022'},quellen:{q:'Q-032'},fassungen:{v:'V-042'},beobachtungen:{b:'B-052'},zonen:{z:'ZO-020'},kanten:{r:'V-E31'}},'extended ID reserve incl dangling refs and scenario edges');
same(x.erweitert.reserve,{profil:{zone:20},zustand:{kante:31},recherche:{fall:22,quelle:32,fassung:42,beobachtung:52}},'extended counters');
const R2=require('../dossier-paket-referenzen'),m=x.erweitert.zuordnung;
const mapped=R2.abbilden(ep.zonen,ep.beziehungen,{dossier:x.dossier,zonen:new Map(Object.entries(m.zonen)),beobachtungen:new Map(Object.entries(m.beobachtungen)),kanten:new Map(Object.entries(m.kanten)),ziele:new Map([['ziel','O-0005']]),entitaeten:[{id:'O-0005',typ:'Organisation'}],gesperrt:[],belege:ep.belege,pins:['p'],sichtungen:['s','frei']});
check(mapped.ok,mapped.grund);same(mapped.zonen[0].unterlagen,['B-052'],'allocated observation used by zone');same(mapped.kanten[0].nach,'O-0005','only explicit target');
for(const [label,change] of [['zone exhaustion',p=>p.seq.zone=999999999999999],['invalid research counter',p=>p.recherche.seq.fall=-1],['missing research list',p=>delete p.recherche.aussagen],['unsafe dangling key',p=>p.historisch.refs.push('B-99999999999999999')]]){
 const p=JSON.parse(rr.profil);change(p);const y=run({...rr,profil:JSON.stringify(p)},ep,sc);check(!y.ok&&!Object.hasOwn(y,'erweitert'),label);
}
for(const [label,change] of [['unknown observation',p=>p.zonen[0].unterlagen=['missing']],['duplicate graph ID',p=>p.belege[0].id='p'],['null list',p=>p.zonen=null],['unpaired current version',p=>p.belege[0].quellen[0].aktuelleFassung='missing']]){
 const p=JSON.parse(epBefore);change(p);check(!run(rr,p,sc).ok,label);
}
same(JSON.stringify(ep),epBefore,'extended package immutable');same(JSON.stringify(rr),rrBefore,'extended raw pair immutable');
console.log('UX1d-5a: '+n+' total assertions passed (extended reservation and reference mapping)');

/* UX1d-5c: combine the actual graph mappers and validate both snapshots. */
const scenario={...sc,standard:{...sc.standard,dossiers:[{id:'O-0005',typ:'Organisation'},{id:'L-0009',typ:'Ort'}]}};
const oldP=JSON.parse(rr.profil);oldP.recherche.faelle.push({id:'F-004',dossiers:['P-0040'],pins:['PIN-040']});
const graphRaw={zustand:rr.zustand,profil:JSON.stringify(oldP)},graphBefore=JSON.stringify(graphRaw);
const opts=()=>({zeit:time,uid:uid(),ziele:new Map([['ziel','O-0005']]),dateien:[],altDateien:new Set()});
const go=(raw=graphRaw,p=ep,o=opts())=>R.graphPlanen(raw,p,scenario,o);
const g=go();check(g.ok,g.grund);same(g.status,'graph-teilplan','not a writable pair');
same(g.dossier,'P-0041','reserve old dangling dossier');same(g.recherche.faelle[0].pins,['PIN-041'],'combined case pin');
same(g.recherche.quellen[0].aktuelleFassung,'V-042','current version');same(g.recherche.beobachtungen[0].dossiers,['P-0041'],'own observation');
same(g.zonen[0].unterlagen,['B-052'],'combined zone and evidence');same(g.kanten[0].nach,'O-0005','actual snapshot target');
same(g.reserve.profil.kante,g.reserve.zustand.kante,'mirror counter');
check(!Object.hasOwn(g,'zustand')&&!Object.hasOwn(g,'profil'),'no artificial primary pair returned');
same(JSON.stringify(graphRaw),graphBefore,'old pair untouched');same(JSON.stringify(ep),epBefore,'package untouched');
const oldRefs=V.querbezuege(JSON.parse(graphRaw.zustand),oldP,scenario);
const gs=JSON.parse(graphRaw.zustand),gp=JSON.parse(graphRaw.profil);
gs.dossiers.eigene.push({id:g.dossier,typ:'Person'});gs.dossiers.entitaeten[g.dossier]={sichtungen:g.sichtungen,notizen:g.notizen};
gs.dossiers.eigeneKanten.push(...g.kanten);gp.pins.push(...g.pins);gp.zonen.push(...g.zonen);
for(const k of ['faelle','quellen','fassungen','beobachtungen'])gp.recherche[k].push(...g.recherche[k]);
same(V.querbezuege(gs,gp,scenario),oldRefs,'combined real validator old graph parity');
check(V.v3BezuegeGueltig(gp),'combined valid research graph');
for(const [label,change] of [['no target',o=>o.ziele.clear()],['extra target',o=>o.ziele.set('x','L-0009')],['wrong type',o=>o.ziele.set('ziel','L-0009')],['file surplus',o=>o.dateien.push({pfad:'belege/extra.bin',anhang:'ANH-V3-'+'1'.repeat(32),groesse:1,typ:'application/octet-stream',hash:'a'.repeat(64)})]]){
 const o=opts();change(o);const y=go(graphRaw,ep,o);check(!y.ok&&!Object.hasOwn(y,'recherche'),label);
}
const locked=JSON.parse(graphRaw.profil);locked.gesperrt.push('O-0005');check(!go({...graphRaw,profil:JSON.stringify(locked)}).ok,'locked snapshot target');
const malformed=JSON.parse(graphRaw.profil);malformed.recherche.quellen.push({id:'Q-001',fall:'F-999'});check(!go({...graphRaw,profil:JSON.stringify(malformed)}).ok,'invalid old graph');
const empty=go(graphRaw,{dossier:{typ:'Person',name:'Minimal',land:'DE'}},{...opts(),ziele:new Map()});
check(empty.ok,empty.grund);same(empty.recherche.faelle,[],'minimal graph');
const binary=JSON.parse(epBefore),q=binary.belege[0].quellen[0];q.art='Datei';delete q.fassungen[0].textgroesse;
q.fassungen[0].datei={pfad:'belege/x.bin',dateiname:'x.bin',typ:'application/octet-stream',groesse:1,hash:'a'.repeat(64)};
const bo=opts();bo.dateien=[{pfad:'belege/x.bin',anhang:'ANH-V3-'+'1'.repeat(32),groesse:1,typ:'application/octet-stream',hash:'a'.repeat(64)}];
const bg=go(graphRaw,binary,bo);check(bg.ok,bg.grund);same(bg.recherche.fassungen[0].anhang,bo.dateien[0].anhang,'combined explicit binary binding');
bo.altDateien.add(bo.dateien[0].anhang);check(!go(graphRaw,binary,bo).ok,'unreferenced storage key supplied by adapter reserved');
g.recherche.beobachtungen[0].zitat='changed';same(JSON.stringify(ep),epBefore,'detached combined result');
console.log('UX1d-5c: '+n+' total assertions passed (combined graph, old reference parity, explicit binding)');
