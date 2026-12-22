// Wings and crown of fire for Ember Form: a few curved sheets with an animated flame shader, hung on the chest and head bones.
import {T,U} from './mat.js';
const FS=`varying vec2 vU;uniform float uTime,uK,uS;uniform vec3 c,c2;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 u=vU;float t=uTime*2.2+uS*7.;
 float w=n(vec2(u.x*5.-t*.9,u.y*4.+uS))*.6+n(vec2(u.x*11.-t*1.7,u.y*9.))*.4;
 float feather=.5+.5*cos(u.y*6.283*4.5+u.x*2.);                      // separate the sheet into tongues
 float len=.55+.4*sin(u.y*3.1416)+.12*feather;                        // each tongue has its own reach
 float a=smoothstep(len,len-.42,u.x+w*.38-.12)*smoothstep(0.,.09,u.y)*smoothstep(1.,.9,u.y);
 a*=mix(1.,.45+.55*feather,smoothstep(.2,.7,u.x));
 float hot=smoothstep(.62,.0,u.x+w*.45-.1);
 gl_FragColor=vec4(mix(c,c2,hot)*(1.+.9*hot)*a*uK,a*uK*.35);}`;
const VS=`varying vec2 vU;uniform float uTime,uS,uFlap;void main(){vU=uv;vec3 p=position;float f=sin(uTime*2.6+uS)*uFlap;p.z+=(uv.x*uv.x)*(-.5+f*.55);p.y+=uv.x*uv.x*f*.35;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
let WG=null;
function wingGeo(){if(WG)return WG;const nx=10,ny=8,p=[],uv=[],ix=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const u=i/nx,v=j/ny,a=-.75+v*1.75,L=u*(1.35+.55*Math.sin(v*2.6));p.push(.08+Math.cos(a)*L,Math.sin(a)*L*.95+.1*v,-.05-u*.25);uv.push(u,v)}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ix.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}
 WG=new T.BufferGeometry();WG.setAttribute('position',new T.Float32BufferAttribute(p,3));WG.setAttribute('uv',new T.Float32BufferAttribute(uv,2));WG.setIndex(ix);return WG}
const sheet=(o,s,flap)=>{const m=new T.Mesh(wingGeo(),new T.ShaderMaterial({uniforms:{uTime:U.uTime,uS:{value:s},uK:{value:0},uFlap:{value:flap},c:{value:new T.Color(o.c)},c2:{value:new T.Color(o.c2)}},vertexShader:VS,fragmentShader:FS,transparent:true,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,depthWrite:false,side:T.DoubleSide}));m.frustumCulled=false;m.renderOrder=4;return m};
/* addWings(A,{c,c2,size}) -> {tick(dt), dispose()} ; grows in by itself */
export function addWings(A,o){const b=A.bones.chest||A.bones.spine,h=A.bones.head,L=[],k=o.size||1;if(!b)return{tick(){},dispose(){}};
 const r=sheet(o,0,1),l=sheet(o,1.7,1);r.position.set(.12,.35,-.22);l.position.set(-.12,.35,-.22);r.rotation.set(-.35,.1,.18);l.rotation.set(-.35,-.1,-.18);r.scale.setScalar(k);l.scale.set(-k,k,k);b.add(r,l);L.push(r,l);
 if(h)for(let i=0;i<3;i++){const c=sheet(o,3+i*2.1,.25);c.position.set((i-1)*.2,.72,-.02);c.rotation.z=Math.PI/2-(i-1)*.42;c.scale.set(.42*(i===1?1.25:.95),.2,.42);h.add(c);L.push(c)}
 let t=0;return{L,tick(dt){t=Math.min(1,t+dt*2.4);const e=1-Math.pow(1-t,3);for(const m of L)m.material.uniforms.uK.value=e},dispose(){for(const m of L){m.removeFromParent();m.material.dispose()}}}}
