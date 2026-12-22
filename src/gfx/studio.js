// Studio: small 3D sets rendered instead of the game world, for menus and story scenes.
// studioHero(el): the live hero on a stone plinth, drag to turn. diorama({...}): a story set with a cast. studioOff(): back to the world.
import {T,propMat,U} from './mat.js';
import {stage} from './stage.js';
import {makeActor,geo,loadPacks} from './assets.js';
import {CAST} from '../data/cast.js';
import {heroSpec} from '../sim/hero.js';
import {S} from '../core/state.js';
import {damp,R,TAU} from '../core/util.js';
let cur=null,pm;const st={};
const mat=()=>pm||(pm=propMat({fade:0}));
export const mk=(n,x,y,z,o={})=>{const m=new T.Mesh(geo(n,o.paint?.key||'',o.paint?.fn),mat());m.position.set(x,y,z);m.rotation.set(o.rx||0,o.ry||0,o.rz||0);typeof o.s==='object'?m.scale.set(...o.s):m.scale.setScalar(o.s||1);m.castShadow=m.receiveShadow=true;return m};
/* free what a set owned: actors, shadow maps, its own one-off geometry */
const drop=c=>{for(const a of c.actors)a.dispose();c.scene.traverse(o=>{if(o.isLight&&o.dispose)o.dispose();if(o.isPoints||o.isMesh&&o.material.isMeshBasicMaterial)o.geometry.dispose()})};
/* gradient backdrop dome + fog + three-point light */
function base({top=0x1a1220,bot=0x4a2618,key=0xffd9b0,rim=0x6f86d8,fill=0x50405a,keyI=1.9,rimI=2.2,fillI=1.25,fog=0x1c1218,fogN=12,fogF=34}={}){const s=new T.Scene();s.fog=new T.Fog(fog,fogN,fogF);s.background=new T.Color(top);
 const g=new T.SphereGeometry(40,24,16),c=[],a=new T.Color(top),b=new T.Color(bot),q=new T.Color(),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=Math.max(0,Math.min(1,p.getY(i)/40*2.2+.35));q.copy(b).lerp(a,k);c.push(q.r,q.g,q.b)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));s.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false})));
 const h=new T.HemisphereLight(0xaab0d8,fill,fillI);const k=new T.DirectionalLight(key,keyI);k.position.set(3,5,4);k.castShadow=true;k.shadow.mapSize.set(1024,1024);k.shadow.bias=-.001;k.shadow.normalBias=.04;const c2=k.shadow.camera;c2.left=c2.bottom=-6;c2.right=c2.top=6;c2.near=.5;c2.far=20;const r=new T.DirectionalLight(rim,rimI);r.position.set(-4,3,-5);s.add(h,k,r);return s}
/* stacked stone discs to stand on */
export function plinth(){const g=new T.Group();for(const [r,r2,h,y,c] of [[1.15,1.25,.22,-.11,.36],[1.5,1.62,.3,-.37,.27],[2.1,2.3,.5,-.77,.2]]){const q=new T.CylinderGeometry(r,r2,h,14).toNonIndexed();q.computeVertexNormals();const n=q.attributes.position.count,a=new Float32Array(n*4);for(let i=0;i<n;i++){const k=c*(.85+.3*Math.sin((i/3|0)*12.9898)**2);a.set([k,k*.93,k*.96,0],i*4)}q.setAttribute('color',new T.BufferAttribute(a,4));const m=new T.Mesh(q,mat());m.position.y=y;m.rotation.y=r;m.castShadow=m.receiveShadow=true;g.add(m)}return g}
/* drifting embers as cheap points */
function embers(n=60,c=0xff8a3a,box=[6,5,4]){const p=new Float32Array(n*3),v=[];for(let i=0;i<n;i++){p[i*3]=R(-box[0],box[0]);p[i*3+1]=R(0,box[1]);p[i*3+2]=R(-box[2],box[2]);v.push(R(.15,.6),R(0,TAU))}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const m=new T.Points(g,new T.PointsMaterial({color:new T.Color(c).multiplyScalar(3),size:.045,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending,fog:false}));m.up=dt=>{for(let i=0;i<n;i++){p[i*3+1]+=v[i*2]*dt;p[i*3]+=Math.sin(U.uTime.value*.8+v[i*2+1])*dt*.12;if(p[i*3+1]>box[1])p[i*3+1]=0}g.attributes.position.needsUpdate=true};return m}
export function studioOff(){if(!cur)return;drop(cur);cur=null;stage.studio=null}
export function studioTick(dt){if(!cur)return;U.uTime.value+=dt;cur.t+=dt;for(const a of cur.actors)a.update(dt);if(cur.em)cur.em.up(dt);if(cur.tick)cur.tick(dt)}
/* shift: move the subject up the screen (fraction of height) so UI can sit below; side: in landscape move it left instead (fraction of width) */
function lens(cam,shift,side){const w=stage.w,h=stage.h,l=side&&w>h;cam.aspect=w/h;cam.setViewOffset(w,h,l?w*side:0,l?0:h*shift,w,h);cam.updateProjectionMatrix()}
export function studioHero({shift=.245,dist=10.4,spec,pose,y=1.05}={}){const s=base({}),cam=new T.PerspectiveCamera(34,1,.1,80);const A=makeActor(spec||heroSpec(S));s.add(A.root);A.loop(pose||(S.gear.weapon&&['axe','hammer','spear'].includes(S.gear.weapon.cls)?'2H_Idle':'Idle_A'));
 s.add(plinth());const em=embers(70);s.add(em);const p=new T.PointLight(0xff7a30,5,7,1.6);p.position.set(-1.8,.5,1.2);s.add(p);
 const old=cur;cur={scene:s,cam,actors:[A],em,t:0,yaw:old&&old.hero?old.yaw:-.35,ty:0,hero:A,tick(dt){A.root.rotation.y=cur.yaw;lens(cam,shift,.27);const D=dist*(stage.w<stage.h?1:.8);cam.position.set(0,y+.35,D);cam.lookAt(0,y,0);p.intensity=5+Math.sin(cur.t*8)*.5+Math.sin(cur.t*13)*.4}};if(old)drop(old);stage.studio={scene:s,cam};cur.tick(0);return A}
export const studioTurn=d=>{if(cur)cur.yaw+=d};
export const studioHeroActor=()=>cur&&cur.hero;
/* diorama({cast:[{id|spec,x,z,ry,anim,scale,hold}], props:[[name,x,z,{s,ry,y}]], light:{...base options}, cam:{x,y,z,tx,ty,tz,fov}, em:colour, ground:[r,g,b], shift}) */
export async function diorama(o){await loadPacks([...new Set(['rig_m','rig_l','ch_hero','k_weap','k_prop','k_forest','k_grave','k_dung',...(o.packs||[]),...o.cast.flatMap(c=>CAST[c.id]?.pack||[])])]);const s=base(o.light||{});const g=new T.CircleGeometry(14,40).rotateX(-Math.PI/2);const gc=o.ground||[60,48,46],n=g.attributes.position.count,ca=new Float32Array(n*4);for(let i=0;i<n;i++){const k=.8+Math.random()*.35;ca.set([gc[0]/255*k,gc[1]/255*k,gc[2]/255*k,0],i*4)}g.setAttribute('color',new T.BufferAttribute(ca,4));const gm=new T.Mesh(g,mat());gm.receiveShadow=true;s.add(gm);
 const actors=[];for(const c of o.cast){const C=c.id==='hero'?{spec:heroSpec(S)}:CAST[c.id]||{};const A=makeActor({...(c.spec||C.spec),...(c.hold?{hold:c.hold}:{})});A.root.position.set(c.x||0,c.y||0,c.z||0);A.root.rotation.y=c.ry||0;if(c.scale)A.root.scale.multiplyScalar(c.scale);A.loop(c.anim||C.idle||'Idle_A');A.id=c.id;s.add(A.root);actors.push(A)}
 for(const [nm,x,z,q={}] of o.props||[])s.add(mk(nm,x,q.y||0,z,q));for(const l of o.lights||[]){const p=new T.PointLight(l.c||0xff8a3a,l.i||12,l.r||8,1.6);p.position.set(l.x,l.y||1.2,l.z);s.add(p)}const em=embers(50,o.em??0xff8a3a,[7,5,5]);s.add(em);
 const c=o.cam||{},cam=new T.PerspectiveCamera(c.fov||36,1,.1,90);const old=cur;cur={scene:s,cam,actors,em,t:0,tick(){lens(cam,o.shift??.16,o.side);const k=Math.sin(cur.t*.12)*.25;cam.position.set((c.x||0)+k,c.y??1.9,c.z??7);cam.lookAt(c.tx||0,c.ty??1.15,c.tz||0)}};if(old)drop(old);stage.studio={scene:s,cam};cur.tick(0);return{actors,scene:s,by:id=>actors.find(a=>a.id===id)}}
