// Terrain for the biomes: two tiling patterns (base and path) blended by masks painted per metre, plus a cover layer (snow, moss, ash),
// wetness (puddles, ice) and glow (lava in the cracks, runes). paint(x,z,d,h,slope) -> [r,g,b,glow, path, cover, wet], rgb sRGB 0-255, rest 0..1.
import {T,U} from '../gfx/mat.js';
import {rng,clamp,sat} from '../core/util.js';
/* ---- patterns: r tone, g height (0 in the gaps, per-stone plateau above), b/a normal ---- */
const PAT={},N=256;
const lat=(R,c)=>{const a=Float32Array.from({length:c*c},R);return(x,y)=>{x*=c;y*=c;const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),q=(i,j)=>a[((j%c+c)%c)*c+((i%c+c)%c)];return(q(X,Y)*(1-u)+q(X+1,Y)*u)*(1-v)+(q(X,Y+1)*(1-u)+q(X+1,Y+1)*u)*v}};
/* tiling voronoi on a jittered grid: [edge distance 0.., cell id 0..1] */
const voro=(R,c,jit=.9)=>{const px=Float32Array.from({length:c*c},()=>.5+(R()-.5)*jit),py=Float32Array.from({length:c*c},()=>.5+(R()-.5)*jit),id=Float32Array.from({length:c*c},R);return(x,y,o)=>{x*=c;y*=c;const X=Math.floor(x),Y=Math.floor(y);let d1=9,d2=9,b=0,ax=0,ay=0,bx=0,by=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const k=((Y+j+c)%c)*c+(X+i+c)%c,dx=X+i+px[k]-x,dy=Y+j+py[k]-y,q=dx*dx+dy*dy;if(q<d1){d2=d1;bx=ax;by=ay;d1=q;ax=dx;ay=dy;b=id[k]}else if(q<d2){d2=q;bx=dx;by=dy}}const l=Math.hypot(bx-ax,by-ay)||1;o[0]=(d2-d1)/(2*l);o[1]=b;return o}};
const KIND={
 soil(R){const a=lat(R,6),b=lat(R,14),c=lat(R,34),e=lat(R,80),v=voro(R,22,1),o=[0,0];return(x,y)=>{const n=a(x,y)*.4+b(x,y)*.3+c(x,y)*.2+e(x,y)*.1;v(x,y,o);const peb=o[1]>.86?Math.min(1,o[0]*5):0;return[n*.8+.1+peb*.28,Math.max(n*.62,peb?.5+peb*.3:0)]}},
 cobble(R){const v=voro(R,8,.72),b=lat(R,20),e=lat(R,90),o=[0,0];return(x,y)=>{v(x+(b(x,y)-.5)*.016,y+(b(y,x)-.5)*.016,o);const g=sat(o[0]/.09-.25),id=o[1];return[.34+id*.32+(b(x,y)-.5)*.2+(e(x,y)-.5)*.22,g<=0?0:(.42+.5*id)*Math.min(1,.35+g*.65)]}},
 flag(R){const rows=5,rx=[],b=lat(R,18),e=lat(R,90),w=lat(R,7);for(let i=0;i<rows;i++){const n=R()<.5?3:4,l=[];let s=0;for(let k=0;k<n;k++){const q=.7+R()*.6;l.push(q);s+=q}let a=R();rx.push(l.map(q=>{const r=[a,a+q/s,R()];a+=q/s;return r}))}return(x,y)=>{const wx=x+(w(x,y)-.5)*.018,wy=(y+(w(y,x)-.5)*.014+1)%1,j=Math.min(rows-1,wy*rows|0),fy=wy*rows-j;let g=0,id=0;for(const [a,c,k] of rx[j])for(let m=-1;m<=1;m++){const X=wx+m;if(X>=a&&X<c){const dx=Math.min(X-a,c-X)*N,dy=Math.min(fy,1-fy)/rows*N;g=sat((Math.min(dx,dy)-(dx<7&&dy<7?(14-dx-dy)*.35:0))/5-.35);id=k}}const chip=b(x,y)>.74?.12:0;return[.36+id*.26+(b(x,y)-.5)*.26+(e(x,y)-.5)*.2,g<=0?0:(.45+.5*id-chip)*Math.min(1,.3+g*.7)]}},
 basalt(R){const v=voro(R,6,1),v2=voro(R,15,1),b=lat(R,16),e=lat(R,70),o=[0,0],q=[0,0];return(x,y)=>{const wx=x+(b(x,y)-.5)*.03,wy=y+(b(y,x)-.5)*.03;v(wx,wy,o);v2(wx,wy,q);const g=sat(o[0]/.05-.2),g2=sat(q[0]/.09-.1);return[.3+o[1]*.24+q[1]*.14+(b(x,y)-.5)*.2+(e(x,y)-.5)*.2,g<=0?0:(.5+.4*o[1])*Math.min(1,.3+g*.7)*(.8+.2*g2)]}},
 snow(R){const a=lat(R,5),b=lat(R,11),c=lat(R,26),e=lat(R,100);return(x,y)=>{const n=a(x,y)*.5+b(x+.05*a(y,x),y)*.35+c(x,y)*.15;return[.42+n*.2+(e(x,y)-.5)*.1,n]}}};
export function pattern(k){if(PAT[k])return PAT[k];const f=KIND[k](rng(k.length*977+k.charCodeAt(0)*31)),h=new Float32Array(N*N),d=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const q=f(x/N,y/N),i=y*N+x;h[i]=q[1];d[i*4]=clamp(q[0],0,1)*255;d[i*4+1]=clamp(q[1],0,1)*255}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,X=y*N+(x+1)%N,Xm=y*N+(x+N-1)%N,Y=((y+1)%N)*N+x,Ym=((y+N-1)%N)*N+x;d[i*4+2]=clamp(128-(h[X]-h[Xm])*150,0,255);d[i*4+3]=clamp(128-(h[Y]-h[Ym])*150,0,255)}
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return PAT[k]=t}
/* ---- material ----
 o:{a:'soil',b:'cobble',sa,sb (repeats per metre), ta,tb (tone strength), ga,gb (gap darkness), ka,kb (bump), path:0xhex stone colour, soft: path edge softness,
    cov:0xhex cover colour, covK: how much the cover follows the bumps, wet:0xhex reflected colour, gloss, glow:0xhex, gap: 1 = glow only inside the gaps, spark, cut: hide ground below this height, crack: white cracks in the wet parts (ice)} */
const MATS=new Map();
export function terrainMat(o){const key=JSON.stringify(o);if(MATS.has(key))return MATS.get(key);
 const m=new T.MeshLambertMaterial({vertexColors:true}),c=h=>new T.Color(h);
 const u={tA:{value:pattern(o.a||'soil')},tB:{value:pattern(o.b||'cobble')},tC:{value:pattern('basalt')},qA:{value:new T.Vector4(o.sa??.22,o.ta??.6,o.ga??.5,o.ka??.5)},qB:{value:new T.Vector4(o.sb??.3,o.tb??.6,o.gb??.55,o.kb??.9)},cP:{value:c(o.path??0x808080)},cC:{value:c(o.cov??0xffffff)},cW:{value:c(o.wet??0x203040)},cG:{value:c(o.glow??0xff5a10)},qM:{value:new T.Vector4(o.soft??.08,o.covK??.5,o.gloss??40,o.gap??0)},qN:{value:new T.Vector4(o.spark??0,o.cut??-99,o.glowK??1,o.crack??0)}};m.u=u;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uTime:U.uTime,uEmisK:U.uEmisK});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 mask;varying vec3 vW;varying vec4 vM;').replace('#include <color_vertex>','#include <color_vertex>\nvColor=vec4(pow(color.rgb,vec3(2.2)),color.a);vM=mask;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec4 vM;uniform sampler2D tA,tB,tC;uniform vec4 qA,qB,qM,qN;uniform vec3 cP,cC,cW,cG;uniform float uTime,uEmisK;')
  .replace('#include <color_fragment>',`if(vW.y<qN.y)discard;
   vec4 A=texture2D(tA,vW.xz*qA.x),B=texture2D(tB,vW.xz*qB.x),L2=texture2D(tA,vW.xz*.037+.21);
   float big=L2.r-.5,pm=vM.x+big*.24;
   float ph=clamp((B.g-(1.-pm*1.12))/qM.x+.5,0.,1.);if(vM.x<.02)ph=0.;if(vM.x>.93)ph=max(ph,smoothstep(.93,1.,vM.x));
   vec3 al=vColor.rgb*(1.+(A.r-.5)*2.*qA.y)*(1.+big*.35)*mix(1.,smoothstep(0.,.45,A.g),qA.z);
   vec3 pa=cP*(1.+(B.r-.5)*2.*qB.y)*(1.+big*.3)*mix(1.,.12+.88*smoothstep(0.,.42,B.g),qB.z);
   al=mix(al,pa,ph);vec2 bn=mix((A.ba-.5)*qA.w,(B.ba-.5)*qB.w,ph)*2.;float hh=mix(A.g,B.g,ph);
   float cv=vM.y+big*.5-(hh-.5)*qM.y;cv=smoothstep(.44,.56,cv)*step(.01,vM.y);vec4 S=texture2D(tA,vW.zx*.19+.4);
   al=mix(al,cC*(.93+.22*(S.r-.5)+big*.1),cv);bn=mix(bn,(S.ba-.5)*.7,cv*.85);
   float wt=smoothstep(.45,.6,vM.z+big*.35-(hh-.5)*.3)*step(.01,vM.z);bn*=1.-wt*.82;al*=1.-wt*.5;
   diffuseColor.rgb*=al;`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(bn.x,0.,bn.y,0.)).xyz);')
  .replace('#include <emissivemap_fragment>',`float lv=vColor.a;if(lv>.004){float gp=mix(1.,1.-smoothstep(0.,.34,hh+.06),qM.w);float fl=.7+.6*texture2D(tA,vW.xz*.09+vec2(uTime*.013,uTime*.009)).r;float q=lv*gp*fl*(1.-cv*.8);totalEmissiveRadiance+=(cG*q*(1.+q*.8)+cG*lv*.05*qM.w)*uEmisK*qN.z;}`)
  .replace('#include <opaque_fragment>',`vec3 V=normalize(vViewPosition);
   if(wt>.01||qN.x>0.){vec3 sp=vec3(0.);
    #if NUM_DIR_LIGHTS>0
     vec3 Hs=normalize(directionalLights[0].direction+V);float nh=max(dot(normal,Hs),0.);sp+=directionalLights[0].color*(pow(nh,qM.z*4.)*wt*.35+qN.x*cv*step(.86,texture2D(tA,vW.xz*1.7+V.xy*.35).r)*pow(nh,3.));
    #endif
    #if NUM_POINT_LIGHTS>0
     if(wt>.01)for(int i=0;i<NUM_POINT_LIGHTS;i++){vec3 lv2=pointLights[i].position+vViewPosition;float dd=length(lv2);if(dd<pointLights[i].distance){float a=1.-dd/pointLights[i].distance;sp+=pointLights[i].color*pow(max(dot(normal,normalize(lv2/dd+V)),0.),qM.z*.7)*a*a*wt*.05;}}
    #endif
    float fr=pow(1.-max(dot(normal,V),0.),2.);outgoingLight=mix(outgoingLight,outgoingLight*.6+cW*(.55+1.6*fr),wt*.75)+sp;if(qN.w>0.){float ck=1.-smoothstep(.0,.3,texture2D(tC,vW.xz*.1).g),c2=1.-smoothstep(.0,.2,texture2D(tC,vW.zx*.043+.3).g);outgoingLight+=cW*(ck*.35+c2*.6)*wt*qN.w;}}
   #include <opaque_fragment>`)};
 m.customProgramCacheKey=()=>'terrain1';MATS.set(key,m);return m}
/* ---- mesh. hf: height used for drawing (may differ from L.hf, e.g. under bridges) ---- */
export function terrain(L,paint,mat,{pad=10,ch=24,hf=L.hf,far=-13.5}={}){const {w,h}=L,W=w+pad*2+1,HH=h+pad*2+1,Y=new Float32Array((W+2)*(HH+2)).fill(NaN),S=W+2,dd=new Float32Array((W+2)*(HH+2));
 const need=[];for(let cz=0;cz<HH-1;cz+=ch)for(let cx=0;cx<W-1;cx+=ch){const nx=Math.min(ch,W-1-cx),nz=Math.min(ch,HH-1-cz);let any=false;for(let z=0;z<=nz&&!any;z+=3)for(let x=0;x<=nx&&!any;x+=3)if(L.D(cx+x-pad,cz+z-pad)>far)any=true;if(!any)continue;need.push([cx,cz,nx,nz]);for(let z=-1;z<=nz+1;z++)for(let x=-1;x<=nx+1;x++){const i=(cz+z+1)*S+cx+x+1;if(Y[i]===Y[i])continue;const X=cx+x-pad,Z=cz+z-pad,d=dd[i]=L.D(X,Z);Y[i]=hf(X,Z,d)}}
 for(const [cx,cz,nx,nz] of need){const vx=nx+1,vz=nz+1,p=new Float32Array(vx*vz*3),nn=new Int8Array(vx*vz*4),c=new Uint8Array(vx*vz*4),mk=new Uint8Array(vx*vz*4),ix=new Uint16Array(nx*nz*6);let k=0;
  for(let z=0;z<vz;z++)for(let x=0;x<vx;x++){const g=(cz+z+1)*S+cx+x+1,i=z*vx+x,X=cx+x-pad,Z=cz+z-pad,y=Y[g],gx=(Y[g+1]-Y[g-1])/2,gz=(Y[g+S]-Y[g-S])/2,l=Math.hypot(gx,1,gz);p[i*3]=X;p[i*3+1]=y;p[i*3+2]=Z;nn[i*4]=-gx/l*127;nn[i*4+1]=127/l;nn[i*4+2]=-gz/l*127;const q=paint(X,Z,dd[g],y,1-1/l);for(let e=0;e<3;e++){c[i*4+e]=clamp(q[e],0,255);mk[i*4+e]=clamp((q[4+e]||0)*255,0,255)}c[i*4+3]=clamp((q[3]||0)*255,0,255)}
  for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){const a=z*vx+x,b=a+1,d=a+vx,f=d+1;if(Math.abs(p[a*3+1]-p[f*3+1])>Math.abs(p[b*3+1]-p[d*3+1]))ix.set([a,d,b,b,d,f],k);else ix.set([a,d,f,a,f,b],k);k+=6}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nn,4,true));g.setAttribute('color',new T.BufferAttribute(c,4,true));g.setAttribute('mask',new T.BufferAttribute(mk,4,true));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.receiveShadow=true;m.matrixAutoUpdate=false;m.renderOrder=-10;L.group.add(m)}L.gmat=mat}
