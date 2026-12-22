// Endless Spire content: the cards you pick between floors, the shapes a floor can have, and the mechanics behind the cards.
// CARD.id={n,icon,t(rank)=>text, s:{stats per rank}, mx:{mechanic}, max:ranks, mod(G.mod,rank), loot:percent (makes it a pact)}
import {G} from '../sim/game.js';
import {mech,mx} from '../sim/mech.js';
import {hit,area,addStatus,shoot,foeHit} from '../sim/combat.js';
import * as fx from '../gfx/fx.js';
import {TEX} from '../gfx/fx.js';
import {bolt} from './foes2.js';
import {R,TAU,chance} from '../core/util.js';
import {sfx} from '../core/audio.js';
export const CARD={
 /* ---- boons ---- */
 edge:{n:'Kindled Edge',icon:'fire-ring',t:n=>`${n*18}% more damage. Your hits have a 35% chance to set foes alight.`,s:{more_dmg:18},mx:{sp_edge:1},max:5},
 crown:{n:'Storm Crown',icon:'lightning-trio',t:()=>'Every 2.5 seconds lightning strikes the foe nearest to you and leaves it Shocked.',mx:{sp_crown:1}},
 reach:{n:'Long Reach',icon:'wind-slap',t:n=>`Everything you do covers ${n*45}% more ground.`,s:{aoe:45,area:10},max:3},
 comfort:{n:'Cold Comfort',icon:'snowflake-2',t:()=>'Your dodge leaves a burst of frost behind. Two in a row freeze most things solid.',mx:{sp_frost:1}},
 wind:{n:'Second Wind',icon:'heart-wings',t:()=>'Once per floor, a killing blow leaves you at 40% Life instead.',mx:{sp_wind:1}},
 glutton:{n:'Glutton',icon:'carnivore-mouth',t:n=>`${n*30}% more foes falter. Devouring them heals ${n*60}% more and fills Hunger ${n*50}% faster.`,s:{falter:30,devHeal:60,hunger:50},max:2},
 blood:{n:'Quick Blood',icon:'sprint',t:n=>`Attack and cast ${n*15}% faster, move ${n*6}% faster.`,s:{atkSpd:15,castSpd:15,moveSpd:6},max:4},
 shards:{n:'Splinters',icon:'explosion-rays',t:()=>'Every foe you slay throws three burning splinters at its friends.',mx:{sp_shards:1}},
 time:{n:'Borrowed Time',icon:'hourglass',t:()=>'A dodge at the last moment slows the world and takes 2 seconds off every cooldown.',mx:{sp_time:1}},
 iron:{n:'Iron Skin',icon:'layered-armor',t:n=>`Take ${n*12}% less damage. Armour +${n*35}%.`,s:{dr:12,armorPct:35},max:4},
 veins:{n:'Open Veins',icon:'bleeding-wound',t:n=>`Critical chance +${n*10}%. Critical hits make foes bleed.`,s:{crit:10},mx:{sp_veins:1},max:3},
 well:{n:'Wellspring',icon:'water-flask',t:()=>'Every floor begins with full Life, full Mana and full potions. Skills cost 30% less.',s:{mpCost:-30},mx:{sp_well:1}},
 first:{n:'First Blood',icon:'sword-wound',t:n=>`Deal ${n*60}% more to foes that are still above 80% Life.`,s:{fulldmg:60},max:3},
 dance:{n:'Grave Dance',icon:'grave-flowers',t:()=>'Each kill grants 10% damage and 3% speed for 6 seconds. Stacks 8 times.',mx:{sp_dance:1}},
 feet:{n:'Light Feet',icon:'wingfoot',t:n=>`${n>1?n+' more dodge charges':'One more dodge charge'}. Evade ${n*7}% of blows.`,s:{dodgeN:1,evade:7,moveSpd:4},max:3},
 orbit:{n:'Three Embers',icon:'three-burning-balls',t:()=>'Three embers circle you and burn whatever they touch.',mx:{sp_orbit:1}},
 corner:{n:'Cornered',icon:'lion',t:()=>'Below 35% Life you deal 50% more damage and take 25% less.',mx:{sp_corner:1}},
 giant:{n:'Giantsbane',icon:'skull-crack',t:n=>`Deal ${n*35}% more to elites and bosses, and Break them ${n*30}% sooner.`,s:{boss:35,stagger:30},max:3},
 /* ---- pacts: a price for better loot ---- */
 glass:{n:'Glass Oath',icon:'shattered-glass',t:n=>`Deal ${n*30}% more damage. Take ${n*30}% more damage.`,s:{more_dmg:30,more_taken:30},max:3,loot:20},
 dark:{n:'The Hungry Dark',icon:'swallower',t:()=>'You lose 1% Life every second while foes stand. Each kill gives 5% back.',mx:{sp_dark:1},loot:30},
 hurry:{n:'No Mercy',icon:'running-ninja',t:n=>`Foes move ${n*20}% faster.`,mod:(m,n)=>{m.foeSpd=1+n*.2},max:2,loot:30},
 toll:{n:"Champion's Toll",icon:'crowned-skull',t:n=>n>1?'Two more elites wait on every floor.':'One more elite waits on every floor.',max:2,loot:40},
 dry:{n:'Dry Flask',icon:'empty-hourglass',t:()=>'Potions restore 60% less Life.',s:{potP:-60},loot:25},
 thin:{n:'Thin Blood',icon:'half-heart',t:n=>`You have ${n>1?44:25}% less Life.`,s:{more_hp:-25},max:2,loot:35},
 court:{n:'Volatile Court',icon:'bright-explosion',t:()=>'Slain foes burst a moment after they fall. Do not stand there.',mx:{sp_court:1},loot:30},
 crowd:{n:'Full House',icon:'three-friends',t:n=>`${n*2} more foes in every wave.`,max:3,loot:30}
};
let crownT=0;const sh={tex:TEX.fire,s:.7,trail:{tex:TEX.flame,c:[0xffc24a,0xff3a00],s:[.5,.1],life:[.15,.3],spd:[0,.4],up:[0,.6]}};
mech({
 sp_edge:{hit(h){if(chance(.35))addStatus(h.tgt,'burn',4,h.dealt*.18,G.P)}},
 sp_veins:{crit(h){addStatus(h.tgt,'bleed',5,h.dealt*.07,G.P)}},
 sp_crown:{tick(){const P=G.P;if(G.time<crownT&&crownT-G.time<4)return;const f=G.nearest(P.x,P.z,9);if(!f)return;crownT=G.time+2.4;bolt(f.x,f.z,1.1);area(P,{x:f.x,z:f.z,r:1.5,m:1.5,el:'storm',tags:['area'],st:{shock:1},stag:2,proc:1})}},
 sp_frost:{dodge(P){const x=P.x,z=P.z;area(P,{x,z,r:3.2,m:.5,el:'frost',tags:['area'],st:{chill:1.8},kb:1,proc:1});fx.boom(x,z,3.2,'frost',{sh:.12});sfx('cast_frost',P)}},
 sp_wind:{death(o){const r=G.area.run;if(!r||r.winded===r.floor)return;r.winded=r.floor;o.save=.4;fx.num(G.P.x,3,G.P.z,'Second Wind',{c:0xffc86a,size:24,t:1.4})}},
 sp_shards:{kill(f,n,h){if(h&&h.shard)return;const a=R(0,TAU);for(let i=0;i<3;i++)shoot({x:f.x,z:f.z,ang:a+i/3*TAU,spd:11,r:.4,life:1.1,homing:7,homeAt:.18,el:'fire',light:i?0:undefined,fx:{...sh},hit:{m:.7,tags:['proj'],proc:1,shard:1,kb:1}})}},
 sp_time:{perfect(){const P=G.P;G.slow(.9,.35);for(const k in P.cds)P.cds[k]-=2;fx.ring({x:P.x,z:P.z,r:5,c:0x7fd8e8,t:.6});sfx('perfect',P)}},
 sp_dance:{kill(){G.P.buff('sp_dance_b',6,{dmg:10,moveSpd:3},{max:8,icon:'grave-flowers'})}},
 sp_corner:{tick(){const P=G.P;if(P.hp<P.maxHp*.35)P.buff('sp_corner_b',.6,{more_dmg:50,dr:25},{icon:'lion'})}},
 sp_dark:{tick(){const P=G.P;if(G.foes.some(f=>f.alive&&f.awake)&&P.hp>P.maxHp*.04)P.takeDmg(P.maxHp*.0025,{dot:1})},kill(){G.P.heal(G.P.maxHp*.05)}},
 sp_court:{kill(f){const x=f.x,z=f.z,d=f.dmgB;fx.tele({x,z,r:2.5,t:1});G.later(1,()=>{fx.boom(x,z,2.5,'fire',{sh:.25});sfx('boom',{x,z});foeHit(f,{x,z,r:2.5,dmg:d*.85,el:'fire',kb:2})})}}
});
/* three embers around the hero, called every step */
export function orbit(dt){if(!mx('sp_orbit'))return;const P=G.P,t=G.time*2.7;for(let i=0;i<3;i++){const a=t+i/3*TAU,x=P.x+Math.sin(a)*2.3,z=P.z+Math.cos(a)*2.3,y=G.level.height(x,z)+1.1;fx.im(x,y,z,1.5,TEX.glow,0xff6a1a,.7,1.2);fx.im(x,y,z,.75,TEX.fire,0xffe0a0,1,1.6,t*2);if(Math.random()<dt*16)fx.burst({x,y:1.1,z,n:1,tex:TEX.flame,c:[0xffb040,0xff3000],s:[.5,.1],life:[.2,.4],spd:[0,.3],up:[.3,1]});
  for(const f of G.foes)if(f.alive&&!f.hidden&&Math.hypot(f.x-x,f.z-z)<f.r+.5&&!(G.time-f.orbT<.55)){f.orbT=G.time;hit(f,{m:.55,el:'fire',tags:['area'],st:{burn:.6},kb:1.5,proc:1})}}}
/* ---- floor shapes. f(x,z,n) in metres around the middle, n = noise -1..1; north is -z. r = radius encounters use ---- */
const h2=Math.hypot;
export const SHAPE={
 disc:{r:12,f:(x,z,n)=>h2(x,z)<12.2+n*2.4},
 ring:{r:12,f:(x,z,n)=>{const d=h2(x,z);return d<13.6+n*1.6&&d>5+n*.8}},
 cross:{r:12,f:(x,z,n)=>{const w=3.9+n;return Math.abs(x)<w&&Math.abs(z)<15||Math.abs(z)<w&&Math.abs(x)<14||h2(x,z)<7.4+n}},
 twins:{r:12,f:(x,z,n)=>h2(x,z-9.5)<7.6+n*1.4||h2(x,z+8.5)<8.6+n*1.4||Math.abs(x+n)<2.5&&Math.abs(z)<9},
 trefoil:{r:12,f:(x,z,n)=>h2(x,z+9)<6.4+n||h2(x-9,z-5)<6+n||h2(x+9,z-5)<6+n||h2(x,z)<5||h2(x,z-9)<4},
 causeway:{r:12,f:(x,z,n)=>Math.abs(x)<4.4+n*.8&&Math.abs(z)<17||Math.abs(x)<9.5+n&&(Math.abs(z-6)<3.4||Math.abs(z+6)<3.4)},
 moon:{r:12,f:(x,z,n)=>h2(x,z)<14+n*1.2&&h2(x-6.5,z)>7.6+n*.6},
 court:{r:11,f:(x,z)=>Math.abs(x)<10.5&&Math.abs(z)<11.5&&!(Math.abs(Math.abs(x)-5.2)<1.5&&Math.abs(Math.abs(z)-5)<1.5)}
};
