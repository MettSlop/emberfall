// Blaze: kill after kill the hero catches fire. The chain runs on a short clock; every kill winds it up again.
// Brighter means faster, and louder: bodies burst, the dark sends more, and at the top something with a name comes for the light.
// G.blaze={n kills in the chain, t seconds left, T full clock, tier 0..5, glow 0..1}. When it goes out it pays gold and experience, from tier 3 on an item; dying pays nothing.
import {G,diff} from './game.js';
import {S} from '../core/state.js';
import {area} from './combat.js';
import {lootItem,drop,takeItem} from './loot.js';
import {gainXp} from './player.js';
import {FOE,FOEMOD} from '../data/foes.js';
import {hook} from './mech.js';
import {stage} from '../gfx/stage.js';
import * as fx from '../gfx/fx.js';
import {TEX} from '../gfx/fx.js';
import {on,emit,R,RI,TAU,chance,clamp,dist,wpick,pick,shuffle} from '../core/util.js';
import {sfx,buzz} from '../core/audio.js';
/* at: kills needed; T: seconds on the clock; burst: chance that a body goes up; s: stats while it burns; call: seconds between two bands from the dark */
export const TIER=[{n:'',at:0,T:7.5,burst:0},
 {n:'Kindled',at:8,T:7.2,burst:0,s:{moveSpd:3,dmg:4}},{n:'Alight',at:22,T:6.6,burst:.15,s:{moveSpd:4,atkSpd:3,castSpd:3,dmg:8}},{n:'Blazing',at:45,T:6,burst:.28,call:14,s:{moveSpd:5,atkSpd:5,castSpd:5,dmg:13}},
 {n:'Wildfire',at:80,T:5.4,burst:.4,call:11,s:{moveSpd:6,atkSpd:7,castSpd:7,dmg:19}},{n:'Inferno',at:125,T:5,burst:.55,call:9,s:{moveSpd:8,atkSpd:9,castSpd:9,dmg:26}}];
const B=G.blaze={n:0,t:0,T:7,tier:0,glow:0,call:0,hunt:0};
const NAMES=['Moth','Snuffer','Cold Hand','Lampbreaker','Wickeater','The Hush','Cinder Thief','Nightwarden'];
const live=()=>G.level&&!G.safe&&G.P&&G.P.alive;
const stop=()=>{B.n=B.t=B.tier=0;G.maxTok=0;G.P&&G.P.unbuff('blaze')};
const clock=t=>TIER[t].T*(1+(G.P?.s.blazeT||0)/100);
export function add(n,sec=9){if(!live())return;B.n+=n;B.T=clock(B.tier);B.t=Math.min(B.T,B.t+sec);while(B.tier<5&&B.n>=TIER[B.tier+1].at)rise();emit('blaze',B)}
export const wind=s=>{if(B.n)B.t=clamp(B.t+s,.05,clock(B.tier))};
function rise(){const P=G.P,q=TIER[++B.tier];B.T=B.t=clock(B.tier);if(B.tier>(S.st.blaze||0))S.st.blaze=B.tier;P.buff('blaze',1e9,q.s,{});G.maxTok=B.tier>2?G.crowd()+(B.tier>3?2:1):0;if(q.call)B.call=Math.min(B.call||3.5,3.5);
 fx.ring({x:P.x,z:P.z,r:3+B.tier,c:0xffb050,t:.55});fx.flash(P.x,P.z,0xff8a2a,18+B.tier*5,10+B.tier*2,.5);fx.burst({x:P.x,y:.3,z:P.z,n:10+B.tier*5,tex:[TEX.flame,TEX.glow],c:[0xffe0a0,0xff3a00],s:[1.1,.08],life:[.5,1],spd:[2,5+B.tier],up:[2,6],k:1.8});sfx(B.tier>2?'form':'formReady',P,B.tier>2?.55:.7,.85+B.tier*.08);fx.shake(.15+B.tier*.08);buzz(25+B.tier*8);emit('blazeUp',B.tier,q);hook('blaze',B.tier)}
/* the chain is over: what it was worth */
function out(){const P=G.P,n=B.n,t=B.tier;stop();emit('blaze',B);if(t<1||!P||!P.alive)return;const lv=G.area?.lv||S.lv,k=n*[0,.25,.35,.5,.65,.8][t],gold=Math.round((4+lv*1.5)*Math.pow(1.03,lv)*k*.38*diff().loot),xp=(8+lv*2.3)*Math.pow(1.035,lv)*k*.5*diff().xp;
 S.st.bestBlaze=Math.max(S.st.bestBlaze||0,n);gainXp(xp);const it=t>2?lootItem({lv,mf:[0,0,0,60,140,260][t],min:t>4?3:2}):null;if(G.safe){S.gold+=gold;emit('gold',gold);if(it)takeItem(it);emit('blazeEnd',{n,t,gold});return}
 for(let i=0,m=Math.min(3+t*2,12);i<m;i++)drop({x:P.x+R(-1,1),z:P.z+R(-1,1),gold:Math.max(1,Math.round(gold/m))});if(it)drop({x:P.x,z:P.z,item:it});
 fx.burst({x:P.x,y:1,z:P.z,n:14,tex:TEX.smoke,c:[0xffa050,0x201010],s:[.6,1.5],life:[.5,1],spd:[.6,2.4],up:[.6,2],add:0,a:.45});sfx('formEnd',P,.6);emit('blazeEnd',{n,t,gold})}
/* a spot at the edge of the light, with open ground between */
function rim(d0=9,d1=13){const P=G.P;for(let k=0;k<40;k++){const a=R(0,TAU),d=R(d0,d1),x=P.x+Math.sin(a)*d,z=P.z+Math.cos(a)*d;if(G.level.in(x,z)&&G.level.D(x,z)>.9&&G.level.los(P.x,P.z,x,z,.1))return{x,z}}return null}
const table=()=>G.area?.enc?.find(e=>e.t)?.t;
function call(){const t=table(),q=t&&rim();if(!q||G.foes.filter(f=>f.awake).length>13)return;const cr=G.escort?.(q.x,q.z,1+B.tier,{awake:1,noLoot:1,r0:.3,r:2.4}),n=cr?B.tier>3?2:1:1+B.tier+RI(0,1);for(let i=0;i<n;i++){const p=G.level.spot(Math.random,.8,q.x,q.z,2.4);G.later(i*.12,()=>{if(live())G.spawn(wpick(t),p.x,p.z,{awake:1,rise:1})})}sfx('dread',q,.7)}
function hunter(){const el=G.area?.enc?.find(e=>e.el&&e.el.length)?.el,q=rim(8,11);if(!el||!q||!FOE[el[0]])return false;B.hunt=G.area;const f=G.spawn(pick(el),q.x,q.z,{rank:'champ',awake:1,rise:1,name:pick(NAMES),mods:shuffle(Object.keys(FOEMOD)).slice(0,G.area.lv>=8?2:1)});f.hunter=1;emit('hunter',f);sfx('roar',f);fx.shake(.6);return true}
on('kill',(f,h)=>{if(!live()||f.d?.critter)return;const P=G.P;add(f.boss?(G.foes.some(o=>o.boss&&o.alive)?1:12):f.elite?5:f.rank==='magic'?2:1);sfx('star',P,.28+Math.min(.3,B.n*.006),.8+Math.min(1.1,B.n*.018));
 if(f.hunter){drop({x:f.x,z:f.z,item:lootItem({lv:f.lv,mf:200,min:3})})}
 /* bodies that burst take their neighbours along */
 if(!f.boss&&chance(TIER[B.tier].burst)&&!h?.devour){const m=f.maxHp,x=f.x,z=f.z;G.later(R(.12,.24),()=>{if(!live())return;fx.boom(x,z,2.1,'fire',{sh:.22});area(G.P,{x,z,r:2.7,m:0,flat:m*(f.elite?.12:.38),el:'fire',tags:['area'],proc:1,kb:2.6,quiet:1});sfx('boom',{x,z},.6,1.15);G.jolt&&G.jolt(x,z,2.4)})}
 /* the last one of a real fight falls slowly */
 if(B.n>=5&&!f.boss&&!G.foes.some(o=>o.alive&&o.awake&&!o.hidden&&dist(o,P)<20)){G.slow(.45,.28);stage.c.zoom*=.94}});
on('devour',()=>add(2));on('perfect',(s,pf)=>{if(pf)wind(2)});on('counter',()=>add(2,3));on('playerDied',()=>{stop();emit('blaze',B)});
on('area',A=>{if(G.safe){if(B.n)out()}else if(B.n)B.t=clock(B.tier)+3});on('boss',b=>{if(b&&B.n)B.t=clock(B.tier)+6});
export const singe=d=>{if(B.n&&d>0)B.t=Math.max(.3,B.t-clamp(d/G.P.maxHp*9,.3,2.2))};
export function tickBlaze(dt){const P=G.P,g=[0,.12,.22,.4,.65,1][B.tier];B.glow+=(g-B.glow)*Math.min(1,dt*3);if(!P||!P.A)return;
 if(B.n>0&&!G.scripted){if(G.safe){out();return}const calm=!G.foes.some(f=>f.alive&&f.awake&&dist(f,P)<16);B.t-=dt*(calm&&P.stillT<.4?.62:1);if(B.t<=0){out();return}
  const q=TIER[B.tier];if(q.call&&!G.foes.some(f=>f.boss&&f.awake)){B.call-=dt;if(B.call<=0){B.call=q.call*R(.85,1.2);if(!(B.tier>4&&B.hunt!==G.area&&hunter()))call()}}}
 if(B.glow<=.05&&B.lit){B.lit=0;P.A.mat.u.uGlow.value.set(0,0,0)}if(B.glow>.05){B.lit=1;const n=dt*B.glow*46;if(Math.random()<n)fx.burst({x:P.x,y:.25+Math.random()*1.3,z:P.z,n:1+(B.tier>3),tex:TEX.flame,c:[0xffc860,0xff2a00],s:[.45+B.glow*.55,.08],life:[.3,.6],spd:[.1,.6],up:[1.2,2.6+B.glow],rad:.42,drag:1,k:1.4});
  P.A.mat.u.uGlow.value.set(B.glow*(.34+.1*Math.sin(G.time*11)),B.glow*(.09+.03*Math.sin(G.time*13)),0);
  if(B.tier>2&&(B.lk=(B.lk||0)-dt)<=0){B.lk=[0,0,0,.2,.14,.09][B.tier];fx.licks(2+(B.tier>4),.34,()=>{const a=R(0,TAU),d=R(.25,.6);return{x:P.x+Math.sin(a)*d,z:P.z+Math.cos(a)*d,k:.55+B.glow*.35}},{h:[.7,1.3],w:.8})}
  if(B.tier>2&&Math.hypot(P.vx,P.vz)>3&&(B.st=(B.st||0)+dt)>.16){B.st=0;fx.decal({x:P.x,z:P.z,r:.6,tex:TEX.scorch,c:0x1a0602,t:2.2,a:.5});fx.burst({x:P.x-Math.sin(P.ang)*.3,y:.1,z:P.z-Math.cos(P.ang)*.3,n:2,tex:TEX.flame,c:[0xffa030,0xff1a00],s:[.6,.06],life:[.4,.8],spd:[0,.3],up:[.5,1.2],rad:.2,k:1.2})}}}
