// Three-dimensional spell effects: Blender models (assets/m/sp.json, made by tools/blender/spells.py) with living materials.
// Immediate mode like fx.im: call put() every frame for as long as something should be seen; play(t,fn) does that for you.
// One draw call per shape+material that is on screen, however many copies.
import {T,U} from './mat.js';
import {geo,hasMesh} from './assets.js';
import {stage} from './stage.js';
import {track,burst,TEX,EL} from './fx.js';
import {R,TAU,clamp,lerp} from '../core/util.js';
const N3=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const HEAD=`attribute vec4 color,m0,m1,m2,iv;uniform float uTime;varying vec3 vP,vN,vW,vF;varying vec4 vC,vI;${N3}`;
const TAIL=`vec4 h=vec4(p,1.);vW=vec3(dot(m0,h),dot(m1,h),dot(m2,h));vec3 sc=vec3(length(vec3(m0.x,m1.x,m2.x)),length(vec3(m0.y,m1.y,m2.y)),length(vec3(m0.z,m1.z,m2.z)))+1e-5;vec3 nn=normal/(sc*sc);vN=normalize(vec3(dot(m0.xyz,nn),dot(m1.xyz,nn),dot(m2.xyz,nn)));gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
/* ---- fire, dark fire, poison, blood: a hot core that tears into tongues, soot at the edge ---- */
const FLAME={v:HEAD+`uniform vec3 uD;uniform float uAmp,uFq;void main(){vC=color;vI=iv;vec3 p=position;vP=p;float t=color.r;vF=dot(uD,uD)<.1?normalize(p+1e-4):uD;
 float s=iv.y*17.;vec3 q=p*uFq*.8-vF*uTime*2.6+s;float n=n3(q),m=n3(q*1.7+9.);p+=normal*(n-.42)*uAmp*(.3+t);p+=vec3(n3(q*.9+31.)-.5,m*.3-.15,n3(q*.9+57.)-.5)*uAmp*1.5*t*t;`+TAIL,
 f:`uniform float uTime,uFq,uK,uInv,uA;uniform vec3 c0,c1,c2,c3;varying vec3 vP,vN,vW,vF;varying vec4 vC,vI;${N3}
 void main(){float t=vC.r,s=vI.y*17.;vec3 q=vP*uFq*vI.w-vF*uTime*3.1+s;float a=n3(q),b=n3(q*2.1-vF*uTime*1.3+a*1.6),c=n3(q*4.7-vF*uTime*2.+b*2.2),d=n3(q*10.3+c*2.);float f=a*.4+b*.3+c*.2+d*.1;
 float ndv=abs(dot(normalize(vN),normalize(cameraPosition-vW)));
 float h=.74-t*.62+(f-.5)*2.1+(ndv-.62)*.55+vI.z*.8-vI.x*1.7;float al=smoothstep(.0,.34,h);al*=mix(1.,smoothstep(0.,.55,ndv),.75);if(al<.01)discard;
 float k=clamp(h,0.,1.6);vec3 q0=mix(c3,c2,smoothstep(.1,.32,k));q0=mix(q0,c1,smoothstep(.3,.78,k));q0=mix(q0,c0,smoothstep(.9,1.4,k));
 float rim=pow(1.-ndv,2.2)*uInv;q0=mix(q0,c1*1.5,rim*al);
 float hot=smoothstep(.35,1.35,k);q0*=uK*(.55+.95*hot)+rim;al*=uA;gl_FragColor=vec4(q0*al,al*.94);}`,opt:{transparent:true,depthWrite:false}};
/* ---- ice: facets, light bent into the body, cracks inside, frost on top ---- */
const ICE={v:HEAD+`void main(){vC=color;vI=iv;vec3 p=position;vP=p;vF=vec3(0.);`+TAIL,
 f:`uniform float uTime;uniform vec3 c0,c1,c2,c3;varying vec3 vP,vN,vW;varying vec4 vC,vI;${N3}
 float cr(vec3 p){float a=abs(n3(p)-.5),b=abs(n3(p*1.9+5.)-.5);return smoothstep(.05,.0,a)*.7+smoothstep(.035,.0,b)*.5;}
 void main(){float s=vI.y*17.;vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float ndv=clamp(dot(N,V),0.,1.),fr=pow(1.-ndv,3.);
 float dn=n3(vP*7.+s)*.7+n3(vP*17.+s)*.3;if(vI.x>0.&&dn<vI.x*1.06)discard;
 vec3 r=refract(-V,N,.76),w=vW*2.6+s;float d1=cr(w+r*.5),d2=cr(w*1.15+r*1.2+3.),fog=n3(w*.9+r*1.5)*.6+n3(w*2.3+r*2.)*.4;
 float t=vC.r;vec3 c=mix(c2,c1,clamp(fog*1.1-.12+t*.42+(vC.b-.5)*.34,0.,1.));c=mix(c,c0,smoothstep(.5,1.15,t*.72+fog*.55)*.75);c+=c0*(d1*.42+d2*.2);
 vec3 L=normalize(vec3(.35,.8,.45)),H=normalize(L+V);float df=clamp(dot(N,L),0.,1.);c*=.5+.75*df;
 float frost=smoothstep(.52,.8,n3(vW*9.+s)*.55+n3(vW*23.)*.25+clamp(N.y,0.,1.)*.34+(1.-smoothstep(0.,.3,t))*.32);c=mix(c,vec3(.6,.8,.98)*(.45+.6*df),frost*.6);
 float gl=pow(clamp(dot(N,H),0.,1.),70.)*3.2+pow(clamp(dot(reflect(-V,N),normalize(vec3(-.6,.5,.3))),0.,1.),24.)*.8;vec3 cell=floor(vW*26.);float sp=step(.975,h3(cell))*pow(.5+.5*sin(uTime*5.+h3(cell+3.)*40.+dot(V,vec3(31.,17.,23.))),14.)*2.4;
 c+=c0*(gl+sp)+c3*fr*1.25+c0*vC.g*(.16+.55*fr+.3*df);c+=c3*vI.z;
 if(vI.x>0.)c+=c3*3.*smoothstep(vI.x*1.06+.12,vI.x*1.06,dn);c*=.54;gl_FragColor=vec4(c,1.);}`,opt:{}};
/* ---- rock: vertex colour, noise relief, glowing cracks (vertex alpha), white-hot front while it falls (iv.z) ---- */
const ROCK={v:HEAD+`void main(){vC=color;vI=iv;vec3 p=position;vP=p;vF=vec3(0.);`+TAIL,
 f:`uniform float uTime;uniform vec3 c0,c1,c2,c3;varying vec3 vP,vN,vW;varying vec4 vC,vI;${N3}
 float hh(vec3 p){return n3(p*4.)*.62+n3(p*10.)*.38;}
 void main(){float s=vI.y*17.;vec3 q=vP+s;float h0=hh(q);if(vI.x>0.&&h0<vI.x*1.05)discard;vec3 dx=dFdx(vW),dy=dFdy(vW);float hx=dFdx(h0),hy=dFdy(h0);vec3 N=normalize(vN),r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);N=normalize(abs(det)*N-sign(det)*(hx*r1+hy*r2)*.15+N*1e-7);
 vec3 V=normalize(cameraPosition-vW),L=normalize(vec3(.35,.8,.45));vec3 al=pow(max(vC.rgb,0.),vec3(2.2));al*=.75+.5*h0;float ao=smoothstep(.15,.6,h0);
 vec3 c=al*(c2*(.5+.5*N.y)+vec3(1.,.92,.85)*1.5*clamp(dot(N,L),0.,1.))*(.75+.25*ao)*(1.-vC.a*.9);
 float pu=.72+.28*sin(uTime*5.+n3(vP*2.+uTime*.7)*9.);float g=vC.a*smoothstep(.12,.7,vC.a+(h0-.5)*.5);c+=mix(c1,c0,smoothstep(.62,1.,g))*g*g*3.4*pu;
 float fr=pow(1.-clamp(dot(N,V),0.,1.),2.);c+=mix(c1,c0,vI.z*.5)*vI.z*(.5*fr+1.1*smoothstep(.1,1.,-N.y+.35*(h0-.5)*2.))*2.2;if(vI.x>0.)c+=c1*2.*smoothstep(vI.x*1.05+.08,vI.x*1.05,h0);gl_FragColor=vec4(c,1.);}`,opt:{}};
/* ---- a thin shell of force: only its edge is seen ---- */
const SHELL={v:FLAME.v,f:`uniform float uTime,uFq,uK;uniform vec3 c0,c1,c2,c3;varying vec3 vP,vN,vW,vF;varying vec4 vC,vI;${N3}
 void main(){float ndv=abs(dot(normalize(vN),normalize(cameraPosition-vW)));float f=n3(vP*uFq*1.6-vF*uTime*1.5+vI.y*17.);float r=pow(1.-ndv,2.);float w=n3(vP*uFq*4.+f*3.-vF*uTime*3.);float a=(r*1.1+.03)*smoothstep(.3,.75,f*.6+w*.4)*1.3*(1.-vI.x)*smoothstep(-.05,.15,vC.r);if(a<.004)discard;gl_FragColor=vec4(mix(c1,c0,r*r)*a*uK*1.6,a*.12);}`,opt:{transparent:true,depthWrite:false,side:T.DoubleSide}};
/* ---- metal and grown things: vertex colour, sky and ember light mirrored in it, scratches, worn edges. alpha = glow. c0 rim, c1 sky, c2 ground; uK = polish ---- */
const METAL={v:HEAD+`void main(){vC=color;vI=iv;vec3 p=position;vP=p;vF=vec3(0.);`+TAIL,
 f:`uniform float uTime,uK;uniform vec3 c0,c1,c2,c3;varying vec3 vP,vN,vW;varying vec4 vC,vI;${N3}
 void main(){float s=vI.y*17.;float g0=n3(vP*5.+s)*.6+n3(vP*13.+s)*.4;if(vI.x>0.&&g0<vI.x*1.08)discard;
 vec3 N=normalize(vN),V=normalize(cameraPosition-vW);vec3 dx=dFdx(vW),dy=dFdy(vW);float hx=dFdx(g0),hy=dFdy(g0);vec3 r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);N=normalize(abs(det)*N-sign(det)*(hx*r1+hy*r2)*.035+N*1e-7);
 vec3 L=normalize(vec3(.35,.8,.45)),H=normalize(L+V),r=reflect(-V,N);float nv=clamp(dot(N,V),0.,1.),fr=pow(1.-nv,3.),df=clamp(dot(N,L),0.,1.);
 vec3 al=pow(max(vC.rgb,0.),vec3(1.9));vec3 env=mix(c2,c1,smoothstep(-.35,.6,r.y+(g0-.5)*.15));env+=c1*smoothstep(.72,.95,sin(r.x*4.+r.y*2.5+1.)*.5+.5)*.35;
 float gl=vC.a;vec3 c=al*(.26+.8*df)*(.55+.7*g0);c+=env*mix(al*1.8,vec3(.8),.06+fr*.5)*uK*(.4+.7*g0);c+=vec3(1.,.95,.88)*pow(clamp(dot(N,H),0.,1.),mix(14.,60.,uK))*(.15+.9*uK);c*=1.-gl*.85;
 float pu=.8+.2*sin(uTime*4.+vP.y*3.+s);c+=vC.rgb*vC.rgb*gl*gl*2.7*pu*(.65+.6*nv);c+=c0*(fr*.95+vI.z*(.25+fr));
 if(vI.x>0.)c+=c0*3.*smoothstep(vI.x*1.08+.1,vI.x*1.08,g0);gl_FragColor=vec4(c,1.);}`,opt:{}};
/* ---- slime and blood: wet, wobbling, darker where it is thick ---- */
const WET={v:HEAD+`uniform float uAmp;void main(){vC=color;vI=iv;vec3 p=position;vP=p;vF=vec3(0.);float s=iv.y*17.;p+=normal*(n3(p*3.2+vec3(s,uTime*3.,-uTime*2.))-.5)*uAmp;`+TAIL,
 f:`uniform float uTime;uniform vec3 c0,c1,c2,c3;varying vec3 vP,vN,vW;varying vec4 vC,vI;${N3}
 void main(){float s=vI.y*17.;vec3 q=vP*3.4+s-vec3(0.,uTime*.8,0.);float a=n3(q),b=n3(q*2.3+a*2.);if(vI.x>0.&&a*.6+b*.4<vI.x*1.06)discard;
 vec3 N=normalize(vN+(vec3(a,b,n3(q*2.+7.))-.5)*.75),V=normalize(cameraPosition-vW),L=normalize(vec3(.35,.8,.45)),H=normalize(L+V);float nv=clamp(dot(N,V),0.,1.),fr=pow(1.-nv,2.2);
 vec3 c=mix(c2,c1,clamp(fr*.9+(b-.5)*.9+.28+.35*vC.r,0.,1.))*(.55+.6*clamp(dot(N,L),0.,1.));c+=c3*fr*.9;c+=c1*smoothstep(.62,.8,b)*.35;
 c+=c0*(pow(clamp(dot(N,H),0.,1.),48.)*2.6+pow(clamp(dot(reflect(-V,N),normalize(vec3(-.5,.7,.2))),0.,1.),30.)*.9);c+=c3*vI.z;if(vI.x>0.)c+=c3*1.4*smoothstep(vI.x*1.06+.1,vI.x*1.06,a*.6+b*.4);gl_FragColor=vec4(c,1.);}`,opt:{}};
/* ---- lightning: a white wire in a coloured sheath. thickness (iv.z, metres) is added along the normal, so it does not depend on the scale ---- */
const BOLT={v:HEAD+`void main(){vC=color;vI=iv;vec3 p=position;vP=p;vF=vec3(0.);`+TAIL.replace('gl_Position=','vW+=vN*iv.z*color.g;gl_Position='),
 f:`uniform float uTime,uK;uniform vec3 c0,c1,c2,c3;varying vec3 vP,vN,vW;varying vec4 vC,vI;${N3}
 void main(){float ndv=abs(dot(normalize(vN),normalize(cameraPosition-vW)));float f=n3(vP*vec3(9.,22.,9.)+vI.y*31.+uTime*24.);float a=(1.-vI.x)*(1.-vC.r*vI.x*1.5);if(vC.r+f*.5>1.55-vI.x*1.5)discard;float core=smoothstep(.45,.95,ndv);gl_FragColor=vec4((mix(c1,c0,core)*(.35+1.5*core*ndv))*uK*a*(.75+.5*f),core*a*.5);}`,opt:{transparent:true,depthWrite:false,side:T.DoubleSide}};
const C=(...h)=>h.map(c=>new T.Color(c));
const MAT={
 metal:{s:METAL,c:C(0x6a5a50,0x6f84b0,0x4a2410,0),k:.5},mshadow:{s:METAL,c:C(0x9a4dff,0x6a58c0,0x240c40,0),k:.5},mblood:{s:METAL,c:C(0xff3a24,0x806a78,0x5a1006,0),k:.5},mgold:{s:METAL,c:C(0xffb84a,0xa08c70,0x4a2c08,0),k:.5},mfire:{s:METAL,c:C(0xff6a1a,0x9a7468,0x4a1404,0),k:.5},mstorm:{s:METAL,c:C(0xffd84a,0x7a86b0,0x4a3410,0),k:.45},
 flora:{s:METAL,c:C(0x9be04a,0x6f9a5a,0x1c2a0c,0),k:.26},goo:{s:WET,c:C(0xf6ffd0,0x7ed622,0x173f0a,0x9bff3a),amp:.16},gore:{s:WET,c:C(0xffd8d0,0xc4101a,0x33020a,0xff2a1a),amp:.12},
 bolt:{s:BOLT,c:C(0xfff4c4,0xffa814,0,0),k:1.25},bolt_dark:{s:BOLT,c:C(0xf4e6ff,0x7a2aff,0,0),k:1.4},bolt_frost:{s:BOLT,c:C(0xffffff,0x3a9cff,0,0),k:1.3},bolt_poison:{s:BOLT,c:C(0xf4ffd8,0x5fc22a,0,0),k:1.2},bolt_red:{s:BOLT,c:C(0xffe8e0,0xff2a18,0,0),k:1.4},
 rune:{s:ROCK,c:C(0xfffbd0,0xffb81a,0x4a4a6a,0)},amber:{s:ICE,c:C(0xfff6c4,0xf0a81a,0x5a2c02,0xffd84a)},jade:{s:ICE,c:C(0xe8ffc0,0x5a9a2a,0x12240a,0x8ad040)},
 cloud:{s:FLAME,c:C(0xfff2b0,0x4c5490,0x272a50,0x10111f),k:.8,amp:.16,fq:1.5,al:.8},fog:{s:FLAME,c:C(0xd8ff8a,0x6fae2a,0x2c5a18,0x0c1c08),k:.62,amp:.3,fq:1.6,al:.5},
 soul:{s:FLAME,c:C(0xfff0e0,0xd29aff,0x7a3ad0,0x1a0a2a),k:1.05,amp:.13,fq:2.4},smoke:{s:FLAME,c:C(0xe6def0,0x9a94a8,0x5c5668,0x2c2834),k:.62,amp:.32,fq:1.15,al:.96},ash:{s:FLAME,c:C(0xffb070,0x8a7470,0x4c3c42,0x1a1216),k:.75,amp:.34,fq:2,al:.75},
 fire:{s:FLAME,c:C(0xfff0b0,0xff8a1e,0xd42a04,0x1c0906),k:1.15,amp:.34,fq:2.1},blue:{s:FLAME,c:C(0xf4fbff,0x5aa8ff,0x1c3cd8,0x070a20),k:1.15,amp:.34,fq:2.1},
 dark:{s:FLAME,c:C(0x0a0216,0x9a4dff,0x2a0a5c,0x08020f),k:.85,amp:.42,fq:1.9,inv:1},poison:{s:FLAME,c:C(0xe8ff9a,0x7fd22a,0x1f6a16,0x08140a),k:.95,amp:.3,fq:2.0,inv:.3,al:.72},
 blood:{s:FLAME,c:C(0xff7a5a,0xc81420,0x5a0410,0x140206),k:1,amp:.28,fq:2.1,inv:.3},storm:{s:FLAME,c:C(0xffffff,0xffe25a,0xc07a10,0x181004),k:1.05,amp:.5,fq:2.6},void:{s:FLAME,c:C(0x07020e,0x05010a,0x020005,0),k:1,amp:.1,fq:1.5,al:1.06,ord:8.5},
 dust:{s:FLAME,c:C(0xe0ccb4,0xa8907a,0x745f50,0x40342e),k:.62,amp:.34,fq:2,al:.62},ice:{s:ICE,c:C(0xc4eaff,0x2486dc,0x062060,0x4cc0ff)},dice:{s:ICE,c:C(0xecd8ff,0x7a3fe0,0x1a0838,0xb070ff)},
 rock:{s:ROCK,c:C(0xffe08a,0xff5a10,0x4a4a6a,0)},shell_fire:{s:SHELL,c:C(0xffe6a8,0xff6a1a,0,0),k:.3,amp:.1,fq:2.2},shell_ice:{s:SHELL,c:C(0xf0fcff,0x58c4ff,0,0),k:1.1,amp:.04,fq:2.4},
 shell_dark:{s:SHELL,c:C(0xf0dcff,0x8a3dff,0,0),k:1.2,amp:.16,fq:2},shell_storm:{s:SHELL,c:C(0xffffff,0xffe04a,0,0),k:1.1,amp:.12,fq:3},shell_poison:{s:SHELL,c:C(0xe8ff9a,0x6fd23a,0,0),k:.9,amp:.12,fq:2},shell_dust:{s:SHELL,c:C(0xffe9c9,0xb89a7a,0,0),k:.6,amp:.1,fq:2}};
/* which way a flame flows: down the tail, outwards, or up */
const DIR3={fx_comet:[0,0,-1],gh_soul:[0,0,-1],gl_cres:[0,0,-1],sh_vortex:[0,0,0],gl_splat:[0,0,0],fx_blast:[0,0,0],ball:[0,0,0],fx_cone:[0,0,1]};
/* ---- shapes made in code ---- */
const own={};const data=(g,f)=>{const p=g.attributes.position,c=new Float32Array(p.count*4);for(let i=0;i<p.count;i++)c.set(f(p.getX(i),p.getY(i),p.getZ(i)),i*4);g.setAttribute('color',new T.BufferAttribute(c,4));return g};
const CODE={ball:()=>data(new T.IcosahedronGeometry(1,12),()=>[.35,0,0,1]),dome:()=>data(new T.SphereGeometry(1,40,14,0,TAU,0,Math.PI/2),(x,y)=>[clamp(y*3,0,1),0,0,1]),
 fx_cone:()=>{const g=new T.CylinderGeometry(1,.16,1,28,22,true);g.rotateX(Math.PI/2);g.translate(0,0,.5);return data(g,(x,y,z)=>[.12+z*.8,0,0,1])}};
const shapeOf=n=>own[n]||(own[n]=CODE[n]?CODE[n]():hasMesh(n)?geo(n):null);
/* ---- batches ---- */
const B=new Map(),MX=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),P0=new T.Vector3(),S0=new T.Vector3();
function make(k,sh,mt){const g0=shapeOf(sh);if(!g0)return null;const M=MAT[mt],max=/lick|chip|shard|slab|clus|link|arrow|knife|peak|caltrop|pool/.test(sh)?96:/bolt|hand|blade|fang|shroom|soul/.test(sh)?48:16,g=new T.InstancedBufferGeometry();for(const a of['position','normal','color'])g.setAttribute(a,g0.attributes[a]);g.setIndex(g0.index);
 const A={};for(const n of['m0','m1','m2','iv']){const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);A[n]=a}g.instanceCount=0;
 const u={uTime:U.uTime,c0:{value:M.c[0]},c1:{value:M.c[1]},c2:{value:M.c[2]},c3:{value:M.c[3]},uK:{value:M.k||1},uAmp:{value:M.amp||0},uFq:{value:M.fq||2},uInv:{value:M.inv||0},uA:{value:M.al||1},uD:{value:new T.Vector3(...(DIR3[sh]||[0,1,0]))}};
 const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:M.s.v,fragmentShader:M.s.f,uniforms:u,...M.s.opt,...(M.s.opt.transparent?{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}:{})}));m.frustumCulled=false;m.renderOrder=M.ord||M.s===SHELL?M.ord||9:M.s===BOLT?10:M.s===FLAME?8:0;stage.scene.add(m);
 const b={m,g,A,n:0,max,vx:sh==='sh_vortex'};B.set(k,b);return b}
/* put(shape, material, x,y,z, sx,sy,sz, rx,ry,rz, erosion 0..1, seed, heat): draw it this frame. y is world height */
export function put(sh,mt,x,y,z,sx,sy=sx,sz=sx,rx=0,ry=0,rz=0,ero=0,seed=0,heat=0){const k=sh+'|'+mt,b=B.get(k)||make(k,sh,mt);if(!b||b.n>=b.max||ero>=1)return;Q.setFromEuler(E.set(rx,ry,rz,'YXZ'));const e=MX.compose(P0.set(x,y,z),Q,S0.set(sx||1e-4,sy||1e-4,sz||1e-4)).elements,i=b.n++*4,A=b.A;
 let a=A.m0.array;a[i]=e[0];a[i+1]=e[4];a[i+2]=e[8];a[i+3]=e[12];a=A.m1.array;a[i]=e[1];a[i+1]=e[5];a[i+2]=e[9];a[i+3]=e[13];a=A.m2.array;a[i]=e[2];a[i+1]=e[6];a[i+2]=e[10];a[i+3]=e[14];a=A.iv.array;a[i]=ero;a[i+1]=seed;a[i+2]=heat;a[i+3]=b.vx?Math.max(.8,Math.abs(sx)*.16):Math.max(1,(Math.abs(sx)+Math.abs(sy))*.34)}
export function flush3(){for(const b of B.values()){b.m.visible=b.n>0;b.g.instanceCount=b.n;if(b.n)for(const n in b.A){const a=b.A[n];a.clearUpdateRanges();a.addUpdateRange(0,b.n*4);a.needsUpdate=true}b.n=0}}
/* play(seconds, fn(k 0..1, age, dt)) calls fn once per drawn frame */
export const play=(t,fn,end)=>{let a=0;track({up:dt=>{a+=dt;if(a>=t){end&&end();return true}fn(a/t,a,dt)}})};
let H=(x,z)=>0;export const ground3=f=>H=f;
export const back=k=>{k=clamp(k,0,1);const c=1.7;return 1+(c+1)*(k-1)**3+c*(k-1)**2},out=(k,p=3)=>1-(1-clamp(k,0,1))**p;
/* pieces that fly off and bounce. o:{n,s:[a,b],spd:[a,b],up:[a,b],life:[a,b],g,dir,arc,rad,y,ero} */
export function chips(sh,mt,x,z,o={}){const n=stage.q===0?Math.ceil(o.n*.6):o.n,l=[];for(let i=0;i<n;i++){const a=o.dir!==undefined?o.dir+R(-1,1)*(o.arc??1)/2:R(0,TAU),v=R(...(o.spd||[2,7])),d=(o.rad||0)*Math.sqrt(Math.random());l.push({x:x+Math.sin(a)*d,y:H(x,z)+(o.y??.5)+R(0,.4),z:z+Math.cos(a)*d,vx:Math.sin(a)*v,vz:Math.cos(a)*v,vy:R(...(o.up||[2,7])),s:R(...(o.s||[.15,.4])),L:R(...(o.life||[.6,1.1])),r:R(0,6),w:R(-9,9),q:R(0,1),i:i%3})}const al=o.al;
 const T0=Math.max(...l.map(p=>p.L),.1);play(T0,(k,a,dt)=>{for(const p of l){if(a>p.L)continue;p.vy-=(o.g??16)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const g=H(p.x,p.z)+p.s*.3;if(p.y<g){p.y=g;p.vy*=-.32;p.vx*=.55;p.vz*=.55;p.w*=.5}p.r+=p.w*dt;const e=clamp((a/p.L-.62)/.38,0,1);put(sh.endsWith('*')?sh.slice(0,-1)+p.i:sh,mt,p.x,p.y,p.z,p.s*(1-e*.35),undefined,al?p.s*Math.min(2.2,1+Math.hypot(p.vx,p.vy,p.vz)*.1):undefined,al?Math.atan2(p.vy,Math.hypot(p.vx,p.vz)):p.r,al?Math.atan2(-p.vx,-p.vz):p.r*.7+p.q*6,al?0:p.r*.4,o.ero===0?0:e*.95,p.q,(o.heat||0)*(1-a/p.L))}})}
/* flames that stand and lick for a while. at(i)->{x,z}|null */
export function licks(n,t,at,{h=[.8,1.6],mt='fire',w=1}={}){const l=[];for(let i=0;i<n;i++){const p=at(i);p&&l.push({...p,h:R(...h)*(p.k||1),s:R(0,1),d:(p.wait??R(0,.12)),L:t*R(.6,1),r:R(0,TAU),i:i%3})}play(t+.3,(k,a)=>{for(const p of l){const q=(a-p.d)/p.L;if(q<0||q>1)continue;const g=out(q*5,2)*(1-q*.35),s=p.h*g;put('fx_lick'+p.i,mt,p.x,H(p.x,p.z)-.06,p.z,s*.95*w,s*(1+.18*Math.sin(a*13+p.s*9)),s*.95*w,0,p.r+a*.8,0,q**1.7,p.s,.12*(1-q))}})}
/* the blast behind fx.boom, one look per element */
export function boom3(x,z,r,el){const y=H(x,z),s=R(0,1),ry=R(0,TAU),big=r>2;
 if(el==='frost'){const n=Math.min(16,Math.round(5+r*1.6)),l=Array.from({length:n},(_,i)=>{const a=i/n*TAU+R(-.2,.2),d=r*R(.28,.92);return{x:x+Math.sin(a)*d,z:z+Math.cos(a)*d,a,h:R(.55,1.05)*(.5+r*.17)*(1.15-d/r*.4),w:d/r*.1,i:i%3,s:R(0,1)}});
  play(1.15,(k,a)=>{const e=clamp((a-.7)/.45,0,1);put('ic_splash','ice',x,y-.05,z,r*.62*back(a/.16),r*.5*back(a/.14),r*.62*back(a/.16),0,ry,0,e,s,.5*(1-out(a*4)));for(const p of l){const g=back((a-p.w)/.13);if(a>p.w)put('ic_clus'+p.i,'ice',p.x,H(p.x,p.z)-.08,p.z,p.h*.9*g,p.h*1.25*g,p.h*.9*g,.38,p.a,0,e,p.s,.6*(1-out(a*4)))}});
  play(.34,k=>put('dome','shell_ice',x,y,z,r*1.12*out(k,3),r*.62*out(k,3),r*1.12*out(k,3),0,ry,0,k*k,s));chips('ic_shard','ice',x,z,{n:Math.round(6+r*2.4),s:[.14,.2+r*.06],spd:[r*.8,r*2.4],up:[2.5,7],rad:r*.4});return}
 const mt={fire:'fire',ember:'fire',holy:'storm',shadow:'dark',poison:'poison',storm:'storm',blood:'blood',phys:'dust'}[el]||'fire',sh={fire:'shell_fire',dark:'shell_dark',poison:'shell_poison',storm:'shell_storm',dust:'shell_dust',blood:'shell_fire'}[mt],T0=.5+Math.min(.45,r*.08);
 play(T0,(k,a)=>{const g=out(k,4),R1=r*(.3+.62*g);put('fx_blast',mt,x,y+r*.24+r*.22*k,z,R1,R1*.86,R1,0,ry+k*.35,0,k**1.7*.95,s,.42*(1-k*1.5));if(big&&stage.q!==0)put('fx_crown',mt,x,y-.05,z,r*(.35+.72*out(k,3)),r*(.5+.35*out(k,2)),r*(.35+.72*out(k,3)),0,-ry,0,.08+k**1.5*.9,s+.3,.3*(1-k*2))});
 if(mt==='storm'||mt==='dark')play(.22,k=>put('dome',sh,x,y,z,r*1.2*out(k,3),r*.8*out(k,3),r*1.2*out(k,3),0,ry,0,k*k,s));
 if(mt==='poison'||mt==='blood')splat(x,z,r*.95,{mt:mt==='poison'?'goo':'gore',n:Math.round(4+r*3)});if(mt==='storm'&&el==='storm')crawl(x,z,r*1.25,Math.round(3+r),.4);if(mt==='dark'&&big)hands(Math.min(8,Math.round(1+r*1.3)),.75,i=>{const a=i*2.4+ry,d=r*R(.45,.95);return{x:x+Math.sin(a)*d,z:z+Math.cos(a)*d,a:a+Math.PI}},{h:[.8,1.1+r*.1]});
 if(mt==='dust')chips('rk_slab*','rock',x,z,{n:Math.round(4+r*2),s:[.16,.24+r*.06],spd:[r*.6,r*2],up:[3,7],rad:r*.4});
 else if(big)licks(Math.round(3+r*1.5),.85,i=>{const a=i*2.4+ry,d=r*R(.25,.95);return{x:x+Math.sin(a)*d,z:z+Math.cos(a)*d}},{mt,h:[.5,.7+r*.16]})}
export function prewarm3(){for(const [a,b]of[['fx_comet','fire'],['ic_shard','ice'],['rk_slab0','rock'],['dome','shell_fire']])put(a,b,0,-50,0,.1)}
/* lightning between two points (world heights). th = thickness in metres, e = 0 fresh .. 1 gone, sp = how far branches reach. call every frame: it flickers by itself */
const flick=s=>Math.floor(performance.now()/38+s*50);
export function arc3(ax,ay,az,bx,by,bz,{mt='bolt',th=.03,e=0,s=0,sp=1}={}){const dx=bx-ax,dy=by-ay,dz=bz-az,L=Math.hypot(dx,dy,dz)||.01,n=flick(s),w=sp*(.8+L*.42);put('st_bolt'+(n%3),mt,ax,ay,az,n&1?w:-w,L,n&2?w:-w,Math.acos(clamp(dy/L,-1,1)),Math.atan2(dx,dz),0,e,s+n*.37%1,th)}
export const zap3=(a,b,t=.2,o={})=>{const s=R(0,1);play(t,k=>arc3(...a,...b,{...o,s,e:k*k*.9}))};
/* lightning that crawls over the ground, away from a point */
export function crawl(x,z,r,n=5,t=.35,o={}){const l=Array.from({length:n},(_,i)=>({a:i/n*TAU+R(-.4,.4),r:r*R(.6,1.1),s:R(0,1)}));play(t,k=>{const g=out(k*3);for(const p of l){const X=x+Math.sin(p.a)*p.r*g,Z=z+Math.cos(p.a)*p.r*g;arc3(x,H(x,z)+.25,z,X,H(X,Z)+.12,Z,{th:.018,sp:1.3,...o,s:p.s,e:k*k*.9})}})}
/* slime or blood that is thrown out: a splash sheet and drops that fly head first */
export function splat(x,z,r=1.2,{mt='goo',n=8,y=.4,sheet=1,dir,arc=1.3}={}){const s=R(0,1),a=R(0,TAU);if(sheet)play(.42,k=>{const g=out(k,3);put('gl_splat',mt,x,H(x,z)+y*.2+.12*Math.sin(k*Math.PI),z,r*(.25+.85*g),r*(1.05*Math.sin(Math.min(1,k*1.5+.12)*Math.PI*.62)),r*(.25+.85*g),0,a,0,k**2*.95,s)});
 if(n)chips('gl_chip',mt,x,z,{n,s:[.1,.17+r*.06],spd:[r*1.2,r*4],up:[2.5,5+r*1.4],life:[.45,.8],y,al:1,dir,arc,g:17})}
/* the ground breaks open: slabs tilt up around a hole */
export function slabs(x,z,r,t=1.2,{n=13,heat=0,e=[.45,.95],k=1}={}){const l=Array.from({length:n},(_,i)=>{const a=i/n*TAU+R(-.12,.12),d=r*R(.82,1.12);return{x:x+Math.sin(a)*d,z:z+Math.cos(a)*d,a,s:r*R(.34,.52)*k,e:R(...e),i:i%3,q:R(0,1),w:R(0,.05)}});
 play(t,(_,a)=>{for(const p of l){const g=back((a-p.w)/.16);if(a<p.w)continue;put('rk_slab'+p.i,'rock',p.x,H(p.x,p.z)+(g-1)*.5+p.s*.16-Math.max(0,a-t+.6)*1.6,p.z,p.s*1.3,p.s*1.3,p.s,-p.e*g,p.a,0,0,p.q,heat*Math.exp(-a*1.4))}})}
/* hands of shadow that grasp out of the ground. at(i)->{x,z,a} a = where the palm looks */
export function hands(n,t,at,{h=[1.1,1.7],mt='dark'}={}){const l=[];for(let i=0;i<n;i++){const p=at(i);p&&l.push({...p,h:R(...h),w:p.wait??R(0,.2),s:R(0,1),f:i&1?-1:1})}play(t+.2,(k,a)=>{for(const p of l){const q=(a-p.w)/t;if(q<0||q>1)continue;const g=back(q*5)*(1-clamp((q-.75)*4,0,1)*.6);put('sh_hand',mt,p.x,H(p.x,p.z)-.1-(1-Math.min(1,g))*.7,p.z,p.h*p.f*.95,p.h*g,p.h*.95,.18+.16*Math.sin(a*6+p.s*9),p.a,.1*Math.sin(a*4+p.s*5),clamp((q-.7)/.3,0,1)*.9,p.s,.3)}})}
export {MAT};
