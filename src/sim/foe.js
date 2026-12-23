// Enemies. Pure data drives them (data/foes.js, data/bosses.js); this file is the brain and the attack engine.
import {Actor} from './actor.js';
import {G,diff} from './game.js';
import {S} from '../core/state.js';
import {POW} from './stats.js';
import {hook,mx} from './mech.js';
import {tickStatus,has,clearStatus,inShape,foeHit,shoot,zone,area,hit,addStatus} from './combat.js';
import {makeActor} from '../gfx/assets.js';
import * as fx from '../gfx/fx.js';
import {TEX,EL} from '../gfx/fx.js';
import {stage} from '../gfx/stage.js';
import {FOE,FOEMOD} from '../data/foes.js';
import {dropFrom} from './loot.js';
import {gainXp} from './player.js';
import {emit,angTo,angDiff,dist,clamp,chance,R,RI,TAU,pick,wpick,turn} from '../core/util.js';
import {sfx} from '../core/audio.js';
import {glint} from './moves.js';
const fd={x:0,z:0,d:0};
/* bite: how much harder foes hit than the plain curve, matched to how fast the hero toughens (1.5x at level 1, 2.6x around 5, 2.35x from there on). tools/campaign.cjs shows the effect */
const bite=l=>Math.max(l>8?2.35:1,1+1.3*(1-Math.exp(-l/2.6))*clamp((34-l)/29,0,1)+.55*Math.exp(-(((l-4.5)/3)**2)));
export const foeHp=l=>30*POW(l)*(1+l*.045)*clamp(1-(l-24)*.012,.72,1)*(1.65+.25*(1-Math.exp(-(l-1)/7))), foeDmg=l=>(8.5+l*1.5)*Math.pow(1.045,l-1)*bite(l);
/* throw a foe and cost it a share of its Life; by: the foe whose blow it was */
export const knock=(f,ang,v,share,by)=>{if(f.invul||f.hidden)return;f.hvT=G.time;f.slam=0;if(f.cur&&!f.elite)f.cancel();f.push(ang,v);if(!f.elite)f.stun=Math.max(f.stun,.45);hit(f,{m:0,flat:f.maxHp*share,proc:1,kb:0,stag:3,ang,quiet:1,...(by&&by.alive?{src:by}:{})})};
export class Foe extends Actor{
 constructor(id,lv,o={}){const d=FOE[id];if(!d)throw Error('no foe '+id);const rank=o.rank||d.rank||'normal';const K={normal:[1,1,1],magic:[2.2,1.15,1.08],elite:[6.5,1.25,1.16],champ:[11,1.35,1.22],boss:[34,1.5,1]}[rank];
  super({team:'f',r:(d.r||.5)*K[2],hgt:(d.h||2.1)*K[2],mass:d.mass||1,walkN:d.anim?.walk||(d.model.rig?.startsWith('cr_')?'Walk':'Walking_A'),runN:d.anim?.run||(d.model.rig?.startsWith('cr_')?'Gallop':'Running_A'),idleN:d.anim?.idle||(d.model.rig?.startsWith('cr_')?'Idle':'Idle_A'),fly:d.fly||0});
  Object.assign(this,{id,d,lv,rank,n:o.name||d.n,res:{...(d.res||{})},spd:(d.spd||3.4)*.9,dmgB:foeDmg(lv)*(d.dmg||1)*K[1]*(G.mod?.foeDmg||1)*(1.38-.12*clamp((lv-12)/20,0,1))*diff().dmg,elite:rank==='elite'||rank==='champ',boss:rank==='boss',mods:[],cds:{},cur:null,awake:!!o.awake,grp:o.grp,owner:o.owner,noLoot:o.noLoot,home:null,strafe:Math.random()<.5?1:-1,think:Math.random()*.3,dr:0,seenT:0,phase:0,scaleB:(d.model.scale||1)*K[2]});
  if(/^Running/.test(this.runN))this.runSpd=3.9*this.scaleB;
  this.maxHp=this.hp=foeHp(lv)*(d.hp||1)*K[0]*(rank==='normal'&&!d.swarm?1.4:rank==='magic'?1.2:1)*(G.mod?.foeHp||1)*diff().hp;if(d.guard)this.guardA=d.guard;if(this.elite||this.boss){this.stagMax=(d.stag||(this.boss?46:20));this.stag=0}
  const m=this.model(makeActor(d.model));this.baseTint=d.model.tint;m.root.scale.setScalar(this.scaleB);if(d.glow)m.mat.u.uGlow.value.set(...d.glow);
  if(o.mods)for(const k of o.mods)this.addMod(k);this.atks=d.atk;if(this.boss&&d.phases)this.atks=d.phases[0].atk||d.atk;this.A.loop(this.idleN);if(d.init)d.init(this)}
 addMod(k){const m=FOEMOD[k];if(!m||this.mods.includes(k))return;this.mods.push(k);if(m.hp){this.maxHp*=m.hp;this.hp=this.maxHp}if(m.dmg)this.dmgB*=m.dmg;if(m.spd)this.spd*=m.spd;if(m.dr)this.dr=1-(1-this.dr)*(1-m.dr);if(m.res)for(const e in m.res)this.res[e]=(this.res[e]||0)+m.res[e];if(m.init)m.init(this);this.aura=m.c}
 weakK(){return (has(this,'weak')?.75:1)*(this.enr||1)}
 wake(){if(this.awake||!this.alive)return;this.awake=true;this.think=R(.1,.5);if(this.d.spawnA&&this.A.has(this.d.spawnA))this.lockT=this.A.shot(this.d.spawnA,{dur:this.d.spawnT||.9});else if(!this.boss){fx.num(this.x,this.height+.4,this.z,'!',{c:0xffb040,size:26,t:.6})}for(const f of G.foes)if(f!==this&&!f.awake&&(f.grp===this.grp&&this.grp!==undefined||dist(f,this)<5))G.later(R(.05,.3),()=>f.wake());sfx(this.d.cry||'alert',this,.8)}
 onHit(h){if(!this.awake)this.wake();this.tgtBias=h.ally?h.src:null}
 react(h){const heavy=h.m>=1.5||h.crit;if(this.boss||this.broken>0||this.held)return;if(this.cur&&this.cur.super)return;if(this.elite&&!heavy)return;if(this.cur&&this.cur.t<this.cur.wind*.85&&heavy&&!this.elite){this.cancel()}if(!this.cur&&(!this.hitCd||G.time-this.hitCd>.5)){this.hitCd=G.time;const a=this.d.anim?.hit||(this.A.rig.startsWith('cr_')?(this.A.has('Hit')?'Hit':'Idle_HitReact_Left'):chance(.5)&&this.A.has('Hit_B')?'Hit_B':'Hit_A');this.A.shot(a,{dur:.34,fade:.04});this.flinch=heavy?.3:.14}}
 cancel(){if(!this.cur)return;for(const t of this.cur.tele||[])t.end();this.cur=null;this.leap=null;this.fly=this.d.fly||0;this.A.stopShot(.1)}
 breakGuard(){this.broken=this.boss?4.5:3.5;this.stag=0;this.stagMax*=1.15;this.cancel();this.A.shot(this.d.anim?.broken||'Hit_B',{hold:false,dur:.5});fx.num(this.x,this.height+1,this.z,'Broken',{c:0xffd060,size:26,t:1.3});fx.boom(this.x,this.z,2.4,'holy',{sh:.5,sc:0});G.hitstop(.12);sfx('break',this);hook('broke',this);emit('broke',this);if(this.elite)this.falter()}
 falter(){if(this.boss||this.faltering)return;this.faltering=this.elite?6:4.5;fx.ring({x:this.x,z:this.z,r:2,c:0xff7a2a,t:.4})}
 die(h={}){if(!this.alive||this.dying)return;
  // Falter: a dying foe can cling on, ready to be devoured
  if(!h.devour&&!this.boss&&!this.faltered&&!this.d.noFalter&&!G.P.beast&&this.d.summoned!==1){const p=this.elite?1:.14+(G.P.s.falter||0)/100;if(chance(p)){this.faltered=1;this.hp=1;this.cancel();this.falter();sfx('falter',this);return}}
  if(this.boss&&!h.final&&this.d.onDeath&&this.d.onDeath(this,h)===false)return;
  this.alive=false;this.hp=0;this.cancel();clearStatus(this,'freeze');for(const m of this.mods)FOEMOD[m].die&&FOEMOD[m].die(this);if(this.d.die)this.d.die(this);S.st.kills++;S.codex[this.id]=(S.codex[this.id]||0)+1;
  const P=G.P,K={normal:1,magic:2.2,elite:7,champ:12,boss:40}[this.rank];if(!this.noLoot){gainXp((8+this.lv*2.3)*Math.pow(1.035,this.lv)*K*diff().xp*(this.d.xp||1)*clamp(1+(this.lv-S.lv)*.13,.25,2.4));dropFrom(this)}
  const sw=this.d.swarm?.25:1;if(!h.devour)P.feed(this.elite?12:this.boss?60:2*sw);if(P.s.onKillHp)P.heal(P.s.onKillHp*sw);if(P.s.onKillMp)P.gain(P.s.onKillMp*sw);hook('kill',this,h);emit('kill',this,h);
  G.foes.splice(G.foes.indexOf(this),1);G.dead.push(this);this.deadT=0;this.shatter=has(this,'freeze');const a=this.d.anim?.die||(this.A.rig.startsWith('cr_')?'Death':this.A.has('Skeletons_Death')&&/skeleton/.test(this.id+this.d.model.parts)?'Skeletons_Death':chance(.5)&&this.A.has('Death_B')?'Death_B':'Death_A');this.A.shot(a,{hold:true,dur:h.devour?1.2:.8});const g=h.ang??angTo(P,this);const ov=clamp((h.dealt||0)/this.maxHp,0,2),hv=h.heavy||h.step?.big||(h.sk&&h.m>=1.2);this.dk=this.boss?0:Math.min(26,((h.crit?9:5)+(hv?9:0)+ov*4)*(1+G.blaze.tier*.08)/this.mass);this.da=g;this.bowl=this.dk>10?new Set([this]):null;if(this.bowl&&!this.fly)this.flyV=2.5+this.dk*.17;
  fx.burst({x:this.x,y:1,z:this.z,n:this.elite?16:7,tex:TEX.glow,c:[0xffa050,0xff3a10],s:[.25,.03],life:[.4,.9],spd:[1,5],up:[1,4],grav:6,k:1.6});sfx(this.d.dieS||'die_foe',this);if(this.elite){G.slow(.3,.35);fx.shake(.5)}}
 updateDead(dt){if(!this.A)return true;this.deadT+=dt;const q=this.deadT;if(this.dk>.2){this.x+=Math.sin(this.da)*this.dk*dt;this.z+=Math.cos(this.da)*this.dk*dt;this.dk*=Math.exp(-(this.fly>.05?2.6:6)*dt);const w=G.level.resolve(this,this.r);if(this.bowl)this.bowling(w)}if(this.flyV!==undefined){this.fly=Math.max(0,(this.fly||0)+this.flyV*dt);this.flyV-=19*dt;if(this.fly<=0&&this.flyV<0){this.flyV=undefined;if(this.dk>3)fx.burst({x:this.x,y:.15,z:this.z,n:4,tex:TEX.smoke,c:[0x8a7e78,0x302a28],s:[.5,1.2],life:[.3,.6],spd:[.6,2],up:[.2,.8],add:0,a:.4})}}else if(this.fly)this.fly=Math.max(0,this.fly-dt*4);const s=this.boss?2.4:.55;if(q>s){const k=(q-s)/(this.boss?1.8:.9);this.A.mat.u.uDis.value=k;this.A.mesh.castShadow=k<.5;if(Math.random()<dt*(this.boss?90:22))fx.burst({x:this.x,y:.4,z:this.z,n:1,tex:TEX.glow,c:[0xffb050,0xff3000],s:[.2,.02],life:[.6,1.2],spd:[.1,.6],up:[.8,2.2],rad:this.r*1.4,dy:.3,k:2});if(k>=1.02){this.remove();return true}}this.place();this.anim(dt);return false}
 /* a body thrown hard enough takes others off their feet; a wall stops it loudly */
 bowling(wall){if(wall&&this.dk>9){fx.shake(.18);sfx('slam',this,.7,1.2);fx.burst({x:this.x,y:.8,z:this.z,n:6,tex:TEX.dirt,c:[0x9a8a80,0x3a3030],s:[.4,.8],life:[.3,.6],spd:[1,4],up:[1,3],grav:10,add:0});G.jolt&&G.jolt(this.x,this.z,1.6);this.dk*=.25}if(this.dk<7){this.bowl=null;return}
  for(const f of [...G.foes])if(f.alive&&!f.boss&&!f.hidden&&!this.bowl.has(f)&&dist(f,this)<f.r+this.r+.25){this.bowl.add(f);this.dk*=.72;knock(f,this.da,this.dk*1.15,f.elite?.05:.24)}}
 /* thrown alive into a wall or into a friend */
 slams(wall){const k=Math.hypot(this.kx,this.kz);if(!(G.time-this.hvT<.5)||this.boss||k<7)return;const a=Math.atan2(this.kx,this.kz);if(wall&&!this.slam){this.slam=1;this.kx*=-.25;this.kz*=-.25;fx.shake(.3);sfx('slam',this,1,1.1);fx.burst({x:this.x,y:1,z:this.z,n:9,tex:[TEX.dirt,TEX.star],c:[0xc0b0a0,0x3a3030],s:[.5,.9],life:[.3,.7],spd:[2,5],up:[1,4],grav:10,add:0});G.jolt&&G.jolt(this.x,this.z,1.6);this.stun=Math.max(this.stun,this.elite?.5:1.2);if(S.opt.num)fx.num(this.x,this.height+.7,this.z,'Slam',{c:0xffe0b0,size:18});hit(this,{m:0,flat:this.maxHp*(this.elite?.06:.28),proc:1,kb:0,stag:4,ang:a,snd:'slam'});return}
  for(const f of [...G.foes])if(f!==this&&f.alive&&!f.boss&&!f.hidden&&!(G.time-f.hvT<.5)&&dist(f,this)<f.r+this.r+.12){knock(f,a,k*.7,f.elite?.03:.12);this.kx*=.75;this.kz*=.75;break}}
 /* ---------- brain ---------- */
 update(dt){const P=G.P;this.t+=dt;tickStatus(this,dt);if(!this.alive)return;for(const k in this.cds)this.cds[k]-=dt;const u=this.A.mat.u;
  if(this.faltering>0){this.faltering-=dt;const p=.5+.5*Math.sin(G.time*12);u.uGlow.value.set(.5+.5*p,.14+.1*p,.02);if(Math.random()<dt*16)fx.burst({x:this.x,y:.9,z:this.z,n:1,tex:TEX.glow,c:[0xffc060,0xff4000],s:[.3,.03],life:[.4,.8],spd:[.2,.8],up:[1,2.6],rad:.5,k:1.8});if(this.faltering<=0){u.uGlow.value.set(...(this.d.glow||[0,0,0]));if(!this.elite){this.die({src:P,el:'phys'});return}else this.hp=Math.max(this.hp,this.maxHp*.12)}else if(!this.held){this.loco(0);if(!this.A.one)this.A.shot('Hit_B',{dur:1.1,fade:.2});this.step(dt,0,0);this.anim(dt);return}}
  if(this.held){this.anim(dt);return}
  if(this.broken>0){this.broken-=dt;this.fly=Math.max(0,(this.fly||0)-dt*3);if(Math.random()<dt*9)fx.burst({x:this.x,y:this.height+.2,z:this.z,n:1,tex:TEX.star,c:[0xfff0a0,0xffb020],s:[.35,.1],life:[.4,.7],spd:[.5,1.2],up:[0,.4],rad:.4,spin:4});if(this.broken<=0)this.fly=this.d.fly||0;this.step(dt,0,0);this.loco(0);this.anim(dt);return}
  if(this.kx||this.kz){const k2=this.kx*this.kx+this.kz*this.kz;if(k2>49){this.slams(G.level.D(this.x+this.kx*.03,this.z+this.kz*.03)<this.r+.06||G.time-this.wallT<.04);if(!this.alive)return}else if(k2<.01)this.kx=this.kz=0}
  if(this.stun>0){this.stun-=dt;if(!has(this,'freeze'))this.anim(dt);else this.flashT=Math.max(0,this.flashT-dt);if(this.cur)this.cancel();this.step(dt,0,0);return}
  for(const m of this.mods)FOEMOD[m].tick&&FOEMOD[m].tick(this,dt);if(this.d.tick)this.d.tick(this,dt);
  if(!this.awake){const d=dist(this,P);if(P.alive&&!(P.unseen>G.time)&&d<(this.boss?0:this.d.sight||11.5)&&(d<5||G.level.los(this.x,this.z,P.x,P.z)))this.wake();this.idleT=(this.idleT||R(1,4))-dt;if(this.idleT<0&&!this.boss){this.idleT=R(2,6);this.wa=chance(.5)?R(0,TAU):null}let v=0;if(this.wa!=null&&this.home&&!this.d.still){const h=dist(this,this.home);if(h>3.5)this.wa=angTo(this,this.home);v=this.spd*.3;this.face(this.wa,dt,3)}this.step(dt,Math.sin(this.ang)*v,Math.cos(this.ang)*v);this.loco(v);this.anim(dt);return}
  if(this.lockT>0){this.lockT-=dt;this.step(dt,0,0);this.anim(dt);return}
  if(this.boss&&this.d.phases){const p=this.d.phases,n=p[this.phase+1];if(n&&this.hp<this.maxHp*n.hp&&!this.cur){this.phase++;this.atks=n.atk||this.atks;emit('phase',this,this.phase);fx.boom(this.x,this.z,5,this.d.el||'fire',{sh:.8,sc:0});G.shoveAll&&G.shoveAll(this,7);sfx('roar',this);this.lockT=this.A.shot(n.anim||'Skeletons_Taunt',{dur:1.1})||.8;if(n.on)n.on(this);if(n.say)emit('say',this,n.say);return}}
  const gone=P.unseen>G.time;let tgt=gone||!P.alive?null:P;if(P.alive&&G.allies.length){let bd=gone?1e9:dist(this,P)*.8;for(const a of G.allies)if(a.alive&&!a.untgt){const d=dist(this,a)*(a.lure?a.lure(this):1);if(d<bd){bd=d;tgt=a}}}this.tgt=tgt;
  if(this.cur){this.runAtk(dt);if(this.A){this.anim(dt)}return}
  if(has(this,'fear')||!tgt){const a=tgt?angTo(tgt,this):this.ang;const sp=tgt?this.spd*.9*this.slowK:0;this.face(a,dt,8);this.step(dt,Math.sin(this.ang)*sp,Math.cos(this.ang)*sp);this.loco(sp);this.anim(dt);return}
  const d=dist(this,tgt)-tgt.r-this.r,see=d<2||G.level.los(this.x,this.z,tgt.x,tgt.z,this.r*.6);this.think-=dt;if(this.flinch>0)this.flinch-=dt;
  if(this.think<=0&&see&&!(this.flinch>0)){this.think=R(.1,.25);const l={};let any=0;this.atks.forEach((a,i)=>{const k=a.id||i;if((this.cds[k]||0)>0||(a.min||0)>d||(a.max??2)<d||(a.hpBelow&&this.hp>this.maxHp*a.hpBelow)||(a.cond&&!a.cond(this,tgt)))return;l[i]=a.w||1;any=1});
   if(any&&(this.boss||this.elite||G.token(this))){this.begin(this.atks[+wpick(l)]);if(this.cur){this.anim(dt);return}}}
  // movement
  const keep=this.d.keep||0,near=keep?keep:Math.max(.25,Math.min(...this.atks.map(a=>a.max??2))*.55);let a,sp=this.spd*this.slowK*(this.boss?1:G.mod?.foeSpd||1);const mv=this.d.move&&this.d.move(this,dt,tgt,d,see);  // move(f,dt,target,gap,sees) -> {a:heading,k:speed factor,face} overrides the default approach
  if(mv){a=mv.a;sp*=mv.k??1}else if(keep&&d<keep*.6&&see){a=angTo(tgt,this)+this.strafe*.5;sp*=.85}else if(d>near||!see){if(d>4&&!this.boss&&sp>1)sp=Math.max(sp,Math.min(sp*1.5,5.3*this.slowK));if(see)a=angTo(this,tgt);else if(G.level.flowDir(this.x,this.z,fd))a=Math.atan2(fd.x,fd.z);else a=angTo(this,tgt)}else{a=angTo(this,tgt)+this.strafe*1.5;sp*=keep?.5:.32;if(chance(dt*.4))this.strafe*=-1}
  let vx=Math.sin(a)*sp,vz=Math.cos(a)*sp;for(const f of G.foes)if(f!==this){const dx=this.x-f.x,dz=this.z-f.z,q=dx*dx+dz*dz,m=(this.r+f.r)*1.15;if(q<m*m&&q>1e-5){const s=Math.sqrt(q),k=(m-s)/m*7;vx+=dx/s*k;vz+=dz/s*k}}
  const pd=Math.hypot(this.x-P.x,this.z-P.z),pm=this.r+P.r;if(pd<pm&&pd>.01){vx+=(this.x-P.x)/pd*5;vz+=(this.z-P.z)/pd*5}
  this.face(mv?.face??(see&&d<8?angTo(this,tgt):a),dt,this.d.turn||8);this.step(dt,vx,vz);this.loco(Math.hypot(vx,vz)*(this.d.locoK||1));this.anim(dt)}
 /* ---------- attack engine ----------
  attack = {id,w:weight,min,max,cd, steps:[step..]} or a single step inline.
  step = {a:anim, wind:seconds before the hit, rec:recovery, hitF:.45 (clip fraction of the hit), track:.6 (part of wind-up that keeps turning),
   at:'self'|'target'|number(metres ahead), shape:'circle'|'cone'|'line'|'ring', r,r0,arc,len,w, dmg:1, el, st, kb, tele:1|0,
   shot:{n,spread,spd,r,life,homing,...}, leap:1, charge:metres, dash:metres, zone:{...}, summon:{id,n,max}, fn(f,step,atk), fx:'slash'|'boom'|fn, super:1 (can't be interrupted), say } */
 begin(at){const k=at.id||this.atks.indexOf(at);this.cds[k]=(at.cd??2.2)*R(.85,1.2);const st=at.steps||[at];this.cur={at,st,i:-1,t:0,wind:0,super:at.super||this.boss};this.nextStep()}
 nextStep(){const c=this.cur,T=this.tgt||G.P;c.i++;if(c.i>=c.st.length){this.cur=null;this.think=R(.15,.5)*(this.boss?1:1.6);G.untoken(this);return}const s=c.s=c.st[c.i];c.t=0;c.done=0;c.wind=(s.wind??.6)*(this.boss?1:G.mod?.wind||1);
  /* some heavy blows glow blue first: something heavy in return breaks them (moves.js) */
  if((c.i===0||this.boss)&&(this.elite||this.boss||this.rank==='magic')&&!(G.time<this.glT)&&c.wind>=(this.boss?.3:.4)&&(s.shape||s.charge||s.leap||this.boss&&(s.fn||s.shot))&&!s.noGlint&&chance(this.boss?(G.time-(this.glT||0)>5?1:.6):.45)){this.glT=G.time+(this.boss?6.5:6);c.glint=1;c.wind=Math.max(c.wind,1);sfx('glint',this)}c.tele=[];c.ang=angTo(this,T);if(c.i>0&&s.noTurn)c.ang=this.ang;
  const a=s.a;if(a){const d=this.A.dur(a),h=s.hitF??.45;if(s.charge)this.A.shot(a,{dur:c.wind,fade:.12});else this.A.shot(a,{speed:d*h/c.wind,fade:.1,out:.2})}
  c.tx=T.x;c.tz=T.z;if(s.leap){const g=Math.min(dist(this,T),s.max||9);c.tx=this.x+Math.sin(c.ang)*g;c.tz=this.z+Math.cos(c.ang)*g;c.sx=this.x;c.sz=this.z}
  if(s.tele||s.tele===undefined&&(s.leap||s.charge||s.heavy)){const p=this.origin(s,c),t=c.wind,cl=s.telec||(this.boss||this.elite?0xff3018:0xff5a28);if(s.charge)c.tele.push(fx.tele({shape:'line',x:this.x,z:this.z,ang:c.ang,len:s.charge,w:this.r*2.4,t,c:cl}));else if(s.shape)c.tele.push(fx.tele({shape:s.shape,x:p.x,z:p.z,ang:c.ang,r:s.r,r0:s.r0,arc:s.arc,len:s.len,w:s.w,t,c:cl}))}
  else if(s.shape||s.shot)fx.burst({x:this.x+Math.sin(c.ang)*.4,y:this.height*.62,z:this.z+Math.cos(c.ang)*.4,n:1,tex:TEX.flare,c:[0xffffff,s.el?EL[s.el][0]:0xff5030],s:[1.5,.2],life:[.22,.22],spd:[0,0],up:[0,0],k:1.4,spin:5});
  if(s.pre)s.pre(this,s,c);if(s.windS!==0&&(s.heavy||s.tele))sfx(s.windS||'windup',this,.6)}
 origin(s,c){const at=s.at;if(s.leap)return{x:c.tx,z:c.tz};if(at==='target')return{x:c.tx,z:c.tz};if(typeof at==='number')return{x:this.x+Math.sin(c.ang)*at,z:this.z+Math.cos(c.ang)*at};return{x:this.x,z:this.z}}
 runAtk(dt){const c=this.cur,s=c.s,T=this.tgt||G.P;c.t+=dt*(this.slowK<1?.8:1);let vx=0,vz=0;
  if(c.t<c.wind){if(c.glint)glint(this,c,dt);const tr=s.track??.65;if(c.t<c.wind*tr&&T.alive!==false&&!s.leap){const g=angTo(this,T);c.ang=turn(c.ang,g,dt*(s.turn||5));if(s.at==='target'){c.tx=T.x;c.tz=T.z}for(const t of c.tele){const p=this.origin(s,c);t.set(p.x,p.z,c.ang)}}this.face(c.ang,dt,12);
   if(s.leap){const k=clamp((c.t/c.wind-.25)/.75,0,1);this.x=c.sx+(c.tx-c.sx)*k;this.z=c.sz+(c.tz-c.sz)*k;this.fly=(this.d.fly||0)+Math.sin(k*Math.PI)*(s.leapH||3);G.level.resolve(this,this.r*.6)}else if(s.creep){vx=Math.sin(c.ang)*s.creep;vz=Math.cos(c.ang)*s.creep}}
  else if(!c.done){c.done=1;this.fire(s,c)}
  if(c.go){c.go.t-=dt;const g=c.go;vx=Math.sin(c.ang)*g.v;vz=Math.cos(c.ang)*g.v;if(g.hit){const p=G.P;if(!g.seen.has(p)&&dist(this,p)<this.r+p.r+.35){g.seen.add(p);foeHit(this,{shape:'direct',ang:c.ang,dmg:this.dmgB*(s.dmg||1.3),el:s.el,st:s.st,kb:s.kb||2.4},[p])}
    for(const f of [...G.foes])if(f!==this&&f.alive&&!f.boss&&!g.seen.has(f)&&dist(f,this)<f.r+this.r+.2){g.seen.add(f);knock(f,c.ang+(chance(.5)?.7:-.7),15,f.elite?.05:.3,this)}if(Math.random()<dt*30)fx.burst({x:this.x,y:.2,z:this.z,n:1,tex:TEX.smoke,c:[0x9a8a80,0x302828],s:[.6,1.3],life:[.3,.6],spd:[.3,1],up:[.3,.9],add:0,a:.4})}
   const ox=this.x,oz=this.z;this.step(dt,vx,vz);if(g.hit&&Math.hypot(this.x-ox,this.z-oz)<g.v*dt*.4&&g.t>.05){g.t=0;fx.shake(.4);sfx('slam',this);if(!this.boss){this.stun=1.6;fx.num(this.x,this.height+.4,this.z,'Stunned',{c:0xffe080,size:17})}else c.rec2=.9}if(g.t<=0){c.go=null;c.t=c.wind}this.loco(g.hit?6:0);return}
  this.step(dt,vx,vz);if(!this.A.one)this.loco(0);if(this.cur===c&&c.done&&c.t>c.wind+(s.rec??.45)+(c.rec2||0))this.nextStep()}
 fire(s,c){const p=this.origin(s,c),dmg=this.dmgB*(s.dmg??1),el=s.el||this.d.el||'phys';this.fly=this.d.fly||0;if(s.say)emit('say',this,s.say);
  if(s.charge){c.go={t:s.charge/(s.cspd||14),v:s.cspd||14,hit:1,seen:new Set()};sfx('charge',this);return}if(s.dash)c.go={t:.16,v:s.dash/.16};
  if(s.shape){const o={...s,x:p.x,z:p.z,ang:c.ang,dmg,el,kb:s.kb||1};foeHit(this,o);
   /* a big blow does not ask who stands in it */
   if(s.heavy||s.leap){for(const f of [...G.foes])if(f!==this&&f.alive&&!f.boss&&!f.hidden&&f.owner!==this&&inShape(o,f))knock(f,Math.atan2(f.x-p.x,f.z-p.z),11,(f.elite?.05:.32)*(this.boss?1.6:1),this);}const f=s.fx||(s.shape==='cone'?'slash':s.shape==='line'?'line':'boom');if(typeof f==='function')f(this,p,s,c);else if(f==='slash'){fx.slash({x:p.x,z:p.z,y:this.height*.45,ang:c.ang,r:s.r,arc:Math.min(6,s.arc),c:EL[el][0],c2:EL[el][1],dir:c.i%2?-1:1,t:.24});sfx(s.heavy?'swingBig':'swing',this)}else if(f==='boom'){fx.boom(p.x,p.z,s.r,el==='phys'?'ember':el,{sh:s.heavy||s.leap?.45:.18,sc:s.heavy||s.leap?1:0});sfx('slam',this)}else if(f==='line'){fx.beam({ax:p.x,az:p.z,bx:p.x+Math.sin(c.ang)*s.len,bz:p.z+Math.cos(c.ang)*s.len,ay:.7,by:.7,c:EL[el][0],w:s.w*.5,t:.25});sfx('swingBig',this)}}
  if(s.shot){const q=s.shot,n=q.n||1;for(let i=0;i<n;i++)G.later(i*(q.gap||0),()=>{if(!this.alive)return;const base=q.gap&&this.tgt?angTo(this,this.tgt):c.ang,A=base+(n>1&&!q.gap?(i/(q.full?n:n-1)-.5)*(q.full?TAU:q.spread||.6):R(-1,1)*(q.jit||0));shoot({x:this.x+Math.sin(base)*this.r,z:this.z+Math.cos(base)*this.r,ang:A,team:'f',src:this,spd:9.5,r:.38,life:2.2,el,st:s.st,dmg,...q,y:q.y||this.height*.55,fx:{...(q.fx||{})}})});sfx(s.snd||'cast_'+el,this,.7)}
  if(s.zone)zone({x:p.x,z:p.z,team:'f',src:this,el,dmg:dmg*(s.zone.k||.35),...s.zone});
  if(s.summon){const m=s.summon,ex=G.foes.filter(f=>f.owner===this).length,n=Math.min(m.n||2,(m.max||5)-ex);for(let i=0;i<n;i++){const q=G.level.spot(Math.random,.8,this.x,this.z,3.4);G.spawn(m.id,q.x,q.z,{lv:this.lv,awake:1,owner:this,noLoot:1,rise:1})}sfx('summon',this)}
  if(s.fn)s.fn(this,s,c,p)}
}
