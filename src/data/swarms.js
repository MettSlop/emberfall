// Fodder: small creatures that come in crowds, fall to one good hit and give next to nothing. Which kind lives where: `swarm` of an area in regions.js.
// They have a small brain of their own (upd replaces Foe.update): a BAND thinks for the whole group (when the tide rolls, who dives next), a member only moves. Drawn by gfx/swarm.js.
//  tumblethorn  lines up and rolls over you as one tide      crow        circles, dives, steals gold and flasks off the ground: kill the thief to get them back
//  rimehopper   the whole flock hops on one beat             bonehand    creeps, leaps and holds on. A dodge throws them off
//  puffcap      a walking bomb: hit one among its friends    cairnling   left alone they climb onto each other and become a Stonekin
//  whelp        flies in a chain that closes a ring round you. Cut the chain
// Also here: who stands where in a pack (roles), the crowd around a fight (escort), bands on the roads (roam), and the Drover, a leader whose herd falls with him.
import {foe,FOE,FOEMOD} from './foes.js';
import {harm} from './foes2.js';
import {swarmActor} from '../gfx/swarm.js';
import {G,diff} from '../sim/game.js';
import {S} from '../core/state.js';
import {Foe} from '../sim/foe.js';
import {gainXp} from '../sim/player.js';
import {ONAREA,ONTICK} from '../sim/area.js';
import {tickStatus,has,foeHit,addStatus} from '../sim/combat.js';
import {drop} from '../sim/loot.js';
import * as fx from '../gfx/fx.js';
import {TEX} from '../gfx/fx.js';
import {emit,on,dist,angTo,turn,clamp,damp,chance,R,RI,TAU,pick,wpick,lerp,sat} from '../core/util.js';
import {sfx} from '../core/audio.js';
const sin=Math.sin,cos=Math.cos,hyp=Math.hypot,PI=Math.PI,ORG=0xff5a28,WORTH=.025;   // WORTH: Experience of one of them, next to an ordinary foe
const inside=(x,z,m=.5)=>G.level.D(x,z)>m;
/* ===================== the band ===================== */
class Band{constructor(id){Object.assign(this,{id,l:[],core:null,at:-1,cool:R(.5,1.2),t:0,tgt:null,tgT:0,off:R(0,TAU),spin:chance(.5)?1:-1,flee:0,x:0,z:0})}
 add(f){f.band=this;f.no=this.l.length;this.l.push(f);return f}
 free(k){return this.l.filter(f=>f.awake&&f.m===k&&!(f.stun>0)&&!f.held)}
 busy(k){let n=0;for(const f of this.l)if(f.m===k)n++;return n}}
const bandFor=f=>{for(const q of G.foes)if(q.band&&q.id===f.id&&q!==f&&q.band.l.length<14&&dist(q,f)<12)return q.band.add(f);return new Band(f.id).add(f)};
function tickBand(b,dt){b.t+=dt;b.l=b.l.filter(f=>f.alive);b.l.forEach((f,i)=>f.no=i);const P=G.P;let n=0,x=0,z=0;for(const f of b.l)if(f.awake){n++;x+=f.x;z+=f.z}b.n=n;
 if(!n){if(b.route)march(b,dt);return}b.x=x/n;b.z=z/n;b.route=null;
 if((b.tgT-=dt)<=0){b.tgT=.3;let t=P.alive&&!(P.unseen>G.time)?P:null,d=t?hyp(b.x-P.x,b.z-P.z)*.75:1e9;if(P.alive)for(const a of G.allies)if(a.alive&&!a.untgt){const q=hyp(b.x-a.x,b.z-a.z)*(a.lure?a.lure(b.l[0]):1);if(q<d){d=q;t=a}}b.tgt=t}
 // no one left to follow: they lose heart, and what does not come back for more is gone soon
 const left=b.core&&b.core.length&&b.core.some(f=>f.alive);if(left)b.lost=0;else if(b.core?.length&&!b.lost){b.lost=b.t;b.flee=1.3;for(const f of b.l)if(f.awake)reset(f)}
 if(b.flee>0)b.flee-=dt;else if(b.lost&&b.t-b.lost>9)for(const f of b.l)if(f.awake&&dist(f,P)>3.4&&!f.busy)G.later(R(0,1.5),()=>vanish(f));
 const k=FOE[b.id].band;if(k&&b.tgt&&!(b.flee>0))k(b,dt)}
const reset=f=>{f.m='free';f.busy=0;f.thru=0;f.hop=null;f.cd=R(.3,1.2);f.fly=f.d.fly||0};
/* leaves without a fight: nothing counts, nothing drops */
export function vanish(f){if(!f.alive)return;f.alive=false;f.hp=0;f.left=1;const i=G.foes.indexOf(f);if(i>=0)G.foes.splice(i,1);G.dead.push(f);f.deadT=.4;f.dk=0;f.da=0}
/* one bite a moment, however many mouths */
const bite=(f,p,k,o={})=>{if(p===G.P){if(G.time<(p.swT||0))return 0;p.swT=G.time+.2}return foeHit(f,{shape:'direct',ang:angTo(f,p),dmg:f.dmgB*k,el:f.d.el||'phys',kb:1,...o},[p])};
/* ===================== a member ===================== */
const sees=(f,T,dt)=>{if((f.seeT=(f.seeT||0)-dt)<=0){f.seeT=R(.25,.45);f.see=dist(f,T)<2.5||G.level.los(f.x,f.z,T.x,T.z,.25)}return f.see},fd={};
const way=(f,T,dt)=>sees(f,T,dt)?angTo(f,T):G.level.flowDir(f.x,f.z,fd)?Math.atan2(fd.x,fd.z):angTo(f,T);
/* move: heading a, speed v. Keeps apart from the others, and leans on the hero: a crowd shoves */
function go(f,dt,a,v,{face=a,gap=1.05,turn:tr=10}={}){v*=f.slowK*(G.mod?.foeSpd||1);let vx=sin(a)*v,vz=cos(a)*v;const P=G.P;
 for(const q of G.foes)if(q!==f){const dx=f.x-q.x;if(dx>1.6||dx<-1.6)continue;const dz=f.z-q.z,m=(f.r+q.r)*gap,k=dx*dx+dz*dz;if(k<m*m&&k>1e-5){const s=Math.sqrt(k),w=(m-s)/m*(q.band?6:9);vx+=dx/s*w;vz+=dz/s*w}}
 if(!f.thru&&P.alive){const dx=f.x-P.x,dz=f.z-P.z,s=hyp(dx,dz),m=f.r*.85+P.r;if(s<m&&s>.01&&!((f.fly||0)>1)){vx+=dx/s*5;vz+=dz/s*5;if(P.act?.k!=='dodge'){if(P.crT!==G.time){P.crT=G.time;P.crN=0}if(P.crN++<4)P.push(Math.atan2(-dx,-dz),11*dt)}}}
 f.face(face,dt,tr);f.step(dt,vx,vz);f.loco(hyp(vx,vz));f.anim(dt)}
/* jump to x,z in t seconds */
const leap=(f,x,z,t,h,land)=>{f.hop={x0:f.x,z0:f.z,x,z,t:0,T:t,h,land};f.busy=1;f.ang=Math.atan2(x-f.x,z-f.z)};
function hopping(f,dt){const h=f.hop;h.t+=dt;const k=Math.min(1,h.t/h.T);f.x=lerp(h.x0,h.x,k);f.z=lerp(h.z0,h.z,k);f.fly=(f.d.fly||0)+sin(k*PI)*h.h;G.level.resolve(f,f.r*.6);f.place();f.anim(dt);if(k>=1){f.hop=null;f.busy=0;f.fly=f.d.fly||0;f.sq=1;if(h.land)h.land()}}
function rest(f,dt){const P=G.P,b=f.band,d=hyp(f.x-P.x,f.z-P.z);if(d>26&&!b.route)return;
 if((f.look=(f.look||R(0,.3))-dt)<=0){f.look=.25;if(P.alive&&!(P.unseen>G.time)&&d<(b.route?9.5:f.d.sight)&&(d<4||G.level.los(f.x,f.z,P.x,P.z))){f.wake();return}}
 if(b.route){const q=b.route,o=f.home0||(f.home0={a:R(0,TAU),d:.5+.42*f.no}),chain=f.d.chain,p=chain?q.trail?.[Math.min((q.trail?.length||1)-1,Math.round(f.no*2.4))]:null,x=p?p.x:q.x+sin(o.a+b.t*.25)*Math.min(2.1,o.d),z=p?p.z:q.z+cos(o.a+b.t*.25)*Math.min(2.1,o.d),g=hyp(x-f.x,z-f.z);if(g>.35){go(f,dt,Math.atan2(x-f.x,z-f.z),Math.min(3.2,.5+g*1.6),{turn:6});return}}
 else if((f.idleT=(f.idleT||R(1,4))-dt)<0){f.idleT=R(1.5,5);f.wa=chance(.5)&&f.home?(dist(f,f.home)>2?angTo(f,f.home):R(0,TAU)):null;f.goT=R(.4,.9)}
 if(f.wa!=null&&(f.goT-=dt)>0){go(f,dt,f.wa,1.3,{turn:5});return}
 if(f.kx||f.kz)f.step(dt,0,0);f.loco(0);f.anim(dt)}
function upd(dt){const f=this,P=G.P,d=f.d;f.t+=dt;tickStatus(f,dt);if(!f.alive)return;const b=f.band||bandFor(f);if(b.at!==G.time){b.at=G.time;tickBand(b,dt);if(!f.alive)return}
 if(f.cd>0)f.cd-=dt;f.tum=Math.max(0,(f.tum||0)-dt);
 if(f.held){f.anim(dt);return}
 if(f.stun>0){f.stun-=dt;if(f.m!=='free')drop0(f);f.fly=damp(f.fly,.05,6,dt);if(f.kx||f.kz)f.step(dt,0,0);else f.place();if(has(f,'freeze'))f.flashT=Math.max(0,f.flashT-dt);else f.anim(dt);if(f.stun<=0)f.up=.4;return}
 if(f.up>0){f.up-=dt;f.fly=damp(f.fly,d.fly||0,8,dt)}
 if(f.lockT>0){f.lockT-=dt;f.step(dt,0,0);f.anim(dt);return}
 if(!f.awake){rest(f,dt);return}
 // a dodge goes through them like a ball through pins
 if(P.act?.k==='dodge'&&P.alive&&!f.busy&&hyp(f.x-P.x,f.z-P.z)<f.r+P.r+.5){bowl(f,angTo(P,f),6.5);return}
 if(f.hop){hopping(f,dt);return}
 const T=b.tgt;if(!T||has(f,'fear')||b.flee>0){const a=T?angTo(T,f)+sin(f.no*2.3+b.t*5)*.8:angTo(P,f);go(f,dt,a,f.spd*(T?1.15:.3));return}
 d.act(f,dt,T,dist(f,T)-T.r-f.r,b)}
const drop0=f=>{if(f.d.drop)f.d.drop(f);reset(f)};
export const bowl=(f,a,v,t=.55)=>{drop0(f);f.push(a+R(-.4,.4),v*f.mass);f.stun=t;f.tum=t;f.tv=[R(8,15),R(-9,9)]};
/* ---- how the body moves ---- */
function look(f,A,dt){const p=A.p;if(f.left){p.y-=dt*1.1;return}
 if(!f.alive){const t=f.fall||(f.fall={v:R(4,7.5),y:p.y+(f.fly||0),x:R(-15,15),z:R(-11,11)});t.v-=25*dt;t.y+=t.v*dt;const lo=-A.root.scale.y*.12;if(t.y<lo){t.y=lo;t.v=t.v<-4?-t.v*.38:0;t.x*=.35;t.z*=.35}f.fly=0;p.y=t.y/A.root.scale.y;p.rx+=t.x*dt;p.rz+=t.z*dt;p.sx=p.sy=p.sz=damp(p.sx,1,8,dt);A.rate*=.9;return}
 if(f.tum>0){p.rx+=f.tv[0]*dt;p.rz+=f.tv[1]*dt;p.y=sin(Math.min(1,f.tum/.55)*PI)*.5;return}
 f.sq=damp(f.sq||0,0,7,dt);const j=A.jolt>0?sin(A.jolt*60)*A.jolt:0;p.y=damp(p.y,0,14,dt);p.rx=damp(((p.rx+PI)%TAU+TAU)%TAU-PI,0,12,dt);p.rz=damp(((p.rz+PI)%TAU+TAU)%TAU-PI,j*2,12,dt);p.ry=damp(p.ry,0,12,dt);const s=f.sq*.4;p.sx=p.sz=1+s*.6;p.sy=1-s;if(f.d.look)f.d.look(f,A,dt,p)}
const own={
 wake(){if(this.awake||!this.alive)return;this.awake=true;this.m='free';this.cd=R(.4,1.4);const b=this.band||bandFor(this);if(!b.up){b.up=1;fx.num(this.x,this.height+.5,this.z,'!',{c:0xffb040,size:24,t:.6});sfx(this.d.cry,this,.8)}
  for(const q of G.foes)if(!q.awake&&(q.band===b||this.grp!==undefined&&q.grp===this.grp||dist(q,this)<4))G.later(R(.03,.35),()=>q.wake())},
 react(h){this.flinch=.15;this.A.jolt=.2},
 updateDead(dt){this.deadT+=dt*(this.left?1.4:1);return Foe.prototype.updateDead.call(this,dt)},update:upd};
/* worth next to nothing, but not nothing */
const pay=f=>{if(f.noLoot)return;f.noLoot=1;const lv=f.lv;gainXp((8+lv*2.3)*Math.pow(1.035,lv)*diff().xp*WORTH*clamp(1+(lv-S.lv)*.13,.25,2.4));const at={x:f.x,z:f.z};if(chance(.05))drop({...at,gold:Math.max(1,Math.round((3+lv)*R(.5,1)*(G.mod.loot||1)*diff().loot))});if(chance(.04))drop({...at,mote:1})};
const swarm=(id,o)=>foe({[id]:{h:.95,r:.42,hp:.1,dmg:.3,spd:4.6,mass:.36,noFalter:1,swarm:1,sight:10.5,xp:0,pack:'fo_swarm',cry:'alert',dieS:'die_foe',atk:[{a:'none',max:-99,cd:9e9}],...o,model:{make:swarmActor,rig:'swarm',scale:1,...o.model},
 init(f){f.bar=1;f.m='free';f.cd=R(.5,1.5);f.slowK=1;Object.assign(f,own);f.A.look=(A,dt)=>look(f,A,dt);if(o.init)o.init(f)},die(f){if(o.drop)o.drop(f);pay(f);f.hop=null;if(o.die)o.die(f)}}});
/* a ring of places round the target, so that a crowd really surrounds */
const place=(f,b,T,r)=>{const n=Math.max(1,b.n||1),a=b.off+f.no/n*TAU;return{x:T.x+sin(a)*r,z:T.z+cos(a)*r}};
const toward=(f,dt,T,p,v,o)=>{const g=hyp(p.x-f.x,p.z-f.z);if(!sees(f,T,dt)||dist(f,T)>7){go(f,dt,way(f,T,dt)+sin(f.no*1.7+f.t*2)*.3,v*1.12,o);return g}go(f,dt,g>.3?Math.atan2(p.x-f.x,p.z-f.z):f.ang,g>.3?Math.min(v,1+g*3):0,{face:angTo(f,T),...o});return g};
/* ===================== Tumblethorn: the tide ===================== */
swarm('tumblethorn',{n:'Tumblethorn',h:.95,r:.44,spd:4.4,dmg:.32,cry:'wood',dieS:'crack',model:{mesh:'sw_thorn',scale:1.06},res:{fire:-.4},
 band(b,dt){const T=b.tgt,q=b.tide;if(!q){if((b.cool-=dt)>0)return;const l=b.free('free').filter(f=>f.see&&dist(f,T)<10.5);if(!l.length){b.cool=.3;return}
   const f0=pick(l),row=l.sort((a,c)=>dist(a,f0)-dist(c,f0)).slice(0,5);let x=0,z=0;for(const f of row){x+=f.x;z+=f.z}x/=row.length;z/=row.length;const a=Math.atan2(T.x-x,T.z-z),d=clamp(hyp(T.x-x,T.z-z),4.6,6.6),c={x:T.x-sin(a)*d,z:T.z-cos(a)*d};if(!inside(c.x,c.z,.7)||!G.level.los(c.x,c.z,T.x,T.z,.3)){b.cool=.35;b.off+=1;return}
   b.tide={l:row,a,...c,t:0,st:0};row.forEach((f,i)=>{f.m='set';f.busy=1;f.k=i-(row.length-1)/2});return}
  q.t+=dt;q.l=q.l.filter(f=>f.alive&&f.m!=='free');if(!q.l.length){if(q.h)q.h.end();b.tide=null;b.cool=R(.7,1.3);return}
  if(q.st===0){if(q.t>1.1||q.t>.35&&q.l.every(f=>f.there)){q.st=1;q.t=0;const n=q.l.length;q.a=Math.atan2(T.x-q.x,T.z-q.z);q.l.forEach((f,i)=>f.k=i-(n-1)/2);q.h=fx.tele({shape:'line',x:q.x,z:q.z,ang:q.a,len:10.5,w:n*1.02+.3,t:.8,c:ORG});sfx('windup',q,.7)}}
  else if(q.st===1&&q.t>.8){q.st=2;q.h=null;for(const f of q.l){f.m='roll';f.ra=q.a;f.rt=R(.78,.92);f.thru=1;f.bit=0}sfx('charge',q,.9);b.tide=null;b.cool=b.n>5?R(.5,.9):R(1.2,1.9)}},
 act(f,dt,T,gap,b){const q=b.tide;
  if(f.m==='set'&&q){const x=q.x+cos(q.a)*f.k*1.02-sin(q.a)*(q.st?.55*sat(q.t/.5):0),z=q.z-sin(q.a)*f.k*1.02-cos(q.a)*(q.st?.55*sat(q.t/.5):0),g=hyp(x-f.x,z-f.z);f.there=g<.45;if(q.st===0&&G.time-f.stuck>.8)reset(f);go(f,dt,g>.15?Math.atan2(x-f.x,z-f.z):q.a,g>.15?Math.min(7.5,1.5+g*5):0,{face:q.a,gap:.9});return}
  if(f.m==='roll'){f.rt-=dt;const ox=f.x,oz=f.z;f.ang=f.ra;f.step(dt,sin(f.ra)*12.6*f.slowK,cos(f.ra)*12.6*f.slowK);if(chance(dt*9))fx.burst({x:f.x,y:.15,z:f.z,n:1,tex:TEX.smoke,c:[0x9a8a80,0x302828],s:[.5,1.1],life:[.3,.5],spd:[.2,.8],up:[.2,.7],add:0,a:.35});
   for(const p of[G.P,...G.allies])if(!f.bit&&p.alive&&dist(f,p)<f.r+p.r+.12){f.bit=1;bite(f,p,2.4,{ang:f.ra,kb:2.4})}
   if(f.rt<=0)reset(f);else if(f.rt<.7&&hyp(f.x-ox,f.z-oz)<12.6*f.slowK*dt*.35){sfx('wood',f,.5);bowl(f,f.ra+PI,3,.7)}f.anim(dt);return}
  if(f.m!=='free'){reset(f)}const a=angTo(T,f),r=5.4+f.no%3*.7,w=a+b.spin*.5,p={x:T.x+sin(w)*r,z:T.z+cos(w)*r};toward(f,dt,T,gap<2.2?{x:f.x+sin(a)*2,z:f.z+cos(a)*2}:p,f.spd,{face:Math.atan2(p.x-f.x,p.z-f.z)})},
 look(f,A,dt,p){if(f.m==='set'&&f.band.tide?.st){p.rx=sin(f.t*47+f.no)*.16;p.rz=cos(f.t*41+f.no*2)*.12;p.y=Math.abs(sin(f.t*23+f.no))*.06;return}const v=hyp(f.vx,f.vz);if(v>.8){f.rl=(f.rl||0)+v/.42*dt;p.rx=f.rl%TAU;p.y=Math.abs(sin(f.rl))*.05}else if(f.rl){f.rl=0;p.rx=0}},
 die(f){fx.burst({x:f.x,y:.5,z:f.z,n:6,tex:[TEX.dirt,TEX.leaf],c:[0x9a6a50,0x2a1c18],s:[.45,.15],life:[.4,.8],spd:[2,6],up:[2,5],grav:13,add:0,spin:9})}});
/* ===================== Crow: thieves ===================== */
const shiny=b=>G.drops.find(d=>(d.gold||d.pot||d.mote)&&!d.crow&&d.t>1.1&&d.y<.1&&dist(d,b)<11&&dist(d,G.P)>1.6);
swarm('crow',{n:'Crow',h:.8,r:.42,spd:6,dmg:.38,fly:0,cry:'crow',dieS:'die_imp',model:{mesh:'sw_crow',scale:1},
 drop(f){if(f.tl){f.tl.end();f.tl=null}if(f.got){const g=f.got;f.got=null;drop({x:f.x,z:f.z,gold:g.gold,pot:g.pot,mote:g.mote});if(g.gold&&!f.alive)drop({x:f.x,z:f.z,gold:Math.max(1,Math.ceil(g.gold*.5))})}},
 band(b,dt){b.cool-=dt;if(b.cool<=0&&b.busy('dive')<(b.n>5?2:1)){const f=pick(b.free('free').filter(f=>f.see&&f.fly>1.2&&f.cd<=0&&dist(f,b.tgt)<8));b.cool=f?R(.55,1):.2;if(f){f.m='dive';f.busy=1;f.w=.52;f.bit=0;f.da0=angTo(f,b.tgt);f.tl=fx.tele({shape:'line',x:f.x,z:f.z,ang:f.da0,len:6.6,w:.95,t:.52,c:ORG});if(chance(.5))sfx('crow',f,.7)}}
  if((b.eye=(b.eye||1.5)-dt)<=0){b.eye=.5;if(b.busy('grab')+b.busy('gone')<2){const d=shiny(b),f=d&&b.free('free').sort((x,y)=>dist(x,d)-dist(y,d))[0];if(f){d.crow=1;f.aim=d;f.m='grab';b.eye=2}}}},
 act(f,dt,T,gap,b){f.see=sees(f,T,dt);
  if(f.m==='dive'){if(f.w>0){f.w-=dt;f.fly=damp(f.fly,2.2,5,dt);f.ang=turn(f.ang,f.da0,dt*14);f.step(dt,-sin(f.da0)*.9,-cos(f.da0)*.9);if(f.w<=0){f.rt=.5;f.thru=1;f.tl=null;sfx('dive',f,.5)}}
   else{f.rt-=dt;f.fly=lerp(1.9,.55,sin(sat(f.rt/.5)*PI));f.step(dt,sin(f.da0)*14*f.slowK,cos(f.da0)*14*f.slowK);for(const p of[G.P,...G.allies])if(!f.bit&&p.alive&&dist(f,p)<f.r+p.r+.1){f.bit=1;bite(f,p,1,{ang:f.da0,kb:.8})}if(f.rt<=0){reset(f);f.fly=1.9;f.cd=R(1.2,2.6)}}
   f.anim(dt);return}
  if(f.m==='grab'){const d=f.aim;if(!G.drops.includes(d)){reset(f);f.fly=1.5;return}const g=dist(f,d);f.fly=damp(f.fly,g<2?.25:1.6,5,dt);go(f,dt,angTo(f,d),7.5);if(g<.5){const i=G.drops.indexOf(d);G.drops.splice(i,1);d.m&&d.m.removeFromParent();f.got={gold:d.gold,pot:d.pot,mote:d.mote};f.m='gone';f.rt=6.5;f.busy=1;sfx('coin',f,.6);fx.num(f.x,f.height+1.6,f.z,'Thief',{c:0xffd890,size:17})}return}
  if(f.m==='gone'){f.rt-=dt;f.fly=damp(f.fly,1.7,4,dt);const P=G.P;let a=angTo(P,f)+sin(f.t*1.7)*.6;if(!inside(f.x+sin(a)*1.5,f.z+cos(a)*1.5,.4))a+=b.spin*1.4;go(f,dt,a,5.3,{turn:7});fx.im(f.x,f.y+f.fly+.1,f.z,1.5,TEX.glow,f.got?.pot?0x60ff80:f.got?.mote?0x4aa8ff:0xffc24a,.8);if(chance(dt*7))fx.burst({x:f.x,y:f.fly,z:f.z,n:1,tex:TEX.star,c:[0xfff0b0,0xffb030],s:[.3,.05],life:[.4,.7],spd:[.1,.4],up:[-.6,0]});
   if(f.rt<=0&&dist(f,P)>5){f.got=null;f.up2=1;vanish(f)}return}
  if(b.n<3&&f.cd<=0&&f.m==='free')b.cool=Math.min(b.cool,.3);
  // the flock turns round you, all one way
  f.fly=damp(f.fly,1.75+.3*sin(f.t*2.1+f.no*2),3,dt);const r=3.9+f.no%3*.55,a=b.off+b.spin*b.t*1.25+f.no/Math.max(3,b.n)*TAU,p={x:T.x+sin(a)*r,z:T.z+cos(a)*r};
  if(!f.see||dist(f,T)>8)go(f,dt,way(f,T,dt),f.spd);else{const g=hyp(p.x-f.x,p.z-f.z);go(f,dt,Math.atan2(p.x-f.x,p.z-f.z),Math.min(8,g*3.2),{turn:7})}},
 look(f,A,dt,p){if(f.left)return;const air=f.fly>.25,flat=f.m==='dive'&&f.w<=0;A.rate=flat?.5:air?3.4:.3;A.ampT=flat?.12:air?1:.03;p.sx=damp(p.sx,air?1:.42,9,dt);p.rx=damp(p.rx,flat?.5*cos(sat(f.rt/.5)*PI):!air?.35+.5*Math.max(0,sin(f.t*3+f.no*2)):0,9,dt);p.rz=damp(p.rz,air&&f.m==='free'?-f.band.spin*.4:0,5,dt)},
 die(f){fx.burst({x:f.x,y:.9+(f.fly||0)*.6,z:f.z,n:8,tex:TEX.leaf,c:[0x5a5070,0x14101c],s:[.4,.2],life:[.7,1.4],spd:[1,3.5],up:[.5,2.5],grav:2.6,drag:2,add:0,spin:5})}});
/* ===================== Rimehopper: the beat ===================== */
const BEAT=1.12;
swarm('rimehopper',{n:'Rimehopper',h:.95,r:.42,spd:4,dmg:.55,el:'frost',cry:'ice',dieS:'ice',res:{frost:.5,fire:-.4},model:{mesh:'sw_rime',scale:.86},
 band(b,dt){b.bt=(b.bt??BEAT)-dt;b.hopNow=0;if(b.bt<=0){b.bt+=BEAT;b.hopNow=1;b.at0=G.time;b.can=b.lost?9:2+(b.n>5?1:0)+(G.area.lv>18?1:0);sfx('step_snow',b.tgt&&dist(b,b.tgt)<16?b:null,1.2)}},
 act(f,dt,T,gap,b){sees(f,T,dt);
  if(b.at0===G.time&&f.bh!==b.at0){f.bh=b.at0;const d=dist(f,T);
   if(d<4.4&&f.see&&b.can>0&&f.cd<=0){b.can--;f.cd=R(1,2.4);const k=d>.1?clamp(d-.1,0,4.2):0,x=T.x+(T.vx||0)*.18+R(-.35,.35),z=T.z+(T.vz||0)*.18+R(-.35,.35);fx.tele({x,z,r:1.1,t:.58,c:0x58c4ff});leap(f,x,z,.58,1.7,()=>{for(const p of[G.P,...G.allies])if(p.alive&&dist(f,p)<1.1+p.r*.6)bite(f,p,1,{st:{chill:1},kb:1.2});fx.ring({x:f.x,z:f.z,r:1.3,c:0x9fdcff,t:.25});cold(f,5);sfx('ice',f,.5)})}
   else{const p=place(f,b,T,2.9),a=d>6||!f.see?way(f,T,0):Math.atan2(p.x-f.x,p.z-f.z),s=Math.min(d>6?2.9:Math.max(.5,hyp(p.x-f.x,p.z-f.z)),2.6)*f.slowK,j=a+R(-.25,.25);let x=f.x+sin(j)*s,z=f.z+cos(j)*s;if(!inside(x,z,.35)){x=f.x;z=f.z}leap(f,x,z,.42,.75)}return}
  go(f,dt,f.ang,0,{face:angTo(f,T)})},
 look(f,A,dt,p){const b=f.band;A.amp=f.hop?1.4:.1;if(f.hop){A.ph=.2;p.sy=1.12;p.sx=p.sz=.94;p.rx=-.25+.5*f.hop.t/f.hop.T}else if(f.awake&&b.bt<.26){const k=1-b.bt/.26;p.sy=1-.3*k;p.sx=p.sz=1+.16*k}},
 die(f){cold(f,11);f.deadT=.9;for(const q of G.foes)if(q.alive&&!q.band&&dist(q,f)<2.1)addStatus(q,'chill',2,0,null)}});
const cold=(f,n)=>fx.burst({x:f.x,y:.5+(f.fly||0),z:f.z,n,tex:TEX.shard,c:[0xffffff,0x58c4ff],s:[.42,.1],life:[.3,.7],spd:[2,6],up:[1.5,4.5],grav:13,spin:8});
/* ===================== Bonehand: it holds on ===================== */
const GRIP=5,held=()=>G.foes.filter(f=>f.m==='cling');
swarm('bonehand',{n:'Creeping Hand',h:.6,r:.36,spd:6.2,dmg:.3,mass:.3,cry:'die_bone',dieS:'boneDown',model:{mesh:'sw_hand',scale:1.06},res:{poison:.6,holy:-.4},
 drop(f){f.on=null;if(f.tl){f.tl.end();f.tl=null}},
 act(f,dt,T,gap,b){
  if(f.m==='cling'){const p=f.on;if(!p?.alive||G.P.act?.k==='dodge'&&p===G.P){bowl(f,f.off+(p?.ang||0),11,.95);if(!(G.time-(b.thr||0)<.3)){b.thr=G.time;sfx('boneDown',f,.8)}return}
   f.gT-=dt;f.rt-=dt;const a=p.ang+f.off;f.x=p.x+sin(a)*.42;f.z=p.z+cos(a)*.42;f.ang=a+PI;f.fly=f.hy+Math.sin(f.t*9)*.03;f.place();f.anim(dt);
   if(p===G.P){const n=held().length;addStatus(p,'slow',.2,8+n*8)}if(f.gT<=0){f.gT=1.15;f.sq=.7;foeHit(f,{shape:'direct',ang:a+PI,dmg:f.dmgB*.45,el:'phys',kb:0},[p])}if(f.rt<=0)bowl(f,a,7,.6);return}
  if(f.m==='wind'){f.w-=dt;f.ang=turn(f.ang,angTo(f,T),dt*10);go(f,dt,f.ang,0,{face:f.ang});if(f.w<=0){f.tl=null;f.m='jump';const x=f.jx,z=f.jz;leap(f,x,z,.26,.8,()=>{const p=[G.P,...G.allies].find(p=>p.alive&&hyp(p.x-f.x,p.z-f.z)<p.r+.55);if(p&&!(p.iframe>0)&&held().length<GRIP&&f.alive){f.m='cling';f.busy=1;f.thru=1;f.on=p;f.off=R(0,TAU);f.hy=R(.25,1.1);f.gT=.5;f.rt=6;f.cd=1;sfx('bite',f,.6)}else{reset(f);f.stun=.35;f.cd=R(1,2)}})}return}
  if(gap<2.5&&sees(f,T,dt)&&f.cd<=0&&b.busy('wind')<3&&held().length<GRIP){f.m='wind';f.busy=1;f.w=.42;f.jx=T.x+(T.vx||0)*.12;f.jz=T.z+(T.vz||0)*.12;f.tl=fx.tele({x:f.jx,z:f.jz,r:.72,t:.66,c:ORG});return}
  // they run, freeze, run: never quite where you look
  if((f.goT=(f.goT??R(0,.5))-dt)<=0){f.run=!f.run;f.goT=f.run?R(.35,.7):R(.12,.45);f.jit=R(-.6,.6)}const p=place(f,b,T,2.1);if(f.run)toward(f,dt,T,p,f.spd+(gap>5?1:0),{face:angTo(f,T)+f.jit*.5});else go(f,dt,f.ang,0)},
 look(f,A,dt,p){if(f.m==='cling'){A.ampT=.5;A.rate=2.6;p.rx=-1.25}else if(f.m==='wind'){p.rx=-.45;p.sy=.8}else if(f.hop){p.rx=-1;A.ampT=1.4}else{A.rate=hyp(f.vx,f.vz)*.62;A.ampT=hyp(f.vx,f.vz)>.5?1.15:.12}},
 die(f){fx.burst({x:f.x,y:.4+(f.fly||0),z:f.z,n:5,tex:[TEX.shard,TEX.dirt],c:[0xe8dcc0,0x6a5a48],s:[.35,.12],life:[.4,.8],spd:[2,5],up:[2,5],grav:14,add:0,spin:9})}});
/* ===================== Puffcap: a chain of bombs ===================== */
const BR=2.1;
const pop=(f,foul)=>{const x=f.x,z=f.z;fx.boom(x,z,BR*.9,'poison',{sh:.12,sc:0});sfx('poisonPop',{x,z},.8);fx.burst({x,y:.8,z,n:9,tex:TEX.circle,c:[0xd0ff70,0x4a7a20],s:[.4,.08],life:[.4,.9],spd:[2,6],up:[1,5],grav:9,add:0});harm(x,z,BR,foul?.12:.2,'poison',f);if(foul)foeHit(f,{x,z,r:BR,dmg:f.dmgB,el:'poison',st:{poison:1},kb:1.4})};
swarm('puffcap',{n:'Puffcap',h:1.1,r:.46,spd:2.5,dmg:.5,mass:.3,el:'poison',cry:'slime',dieS:'poisonPop',res:{poison:.9,fire:-.5},fly:.35,model:{mesh:'sw_puff',scale:.95},
 drop(f){if(f.tl){f.tl.end();f.tl=null}},
 act(f,dt,T,gap,b){if(f.m==='fuse'){f.w-=dt;if(f.tl)f.tl.set(f.x,f.z,0);go(f,dt,angTo(f,T),.5);const k=1-f.w/.85;f.A.mat.u.uGlow.value.setRGB(.25*k,.5*k*(.6+.4*sin(f.t*(18+k*30))),.02);if(f.w<=0){f.tl=null;f.boomed=1;pop(f,1);f.noLoot=1;f.alive=true;vanish(f);f.deadT=9}return}
  if(gap<.95&&b.busy('fuse')<4){f.m='fuse';f.busy=1;f.w=.85;f.tl=fx.tele({x:f.x,z:f.z,r:BR,t:.85,c:ORG});sfx('fuse',f,.6);return}
  const sw=sin(f.t*1.3+f.no*1.9)*.7;go(f,dt,way(f,T,dt)+sw,f.spd*(gap>7?1.5:1),{face:angTo(f,T),gap:1.25,turn:4})},
 look(f,A,dt,p){const k=f.m==='fuse'?1-f.w/.85:0;p.y=sin(f.t*2+f.no)*.12;p.sx=p.sz=1+k*.42+sin(f.t*2.6+f.no)*.04;p.sy=1+k*.25-sin(f.t*2.6+f.no)*.05;p.rz=sin(f.t*1.4+f.no)*.1},
 die(f){f.deadT=9;G.later(.09,()=>pop(f,0))}});
/* ===================== Cairnling: they build ===================== */
const TOWER=[[-.4,-.15,0],[.4,-.15,0],[0,.4,0],[0,0,.62],[0,.05,1.2]];
swarm('cairnling',{n:'Cairnling',h:.85,r:.42,spd:4.3,dmg:.32,mass:.55,hp:.13,cry:'crumble',dieS:'crumble',model:{mesh:'sw_cairn',scale:.98},res:{phys:.15,poison:.7,frost:-.3},
 band(b,dt){const T=b.tgt,q=b.pile;if(q){q.t+=dt;q.l=q.l.filter(f=>f.alive&&f.m==='pile');if(q.l.length<q.n){for(const f of q.l)bowl(f,R(0,TAU),6,1.1);b.pile=null;b.cool=R(6,9);fx.num(q.x,2.2,q.z,'Toppled',{c:0xffe08a,size:19});sfx('crumble',q);return}
   if(q.t>.9&&q.l.every(f=>f.there)||q.go){if(!q.go){q.go=1;q.t=0}const k=q.t/2.4;fx.bar(q.x,G.level.height(q.x,q.z)+2.7,q.z,58,6,k,0xffc860);fx.im(q.x,G.level.height(q.x,q.z)+.1,q.z,4.4,TEX.magic,0xffc860,.35+.4*k,1.2,G.time,1);if(chance(dt*14))fx.burst({x:q.x+R(-.8,.8),y:.2,z:q.z+R(-.8,.8),n:1,tex:TEX.dirt,c:[0xb09a88,0x3a302c],s:[.4,.8],life:[.4,.7],spd:[.3,1],up:[1,2.6],grav:6,add:0});
    if(k>=1){b.pile=null;b.cool=12;b.made=(b.made||0)+1;for(const f of q.l){f.noLoot=1;vanish(f);f.deadT=.9}const s=G.spawn('stonekin',q.x,q.z,{lv:G.area.lv,awake:1,rise:1,noLoot:1,grp:q.l[0]?.grp});s.hp=s.maxHp*=.7;if(b.core)b.core.push(s);fx.boom(q.x,q.z,2.6,'ember',{sh:.4});sfx('titan',q)}}
   else if(q.t>4){for(const f of q.l)reset(f);b.pile=null;b.cool=3}return}
  if((b.cool-=dt)>0||(b.made||0)>1||b.lost)return;b.cool=1.5;const l=b.free('free').filter(f=>dist(f,T)>2.6&&dist(f,T)<13);if(l.length<4)return;const a=angTo(T,b),p={x:T.x+sin(a)*5.4,z:T.z+cos(a)*5.4};if(!inside(p.x,p.z,1.2))return;const u=l.sort((x,y)=>dist(x,p)-dist(y,p)).slice(0,Math.min(5,l.length));b.pile={l:u,n:u.length,...p,t:0};u.forEach((f,i)=>{f.m='pile';f.k=i;f.there=0});if(!S.flags.cairn){S.flags.cairn=1;emit('toast','They are climbing onto each other. Knock them over','#ffd890')}},
 act(f,dt,T,gap,b){if(f.m==='pile'){const q=b.pile;if(!q){reset(f);return}const o=TOWER[f.k],x=q.x+o[0],z=q.z+o[1],g=hyp(x-f.x,z-f.z);f.thru=1;if(g>1){f.there=0;go(f,dt,Math.atan2(x-f.x,z-f.z),Math.min(5.5,.6+g*4),{gap:.55})}else{f.there=g<.2?1:0;f.x=damp(f.x,x,7,dt);f.z=damp(f.z,z,7,dt);f.fly=damp(f.fly,o[2],5,dt);f.face(angTo(f,T),dt,5);f.place();f.loco(0);f.anim(dt)}return}
  if(f.m==='butt'){if(f.w>0){f.w-=dt;f.ang=turn(f.ang,f.ra,dt*12);go(f,dt,f.ra+PI,.7,{face:f.ra});if(f.w<=0){f.tl=null;f.rt=.34;f.thru=1;f.bit=0}}else{f.rt-=dt;f.step(dt,sin(f.ra)*10*f.slowK,cos(f.ra)*10*f.slowK);f.anim(dt);for(const p of[G.P,...G.allies])if(!f.bit&&p.alive&&dist(f,p)<f.r+p.r+.14){f.bit=1;bite(f,p,1,{ang:f.ra,kb:2});sfx('thud',f,.6)}if(f.rt<=0){reset(f);f.cd=R(1.6,3)}}return}
  if(gap<2.4&&f.cd<=0&&b.busy('butt')<2+(b.lost?3:0)&&sees(f,T,dt)){f.m='butt';f.busy=1;f.w=.55;f.ra=angTo(f,T);f.tl=fx.tele({shape:'line',x:f.x,z:f.z,ang:f.ra,len:3.5,w:.95,t:.55,c:ORG});return}
  toward(f,dt,T,place(f,b,T,2.5),f.spd)},
 drop(f){if(f.tl){f.tl.end();f.tl=null}},
 look(f,A,dt,p){if(f.m==='butt'&&f.w>0){p.rx=-.35;p.y=Math.abs(sin(f.t*26))*.07}else if(f.m==='butt')p.rx=.7;else{const v=hyp(f.vx,f.vz);A.rate=v*.55;A.ampT=v>.4?1:.1;p.rz+=sin(A.ph*TAU)*.13*Math.min(1,v)}},
 die(f){fx.burst({x:f.x,y:.4+(f.fly||0),z:f.z,n:7,tex:[TEX.dirt,TEX.square],c:[0xb0a090,0x3a302c],s:[.5,.2],life:[.4,.8],spd:[2,6],up:[2,5],grav:15,add:0,spin:8})}});
/* ===================== Whelp: the ring ===================== */
swarm('whelp',{n:'Cinder Whelp',h:.8,r:.42,spd:6,dmg:.32,mass:.3,el:'fire',chain:1,fly:1,cry:'chirp',dieS:'die_imp',res:{fire:.7,frost:-.4},model:{mesh:'sw_whelp',scale:1},
 drop(f){if(f.tl){f.tl.end();f.tl=null}},
 band(b,dt){const T=b.tgt,l=b.l.filter(f=>f.awake&&f.m==='free'&&!(f.stun>0)&&!f.held);b.ch=l;const n=l.length;l.forEach((f,i)=>f.ci=i);
  if(b.br){const q=b.br;q.t-=dt;if(n<q.n){q.h.end();b.br=null;b.cool=2.6;b.out=1.6;fx.num(b.cx,2.6,b.cz,'Broken',{c:0xffe08a,size:19});sfx('fizzle',{x:b.cx,z:b.cz});for(const f of l)if(chance(.5))wild(f)}
   else if(q.t<=0){b.br=null;b.cool=R(3.4,4.6);b.out=1.4;const c={x:b.cx,z:b.cz};for(const f of l)for(let i=0;i<3;i++)fx.burst({x:f.x,y:.9,z:f.z,n:2,tex:[TEX.flame,TEX.fire],c:[0xffc040,0xff2a00],s:[.8,.2],life:[.25,.45],spd:[6,9],up:[-.4,.6],dir:angTo(f,c),arc:.5,drag:1});fx.boom(c.x,c.z,q.r,'fire',{sh:.35});sfx('dragonFire',c,.7);foeHit(l[0],{...c,r:q.r,dmg:l[0].dmgB*2,el:'fire',st:{burn:1},kb:.6})}return}
  if(!n)return;b.out=Math.max(0,(b.out||0)-dt);b.cool-=dt;b.rad=damp(b.rad??7.5,b.out>0||n<4?5.6:3.3,b.out>0?3:.75,dt);b.cx=damp(b.cx??T.x,T.x,4,dt);b.cz=damp(b.cz??T.z,T.z,4,dt);b.ha=(b.ha??angTo(T,l[0]))+b.spin*dt*5.4/Math.max(3,b.rad);
  if(n>=4&&b.cool<=0&&b.rad<3.6&&dist(T,{x:b.cx,z:b.cz})<1.6){const r=b.rad-.25;b.br={t:1.05,n,r,h:fx.tele({x:b.cx,z:b.cz,r,t:1.05,c:ORG})};sfx('inhale',{x:b.cx,z:b.cz},.7);if(!S.flags.whelp){S.flags.whelp=1;emit('toast','Break the ring: one dead whelp stops the fire','#ffb27a')}}},
 act(f,dt,T,gap,b){f.fly=damp(f.fly,.95+.18*sin(f.t*2.4+f.no),4,dt);
  if(f.m==='wild'){f.rt-=dt;f.ghost=0;f.wa+=R(-9,9)*dt;if(!inside(f.x+sin(f.wa)*1.2,f.z+cos(f.wa)*1.2,.4))f.wa+=2.4;go(f,dt,f.wa,6.4,{turn:12});if(f.rt<=0)reset(f);return}
  if(f.m==='dive'){if(f.w>0){f.w-=dt;f.ang=turn(f.ang,f.ra,dt*14);f.step(dt,-sin(f.ra),-cos(f.ra));if(f.w<=0){f.tl=null;f.rt=.42;f.thru=1;f.bit=0}}else{f.rt-=dt;f.step(dt,sin(f.ra)*12.5*f.slowK,cos(f.ra)*12.5*f.slowK);for(const p of[G.P,...G.allies])if(!f.bit&&p.alive&&dist(f,p)<f.r+p.r+.12){f.bit=1;bite(f,p,1,{ang:f.ra,kb:1})}if(f.rt<=0){reset(f);f.cd=R(1,2.2)}}f.anim(dt);return}
  const n=b.ch?.length||1;if(!sees(f,T,dt)&&dist(f,T)>7){go(f,dt,way(f,T,dt),f.spd);return}
  if(n<4&&f.cd<=0&&dist(f,T)<7&&b.busy('dive')<2&&f.see){f.m='dive';f.busy=1;f.w=.5;f.ra=angTo(f,T);f.tl=fx.tele({shape:'line',x:f.x,z:f.z,ang:f.ra,len:6,w:.95,t:.5,c:ORG});return}
  if(b.br){f.thru=1;f.kx*=.5;f.kz*=.5;f.face(angTo(f,{x:b.cx,z:b.cz}),dt,12);f.step(dt,0,0);f.anim(dt);if(chance(dt*10))fx.burst({x:f.x+sin(f.ang)*.5,y:f.fly+.4,z:f.z+cos(f.ang)*.5,n:1,tex:TEX.flame,c:[0xffd070,0xff4a10],s:[.45,.1],life:[.2,.35],spd:[.2,.6],up:[.2,.8]});return}
  const a=(b.ha||0)-b.spin*(f.ci||0)*Math.min(1.35/Math.max(2,b.rad||6),TAU/n)*(b.rad<4.4?lerp(1,Math.max(1,TAU/n/(1.35/b.rad)),sat((4.4-b.rad)/.9)):1),x=(b.cx||T.x)+sin(a)*b.rad,z=(b.cz||T.z)+cos(a)*b.rad,g=hyp(x-f.x,z-f.z);go(f,dt,Math.atan2(x-f.x,z-f.z),Math.min(9.5,g*4),{turn:12,face:g>.5?Math.atan2(x-f.x,z-f.z):a+b.spin*PI/2})},
 look(f,A,dt,p){A.rate=f.m==='dive'&&f.w<=0?.6:2.7;A.ampT=1;p.rz=damp(p.rz,f.m==='wild'?sin(f.t*9)*.7:-f.band.spin*.22,6,dt);if(f.band.br)p.rx=damp(p.rx,-.25,8,dt)},
 die(f){fx.burst({x:f.x,y:.9,z:f.z,n:7,tex:[TEX.flame,TEX.glow],c:[0xffd070,0xff3a10],s:[.5,.05],life:[.3,.7],spd:[2,5],up:[1,4],grav:4});for(const q of f.band.ch||[])if(q.alive&&q.ci>f.ci&&q.ci<f.ci+4&&q.m==='free')wild(q)}});
const wild=f=>{f.m='wild';f.rt=R(1.2,2);f.wa=angTo(G.P,f)+R(-1,1)};
/* ===================== roles, escorts, bands on the road ===================== */
const kinds=()=>G.area?.A?.swarm,isReal=f=>f.alive&&!f.band&&!f.boss&&!f.d.still;
/* the first area teaches: few at the gate, a real crowd at the end */
const grow=z=>{const A=G.area;if(A.r||A.a||A.lvAdd)return A.r===0&&A.a===1?.85:1;const L=G.level,a=L.start.z,b=L.exit.z;return .3+.55*sat((z-a)/(b-a||1))};
/* n of them round x,z, as one or two bands. o: {core, grp, awake, rise, r0, r, ang (they stand on this side), noLoot} */
export function escort(x,z,n,o={}){const K=o.kinds||kinds();n=Math.round(n);if(!K||n<1||G.foes.length>150)return[];const ids=Object.keys(K),two=ids.length>1&&n>8,first=wpick(K),out=[];const b1=new Band(first),b2=two?new Band(ids.find(i=>i!==first)):null;for(const b of[b1,b2])if(b)b.core=o.core||null;
 for(let i=0;i<n;i++){const b=b2&&i>=n*.6?b2:b1;let p=null;for(let t=0;t<14&&!p;t++){const a=o.ang!==undefined?o.ang+R(-1.5,1.5):R(0,TAU),d=R(o.r0??1.5,(o.r??4.5)+t*.15),q={x:x+sin(a)*d,z:z+cos(a)*d};if(inside(q.x,q.z,.6)&&!(o.awake&&dist(q,G.P)<2.4)&&(t>6||G.level.los(x,z,q.x,q.z,.2)))p=q}if(!p)continue;
  const f=G.spawn(b.id,p.x,p.z,{grp:o.grp,awake:o.awake,rise:0,noLoot:o.noLoot});b.add(f);f.maxHp=f.hp=f.maxHp*R(.85,1.1);if(o.awake){f.m='free';b.up=1;f.lockT=R(.05,.5);const u=f.A.mat.u;u.uDis.value=1;let t=0;const go=()=>{t+=G.sdt||.016;u.uDis.value=Math.max(0,1-t/.45);if(t<.45&&f.alive)G.later(0,go)};go();if(i%2)fx.burst({x:p.x,y:.2,z:p.z,n:4,tex:[TEX.smoke,TEX.dirt],c:[0x7a5a50,0x201818],s:[.4,.9],life:[.3,.6],spd:[.5,2],up:[.5,2],add:0,a:.5})}out.push(f)}return out}
/* shooters to the back, the rest towards where the hero comes from */
function rank(l,m){const w=G.level.ways?.find(q=>q.b===m&&q.main)||G.level.ways?.find(q=>q.b===m||q.a===m);const p=w?w.b===m?w.P[Math.floor(w.P.length*.6)]:w.P[Math.floor(w.P.length*.4)]:G.level.start,a=Math.atan2(p.x-m.x,p.z-m.z),q=l.filter(f=>!f.elite),spots=q.map(f=>({x:f.x,z:f.z})).sort((s,t)=>(t.x-s.x)*sin(a)+(t.z-s.z)*cos(a));q.sort((s,t)=>(s.d.keep||0)-(t.d.keep||0)).forEach((f,i)=>{f.at(spots[i].x,spots[i].z);f.home=spots[i];f.ang=a});return a}
const CROWD={pack:[5,8],guard:[5,7],camp:[4,5],nest:[3,5],shrine:[4,6],braziers:[4,6],thief:[4,5]};
function crowdRoom(l,m,n,type){const g=l.filter(isReal);if(!g.length)return;let x=0,z=0;for(const f of g){x+=f.x;z+=f.z}x/=g.length;z/=g.length;const plain=type==='pack'||type==='guard'||type==='side',ang=plain?rank(g,m):undefined;n*=grow(z);
 if(plain&&n>4&&g.length>2&&!g.some(f=>f.elite)&&chance(.34)){const f=g.find(f=>!f.d.keep&&!f.mods.length)||g[0];if(!f.mods.length)lead(f);n-=1}
 if(plain&&type!=='side'&&n>6)MORE.push({g,m,n:n*.55,t:R(.5,1.5),k:chance(.35)?2:1});
 return escort(x,z,n,{core:g,grp:g[0].grp,ang,r0:1.2,r:plain?5:5.5})}
G.escort=(x,z,n,o)=>kinds()?escort(x,z,n,o):null;   // sim/blaze.js: what the dark sends after you
/* the crowd thins, more come running from the edge of the room while a real foe still stands */
const MORE=[];on('area',()=>{MORE.length=0});
ONTICK.push(dt=>{for(let i=MORE.length;i--;){const q=MORE[i];if(!q.g.some(f=>f.alive)){MORE.splice(i,1);continue}if(!q.g.some(f=>f.alive&&f.awake))continue;let n=0;for(const f of G.foes)if(f.band&&(f.band.core===q.g||f.awake&&dist(f,G.P)<16))n++;if(n>3||(q.t-=dt)>0)continue;q.t=R(2,3.5);if(--q.k<0){MORE.splice(i,1);continue}
  const P=G.P,m=q.m,a=angTo(P,m)+R(-.8,.8),rr=(m.rx?Math.min(m.rx,m.rz):m.r)*.75;escort(m.x+sin(a)*rr,m.z+cos(a)*rr,q.n,{core:q.g,grp:q.g[0].grp,awake:1,r0:.2,r:2.2})}});
ONTICK.push(()=>{const A=G.area;if(A.kind!=='area'||!kinds())return;for(const e of A.enc)if(!e.esc&&e.st!=='idle'&&e.type!=='deal'){const k=CROWD[e.type];if(!k){e.esc=1;continue}if(!e.foes?.length)continue;e.esc=1;crowdRoom(e.foes,e.room,RI(...k),e.type)}});
/* waves bring theirs with them */
on('surge',(e,c)=>{if(!kinds()||G.area.kind!=='area')return;const n=G.foes.reduce((a,f)=>a+(f.band&&f.awake&&f.alive?1:0),0),m=e.room,want=Math.min(c+RI(2,3),10-n)*grow(m.z);G.later(.35,()=>{if(e.st!=='done')escort(m.x,m.z,want,{core:e.foes,awake:1,r0:2.5,r:(m.rx?Math.min(m.rx,m.rz):m.r)*.8})})});
/* bands that walk the roads between the rooms */
function march(b,dt){const q=b.route;
 for(const f of b.core||[])if(f.alive&&!f.awake){f.home={x:q.x,z:q.z};f.idleT=1;f.wa=dist(f,f.home)>.9?angTo(f,f.home):null}   // the real foes walk along
 if(q.w>0){q.w-=dt;return}const P=q.P;q.i+=q.d*dt*q.v/.5;if(q.i<=q.lo||q.i>=q.hi){q.i=clamp(q.i,q.lo,q.hi);q.d*=-1;q.w=R(.8,2.2)}const p=P[Math.round(q.i)];q.x=p.x;q.z=p.z;const t=q.trail,l=t[0];if(!l||hyp(l.x-p.x,l.z-p.z)>.4){t.unshift({x:p.x,z:p.z});if(t.length>40)t.pop()}
 for(const f of b.core||[])if(f.alive&&!f.awake){f.home={x:p.x,z:p.z};const g=dist(f,f.home);f.idleT=9;f.wa=g>1.2?angTo(f,f.home):null}}
function roam(A,L){const W=(L.ways||[]).filter(w=>w.main&&w.P.length>16);let i=0;for(const w of W){i++;const m=w.P[w.P.length>>1];if(dist(m,L.start)<13||!chance(i%2?.85:.6))continue;const early=A.r===0&&A.a===0,k=grow(m.z),n=RI(4,6)*k,real=early&&i<4?0:chance(.45)?1:chance(.25)?2:0,grp='road'+w.a.i+'.'+w.b.i,core=[];
  for(let j=0;j<real;j++){const f=G.spawn(wpick(A.A.foes),m.x+R(-1,1),m.z+R(-1,1),{grp});L.resolve(f,f.r);core.push(f)}
  const l=escort(m.x,m.z,n+(real?0:1),{core:core.length?core:null,grp,r0:.3,r:2});const lo=Math.round(w.P.length*.22),hi=Math.round(w.P.length*.78);for(const b of new Set(l.map(f=>f.band)))b.route={P:w.P,i:w.P.length>>1,lo,hi,d:1,v:core.length?.95:1.7,x:m.x,z:m.z,trail:[],w:0}}}
ONAREA.push((A,L)=>{if(A.kind!=='area'||!kinds())return;const l=L.rooms.filter(m=>m.kind==='side');for(const m of l){const q=G.foes.filter(f=>f.grp===m.i&&!f.band);if(q.length)crowdRoom(q,m,RI(3,4),'side')}roam(A,L)});
/* ===================== the Drover: a leader. Hangs back, calls more, and his herd falls with him ===================== */
const herd=f=>f.hb||(f.hb=[...new Set(G.foes.filter(q=>q.band&&q.band.core?.includes(f)).map(q=>q.band))]),flock=f=>herd(f).flatMap(b=>b.l.filter(q=>q.alive));
Object.defineProperty(FOEMOD,'drover',{enumerable:false,value:{n:'Herding',c:0xffc24a,hp:1.15,
 tick(f,dt){if(!f.dv){f.dv=1;const d=f.d,mv=d.move;f.call=3.4;f.calls=0;f.d={...d,sight:9,move(q,dt,T,gap,see){if(flock(q).length>2){if(gap<5.2)return{a:angTo(T,q)+q.strafe*.5,k:.95,face:angTo(q,T)};if(gap<8.5&&see)return{a:angTo(q,T)+q.strafe*1.5,k:.4,face:angTo(q,T)}}return mv?mv(q,dt,T,gap,see):undefined}}}
  const y=f.y+f.height+.75+(f.fly||0);fx.im(f.x,f.y+.08,f.z,f.r*5.2,TEX.symbol,0xffb030,.7,1.1,G.time*.8,1);fx.im(f.x,y+.12*sin(G.time*4),f.z,.75,TEX.star,0xffd060,1,1.6,G.time);if(!f.awake)return;
  if((f.th=(f.th||0)-dt)<=0){f.th=.5;const q=pick(flock(f));if(q)fx.beam({ax:f.x,ay:f.height*.8,az:f.z,bx:q.x,by:.5+(q.fly||0),bz:q.z,c:0xffc24a,w:.09,t:.4,jag:.15})}
  if(f.blow>0){if(f.stun>0||f.held||f.broken>0){f.blow=0;f.call=6;return}f.blow-=dt;f.lockT=.1;fx.bar(f.x,y+.3,f.z,56,6,1-f.blow/1.7,0xffb040);if(f.blow<=0){f.blow=0;f.calls++;f.call=8;sfx('horn',f);fx.ring({x:f.x,z:f.z,r:7,c:0xffb040,t:.6});const b=herd(f)[0],l=escort(f.x,f.z,4,{core:b?.core||[f],grp:f.grp,awake:1,r0:1,r:3.2,noLoot:1,kinds:b?{[b.id]:1}:null});for(const q of l)if(b&&b.l.length<12)b.add(q);f.hb=null}}
  else if((f.call-=dt)<=0&&f.calls<2&&!f.cur&&flock(f).length<6){f.blow=1.7;f.A.shot(f.A.has('Use_Item')?'Use_Item':f.A.has('Cheering')?'Cheering':f.idleN,{dur:1.7});sfx('hornUp',f)}},
 die(f){const l=flock(f).sort((a,b)=>dist(a,f)-dist(b,f));if(!l.length)return;fx.ring({x:f.x,z:f.z,r:9,c:0xffc24a,t:.7});for(const q of l)G.later(.08+dist(q,f)*.07,()=>{if(q.alive)q.die({src:G.P,el:'phys',ang:angTo(f,q)})})}}});
export const lead=f=>{if(f.elite)return;f.rank='magic';f.maxHp*=2;f.hp=f.maxHp;f.r*=1.08;f.scaleB*=1.1;f.A.root.scale.setScalar(f.scaleB);f.hgt*=1.08;f.n='Drover '+f.n;f.addMod('drover');if(!S.flags.drover)f.tip=1};
on('area',()=>{G.herdTip=0});
ONTICK.push(()=>{if(S.flags.drover||G.herdTip>G.time)return;G.herdTip=G.time+.4;const f=G.foes.find(f=>f.tip&&f.awake&&dist(f,G.P)<11);if(f){S.flags.drover=1;emit('toast','A Drover. When he falls, his herd falls with him','#ffd890')}});
