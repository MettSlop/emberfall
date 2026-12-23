// Story engine: SG (what a choice can do to the hero and the world), BOON (rule-changing gifts from choices), staging helpers for areas, boss modifiers.
// Content lives in data/story.js and data/lore.js. Every SG call that gives or takes something writes a line into `gains`, which the dialogue shows under the result.
import {G} from './game.js';
import {S,save} from '../core/state.js';
import {gainXp} from './player.js';
import {xpNeed,addSource} from './stats.js';
import {SK,learn} from './skills.js';
import {genItem,equip,itemVal,BAG} from './loot.js';
import {addStatus,hit,area,zone} from './combat.js';
import {ONAREA,addThing,rmThing,prop,ENC,elite} from './area.js';
import {FOE} from '../data/foes.js';
import {RAR,BASE} from '../data/items.js';
import {makeActor,loadPacks} from '../gfx/assets.js';
import {stage,addLight} from '../gfx/stage.js';
import * as fx from '../gfx/fx.js';
import {TEX} from '../gfx/fx.js';
import {on,emit,pick,dist,angTo,turn,R,TAU,chance,clamp} from '../core/util.js';
import {sfx} from '../core/audio.js';
import {talk,talking,stand,leave,person,bark} from '../ui/dialogue.js';
export const gains=[];
export const gain=(t,icon='upgrade',c='')=>{if(talking())gains.push({t,icon,c});else emit('toast',t,c==='bad'?'#e88a74':'#ffc86a')};
const sg=n=>(n>0?'+':'')+n, AN={str:'Strength',int:'Intellect',agi:'Agility',vit:'Vitality'}, SLOT={armor:'armour',relic:'amulet',charm:'ring'};
const re=()=>{if(G.P){G.P.recalc()}};
/* attribute checks scale with the region: a build that cares about the attribute passes without special gear */
const NEED=[9,14,20,26,33,40];
/* the starting skill of each path */
const FIRST={flame:'fireball',frost:'frostlance',shadow:'shadowstep'}, PATHN={flame:'Flame',frost:'Frost',shadow:'Shadow'};
export const SG={
 tier:()=>G.area&&G.area.r>=0?Math.min(5,G.area.r):Math.min(5,S.cleared),
 flag:(n,v=1)=>{S.flags[n]=v}, has:n=>S.flags[n]||0, seen:n=>S.seen['n_'+n]||0,
 attr:k=>G.P?G.P.s[k]:0, need:(r=SG.tier())=>NEED[r],
 /* chk('agi') -> {req,rq} to spread into a choice */
 chk:(k,r)=>({req:()=>SG.attr(k)>=SG.need(r),get rq(){return AN[k]+' '+SG.need(r)+', you have '+SG.attr(k)}}),
 can:n=>S.gold>=n, price:n=>Math.round(n*(1+SG.tier()*.9)),
 gold:n=>{n=Math.round(n);S.gold=Math.max(0,S.gold+n);gain(sg(n)+' gold','two-coins',n<0?'bad':'')},
 karma:n=>{S.k+=n;gain(n>0?'Your light grows'+(n>1?' ('+sg(n)+')':''):'Your hunger grows'+(n<-1?' ('+sg(n)+')':''),n>0?'dove':'evil-eyes',n>0?'soul':'boon')},
 trust:(n,q)=>{S.flags.trust=(S.flags.trust||0)+n;if(!q)gain(n>0?'Ilyra trusts you more':'Ilyra trusts you less',n>0?'heart-plus':'heart-minus',n>0?'':'bad')},
 /* xp(40) is about a tenth of a level */
 xp:n=>{const v=Math.round(xpNeed(S.lv)*n/400);gain('+'+v+' experience','upgrade');if(G.P)gainXp(v);else S.xp+=v},
 pts:n=>{n*=2;S.pts+=n;gain(sg(n)+' passive point'+(n>1?'s':''),'upgrade')}, spts:n=>{S.spts+=n;gain(sg(n)+' skill point'+(n>1?'s':''),'upgrade')},
 ess:n=>{S.ess+=Math.round(n);gain(sg(Math.round(n))+' essence','burning-embers')},
 potion:n=>{S.pots=Math.max(0,S.pots+n);gain(sg(n)+' potion'+(Math.abs(n)>1?'s':''),'health-potion',n<0?'bad':'')},
 heal:f=>{if(G.P)G.P.hp=Math.min(G.P.maxHp,G.P.hp+G.P.maxHp*f);gain(f>=1?'Fully healed':'Healed','heart-plus')},
 hurt:f=>{if(G.P)G.P.hp=Math.max(1,G.P.hp-G.P.maxHp*f);gain('Lost '+Math.round(f*100)+'% of your Life','heart-minus','bad')},
 stat:(k,n)=>{S.attr[k]=(S.attr[k]||0)+n;re();gain(sg(n)+' '+AN[k]+', forever','muscle-up')},
 hpPerm:f=>{S.flags.permHp=(S.flags.permHp||0)+Math.round(f*100);re();gain(sg(Math.round(f*100))+'% Life, forever','heart-plus',f<0?'bad':'')},
 dmgPerm:f=>{S.flags.permDmg=(S.flags.permDmg||0)+Math.round(f*100);re();gain(sg(Math.round(f*100))+'% damage, forever','swords-emblem')},
 give:it=>{if(!it)return'';if(S.bag.length>=BAG){const g=itemVal(it);S.gold+=g;gain('Bag full. Sold '+it.n+' for '+g+' gold','two-coins');return it.n}S.bag.push(it);gain((it.rar>=4?'LEGENDARY: ':RAR[it.rar].n+': ')+it.n,'swap-bag','');emit('pickup',it);return it.n},
 item:(r=1,slot)=>{const o={lv:SG.lv(),rar:clamp(r,0,3)},q=SLOT[slot]||slot;let it;try{it=genItem({...o,slot:q})}catch(e){it=genItem(o)}return SG.give(it)},
 uniq:slot=>SG.give(genItem({lv:SG.lv()+1,rar:4,slot:SLOT[slot]||slot})),
 lv:()=>Math.max(S.lv,G.area?.lv||1),
 upgrade:()=>{const l=Object.values(S.gear).filter(i=>i&&(i.up||0)<10);if(!l.length)return'';const it=pick(l);it.up=(it.up||0)+1;re();gain(it.n+' is now +'+it.up,'thor-hammer');return it.n},
 learn:id=>{const k=SK[id];if(!k)return SG.spts(1);if(S.skills[id])return SG.spts(1);learn(id);gain('New skill: '+k.n,'book-aura');emit('skills');return k.n},
 learnRandom:el=>{const l=Object.values(SK).filter(k=>!S.skills[k.id]&&k.src!=='comp'&&k.src!=='soul'&&k.src!=='form'&&(!el||k.el===el));return l.length?SG.learn(pick(l).id):SG.spts(1)},
 /* a companion joins. The companion module listens to 'recruit' */
 recruit:id=>{if(S.comps[id])return;S.flags['comp_'+id]=1;emit('recruit',id);if(!S.comps[id])S.comps[id]=1;if(!S.comp)S.comp=id;gain(person(id).n+' joins you','shaking-hands')},
 origin:id=>{S.origin=id;S.flags.originPicked=1;const base={soldier:'sword1',scholar:'staff1',thief:'dagger1',ember:'talon0'}[id];if(S.gear.weapon?.starter||!S.gear.weapon||S.lv<2){const b=BASE[base]?base:'sword1';const it=genItem({base:b,rar:1,lv:Math.max(1,S.lv)});it.starter=1;it.nw=0;if(!S.gear.weapon||S.lv<2)S.gear.weapon=it;if(G.P){G.P.recalc();G.P.dress()}emit('gear');gain(it.n,'swap-bag')}re()},
 setPath:id=>{S.path=id;S.flags.pathPicked=1;const f=FIRST[id];if(SK[f]&&!S.skills[f]){learn(f);gain('New skill: '+SK[f].n,'book-aura');emit('skills')}else if(!SK[f])SG.spts(1);re()},
 bossMod:(m,r=SG.tier())=>{const k='bm'+r;S.flags[k]={...(S.flags[k]||{}),...m}},
 boon:id=>{if(S.flags['boon_'+id])return;S.flags['boon_'+id]=1;const b=BOON[id];re();gain(b.n+': '+b.d,b.icon,'boon')},
 unboon:id=>{delete S.flags['boon_'+id];re()},
 soul:(r,t,so)=>{const s=so;if(!S.souls.includes(s.id))S.souls.push(s.id);re()},
 devoured:()=>Object.keys(S.flags).filter(k=>/^soul\d$/.test(k)&&S.flags[k]==='d').length, released:()=>Object.keys(S.flags).filter(k=>/^soul\d$/.test(k)&&S.flags[k]==='r').length,
 toast:t=>emit('toast',t), save
};
/* ---------- boons: gifts from story choices that change how you fight. BOON.id={n,icon,d,s:{stats},mx:{mechanic:1}} ---------- */
export const BOON={};
export const boon=o=>Object.assign(BOON,o);
addSource(()=>{const o={mx:{},hpPct:S.flags.permHp||0};if(S.flags.permDmg)o.more_dmg=S.flags.permDmg;for(const id in BOON)if(S.flags['boon_'+id]){const b=BOON[id];for(const k in b.s||{})o[k]=(o[k]||0)+b.s[k];for(const k in b.mx||{})o.mx[k]=(o.mx[k]||0)+b.mx[k]}return o});
/* ---------- boss modifiers: chosen before the fight, applied the moment it starts (and again after a retry) ----------
 hp:.8 starts wounded · daze:3 starts broken for 3 s · weak:20 deals 25% less for 20 s · atk:.8 / 1.15 damage · rage:1 faster, hits harder, better loot · aid:'ilyra'|'sable'|'vex'|'wolves'|'song' help that keeps coming */
on('boss',B=>{if(!B||!B.boss||B.modded)return;const m=S.flags['bm'+G.area.r];if(!m)return;B.modded=1;
 if(m.hp){B.hp=Math.min(B.hp,B.maxHp*m.hp);fx.num(B.x,B.height+.8,B.z,'Wounded',{c:0xff8a6a,size:24,t:1.6});fx.burst({x:B.x,y:B.height*.6,z:B.z,n:18,tex:TEX.glow,c:[0xffb060,0xff2a10],s:[.35,.04],life:[.4,.9],spd:[2,6],up:[1,5],grav:10})}
 if(m.atk)B.enr=(B.enr||1)*m.atk;if(m.weak)G.later(.6,()=>{addStatus(B,'weak',m.weak);fx.num(B.x,B.height+1.4,B.z,'Shaken',{c:0xc0a8d8,size:22,t:1.6})});
 if(m.rage){B.enr=(B.enr||1)*1.15;B.spd*=1.18;B.richer=1;fx.num(B.x,B.height+1,B.z,'Enraged',{c:0xff5030,size:26,t:1.6})}
 if(m.daze)G.later(.15,()=>{B.broken=m.daze;B.cancel();fx.num(B.x,B.height+1.2,B.z,'Reeling',{c:0xffd060,size:24,t:1.6})});
 for(const a of [].concat(m.aid||[]))if(AID[a])AID[a](B)});
on('bossDead',(B,r)=>{if(B.richer)for(let i=0;i<2;i++)SG.give(genItem({lv:B.lv,rar:3}))});
const every=(B,t,f)=>{const go=()=>{if(!B.alive||!G.P.alive)return;if(B.awake&&!G.scripted)f();G.later(t*R(.85,1.15),go)};G.later(t*.5,go)};
const chip=(B,k,el)=>hit(B,{m:0,flat:B.maxHp*k,el,tags:['area'],proc:1,kb:0,stag:3});
export const AID={
 ilyra:B=>{bark('ilyra','I am right behind you. Actually behind you. Mind the hair.');every(B,5,()=>{const x=B.x,z=B.z;fx.tele({x,z,r:1.6,t:.5,c:0xffb040});G.later(.5,()=>{fx.beam({ax:x+1.5,ay:14,az:z-3,bx:x,by:0,bz:z,c:0xffb040,w:.9,t:.35});fx.boom(x,z,2.4,'fire',{sh:.2});sfx('boom',{x,z});if(B.alive&&dist(B,{x,z})<2.6)chip(B,.012,'fire')})})},
 sable:B=>{bark('sable','Left side is mine. So is the right side.');every(B,6,()=>{const a=R(0,TAU),r=6;fx.beam({ax:B.x+Math.sin(a)*r,az:B.z+Math.cos(a)*r,bx:B.x-Math.sin(a)*r,bz:B.z-Math.cos(a)*r,ay:1.1,by:1.1,c:0xff4a5a,w:.6,t:.3});fx.slash({x:B.x,z:B.z,y:1.2,ang:a,r:3,arc:3,c:0xff4a5a,c2:0xffd0b0,t:.3});sfx('swingBig',B);chip(B,.015,'fire');addStatus(B,'vuln',2,0,null)})},
 vex:B=>{bark('vex','One curse, extra large, coming up.');every(B,8,()=>{addStatus(B,'poison',6,B.maxHp*.0012,G.P,3);fx.boom(B.x,B.z,2.2,'poison',{sh:.1,sc:0});sfx('cast_poison',B)})},
 wolves:B=>{bark('seren','The pups remember you. Listen.');every(B,7,()=>{addStatus(B,'slow',3,30,null);chip(B,.01,'frost');fx.boom(B.x,B.z,2.4,'frost',{sh:.15,sc:0});sfx('howl',B)})},
 song:B=>{every(B,9,()=>{const P=G.P;P.heal(P.maxHp*.08);fx.ring({x:P.x,z:P.z,r:3,c:0xffd76a,t:.6});sfx('choir',P,.6)})}
};
/* ---------- staging: people and things standing in an area ----------
 place({r,a,at:'early'|'mid'|'late'|'side'|'side2'|'start'|'exit', clear:true (remove the room's enemies), when:()=>bool, build(c)})
 build gets c={A,L,rnd,room,x,z, npc(id,dx,dz,o), prop(name,dx,dz,o), touch(o), light(dx,dz,o)} with positions relative to a clear spot. */
const PLACES=[];export const place=(...l)=>PLACES.push(...l);
/* people only start talking by themselves in real play (or with &story), so bots can walk past them */
export const AUTO=typeof location==='undefined'||!/[?&]dev/.test(location.search)||/[?&]story/.test(location.search);
let live=[];const wipeLive=()=>{for(const t of live){t.A&&t.A.dispose();leave(t.cast)}live=[]};
on('loading',v=>{if(v)wipeLive()});
const clearRoom=(A,m)=>{const e=A.enc.findIndex(e=>e.room===m);if(e>=0&&A.enc[e]!==A.exit)A.enc.splice(e,1);for(const f of[...G.foes])if(f.grp===m.i){G.foes.splice(G.foes.indexOf(f),1);f.remove()}};
export const calm=(L,m,o={})=>{let b=null,bs=-1e9;const r=m.r||m.rx;for(let k=0;k<140;k++){const a=k*2.399,d=r*.62*Math.sqrt(k/140),x=m.x+(o.ox||0)+Math.sin(a)*d,z=m.z+(o.oz||0)+Math.cos(a)*d,D=Math.min(3.2,L.D(x,z));if(D<1.1)continue;const p={x,z};if(L.resolve(p,1)&&Math.hypot(p.x-x,p.z-z)>.05)continue;let s=D*2-d*.5;for(const t of G.things)if(Math.hypot(t.x-x,t.z-z)<3)s-=6;if(s>bs){bs=s;b={x,z}}}return b||{x:m.x,z:m.z}};
export const roomAt=(L,at)=>{const f=L.rooms.filter(m=>m.kind==='fight'),s=L.rooms.filter(m=>m.kind==='side');return at==='start'?L.rooms[0]:at==='exit'?L.exit:at==='early'?f[Math.min(1,f.length-1)]:at==='late'?f[f.length-1]:at==='side'?s[0]||f[f.length>>1]:at==='side2'?s[1]||s[0]||f[f.length>>1]:f[f.length>>1]};
const quiet=()=>!G.foes.some(f=>f.alive&&f.awake&&dist(f,G.P)<16);
/* a person made of real parts, breathing, turning to look at you */
export function npc(id,x,z,o={}){const L=G.level,t=addThing({x,z,r:o.r||2.4,y:L.height(x,z)+(o.y||0),label:o.label||'Talk',icon:o.icon||'conversation',cast:id,known:1,ang:o.ang??0,h:1.7,col:o.col??.5,scene:o.scene,use(){if(talking())return;if(o.use)o.use(t);else talk(val(o.node),{at:t,id})}});Object.assign(t,o.t||{});if(!o.node&&!o.use)t.use=null;live.push(t);const P=person(id);
 loadPacks(['rig_m','rig_l',...(P.pack||[])]).then(()=>{if(G.level!==L||!G.things.includes(t))return;const sp=o.spec||P.spec;const A=t.A=makeActor(o.scale?{...sp,scale:(sp.scale||1)*o.scale}:sp);A.root.position.set(x,t.y,z);A.root.rotation.y=t.ang;L.group.add(A.root);if(o.pose)A.shot(o.pose,{hold:true,from:.98});else A.loop(o.idle||P.idle||'Idle_A');if(o.ghost)A.mat.u.uGhost.value=o.ghost;if(o.glow)A.mat.u.uGlow.value.set(...o.glow);stand(id,t);if(o.onReady)o.onReady(t)});
 let fired=0;t.update=dt=>{if(t.A){t.A.update(dt);if(!o.fixed&&dist(t,G.P)<6){t.ang=turn(t.ang,angTo(t,G.P),dt*4);t.A.root.rotation.y=t.ang}if(o.tick)o.tick(t,dt)}if(AUTO&&o.near&&!fired&&t.A&&!talking()&&!G.scripted&&dist(t,G.P)<o.near&&quiet()){fired=1;if(!S.seen['n_'+val(o.node)])t.use()}};return t}
const val=v=>typeof v==='function'?v():v;
/* something to touch. o:{x,z,label,icon,node|use,near,glow:colour,once} */
export function touch(o){const t=addThing({r:2,known:1,label:'Look',icon:'eye',...o,use(){if(talking())return;if(o.once)rmThing(t);if(o.use)o.use(t);else talk(val(o.node),{at:t})}});let fired=0,up=o.update;t.y=G.level.height(o.x,o.z);t.update=dt=>{if(up)up(t,dt);if(o.glow){fx.im(t.x,t.y+(o.gy||1),t.z,1.7,TEX.glow,o.glow,.35+.12*Math.sin(G.time*2.4),1);if(Math.random()<dt*5)fx.burst({x:t.x,y:.5,z:t.z,n:1,tex:TEX.star,c:[0xffffff,o.glow],s:[.28,.03],life:[.7,1.2],spd:[.1,.4],up:[.5,1.2],rad:.6})}if(AUTO&&o.near&&!fired&&!talking()&&!G.scripted&&dist(t,G.P)<o.near&&quiet()){fired=1;if(!S.seen['n_'+val(o.node)])t.use()}};return t}
/* story fights: fight('sable',{at,rank,yield:node|fn, name}). The foe gives up instead of dying when it has a yield. */
export function fight(id,o={}){const P=G.P,at=o.at||{x:P.x,z:P.z-4};const n=o.n||1;let F=null;for(let i=0;i<n;i++){const f=G.spawn(id,at.x+(i?R(-2,2):0),at.z+(i?R(-2,2):0),{awake:1,rank:o.rank,mods:o.mods,name:o.name,lv:o.lv,noLoot:o.noLoot,rise:o.rise});f.think=.7;if(!i)F=f}
 if(o.boss){F.bar=1;emit('boss',F)}const die=F.die.bind(F);let done=0;F.die=h=>{if(o.yield&&!done){done=1;F.hp=Math.max(1,F.maxHp*.06);F.invul=true;F.cancel();F.stun=0;F.stop=1;for(const k in F.st)F.st[k].t=0;if(o.boss)emit('boss',null);for(const q of G.shots)if(q.team==='f')q.t=99;for(const f of[...G.foes])if(f!==F&&f.owner===F)f.die({devour:1});G.slow(.8,.3);fx.boom(F.x,F.z,3,'ember',{sh:.6,sc:0});F.A.shot('Hit_B',{dur:.8,hold:true});F.held=true;G.later(.9,()=>{const y=o.yield;if(typeof y==='function')y(F,h);else talk(y,{at:F,id})});return}if(o.boss)emit('boss',null);die(h);if(o.win)G.later(.8,()=>o.win(F))};return F}
/* a person or a story foe goes up in smoke */
export const vanish=F=>{if(!F||F.x===undefined)return;const x=F.x,z=F.z;fx.burst({x,y:1,z,n:26,tex:TEX.smoke,c:[0x5a2a30,0x140a10],s:[.6,1.6],life:[.4,1],spd:[1,4],up:[.5,3],add:0,a:.7});fx.burst({x,y:1,z,n:16,tex:TEX.glow,c:[0xffa050,0xff2a10],s:[.35,.04],life:[.4,.9],spd:[1,5],up:[1,4]});sfx('vanish',F);if(G.things.includes(F)){rmThing(F);F.A&&F.A.dispose();F.A=null;leave(F.cast);const j=live.indexOf(F);if(j>=0)live.splice(j,1);return}const i=G.foes.indexOf(F);if(i>=0)G.foes.splice(i,1);F.alive=false;F.remove&&F.remove()};
ENC.story={start(){},update(){}};
ONAREA.push((A,L,rnd)=>{wipeLive();if(A.kind!=='area')return;for(const p of PLACES){if(p.r!==A.r||p.a!==undefined&&p.a!==A.a||p.when&&!p.when())continue;const m=roomAt(L,p.at);if(!m)continue;if(p.clear)clearRoom(A,m);const c0=calm(L,m,p);const c={A,L,rnd,room:m,...c0,
 npc:(id,dx,dz,o)=>{const q=fit(L,c0.x+dx,c0.z+dz);return npc(id,q.x,q.z,o)},prop:(n,dx,dz,o={})=>{const e=prop(n,c0.x+dx,c0.z+dz,o);if(o.col)L.addCol(c0.x+dx,c0.z+dz,o.col);return e},touch:o=>touch({x:c0.x+(o.dx||0),z:c0.z+(o.dz||0),...o}),light:(dx,dz,o)=>{const l=addLight({x:c0.x+dx,z:c0.z+dz,...o});L.lights.push(l);return l}};
 try{p.build(c)}catch(e){console.error('place '+p.r+'.'+p.a+' '+p.at+': '+e.stack)}}});
const fit=(L,x,z)=>{const p={x,z};L.resolve(p,.6);return p};
