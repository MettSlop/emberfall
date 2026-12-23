// The Devourer: movement, combos, skills, dodge, Devour and the class power (data/powers.js).
// Hunger fills the power. form = seconds it still burns, formT = all of them (for the ring), beast = the Emberborn in Ember Form: claws, four skills of its own that burn time.
import {POWER,powerOf} from '../data/powers.js';
import {addWings} from '../gfx/wings.js';
import {Actor} from './actor.js';
import {G} from './game.js';
import {S,save} from '../core/state.js';
import {input,take,keys} from '../core/input.js';
import {calcStats,xpNeed,mpScale} from './stats.js';
import {hook,mx} from './mech.js';
import {hit,area,shoot,tickStatus,has,clearStatus,addStatus} from './combat.js';
import {WCLASS} from '../data/weapons.js';
import {SK,castCtx} from './skills.js';
import {heroSpec} from './hero.js';
import {makeActor} from '../gfx/assets.js';
import * as fx from '../gfx/fx.js';
import {TEX,EL} from '../gfx/fx.js';
import {stage} from '../gfx/stage.js';
import {emit,angTo,angDiff,dist,clamp,damp,chance,R,TAU,turn} from '../core/util.js';
import {sfx,buzz} from '../core/audio.js';
import {HEAVY,dashStep,tickRush,chargeTick,PERFECT} from './moves.js';
import {singe,wind} from './blaze.js';
export const POTCD=7;                                             // seconds between two potions
export class Player extends Actor{
 constructor(){super({team:'p',r:.45,hgt:2.2,mass:1.6});this.buffs={};this.cds={};this.combo=0;this.comboT=0;this.act=null;this.iframe=0;this.dodges=0;this.dodgeT=0;this.mp=1;this.shield=0;this.hunger=0;this.form=0;this.formT=this.full=10;this.formCd=0;this.unseen=0;this.page=0;this.recalc();this.hp=this.s.maxHp;this.mp=this.s.maxMp;this.dodges=this.dodgeMax;this.dress();this.tickT=0;this.ammo=this.ammoMax}
 get beast(){return this.form>0&&S.origin==='ember'}
 /* what the four skill buttons hold right now */
 slot(i){return this.beast?POWER.ember.claws[i]:S.slots[i]}
 get dodgeMax(){return 1+(this.s.dodgeN||0)}
 /* shots a ranged weapon holds; 0 = the weapon needs none */
 get ammoMax(){return this.wc?.ammo?this.wc.ammo[0]+Math.round(this.s.ammo||0):0}
 recalc(){const o=this.s;const s=this.s=calcStats(this);if(o){if(s.maxHp>o.maxHp)this.hp+=s.maxHp-o.maxHp;this.hp=Math.min(this.hp,s.maxHp);this.mp=Math.min(this.mp,s.maxMp)}this.maxHp=s.maxHp;emit('stats')}
 /* build / rebuild the body from look + gear */
 dress(){if(this.A)this.A.dispose();const sp=heroSpec(S,this.beast);if(this.unseen>G.time)sp.ghost=.3;if(this.wings){this.wings.dispose();this.wings=null}this.model(makeActor(sp));if(sp.wings)this.wings=addWings(this.A,sp.wings);this.A.loop('Idle_A');this.wc=this.beast?WCLASS.claws:WCLASS[S.gear.weapon?.cls||'fist'];this.idleN=this.wc.idle||'Idle_A';this.runN=this.wc.run||'Running_A';this.ammo=Math.min(this.ammo??99,this.ammoMax)}
 buff(id,t,s,o={}){const b=this.buffs[id]||(this.buffs[id]={n:0});b.t=Math.max(b.t||0,t);b.T=b.t;b.s=s;b.n=Math.min(o.max||1,(b.n||0)+1);Object.assign(b,o);this.dirty=1;return b}
 unbuff(id){if(this.buffs[id]){delete this.buffs[id];this.dirty=1}}
 heal(v,leech){if(v<=0||!this.alive)return;if(leech){this.leechB=Math.min((this.leechB||0)+v,this.maxHp*.12);return}v=Math.min(v,this.maxHp-this.hp);if(v<=0)return;this.hp+=v;if(v>this.maxHp*.03&&S.opt.num)fx.num(this.x,2.5,this.z,'+'+Math.round(v),{c:0x7dff8a,size:16})}
 addShield(v,t=8){this.shield=Math.min(this.shield+v,this.maxHp*.8);this.shieldT=t}
 feed(v,own){if(this.form>0||mx('k_ever')&&!own)return;const o=this.hunger;this.hunger=Math.min(100,this.hunger+v*(1+(this.s.hunger||0)/100));const m=powerOf().min;if(o<m&&this.hunger>=m){sfx('formReady');emit('formReady');fx.ring({x:this.x,z:this.z,r:4,c:0xff7a2a,t:.6})}}
 target(rng,ang=null){let b=null,bs=1e9;const dir=ang??(input.mx||input.mz?Math.atan2(input.mx,input.mz):null);for(const f of G.foes){if(!f.alive||f.invul||f.hidden)continue;const d=dist(this,f)-f.r;if(d>rng)continue;let s=d;if(dir!==null)s+=Math.abs(angDiff(dir,angTo(this,f)))*3.2;else s+=Math.abs(angDiff(this.ang,angTo(this,f)))*.9;if(f===this.tgt)s-=1.2;if(f.faltering)s-=1;if(rng>5&&!G.level.los(this.x,this.z,f.x,f.z))s+=9;if(s<bs){bs=s;b=f}}return b}
 /* ---- being hit ---- */
 hurt(d,o={}){if(!this.alive||G.over)return;if(this.iframe>0){if(!this.perfT||G.time-this.perfT>.5){this.perfT=G.time;const pf=this.act&&this.act.k==='dodge'&&this.act.t<.24;if(pf){G.slow(.32,.3);this.buff('riposte',2.5,{},{icon:'crossed-swords',name:'Riposte'});this.dodges=Math.min(this.dodgeMax,this.dodges+1);fx.ring({x:this.x,z:this.z,r:2.6,c:0xbfe0ff,t:.4});sfx('perfect',this)}emit('perfect',o.src,pf);hook('perfect',o.src,pf);fx.num(this.x,2.6,this.z,pf?'Perfect':'Dodge',{c:0xbfe0ff,size:pf?20:15})}return}
  const s=this.s;if(!o.sure&&chance(s.evadeC)){fx.num(this.x,2.6,this.z,'Evade',{c:0xbfe0ff,size:14});hook('evade',o);return}
  const el=o.el||'phys';let bl=false;if(chance(s.blockC)&&!o.sure){d*=.35;bl=true;sfx('clang',this);fx.num(this.x,2.6,this.z,'Block',{c:0xd0d8e8,size:14});hook('block',o)}
  d*=el==='phys'?1-s.mit:(1-s.mit*.35)*(1-(s.res[el]||0));d*=(1-clamp(s.dr||0,0,75)/100)*s.moreTaken*(this.beast?.75:1)*(has(this,'vuln')?1.2:1);const h={dmg:d,src:o.src,el};hook('hurt',h);d=h.dmg;if(d<=0)return;d=this.fair(d,o);
  if(s.thorns&&o.src&&o.src.alive)hit(o.src,{m:0,flat:s.thorns*(1+(s.dmg||0)/200),el:'phys',tags:['thorns'],proc:1,kb:0});
  this.takeDmg(d,{...o,bl});if(!this.alive)return;if(o.st)for(const k in o.st){const v=Array.isArray(o.st[k])?o.st[k]:[1,o.st[k]];if(chance(v[0])&&!mx('im_'+k)){if(k==='stun')this.stun=Math.max(this.stun,v[1]);else addStatus(this,k,k==='burn'||k==='poison'||k==='bleed'?4:2.5*v[1],k==='slow'?30:d*.12*v[1])}}
  singe(d);const big=d>this.maxHp*.14;if(!bl&&!(this.form>0&&S.origin==='soldier'))this.push(o.ang??0,(o.kb??1)*(big?3:1.2));this.flash(0xff6a50);fx.burst({x:this.x,y:1.2,z:this.z,n:big?10:5,tex:TEX.glow,c:[0xff5030,0x700808],s:[.22,.04],life:[.2,.45],spd:[2,6],up:[1,3],grav:12,add:0});stage.hurt=Math.min(1,stage.hurt+.25+d/this.maxHp*1.6);fx.shake(big?.5:.25);buzz(big?45:18);sfx('hurt',this);if(big&&!this.act&&!this.beast&&!(this.form>0&&S.origin==='soldier'))this.A.shot('Hit_A',{dur:.35})}
 /* hits that come in a bunch weigh less and less, and once in a while the blow that should end you leaves a breath */
 fair(d,o){const m=this.maxHp,t=G.time,r=this.rec=Math.max(0,(this.rec||0)-Math.max(0,t-(this.recT??t))*.45);this.recT=t;if(o.cap)d=Math.min(d,m*o.cap);if(r>.35)d*=Math.max(.3,1-(r-.35)*1.6);this.rec=r+d/m;
  const H=this.hp+(this.shield||0);if(d>=H&&this.hp>m*.3&&!(this.barely>t)){this.barely=t+25;d=H-m*.05;this.iframe=1;G.slow(.8,.22);fx.num(this.x,3,this.z,'Barely!',{c:0xffe0a0,size:26,t:1.1});fx.ring({x:this.x,z:this.z,r:4,c:0xff5030,t:.5});sfx('perfect',this,1.2,.7);emit('barely')}return d}
 takeDmg(d,o={}){if(this.god)return;if(this.shield>0){const a=Math.min(this.shield,d);this.shield-=a;d-=a;if(d<=0)return}const low=this.hp>this.maxHp*.35;this.hp-=d;this.lastHurt=G.time;if(!o.dot&&S.opt.num)fx.num(this.x,2.3,this.z,Math.ceil(d),{c:0xff5a4a,size:17});if(low&&this.hp<this.maxHp*.35){hook('low',this);emit('low')}if(this.hp<=0){const o2={save:0};hook('death',o2);if(o2.save){this.hp=this.maxHp*o2.save;this.iframe=1.5;fx.boom(this.x,this.z,4,'ember');sfx('form');return}this.hp=0;this.die(o.src)}}
 die(src){this.alive=false;this.act=null;this.rush=null;this.fly=0;this.A.stopShot();this.A.shot('Death_A',{hold:true});sfx('die',this);emit('playerDied',src)}
 /* ---- actions ---- */
 busy(){return !!this.act&&!this.act.free}
 /* a tap never has to come faster than every .24 s: attack speed beyond that makes the strike heavier instead (not with k_flurry, which strikes by itself) */
 attack(){const w=this.wc,s=this.s,ds=this.act?.k==='dodge'||G.time-(this.dodgeE||-9)<.16;if(w.ammo&&this.ammo<1){if(!(G.time-this.dryT<.5)){this.dryT=G.time;sfx('deny',this,.5);emit('dry')}return false}if(w.ammo)this.ammo--;if(this.comboT<=0)this.combo=0;hook('attack',this);if(ds)this.combo=0;const st=ds?dashStep(w):w.steps[this.combo%w.steps.length],T0=st.dur/s.aspd,T=mx('k_flurry')?T0:Math.max(.24,T0),hold=this.wc.ranged;const tgt=this.tgt=this.target(w.rng+(hold?0:3.2));const ang=tgt?angTo(this,tgt):input.mx||input.mz?Math.atan2(input.mx,input.mz):this.ang;
  this.ang=turn(this.ang,ang,3);let lu=0;if(st.lunge&&tgt){const g=dist(this,tgt)-tgt.r-this.r-.7;lu=clamp(g,0,st.lunge+.8)}else if(st.lunge)lu=.5;
  const mv=hold&&(input.mx||input.mz);const d=this.A.dur(st.a);this.A.shot(mv?st.a+'@up':st.a,{speed:d*.92/T,fade:.05,out:.14});
  this.act={k:'atk',t:0,T,hit:T*st.hit,st,ang,tgt,hv:T/T0,lu:lu/(T*st.hit*.95),mv:hold?.45:.18,done:0};if(ds){this.dodgeE=-9;if(this.trailRb){this.trailRb.end();this.trailRb=null}this.iframe=Math.max(this.iframe,.12);emit('dash');hook('dash')}else this.combo++;this.comboT=T+.7;sfx(hold?(w.spellish?'cast':'bow'):st.big?'swingBig':'swing',this)}
 /* hold the button: the next strike gathers. Let go and it lands (moves.js) */
 charge(){const w=this.wc,H=HEAVY[w===WCLASS.claws?'claws':S.gear.weapon?.cls||'fist'];if(!H||w.ammo&&this.ammo<1)return false;const need=H.need/Math.pow(this.s.aspd,.6);this.act={k:'chg',t:0,T:1e9,H,need,p:0,done:0};this.A.shot(H.a+'@up',{speed:this.A.dur(H.a)*H.hit*.62/need,fade:.12,hold:true});sfx('windup',this,.7);return true}
 release(a){const H=a.H,w=this.wc;this.act=null;if(a.p<.35){this.A.stopShot(.12);return}
  const pf=!!a.full&&a.t-a.full<PERFECT,q=(a.p-.35)/.65,k=a.full?(pf?1.35:1):.4+.45*q,T=H.T/Math.pow(this.s.aspd,.4),tgt=this.tgt=this.target(w.ranged?w.rng+2:8);const ang=input.mx||input.mz?Math.atan2(input.mx,input.mz):tgt?angTo(this,tgt):this.ang;const at=tgt&&Math.abs(angDiff(ang,angTo(this,tgt)))<1?angTo(this,tgt):ang;
  if(w.ammo)this.ammo=Math.max(0,this.ammo-(H.ammo||1));this.ang=at;const el=this.beast?'fire':this.wel||S.gear.weapon?.el||'phys',st=this.beast?{burn:.4}:S.gear.weapon?.st;
  const c={ang:at,tgt,k,pf,el,h:(m,o={})=>({m:m*k,inc:this.s.charged||0,el,tags:w.tags,kb:4,stag:5,critC:(w.critC||0)+(pf?.3:0),basic:1,heavy:1,snd:'hitBig',st,...o})},f0=.12;
  this.act={k:'hvy',t:0,T,hit:Math.max(.03,T*(H.hit-f0)),H,c,done:0,mv:H.mv||.12};this.A.shot(H.a,{speed:this.A.dur(H.a)/T,from:f0,fade:.04,out:.16});hook('attack',this);if(H.start)H.start(this,c);if(pf){fx.num(this.x,2.7,this.z,'Perfect',{c:0xffe0a0,size:21});sfx('perfect',this,.9);G.slow(.1,.35)}sfx('swingBig',this);emit('charged',pf,k);hook('charged',pf);this.combo=0;this.comboT=0}
 /* a charged strike counts as a finisher: gear and stars that change those change it too */
 chargedHit(a){const c=a.c,w=this.wc,l=w.steps[w.steps.length-1],q={x:this.x,z:this.z,h:{m:1,el:c.el,tags:w.tags,st:{}},st:{big:1,charged:1,m:1.6,r:3.2,arc:3,...(w.ranged?{shot:l.shot}:{})},ang:c.ang,el:c.el};hook('swing',q);const h=q.h,H=c.h;c.el=h.el!==c.el?h.el:q.el;c.h=(m,o={})=>{const r=H(m*h.m,o);r.el=o.el||c.el;r.st={...h.st,...r.st};if(h.more)r.more=h.more;if(h.inc)r.inc+=h.inc;if(h.base)r.base=h.base;return r}}
 strike(a){const st=a.st,w=this.wc,s=this.s;let ang=a.tgt&&a.tgt.alive?angTo(this,a.tgt):a.ang;this.ang=turn(this.ang,ang,1.2);ang=this.ang;let el=this.beast?'fire':this.wel||S.gear.weapon?.el||'phys';const h={m:st.m*(a.hv||1),el,tags:w.tags,kb:st.kb||1,stag:st.stag||1,critC:w.critC||0,basic:1,step:st,snd:st.big?'hitBig':'hit',st:this.beast?{burn:.4}:S.gear.weapon?.st};const q={x:this.x,z:this.z,h,st,ang,el};hook('swing',q);el=q.el;const c=EL[el];
  if(st.shot){const n=(st.n||1)+(s.projN||0)*(st.big||mx('projAll')?1:0),sp=st.spread||.22;for(let i=0;i<n;i++){const A=ang+(n>1?(i/(n-1)-.5)*sp*(n>3?1.4:1):0);shoot({x:this.x+Math.sin(ang)*.7,z:this.z+Math.cos(ang)*.7,ang:A,team:'p',el,tgt:a.tgt,...st.shot,fx:{...st.shot.fx},pierce:(st.shot.pierce||0)+(s.pierce||0),chain:s.chain||0,hit:h})}return}
  const r=(st.r||0)*(1+(s.aoeM-1)*.5),y=1.05;let l;
  if(st.shape==='line'){l=area(this,{...h,shape:'line',x:this.x,z:this.z,ang,len:st.len*s.aoeM,w:st.w});fx.beam({ax:this.x+Math.sin(ang)*.6,az:this.z+Math.cos(ang)*.6,bx:this.x+Math.sin(ang)*st.len*s.aoeM,bz:this.z+Math.cos(ang)*st.len*s.aoeM,ay:y,by:y,c:el==='phys'?0xffd9a0:c[0],w:.34,t:.16})}
  else if(st.slam){const x=this.x+Math.sin(ang)*st.at,z=this.z+Math.cos(ang)*st.at;l=area(this,{...h,x,z,r});fx.boom(x,z,r*(st.big?1:.8),el==='phys'?'ember':el,{sh:st.big?.5:.25,sc:st.big?1:0});fx.burst({x,y:.3,z,n:8,tex:TEX.dirt,c:[0x8a7a70,0x3a3030],s:[.5,.9],life:[.4,.7],spd:[2,5],up:[2,4],grav:10,add:0});sfx('slam',this)}
  else{l=area(this,{...h,x:this.x,z:this.z,r,arc:Math.min(6.4,st.arc*(1+(s.aoeM-1)*.3)),ang});fx.slash({x:this.x,z:this.z,y,ang,r,arc:Math.min(6.1,st.arc),c:el==='phys'?0xffb070:c[0],c2:el==='phys'?0xffffff:c[1],dir:st.dir||1,t:st.big?.3:.22,tilt:st.big?-.1:R(-.22,.05)});if(this.beast||st.big)fx.slash({x:this.x,z:this.z,y:y+.25,ang,r:r*1.12,arc:Math.min(6.1,st.arc*.9),c:c[0],c2:c[1],dir:st.dir||1,t:.34})}
  if(l.length){if(st.big)fx.shake(.22);hook('strike',q,l)}else if(st.big)fx.shake(.08)}
 gain(v){this.mp=Math.min(this.s.maxMp,this.mp+v)}
 cost(sk){return Math.min(Math.floor(this.s.maxMp*.9),Math.round((sk.mp||0)*mpScale(S.lv)*Math.max(0,1+(this.s.mpCost||0)/100)*(this.page>0?0:1)*(1+.04*((S.skills[sk.id]?.lv||1)-1))))}
 canCast(id){const sk=SK[id];return !!sk&&(sk.src!=='form'||this.beast)&&!(this.cds[id]>0)&&this.mp>=this.cost(sk)}
 cast(id){const sk=SK[id];if(!sk)return false;if(this.cds[id]>0){return false}const c=this.cost(sk);if(this.mp<c){if(!this.noMp||G.time-this.noMp>1){this.noMp=G.time;fx.num(this.x,2.6,this.z,'No mana',{c:0x7fb0ff,size:15});sfx('deny')}return false}
  this.mp-=c;if(sk.burn)this.form=Math.max(.02,this.form-sk.burn/100*this.full);this.cds[id]=(sk.cd||.4)*this.s.cd;this.cdm=this.cdm||{};this.cdm[id]=this.cds[id];const x=castCtx(this,sk);if(this.page>0){this.page--;x.pow=1.6;if(this.buffs.w_book)this.buffs.w_book.n=this.page;fx.ring({x:this.x,z:this.z,r:2,c:0x8fb4ff,t:.35})}if(sk.evoCd)this.cds[id]*=sk.evoCd(x);this.tgt=x.tgt||this.tgt;if(!sk.noFace)this.ang=turn(this.ang,x.ang,sk.move?6:4);
  const T=(sk.castT??.42)/this.s.cspd,h=T*(sk.hitF??.5);const a=sk.anim||'Magic_Shoot';const mv=sk.move&&(input.mx||input.mz);if(sk.castT!==0)this.A.shot(mv?a+'@up':a,{speed:this.A.dur(a)*.95/T,fade:.05,out:.16});
  if(sk.start)sk.start(x);if(sk.castT===0){sk.cast(x);hook('cast',sk,x)}else this.act={k:'cast',t:0,T,hit:h,sk,x,mv:sk.move??.15,done:0};if(!sk.quietCast)sfx(sk.snd||'cast_'+(sk.el||'phys'),this);emit('cast',id);this.combo=0;return true}
 dodge(){if(this.dodges<=0||this.stun>0)return;this.dodges--;this.rush=null;this.fly=0;const a=input.mx||input.mz?Math.atan2(input.mx,input.mz):this.ang;this.ang=a;this.A.stopShot(.05);this.A.shot('Dodge_Forward',{dur:.42,fade:.04,out:.1});this.act={k:'dodge',t:0,T:.4,ang:a,done:1};this.iframe=Math.max(this.iframe,.36);S.st.dodge++;fx.burst({x:this.x,y:.2,z:this.z,n:7,tex:TEX.smoke,c:[0x9a8a88,0x302830],s:[.4,1],life:[.3,.55],spd:[.5,2],up:[.2,.8],add:0,a:.45});if(this.trailRb)this.trailRb.end();this.trailRb=fx.ribbon({c:0xff7a2a,w:.2,n:12,k:.8});sfx('dodge',this);hook('dodge',this)}
 devour(f){f.held=true;f.stun=9;this.act={k:'dev',t:0,T:.62,f,sx:this.x,sz:this.z,done:0};this.iframe=.9;this.A.stopShot(.05);this.A.shot('1H_Stab',{dur:.6,fade:.05});sfx('devour0',this);G.slow(.35,.35)}
 devourHit(f){f.held=false;const x=f.x,z=f.z,hp=f.elite?.3:.14;S.st.devour++;fx.boom(x,z,2.6,'ember',{sh:.4});fx.burst({x,y:1.2,z,n:26,tex:[TEX.glow,TEX.flame],c:[0xffd27a,0xff4a10],s:[.5,.05],life:[.4,.8],spd:[1,5],up:[1,5],k:1.8});G.souls(f,f.elite?9:5);this.heal(this.maxHp*hp*(1+(this.s.devHeal||0)/100));this.gain(this.s.maxMp*(f.elite?.35:.2));this.feed(f.elite?34:13);this.buff('feast',10,{dmg:6},{max:10,n0:1,icon:'burning-embers',name:'Feast'});hook('devour',f);emit('devour',f);f.die({src:this,devour:1,dealt:f.maxHp,el:'fire'});fx.num(x,3,z,'Devoured',{c:0xffa040,size:21,t:1.1});buzz(40);sfx('devour',this)}
 /* the class power. An Emberborn who taps again turns back and keeps the Hunger that is left */
 get ready(){const p=powerOf();return !(this.form>0)&&!(this.formCd>0)&&this.hunger>=p.min}
 ascend(force){const p=powerOf(),ember=S.origin==='ember';if(this.beast&&!force){this.hunger=clamp(this.form/this.full,0,1)*100;return this.endForm()}if(this.form>0||!force&&!this.ready){if(!force)sfx('deny',this,.5);return}
  this.full=p.t*Math.max(.2,1+(this.s.formT||0)/100);this.form=this.full*(ember&&!force?Math.max(.1,this.hunger/100):1);this.formT=Math.max(this.form,ember?this.full:0);this.ext=0;this.hunger=0;buzz(70);
  if(!ember){this.act={k:'form',t:0,T:.34,done:0};this.iframe=Math.max(this.iframe,.4);this.A.shot(S.origin==='soldier'?'Cheering':'Magic_Raise',{dur:.6,fade:.05});G.slow(.12,.6);sfx('formReady');emit('form',1);hook('form',1);return this.recalc()}
  this.iframe=.8;this.act={k:'form',t:0,T:.6,done:0};this.A.shot('Magic_Summon',{dur:.65});G.slow(.25,.5);stage.c.zt=.82;sfx('form');fx.shake(.8);emit('form',1);G.later(.16,()=>{this.dress();this.A.loop(this.idleN);area(this,{x:this.x,z:this.z,r:4.4,m:1.2,el:'fire',tags:['attack','area'],st:{burn:.6},kb:5,stag:6});fx.boom(this.x,this.z,4.4,'fire',{sh:.8});this.recalc();hook('form',1)})}
 /* more fire: kills can stretch a power by half its length in all (stars, souls and items use this); fuel() is what a Bite gives back, in Hunger */
 lengthen(v){if(!(this.form>0))return 0;v=Math.min(v,this.full*.5-(this.ext||0));if(v<=.01)return 0;this.ext+=v;this.form+=v;this.formT=Math.max(this.formT,this.form);return v}
 fuel(n){if(this.form>0)this.form=Math.min(Math.max(this.full,this.form),this.form+n/100*this.full)}
 endForm(){const b=S.origin==='ember';this.form=0;this.formCd=b?6:0;if(!b){emit('form',0);hook('form',0);this.recalc();fx.ring({x:this.x,z:this.z,r:2.2,c:0xc8b8a0,t:.35});return}stage.c.zt=1;this.dress();this.recalc();fx.burst({x:this.x,y:1.2,z:this.z,n:22,tex:TEX.smoke,c:[0xff8a3a,0x201010],s:[.7,1.7],life:[.5,1],spd:[1,3],up:[.5,2],add:0,a:.5});sfx('formEnd');emit('form',0);hook('form',0)}
 potion(){if(S.pots<=0||this.hp>=this.maxHp){sfx('deny');return}if(this.potCd>0)return;S.pots--;this.potCd=POTCD;const v=this.maxHp*.42*(1+(this.s.potP||0)/100);this.heal(v);this.gain(this.s.maxMp*.25);clearStatus(this,'poison');clearStatus(this,'bleed');clearStatus(this,'burn');fx.burst({x:this.x,y:.6,z:this.z,n:18,tex:[TEX.star,TEX.glow],c:[0xb0ffb0,0x30c060],s:[.4,.05],life:[.5,.9],spd:[.4,1.6],up:[1.5,3.4],rad:.6,k:1.4});sfx('potion');hook('potion',this);emit('hud')}
 /* ---- per frame ---- */
 update(dt){if(G.scripted){this.loco(Math.hypot(this.vx,this.vz));this.anim(dt);this.place();return}
  const s=this.s;for(const id in this.cds)if(this.cds[id]>0)this.cds[id]-=dt;this.iframe=Math.max(0,this.iframe-dt);this.comboT-=dt;this.potCd=Math.max(0,(this.potCd||0)-dt);
  if(!this.alive){this.anim(dt);return}
  for(const id in this.buffs){const b=this.buffs[id];if(b.t!==Infinity){b.t-=dt;if(b.t<=0){delete this.buffs[id];this.dirty=1;if(b.end)b.end()}}}
  this.tickT+=dt;if(this.tickT>.25){this.tickT-=.25;hook('tick',.25)}if(this.dirty){this.dirty=0;this.recalc()}
  tickStatus(this,dt);if(!this.alive)return;
  this.hp=Math.min(this.maxHp,this.hp+s.regen*dt);this.mp=Math.min(s.maxMp,this.mp+s.mreg*dt);if(this.leechB>0){const v=Math.min(this.leechB,this.maxHp*.09*dt);this.leechB-=v;this.hp=Math.min(this.maxHp,this.hp+v)}
  if(this.ammo<this.ammoMax)this.ammo=Math.min(this.ammoMax,this.ammo+dt*s.aspd/this.wc.ammo[1]);
  if(this.shield>0){this.shieldT-=dt;if(this.shieldT<=0)this.shield=Math.max(0,this.shield-this.maxHp*.2*dt)}
  if(this.dodges<this.dodgeMax){this.dodgeT+=dt*(1+(s.cdr||0)/150);if(this.dodgeT>=1.7){this.dodgeT=0;this.dodges++}}else this.dodgeT=0;
  if(this.formCd>0)this.formCd-=dt;if(this.form>0&&!this.beast){this.form-=dt;if(this.form<=0)this.endForm()}else if(this.form>0){this.form-=dt*(G.time-this.bigT<1.5?.6:1);if(this.wings)this.wings.tick(dt);stage.form=Math.min(1,stage.form+dt*4);if(Math.random()<dt*38)fx.burst({x:this.x,y:1.1,z:this.z,n:1,tex:TEX.flame,c:[0xffb040,0xff2a00],s:[.8,.1],life:[.35,.7],spd:[.2,.8],up:[1.5,3],rad:.5,dy:.7,drag:1,k:1.3});if(this.form<=0)this.endForm()}else{const g=G.blaze.tier>2?G.blaze.glow*.42:0;stage.form=stage.form>g?Math.max(g,stage.form-dt*3):Math.min(g,stage.form+dt)}
  if(this.stun>0){this.stun-=dt;input.tap-=dt;this.act=null;this.rush=null;this.fly=0;this.step(dt,0,0);this.loco(0);this.anim(dt);return}
  keys();const mm=Math.min(1,Math.hypot(input.mx,input.mz)),ma=mm>.08?Math.atan2(input.mx,input.mz):null;this.holdT=input.atk?(this.holdT||0)+dt:0;
  /* nothing near and still running: the stride opens up */
  const quiet=!G.foes.some(f=>f.alive&&f.awake&&!f.hidden&&dist(f,this)<17);this.quietT=quiet&&!this.act&&mm>.8?(this.quietT||0)+dt:Math.max(0,quiet?(this.quietT||0)-dt*2:0);const sprint=this.sprint=clamp((Math.min(2.2,this.quietT)-(G.blaze.n?.25:1))/.8,0,1);
  let sp=5.8*s.mspd*(this.slowK||1)*(this.beast?1.12:1)*(1+sprint*.24),vx=0,vz=0,a=this.act;
  // cancels
  if(take('dodge')&&(!a||a.k!=='dev'&&a.k!=='form'))this.dodge(),a=this.act;if(take('potion'))this.potion();if(take('form')&&!(a&&a.k==='dev'))this.ascend(),a=this.act;
  const free=!a||a.k==='chg'||(a.k!=='dodge'&&a.k!=='dev'&&a.k!=='form'&&a.done&&a.t>a.T*.72)||(a.k==='dodge'&&a.t>a.T*.8);
  if(free||(a&&a.k==='atk'&&a.t<a.hit*.6)){for(let i=0;i<4;i++)if(take('s'+i)&&this.slot(i)&&this.cast(this.slot(i))){a=this.act;break}}else if(a&&a.t>.12&&input.q.length>1)input.q.length=1;
  const rapid=mx('k_flurry');if(rapid&&free&&a===this.act)for(let i=0;i<4;i++)if(input.held['s'+i]&&this.slot(i)&&this.slot(i)!=='c_sun'&&this.canCast(this.slot(i))&&this.cast(this.slot(i))){a=this.act;break}
  if(a&&(a.k==='dev'||a.k==='form'))input.tap-=dt;
  if(free&&a===this.act){const dv=this.devTgt();const go=input.tap>0||rapid&&input.atk;if(dv&&(go||take('devour'))){input.tap=0;this.devour(dv);a=this.act}else if(go||S.opt.auto&&ma===null&&this.target(this.wc.rng+.4)){input.tap=0;this.attack();a=this.act}else if(a&&a.t>a.T*.72&&ma!==null&&a.k!=='dodge'){this.act=a=null;this.A.stopShot(.16)}}
  if(!rapid&&a&&a===this.act&&a.k==='atk'&&a.done&&a.t>a.T*.72&&input.atk&&this.holdT>.24&&!(input.tap>0)&&this.charge())a=this.act;
  if(a){a.t+=dt;if(a.k==='chg'){if(!input.atk){this.release(a);a=this.act}else{chargeTick(this,a,dt);const t=this.target(this.wc.ranged?this.wc.rng+2:8),g=ma!==null?ma:t?angTo(this,t):this.ang;this.face(g,dt,10);if(ma!==null){vx=input.mx*sp*.5;vz=input.mz*sp*.5}}}
   else if(a.k==='hvy'){if(!a.done&&a.t>=a.hit){a.done=1;if(a.H.start){this.rush=null;this.fly=0}this.chargedHit(a);a.H.go(this,a.c)}if(ma!==null){vx=input.mx*sp*a.mv;vz=input.mz*sp*a.mv}}
   else if(a.k==='atk'){if(a.t<a.hit){if(a.tgt&&a.tgt.alive)this.face(angTo(this,a.tgt),dt,16);const d=a.tgt&&a.tgt.alive?angTo(this,a.tgt):a.ang;const stop=a.tgt&&a.tgt.alive&&dist(this,a.tgt)<a.tgt.r+this.r+.65;if(!stop){vx=Math.sin(d)*a.lu;vz=Math.cos(d)*a.lu}}if(!a.done&&a.t>=a.hit){a.done=1;this.strike(a)}if(ma!==null){vx+=input.mx*sp*a.mv;vz+=input.mz*sp*a.mv}}
   else if(a.k==='cast'){if(!a.done&&a.t>=a.hit){a.done=1;a.x.refresh();a.sk.cast(a.x);hook('cast',a.sk,a.x)}if(ma!==null){vx+=input.mx*sp*a.mv;vz+=input.mz*sp*a.mv}}
   else if(a.k==='dodge'){const k=1-a.t/a.T,v=(5.4/a.T)*(.5+k*.95)*Math.min(1.25,s.mspd);vx=Math.sin(a.ang)*v;vz=Math.cos(a.ang)*v;if(this.trailRb)this.trailRb.push(this.x,this.y+.9,this.z)}
   else if(a.k==='dev'){const f=a.f,k=Math.min(1,a.t/.2);if(a.t<.2){const g=angTo({x:a.sx,z:a.sz},f);this.ang=g;const tx=f.x-Math.sin(g)*(f.r+.75),tz=f.z-Math.cos(g)*(f.r+.75);this.x=a.sx+(tx-a.sx)*k;this.z=a.sz+(tz-a.sz)*k}if(!a.done&&a.t>=.34){a.done=1;this.devourHit(f)}}
   if(a&&a.t>=a.T){if(a.k==='dodge'){this.dodgeE=G.time;if(this.trailRb){this.trailRb.end();this.trailRb=null}}if(this.act===a)this.act=null}}
  else if(ma!==null){vx=input.mx*sp;vz=input.mz*sp;this.face(ma,dt,15)}
  const rq=tickRush(this,dt);if(rq){const n=Math.max(1,Math.ceil(rq.v*dt/.35));for(let i=0;i<n;i++)this.step(dt/n,Math.sin(rq.ang)*rq.v,Math.cos(rq.ang)*rq.v);vx=vz=0}else this.step(dt,vx,vz);const v=Math.hypot(vx,vz);this.stillT=v<.7?(this.stillT||0)+dt:0;this.loco(a&&(a.k==='atk'&&!this.wc.ranged||a.k==='hvy'&&!(a.mv>.5))?0:v);this.runSpd=6.1;
  if(v>2&&(!a||a.k!=='dodge')){this.footT=(this.footT||0)+dt*v;if(this.footT>2.1){this.footT=0;sfx('step_'+(G.level.biome?.step||'dirt'),this,.5);if(stage.q)fx.burst({x:this.x,y:.1,z:this.z,n:1,tex:TEX.smoke,c:[0x8a7e80,0x302a30],s:[.25,.6],life:[.3,.5],spd:[.1,.5],up:[.2,.5],add:0,a:.28})}}
  this.anim(dt)}
 devTgt(){let b=null,bd=5.2;for(const f of G.foes)if(f.alive&&f.faltering&&!f.held){const d=dist(this,f)-f.r;if(d<bd){bd=d;b=f}}return b}
}
/* ---- experience ---- */
export function gainXp(v){const P=G.P;v=Math.round(v*(1+(P.s.xpPct||0)/100));S.xp+=v;let up=0;while(S.xp>=xpNeed(S.lv)&&S.lv<100){S.xp-=xpNeed(S.lv);S.lv++;S.pts+=2;S.spts++;up++}if(up){P.recalc();P.hp=P.maxHp;P.mp=P.s.maxMp;P.levelFx();emit('levelup',S.lv);save()}emit('xp',v)}
Player.prototype.levelFx=function(){sfx('levelup');fx.ring({x:this.x,z:this.z,r:6,c:0xffd27a,t:.8});fx.ring({x:this.x,z:this.z,r:3.5,c:0xffffff,t:.5});fx.flash(this.x,this.z,0xffc060,22,14,.7);for(let i=0;i<3;i++)G.later(i*.12,()=>fx.burst({x:this.x,y:.2,z:this.z,n:14,tex:[TEX.star,TEX.glow],c:[0xffffff,0xffa030],s:[.6,.05],life:[.7,1.2],spd:[.5,1.4],up:[3,7],rad:1,k:1.8}));fx.beam({ax:this.x,az:this.z,ay:0,bx:this.x,bz:this.z,by:14,c:0xffc060,w:1.1,t:.8});G.later(.05,()=>area(this,{x:this.x,z:this.z,r:5,m:1.5,el:'fire',tags:['spell','area'],kb:4,proc:1}))};
