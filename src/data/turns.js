// The turn of a class power: on the class star every hero picks one of three ways the power burns (ui/tree.js shows them, S.turn keeps the id).
// TURNS[origin]=[{id,n,icon,d,fx?}], mechanic u_<id>. The powers themselves: powers.js.
import {mech,mx} from '../sim/mech.js';
import {addSource} from '../sim/stats.js';
import {G} from '../sim/game.js';
import {S} from '../core/state.js';
import {hit,area,shoot,addStatus} from '../sim/combat.js';
import {castCtx} from '../sim/skills.js';
import * as fx from '../gfx/fx.js';
import {TEX} from '../gfx/fx.js';
import {R,TAU,dist,angTo,emit} from '../core/util.js';
import {sfx,buzz} from '../core/audio.js';
import {gather,glyph,puff} from '../sim/skillkit.js';
export const TURN_LV=5;
const u=(id,n,icon,d,fx={})=>({id,n,icon,d,fx});
export const TURNS={
 soldier:[u('cry','War Cry','shouting','It begins with a shout that stuns everything within 8 metres for 1.5 seconds, elites half as long. While you stand fast you deal 35% more damage.'),
  u('owed','Everything Back','shield-bounces','Every blow you take while you stand fast is remembered. At the end you give it all back at once: 250% damage within 6 metres, and 90% more for each blow, up to 1150%.'),
  u('step','Not One Step','stone-tower','Stand Fast lasts 60% longer and heals 3% of your Life every second.',{formT:60})],
 scholar:[u('chapter','The Long Chapter','book-pile','The book opens on seven pages instead of three. Each one gives only 25% more damage.'),
  u('aloud','Read Aloud','talk','Every skill read from the open book happens a second time right after, for 60% of its damage. Not ultimates or channels.'),
  u('loose','Loose Pages','papers','Every page you read tears itself out and flies at your foes as five sparks, 120% shadow damage each. All your other skills recover 3 seconds faster.')],
 thief:[u('smoke','Smoke and Blades','smoke-bomb','Where you vanish a cloud bursts: 300% damage within 4.5 metres. Everything in it is Poisoned and Weakened.'),
  u('gone2','Gone Again','cloak-dagger','Every kill while it lasts makes you vanish once more, for 2 seconds, with another first strike.'),
  u('cut1','One Perfect Cut','backstab','You stay unseen for up to 7 seconds, and the first strike deals five times its damage instead of double. It leaves you no extra critical chance.')],
 ember:[u('cinders','Rain of Cinders','comet-spark','Every claw strike throws three sparks at your foes, 80% fire damage each.'),
  u('ashes','Out of the Ashes','angel-wings','A deadly blow only ends Ember Form. You are left with 40% of your Life, and the fire goes out in one blast: 600% damage within 6 metres.'),
  u('white2','White Fire','burning-dot','Ember Form deals 45% more damage, to small foes too. A full Hunger burns 30% shorter.',{formT:-30})]};
export const turn=()=>(TURNS[S.origin]||[]).find(o=>o.id===S.turn);
export const turnOpen=()=>S.lv>=TURN_LV&&!turn()&&!!TURNS[S.origin];
export const turnCost=()=>60+S.lv*S.lv*4;
export function setTurn(id){if(S.lv<TURN_LV||!TURNS[S.origin]?.some(o=>o.id===id))return false;if(turn()){if(S.gold<turnCost())return false;S.gold-=turnCost()}S.turn=id;emit('tree');return true}
addSource(()=>{const o=turn();return o?{...o.fx,mx:{['u_'+o.id]:1}}:{}});
/* ================= mechanics ================= */
const on=()=>G.P&&G.P.form>0,own=h=>!h.ally&&!h.proc;
const blast=(x,z,r,m,el,o={})=>area(G.P,{base:Math.max(G.P.s.spellB*.8,G.P.s.weapon),x,z,r:r*G.P.s.aoeM,m,el,tags:['area'],proc:1,kb:3,...o});
const sparks=(q,n,m,el,f)=>{const P=G.P,t=f?.alive?f:G.nearest(q.x,q.z,12);if(!t)return;const a0=angTo(q,t);for(let i=0;i<n;i++)G.later(i*.04,()=>shoot({x:q.x,z:q.z,y:1.4,ang:a0+(i/(n-1)-.5)*2,spd:17,r:.4,life:1.2,homing:8,homeAt:.12,el,team:'p',tgt:t,fx:{s:.65,light:0},hit:{base:Math.max(P.s.spellB*.8,P.s.weapon),m,el,proc:1,tags:['proj'],kb:.4}}))};
mech({
 u_cry:{form(o){const P=G.P;if(!o)return P.unbuff('u_cry');P.buff('u_cry',999,{more_dmg:35},{icon:'shouting',name:'War Cry'});for(const f of G.near(P.x,P.z,8))if(f.boss)addStatus(f,'vuln',2,0,P);else f.stun=Math.max(f.stun,f.elite?.75:1.5);for(let i=0;i<4;i++)G.later(i*.07,()=>fx.ring({x:P.x,z:P.z,r:3+i*1.7,c:0xffc070,t:.5,w:.07}));fx.shake(.5);sfx('roar',P)}},
 u_owed:{form(o){const P=G.P;if(o){P.owed=0;return}const n=P.owed||0,m=Math.min(11.5,2.5+n*.9);P.unbuff('u_owed');if(!P.alive)return;fx.boom(P.x,P.z,6*Math.min(1,.6+n*.05),'phys',{sh:.7});fx.slabs(P.x,P.z,3.2,1.8,{heat:.2});blast(P.x,P.z,6,m,P.wel||'phys',{kb:7,stag:8+n});sfx('slamBig',P);buzz(50)},
  hurt(){const P=G.P;if(!on())return;P.owed=(P.owed||0)+1;P.buff('u_owed',999,{},{max:10,icon:'shield-bounces',name:'Everything Back'})}},
 u_step:{tick(dt){const P=G.P;if(on()&&P.alive&&P.hp<P.maxHp)P.hp=Math.min(P.maxHp,P.hp+P.maxHp*.03*dt)}},
 u_chapter:{},   // PAGES and PAGE_POW in powers.js
 u_aloud:{cast(sk,n,x){if(!x?.page||x.echo||sk.ult||(sk.castT??.42)>1)return;G.later(.3,()=>{const P=G.P;if(!P.alive)return;const y=castCtx(P,sk);y.echo=1;y.pow=.6;glyph(P.x,P.z,1.8,0x8fb4ff,.5);if(sk.start){sk.start(y);G.later((sk.castT??.42)/P.s.cspd*(sk.hitF??.5),()=>sk.cast(y))}else sk.cast(y);sfx('echo',P)})}},
 u_loose:{cast(sk,n,x){if(!x?.page||x.echo)return;const P=G.P;for(const id in P.cds)if(id!==sk.id&&P.cds[id]>0)P.cds[id]=Math.max(0,P.cds[id]-3);sparks(P,5,1.2,'shadow',x.tgt);fx.burst({x:P.x,y:1.4,z:P.z,n:10,tex:TEX.leaf,c:[0xf4ecd8,0xa8b8e0],s:[.5,.3],life:[.5,1],spd:[2,5],up:[1,4],grav:5,add:0});sfx('page',P,.8)}},
 u_smoke:{form(o){if(!o)return;const P=G.P,x=P.x,z=P.z;blast(x,z,4.5,3,P.wel||'phys',{kb:4});for(const f of G.near(x,z,4.5*P.s.aoeM)){addStatus(f,'weak',4,0,P);addStatus(f,'poison',5,Math.max(P.s.weapon,P.s.spellB*.8)*.12*P.s.moreD,P,3)}puff(x,z,[0xb8a8d8,0x181020],30,{s:2.4,k:4});fx.shake(.4);sfx('poof',P)}},
 u_gone2:{kill(){const P=G.P;if(!on()||P.unseen>G.time+1)return;G.later(.12,()=>{if(!on()||!P.alive)return;P.unseen=G.time+2;puff(P.x,P.z,[0x9a86c8,0x120c1c],12);P.dress();sfx('vanish',P,.6)})},tick(){const P=G.P;if(P.unseen&&P.unseen<=G.time){P.unseen=0;P.dress()}}},
 u_cut1:{form(o){const P=G.P;if(!o)return;P.unseen=G.time+7;P.unbuff('w_gone');P.buff('w_gone',999,{moveSpd:20},{icon:'hidden',name:'Gone'})},pre(h){if(own(h)&&G.P.goneT===G.time)h.more*=2.5}},
 u_cinders:{hit(h){const P=G.P;if(!P.beast||!own(h)||P.cinT>G.time)return;P.cinT=G.time+.3;sparks({x:h.tgt.x,z:h.tgt.z},3,.8,'fire')}},
 u_ashes:{death(o){const P=G.P;if(o.save||!P.beast||!on())return;o.save=.4;const x=P.x,z=P.z;P.form=.02;P.iframe=Math.max(P.iframe,1.2);fx.boom(x,z,6,'fire',{sh:.9});blast(x,z,6,6,'fire',{st:{burn:2},kb:7});gather(x,z,'fire',{r:3,n:24});sfx('form',P);buzz(80)}},
 u_white2:{pre(h){if(G.P.beast&&own(h))h.more*=1.45}}});
