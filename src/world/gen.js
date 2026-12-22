// Level layouts. genPath(): organic outdoor route of rooms. genHalls(): square-cornered dungeon rooms.
// Both return a finished Level with
//  .rooms [{x,z,r,kind,i,main,shape,a,y,land?,hub?,gate?}] kind: start|fight|side|exit; land: the area's landmark room; hub: solid centre {x,z,r} of a ring room
//  .path  samples of the main route [{x,z,a (heading),w,seg,t}], .ways every carved way {a,b,P:[samples],w,main,bridge}, .bridges [{x,z,a,len,w,y0,y1}]
//  .pathD(x,z) metres to the nearest way (side ways count as .7 m further), .lift(x,z) base height, .gorge(x,z) 0..1 near a bridge
// The route always runs north (towards -z, up the screen).
// Options: rooms, sides, r [min,max], r0, rEnd, bend, gap, cw (way width), wobble, islands, shapes {round,oval,square,ring,twin,long: weight}, land ('ring'|'square'|'round'|...),
//  forks (side rooms that rejoin the route), bridges (chance per way), rise [min,max] metres climbed per room, straight (0..1 how straight the ways are)
import {Level} from './level.js';
import {rng,noise,fbm,clamp,lerp,smooth,sat,TAU,wpick} from '../core/util.js';
const hyp=(a,b)=>Math.sqrt(a*a+b*b);
function layout(rnd,o){const M=[],n=o.rooms||7,land=n>4?Math.max(2,Math.round(n*.58)):-1;let a=-Math.PI/2,x=0,z=0,y=0;const rise=o.rise||[-.25,.35];M.push({x,z,y,r:o.r0||6.5,kind:'start',main:1,shape:'round',a:0});
 for(let i=1;i<n;i++){const last=i===n-1,big=i===land,shape=last?(o.endShape||'round'):big?(o.land||'ring'):wpick(o.shapes||{round:3,oval:2,square:1.5,twin:1.5,ring:.6},rnd),r=last?(o.rEnd||10.5):big?rnd.R(9.6,10.4):rnd.R(...(o.r||[7.5,10])),pr=M[i-1];a=clamp(a+rnd.R(-1,1)*(o.bend??1.15),-Math.PI/2-1.05,-Math.PI/2+1.05);if(last)a=-Math.PI/2+rnd.R(-.3,.3);const g=rnd.R(...(o.gap||[5,10])),br=(o.bridges||0)>rnd()&&i>1,d=pr.r+r+(br?Math.max(g,8):g);x+=Math.cos(a)*d;z+=Math.sin(a)*d;y+=rnd.R(...rise)*(last&&n<3?.5:1);M.push({x,z,y,r,kind:last?'exit':'fight',main:1,shape,a:Math.atan2(Math.cos(a),Math.sin(a)),land:big?1:0,br})}
 const S=[],hit=(q,g)=>[...M,...S].some(m=>hyp(m.x-q.x,m.z-q.z)<m.r+q.r+g);
 // forks: a side room beside the route, joined to the room before and the room after
 for(let k=0,t=0;k<(o.forks??0)&&t<60;t++){const i=rnd.RI(1,n-3),p=M[i],q=M[i+1];if(p.fork||q.br||!q)continue;const s=rnd()<.5?1:-1,dx=q.x-p.x,dz=q.z-p.z,l=hyp(dx,dz),r=rnd.R(...(o.rs||[5,6.5])),off=Math.max(p.r,q.r)+r+rnd.R(1.5,5),c={x:(p.x+q.x)/2-dz/l*s*off,z:(p.z+q.z)/2+dx/l*s*off,y:(p.y+q.y)/2,r,kind:'side',from:p,to:q,shape:'round',a:0};if(hit(c,3))continue;p.fork=1;S.push(c);k++}
 let tries=0;while(S.length<(o.sides??3)&&tries++<120){const p=M[rnd.RI(1,n-2)]||M[0],b=rnd()*TAU,r=rnd.R(...(o.rs||[5,6.5])),d=p.r+r+rnd.R(3,7),q={x:p.x+Math.cos(b)*d,z:p.z+Math.sin(b)*d,y:p.y+rnd.R(...rise)*.6,r,kind:'side',from:p,shape:'round',a:Math.atan2(Math.cos(b),Math.sin(b))};if(hit(q,4))continue;S.push(q)}
 const all=[...M,...S],pad=o.pad||16,x0=Math.min(...all.map(m=>m.x-m.r))-pad,z0=Math.min(...all.map(m=>m.z-m.r))-pad,w=Math.ceil(Math.max(...all.map(m=>m.x+m.r))-x0+pad),h=Math.ceil(Math.max(...all.map(m=>m.z+m.r))-z0+pad);all.forEach((m,i)=>{m.x-=x0;m.z-=z0;m.i=i});return{M,S,all,w,h}}
/* distance to a room's edge (<0 inside), before wobble */
function roomD(m,X,Z){const dx=X-m.x,dz=Z-m.z;switch(m.shape){
 case'oval':case'long':{const s=Math.sin(m.a),c=Math.cos(m.a),u=dx*s+dz*c,v=dx*c-dz*s,A=m.shape==='long'?1.3:1.12,B=m.shape==='long'?.66:.84,k=hyp(u/A,v/B);return(k-m.r)*.9}
 case'square':{const c=m.r*.28,e=m.r*.9-c,q=Math.abs(dx)-e,p=Math.abs(dz)-e;return hyp(Math.max(q,0),Math.max(p,0))+Math.min(Math.max(q,p),0)-c}
 case'twin':{const s=Math.cos(m.a)*m.r*.44,c=-Math.sin(m.a)*m.r*.44,t=m.r*.74;return Math.min(hyp(dx-s,dz-c),hyp(dx+s,dz+c))-t}
 default:return hyp(dx,dz)-m.r}}
/* smooth base height from room and way heights */
function lifts(L,all,ways){let flat=true;for(const m of all)if(Math.abs(m.y)>.01)flat=false;if(flat){L.lift=()=>0;return}
 const w=Math.ceil(L.w/2)+1,h=Math.ceil(L.h/2)+1,G=new Float32Array(w*h),Q=ways.map(({a,b,w})=>{const dx=b.x-a.x,dz=b.z-a.z,l=hyp(dx,dz)||1;return{a,b,dx,dz,l2:l*l,w:w+.6,e0:(a.rz||a.r)*.9/l,e1:1-(b.rz||b.r)*.9/l}});
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=i*2,z=j*2;let S=0,W=0;const add=(d,y)=>{if(d>16)return;const q=(d>0?d:0)+.35,k=1/(q*q*q);S+=y*k;W+=k};
   for(const m of all)add(hyp(x-m.x,z-m.z)-m.r*.98,m.y);
   for(const q of Q){const u=clamp(((x-q.a.x)*q.dx+(z-q.a.z)*q.dz)/q.l2,0,1),d=hyp(x-q.a.x-q.dx*u,z-q.a.z-q.dz*u)-q.w;add(u<q.e0||u>q.e1?d+2:d,lerp(q.a.y,q.b.y,smooth(0,1,(u-q.e0)/Math.max(.05,q.e1-q.e0))))}
   G[j*w+i]=W?S/W:NaN}
 // cells far from everything take the nearest known value along x
 for(let z=0;z<h;z++){let v=0;for(let x=0;x<w;x++){const i=z*w+x;if(G[i]===G[i])v=G[i];else G[i]=v}v=0;for(let x=w;x--;){const i=z*w+x;if(G[i])v=G[i];else G[i]=v}}
 const B=G.slice();for(let z=1;z<h-1;z++)for(let x=1;x<w-1;x++){const i=z*w+x;G[i]=(B[i]*4+B[i-1]+B[i+1]+B[i-w]+B[i+w])/8}
 L.lift=(x,z)=>{x=clamp(x/2,0,w-1.001);z=clamp(z/2,0,h-1.001);const X=x|0,Z=z|0,u=x-X,v=z-Z,i=Z*w+X;return(G[i]*(1-u)+G[i+1]*u)*(1-v)+(G[i+w]*(1-u)+G[i+w+1]*u)*v}}
/* grid with the distance to the nearest way */
function wayDist(L,ways){const {w,h}=L,R=6,D=new Float32Array(w*h).fill(R+1);for(const q of ways){const add=q.main?0:.7;for(const p of q.P)for(let z=Math.max(0,p.z-R|0);z<=Math.min(h-1,p.z+R);z++)for(let x=Math.max(0,p.x-R|0);x<=Math.min(w-1,p.x+R);x++){const d=hyp(x-p.x,z-p.z)+add,i=z*w+x;if(d<D[i])D[i]=d}}
 L.pathD=(x,z)=>{if(x<0||z<0||x>=w-1||z>=h-1)return R+1;const X=x|0,Z=z|0,u=x-X,v=z-Z,i=Z*w+X;return(D[i]*(1-u)+D[i+1]*u)*(1-v)+(D[i+w]*(1-u)+D[i+w+1]*u)*v}}
const heading=P=>{for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];P[i].a=Math.atan2(b.x-a.x,b.z-a.z)}return P};
export function genPath(seed,o={}){const rnd=rng(seed),{M,S,all,w,h}=layout(rnd,o),L=new Level(w,h),sx=rnd()*99,wob=o.wobble??.3;L.rooms=all;L.rnd=rnd;L.gen='path';
 // ways: gently bent lines of samples half a metre apart
 const ways=[];const way=(a,b,W,main,br)=>{const dx=b.x-a.x,dz=b.z-a.z,l=hyp(dx,dz),n=Math.ceil(l/.5),k=br?0:(1-(o.straight||0))*clamp((l-a.r-b.r)*.35+1.2,.6,3.4)*(noise(a.x*.31+sx,b.z*.29)-.5)*2,P=[];for(let i=0;i<=n;i++){const t=i/n,q=Math.sin(t*Math.PI)*k+(br?0:Math.sin(t*Math.PI*2)*k*.4);P.push({x:a.x+dx*t-dz/l*q,z:a.z+dz*t+dx/l*q,w:W,t})}heading(P);const y={a,b,P,w:W,main,bridge:br};ways.push(y);return y};
 for(let i=1;i<M.length;i++)way(M[i-1],M[i],M[i].br?rnd.R(1.95,2.25):rnd.R(...(o.cw||[2.3,3.4])),1,M[i].br);for(const s of S){way(s.from,s,rnd.R(1.8,2.4),0);if(s.to)way(s,s.to,rnd.R(1.8,2.4),0)}
 L.ways=ways;L.path=[];ways.forEach((q,s)=>{if(q.main)for(const p of q.P)L.path.push({...p,seg:s})});
 // bridges: the bare span between two rooms
 L.bridges=[];for(const q of ways)if(q.bridge){const {a,b}=q,l=hyp(b.x-a.x,b.z-a.z),t0=(a.r*.94)/l,t1=1-(b.r*.94)/l,t=(t0+t1)/2;L.bridges.push({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),a:Math.atan2(b.x-a.x,b.z-a.z),len:(t1-t0)*l,w:q.w,A:a,B:b,way:q})}
 L.gorge=(x,z)=>{let g=0;for(const b of L.bridges){const s=Math.sin(b.a),c=Math.cos(b.a),dx=x-b.x,dz=z-b.z,u=Math.abs(dx*s+dz*c),v=Math.abs(dx*c-dz*s);g=Math.max(g,(1-smooth(b.len*.5-1.4,b.len*.5+2.2,u))*(1-smooth(9,15,v)))}return g};
 const W=new Float32Array(w*h).fill(99),W2=new Float32Array(w*h).fill(99);for(const q of ways)for(const p of q.P){const r=q.w+1.6;for(let z=Math.max(1,p.z-r|0);z<=Math.min(h-2,p.z+r);z++)for(let x=Math.max(1,p.x-r|0);x<=Math.min(w-2,p.x+r);x++){const d=hyp(x+.5-p.x,z+.5-p.z)-q.w*(q.bridge?.86:1),i=z*w+x;if(d<W[i])W[i]=d;if(!q.bridge&&d<W2[i])W2[i]=d}}
 for(let z=1;z<h-1;z++)for(let x=1;x<w-1;x++){const X=x+.5,Z=z+.5,nz=(fbm(X*.13+sx,Z*.13,3)-.5)*2;let ok=W[z*w+x]<nz*(o.wayWob??.9);if(!ok)for(const m of all)if(roomD(m,X,Z)<nz*wob*m.r*(m.shape==='square'?.35:1)){ok=true;break}if(ok)L.walk[z*w+x]=1}
 for(const b of L.bridges){const s=Math.sin(b.a),c=Math.cos(b.a);for(let z=Math.max(1,b.z-18|0);z<Math.min(h-1,b.z+18);z++)for(let x=Math.max(1,b.x-18|0);x<Math.min(w-1,b.x+18);x++){const dx=x+.5-b.x,dz=z+.5-b.z,u=Math.abs(dx*s+dz*c),v=Math.abs(dx*c-dz*s);if(u<b.len/2-.6&&v>b.w*.86&&v<14&&W2[z*w+x]>.4&&!all.some(m=>m!==b.A&&m!==b.B&&hyp(m.x-x,m.z-z)<m.r+2))L.walk[z*w+x]=0}}
 // solid centre of ring rooms, and islands of cover inside the larger rooms
 const carve=(ix,iz,r)=>{for(let z=iz-r|0;z<=iz+r;z++)for(let x=ix-r|0;x<=ix+r;x++)if(L.in(x,z)&&hyp(x+.5-ix,z+.5-iz)<r)L.walk[z*w+x]=0};L.isles=[];
 for(const m of M)if(m.shape==='ring'){m.hub={x:m.x,z:m.z,r:m.land?2.6:2.1};carve(m.x,m.z,m.hub.r);for(const q of ways)for(const p of q.P){const dx=p.x-m.x,dz=p.z-m.z,d=hyp(dx,dz),R=m.hub.r+2.2;if(d<R&&(q.a===m||q.b===m)){const s=q.a===m?1:-1;const k=R/(d||1);if(d<.4){p.x=m.x+Math.cos(p.a)*R;p.z=m.z-Math.sin(p.a)*R}else{p.x=m.x+dx*k;p.z=m.z+dz*k}}}}
 for(const m of M)if(m.kind==='fight'&&!m.hub&&!m.land&&(o.islands??.55)>rnd())for(let k=rnd.RI(1,2);k--;){const a=rnd()*TAU,d=m.r*rnd.R(.34,.6),ix=m.x+Math.cos(a)*d,iz=m.z+Math.sin(a)*d,r=rnd.R(1.1,1.8);if(ways.some(q=>q.P.some(p=>hyp(p.x-ix,p.z-iz)<r+1.9)))continue;carve(ix,iz,r);L.isles.push({x:ix,z:iz,r,room:m})}
 L.path=[];ways.forEach((q,s)=>{if(q.main)for(const p of q.P)L.path.push({...p,seg:s})});
 wayDist(L,ways);lifts(L,all,ways);L.start={x:M[0].x,z:M[0].z+M[0].r*.3};L.exit=M[M.length-1];L.finish();return L}
export function genHalls(seed,o={}){const rnd=rng(seed),{M,S,all,w,h}=layout(rnd,{bend:1.3,shapes:{hall:3,nave:1.4,cross:1.2,twin:1},land:'nave',endShape:'hall',...o,gap:[6,9]}),G=o.cell||4,W=Math.ceil(w/G)*G,HH=Math.ceil(h/G)*G,L=new Level(W,HH);L.rooms=all;L.rnd=rnd;L.cell=G;L.gen='halls';const sn=v=>Math.round(v/G)*G,fill=(x0,z0,x1,z1,v=1)=>{for(let z=Math.max(G,z0);z<Math.min(HH-G,z1);z++)for(let x=Math.max(G,x0);x<Math.min(W-G,x1);x++)L.walk[z*W+x]=v};
 for(const m of all){const side=m.kind==='side';let rx=Math.max(G,sn(m.r*(m.shape==='nave'?.8:rnd.R(.8,1.05)))),rz=Math.max(G,sn(m.r*(m.shape==='nave'?1.25:rnd.R(.75,1))));if(m.land){rx=12;rz=12}if(m.kind==='exit'){rx=Math.max(rx,o.endSize||8);rz=Math.max(rz,o.endSize||8)}m.x=sn(m.x);m.z=sn(m.z);m.rx=rx;m.rz=rz;fill(m.x-rx,m.z-rz,m.x+rx,m.z+rz);
  if(!side&&m.shape==='cross'&&rx>=8&&rz>=8)for(const s of[-1,1])for(const t of[-1,1])fill(m.x+(s>0?rx-G:-rx),m.z+(t>0?rz-G:-rz),m.x+(s>0?rx:-rx+G),m.z+(t>0?rz:-rz+G),0)}
 const ways=[];const hall=(a,b,w2,main)=>{const c=G*w2/2,ax=a.x,az=a.z,bx=b.x,bz=b.z,x0=Math.min(ax,bx),x1=Math.max(ax,bx),z0=Math.min(az,bz),z1=Math.max(az,bz),lo=w2===1?0:-c,hi=w2===1?G:c,q=w2===1?G/2:0,first=rnd()<.5;if(first){fill(x0+lo,az+lo,x1+hi,az+hi);fill(bx+lo,z0+lo,bx+hi,z1+hi)}else{fill(ax+lo,z0+lo,ax+hi,z1+hi);fill(x0+lo,bz+lo,x1+hi,bz+hi)}
  const c1=first?{x:bx+q,z:az+q}:{x:ax+q,z:bz+q},K=[{x:ax+q,z:az+q},c1,{x:bx+q,z:bz+q}],P=[];for(let i=0;i<2;i++){const A=K[i],B=K[i+1],l=hyp(B.x-A.x,B.z-A.z),n=Math.max(1,Math.ceil(l/.5));for(let k=0;k<=n;k++)P.push({x:lerp(A.x,B.x,k/n),z:lerp(A.z,B.z,k/n),w:c})}ways.push({a,b,P:heading(P),w:c,main})};
 for(let i=1;i<M.length;i++)hall(M[i-1],M[i],rnd()<.5?2:1,1);for(const s of S){hall(s.from,s,1,0);if(s.to)hall(s,s.to,1,0)}
 L.ways=ways;L.isles=[];L.bridges=[];L.gorge=()=>0;L.path=ways.flatMap((q,s)=>q.main?q.P.map(p=>({...p,seg:s})):[]);wayDist(L,ways);L.lift=()=>0;
 L.start={x:M[0].x+.1,z:M[0].z+M[0].rz*.3};L.exit=M[M.length-1];L.finish();return L}
