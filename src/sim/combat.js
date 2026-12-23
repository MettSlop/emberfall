// Damage, statuses, hit shapes, projectiles and ground zones.
import {G} from './game.js';
import {S} from '../core/state.js';
import {MECH,hook,mx} from './mech.js';
import {incOf,POW} from './stats.js';
import * as fx from '../gfx/fx.js';
import {TEX,EL} from '../gfx/fx.js';
import {geo} from '../gfx/assets.js';
import {propMat,T} from '../gfx/mat.js';
import {stage,addLight,dropLight} from '../gfx/stage.js';
import {emit,R,chance,clamp,dist,angTo,angDiff,TAU,fmt,pick} from '../core/util.js';
import {sfx} from '../core/audio.js';
import {counter,isHeavy} from './moves.js';
/* ===================== statuses =====================
 burn/bleed/poison: damage over time (pow = damage per second). chill: slow, builds to freeze. shock: takes more damage. doom: stores damage and bursts.
 weak: deals 25% less. vuln: takes 20% more. slow: pow% slower. fear: runs away. */
export const STATUS={burn:{n:'Burning',icon:'flame',c:0xff7a2a,el:'fire',max:1,dot:1},bleed:{n:'Bleeding',icon:'bleeding-wound',c:0xd02030,el:'phys',max:6,dot:1},poison:{n:'Poisoned',icon:'poison-bottle',c:0x7be04a,el:'poison',max:12,dot:1},chill:{n:'Chilled',icon:'snowflake-2',c:0x7fd4ff},freeze:{n:'Frozen',icon:'frozen-body',c:0xaee8ff},shock:{n:'Shocked',icon:'lightning-arc',c:0xffe04a},doom:{n:'Doomed',icon:'death-skull',c:0xa060ff},weak:{n:'Weakened',icon:'broken-bone',c:0xa08898},vuln:{n:'Exposed',icon:'cracked-shield',c:0xffb060},slow:{n:'Slowed',icon:'snail',c:0x9a9ab0},fear:{n:'Terrified',icon:'terror',c:0xb080ff}};
export const has=(a,id)=>a.st[id]&&a.st[id].t>0;
export function addStatus(tgt,id,t,pow=0,src=null,n=1){if(!tgt.alive)return;const D=STATUS[id];if(src===G.P){const o={tgt,id,t,pow,n};hook('status',o);({t,pow,n}=o);if(o.no)return}
 if(tgt.boss&&(id==='fear'||id==='freeze'))return id==='freeze'?addStatus(tgt,'vuln',2.5,0,null):undefined;if(tgt.immune&&tgt.immune.includes(id))return;
 let s=tgt.st[id];if(!s||s.t<=0)s=tgt.st[id]={t:0,n:0,pow:0,acc:0,k:0};const mxn=D.max>1?D.max+(src===G.P?mx('stack_'+id):0):1;
 if(D.dot&&D.max>1){s.n=Math.min(mxn,s.n+n);s.pow=Math.max(s.pow*.9,pow)}else{s.n=1;s.pow=Math.max(s.t>0?s.pow:0,pow)}s.t=Math.max(s.t,t);s.src=src;
 if(id==='freeze'){tgt.stun=Math.max(tgt.stun,t);tgt.A&&tgt.A.mat.u.uTint.value.set(.62,.86,1,.75);fx.burst({x:tgt.x,y:1,z:tgt.z,n:8,tex:TEX.shard,c:[0xffffff,0x58c4ff],s:[.35,.1],life:[.3,.6],spd:[1,3],up:[1,3],grav:9});sfx('freeze',tgt)}
 if(id==='fear')tgt.fearA=Math.random()*TAU;return s}
export function clearStatus(tgt,id){const s=tgt.st[id];if(!s)return;s.t=0;if(id==='freeze')untint(tgt)}
const untint=a=>{if(a.A){const t=a.baseTint;t?a.A.mat.u.uTint.value.set(...t):a.A.mat.u.uTint.value.set(1,1,1,0)}};
export function tickStatus(a,dt){a.slowK=1;for(const id in a.st){const s=a.st[id];if(s.t<=0)continue;const D=STATUS[id];s.t-=dt;
  if(D.dot){s.acc+=dt;if(s.acc>=.5){s.acc-=.5;let d=s.pow*.5*(D.max>1?s.n:1);if(id==='bleed'&&Math.hypot(a.vx,a.vz)>1)d*=1.6;dot(a,d,D.el,s.src,id);if(!a.alive)return}
   if(Math.random()<dt*7)id==='burn'?fx.burst({x:a.x,y:a.height*.5,z:a.z,n:1,tex:TEX.flame,c:[0xffc24a,0xff3a0a],s:[.55,.1],life:[.3,.55],spd:[.2,.7],up:[1.4,2.6],rad:.35,dy:.4,drag:1}):fx.burst({x:a.x,y:a.height*.55,z:a.z,n:1,tex:TEX.glow,c:[D.c,D.c],s:[.2,.03],life:[.4,.7],spd:[.1,.4],up:id==='bleed'?[-.6,0]:[.5,1.2],rad:.4,dy:.4,grav:id==='bleed'?8:0,add:id==='poison'?1:0,k:1.2})}
  if(id==='chill')a.slowK*=.72;if(id==='slow')a.slowK*=1-clamp(s.pow,0,80)/100;if(id==='freeze'){if(s.t<=0)untint(a)}
  if(id==='doom'&&s.t<=0&&s.k>0){const d=s.k*(.55+(s.pow||0));fx.boom(a.x,a.z,1.8,'shadow',{sh:.2});area(a.team==='f'?G.P:null,{x:a.x,z:a.z,r:2.4,m:0,flat:d,el:'shadow',tags:['area'],proc:1})}}
 if(a.chillB)a.chillB=Math.max(0,a.chillB-dt*9)}
function dot(a,d,el,src,id){if(a===G.P){G.P.takeDmg(d,{el,dot:1});return}d*=(1-(a.res?.[el]||0));if(has(a,'vuln'))d*=1.2;if(a.boss)d=soften(a,d);a.hp-=d;a.lastDot=(a.lastDot||0)+d;if(!a.dotT||G.time-a.dotT>.6){a.dotT=G.time;if(S.opt.num&&a.lastDot>=1)fx.num(a.x,a.height,a.z,fmt(a.lastDot),{c:STATUS[id].c,size:14,t:.6});a.lastDot=0}if(a.hp<=0)a.die({src,el,dot:1,dealt:d})}
/* ===================== player and ally hits =====================
 hit(tgt,{m,el,tags,st:{burn:1},kb,stag,flat,base,crit,proc,ang,src,ally}) -> damage dealt
 light 1: a blow from something built (sim/rigs.js): stops no time, never counts as heavy.
 m multiplies weapon damage (tags has 'attack') or spell power (tags has 'spell'); flat adds raw damage. st values multiply the default strength. */
/* bosses shrug off part of a burst: up to 12% of their Life lands in full and 5% a second flows off again; what goes beyond counts for a fifth. Keeps a boss a fight for heroes who are far too strong */
const soften=(b,d)=>{const M=b.maxHp;b.bst=Math.max(0,(b.bst||0)-(G.time-(b.bstT??G.time))*M*.05);b.bstT=G.time;const room=Math.max(0,M*.12-b.bst);if(d>room)d=room+(d-room)*.2;b.bst+=d;return d};
export function hit(tgt,o){if(!tgt||!tgt.alive||tgt.invul)return 0;const P=G.P,s=P.s,tags=o.tags||['attack','melee'],h={el:'phys',m:1,more:1,inc:0,kb:2,stag:1,...o,tgt,tags,src:o.src||P};
 if(!h.proc)hook('pre',h);const el=h.el;const hv=isHeavy(h),cn=hv&&tgt.cur&&tgt.cur.glint&&!tgt.cur.done;if(cn)h.more*=1.6;let base=h.base??(tags.includes('spell')?s.spellB:s.weapon*1.0);let d=base*h.m*R(.92,1.08)*(1+(incOf(s,el,tags)+h.inc)/100);
 if(h.ally)d=s.spellB*1.15*h.m*(1+((s.minion||0)+(s.dmg||0)*.5+h.inc)/100);d*=s.moreD*h.more*(P.form>0?(P.beast?tgt.boss||tgt.elite?1.6:1.15:1)*(1+(s.formD||0)/100):1);if(h.flat)d=h.m?d+h.flat:h.flat;
 const big=tgt.boss||tgt.elite;if(big)d*=1+(s.boss||0)/100;if(tgt.hp<tgt.maxHp*.5)d*=1+(s.lowdmg||0)/100;if(tgt.hp>tgt.maxHp*.8)d*=1+(s.fulldmg||0)/100;
 let crit=h.crit;if(P.buffs.riposte&&!h.ally&&!h.proc){crit=true;P.unbuff('riposte')}if(crit===undefined)crit=!h.ally&&Math.random()<s.critC+(h.critC||0);if(crit)d*=s.critM+(h.critM||0);
 // reactions
 let word=null,wc=0xffffff;
 if(has(tgt,'freeze')&&!h.dotlike&&(el==='phys'||el==='storm'||crit||h.m>=1.8)&&!h.noShatter){d*=1.8*(1+.25*mx('shatterK'));word='Shatter';wc=0xaee8ff;clearStatus(tgt,'freeze');tgt.stun=0;tgt.chillB=0;fx.burst({x:tgt.x,y:1,z:tgt.z,n:16,tex:TEX.shard,c:[0xffffff,0x58c4ff],s:[.5,.1],life:[.4,.8],spd:[3,8],up:[2,6],grav:14,spin:8});sfx('shatter',tgt);const x=tgt.x,z=tgt.z,dd=d*.35;G.later(.02,()=>area(P,{x,z,r:2.6,m:0,flat:dd,el:'frost',tags:['area'],proc:1,skip:tgt}));emit('react','shatter',tgt)}
 else if(el==='fire'&&has(tgt,'poison')&&tgt.st.poison.n>=3){const q=tgt.st.poison,b=q.pow*q.n*Math.min(q.t,4)*.8;clearStatus(tgt,'poison');word='Combust';wc=0xffa040;const x=tgt.x,z=tgt.z;fx.boom(x,z,2.6,'fire');G.later(.02,()=>area(P,{x,z,r:3,m:0,flat:b,el:'fire',tags:['area'],proc:1}));emit('react','combust',tgt)}
 else if(el==='frost'&&has(tgt,'burn')){const q=tgt.st.burn;d+=q.pow*q.t*1.2;clearStatus(tgt,'burn');word='Melt';wc=0xffd0a0;addStatus(tgt,'vuln',3,0,P);fx.burst({x:tgt.x,y:1,z:tgt.z,n:10,tex:TEX.smoke,c:[0xffffff,0x8899aa],s:[.6,1.6],life:[.4,.9],spd:[.5,2],up:[1,3],add:0,a:.4});emit('react','melt',tgt)}
 else if(crit&&has(tgt,'bleed')&&tgt.st.bleed.n>=3){const q=tgt.st.bleed;d+=q.pow*q.n*Math.min(q.t,4);clearStatus(tgt,'bleed');word='Rupture';wc=0xff4050;fx.burst({x:tgt.x,y:1,z:tgt.z,n:18,tex:TEX.glow,c:[0xff2030,0x600008],s:[.3,.06],life:[.4,.8],spd:[2,7],up:[1,5],grav:14,add:0});emit('react','rupture',tgt)}
 if(has(tgt,'shock')){d*=1+(.15+(tgt.st.shock.pow||0));if(el==='storm'&&!h.proc){const near=G.near(tgt.x,tgt.z,6,tgt).slice(0,2+mx('arcN'));for(const n of near){fx.beam({ax:tgt.x,az:tgt.z,bx:n.x,bz:n.z,c:0xffe04a,jag:.7,t:.2,w:.1});hit(n,{m:h.m*.4,el:'storm',tags,proc:1,kb:0})}if(near.length)sfx('zap',tgt)}}
 if(has(tgt,'vuln'))d*=1.2;if(tgt.broken>0)d*=1.5;if(has(tgt,'doom'))tgt.st.doom.k+=d;if(tgt.guardA!==undefined&&Math.abs(angDiff(tgt.ang,angTo(tgt,h.src)))<tgt.guardA&&!tgt.stun&&!tgt.broken&&!h.dotlike&&!h.heavy){d*=.25;h.stag*=1.6;fx.burst({x:tgt.x+Math.sin(tgt.ang)*.7,y:1.2,z:tgt.z+Math.cos(tgt.ang)*.7,n:6,tex:TEX.spark2,c:[0xffffff,0xffc070],s:[.4,.1],life:[.1,.25],spd:[2,5],up:[1,3]});sfx('clang',tgt);if(S.opt.num&&!(G.time-tgt.gT<.6)){tgt.gT=G.time;fx.num(tgt.x,2.4,tgt.z,'Guard',{c:0xb0c0d0,size:15})}}
 d*=1-(tgt.res?.[el]||0)*(1-Math.min(.9,(s.pen||0)/100));d*=1-(tgt.dr||0);if(tgt.boss)d=soften(tgt,d);d=Math.max(1,d);h.dealt=d;h.crit=crit;
 // land it
 const ang=h.ang??angTo(h.src,tgt);tgt.hp-=d;tgt.hitBy=h;if(P.beast&&(tgt.boss||tgt.elite)&&!h.proc&&!h.ally)P.bigT=G.time;if(h.basic&&!h.proc&&!h.ally&&!P.beast&&!P.wc.ranged&&!(G.time<P.mpHT)){P.mpHT=G.time+.12;P.mp=Math.min(s.maxMp,P.mp+s.maxMp*.02*h.m)}const kb=h.kb*(tgt.boss?0:tgt.elite?.35:1);if(kb)tgt.push(ang,kb*3.2);if(hv&&!tgt.boss){tgt.hvT=G.time;tgt.slam=0}tgt.flash(crit?0xfff0c0:null);
 if(S.opt.num){const c=crit?0xffd24a:el==='phys'?0xf4ece0:EL[el][0];fx.num(tgt.x,tgt.height+.1,tgt.z,fmt(d),{c,crit,size:h.proc||h.ally||h.light?14:18});if(word)fx.num(tgt.x,tgt.height+.9,tgt.z,word,{c:wc,size:20,t:1})}
 if(!h.quiet)fx.impact(tgt.x-Math.sin(ang)*tgt.r*.6,tgt.height*.5,tgt.z-Math.cos(ang)*tgt.r*.6,el,crit?1.35:.9,ang);
 if(!h.ally&&!h.proc){h.light||G.hitstop(crit?.055:.028);if(crit){stage.c.shake<.25&&fx.shake(.16);S.st.crit++}sfx(h.snd||(tags.includes('melee')?'hit':'hit_'+h.el),tgt,crit?1.1:1)}
 // stagger
 if(tgt.stagMax&&!tgt.broken){tgt.stag=(tgt.stag||0)+h.stag*(1+(s.stagger||0)/100)*(crit?1.5:1)*(h.proc?.3:1);if(tgt.stag>=tgt.stagMax)tgt.breakGuard()}
 // statuses
 const spow=d*(1+(s.dot||0)/100*.6);const app=(id,k=1)=>{if(id==='burn')addStatus(tgt,'burn',4,spow*.16*k*(1+(s.burnP||0)/100),P);else if(id==='poison')addStatus(tgt,'poison',5,spow*.055*k*(1+(s.poisonP||0)/100),P,Math.max(1,Math.round(k)));else if(id==='bleed')addStatus(tgt,'bleed',5,spow*.075*k*(1+(s.bleedP||0)/100),P);else if(id==='chill'){addStatus(tgt,'chill',3,0,P);tgt.chillB=(tgt.chillB||0)+34*k*(1+(s.freezeP||0)/100)*(tgt.elite?.45:1);if(tgt.chillB>=100&&!has(tgt,'freeze')){tgt.chillB=0;addStatus(tgt,'freeze',tgt.elite?1.1:2.1,0,P)}}else if(id==='shock')addStatus(tgt,'shock',4,.05*k+(s.shockP||0)/200,P);else if(id==='doom')addStatus(tgt,'doom',3,.05*k,P);else if(id==='stun'){if(!tgt.boss)tgt.stun=Math.max(tgt.stun,k*(tgt.elite?.4:1))}else addStatus(tgt,id,3*k,k*25,P)};
 if(h.st)for(const k in h.st){const v=h.st[k];if(Array.isArray(v)){if(chance(v[0]))app(k,v[1]??1)}else app(k,v)}
 if(!h.proc){if(s.leech&&!h.ally)P.heal(Math.min(d,tgt.maxHp)*s.leech/100,1);hook('hit',h);if(crit)hook('crit',h)}
 if(cn&&tgt.alive)counter(tgt,h);if(tgt.onHit)tgt.onHit(h);if(tgt.hp<=0&&tgt.alive)tgt.die(h);else if(tgt.alive&&!h.dotlike)tgt.react(h);
 return d}
/* who can be hit */
export const inShape=(o,a)=>{const dx=a.x-o.x,dz=a.z-o.z,d=Math.hypot(dx,dz);if(o.shape==='line'){const c=Math.cos(o.ang),s=Math.sin(o.ang),f=dx*s+dz*c,l=Math.abs(dx*c-dz*s);return f>-a.r&&f<o.len+a.r&&l<o.w/2+a.r}if(o.shape==='ring')return d<o.r+a.r&&d>o.r0-a.r;if(d>o.r+a.r)return false;if(o.arc&&d>a.r+.2)return Math.abs(angDiff(o.ang,Math.atan2(dx,dz)))<o.arc/2+Math.asin(Math.min(1,a.r/d))*.8;return true};
/* area(P,{x,z,r,[arc,ang]|shape:'line',len,w, m,el,tags,st,...}) damages every foe inside; returns the list */
export function area(src,o){const l=[];for(const f of [...G.foes])if(f.alive&&f!==o.skip&&inShape(o,f)){hit(f,{...o,src:src||G.P,ang:o.shape==='line'||o.out===0?o.ang:Math.atan2(f.x-o.x,f.z-o.z)});l.push(f)}G.smash(o);return l}
/* ===================== foe hits on the player side ===================== */
export function foeHit(src,o,targets){let n=0;G.struck?.(src,o);for(const p of targets||[G.P,...G.allies]){if(!p.alive||p.invul)continue;if(o.shape!=='direct'&&!inShape(o,p))continue;n++;const was=p.hp+(p.shield||0);if(p===G.P)p.hurt(o.dmg*(src?.weakK?.()??1),{src,el:o.el||'phys',st:o.st,kb:o.kb,cap:o.cap,ang:o.shape==='line'||o.x===undefined?o.ang??p.ang:Math.atan2(p.x-o.x,p.z-o.z)});else p.hurt&&p.hurt(o.dmg,{src,el:o.el});if(src&&src.onDeal&&p.hp+(p.shield||0)<was)src.onDeal(p,o)}return n}   // src.onDeal(victim,o): the hit really cost life
/* ===================== projectiles =====================
 shoot({x,z,y,ang,spd,r,life,team:'p'|'f', el, pierce,chain,homing,grav?, fx:{tex,s,c,ribbon,mesh,spin,light,trail}, hit:{...hit opts}, dmg (foe), onHit(f,p), onEnd(p), split }) */
/* what a flying spell of each element looks like; fx:{v3:0} keeps the plain glow */
const V3={fire:{v3:'fx_comet',mt:'fire'},ember:{v3:'fx_comet',mt:'fire'},frost:{v3:'ic_lance',mt:'ice',vk:.62,roll:7},shadow:{v3:'fx_comet',mt:'dark'},poison:{v3:'fx_comet',mt:'poison'},storm:{v3:'fx_comet',mt:'storm',vk:.4},holy:{v3:'fx_comet',mt:'storm'},blood:{v3:'fx_comet',mt:'blood'}};
const pm={m:null};const mpool={};
export function shoot(o){const q={y:1.15,spd:16,r:.35,life:1.6,team:'p',el:'phys',pierce:0,chain:0,t:0,seen:new Set(),...o};q.vx=Math.sin(q.ang);q.vz=Math.cos(q.ang);const f=q.fx||(q.fx={});const c=EL[q.el]||EL.phys;f.c=f.c||c[0];f.c2=f.c2||c[1];q.sd=Math.random();if(f.v3===undefined&&!f.mesh&&f.tex!==null&&!q.arc&&V3[q.el])Object.assign(f,V3[q.el]);if(f.ribbon!==0)q.rb=fx.ribbon({c:f.c,w:f.w||.2,n:12,k:1.5});
 if(f.mesh){const k=f.mesh;const l=mpool[k]||(mpool[k]=[]);q.m=l.pop()||new T.Mesh(geo(k),pm.m||(pm.m=propMat({fade:0})));q.m.scale.setScalar(f.ms||1);stage.scene.add(q.m);q.mk=k}
 if(f.light!==0)q.l=addLight({x:q.x,z:q.z,y:1.4,c:f.c,i:f.light||9,r:5,flick:0,pri:1});G.shots.push(q);return q}
export function tickShots(dt){for(let i=G.shots.length-1;i>=0;i--){const q=G.shots[i];q.t+=dt;let dead=q.t>q.life;
 if(q.homing&&q.t>(q.homeAt||.08)){const tg=q.team==='p'?(q.tgt&&q.tgt.alive?q.tgt:q.tgt=G.nearest(q.x,q.z,11,q.seen)):G.P;if(tg&&tg.alive){const a=Math.atan2(q.vx,q.vz),b=angTo(q,tg),n=a+clamp(angDiff(a,b),-q.homing*dt,q.homing*dt);q.vx=Math.sin(n);q.vz=Math.cos(n);q.ang=n}}
 const v=q.acc?q.spd*Math.min(1,.3+q.t*q.acc):q.spd;if(q.move)q.move(q,dt);else{q.x+=q.vx*v*dt;q.z+=q.vz*v*dt}if(q.arc){const k=q.t/q.life;q.y=q.y0??1.2;q.yy=q.arc*4*k*(1-k)+q.y*(1-k)}
 const gy=G.level.height(q.x,q.z),y=gy+(q.arc?q.yy:q.y);if(!q.arc&&!q.ghost&&G.level.D(q.x,q.z)<-.1){dead=true;q.wall=1}
 const f=q.fx;if(q.rb)q.rb.push(q.x,y,q.z);if(q.l){q.l.x=q.x;q.l.z=q.z}if(q.m){q.m.position.set(q.x,y,q.z);q.m.rotation.set(f.rx||0,q.ang+(f.ry||0),0,'YXZ');if(f.spin)q.m.rotateX(q.t*f.spin)}
 if(f.v3){const s=(f.s||.8)*(f.vk||.46)*Math.min(1,.35+q.t*9);fx.put(f.v3,f.mt,q.x,y,q.z,s,s,s*(f.vl||1),f.flat?Math.PI/2:0,Math.atan2(q.vx,q.vz),f.roll?q.t*f.roll:0,0,q.sd,.25);if(f.tex!==null)fx.im(q.x,y,q.z,(f.s||.8)*2.1,TEX.glow,f.c,.5)}
 else if(f.tex!==null){fx.im(q.x,y,q.z,(f.s||.8)*1.7,TEX.glow,f.c,.75);fx.im(q.x,y,q.z,f.s||.8,f.tex??TEX.light,f.c2,1,1.5,q.t*(f.rot??9))}
 if(f.trail&&Math.random()<dt*(f.rate||40))fx.burst({x:q.x,y:y-gy,z:q.z,n:1,...f.trail});
 if(!q.arc&&!q.dud){if(q.team==='p'){for(const e of G.foes)if(e.alive&&!q.seen.has(e)&&Math.hypot(e.x-q.x,e.z-q.z)<e.r+q.r){q.seen.add(e);if(q.onHit&&q.onHit(e,q)===false)continue;if(q.hit)hit(e,{el:q.el,ang:q.ang,...q.hit});if(q.chain>0){const n=G.nearest(q.x,q.z,8,q.seen);if(n){q.chain--;q.ang=angTo(q,n);q.vx=Math.sin(q.ang);q.vz=Math.cos(q.ang);q.t=Math.min(q.t,q.life*.4);continue}}if(q.pierce-->0)continue;dead=true;break}if(!dead)G.smash({x:q.x,z:q.z,r:q.r})}
  else for(const p of [G.P,...G.allies])if(p.alive&&!q.seen.has(p)&&Math.hypot(p.x-q.x,p.z-q.z)<p.r+q.r){if(p===G.P&&p.iframe>0){if(!q.dg){q.dg=1;emit('dodged',q)}continue}q.seen.add(p);if(p.reflect){q.team='p';q.ang=Math.atan2(q.vx,q.vz)+Math.PI;q.vx*=-1;q.vz*=-1;q.t=0;q.seen.clear();q.hit={m:0,flat:q.dmg*3,tags:['proj']};break}foeHit(q.src,{...q,shape:'direct',ang:q.ang},[p]);if(q.onHit)q.onHit(p,q);if(!(q.pierce-->0))dead=true;break}}
 if(dead){if(q.onEnd)q.onEnd(q);else if(q.boom)q.boom(q);if(!q.arc)fx.burst({x:q.x,y:y-gy,z:q.z,n:5,tex:TEX.glow,c:[f.c2,f.c],s:[.35,.05],life:[.12,.3],spd:[1,4],up:[0,2]});if(q.rb)q.rb.end();if(q.l)dropLight(q.l);if(q.m){q.m.removeFromParent();mpool[q.mk].push(q.m)}G.shots.splice(i,1)}}}
/* ===================== zones: lasting ground areas =====================
 zone({x,z,r,t,every,team,el,hit:{...}|dmg, st, follow, fx(z,dt), onTick(z), onEnd(z), pull}) */
export function zone(o){const z={every:.5,t:3,team:'p',el:'fire',acc:0,age:0,...o};z.c=z.c||(EL[z.el]||EL.fire)[0];if(z.decal!==0)z.d=fx.decal({x:z.x,z:z.z,r:z.r,tex:z.tex??TEX.magic,c:z.c,add:1,t:z.t,spin:z.spin??.5,a:.5,fadeIn:.2});if(z.light!==0)z.l=addLight({x:z.x,z:z.z,y:1,c:z.c,i:z.light||12,r:z.r*2.2,pri:.5});G.zones.push(z);return z}
export function tickZones(dt){for(let i=G.zones.length-1;i>=0;i--){const z=G.zones[i];z.age+=dt;if(z.follow){z.x=z.follow.x;z.z=z.follow.z;if(z.d)z.d.m.position.set(z.x,z.d.m.position.y,z.z)}if(z.l){z.l.x=z.x;z.l.z=z.z}if(z.fx)z.fx(z,dt);if(z.pull)for(const f of G.foes)if(f.alive&&!f.boss){const d=dist(f,z);if(d<z.r&&d>.6)f.push(angTo(f,z),z.pull*dt*(f.elite?.4:1))}
 z.acc+=dt;if(z.acc>=z.every&&z.age>=(z.delay||0)){z.acc=0;if(z.onTick)z.onTick(z);if(z.team==='p'&&z.hit)area(G.P,{x:z.x,z:z.z,r:z.r,el:z.el,kb:0,quiet:1,...z.hit});else if(z.team==='f'&&z.dmg)foeHit(z.src,{x:z.x,z:z.z,r:z.r,dmg:z.dmg,el:z.el,st:z.st,kb:0})}
 if(z.age>=z.t||z.dead){if(z.onEnd)z.onEnd(z);if(z.l)dropLight(z.l);if(z.d)z.d.end();G.zones.splice(i,1)}}}
