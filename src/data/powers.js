// Class powers: what a full Hunger buys. Every class has one, on the button beside the attack button. P.form counts the seconds it still burns, P.formT all of them.
// POWER[origin]={n, icon, t: seconds, min: Hunger it needs, hint: first-time text, s: one line, d: text, claws: the four skills Ember Form fights with}. Effects: mechanics w_<origin> below, granted by the class.
// Only the Emberborn change shape (P.beast): claws and four skills of their own (src:'form'), which burn time (`burn`, in Hunger) instead of Mana.
import {skill} from '../sim/skills.js';
import {mech} from '../sim/mech.js';
import {addSource} from '../sim/stats.js';
import {G} from '../sim/game.js';
import {S} from '../core/state.js';
import {hit,area} from '../sim/combat.js';
import * as fx from '../gfx/fx.js';
import {TEX,EL,put,play,licks,chips,out} from '../gfx/fx.js';
import {R,TAU,dist,angTo,clamp,on} from '../core/util.js';
import {sfx,buzz} from '../core/audio.js';
import {run,gather,glyph,puff,glide,safeSpot} from '../sim/skillkit.js';
const DIR=(o,a,d)=>({x:o.x+Math.sin(a)*d,z:o.z+Math.cos(a)*d});
export const POWER={
 soldier:{n:'Stand Fast',icon:'shield-echoes',t:8,min:100,hint:'You are full. Stand fast.',s:'Shrug off blows and strike back',d:'For 8 seconds you take 40% less damage and nothing stuns, slows or pushes you. Whoever strikes you is struck back for 160% damage.'},
 scholar:{n:'Open Book',icon:'open-book',t:8,min:100,hint:'You are full. Open the book.',s:'Three stronger skills, free of Mana',d:'For 8 seconds the book lies open: your next three skills cost no Mana and deal 60% more damage.'},
 thief:{n:'Gone',icon:'hidden',t:8,min:100,hint:'You are full. Be gone.',s:'Vanish, then strike from nowhere',d:'Nobody sees you for 3 seconds, or until you strike. That first strike is critical and deals double damage. You keep 25% critical chance until 8 seconds have passed.'},
 ember:{n:'Ember Form',icon:'fire-silhouette',t:10,min:40,hint:'You are full. Become fire.',s:'Become fire, claw down the big ones',d:'You become fire and fight with claws. A full Hunger burns for 10 seconds, and claw skills burn it faster. Elites and bosses take 60% more damage from you, others 15%, and while you claw at a big one the fire burns 40% slower. Needs 40 Hunger. Tap again to turn back and keep what is left.',claws:['c_rend','c_bite','c_wing','c_sun']}};
POWER.tinker={n:'Full Steam',icon:'steam-blast',t:8,min:100,hint:'You are full. Full steam.',s:'Your machines run red-hot',d:'Two Spitkettles jump out of your pack. For 8 seconds all your machines run red-hot, twice as many may stand, and skills come back twice as fast. When it is over every machine lets off its steam in one blast and stays whole.'};
export const powerOf=()=>POWER[S.origin]||POWER.soldier;
addSource(()=>({mx:{['w_'+(POWER[S.origin]?S.origin:'soldier')]:1}}));
const on8=()=>G.P&&G.P.form>0;
/* ================= Soldier ================= */
const FREE={im_stun:1,im_slow:1,im_chill:1,im_freeze:1};
mech({w_soldier:{form(o){const P=G.P;if(!o)return P.unbuff('w_fast');P.buff('w_fast',999,{dr:40,mx:FREE},{icon:'shield-echoes',name:'Stand Fast'});fx.boom(P.x,P.z,3.4,'phys',{sh:.45});fx.slabs(P.x,P.z,2,1.3,{n:12,heat:0});for(let i=0;i<3;i++)G.later(i*.1,()=>fx.ring({x:P.x,z:P.z,r:2.6+i*1.5,c:0xffd890,t:.5,w:.1}));for(const f of G.near(P.x,P.z,4))f.push(angTo(P,f),7);sfx('slamBig',P);
   run(1e6,(k,dt,z)=>{if(!on8()||!P.alive){z.dead=1;return}const e=Math.min(1,z.age*4,P.form*3),y=G.level.height(P.x,P.z);put('dome','shell_dust',P.x,y-.05,P.z,1.55*e,2.7*e,1.55*e,0,z.age*.5,0,0,.3,0);if(Math.random()<dt*14){const a=R(0,TAU);fx.burst({...DIR(P,a,1.5),y:.15,n:1,tex:TEX.glow,c:[0xffe6b0,0xc07a20],s:[.16,.03],life:[.5,.9],spd:[0,.2],up:[1,2.2],k:1.8})}})},
  hurt(h){const P=G.P,s=h.src;if(!on8()||!s||!s.alive||s===P||dist(s,P)>5||s.wfT>G.time)return;s.wfT=G.time+.3;G.later(.05,()=>{if(!s.alive||!P.alive)return;hit(s,{m:1.6,el:P.wel||S.gear.weapon?.el||'phys',tags:['attack','melee'],proc:1,kb:3,stag:4,ang:angTo(P,s)});fx.slash({x:P.x,z:P.z,ang:angTo(P,s),r:2.8,arc:1.6,c:0xffc870,c2:0xffffff,t:.2});sfx('parry',P)})}}});
/* ================= Scholar ================= */
export const PAGES=()=>S.turn==='chapter'&&S.origin==='scholar'?7:3,PAGE_POW=()=>PAGES()>3?1.25:1.6;
mech({w_scholar:{form(o){const P=G.P;if(!o){P.page=0;P.unbuff('w_book');return}P.page=PAGES();P.buff('w_book',999,{},{icon:'open-book',name:'Open Book',max:9});P.buffs.w_book.n=P.page;gather(P.x,P.z,'shadow',{r:3,n:22,y:1.4});glyph(P.x,P.z,2.6,0x8fb4ff,1.4);sfx('page',P);sfx('buff',P);
   run(1e6,(k,dt,z)=>{if(!on8()||!P.alive||!(P.page>0)){z.dead=1;return}const y=G.level.height(P.x,P.z);for(let i=0;i<P.page;i++){const a=z.age*1.9+i/P.page*TAU,p=DIR(P,a,1.25),Y=y+1.35+Math.sin(z.age*2.4+i*2)*.14;fx.im(p.x,Y,p.z,1.5,TEX.glow,0x6a9cff,.8);fx.im(p.x,Y,p.z,.72,TEX.symbol,0xe6f0ff,1,2,Math.sin(z.age*2+i)*.3);if(Math.random()<dt*9)fx.burst({x:p.x,y:1.3,z:p.z,n:1,tex:TEX.star,c:[0xffffff,0x5a8cff],s:[.24,.03],life:[.4,.8],spd:[.1,.5],up:[-.4,.4],k:1.6})}})}}});
/* ================= Thief ================= */
mech({w_thief:{form(o){const P=G.P;if(!o){P.unseen=0;P.unbuff('w_gone');return}P.unseen=G.time+3;P.buff('w_gone',999,{crit:25,moveSpd:20},{icon:'hidden',name:'Gone'});for(const f of G.foes)if(f.alive&&f.cur&&!f.boss&&dist(f,P)<14)f.cancel();puff(P.x,P.z,[0x9a86c8,0x120c1c],22,{s:1.5,k:2.4});licks(8,.6,i=>({...DIR(P,i/8*TAU,.5),wait:R(0,.06)}),{mt:'dark',h:[1.2,2.1]});fx.ring({x:P.x,z:P.z,r:3.4,c:0x8a6ae0,t:.4});P.dress();sfx('teleport',P);
   run(8.2,(k,dt,z)=>{if(!P.alive||!on8()){z.dead=1;return}if(!(P.unseen>G.time)){z.dead=1;P.unseen=0;P.dress();puff(P.x,P.z,[0x9a86c8,0x120c1c],10);sfx('reveal',P,.6);return}if(Math.random()<dt*16)fx.burst({x:P.x,y:.5,z:P.z,n:1,tex:TEX.smoke,c:[0x7a62b0,0x0c0814],s:[.5,1.2],life:[.4,.8],spd:[.1,.5],up:[.2,.9],add:0,a:.35,rad:.3})})},
  pre(h){const P=G.P;if(h.ally||h.proc)return;if(P.unseen>G.time){P.unseen=0;P.goneT=G.time;fx.shake(.35);buzz(30);sfx('crit',P)}if(P.goneT===G.time){h.crit=true;h.more*=2}}}});
/* ================= Emberborn: claws of fire =================
 burn: Hunger a cast eats. Rank grows with the hero (skBase). They count as attacks, so weapon damage and Strength feed them. */
const T4=['attack','melee','area'],FL=[0xffd27a,0xff3a0a];
const rake=(P,a,r,n=3,k=1)=>{for(let i=0;i<n;i++)G.later(i*.028,()=>fx.slash({x:P.x,z:P.z,y:.75+i*.36,ang:a+(i-1)*.1,r:r*(1-.06*Math.abs(i-1)),arc:2.1,c:0xff5a14,c2:0xfff0c0,dir:k,t:.26,tilt:k*(.28-i*.12),r0:.38}))};
skill({id:'c_rend',src:'form',n:'Rend',icon:'claw-slashes',el:'fire',tags:['attack','melee'],mp:0,burn:7,cd:1.1,rng:8,anim:'Dualwield_Chop',castT:.42,hitF:.5,m:2.5,s:'Leap at a foe and tear it open',rows:[['The tear',1]],
 d:'Leap up to 8 metres at a foe and tear it open for {m} damage. It Bleeds and Burns.',
 start(x){const P=x.P,h=.42/P.s.cspd*.5,sx=P.x,sz=P.z,t=x.tgt,to=t?DIR(t,angTo(t,P),t.r+.75):DIR(P,x.ang,4),e=safeSpot(to.x,to.z);P.iframe=Math.max(P.iframe,h+.05);let a=null;const rb=fx.ribbon({c:0xff6a1a,w:.7,n:12,k:1.8});fx.burst({x:sx,y:.3,z:sz,n:10,tex:TEX.flame,c:FL,s:[.9,.1],life:[.2,.45],spd:[1,3],up:[.5,2],k:1.3});sfx('dodge',P);
  run(h,(k,dt,z)=>{if(!a)a=P.act;else if(P.act!==a){z.dead=1;return}glide(P,sx+(e.x-sx)*k,sz+(e.z-sz)*k);P.fly=Math.sin(k*Math.PI)*.9;P.place();rb.push(P.x,P.y+P.fly+1.2,P.z)},()=>{P.fly=0;P.place();rb.end()})},
 cast(x){const P=x.P,t=x.tgt;P.fly=0;rake(P,x.ang,3.5,3,1);G.later(.09,()=>rake(P,x.ang,3.5,3,-1));const l=x.area({r:2.8,arc:2.2,ang:x.ang},1,{st:{bleed:1.6,burn:.8},kb:1.4,stag:4});if(l.length){G.hitstop(.05);const f=t&&t.alive?t:l[0];fx.burst({x:f.x,y:1.1,z:f.z,n:14,tex:TEX.glow,c:FL,s:[.34,.03],life:[.3,.7],spd:[3,9],up:[1,5],grav:9,k:2.2,dir:x.ang,arc:.9});fx.shake(.25)}sfx('hitBig',P)}});
skill({id:'c_bite',src:'form',n:'Bite',icon:'fangs',el:'fire',tags:['attack','melee'],mp:0,burn:0,cd:6,rng:4,anim:'1H_Stab',castT:.5,hitF:.44,m:3.4,s:'Eat a piece. It feeds the fire',rows:[['The bite',1]],
 d:'Bite a piece out of one foe for {m} damage. Heals 10% of your Life and gives back 5 Hunger, 10 from elites and bosses.',
 cast(x){const P=x.P,f=x.tgt;if(!f||!f.alive||dist(P,f)>f.r+5){sfx('swing',P);return}const big=f.boss||f.elite;const y=f.height*.55;play(.3,k=>{const o=k<.45?1-k/.45:0;for(const s of[-1,1])put('gl_cres','blood',f.x,G.level.height(f.x,f.z)+y+s*(.12+o*1.1),f.z,1.5,1.5,1.5,s>0?-1.57:1.57,x.ang,0,Math.max(0,(k-.6)/.4),.3,.5)});
  hit(f,{...x.h(1),kb:.5,stag:5,st:{bleed:2}});P.heal(P.maxHp*.1);P.fuel(big?10:5);G.souls(f,big?6:3);fx.burst({x:f.x,y,z:f.z,n:18,tex:[TEX.glow,TEX.flame],c:FL,s:[.5,.05],life:[.3,.7],spd:[2,6],up:[1,4],k:1.8});G.hitstop(.07);fx.shake(.3);buzz(25);sfx('devour',P,.6)}});
skill({id:'c_wing',src:'form',n:'Wingbeat',icon:'feathered-wing',el:'fire',tags:T4,mp:0,burn:10,cd:5,rng:6,noFace:1,anim:'2H_Spin',castT:.5,hitF:.42,m:1.2,s:'Throw everything back',rows:[['The gust',1]],
 d:'One beat of your wings throws back everything around you for {m} damage and hits their balance hard. Nothing touches you while you do it.',
 start(x){x.P.iframe=Math.max(x.P.iframe,.45);gather(x.P.x,x.P.z,'fire',{r:2.4,n:14})},
 cast(x){const P=x.P,r=5.4,ox=P.x,oz=P.z,Y=G.level.height(ox,oz)-.05;x.area({r},1,{st:{burn:.6,stun:.5},kb:8,stag:12});play(.5,k=>{const d=r*x.aoe*(.2+.8*out(k,2.4));for(let i=0;i<3;i++)put('fx_wave','fire',ox,Y,oz,d,1+d*.1*Math.min(1,k*5),d,0,i*TAU/3+k*.8,0,.18+k**1.8*.8,i*.3,0)});fx.slash({x:ox,z:oz,y:.9,ang:x.ang,r:4.2,arc:5.6,c:0xc83a08,c2:0xffb060,t:.32,r0:.55});puff(ox,oz,[0xb0a090,0x302820],16,{y:.3,s:1.4,k:4});fx.shake(.45);sfx('swingBig',P);sfx('slam',P)}});
skill({id:'c_sun',src:'form',n:'Last Light',icon:'sun-radiations',el:'fire',tags:T4,mp:0,burn:0,cd:3,rng:8,anim:'1H_Jump_Chop',castT:.95,hitF:.68,m:1,s:'Spend all the fire in one blow',rows:[['With no fire left',2],['With a full fire',10]],
 d:'Leap up and come down as a falling sun: 200% damage around you and 80% more for every 10 Hunger still burning. It burns everything you have and ends Ember Form.',
 start(x){const P=x.P,h=.95/P.s.cspd*.68,sx=P.x,sz=P.z,t=x.tgt,to=t?DIR(t,angTo(t,P),t.r+.6):DIR(P,x.ang,4.5),e=safeSpot(to.x,to.z);P.iframe=Math.max(P.iframe,h+.25);x.left=clamp(P.form/P.full,0,1);P.form=Math.max(P.form,h+.3);glyph(e.x,e.z,4.4*x.aoe,0xff7a1a,h,{spin:2.4});gather(sx,sz,'fire',{r:3.4,n:22});sfx('ultCharge',P,.7);let a=null;const rb=fx.ribbon({c:0xff8a2a,w:.9,n:14,k:2.2});
  run(h,(k,dt,z)=>{if(!a)a=P.act;else if(P.act!==a){z.dead=1;return}const q=k<.18?0:(k-.18)/.82;glide(P,sx+(e.x-sx)*q,sz+(e.z-sz)*q);P.fly=Math.sin(Math.min(1,q*1.02)*Math.PI)**.7*4.2;P.place();rb.push(P.x,P.y+P.fly+1.3,P.z);const y=P.y+P.fly+1.2;fx.im(P.x,y,P.z,3.4*k,TEX.glow,0xff5a14,.45);fx.im(P.x,y,P.z,2.2*k,TEX.star2,0xffb050,.7,1.4,z.age*4);if(Math.random()<dt*50)fx.burst({x:P.x,y:P.fly+1,z:P.z,n:1,tex:TEX.flame,c:FL,s:[1,.1],life:[.3,.6],spd:[.3,1.4],up:[-1,1],k:1.3})},()=>{P.fly=0;P.place();rb.end()})},
 cast(x){const P=x.P,r=4.6,rr=r*x.aoe,L=x.left??0,c={x:P.x,z:P.z};P.fly=0;x.area({...c,r},2+8*L,{st:{burn:2},kb:6,stag:10+10*L});fx.boom(c.x,c.z,rr*.62,'fire',{sh:.7+.5*L});play(.6,k=>{const d=rr*(.25+.8*out(k,2.4)),Y=G.level.height(c.x,c.z)-.05;for(let i=0;i<2;i++)put('fx_wave','fire',c.x,Y,c.z,d,1.4+d*.14,d,0,i*2.2+k*.6,0,.12+k**1.7*.86,i*.4,0)});for(let i=0;i<3;i++)G.later(i*.08,()=>fx.ring({...c,r:rr*(1+i*.35),c:i?0xd8420c:0xff9a4a,t:.45+i*.1,w:.1}));fx.slabs(c.x,c.z,rr*.55,2,{heat:.5});chips('rk_slab*','rock',c.x,c.z,{n:12,s:[.25,.6],spd:[3,9],up:[5,11],rad:1.2,heat:.6});licks(8,.9,i=>{const a=i/8*TAU,d=rr*R(.5,.95);return{...DIR(c,a,d),wait:d/rr*.12}},{h:[1,2]});fx.decal({...c,r:rr*.7,tex:TEX.scorch,c:0xff5a10,add:1,t:2.4,a:.6});G.hitstop(.1);G.slow(.4,.3);buzz(70);sfx('meteorHit',c);P.form=Math.min(P.form,.18)}});
