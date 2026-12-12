'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {APP_STANDARD}=require('./_pfad');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await b.newContext({viewport:{width:1400,height:1000},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>r.abort());
  await p.goto(APP_STANDARD);await p.fill('#gate-pw','pw-test-123');if(await p.isVisible('#gate-pw2'))await p.fill('#gate-pw2','pw-test-123');await p.click('#gate-go');
  await p.waitForFunction(()=>typeof APP_BEREIT!=='undefined'&&APP_BEREIT&&!document.body.classList.contains('locked'));
  const result=await p.evaluate(async()=>{
   dispatch({type:'OZONE_ANGELEGT',ll:[52,13],name:'S2b Schreibgrenze'});
   const lock=await K5_SCHREIBZUGRIFF.exklusivWechseln(()=>true);
   if(!lock.ok)throw Error('Fixture lease unavailable');
   const localFile=new File(['Lokaler Beleg'],'lokal.txt',{type:'text/plain'}),localKey='ANH-import-local';
   await RIDB.put(localKey,localFile);
   dispatch({type:'RECHERCHE_BELEG',dossier:'P-0003',neuerFall:{titel:'Lokaler Fall'},art:'Datei',fassung:{dateiname:localFile.name,groesse:localFile.size,typ:localFile.type,hash:await rchHash(localFile),anhang:localKey}});
   dispatch({type:'PIN_ANGELEGT',ll:[52,13],name:'Lokaler Pin',dossier:'P-0003'});
   const old=bildSchreibPaar(),M=PROFIL_BILD_MIGRATION,I=PROFIL_BILD_IDB,C=PROFIL_BILD_CODEC;
   const a='data:image/jpeg;base64,YQ==',b='data:image/jpeg;base64,YWI=',d='data:image/jpeg;base64,YWJj',e='data:image/jpeg;base64,YWJjZA==';
   const q=JSON.parse(old.profil);q.bilder={'P-0003':a};q.galerie={'P-0003':[{id:'G-001',t:'2026-01-01T00:00:00Z',bild:a,text:'Lokal'}]};
   const plan=PROFIL_BILD_START.vorbereiten({zustand:old.zustand,profil:JSON.stringify(q)},'f'.repeat(32),SCENARIO);
   if(!plan.ok)throw Error(plan.grund);
   const db=await I.oeffnen(indexedDB);await I.staging(db,plan);db.close();
   // Only the test installs the v3 live pair; starter is still disabled.
   const initial=JSON.parse(plan.manifest.nach);
   PROFIL.v=3;PROFIL.bilder=initial.bilder;PROFIL.galerie=initial.galerie;
   localStorage.setItem(PROFIL_KEY,dossierProfilText());localStorage.setItem(STORAGE_KEY,JSON.stringify(STATE));
   const snapshot=()=>bildSchreibPaar(),exact=()=>bildSchreibRohGleich(snapshot());
   const orig=snapshot(),pr=JSON.parse(orig.profil),st=JSON.parse(orig.zustand),key='P-9101';
   // Synthetic accepted legacy payload deliberately contains an old ID.
   // Legacy codec does not assert JPEG decoding; it must preserve raw text.
   const opaque='data:image/jpeg;base64,P-9101';
   const own={...SCENARIO.standard.dossiers.find(x=>x.id==='P-0003'),id:key,name:'Import Dossier',typ:'Person',eigen:true,bild:null};
   const zone={...pr.zonen[0],name:'Import Zone',dossier:key,unterlagen:[]};
   const source={v:1,eigene:[own],eigeneKanten:[],bilder:{'P-0003':b,[key]:opaque},galerie:{'P-0003':[
     {id:'G-001',t:'2026-01-01T00:00:00Z',bild:a,text:'Lokal'},
     {id:'G-001',t:'2026-01-02T00:00:00Z',bild:d,text:'Import'},
     {id:'G-009',t:'2026-01-03T00:00:00Z',bild:d,text:'Zweite'}
   ]},seq:{zone:pr.seq.zone},zonen:[zone],unbekannt:{text:'report'}};
   const raw=JSON.stringify(source),opt={freigabe:()=>true,zeit:'2026-12-07T00:00:00Z'};
   const prepare=(vor=orig,src=raw,extra={})=>profilImportPlanV3(vor,src,'Alt.json',{...opt,...extra});
   const beforeKeys=await RIDB.schluessel(),rawSet=Storage.prototype.setItem,rawRemove=Storage.prototype.removeItem;
   const add=IDBObjectStore.prototype.add,put=IDBObjectStore.prototype.put,del=IDBObjectStore.prototype.delete;
   let writes=0,one;
   Storage.prototype.setItem=function(...x){writes++;return rawSet.apply(this,x);};
   Storage.prototype.removeItem=function(...x){writes++;return rawRemove.apply(this,x);};
   IDBObjectStore.prototype.add=function(...x){writes++;return add.apply(this,x);};
   IDBObjectStore.prototype.put=function(...x){writes++;return put.apply(this,x);};
   IDBObjectStore.prototype.delete=function(...x){writes++;return del.apply(this,x);};
   try{one=await prepare();}finally{Storage.prototype.setItem=rawSet;Storage.prototype.removeItem=rawRemove;IDBObjectStore.prototype.add=add;IDBObjectStore.prototype.put=put;IDBObjectStore.prototype.delete=del;}
   if(!one.ok)throw Error(one.grund);
   const target=JSON.parse(one.nach.profil),targetState=JSON.parse(one.nach.zustand),imported=target.eigene.find(x=>x.name==='Import Dossier');
   const noWrite=writes===0&&exact()&&JSON.stringify(snapshot())===JSON.stringify(orig)&&JSON.stringify(await RIDB.schluessel())===JSON.stringify(beforeKeys)&&raw===JSON.stringify(source);
   const images=target.v===3&&target.bilder['P-0003'].id===C.referenz(a).ref.id&&imported&&imported.id!==key&&target.bilder[imported.id].id===C.referenz(opaque).ref.id&&one.datensaetze.some(x=>x.roh===opaque)&&one.datensaetze.length===2;
   const gallery=JSON.stringify(target.galerie['P-0003'].map(f=>[f.id,f.text]))===JSON.stringify([['G-001','Lokal'],['G-010','Import'],['G-009','Zweite']])&&target.seq['galerie:P-0003']===10;
   // A retired local ID is unavailable even if the corresponding list is empty.
   const copy=JSON.parse(orig.profil);copy.galerie['P-0003']=[];copy.seq['galerie:P-0003']=12;
   const retiredPair={...orig,profil:JSON.stringify(copy)};
   let retired;
   localStorage.setItem(PROFIL_KEY,retiredPair.profil);
   try{retired=await prepare(retiredPair,JSON.stringify({...source,galerie:{'P-0003':[source.galerie['P-0003'][2]]}}));}
   finally{localStorage.setItem(PROFIL_KEY,orig.profil);}
   if(!retired.ok)throw Error(retired.grund);
   const retiredTarget=JSON.parse(retired.nach.profil);
   const reservedImport=retiredTarget.galerie['P-0003'][0].id==='G-013'&&retiredTarget.galerie['P-0003'][0].importVon==='G-009'&&retiredTarget.seq['galerie:P-0003']===13&&exact();
   const links=targetState.dossiers.eigene.some(x=>x.id===imported.id)&&target.zonen.some(x=>x.importVon===zone.id&&x.dossier===imported.id)&&target.zonen.some(x=>x.id===zone.id&&x.name===pr.zonen[0].name);
   const scope=one.umfang.nichtZusammengefuehrt.includes('unbekannt')&&!one.umfang.vollsicherung;
   const noPartial=x=>!x.ok&&!Object.hasOwn(x,'nach')&&!Object.hasOwn(x,'datensaetze');
   // The final remapped pair, not the incoming numbering, is decisive.
   const V=PROFIL_ZUSTAND_VALIDIERUNG,edges=V.querbezuege(st,pr,SCENARIO);
   const targetEdges=V.querbezuege(targetState,target,SCENARIO);
   const crossRemap=targetEdges.every(x=>edges.includes(x));
   const orphanSource=JSON.stringify({...source,pins:[{...pr.pins[0],id:'PIN-99990',name:'Verwaister Sichtungsbezug',sichtung:'SI-99990'}]});
   const orphan=await prepare(orig,orphanSource);
   let orphanConfirmed=false;
   const orphanLive=await profilImportLiveV3(orphanSource,'Verwaist.json',{bestaetigen:()=>{orphanConfirmed=true;return true;}});
   const orphanRejected=noPartial(orphan)&&/neue unaufgelöste aktive Bezüge/.test(orphan.grund)&&!orphanLive.ok&&!orphanConfirmed&&exact();
   const historic=JSON.parse(orig.profil),historicCase=historic.recherche.faelle[0];
   historicCase.pins=[...(historicCase.pins||[]),'PIN-99991'];
   const historicPair={...orig,profil:JSON.stringify(historic)};
   let hist;
   localStorage.setItem(PROFIL_KEY,historicPair.profil);
   try{hist=await prepare(historicPair);}finally{localStorage.setItem(PROFIL_KEY,orig.profil);}
   const histTarget=hist.ok?JSON.parse(hist.nach.profil):null;
   const historicalKept=hist.ok&&histTarget.recherche.faelle.find(f=>f.id===historicCase.id).pins.includes('PIN-99991')&&
     JSON.stringify(V.querbezuege(JSON.parse(hist.nach.zustand),histTarget,SCENARIO))===JSON.stringify(V.querbezuege(st,historic,SCENARIO))&&exact();
   // The shared data-change guard also rejects a new edge when another
   // historical edge is resolved (equal or lower counts are insufficient).
   const swapped=JSON.parse(historicPair.profil);
   swapped.recherche.faelle[0].pins=swapped.recherche.faelle[0].pins.map(id=>id==='PIN-99991'?'PIN-99992':id);
   const relativeEdges=datenwechselQuerbezuegeV3(historicPair,st,historic)&&datenwechselQuerbezuegeV3(historicPair,st,pr)&&
     !datenwechselQuerbezuegeV3(historicPair,st,swapped);
   // A retired pin number or an active dangling local reference cannot
   // be rebound by a foreign pin. Repeat imports reuse the same copy.
   const pinSource={v:2,eigene:[],eigeneKanten:[],pins:[{...pr.pins[0],id:'PIN-005',name:'Reserve Import'}],seq:{pin:5}};
   const pinRaw=JSON.stringify(pinSource),reservedProfile=JSON.parse(orig.profil);
   reservedProfile.seq.pin=40;
   const pinPair={...orig,profil:JSON.stringify(reservedProfile)};
   const planWithPair=async(pair,src)=>{
     localStorage.setItem(STORAGE_KEY,pair.zustand);localStorage.setItem(PROFIL_KEY,pair.profil);
     try{return await prepare(pair,src);}finally{localStorage.setItem(STORAGE_KEY,orig.zustand);localStorage.setItem(PROFIL_KEY,orig.profil);}
   };
   const pinFirst=await planWithPair(pinPair,pinRaw);
   if(!pinFirst.ok)throw Error(pinFirst.grund);
   const pinTarget=JSON.parse(pinFirst.nach.profil);
   const pinAgain=await planWithPair(pinFirst.nach,pinRaw);
   const retiredPin=pinTarget.pins.some(p=>p.id==='PIN-041'&&p.importVon==='PIN-005')&&pinTarget.seq.pin===41&&
     pinAgain.ok&&JSON.stringify(JSON.parse(pinAgain.nach.profil).pins)===JSON.stringify(pinTarget.pins)&&exact();
   const danglingSource={...pinSource,pins:[{...pinSource.pins[0],id:'PIN-99991'}]};
   const danglingPlan=await planWithPair(historicPair,JSON.stringify(danglingSource));
   const danglingTarget=danglingPlan.ok?JSON.parse(danglingPlan.nach.profil):null;
   const localDraft=JSON.parse(historicPair.profil);
   const direct=ACTIONS.PIN_ANGELEGT({ll:[50,10],name:'Reserve lokal'},st,localDraft,opt.zeit,{});
   const danglingReserved=danglingPlan.ok&&danglingTarget.pins.some(p=>p.id==='PIN-99992'&&p.importVon==='PIN-99991')&&
     !danglingTarget.pins.some(p=>p.id==='PIN-99991')&&danglingTarget.recherche.faelle[0].pins.includes('PIN-99991')&&
     direct?.objekt==='PIN-99992'&&exact();
   const noSource=JSON.stringify({...pinSource,pins:[{...pinSource.pins[0],dossier:imported.id}]});
   const absentDossier=await planWithPair(one.nach,noSource);
   // one.nach has unstaged images; the identity guard runs before opening IDB.
   const sourceIdentity=noPartial(absentDossier)&&/Dossierbezug ohne eindeutiges Quellobjekt/.test(absentDossier.grund)&&exact();
   // A source pair with colliding PIN and SI display numbers must remain
   // reciprocal after both remaps, and repeat without another copy.
   const pairSt=JSON.parse(orig.zustand),pairPr=JSON.parse(orig.profil),localPin=pairPr.pins[0];
   const localSi={id:'SI-001',uid:'111111111111',t:opt.zeit,ort:'Lokal',text:'Lokal',guete:'unbewertet',quelle:'Eintrag',pin:localPin.id};
   pairSt.dossiers.entitaeten['P-0003'].sichtungen=[localSi];pairSt.seq.sichtung=1;localPin.sichtung=localSi.id;
   profilSpiegeln(pairSt,pairPr);
   const pairedBasis={zustand:JSON.stringify(pairSt),profil:JSON.stringify(pairPr)};
   const pairId='P-9102',pairOwn={...own,id:pairId,name:'Paarimport Dossier'};
   const foreignSi={...localSi,uid:'222222222222',ort:'Import',text:'Import'};
   const pairedSource={v:2,eigene:[pairOwn],eigeneKanten:[],daten:{[pairId]:{status:null,statusAm:null,notizen:[],sichtungen:[foreignSi],aktualisiert:opt.zeit}},
     pins:[{...localPin,dossier:pairId,name:'Paarimport Pin'}]};
   const pairRaw=JSON.stringify(pairedSource);
   const pairFirst=await planWithPair(pairedBasis,pairRaw);
   if(!pairFirst.ok)throw Error(pairFirst.grund);
   const ps=JSON.parse(pairFirst.nach.zustand),pp=JSON.parse(pairFirst.nach.profil);
   const pd=ps.dossiers.eigene.find(d=>d.name===pairOwn.name),pi=pp.pins.find(p=>p.dossier===pd?.id),si=ps.dossiers.entitaeten[pd?.id]?.sichtungen?.[0];
   const pairAgain=await planWithPair(pairFirst.nach,pairRaw);
   const pairRemap=!!(pi&&si&&pi.id!==localPin.id&&si.id!==foreignSi.id&&pi.sichtung===si.id&&si.pin===pi.id&&si.uid===foreignSi.uid)&&
     JSON.stringify(ps.dossiers.entitaeten['P-0003'].sichtungen)===JSON.stringify([localSi])&&
     pairAgain.ok&&JSON.stringify(JSON.parse(pairAgain.nach.profil).pins)===JSON.stringify(pp.pins)&&
     JSON.stringify(JSON.parse(pairAgain.nach.zustand).dossiers.entitaeten[pd.id].sichtungen)===JSON.stringify([si])&&exact();
   const brokenPair={...pairedSource,daten:{[pairId]:{...pairedSource.daten[pairId],sichtungen:[{...foreignSi,pin:'PIN-777'}]}}};
   const pairDenied=await planWithPair(pairedBasis,JSON.stringify(brokenPair));
   const changedPair={...pairedSource,daten:{[pairId]:{...pairedSource.daten[pairId],sichtungen:[{...foreignSi,text:'Abweichende Sichtung'}]}}};
   const changed=await planWithPair(pairFirst.nach,JSON.stringify(changedPair));
   const pairIdentity=noPartial(pairDenied)&&noPartial(changed)&&exact();
   // Own dossier identity must be injective: source duplicate identifiers,
   // duplicate type/name, standard aliases and local ambiguous names.
   const dupOwn={...source,eigene:[own,{...own,name:'Andere Identität'}]};
   const dupName={...source,eigene:[own,{...own,id:'P-9103'}]};
   const standardOwn={...source,eigene:[{...own,id:'P-9051'}],bilder:{}};
   const aliased={...source,bilder:{'P-9051':a,'P-0004':b}};
   const fakeKey={...pinSource,bilder:{[imported.id]:a}};
   const localAmbSt=JSON.parse(orig.zustand),localAmbPr=JSON.parse(orig.profil);
   localAmbSt.dossiers.eigene.push({...own,id:'P-0800'},{...own,id:'P-0801'});
   profilSpiegeln(localAmbSt,localAmbPr);
   const localAmb={zustand:JSON.stringify(localAmbSt),profil:JSON.stringify(localAmbPr)};
   const ambiguous=await planWithPair(localAmb,raw);
   const fakeKeyPlan=await planWithPair(one.nach,JSON.stringify(fakeKey));
   const dossierIdentity=(await Promise.all([dupOwn,dupName,standardOwn,aliased].map(x=>prepare(orig,JSON.stringify(x))))).every(noPartial)&&
     noPartial(ambiguous)&&noPartial(fakeKeyPlan)&&/Schlüsselabbildung mehrdeutig/.test(fakeKeyPlan.grund)&&exact();
   // Own edge IDs obey the same reservation and repeat-import contract.
   const edgeLocalSt=JSON.parse(orig.zustand),edgeLocalPr=JSON.parse(orig.profil);
   const edge={id:'V-E1',mission:'STD',von:'P-0003',nach:'P-0004',typ:'Kontakt',richtung:'gerichtet',bewertung:'unbewertet',quelle:'Eigene Angabe',t:opt.zeit};
   edgeLocalSt.dossiers.eigeneKanten=[edge];edgeLocalSt.seq.kante=10;profilSpiegeln(edgeLocalSt,edgeLocalPr);
   const edgeBasis={zustand:JSON.stringify(edgeLocalSt),profil:JSON.stringify(edgeLocalPr)};
   const edgeSource={v:2,eigene:[],eigeneKanten:[{...edge,nach:'P-0005'},{...edge,id:'V-E3',von:'P-0004'}]};
   const edgeRaw=JSON.stringify(edgeSource),edgeFirst=await planWithPair(edgeBasis,edgeRaw);
   if(!edgeFirst.ok)throw Error(edgeFirst.grund);
   const ep=JSON.parse(edgeFirst.nach.profil),es=JSON.parse(edgeFirst.nach.zustand);
   const edgeAgain=await planWithPair(edgeFirst.nach,edgeRaw);
   const edgeImport=JSON.stringify(ep.eigeneKanten[0])===JSON.stringify(edge)&&
     ep.eigeneKanten.some(e=>e.id==='V-E11'&&e.importVon==='V-E1'&&e.nach==='P-0005')&&
     ep.eigeneKanten.some(e=>e.id==='V-E12'&&e.importVon==='V-E3')&&ep.seq.kante===12&&es.seq.kante===12&&
     edgeAgain.ok&&JSON.stringify(JSON.parse(edgeAgain.nach.profil).eigeneKanten)===JSON.stringify(ep.eigeneKanten)&&exact();
   // Zone import respects a retired number even in the temporary v2
   // compatibility view; v3 is restored only after image externalization.
   const zoneReservePr=JSON.parse(orig.profil);zoneReservePr.seq.zone=40;
   const zoneBasis={...orig,profil:JSON.stringify(zoneReservePr)};
   const zoneSource={v:2,eigene:[],eigeneKanten:[],zonen:[{...zone,id:'ZO-005',name:'Reserve Zone',dossier:'P-0003'}],seq:{zone:5}};
   const zoneRaw=JSON.stringify(zoneSource),zoneFirst=await planWithPair(zoneBasis,zoneRaw);
   if(!zoneFirst.ok)throw Error(zoneFirst.grund);
   const zp=JSON.parse(zoneFirst.nach.profil),zoneAgain=await planWithPair(zoneFirst.nach,zoneRaw);
   const zoneReserve=zp.zonen.some(z=>z.id==='ZO-041'&&z.importVon==='ZO-005')&&zp.seq.zone===41&&
     zoneAgain.ok&&JSON.stringify(JSON.parse(zoneAgain.nach.profil).zonen)===JSON.stringify(zp.zonen)&&
     noPartial(await prepare(orig,JSON.stringify({...zoneSource,zonen:[zoneSource.zonen[0],zoneSource.zonen[0]]})))&&exact();
   const unsafeSi={...foreignSi,id:'SI-9007199254740992',pin:undefined};
   const duplicateUid={...foreignSi,id:'SI-002',pin:undefined};
   const siSource=(list)=>({...pairedSource,pins:[],daten:{[pairId]:{...pairedSource.daten[pairId],sichtungen:list}}});
   const siNumbers=noPartial(await prepare(orig,JSON.stringify(siSource([unsafeSi]))))&&
     noPartial(await prepare(orig,JSON.stringify(siSource([{...foreignSi,pin:undefined},duplicateUid]))))&&exact();
   const lastPr=JSON.parse(orig.profil),lastSt=JSON.parse(orig.zustand);
   lastPr.seq.ausgang=20;lastPr.recherche.seq.fall=40;lastSt.seq.notiz=30;
   const lastBasis={zustand:JSON.stringify(lastSt),profil:JSON.stringify(lastPr)};
   const lastSource={v:2,eigene:[{...own,id:'P-9104',name:'Notizimport'}],eigeneKanten:[],
     daten:{'P-9104':{status:null,statusAm:null,notizen:[{id:'DN-002',t:opt.zeit,text:'Alt'}],aktualisiert:opt.zeit}},
     ausgang:[{id:'AO-03',name:'Import Ausgang',art:'Sonstiges',adresse:'',ll:null}],
     recherche:{faelle:[{...pr.recherche.faelle[0],id:'F-005',titel:'Reserve Fall',dossiers:[],pins:[]}],quellen:[],fassungen:[],beobachtungen:[],aussagen:[],seq:{fall:50}}};
   const lastRaw=JSON.stringify(lastSource),lastFirst=await planWithPair(lastBasis,lastRaw);
   if(!lastFirst.ok)throw Error(lastFirst.grund);
   const lp=JSON.parse(lastFirst.nach.profil),ls=JSON.parse(lastFirst.nach.zustand),ld=ls.dossiers.eigene.find(d=>d.name==='Notizimport');
   const lastAgain=await planWithPair(lastFirst.nach,lastRaw);
   const finalReserves=lp.ausgang.some(x=>x.id==='AO-21'&&x.importVon==='AO-03')&&lp.seq.ausgang===21&&
     lp.recherche.faelle.some(x=>x.id==='F-051'&&x.importVon==='F-005')&&lp.recherche.seq.fall===51&&
     ls.dossiers.entitaeten[ld.id].notizen[0].id==='DN-031'&&ls.seq.notiz===31&&lastAgain.ok&&
     JSON.stringify(JSON.parse(lastAgain.nach.profil).ausgang)===JSON.stringify(lp.ausgang)&&
     JSON.stringify(JSON.parse(lastAgain.nach.profil).recherche)===JSON.stringify(lp.recherche)&&exact();
   const cleared=profilLeerenPlanV3(historicPair,localStorage.getItem(AUTH_V3_OUTBOX_KEY),opt.zeit);
   const clearReserve=cleared.ok&&JSON.parse(cleared.nach.profil).seq.pin>=99991&&exact();
   const uidConflict={...pairedSource,daten:{[pairId]:{...pairedSource.daten[pairId],sichtungen:[{...foreignSi,uid:localSi.uid}]}}};
   const uidDenied=noPartial(await planWithPair(pairedBasis,JSON.stringify(uidConflict)))&&exact();
   const refusals=await Promise.all([
     prepare(orig,raw,{freigabe:()=>false}),prepare({...orig,zustand:'{}'}),
     prepare(orig,JSON.stringify({...source,bilder:{[key]:'bad'}})),
     prepare(orig,JSON.stringify({...source,recherche:{fassungen:[{id:'V-001',anhang:'ANH-E-fremd'}]}})),
     prepare(orig,JSON.stringify({...source,gesperrt:[key]})),
     prepare(orig,JSON.stringify({...source,identitaetAnlagen:{'identitaet:haupt:H-01':false}}))
   ]);
   let n=0;const get=IDBObjectStore.prototype.get;
   IDBObjectStore.prototype.get=function(k){if(this.name==='bilder')n++;return get.call(this,k);};
   let revoked;try{revoked=await prepare(orig,raw,{freigabe:()=>n===0});}finally{IDBObjectStore.prototype.get=get;}
   const denied=refusals.every(noPartial)&&noPartial(revoked)&&n===1&&exact();
   const localResearch=pr.recherche,localBinding=localResearch.fassungen.find(x=>x.anhang===localKey);
   if(!localBinding)throw Error('Lokale Belegfixture fehlt');
   const fileSource=JSON.stringify({...source,recherche:localResearch});
   const defaultDenied=noPartial(await prepare(orig,fileSource));
   const verified=await prepare(orig,fileSource,{lokaleDateien:true});
   const matched=verified.ok&&verified.umfang.lokaleDateibindungen===1&&JSON.stringify(JSON.parse(verified.nach.profil).recherche.fassungen.find(x=>x.id===localBinding.id))===JSON.stringify(localBinding);
   const falseHash=JSON.stringify({...source,recherche:{...localResearch,fassungen:localResearch.fassungen.map(x=>({...x,hash:'0'.repeat(64)}))}});
   const unknown=JSON.stringify({...source,recherche:{...localResearch,fassungen:localResearch.fassungen.map(x=>({...x,anhang:'ANH-foreign'}))}});
   const noForeign=noPartial(await prepare(orig,falseHash,{lokaleDateien:true}))&&noPartial(await prepare(orig,unknown,{lokaleDateien:true}));
   await RIDB.put(localKey,new File(['Falscher Beleg'],'lokal.txt',{type:'text/plain'}));
   const badBlob=noPartial(await prepare(orig,fileSource,{lokaleDateien:true}))&&noPartial(await prepare(orig,fileSource,{lokaleDateien:true,fehlendeDateien:true}));
   await RIDB.put(localKey,localFile);
   const remote=JSON.parse(JSON.stringify(localResearch)),foreign='ANH-foreign-P-9101',pin0=pr.pins[0];
   remote.faelle[0].titel='Import Fall';remote.faelle[0].dossiers=[key];remote.faelle[0].pins=[pin0.id];
   remote.fassungen[0].anhang=foreign;
   remote.beobachtungen[0].dossiers=[key];
   const remoteSource={...source,recherche:remote,pins:[{...pin0,name:'Import Pin',ll:[53,14],dossier:key}],
     zonen:[{...zone,unterlagen:[remote.beobachtungen[0].id]}]};
   const remoteText=JSON.stringify(remoteSource);
   let fileReads=0;const nativeGet=IDBObjectStore.prototype.get;
   IDBObjectStore.prototype.get=function(k){if(this.name==='dateien')fileReads++;return nativeGet.call(this,k);};
   let meta;try{meta=await prepare(orig,remoteText,{fehlendeDateien:true});}finally{IDBObjectStore.prototype.get=nativeGet;}
   if(!meta.ok)throw Error(meta.grund);
   const metaProfile=JSON.parse(meta.nach.profil),R=metaProfile.recherche,
     rf=R.faelle.find(x=>x.titel==='Import Fall'),rq=R.quellen.find(x=>x.fall===rf?.id),rv=R.fassungen.find(x=>x.quelle===rq?.id),
     rb=R.beobachtungen.find(x=>x.fassung===rv?.id),ip=metaProfile.pins.find(x=>x.importVon===pin0.id&&x.importName==='Import Pin'),
     iz=metaProfile.zonen.find(x=>x.importVon===zone.id&&x.importName==='Import Zone');
   const missingMeta=!!rv&&rv.anhang===false&&rv.dateiAusstehend?.quellschluessel===foreign&&rv.hash===localBinding.hash&&
     rv.dateiname===localBinding.dateiname&&meta.umfang.fehlendeDateibindungen===1&&fileReads===0&&exact();
   const graph=!!(rf&&rq&&rv&&rb&&ip&&iz&&rf.id!==remote.faelle[0].id&&rf.pins.includes(ip.id)&&
     rq.aktuelleFassung===rv.id&&rb.dossiers.includes(imported.id)&&iz.unterlagen.includes(rb.id)&&iz.dossier===imported.id);
   const localKept=JSON.stringify(R.fassungen.find(x=>x.id===localBinding.id))===JSON.stringify(localBinding);
   const brokenGraph=JSON.stringify({...remoteSource,recherche:{...remote,beobachtungen:[{...remote.beobachtungen[0],fassung:'V-99999'}]}});
   const duplicateGraph=JSON.stringify({...remoteSource,recherche:{...remote,quellen:[...remote.quellen,remote.quellen[0]]}});
   const rejectedGraph=noPartial(await prepare(orig,brokenGraph,{fehlendeDateien:true}))&&noPartial(await prepare(orig,duplicateGraph,{fehlendeDateien:true}));
   // The adapter is only loaded by this test. No production publication.
   const execute=(confirm=()=>true,freigabe=()=>true)=>PROFIL_BILD_IMPORT.ausfuehren(localStorage,indexedDB,{
     vor:orig,freigabe,validieren:bildSchreibValidieren,bestaetigen:confirm,
     planen:(vor,gate)=>prepare(vor,raw,{freigabe:gate})
   });
   const notConfirmed=await execute(()=>false);
   const noConfirm=!notConfirmed.ok&&exact();
   let quotaCount=0,allRollback=true;
   for(const failKey of [STORAGE_KEY+'.geometrie-transaktion',STORAGE_KEY,PROFIL_KEY]){
     let fault=true;
     Storage.prototype.setItem=function(k,v){if(fault&&k===failKey){fault=false;quotaCount++;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
     let result;try{result=await execute();}finally{Storage.prototype.setItem=rawSet;}
     allRollback=allRollback&&!fault&&!result.ok&&exact()&&localStorage.getItem(STORAGE_KEY+'.geometrie-transaktion')===null;
   }
   const retainedDB=await I.oeffnen(indexedDB);
   const retained=(await I.bildLesen(retainedDB,C.referenz(d).ref)).roh===d;retainedDB.close();
   const commit=await execute();
   if(!commit.ok)throw Error(commit.grund);
   const persisted={zustand:localStorage.getItem(STORAGE_KEY),profil:localStorage.getItem(PROFIL_KEY)};
   const committed=commit.paar.zustand===persisted.zustand&&commit.paar.profil===persisted.profil&&JSON.stringify(JSON.parse(persisted.profil))===JSON.stringify(target)&&localStorage.getItem(STORAGE_KEY+'.geometrie-transaktion')===null;
   const two=await prepare(persisted);
   const t2=two.ok?JSON.parse(two.nach.profil):null;
   const repeat=two.ok&&two.datensaetze.length===0&&JSON.stringify(t2.bilder)===JSON.stringify(target.bilder)&&JSON.stringify(t2.galerie)===JSON.stringify(target.galerie)&&t2.eigene.length===target.eigene.length&&t2.zonen.length===target.zonen.length;
   const remoteAfter=await prepare(persisted,remoteText,{fehlendeDateien:true});
   if(!remoteAfter.ok)throw Error(remoteAfter.grund);
   localStorage.setItem(STORAGE_KEY,remoteAfter.nach.zustand);localStorage.setItem(PROFIL_KEY,remoteAfter.nach.profil);
   const remoteRepeat=await prepare(remoteAfter.nach,remoteText,{fehlendeDateien:true});
   const m1=JSON.parse(remoteAfter.nach.profil),m2=remoteRepeat.ok?JSON.parse(remoteRepeat.nach.profil):null;
   const metaRepeat=remoteRepeat.ok&&remoteRepeat.datensaetze.length===0&&JSON.stringify(m1.recherche)===JSON.stringify(m2.recherche)&&JSON.stringify(m1.pins)===JSON.stringify(m2.pins)&&JSON.stringify(m1.zonen)===JSON.stringify(m2.zonen);
   localStorage.setItem(STORAGE_KEY,orig.zustand);localStorage.setItem(PROFIL_KEY,orig.profil);
   const restored=exact(),beforeLive=snapshot(),epoch=BILD_SCHREIB_EPOCHE,revision=BILD_UI_REVISION;
   let scopeSeen=false,output=null;
   const ex=await profilExportLiveV3(s=>{scopeSeen=s.art==='legacy-profil-v2'&&s.externeFassungen===1&&!s.vollsicherung;return true;},t=>{output=t;return true;});
   const liveExport=ex.ok&&scopeSeen&&JSON.parse(output).v===2&&JSON.parse(output).bilder['P-0003']===a&&exact()&&JSON.stringify(snapshot())===JSON.stringify(beforeLive);
   let forbiddenOutput=false;
   const cancelledExport=await profilExportLiveV3(()=>false,()=>{forbiddenOutput=true;return true;});
   const staleExport=await profilExportLiveV3(()=>{bildUiWiderrufen();return true;},()=>{forbiddenOutput=true;return true;});
   const exportDenied=!cancelledExport.ok&&!staleExport.ok&&!forbiddenOutput&&exact();
   VIEW.draft['s2c-fixture']='Nicht verlieren';
   const draftDenied=!(await profilImportLiveV3(raw,'Alt.json',{bestaetigen:()=>true})).ok&&
     !(await profilExportLiveV3(()=>true,()=>true)).ok&&VIEW.draft['s2c-fixture']==='Nicht verlieren'&&exact();
   delete VIEW.draft['s2c-fixture'];
   const cancelledImport=await profilImportLiveV3(raw,'Alt.json',{bestaetigen:()=>false});
   const importDenied=!cancelledImport.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(beforeLive);
   let fault=true;
   Storage.prototype.setItem=function(k,v){if(fault&&k===PROFIL_KEY){fault=false;throw new DOMException('Quota','QuotaExceededError');}return rawSet.call(this,k,v);};
   let failedLive;try{failedLive=await profilImportLiveV3(raw,'Alt.json',{bestaetigen:()=>true});}finally{Storage.prototype.setItem=rawSet;}
   const liveRollback=!fault&&!failedLive.ok&&exact()&&JSON.stringify(snapshot())===JSON.stringify(beforeLive);
   const live=await profilImportLiveV3(raw,'Alt.json',{bestaetigen:s=>s.nichtZusammengefuehrt.includes('unbekannt')});
   if(!live.ok)throw Error(live.grund);
   const installed=PROFIL.eigene.find(x=>x.name==='Import Dossier');
   const liveCommit=exact()&&!!installed&&entitaet(installed.id)===STATE.dossiers.eigene.find(x=>x.id===installed.id)&&
     PROFIL.bilder[installed.id].id===C.referenz(opaque).ref.id&&BILD_SCHREIB_EPOCHE>epoch&&BILD_UI_REVISION>revision;
   const post=await dispatch({type:'PIN_ANGELEGT',ll:[54,15],name:'Nach Import'});
   const writerRebuilt=post.ok&&exact();
   window.__s2cGuiSource=remoteText;
   window.__s2cGuiPositive=raw;
   return {finalReserves,clearReserve,uidDenied,zoneReserve,siNumbers,dossierIdentity,edgeImport,pairRemap,pairIdentity,retiredPin,danglingReserved,sourceIdentity,crossRemap,orphanRejected,historicalKept,relativeEdges,liveExport,exportDenied,draftDenied,importDenied,liveRollback,liveCommit,writerRebuilt,missingMeta,graph,localKept,rejectedGraph,metaRepeat,noWrite,images:!!images,gallery,reservedImport,links,scope,denied,repeat,restored,defaultDenied,matched,noForeign,badBlob,noConfirm,rollback:allRollback&&quotaCount===3,retained,committed};
  });
  assert.deepEqual(result,{finalReserves:true,clearReserve:true,uidDenied:true,zoneReserve:true,siNumbers:true,dossierIdentity:true,edgeImport:true,pairRemap:true,pairIdentity:true,retiredPin:true,danglingReserved:true,sourceIdentity:true,crossRemap:true,orphanRejected:true,historicalKept:true,relativeEdges:true,liveExport:true,exportDenied:true,draftDenied:true,importDenied:true,liveRollback:true,liveCommit:true,writerRebuilt:true,missingMeta:true,graph:true,localKept:true,rejectedGraph:true,metaRepeat:true,noWrite:true,images:true,gallery:true,reservedImport:true,links:true,scope:true,denied:true,repeat:true,restored:true,defaultDenied:true,matched:true,noForeign:true,badBlob:true,noConfirm:true,rollback:true,retained:true,committed:true});
  // UX2a: candidate from actual confirmed app pair, real production
  // mirror and DOM validators, but separate primary storage fixture.
  const ux=await p.evaluate(async()=>{
   const K=PROFIL_BILD_KOORDINATOR.schluessel,vor=bildSchreibPaar(),map=new Map([[K.zustand,vor.zustand],[K.profil,vor.profil]]);
   for(const key of [K.zustand+'.auth',K.zustand+'.auth-ausstehend']){const v=localStorage.getItem(key);if(v!==null)map.set(key,v);}
   const storage={getItem:x=>map.get(x)??null,setItem(x,y){map.set(x,y);},removeItem(x){map.delete(x);}};
   const t='2026-12-11T00:00:00.000Z',b={id:'b1',erfasst:t,fundstelle:null,zitat:'Text'},
    packet={format:'shadow-terminal-dossierpaket',v:1,dossier:{typ:'Organisation',name:'UX2 Fixture',land:'DE',kurzlageFormat:'html-belege',kurzlage:'<b>Lage</b> <span data-beleg="b1">[b1]</span>'},belege:[{id:'f1',titel:'Fall',frage:'Frage',frageFormat:'<b>Frage</b>',zustand:'sammlung',erfasst:t,dossierbezug:true,pins:[],eintraege:[{art:'lage',text:'<b>Text</b>',erfasst:t}],quellen:[{id:'q1',art:'Text',herkunft:'',notiz:'',erfasst:t,aktuelleFassung:'v1',fassungen:[{id:'v1',erfasst:t,textgroesse:4,beobachtungen:[b]}]}]}]};
   const args={vor,datei:new Blob([JSON.stringify(packet)]),modus:'json',scenario:SCENARIO,option:{zeit:t,register:'REG-12345678-ABCDEF01',akteur:{cn:'Fixture',fp:'fp'},ziele:new Map()},freigabe:()=>true,validieren:profilStartZielV3,kanonisch:dossierImportDomKanonischV3};
   let seen=false;
   const result=await DOSSIER_PAKET_IMPORT.ausfuehren(storage,indexedDB,{...args,bestaetigen:x=>{seen=x.paket.dossier.name==='UX2 Fixture'&&map.get(K.profil)===vor.profil;return true;}});
   if(!result.ok)throw Error(result.grund);
   const st=JSON.parse(result.paar.zustand),pr=JSON.parse(result.paar.profil),id=result.umfang.dossier,html=st.dossiers.entitaeten[id].kurzlage;
   const original=JSON.stringify(bildSchreibPaar())===JSON.stringify(vor)&&bildSchreibRohGleich(vor);
   const committed=seen&&map.get(K.profil)===result.paar.profil&&map.get(K.zustand)===result.paar.zustand&&profilStartZielV3(st,pr)&&kurzlageKanon(html)===html&&html.includes('data-unterlage="'+pr.recherche.beobachtungen.at(-1).id+'"');
   return {original,committed};
  });
  assert.deepEqual(ux,{original:true,committed:true});
  // Actual GUI: maintenance is deliberately separate from dossier exchange.
  const wartung=async()=>{
    await p.evaluate(async()=>{const r=await dispatch({type:'NAVIGATION',modul:'profil'});if(!r.ok)throw Error(r.grund);renderModule();});
    await p.click('#reiter-wartung');
    assert.equal(await p.locator('#file-dossier-paket,#btn-dossier-paket-ex').count(),0);
  };
  await wartung();
  const snap=()=>p.evaluate(()=>bildSchreibPaar());
  const idle=()=>p.waitForFunction(()=>!BILD_SCHREIB_AKTIV&&!PROFIL_AUSTAUSCH_UI_AKTIV);
  const base=await snap(),modal=p.locator('#dlg');
  await p.click('#btn-profil-ex');await modal.waitFor({state:'visible'});
  assert.match(await p.locator('#dlg-body').innerText(),/Keine vollständige Sicherung/);
  await p.click('#dlg-cancel');await idle();assert.deepEqual(await snap(),base);
  await p.click('#btn-profil-ex');await modal.waitFor({state:'visible'});
  const download=p.waitForEvent('download');await p.click('#dlg-ok');
  const dl=await download,stream=await dl.createReadStream(),parts=[];
  for await(const part of stream)parts.push(part);
  const exported=JSON.parse(Buffer.concat(parts).toString('utf8'));
  assert.equal(exported.v,2);assert.equal(exported.bilder['P-0003'],'data:image/jpeg;base64,YQ==');
  assert.match(dl.suggestedFilename(),/^fieldterminal-profil-.*\.json$/);await idle();assert.deepEqual(await snap(),base);
  const guiRaw=await p.evaluate(()=>window.__s2cGuiSource);
  const choose=()=>p.locator('#file-profil').setInputFiles({name:'GUI.json',mimeType:'application/json',buffer:Buffer.from(guiRaw)});
  await choose();await modal.waitFor({state:'visible'});
  assert.match(await p.locator('#dlg-body').innerText(),/Fehlende Dateibindungen: 1/);
  assert.match(await p.locator('#dlg-body').innerText(),/unbekannt/);
  await p.keyboard.press('Escape');await idle();assert.deepEqual(await snap(),base);
  await choose();await modal.waitFor({state:'visible'});
  await p.evaluate(()=>Zugang.sperren('S2c GUI Regression'));
  await idle();assert.equal(await modal.isVisible(),false);assert.deepEqual(await snap(),base);
  await p.fill('#gate-pw','pw-test-123');await p.click('#gate-go');
  await p.waitForFunction(()=>!document.body.classList.contains('locked')&&!BILD_SCHREIB_AKTIV&&!AUTH_V3_AKTIV&&!AUTH_PENDING.length);
  await wartung();
  const unlockedBase=await snap();
  await choose();await modal.waitFor({state:'visible'});
  await p.evaluate(()=>bildUiWiderrufen());
  await idle();assert.equal(await modal.isVisible(),false);assert.deepEqual(await snap(),unlockedBase);
  // Positive ordinary GUI profile import, separate from the fault case.
  const positiveRaw=await p.evaluate(()=>window.__s2cGuiPositive);
  await p.locator('#file-profil').setInputFiles({name:'GUI-Erfolg.json',mimeType:'application/json',buffer:Buffer.from(positiveRaw)});
  await modal.waitFor({state:'visible'});await p.click('#dlg-ok');await idle();
  const positive=await p.evaluate(()=>({exact:bildSchreibRohGleich(bildSchreibPaar()),message:$('sys-msg').textContent,log:STATE.log.at(-1).detail}));
  assert.equal(positive.exact,true);assert.match(positive.message,/Profil übernommen/);assert.match(positive.log,/GUI-Erfolg\.json/);
  // UX2b: use the actual shared live boundary, not a fixture store.
  const liveDossier=await p.evaluate(async()=>{
    const packet={format:'shadow-terminal-dossierpaket',v:1,dossier:{typ:'Organisation',name:'UX2 Live Fixture',land:'DE',kurzlage:'Lokaler Import'}};
    const blob=new Blob([JSON.stringify(packet)],{type:'application/json'}),vor=bildSchreibPaar();
    const same=pair=>bildSchreibRohGleich(pair)&&JSON.stringify(bildSchreibPaar())===JSON.stringify(pair);
    let shown=false,blocked=false;
    const cancelled=await dossierImportLiveV3(blob,'json',{bestaetigen:async x=>{
      shown=x.art==='dossier-import'&&x.paket.dossier.name===packet.dossier.name&&same(vor);
      const r=await dispatch({type:'DOSSIER_NOTIZ',id:'P-0003',text:'Nicht während Import'});
      blocked=r?.ok===false;return false;
    }});
    const cancel=shown&&blocked&&!cancelled.ok&&same(vor)&&!BILD_SCHREIB_AKTIV;
    const revoked=await dossierImportLiveV3(blob,'json',{bestaetigen:()=>{bildUiWiderrufen();return true;}});
    const revoke=!revoked.ok&&same(vor)&&!BILD_SCHREIB_AKTIV;
    VIEW.draft['ux2-fixture']='offen';let called=false;
    const draftResult=await dossierImportLiveV3(blob,'json',{bestaetigen:()=>{called=true;return true;}});
    const draft=!draftResult.ok&&!called&&same(vor)&&VIEW.draft['ux2-fixture']==='offen';
    delete VIEW.draft['ux2-fixture'];
    const epoch=BILD_SCHREIB_EPOCHE,rev=BILD_UI_REVISION,logNr=STATE.seq.log,selection=STATE.dossiers.auswahl;
    const result=await dossierImportLiveV3(blob,'json',{bestaetigen:()=>true});
    if(!result.ok)throw Error(result.grund);
    const id=result.umfang.dossier,d=STATE.dossiers.entitaeten[id],after=bildSchreibPaar();
    const receipt=PROFIL.dossierImporte.eintraege.find(x=>x.dossier===id);
    const commit=same(after)&&entitaet(id)?.name===packet.dossier.name&&d.kurzlage==='Lokaler Import'&&
      d.durch.cn===SCENARIO.agent.codename&&/^REG-[A-F0-9]{8}-[A-F0-9]{8}$/.test(d.reg)&&!!receipt&&
      STATE.seq.log===logNr+1&&STATE.log.at(-1).aktion==='Dossier importiert'&&STATE.log.at(-1).detail.includes(id)&&
      STATE.dossiers.auswahl===selection&&BILD_SCHREIB_EPOCHE>epoch&&BILD_UI_REVISION>rev&&!BILD_SCHREIB_AKTIV;
    const repeat=await dossierImportLiveV3(blob,'json',{bestaetigen:()=>{called=true;return true;}});
    const duplicate=repeat.ok&&repeat.status==='bereits-importiert'&&!called&&same(after)&&STATE.seq.log===logNr+1;
    const note=await dispatch({type:'DOSSIER_NOTIZ',id,text:'Nach Dossierimport'});
    const next=note.ok&&bildSchreibRohGleich(bildSchreibPaar())&&STATE.dossiers.entitaeten[id].notizen.some(n=>n.text==='Nach Dossierimport');
    const exportBase=bildSchreibPaar(),log=STATE.seq.log;let outputs=0,review=false,exported=null;
    const out=(b,x)=>{outputs++;exported=b;return true;};
    const cancelledEx=await dossierExportLiveV3(id,{bestaetigen:()=>false,ausgeben:out});
    const revokedEx=await dossierExportLiveV3(id,{bestaetigen:()=>{bildUiWiderrufen();return true;},ausgeben:out});
    const exportDenied=!cancelledEx.ok&&!revokedEx.ok&&outputs===0&&same(exportBase)&&!BILD_SCHREIB_AKTIV;
    const ex=await dossierExportLiveV3(id,{bestaetigen:(x,files)=>{review=x.paket.dossier.name===packet.dossier.name&&files.length===0&&same(exportBase);return true;},ausgeben:out});
    if(!ex.ok)throw Error(ex.grund);
    const checked=await DOSSIER_PAKET_BYTES.pruefen([{pfad:'dossier.json',bytes:new Uint8Array(await exported.arrayBuffer())}],{modus:'json',laender:Object.keys(SCENARIO.laender)});
    const exportOK=review&&outputs===1&&checked.ok&&checked.paket.dossier.notizen.some(n=>n.text==='Nach Dossierimport')&&same(exportBase)&&STATE.seq.log===log&&!BILD_SCHREIB_AKTIV;
    const noBridge=await dossierStandardbildLesenV3('bilder/test.jpg',()=>true).then(()=>false,()=>true);
    return {cancel,revoke,draft,commit,duplicate,next,exportDenied,exportOK,noBridge};
  });
  assert.deepEqual(liveDossier,{cancel:true,revoke:true,draft:true,commit:true,duplicate:true,next:true,exportDenied:true,exportOK:true,noBridge:true});
  await p.evaluate(async()=>{const r=await dispatch({type:'NAVIGATION',modul:'dossier'});if(!r.ok)throw Error(r.grund);renderModule();});
  assert.equal(await p.locator('#btn-profil-ex,#file-profil,#btn-profil-sicherungen,#btn-profil-nutzlast,#btn-profil-v3,#btn-profil-leer').count(),0);
  // UX3a: ordinary dossier panel, real file input, explicit mapping,
  // full text-only preview, checkbox, no output on cancel, real download.
  const uxPacket={format:'shadow-terminal-dossierpaket',v:1,dossier:{typ:'Organisation',name:'UX3 GUI Fixture',land:'DE',kurzlage:'<script>window.__ux3Unsafe=true</script>'},
    beziehungen:[{id:'r1',ziel:{id:'z1',typ:'Person',name:'Quellperson',land:'DE'},typ:'Kontakt',richtung:'beidseitig',bezug:'von',bewertung:'A1',quelle:''}],
    belege:[{id:'f1',titel:'UX3 Fallauszug',frage:'',zustand:'sammlung',erfasst:'2026-12-11T00:00:00Z',dossierbezug:true,pins:[],quellen:[],ausschnitt:true}]};
  const chooseUx=async()=>{await p.click('#btn-dneu');await p.locator('#btn-dossier-paket-in').waitFor({state:'visible'});await p.locator('#file-dossier-paket').setInputFiles({name:'UX3.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(uxPacket))});};
  const baseUx=await snap();
  await p.click('#btn-dneu');
  await p.locator('#file-dossier-paket').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'shadow-terminal-dossierpaket',v:1,dossier:{typ:'Person',name:'Fehlerprobe',land:'DE'},kartenobjekte:[{id:'p1',art:'pin',name:'x'.repeat(75),position:{breite:0,laenge:0}},{id:'p2',art:'pin',name:'y'.repeat(80),position:{breite:0,laenge:0}}]}))});
  await p.locator('#dossier-paket-fehler').waitFor({state:'visible'});
  assert.match(await p.locator('#dossier-paket-fehler').innerText(),/kartenobjekte\[0\]\.name/);
  assert.match(await p.locator('#dossier-paket-fehler').innerText(),/kartenobjekte\[1\]\.name/);
  await p.click('#dlg-ok');await idle();assert.deepEqual(await snap(),baseUx);
  await chooseUx();await modal.waitFor({state:'visible'});
  assert.match(await p.locator('#dlg-title').innerText(),/Beziehungsziele/);
  assert.equal(await p.locator('#dlg-ok').isDisabled(),true);
  await p.selectOption('#dossier-paket-ziel-0','P-0003');
  assert.equal(await p.locator('#dlg-ok').isEnabled(),true);
  await p.click('#dlg-ok');
  await p.locator('#dossier-paket-vorschau').waitFor({state:'visible'});
  assert.match(await p.locator('#dossier-paket-inhalt').innerText(),/window\.__ux3Unsafe/);
  assert.equal(await p.evaluate(()=>window.__ux3Unsafe),undefined);
  assert.match(await p.locator('#dossier-paket-teilfall').innerText(),/unvollständig/);
  assert.equal(await p.locator('#dlg-ok').isDisabled(),true);
  await p.click('#dlg-cancel');await idle();assert.deepEqual(await snap(),baseUx);
  await chooseUx();await modal.waitFor({state:'visible'});await p.selectOption('#dossier-paket-ziel-0','P-0003');await p.click('#dlg-ok');
  await p.locator('#dossier-paket-vorschau').waitFor({state:'visible'});
  await p.check('#dlg-pflicht');await p.click('#dlg-ok');await idle();
  const uxState=await p.evaluate(()=>{
    const e=PROFIL.eigene.find(e=>e.name==='UX3 GUI Fixture'),f=PROFIL.recherche.faelle.find(f=>f.titel==='UX3 Fallauszug');
    return {id:e?.id,fall:f?.id,partial:f?.ausschnitt,edge:STATE.dossiers.eigeneKanten.some(k=>k.von===e?.id&&k.nach==='P-0003'),
      exact:bildSchreibRohGleich(bildSchreibPaar()),unsafe:window.__ux3Unsafe};
  });
  assert.equal(uxState.partial,true);assert.equal(uxState.edge,true);assert.equal(uxState.exact,true);assert.equal(uxState.unsafe,undefined);
  await p.evaluate(async id=>{await xOeffnen(id);},uxState.fall);
  await p.locator('#x-fall-ausschnitt').waitFor({state:'visible'});
  await p.evaluate(async id=>{const r=await dispatch({type:'DOSSIER_GEOEFFNET',id,navigieren:true});if(!r.ok)throw Error(r.grund);renderModule();},uxState.id);
  const exportUx=await snap();
  await p.click('#btn-dossier-paket-ex');await p.locator('#dossier-paket-vorschau').waitFor({state:'visible'});
  assert.match(await p.locator('#dossier-paket-teilfall').innerText(),/unvollständig/);
  await p.click('#dlg-cancel');await idle();assert.deepEqual(await snap(),exportUx);
  await p.click('#btn-dossier-paket-ex');await p.locator('#dossier-paket-vorschau').waitFor({state:'visible'});
  await p.check('#dlg-pflicht');const uxDownload=p.waitForEvent('download');await p.click('#dlg-ok');
  const ud=await uxDownload,us=await ud.createReadStream(),up=[];for await(const chunk of us)up.push(chunk);
  const exportedUx=JSON.parse(Buffer.concat(up).toString('utf8'));await idle();
  assert.equal(exportedUx.dossier.name,'UX3 GUI Fixture');assert.equal(exportedUx.belege[0].ausschnitt,true);
  assert.match(ud.suggestedFilename(),/^shadow-dossier-.*\.json$/);assert.deepEqual(await snap(),exportUx);
  // UX3b-1: actual shared-case binding.
  await p.evaluate(async ({fall})=>{
    const r=await dispatch({type:'V3_FALL_BEZUG',modulDaten:{id:fall,art:'dossiers',ziel:'P-0003',loesen:false}});
    if(!r.ok)throw Error(r.grund);
  },uxState);
  const sharedBase=await snap();
  await p.click('#btn-dossier-paket-ex');
  await p.locator('#dossier-gemeinsame-auswahl').waitFor({state:'visible'});
  assert.equal(await p.locator('#dlg-ok').isDisabled(),true);
  assert.equal(await p.locator('#dossier-falltext-0').isChecked(),false);
  await p.click('#dlg-cancel');await idle();assert.deepEqual(await snap(),sharedBase);
  await p.click('#btn-dossier-paket-ex');await p.locator('#dossier-gemeinsame-auswahl').waitFor({state:'visible'});
  await p.check('#dossier-falltext-0');await p.click('#dlg-ok');
  await p.locator('#dossier-paket-vorschau').waitFor({state:'visible'});
  assert.match(await p.locator('#dossier-paket-teilumfang').innerText(),/1 Dossierbezüge/);
  assert.equal(await p.locator('#dlg-ok').isDisabled(),true);
  await p.check('#dlg-pflicht');const sharedDownload=p.waitForEvent('download');await p.click('#dlg-ok');
  const sd=await sharedDownload,sds=await sd.createReadStream(),sharedParts=[];for await(const chunk of sds)sharedParts.push(chunk);
  const sharedPacket=JSON.parse(Buffer.concat(sharedParts).toString('utf8'));await idle();
  assert.equal(sharedPacket.belege[0].ausschnitt,true);
  assert.equal(sharedPacket.belege[0].dossierbezug,true);
  assert.deepEqual(await snap(),sharedBase);
  // A publication exception after a confirmed commit must be reported
  // as stored and locked, not as a retryable cancelled import.
  await wartung();await choose();await modal.waitFor({state:'visible'});
  await p.evaluate(()=>{window.__s2cApply=aenderungenAnwenden;aenderungenAnwenden=()=>{throw Error('fixture publication fault');};});
  await p.click('#dlg-ok');await idle();
  const postCommit=await p.evaluate(()=>{
    aenderungenAnwenden=window.__s2cApply;
    const raw=JSON.parse(localStorage.getItem(PROFIL_KEY));
    return {locked:!Store.schreibenErlaubt(),stored:raw.recherche.fassungen.some(f=>f.dateiAusstehend?.quellschluessel==='ANH-foreign-P-9101'),
      message:document.getElementById('sys-msg').textContent,dialog:$('dlg').open};
  });
  assert.equal(postCommit.locked,true);assert.equal(postCommit.stored,true);assert.equal(postCommit.dialog,false);assert.match(postCommit.message,/gespeichert.*neu laden/i);
  assert.deepEqual(errors,[]);
  console.log('S2c-2a: detached legacy import, opaque payload, remapping, gallery conflicts and repeat planning');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
