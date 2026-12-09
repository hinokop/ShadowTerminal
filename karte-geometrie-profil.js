/* K5: profile format boundary, verified backup and journalled raw commit.
   No UI or application-state mutation. Production integration remains gated. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./karte-geometrie'));
 else root.KARTE_GEOMETRIE_PROFIL=factory(root.KARTE_GEOMETRIE);
})(typeof globalThis==='object'?globalThis:this,function(G){
 'use strict';
 const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const neu=z=>object(z)&&own(z,'geometrie');
 const kopie=x=>JSON.parse(JSON.stringify(x));
 const idOk=z=>typeof z.id==='string'&&/^ZO-\d{3,15}$/.test(z.id);
 const fail=(grund,id)=>({ok:false,grund,...(id?{id}: {})});
 // Reject the whole incoming new-geometry profile before ID remapping,
 // merging or attachment writes. Old circles are not normalized or deleted.
 // Shared v3 image-reference schema; never access image payloads here.
 function bildRefOk(r){
  return object(r)&&Object.keys(r).length===5&&['v','typ','id','laenge','hash'].every(k=>own(r,k))&&
   r.v===1&&r.typ==='jpeg-data-url'&&typeof r.hash==='string'&&/^[a-f0-9]{64}$/.test(r.hash)&&
   r.id==='B1-'+r.hash&&Number.isSafeInteger(r.laenge)&&r.laenge>='data:image/jpeg;base64,'.length&&r.laenge<450000;
 }
 function bildReferenzen(p){
  if(!object(p)||p.v!==3)return null;
  const refs=new Map();let bindungen=0;
  function add(r){
   if(!bildRefOk(r)||refs.has(r.id)&&refs.get(r.id).laenge!==r.laenge)throw 0;
   if(!refs.has(r.id))refs.set(r.id,{...r});
   bindungen++;
  }
  try{
   if(own(p,'bilder')){if(!object(p.bilder))return null;Object.values(p.bilder).forEach(add);}
   if(own(p,'galerie')){
    if(!object(p.galerie))return null;
    for(const l of Object.values(p.galerie)){
     if(!Array.isArray(l))return null;
     for(const f of l){if(!object(f)||!own(f,'bild'))return null;add(f.bild);}
    }
   }
   return {referenzen:[...refs.values()],bindungen};
  }catch(e){return null;}
 }
 function vorbereiten(p,{v2=false,v3=false}={}){
  if(!object(p))return fail('Profil ist kein Objekt');
  if(p.v!==1&&!(v2&&p.v===2)&&!(v3&&p.v===3))return fail('Profilversion nicht unterstützt');
  if(p.v===3&&!bildReferenzen(p))return fail('Bildreferenzen ungültig');
  if(own(p,'zonen')&&!Array.isArray(p.zonen))return fail('Zonenliste ungültig');
  const z=p.zonen||[], counts=new Map();
  for(const x of z)if(object(x)&&typeof x.id==='string')counts.set(x.id,(counts.get(x.id)||0)+1);
  const geos=new Map();
  for(let i=0;i<z.length;i++){
   const x=z[i];if(!neu(x))continue;
   if(p.v!==2&&p.v!==3)return fail('Geometrie erfordert Profilversion 2 oder 3');
   if(!idOk(x)||counts.get(x.id)!==1)return fail('Geometrie-Kennung ungültig oder mehrfach',idOk(x)?x.id:null);
   const r=G.normalisieren(x);
   if(!r.ok||r.geometrie.typ==='kreis')return fail('Neue Geometrie ungültig',x.id);
   geos.set(i,r);
  }
  let q;try{q=kopie(p);}catch(e){return fail('Profil nicht serialisierbar');}
  for(const [i,r] of geos){
   q.zonen[i].geometrie=r.geometrie;
   q.zonen[i].ll=r.ll.slice();
  }
  return {ok:true,profil:q,neueGeometrien:geos.size};
 }
 // Read once. Missing is distinct from empty, invalid or inaccessible.
 // Production enables v2 only under the exclusive document lease.
 // Default callers still accept v1 only.
 function laden(speicher,key,{v2=false}={}){
  let roh;
  try{roh=speicher.getItem(key);}catch(e){return {status:'lesefehler',roh:null,grund:'Das gespeicherte Profil konnte nicht gelesen werden'};}
  if(roh===null)return {status:'fehlt',roh:null};
  let p;try{p=JSON.parse(roh);}catch(e){return {status:'gesperrt',roh,grund:'Das gespeicherte Profil ist nicht lesbar'};}
  const r=vorbereiten(p,{v2});
  if(!r.ok)return {status:'gesperrt',roh,grund:r.grund,id:r.id};
  return {status:'vorhanden',roh,profil:r.profil};
 }
 // Preserve the original v1 text before a later verified v2 commit. An
 // existing distinct backup is never overwritten; a readback is mandatory.
 // A stale original, full storage or inaccessible backup fails closed.
 function v1Sichern(speicher,key,erwartet){
  if(erwartet!==null&&typeof erwartet!=='string')return fail('Ungültiger erwarteter Rohtext');
  try{
   if(speicher.getItem(key)!==erwartet)return fail('Profil wurde zwischenzeitlich geändert');
   if(erwartet===null)return {ok:true,schluessel:null};
   const p=JSON.parse(erwartet);
   if(!vorbereiten(p).ok)return fail('Kein gültiger v1-Ausgangsstand');
   const basis=key+'.v1-sicherung';
   for(let i=0;i<100;i++){
    const k=basis+(i?'.'+i:'');const vor=speicher.getItem(k);
    if(vor===erwartet)return speicher.getItem(key)===erwartet?{ok:true,schluessel:k}:fail('Profil wurde zwischenzeitlich geändert');
    if(vor!==null)continue;
    speicher.setItem(k,erwartet);
    if(speicher.getItem(k)!==erwartet)return fail('Profilsicherung nicht bestätigt');
    if(speicher.getItem(key)!==erwartet)return fail('Profil wurde zwischenzeitlich geändert');
    return {ok:true,schluessel:k};
   }
   return fail('Kein freier Sicherungsschlüssel');
  }catch(e){return fail('Profilsicherung fehlgeschlagen');}
 }

 // K5b-2a: synchronous two-key transaction with a durable undo journal.
 // Caller owns authorization, state-schema validation and the single-writer
 // lifecycle. No application state, UI or Store flags are changed here.
 const rohOk=x=>x===null||typeof x==='string';
 const paarOk=x=>object(x)&&own(x,'zustand')&&own(x,'profil')&&rohOk(x.zustand)&&rohOk(x.profil);
 const paarGleich=(a,b)=>a.zustand===b.zustand&&a.profil===b.profil;
 const schluessel=k=>({zustand:k,profil:k+'.profil',journal:k+'.geometrie-transaktion'});
 const lesen=(s,k)=>({zustand:s.getItem(k.zustand),profil:s.getItem(k.profil)});
 const sperre=grund=>({ok:false,grund,sperren:true});
 const schreiben=(s,k,v)=>{if(v===null)s.removeItem(k);else s.setItem(k,v);if(s.getItem(k)!==v)throw Error('Readback');};
 function pruefePaar(vor,nach,{v3=false}={}){
  if(!paarOk(vor)||!paarOk(nach)||nach.zustand===null||nach.profil===null)return false;
  try{
   if(vor.zustand!==null&&!object(JSON.parse(vor.zustand)))return false;
   if(!object(JSON.parse(nach.zustand)))return false;
   const a=vor.profil===null?null:JSON.parse(vor.profil), b=JSON.parse(nach.profil);
   if(a?.v===3||b.v===3){
    if(!v3||a?.v!==3||b.v!==3||vor.zustand===null)return false;
   }
   if(vor.profil!==null&&!vorbereiten(a,{v2:true,v3}).ok)return false;
   const r=vorbereiten(b,{v2:true,v3});
   if(!r.ok||JSON.stringify(r.profil)!==JSON.stringify(b))return false;
   if(a&&a.v===2&&b.v!==2)return false;
   if((!a||a.v===1)&&b.v===2&&r.neueGeometrien===0)return false;
   return true;
  }catch(e){return false;}
 }
 // Both journal sides must be recoverable. Caller supplies a synchronous
 // confirmation of an already verified inventory; no IDB access here.
 function v3Refs(vor,nach){
  const a=bildReferenzen(JSON.parse(vor.profil)),b=bildReferenzen(JSON.parse(nach.profil));
  if(!a||!b)throw Error('Bildreferenzen');
  const refs=new Map(a.referenzen.map(r=>[r.id,r]));
  for(const r of b.referenzen){
   if(refs.has(r.id)&&refs.get(r.id).laenge!==r.laenge)throw Error('Bildreferenzkonflikt');
   refs.set(r.id,r);
  }
  return [...refs.values()];
 }
 function v3Grenze(s,k,vor,nach,bilderGueltig){
  try{return s.getItem(k+'.bildmigration')===null&&typeof bilderGueltig==='function'&&bilderGueltig(v3Refs(vor,nach))===true;}
  catch(e){return false;}
 }
 // Journal v2, SHA-256 over exact UTF-16LE raw text.
 const SHA_K=[
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
 function rohHash(s){
  if(s===null)return null;
  const len=s.length*2,bits=len*8,padded=Math.ceil((len+9)/64)*64;
  const h=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]),w=new Uint32Array(64);
  const rot=(x,n)=>(x>>>n)|(x<<(32-n));
  function byte(i){
   if(i<len)return (s.charCodeAt(Math.floor(i/2))>>>((i&1)*8))&255;
   if(i===len)return 128;
   if(i>=padded-8)return Math.floor(bits/2**((padded-1-i)*8))&255;
   return 0;
  }
  for(let off=0;off<padded;off+=64){
   if(off+64<=len){
    // Full blocks: two UTF-16LE code units per big-endian SHA word.
    // The byte/padding path is only needed for the final 1–2 blocks.
    let j=off/2;
    for(let i=0;i<16;i++,j+=2){
     const x=s.charCodeAt(j),y=s.charCodeAt(j+1);
     w[i]=((x&255)<<24)|((x>>>8)<<16)|((y&255)<<8)|(y>>>8);
    }
   }else for(let i=0;i<16;i++){const j=off+4*i;w[i]=(byte(j)<<24)|(byte(j+1)<<16)|(byte(j+2)<<8)|byte(j+3);}
   for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=w[i-16]+(rot(x,7)^rot(x,18)^(x>>>3))+w[i-7]+(rot(y,17)^rot(y,19)^(y>>>10));}
   let a=h[0],b=h[1],c=h[2],d=h[3],e=h[4],f=h[5],g=h[6],z=h[7];
   for(let i=0;i<64;i++){
    const t1=(z+(rot(e,6)^rot(e,11)^rot(e,25))+((e&f)^(~e&g))+SHA_K[i]+w[i])>>>0;
    const t2=((rot(a,2)^rot(a,13)^rot(a,22))+((a&b)^(a&c)^(b&c)))>>>0;
    z=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
   }
   h[0]+=a;h[1]+=b;h[2]+=c;h[3]+=d;h[4]+=e;h[5]+=f;h[6]+=g;h[7]+=z;
  }
  return Array.from(h,x=>x.toString(16).padStart(8,'0')).join('');
 }
 const fingerprint=s=>s===null?null:[s.length,rohHash(s)];
 const fpOk=x=>x===null||(Array.isArray(x)&&x.length===2&&Number.isSafeInteger(x[0])&&x[0]>=0&&typeof x[1]==='string'&&/^[a-f0-9]{64}$/.test(x[1]));
 function fpGleich(s,f){return f===null?s===null:typeof s==='string'&&s.length===f[0]&&rohHash(s)===f[1];}
 // Ordered field lists preserve original raw key ordering; an unchanged
 // field is a reference into the current primary, never a stored copy.
 // At most the last confirmed commit per storage object is retained.
 // Exact raw string equality is mandatory. The cache is never consulted
 // by recovery or used as a substitute for the storage readback gates.
 const letzterCommit=new WeakMap();
 function pack(a,b,alt){
  const vorher=alt&&alt.roh===a?alt.fp:fingerprint(a);
  const fp=[vorher,a===b?vorher:fingerprint(b)];
  if(a===b)return {art:'gleich',fp};
  if(a===null||b===null)return {art:'roh',fp,werte:[a,b]};
  const A=JSON.parse(a),B=JSON.parse(b);
  if(JSON.stringify(A)!==a||JSON.stringify(B)!==b)return {art:'roh',fp,werte:[a,b]};
  // Recurse into changed object dictionaries (e.g. images during an
  // import). Arrays remain literal; avoid inventing array identities.
  function fields(o,other){
   return Object.keys(o).map(k=>{
    if(!own(other,k))return [k,o[k]];
    if(JSON.stringify(o[k])===JSON.stringify(other[k]))return [k];
    if(object(o[k])&&object(other[k]))return [k,'objekt',fields(o[k],other[k])];
    return [k,o[k]];
   });
  }
  return {art:'felder',fp,werte:[fields(A,B),fields(B,A)]};
 }
 function unpack(p,aktuell){
  if(!object(p)||!Array.isArray(p.fp)||p.fp.length!==2||!p.fp.every(fpOk))throw Error('Journalfingerprint');
  if(!fpGleich(aktuell,p.fp[0])&&!fpGleich(aktuell,p.fp[1]))throw Error('Fremdstand');
  let v;
  if(p.art==='gleich')v=[aktuell,aktuell];
  else if(p.art==='roh'&&Array.isArray(p.werte)&&p.werte.length===2&&p.werte.every(rohOk))v=p.werte;
  else if(p.art==='felder'&&Array.isArray(p.werte)&&p.werte.length===2){
   const o=JSON.parse(aktuell);
   function restore(fields,source){
    if(!Array.isArray(fields)||!object(source))throw Error('Journalfelder');
    const seen=new Set(),out=Object.create(null);
    for(const f of fields){
     if(!Array.isArray(f)||![1,2,3].includes(f.length)||typeof f[0]!=='string'||seen.has(f[0]))throw Error('Journalfeld');
     seen.add(f[0]);
     if(f.length===1){if(!own(source,f[0]))throw Error('Journalreferenz');out[f[0]]=source[f[0]];}
     else if(f.length===2)out[f[0]]=f[1];
     else{
      if(f[1]!=='objekt'||!own(source,f[0])||!object(source[f[0]]))throw Error('Journalobjekt');
      out[f[0]]=restore(f[2],source[f[0]]);
     }
    }
    return out;
   }
   v=p.werte.map(fields=>JSON.stringify(restore(fields,o)));
  }else throw Error('Journalformat');
  if(!v.every((x,i)=>fpGleich(x,p.fp[i]))||!v.includes(aktuell))throw Error('Journalrekonstruktion');
  return v;
 }
 function sichernPlan(s,k,vor,nach){
  if(vor.profil===null||JSON.parse(vor.profil).v!==1||JSON.parse(nach.profil).v!==2)return null;
  const basis=k.profil+'.v1-sicherung';
  for(let i=0;i<100;i++){
   const key=basis+(i?'.'+i:''),raw=s.getItem(key);
   if(raw===vor.profil)return {key,neu:false};
   if(raw===null)return {key,neu:true};
  }
  throw Error('Kein freier Sicherungsschlüssel');
 }
 function sicherungOk(b,k,vor,nach){
  if(b===null)return vor.profil===null||JSON.parse(vor.profil).v!==1||JSON.parse(nach.profil).v!==2;
  if(!object(b)||typeof b.key!=='string'||typeof b.neu!=='boolean'||vor.profil===null||JSON.parse(vor.profil).v!==1||JSON.parse(nach.profil).v!==2)return false;
  const basis=k.profil+'.v1-sicherung';
  return Array.from({length:100},(_,i)=>basis+(i?'.'+i:'')).includes(b.key);
 }
 function sicherungRuecknahme(s,b,vor){
  if(!b||!b.neu)return;
  const ist=s.getItem(b.key);
  if(ist===null)return;
  if(ist!==vor.profil)throw Error('Fremde Sicherung');
  schreiben(s,b.key,null);
 }
 function belegung(s){
  try{let n=0;if(!Number.isSafeInteger(s.length)||typeof s.key!=='function')return null;
   for(let i=0;i<s.length;i++){const k=s.key(i),v=s.getItem(k);if(k!==null&&v!==null)n+=k.length+v.length;}return n;
  }catch(e){return null;}
 }
 // Diagnostics only after the unchanged pair has been confirmed.
 // Shared v1 has no journal reservation; never invent a peak estimate.
 function schreibFehler(s,e,mehr=null,sicherung=null){
  const belegt=belegung(s),knapp=e?.name==='QuotaExceededError';
  const mb=n=>(2*n/1000000).toLocaleString('de-DE',{maximumFractionDigits:2});
  const belegtext=belegt===null?'':'Belegt nach Rücknahme: '+belegt.toLocaleString('de-DE')+' UTF-16-Zeichen (ca. '+mb(belegt)+' MB Text).';
  let grund='Änderung nicht gespeichert. Gespeicherter Bestand unverändert.',detail;
  if(knapp){
   grund=sicherung!==null?'Änderung nicht gespeichert: Für die einmalige Profilumstellung wird eine vollständige Sicherung benötigt (ca. '+mb(sicherung)+' MB Text). Dafür reicht der Browserspeicher nicht aus.':'Änderung nicht gespeichert: Der Browserspeicher reicht nicht aus.';
   grund+=' Große Dossierbilder extern sichern und anschließend verkleinern oder entfernen.';
   detail=(mehr===null?'':'Zusätzlicher Spitzenbedarf: '+mehr.toLocaleString('de-DE')+' UTF-16-Zeichen (ca. '+mb(mehr)+' MB Text). ')+(belegtext?belegtext+' ':'')+'Freie Browserquote nicht zuverlässig ermittelbar.';
  }else{
   grund+=' Schreibzugriff fehlgeschlagen; Speicherstand prüfen.';
   // Do not leak arbitrary exception payloads into a status or imply
   // exhausted storage for a non-quota error.
   detail='Schreibfehler; keine Quotenüberschreitung bestätigt.'+(belegtext?' '+belegtext:'');
  }
  return {ok:false,grund,speicherDetail:detail,speicherknapp:knapp,mehr,belegt};
 }
 function bedarf(k,vor,nach,raw,b){
  const len=v=>v===null?0:v.length;
  const delta=f=>len(nach[f])-len(vor[f])+(vor[f]===null?k[f].length:0);
  return k.journal.length+raw.length+(b?.neu?b.key.length+len(vor.profil):0)+Math.max(0,delta('zustand'),delta('zustand')+delta('profil'));
 }
 // Undo never discards the journal until both old primaries and the
 // attempt-owned backup cleanup are confirmed.
 function ruecknahme(s,k,raw,j){
  try{
   if(s.getItem(k.journal)!==raw)return sperre('Transaktionsjournal verändert');
   const ist=lesen(s,k);
   for(const f of ['zustand','profil'])if(ist[f]!==j.vor[f]&&ist[f]!==j.nach[f])return sperre('Fremder Speicherstand neben Transaktionsjournal');
   const len=v=>v===null?0:v.length;
   for(const f of ['zustand','profil'].sort((a,b)=>(len(j.vor[a])-len(ist[a]))-(len(j.vor[b])-len(ist[b])))){
    if(s.getItem(k.journal)!==raw)return sperre('Transaktionsjournal verändert');
    const v=s.getItem(k[f]);
    if(v===j.vor[f])continue;
    if(v!==j.nach[f])return sperre('Fremder Speicherstand neben Transaktionsjournal');
    schreiben(s,k[f],j.vor[f]);
   }
   if(!paarGleich(lesen(s,k),j.vor)||s.getItem(k.journal)!==raw)return sperre('Rücknahme nicht bestätigt');
   sicherungRuecknahme(s,j.sicherung,j.vor);
   schreiben(s,k.journal,null);
   return {ok:true,status:'zurueckgenommen'};
  }catch(e){return sperre('Rücknahme nicht bestätigt; Transaktionsjournal prüfen');}
 }
 // Read-only reconstruction for asynchronous v3 recovery preflight.
 function journalVorbereiten(s,k,{zustandGueltig,v3=false}={}){
  const keys=schluessel(k);
  try{
   const raw=s.getItem(keys.journal);
   if(raw===null)return {ok:true,status:'kein-journal'};
   let j=JSON.parse(raw);
   if(!object(j))return sperre('Ungültiges Transaktionsjournal');
   const ist=lesen(s,keys);
   if(j.v===2||(v3&&j.v===3)){
    const [a,b]=unpack(j.zustand,ist.zustand),[c,d]=unpack(j.profil,ist.profil);
    j={v:j.v,vor:{zustand:a,profil:c},nach:{zustand:b,profil:d},sicherung:j.sicherung};
    if(!sicherungOk(j.sicherung,keys,j.vor,j.nach))return sperre('Ungültige Journalsicherung');
   }else if(j.v===1)j={v:1,vor:j.vor,nach:j.nach};
   else return sperre('Ungültiges Transaktionsjournal');
   if(!pruefePaar(j.vor,j.nach,{v3:j.v===3&&v3}))return sperre('Ungültiges Transaktionsjournal');
   if(j.v===3&&(JSON.parse(j.vor.profil).v!==3||JSON.parse(j.nach.profil).v!==3||j.sicherung!==null||s.getItem(k+'.bildmigration')!==null))return sperre('Ungültige v3-Journalgrenze');
   if(zustandGueltig&&[j.vor.zustand,j.nach.zustand].some(v=>v!==null&&!zustandGueltig(JSON.parse(v))))return sperre('Zustandsformat im Transaktionsjournal ungültig');
   if(['zustand','profil'].some(f=>ist[f]!==j.vor[f]&&ist[f]!==j.nach[f]))return sperre('Fremder Speicherstand neben Transaktionsjournal');
   return {ok:true,status:'vorbereitet',raw,j,ist,referenzen:j.v===3?v3Refs(j.vor,j.nach):[]};
  }catch(e){return sperre('Transaktionsjournal nicht lesbar oder Fremdstand');}
 }
 function wiederanlauf(s,k,{zustandGueltig,v3=false,bilderGueltig}={}){
  const p=journalVorbereiten(s,k,{zustandGueltig,v3});
  if(!p.ok||p.status==='kein-journal')return p;
  const keys=schluessel(k);
  try{
   if(p.j.v===3&&!v3Grenze(s,k,p.j.vor,p.j.nach,bilderGueltig))return sperre('v3-Bildbestand nicht bestätigt');
   if(s.getItem(keys.journal)!==p.raw||!paarGleich(lesen(s,keys),p.ist))return sperre('Transaktionsjournal oder Rohpaar verändert');
   return ruecknahme(s,keys,p.raw,p.j);
  }catch(e){return sperre('Transaktionsjournal nicht bestätigt');}
 }
 function transaktion(s,k,vor,nach,{v3=false,bilderGueltig}={}){
  const keys=schluessel(k);
  if(!pruefePaar(vor,nach,{v3}))return fail('Ungültiger Transaktionsstand');
  const version=JSON.parse(nach.profil).v===3?3:2;
  if(version===3&&!v3Grenze(s,k,vor,nach,bilderGueltig))return sperre('v3-Bildbestand nicht bestätigt');
  let j,raw,reserviert,journalVersucht=false,mehr=0;
  const speicherFehler=e=>schreibFehler(s,e,mehr,j?.sicherung?.neu?vor.profil.length:null);
  try{
   if(s.getItem(keys.journal)!==null)return sperre('Offenes Transaktionsjournal');
   if(!paarGleich(lesen(s,keys),vor))return fail('Speicherstand wurde zwischenzeitlich geändert');
   if(paarGleich(vor,nach))return {ok:true,status:'unveraendert'};
   const b=sichernPlan(s,keys,vor,nach);
   j={v:version,vor:{...vor},nach:{...nach},sicherung:b};
   const letzter=letzterCommit.get(s);
   const alt=letzter?.basis===k?letzter:null;
   const zs=pack(vor.zustand,nach.zustand,alt?.zustand),ps=pack(vor.profil,nach.profil,alt?.profil);
   raw=JSON.stringify({v:version,zustand:zs,profil:ps,sicherung:b});
   mehr=bedarf(keys,vor,nach,raw,b);
   if(s.getItem(keys.journal)!==null)return sperre('Offenes Transaktionsjournal');
   if(!paarGleich(lesen(s,keys),vor))return fail('Speicherstand wurde zwischenzeitlich geändert');
   if(version===3&&!v3Grenze(s,k,vor,nach,bilderGueltig))return sperre('v3-Bildbestand nicht bestätigt');
   if(!paarGleich(lesen(s,keys),vor)||s.getItem(keys.journal)!==null)return sperre('Speicherstand verändert');
   // Reserve the computed peak in the journal itself BEFORE any backup
   // or primary mutation. Trailing JSON whitespace is valid recovery
   // data, so interruption even before shrinking is recoverable. This is
   // a real browser quota probe, not an estimate of free quota. UTF-16
   // accounting is diagnostic; subsequent writes still need readback.
   reserviert=raw+' '.repeat(Math.max(0,mehr-keys.journal.length-raw.length));
   journalVersucht=true;
   schreiben(s,keys.journal,reserviert);
   if(reserviert!==raw)schreiben(s,keys.journal,raw);
   if(!paarGleich(lesen(s,keys),vor)||s.getItem(keys.journal)!==raw)throw Error('Fremdstand');
   if(b){
    if(s.getItem(b.key)!==(b.neu?null:vor.profil))throw Error('Sicherung verändert');
    if(b.neu)schreiben(s,b.key,vor.profil);
    if(s.getItem(b.key)!==vor.profil)throw Error('Sicherung nicht bestätigt');
   }
   for(const f of ['zustand','profil']){
    if(s.getItem(keys.journal)!==raw||s.getItem(keys[f])!==vor[f])throw Error('Stale');
    if(vor[f]!==nach[f])schreiben(s,keys[f],nach[f]);
   }
   if(!paarGleich(lesen(s,keys),nach)||s.getItem(keys.journal)!==raw)throw Error('Readback');
   schreiben(s,keys.journal,null);
   // Only update after the journal removal has been confirmed.
   letzterCommit.set(s,{basis:k,zustand:{roh:nach.zustand,fp:zs.fp[1]},profil:{roh:nach.profil,fp:ps.fp[1]}});
   return {ok:true,status:'gespeichert'};
  }catch(e){
   letzterCommit.delete(s);
   if(!journalVersucht)return fail('Speicherprüfung fehlgeschlagen: '+(e.message||''));
   try{
    const aktuell=s.getItem(keys.journal);
    if(aktuell===null)return paarGleich(lesen(s,keys),vor)?speicherFehler(e):sperre('Transaktionsausgang nicht bestätigt');
    if(aktuell!==raw&&aktuell!==reserviert)return sperre('Transaktionsjournal verändert');
    const r=ruecknahme(s,keys,aktuell,j);
    return r.ok?{...speicherFehler(e),zurueckgenommen:true}:r;
   }catch(ex){return sperre('Transaktionsausgang nicht bestätigt');}
  }
 }
 // Legacy shared-v1 mode cannot use a recovery journal while other
 // cooperating v1 documents hold shared leases. Preserve its synchronous
 // last-writer contract, but check the raw pair, verify each write and
 // roll back ONLY our own attempted values on an ordinary write failure.
 // This is not a crash-atomic or cross-document transaction.
 function transaktionGeteilt(s,k,vor,nach){
  if(!pruefePaar(vor,nach))return fail('Ungültiger Transaktionsstand');
  try{if(JSON.parse(nach.profil).v!==1||(vor.profil!==null&&JSON.parse(vor.profil).v!==1))return fail('Geteilter Zugriff nur für v1');}catch(e){return fail('Profilformat ungültig');}
  const keys=schluessel(k),attempted=[];
  let erwartet={...vor};
  try{
   if(s.getItem(keys.journal)!==null)return sperre('Offenes Transaktionsjournal');
   if(!paarGleich(lesen(s,keys),vor))return fail('Speicherstand wurde zwischenzeitlich geändert');
   for(const f of ['zustand','profil']){
    if(vor[f]===nach[f])continue;
    if(s.getItem(keys.journal)!==null||!paarGleich(lesen(s,keys),erwartet))throw Error('Fremdstand');
    attempted.push(f);schreiben(s,keys[f],nach[f]);erwartet[f]=nach[f];
   }
   if(s.getItem(keys.journal)!==null||!paarGleich(lesen(s,keys),nach))throw Error('Readback');
   return {ok:true,status:attempted.length?'gespeichert':'unveraendert'};
  }catch(e){
   try{
    if(s.getItem(keys.journal)!==null)return sperre('Offenes Transaktionsjournal');
    const ist=lesen(s,keys);
    for(const f of ['zustand','profil'])if(ist[f]!==vor[f]&&(!attempted.includes(f)||ist[f]!==nach[f]))return sperre('Fremder Speicherstand; Rücknahme nicht bestätigt');
    for(const f of attempted.reverse()){
     if(s.getItem(keys.journal)!==null)return sperre('Offenes Transaktionsjournal');
     const v=s.getItem(keys[f]);if(v===vor[f])continue;
     if(v!==nach[f])return sperre('Fremder Speicherstand; Rücknahme nicht bestätigt');
     schreiben(s,keys[f],vor[f]);
    }
    if(!paarGleich(lesen(s,keys),vor)||s.getItem(keys.journal)!==null)return sperre('Rücknahme nicht bestätigt');
    return {...schreibFehler(s,e),zurueckgenommen:true};
   }catch(ex){return sperre('Rücknahme nicht bestätigt');}
  }
 }
 // K5b-3: detached, authorized action preparation. The revision is
 // runtime-only, canonical and conservative (all record fields, not just
 // coordinates); an intervening note/check/link change invalidates a draft.
 function kanon(x){
  if(Array.isArray(x))return '['+x.map(kanon).join(',')+']';
  if(object(x))return '{'+Object.keys(x).sort().filter(k=>x[k]!==undefined).map(k=>JSON.stringify(k)+':'+kanon(x[k])).join(',')+'}';
  return JSON.stringify(x===undefined?null:x);
 }
 function zoneRevision(z){
  if(!object(z)||!idOk(z))return null;
  const n=G.normalisieren(z);if(!n.ok)return null;
  const q=kopie(z);q.ll=n.ll;
  if(n.geometrie.typ!=='kreis')q.geometrie=n.geometrie;
  return kanon(q);
 }
 // Input shape is only geometry, never a caller-controlled metadata patch.
 // New IDs are allocated from the latest profile; edits never change type.
 function zoneVorbereiten(p,a,{zeit,v2=false,v3=false}={}){
  if(!object(a)||!['anlegen','bearbeiten'].includes(a.art)||typeof zeit!=='string'||!Number.isFinite(Date.parse(zeit)))return fail('Ungültige Zonenaktion');
  const b=vorbereiten(p,{v2,v3});if(!b.ok)return b;
  const q=b.profil;
  if(!Array.isArray(q.zonen)||!object(q.seq)||!Array.isArray(q.gesperrt))return fail('Unvollständiger Profilstand');
  const form=a.form;
  if(!object(form)||Object.keys(form).some(k=>!['ll','r','geometrie'].includes(k)))return fail('Ungültige Form');
  const n=G.normalisieren(form);if(!n.ok)return fail('Geometrie ungültig');
  const typ=n.geometrie.typ;
  if(typ==='kreis'&&n.geometrie.r<1)return fail('Neuer Radius unter einem Meter');
  if(typ!=='kreis'&&!v2&&!(v3&&q.v===3))return fail('Neue Geometrie noch nicht freigegeben');
  let z,alt=null;
  if(a.art==='bearbeiten'){
   if(!idOk(a))return fail('Ungültige Zonenkennung');
   const hits=q.zonen.filter(x=>object(x)&&x.id===a.id);
   if(hits.length!==1)return fail('Zone fehlt oder ist nicht eindeutig');
   z=hits[0];
   if(z.dossier&&q.gesperrt.includes(z.dossier))return fail('Zone gesperrt');
   const rev=zoneRevision(z);
   if(!rev||typeof a.revision!=='string'||rev!==a.revision)return fail('Zonenentwurf veraltet');
   alt=G.normalisieren(z);
   if(alt.geometrie.typ!==typ)return fail('Formumwandlung nicht unterstützt');
   if(kanon(alt.geometrie)===kanon(n.geometrie))return {ok:true,status:'unveraendert',id:z.id};
  }else{
   if(a.id!==undefined||a.revision!==undefined)return fail('Neuanlage darf keine Kennung vorgeben');
   const seq=q.seq.zone===undefined?0:q.seq.zone;
   if(!Number.isSafeInteger(seq)||seq<0)return fail('Ungültiger Zonenzähler');
   let max=seq;
   for(const x of q.zonen)if(object(x)&&idOk(x))max=Math.max(max,Number(x.id.slice(3)));
   if(max>=999999999999999)return fail('Zonenzähler erschöpft');
   let nr=1;const namen=new Set(q.zonen.filter(object).map(x=>x.name));
   while(namen.has('Zone '+nr))nr++;
   q.seq.zone=max+1;
   const name=typeof a.name==='string'&&a.name.trim()?a.name.trim().slice(0,60):'Zone '+nr;
   z={id:'ZO-'+String(q.seq.zone).padStart(3,'0'),name,notiz:'',unterlagen:[],t:zeit,stand:zeit};
   q.zonen.push(z);
  }
  z.ll=n.ll.slice();
  if(typ==='kreis'){delete z.geometrie;z.r=n.geometrie.r;}
  else{delete z.r;z.geometrie=n.geometrie;if(q.v!==3)q.v=2;}
  const fertig=vorbereiten(q,{v2,v3});if(!fertig.ok)return fertig;
  const aktion=alt?'Zone geändert':'Zone angelegt';
  const formName=typ==='kreis'?'Radius '+z.r+' m':typ==='rechteck'?'Rechteck':'Polygon';
  return {ok:true,status:'vorbereitet',id:z.id,profil:fertig.profil,ereignis:{modul:'Karte',aktion,objekt:z.id,objektName:z.name,zonenSchutz:{id:z.id,dossiers:[z.dossier].filter(Boolean)},detail:z.name+', '+formName}};
 }
 // Commit only from an explicitly supplied, current raw pair. No live
 // application mutation/rendering; caller must own single-writer lifecycle,
 // live authorization, schema validation and publication after success.
 function zoneTransaktion(s,k,vor,a,{zeit,v2=false,v3=false,bilderGueltig,zustandGueltig,logLimit=600}={}){
  if(!paarOk(vor)||vor.zustand===null||vor.profil===null||typeof zustandGueltig!=='function'||!Number.isSafeInteger(logLimit)||logLimit<1)return fail('Unvollständiger Transaktionsauftrag');
  let st,pr,plan;
  try{
   st=JSON.parse(vor.zustand);pr=JSON.parse(vor.profil);
   if(!zustandGueltig(st)||!object(st.seq)||!Number.isSafeInteger(st.seq.log)||st.seq.log<0||st.seq.log>=Number.MAX_SAFE_INTEGER||!Array.isArray(st.log))return fail('Zustand ungültig');
   plan=zoneVorbereiten(pr,a,{zeit,v2,v3});if(!plan.ok)return plan;
    if(pr.v===3&&!v3Grenze(s,k,vor,vor,bilderGueltig))return sperre('v3-Bildbestand nicht bestätigt');
   // Check the expected pair even on no-op. No write or log on no-op.
   const keys=schluessel(k);
   if(s.getItem(keys.journal)!==null)return sperre('Offenes Transaktionsjournal');
   if(!paarGleich(lesen(s,keys),vor))return fail('Speicherstand wurde zwischenzeitlich geändert');
   if(plan.status==='unveraendert')return plan;
   const P=plan.profil.kartenProtokoll;
   if(!object(P)||!Number.isSafeInteger(P.seq)||P.seq<0||P.seq>=Number.MAX_SAFE_INTEGER||!Array.isArray(P.eintraege)||![0,24,48,72].includes(P.frist))return fail('Kartenprotokoll ungültig');
   const e=plan.ereignis;
   st.log.push({id:++st.seq.log,t:zeit,modul:e.modul,aktion:e.aktion,detail:e.detail,zonenSchutz:e.zonenSchutz});
   if(st.log.length>logLimit)st.log.splice(0,st.log.length-logLimit);
   P.eintraege.push({id:'KP-'+String(++P.seq).padStart(3,'0'),t:zeit,art:'Zone',aktion:e.aktion,text:e.detail,objekt:e.objekt,objektName:String(e.objektName||e.objekt).slice(0,60),zonenSchutz:e.zonenSchutz});
   if(P.frist){const grenze=Date.parse(zeit)-P.frist*3600000;P.eintraege=P.eintraege.filter(x=>Date.parse(x.t)>=grenze);}
   if(!zustandGueltig(st))return fail('Zielzustand ungültig');
   const nach={zustand:JSON.stringify(st),profil:JSON.stringify(plan.profil)};
   const r=transaktion(s,k,vor,nach,{v3,bilderGueltig});
   return r.ok?{...r,id:plan.id,zustand:st,profil:plan.profil}:r;
  }catch(e){return fail('Zonenaktion konnte nicht vorbereitet werden');}
 }
 // Detached zone-only import plan. The full profile import must first
 // resolve dossier and observation IDs, then pass those mappings here.
 // No live globals, no persistence, no mutation of either input.
 function zonenImportPlan(lokal,quelle,{dossierZuordnen=()=>null,unterlageZuordnen=()=>null,v3=false,kennungsreserve=v3}={}){
  const A=vorbereiten(lokal,{v2:true,v3}),B=vorbereiten(quelle,{v2:true});
  if(!A.ok)return A;if(!B.ok)return B;
  if(typeof dossierZuordnen!=='function'||typeof unterlageZuordnen!=='function')return fail('Importabbildung ungültig');
  const q=A.profil,eing=B.profil.zonen||[];
  if(!object(q.seq))return fail('Lokaler Zonenzähler fehlt');
  const a=q.seq.zone===undefined?0:q.seq.zone,b=B.profil.seq?.zone===undefined?0:B.profil.seq.zone;
  const maxId=999999999999999;
  if(![a,b].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=maxId))return fail('Zonenzähler ungültig');
  q.zonen=q.zonen||[];
  const nummer=x=>object(x)&&idOk(x)?Number(x.id.slice(3)):0;
  let reserve=a;
  if(kennungsreserve){
   for(const liste of [q.zonen,eing]){
    const ids=new Set();
    for(const z of liste){
     if(!object(z)||!idOk(z)||nummer(z)<1||z.id!=='ZO-'+String(nummer(z)).padStart(3,'0')||ids.has(z.id))return fail('Zonenkennung ungültig oder mehrfach');
     ids.add(z.id);
    }
   }
   for(const z of q.zonen)reserve=Math.max(reserve,nummer(z));
  }
  let max=Math.max(reserve,b);
  for(const z of q.zonen.concat(eing))max=Math.max(max,nummer(z));
  let neuAnzahl=0,konflikte=0,doppelt=0,verworfen=0;
  const abbildung=[];
  const inhalt=z=>{const c={...z};for(const k of ['id','name','importVon','importName'])delete c[k];return c;};
  // Canonical comparisons for new shapes; existing circle comparisons
  // deliberately retain the original legacy JSON/order semantics.
  const gleich=(x,y)=>neu(x)||neu(y)?kanon(x)===kanon(y):JSON.stringify(x)===JSON.stringify(y);
  try{
   for(const x0 of eing){
    // Preserve the established incoming circle eligibility contract.
    // New shapes already have a derived, finite reference from preflight.
    if(!object(x0)||typeof x0.id!=='string'||!Array.isArray(x0.ll)||x0.ll.length!==2||!x0.ll.every(v=>isFinite(v)))continue;
    const x=kopie(x0),v0=verworfen;
    if(x.dossier){
     const id=dossierZuordnen(x.dossier);
     if(typeof id==='string'&&id)x.dossier=id;
     else{delete x.dossier;verworfen++;}
    }
    const u0=Array.isArray(x.unterlagen)?x.unterlagen:[];
    x.unterlagen=Array.from(new Set(u0.map(unterlageZuordnen).filter(u=>typeof u==='string'&&u)));
    verworfen+=u0.length-x.unterlagen.length;
    const hits=q.zonen.filter(y=>object(y)&&y.id===x.id);
    let id=x.id;
    if(!hits.length&&(!kennungsreserve||nummer(x)>reserve)){q.zonen.push(x);neuAnzahl++;}
    else if(hits.length===1&&gleich(hits[0],x)){doppelt++;verworfen=v0;}
    else{
     const bereits=q.zonen.find(y=>object(y)&&y.importVon===x.id&&y.importName===(x.name||'Zone')&&gleich(inhalt(y),inhalt(x)));
     if(bereits){id=bereits.id;doppelt++;verworfen=v0;}
     else{
      if(max>=maxId)return fail('Zonenzähler erschöpft');
      id='ZO-'+String(++max).padStart(3,'0');
      q.zonen.push({...x,id,name:(x.name||'Zone')+' (Import '+x.id+')',importVon:x.id,importName:x.name||'Zone'});
      konflikte++;
     }
    }
    abbildung.push({von:x0.id,nach:id});
   }
   q.seq.zone=max;
   // A v2 source with only legacy circles does not force local migration.
   if(q.v!==3&&q.zonen.some(neu))q.v=2;
   const fertig=vorbereiten(q,{v2:true,v3});if(!fertig.ok)return fertig;
   return {ok:true,profil:fertig.profil,neu:neuAnzahl,konflikte,doppelt,verworfen,abbildung};
  }catch(e){return fail('Zonenimport konnte nicht vorbereitet werden');}
 }
 return Object.freeze({vorbereiten,laden,v1Sichern,rohHash,bildRefOk,bildReferenzen,transaktion,transaktionGeteilt,journalVorbereiten,wiederanlauf,zoneRevision,zoneVorbereiten,zoneTransaktion,zonenImportPlan});
});
