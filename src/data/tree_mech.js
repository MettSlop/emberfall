// Mechanics of the passive tree (t_*), keystones (k_*) and ascendancies (a_*). Texts and numbers for the player: tree.js.
// Numbers here must match the texts there. Hooks: sim/mech.js, plus two this file adds for everyone:
//   final(s,n,P)  after the stat sheet is built: change s freely (s.maxHp, s.mit, s.critC, ...)
//   take(h,n,P)   the player is about to lose life, from hits and from damage over time: change h.dmg
import {MECH,mech,mx} from '../sim/mech.js';
import {G} from '../sim/game.js';
import {S} from '../core/state.js';
import {Player} from '../sim/player.js';
import {hit,area,shoot,zone,has,addStatus,clearStatus} from '../sim/combat.js';
import {drop,genItem} from '../sim/loot.js';
import {incOf,PRE} from '../sim/stats.js';
import {stage} from '../gfx/stage.js';
import {T,propMat} from '../gfx/mat.js';
import * as fx from '../gfx/fx.js';
import {TEX,EL} from '../gfx/fx.js';
import {CL} from './sky.js';
import {NAMES,PAIRS} from './names.js';
import {BLESS} from './stars.js';
import {on,emit,R,TAU,chance,clamp,dist,angTo,angDiff,pick} from '../core/util.js';
import {sfx} from '../core/audio.js';
/* ===== the two extra hooks ===== */
{const rc=Player.prototype.recalc;Player.prototype.recalc=function(){const o=this.s,hp=this.hp,mp=this.mp;rc.call(this);const s=this.s;let any=0;for(const id in s.mx){const f=MECH[id]?.final;if(f){f(s,s.mx[id],this);any=1}}
 if(!any&&!this.tFin)return;this.tFin=any;if(o){this.hp=Math.min(hp+Math.max(0,s.maxHp-o.maxHp),s.maxHp);this.mp=Math.min(mp,s.maxMp)}this.maxHp=s.maxHp;emit('stats')};
 const td=Player.prototype.takeDmg;Player.prototype.takeDmg=function(d,q={}){const m=this.s.mx;let h=null;for(const id in m){const f=MECH[id]?.take;if(f){h=h||{dmg:d,...q,dmg0:d};h.dmg=d;f(h,m[id],this);d=h.dmg;if(d<=0)return}}return td.call(this,d,q)}}
/* ===== helpers ===== */
const own=h=>!h.ally&&!h.proc, big=f=>f.boss||f.elite;
/* procs hit with whatever the hero is best at: weapon and attack damage, or spell power and spell damage */
const best=()=>{const s=G.P.s,a=s.attack||0,b=s.spell||0,m=s.spellB*.8;return s.weapon*(100+a)>=m*(100+b)?{base:s.weapon,inc:a}:{base:m,inc:b}};
/* the same as damage per second for statuses and auras */
const dps=(el,k)=>{const b=best();return b.base*k*(1+(incOf(G.P.s,el,['dot'])+b.inc)/100)*G.P.s.moreD};
const blast=(x,z,r,m,el,o={})=>area(G.P,{...best(),x,z,r:r*G.P.s.aoeM,m,el,tags:['area'],proc:1,kb:1,...o});
const one=(f,m,el,o={})=>f&&f.alive?hit(f,{...best(),m,el,tags:[],proc:1,kb:0,...o}):0;
/* Life, or Mana for those who gave up Life (Mind over Flesh) */
const pool=()=>mx('k_mind')?G.P.s.maxMp:G.P.maxHp;
const heal=k=>mx('k_mind')?G.P.gain(G.P.s.maxMp*k*.5):G.P.heal(G.P.maxHp*k);
const shield=(k,t=8)=>{const P=G.P,p=pool();P.shield=Math.min(P.shield+p*k,p*.8);P.shieldT=t};
/* internal cooldowns and counters live on the hero */
const mem=()=>G.P.tm||(G.P.tm={});
const ready=(k,t)=>{const m=mem();if(m[k]>G.time)return false;m[k]=G.time+t;return true};
const count=(k,n)=>{const m=mem();m['#'+k]=(m['#'+k]||0)+1;if(m['#'+k]<n)return false;m['#'+k]=0;return true};
const word=(a,t,c=0xffd27a,s=17)=>fx.num(a.x,(a.height||2)+.6,a.z,t,{c,size:s,t:.9});
/* run fn every simulation step while the hero has the mechanic; call from a tick hook, it keeps itself alive */
const live={};const loop=(id,fn,cond=()=>mx(id))=>{if(Math.abs(G.time-(live[id]??-9))<.15)return;let last=live[id]=G.time;const up=()=>{if(!G.P||!cond())return;const dt=Math.min(.05,G.time-last);last=live[id]=G.time;if(G.P.alive)fn(dt,G.P);G.later(0,up)};G.later(0,up)};
const H=(x,z)=>G.level.height(x,z);
const awake=(P,r)=>G.near(P.x,P.z,r).filter(f=>f.awake);
const bolt=(x,z,r,m,o={})=>{const k=Math.min(1,r/2.5);fx.beam({ax:x+R(-1.2,1.2),ay:9,az:z-2.5+R(-1,1),bx:x,by:.1,bz:z,c:0xffe04a,jag:.8,t:.22,w:.05+.09*k});fx.boom(x,z,r*.8,'storm',{sh:.16,sc:0});sfx('zap',{x,z});return blast(x,z,r,m,'storm',{st:{shock:1},...o})};
const starfall=(x,z,r,m)=>{fx.beam({ax:x+4,ay:14,az:z-3,bx:x,by:.2,bz:z,c:0xff8a3a,w:.7,t:.34});G.later(.22,()=>{fx.boom(x,z,r,'fire',{sh:.45});sfx('boom',{x,z});blast(x,z,r,m,'fire',{st:{burn:1},kb:3})})};
const spikes=(x,z,r,c)=>{for(let i=0;i<14;i++){const a=i/14*TAU,d=R(.4,r);fx.burst({x:x+Math.sin(a)*d,y:.2,z:z+Math.cos(a)*d,n:1,tex:TEX.shard,c,s:[.9,.3],life:[.3,.6],spd:[0,.6],up:[2,4],grav:7,rot:0})}};
/* chain through foes from the hero */
const chain=(from,n,m,rng=7)=>{const seen=new Set();let a=from,k=0;const go=()=>{const f=G.nearest(a.x,a.z,rng,seen);if(!f)return;seen.add(f);fx.beam({ax:a.x,az:a.z,bx:f.x,bz:f.z,c:0xffe04a,jag:.8,t:.22,w:.15});a={x:f.x,z:f.z};one(f,m,'storm',{st:{shock:1}});sfx('zap',f);if(++k<n)G.later(.05,go)};go()};
/* ===== wisps: small spirits that orbit the hero and spit fire. mem().w = temporary ones [{t}] ===== */
const wispN=()=>(mx('t_lantern')?1:0)+(mx('k_light')?4:0)+(mx('a_comm')?2:0);
export const wisps=()=>G.P?wispN()+(mem().w||[]).length:0;
const lightWisp=(t,cap)=>{const w=mem().w||(mem().w=[]);if(w.length>=cap)w.shift();w.push({t});sfx('soul',G.P)};
const wispTick=()=>{if(!wisps())return;const W=mem().ws||(mem().ws=[]);loop('wisps',(dt,P)=>{const m=mem(),tmp=m.w||[],n=wispN()+tmp.length;for(let i=tmp.length;i--;)if((tmp[i].t-=dt)<=0)tmp.splice(i,1);const war=mx('a_comm')?2:0;
  for(let i=0;i<n;i++){const w=W[i]||(W[i]={c:R(.3,1.2)}),a=G.time*1.5+i/n*TAU,x=P.x+Math.sin(a)*1.55,z=P.z+Math.cos(a)*1.55,y=H(P.x,P.z)+1.75+Math.sin(G.time*3+i*1.7)*.18,c=i<war?0xffb468:0xff7a2a;
   fx.im(x,y,z,.95,TEX.glow,c,.8,1.5);fx.im(x,y,z,.42,TEX.star,0xfff0c8,1,2,G.time*2+i);if(Math.random()<dt*9)fx.burst({x,y:y-H(x,z),z,n:1,tex:TEX.flame,c:[0xffc060,c],s:[.32,.04],life:[.25,.5],spd:[0,.2],up:[.3,.9]});
   w.c-=dt*(mx('k_light')?2:1);if(w.c<=0){const f=G.nearest(x,z,8.5);if(f&&f.awake){w.c=R(1.05,1.35);shoot({x,z,y:1.6,ang:angTo({x,z},f),spd:13,r:.35,life:1,homing:7,el:'fire',team:'p',tgt:f,fx:{s:.5,light:0},hit:{m:.6,ally:1,kb:.4,quiet:1,tags:['proj']}});sfx('wisp',P,.5)}else w.c=.2}}},()=>wisps()>0)};
/* ===== events that have no hook ===== */
on('gold',()=>{if(!mx('t_coin')||!ready('coin',.12))return;const P=G.P,f=G.nearest(P.x,P.z,10);if(!f||!f.awake)return;shoot({x:P.x,z:P.z,ang:angTo(P,f),spd:18,r:.4,life:.8,homing:8,team:'p',tgt:f,fx:{mesh:'coin',ms:1.6,tex:null,c:0xffc24a,w:.14,light:0,spin:14},hit:{...best(),m:.7,proc:1,tags:['proj'],kb:.5}})});
on('react',(k,t)=>{const P=G.P;if(mx('t_alch')){P.gain(8);for(const id in P.cds)P.cds[id]-=1;fx.burst({x:P.x,y:1,z:P.z,n:6,tex:TEX.star,c:[0xbfe8ff,0x4aa0ff],s:[.4,.05],life:[.4,.7],spd:[.5,1.5],up:[1,3]})}
 if(k==='shatter'){const x=t.x,z=t.z;if(mx('t_deep'))G.later(.05,()=>{fx.ring({x,z,r:4,c:0x7fd4ff,t:.4});blast(x,z,4,.3,'frost',{st:{chill:2.4},quiet:1})});
  if(mx('a_brit'))G.later(.05,()=>{for(let i=0;i<3;i++)shoot({x,z,ang:i/3*TAU+R(0,1),spd:15,r:.4,life:1.1,homing:6,homeAt:.18,el:'frost',team:'p',fx:{tex:TEX.shard,s:.8,rot:0,light:0},hit:{...best(),m:.9,proc:1,tags:['proj'],st:{chill:1}}})})}});
/* ===== notables ===== */
mech({
 /* The Sword */
 t_third:{swing(q){const P=G.P;if(!q.st.big||q.st.echo)return;const st={...q.st,big:0,echo:1,m:q.st.m*.7};G.later(.17,()=>{if(P.alive&&P.act?.k!=='dodge'&&P.act?.k!=='dev')P.strike({st,ang:q.ang,tgt:P.tgt})})}},
 t_toll:{broke(f){const x=f.x,z=f.z;G.later(.12,()=>{fx.boom(x,z,6,'ember',{sh:.7});fx.ring({x,z,r:6.5,c:0xffd9a0,t:.5});blast(x,z,6,2.5,'phys',{skip:f,st:{stun:1.5},kb:4})})}},
 t_exec:{hit(h){const t=h.tgt;if(!own(h)||!t.alive||t.boss||t.faltering||t.hp<=0||t.hp>t.maxHp*(t.elite?.08:.15))return;word(t,'Executed',0xffe0b0);fx.slash({x:t.x,z:t.z,y:1.2,ang:R(0,TAU),r:1.8,arc:3,c:0xff5030,c2:0xffffff,t:.26,tilt:R(-.6,.6)});hit(t,{m:0,flat:t.hp*12+1,el:'phys',tags:[],proc:1,crit:false,kb:2})}},
 t_wake:{kill(f,n,h){if(h&&!h.dot&&h.tags?.includes('melee'))mem().wake=1},swing(q){const m=mem();if(!m.wake)return;m.wake=0;q.h.m*=1.6;fx.burst({x:q.x+Math.sin(q.ang),y:1.1,z:q.z+Math.cos(q.ang),n:10,tex:TEX.glow,c:[0xff4030,0x700808],s:[.4,.05],life:[.3,.6],spd:[3,7],up:[0,3],dir:q.ang,arc:2,grav:8,k:1.5})}},
 t_grudge:{pre(h){if(!h.basic||!own(h))return;const t=h.tgt;h.inc+=6*(t.tGr||0);t.tGr=Math.min(10,(t.tGr||0)+1)}},
 /* The Tortoise */
 t_briar:{hurt(){const P=G.P;if(!ready('briar',.5))return;spikes(P.x,P.z,3,[0xa8c080,0x3a4a28]);fx.ring({x:P.x,z:P.z,r:3.2,c:0x9ab070,t:.3});blast(P.x,P.z,3,1.2,'phys',{st:{bleed:1},kb:2})}},
 t_wall:{block(){const P=G.P;shield(.08);fx.ring({x:P.x,z:P.z,r:1.8,c:0xbfd0e8,t:.3})}},
 t_riposte:{block(){mem().rip=G.time+3},perfect(){mem().rip=G.time+3},pre(h){if(!own(h)||!(mem().rip>G.time))return;mem().rip=0;h.crit=true;h.more*=2;word(h.tgt,'Riposte',0xfff0c0)}},
 t_rampart:{low(P){if(!ready('ramp',40))return;shield(.4,12);fx.boom(P.x,P.z,4.5,'holy',{sh:.5,sc:0});spikes(P.x,P.z,2.4,[0xb0a898,0x403830]);for(const f of G.near(P.x,P.z,5))f.boss||f.push(angTo(P,f),16);word(P,'Last Rampart',0xe8d8b0,20);sfx('slam',P)}},
 t_slow:{take(h,n,P){if(h.dot||h.debt)return;const m=mem(),d=h.dmg*.4;h.dmg-=d;m.debt=(m.debt||0)+d;m.debtR=m.debt/4},tick(dt){const m=mem(),P=G.P;if(!(m.debt>0))return;const d=Math.min(m.debt,m.debtR*dt);m.debt-=d;P.takeDmg(d,{dot:1,debt:1})}},
 /* The Maw */
 t_messy:{devour(f){const x=f.x,z=f.z;G.later(.06,()=>{fx.boom(x,z,5,'fire',{sh:.5});blast(x,z,5,3,'fire',{st:{burn:1},kb:4,skip:f})})}},
 t_dread:{devour(f){for(const g of G.near(f.x,f.z,9,f)){addStatus(g,'fear',2.5,0,G.P);addStatus(g,'weak',5,0,G.P)}fx.ring({x:f.x,z:f.z,r:8,c:0x9a60ff,t:.6})}},
 t_left:{devour(){const P=G.P;for(const id in P.cds)P.cds[id]=0;word(P,'Ready',0x9ad8ff)}},
 t_fuse:{kill(){G.P.lengthen(1)}},
 t_glut:{devour(){const P=G.P,b=P.buffs.feast;if(!b)return;b.t=b.T=20;b.s={dmg:6,atkSpd:3,moveSpd:2};P.dirty=1}},
 /* The Crown */
 t_coin:{},t_alch:{}, // both live in the events above
 t_shake:{crit(h){const t=h.tgt;if(!own(h)||t.noLoot||!chance(.15))return;const l=G.area?.lv||S.lv;drop({x:t.x,z:t.z,gold:Math.max(1,Math.round((4+l*1.5)*Math.pow(1.03,l)*.5*(1+(G.P.s.gold||0)/100)))});sfx('coin',t,.6)}},
 t_purse:{pre(h){if(!h.ally)h.inc+=5*String(Math.max(0,S.gold|0)).length}},
 t_finder:{kill(f){if(f.elite&&!f.noLoot)drop({x:f.x,z:f.z,item:genItem({lv:clamp(f.lv,1,100),mf:(G.P.s.mf||0)+100})})}},
 t_toast:{potion(P){P.buff('toast',8,{dmg:30,atkSpd:15,moveSpd:15},{icon:'beer-stein',name:'Strong Stuff'})}},
 /* The Wolf */
 t_lantern:{tick:wispTick},
 t_proc:{kill(){lightWisp(10,4)},tick:wispTick},
 t_meal:{devour(){lightWisp(15,6);for(const a of G.allies)if(a.alive&&a.maxHp)a.hp=Math.min(a.maxHp,a.hp+a.maxHp*.25)},tick:wispTick},
 t_pack:{pre(h){const t=h.tgt;if(h.ally){if(G.time-(t.tOwn??-9)<3)h.more*=1.25;t.tAlly=G.time}else{if(G.time-(t.tAlly??-9)<3)h.more*=1.25;t.tOwn=G.time}}},
 t_shared:{hit(h){if(h.ally)heal(.006)}},
 t_howl:{broke(){howl()},kill(f){if(big(f))howl()}},
 /* The Thunderbird */
 t_fork:{hit(h){if(own(h)&&h.el==='storm')G.P.gain(1)}},
 t_sky:{cast(sk,n,x){if(!count('sky',4))return;const t=x?.tgt||G.nearest(G.P.x,G.P.z,10);if(t)G.later(.28,()=>bolt(t.x,t.z,2.5,3.5))}},
 t_stat:{tick(dt){const P=G.P,m=mem();if(m.run>=15){if(chance(.7))fx.burst({x:P.x,y:1.1,z:P.z,n:2,tex:TEX.spark,c:[0xffffff,0xffe04a],s:[.5,.1],life:[.12,.25],spd:[1,3],up:[0,2],rad:.4,dy:.6});return}m.run=(m.run||0)+Math.min(9,Math.hypot(P.vx,P.vz))*dt;if(m.run>=15){word(P,'Charged',0xffe86a);sfx('zap',P,.6)}},hit(h){const m=mem();if(!own(h)||!(m.run>=15))return;m.run=0;chain(G.P,5,2)}},
 t_live:{dodge(P){zone({x:P.x,z:P.z,r:1.9*P.s.aoeM,t:3,every:.4,el:'storm',light:0,tex:TEX.twirl,spin:4,hit:{...best(),m:.28,tags:['area'],proc:1,st:{shock:.6}},fx:(z,dt)=>{if(Math.random()<dt*14){const a=R(0,TAU),b=a+R(1,3);fx.beam({ax:z.x+Math.sin(a)*z.r,az:z.z+Math.cos(a)*z.r,bx:z.x+Math.sin(b)*z.r,bz:z.z+Math.cos(b)*z.r,ay:.2,by:.3,c:0xffe04a,jag:.5,t:.12,w:.07})}}})}},
 t_cond:{kill(f){if(!has(f,'shock'))return;const p=f.st.shock.pow,P=G.P;P.gain(8);for(const g of G.near(f.x,f.z,7,f).slice(0,3)){fx.beam({ax:f.x,az:f.z,bx:g.x,bz:g.z,c:0xffe04a,jag:.7,t:.22,w:.12});addStatus(g,'shock',4,p,P)}}},
 /* The Pyre */
 t_kindle:{kill(f){if(!has(f,'burn'))return;const x=f.x,z=f.z;G.later(.1,()=>{fx.boom(x,z,3,'fire',{sh:.25});sfx('boom',{x,z},.8);blast(x,z,3,1.8,'fire',{st:{burn:1},kb:2})})}},
 t_back:{hit(h){const t=h.tgt,b=t.st.burn;if(!own(h)||!t.alive||h.el==='fire'||h.el==='frost'||!has(t,'burn')||t.tBd>G.time)return;t.tBd=G.time+.4;const d=b.pow*Math.min(b.t,8)*1.5;clearStatus(t,'burn');fx.boom(t.x,t.z,1.6,'fire',{sh:.15,sc:0});word(t,'Backdraft',0xffa040);hit(t,{m:0,flat:d,el:'fire',tags:[],proc:1,crit:false,kb:0})}},
 t_walk:{tick(){const P=G.P;if(Math.hypot(P.vx,P.vz)<2.5||!awake(P,14).length||!ready('walk',.35))return;zone({x:P.x,z:P.z,r:1.15*P.s.aoeM,t:2.6,every:.5,el:'fire',light:0,decal:0,hit:{...best(),m:.25,tags:['area'],proc:1,st:{burn:[.3,.5]}},fx:(z,dt)=>{if(Math.random()<dt*13)fx.burst({x:z.x+R(-.8,.8),y:.25,z:z.z+R(-.8,.8),n:1,tex:TEX.flame,c:[0xffb040,0xff2a00],s:[.8,.1],life:[.3,.6],spd:[0,.3],up:[.8,2]})}})}},
 t_star:{hit(h){if(own(h)&&count('star',20))starfall(h.tgt.x,h.tgt.z,3.5,3.5)}},
 t_cloak:{tick(){const P=G.P;if(!ready('cloak',.5))return;for(const f of awake(P,3.5))addStatus(f,'burn',2.5,dps('fire',.16)*(1+(P.s.burnP||0)/100),P);if(chance(.8))fx.burst({x:P.x,y:.3,z:P.z,n:3,tex:TEX.glow,c:[0xff8a3a,0x401008],s:[.25,.04],life:[.6,1.1],spd:[.3,1],up:[.4,1.4],rad:3,k:1.6})}},
 /* The Winter Stag */
 t_deep:{},
 t_comf:{status(o){if(o.id!=='freeze')return;const P=G.P;shield(.06);fx.burst({x:P.x,y:1,z:P.z,n:6,tex:TEX.flake,c:[0xffffff,0x7fd4ff],s:[.35,.1],life:[.4,.7],spd:[.5,1.5],up:[.5,1.5],rad:.5})}},
 t_reply:{perfect(f){if(!f||!f.alive||dist(f,G.P)>14)return;addStatus(f,'freeze',f.elite?1:2.2,0,G.P);fx.beam({ax:G.P.x,az:G.P.z,bx:f.x,bz:f.z,c:0x7fd4ff,w:.12,t:.2})}},
 t_night:{status(o){if(o.id==='freeze')o.t*=1.7},hurt(o){if(o.src?.st&&(has(o.src,'chill')||has(o.src,'freeze')))o.dmg*=.8}},
 t_icicle:{cast(){const m=mem();m.ice=Math.min(5,(m.ice||0)+1)},tick(){if(mem().ice)loop('icicle',(dt,P)=>{const n=mem().ice||0;for(let i=0;i<n;i++){const a=-G.time*1.1+i/n*TAU,x=P.x+Math.sin(a)*1.15,z=P.z+Math.cos(a)*1.15,y=H(P.x,P.z)+2.05;fx.im(x,y,z,.95,TEX.shard,0xbfeaff,1,1.5,0);fx.im(x,y,z,.7,TEX.glow,0x58c4ff,.45)}},()=>mx('t_icicle')&&mem().ice>0)},
  swing(q){const m=mem(),n=m.ice||0,P=G.P;if(!n)return;m.ice=0;for(let i=0;i<n;i++)G.later(i*.05,()=>shoot({x:P.x+R(-.7,.7),z:P.z+R(-.7,.7),y:1.9,ang:q.ang+R(-.35,.35),spd:21,r:.4,life:.7,homing:6,el:'frost',team:'p',tgt:P.tgt,fx:{tex:TEX.shard,s:.95,rot:0,light:0},hit:{...best(),m:.7,proc:1,tags:['proj'],st:{chill:1}}}))}},
 /* The Raven */
 t_behind:{pre(h){if(own(h)&&Math.abs(angDiff(h.tgt.ang,angTo(h.tgt,G.P)))>1.95)h.critC=(h.critC||0)+.4}},
 t_cut:{pre(h){if(!own(h)||h.tgt.tCut)return;h.tgt.tCut=1;if(h.crit===undefined)h.crit=true}},
 t_omen:{crit(h){const t=h.tgt;if(!own(h)||!t.alive||t.tOm>G.time)return;t.tOm=G.time+5;const s=addStatus(t,'doom',3,0,G.P);if(s)s.pow=-.25; // 30% instead of 55
  fx.burst({x:t.x,y:t.height+.4,z:t.z,n:1,tex:TEX.symbol,c:[0xd0a0ff,0x5010a0],s:[.9,1.3],life:[.7,.7],spd:[0,0],up:[.2,.3],rot:0,k:1.6})}},
 t_crows:{crit(h){if(!own(h)||!ready('crow',.2))return;const P=G.P;shoot({x:P.x,z:P.z,y:1.7,ang:P.ang+pick([-1,1])*R(.7,1.4),spd:15,r:.45,life:1.3,homing:6,homeAt:.15,el:'shadow',team:'p',fx:{tex:TEX.leaf,s:.95,c:0x7a2aff,c2:0x2a1040,w:.26,light:0,rot:5},hit:{...best(),m:.6,proc:1,tags:['proj'],kb:.3}})}},
 t_van:{kill(f,n,h){if(!h?.crit||!ready('van',3))return;const P=G.P;P.iframe=Math.max(P.iframe,.9);P.buff('vanish',2,{moveSpd:30});fx.burst({x:P.x,y:1,z:P.z,n:16,tex:TEX.smoke,c:[0x8a5ad8,0x0a0412],s:[.8,1.7],life:[.4,.8],spd:[.5,2],add:0,a:.6})}},
 /* The Hare */
 t_slip:{dodge(P){P.buff('slip',3,{atkSpd:25,castSpd:25},{icon:'fast-forward-button',name:'Slipstream'})}},
 t_gift:{dodge(P){if(mx('k_mount'))return;const x=P.x,z=P.z;G.later(.32,()=>{const b={x:P.x,z:P.z},len=Math.hypot(b.x-x,b.z-z);if(len<.6)return;const ang=angTo({x,z},b);fx.beam({ax:x,az:z,bx:b.x,bz:b.z,ay:.9,by:.9,c:0xffd0a8,w:.4,t:.24});area(P,{...best(),shape:'line',x,z,ang,len:len+.6,w:2.2,m:1.6,el:'phys',tags:['area'],proc:1,st:{bleed:1},kb:1});sfx('swing',P)})}},
 t_blur:{perfect(){const P=G.P;P.dodges=Math.min(P.dodgeMax,P.dodges+1);for(const f of G.near(P.x,P.z,8))addStatus(f,'slow',2,60,P);G.slow(.28,.45);fx.ring({x:P.x,z:P.z,r:8,c:0xbfe8e0,t:.5})}},
 t_wind:{perfect:()=>breeze(),evade:()=>breeze()},
 /* The Serpent */
 t_venom:{swing(q){addSt(q,'poison',1)}},
 t_wound:{swing(q){if(q.st.big)addSt(q,'bleed',2.2)},hit(h){if(own(h)&&h.basic&&has(h.tgt,'bleed')&&ready('wnd',.2))heal(.01)}},
 t_contag:{kill(f){if(!has(f,'poison'))return;const p=f.st.poison,P=G.P,pow=p.pow,n=Math.ceil(p.n/2);cloud(f.x,f.z,3.2);for(const g of G.near(f.x,f.z,5,f))addStatus(g,'poison',5,pow,P,n)}},
 t_rot:{tick(){if(!ready('rot',.5))return;for(const f of G.near(G.P.x,G.P.z,16))if(has(f,'poison')&&f.st.poison.n>=8){addStatus(f,'weak',1.2,0,G.P);addStatus(f,'slow',1.2,30,G.P)}}},
 t_leech:{tick(){if(!ready('leech',.5))return;const P=G.P;let n=0;for(const f of G.near(P.x,P.z,12))if(has(f,'poison')||has(f,'bleed')||has(f,'burn'))n++;if(n)heal(.0035*Math.min(5,n))}},
 t_quick:{perfect:f=>venomous(f),evade:o=>venomous(o.src)},
 t_barb:{crit(h){if(own(h)&&h.tags.includes('proj')&&h.tgt.alive)addStatus(h.tgt,'bleed',5,h.dealt*.15*(1+(G.P.s.bleedP||0)/100),G.P)}},
 /* The Bow */
 t_far:{pre(h){if(own(h))h.inc+=clamp((dist(G.P,h.tgt)-2)*6,0,50)}},
 t_volley:{dodge(P){const a0=P.ang;for(let i=0;i<6;i++)shoot({x:P.x,z:P.z,ang:a0+i/6*TAU,spd:19,r:.38,life:.6,homing:2.5,el:'phys',team:'p',pierce:P.s.pierce||0,chain:P.s.chain||0,fx:{s:.6,tex:TEX.spark2,c:0xffb070,c2:0xffffff,light:0},hit:{...best(),m:.7,proc:1,tags:['proj'],kb:1}});sfx('bow',P)}},
 /* roads */
 t_weave:{cast(){mem().blade=1},pre(h){if(!own(h))return;const m=mem();if(h.basic&&(m.blade||m.bladeT>G.time)){if(m.blade){m.blade=0;m.bladeT=G.time+.05}h.more*=1.6;m.spell=1}else if(h.basic)m.spell=1;else if(h.sk&&(m.spell||m.spellT>G.time)){if(m.spell){m.spell=0;m.spellT=G.time+.3}h.more*=1.25}}},
 t_ground:{pre(h){if(!h.ally&&crowd())h.more*=1.2},hurt(o){if(crowd())o.dmg*=.8}},
 t_heart:{pre(h){if(!h.ally)h.inc+=(G.P.form>0?100:G.P.hunger)/4}}});
let cr=0,crT=-1;const crowd=()=>{if(crT!==G.time){crT=G.time;cr=G.near(G.P.x,G.P.z,5).length}return cr>=3};
const howl=()=>{if(!ready('howl',1))return;const P=G.P;P.buff('howl',10,{dmg:25,atkSpd:20,minion:50},{icon:'wolf-howl',name:'The Howl'});fx.ring({x:P.x,z:P.z,r:7,c:0xa3b8dc,t:.7});sfx('howl',P)};
const breeze=()=>{const P=G.P;heal(.02);P.buff('breeze',6,{dmg:6,atkSpd:3},{max:6,icon:'wind-slap',name:'Second Wind'})};
const addSt=(q,k,v)=>{const s=q.h.st={...(q.h.st||{})},o=s[k];s[k]=typeof o==='number'?o+v:v};
const venomous=f=>{if(f&&f.alive&&f.st)addStatus(f,'poison',5,dps('poison',.05)*(1+(G.P.s.poisonP||0)/100),G.P,4)};
const cloud=(x,z,r)=>zone({x,z,r:r*G.P.s.aoeM,t:3,every:.5,el:'poison',light:0,tex:TEX.smoke2,spin:.4,hit:{...best(),m:.14,tags:['area'],proc:1,st:{poison:1}},fx:(q,dt)=>{if(Math.random()<dt*16)fx.burst({x:q.x+R(-1,1)*q.r*.7,y:.6,z:q.z+R(-1,1)*q.r*.7,n:1,tex:TEX.smoke,c:[0x8fd04a,0x1c3008],s:[.9,1.9],life:[.6,1.1],spd:[.1,.4],up:[.2,.6],add:0,a:.42})}});
/* ===== keystones ===== */
mech({
 k_titan:{final(s){s.critC=0},pre(h){if(!own(h))return;h.crit=false;h.stag*=2;h.more*=1.35}},
 k_thicket:{final(s){s.thorns=(s.thorns||0)*3},pre(h){if(own(h))h.more*=.6},hurt(o){const P=G.P;if(!ready('thick',.25))return;spikes(P.x,P.z,3,[0x9ab868,0x2a3818]);area(P,{x:P.x,z:P.z,r:3,m:0,flat:(P.s.thorns||0)*(1+(P.s.dmg||0)/200),el:'phys',tags:['thorns'],proc:1,kb:1,skip:o.src})}},
 k_mount:{dodge(P){if(P.trailRb){P.trailRb.end();P.trailRb=null}P.iframe=0;P.act={k:'brace',t:0,T:.45,done:0};P.A.stopShot(0);P.A.shot(P.A.has('Blocking')?'Blocking':P.A.has('Block')?'Block':'Hit_A',{dur:.7,fade:.05});mem().brace=G.time+1.2;fx.ring({x:P.x,z:P.z,r:2,c:0xc8b8a0,t:.35});fx.burst({x:P.x,y:.2,z:P.z,n:10,tex:TEX.dirt,c:[0x9a8a78,0x403830],s:[.5,.9],life:[.4,.7],spd:[1,4],up:[1,3],grav:9,add:0})},
  hurt(o){if(!(mem().brace>G.time))return;o.dmg*=.2;sfx('clang',G.P);const f=o.src;if(f?.alive&&f.push&&dist(f,G.P)<6){f.boss||(f.stun=Math.max(f.stun,f.elite?.7:1.6));f.push(angTo(G.P,f),f.boss?0:6);if(f.stagMax&&!f.broken){f.stag=(f.stag||0)+5;if(f.stag>=f.stagMax)f.breakGuard()}}}},
 k_ravenous:{final(s){s.regen=0;s.leech=0;s.potP=-100},hit(h){const t=h.tgt;if(!t.alive||t.boss||t.faltered||t.faltering||t.d?.noFalter||G.P.beast||t.hp<=0||t.hp>t.maxHp*(t.elite?.2:.35))return;t.faltered=1;t.cancel();t.falter();sfx('falter',t)}},
 k_ever:{tick(dt){const P=G.P;if(P.alive&&!G.scripted&&!G.safe)P.feed(4*dt,1)}},
 k_merc:{take(h,n,P){if(h.dot)return;const c=Math.ceil(h.dmg*.5/pool()*100*(1+S.lv*.3));if(S.gold>=c){S.gold-=c;h.dmg*=.5;fx.burst({x:P.x,y:1.2,z:P.z,n:7,tex:TEX.star,c:[0xffe08a,0xc88a20],s:[.4,.1],life:[.4,.8],spd:[2,5],up:[2,5],grav:12});sfx('coin',P,.6)}else h.dmg*=1.4}},
 k_lone:{pre(h){if(!h.ally)h.more*=alone()?1.35:.8},hurt(o){if(alone())o.dmg*=.85}},
 k_light:{tick:wispTick,pre(h){if(own(h))h.more*=.7}},
 k_blade:{swing(q){const P=G.P,s=P.s,c=s.maxMp*.05;if(P.mp<c){q.h.m*=.6;return}P.mp-=c;q.h.m*=1.15;q.h.base=s.spellB;q.h.inc=(q.h.inc||0)+(s.spell||0)-(s.attack||0);fx.burst({x:q.x+Math.sin(q.ang)*1.4,y:1.1,z:q.z+Math.cos(q.ang)*1.4,n:7,tex:[TEX.star,TEX.glow],c:[0xd0f0ff,0x4aa8e8],s:[.5,.05],life:[.25,.5],spd:[2,5],up:[0,2],dir:q.ang,arc:1.8,k:1.6})}},
 k_eye:{final(s){s.mreg=0},tick(){const P=G.P;if(!ready('eye',1))return;const l=awake(P,9.5);if(!l.length)return;const f=pick(l);bolt(f.x,f.z,1.6,1.4);P.gain(4)}},
 k_candle:{pre(h){if(own(h))h.more*=.7},tick(){for(const f of G.foes)if(f.alive&&has(f,'burn'))f.st.burn.t=Math.max(f.st.burn.t,4)}},
 k_mind:{final(s){s.maxMp=Math.round(s.maxMp+s.maxHp*.8);s.mreg+=s.regen;s.maxHp=1;s.regen=0},tick(dt){const P=G.P;if(P.shield>0&&P.shieldT<=0)P.shield=Math.max(0,P.shield-P.s.maxMp*.2*dt)},take(h,n,P){if(P.god||P.shield>=h.dmg)return;if(P.shield>0){h.dmg-=P.shield;P.shield=0}P.lastHurt=G.time;const a=Math.min(P.mp,h.dmg);P.mp-=a;h.dmg-=a;if(!h.dot&&S.opt.num)fx.num(P.x,2.3,P.z,Math.ceil(a),{c:0x7ab8ff,size:17});if(h.dmg<1)h.dmg=0},hit(h){const P=G.P;if(own(h)&&P.s.leech)P.gain(Math.min(h.dealt,h.tgt.maxHp)*P.s.leech/100)},devour(f){G.P.gain(G.P.s.maxMp*(f.elite?.25:.12))},potion(P){P.gain(P.s.maxMp*.2)}},
 k_all:{pre(h){if(!own(h))return;if(h.crit===undefined)h.crit=Math.random()<G.P.s.critC+(h.critC||0);h.more*=h.crit?1.4:.5}},
 k_feather:{final(s){s.armorT=0;s.mit=0;s.dmg=(s.dmg||0)+Math.max(0,s.moveSpd||0)*2}},
 k_rest:{dodge(P){P.dodges=P.dodgeMax;P.dodgeT=0;if(mx('k_mind')){P.mp=Math.max(0,P.mp-P.s.maxMp*.07);return}P.hp=Math.max(1,P.hp-P.maxHp*.07);fx.burst({x:P.x,y:.8,z:P.z,n:5,tex:TEX.glow,c:[0xe04030,0x500808],s:[.25,.04],life:[.3,.6],spd:[1,3],up:[1,3],grav:10,add:0})}},
 k_blood:{final(s){s.mpCost=-100},cast(sk){const P=G.P;if(P.form>0||!sk.mp)return;P.hp=Math.max(1,P.hp-P.maxHp*sk.mp*.004);fx.burst({x:P.x,y:1.2,z:P.z,n:6,tex:TEX.glow,c:[0xff4038,0x600808],s:[.28,.04],life:[.3,.6],spd:[1,3],up:[1,3],grav:9,add:0})},pre(h){if(own(h)&&h.sk)h.more*=1.3}},
 k_rotk:{pre(h){if(!own(h))return;h.more*=.5;mem().rk=1},hit(h){mem().rk=0},status(o){if(o.id==='burn'||o.id==='bleed'||o.id==='poison')o.pow*=mem().rk?4.4:2.2}},
 k_splin:{pre(h){if(own(h)&&h.tags.includes('proj'))h.more*=.55}},
 k_flurry:{final(s){s.aspd*=1.6;s.cspd*=1.4;s.cd/=1.4},pre(h){if(own(h))h.more*=.65}},
 k_patient:{attack(P){const m=mem();m.patR=G.time-(m.patT??-9)>=1;if(m.patR)P.combo=P.wc.steps.length-1},
  swing(q){const m=mem();if(q.st.echo)return;q.h.m*=m.patR?2:.6;if(m.patR){fx.ring({x:q.x,z:q.z,r:2.6,c:0xffe0a0,t:.3});fx.shake(.15)}m.patR=0;m.patT=G.time;m.patC=0},
  tick(){const m=mem(),P=G.P;if(m.patC||G.safe||G.time-(m.patT??-9)<1||!awake(P,14).length)return;m.patC=1;fx.burst({x:P.x,y:1.5,z:P.z,n:8,tex:TEX.star,c:[0xffffff,0xffc860],s:[.45,.05],life:[.25,.5],spd:[.6,2.2],up:[.4,1.6],k:1.6});sfx('tone3',P,.5)}},
 k_still:{tick(dt){const P=G.P,m=mem();m.still=Math.hypot(P.vx,P.vz)<1?(m.still||0)+dt:0;if(m.still>=.5&&chance(.6))fx.burst({x:P.x,y:.1,z:P.z,n:1,tex:TEX.dirt,c:[0xb0a090,0x504840],s:[.3,.12],life:[.7,1.2],spd:[0,.2],up:[.6,1.3],rad:1.1,add:0,a:.7})},pre(h){if(own(h))h.more*=(mem().still||0)>=.5?1.45:.75},hurt(o){if((mem().still||0)>=.5)o.dmg*=.8}}});
const alone=()=>!wisps()&&!G.allies.some(a=>a.alive);
/* ===== ascendancies. a_<ascendancy> is the look everyone who chose it gets ===== */
const aura=(tint,p)=>({tick(){const P=G.P;if(!P.A)return;if(!P.beast)P.A.mat.u.uGlow.value.setRGB(...tint);p(P)}});
mech({
 a_pyrelord:aura([.075,.022,.004],P=>{fx.burst({x:P.x,y:.15,z:P.z,n:1,tex:TEX.flame,c:[0xffb040,0xff3a00],s:[.55,.06],life:[.4,.7],spd:[.1,.4],up:[.8,1.8],rad:.6,k:1.3});if(chance(.5))fx.burst({x:P.x,y:1.4,z:P.z,n:1,tex:TEX.glow,c:[0xffd080,0xff4a00],s:[.13,.02],life:[.9,1.5],spd:[.2,.6],up:[.8,1.8],rad:.6,k:2.4})}),
 a_winterborn:aura([.01,.034,.06],P=>{fx.burst({x:P.x,y:1.1,z:P.z,n:1,tex:TEX.flake,c:[0xffffff,0x8fd8ff],s:[.26,.08],life:[.8,1.4],spd:[.1,.5],up:[-.5,.2],rad:.8,dy:.8,spin:2});if(chance(.4))fx.burst({x:P.x,y:.15,z:P.z,n:1,tex:TEX.smoke,c:[0xbfe4f4,0x304050],s:[.6,1.2],life:[.7,1.1],spd:[.1,.4],up:[.05,.2],rad:.7,add:0,a:.22})}),
 a_nightblade:aura([.028,.006,.06],P=>{fx.burst({x:P.x,y:.5,z:P.z,n:1,tex:TEX.smoke,c:[0x7a48c8,0x0a0412],s:[.5,1.1],life:[.5,.9],spd:[.1,.4],up:[.2,.7],rad:.5,dy:.4,add:0,a:.42});if(chance(.3))fx.burst({x:P.x,y:1.2,z:P.z,n:1,tex:TEX.leaf,c:[0x6a3ab0,0x140820],s:[.3,.1],life:[.7,1.1],spd:[.3,.8],up:[-.4,.6],rad:.5,spin:3,add:0,a:.8})}),
 a_stormherald:aura([.05,.044,.012],P=>{if(chance(.55)){const a=R(0,TAU),b=a+R(1.5,4);fx.beam({ax:P.x+Math.sin(a)*.6,ay:R(.3,1.9),az:P.z+Math.cos(a)*.6,bx:P.x+Math.sin(b)*.6,by:R(.3,1.9),bz:P.z+Math.cos(b)*.6,c:0xffe04a,jag:.28,t:.12,w:.045})}}),
 a_plaguebringer:aura([.02,.045,.006],P=>{fx.burst({x:P.x,y:.4,z:P.z,n:1,tex:TEX.smoke,c:[0x84c848,0x18280a],s:[.5,1.2],life:[.7,1.2],spd:[.1,.4],up:[.2,.6],rad:.6,add:0,a:.32});if(chance(.35))fx.burst({x:P.x,y:1.4,z:P.z,n:1,tex:TEX.circle,c:[0xc8ff80,0x4a8a20],s:[.12,.18],life:[.6,1],spd:[.1,.4],up:[.3,.9],rad:.5})}),
 a_warlord:aura([.045,.03,.012],P=>{if(chance(.7))fx.burst({x:P.x,y:.1,z:P.z,n:1,tex:TEX.glow,c:[0xffd890,0xb06a20],s:[.16,.03],life:[.7,1.2],spd:[.1,.4],up:[.6,1.5],rad:.8,k:2});if(chance(.25))fx.burst({x:P.x,y:.1,z:P.z,n:1,tex:TEX.dirt,c:[0xa08868,0x403020],s:[.3,.1],life:[.6,1],spd:[.1,.3],up:[.5,1.1],rad:.9,add:0,a:.7})}),
 /* Pyrelord */
 a_pyre:{tick(){G.P.wel='fire'},swing(q){q.h.el=G.P.beast?q.h.el:'fire';addSt(q,'burn',1)}},
 a_orbit:{tick(){loop('a_orbit',(dt,P)=>{const r=2.3;for(let i=0;i<3;i++){const a=G.time*3.1+i/3*TAU,x=P.x+Math.sin(a)*r,z=P.z+Math.cos(a)*r,y=H(P.x,P.z)+1;fx.im(x,y,z,1.35,TEX.glow,0xff6a1a,.9,1.5);fx.im(x,y,z,.8,TEX.fire,0xffd27a,1,1.7,G.time*6);if(Math.random()<dt*26)fx.burst({x,y:y-H(x,z),z,n:1,tex:TEX.flame,c:[0xffb040,0xff2a00],s:[.5,.05],life:[.2,.45],spd:[0,.3],up:[.2,.8]})}});if(ready('orbit',.5)){const P=G.P;if(G.near(P.x,P.z,3).length)blast(P.x,P.z,3,.7,'fire',{kb:.4,quiet:1})}}},
 a_smoke:{hurt(o){if(o.src?.st&&has(o.src,'burn'))o.dmg*=.75}},
 a_wild:{tick(){if(!ready('wild',1))return;const P=G.P;for(const f of [...G.foes])if(f.alive&&has(f,'burn')&&dist(f,P)<18)for(const g of G.near(f.x,f.z,3.5,f))if(!has(g,'burn')){addStatus(g,'burn',4,f.st.burn.pow,P);fx.beam({ax:f.x,az:f.z,bx:g.x,bz:g.z,ay:.8,by:.8,c:0xff7a2a,w:.12,t:.25})}}},
 a_phoen:{death(o){const m=mem();if(o.save||m.phx>G.time)return;m.phx=G.time+90;o.save=.5;G.later(.05,()=>{const P=G.P;fx.boom(P.x,P.z,6,'fire',{sh:1});blast(P.x,P.z,6,4,'fire',{st:{burn:1.5},kb:6});P.act=null;if(!(P.form>0)){P.hunger=100;P.ascend(1)}})}},
 a_noon:{tick(){const P=G.P;if(!(P.form>0)||!ready('noon',1))return;const l=awake(P,11);if(l.length){const f=pick(l);starfall(f.x,f.z,3,3.5)}}},
 /* Winterborn */
 a_cold:{pre(h){if(!own(h))return;const s=h.st={...(h.st||{})};if(typeof s.chill!=='number')s.chill=.8;else s.chill+=.5}},
 a_spike:{status(o){if(o.id!=='freeze'||!ready('spike',.15))return;const x=o.tgt.x,z=o.tgt.z,t=o.tgt;G.later(.12,()=>{spikes(x,z,3,[0xe8f8ff,0x58c4ff]);fx.ring({x,z,r:3.2,c:0x7fd4ff,t:.35});blast(x,z,3,1.8,'frost',{skip:t,st:{chill:1.4}})})}},
 a_rime:{tick(dt){const P=G.P,w=pool()*.2;if(G.time-(P.lastHurt??-9)<4||P.shield>=w)return;if(P.shield<w*.05)fx.burst({x:P.x,y:1,z:P.z,n:12,tex:TEX.shard,c:[0xffffff,0x7fd4ff],s:[.4,.15],life:[.4,.7],spd:[.5,2],up:[.5,2],rad:.6});P.shield=Math.min(w,P.shield+w*dt*2);P.shieldT=1}},
 a_brit:{pre(h){if(own(h)&&has(h.tgt,'freeze'))h.more*=1.4}},
 a_numb:{hurt(o){if(o.src?.st&&(has(o.src,'chill')||has(o.src,'freeze')))o.dmg*=.75}},
 a_bliz:{tick(){const P=G.P;if(!awake(P,9).length||!ready('bliz',10))return;zone({x:P.x,z:P.z,follow:P,r:5*P.s.aoeM,t:6,every:.5,el:'frost',light:6,tex:TEX.twirl,spin:2.4,hit:{...best(),m:.3,tags:['area'],proc:1,st:{chill:.55}},fx:(z,dt)=>{for(let i=0;i<3;i++)if(Math.random()<dt*22){const a=R(0,TAU),d=R(1.2,z.r);fx.burst({x:z.x+Math.sin(a)*d,y:R(.4,2.6),z:z.z+Math.cos(a)*d,n:1,tex:[TEX.flake,TEX.glow],c:[0xffffff,0x7fd0f8],s:[.42,.1],life:[.35,.7],spd:[4,7],up:[-.8,.3],dir:a+1.6,arc:.4,drag:.6})}}});sfx('freeze',P)}},
 /* Nightblade */
 a_shade:{cast(sk,n,x){if(!ready('shade',1))return;const P=G.P,t=x?.tgt||G.nearest(P.x,P.z,10);if(!t)return;const sx=P.x,sz=P.z;fx.burst({x:sx,y:1,z:sz,n:9,tex:TEX.smoke,c:[0x9a4dff,0x0a0412],s:[.7,1.4],life:[.35,.6],spd:[.3,1.2],add:0,a:.6});G.later(.3,()=>{if(!t.alive)return;const a=angTo({x:sx,z:sz},t);fx.beam({ax:sx,az:sz,bx:t.x,bz:t.z,c:0x8a40ff,w:.3,t:.2});fx.slash({x:t.x-Math.sin(a)*.8,z:t.z-Math.cos(a)*.8,ang:a,r:2.4,arc:3,c:0x9a4dff,c2:0xf0d8ff,t:.28,tilt:R(-.4,.4)});one(t,1.8,'shadow',{kb:2,tags:['melee']});sfx('swing',t)})}},
 a_unseen:{dodge(P){P.buff('unseen',3,{crit:30},{icon:'hidden',name:'Unseen'})}},
 a_drink:{crit(h){if(!own(h)||!ready('drink',.1))return;G.P.gain(3);heal(.01)}},
 a_door:{pre(h){if(own(h)&&h.tgt.hp<h.tgt.maxHp*.3&&h.crit===undefined)h.crit=true}},
 a_dusk:{perfect(f){if(!f||!f.alive||!f.st||dist(f,G.P)>14)return;const P=G.P;fx.beam({ax:P.x,az:P.z,bx:f.x,bz:f.z,c:0x9a4dff,w:.35,t:.22});fx.slash({x:f.x,z:f.z,ang:R(0,TAU),r:2.2,arc:3.2,c:0x9a4dff,c2:0xf0d8ff,t:.28,tilt:R(-.5,.5)});one(f,3,'shadow',{kb:3})}},
 a_ecl:{crit(h){const P=G.P;if(!own(h)||P.buffs.eclipse||!count('ecl',15))return;P.buff('eclipse',5,{crit:100},{icon:'eclipse',name:'Eclipse'});fx.ring({x:P.x,z:P.z,r:9,c:0x7a2aff,t:.8});word(P,'Eclipse',0xd0a8ff,22);sfx('form',P)},tick(){if(G.P.buffs.eclipse)loop('a_ecl',(dt,P)=>{const y=H(P.x,P.z)+3.3;fx.im(P.x,y,P.z,1.3,TEX.disc,0x040108,1,1,0,0,1,0);fx.im(P.x,y,P.z,1.62,TEX.ring,0xd8b0ff,1,2);for(let i=0;i<3;i++)fx.im(P.x,y,P.z,1.95+i*.25+Math.sin(G.time*5+i*2)*.1,TEX.ring,0x8a40ff,.4-i*.1,1.4)},()=>mx('a_ecl')&&!!G.P.buffs.eclipse)},hurt(o){if(G.P.buffs.eclipse&&o.src)o.dmg*=.6}},
 /* Stormherald */
 a_charge:{tick(){G.P.wel='storm'},swing(q){q.h.el=G.P.beast?q.h.el:'storm';addSt(q,'shock',1)}},
 a_fleet:{tick(){const P=G.P;let n=0;for(const f of G.near(P.x,P.z,11))if(has(f,'shock'))n++;n=Math.min(6,n);const m=mem();if(n){if(m.fl!==n||(P.buffs.fleet?.t??0)<.5)P.buff('fleet',2,{atkSpd:5*n,castSpd:5*n},{icon:'lightning-trio',name:'Fleet Thunder'})}m.fl=n}},
 a_rod:{hurt(){const P=G.P;if(!ready('rod',3))return;fx.boom(P.x,P.z,4,'storm',{sh:.4});for(const f of G.near(P.x,P.z,4).slice(0,6))fx.beam({ax:P.x,az:P.z,bx:f.x,bz:f.z,c:0xffe04a,jag:.7,t:.25,w:.14});blast(P.x,P.z,4,2.2,'storm',{st:{shock:1,stun:.7},kb:4})}},
 a_bolt:{swing(q){if(!q.st.big)return;const t=G.P.tgt;if(t?.alive)G.later(.12,()=>bolt(t.x,t.z,2.5,2))}},
 a_chain:{status(o){if(o.id==='shock')o.pow+=.15}},
 a_temp:{tick(){const P=G.P;loop('a_temp',(dt,P)=>{if(Math.random()<dt*12)fx.burst({x:P.x+R(-1.4,1.4),y:4+R(-.3,.4),z:P.z+R(-1,1),n:1,tex:TEX.smoke,c:[0x5a5a70,0x181822],s:[1.6,2.4],life:[.7,1.1],spd:[.1,.4],up:[0,.1],add:0,a:.3})});if(!ready('temp',.8))return;const l=awake(P,9);for(let i=0;i<2&&l.length;i++){const f=l.splice(Math.random()*l.length|0,1)[0];bolt(f.x,f.z,1.3,.8)}}},
 /* Plaguebringer */
 a_carry:{tick(){if(!ready('carry',1))return;const P=G.P;fx.ring({x:P.x,z:P.z,r:4.5,c:0x6fae3a,t:.7,w:.1});for(const f of awake(P,4.5))addStatus(f,'poison',5,dps('poison',.06)*(1+(P.s.poisonP||0)/100),P)}},
 a_host:{hurt(o){const P=G.P;let n=0;for(const f of G.near(P.x,P.z,11))if(has(f,'poison'))n++;o.dmg*=1-Math.min(.32,n*.04)}},
 a_fang:{hit(h){const t=h.tgt;if(!own(h)||!h.basic||!t.alive||!has(t,'poison'))return;const p=t.st.poison;hit(t,{m:0,flat:p.pow*p.n*1.5,el:'poison',tags:[],proc:1,crit:false,kb:0,quiet:1})}},
 a_with:{tick(){if(!ready('with',.5))return;for(const f of G.near(G.P.x,G.P.z,18))if(has(f,'poison')){addStatus(f,'weak',1.2,0,G.P);addStatus(f,'slow',1.2,25,G.P)}}},
 a_boil:{kill(f){if(!has(f,'poison'))return;const x=f.x,z=f.z;G.later(.12,()=>{fx.boom(x,z,3,'poison',{sh:.25});blast(x,z,3,1.7,'poison',{st:{poison:2},kb:2});cloud(x,z,2.8)})}},
 a_zero:{tick(){const P=G.P;if(!ready('zero',6))return;const l=G.near(P.x,P.z,13).filter(f=>has(f,'poison'));if(!l.length){mem().zero=G.time+.5;return}fx.ring({x:P.x,z:P.z,r:11,c:0x9ae04a,t:.8});for(const f of l){const p=f.st.poison,d=p.pow*p.n*Math.min(p.t,5);fx.boom(f.x,f.z,1.6,'poison',{sh:.08,sc:0});hit(f,{m:0,flat:d,el:'poison',tags:[],proc:1,crit:false,kb:1})}}},
 /* Warlord */
 a_banner:{tick(){if(flag&&flag.visible&&G.time-flag.at>.15)flag.visible=false},swing(q){const P=G.P;if(!q.st.big||!ready('ban',10))return;const x=P.x,z=P.z;mem().ban={x,z,t:G.time+8};zone({x,z,r:5.5,t:8,every:1,el:'ember',light:7,tex:TEX.magic,spin:.25,c:0xffb468,fx:q=>flagAt(q),onEnd(){flag.visible=false}});G.later(.18,()=>{fx.boom(x,z,3,'ember',{sh:.35});sfx('slam',P)})},pre(h){if(near5())h.more*=1.3},hurt(o){if(near5())o.dmg*=.8}},
 a_conc:{swing(q){if(q.st.big)addSt(q,'stun',.8)}},
 a_comm:{tick:wispTick,pre(h){if(!h.ally)h.inc+=8*(wisps()+G.allies.filter(a=>a.alive).length)}},
 a_fiss:{swing(q){if(!q.st.big)return;const {x,z,ang}=q;for(let i=1;i<=6;i++)G.later(i*.045,()=>{const px=x+Math.sin(ang)*i*1.5,pz=z+Math.cos(ang)*i*1.5;fx.boom(px,pz,1.2,'ember',{sh:.08,sc:0});fx.burst({x:px,y:.2,z:pz,n:5,tex:TEX.dirt,c:[0xa89078,0x40302a],s:[.6,.9],life:[.4,.7],spd:[1,3],up:[3,6],grav:13,add:0})});G.later(.12,()=>{area(G.P,{...best(),shape:'line',x,z,ang,len:9*G.P.s.aoeM,w:2.2,m:2,el:'phys',tags:['area'],proc:1,kb:3,stag:4});fx.decal({x:x+Math.sin(ang)*4,z:z+Math.cos(ang)*4,r:2.4,t:3})});sfx('slam',q)}},
 a_unb:{hurt(o){const P=G.P;if(mx('k_mind')?P.mp<P.s.maxMp*.5:P.hp<P.maxHp*.5)o.dmg*=.65}},
 a_cry:{broke(){cry()},kill(f){if(big(f))cry()},tick(){if(G.near(G.P.x,G.P.z,5.5).length>=4)cry()}}});
/* the standard: pole, crossbar and a swallowtail cloth in one small mesh */
let flag=null;const mkFlag=()=>{const P=[],N=[],C=[],I=[],add=(g,c)=>{const o=P.length/3,p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(...c(p.getX(i),p.getY(i)),0)}for(const k of g.index.array)I.push(k+o)},wood=()=>[104,72,46],gold=()=>[232,178,84];
 add(new T.CylinderGeometry(.05,.065,3.3,7).translate(0,1.65,0),wood);add(new T.CylinderGeometry(.035,.035,1.35,6).rotateZ(Math.PI/2).translate(0,2.95,.06),wood);add(new T.OctahedronGeometry(.13).translate(0,3.42,0).setIndex([...Array(24).keys()]),gold);
 const cl=new T.PlaneGeometry(1.15,1.75,8,8),p=cl.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),d=.875-y;p.setXYZ(i,x,y+(y<-.8?Math.max(0,.36-Math.abs(x)*.62):0),.1+Math.sin(d*3.4+x*1.2)*.075*d)}cl.computeVertexNormals();cl.translate(0,2.06,0);
 const col=(x,y)=>Math.abs(x)>.46||y>2.72?[238,186,92]:Math.abs(x)<.16&&Math.abs(y-2.05)<.4||Math.abs(y-2.05)<.12&&Math.abs(x)<.32?[250,214,130]:[176,52,30];add(cl,col);const o=cl.clone();o.index.array.reverse();for(let i=0;i<o.attributes.normal.array.length;i++)o.attributes.normal.array[i]*=-1;add(o,col);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(new Uint8Array(C),4,true));g.setIndex(I);const m=new T.Mesh(g,propMat({fade:0}));m.castShadow=true;return m};
const flagAt=q=>{const f=flag||(flag=mkFlag()),k=Math.min(1,q.age/.18),end=clamp((q.t-q.age)/.3,0,1);if(f.parent!==stage.scene)stage.scene.add(f);f.at=G.time;f.visible=true;f.position.set(q.x,H(q.x,q.z)+(1-k*k)*5-(1-end)*3.4,q.z);f.rotation.set(Math.sin(G.time*2.1)*.02,.25+Math.sin(G.time*1.7)*.1,Math.sin(G.time*1.3)*.025)};
const near5=()=>{const b=mem().ban;return b&&b.t>G.time&&dist(b,G.P)<5.5};
const cry=()=>{if(!ready('cry',12))return;const P=G.P;fx.ring({x:P.x,z:P.z,r:7,c:0xffb468,t:.6});fx.ring({x:P.x,z:P.z,r:5,c:0xffffff,t:.4});fx.shake(.5);word(P,'Warcry',0xffd090,22);sfx('roar',P);for(const f of G.near(P.x,P.z,7))if(!f.boss)f.stun=Math.max(f.stun,f.elite?.7:1.5);P.buff('cry',6,{dmg:40},{icon:'shouting',name:'Warcry'})};
/* ===== blessings of the constellations (texts in stars.js) ===== */
const buffC=(id,t,s,icon,name,max=1)=>G.P.buff('c_'+id,t,s,{icon,name,max});
const burstAt=(f,r,m,el,o)=>{const x=f.x,z=f.z;G.later(.08,()=>{fx.boom(x,z,r,el,{sh:.25});blast(x,z,r,m,el,o)})};
mech({
 /* The Tortoise */
 c_shell:{take(h,n,P){if(h.dot||h.debt||!ready('c_shell',8))return;h.dmg=0;fx.ring({x:P.x,z:P.z,r:2.2,c:0xb8d89a,t:.4});word(P,'Shell',0xc8e8a8);sfx('block',P)}},
 c_slide:{dodge(P){G.later(.34,()=>{if(!P.alive)return;fx.boom(P.x,P.z,3.5,'ember',{sh:.4});blast(P.x,P.z,3.5,2,'phys',{kb:4})})}},
 c_growth:{tick(dt,n){const P=G.P;if(Math.hypot(P.vx,P.vz)>.5)return;if(mx('k_mind'))P.mp=Math.min(P.s.maxMp,P.mp+P.s.maxMp*.0125*dt);else P.hp=Math.min(P.maxHp,P.hp+P.maxHp*.025*dt)}},
 /* The Sword */
 c_duel:{pre(h){if(own(h)&&G.near(G.P.x,G.P.z,7).length===1)h.more*=1.3}},
 c_rhythm:{kill(){buffC('rhythm',6,{atkSpd:5},'drum','Red Rhythm',8)}},
 c_second:{swing(q){if(q.st.echo||!count('c_second',4))return;const P=G.P;fx.slash({x:P.x,z:P.z,y:1.1,ang:q.ang,r:3.2,arc:6.2,c:0xffb070,c2:0xffffff,t:.32});blast(P.x,P.z,3.2,1.8,'phys',{kb:2})}},
 /* The Maw */
 c_feast:{kill(f){if(G.P.form>0)burstAt(f,3,1.6,'fire',{st:{burn:1},kb:2})}},
 c_stomach:{devour(){shield(.3)}},
 c_bite:{hurt(o){const f=o.src;if(!f?.alive||!ready('c_bite',.25))return;G.later(.02,()=>{fx.slash({x:f.x,z:f.z,y:1.1,ang:R(0,TAU),r:1.4,arc:2.6,c:0xff4030,c2:0xffffff,t:.24,tilt:.5});one(f,1.1,'phys',{st:{bleed:1}})})},devour(){heal(1)}},
 /* The Crown */
 c_wealth:{pre(h){if(own(h))h.more*=1+Math.min(30,Math.floor(S.gold/1500))/100}},
 c_guard:{take(h){const m=pool()*.25;if(!h.dot&&!h.debt&&h.dmg>m)h.dmg=m}},
 c_collect:{kill(f){if((f.rank==='elite'||f.rank==='champ')&&!f.noLoot&&chance(.4))drop({x:f.x,z:f.z,item:genItem({lv:f.lv,min:2})})}},
 /* The Wolf */
 c_litter:{tick:wispTick,kill(){lightWisp(10,3)}},
 c_scent:{kill(){buffC('scent',4,{more_dmg:18,moveSpd:15},'bloody-stash','Scent of Blood')}},
 c_old:{low(P){if(!ready('c_old',45))return;heal(.25);for(const f of G.near(P.x,P.z,7))if(!f.boss)addStatus(f,'fear',f.elite?1.5:3,0,P);fx.ring({x:P.x,z:P.z,r:7,c:0xa3b8dc,t:.6});word(P,'Old Wolf',0xc8d8f8,20);sfx('roar',P)}},
 /* The Thunderbird */
 c_wings:{tick(){const P=G.P,m=mem();if(m.wx!==undefined){const d=Math.hypot(P.x-m.wx,P.z-m.wz);if(d<4)m.wd=(m.wd||0)+d}m.wx=P.x;m.wz=P.z;if(!(m.wd>=9))return;const f=G.nearest(P.x,P.z,9);if(f?.awake){m.wd=0;bolt(f.x,f.z,1.4,1.7)}}},
 c_cast:{cast(sk,n,x){if(x?.echo||!count('c_cast',3))return;const P=G.P,f=P.tgt?.alive?P.tgt:G.nearest(P.x,P.z,10);if(f)G.later(.25,()=>bolt(f.x,f.z,2.5,2.6))}},
 c_full:{pre(h){if(own(h)&&G.P.mp>G.P.s.maxMp*.7)h.more*=1.25}},
 /* The Pyre */
 c_draft:{kill(f){if(has(f,'burn'))burstAt(f,3,1.5,'fire',{kb:2})}},
 c_first:{pre(h){const t=h.tgt;if(!own(h)||t.c1st)return;t.c1st=1;h.more*=2;h.st={...h.st,burn:1}}},
 c_falling:{tick(){const l=awake(G.P,9);if(l.length&&ready('c_fall',5)){const f=pick(l);starfall(f.x,f.z,2.4,2.4)}}},
 /* The Winter Stag */
 c_step:{dodge(P){fx.boom(P.x,P.z,3.5,'frost',{sh:.15});blast(P.x,P.z,3.5,.9,'frost',{st:{chill:2.4}})}},
 c_hoar:{pre(h){if(own(h)&&(has(h.tgt,'chill')||has(h.tgt,'freeze')))h.more*=1.22}},
 c_lake:{take(h){if(!h.dot&&!h.debt&&h.dmg<pool()*.05)h.dmg=0}},
 /* The Raven */
 c_seventh:{pre(h){if(!own(h)||!count('c_sev',7))return;h.crit=true;h.more*=1.7}},
 c_cloak:{crit(){if(ready('c_cloak',.5))shield(.03,5)}},
 c_hours:{crit(){if(!ready('c_hours',.33))return;const c=G.P.cds;for(const id in c)c[id]-=.4}},
 /* The Hare */
 c_spring:{dodge(){mem().spring=1},pre(h){if(!own(h)||!mem().spring)return;mem().spring=0;h.more*=1.9;word(h.tgt,'Spring',0xa8f0d0)}},
 c_breeze:{take(h,n,P){if(!h.debt&&Math.hypot(P.vx,P.vz)>2)h.dmg*=.78}},
 /* The Serpent */
 c_gland:{pre(h){if(own(h)&&has(h.tgt,'poison'))h.more*=1.2}},
 c_shed:{tick(){const P=G.P,bad=Object.keys(P.st).filter(k=>P.st[k].t>0);if(!bad.length&&P.hp>=P.maxHp||!ready('c_shed',12))return;for(const k of bad)clearStatus(P,k);heal(.12);fx.burst({x:P.x,y:1,z:P.z,n:10,tex:TEX.leaf||TEX.glow,c:[0xb0e080,0x3a6020],s:[.35,.05],life:[.5,1],spd:[1,3],up:[1,3],k:1.5})}},
 c_tongue:{kill(f){if(has(f,'poison')||has(f,'bleed'))heal(.05)}},
 /* The Bow */
 c_long:{pre(h){if(own(h)&&dist(h.tgt,G.P)>6)h.more*=1.3}},
 c_stray:{kill(){const P=G.P,f=G.nearest(P.x,P.z,12);if(!f?.awake)return;shoot({x:P.x,z:P.z,ang:angTo(P,f),spd:18,r:.4,life:1.2,homing:7,team:'p',tgt:f,fx:{tex:TEX.shard,s:.9,rot:0,c:0xffc8a0,light:0},hit:{...best(),m:1.3,proc:1,tags:['proj'],kb:1}})}}});

/* ===== Shepherd: souls that follow the hero. mem().fl = how many are home, mem().flT = when the ones sent out are back ===== */
const flockMax=()=>mx('a_none')?10:6;
const flock=()=>mem().fl||0;
const gatherSoul=(f,n=1)=>{const m=mem(),o=flock();m.fl=Math.min(flockMax()-(m.flT||[]).length,o+n);if(m.fl>o){fx.beam({ax:f.x,ay:1.4,az:f.z,bx:G.P.x,by:1.5,bz:G.P.z,c:0xb8f0c8,w:.1,t:.35,jag:.2});sfx('soul',G.P,.5)}};
mech({
 a_flock:{kill(f){gatherSoul(f,big(f)&&mx('a_none')?10:1)},pre(h){h.more*=1+.05*flock()},
  tick(){const m=mem(),P=G.P;if(m.flT)for(let i=m.flT.length;i--;)if(G.time>m.flT[i]){m.flT.splice(i,1);m.fl=Math.min(flockMax(),flock()+1)}const full=mx('a_none')&&flock()>=flockMax();if(full!==!!P.buffs.flockF)full?P.buff('flockF',1e4,{dr:20,atkSpd:15,castSpd:15},{icon:'lantern-flame',name:'Nobody Left Behind'}):P.unbuff('flockF');
   if(flock())loop('flock',(dt,P)=>{const n=flock();for(let i=0;i<n;i++){const o=i%2,a=(o?-1:1)*G.time*(.7+.12*o)+i/n*TAU,r=1.7+.35*o+.15*Math.sin(G.time*1.7+i*2),x=P.x+Math.sin(a)*r,z=P.z+Math.cos(a)*r,y=H(x,z)+1.25+.28*Math.sin(G.time*1.9+i*1.7);fx.im(x,y,z,.95,TEX.glow,0x7fe0b0,.55,1.3);fx.im(x,y,z,.42,TEX.light,0xf0fff4,.95,1.5);if(Math.random()<dt*7)fx.burst({x,y:y-H(x,z),z,n:1,tex:TEX.smoke,c:[0xa8f0d0,0x1a4a3a],s:[.35,.8],life:[.4,.8],spd:[.05,.3],up:[.1,.4],a:.4})}},()=>mx('a_flock')&&flock()>0)}},
 a_send:{cast(sk,n,x){const m=mem(),P=G.P;if(!flock()||x?.echo)return;const t=x?.tgt?.alive?x.tgt:G.nearest(P.x,P.z,12);if(!t)return;m.fl--;(m.flT=m.flT||[]).push(G.time+4);shoot({x:P.x+R(-1,1),z:P.z+R(-1,1),y:1.6,ang:angTo(P,t)+R(-.9,.9),spd:13,r:.6,life:2.2,homing:7,homeAt:.12,ghost:1,el:'shadow',team:'p',tgt:t,fx:{s:1.1,tex:TEX.light,c:0xa8ffd0,w:.4,light:5,trail:{tex:TEX.smoke,c:[0xa8f0d0,0x14403a],s:[.55,1.1],life:[.3,.6],spd:[0,.4],up:[.1,.5],a:.5}},hit:{...best(),m:2.4,el:'shadow',tags:['proj'],proc:1,kb:2}});sfx('wisp',P,.7)}},
 a_bread:{kill(){heal(.01);for(const a of G.allies)if(a.alive&&a.maxHp)a.hp=Math.min(a.maxHp,a.hp+a.maxHp*.12)}},
 a_count:{tick(){const P=G.P,n=flock();if(!n||!awake(P,7).length||!ready('evecount',8))return;for(let i=0;i<3;i++)G.later(i*.09,()=>fx.ring({x:P.x,z:P.z,r:3+i*2,c:0xa8f0c8,t:.55,w:.07}));sfx('alert_ghost',P,.8);blast(P.x,P.z,7,.8*n,'shadow',{kb:2});for(const f of G.near(P.x,P.z,7))addStatus(f,'fear',f.elite?.5:1,0,P)}},
 a_place:{death(o){const m=mem(),n=flock();if(o.save||!n||m.placeT>G.time)return;m.placeT=G.time+60;o.save=Math.min(1,.1*n);m.fl=0;const P=G.P;P.iframe=Math.max(P.iframe,1);word(P,'They went ahead',0xb8f0c8,20);fx.boom(P.x,P.z,4,'shadow',{sh:.4});for(let i=0;i<n;i++)fx.burst({x:P.x,y:1.2,z:P.z,n:2,tex:TEX.light,c:[0xf0fff4,0x60c090],s:[.7,.1],life:[.6,1.2],spd:[1,4],up:[3,7]});sfx('revive',P)}},
 a_none:{},   // read in flockMax and a_flock
 /* ===== Siegewright ===== */
 a_gift:{dodge(P){const x=P.x,z=P.z,t0=G.time;let gone=0;const go=()=>{if(gone)return;gone=1;fx.boom(x,z,3,'fire',{sh:.35});blast(x,z,3,2.8,'fire',{st:{burn:1},kb:4});sfx('boom',{x,z},.8)};G.level.mines=G.level.mines||0;if(G.level.mines>=8)return;const L=G.level;L.mines++;sfx('chain',P,.5);fx.play(12,k=>{if(gone)return;if(G.level!==L)return gone=1;const y=H(x,z);fx.im(x,y+.12,z,.95,TEX.star,0x6a5a50,.9,1,0,0);fx.im(x,y+.22,z,.34+.1*Math.sin(G.time*9),TEX.glow,0xff4a1a,1,1.8);if(G.time-t0>.35&&G.near(x,z,1.5).length){L.mines--;go()}},()=>{if(!gone&&G.level===L)L.mines--;gone=1})}},
 a_plates:{hurt(o){if(!(o.dmg>0)||!count('plates',4))return;o.dmg=0;const P=G.P;word(P,'Clang',0xf0d8b0,17);fx.burst({x:P.x,y:1.1,z:P.z,n:9,tex:TEX.spark2,c:[0xffffff,0xffa040],s:[.5,.08],life:[.15,.35],spd:[3,8],up:[0,4],grav:9});sfx('block',P)}},
 a_chain2:{hit(h){if(!own(h)||!h.tags.includes('area')||!chance(.25)||!ready('chain2',.12))return;const {x,z}=h.tgt;G.later(.14,()=>{fx.boom(x,z,2.2,'fire',{sh:.2});blast(x,z,2.5,1.4,'fire',{kb:2});sfx('boom',{x,z},.45)})}},
 a_spare:{pre(h){const m=mem();if(!h.sk||!own(h))return;if(m.gear===4||m.gearT>G.time&&h.sk===m.gearS)h.more*=1.8},
  cast(sk,n,x){const m=mem(),P=G.P;if(x?.echo||sk.src==='form')return;m.gear=(m.gear||0)+1;if(m.gear===4){P.buff('gear5',1e4,{},{icon:'gears',name:'Fifth Gear'});sfx('tone4',P,.5);return}if(m.gear<5)return;m.gear=0;m.gearT=G.time+3;m.gearS=sk;P.unbuff('gear5');G.later(.02,()=>{P.cds[sk.id]=0});fx.ring({x:P.x,z:P.z,r:2.2,c:0xffb860,t:.35});word(P,'Fifth gear',0xffc880,17)}},
 a_old:{tick(){const P=G.P;if(!awake(P,11).length||!ready('oldf',12))return;oldGun(P)}},
 a_siege:{tick(){const P=G.P;if(!awake(P,11).length||!ready('siege14',14))return;sfx('whoosh',P,.7);for(let i=0;i<10;i++)G.later(.25+i*.3,()=>{if(!P.alive)return;const l=awake(P,12);if(!l.length)return;const f=pick(l),q={x:f.x+R(-.8,.8),z:f.z+R(-.8,.8)};fx.tele&&fx.ring({...q,r:2.6,c:0xff9a4a,t:.4,w:.05});for(let k=0;k<6;k++)G.later(.05*k,()=>fx.im(q.x,H(q.x,q.z)+9-k*1.6,q.z,.9,TEX.glow,0xffb060,1,2));G.later(.34,()=>{fx.boom(q.x,q.z,2.5,'fire',{sh:.25});blast(q.x,q.z,2.6,1.9,'fire',{st:{burn:.6},kb:3});sfx('boom',q,.6)})})}}});
/* a small gun on three legs, for heroes of any class */
const oldGun=P=>{const a0=P.ang+2.4,x=P.x+Math.sin(a0)*1.6,z=P.z+Math.cos(a0)*1.6,L=G.level,t0=G.time;let ang=P.ang,next=.5,kick=0;fx.burst({x,y:.3,z,n:10,tex:TEX.smoke,c:[0xc8b8a8,0x3a302c],s:[.4,1],life:[.3,.6],spd:[1,3],up:[.5,2],add:0,a:.5});sfx('anvil',P,.6);
 fx.play(8,k=>{if(G.level!==L)return;const age=G.time-t0,y=H(x,z),up=Math.min(1,age*4)*Math.min(1,(8-age)*4),f=G.nearest(x,z,11);if(f?.awake)ang+=clamp(angDiff(angTo({x,z},f),ang),-.12,.12);kick=Math.max(0,kick-.12);const dx=Math.sin(ang),dz=Math.cos(ang),h=.95*up;
  for(let i=0;i<3;i++){const b=ang+i/3*TAU+.5;fx.put('mt_link','metal',x+Math.sin(b)*.26,y+.4*up,z+Math.cos(b)*.26,.5,1.5*up,.5,Math.cos(b)*.5,0,-Math.sin(b)*.5,0,.2,0)}
  fx.put('mt_link','mgold',x+dx*(.25-kick*.3),y+h,z+dz*(.25-kick*.3),1,1,2.6,0,ang,0,0,.3,kick);if(kick>.4)fx.im(x+dx*.9,y+h,z+dz*.9,.9*kick,TEX.star2,0xffd890,1,2);
  if(age>next&&f?.awake){next=age+.5;kick=1;shoot({x:x+dx*.8,z:z+dz*.8,y:h+.1,ang,spd:24,r:.35,life:.8,homing:3,el:'fire',team:'p',tgt:f,fx:{s:.5,light:0},hit:{...best(),m:.9,el:'phys',tags:['proj'],proc:1,kb:1}});sfx('bow',{x,z},.4)}})};
/* ===== rules in plain data (rules.js): clusters g_*, names of nameless stars m_*, pairs of notables l_*, blessings c_* ===== */
const dst=f=>Math.hypot(f.x-G.P.x,f.z-G.P.z)-f.r;
const VSF={burn:f=>has(f,'burn'),chill:f=>has(f,'chill')||has(f,'freeze'),shock:f=>has(f,'shock'),poison:f=>has(f,'poison'),bleed:f=>has(f,'bleed'),slow:f=>has(f,'slow'),weak:f=>has(f,'weak'),stun:f=>f.stun>0||has(f,'freeze')||f.broken,low:f=>f.hp<f.maxHp*.35,full:f=>f.hp>=f.maxHp*.999,big,far:f=>dst(f)>6,near:f=>dst(f)<3};
const IFF={low:P=>P.hp<P.maxHp*.5,full:P=>P.hp>P.maxHp*.9,mana:P=>P.mp>P.s.maxMp*.7,still:P=>Math.hypot(P.vx,P.vz)<.5,run:P=>Math.hypot(P.vx,P.vz)>2.5,crowd:P=>G.near(P.x,P.z,5).length>=3,alone:P=>G.near(P.x,P.z,8).length===1,ally:()=>(G.allies||[]).some(a=>a.alive),shield:P=>P.shield>0,form:P=>P.form>0,hungry:P=>P.hunger>=70,calm:P=>!G.near(P.x,P.z,12).length,blaze:()=>G.blaze.tier>0};
const sick=k=>P=>G.near(P.x,P.z,9).filter(f=>VSF[k](f)).length;
const PERF={burn:sick('burn'),poison:sick('poison'),chill:sick('chill'),shock:sick('shock'),bleed:sick('bleed'),foe:P=>G.near(P.x,P.z,6).length,ally:()=>(G.allies||[]).filter(a=>a.alive).length+wisps(),cd:P=>S.slots.filter(id=>id&&P.cds[id]>0).length,miss:P=>Math.floor((1-P.hp/P.maxHp)*10+.001),blaze:()=>G.blaze.tier||0,leg:()=>Object.values(S.gear).filter(i=>i&&i.uq).length};
const HK={kill:'kill',crit:'crit',dodge:'dodge',perfect:'perfect',block:'block',evade:'evade',hurt:'hurt',cast:'cast',potion:'potion',devour:'devour',broke:'broke',elite:'kill',counter:'counter',charged:'charged',dash:'dash',blaze:'blaze',finish:'swing',form:'form',low:'low'};
/* does this call of the hook count? */
const real=(e,a)=>e==='elite'?big(a):e==='finish'?a.st.big&&!a.st.echo:e==='form'?!!a:e==='crit'?own(a):true;
const ahead=(P,d=1.6)=>({x:P.x+Math.sin(P.ang)*d,z:P.z+Math.cos(P.ang)*d});
/* where it happens: at the foe, in front of the hero, or around the hero */
const spot=(e,a)=>{const P=G.P,f=e==='crit'?a.tgt:e==='kill'||e==='elite'||e==='devour'||e==='broke'||e==='counter'?a:null;return f&&f.x!==undefined?{x:f.x,z:f.z}:e==='finish'||e==='charged'||e==='dash'?ahead(P):{x:P.x,z:P.z}};
const boom=(q,o)=>G.later(.07,()=>{const r=o.r*G.P.s.aoeM;o.el==='phys'?(fx.ring({x:q.x,z:q.z,r,c:0xffd9a8,t:.3}),fx.burst({x:q.x,y:.6,z:q.z,n:10,tex:TEX.shard,c:[0xf0e0c8,0x8a7058],s:[.5,.1],life:[.25,.5],spd:[r*1.5,r*3],up:[1,4],grav:10})):fx.boom(q.x,q.z,o.r*.8,o.el,{sh:.18});sfx(o.m>2?'boom':'slam',q,.5);blast(q.x,q.z,o.r,o.m,o.el,{kb:1.5,st:o.st?o.st==='chill'?{chill:1.6}:{[o.st]:1}:undefined})});
const SHOTX={phys:{tex:TEX.shard,s:.75,rot:0,c:0xf0dcc0,c2:0xffffff,light:0},frost:{tex:TEX.shard,s:.85,rot:0,light:0},shadow:{tex:TEX.leaf,s:.9,c:0x7a2aff,c2:0x2a1040,w:.24,light:0,rot:5}};
const sparks=(q,o)=>{const P=G.P,f=G.nearest(P.x,P.z,12);if(!f?.awake)return;const a0=angTo(q,f);for(let i=0;i<o.n;i++)G.later(i*.05,()=>shoot({x:q.x,z:q.z,y:1.4,ang:a0+(o.n>1?(i/(o.n-1)-.5)*1.7:R(-.4,.4)),spd:16,r:.4,life:1.2,homing:7,homeAt:.12,el:o.el,team:'p',tgt:f,fx:SHOTX[o.el]||{s:.65,light:0},hit:{...best(),m:o.m,proc:1,tags:['proj'],kb:.4,st:o.st?{[o.st]:1}:undefined}}));sfx(o.el==='phys'?'swing':'wisp',P,.5)};
const bolts=(q,o)=>{const l=awake(G.P,10).sort((a,b)=>dist(a,q)-dist(b,q)).slice(0,o.n);l.forEach((f,i)=>G.later(.1+i*.08,()=>bolt(f.x,f.z,1.6,o.m)))};
const DO={burst:boom,shot:sparks,bolt:bolts};
const afflict=(st,t,r)=>{const P=G.P;for(const f of G.near(P.x,P.z,r)){if(st==='stun'){if(!f.boss)f.stun=Math.max(f.stun,t*(f.elite?.5:1))}else if(st==='poison')addStatus(f,'poison',5,dps('poison',.05)*(1+(P.s.poisonP||0)/100),P,2);else addStatus(f,st,t*(f.elite&&st==='fear'?.5:1),st==='slow'?35:0,P)}fx.ring({x:P.x,z:P.z,r,c:{stun:0xffe0a0,slow:0x9ab0d0,weak:0xa890c8,chill:0x7fd4ff,fear:0x9a60ff,poison:0x8ae04a}[st],t:.35})};
const build=(id,g,icon,name)=>{const M={},put=(k,f)=>{const o=M[k];M[k]=o?(a,b,x)=>{o(a,b,x);f(a,b,x)}:f};
 g.forEach(([t,a,b,e,d,w],i)=>{const key=id+i;
  if(t==='vs')put('pre',h=>{if(!h.ally&&VSF[a](h.tgt))h.more*=1+b/100});
  else if(t==='st')put('pre',h=>{if(own(h)&&(e==='any'||h.tags.includes(e))&&chance(b/100))h.st={...h.st,[a]:h.st?.[a]||1}});
  else if(t==='if')put('tick',()=>{const P=G.P,on=P.alive&&IFF[a](P);if(on!==!!P.buffs[key])on?P.buff(key,1e4,b):P.unbuff(key)});
  else if(t==='per')put('tick',()=>{const P=G.P,n=P.alive?Math.min(e,PERF[a](P)):0,q=P.buffs[key];if((q?q.n:0)===n)return;if(!n)return P.unbuff(key);P.buff(key,1e4,b,{max:e});P.buffs[key].n=n;P.dirty=1});
  else if(t==='conv')(M.conv=M.conv||[]).push([a,b,e]);
  else if(t==='on')put(HK[a],f=>{if(real(a,f))G.P.buff(key,b,e,{max:d||1,icon,name})});
  else if(t==='every')put('tick',()=>{const P=G.P;if(P.alive&&awake(P,b==='burst'?e.r+1:11).length&&ready(key,a))DO[b]({x:P.x,z:P.z},e)});
  else if(t==='put')put(HK[a],f=>{if(real(a,f)&&ready(key,w||.25))afflict(b,e,d)});
  else if(t==='get')put(HK[a],f=>{if(!real(a,f)||e&&!ready(key,e))return;const P=G.P;if(b.hp)heal(b.hp/100);if(b.mp)P.gain(b.mp);if(b.sh)shield(b.sh/100);if(b.hunger)P.feed(b.hunger);if(b.cd)for(const k in P.cds)if(P.cds[k]>0)P.cds[k]=Math.max(0,P.cds[k]-b.cd)});
  else put(HK[a],f=>{if(real(a,f)&&ready(key,b.gap||.12))DO[t](spot(a,f),b)})});
 mech({[id]:M})};
for(const c of CL)if(c.n.g)build('g_'+c.id,c.n.g,c.n.icon,c.n.n);
for(const k in NAMES)for(const o of NAMES[k])build('m_'+o.id,o.g,o.icon,o.n);
for(const p of PAIRS)build('l_'+p.id,p.g,p.icon,p.n);
for(const k in BLESS)for(const o of BLESS[k])if(o.g)build('c_'+o.id,o.g,o.icon,o.n);
/* part of one stat counts as another: all from the same moment, so two rules cannot feed each other */
PRE.push(s=>{let b=null;for(const id in s.mx){const c=MECH[id]?.conv;if(!c)continue;b=b||{...s};for(const [f,k,p] of c)s[k]=(s[k]||0)+Math.max(0,b[f]||0)*p/100}
 if(s.mx.k_evenhand){const v=Math.floor((s.str+s.int+s.agi+s.vit)/4*1.25);s.str=s.int=s.agi=s.vit=v}});
/* ===== the four younger constellations ===== */
/* how long the fight has lasted, and how long it has been quiet */
const war=()=>{const m=mem();if(m.warT===G.time)return m;const dt=Math.min(.5,G.time-(m.warT??G.time));m.warT=G.time;if(awake(G.P,14).length){if((m.quiet??9)>=3){m.war=0;m.fresh=1}m.quiet=0;m.war=(m.war||0)+dt}else{m.quiet=(m.quiet??9)+dt;if(m.quiet>=3)m.war=0}return m};
{const hl=Player.prototype.heal;Player.prototype.heal=function(v,leech){if(v>0&&this.alive&&this.s.mx.t_interest){const o=v-(this.maxHp-this.hp);if(o>0){const c=this.maxHp*.3;if(this.shield<c)this.shield=Math.min(c,this.shield+o);this.shieldT=Math.max(this.shieldT||0,8)}}return hl.call(this,v,leech)}}
const share=a=>a===G.P&&mx('k_mind')?a.mp/a.s.maxMp:a.hp/a.maxHp;
const lessCd=t=>{const c=G.P.cds;for(const id in c)if(c[id]>0)c[id]=Math.max(0,c[id]-t)};
mech({
 /* The Hand */
 t_soil:{kill(f){if(!count('soil',5))return;const x=f.x,z=f.z;G.later(.12,()=>{fx.boom(x,z,4,'shadow',{sh:.35});spikes(x,z,3.4,[0xd8d0b0,0x4a4238]);blast(x,z,4,2.2,'shadow',{kb:2});for(const g of G.near(x,z,4))addStatus(g,'weak',4,0,G.P);sfx('slam',{x,z})})}},
 t_toll2:{tick(){const P=G.P;if(!awake(P,9).length||!ready('toll2',7))return;fx.ring({x:P.x,z:P.z,r:9,c:0xb9c7a4,t:.9,w:.08});G.later(.2,()=>fx.ring({x:P.x,z:P.z,r:9,c:0x9a80d0,t:.9,w:.05}));sfx('bell',P,.7);for(const f of G.near(P.x,P.z,9))if(f.hp<f.maxHp*.5)G.later(R(.15,.35),()=>{if(!f.alive)return;fx.beam({ax:f.x,ay:6,az:f.z,bx:f.x,by:.2,bz:f.z,c:0xa890e0,w:.4,t:.3});one(f,2.2,'shadow')})}},
 t_grip:{tick(){const P=G.P,f=G.nearest(P.x,P.z,9);if(!f?.awake||f.boss&&has(f,'slow')||!ready('grip',4))return;if(f.boss)addStatus(f,'slow',2,40,P);else f.stun=Math.max(f.stun,f.elite?.8:1.6);for(let i=0;i<5;i++){const a=i/5*TAU,r=f.r+.25;fx.burst({x:f.x+Math.sin(a)*r,y:.35,z:f.z+Math.cos(a)*r,n:1,tex:TEX.shard,c:[0xe8e0c4,0x8a8068],s:[1.15,.8],life:[1.1,1.4],spd:[0,.05],up:[.1,.25],rot:0,add:0})}fx.ring({x:f.x,z:f.z,r:1.5,c:0xb9c7a4,t:.35});sfx('slam',f,.5)}},
 t_finger:{hit(h){if(own(h)&&h.tgt.alive)mem().aim=h.tgt},pre(h){if(h.ally&&h.tgt===mem().aim)h.more*=1.45},tick(){const f=mem().aim;if(f&&(!f.alive||dist(f,G.P)>16))mem().aim=null},},
 t_candles:{kill(){const P=G.P,b=P.buff('candles',12,{dmg:4},{max:9,icon:'candles',name:'Candles'});if(b.n<9)return;P.unbuff('candles');fx.boom(P.x,P.z,6,'fire',{sh:.6});blast(P.x,P.z,6,5,'fire',{st:{burn:1},kb:4});word(P,'Nine',0xffd890,20);sfx('boom',P)},tick(){if(G.P.buffs.candles)loop('candles',(dt,P)=>{const n=P.buffs.candles?.n||0;for(let i=0;i<n;i++){const a=i/9*TAU+G.time*.25,x=P.x+Math.sin(a)*1.7,z=P.z+Math.cos(a)*1.7,y=H(x,z)+.4;fx.im(x,y,z,.62,TEX.flame,0xffc060,1,1.6,0);fx.im(x,y,z,.9,TEX.glow,0xff8a2a,.35)}},()=>mx('t_candles')&&G.P.buffs.candles)}},
 t_crown:{kill(f){if(!big(f))return;for(const a of G.allies)if(a.alive&&a.maxHp)a.hp=a.maxHp;G.P.buff('court',10,{minion:60},{icon:'crown-of-thorns',name:'Court of Bones'});fx.ring({x:G.P.x,z:G.P.z,r:6,c:0xe0d8b0,t:.6})}},
 t_ferry:{death(o){const m=mem(),c=Math.max(100,Math.round(S.gold*.1));if(o.save||m.ferry>G.time||S.gold<c)return;m.ferry=G.time+120;S.gold-=c;o.save=.33;const P=G.P;word(P,'Paid: '+c,0xffd870,20);fx.burst({x:P.x,y:1.2,z:P.z,n:22,tex:TEX.star,c:[0xffe08a,0xc88a20],s:[.5,.1],life:[.6,1.2],spd:[2,6],up:[3,8],grav:12});sfx('coin',P)}},
 t_cold2:{kill(f){const x=f.x,z=f.z,d=f.maxHp*(big(f)?.1:.25);G.later(.12,()=>{const g=G.nearest(x,z,7);if(!g?.alive)return;fx.beam({ax:x,ay:.8,az:z,bx:g.x,by:.9,bz:g.z,c:0x9a70e0,w:.14,t:.28,jag:.3});hit(g,{m:0,flat:d,el:'shadow',tags:[],proc:1,crit:false,kb:0})})}},
 /* The Wheel */
 t_powder:{cast(sk,n,q){if(q?.echo||!count('powder',3))return;const {x,z}=G.P;for(let i=0;i<14;i++)G.later(i*.1,()=>{fx.burst({x,y:.9,z,n:3,tex:TEX.spark,c:[0xffffff,0xffa030],s:[.4,.08],life:[.15,.3],spd:[1,3],up:[1,3]});fx.im(x,H(x,z)+.45,z,1.1+i*.05,TEX.glow,0xff7a20,.7,1.4)});fx.ring({x,z,r:4*G.P.s.aoeM,c:0xff9a40,t:1.4,w:.05});sfx('fuse',{x,z},.6);G.later(1.4,()=>{fx.boom(x,z,4,'fire',{sh:.5});sfx('boom',{x,z});blast(x,z,4,2.8,'fire',{st:{burn:1},kb:4})})}},
 t_spring:{tick(){const P=G.P;if(!awake(P,12).length||!ready('spring',10))return;P.buff('spring',4,{atkSpd:30,castSpd:30},{icon:'spring',name:'Wound Tight'});fx.ring({x:P.x,z:P.z,r:2,c:0xe0b070,t:.3});sfx('tone3',P,.5)}},
 t_flywheel:{swing(q){if(!q.st.echo)G.P.buff('flyw',2,{atkSpd:3},{max:10,icon:'gears',name:'Flywheel'})}},
 t_counterw:{charged(){const q=ahead(G.P,2);G.later(.16,()=>{fx.boom(q.x,q.z,3,'ember',{sh:.4});fx.burst({x:q.x,y:2.4,z:q.z,n:8,tex:TEX.dirt,c:[0xb09878,0x504030],s:[.9,.4],life:[.3,.6],spd:[1,4],up:[-6,-2],grav:12,add:0});blast(q.x,q.z,3,2,'phys',{st:{stun:.7},kb:1});sfx('slamBig',q,.6)})}},
 t_axle:{tick(){if(!awake(G.P,9).length&&!G.P.axT)return;loop('t_axle',(dt,P)=>{const r=2.1;for(let i=0;i<2;i++){const a=G.time*2.6+i*Math.PI,x=P.x+Math.sin(a)*r,z=P.z+Math.cos(a)*r,y=H(x,z)+.75;for(let k=0;k<4;k++)fx.im(x,y,z,1.5,TEX.star,k%2?0xb07a40:0xf0d0a0,.95,1,-G.time*9+k*Math.PI/8);fx.im(x,y,z,.55,TEX.glow,0xffb060,.9);if(Math.random()<dt*22)fx.burst({x,y:.6,z,n:1,tex:TEX.spark,c:[0xffffff,0xffa040],s:[.35,.06],life:[.15,.35],spd:[2,5],up:[1,3],grav:9})}});if(ready('axle',.5))for(const f of G.near(G.P.x,G.P.z,3))one(f,.6,'phys')}},
 t_spares:{broke:()=>spares(),kill(f){if(f.elite)spares()}},
 /* The Hourglass */
 t_early:{tick(){const m=war();if(!m.fresh)return;m.fresh=0;G.P.buff('early',8,{more_dmg:35},{icon:'sunrise',name:'The Early Hour'})}},
 t_lateh:{tick:war,pre(h){if(!h.ally)h.more*=1+Math.min(40,mem().war||0)/100}},
 t_overtime:{form(on){if(on)return;const P=G.P;for(const id in P.cds)P.cds[id]=0;P.buff('overt',8,{atkSpd:25,castSpd:25},{icon:'extra-time',name:'Overtime'})}},
 t_rewind:{tick(){const m=mem(),l=m.past||(m.past=[]);l.push(G.P.hp);if(l.length>12)l.shift()},enter(){mem().past=[]},low(P){const l=mem().past;if(!l?.length||!ready('rewind',30))return;const v=Math.min(P.maxHp,Math.max(...l.slice(0,3)));if(v<=P.hp)return;P.hp=v;word(P,'Rewind',0xa8e4f4,20);for(let i=0;i<3;i++)G.later(i*.07,()=>fx.ring({x:P.x,z:P.z,r:3.4-i,c:0x8fd4e8,t:.4,w:.08}));sfx('teleport',P,.7)}},
 t_grain:{hit(h){if(own(h)&&ready('grain',.04))lessCd(.1)}},
 t_stillness:{cast(sk,n,q){if(q?.echo||!count('still8',8))return;const P=G.P;G.later(.3,()=>{fx.ring({x:P.x,z:P.z,r:8,c:0xa8e4f4,t:.7,w:.06});fx.ring({x:P.x,z:P.z,r:5,c:0xffffff,t:.5,w:.04});word(P,'The clock stops',0xc8f0ff,19);afflict('stun',1.6,8);sfx('tone3',P)})}},
 /* The Scales */
 t_verdict:{pre(h){if(own(h)&&share(h.tgt)>share(G.P))h.more*=1.22},hurt(o){if(o.src?.maxHp&&share(o.src)<=share(G.P))o.dmg*=.88}},
 t_tip:{hit(h){const t=h.tgt;if(!own(h)||!t.alive||t.tTip||t.hp>t.maxHp*.5)return;t.tTip=1;G.later(.12,()=>{if(!t.alive)return;fx.slash({x:t.x,z:t.z,y:1.2,ang:R(0,TAU),r:1.6,arc:2.8,c:0xe8c8d8,c2:0xffffff,t:.24,tilt:R(-.6,.6)});one(t,1.8,'phys',{kb:1.5})})}},
 t_debt:{take(h,n,P){if(!h.dot&&!h.debt)P.gain(P.s.maxMp*Math.min(1,h.dmg/pool()))}},
 t_tare:{hit(h){if(!own(h))return;if(h.basic){if(ready('tareA',.33))G.P.gain(2)}else if(h.sk&&ready('tareB',.33))heal(.008)}},
 t_interest:{},   // lives in heal() above
 t_ballast:{final(s){s.dmg=(s.dmg||0)+Math.floor(Math.min(s.str,s.int,s.agi,s.vit)/10)*3}},
 t_measure:{final(s){const a=s.attack||0,b=s.spell||0;s.attack=Math.max(a,b*2/3);s.spell=Math.max(b,a*2/3)}},
 /* keystones */
 k_graveyard:{pre(h){h.ally?h.more*=1.6:own(h)&&(h.more*=.55)}},
 k_lastone:{final(s){s.maxHp=Math.max(1,Math.round(s.maxHp/2))},pre(h){if(own(h))h.more*=1.35},kill(){heal(.04)}},
 k_clockwork:{final(s){s.critC=0},pre(h){if(!own(h))return;h.crit=false;if(count('clockw',4)){h.more*=2.6;word(h.tgt,'Tick',0xffe0a0,15)}}},
 k_fuse2:{pre(h){if(own(h))h.more*=h.tags.includes('area')?1.4:.7}},
 k_borrowed:{final(s){s.cd*=.5},cast(sk,n,q){const P=G.P;if(q?.echo||P.form>0&&P.beast)return;if(mx('k_mind'))P.mp=Math.max(0,P.mp-P.s.maxMp*.03);else P.hp=Math.max(1,P.hp-P.maxHp*.03)}},
 k_now:{tick(){const P=G.P,up=Math.floor(G.time/5)%2===0,m=mem();if(m.tide===up)return;m.tide=up;P.unbuff(up?'ebb':'flood');P.buff(up?'flood':'ebb',5.3,{},{icon:'big-wave',name:up?'High tide':'Low tide'});if(!G.safe){fx.ring({x:P.x,z:P.z,r:up?3:1.4,c:up?0x8fe4ff:0x46607a,t:.45});if(up)sfx('buff',P,.4)}},pre(h){if(own(h))h.more*=Math.floor(G.time/5)%2===0?1.6:.8}},
 k_evenhand:{},   // lives in PRE above
 k_glasssc:{pre(h){if(own(h))h.more*=.75+.8*clamp(share(G.P),0,1)}}});
const spares=()=>{if(!ready('spares',.4))return;shield(.2);lessCd(2);fx.ring({x:G.P.x,z:G.P.z,r:1.8,c:0xe0b070,t:.3})};
