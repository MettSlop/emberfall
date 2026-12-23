// Machines a hero puts down (the Tinker, data/skills_tinker.js): they stand for a while, work by themselves, draw foes and blow up when they break or run down.
// rig(x,{kind,x,z,life,every,work(r),tick(r,dt),draw(r,dt),bang,...}) sets one up; x is the cast context of the skill it belongs to.
// Heat (r.heat 0..1): work comes up to twice as fast and the blast grows with it. Strikes land beside a machine (the hook in w_tinker) or skills heat it; it cools by itself.
// Stats: rigN more machines at once, rigP % damage, rigT % longer. Hooks for stars and gear: rigUp(r), rigHot(r) it turned red-hot, rigBang(r) it blew up, setOff(c) a charge went off. Events: rig, rigBang.
import {T} from '../gfx/mat.js';
import {MAT} from '../gfx/spells3d.js';
import * as fx from '../gfx/fx.js';
import {TEX,put,chips,back} from '../gfx/fx.js';
import {G} from './game.js';
import {S} from '../core/state.js';
import {STAT} from './stats.js';
import {hook} from './mech.js';
import {area,has} from './combat.js';
import {Ally,need,hasMesh} from './skillkit.js';
import {R,TAU,clamp,dist,angTo,on,emit} from '../core/util.js';
import {sfx} from '../core/audio.js';
STAT.rigN??=['more machines at once'];
STAT.rigP??=['Machine damage','%'];
STAT.rigT??=['longer lasting machines','%'];
const col=(...h)=>h.map(c=>new T.Color(c));
MAT.brass={...MAT.metal,c:col(0xff7420,0x4a4a62,0x2a1408,0),k:.17};
MAT.molten={...MAT.goo,c:col(0xffd890,0xd8600c,0x3a0c04,0x6a1c02),amp:.09};
MAT.firedamp={...MAT.fog,c:col(0xf0ffa0,0xa8b83a,0x4a5a1c,0x141a08),al:.36,k:.6};
export const pack=()=>hasMesh('tk_kettle')||need('tk');
on('area',()=>{L.length=0;CH.length=0;S.origin==='tinker'&&pack()});
export const H=(x,z)=>G.level.height(x,z);
export const DIR=(o,a,d)=>({x:o.x+Math.sin(a)*d,z:o.z+Math.cos(a)*d});
export const steaming=()=>G.P&&G.P.form>0&&S.origin==='tinker';
const L=[];
/* every machine that stands, the oldest first */
export const rigs=()=>L.filter(r=>r.alive);
export const rigMax=()=>Math.round((4+(G.P.s.rigN||0))*(steaming()?2:1));
export const rigT=()=>1+(G.P.s.rigT||0)/100;
/* damage of something built: like x.h, but it never counts as a heavy blow and stops no time */
export const rh=(x,k=1,o={})=>x.h(k*(1+(G.P.s.rigP||0)/100),{light:1,rig:1,...o});
/* ---------- drawing ---------- */
/* one part of a machine o={x,z,ang,[y],[sc],[lift],[heat]} at an offset in its own frame: x right, y up, z ahead */
export const part=(o,sh,dx=0,dy=0,dz=0,q={})=>{const c=Math.cos(o.ang),n=Math.sin(o.ang),k=o.sc??1,s=q.s??1;if(k<=0)return;put(sh,q.mt||'brass',o.x+(dx*c+dz*n)*k,(o.y??H(o.x,o.z))+(o.lift||0)+dy*k,o.z+(dz*c-dx*n)*k,(q.sx??s)*k,(q.sy??s)*k,(q.sz??s)*k,q.rx||0,o.ang+(q.ry||0),q.rz||0,q.e||0,q.sd??.3,q.h??(o.heat||0)*.85)};
/* the same point in the world */
export const spot=(o,dx,dy,dz)=>{const c=Math.cos(o.ang),n=Math.sin(o.ang),k=o.sc??1;return{x:o.x+(dx*c+dz*n)*k,y:(o.y??H(o.x,o.z))+(o.lift||0)+dy*k,z:o.z+(dz*c-dx*n)*k}};
/* a limb model (one unit along +y) from a to b */
export const limb=(sh,a,b,w=1,h=0,mt='brass',roll=0)=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz)||.01;put(sh,mt,a.x,a.y,a.z,w,l,w,Math.acos(clamp(dy/l,-1,1)),Math.atan2(dx,dz),roll,0,.3,h)};
/* where the elbow is: two bones l1, l2 from a towards b, bent towards the direction u */
export const elbow=(a,b,l1,l2,u)=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.max(.05,Math.min(l1+l2-.02,Math.hypot(dx,dy,dz))),q=Math.hypot(dx,dy,dz)||1,k=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-k*k)),e=(u.x*dx+u.y*dy+u.z*dz)/(q*q);let ux=u.x-dx*e,uy=u.y-dy*e,uz=u.z-dz*e;const m=Math.hypot(ux,uy,uz)||1;return{x:a.x+dx/q*k+ux/m*h,y:a.y+dy/q*k+uy/m*h,z:a.z+dz/q*k+uz/m*h}};
export const shade=(x,z,r,a=.5)=>fx.im(x,H(x,z)+.05,z,r*2.3,TEX.glow,0x000000,a,1,0,1,1,0);
/* a chain that hangs a little; e hides links from the far end */
export const chain=(a,b,{sag=.3,w=.42,mt='metal'}={})=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz),n=Math.min(26,Math.max(1,Math.round(l/.34))),ry=Math.atan2(dx,dz),rx=Math.acos(clamp(dy/(l||1),-1,1))-Math.PI/2;for(let i=0;i<n;i++){const k=(i+.5)/n;put('mt_link',mt,a.x+dx*k,a.y+dy*k-sag*4*k*(1-k),a.z+dz*k,w,w,w*1.1,rx+sag*(k-.5)*1.2,ry,i&1?1.57:0,0,0,0)}};
export const steam=(x,y,z,n=2,s=1,up=1.6)=>fx.burst({x,y,z,n,tex:[TEX.smoke,TEX.smoke2],c:[0xf4ece4,0x8a7c78],s:[.25*s,1.1*s],life:[.35,.8],spd:[.2,1.1*s],up:[up*.6,up*1.5],add:0,a:.42,drag:1.2});
export const soot=(x,z,n=8,s=1,y=1)=>fx.burst({x,y,z,n,tex:[TEX.smoke,TEX.smoke2],c:[0x5a4c4a,0x120c0c],s:[.6*s,1.7*s],life:[.5,1.1],spd:[.5,2.4*s],up:[.6,2],add:0,a:.6,rad:.4*s});
export const spark=(x,y,z,n=6,o={})=>fx.burst({x,y,z,n,tex:TEX.spark2,c:[0xfff0c0,0xff7a1a],s:[.5,.07],life:[.14,.4],spd:[2,7],up:[.5,4],grav:10,k:1.9,spin:7,...o});
export const scrap=(x,z,n=7,s=1)=>chips('rk_slab0','brass',x,z,{n,s:[.09*s,.24*s],spd:[3,8],up:[4,9],life:[.7,1.2],y:.7});
/* ---------- charges: whatever waits to go off (kegs, mines, gas) ---------- */
/* CH holds {x,z,r how close a blast must land,go(chain)}; a blast sets off its neighbours a moment later, chain counts how many went before */
const CH=[];
export const charges=()=>CH;
export const lay=c=>{CH.push(c);return c};
export const unlay=c=>{const i=CH.indexOf(c);if(i>=0)CH.splice(i,1)};
export const setOff=(x,z,r,chain=0,gas=1)=>{let n=0;for(const c of [...CH])if(!c.lit&&(gas||!c.gas)&&Math.hypot(c.x-x,c.z-z)<r+(c.r||.5)){c.lit=1;n++;G.later(.04+.075*n,()=>{unlay(c);c.go(chain+1);hook('setOff',c,chain+1)})}return n};
/* one blast of something built */
export const blow=(x,at,r,k,{el='fire',chain=0,o={},big=0,snd,sh}={})=>{const rr=r*x.aoe,l=area(G.P,{x:at.x,z:at.z,r:rr,...rh(x,k,{el,kb:3,stag:3,...o})});fx.boom(at.x,at.z,rr*.92,el==='phys'?'ember':el,{sh:sh??(big?.55:.22),sc:1});soot(at.x,at.z,big?14:6,big?1.5:.9);sfx(snd||(big?'boomBig':'boom'),at,big?.9:.75);setOff(at.x,at.z,rr*.9,chain);return l};
/* ---------- machines ---------- */
export const heatUp=(r,v,quiet)=>{if(!r.alive||r.cold)return;const o=r.heat;r.heat=clamp(r.heat+v,0,1);r.pop=1;if(!quiet){spark(r.x+R(-.2,.2),(r.y||0)-H(r.x,r.z)+.8,r.z+R(-.2,.2),5);sfx('anvil',r,.45,1+.35*r.heat)}if(o<.95&&r.heat>=.95){r.hotT=1.6;hook('rigHot',r);fx.ring({x:r.x,z:r.z,r:1.7,c:0xff7a2a,t:.3});steam(r.x,1.2,r.z,4);sfx('steam',r,.8)}};
export const bang=(r,k=1)=>{if(r.over)return;r.over=1;const i=L.indexOf(r);if(i>=0)L.splice(i,1);r.alive&&r.vanish();const c={x:r.x,z:r.z};scrap(c.x,c.z,8);if(r.bang)blow(r.X,c,(r.bangR||2.5)+.7*r.heat,r.bang*(r.mult||1+1.2*r.heat)*k,{big:r.heat>.6||r.bangR});if(r.after)r.after(c);hook('rigBang',r);emit('rigBang',r)};
/* lets off steam: the blast of a machine that stays whole */
export const vent=(r,k=1)=>{if(!r.alive)return;const c={x:r.x,z:r.z};if(r.bang)blow(r.X,c,2.7+.6*r.heat,r.bang*(1+1.2*r.heat)*k);for(let i=0;i<8;i++)steam(r.x+Math.sin(i*.8)*.4,.8,r.z+Math.cos(i*.8)*.4,1,1.5,2.4);r.pop=1};
/* fields: kind, x, z, life (s), hp (share of the hero's Life), every (s between two works, cold), work(r), tick(r,dt), draw(r,dt), bang (blast, times the skill's damage), bangR its size, mult instead of heat, after(c) once it is gone, free 1 = does not count, untgt, h height, lure */
export function rig(x,o){pack();const P=G.P,lv=G.level,r=new Ally({r:.45,hgt:1.5,...o,brain:null,onEnd:null,hp:P.maxHp*(o.hp??.4),life:(o.life||14)*rigT(),ang:o.ang??P.ang});
 Object.assign(r,{X:x,heat:o.heat||0,pop:1,sc:.01,cd:o.first??.5,hotT:0,over:0,isRig:1,sd:Math.random()});r.lure=()=>o.lure??1.25;r.place();
 r.hurt=function(d){if(this.untgt||!this.alive)return;this.hp-=d;this.hurtT=G.time;this.pop=.8;spark(this.x,.8,this.z,3);if(this.hp<=0)bang(this)};
 r.onEnd=()=>bang(r);
 r.brain=(a,dt)=>{if(steaming())a.heat=1;else if(!(a.keep>G.time))a.heat=Math.max(0,a.heat-dt/9);a.hotT=Math.max(0,a.hotT-dt);if(o.tick)o.tick(a,dt);if(!a.alive||!o.work)return;a.cd-=dt*(1+a.heat);if(a.cd<=0){a.cd=o.every;o.work(a)}};
 fx.track({up:dt=>{if(r.over||G.level!==lv)return true;const k=clamp(r.age/.28,0,1),left=r.life-r.age;r.pop=Math.max(0,r.pop-dt*4.5);r.y=H(r.x,r.z);r.sc=Math.max(.01,back(k))*(o.size||1);r.sq=1+Math.sin(r.pop*9)*r.pop*.13;shade(r.x,r.z,(o.foot||.62)*k*(o.size||1));
   if(left<2&&!r.free){r.sq+=Math.sin(r.age*42)*.025;if(Math.random()<dt*9)soot(r.x,r.z,1,.6,1.2)}if(r.heat>.5&&Math.random()<dt*7*r.heat)steam(r.x+R(-.2,.2),1.4,r.z+R(-.2,.2),1,.7,2);
   if(r.heat>.05)fx.im(r.x,r.y+.7,r.z,2.2,TEX.glow,0xff5a14,.3*r.heat);o.draw(r,dt);if(r.hp<r.maxHp)fx.bar(r.x,r.y+(r.hgt||1.5)+.35,r.z,34,4,r.hp/r.maxHp,0xffa04a)}});
 fx.ring({x:r.x,z:r.z,r:1.3,c:0xffa860,t:.25});fx.burst({x:r.x,y:.15,z:r.z,n:6,tex:TEX.dirt,c:[0x8a7468,0x342a2a],s:[.35,.8],life:[.3,.6],spd:[1.4,3.4],up:[.6,2],grav:8,add:0});sfx('machine',r,.8);
 if(!o.free){L.push(r);const old=L.filter(q=>q.alive&&!q.free);if(old.length>rigMax())bang(old[0])}else L.push(r);
 hook('rigUp',r);emit('rig',r);return r}
/* the machine a skill means when it speaks of "your machines" near a point */
export const rigsNear=(x,z,r)=>rigs().filter(q=>Math.hypot(q.x-x,q.z-z)<r);
export {dist,angTo,TAU,has};
