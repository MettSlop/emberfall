// Meshes made in code: carved stone, bones, ice, planks, reeds, runes. define(name,s=>{...}) registers a recipe; use(name)
// builds it the first time a level needs it (dress() calls use() for everything placed with L.put, area.prop() names included).
// Conventions: metres, y up, base at y=0, front faces +z. Colours are sRGB [r,g,b,glow 0..1]. Bevels get a light edge and the foot a dark one,
// so shapes sit well next to the KayKit models. All of them can still be recoloured with a paint ramp.
import {addMesh,hasMesh} from '../gfx/assets.js';
import {rng,lerp,smooth,TAU,noise} from '../core/util.js';
const REC=new Map();
export const define=(n,f)=>REC.set(n,f), isShape=n=>REC.has(n), names=()=>[...REC.keys()];
/* another recipe drawn inside this one */
export const recipe=n=>REC.get(n);
export const use=n=>{const f=REC.get(n);if(f&&!hasMesh(n)){const s=new Shape(n);f(s,s.r);addMesh(n,s.done())}return n};
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
const rot=(p,rx,ry,rz)=>{let [x,y,z]=p,c,s,t;if(rz){c=Math.cos(rz);s=Math.sin(rz);t=x*c-y*s;y=x*s+y*c;x=t}if(rx){c=Math.cos(rx);s=Math.sin(rx);t=y*c-z*s;z=y*s+z*c;y=t}if(ry){c=Math.cos(ry);s=Math.sin(ry);t=x*c+z*s;z=-x*s+z*c;x=t}return[x,y,z]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],norm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
export class Shape{
 constructor(n){this.P=[];this.N=[];this.C=[];this.X=[];this.r=rng(hash(n));this.o={x:0,y:0,z:0,rx:0,ry:0,rz:0,s:1};this.st=[];this.foot=.55;this.footH=1.1;this.edge=1.24;this.var=.05}
 /* move the pen: everything after is placed in this frame (nests with push/pop) */
 at(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){this.o={x,y,z,rx,ry,rz,s};return this}
 push(){this.st.push(this.o);this.par=[...(this.par||[]),this.o];this.o={x:0,y:0,z:0,rx:0,ry:0,rz:0,s:1};return this}
 pop(){this.o=this.st.pop();this.par=this.par.slice(0,-1);return this}
 T(p){const f=(p,o)=>{const q=rot([p[0]*o.s,p[1]*o.s,p[2]*o.s],o.rx,o.ry,o.rz);return[q[0]+o.x,q[1]+o.y,q[2]+o.z]};let q=f(p,this.o);if(this.par)for(let i=this.par.length-1;i>=0;i--)q=f(q,this.par[i]);return q}
 /* one flat polygon (convex, counter-clockwise from outside) */
 face(pts,c,k=1){const q=pts.map(p=>this.T(p)),n=norm(cross(sub(q[1],q[0]),sub(q[2],q[0])));let nn=n;if(q.length>3){const m=norm(cross(sub(q[2],q[0]),sub(q[3],q[0])));nn=norm([n[0]+m[0],n[1]+m[1],n[2]+m[2]])}
  const b=this.P.length/3,v=k*(1+(this.r()-.5)*2*this.var)*(nn[1]>.6?1.07:nn[1]<-.3?.7:1);for(const p of q){this.P.push(...p);this.N.push(...nn);this.C.push(c[0]*v,c[1]*v,c[2]*v,c[3]||0)}for(let i=2;i<q.length;i++)this.X.push(b,b+i-1,b+i);return this}
 /* bevelled brick; f maps the unit cube (-1..1) to its final place. b = bevel in unit space [x,y,z] */
 brick(f,b,c,j=0){const J=[];for(let i=0;i<8;i++)J.push([(this.r()-.5)*j,(this.r()-.5)*j,(this.r()-.5)*j]);const V=(sx,sy,sz,ax)=>{const i=(sx>0)|(sy>0)<<1|(sz>0)<<2,q=f(sx*(ax===0?1:1-b[0]),sy*(ax===1?1:1-b[1]),sz*(ax===2?1:1-b[2]));return[q[0]+J[i][0],q[1]+J[i][1],q[2]+J[i][2]]},E=this.edge;
  for(const s of[-1,1]){const Q=(l,a)=>this.face(s>0?l:l.reverse(),c,a);Q([V(s,-1,-1,0),V(s,1,-1,0),V(s,1,1,0),V(s,-1,1,0)]);Q([V(-1,s,-1,1),V(-1,s,1,1),V(1,s,1,1),V(1,s,-1,1)]);Q([V(-1,-1,s,2),V(1,-1,s,2),V(1,1,s,2),V(-1,1,s,2)])}
  if(!b[0]&&!b[1]&&!b[2])return this;
  const F=(l,a)=>{const m=[0,0,0],o=f(0,0,0);for(const p of l)for(let k=0;k<3;k++)m[k]+=p[k]/l.length;const n=cross(sub(l[1],l[0]),sub(l[2],l[0]));if(n[0]*(m[0]-o[0])+n[1]*(m[1]-o[1])+n[2]*(m[2]-o[2])<0)l.reverse();this.face(l,c,a)};
  for(const s of[-1,1])for(const t of[-1,1]){F([V(s,t,-1,0),V(s,t,1,0),V(s,t,1,1),V(s,t,-1,1)],t>0?E:.9);F([V(s,-1,t,0),V(s,1,t,0),V(s,1,t,2),V(s,-1,t,2)],E*.96);F([V(-1,s,t,1),V(1,s,t,1),V(1,s,t,2),V(-1,s,t,2)],s>0?E:.9);for(const u of[-1,1])F([V(s,t,u,0),V(s,t,u,1),V(s,t,u,2)],t>0?E:.9)}return this}
 /* box w,h,d standing on y=0. tp: taper of the top (0..1), b: bevel (m), j: jitter (m) */
 box(w,h,d,c,{b=.06,tp=0,j=0,sh=0}={}){return this.brick((u,v,t)=>{const k=1-tp*(v+1)/2;return[u*w/2*k+sh*(v+1)/2,(v+1)/2*h,t*d/2*k]},[Math.min(.9,b*2/w),Math.min(.9,b*2/h),Math.min(.9,b*2/d)],c,j)}
 /* turned shape: profile [[radius,y,(brightness)],...] with n sides */
 lathe(pr,n,c,{tw=0,j=0,sx=1,sz=1,cap=1,a0=0}={}){const R=pr.map(([r,y],i)=>{const l=[];for(let k=0;k<n;k++){const a=a0+(k/n)*TAU+tw*i,q=1+(this.r()-.5)*j;l.push([Math.sin(a)*r*q*sx,y+(this.r()-.5)*j*.4*(i>0&&i<pr.length-1?1:0),Math.cos(a)*r*q*sz])}return l});
  for(let i=0;i<R.length-1;i++)for(let k=0;k<n;k++){const m=(k+1)%n,a=R[i][k],b=R[i][m],d=R[i+1][m],e=R[i+1][k],br=pr[i+1][2]||1;if(pr[i+1][0]<1e-4)this.face([a,b,e],c,br);else if(pr[i][0]<1e-4)this.face([a,d,e],c,br);else this.face([a,b,d,e],c,br)}
  if(cap){const t=R[R.length-1];if(pr[pr.length-1][0]>1e-4)this.face([...t],c,pr[pr.length-1][3]||1)}return this}
 cyl(r,h,n,c,{r2=r,b=.05,j=0,tw=0}={}){return this.lathe([[r,0],[lerp(r,r2,(h-b)/h),h-b],[Math.max(.001,r2-b),h,this.edge]],n,c,{j,tw})}
 /* tube along points with radii; ends closed */
 tube(P,rad,n,c,{j=0,c2=null}={}){const N=P.length,R=[];let up=[0,1,0];for(let i=0;i<N;i++){const t=norm(sub(P[Math.min(N-1,i+1)],P[Math.max(0,i-1)]));if(Math.abs(t[0]*up[0]+t[1]*up[1]+t[2]*up[2])>.92)up=[1,0,0];const x=norm(cross(up,t)),y=cross(t,x);up=y;const r=typeof rad==='function'?rad(i/(N-1)):rad[i];R.push(Array.from({length:n},(_,k)=>{const a=k/n*TAU,q=r*(1+(this.r()-.5)*j);return[P[i][0]+(x[0]*Math.cos(a)+y[0]*Math.sin(a))*q,P[i][1]+(x[1]*Math.cos(a)+y[1]*Math.sin(a))*q,P[i][2]+(x[2]*Math.cos(a)+y[2]*Math.sin(a))*q]}))}
  for(let i=0;i<N-1;i++){const t=c2?i/(N-1):0,cc=c2?c.map((v,k)=>lerp(v,c2[k]??0,t)):c;for(let k=0;k<n;k++){const m=(k+1)%n;this.face([R[i][k],R[i][m],R[i+1][m],R[i+1][k]],cc)}}this.face([...R[0]].reverse(),c);this.face([...R[N-1]],c2||c);return this}
 /* faceted rock. y below `flat` is cut */
 blob(rx,ry,rz,c,{d=1,j=.25,cut=-9}={}){const g=ico(d),sd=this.r()*99,p=g.p.map(q=>{const k=1+(noise(q[0]*1.7+sd,q[1]*1.7+q[2]*2.3+sd)-.5)*2*j;return[q[0]*rx*k,Math.max(cut,q[1]*ry*k),q[2]*rz*k]});for(const t of g.x){const a=p[t[0]],b=p[t[1]],e=p[t[2]];this.face([a,b,e],c)}return this}
 /* slab from an outline [[x,z],...] (counter-clockwise seen from above): flat top at h with a bevel */
 slab(O,h,c,{b=.05,y=0,c2=null}={}){const n=O.length,cx=O.reduce((s,p)=>s+p[0],0)/n,cz=O.reduce((s,p)=>s+p[1],0)/n,A=O.map(p=>[p[0],y,p[1]]),B=O.map(p=>[p[0],y+h-b,p[1]]),D=O.map(p=>{const dx=p[0]-cx,dz=p[1]-cz,l=Math.hypot(dx,dz)||1,k=Math.max(0,1-b/l);return[cx+dx*k,y+h,cz+dz*k]});for(let i=0;i<n;i++){const k=(i+1)%n;if(h-b>.001)this.face([A[i],A[k],B[k],B[i]],c2||c);this.face([B[i],B[k],D[k],D[i]],c,this.edge)}for(let i=0;i<n;i++)this.face([[cx,y+h,cz],D[i],D[(i+1)%n]],c);return this}
 /* irregular outline for slab */
 ring(n,r,j=.2,sx=1,sz=1){return Array.from({length:n},(_,k)=>{const a=k/n*TAU,q=r*(1+(this.r()-.5)*2*j);return[Math.sin(a)*q*sx,Math.cos(a)*q*sz]})}
 rect(w,d,j=0){return[[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]].map(p=>[p[0]+(this.r()-.5)*j,p[1]+(this.r()-.5)*j])}
 /* stone arch in the x/y plane; stones from angle a0 to a1 (0 = right, PI = left) */
 arch(ri,ro,dp,c,{n=9,a0=0,a1=Math.PI,gap=.02,j=.03,skip=[],key=0}={}){for(let i=0;i<n;i++){if(skip.includes(i))continue;const t0=lerp(a0,a1,i/n)+gap,t1=lerp(a0,a1,(i+1)/n)-gap,k=key&&i===(n>>1)?key:0;this.brick((u,v,w)=>{const a=lerp(t0,t1,(1-u)/2),r=lerp(ri-k*.4,ro+k,(v+1)/2);return[Math.cos(a)*r,Math.sin(a)*r,w*(dp/2+k*.4)]},[.12,.1,.1],c,j)}return this}
 /* flat glowing strokes lying on the ground: segs [[x0,z0,x1,z1],...] */
 strokes(S,w,c,y=.03){for(const [a,b,d,e] of S){const l=Math.hypot(d-a,e-b)||1,nx=(e-b)/l*w/2,nz=-(d-a)/l*w/2,ex=(d-a)/l*w*.5,ez=(e-b)/l*w*.5;this.face([[a-nx,y,b-nz],[d-nx,y,e-nz],[d+ex,y,e+ez],[d+nx,y,e+nz],[a+nx,y,b+nz],[a-ex,y,b-ez]],c)}return this}
 annulus(r0,r1,c,{n=48,y=.03,a0=0,a1=TAU,dash=0}={}){for(let i=0;i<n;i++){if(dash&&i%dash===dash-1)continue;const a=lerp(a0,a1,i/n),b=lerp(a0,a1,(i+1)/n);this.face([[Math.sin(a)*r0,y,Math.cos(a)*r0],[Math.sin(a)*r1,y,Math.cos(a)*r1],[Math.sin(b)*r1,y,Math.cos(b)*r1],[Math.sin(b)*r0,y,Math.cos(b)*r0]],c)}return this}
 glyph(k,s,w,c,y=.03,cx=0,cz=0,ry=0){const G=GLY[k%GLY.length],R=G.map(([a,b,d,e])=>{const f=(x,z)=>{x*=s;z*=s;return[cx+x*Math.cos(ry)+z*Math.sin(ry),cz-x*Math.sin(ry)+z*Math.cos(ry)]};return[...f(a,b),...f(d,e)]});return this.strokes(R,w,c,y)}
 done(){const v=this.P.length/3,p=new Float32Array(this.P),n=new Int8Array(v*3),c=new Uint8Array(v*4);let y0=1e9;for(let i=0;i<v;i++)y0=Math.min(y0,p[i*3+1]);for(let i=0;i<v;i++){const g=this.C[i*4+3],k=g>.5?1:lerp(this.foot,1,smooth(0,this.footH,p[i*3+1]-Math.max(0,y0)));for(let q=0;q<3;q++){n[i*3+q]=Math.round(this.N[i*3+q]*127);c[i*4+q]=Math.max(0,Math.min(255,this.C[i*4+q]*k))}c[i*4+3]=Math.min(255,g*255)}
  return{v,p,n,c,x:v>65535?new Uint32Array(this.X):new Uint16Array(this.X),pk:'shape'}}
}
/* angular runes on a -1..1 square */
const GLY=[[[0,-1,0,1],[0,-1,.7,-.4],[0,-.1,.7,.5]],[[-.6,-1,-.6,1],[-.6,-1,.6,0],[.6,0,-.6,.2],[-.6,.2,.6,1]],[[-.6,1,0,-1],[0,-1,.6,1],[-.3,.2,.3,.2]],[[0,-1,0,1],[-.6,-.4,0,-1],[.6,-.4,0,-1]],[[-.6,-1,-.6,1],[.6,-1,.6,1],[-.6,-.3,.6,.3]],[[-.6,-1,.6,1],[.6,-1,-.6,1]],[[0,-1,.6,0],[.6,0,0,1],[0,1,-.6,0],[-.6,0,0,-1]],[[-.5,-1,-.5,1],[-.5,-1,.6,-.3],[-.5,.1,.6,.8]],[[.5,-1,-.5,-.2],[-.5,-.2,.5,.2],[.5,.2,-.5,1]],[[0,-1,0,1],[-.6,-.7,.6,-.1],[-.6,.2,.6,.8]]];
/* icosphere */
const ICO=[];function ico(d){if(ICO[d])return ICO[d];const t=(1+Math.sqrt(5))/2;let p=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(norm),x=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
 for(let i=0;i<d;i++){const m=new Map(),mid=(a,b)=>{const k=a<b?a*9999+b:b*9999+a;if(m.has(k))return m.get(k);p.push(norm([(p[a][0]+p[b][0])/2,(p[a][1]+p[b][1])/2,(p[a][2]+p[b][2])/2]));m.set(k,p.length-1);return p.length-1};x=x.flatMap(([a,b,c])=>{const q=mid(a,b),r=mid(b,c),s=mid(c,a);return[[a,q,s],[b,r,q],[c,s,r],[q,r,s]]})}return ICO[d]={p,x}}
/* smooth curve through a few points */
export const curve=(pts,n)=>Array.from({length:n+1},(_,i)=>{const t=i/n*(pts.length-1),k=Math.min(pts.length-2,t|0),u=t-k,p=[pts[Math.max(0,k-1)],pts[k],pts[k+1],pts[Math.min(pts.length-1,k+2)]];return[0,1,2].map(a=>.5*(2*p[1][a]+(-p[0][a]+p[2][a])*u+(2*p[0][a]-5*p[1][a]+4*p[2][a]-p[3][a])*u*u+(-p[0][a]+3*p[1][a]-3*p[2][a]+p[3][a])*u*u*u))});
