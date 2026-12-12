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
same(x.erweitert.zuordnung,{faelle:{f:'F-022'},quellen:{q:'Q-032'},fassungen:{v:'V-042'},beobachtungen:{b:'B-052'},aussagen:{},zonen:{z:'ZO-020'},kanten:{r:'V-E31'}},'extended ID reserve incl dangling refs and scenario edges');
same(x.erweitert.reserve,{profil:{zone:20},zustand:{kante:31},recherche:{fall:22,quelle:32,fassung:42,beobachtung:52,aussage:0}},'extended counters');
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

/* UX1d-5d: candidate with receipt and local/source audit separation. */
const fullScenario={...scenario,laender:{DE:'Deutschland'},missionen:[{legenden:[{id:'leg'}]}]};
const fs=JSON.parse(graphRaw.zustand),fp=JSON.parse(graphRaw.profil);
Object.assign(fs,{idv:2,t0:time,ui:{modul:'dossier'},agent:{status:'Aktiv',legende:'leg',checkin:{t:time},dokumente:{},notizen:'',einschraenkungen:''},log:[]});
fs.seq.log=0;fs.seq.eigen=3;fs.dossiers.auswahl='P-0025';
Object.assign(fp,{eigene:fs.dossiers.eigene,eigeneKanten:fs.dossiers.eigeneKanten,daten:{'P-0025':fs.dossiers.entitaeten['P-0025']},bilder:{},galerie:{},dossierDaten:{}});
fp.seq.eigen=3;fp.seq.kante=fs.seq.kante;
const fullRaw={zustand:JSON.stringify(fs),profil:JSON.stringify(fp)},fullBefore=JSON.stringify(fullRaw);
const pkg={...ep,format:'shadow-terminal-dossierpaket',v:1,dossier:{...ep.dossier,kurzlage:'<script> &\nTest',beschreibung:'Text',aliase:['A'],eckdaten:['B'],status:'relevant',statusAm:time,erkenntnis:'Quelle',herkunft:{quellkennung:'P-0088',register:'ALT',aktualisiert:time,durch:{cn:'Fremd',fp:'f'}}}};
const size=q=>Array.from(JSON.stringify(q)).reduce((n,c)=>n+(c.codePointAt(0)<128?1:c.codePointAt(0)<2048?2:c.codePointAt(0)<65536?3:4),0);
const bytes=(q=pkg,identity='a'.repeat(64))=>({ok:true,status:'bytes-geprueft',identitaet:identity,paket:q,dateien:[{pfad:'dossier.json',groesse:size(q),sha256:'b'.repeat(64)}],bilder:[],belegdateien:[]});
const co=()=>({...opts(),register:'REG-12345678-00000001',akteur:{cn:'Lokal',fp:'fp'}});
const cand=(raw=fullRaw,b=bytes(),o=co())=>R.kandidatPlanen(raw,b,fullScenario,o);
const candidate=cand();check(candidate.ok,candidate.grund);same(candidate.status,'kandidat-entwurf','not live authorized');
const ns=JSON.parse(candidate.nach.zustand),np=JSON.parse(candidate.nach.profil),nd=ns.dossiers.entitaeten[candidate.dossier],ne=ns.dossiers.eigene.at(-1);
same(nd.kurzlage,'&lt;script&gt; &amp;<br>Test','escape plain text');same(nd.durch,{cn:'Lokal',fp:'fp'},'local audit identity');
same(nd.reg,co().register,'local registration');same(ne.rolle,'Text','description');same(ne.aliase,['A'],'aliases');same(ne.eckdaten,['B'],'facts');
same(nd.status,'relevant','original status');same(nd.statusAm,time,'original status time');same(nd.erkenntnis,'Quelle','assessment text');
same(np.daten[candidate.dossier],nd,'record mirror');same(np.eigene,ns.dossiers.eigene,'entity mirror');same(np.eigeneKanten,ns.dossiers.eigeneKanten,'edge mirror');
same(np.dossierImporte.eintraege[0].herkunft,pkg.dossier.herkunft,'source provenance separate');same(np.dossierImporte.eintraege[0].bewertungUebermittelt,false,'explicit absent assessment');same(ne.bedrohung.stufe,2,'existing technical default');
same(np.seq.eigen,4,'monotone own counter');same(ns.seq.eigen,4,'own counter mirror');
same(ns.dossiers.auswahl,fs.dossiers.auswahl,'selection untouched');same(ns.log,fs.log,'audit log left to live adapter');
same(JSON.stringify(fullRaw),fullBefore,'raw input unchanged');
same(cand(candidate.nach),{ok:true,status:'bereits-importiert'},'duplicate no allocation and no disclosure');
const tomb=JSON.parse(candidate.nach.profil);tomb.gesperrt.push(candidate.dossier);
same(cand({...candidate.nach,profil:JSON.stringify(tomb)}),{ok:true,status:'bereits-importiert'},'locked duplicate neutral');
const changed=bytes({...pkg,dossier:{...pkg.dossier,name:'Geändert'}},'c'.repeat(64));
const c2=cand(candidate.nach,changed,{...co(),register:'REG-12345678-00000002',uid:(()=>{let i=0;return ()=>['eeeeeeeeeeee','ffffffffffff'][i++];})()});
check(c2.ok,c2.grund);check(c2.dossier!==candidate.dossier,'changed content new copy candidate');
check(!cand(candidate.nach,changed,co()).ok,'register collision refused');
const broken=JSON.parse(candidate.nach.profil);broken.dossierImporte.eintraege.push(broken.dossierImporte.eintraege[0]);check(!cand({...candidate.nach,profil:JSON.stringify(broken)}).ok,'duplicate receipt invalid');
const invalid=bytes({...pkg,dossier:{...pkg.dossier,unbekannt:true}});check(!cand(fullRaw,invalid).ok,'strict portable structure rechecked');
const noTarget=co();noTarget.ziele.clear();check(!cand(fullRaw,bytes(),noTarget).ok,'missing explicit relationship');
const mirror=JSON.parse(fullRaw.profil);mirror.eigene=[];check(!cand({...fullRaw,profil:JSON.stringify(mirror)}).ok,'old mirror divergence rejected');
const imagePkg={...pkg,bilder:[{art:'hauptbild',datei:'bilder/a.jpg'},{art:'galerie',datei:'bilder/a.jpg',t:time,text:'Aufnahme'}]};
const ib=bytes(imagePkg);ib.dateien.push({pfad:'bilder/a.jpg',groesse:4,sha256:'d'.repeat(64)});ib.bilder=[{pfad:'bilder/a.jpg',roh:'data:image/jpeg;base64,/9j/2Q==',breite:1,hoehe:1}];
const ic=cand(fullRaw,ib);check(ic.ok,ic.grund);const ip=JSON.parse(ic.nach.profil);
same(ic.bilddatensaetze.length,1,'same image data dedup');same(ip.bilder[ic.dossier],ip.galerie[ic.dossier][0].bild,'same reference');same(ip.galerie[ic.dossier][0].text,'Aufnahme','gallery metadata');same(ip.seq['galerie:'+ic.dossier],1,'gallery reserve');
ib.bilder=[];check(!cand(fullRaw,ib).ok,'missing image rejected');
console.log('UX1d-5d: '+n+' total assertions passed (candidate draft, source audit separation, receipt deduplication)');

/* UX1d-5e: shared persisted receipt admission and monotonic lifecycle. */
const history=V.dossierImportHistorie(np,fullScenario);check(!!history,'valid persisted history');
same(V.dossierImportHistorie(fp,fullScenario),{v:1,eintraege:[]},'absent legacy history remains compatible');
check(V.dossierImportUebergang(fp,np,fullScenario),'one receipt with new dossier');
check(V.dossierImportUebergang(np,np,fullScenario),'ordinary edit retains receipts');
const removed=JSON.parse(candidate.nach.profil);removed.eigene=removed.eigene.filter(e=>e.id!==candidate.dossier);delete removed.daten[candidate.dossier];
check(!V.dossierImportUebergang(np,removed,fullScenario),'deletion must remove detailed provenance');
check(V.dossierImportHerkunftEntfernen(removed,new Set([candidate.dossier])),'redact on actual deletion');
check(V.dossierImportUebergang(np,removed,fullScenario),'deletion keeps minimal receipt tombstone');
check(!Object.hasOwn(removed.dossierImporte.eintraege[0],'herkunft'),'source provenance removed');
same(removed.dossierImporte.eintraege[0].identitaet,history.eintraege[0].identitaet,'duplicate identity retained');
const redactActive=JSON.parse(candidate.nach.profil);
check(V.dossierImportHerkunftEntfernen(redactActive,new Set([candidate.dossier]))&&!V.dossierImportUebergang(np,redactActive,fullScenario),'active provenance cannot be silently removed');
const restoreSource=JSON.parse(JSON.stringify(removed));restoreSource.dossierImporte.eintraege[0].herkunft=history.eintraege[0].herkunft;
check(!V.dossierImportUebergang(removed,restoreSource,fullScenario),'retired provenance cannot be restored by forward write');
const deleted=JSON.parse(candidate.nach.zustand);deleted.dossiers.eigene=deleted.dossiers.eigene.filter(e=>e.id!==candidate.dossier);delete deleted.dossiers.entitaeten[candidate.dossier];
check(!V.dossierImportAktiv(removed,history.eintraege[0].identitaet),'deleted receipt is no longer active');
const wieder=JSON.parse(JSON.stringify(removed)),fresh={...ne,id:'P-8998'};wieder.eigene.push(fresh);wieder.daten[fresh.id]=nd;
wieder.dossierImporte.eintraege.push({...history.eintraege[0],dossier:fresh.id});
check(V.dossierImportHistorie(wieder,fullScenario)&&V.dossierImportUebergang(removed,wieder,fullScenario),'reimport same identity with fresh ID');
check(V.dossierImportAktiv(wieder,history.eintraege[0].identitaet),'new active copy blocks repeats');
const activeDouble=JSON.parse(JSON.stringify(wieder));activeDouble.eigene.push(ne);check(!V.dossierImportHistorie(activeDouble,fullScenario),'two active same identities rejected');
for(const [label,change] of [
 ['history removed',p=>delete p.dossierImporte],
 ['receipt removed',p=>p.dossierImporte.eintraege=[]],
 ['hash changed',p=>p.dossierImporte.eintraege[0].identitaet='e'.repeat(64)],
 ['date changed',p=>p.dossierImporte.eintraege[0].zeit='2026-12-10T00:00:00Z'],
 ['source changed',p=>p.dossierImporte.eintraege[0].herkunft.register='new'],
 ['receipt retargeted',p=>p.dossierImporte.eintraege[0].dossier='P-0025']
]){
 const p=JSON.parse(candidate.nach.profil);change(p);check(!V.dossierImportUebergang(np,p,fullScenario),label);
}
for(const [label,change] of [
 ['wrong version',p=>p.dossierImporte.v=2],
 ['unknown field',p=>p.dossierImporte.eintraege[0].extra=true],
 ['standard ID',p=>p.dossierImporte.eintraege[0].dossier='P-0017'],
 ['bad hash',p=>p.dossierImporte.eintraege[0].identitaet='bad'],
 ['bad time',p=>p.dossierImporte.eintraege[0].zeit='2026-02-31T00:00:00Z'],
 ['bad source audit',p=>p.dossierImporte.eintraege[0].herkunft.durch.fp=''],
 ['duplicate receipt',p=>p.dossierImporte.eintraege.push(p.dossierImporte.eintraege[0])]
]){
 const p=JSON.parse(candidate.nach.profil);change(p);check(!V.dossierImportHistorie(p,fullScenario),label);
}
const forged=JSON.parse(candidate.nach.profil);forged.dossierImporte.eintraege.push({...history.eintraege[0],identitaet:'f'.repeat(64),dossier:'P-0025'});
check(!V.dossierImportUebergang(np,forged,fullScenario),'receipt cannot be added for preexisting dossier');
const resurrected=JSON.parse(JSON.stringify(removed));resurrected.eigene.push(ne);resurrected.daten[candidate.dossier]=nd;
check(!V.dossierImportUebergang(removed,resurrected,fullScenario),'retired receipt ID cannot be resurrected');
check(!V.dossierImportUebergang(removed,{...resurrected,dossierImporte:{v:1,eintraege:[...history.eintraege,{...history.eintraege[0],identitaet:'e'.repeat(64)}]}},fullScenario),'duplicate dossier receipt refused');
history.eintraege[0].herkunft.register='changed';same(np.dossierImporte.eintraege[0].herkunft.register,'ALT','history reader detached');
console.log('UX1d-5e: '+n+' total assertions passed (receipt admission, append-only transition, tombstone duplicate)');

/* Briefing UID reservation uses the same collision set as sighting UIDs. */
const briefingPack=JSON.parse(JSON.stringify(pkg));
Object.assign(briefingPack.belege[0],{frage:'Lage',frageFormat:'<b>Lage</b>',eintraege:[{art:'lage',text:'<b>Text</b>',erfasst:time}]});
const briefingOpt=co();let ui=0;briefingOpt.uid=()=>['cccccccccccc','dddddddddddd','cccccccccccc','aaaaaaaaaaaa','eeeeeeeeeeee'][ui++];
const bc=cand(fullRaw,bytes(briefingPack),briefingOpt);check(bc.ok,bc.grund);
const bp=JSON.parse(bc.nach.profil),bs=JSON.parse(bc.nach.zustand);
same(bp.recherche.faelle.at(-1).eintraege[0].uid,'eeeeeeeeeeee','fresh uid avoids old and newly reserved sighting uid');
same(bp.recherche.faelle.at(-1).frageFormat,'<b>Lage</b>','candidate briefing format');
check(!bs.dossiers.entitaeten[bc.dossier].sichtungen.some(x=>x.uid===bp.recherche.faelle.at(-1).eintraege[0].uid),'no sighting UID collision');
console.log('UX1d-6a: '+n+' total reserve assertions passed (briefing UID integration)');

/* UX1d-6b: combined A-counter, historical ID reserve and candidate. */
const statementPack=JSON.parse(JSON.stringify(pkg));
statementPack.belege[0].aussagen=[{id:'a',text:'Alt',status:'offen',einschaetzung:'dafuer',begruendung:'Grund',dossierbezug:true,stuetzend:[{beob:'b',pruefstand:'geprueft',geprueftAm:time}],widersprechend:[],erfasst:time}];
const arP=JSON.parse(fullRaw.profil);arP.historisch.refs.push('A-090');arP.recherche.seq.aussage=30;
const ac=cand({...fullRaw,profil:JSON.stringify(arP)},bytes(statementPack),co());check(ac.ok,ac.grund);
const apP=JSON.parse(ac.nach.profil);
same(apP.recherche.aussagen[0].id,'A-091','dangling A reservation');same(apP.recherche.seq.aussage,91,'A high-water mark');
same(apP.recherche.aussagen[0].stuetzend[0].beob,'B-052','candidate observation link');
check(V.v3BezuegeGueltig(apP),'actual validator candidate statement');
const clash=JSON.parse(JSON.stringify(statementPack));clash.zonen[0].id='a';check(!cand(fullRaw,bytes(clash),co()).ok,'A/zone package ID conflict');
console.log('UX1d-6b: '+n+' total reserve assertions passed (statement candidate)');

/* UX1d-6d: candidate receives fresh local zone and B references. */
const linked=JSON.parse(JSON.stringify(pkg));
linked.zonen[0].dossierbezug=false;linked.zonen[0].unterlagen=[];
linked.sichtungen[0].zone='z';
linked.dossier.kurzlageFormat='html-belege';
linked.dossier.kurzlage='<b>Text</b> <span data-beleg="b">[b]</span> [B-001]';
const lc=cand(fullRaw,bytes(linked),co());check(lc.ok,lc.grund);
const ls=JSON.parse(lc.nach.zustand),lp=JSON.parse(lc.nach.profil),lr=ls.dossiers.entitaeten[lc.dossier];
same(lr.sichtungen[0].zone,'ZO-020','candidate fresh zone');
same(lp.zonen.at(-1).id,'ZO-020','mapped actual zone');
check(!Object.hasOwn(lp.zonen.at(-1),'dossier'),'zone not made dossier-owned');
same(lr.kurzlage,'<b>Text</b> <span data-unterlage="B-052" contenteditable="false" class="kl-verweis">[B-052]</span> [B-001]','canonical local B token and unchanged prose');
same(lp.daten[lc.dossier].kurzlage,lr.kurzlage,'profile mirror exact');
for(const [label,mut] of [
 ['missing zone',q=>q.sichtungen[0].zone='missing'],
 ['missing B',q=>q.dossier.kurzlage=q.dossier.kurzlage.replaceAll('"b"','"missing"').replace('[b]','[missing]')],
 ['unbound B',q=>q.belege[0].quellen[0].fassungen[0].beobachtungen[0].dossierbezug=false],
 ['wrong token label',q=>q.dossier.kurzlage=q.dossier.kurzlage.replace('[b]','[other]')],
 ['extra attribute',q=>q.dossier.kurzlage=q.dossier.kurzlage.replace('data-beleg="b"','data-beleg="b" onclick="x"')],
 ['wrong format',q=>q.dossier.kurzlageFormat='html-basis']
]){const q=JSON.parse(JSON.stringify(linked));mut(q);check(!cand(fullRaw,bytes(q),co()).ok,label);}
console.log('UX1d-6d: '+n+' total reserve assertions passed (zone and B links)');
