/* K5a: pure spherical geometry. Storage coordinates [lat,lon], renderer [lon,lat].
   Public calculations take the detached result of normalisieren(). No I/O. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.KARTE_GEOMETRIE=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const R=6371000,D=Math.PI/180,MAXLAT=85.051129,MAXR=1000000,MAXSPAN=500000,MAXPTS=256;
 const MINEDGE=.1,MINAREA=.1,MINANGLE=.1*D,EPS=.0001,STEP=10000;
 const clamp=x=>Math.max(-1,Math.min(1,x));
 // Preserve in-range doubles exactly. Modulo arithmetic on an already
 // valid longitude can move an exact rectangle boundary by several ULP.
 // The half-open canonical interval still identifies +180 with -180.
 const wrap=x=>x>=-180&&x<180?x||0:((x+180)%360+360)%360-180;
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const norm=a=>Math.hypot(...a), scale=(a,k)=>a.map(x=>x*k), add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]);
 const unit=a=>scale(a,1/norm(a)), angle=(a,b)=>Math.atan2(norm(cross(a,b)),dot(a,b));
 const vec=ll=>[Math.cos(ll[0]*D)*Math.cos(ll[1]*D),Math.cos(ll[0]*D)*Math.sin(ll[1]*D),Math.sin(ll[0]*D)];
 const llOf=v=>[Math.atan2(v[2],Math.hypot(v[0],v[1]))/D,wrap(Math.atan2(v[1],v[0])/D)];
 const valid=ll=>Array.isArray(ll)&&ll.length===2&&ll.every(Number.isFinite)&&Math.abs(ll[0])<=MAXLAT&&Math.abs(ll[1])<=180;
 const round=x=>Math.round(x*1e7)/1e7||0;
 const canonical=ll=>[round(ll[0]),round(wrap(ll[1]))===180?-180:round(wrap(ll[1]))];
 const dist=(a,b)=>R*angle(vec(a),vec(b));
 class Invalid extends Error{}
 const need=(x,msg)=>{if(!x)throw new Invalid(msg);};
 function input(ll){
  need(valid(ll),'Koordinaten ungültig');
  const p=canonical(ll);need(valid(p),'Koordinaten außerhalb Mercator');return p;
 }
 // Nearest point on the minor great-circle arc, including endpoints.
 function arcNearest(p,a,b){
  const n=cross(a,b),len=norm(n),ab=angle(a,b);
  let best=Math.min(angle(p,a),angle(p,b));
  if(len<1e-15||ab>=Math.PI-1e-10)return best;
  const u=scale(n,1/len),v=sub(p,scale(u,dot(p,u)));
  if(norm(v)>1e-15){
   const q=unit(v);
   if(Math.abs(angle(a,q)+angle(q,b)-ab)<=1e-10)best=Math.min(best,angle(p,q));
  }
  return best;
 }
 // Gnomonic projection: minor great-circle edges are exactly straight.
 // Diameter <=500km gives a well-conditioned common hemisphere.
 function frame(ll){
  const c=vec(ll),e=[-Math.sin(ll[1]*D),Math.cos(ll[1]*D),0],n=cross(c,e);
  return {project(v){const k=dot(c,v);return k>0?[R*dot(e,v)/k,R*dot(n,v)/k]:null;},
   inverse(q){return llOf(unit(add(c,add(scale(e,q[0]/R),scale(n,q[1]/R)))));}};
 }
 const len2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const side=(a,b,c)=>{const d=orient(a,b,c),t=EPS*len2(a,b);return Math.abs(d)<=t?0:Math.sign(d);};
 const on=(a,b,p)=>side(a,b,p)===0&&p[0]>=Math.min(a[0],b[0])-EPS&&p[0]<=Math.max(a[0],b[0])+EPS&&p[1]>=Math.min(a[1],b[1])-EPS&&p[1]<=Math.max(a[1],b[1])+EPS;
 function intersects(a,b,c,d){
  const x=side(a,b,c),y=side(a,b,d),z=side(c,d,a),w=side(c,d,b);
  return x*y<0&&z*w<0||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);
 }
 function inside(p,q){
  if(!p)return false;let yes=false;
  for(let i=0,j=q.length-1;i<q.length;j=i++){
   const a=q[i],b=q[j];if(on(a,b,p))return true;
   if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;
  }return yes;
 }
 // Exact signed solid angle of triangles on the sphere. Difference vectors
 // avoid catastrophic cancellation in determinant for very small polygons.
 function areaSigned(v){
  const a=v[0];let s=0;
  for(let i=1;i<v.length-1;i++){
   const b=v[i],c=v[i+1];
   s+=2*Math.atan2(dot(a,cross(sub(b,a),sub(c,a))),1+dot(a,b)+dot(b,c)+dot(c,a));
  }return s*R*R;
 }
 function arcLatExtrema(a,b){
  const n=cross(a,b),len=norm(n);if(len<1e-15)return [];
  const u=scale(n,1/len),z=[0,0,1],p=sub(z,scale(u,dot(z,u)));
  if(norm(p)<1e-15)return [];
  const q=unit(p),ab=angle(a,b);
  return [q,scale(q,-1)].filter(v=>Math.abs(angle(a,v)+angle(v,b)-ab)<1e-10).map(v=>llOf(v)[0]);
 }
 function arcInMercator(a,b){return arcLatExtrema(a,b).every(y=>Math.abs(y)<=MAXLAT);}
 // Geographic bounds (west,south,east,north); circles may span an
 // unwrapped antimeridian. Extrema are analytic, not ring-sample bounds.
 function bounds(g){
  if(g.typ==='kreis'){
   const [lat,lon]=g.ll,d=g.r/R,dx=Math.asin(clamp(Math.sin(d)/Math.cos(lat*D)))/D;
   return [lon-dx,lat-d/D,lon+dx,lat+d/D];
  }
  if(g.typ==='rechteck'){const [a,b]=g.ecken;return [a[1],a[0],b[1],b[0]];}
  const p=g.punkte,v=p.map(vec),lat=p.map(q=>q[0]),lon=p.map(q=>q[1]);
  for(let i=0;i<v.length;i++)lat.push(...arcLatExtrema(v[i],v[(i+1)%v.length]));
  return [Math.min(...lon),Math.min(...lat),Math.max(...lon),Math.max(...lat)];
 }
 function diameter(p){
  need(Math.max(...p.map(x=>x[1]))-Math.min(...p.map(x=>x[1]))<180,'Datumsgrenze/Longitude-Spanne nicht unterstützt');
  const v=p.map(vec);
  for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++)
   need(angle(v[i],v[j])*R<=MAXSPAN,'Ausdehnung über 500 km');
  return v;
 }
 const rectPoints=g=>{const [a,b]=g.ecken;return [a,[a[0],b[1]],b,[b[0],a[1]]];};
 function rectangle(ecken){
  need(Array.isArray(ecken)&&ecken.length===2,'Zwei Rechteckecken erforderlich');
  const [a,b]=ecken.map(input),g={typ:'rechteck',v:1,ecken:[[Math.min(a[0],b[0]),Math.min(a[1],b[1])],[Math.max(a[0],b[0]),Math.max(a[1],b[1])]]};
  const p=rectPoints(g);diameter(p);
  need(p.every((x,i)=>dist(x,p[(i+1)%4])>=MINEDGE),'Rechteckkante zu kurz');
  need(masse(g).flaeche>=MINAREA,'Rechteckfläche zu klein');return g;
 }
 function polygon(punkte){
  need(Array.isArray(punkte)&&punkte.length>=3&&punkte.length<=MAXPTS,'Polygon benötigt 3–256 Eckpunkte');
  let p=punkte.map(input);const v=diameter(p),f=frame(p[0]),q=v.map(f.project);
  for(let i=0;i<p.length;i++){
   for(let j=i+1;j<p.length;j++)need(angle(v[i],v[j])*R>=MINEDGE,'Eckpunkte zu nah oder doppelt');
   const j=(i+1)%p.length,k=(i+p.length-1)%p.length;
   need(arcInMercator(v[i],v[j]),'Kante außerhalb Mercator');
   const a=unit(sub(v[k],scale(v[i],dot(v[i],v[k])))),b=unit(sub(v[j],scale(v[i],dot(v[i],v[j]))));
   need(angle(a,b)>=MINANGLE,'Polygonwinkel zu klein');
   for(let m=i+1;m<p.length;m++){
    const n=(m+1)%p.length;if(m===j||n===i)continue;
    need(!intersects(q[i],q[j],q[m],q[n]),'Polygon schneidet oder berührt sich');
   }
  }
  const area=areaSigned(v);need(Math.abs(area)>=MINAREA,'Polygonfläche zu klein');
  // Canonical record order, independent of start vertex and winding.
  if(area<0)p=p.slice().reverse();
  let first=0;for(let i=1;i<p.length;i++)if(p[i][0]<p[first][0]||p[i][0]===p[first][0]&&p[i][1]<p[first][1])first=i;
  return {typ:'polygon',v:1,punkte:p.slice(first).concat(p.slice(0,first))};
 }
 function normalisieren(z){
  try{
   need(z&&typeof z==='object'&&!Array.isArray(z),'Zonendatensatz fehlt');
   let g;
   if(Object.prototype.hasOwnProperty.call(z,'geometrie')){
    const x=z.geometrie;
    need(x&&typeof x==='object'&&x.v===1,'Geometrieversion ungültig');
    need(!Object.prototype.hasOwnProperty.call(z,'r'),'Widersprüchlicher Kreisradius');
    if(x.typ==='rechteck')g=rectangle(x.ecken);
    else if(x.typ==='polygon')g=polygon(x.punkte);
    else throw new Invalid('Geometrietyp unbekannt');
   }else{
    need(valid(z.ll)&&Number.isFinite(z.r)&&z.r>0&&z.r<=MAXR,'Kreis ungültig');
    need(Math.abs(z.ll[0])+z.r/R/D<=MAXLAT,'Kreis außerhalb Mercator');
    // Keep old center and radius unrounded; no persisted migration.
    g={typ:'kreis',ll:z.ll.slice(),r:z.r};
   }
   return {ok:true,geometrie:g,ll:referenz(g)};
  }catch(e){if(e instanceof Invalid)return {ok:false,grund:e.message};throw e;}
 }
 function masse(g){
  if(g.typ==='kreis'){const d=g.r/R;return {flaeche:4*Math.PI*R*R*Math.sin(d/2)**2,umfang:2*Math.PI*R*Math.sin(d)};}
  if(g.typ==='rechteck'){
   const [a,b]=g.ecken,lo=(b[1]-a[1])*D,la=(b[0]-a[0])*D,mid=(b[0]+a[0])*D/2;
   return {flaeche:R*R*lo*2*Math.cos(mid)*Math.sin(la/2),umfang:R*(2*la+lo*(Math.cos(a[0]*D)+Math.cos(b[0]*D)))};
  }
  const v=g.punkte.map(vec);return {flaeche:Math.abs(areaSigned(v)),umfang:v.reduce((s,a,i)=>s+R*angle(a,v[(i+1)%v.length]),0)};
 }
 function referenz(g){
  if(g.typ==='kreis')return g.ll.slice();
  if(g.typ==='rechteck'){const [a,b]=g.ecken;return [(a[0]+b[0])/2,(a[1]+b[1])/2];}
  // Deterministic interior point: widest interior interval on scanlines
  // between distinct vertex heights in the same gnomonic projection.
  const f=frame(g.punkte[0]),q=g.punkte.map(p=>f.project(vec(p))),ys=[...new Set(q.map(p=>p[1]))].sort((a,b)=>a-b);
  let best=null,width=0;
  for(let j=1;j<ys.length;j++){
   const y=(ys[j-1]+ys[j])/2,xs=[];
   for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];if((a[1]>y)!==(b[1]>y))xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));}
   xs.sort((a,b)=>a-b);for(let i=1;i<xs.length;i+=2)if(xs[i]-xs[i-1]>width){width=xs[i]-xs[i-1];best=[(xs[i]+xs[i-1])/2,y];}
  }return best?f.inverse(best):g.punkte[0].slice();
 }
 function enthaelt(g,ll){
  if(!valid(ll))return false;
  if(g.typ==='kreis')return dist(g.ll,ll)<=g.r+EPS;
  if(g.typ==='rechteck'){const [a,b]=g.ecken,x=wrap(ll[1]);return ll[0]>=a[0]&&ll[0]<=b[0]&&x>=a[1]&&x<=b[1];}
  const f=frame(g.punkte[0]);return inside(f.project(vec(ll)),g.punkte.map(p=>f.project(vec(p))));
 }
 function abstand(g,ll){
  if(!valid(ll))return null;if(enthaelt(g,ll))return 0;
  if(g.typ==='kreis')return Math.max(0,dist(g.ll,ll)-g.r);
  const p=vec(ll);
  if(g.typ==='rechteck'){
   const [a,b]=g.ecken,q=rectPoints(g),x=wrap(ll[1]);
   let best=Math.min(arcNearest(p,vec(q[1]),vec(q[2])),arcNearest(p,vec(q[3]),vec(q[0])));
   for(const lat of [a[0],b[0]])for(const lon of [a[1],b[1],...(x>=a[1]&&x<=b[1]?[x]:[])])best=Math.min(best,angle(p,vec([lat,lon])));
   return R*best;
  }
  const v=g.punkte.map(vec);return R*Math.min(...v.map((a,i)=>arcNearest(p,a,v[(i+1)%v.length])));
 }
 function ziel(ll,r,az){
  const lat=ll[0]*D,lon=ll[1]*D,d=r/R;
  const y=Math.asin(clamp(Math.sin(lat)*Math.cos(d)+Math.cos(lat)*Math.sin(d)*Math.cos(az)));
  return [y/D,(lon+Math.atan2(Math.sin(az)*Math.sin(d)*Math.cos(lat),Math.cos(d)-Math.sin(lat)*Math.sin(y)))/D];
 }
 function ring(g){
  let q=[];
  if(g.typ==='kreis'){
   const n=Math.max(64,Math.ceil(masse(g).umfang/STEP));
   for(let i=0;i<n;i++)q.push(ziel(g.ll,g.r,i/n*2*Math.PI));
  }else{
   const p=g.typ==='rechteck'?rectPoints(g):g.punkte;
   for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length],v=vec(a),w=vec(b),d=angle(v,w);
    const parallel=g.typ==='rechteck'&&a[0]===b[0];
    const length=parallel?R*Math.cos(a[0]*D)*Math.abs(b[1]-a[1])*D:d*R;
    const n=Math.max(1,Math.ceil(length/STEP));
    for(let j=0;j<n;j++){
     const t=j/n;
     q.push(j===0?a.slice():parallel?[a[0],a[1]+t*(b[1]-a[1])]:llOf(unit(add(scale(v,Math.sin((1-t)*d)),scale(w,Math.sin(t*d))))));
    }
   }
  }
  const coordinates=q.map(p=>[p[1],p[0]]);
  // An exact -180° meridian can acquire +180° from atan2 roundoff.
  if(g.typ!=='kreis')for(let i=1;i<coordinates.length;i++){
   const prev=coordinates[i-1][0];while(coordinates[i][0]-prev>180)coordinates[i][0]-=360;
   while(coordinates[i][0]-prev< -180)coordinates[i][0]+=360;
  }
  coordinates.push(coordinates[0].slice());
  return {type:'Polygon',coordinates:[coordinates]};
 }
 function laenge(p){
  if(!Array.isArray(p)||p.length<2||p.length>MAXPTS||!p.every(valid))return null;
  let m=0;for(let i=1;i<p.length;i++)m+=dist(p[i-1],p[i]);return m;
 }
 // Advanced measurement paths: exact spherical lengths, continuous
 // longitude for the sampled minor arcs. A bounded render budget keeps
 // the cost independent of repeated near-global legs. Legacy laenge
 // and the old two-point measurement remain unchanged.
 function messPfad(p){
  const fail=grund=>({ok:false,grund});
  if(!Array.isArray(p)||p.length<2||p.length>MAXPTS||!p.every(valid))return fail('2–256 gültige Messpunkte erforderlich');
  const v=p.map(vec),abschnitte=[],boegen=[];
  let gesamt=0,stufen=0;
  for(let i=1;i<v.length;i++){
   const a=v[i-1],b=v[i],d=angle(a,b),m=d*R;
   if(m<MINEDGE)return fail('Messpunkte zu nah oder doppelt');
   if(Math.PI-d<1e-10)return fail('Antipodale Messpunkte: Großkreis nicht eindeutig');
   if(!arcInMercator(a,b))return fail('Messbogen außerhalb Mercator');
   const n=Math.max(1,Math.ceil(m/STEP));
   gesamt+=m;stufen+=n;
   if(stufen>4096)return fail('Messstrecke zu ausgedehnt (max. 4096 Renderabschnitte)');
   abschnitte.push(m);boegen.push({a,b,d,n});
  }
  const coordinates=[[p[0][1],p[0][0]]];
  for(let i=0;i<boegen.length;i++){
   const {a,b,d,n}=boegen[i];
   for(let j=1;j<=n;j++){
    const t=j/n,ll=j===n?p[i+1]:llOf(unit(add(scale(a,Math.sin((1-t)*d)),scale(b,Math.sin(t*d)))));
    let lon=ll[1],prev=coordinates.at(-1)[0];
    while(lon-prev>180)lon-=360;while(lon-prev< -180)lon+=360;
    coordinates.push([lon,ll[0]]);
   }
  }
  return {ok:true,abschnitte,gesamt,linie:{type:'LineString',coordinates}};
 }
 function peilung(a,b){
  if(!valid(a)||!valid(b))return null;
  const d=angle(vec(a),vec(b));if(d<1e-12||Math.PI-d<1e-12)return null;
  const la=a[0]*D,lb=b[0]*D,dl=(b[1]-a[1])*D;
  return (Math.atan2(Math.sin(dl)*Math.cos(lb),Math.cos(la)*Math.sin(lb)-Math.sin(la)*Math.cos(lb)*Math.cos(dl))/D+360)%360;
 }
 function winkel(a,b,c){
  const p=peilung(b,a),q=peilung(b,c);return p===null||q===null?null:Math.abs(wrap(p-q));
 }
 return Object.freeze({normalisieren,masse,referenz,enthaelt,abstand,ring,bounds,laenge,messPfad,peilung,winkel,grenzen:Object.freeze({R,MAXLAT,MAXR,MAXSPAN,MAXPTS,MINEDGE,MINAREA,MINANGLE:MINANGLE/D,EPS,STEP})});
});
