// What the attack button can do beyond a combo: hold it for a charged strike (one per weapon class), strike out of a dodge for a dash strike,
// and hit a foe whose attack glows (Foe.cur.glint) with something heavy to counter it.
// HEAVY[cls]={a: animation, hit: fraction of the clip where it lands, T: seconds of the strike, need: seconds to a full charge, mv: walking speed while striking, go(P,c)}
// c={ang,tgt,k: power (partial .45 .. full 1 .. perfect 1.35),pf: perfect, el, h(m,o): options for hit/area/shoot}
import {G} from './game.js';
import {hit,area,shoot,addStatus} from './combat.js';
import {run} from './skillkit.js';
import * as fx from '../gfx/fx.js';
import {TEX,EL,put} from '../gfx/fx.js';
import {stage} from '../gfx/stage.js';
import {R,TAU,dist,angTo,clamp,emit,chance} from '../core/util.js';
import {sfx,buzz} from '../core/audio.js';
import {hook} from './mech.js';
const AT=(o,a,d)=>({x:o.x+Math.sin(a)*d,z:o.z+Math.cos(a)*d}),col=el=>el==='phys'?[0xffb070,0xffffff]:EL[el];
/* carry the hero along a line; hits everything on the way once. each(f) runs on the first touch, tick(t) every step, end() when it stops */
export function rush(P,ang,len,t,o={}){P.rush={ang,v:len/t,t,seen:new Set(),...o};P.iframe=Math.max(P.iframe,o.safe?t:0)}
export function tickRush(P,dt){const q=P.rush;if(!q)return null;q.t-=dt;if(q.w)for(const f of [...G.foes])if(f.alive&&!q.seen.has(f)&&dist(P,f)<f.r+P.r+q.w){q.seen.add(f);q.each&&q.each(f)}if(q.tick)q.tick(dt,q);if(q.t<=0){P.rush=null;q.end&&q.end(q);return null}return q}
const big=(P,ang,r,arc,c,y=1.05,o={})=>{fx.slash({x:P.x,z:P.z,y,ang,r,arc,c:c[0],c2:c[1],t:.3,tilt:-.1,...o});fx.slash({x:P.x,z:P.z,y:y+.3,ang:ang-.25,r:r*.72,arc:arc*.8,c:c[0],c2:c[0],t:.4,tilt:.12,r0:.75,...o})};
export const HEAVY={
 /* one long cut that takes you through them */
 sword:{a:'1H_Chop',hit:.34,T:.5,need:.7,go(P,c){const C=col(c.el),o={x:P.x,z:P.z};area(P,{...c.h(3),x:P.x,z:P.z,shape:'line',ang:c.ang,len:6.4,w:3});rush(P,c.ang,5,.17,{safe:1,end(){big(P,c.ang,3.6,2.6,C);fx.shake(.35)}});fx.beam({ax:o.x,az:o.z,bx:o.x+Math.sin(c.ang)*6.4,bz:o.z+Math.cos(c.ang)*6.4,ay:1,by:1,c:C[0],w:.28,t:.24});sfx('blade',P)}},
 /* behind one, behind the next */
 dagger:{a:'Dualwield_Chop',hit:.3,T:.62,need:.6,go(P,c){const l=G.near(P.x,P.z,7).slice(0,c.pf?6:4);P.iframe=Math.max(P.iframe,.1*l.length+.15);if(!l.length){big(P,c.ang,3,2.4,col(c.el));return rush(P,c.ang,3,.14)}
   l.forEach((f,i)=>G.later(i*.085,()=>{if(!f.alive||!P.alive)return;const a=angTo(P,f),q=AT(f,a,f.r+.8);fx.beam({ax:P.x,az:P.z,bx:q.x,bz:q.z,c:0xcfe0ff,w:.16,t:.2});if(G.level.D(q.x,q.z)>.4){P.x=q.x;P.z=q.z}P.ang=a+Math.PI;P.place();hit(f,{...c.h(1.75),critC:.35,ang:a});big(P,P.ang,2.4,2,col(c.el));sfx('swing_dagger',P)}))}},
 /* a wheel you can steer */
 axe:{a:'2H_Spin',hit:.3,T:1.25,need:.85,mv:.95,go(P,c){const C=col(c.el);let n=0;const turn=()=>{if(!P.alive||P.stun>0||n>3)return;n++;const l=area(P,{...c.h(n>3?1.9:1.05,n>3?{}:{kb:1.2,heavy:0}),x:P.x,z:P.z,r:4});if(P.act&&n<4)P.A.shot('2H_Spin',{dur:.34,fade:.03});big(P,P.ang+n,4,6.1,C,.9,{t:.3});if(l.length)fx.shake(.2);sfx('swing_axe',P);G.later(.25,turn)};turn()}},
 /* up, and down */
 hammer:{a:'1H_Jump_Chop',hit:.62,T:.95,need:.95,start(P,c){const d=c.tgt?clamp(dist(P,c.tgt)-1.2,0,5.5):2.2;rush(P,c.ang,d,.52,{safe:1,tick(dt,q){const k=1-q.t/.52;P.fly=Math.sin(k*Math.PI)*2.6},end(){P.fly=0}})},go(P,c){P.fly=0;const p=AT(P,c.ang,1);fx.slabs(p.x,p.z,3.4,1.5,{n:16,heat:.25});fx.boom(p.x,p.z,4.4,c.el==='phys'?'ember':c.el,{sh:.9});area(P,{...c.h(4.3,{stag:8,kb:8}),x:p.x,z:p.z,r:4.7});G.jolt&&G.jolt(p.x,p.z,7,P);sfx('slamBig',P);sfx('quake',P,.7);G.hitstop(.07)}},
 /* run them down and pin them to whatever is behind them */
 spear:{a:'2H_Stab',hit:.24,T:.72,need:.8,go(P,c){const C=col(c.el),held=[];rush(P,c.ang,8.5,.36,{w:.75,each(f){hit(f,{...c.h(2.6,{kb:0}),ang:c.ang});if(f.alive&&!f.boss&&f.mass<5)held.push(f)},tick(){for(const f of held)if(f.alive){const q=AT(P,c.ang,P.r+f.r+.55);f.x=q.x;f.z=q.z;G.level.resolve(f,f.r);f.place()}fx.beam({ax:P.x-Math.sin(c.ang)*1.4,az:P.z-Math.cos(c.ang)*1.4,bx:P.x+Math.sin(c.ang)*2.6,bz:P.z+Math.cos(c.ang)*2.6,ay:1.1,by:1.1,c:C[0],w:.26,t:.1})},end(){for(const f of held)if(f.alive){f.hvT=G.time;f.push(c.ang,30)}fx.shake(.4);sfx('hit_spear',P)}});sfx('charge',P)}},
 /* draw until the wood complains */
 bow:{a:'Bow_Draw',hit:.2,T:.5,need:.9,ammo:2,go(P,c){const C=col(c.el);shoot({x:P.x+Math.sin(c.ang)*.7,z:P.z+Math.cos(c.ang)*.7,ang:c.ang,team:'p',el:c.el,spd:42,r:.95,life:.5,pierce:99,hit:c.h(3.3,{kb:7}),fx:{mesh:'arrow_A',ms:2.3,tex:null,w:.6,light:14}});fx.beam({ax:P.x,az:P.z,bx:P.x+Math.sin(c.ang)*15,bz:P.z+Math.cos(c.ang)*15,ay:1.1,by:1.1,c:C[0],w:.2,t:.25});P.push(c.ang+Math.PI,7);fx.shake(.35);sfx('bow',P,1,.7);sfx('thunder',P,.35)}},
 /* a fat slow star that eats its way forward, then bursts */
 staff:{a:'Magic_Raise',hit:.3,T:.55,need:.95,ammo:2,go(P,c){const el=c.el==='phys'?'ember':c.el;shoot({x:P.x+Math.sin(c.ang)*.9,z:P.z+Math.cos(c.ang)*.9,ang:c.ang,team:'p',el,spd:7.5,r:1.15,life:1.15,pierce:99,hit:c.h(1.15,{kb:1,heavy:0}),fx:{s:2.9,light:18,trail:{tex:TEX.glow,c:[EL[el][1],EL[el][0]],s:[.6,.05],life:[.3,.6],spd:[.2,1],up:[0,1]}},onEnd(q){fx.boom(q.x,q.z,4,el,{sh:.6});area(P,{...c.h(3.3,{kb:6}),x:q.x,z:q.z,r:4.2,el});G.jolt&&G.jolt(q.x,q.z,4,P);sfx('boomBig',q)}});sfx('castBig',P)}},
 /* let the whole wand go at once */
 wand:{a:'Magic_Raise',hit:.22,T:.55,need:.7,ammo:3,go(P,c){const n=c.pf?13:9;for(let i=0;i<n;i++)G.later(i*.03,()=>{const a=c.ang+(i%2?1:-1)*(.25+(i>>1)*.3);shoot({x:P.x+Math.sin(a)*.6,z:P.z+Math.cos(a)*.6,ang:a,team:'p',el:c.el,spd:15,r:.4,life:1.1,homing:9,homeAt:.12,hit:c.h(.62,{kb:1,heavy:i<4?1:0}),fx:{s:.75}});sfx('cast',P,.5,1+i*.04)})}},
 /* he is already on the other side when it lands */
 katana:{a:'2H_Stab',hit:.22,T:.75,need:.75,go(P,c){const C=col(c.el),o={x:P.x,z:P.z},L=8.5,l=G.foes.filter(f=>{if(!f.alive)return false;const dx=f.x-o.x,dz=f.z-o.z,s=Math.sin(c.ang),k=Math.cos(c.ang),d=dx*s+dz*k;return d>-f.r&&d<L+f.r&&Math.abs(dx*k-dz*s)<1.7+f.r});for(const f of l)if(!f.boss)f.stun=Math.max(f.stun,.45);rush(P,c.ang,L,.13,{safe:1});P.iframe=Math.max(P.iframe,.5);fx.beam({ax:o.x,az:o.z,bx:o.x+Math.sin(c.ang)*L,bz:o.z+Math.cos(c.ang)*L,ay:1.1,by:1.1,c:0xffffff,w:.09,t:.5});sfx('swing_sword',P);
   G.later(.38,()=>{if(!l.length)return;G.slow(.16,.25);for(const f of l)if(f.alive){hit(f,{...c.h(3.4,{kb:2}),ang:c.ang+(chance(.5)?1.4:-1.4)});fx.slash({x:f.x,z:f.z,y:1.1,ang:c.ang+R(-1,1),r:1.7,arc:3,c:C[0],c2:0xffffff,t:.25,tilt:R(-.8,.8)})}G.smash({shape:'line',x:o.x,z:o.z,ang:c.ang,len:L,w:2.6});fx.shake(.45);sfx('execute',P)})}},
 /* come here, all of you */
 scythe:{a:'2H_Spin',hit:.36,T:.95,need:.9,go(P,c){for(const f of G.near(P.x,P.z,8))if(!f.boss){const d=dist(P,f);f.push(angTo(f,P),Math.min(30,(d-1.6)*9)*Math.min(f.mass,2))}for(let i=0;i<2;i++)G.later(i*.07,()=>fx.ring({x:P.x,z:P.z,r:7.5-i*2,c:0xa060ff,t:.28}));sfx('swingBig',P);
   G.later(.24,()=>{if(!P.alive)return;P.A.shot('2H_Spin',{dur:.5,fade:.04});area(P,{...c.h(3.1,{kb:5}),x:P.x,z:P.z,r:4.8});big(P,c.ang,4.8,6.1,col(c.el));fx.shake(.4);sfx('gore',P)})}},
 /* on top of it, and stay there */
 talon:{a:'1H_Jump_Chop',hit:.3,T:.95,need:.6,go(P,c){const t=c.tgt&&dist(P,c.tgt)<8?c.tgt:null,d=t?Math.max(0,dist(P,t)-t.r-.7):4;rush(P,c.ang,d,.14,{safe:1,tick(dt,q){P.fly=Math.sin((1-q.t/.14)*Math.PI)*.8},end(){P.fly=0;for(let i=0;i<6;i++)G.later(i*.075,()=>{if(!P.alive)return;const a=t&&t.alive?angTo(P,t):P.ang;P.ang=a;const last=i===5;P.A.shot(i%2?'Unarmed_Punch_A':'Dualwield_Slice',{dur:.16,fade:.02});area(P,{...c.h(last?1.7:.55,last?{kb:6}:{kb:0,heavy:i?0:1}),x:P.x,z:P.z,r:3,arc:2.2,ang:a});fx.slash({x:P.x,z:P.z,y:R(.7,1.4),ang:a,r:2.8,arc:2,c:0xff6a50,c2:0xffffff,dir:i%2?1:-1,t:.16,tilt:R(-.5,.5)});sfx(last?'gore':'swing_dagger',P)})}})}},
 /* both barrels, had it any */
 cross:{a:'2H_Shoot',hit:.12,T:.6,need:.85,ammo:2,go(P,c){const n=9;for(let i=0;i<n;i++)shoot({x:P.x+Math.sin(c.ang)*.8,z:P.z+Math.cos(c.ang)*.8,ang:c.ang+(i/(n-1)-.5)*1.15,team:'p',el:c.el,spd:34,r:.42,life:.2,pierce:3,hit:c.h(.5,{kb:6}),fx:{mesh:'arrow_B',ms:.95,tex:null,w:.14,light:i===4?16:0}});P.push(c.ang+Math.PI,17);fx.burst({...AT(P,c.ang,1),y:1.1,n:12,tex:[TEX.muzzle,TEX.smoke],c:[0xffe0a0,0x604030],s:[.8,1.4],life:[.1,.4],spd:[3,9],dir:c.ang,arc:1.1,up:[0,1]});fx.shake(.5);sfx('boom',P,.8,1.3);sfx('bow',P,1,.6)}},
 fist:{a:'Unarmed_Kick',hit:.36,T:.5,need:.6,go(P,c){area(P,{...c.h(2.8,{kb:9}),x:P.x,z:P.z,r:3,arc:2,ang:c.ang});big(P,c.ang,3,2,col(c.el));fx.shake(.35)}},
 /* a burning line through the middle of them */
 claws:{a:'Dualwield_Chop',hit:.24,T:.5,need:.5,go(P,c){rush(P,c.ang,7,.2,{safe:1,w:1.3,each(f){hit(f,{...c.h(2.6),ang:c.ang,st:{burn:.8}})},tick(){fx.burst({x:P.x,y:.4,z:P.z,n:3,tex:TEX.flame,c:[0xffc04a,0xff2a00],s:[1.2,.1],life:[.3,.6],spd:[.2,1],up:[1,3]})},end(){big(P,c.ang,4,3,EL.fire);fx.boom(P.x,P.z,2.4,'fire')}});sfx('hit_fire',P)}}
};
/* the strike that comes out of a dodge: long reach, throws them back. Ranged weapons loose three in a fan */
export const dashStep=w=>{const l=w.steps[w.steps.length-1];return w.ranged?{...l,m:l.shot.pierce?.75:.6,dur:.34,hit:.3,n:3,spread:.36,big:1,kb:2.4,dash:1}:{a:w.hand===2?'2H_Slice':'1H_Slice_Horizontal',m:Math.max(1.3,l.m*.8),dur:Math.min(.44,l.dur),hit:.34,r:(l.r||w.rng)+.5,arc:3,dir:-1,lunge:4.6,kb:3.4,stag:2.2,big:1,dash:1}};
/* ---- the charge ---- */
export function chargeTick(P,a,dt){const need=a.need,p=a.p=Math.min(1,a.t/need);const y=1.1,k=p;if(p>=1&&!a.full){a.full=a.t;fx.ring({x:P.x,z:P.z,r:2.2,c:0xffd090,t:.3});fx.burst({x:P.x,y,z:P.z,n:1,tex:TEX.flare,c:[0xffffff,0xffb050],s:[1.8,.3],life:[.14,.14],spd:[0,0],up:[0,0],k:1.3});sfx('perfect',P,.55,1.5);buzz(18);if(P.A.one)P.A.one.timeScale=.02}
 const pf=a.full&&a.t-a.full<PERFECT;if(Math.random()<dt*(14+30*k)){const g=R(0,TAU),r=1.7;fx.burst({x:P.x+Math.sin(g)*r,y:R(.4,1.8),z:P.z+Math.cos(g)*r,n:1,tex:TEX.glow,c:[0xffe0a0,0xff6a1a],s:[.24,.05],life:[.25,.35],spd:[4.5,5.5],dir:g+Math.PI,arc:.1,up:[0,0],drag:0,k:1.8})}
 fx.im(P.x,P.y+y,P.z,.7+k*1.2,TEX.glow,0xff6a1a,.1+.2*k,1);if(a.full)fx.im(P.x,P.y+.08,P.z,3.4+.25*Math.sin(G.time*18),TEX.ring,pf?0xffffff:0xffa040,.75,1.2,0,1)}
export const PERFECT=.24;
/* ---- the counter ---- */
/* what is heavy enough to break a glowing attack */
export const isHeavy=h=>!h.ally&&!h.proc&&!h.light&&(h.heavy||h.dash||h.step?.big||h.sk&&h.m>=.75);
export function glint(f,c,dt){const k=c.t/c.wind,s=1+.25*Math.sin(G.time*26);fx.im(f.x,f.y+f.height*.62+(f.fly||0),f.z,(f.height*.95)*s,TEX.star2,0xbfeaff,.95,1.8,G.time*3);fx.im(f.x,f.y+f.height*.55+(f.fly||0),f.z,f.height*1.7,TEX.glow,0x58b4ff,.55,1.2);fx.im(f.x,f.y+.1,f.z,(f.r*2.6+(1-k)*4.2),TEX.ring,0x9fdcff,.85,1.4,0,1)}
export function counter(f,h){const P=G.P,b=f.boss;f.cancel();for(const k in f.cds)f.cds[k]+=b?.6:1.2;G.slow(.42,.2);G.hitstop(.09);fx.ring({x:f.x,z:f.z,r:4.2,c:0x9fdcff,t:.45});fx.burst({x:f.x,y:f.height*.6,z:f.z,n:22,tex:[TEX.star,TEX.shard],c:[0xffffff,0x58b4ff],s:[.6,.08],life:[.35,.8],spd:[4,11],up:[1,6],grav:10,spin:8});fx.flash(f.x,f.z,0x9fdcff,30,9,.3);fx.num(f.x,f.height+1,f.z,'Counter!',{c:0xbfeaff,size:27,t:1.2});sfx('parry',f);sfx('break',f);buzz(45);
 if(f.stagMax)f.stag=(f.stag||0)+f.stagMax*(b?.3:.5);if(!b){f.stun=Math.max(f.stun,f.elite?1.7:2.2);f.hvT=G.time;f.push(h.ang??angTo(P,f),f.elite?16:20)}else f.lockT=Math.max(f.lockT||0,f.A.shot(f.d.anim?.broken||(f.A.has('Hit_B')?'Hit_B':f.d.anim?.hit||'Hit_A'),{dur:1})||1);
 P.feed(12);P.gain(P.s.maxMp*.15);P.dodges=Math.min(P.dodgeMax,P.dodges+1);emit('counter',f);hook('counter',f,h);if(f.stagMax&&f.stag>=f.stagMax&&!(f.broken>0))f.breakGuard()}
void put;void addStatus;void run;void stage;
