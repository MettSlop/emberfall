// Story foes: Sable (a Devourer with your own tricks) and the Other You (built from the hero's body and weapon). Story boons: gifts from choices that change how you fight.
import {foe,FOE} from './foes.js';
import {CAST} from './cast.js';
import {G} from '../sim/game.js';
import {S} from '../core/state.js';
import {PATHS} from './callings.js';
import {mech} from '../sim/mech.js';
import {boon} from '../sim/story.js';
import {hit,area,zone,addStatus,shoot} from '../sim/combat.js';
import {heroSpec} from '../sim/hero.js';
import {makeActor} from '../gfx/assets.js';
import * as fx from '../gfx/fx.js';
import {TEX,EL} from '../gfx/fx.js';
import {emit,on,R,TAU,chance,dist,angTo,pick} from '../core/util.js';
import {sfx} from '../core/audio.js';
import {stage} from '../gfx/stage.js';
/* the element of the hero's calling */
const inner=()=>{const e=PATHS[S.path]?.el;return!e||e==='phys'?'shadow':e};
/* step out of the way when the hero swings: she reads you like you read her */
function sidestep(f,dt,p,cd){const P=G.P;f.sideC=(f.sideC||0)-dt;if(f.side){f.side.t-=dt;const v=15*Math.max(.25,f.side.t/.24);f.step(dt,Math.sin(f.side.a)*v,Math.cos(f.side.a)*v);if(f.side.rb)f.side.rb.push(f.x,f.y+.9,f.z);if(f.side.t<=0){f.invul=false;f.side.rb&&f.side.rb.end();f.side=null}return}
 if(f.cur||f.sideC>0||f.lockT>0||!f.awake||dist(f,P)>4.6)return;const a=P.act;if(!a||a.k!=='atk'&&a.k!=='cast'||a.done||a===f.sawA)return;f.sawA=a;if(!chance(p))return;f.sideC=cd;const s=chance(.5)?1:-1;f.lockT=.26;f.invul=true;f.side={t:.26,a:angTo(P,f)+s*1.25,rb:fx.ribbon({c:f.d.trail||0xff4a5a,w:.5,n:10,k:.7})};f.A.shot(s>0?'Dodge_Left':'Dodge_Right',{dur:.3,fade:.03});fx.burst({x:f.x,y:.2,z:f.z,n:6,tex:TEX.smoke,c:[0x9a7a78,0x302028],s:[.4,1],life:[.3,.5],spd:[.5,2],up:[.2,.8],add:0,a:.45});sfx('dodge',f)}
const fireStep=(f,dt)=>{if(f.cur&&f.cur.go&&f.cur.go.hit){f.ftT=(f.ftT||0)-dt;if(f.ftT<=0){f.ftT=.09;zone({x:f.x,z:f.z,r:1,t:2.6,team:'f',src:f,el:'fire',dmg:f.dmgB*.28,every:.5,light:0,tex:TEX.scorch||undefined,fx:(z,d)=>{if(Math.random()<d*9)fx.burst({x:z.x,y:.3,z:z.z,n:1,tex:[TEX.flame,TEX.fire],c:[0xffb040,0xff2a00],s:[.8,.12],life:[.3,.6],spd:[0,.4],up:[1,2.2],rad:.6})}})}}};
const sp=CAST.sable.spec;
const WING=['vampire/WingLeft','vampire/WingRight'];
const wingP={key:'sbw',fn:(r,g,b,x,y,z)=>r>120&&g<90?[255,96,26,.9]:null};
/* her own Ember Form: same body, burning seams, wings */
const burnSpec={...sp,parts:[...sp.parts.filter(p=>!/Cape/.test(p)),...WING],paint:{key:'sbf',fn:(r,g,b,x,y,z)=>{if(r>120&&g<90&&b<110&&Math.abs(x)>.5)return[255,96,26,.9];const k=sp.paint.fn(r,g,b,x,y,z);if(!k)return null;const q=Math.sin(x*14+y*8)*Math.sin(y*17-z*11);return q>.42?[255,110,40,.85]:[k[0]*.8+22,k[1]*.7,k[2]*.7,0]}},tint:undefined,rim:2.4,scale:(sp.scale||1)*1.08,hold:{r:{m:'sword_F',scale:.95},l:{m:'sword_F',scale:.95}}};
foe({
 sable:{n:'Sable',rank:'champ',model:sp,pack:'ch_hero',packs:['ch_town'],h:2.2,r:.5,hp:2,dmg:.9,spd:5.4,mass:2.4,stag:30,el:'fire',noFalter:1,turn:12,trail:0xff4a5a,xp:.8,
  tick(f,dt){sidestep(f,dt,.5,f.ember?1.5:2.3);fireStep(f,dt);if(!f.ember&&f.hp<f.maxHp*.55&&!f.cur&&!f.side){f.ember=1;f.invul=false;f.lockT=.95;const hp=f.A.root.scale.x;f.A.dispose();f.model(makeActor(burnSpec));f.A.root.scale.setScalar(hp*1.06);f.A.loop('Unarmed_Idle');f.idleN='Unarmed_Idle';f.A.shot('Magic_Summon',{dur:1});G.slow(.4,.45);fx.boom(f.x,f.z,5,'fire',{sh:.8});G.shoveAll&&G.shoveAll(f,6);f.spd*=1.12;sfx('form',f);emit('say',f,pick(['Enough manners.','Let me show you how it is done.','You are not the only one who burns.']))}
   if(f.ember&&Math.random()<dt*26)fx.burst({x:f.x,y:1.1,z:f.z,n:1,tex:TEX.flame,c:[0xff8a40,0xff1a10],s:[.75,.1],life:[.35,.65],spd:[.2,.8],up:[1.5,3],rad:.5,dy:.7,drag:1,k:1.3})},
  atk:[
   {id:'combo',max:2,cd:1.7,w:3,steps:[{a:'Dualwield_Slice',shape:'cone',r:3,arc:2,wind:.48,rec:.02,dash:1.6,tele:1,dmg:.8},{a:'Dualwield_Stab',shape:'cone',r:3,arc:1.4,wind:.46,rec:.02,dash:1.6,tele:1,dmg:.8},{a:'Dualwield_Chop',shape:'cone',r:3.5,arc:2.6,wind:.6,rec:.75,dash:1.2,tele:1,dmg:1.25,heavy:1,kb:3}]},
   {id:'lunge',a:'Running_A',charge:8.5,cspd:21,wind:.62,rec:.55,min:3,max:10,cd:4.6,w:2.4,dmg:1.15,el:'fire',st:{burn:1}},
   {id:'fan',a:'Throw',wind:.6,rec:.4,min:2.5,max:11,cd:4,w:1.6,dmg:.75,el:'fire',shot:{n:5,spread:1.1,spd:11,r:.4,life:1.6}},
   {id:'eat',a:'Magic_Raise',at:'self',shape:'circle',r:3.6,wind:1,rec:.9,max:2.6,cd:10,w:1.2,dmg:1.5,el:'fire',tele:1,heavy:1,super:1,say:null,fn(f){if(dist(f,G.P)<4.2&&G.P.lastHurt===G.time){const v=f.maxHp*.05;f.hp=Math.min(f.maxHp,f.hp+v);fx.num(f.x,f.height+.6,f.z,'Devoured',{c:0xff6a5a,size:20,t:1});G.P.hunger=Math.max(0,G.P.hunger-15);emit('say',f,pick(['Mine.','You taste like morning.','Delicious. Sorry.']))}}},
   {id:'ring',a:'2H_Spin',cond:f=>f.ember,shape:'ring',r:8,r0:3.2,wind:.95,rec:.6,max:8,cd:7,w:2,dmg:1.3,el:'fire',tele:1,heavy:1,kb:3},
   {id:'nova',a:'Magic_Summon',cond:f=>f.ember,wind:.85,rec:.5,max:11,cd:8.5,w:1.6,dmg:.75,el:'fire',shot:{n:14,full:1,spd:7.5,r:.42,life:2.2}}]},
 otheryou:{n:'The Other You',rank:'champ',get model(){const s=heroSpec(S,false);return{...s,tint:[.42,.5,.72,.62],rim:3}},pack:'ch_hero',packs:['ch_town','ch_hero2'],h:2.2,r:.5,hp:1.6,dmg:.85,spd:5.8,mass:2,stag:28,noFalter:1,turn:12,trail:0x9fd8ff,xp:.8,
  get el(){returninner()},
  tick(f,dt){sidestep(f,dt,.45,2);if(Math.random()<dt*12)fx.burst({x:f.x,y:.2,z:f.z,n:1,tex:TEX.glow,c:[0xbfe8ff,0x3a5a8a],s:[.3,.05],life:[.5,1],spd:[.1,.5],up:[.3,1],rad:.5})},
  get atk(){const c=S.gear.weapon?.cls||'sword',rg=/bow|staff|wand/.test(c),el=this.el,l=[];
   if(rg)l.push({id:'shots',a:/bow/.test(c)?'2H_Shoot':'Magic_Shoot',wind:.5,rec:.25,min:1,max:11,cd:1.6,w:3,dmg:.75,el,shot:{n:3,spread:.5,spd:13,r:.36,life:1.4}},{id:'push',a:'Unarmed_Kick',shape:'cone',r:2.6,arc:2,wind:.5,rec:.5,max:1.4,cd:3,w:2,dmg:.9,tele:1,kb:7});
   else l.push({id:'combo',max:2.2,cd:1.6,w:3,steps:[{a:'1H_Slice_Horizontal',shape:'cone',r:3.1,arc:2.2,wind:.5,rec:.02,dash:1.6,tele:1,dmg:.85},{a:'1H_Slice_Diagonal',shape:'cone',r:3.1,arc:2.2,wind:.46,rec:.02,dash:1.6,tele:1,dmg:.85},{a:'1H_Chop',shape:'cone',r:3.6,arc:2,wind:.62,rec:.7,dash:1.4,tele:1,dmg:1.3,heavy:1}]});
   if(el==='fire')l.push({id:'wave',a:'Magic_Shoot',shape:'line',len:9,w:2.6,wind:.8,rec:.5,max:9,cd:5,w2:0,dmg:1.3,el,tele:1,heavy:1,st:{burn:1}});
   else if(el==='frost')l.push({id:'nova',a:'Magic_Raise',shape:'circle',r:4.6,wind:.85,rec:.6,max:4,cd:6,dmg:1.1,el,tele:1,heavy:1,st:{chill:2}});
   else l.push({id:'step',a:'1H_Stab',min:3,max:10,cd:5,wind:.55,rec:.5,shape:'cone',r:3.2,arc:2.2,dmg:1.3,el,tele:1,pre(f,s,c){const P=G.P,a=P.ang+Math.PI,x=P.x+Math.sin(a)*1.9,z=P.z+Math.cos(a)*1.9;if(G.level.D(x,z)<.6)return;fx.burst({x:f.x,y:1,z:f.z,n:14,tex:TEX.smoke,c:[0x5a4a8a,0x120c20],s:[.5,1.4],life:[.3,.7],spd:[1,3],up:[.3,2],add:0,a:.7});f.at(x,z);c.ang=angTo(f,P);f.ang=c.ang;sfx('blink',f)}});
   l.push({id:'dash',a:'Running_A',charge:7,cspd:19,wind:.6,rec:.5,min:3,max:9,cd:5.5,w:1.6,dmg:1.1,el});return l}}
});
/* the strongest thing this region has to offer, with a story name */
export const champ=(...ids)=>ids.find(i=>FOE[i])||'hknight';
/* ===== boons ===== */
const P=()=>G.P;
boon({
 hands:{n:'Small Hands',icon:'candle-light',d:'You carry one more potion, and a potion also gives you a barrier.',mx:{y_hands:1}},
 tithe:{n:"The King's Tithe",icon:'two-coins',d:'Gold you pick up heals you and feeds your Hunger.',mx:{y_tithe:1}},
 pup:{n:'White Pup',icon:'wolf-howl',d:'Dodge past a foe and something small and white bites it. It bleeds.',mx:{y_pup:1}},
 pelt:{n:'Warm Pelt',icon:'animal-hide',d:'Below half Life you take 25% less damage and hit 20% harder.',mx:{y_pelt:1}},
 pulse:{n:'Second Pulse',icon:'heart-beats',d:'Once per area, a killing blow leaves you standing at 40% Life.',mx:{y_pulse:1}},
 other:{n:'The Other You',icon:'two-shadows',d:'A perfect dodge leaves your reflection behind. It strikes everything around it.',mx:{y_other:1}},
 shards:{n:'Mirror Shards',icon:'cracked-glass',d:'Critical hits throw three shards of glass at nearby foes.',mx:{y_shards:1}},
 brace:{n:'The Brace',icon:'stone-pile',d:'Stand still for a moment and stone closes around you: a barrier of 25% Life.',mx:{y_brace:1}},
 hammer:{n:'Haldis Listens',icon:'thor-hammer',d:'Every eighth hit rings like an anvil and shakes everything near your target.',mx:{y_hammer:1}},
 eaten:{n:'Sable, Inside',icon:'evil-eyes',d:'Hunger fills 40% faster and devouring makes you hit 25% harder for 6 s.',s:{hunger:40},mx:{y_eaten:1}},
 partner:{n:'Second Draft',icon:'crossed-slashes',d:'Every 12 s Sable cuts through the foe you are fighting.',mx:{y_partner:1}},
 sister:{n:"Ilyra's Hand",icon:'fire-spell-cast',d:'While your class power burns, Ilyra burns beside you and throws fire at your foes.',mx:{y_sister:1}},
 wings:{n:'Father\'s Wings',icon:'feathered-wing',d:'One more dodge, and your class power lasts 40% longer.',s:{dodgeN:1,formT:40}},
 dawn:{n:'The Dawn Song',icon:'sunrise',d:'Each area begins with a song: 12 s of healing and 20% more damage. It returns when a boss falls.',mx:{y_dawn:1}},
 vow:{n:'A Promise',icon:'shaking-hands',d:'When you drop low, Ilyra holds your hand: 3 s in which nothing can hurt you. Once a minute.',mx:{y_vow:1}}
});
on('gold',v=>{const p=P();if(!p||!p.s.mx.y_tithe)return;p.heal(Math.min(p.maxHp*.05,p.maxHp*.012+v*.05));p.feed(1.2)});
const NB=(x,z,r,skip)=>G.foes.filter(f=>f.alive&&f!==skip&&f.awake&&dist(f,{x,z})<r);
let ringN=0,vowT=-99,partT=0,stillT=0,sisT=0;
mech({
 y_hands:{potion(){P().addShield(P().maxHp*.25,6);fx.ring({x:P().x,z:P().z,r:2,c:0xffd27a,t:.5})}},
 y_tithe:{},
 y_pup:{dodge(){const p=P();if(G.time-(p.pupT||-9)<1.2)return;const a=p.ang;G.later(.16,()=>{const t=NB(p.x,p.z,3.4).sort((a,b)=>dist(a,p)-dist(b,p))[0];if(!t)return;p.pupT=G.time;fx.slash({x:t.x,z:t.z,y:.6,ang:angTo(p,t),r:1.6,arc:2.4,c:0xe8f4ff,c2:0xffffff,t:.2});hit(t,{m:.9,el:'phys',tags:['ally'],proc:1,kb:1});addStatus(t,'bleed',4,P().s.weapon*.12,P(),2);fx.burst({x:t.x,y:.6,z:t.z,n:8,tex:TEX.glow,c:[0xffffff,0x9fc8ff],s:[.3,.04],life:[.2,.5],spd:[2,5],up:[1,3]});sfx('bite',t)})}},
 y_pelt:{pre(h){const p=P();if(p.hp<p.maxHp*.5)h.more*=1.2},hurt(o){const p=P();if(p.hp<p.maxHp*.5)o.dmg*=.75}},
 y_pulse:{death(o){const k=G.level;if(o.save||P().pulse===k)return;P().pulse=k;o.save=.4;fx.num(P().x,3,P().z,'Not yet',{c:0xb8ffd8,size:24,t:1.5});G.slow(.8,.3)}},
 y_other:{perfect(){const p=P(),x=p.x,z=p.z,a=p.ang;if(G.time-(p.othT||-9)<1)return;p.othT=G.time;const el=inner();fx.ring({x,z,r:3.2,c:EL[el][0],t:.4});fx.burst({x,y:1.1,z,n:14,tex:TEX.glow,c:[0xffffff,EL[el][0]],s:[.5,.05],life:[.3,.6],spd:[.5,2],up:[.5,2]});G.later(.32,()=>{for(let i=0;i<3;i++)fx.slash({x,z,y:.8+i*.35,ang:a+i*2.1,r:3.3,arc:3.6,c:EL[el][0],c2:0xffffff,t:.26});area(p,{x,z,r:3.6,m:2.2,el,tags:['area'],proc:1,kb:2,stag:3});sfx('swingBig',{x,z})})}},
 y_shards:{crit(h){const p=P();if(h.proc||G.time-(p.shT||-9)<.25)return;p.shT=G.time;for(let i=0;i<3;i++)shoot({x:h.tgt.x,z:h.tgt.z,ang:R(0,TAU),team:'p',el:'frost',spd:15,r:.35,life:.9,homing:7,seen:new Set([h.tgt]),hit:{m:.45,el:'frost',tags:['proj'],proc:1,kb:0},fx:{s:.45,light:0}})}},
 y_brace:{tick(dt){const p=P();stillT=Math.hypot(p.vx||0,p.vz||0)<.6&&!p.act?stillT+dt:0;if(stillT>=.75&&p.shield<p.maxHp*.2&&G.foes.some(f=>f.awake&&f.alive&&dist(f,p)<14)){stillT=-3;p.addShield(p.maxHp*.25,8);fx.boom(p.x,p.z,1.8,'holy',{sh:.15,sc:0});fx.burst({x:p.x,y:.3,z:p.z,n:10,tex:TEX.dirt,c:[0xa09a90,0x3a3634],s:[.4,.8],life:[.4,.7],spd:[1,3],up:[2,4],grav:9,add:0});sfx('shield',p)}}},
 y_hammer:{hit(h){if(h.proc)return;if(++ringN%8)return;const t=h.tgt;fx.boom(t.x,t.z,3,'ember',{sh:.35});area(P(),{x:t.x,z:t.z,r:3.2,m:1.5,el:'fire',tags:['area'],proc:1,kb:3,stag:5});sfx('anvil',t)}},
 y_eaten:{devour(){P().buff('sable',6,{more_dmg:25},{icon:'evil-eyes',name:'Sable'})}},
 y_partner:{tick(dt){partT-=dt;if(partT>0||G.safe)return;const p=P(),t=p.tgt&&p.tgt.alive&&dist(p.tgt,p)<9?p.tgt:NB(p.x,p.z,7)[0];if(!t||!t.awake)return;partT=12;const a=R(0,TAU);for(const s of[a,a+1.6]){fx.beam({ax:t.x+Math.sin(s)*5,az:t.z+Math.cos(s)*5,bx:t.x-Math.sin(s)*5,bz:t.z-Math.cos(s)*5,ay:1.1,by:1.1,c:0xff4a5a,w:.5,t:.28})}hit(t,{m:3.4,el:'fire',tags:['ally'],proc:1,kb:1,stag:5});sfx('swingBig',t)}},
 y_sister:{form(on){sisT=on?.6:0},tick(dt){const p=P();if(!(p.form>0))return;sisT-=dt;if(sisT>0)return;sisT=.8;const t=NB(p.x,p.z,12);if(!t.length)return;const f=pick(t),x=p.x-Math.sin(p.ang)*1.4,z=p.z-Math.cos(p.ang)*1.4;fx.burst({x,y:1.7,z,n:6,tex:TEX.flame,c:[0xffd060,0xff5a10],s:[.6,.08],life:[.2,.45],spd:[.3,1],up:[.5,1.6]});shoot({x,z,y:1.6,ang:angTo({x,z},f),team:'p',el:'fire',tgt:f,homing:6,spd:16,r:.45,life:1.2,hit:{m:1.3,el:'fire',tags:['spell','proj'],proc:1,kb:1,st:{burn:1}},fx:{s:.9}})}},
 y_dawn:{enter(){if(!G.safe)G.later(.5,()=>dawn())}},
 y_vow:{low(){const p=P();if(G.time-vowT<60&&G.time>=vowT)return;vowT=G.time;p.iframe=Math.max(p.iframe,3);fx.ring({x:p.x,z:p.z,r:3,c:0xffb050,t:.6});for(let i=0;i<6;i++)G.later(i*.5,()=>fx.burst({x:p.x,y:1.2,z:p.z,n:6,tex:[TEX.flame,TEX.glow],c:[0xffe0a0,0xff7a20],s:[.6,.08],life:[.3,.6],spd:[.5,1.6],up:[.8,2]}));emit('say','Ilyra','I have you. Move!')}}
});
export const dawn=()=>{const p=P();if(!p||!p.alive)return;p.buff('dawn',12,{more_dmg:20,regen:p.maxHp*.03},{icon:'sunrise',name:'Dawn Song'});fx.ring({x:p.x,z:p.z,r:4,c:0xffd76a,t:.8});sfx('choir',p,.6)};
