// Building blocks for skills, passives and souls: timed callbacks, instanced props (ice, blades, stones), summoned allies and shared effect recipes.
import {T,propMat} from '../gfx/mat.js';
import {geo,hasMesh,loadPack,makeActor} from '../gfx/assets.js';
import {stage} from '../gfx/stage.js';
import * as fx from '../gfx/fx.js';
import {TEX,EL,put,play} from '../gfx/fx.js';
import {G} from './game.js';
import {Actor} from './actor.js';
import {zone,hit,area,addStatus} from './combat.js';
import {R,TAU,dist,angTo,angDiff,clamp,turn,on} from '../core/util.js';
import {sfx} from '../core/audio.js';
/* run(t, fn(k 0..1, dt, z), end) calls fn every simulation step for t seconds. z.dead=1 stops it (end still runs). Gone on area change. */
export const run=(t,fn,end)=>zone({x:G.P.x,z:G.P.z,t,every:1e9,decal:0,light:0,hit:null,fx:(z,dt)=>fn(Math.min(1,z.age/t),dt,z),onEnd:end});
/* keeps the player's current cast going for as long as a channelled skill needs; returns false once it was cancelled (dodge, stun) */
export const holdAct=(P,a)=>{if(!a||P.act!==a||!P.alive)return false;a.t=Math.min(a.t,a.T*.7);return true};
export const freeAct=(P,a)=>{if(P.act===a&&a)a.t=a.T*.98};
/* ---------- instanced props ---------- */
let im=null,mm=null;const imat=()=>im||(im=propMat({fade:0})),mmat=()=>mm||(mm=propMat({fade:0}));
const rgb=c=>[c>>16&255,c>>8&255,c&255];
/* recolour everything to one tone; g = glow 0..1 */
export const tone=(c,g=.5,k=1.25)=>{const q=rgb(c);return{key:'tn'+c.toString(16)+g+k,fn:(r,gg,b)=>{const l=.3+(r*.3+gg*.6+b*.1)/255*k;const m=v=>Math.min(255,v*l);return[m(q[0]),m(q[1]),m(q[2]),g*255]}}};
const lathe=(pts,n,col)=>{let g=new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),n).toNonIndexed();g.computeVertexNormals();const p=g.attributes.position,c=new Float32Array(p.count*4);for(let i=0;i<p.count;i++){const q=col(p.getY(i),i);c.set(q,i*4)}g.setAttribute('color',new T.BufferAttribute(c,4));return g};
const mix=(a,b,k)=>[0,1,2,3].map(i=>a[i]+(b[i]-a[i])*clamp(k,0,1));
/* drawn with the living materials of gfx/spells3d.js: [model, material, width]; * = three variants */
const V3={ice:['ic_clus*','ice',.95],thorn:['ic_clus*','jade',.8],blade3:['mt_blade','mblood',1],peak:['rk_peak*','rock',1.25]};
const SHAPE={ // unit height, standing on y=0
 ice:()=>lathe([[.3,0],[.5,.26],[.34,.66],[0,1]],5,y=>mix([.2,.46,.72,.1],[.82,.95,1,.42],y*1.1)),
 thorn:()=>lathe([[.42,0],[.3,.3],[.16,.66],[0,1]],5,y=>mix([.2,.13,.12,0],[.62,.3,.2,.12],y)),
 pod:()=>lathe([[0,0],[.5,.12],[.62,.4],[.4,.72],[0,.84]],7,y=>mix([.1,.17,.08,0],[.55,.9,.28,.75],(y-.3)*2)),
 orb:()=>lathe([[0,0],[.35,.1],[.5,.4],[.42,.75],[0,1]],8,y=>[1,.75,.35,.9])};
const GEOS={};
/* 'ice' | 'thorn' | 'pod' | 'orb' | [meshName, tone(...)] */
export const shape=k=>{if(typeof k==='string'&&SHAPE[k])return GEOS[k]||(GEOS[k]=SHAPE[k]());const [n,t]=[].concat(k);return geo(n,t?.key||'',t?.fn)};
/* how much to scale a model so that it is r metres in radius */
export const fit=(k,r)=>{const g=V3[k]&&hasMesh(V3[k][0])?geo(V3[k][0]):shape(k);g.boundingSphere||g.computeBoundingSphere();return r/g.boundingSphere.radius};
/* black rock with glowing cracks */
export const LAVA={key:'lava',fn:(r,g,b,x,y,z)=>{const q=Math.sin(x*5.1+z*2.3)+Math.sin(z*4.7-y*3.1)+Math.sin(y*5.9+x*1.7);return q>.45?[255,Math.min(200,110+q*30),30,235]:[58,36,34,18]}};
const keyOf=k=>typeof k==='string'?k:k[0]+(k[1]?.key||'');
const pool={},M4=new T.Matrix4(),Q=new T.Quaternion(),EU=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3(),S3=new T.Vector3();
/* insts(shape, n, seconds, fn(i, age, o)): n copies in one draw call. fn fills o: x,z, y (above ground), s, sx,sy,sz, rx,ry,rz; return false to hide */
export function insts(sh,n,t,fn,{end,cast=0,melt=.3}={}){const v=V3[sh];if(v){const o={},up=(age)=>{for(let i=0;i<n;i++){o.x=o.z=o.y=o.rx=o.ry=o.rz=o.ero=o.heat=0;o.s=o.sx=o.sy=o.sz=1;if(fn(i,age,o)===false||o.s<=0)continue;put(v[0].endsWith('*')?v[0].slice(0,-1)+(o.k??i%3):v[0],v[1],o.x,G.level.height(o.x,o.z)+o.y,o.z,o.sx*o.s*v[2],o.sy*o.s,o.sz*o.s*v[2],o.rx,o.ry,o.rz,Math.max(o.ero,age>t-melt?(age-t+melt)/melt*.9:0),(i*.37)%1,o.heat)}};return run(t,(q,dt,z)=>up(z.age),end)}
 const cap=n<=8?8:n<=24?24:64,k=keyOf(sh)+cap;const l=(pool[k]=(pool[k]||[]).filter(m=>!m.parent||m.parent===G.level.group));let m=l.find(m=>!m.parent);if(!m){m=new T.InstancedMesh(shape(sh),imat(),cap);m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);l.push(m)}
 m.count=Math.min(n,cap);m.castShadow=!!cast;G.level.group.add(m);const o={};
 const up=age=>{for(let i=0;i<m.count;i++){o.x=o.z=o.y=o.rx=o.ry=o.rz=0;o.s=o.sx=o.sy=o.sz=1;const ok=fn(i,age,o)!==false,s=ok?o.s:0;V.set(o.x,(ok?G.level.height(o.x,o.z):-50)+o.y,o.z);Q.setFromEuler(EU.set(o.rx,o.ry,o.rz,'YXZ'));M4.compose(V,Q,S3.set(o.sx*s,o.sy*s,o.sz*s));m.setMatrixAt(i,M4)}m.instanceMatrix.needsUpdate=true};
 up(0);return run(t,(q,dt,z)=>up(z.age),()=>{m.removeFromParent();end&&end()})}
const back=k=>{k=clamp(k,0,1);const c=1.9;return 1+(c+1)*(k-1)**3+c*(k-1)**2};
/* things that shoot out of the ground, stay and sink back. list:[{x,z,s,h(eight),ry,lean,dir,wait}] */
export const spikes=(sh,list,{t=1.2,rise=.12,fall=.3,cast=1,end}={})=>insts(sh,list.length,t,(i,a,o)=>{const p=list[i];a-=p.wait||0;if(a<0)return false;const e=a<rise?back(a/rise):a>t-fall-(p.wait||0)?clamp((t-(p.wait||0)-a)/fall,0,1):1;const w=p.s||.8,h=p.h||1.6;o.x=p.x;o.z=p.z;o.y=-.15-(1-e)*h*.5;o.sx=o.sz=w*(.6+.4*e);o.sy=Math.max(.01,h*e);o.ry=p.dir??p.ry??i*2.4;o.rx=p.lean||0},{end,cast});
/* a single mesh in the world, returned so the caller can move it; gone when done(m) is called or the area changes */
const mp={};
export const mesh=(sh,o={})=>{const k=keyOf(sh);const l=mp[k]=(mp[k]||[]).filter(m=>!m.parent||m.parent===G.level.group);let m=l.find(m=>!m.parent);if(!m){m=new T.Mesh(shape(sh),mmat());l.push(m)}m.scale.setScalar(o.fit?fit(sh,o.fit):o.s||1);m.rotation.set(0,0,0,'YXZ');m.castShadow=!!o.cast;m.visible=true;G.level.group.add(m);return m};
export const done=m=>{m&&m.removeFromParent()};
/* ---------- effect recipes ---------- */
/* energy drawn into a point: the breath before a big spell */
export const gather=(x,z,el,{r=2.6,n=14,y=1.1,s=.35}={})=>{const c=EL[el];for(let i=0;i<n;i++){const a=Math.random()*TAU,d=R(r*.6,r),L=R(.22,.4);fx.burst({x:x+Math.sin(a)*d,y:y+R(-.5,.9),z:z+Math.cos(a)*d,n:1,tex:TEX.glow,c:[c[0],c[1]],s:[s*.4,s],life:[L,L],spd:[d/L*.95,d/L],up:[0,0],drag:.2,dir:a+Math.PI,arc:.05,k:1.8})}};
/* a rune circle on the ground */
export const glyph=(x,z,r,c,t=.8,{tex=TEX.magic2,spin=1.2,a=.9}={})=>fx.decal({x,z,r,tex,c,add:1,t,spin,a,fadeIn:.12});
export const puff=(x,z,c,n=10,{y=1,s=1,k=1,up=.8}={})=>fx.burst({x,y,z,n,tex:[TEX.smoke,TEX.smoke2],c,s:[.6*s,1.6*s],life:[.3,.7],spd:[.4*k,2*k],up:[0,up],add:0,a:.65,rad:.4*s});
const boltMat=c=>{const r=c>>16&255,g=c>>8&255,b=c&255;return r>200&&g>150?'bolt':b>g&&b>r&&g>140?'bolt_frost':b>=r?'bolt_dark':g>r?'bolt_poison':'bolt_red'};
/* lightning from the sky */
export const bolt=(x,z,{r=1.6,c=0xffe04a,sh=.18,h=11}={})=>{const o=R(-1.6,1.6),y=G.level.height(x,z),mt=boltMat(c),s=Math.random();play(.26,k=>{fx.arc3(x+o,y+h,z-1,x,y,z,{mt,th:.055*(1-k*.7),s,sp:1.1,e:k*k*.9});if(k<.45)fx.arc3(x-o*.6,y+h,z-1.6,x+o*.1,y+.2,z,{mt,th:.018,s:s+.4,sp:1.5,e:k});fx.im(x,y+.4,z,1.6+r*.9*(1-k),TEX.glow,c,.8*(1-k))});fx.crawl(x,z,r*1.15,sh>.3?7:4,.34,{mt});fx.ring({x,z,r:r*1.2,c,t:.3});if(sh>.3)fx.slabs(x,z,r*.32,1.1,{n:8,heat:0,k:.9});fx.chips('rk_slab*','rock',x,z,{n:sh>.3?6:2,s:[.1,.24],spd:[2,6],up:[3,7],life:[.4,.8]});fx.flash(x,z,c,9,6,.16);fx.burst({x,y:.3,z,n:1,tex:TEX.muzzle,c:[c,c],s:[1.7,1.1],life:[.1,.14],spd:[0,0],up:[0,0],rot:0,k:1});fx.burst({x,y:.3,z,n:7,tex:TEX.spark2,c:[0xffffff,c],s:[.7,.1],life:[.15,.35],spd:[2,6],up:[1,4],k:1.7});fx.decal({x,z,r:r*.55,tex:TEX.scorch,c:0x040302,t:2.5,a:.6});fx.shake(sh);sfx('zap',{x,z})};
export const arcTo=(a,b,c=0xffe04a,w=.12,t=.22)=>{const ay=G.level.height(a.x,a.z)+(a.height?a.height*.55:1.2),by=G.level.height(b.x,b.z)+(b.height?b.height*.55:1.2),mt=boltMat(c),s=Math.random();play(t,k=>{fx.arc3(a.x,ay,a.z,b.x,by,b.z,{mt,th:w*.26*(1-k*.6),s,e:k*k*.9});if(w>.11&&k<.6)fx.arc3(a.x,ay,a.z,b.x,by,b.z,{mt,th:w*.09,s:s+.5,sp:1.7,e:k})})};
/* camera breathes out for an ultimate, then comes back */
export const wide=(t=1.6,z=1.16)=>{stage.c.zt=z;G.later(t,()=>{stage.c.zt=G.P.beast?.82:1})};
/* the world loses colour for a moment (real-time safe: driven by the simulation) */
export const drain=(t,v=.7)=>run(t,(k,dt,z)=>{stage.grey=v*Math.min(1,z.age/.2,(t-z.age)/.35)},()=>stage.grey=0);
on('area',()=>{stage.grey=0;stage.c.zt=1;if(G.P?.A)G.P.A.root.visible=true;if(G.P)G.P.fly=0});
/* extra model packs, fetched quietly the first time a hero knows a skill that needs them */
export const need=p=>loadPack(p).catch(()=>{});
export {hasMesh};
/* ---------- summoned allies ----------
 new Ally({spec, life, hp, x,z, brain(a,dt), onEnd(a), untgt, fly}) joins G.allies; foes can target and kill it unless untgt */
export class Ally extends Actor{
 constructor(o){super({team:'p',r:.4,hgt:2,...o});this.age=0;this.maxHp=this.hp=o.hp||1;this.life=o.life||8;if(o.spec)this.model(makeActor(o.spec));this.at(o.x??G.P.x,o.z??G.P.z);G.allies.push(this);if(this.A)this.A.mat.u.uDis.value=1}
 update(dt){this.age+=dt;const u=this.A?.mat.u;if(this.gone){this.gone+=dt;if(u)u.uDis.value=this.gone/.45;if(this.gone>.45){G.allies=G.allies.filter(a=>a!==this);this.remove()}else this.anim(dt);return}
  if(u)u.uDis.value=Math.max(0,1-this.age/.35);if(this.age>this.life)return this.vanish();if(this.brain)this.brain(this,dt);if(this.A)this.anim(dt)}
 hurt(d){if(this.untgt||!this.alive)return;this.hp-=d;this.flash();if(this.hp<=0)this.vanish()}
 vanish(){if(!this.alive)return;this.alive=false;this.gone=1e-4;if(this.onEnd)this.onEnd(this)}
 /* walk to a foe and strike it; swing(a,foe) deals the damage */
 fight(dt,{rng=1.3,spd=7,every=.75,anims=['1H_Slice_Horizontal','1H_Slice_Diagonal'],hitT=.17,seek=13,swing}){const P=G.P;this.cd=(this.cd||0)-dt;if(!this.tg||!this.tg.alive||this.tg.hidden||dist(this.tg,P)>seek+3)this.tg=G.nearest(this.x,this.z,seek)||null;const t=this.tg;let vx=0,vz=0;
  const far=t?dist(this,t)-t.r-this.r:dist(this,P)-(this.stay||2.2),to=t||P;if(far>(t?rng:.4)&&!(this.sw>0)){const a=angTo(this,to),v=spd*Math.min(1,far*.8+.3);vx=Math.sin(a)*v;vz=Math.cos(a)*v}for(const o of G.allies)if(o!==this&&o.alive){const d=dist(o,this);if(d<.9&&d>.01){vx+=(this.x-o.x)/d*2;vz+=(this.z-o.z)/d*2}}
  if(this.sw>0)this.sw-=dt;if(far>14&&!t){this.at(P.x+R(-1,1),P.z+R(-1,1))}
  if(t)this.face(angTo(this,t),dt,14);else if(vx||vz)this.face(Math.atan2(vx,vz),dt,12);
  if(t&&far<=rng+.25&&this.cd<=0){this.cd=every;this.sw=.3;this.ix=(this.ix||0)+1;this.A.shot(anims[this.ix%anims.length],{dur:.42,fade:.04,out:.12});const g=t;G.later(hitT,()=>{if(this.alive&&g.alive)swing(this,g)})}
  this.step(dt,vx,vz);this.loco(Math.hypot(vx,vz))}
}
/* damage of allies: scales with spell power and Ally damage */
export const allyHit=(a,t,h)=>hit(t,{...h,ally:1,src:a,kb:h.kb??1});
/* push foes off a point / out of a circle */
export const shove=(x,z,r,f)=>{for(const e of G.near(x,z,r))if(!e.boss)e.push(Math.atan2(e.x-x,e.z-z),f)};
/* move the player along a path without walking through walls */
export const glide=(P,x,z)=>{P.x=x;P.z=z;G.level.resolve(P,P.r);P.place()};
export const safeSpot=(x,z,P=G.P)=>{for(let k=1;k>=0;k-=.1){const px=P.x+(x-P.x)*k,pz=P.z+(z-P.z)*k;if(G.level.D(px,pz)>P.r+.05)return{x:px,z:pz}}return{x:P.x,z:P.z}};
/* an extra blast from a passive, a soul or an item: scales with the better of weapon and spell power, never triggers other effects */
export const blast=(x,z,r,m,el='phys',o={})=>{const P=G.P,s=P.s,w=s.weapon*(1+(s.attack||0)/100)>s.spellB*(1+(s.spell||0)/100);return area(P,{x,z,r:r*s.aoeM,m,el,base:w?s.weapon:s.spellB,tags:[w?'attack':'spell','area'],proc:1,kb:1.5,stag:2,...o})};
/* does this foe look away from the player? */
export const behind=t=>Math.abs(angDiff(t.ang,angTo(t,G.P)))>1.95;
