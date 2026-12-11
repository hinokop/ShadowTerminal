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

/* UX1d-5b: detached projection back into the real research schema. */
const V=require('../profil-zustand-validierung');
const binding={pfad:path,anhang:'ANH-V3-'+'1'.repeat(32),groesse:5,hash,typ:'application/pdf'};
const mapping={faelle:{f1:'F-101'},quellen:{q1:'Q-101',q2:'Q-102'},fassungen:{v1:'V-101',v2:'V-102'},beobachtungen:{b1:'B-101',b2:'B-102'}};
const auftrag={dossier:'O-0011',zuordnung:mapping,pins:new Map([['p1','PIN-101']]),sichtungen:[],dateien:[binding],altKennungen:new Set(['F-001','Q-001','V-001','B-001']),altDateien:new Set(['ANH-source'])};
const plan=E.abbilden(p.belege,auftrag);check(plan.ok,plan.grund);same(plan.status,'beleg-teilplan','detached only');
const a=plan.recherche;check(V.rechercheGraphGueltig(a),'actual research graph validator');
same(a.faelle[0].dossiers,['O-0011'],'new dossier only');same(a.faelle[0].pins,['PIN-101'],'reserved pin');
same(a.quellen.map(x=>[x.id,x.fall,x.aktuelleFassung]),[['Q-101','F-101','V-101'],['Q-102','F-101','V-102']],'source version edges');
same(a.fassungen[0],{id:'V-101',quelle:'Q-101',erfasst:t,dateiname:'Test.pdf',groesse:5,typ:'application/pdf',hash,anhang:binding.anhang},'file metadata bound');
same(a.fassungen[1],{id:'V-102',quelle:'Q-102',erfasst:t,dateiname:null,groesse:4,typ:'text/plain',hash:null,anhang:false},'text version');
same(a.beobachtungen[0].dossiers,['O-0011'],'observation scope');same(a.beobachtungen[0].pruefung,R.beobachtungen[0].pruefung,'review metadata preserved');
const round=E.projektion({recherche:a,zonen:[],gesperrt:[]},'O-0011',new Map([['PIN-101','p1']]));
check(round.ok,round.grund);same(round.belege,p.belege,'portable evidence roundtrip');
for(const [label,change] of [
 ['old id',q=>q.zuordnung.faelle.f1='F-001'],
 ['duplicate id',q=>q.zuordnung.quellen.q2='Q-101'],
 ['surplus id',q=>q.zuordnung.fassungen.extra='V-999'],
 ['missing id',q=>delete q.zuordnung.beobachtungen.b1],
 ['old file',q=>q.altDateien.add(binding.anhang)],
 ['missing file',q=>q.dateien=[]],
 ['wrong hash',q=>q.dateien[0].hash='b'.repeat(64)],
 ['wrong length',q=>q.dateien[0].groesse=4],
 ['wrong MIME',q=>q.dateien[0].typ='text/plain'],
 ['foreign file key',q=>q.dateien[0].anhang='ANH-source'],
 ['duplicate path',q=>q.dateien.push({...q.dateien[0],anhang:'ANH-V3-'+'2'.repeat(32)})],
 ['extra path',q=>q.dateien.push({...q.dateien[0],pfad:'belege/extra.bin',anhang:'ANH-V3-'+'3'.repeat(32)})],
 ['missing pin',q=>q.pins.clear()]
]){
 const q={...auftrag,zuordnung:copy(mapping),pins:new Map(auftrag.pins),dateien:copy([binding]),altDateien:new Set(auftrag.altDateien)};change(q);
 const y=E.abbilden(p.belege,q);check(!y.ok&&!Object.hasOwn(y,'recherche'),label);
}
const before=JSON.stringify(p.belege);a.beobachtungen[0].pruefung.notiz='changed';same(JSON.stringify(p.belege),before,'detached review metadata');
const tx=E.abbilden(textOnly,{...auftrag,zuordnung:{faelle:{f1:'F-101'},quellen:{q2:'Q-102'},fassungen:{v2:'V-102'},beobachtungen:{b2:'B-102'}},dateien:[]});
check(tx.ok,tx.grund);check(V.rechercheGraphGueltig(tx.recherche),'text-only graph');
console.log('UX1d-5b: '+n+' total assertions passed (evidence mapping, roundtrip, binding refusal)');

/* UX1d-6a: dossier-local briefing fields, exact HTML subset and fresh UIDs. */
const bf=copy(pr);
Object.assign(bf.recherche.faelle[0],{frage:'Frage & Antwort',frageFormat:'<b>Frage</b> &amp; Antwort',
 eintraege:[{uid:'abcdef012345',art:'lage',text:'<b>Lage</b><br>Text',erfasst:t,geaendert:t},{uid:'abcdef012346',art:'frage',text:'<ul><li>Offen</li></ul>',erfasst:t}]});
const bfp=E.projektion(bf,id,pm);check(bfp.ok,bfp.grund);
same(bfp.belege[0].frageFormat,bf.recherche.faelle[0].frageFormat,'formatted question retained');
check(!JSON.stringify(bfp.belege).includes('abcdef012345'),'no source entry uid');
same(bfp.belege[0].eintraege[0],{art:'lage',text:'<b>Lage</b><br>Text',erfasst:t,geaendert:t},'entry metadata');
const bu={...auftrag,eintragUids:{f1:['111111111111','222222222222']}};
const ba=E.abbilden(bfp.belege,bu);check(ba.ok,ba.grund);
same(ba.recherche.faelle[0].eintraege.map(x=>x.uid),bu.eintragUids.f1,'fresh entry uids');
const bfr=E.projektion({recherche:ba.recherche,zonen:[],gesperrt:[]},'O-0011',new Map([['PIN-101','p1']]));
check(bfr.ok,bfr.grund);same(bfr.belege,bfp.belege,'briefing roundtrip');
for(const [label,mut] of [
 ['wrong plain',q=>q[0].frage='other'],['script',q=>q[0].eintraege[0].text='<script>x</script>'],
 ['attribute',q=>q[0].eintraege[0].text='<b onclick="x">x</b>'],['wrong nesting',q=>q[0].eintraege[0].text='<p><div>x</div></p>'],
 ['unknown entity',q=>q[0].eintraege[0].text='&unknown;'],['long plain',q=>q[0].eintraege[0].text='x'.repeat(501)],
 ['empty',q=>q[0].eintraege[0].text='<b> </b>'],['local uid supplied',q=>q[0].eintraege[0].uid='111111111111'],
 ['unknown entry type',q=>q[0].eintraege[0].art='other']
]){const q=copy(bfp.belege);mut(q);check(!E.pruefen(q,['p1']).ok,label);}
check(!E.abbilden(bfp.belege,{...auftrag,eintragUids:{}}).ok,'missing uids');
check(!E.abbilden(bfp.belege,{...bu,eintragUids:{f1:['111111111111','111111111111']}}).ok,'duplicate uids');
check(!E.abbilden(bfp.belege,{...bu,altKennungen:new Set(['111111111111'])}).ok,'old uid');
console.log('UX1d-6a: '+n+' total assertions passed (briefing HTML, metadata, fresh UID and roundtrip)');

/* UX1d-6b: legacy statements with exact, closed observation references. */
const asrc=copy(pr);
asrc.recherche.beobachtungen[1].dossiers=[];
asrc.recherche.aussagen=[{id:'A-009',fall:'F-001',text:'Alte Aussage',status:'entwurf',einschaetzung:'dafuer',begruendung:'Begründung',dossiers:[id],
 stuetzend:[{beob:'B-001',pruefstand:'geprueft',geprueftAm:t}],widersprechend:[{beob:'B-002',pruefstand:'eingetragen',geprueftAm:null}],erfasst:t,geaendert:t}];
const ap=E.projektion(asrc,id,pm);check(ap.ok,ap.grund);same(ap.vorschau.aussagen,1,'statement preview');
const ast=ap.belege[0].aussagen[0];same(ast.stuetzend[0].beob,'b1','portable statement link');same(ast.widersprechend[0].beob,'b2','portable counterevidence');
same(ap.belege[0].quellen[1].fassungen[0].beobachtungen[0].dossierbezug,false,'unlinked observation stays unlinked');
const am={...mapping,aussagen:{a1:'A-101'}},ar=E.abbilden(ap.belege,{...auftrag,zuordnung:am});check(ar.ok,ar.grund);
same(ar.recherche.aussagen[0].id,'A-101','fresh statement ID');same(ar.recherche.aussagen[0].fall,'F-101','fresh case ID');
same(ar.recherche.aussagen[0].stuetzend,[{beob:'B-101',pruefstand:'geprueft',geprueftAm:t}],'historical evidence status');
same(ar.recherche.aussagen[0].widersprechend,[{beob:'B-102',pruefstand:'eingetragen',geprueftAm:null}],'historical counterevidence status');
same(ar.recherche.beobachtungen[1].dossiers,[],'no invented ownership');same(ar.recherche.aussagen[0].dossiers,['O-0011'],'mapped statement ownership');
const ap2=E.projektion({recherche:ar.recherche,zonen:[],gesperrt:[]},'O-0011',new Map([['PIN-101','p1']]));check(ap2.ok,ap2.grund);same(ap2.belege,ap.belege,'statement roundtrip');
for(const [label,mut] of [
 ['dangling support',q=>q[0].aussagen[0].stuetzend[0].beob='missing'],['duplicate statement ID',q=>q[0].aussagen[0].id='b1'],
 ['duplicate link',q=>q[0].aussagen[0].stuetzend.push(q[0].aussagen[0].stuetzend[0])],
 ['unknown field',q=>q[0].aussagen[0].extra=true],['bad date',q=>q[0].aussagen[0].geaendert='yesterday']
]){const q=copy(ap.belege);mut(q);check(!E.pruefen(q,['p1']).ok,label);}
check(!E.abbilden(ap.belege,auftrag).ok,'no A mapping');
check(!E.abbilden(ap.belege,{...auftrag,zuordnung:am,altKennungen:new Set(['A-101'])}).ok,'old A collision');
const foreignA=copy(asrc);foreignA.recherche.aussagen[0].dossiers.push(other);check(!E.projektion(foreignA,id,pm).ok,'foreign statement refused');
const onlyA=copy(asrc);onlyA.recherche.faelle[0].dossiers=[];onlyA.recherche.faelle[0].pins=[];onlyA.recherche.beobachtungen.forEach(b=>b.dossiers=[]);
check(E.projektion(onlyA,id,new Map()).ok,'selected via statement only');
console.log('UX1d-6b: '+n+' total assertions passed (historic statements, remaps, absent ownership and closed links)');

/* UX1d-6c: shared case scope is explicit, never inferred from foreign IDs. */
const sh=copy(pr);sh.gesperrt=[];sh.pins=[{id:'PIN-005',dossier:id},{id:'PIN-006',dossier:other}];
sh.recherche.faelle[0].dossiers.push(other);sh.recherche.faelle[0].pins.push('PIN-006');
sh.recherche.beobachtungen[0].dossiers.push(other);
sh.recherche.beobachtungen[1].dossiers=[other];sh.recherche.beobachtungen[1].zitat='FOREIGN-ONLY';
const shOpt={bekannteDossiers:new Set([id,other]),gemeinsam:[{fall:'F-001',falltext:true,beobachtungen:['B-001'],fassungen:['V-001'],aussagen:[]}]};
const beforeShared=JSON.stringify(sh);
check(!E.projektion(sh,id,pm).ok,'shared requires explicit selection');
const shPlan=E.projektion(sh,id,pm,shOpt);check(shPlan.ok,shPlan.grund);
same(shPlan.belege[0].ausschnitt,true,'portable partial marker');same(shPlan.belege[0].pins,['p1'],'foreign pins omitted');
same(shPlan.belege[0].quellen.length,1,'only selected source');same(shPlan.leseplan.length,1,'exact selected file');
check(!JSON.stringify(shPlan.belege).includes('FOREIGN-ONLY')&&!JSON.stringify(shPlan.belege).includes(other)&&!JSON.stringify(shPlan.belege).includes('PIN-006'),'foreign content and structured ids excluded');
same(shPlan.teilumfang,[{fall:'F-001',beobachtungen:1,ausgelasseneBeobachtungen:1,fassungen:1,ausgelasseneFassungen:1,aussagen:0,ausgelasseneAussagen:0,ausgelasseneDossierbezuege:1,ausgelassenePins:1}],'local explicit omission preview');
same(shPlan.vorschau.teilfaelle,1,'portable preview partial');
const shMapped=E.abbilden(shPlan.belege,{...auftrag,zuordnung:{faelle:{f1:'F-101'},quellen:{q1:'Q-101'},fassungen:{v1:'V-101'},beobachtungen:{b1:'B-101'}}});
check(shMapped.ok,shMapped.grund);same(shMapped.recherche.faelle[0].ausschnitt,true,'persisted partial marker');
const shRound=E.projektion({recherche:shMapped.recherche,zonen:[],gesperrt:[]},'O-0011',new Map([['PIN-101','p1']]));check(shRound.ok,shRound.grund);same(shRound.belege,shPlan.belege,'partial re-export retains marker');
for(const [label,mut] of [
 ['foreign-only observation',x=>{x.beobachtungen.push('B-002');x.fassungen.push('V-002');}],
 ['extra version',x=>x.fassungen.push('V-002')],['missing version',x=>x.fassungen=[]],['foreign case',x=>x.fall='F-002'],
 ['header unapproved',x=>x.falltext=false],['duplicate selection',x=>x.beobachtungen.push('B-001')],['unknown assertion',x=>x.aussagen.push('A-999')]
]){const opt={...shOpt,gemeinsam:copy(shOpt.gemeinsam)};mut(opt.gemeinsam[0]);const a=E.projektion(sh,id,pm,opt);check(!a.ok&&!Object.hasOwn(a,'leseplan')&&!Object.hasOwn(a,'teilumfang'),label);}
for(const [label,mut] of [['locked foreign',x=>x.gesperrt.push(other)],['unknown foreign pin',x=>x.pins.pop()],['unknown foreign owner',x=>x.recherche.beobachtungen[1].dossiers=['P-9999']]]){
 const q=copy(sh);mut(q);const a=E.projektion(q,id,pm,shOpt);check(!a.ok&&!Object.hasOwn(a,'belege'),label);
}
const current=copy(sh);current.recherche.fassungen.push({...current.recherche.fassungen[0],id:'V-003',anhang:'ANH-foreign'});current.recherche.quellen[0].aktuelleFassung='V-003';
const cur=E.projektion(current,id,pm,shOpt);check(cur.ok,cur.grund);same(cur.belege[0].quellen[0].aktuelleFassung,null,'omitted current version not fabricated');same(cur.leseplan.length,1,'unselected current file excluded');
const ss=copy(sh);ss.recherche.aussagen=[{id:'A-001',fall:'F-001',text:'Alt',status:'offen',einschaetzung:'dafuer',begruendung:'Grund',dossiers:[id,other],stuetzend:[{beob:'B-001',pruefstand:'geprueft',geprueftAm:t}],widersprechend:[],erfasst:t}];
const sOpt={...shOpt,gemeinsam:[{...shOpt.gemeinsam[0],aussagen:['A-001']}]};
const sa=E.projektion(ss,id,pm,sOpt);check(sa.ok,sa.grund);same(sa.belege[0].aussagen[0].stuetzend[0].beob,'b1','explicit shared statement closed');
ss.recherche.aussagen[0].widersprechend.push({beob:'B-002',pruefstand:'eingetragen',geprueftAm:null});check(!E.projektion(ss,id,pm,sOpt).ok,'selected statement cannot lose counterevidence');
same(JSON.stringify(sh),beforeShared,'shared raw graph unchanged');
console.log('UX1d-6c: '+n+' total assertions passed (explicit shared selection, partial marker, no foreign-only data)');

const choices=E.auswahl(sh,id,pm,shOpt.bekannteDossiers);
check(choices.ok&&choices.status==='auswahl-entwurf',choices.grund);
same(choices.faelle,[{fall:'F-001',titel:'Fall',beobachtungen:[{id:'B-001',fassung:'V-001',zitat:'Zitat'}],aussagen:[]}],'eligible selection only');
check(!Object.hasOwn(choices,'leseplan')&&!Object.hasOwn(choices,'belege')&&!JSON.stringify(choices).includes('FOREIGN-ONLY')&&!JSON.stringify(choices).includes(other),'no payload or foreign content');
same(E.auswahl(pr,id,pm,shOpt.bekannteDossiers).faelle,[],'local case needs no shared selection');
for(const [label,mut] of [['locked',q=>q.gesperrt.push(other)],['unknown pin',q=>q.pins.pop()],['unknown owner',q=>q.recherche.beobachtungen[1].dossiers=['P-9999']]]){
 const q=copy(sh);mut(q);const c=E.auswahl(q,id,pm,shOpt.bekannteDossiers);check(!c.ok&&!Object.hasOwn(c,'faelle'),'discovery refuses '+label);
}
same(JSON.stringify(sh),beforeShared,'discovery read only');
console.log('UX3b-1: '+n+' total assertions passed (shared discovery and access refusal)');
