'use strict';
const G=require('../karte-geometrie');
const R=6371000,D=Math.PI/180;
let n=0;
function check(v,label){n++;if(!v)throw new Error(label);}
function near(a,b,t,label){check(Number.isFinite(a)&&Math.abs(a-b)<=t,label+': '+a+' vs '+b);}
function equal(a,b,label){check(JSON.stringify(a)===JSON.stringify(b),label);}
function valid(z){const r=G.normalisieren(z);check(r.ok,'valid geometry: '+r.grund);return r;}
function invalid(z){check(!G.normalisieren(z).ok,'reject '+JSON.stringify(z));}
const poly=punkte=>({geometrie:{v:1,typ:'polygon',punkte}}),rect=ecken=>({geometrie:{v:1,typ:'rechteck',ecken}});
// Old records remain unchanged and use the exact legacy spherical radius.
for(const r of [.5,1,50,100,200,300,500,1000,2000,1000000]){
 const z={id:'ZO-014',ll:[52.520012345,13.40506789],r},before=JSON.stringify(z);
 const x=valid(z),g=x.geometrie,d=r/R;
 equal(x.ll,z.ll,'legacy center unchanged');equal(JSON.stringify(z),before,'no record mutation');
 near(G.masse(g).flaeche,4*Math.PI*R*R*Math.sin(d/2)**2,.001,'circle area');
 near(G.masse(g).umfang,2*Math.PI*R*Math.sin(d),1e-6,'circle perimeter');
 check(G.enthaelt(g,z.ll),'center contained');near(G.abstand(g,z.ll),0,0,'inside distance');
 const ring=G.ring(g).coordinates[0];equal(ring[0],ring[ring.length-1],'closed ring');
 check(ring.length>=65&&ring.length<=631,'bounded circle tessellation');
 for(const q of ring.slice(0,-1))near(G.laenge([z.ll,[q[1],((q[0]+180)%360+360)%360-180]]),r,.001,'circle vertex distance');
}
const anti=valid({ll:[0,179.999],r:2000}).geometrie;
check(G.ring(anti).coordinates[0].some(p=>p[0]>180),'continuous renderer longitude');
check(G.enthaelt(anti,[0,-179.999]),'circle across antimeridian');
near(G.abstand(valid({ll:[0,0],r:100}).geometrie,[0,.01]),R*.01*D-100,1e-6,'circle outside distance');
for(const z of [{ll:[0,0],r:0},{ll:[0,0],r:'200'},{ll:['52',13],r:200},{ll:[85,0],r:10000},{ll:[0,0],r:1000001},{ll:[0,181],r:1},{ll:[NaN,0],r:1},{ll:[0,0],r:200,geometrie:null},{geometrie:{v:2,typ:'polygon',punkte:[]}}])invalid(z);
// Independent closed-form rectangular band on the sphere.
const g=valid(rect([[1,2],[0,0]])).geometrie;
equal(g.ecken,[[0,0],[1,2]],'normalized rectangle');
near(G.masse(g).flaeche,R*R*2*D*Math.sin(D),.01,'rectangle analytic area');
near(G.masse(g).umfang,R*(2*D+2*D*(1+Math.cos(D))),1e-6,'rectangle analytic perimeter');
check(G.enthaelt(g,[.5,1])&&G.enthaelt(g,[0,0]),'rectangle interior/boundary');
check(!G.enthaelt(g,[2,1]),'rectangle exterior');
near(G.abstand(g,[2,1]),R*D,1e-6,'parallel edge distance');
near(G.abstand(g,[0,-1]),R*D,1e-6,'meridian edge distance');
for(const p of G.ring(g).coordinates[0])check(p[0]>=0&&p[0]<=2&&p[1]>=-1e-12&&p[1]<=1+1e-12,'rectangle renderer bounds');
invalid(rect([[0,0],[0,1]]));invalid(rect([[0,179],[1,-179]]));invalid(rect([[0,0],[5,5]]));
invalid(rect([[0,0],[.0000001,.0000001]]));
// Analytic spherical right triangle with legs a=b=1 degree:
const tri=[[0,0],[0,1],[1,0]],t=valid(poly(tri)),tg=t.geometrie;
near(G.masse(tg).flaeche,2*R*R*Math.atan(Math.tan(D/2)**2),.01,'right spherical triangle area');
near(G.masse(tg).umfang,R*(2*D+Math.acos(Math.cos(D)**2)),.00001,'right spherical triangle perimeter');
check(G.enthaelt(tg,t.ll),'triangle reference inside');
check(G.enthaelt(tg,[0,.5]),'boundary inside');
near(G.abstand(tg,[-.5,.5]),R*.5*D,1e-6,'great-circle arc distance');
equal(valid(poly(tri.slice().reverse())).geometrie,tg,'canonical reversed orientation');
equal(valid(poly([tri[1],tri[2],tri[0]])).geometrie,tg,'canonical start');
equal(valid({geometrie:JSON.parse(JSON.stringify(tg))}).geometrie,tg,'canonical JSON round trip');
const concave=valid(poly([[0,0],[0,.03],[.01,.03],[.01,.01],[.03,.01],[.03,0]]));
check(G.enthaelt(concave.geometrie,concave.ll),'concave reference inside');
check(!G.enthaelt(concave.geometrie,[.02,.02]),'concavity not filled');
check(G.abstand(concave.geometrie,[.02,.02])>1000,'concave edge distance');
const large=valid(poly([[60,10],[60,14],[62,12]]));
check(G.ring(large.geometrie).coordinates[0].length>4,'long geodesic edge tessellated');
for(const q of [[],[[0,0],[0,1]],[[0,0],[0,1],[0,2]],[[0,0],[0,1],[1,1],[0,0]],[[0,0],[1,1],[0,1],[1,0]],[[0,0],[0,1],[1,1],[0,.5],[1,0]],[[0,179],[1,-179],[0,-179]],[[0,0],[0,5],[1,0]],[[85,0],[85,30],[84,15]],[[0,0],[0,.0000001],[.0000001,0]],Array.from({length:257},()=>[0,0])])invalid(poly(q));
// Deterministic generated local convex shapes: canonical form, interior,
// ring closure, finite positive metrics, non-mutation and distance to edges.
for(let i=0;i<60;i++){
 const a=-60+i*2,b=10+i*.1,d=.002+i*.0001,p=[[a,b],[a,b+d],[a+d,b+d],[a+d,b]];
 const raw=poly(p),before=JSON.stringify(raw),x=valid(raw),y=valid(poly(p.slice().reverse()));
 equal(x.geometrie,y.geometrie,'canonical generated');equal(JSON.stringify(raw),before,'detached');
 check(G.enthaelt(x.geometrie,x.ll),'generated reference inside');
 near(G.abstand(x.geometrie,x.ll),0,0,'generated interior distance');
 const ring=G.ring(x.geometrie).coordinates[0];equal(ring[0],ring[ring.length-1],'generated closed ring');
 check(G.masse(x.geometrie).flaeche>0&&G.masse(x.geometrie).umfang>0,'finite positive metrics');
}
near(G.laenge([[0,0],[0,1],[1,1]]),2*R*D,1e-6,'multi-point distance');
near(G.laenge([[0,179],[0,-179]]),2*R*D,1e-6,'short antimeridian measurement');
equal(G.laenge([[0,0],[null,1]]),null,'reject invalid measurement');
near(G.peilung([0,0],[1,0]),0,1e-9,'north');
near(G.peilung([0,0],[0,1]),90,1e-9,'east');
near(G.peilung([0,0],[0,-1]),270,1e-9,'west');
near(G.winkel([1,0],[0,0],[0,1]),90,1e-9,'right angle');
equal(G.peilung([0,0],[0,0]),null,'coincident bearing');
equal(G.peilung([0,0],[0,180]),null,'antipodal bearing');
const cb=G.bounds(anti);check(cb[2]>180&&cb[0]<180,'analytic unwrapped circle bounds');
equal(G.bounds(g),[0,0,2,1],'exact rectangle bounds');
const bulge=valid(poly([[60,10],[60,14],[59,12]])).geometrie;
check(G.bounds(bulge)[3]>60,'great-circle latitude extremum included');
const meridian=valid(poly([[0,-180],[1,-180],[0,-179]])).geometrie;
const rr=G.ring(meridian).coordinates[0];check(rr.every((p,i)=>!i||Math.abs(p[0]-rr[i-1][0])<180),'meridian continuity');
// K5f F4: closed decimal rectangle boundaries must not acquire an
// artificial displacement from longitude normalization. No extra epsilon
// for the rectangle: distinguish its exact boundary from a point outside.
function randprobe(ecken){
 const x=valid(rect(ecken)),g=x.geometrie,[a,b]=g.ecken;
 const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
 for(const p of [a,b,[a[0],b[1]],[b[0],a[1]],[a[0],mid[1]],[b[0],mid[1]],[mid[0],a[1]],[mid[0],b[1]],mid]){
  check(G.enthaelt(g,p),'exact closed rectangle boundary '+JSON.stringify(p));
  equal(G.abstand(g,p),0,'exact zero boundary distance');
 }
 const step=1e-8;
 for(const p of [[a[0]-step,mid[1]],[b[0]+step,mid[1]],[mid[0],b[1]+step],...(a[1]>-180?[[mid[0],a[1]-step]]:[])]){
  check(!G.enthaelt(g,p),'point just outside rectangle '+JSON.stringify(p));
  check(G.abstand(g,p)>0,'positive exterior distance');
 }
 // The ring, stored geometry and containment agree at exact corners.
 for(const p of G.ring(g).coordinates[0]){
  check(G.enthaelt(g,[p[1],p[0]])||G.abstand(g,[p[1],p[0]])<=1e-7,'sampled ring boundary, numerical noise only');
 }
 equal(valid({geometrie:g}).geometrie,g,'stable canonical round trip');
 return g;
}
for(let i=0;i<100;i++){
 const a=52.4+i*.0017,b=13.4+i*.00013;
 randprobe([[a,b],[a+.002,b+.003]]);
}
randprobe([[-33.9012345,-70.6123456],[-33.8912345,-70.6012345]]);
const seam=randprobe([[.1,180],[.2,-179.9]]);
check(G.enthaelt(seam,[.15,180]),'positive seam equals negative seam');
equal(G.abstand(seam,[.15,180]),0,'seam distance');
check(!G.enthaelt(seam,[.15,179.99999999]),'other side of seam remains outside');
check(G.abstand(seam,[.15,179.99999999])>0,'seam exterior distance');
console.log('OK: K5a Geometriekern '+n+' assertions');
