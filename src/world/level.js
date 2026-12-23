// A Level is a walkable shape on a 1 m grid plus everything built from it: signed distance field
// (collision, decoration), terrain mesh, instanced props, colliders and a flow field for pathfinding.
import {T,U,groundMat,propMat} from '../gfx/mat.js';
import {geo} from '../gfx/assets.js';
import {stage,addLight} from '../gfx/stage.js';
import {fbm,noise,clamp,lerp,sat,smooth,TAU} from '../core/util.js';
/* exact euclidean distance transform (Felzenszwalb) */
function edt(f,w,h){const INF=1e12,d=new Float64Array(w*h);for(let i=0;i<w*h;i++)d[i]=f[i]?0:INF;const n=Math.max(w,h),v=new Int32Array(n),z=new Float64Array(n+1),g=new Float64Array(n);
 const one=(len,get,set)=>{let k=0;v[0]=0;z[0]=-INF;z[1]=INF;for(let q=0;q<len;q++)g[q]=get(q);for(let q=1;q<len;q++){let s;do{const p=v[k];s=((g[q]+q*q)-(g[p]+p*p))/(2*q-2*p)}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=INF}k=0;for(let q=0;q<len;q++){while(z[k+1]<q)k++;set(q,(q-v[k])**2+g[v[k]])}};
 for(let x=0;x<w;x++)one(h,y=>d[y*w+x],(y,s)=>d[y*w+x]=s);for(let y=0;y<h;y++){const r=d.slice(y*w,y*w+w);one(w,x=>r[x],(x,s)=>d[y*w+x]=s)}return d}
export class Level{
 constructor(w,h){this.w=w;this.h=h;this.walk=new Uint8Array(w*h);this.sd=new Float32Array(w*h);this.col=new Map();this.group=new T.Group();this.fields=[];this.lights=[];this.flow=new Uint16Array(w*h);this.fq=new Int32Array(w*h);this.stamp=0}
 i(x,z){return (z|0)*this.w+(x|0)}
 in(x,z){return x>=0&&z>=0&&x<this.w&&z<this.h}
 open(x,z){return this.in(x,z)&&this.walk[this.i(x,z)]===1}
 finish(){const {w,h,walk}=this,n=w*h,a=new Uint8Array(n),b=new Uint8Array(n);for(let i=0;i<n;i++){a[i]=walk[i]?0:1;b[i]=walk[i]?1:0}const di=edt(a,w,h),dn=edt(b,w,h);for(let i=0;i<n;i++)this.sd[i]=walk[i]?Math.sqrt(di[i])-.5:.5-Math.sqrt(dn[i])}
 /* signed distance to the edge: >0 inside, <0 outside (bilinear) */
 D(x,z){const {w,h,sd}=this;x=clamp(x-.5,0,w-1.001);z=clamp(z-.5,0,h-1.001);const X=x|0,Z=z|0,u=x-X,v=z-Z,i=Z*w+X;return (sd[i]*(1-u)+sd[i+1]*u)*(1-v)+(sd[i+w]*(1-u)+sd[i+w+1]*u)*v}
 height(x,z){return this.hf?this.hf(x,z,this.D(x,z)):0}
 /* ---- collision ---- */
 addCol(x,z,r,o){const c={x,z,r,o};const k=(x>>2)+','+(z>>2);(this.col.get(k)||this.col.set(k,[]).get(k)).push(c);c.k=k;return c}
 rmCol(c){const l=this.col.get(c.k);if(l){const i=l.indexOf(c);if(i>=0)l.splice(i,1)}}
 /* push a circle (p has x,z) out of walls and colliders. returns true if touched */
 resolve(p,r,skip){let hit=false;for(let it=0;it<2;it++){const d=this.D(p.x,p.z);if(d<r){const e=.4,gx=this.D(p.x+e,p.z)-this.D(p.x-e,p.z),gz=this.D(p.x,p.z+e)-this.D(p.x,p.z-e),l=Math.hypot(gx,gz)||1;p.x+=gx/l*(r-d);p.z+=gz/l*(r-d);hit=true}}
  const X=p.x>>2,Z=p.z>>2;for(let i=X-1;i<=X+1;i++)for(let j=Z-1;j<=Z+1;j++){const l=this.col.get(i+','+j);if(l)for(const c of l){if(c===skip)continue;const dx=p.x-c.x,dz=p.z-c.z,rr=r+c.r,q=dx*dx+dz*dz;if(q<rr*rr&&q>1e-6){const s=Math.sqrt(q);p.x=c.x+dx/s*rr;p.z=c.z+dz/s*rr;hit=true}}}return hit}
 /* line of sight over walkable ground (cheap raymarch on the SDF) */
 los(ax,az,bx,bz,r=.2){const L=Math.hypot(bx-ax,bz-az);if(L<.01)return true;const dx=(bx-ax)/L,dz=(bz-az)/L;let t=0;while(t<L){const d=this.D(ax+dx*t,az+dz*t);if(d<r)return false;t+=Math.max(.4,d*.9)}return true}
 /* flow field towards (x,z), radius in cells. L.solid (set by dress) marks cells under props: walkable on paper, but the field goes round them */
 buildFlow(x,z,rad=34){const {w,h,flow,fq,walk}=this;flow.fill(65535);let s=this.i(x,z);if(!walk[s]){let b=99,n=-1;for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){const k=this.i(x+i,z+j);if(this.in(x+i,z+j)&&walk[k]&&i*i+j*j<b){b=i*i+j*j;n=k}}if(n<0)return;s=n}flow[s]=0;let a=0,b=0;fq[b++]=s;const mx=rad*10;while(a<b){const c=fq[a++],d=flow[c];if(d>mx)continue;const cx=c%w;for(let k=0;k<4;k++){const n=k===0?c+1:k===1?c-1:k===2?c+w:c-w;if(k===0&&cx===w-1||k===1&&cx===0||n<0||n>=w*h||!walk[n])continue;const q=d+(this.sd[n]<1?16:10)+(this.solid?this.solid[n]*50:0);if(q<flow[n]){flow[n]=q;fq[b++]=n;if(b>=fq.length)return}}}}
 /* direction to walk from (x,z); returns null if already there or unreachable */
 flowDir(x,z,out){const {w,flow}=this,X=x|0,Z=z|0;let c=this.i(X,Z),best=flow[c],bx=0,bz=0;if(best===0)return null;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){if(!i&&!j)continue;const n=c+j*w+i;if(n<0||n>=flow.length)continue;if(i&&j&&(flow[c+i]===65535||flow[c+j*w]===65535))continue;if(flow[n]<best){best=flow[n];bx=i;bz=j}}if(!bx&&!bz)return null;const tx=X+bx+.5-x,tz=Z+bz+.5-z,l=Math.hypot(tx,tz)||1;out.x=tx/l;out.z=tz/l;out.d=best;return out}
 /* random open point at least m from the edge */
 spot(rnd,m=1.2,cx,cz,rad){for(let k=0;k<140;k++){if(k>40&&cx!==undefined)rad*=1.03;const x=cx===undefined?rnd()*this.w:cx+(rnd()*2-1)*rad,z=cz===undefined?rnd()*this.h:cz+(rnd()*2-1)*rad;if(this.in(x,z)&&this.D(x,z)>m)return{x,z}}return cx===undefined?null:{x:cx,z:cz}}
 /* ---- terrain mesh. paint(x,z,d,h,slope)->[r,g,b,glow] sRGB 0-255 ---- */
 buildGround(paint,matOpt,{pad=10,ch=24}={}){const {w,h}=this,mat=this.gmat=groundMat(matOpt);const e=.5;
  for(let cz=-pad;cz<h+pad;cz+=ch)for(let cx=-pad;cx<w+pad;cx+=ch){const nx=Math.min(ch,w+pad-cx),nz=Math.min(ch,h+pad-cz),vx=nx+1,vz=nz+1;let any=false;for(let z=0;z<=nz&&!any;z+=3)for(let x=0;x<=nx&&!any;x+=3)if(this.D(cx+x,cz+z)>-13)any=true;if(!any)continue;
   const p=new Float32Array(vx*vz*3),nn=new Int8Array(vx*vz*4),c=new Uint8Array(vx*vz*4),ix=new Uint16Array(nx*nz*6);let k=0;
   for(let z=0;z<vz;z++)for(let x=0;x<vx;x++){const X=cx+x,Z=cz+z,i=z*vx+x,d=this.D(X,Z),y=this.hf?this.hf(X,Z,d):0,gx=this.height(X+e,Z)-this.height(X-e,Z),gz=this.height(X,Z+e)-this.height(X,Z-e),l=Math.hypot(gx,1,gz);p[i*3]=X;p[i*3+1]=y;p[i*3+2]=Z;nn[i*4]=-gx/l*127;nn[i*4+1]=127/l;nn[i*4+2]=-gz/l*127;const q=paint(X,Z,d,y,1-1/l);c[i*4]=clamp(q[0],0,255);c[i*4+1]=clamp(q[1],0,255);c[i*4+2]=clamp(q[2],0,255);c[i*4+3]=clamp((q[3]||0)*255,0,255)}
   for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){const a=z*vx+x,b=a+1,d=a+vx,f=d+1;if((x+z)&1){ix.set([a,d,b,b,d,f],k)}else ix.set([a,d,f,a,f,b],k);k+=6}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nn,4,true));g.setAttribute('color',new T.BufferAttribute(c,4,true));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.receiveShadow=true;m.matrixAutoUpdate=false;m.renderOrder=-10;this.group.add(m)}}
 /* ---- instanced props. put('Tree_1_A',x,z,{y,s,ry,rx,rz,c:tint,col:radius,light,wind,cast,paint}) ---- */
 put(name,x,z,o={}){const key=name+'|'+(o.paint?.key||'')+'|'+(o.wind||0)+(o.cast===false?'n':'')+(o.nofade?'x':'');let f=this.pf||(this.pf=new Map()),b=f.get(key);if(!b){b={name,o,list:[]};f.set(key,b)}
  const y=(o.y||0)+(o.abs?0:this.height(x,z)),s=o.s||1,q=Q.setFromEuler(EU.set(o.rx||0,o.ry||0,o.rz||0,'YXZ')),m=new Float32Array(16);M4.compose(V3.set(x,y,z),q,typeof s==='number'?S3.set(s,s,s):S3.set(...s)).toArray(m);b.list.push({x,z,m,c:o.c});
  if(o.col)this.addCol(x,z,o.col);if(o.light)this.lights.push(addLight({x,z,y:y+(o.light.y??1.5),...o.light,y:y+(o.light.y??1.5)}));return b}
 finishProps(){const P=[propMat({wind:0}),propMat({wind:1}),propMat({wind:2,fade:0}),propMat({wind:0,fade:0})];for(const b of (this.pf||new Map()).values()){const g=geo(b.name,b.o.paint?.key||'',b.o.paint?.fn),mat=P[b.o.nofade?3:(b.o.wind||0)],gridy=new Map();for(const it of b.list){const k=(it.x/8|0)*1000+(it.z/8|0);(gridy.get(k)||gridy.set(k,[]).get(k)).push(it)}
   // capacity: the most instances any window can show
   const im=new T.InstancedMesh(g,mat,Math.min(b.list.length,600));im.name=b.name;im.count=0;im.frustumCulled=false;im.castShadow=b.o.cast!==false&&(g.boundingBox||(g.computeBoundingBox(),g.boundingBox)).max.y>.55;im.receiveShadow=b.o.recv!==false;im.instanceMatrix.setUsage(T.DynamicDrawUsage);if(b.list.some(i=>i.c)){im.instanceColor=new T.InstancedBufferAttribute(new Float32Array(im.instanceMatrix.count*3).fill(1),3);im.instanceColor.setUsage(T.DynamicDrawUsage)}this.group.add(im);this.fields.push({im,grid:gridy,far:b.o.far||0,r:g.boundingSphere.radius+g.boundingSphere.center.length()*.6})}this.cx=1e9}
 /* refresh visible instances around the camera focus: what the camera can see, plus the size of each piece, its shadow and the steps until the next refresh.
    Close-ups may look any way, so they get the whole window. */
 cull(x,z){const C0=stage.c,zm=Math.max(C0.zoom,C0.zt||1)*Math.max(C0.zx||1,C0.zxt||1),key=C0.cine||C0.yaw?-1:Math.round(zm*10);if(Math.abs(x-this.cx)<3&&Math.abs(z-this.cz)<3&&key===this.ck)return;this.cx=x;this.cz=z;this.ck=key;const land=stage.w>stage.h,wx=land?30:13,zn=land?13:14,zf=land?32:33;const x0=Math.floor((x-wx)/8),x1=Math.floor((x+wx)/8),z0=Math.floor((z-zf)/8),z1=Math.floor((z+zn)/8);
  const D=stage.distBase*zm,cp=Math.cos(C0.pitch),sp=Math.sin(C0.pitch),tv=Math.tan(stage.cam.fov*Math.PI/360),th=tv*stage.w/stage.h,near=key<0?99:cp*D-sp*D/Math.tan(C0.pitch+Math.atan(tv))+5.5;
  for(const f of this.fields){let n=0;const im=f.im,A=im.instanceMatrix.array,C=im.instanceColor?.array,mx=im.instanceMatrix.count;for(let i=Math.max(0,x0);i<=x1;i++)for(let j=Math.max(0,z0);j<=z1;j++){const l=f.grid.get(i*1000+j);if(l)for(const it of l){if(n>=mx)break;if(it.x<x-wx-4||it.x>x+wx+4||it.z>z+zn+3||it.z<z-zf-3)continue;if(f.far&&z-it.z>f.far)continue;
    if(key>=0){const m=it.m,r=f.r*Math.hypot(m[0],m[1],m[2]);if(it.z-z>near+r||Math.abs(it.x-x)>(D+Math.max(0,z-it.z+r)*cp)*th+r+5.5)continue}
    A.set(it.m,n*16);if(C){const c=it.c;C[n*3]=c?c[0]:1;C[n*3+1]=c?c[1]:1;C[n*3+2]=c?c[2]:1}n++}}
   im.count=n;im.visible=n>0;im.instanceMatrix.needsUpdate=true;if(C)im.instanceColor.needsUpdate=true}}
 dispose(){this.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh)o.geometry.dispose()});this.group.removeFromParent();for(const l of this.lights)stage.lights.delete(l)}
}
const Q=new T.Quaternion(),EU=new T.Euler(),M4=new T.Matrix4(),V3=new T.Vector3(),S3=new T.Vector3();
