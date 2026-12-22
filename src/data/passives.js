// Passive skills: rules, not numbers. S.psk={id:rank 1..3}, S.pslots = the slotted ones (3, a 4th from level 25).
// Learned by devouring a kind of foe often enough, by level, from the first boss or from the trainer (TRAINER, trainPassive).
// passive({id,n,icon,from,d:(r)=>text, st:(r)=>stats}); the rule itself is MECH[id]. n in a hook = rank.
import {mech} from '../sim/mech.js';
import {addSource} from '../sim/stats.js';
import {G} from '../sim/game.js';
import {S,save} from '../core/state.js';
import {FOE} from './foes.js';
import {hit,area,shoot,addStatus,has,clearStatus} from '../sim/combat.js';
import {castCtx} from '../sim/skills.js';
import {heroSpec} from '../sim/hero.js';
import * as fx from '../gfx/fx.js';
import {TEX,EL} from '../gfx/fx.js';
import {R,TAU,dist,angTo,angDiff,pick,clamp,chance,on,emit} from '../core/util.js';
import {sfx,buzz} from '../core/audio.js';
import {run,blast,behind,bolt,arcTo,puff,glyph,Ally,insts,tone,fit} from '../sim/skillkit.js';
export const PSK={};
const passive=o=>{PSK[o.id]=o;return o};
const V=(a,b,c)=>r=>[a,b,c][clamp(r,1,3)-1];                    // value per rank
const DIR=(o,a,d)=>({x:o.x+Math.sin(a)*d,z:o.z+Math.cos(a)*d});
const F=(f,n=5)=>({f,n}),L=lv=>({lv}),T=gold=>({gold});
const near=(r,x=G.P.x,z=G.P.z)=>G.near(x,z,r);
const word=(s,c)=>fx.num(G.P.x,2.7,G.P.z,s,{c,size:15,t:.9});
/* ---- learned by level ---- */
{const v=V(1.2,1.7,2.3);passive({id:'p_toll',n:'Fifth Toll',icon:'ringing-bell',from:L(3),d:r=>`Every fifth hit rings like a bell: ${v(r)*100|0}% damage to everything around the foe.`});
mech({p_toll:{hit(h,n){const P=G.P;if(h.ally)return;P.toll=(P.toll||0)+1;if(P.toll<5)return;P.toll=0;const q={x:h.tgt.x,z:h.tgt.z};G.later(.03,()=>{blast(q.x,q.z,2.6,v(n),'phys',{stag:3,kb:2.5});fx.ring({...q,r:3.2,c:0xffd76a,t:.35,w:.1});fx.ring({...q,r:2.2,c:0xfff6cf,t:.45,w:.06});fx.flash(q.x,q.z,0xffd76a,9,6,.2);fx.shake(.15);sfx('bell',q)})}}})}
{const v=V(2,2.7,3.4);passive({id:'p_breath',n:'Held Breath',icon:'wind-hole',from:L(6),d:r=>`After a perfect dodge, foes near you crawl for ${v(r)} seconds and your next skill costs no Mana.`});
mech({p_breath:{perfect(src,n,pf){if(pf===false)return;const P=G.P;for(const f of near(7))addStatus(f,'slow',v(n),70,P);P.buff('breath',5,{mpCost:-100},{icon:'wind-hole',name:'Held Breath'});fx.ring({x:P.x,z:P.z,r:7,c:0xbfe0ff,t:.5,w:.08});fx.decal({x:P.x,z:P.z,r:7,tex:TEX.light2,c:0x5a88b0,add:1,t:v(n),a:.3,fadeIn:.1})},cast(){const b=G.P.buffs.breath;if(b)G.P.unbuff('breath')}}})}
{const v=V(.25,.35,.5);passive({id:'p_keen',n:'Keen Edge',icon:'bowie-knife',from:L(12),d:r=>`Critical hits take ${v(r)} seconds off all your cooldowns, up to four times a second.`});
mech({p_keen:{crit(h,n){const P=G.P;if(h.ally||P.keenT>G.time)return;P.keenT=G.time+.25;for(const k in P.cds)if(P.cds[k]>0)P.cds[k]-=v(n)}}})}
{const v=V(15,22,30),w=V(60,80,100);passive({id:'p_glut',n:'Gluttony',icon:'fangs',from:L(18),d:r=>`Devouring gives a shield worth ${v(r)}% of Life, and your next skill hits ${w(r)}% harder.`});
mech({p_glut:{devour(f,n){const P=G.P;P.addShield(P.maxHp*v(n)/100,10);P.buff('glut',12,{},{icon:'fangs',name:'Gluttony',on:0});fx.ring({x:P.x,z:P.z,r:2.4,c:0xffa040,t:.5})},cast(){const b=G.P.buffs.glut;if(b&&!b.on){b.on=1;b.t=Math.min(b.t,1.6)}},pre(h,n){if(h.sk&&G.P.buffs.glut?.on)h.more*=1+w(n)/100}}})}
/* ---- Ashen Woods ---- */
{const v=V(.9,1.3,1.8);passive({id:'p_thorns',n:'Bramble Hide',icon:'thorned-arrow',from:F('thornling',6),d:r=>`When you are hit, thorns burst out of you: ${v(r)*100|0}% damage around you and foes are slowed.`});
mech({p_thorns:{hurt(o,n){const P=G.P;if(P.thornT>G.time)return;P.thornT=G.time+.6;G.later(.02,()=>{blast(P.x,P.z,3,v(n),'phys',{st:{slow:.7},kb:2.5});const pts=Array.from({length:10},(_,i)=>i/10*TAU+R(-.1,.1));insts('thorn',10,.7,(i,a,o)=>{const e=Math.min(1,a/.08)*Math.min(1,(.7-a)/.2),q=DIR(P,pts[i],1.9);o.x=q.x;o.z=q.z;o.sx=o.sz=.5*e;o.sy=1.5*e;o.ry=pts[i];o.rx=.7});sfx('thorns',P)})}}})}
{const v=V(5,7,9);passive({id:'p_rush',n:'Bloodrush',icon:'wolf-head',from:F('ashwolf',5),d:r=>`Each kill makes you 6% faster at moving and attacking for 5 seconds. Stacks ${v(r)} times.`});
mech({p_rush:{kill(f,n){G.P.buff('rush',5,{moveSpd:6,atkSpd:6,castSpd:4},{max:v(n),icon:'wolf-head',name:'Bloodrush'})}}})}
{const v=V(1.3,1.9,2.6);passive({id:'p_pyre',n:'Funeral Pyre',icon:'burning-skull',from:F('cultist'),d:r=>`Burning foes explode when they die: ${v(r)*100|0}% Fire damage, and the blast sets others Burning.`});
mech({p_pyre:{kill(f,n){if(!has(f,'burn'))return;const q={x:f.x,z:f.z};G.later(.1,()=>{blast(q.x,q.z,3.1,v(n),'fire',{st:{burn:1},kb:3});fx.boom(q.x,q.z,3.1,'fire',{sh:.25});sfx('boom',q)})}}})}
{const v=V(2,2.6,3.2),w=V(1.5,2.1,2.9);passive({id:'p_decoy',n:'Straw Man',icon:'scarecrow',from:F('scarecrow'),d:r=>`Dodging leaves a burning likeness of you for ${v(r)} seconds. Foes attack it, then it bursts for ${w(r)*100|0}% damage. Every 4 seconds.`});
mech({p_decoy:{dodge(P,n){if(P.decT>G.time)return;P.decT=G.time+4;const a=new Ally({spec:{...heroSpec(S),tint:[1,.45,.12,.7],rim:3,ghost:.25},x:P.x,z:P.z,life:v(n),hp:P.maxHp*.6,ang:P.ang});a.brain=(a,dt)=>{a.loco(0);if(Math.random()<dt*14)fx.burst({x:a.x,y:R(.3,1.6),z:a.z,n:1,tex:TEX.flame,c:[0xffb040,0xff2a00],s:[.5,.08],life:[.3,.6],spd:[.1,.4],up:[.6,1.6],rad:.35})};a.onEnd=a=>{blast(a.x,a.z,3,w(n),'fire',{st:{burn:.8},kb:3});fx.boom(a.x,a.z,3,'fire',{sh:.3});sfx('boom',a)}}}})}
{const v=V(25,35,45);passive({id:'p_back',n:'From Behind',icon:'backstab',from:F('bandit'),d:r=>`Hits from behind deal ${v(r)}% more damage and are twice as likely to be critical.`});
mech({p_back:{pre(h,n){if(h.ally||h.proc||!behind(h.tgt))return;h.more*=1+v(n)/100;h.critC=(h.critC||0)+G.P.s.critC;if(!(h.tgt.bkT>G.time)){h.tgt.bkT=G.time+1.5;fx.num(h.tgt.x,h.tgt.height+.6,h.tgt.z,'Behind',{c:0xd9b0ff,size:14})}}}})}
{const v=V(14,20,28);passive({id:'p_bulwark',n:'Bulwark',icon:'shield-reflect',from:F('shieldman'),d:r=>`Go 4 seconds without being hit and you raise a shield worth ${v(r)}% of Life.`});
mech({p_bulwark:{hurt(o){G.P.bulT=G.time},tick(dt,n){const P=G.P,m=P.maxHp*v(n)/100;if(G.time-(P.bulT||0)>4&&P.shield<m*.98){const s=P.shield<1;P.shield=m;P.shieldT=30;if(s){fx.ring({x:P.x,z:P.z,r:1.8,c:0xd0d8e8,t:.45});sfx('shieldUp',P)}}}}})}
{const v=V(1,1.4,1.9);passive({id:'p_finisher',n:'Last Word',icon:'sword-slice',from:F('hknight',1),d:r=>`The last blow of your combo sends a shockwave through everything ahead for ${v(r)*100|0}% damage.`});
mech({p_finisher:{swing(q,n){if(!q.st.big)return;const P=G.P,a=q.ang,len=8,c=EL[q.el]||EL.phys,seen=new Set();run(.32,(k,dt)=>{const d=.8+k*len,p=DIR(q,a,d);for(const f of G.near(p.x,p.z,1.1*P.s.aoeM))if(!seen.has(f)){seen.add(f);const w=P.s.weapon*(1+(P.s.attack||0)/100)>P.s.spellB*(1+(P.s.spell||0)/100);hit(f,{m:v(n),base:w?P.s.weapon:P.s.spellB,el:q.el,tags:[w?'attack':'spell'],proc:1,kb:2.5,stag:2.5,ang:a})}fx.burst({x:p.x,y:.35,z:p.z,n:2,tex:TEX.glow,c:[c[1],c[0]],s:[.9,.15],life:[.2,.35],spd:[.4,1.5],up:[1,3],rad:.5,k:1.2});fx.burst({x:p.x,y:.1,z:p.z,n:1,tex:TEX.dirt,c:[0x8a7a70,0x302824],s:[.5,.8],life:[.3,.5],spd:[.5,2],up:[2,4],grav:12,add:0,rad:.5})});fx.slash({x:q.x,z:q.z,y:.7,ang:a,r:3.4,arc:1.1,c:c[0],c2:c[1],t:.25,r0:.6});sfx('slam',q)}}})}
/* the first crown */
{const v=V(18,24,30);passive({id:'p_cull',n:'Culling',icon:'executioner-hood',from:{boss:0},d:r=>`Common foes you hit below ${v(r)}% Life falter at once and can be devoured.`});
mech({p_cull:{hit(h,n){const t=h.tgt;if(!t.alive||t.boss||t.elite||t.faltering||t.faltered||t.d?.noFalter||G.P.form>0||t.hp>t.maxHp*v(n)/100||t.hp<=0)return;t.faltered=1;t.hp=Math.max(1,t.hp*.5);t.cancel();t.falter();sfx('falter',t)}}})}
/* ---- Howling Pass ---- */
{const v=V(12,18,25);passive({id:'p_rime',n:'Rime Coat',icon:'ice-cube',from:F('frostwolf'),d:r=>`Whoever hits you is chilled to the bone. Chilled foes deal ${v(r)}% less damage to you.`});
mech({p_rime:{hurt(o,n){const s=o.src;if(!s||!s.alive||s===G.P)return;if(has(s,'chill')||has(s,'freeze'))o.dmg*=1-v(n)/100;if(dist(s,G.P)<9)hit(s,{m:.35,base:G.P.s.spellB,el:'frost',tags:['spell'],st:{chill:1.5},proc:1,kb:0})}}})}
{const v=V(3,4,5);passive({id:'p_giant',n:'Giant Slayer',icon:'giant',from:F('raider'),d:r=>`Each hit on an elite or boss makes you deal ${v(r)}% more damage to them for 6 seconds. Stacks 12 times.`});
mech({p_giant:{hit(h,n){const P=G.P;if(h.ally||!(h.tgt.boss||h.tgt.elite)||P.giT>G.time)return;P.giT=G.time+.2;P.buff('giant',6,{boss:v(n)},{max:12,icon:'giant',name:'Giant Slayer'})}}})}
{const v=V(1.6,2.3,3.1);passive({id:'p_static',n:'Static Stride',icon:'lightning-trio',from:F('skyblade'),d:r=>`Running builds a charge. After 14 metres your next hit lets it go: ${v(r)*100|0}% Storm damage that leaps to three foes.`});
mech({p_static:{tick(dt){const P=G.P,m=Math.hypot(P.vx,P.vz);if(P.buffs.static)return;P.stat=(P.stat||0)+m*dt;if(P.stat>14){P.stat=0;P.buff('static',60,{},{icon:'lightning-trio',name:'Charged'});sfx('zap',P,.5)}},hit(h,n){const P=G.P;if(h.ally||!P.buffs.static)return;P.unbuff('static');const go=(a,t,i,k,seen)=>{if(!t||!t.alive||i>3)return;seen.add(t);arcTo(a,t,0xffe04a,.13);const q={x:t.x,z:t.z,height:t.height};blast(t.x,t.z,.4,k,'storm',{st:{shock:1}});G.later(.06,()=>go(q,G.nearest(q.x,q.z,6,seen),i+1,k*.8,seen))};const t=h.tgt,q={x:t.x,z:t.z};G.later(.02,()=>{bolt(q.x,q.z,{sh:.15});go({...q,height:3},t,0,v(n),new Set())})}}})}
{const v=V(4,6,8);passive({id:'p_shards',n:'Splinterstorm',icon:'crystal-bars',from:F('icehurler',4),d:r=>`Shattering a Frozen foe hurls ${v(r)} shards of ice that seek other foes for 70% damage.`});
on('react',(k,f)=>{const n=G.P?.s.mx.p_shards;if(!n||k!=='shatter'||G.P.shT>G.time)return;G.P.shT=G.time+.1;const c=v(n),q={x:f.x,z:f.z};for(let i=0;i<c;i++)shoot({x:q.x,z:q.z,ang:i/c*TAU+R(-.2,.2),spd:19,r:.42,life:.75,homing:4,team:'p',el:'frost',seen:new Set([f]),tgt:G.nearest(q.x,q.z,9,new Set([f])),fx:{s:.75,tex:TEX.shard,rot:0,w:.22,light:0},hit:{m:.7,base:Math.max(G.P.s.spellB,G.P.s.weapon),el:'frost',tags:['spell','proj'],st:{chill:.8},proc:1,kb:.8}})})}
/* ---- Bone Crypt ---- */
{const v=V(35,50,70);passive({id:'p_ghosts',n:'Restless Dead',icon:'ghost',from:F('bonewalker'),d:r=>`Slain foes have a ${v(r)}% chance to loose a spirit that hunts the living for 130% damage.`});
mech({p_ghosts:{kill(f,n){if(!chance(v(n)/100))return;const q={x:f.x,z:f.z};G.later(.15,()=>shoot({...q,ang:R(0,TAU),spd:8.5,r:.5,life:3,homing:6,homeAt:.3,ghost:1,team:'p',el:'shadow',tgt:G.nearest(q.x,q.z,14),fx:{s:1.1,tex:TEX.light,c:0x8ad8ff,w:.4,light:6,trail:{tex:TEX.smoke,c:[0x9ae0ff,0x14304a],s:[.55,1.1],life:[.3,.6],spd:[0,.4],up:[.1,.5],a:.5}},hit:{m:1.3,base:Math.max(G.P.s.spellB,G.P.s.weapon),el:'shadow',tags:['spell','proj'],proc:1,kb:1.5}}))}}})}
{const v=V(20,30,40),w=V(2,3,4);passive({id:'p_bat',n:'Red Thirst',icon:'bat',from:F('gravebat'),st:r=>({leech:w(r)}),d:r=>`Leech ${w(r)}% of damage as Life. Leech beyond full Life becomes a shield, up to ${v(r)}% of Life.`});
mech({p_bat:{tick(dt,n){const P=G.P;if(P.hp<P.maxHp*.995||!(P.leechB>0))return;const m=P.maxHp*v(n)/100;if(P.shield<m){P.shield=Math.min(m,P.shield+P.leechB);P.shieldT=8}P.leechB=0}}})}
{const v=V(2,3,5);passive({id:'p_plague',n:'Inheritance',icon:'spider-face',from:F('cryptspider',4),d:r=>`When a Poisoned foe dies, all of its Poison passes to ${v(r)} foes nearby.`});
mech({p_plague:{kill(f,n){const s=f.st.poison;if(!(s?.t>0))return;const l=near(5.5,f.x,f.z).slice(0,v(n)),p=s.pow,c=s.n,q={x:f.x,z:f.z};if(l.length)G.later(.05,()=>{for(const o of l)if(o.alive){fx.beam({ax:q.x,az:q.z,bx:o.x,bz:o.z,ay:.8,by:.9,c:0x9be04a,w:.12,jag:.3,t:.3});addStatus(o,'poison',5,p,G.P,c)}sfx('hiss',q)})}}})}
{const v=V(12,17,23);passive({id:'p_echo',n:'Choir of Echoes',icon:'echo-ripples',from:F('bonemage',4),d:r=>`Your skills have a ${v(r)}% chance to happen a second time, for free. Not ultimates or channels.`});
mech({p_echo:{cast(sk,n,x){if(x?.echo||sk.ult||(sk.castT??.42)>1||!chance(v(n)/100))return;word('Echo',0xa8ecff);G.later(.28,()=>{const P=G.P;if(!P.alive)return;const y=castCtx(P,sk);y.echo=1;fx.ring({x:P.x,z:P.z,r:2,c:0xa8ecff,t:.4});if(sk.start){sk.start(y);G.later((sk.castT??.42)/P.s.cspd*(sk.hitF??.5),()=>sk.cast(y))}else sk.cast(y);sfx('echo',P)})}}})}
/* ---- Mirror Marsh ---- */
{const v=V(20,28,36);passive({id:'p_soulskin',n:'Mist Body',icon:'spectre',from:F('wraith',1),d:r=>`${v(r)}% of the damage you would take is paid with Mana instead, while you have it.`});
mech({p_soulskin:{hurt(o,n){const P=G.P,k=o.dmg*v(n)/100,c=k/P.maxHp*P.s.maxMp*.9;if(c>P.mp)return;P.mp-=c;o.dmg-=k;puff(P.x,P.z,[0x9adfff,0x0a1830],4,{s:.7})}}})}
{const v=V(3,4.4,6);passive({id:'p_trinity',n:'Prism',icon:'prism',from:F('mirrorling',4),d:r=>`Hit with three different kinds of damage within 6 seconds and they meet in a blast for ${v(r)*100|0}% damage.`});
mech({p_trinity:{hit(h,n){const P=G.P,q=P.tri||(P.tri={});if(P.triT>G.time)return;q[h.el]=G.time;const l=Object.keys(q).filter(k=>G.time-q[k]<6);if(l.length<3)return;P.tri={};P.triT=G.time+1.5;const t={x:h.tgt.x,z:h.tgt.z};G.later(.08,()=>{l.forEach((e,i)=>{fx.ring({...t,r:3+i*1.1,c:EL[e][0],t:.4+i*.08,w:.1});fx.burst({...t,y:.8,n:9,tex:[TEX.star,TEX.glow],c:[EL[e][1],EL[e][0]],s:[.6,.05],life:[.35,.7],spd:[4,9],up:[1,5],grav:7})});for(const e of l.slice(0,3))blast(t.x,t.z,4.4,v(n)/3,e,{st:e==='fire'?{burn:1}:e==='frost'?{chill:1}:e==='poison'?{poison:2}:e==='storm'?{shock:1}:e==='phys'?{bleed:1}:{doom:1}});fx.flash(t.x,t.z,0xffffff,14,9,.25);fx.shake(.35);G.hitstop(.05);sfx('prism',t)})}}})}
{const v=V(5.5,6.5,7.5);passive({id:'p_undertow',n:'Undertow',icon:'whirlpool-shuriken',from:F('marshwitch',4),d:r=>`Every skill first drags foes within ${v(r)} metres together where you aim it.`});
mech({p_undertow:{cast(sk,n,x){if(!x)return;const c={x:x.tx,z:x.tz};let k=0;for(const f of near(v(n),c.x,c.z)){if(f.boss)continue;const d=dist(f,c);if(d>.9){f.push(angTo(f,c),Math.min(17,d*4.4)*(f.elite?.4:1));k++}}if(k)fx.decal({...c,r:v(n)*.55,tex:TEX.twirl2,c:0x3aa0b0,add:1,t:.45,a:.7,spin:-9})}}})}
/* ---- Titan Steps ---- */
{const v=V(30,42,55),w=V(35,40,45);passive({id:'p_ember',n:'Last Ember',icon:'enrage',from:F('berserker',1),d:r=>`Below ${w(r)}% Life you deal ${v(r)}% more damage, attack and cast 20% faster and heal 2% Life with each kill.`});
mech({p_ember:{tick(dt,n){const P=G.P;if(P.hp<P.maxHp*w(n)/100){if(!P.buffs.ember){fx.ring({x:P.x,z:P.z,r:2.4,c:0xff3a1a,t:.5});sfx('rage',P)}P.buff('ember',.6,{more_dmg:v(n),atkSpd:20,castSpd:20},{icon:'enrage',name:'Last Ember'})}},kill(){const P=G.P;if(P.buffs.ember)P.heal(P.maxHp*.02)}}})}
{const v=V(5,7,9);passive({id:'p_rooted',n:'Standing Stone',icon:'stone-pile',from:F('stonekin'),d:r=>`Stand your ground: every half second without walking gives ${v(r)}% damage and 4% less damage taken. Stacks 6 times, lost when you run.`});
mech({p_rooted:{tick(dt,n){const P=G.P,mv=Math.hypot(P.vx,P.vz)>2.2;if(mv){P.rtT=0;if(P.buffs.rooted&&(P.rtM=(P.rtM||0)+dt)>.5)P.unbuff('rooted');return}P.rtM=0;P.rtT=(P.rtT||0)+dt;if(P.rtT>=.5){P.rtT=0;const b=P.buff('rooted',2,{dmg:v(n),dr:4},{max:6,icon:'stone-pile',name:'Standing Stone'});fx.decal({x:P.x,z:P.z,r:.8+b.n*.13,tex:TEX.ring,c:0xffb060,add:1,t:.6,a:.6})}}}})}
/* ---- Dragon's Maw ---- */
{const v=V(2,3,4),E=['orb'];passive({id:'p_orbit',n:'Embers in Orbit',icon:'orbit',from:F('emberkin'),d:r=>`${v(r)} embers circle you and burn what they touch for 45% damage.`});
mech({p_orbit:{tick(dt,n){const P=G.P;if(P.orb&&G.zones.includes(P.orb)&&P.orb.n===n)return;if(P.orb)P.orb.dead=1;const seen=new Map(),k=v(n);P.orb=run(1e6,(q,dt,z)=>{if(!P.s.mx.p_orbit||!P.alive){z.dead=1;return}for(let i=0;i<k;i++){const a=z.age*2.7+i/k*TAU,p=DIR(P,a,2.05),y=G.level.height(p.x,p.z)+1+Math.sin(z.age*3+i)*.12;fx.im(p.x,y,p.z,.95,TEX.light,0xff8a2a,1,1.7);fx.im(p.x,y,p.z,.4,TEX.light,0xffe8b0,1,1.8);if(Math.random()<dt*16)fx.burst({x:p.x,y,z:p.z,n:1,tex:TEX.flame,c:[0xffb040,0xff2a00],s:[.45,.05],life:[.2,.4],spd:[0,.4],up:[.2,1]});for(const f of G.near(p.x,p.z,.55))if(!(seen.get(f)>z.age)){seen.set(f,z.age+.45);hit(f,{m:.45,base:Math.max(P.s.spellB,P.s.weapon),el:'fire',tags:['spell'],st:{burn:.6},proc:1,kb:.6,stag:.6,ang:a+1.57})}}});P.orb.n=n}}})}
{const v=V(.4,.6,.85);passive({id:'p_hearth',n:'Hearth of the Damned',icon:'campfire',from:F('flamewitch',4),d:r=>`Each Burning foe within 9 metres heals you for ${v(r)}% of Life a second. Up to eight foes.`});
mech({p_hearth:{tick(dt,n){const P=G.P;if(P.hp>=P.maxHp)return;let c=0;for(const f of near(9))if(has(f,'burn')&&++c<=8&&Math.random()<dt*2)fx.beam({ax:f.x,az:f.z,bx:P.x,bz:P.z,ay:1,by:1,c:0xff7a2a,w:.05,jag:.25,t:.3});if(c)P.hp=Math.min(P.maxHp,P.hp+P.maxHp*v(n)/100*Math.min(8,c)*dt)}}})}
{const v=V(18,26,35);passive({id:'p_pact',n:'Blood Pact',icon:'drop',from:F('zealot'),st:()=>({mpCost:-100}),d:r=>`Skills cost no Mana. Each costs 4% of your Life instead and hits ${v(r)}% harder.`});
mech({p_pact:{cast(){const P=G.P;P.hp=Math.max(1,P.hp-P.maxHp*.04);fx.burst({x:P.x,y:1.1,z:P.z,n:5,tex:TEX.glow,c:[0xff2a20,0x5a0206],s:[.25,.05],life:[.3,.6],spd:[1,3],up:[1,3],grav:10,add:0})},pre(h,n){if(h.sk)h.more*=1+v(n)/100}}})}
{const v=V(.3,.42,.56);passive({id:'p_cinder',n:'Cinder Trail',icon:'fire-dash',from:F('cinderhound'),d:r=>`Dodging leaves a burning trail for 3 seconds: ${v(r)*200|0}% Fire damage a second.`});
mech({p_cinder:{dodge(P,n){for(let i=0;i<4;i++)G.later(i*.1,()=>{const q={x:P.x,z:P.z},s=new Set();let acc=.4;run(3,(k,dt,z)=>{if(Math.random()<dt*22)fx.burst({x:q.x+R(-.8,.8),y:.15,z:q.z+R(-.8,.8),n:1,tex:pick([TEX.flame,TEX.fire]),c:[0xffb040,0xff2a00],s:[.8,.1],life:[.3,.6],spd:[0,.3],up:[.8,2]});acc+=dt;if(acc>.5){acc-=.5;for(const f of G.near(q.x,q.z,1.1))if(!(f.cnT>G.time)){f.cnT=G.time+.4;hit(f,{m:v(n),base:Math.max(P.s.spellB,P.s.weapon),el:'fire',tags:['spell','area'],st:{burn:.5},proc:1,kb:0,stag:.3})}}});fx.decal({...q,r:1.2,tex:TEX.light2,c:0xff5a14,add:1,t:3,a:.6})})}}})}
/* ---- from the trainer in Cinderhold ---- */
{const v=V(1.8,2.5,3.2);passive({id:'p_dread',n:'Dread',icon:'terror',from:T(900),d:r=>`Devouring a foe terrifies all others within 8 metres for ${v(r)} seconds.`});
mech({p_dread:{devour(f,n){const P=G.P;for(const o of near(8))if(!o.boss)addStatus(o,'fear',v(n)*(o.elite?.5:1),0,P);fx.ring({x:P.x,z:P.z,r:8,c:0x9a5cff,t:.6,w:.1});sfx('dread',P)}}})}
{const v=V(9,12,16);passive({id:'p_flow',n:'Flow',icon:'yin-yang',from:T(1600),d:r=>`Using a different skill each time gives ${v(r)}% damage and 6% cooldown recovery for 7 seconds. Stacks 4 times, lost when you repeat one.`});
mech({p_flow:{cast(sk,n,x){if(x?.echo)return;const P=G.P;if(P.flow===sk.id)P.unbuff('flow');else P.buff('flow',7,{dmg:v(n),cdr:6},{max:4,icon:'yin-yang',name:'Flow'});P.flow=sk.id}}})}
/* ===================== learning ===================== */
export const PMAX=3,pslotN=()=>S.lv>=25?4:3;
export const pcost=r=>r+1;                                       // skill points for rank r -> r+1
export const psOn=id=>S.pslots.includes(id);
export function learnPassive(id,quiet){if(!PSK[id]||S.psk[id])return false;S.psk[id]=1;fixSlots();const i=S.pslots.findIndex((q,i)=>!q&&i<pslotN());if(i>=0)S.pslots[i]=id;if(G.P){G.P.recalc();emit('skills')}if(!quiet){emit('toast','New passive: '+PSK[id].n,'#ffc86a');sfx('learn')}return true}
export function rankPassive(id){const r=S.psk[id];if(!r||r>=PMAX||S.spts<pcost(r))return false;S.spts-=pcost(r);S.psk[id]++;G.P?.recalc();emit('skills');save();return true}
/* put a passive into slot i (null empties it); a passive that is already slotted moves */
export function slotPassive(id,i){fixSlots();const j=id?S.pslots.indexOf(id):-1;if(j>=0)S.pslots[j]=S.pslots[i];S.pslots[i]=id;if(G.P){for(const k of['static','rooted','flow','giant','rush','breath','glut'])if(!psOn('p_'+k))G.P.unbuff(k);G.P.recalc()}emit('skills');save()}
function fixSlots(){while(S.pslots.length<pslotN())S.pslots.push(null)}
/* the trainer in town: [{id,n,icon,price,text,known}] and trainPassive(id) which takes the gold */
export const trainerList=()=>Object.values(PSK).filter(p=>p.from.gold).map(p=>({id:p.id,n:p.n,icon:p.icon,price:p.from.gold,text:p.d(1),known:!!S.psk[p.id]}));
export function trainPassive(id){const p=PSK[id];if(!p?.from.gold||S.psk[id]||S.gold<p.from.gold)return false;S.gold-=p.from.gold;learnPassive(id);save();return true}
/* how to get one: {t:text, k:progress 0..1, n,of} */
export function passiveHint(p){const f=p.from;if(f.f){const n=Math.min(f.n,S.flags.dv?.[f.f]||0),nm=FOE[f.f]?.n||'foe';return{t:f.n===1?`Devour a ${nm}`:`Devour ${f.n} of these: ${nm}`,k:n/f.n,n,of:f.n}}if(f.lv)return{t:'Reach level '+f.lv,k:S.lv/f.lv};if(f.boss!==undefined)return{t:'Defeat the Hollow King',k:0};return{t:`Taught in Cinderhold for ${f.gold} gold`,k:0}}
const byFoe={};for(const p of Object.values(PSK))if(p.from.f)byFoe[p.from.f]=p;
on('devour',f=>{const p=byFoe[f.id];if(!p||S.psk[p.id])return;const d=S.flags.dv||(S.flags.dv={});d[f.id]=(d[f.id]||0)+1;if(d[f.id]>=p.from.n)G.later(.6,()=>learnPassive(p.id));else if(p.from.n>1)G.later(.7,()=>word(`${p.n} ${d[f.id]}/${p.from.n}`,0xffc86a))});
/* bosses cannot be devoured in the fight: their passive comes with the crown */
on('bossDead',(f,r)=>{for(const p of Object.values(PSK))if(p.from.boss===r)G.later(1.2,()=>learnPassive(p.id))});
const byLevel=()=>{for(const p of Object.values(PSK))if(p.from.lv&&p.from.lv<=S.lv)learnPassive(p.id,G.time<2);if(S.lv>=25)fixSlots()};
on('levelup',byLevel);on('area',byLevel);
addSource(()=>{const r={mx:{}};S.pslots.forEach((id,i)=>{const n=S.psk[id];if(!id||!n||i>=pslotN())return;r.mx[id]=n;const st=PSK[id]?.st;if(st)for(const[k,v]of Object.entries(st(n)))r[k]=(r[k]||0)+v});return r});
