// Crowds of small creatures. Every kind is one instanced mesh: one draw call (and one for its shadow) however many are on screen.
// A foe with model:{make:swarmActor,mesh:'sw_crow',rig:'swarm',scale} gets an actor that looks like makeActor's from outside (root, mat.u, loop, shot, update) but has no skeleton:
// legs, wings and feelers move in the shader (attribute lb: kind 1 leg, 2 wing, 3 dangling; phase; weight), everything else is the pose p, laid over the root about the middle of the body:
//  {y lift, rx pitch, rz bank, ry turn, sx sy sz size}. A.look(A,dt) (set by data/swarms.js) writes it every frame. Models: tools/blender/swarm.py
import {T,U,propMat} from './mat.js';
import {geo} from './assets.js';
import {stage} from './stage.js';
const MAX=110,KIND=new Map(),M=new T.Matrix4(),N=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3(),S=new T.Vector3();
let mt=null,plain=null;
const LIMB=`float w=lb.z/255.,cy=6.2832*(sA.z+lb.y/255.);
 if(lb.x>2.5){transformed.x+=sin(cy)*w*w*.13;transformed.z+=cos(cy*.83)*w*w*.13;}
 else if(lb.x>1.5){float f=sin(cy-w*1.1)*sA.w;transformed.y+=f*w*.5;transformed.x*=1.-.2*abs(f)*w;}
 else if(lb.x>.5){transformed.z+=sin(cy)*w*.17*sA.w;transformed.y+=max(0.,cos(cy))*w*.17*sA.w;}`;
/* sA: flash, dissolve, phase in cycles, stride. sT: tint and how much. sG: glow, how see-through */
function mat(){const m=new T.MeshLambertMaterial({vertexColors:true});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uRimC:U.uRimC,uEmisK:U.uEmisK});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 lb,sA,sT,sG;varying vec4 vA,vT,vG;varying vec3 vO;')
   .replace('#include <color_vertex>','#include <color_vertex>\nvColor=vec4(pow(color.rgb,vec3(2.2)),color.a);vA=sA;vT=sT;vG=sG;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;'+LIMB);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec4 vA,vT,vG;varying vec3 vO;uniform vec3 uRimC;uniform float uEmisK;float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}`)
   .replace('#include <color_fragment>',`diffuseColor.rgb*=vColor.rgb*(1.-.85*vColor.a);diffuseColor.a=1.;
   diffuseColor.rgb=mix(diffuseColor.rgb,vT.rgb*(dot(diffuseColor.rgb,vec3(.3,.6,.1))*1.6+.04),vT.a);
   float dn=1.;if(vA.y>0.){dn=hs(floor(vO*13.));if(dn<vA.y)discard;}if(vG.a>0.&&fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25)))<vG.a)discard;`)
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.rgb*vColor.a*uEmisK+vG.rgb;')
   .replace('#include <opaque_fragment>',`float fr=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=uRimC*fr*(.35+.65*clamp(vNormal.y*.7+.5,0.,1.));
   if(vA.y>0.)outgoingLight+=vec3(2.8,.85,.15)*smoothstep(vA.y+.16,vA.y,dn);outgoingLight=outgoingLight*(1.+1.7*vA.x)+vec3(1.05,.95,.85)*vA.x*.3;
   #include <opaque_fragment>`)};
 m.customProgramCacheKey=()=>'swarm';return m}
function kind(name){let k=KIND.get(name);if(k)return k;const g=geo(name).clone(),mk=()=>{const a=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4);a.setUsage(T.DynamicDrawUsage);return a};
 g.setAttribute('sA',mk());g.setAttribute('sT',mk());g.setAttribute('sG',mk());const m=new T.InstancedMesh(g,mt||(mt=mat()),MAX);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;m.visible=false;m.matrixAutoUpdate=false;m.name=name;
 const b=geo(name).boundingBox||(geo(name).computeBoundingBox(),geo(name).boundingBox);k={m,g,l:new Set(),mid:(b.min.y+b.max.y)/2};KIND.set(name,k);stage.scene.add(m);return k}
/* called right before the world is drawn (hung on the scene): writes the visible ones into the buffers */
const FR=new T.Frustum,PM=new T.Matrix4,BS=new T.Sphere(new T.Vector3,2.6);   // out of sight (and its shadow too): not drawn
function flush(_r,_s,cam){if(cam){FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))}for(const k of KIND.values()){const a=k.m.instanceMatrix.array,A=k.g.attributes.sA,B=k.g.attributes.sT,C=k.g.attributes.sG;let n=0;
  for(const c of k.l){if(c.root.parent!==stage.scene)continue;if(c.solo){c.root.remove(c.solo);c.solo=null}if(!c.root.visible||n>=MAX)continue;if(cam){BS.center.setFromMatrixPosition(c.root.matrixWorld);if(!FR.intersectsSphere(BS))continue}const p=c.p,u=c.mat.u;
   M.compose(V.set(0,k.mid+p.y,0),Q.setFromEuler(E.set(p.rx,p.ry,p.rz)),S.set(p.sx,p.sy,p.sz));N.makeTranslation(0,-k.mid,0);M.multiply(N).premultiply(c.root.matrixWorld).toArray(a,n*16);
   const i=n*4,t=u.uTint.value,g=u.uGlow.value;A.array[i]=u.uFlash.value;A.array[i+1]=u.uDis.value;A.array[i+2]=c.ph;A.array[i+3]=c.amp;B.array[i]=t.x;B.array[i+1]=t.y;B.array[i+2]=t.z;B.array[i+3]=t.w;C.array[i]=g.r;C.array[i+1]=g.g;C.array[i+2]=g.b;C.array[i+3]=u.uGhost.value;n++}
  k.m.count=n;k.m.visible=n>0;if(n)for(const q of[k.m.instanceMatrix,A,B,C]){q.clearUpdateRanges();q.addUpdateRange(0,n*q.itemSize);q.needsUpdate=true}}}
const uni=()=>({uFlash:{value:0},uDis:{value:0},uTint:{value:new T.Vector4(1,1,1,0)},uGlow:{value:new T.Color(0,0,0)},uRim:{value:1},uFlashC:{value:new T.Color()},uDisC:{value:new T.Color()},uGhost:{value:0},uEm:{value:1},uSK:{value:1},uMolt:{value:new T.Vector4()}});
export function swarmActor(spec){const k=kind(spec.mesh),root=new T.Group(),A={root,rig:'swarm',spec,bones:{},held:{},mat:{u:uni(),dispose(){}},mesh:{castShadow:true,visible:true},cur:null,one:null,oneT:0,ph:Math.random(),amp:.2,ampT:.2,rate:.6,jolt:0,p:{y:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1},look:null};
 if(stage.scene.onBeforeRender!==flush)stage.scene.onBeforeRender=flush;
 // outside the world (journal pictures) it is an ordinary mesh
 A.solo=new T.Mesh(geo(spec.mesh),plain||(plain=propMat({fade:0})));root.add(A.solo);
 if(spec.scale)root.scale.setScalar(spec.scale);if(spec.tint)A.mat.u.uTint.value.set(...spec.tint);
 A.has=()=>false;A.dur=()=>.6;A.hold=A.attach=()=>null;A.stopShot=()=>{A.jolt=0};
 A.loop=(n,f,ts=1)=>{A.curN=n;const r=/Run|Gallop/.test(n);A.ampT=/Walk/.test(n)?.7:r?1:.22;A.rate=(/Walk/.test(n)?1.5:r?2.3:.5)*ts};
 A.shot=(n,{dur=.5}={})=>{A.jolt=Math.max(A.jolt,.22);return dur};
 A.update=dt=>{A.amp+=(A.ampT-A.amp)*Math.min(1,dt*9);A.ph=(A.ph+A.rate*dt)%1000;A.jolt=Math.max(0,A.jolt-dt);if(A.look)A.look(A,dt)};
 const put=()=>{k.l.add(A)};put();A.dispose=()=>{k.l.delete(A);root.removeFromParent()};return A}
export const swarmStats=()=>[...KIND].map(([n,k])=>n+':'+k.m.count).join(' ');
