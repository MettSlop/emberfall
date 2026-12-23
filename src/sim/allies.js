// Everyone who fights on your side: companions, their pets, raised dead, summoned minions, clones, and things worth defending.
// G.ally(spec) -> Ally. spec: {model:actor spec, n:name, life:seconds (0 = stays), hp:share of the hero's Life (.4) or absolute (>5), atk:damage factor (1 = a companion's normal blow),
//   cls: a class of its own (sim/host.js), spot(a,P): its place in the formation, ranged:1, rng:reach, spd, follow:1|0, el, basic:{...see BASIC}, abil:[{id,cd,...}], x,z, tag:'skill id' (cap by tag with max:n), taunt:1 (foes like to hit it), glow:[r,g,b], on:{hit,end}, h, r}
// Companion kits live in data/companions.js: KIT[id]={...same fields, abil, combo}.
import {Actor} from './actor.js';
import {G} from './game.js';
import {S} from '../core/state.js';
import {mx,mech} from './mech.js';
import {addSource} from './stats.js';
import {hit,shoot,zone,inShape,addStatus,has,tickStatus} from './combat.js';
import {makeActor,loadPacks} from '../gfx/assets.js';
import {stage} from '../gfx/stage.js';
import {CAST} from '../data/cast.js';
import {addThing,rmThing} from './area.js';
import {isTalking} from './life.js';
import * as fx from '../gfx/fx.js';
import {TEX,EL} from '../gfx/fx.js';
import {emit,on,dist,angTo,angDiff,turn,clamp,chance,R,RI,TAU,pick} from '../core/util.js';
import {sfx} from '../core/audio.js';
export const KIT={};                                             // companion kits, filled by data/companions.js
export const bond=id=>+(S.bond[id]||0);
const fd={x:0,z:0,d:0};
/* standard attacks: shape in front, or a shot */
export const BASIC={
 melee:{a:['1H_Slice_Horizontal','1H_Slice_Diagonal','1H_Chop'],T:.62,hit:.42,cd:1.15,m:.95,r:2.4,arc:1.9,el:'phys'},
 dual:{a:['Dualwield_Stab','Dualwield_Slice','Dualwield_Chop'],T:.42,hit:.42,cd:.62,m:.5,r:2.2,arc:1.6,el:'phys'},
 bow:{a:['2H_Shoot'],T:.62,hit:.4,cd:1.2,m:.95,el:'phys',shot:{spd:24,r:.35,life:.6,fx:{mesh:'arrow_A',ms:1.1,tex:null,w:.1,light:0}}},
 bolt:{a:['Magic_Shoot'],T:.6,hit:.42,cd:1.25,m:.9,el:'shadow',shot:{spd:14,r:.4,life:.8,homing:2.5,fx:{s:.7,light:5}}},
 beast:{a:['Attack'],T:.7,hit:.45,cd:1.1,m:.6,r:1.8,arc:1.8,el:'phys',lunge:1.4},
 giant:{a:['Unarmed_Punch','Unarmed_Kick'],T:.95,hit:.45,cd:1.9,m:1.5,r:3,arc:2.2,el:'phys',kb:2.6,stag:2.4}};
export class Ally extends Actor{
 constructor(o){const rig=o.model.rig||'rig_m',cr=rig.startsWith('cr_');super({team:'p',r:o.r||.4,hgt:o.h||2.1,mass:o.mass||1.6,walkN:cr?'Walk':'Walking_A',runN:cr?'Gallop':'Running_A',idleN:o.idle||(cr?'Idle':'Idle_A'),fly:o.fly||0});
  this.o=o;this.n=o.n||'Ally';this.id=o.id;this.tag=o.tag;this.life=o.life||0;this.follow=o.follow!==0;this.spd=o.spd||6.3;this.atk=o.atk??1;this.basic={...BASIC[o.kind||(o.ranged?'bolt':rig==='rig_l'?'giant':cr?'beast':'melee')],...(o.basic||{})};if(o.el)this.basic.el=o.el;
  this.rng=o.rng||(this.basic.shot?8.5:(this.basic.r||2)*.72);this.keep=this.basic.shot?(o.keep??5):0;this.abil=o.abil||[];this.cds={};for(const a of this.abil)this.cds[a.id]=R(1,3);this.cd=R(.2,.8);this.think=0;this.step0=0;this.down=0;this.grd=0;this.slot=0;
  this.hpK=o.hp??.9;this.scale();this.hp=this.maxHp;this.model(makeActor(o.model));if(o.glow)this.A.mat.u.uGlow.value.set(...o.glow);if(o.ghost)this.A.mat.u.uGhost.value=o.ghost;this.A.loop(this.idleN)}
 scale(){const k=this.hpK;this.maxHp=k>5?k:Math.max(20,G.P.maxHp*k*(1+(G.P.s.minion||0)/250))}
 get power(){return this.atk*(this.id?1+.03*bond(this.id):1)}
 /* hit options for this ally */
 h(m=1,o={}){return{m:m*this.power,ally:1,src:this,el:this.basic.el,tags:['minion',this.basic.shot?'proj':'melee'],kb:1,stag:1,...o}}
 /* damage everything in a shape, but never steal a faltering foe from the hero */
 blast(sh,m=1,o={}){const l=[];for(const f of[...G.foes])if(f.alive&&!f.faltering&&!f.held&&!f.invul&&inShape(sh,f)){hit(f,this.h(m,{ang:sh.shape==='line'?sh.ang:Math.atan2(f.x-sh.x,f.z-sh.z),...o}));l.push(f)}return l}
 fire(ang,q={},m=1,o={}){const b=this.basic,s=b.shot||{};return shoot({x:this.x+Math.sin(ang)*.6,z:this.z+Math.cos(ang)*.6,ang,team:'p',src:this,el:q.el||b.el,tgt:this.tgt,...s,...q,fx:{...(s.fx||{}),...(q.fx||{})},onHit:(f,p)=>f.faltering||f.held?false:q.onHit&&q.onHit(f,p),hit:q.hit===null?null:this.h(m,o)})}
 say(t,p){speak(this,t,p)}
 shot(a,o){return this.A?this.A.shot(a,o):0}
 lure(f){return f.tauntBy===this&&G.time<f.tauntT?.02:this.o.lure??(this.basic.shot?1.5:1)}
 hurt(d,o={}){if(!this.alive||this.iframe>0||this.o.immortal)return;let k=this.o.armor??.5;if(this.grd>0)k*=.35;d*=k;this.hp-=d;this.flash(0xff8a60);this.hurtT=G.time;if(o.src&&!this.tgt)this.tgt=o.src;if(S.opt.num&&d>this.maxHp*.02)fx.num(this.x,this.height,this.z,Math.ceil(d),{c:0xc89a8a,size:12});fx.burst({x:this.x,y:1.1,z:this.z,n:3,tex:this.grd>0?TEX.spark2:TEX.glow,c:this.grd>0?[0xffffff,0xffc070]:[0xff7050,0x701010],s:[.25,.05],life:[.15,.35],spd:[2,4],up:[1,3]});if(this.grd>0)sfx('clang',this,.6);if(this.o.onHurt)this.o.onHurt(this,d,o);if(this.hp<=0)this.fall(o.src);else if(d>this.maxHp*.12&&!this.act)this.shot(this.A.has('Hit_A')?'Hit_A':'Hit',{dur:.3})}
 fall(src){this.hp=0;if(this.life||!this.o.stay)return this.end(1);this.alive=false;this.act=null;this.down=this.o.downT||9;this.grd=0;this.st={};this.shot(this.A.has('Death_A')?'Death_A':'Death',{hold:true});sfx('allyDown',this);emit('allyDown',this)}
 rise(){this.alive=true;this.down=0;this.hp=this.maxHp*.5;this.iframe=1.2;const a=this.A.has('Lie_StandUp')?'Lie_StandUp':null;if(a)this.lock=this.shot(a,{dur:.9});else this.A.stopShot(.4);fx.ring({x:this.x,z:this.z,r:2.2,c:0xffd27a,t:.5});emit('allyUp',this)}
 end(dead){if(this.gone)return;this.gone=1;this.alive=false;if(this.o.on?.end)this.o.on.end(this,dead);if(dead!==2)fx.burst({x:this.x,y:.9,z:this.z,n:10,tex:[TEX.smoke,TEX.glow],c:this.o.dust||[0x9a8a9a,0x2a2030],s:[.5,1.3],life:[.3,.7],spd:[.5,2.2],up:[.5,2],rad:.4,add:0,a:.55});G.allies=G.allies.filter(a=>a!==this);if(this.th)rmThing(this.th);this.remove()}
 /* start an attack or ability: anim, total time, moment of the hit, function */
 do(a,T,at,fn,o={}){if(!this.A)return;const nm=[].concat(a).find(q=>this.A.has(q));if(nm)this.shot(nm,{speed:this.A.dur(nm)*(o.k||.95)/T,fade:.06,out:.14});this.act={t:0,T,at:T*at,fn,...o}}
 blink(x,z){fx.burst({x:this.x,y:.8,z:this.z,n:8,tex:TEX.smoke,c:[0x8a7a8a,0x201828],s:[.5,1.2],life:[.3,.5],spd:[.5,2],up:[.3,1.4],add:0,a:.5});this.at(x,z);G.level.resolve(this,this.r);this.place();fx.burst({x:this.x,y:.8,z:this.z,n:8,tex:TEX.smoke,c:[0x8a7a8a,0x201828],s:[.5,1.2],life:[.3,.5],spd:[.5,2],up:[.3,1.4],add:0,a:.5})}
 /* best foe to go for */
 pickTgt(){if(this.o.peace)return null;const P=G.P;let b=null,bs=1e9;for(const f of G.foes){if(!f.alive||!f.awake||f.faltering||f.held||f.hidden||f.invul)continue;const dp=dist(f,P),d=dist(f,this);if(dp>(this.follow?11.5:99)||d>14)continue;let s=d+dp*.35;if(f===P.tgt)s-=2.5;if(f===this.tgt)s-=1.5;if(f.tauntBy===this)s-=3;if(this.o.hunt)s+=f.d.keep?-4:0,s+=f.hp/f.maxHp*3;if(!G.level.los(this.x,this.z,f.x,f.z,.3))s+=6;if(s<bs){bs=s;b=f}}return b}
 update(dt){if(this.gone)return;this.t+=dt;const P=G.P;if(this.life&&(this.life-=dt)<=0)return this.end();if(this.o.tick)this.o.tick(this,dt);if(this.gone)return;if(this.th){this.th.x=this.x;this.th.z=this.z}
  if(this.t>(this.scT||0)){this.scT=this.t+1;const k=this.hp/this.maxHp;this.scale();this.hp=this.maxHp*k}
  if(G.scripted||this.o.still){this.loco(0);this.anim(dt);this.bars();return}
  this.iframe=Math.max(0,(this.iframe||0)-dt);
  if(!this.alive){if(this.down>0){const nr=dist(this,P)<2&&P.alive;this.down-=dt*(nr?3.4:1);const y=this.y+1.1,k=1-this.down/(this.o.downT||9);fx.bar(this.x,y,this.z,44,5,k,nr?0xffd27a:0x9a8a96);fx.label(this.x,y,this.z,nr?'Helping':'Down',13,nr?0xffd27a:0xd0c0b8,1,9);if(this.down<=0){if(nr)emit('allyHelped',this);this.rise()}}this.anim(dt);return}
  tickStatus(this,dt);if(!this.alive)return;for(const k in this.cds)this.cds[k]-=dt;this.cd-=dt;this.grd=Math.max(0,this.grd-dt);const calm=!this.tgt;if(calm&&G.time-(this.hurtT||0)>5)this.hp=Math.min(this.maxHp,this.hp+this.maxHp*.06*dt);
  if(this.lock>0){this.lock-=dt;this.step(dt,0,0);this.anim(dt);return}
  if(this.stun>0){this.stun-=dt;this.act=null;this.step(dt,0,0);this.loco(0);this.anim(dt);return}
  const dP=dist(this,P);
  // leash
  if(this.follow){const los=dP<9||G.level.los(this.x,this.z,P.x,P.z,.2);this.lost=los&&dP<13?0:(this.lost||0)+dt;if(dP>19||this.lost>3.2){this.lost=0;this.act=null;this.tgt=null;const a=P.ang+Math.PI+R(-.7,.7);let x=P.x+Math.sin(a)*1.8,z=P.z+Math.cos(a)*1.8;if(G.level.D(x,z)<.5){x=P.x;z=P.z+.2}this.blink(x,z)}}
  // targets and choices, a few times a second
  this.think-=dt;if(this.think<=0){this.think=.22;const t=this.tgt;if(!t||!t.alive||t.faltering||t.held||dist(t,P)>14||chance(.12))this.tgt=this.pickTgt();this.dangers()}
  const T=this.tgt&&this.tgt.alive&&!this.tgt.faltering?this.tgt:null;let vx=0,vz=0,sp=this.spd*(this.slowK||1),want=null,bv;
  if(this.act){const a=this.act;a.t+=dt;if(a.face!==0&&T&&a.t<a.at)this.face(angTo(this,T),dt,12);if(a.move)[vx,vz]=a.move(this,a,dt)||[0,0];if(!a.done&&a.t>=a.at){a.done=1;a.fn&&a.fn(this,T,a)}if(a.t>=a.T)this.act=null}
  else if(this.run>0){this.run-=dt;vx=Math.sin(this.ra)*sp*1.1;vz=Math.cos(this.ra)*sp*1.1;this.face(this.ra,dt,18)}
  else if(this.o.brain&&(bv=this.o.brain(this,dt,T))){if(bv.length)[vx,vz]=bv}
  else if(T){const d=dist(this,T)-T.r-this.r;let ab=null;for(const a of this.abil)if((this.cds[a.id]||0)<=0&&(!a.bond||bond(this.id)>=a.bond)&&(a.max===undefined||d<a.max)&&(!a.cond||a.cond(this,T))){ab=a;break}
   if(ab){this.cds[ab.id]=ab.cd*R(.9,1.15)/(1+(P.s.minionCd||0)/100);ab.go(this,T)}
   else if(d<this.rng&&this.cd<=0&&(!this.keep||G.level.los(this.x,this.z,T.x,T.z,.2))){this.swing(T)}
   else if(this.keep&&d<this.keep*.55){want=angTo(T,this)+this.side()*.5;sp*=.75}
   else if(d>(this.keep||this.rng*.8))want=angTo(this,T);
   else{this.face(angTo(this,T),dt,10);if(!this.keep){want=angTo(this,T)+this.side()*1.5;sp*=.18}}
   if(want!==null){vx=Math.sin(want)*sp;vz=Math.cos(want)*sp;const o=G.time*0;if(this.stuck>.7){this.ra=want+this.side()*1.3;this.run=.4;this.stuck=0;this.sd*=-1}if(sp>2)this.face(want,dt,12)}}
  else{ // formation: behind the shoulder, never in the way
   const w0=[1.35,-1.35,2,-2,2.6,-2.6,1.7,-1.7][this.slot%8],fl=Math.sin(P.ang+1.35)+Math.cos(P.ang+1.35)*.6>.35?-1:1,a=P.ang+w0*fl,q=(this.o.gap||1.9+.12*this.slot),[x,z]=this.o.spot?this.o.spot(this,P):[P.x+Math.sin(a)*q,P.z+Math.cos(a)*q],g=Math.hypot(x-this.x,z-this.z);this.go=dP>3.4+.2*this.slot||this.go&&(g>.7&&dP>1.5);if(!this.follow)this.go=0;
   if(this.go){let w=Math.atan2(x-this.x,z-this.z);if(dP>4&&!G.level.los(this.x,this.z,P.x,P.z,.35)&&G.level.flowDir(this.x,this.z,fd))w=Math.atan2(fd.x,fd.z);const v=clamp(g*2.6,1.6,dP>7?sp*1.35:Math.max(3.2,Math.min(sp,Math.hypot(P.vx,P.vz)+1)));vx=Math.sin(w)*v;vz=Math.cos(w)*v;this.face(w,dt,10)}
   else if(dP<4&&!this.o.pet)this.face(turn(this.ang,angTo(this,P),.6),dt,2)}
  // room for the hero and each other
  const mD=this.r+P.r+.25;if(dP<mD&&dP>.01&&!this.act?.solid){const k=(mD-dP)/mD*9;vx+=(this.x-P.x)/dP*k;vz+=(this.z-P.z)/dP*k}
  for(const a of G.allies)if(a!==this&&a.alive){const dx=this.x-a.x,dz=this.z-a.z,q=Math.hypot(dx,dz),m=this.r+a.r+.3;if(q<m&&q>.01){vx+=dx/q*(m-q)*6;vz+=dz/q*(m-q)*6}}
  const ox=this.x,oz=this.z;this.step(dt,vx,vz);const v=Math.hypot(vx,vz),rv=Math.hypot(this.x-ox,this.z-oz)/Math.max(dt,1e-4);this.stuck=v>2&&rv<v*.35?(this.stuck||0)+dt:0;this.loco(this.act&&!this.act.loco?0:Math.min(v,rv+.4));this.anim(dt);this.bars()}
 side(){return this.sd||(this.sd=chance(.5)?1:-1)}
 bars(){const k=this.hp/this.maxHp;if(this.o.bar===0||k>.985&&!this.o.bar)return;fx.bar(this.x,this.y+this.height+.3+this.fly,this.z,this.o.barW||34,3.5,k,this.o.barC||0x7fc8a0);if(this.o.barN)fx.label(this.x,this.y+this.height+.3,this.z,this.n,13,0xffe2b8,1,7)}
 swing(T){const b=this.basic;this.cd=b.cd*R(.9,1.15);const a=b.a[this.step0++%b.a.length];const lu=b.lunge;this.do(a,b.T,b.hit,(s,t)=>{const g=t?angTo(s,t):s.ang;if(b.shot){s.fire(g,{},b.m);sfx(b.snd||(b.el==='phys'?'bow':'cast_'+b.el),s,.5)}else{const l=s.blast({x:s.x,z:s.z,r:b.r,arc:b.arc,ang:g},b.m,{kb:b.kb||1,stag:b.stag||1,st:b.st,snd:'hit'});fx.slash({x:s.x,z:s.z,y:s.height*.48,ang:g,r:b.r,arc:b.arc,c:b.c||0xcfd8f0,c2:0xffffff,dir:s.step0%2?1:-1,t:.2});sfx('swing',s,.5);if(l.length&&s.o.on?.hit)s.o.on.hit(l,s)}},lu?{move:(s,a)=>a.t<a.at?[Math.sin(s.ang)*lu/a.at,Math.cos(s.ang)*lu/a.at]:null}:{})}
 /* step out of telegraphed attacks */
 dangers(){if(this.act||this.grd>0||this.o.brave)return;for(const f of G.foes){const c=f.cur;if(!c||c.done||!c.s||!c.s.shape||!c.tele||!c.tele.length)continue;const p=f.origin(c.s,c),d=Math.hypot(p.x-this.x,p.z-this.z);if(d>12)continue;if(inShape({...c.s,x:p.x,z:p.z,ang:c.ang},this)&&c.wind-c.t<.55){const line=c.s.shape==='line';this.ra=line?c.ang+Math.PI/2*(angDiff(c.ang,angTo(p,this))>0?1:-1):Math.atan2(this.x-p.x,this.z-p.z);this.run=.42;if(this.A.has('Dodge_Forward'))this.shot('Dodge_Forward',{dur:.4,fade:.05});return}}}
}
G.ally=o=>{const P=G.P;if(o.tag&&o.max){const l=G.allies.filter(a=>a.tag===o.tag);while(l.length>=o.max)l.shift().end()}const a=new(o.cls||Ally)(o);const g=R(0,TAU),q=o.x===undefined?{x:P.x+Math.sin(g)*1.6,z:P.z+Math.cos(g)*1.6}:o;a.ang=o.ang??P.ang;a.at(q.x,q.z);G.level.resolve(a,a.r);a.place();G.allies.push(a);reslot();if(!o.quiet)fx.burst({x:a.x,y:.7,z:a.z,n:9,tex:TEX.smoke,c:o.dust||[0x9a8a9a,0x2a2030],s:[.5,1.2],life:[.3,.6],spd:[.5,2],up:[.4,1.8],rad:.4,add:0,a:.5});return a};
const reslot=()=>{let i=0;for(const a of G.allies)if(a.follow)a.slot=i++};
/* ---------- speech: one voice at a time, never over a boss ---------- */
let sayT=0;
export function speak(who,t,p=0){if(!t||isTalking()||G.scripted)return false;const now=G.time;if(!p&&now<sayT)return false;sayT=now+Math.max(3.6,t.length*.09);emit('say',typeof who==='string'?CAST[who]:who,t);return true}
on('bossIntro',()=>{sayT=G.time+8});on('phase',()=>{sayT=G.time+4});on('area',()=>{sayT=0});
/* ---------- the active companion ---------- */
export let mate=null;export const theMate=()=>mate&&!mate.gone?mate:null;
export const isWith=id=>S.comp===id&&!!S.comps[id];
const packs=id=>!CAST[id]||!KIT[id]?[]:[...new Set([...(CAST[id].pack||[]),...(KIT[id].pack||[])])];
let calling=0,busy=0;
export async function callMate(at){busy++;try{return await call(at)}finally{busy--}}
async function call(at){const id=S.comp;if(mate){const m=mate;mate=null;for(const a of[...G.allies])if(a.owner===m)a.end();if(!m.gone)m.end()}if(!id||!S.comps[id]||!KIT[id]||!G.level||!G.P||G.area?.kind==='town'||G.safe&&!G.area?.mates)return;const L=G.level,c=++calling;await loadPacks(packs(id));if(c!==calling||G.level!==L||S.comp!==id)return;
 const k=KIT[id],C=CAST[id],P=G.P,a=P.ang+Math.PI+.7;mate=G.ally({...k,model:C.spec,n:C.n,id,stay:1,idle:C.idle&&!/Hammer/.test(C.idle)?C.idle:undefined,x:at?.x??P.x+Math.sin(a)*1.8,z:at?.z??P.z+Math.cos(a)*1.8,quiet:!at});mate.hero=1;if(k.init)k.init(mate);emit('mate',mate);return mate}
export function setMate(id){S.comp=id||null;for(const k of id?packs(id):[])loadPacks([k]);G.P&&(G.P.dirty=1);return callMate(G.P?{x:G.P.x+1.4,z:G.P.z+.8}:null)}
on('area',()=>{mate=null;callMate()});
let watch=0;
mech({b_core:{tick(){if(G.area&&S.comp!==(mate?.id||null)&&!busy&&G.area.kind!=='town'&&!G.safe){if(++watch>3){watch=0;callMate({x:G.P.x+1.4,z:G.P.z+.8})}}else watch=0}}});
addSource(()=>({mx:{b_core:1}}));
/* combined attack when an elite breaks near the two of you */
on('broke',f=>{const m=theMate();if(f.faltering||!m||!m.alive||!KIT[m.id].combo||m.comboT>G.time||dist(m,f)>12||f.boss&&chance(.3))return;m.comboT=G.time+9;const k=KIT[m.id].combo;G.later(.16,()=>{if(!f.alive||m.gone||!m.alive)return;G.slow(.55,.32);fx.num(f.x,f.height+2.3,f.z,k.n,{c:0xffd890,size:26,t:1.5});const a=angTo(f,G.P)+Math.PI*.8;fx.ring({x:f.x,z:f.z,r:3.4,c:0xffc870,t:.5});sfx('combo',f);m.act=null;m.run=0;k.go(m,f,a);emit('combo',m,f)})});
