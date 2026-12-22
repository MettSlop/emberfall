// Living surfaces and air: water, lava and cloud planes, and one batch per level for flames, halos, light pools, light shafts and mist.
// liquid(L,'water'|'lava'|'cloud',{y,...}) adds a plane; fire/halo/pool/shaft/mist(L,...) collect sprites that airDone(L) turns into two draw calls.
import {T,U} from '../gfx/mat.js';
import {stage,addLight} from '../gfx/stage.js';
import {pattern} from './ground.js';
import {clamp} from '../core/util.js';
const fogU={fc:{value:new T.Color()},fr:{value:new T.Vector2(20,50)}};
const syncFog=()=>{const f=stage.scene.fog;fogU.fc.value.copy(f.color);fogU.fr.value.set(f.near,f.far)};
const FOG='float fgk(float d){return smoothstep(fr.x,fr.y,d);}';
const LP=Array.from({length:5},()=>new T.Vector4()),LC=Array.from({length:5},()=>new T.Vector3());
const syncLights=()=>{stage.pts.forEach((p,i)=>{LP[i].set(p.position.x,p.position.y,p.position.z,p.distance||1);LC[i].set(p.color.r,p.color.g,p.color.b).multiplyScalar(p.intensity)})};
const VS='attribute float dep;varying vec3 vW;varying float vD,vF;void main(){vW=position;vD=dep;vec4 v=viewMatrix*vec4(position,1.);vF=-v.z;gl_Position=projectionMatrix*v;}';
const FS={
 /* dark mirror: sky gradient, a broken moon, stars, streaks of every lamp, a pale rim at the shore */
 water:`varying vec3 vW;varying float vD,vF;uniform sampler2D t;uniform float tm,k1;uniform vec3 c1,c2,c3,fc,moon;uniform vec2 fr;uniform vec4 lp[5];uniform vec3 lc[5];${FOG}
 void main(){vec2 p=vW.xz;vec2 w=(texture2D(t,p*.045+vec2(tm*.006,tm*.009)).ba-.5)+(texture2D(t,p*.11-vec2(tm*.011,tm*.007)).ba-.5)*.8;vec3 N=normalize(vec3(w.x*k1,1.,w.y*k1)),V=normalize(cameraPosition-vW),Rr=reflect(-V,N);
  float up=clamp(Rr.y,0.,1.),fre=pow(1.-max(dot(N,V),0.),2.2);vec3 c=mix(c2,c1,smoothstep(.45,.95,up));c+=c1*(.22+fre*1.6)*smoothstep(.1,-.95,Rr.z);
  float md=dot(Rr,moon);float disc=smoothstep(.9962,.9982,md);c+=c3*(disc*.62+pow(smoothstep(.955,1.,md),4.)*.13);
  vec2 q=Rr.xz*34.;vec2 qi=floor(q);float st=fract(sin(dot(qi,vec2(41.3,289.1)))*43758.5);vec2 qf=fract(q)-.5;c+=c3*step(.975,st)*smoothstep(.22,.0,length(qf))*(.6+.4*sin(tm*2.+st*90.))*.7;
  for(int i=0;i<5;i++){vec3 d=lp[i].xyz-vW;float a=clamp(1.-length(d)/(lp[i].w*1.5),0.,1.);if(a>0.){vec3 H=normalize(normalize(d)+V);float s=pow(max(dot(normalize(vec3(N.x*.7,1.,N.z*2.2)),H),0.),90.);c+=lc[i]*(s*.16+.0012)*a*a;}}
  float sh=1.-smoothstep(.0,.42,vD+w.x*.35);float rim=smoothstep(.55,.95,sin(vD*19.-tm*1.1+w.y*9.)*.5+.5)*(1.-smoothstep(.05,.5,vD));c+=c3*(sh*.012+rim*.04);
  float al=mix(.93,.72,smoothstep(.0,.5,vD));c=mix(c,fc,fgk(vF));gl_FragColor=vec4(c,mix(al,1.,fgk(vF)));}`,
 /* molten rock: drifting crust plates with bright seams, white-hot against the shore */
 lava:`varying vec3 vW;varying float vD,vF;uniform sampler2D t;uniform float tm,k1;uniform vec3 c1,c2,c3,fc;uniform vec2 fr;${FOG}
 void main(){vec2 p=vW.xz;vec2 w=texture2D(t,p*.021+vec2(tm*.004,-tm*.003)).ba-.5;vec2 q=p*.062+w*1.1+vec2(tm*.0035,tm*.0022);vec4 A=texture2D(t,q),B=texture2D(t,p*.15-w*.8-vec2(tm*.006,0.));
  float big=texture2D(t,p*.013+vec2(0.,tm*.002)).r;float crack=1.-smoothstep(.05,.42,A.g);float fine=1.-smoothstep(.0,.35,B.g);float heat=clamp(crack*1.1+fine*.35*smoothstep(.35,.6,big)+smoothstep(.52,.72,big)*.55,0.,1.);
  heat=max(heat,(1.-smoothstep(.1,1.1,vD+w.x*2.))*.95);heat*=.86+.14*sin(tm*1.4+p.x*.7+p.y*.4+w.x*20.);
  vec3 c=mix(c1*(.6+A.r*.9),c2,smoothstep(.12,.6,heat));c=mix(c,c3,smoothstep(.62,1.,heat));c=mix(c,fc,fgk(vF)*.92);gl_FragColor=vec4(c,1.);}`,
 /* a sea of cloud far below */
 cloud:`varying vec3 vW;varying float vD,vF;uniform sampler2D t;uniform float tm,k1;uniform vec3 c1,c2,c3,fc;uniform vec2 fr;${FOG}
 void main(){vec2 p=vW.xz;float a=texture2D(t,p*.012+vec2(tm*.0016,tm*.0008)).g,b=texture2D(t,p*.031-vec2(tm*.0024,-tm*.001)+a*.16).g,e=texture2D(t,p*.083+vec2(tm*.004,0.)+b*.1).g;float n=a*.5+b*.34+e*.16;vec2 g=texture2D(t,p*.031-vec2(tm*.0024,-tm*.001)+a*.16).ba-.5;
  float l=clamp(.5+g.x*1.5-g.y*1.2,0.,1.);vec3 c=mix(c1,c2,smoothstep(.3,.62,n));c=mix(c,c3,smoothstep(.45,.75,n)*(.25+.75*l));float al=k1<0.?smoothstep(.42,.72,n)*-k1:1.;c=mix(c,fc,fgk(vF)*.75);gl_FragColor=vec4(c,al);}`};
const MT={};
/* o:{y (number or (x,z)=>y), c1,c2,c3 (deep, horizon, bright), k ripple strength (cloud: <0 = see-through layer), moon:[x,y,z], min: least depth drawn, step} */
export function liquid(L,kind,o={}){const key=kind+(o.id||'');let m=MT[key];if(!m)m=MT[key]=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS[kind],transparent:kind==='water'||o.k<0,depthWrite:kind!=='water',uniforms:{t:{value:pattern(kind==='lava'?'basalt':'snow')},tm:U.uTime,k1:{value:1},c1:{value:new T.Color()},c2:{value:new T.Color()},c3:{value:new T.Color()},moon:{value:new T.Vector3()},lp:{value:LP},lc:{value:LC},...fogU}});
 const u=m.uniforms;u.k1.value=o.k??.9;u.c1.value.set(o.c1).multiplyScalar(o.m1||1);u.c2.value.set(o.c2).multiplyScalar(o.m2||1);u.c3.value.set(o.c3).multiplyScalar(o.m3||1);u.moon.value.set(...(o.moon||[.1,.8,-.6])).normalize();
 const st=o.step||2,pad=o.pad??18,hf=o.hf||L.hm||L.hf,W=Math.ceil((L.w+pad*2)/st),H=Math.ceil((L.h+pad*2)/st),D=new Float32Array((W+1)*(H+1)),Y=new Float32Array((W+1)*(H+1)),yf=typeof o.y==='function'?o.y:()=>o.y,far=o.far??-15;for(let z=0;z<=H;z++)for(let x=0;x<=W;x++){const X=x*st-pad,Z=z*st-pad,d=L.D(X,Z);Y[z*(W+1)+x]=yf(X,Z);D[z*(W+1)+x]=d<far?-99:Y[z*(W+1)+x]-hf(X,Z,d)}
 const C=16;for(let cz=0;cz<H;cz+=C)for(let cx=0;cx<W;cx+=C){const P=[],Q=[],I=[],id=new Map();const v=(x,z)=>{const k=z*(W+1)+x;let i=id.get(k);if(i===undefined){i=P.length/3;id.set(k,i);P.push(x*st-pad,Y[k],z*st-pad);Q.push(D[k]<-50?2:D[k])}return i};for(let z=cz;z<Math.min(H,cz+C);z++)for(let x=cx;x<Math.min(W,cx+C);x++){const a=z*(W+1)+x,mx=Math.max(D[a],D[a+1],D[a+W+1],D[a+W+2]);if(mx<(o.min??0))continue;const p=v(x,z),q=v(x+1,z),r=v(x,z+1),s=v(x+1,z+1);I.push(p,r,s,p,s,q)}if(!I.length)continue;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('dep',new T.Float32BufferAttribute(Q,1));g.setIndex(I);const me=new T.Mesh(g,m);me.matrixAutoUpdate=false;me.renderOrder=kind==='water'?-3:o.k<0?-4:-6;me.onBeforeRender=()=>{syncFog();if(kind==='water')syncLights()};L.group.add(me)}}
/* ---- sprites in the air. type 0 halo, 1 ground pool, 2 flame, 3 shaft; mist goes to its own alpha-blended batch ---- */
const air=L=>L.air||(L.air={add:[],mist:[]});
export const halo=(L,x,y,z,s,c,a=.5)=>air(L).add.push([x,y,z,s,c,a,0,1]);
export const pool=(L,x,y,z,s,c,a=.35)=>air(L).add.push([x,y,z,s,c,a,1,1]);
export const fire=(L,x,y,z,s=1,c=0xff7a20,a=1)=>air(L).add.push([x,y,z,s,c,a,2,1.5]);
export const shaft=(L,x,y,z,s,h,c,a=.3,lean=.25)=>air(L).add.push([x,y,z,s,c,a,3+Math.min(.9,Math.max(0,lean+.45)),h/s]);
export const mist=(L,x,y,z,s,c,a=.3)=>air(L).mist.push([x,y,z,s,c,a,1,1]);
/* a lamp: real light (the nearest few), halo, and a painted pool so far lamps read as lit too */
export function lamp(L,x,z,{y=2,c=0xff9a3c,i=8,r=8,h=1,p=1,hs=2.2,gy}={}){const g=gy??L.height(x,z);L.lights.push(addLight({x,z,y:g+y,c,i,r}));if(h)halo(L,x,g+y,z,hs,c,.42*h);if(p)pool(L,x,g+.12,z,r*.62,c,.2*p)}
const Qd=[-.5,0,0,.5,0,0,.5,1,0,-.5,1,0];let MA=null,MB=null;
const AV=`attribute vec4 a0,a1;varying vec2 vU;varying vec3 vC;varying float vT,vF,vS,vK;void main(){vU=vec2(position.x*2.,position.y);vC=a1.rgb;vT=floor(a1.w);vK=fract(a1.w);vS=fract(sin(dot(a0.xz,vec2(12.9,78.2)))*437.5);float s=a0.w,asp=a2;vec4 v;
 if(vT>.5&&vT<1.5||vT>4.5){v=viewMatrix*vec4(a0.xyz+vec3(position.x*s,0.,(.5-position.y)*s),1.);vU.y=position.y*2.-1.;}
 else if(vT<.5){v=viewMatrix*vec4(a0.xyz,1.);v.xy+=vec2(position.x,position.y-.5)*s;v.z+=.6;vU.y=position.y*2.-1.;}
 else if(vT<2.5){v=viewMatrix*vec4(a0.xyz+vec3(0.,position.y*s*asp,0.),1.);v.xy+=vec2(position.x*s,position.y*s*asp*.25);v.z+=.25;}
 else{float w=mix(1.35,.55,position.y);v=viewMatrix*vec4(a0.xyz+vec3(position.x*s*w+(vK-.45)*position.y*s*asp,position.y*s*asp,-position.y*s*.35),1.);}
 vF=-v.z;gl_Position=projectionMatrix*v;}`;
const AF=`varying vec2 vU;varying vec3 vC;varying float vT,vF,vS,vK;uniform sampler2D t;uniform float tm;uniform vec2 fr;${FOG}
 void main(){float a=0.;vec3 c=vC;if(vT<1.5){float r=length(vU);if(r>1.)discard;a=(1.-r);a=vT<.5?a*a*a*1.2+pow(a,9.)*1.2:a*a;a*=.9+.1*sin(tm*7.+vS*40.)*sin(tm*4.3+vS*17.);}
 else if(vT<2.5){vec2 u=vU;float n=texture2D(t,vec2(u.x*.16+vS*3.,u.y*.17-tm*.32+vS*7.)).g,n2=texture2D(t,vec2(u.x*.33+vS*5.,u.y*.3-tm*.55)).g;float y=u.y;u.x+=(n-.5)*1.0*y+.18*sin(tm*3.1+vS*30.)*y;float w=.8*pow(max(1.-y,0.),.8)*smoothstep(-.2,.2,y);float d=1.-smoothstep(w*.35,w,abs(u.x)+(n2-.5)*.5*y);d*=smoothstep(1.,.45,y+(n-.5)*.9);if(d<.02)discard;float hot=clamp(d*1.35-y*.95,0.,1.);c=mix(vC*.75,mix(vC,vec3(1.,.78,.36),.7)*1.15,hot);a=d*.95;}
 else{float e=1.-abs(vU.x);a=smoothstep(0.,.7,e)*smoothstep(0.,.12,vU.y)*smoothstep(1.,.35,vU.y);float d=texture2D(t,vec2(vU.x*.12+vS+tm*.006,vU.y*.05-tm*.004)).g,s=texture2D(t,vec2(vU.x*.35+vS*3.+vK*vU.y,vS)).g;a*=(.55+.7*d)*(.45+1.1*smoothstep(.3,.65,s));}
 gl_FragColor=vec4(c*a*VK0(vC),0.);}`;
const MF=`varying vec2 vU;varying vec3 vC;varying float vT,vF,vS,vK;uniform sampler2D t;uniform float tm;uniform vec2 fr;${FOG}
 void main(){float r=length(vU);if(r>1.)discard;vec2 p=vU*.16+vS*3.;float n=texture2D(t,p+vec2(tm*.008,tm*.004)).g,n2=texture2D(t,p*2.3-vec2(tm*.012,0.)+n*.1).g;float a=smoothstep(1.,.25,r)*smoothstep(.28,.72,n*.62+n2*.38)*vK*(1.-fgk(vF)*.6);if(a<.004)discard;gl_FragColor=vec4(vC*a,a);}`;
function batch(L,l,mat,ord){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(Qd,3));g.setIndex([0,1,2,0,2,3]);const A=new Float32Array(l.length*4),B=new Float32Array(l.length*4),C=new Float32Array(l.length),c=new T.Color();l.forEach((q,i)=>{c.set(q[4]);A.set([q[0],q[1],q[2],q[3]],i*4);const k=mat===MB?1:q[5];B.set([c.r*k,c.g*k,c.b*k,mat===MB?5+clamp(q[5],0,.99):q[6]],i*4);C[i]=q[7]});g.setAttribute('a0',new T.InstancedBufferAttribute(A,4));g.setAttribute('a1',new T.InstancedBufferAttribute(B,4));g.setAttribute('a2',new T.InstancedBufferAttribute(C,1));g.instanceCount=l.length;const m=new T.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=ord;m.matrixAutoUpdate=false;m.onBeforeRender=syncFog;L.group.add(m)}
export function airDone(L){const a=L.air;if(!a)return;const mk=(fs,dst)=>new T.ShaderMaterial({vertexShader:'attribute float a2;'+AV,fragmentShader:fs,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:dst,uniforms:{t:{value:pattern('snow')},tm:U.uTime,...fogU}});MA||(MA=mk(AF.replace('*VK0(vC)','*(1.-fgk(vF))'),T.OneFactor));MB||(MB=mk(MF,T.OneMinusSrcAlphaFactor));if(a.add.length)batch(L,a.add,MA,9);if(a.mist.length)batch(L,a.mist,MB,8)}
