// Shared kit for everything that makes areas feel lived in: people standing in the world, scenes, fights with an outcome, rewards you can see.
// Used by sim/allies.js, data/companions.js, data/quests.js, data/events*.js.
import * as DL from '../ui/dialogue.js';
import * as ST from './story.js';
import {G} from './game.js';
import {S,save} from '../core/state.js';
import {CAST} from '../data/cast.js';
import {makeActor,loadPacks,hasMesh} from '../gfx/assets.js';
import {addThing as addT,rmThing,ENC,prop} from './area.js';
import {gainXp} from './player.js';
import {xpNeed} from './stats.js';
import {genItem,drop} from './loot.js';
import * as fx from '../gfx/fx.js';
import {TEX} from '../gfx/fx.js';
import {stage} from '../gfx/stage.js';
import {emit,on,dist,angTo,angDiff,turn,TAU,R,RI,chance,pick,clamp} from '../core/util.js';
import {sfx} from '../core/audio.js';
/* ---------- state ---------- */
const sg=(k,...a)=>{const f=ST.SG&&ST.SG[k];return typeof f==='function'?f.apply(ST.SG,a):undefined};
export const has=k=>S.flags[k];
export const flag=(k,v=1)=>{S.flags[k]=v;sg('flag',k,v)};
const via=(k,a,f)=>typeof ST.SG?.[k]==='function'?(ST.SG[k](a),true):(f(),false);     // SG shows what you gained inside the dialogue; without it we do it here
export const karma=n=>via('karma',n,()=>{S.k+=n});
export const gold=n=>{n=Math.round(n);if(n>0)S.st.gold+=n;via('gold',n,()=>{S.gold=Math.max(0,S.gold+n);if(n>0)emit('gold',n)});sfx('coin')};
export const pts=(n=1)=>{n*=2;via('pts',n,()=>{S.pts+=n;emit('toast','+'+n+(n>1?' passive points':' passive point'),'#ffd27a')});sfx('levelup');save()};
const AT={str:'Strength',int:'Intellect',agi:'Agility',vit:'Vitality'};
export const attr=(k,n)=>{for(const q of k==='all'?Object.keys(AT):[k])if(typeof ST.SG?.stat==='function')ST.SG.stat(q,n);else{S.attr[q]=(S.attr[q]||0)+n;emit('toast',(n>0?'+':'')+n+' '+AT[q],n>0?'#a8e08a':'#ff8a6a')}G.P.recalc();save()};
export const xp=(k=.2)=>via('xp',k*400,()=>gainXp(Math.round(xpNeed(S.lv)*k)));            // k: share of the current level
export const hurt=k=>{const P=G.P;via('hurt',k,()=>{P.hp=Math.max(1,P.hp-P.maxHp*k);fx.num(P.x,2.4,P.z,Math.round(P.maxHp*k),{c:0xff5a4a,size:20})});P.flash(0xff6a50);fx.shake(.35);sfx('hurt',P)};
export const heal=(k=1)=>{const P=G.P;via('heal',k,()=>P.heal(P.maxHp*k));fx.ring({x:P.x,z:P.z,r:2.4,c:0x7dff8a,t:.6})};
export const potion=n=>{via('potion',n,()=>{S.pots=Math.max(0,S.pots+n);emit('toast',n>0?'+'+n+(n>1?' potions':' potion'):'A potion spent','#ff9a8a')});emit('hud')};
export const lvl=()=>G.area?.lv||S.lv;
export const price=(k=1)=>Math.round((18+lvl()*9)*k/5)*5;                // gold sum that matters at this level
export const chk=(k,b=0)=>(G.P.s[k]||0)>=need(b), need=(b=0)=>Math.round(8+lvl()*.8+b); // attribute checks
/* loot jumps out at a place: {gold:k, item:rar|{genItem opts}, items:n, pot:n, mat} */
export function give(at,o={}){const x=at.x,z=at.z;if(o.gold){const t=price(o.gold),n=clamp(Math.round(t/40),3,9);for(let i=0;i<n;i++)drop({x,z,gold:Math.max(1,Math.round(t/n*R(.8,1.2)))})}
 if(o.item!==undefined)for(let i=0;i<(o.items||1);i++)drop({x,z,item:genItem(typeof o.item==='object'?{lv:lvl(),...o.item}:{lv:lvl(),rar:o.item})});if(o.pot)for(let i=0;i<o.pot;i++)drop({x,z,pot:1});if(!o.quiet){fx.burst({x,y:.7,z,n:12,tex:TEX.star,c:[0xfff0b0,0xffb030],s:[.45,.05],life:[.4,.9],spd:[1,3],up:[2,5],grav:7});sfx('chest',at)}}
/* ---------- talk ---------- */
const val=v=>typeof v==='function'?v():v;
/* n(who,text,[label,{s:small print, req,rq, f, go, k:kind icon (good dark fight gold wit ask vow sneak go str fire heart gift), g:[tags your companion judges]}]...) builds one dialogue node.
   go = node | ()=>node | id. f may return the outcome as text. tags: mercy cruel greed steal clever brave honest pious dark free */
export const n=(who,t,...c)=>({who,t,c:c.map(([l,o={}])=>({l,s:val(o.s)||'',f:o.f||(()=>{}),go:o.go||null,k:o.k,g:o.g,...(o.req?{req:o.req,rq:val(o.rq)||''}:{})}))});
let talking=0,SPK=null;export const isTalking=()=>talking>0;
/* everyone on your side steps out of the picture: the talking camera looks north, so they go to the far side */
const aside=o=>{const P=G.P,L=G.level;if(!L||!P)return;const z=Math.min(P.z,o?.z??P.z);let i=0;for(const a of G.allies){if(!a.A||!a.follow||a.sit||dist(a,P)>9)continue;const s=i++%2?-1:1;for(const[dx,dz]of[[2.4,-1.4],[-2.4,-1.4],[3,0],[-3,0],[1.6,-2.6],[-1.6,-2.6]]){const x=P.x+dx*s+(i>2?s*.9:0),q=z+dz;if(L.D(x,q)>.4&&!G.allies.some(b=>b!==a&&dist(b,{x,z:q})<.8)){a.at(x,q);a.ang=angTo(a,P);a.act=null;a.place&&a.place();break}}}};
export const about=(o,f)=>{SPK=o;try{f(o)}finally{SPK=null}};             // the camera looks at o while f starts a scene
export async function say(node,ctx){if(talking)return;talking=1;ctx=ctx||(SPK?{at:SPK}:{});if(stage.c.cine?.mine)stage.c.cine=null;try{aside(ctx.at);const q=val(node);if(DL.talk)await DL.talk(q,ctx);else await plain(q)}finally{talking=0}save()}
// minimal fallback when no dialogue UI is loaded
async function plain(q){const {sheet}=await import('../ui/kit.js'),{h}=await import('../ui/dom.js');G.paused=true;while(q){const l=q.c.length?q.c:[{l:'Go on',f(){}}];const c=await new Promise(r=>{const s=sheet(h('h2',CAST[q.who]?.n||''),h('p',val(q.t)),...l.map(o=>h('button.btn.ghost',{tap:()=>{s();r(o)}},o.l)),{lock:1,cls:''})});const t=c.f&&c.f();emit('choice',{label:c.l,tags:c.g||[],lines:[]});if(t)emit('toast',t);q=val(c.go)}G.paused=false}
/* one-line speech on screen */
export const line=(who,t)=>emit('say',typeof who==='string'&&CAST[who]?CAST[who]:who,t);
/* ---------- people ---------- */
/* faces of our own: folk({id:{n,t,spec,pack,c}}) adds to CAST without replacing anybody */
export const folk=o=>{for(const k in o)if(!CAST[k])CAST[k]=o[k]};
const BL=n=>['Body','ArmLeft','ArmRight','LegLeft','LegRight'].map(p=>n+'/'+p);
export const mix=(b,h,...x)=>[...BL(b),h+'/Head',...x];                     // body of one, head of another
const crowd=new Set();
on('loading',v=>{if(v)for(const p of crowd){p.A&&p.A.dispose();p.A=null;p.gone=1;crowd.delete(p)}});
/* person({id:castId|spec, x,z, ang, anim, n:name, label, icon, use(p), r, col, known, bang:'!' marker, hold:actions}) -> thing with walk(x,z,cb), leave(), shot(anim), poof() */
/* like area.addThing, but the talking camera looks at the thing */
export const addThing=o=>{const t=addT(o),u=t.use;if(u)t.use=(...a)=>about(t,()=>u.apply(t,a));return t};
export function person(o){const L=G.level,C=o.id&&CAST[o.id]||{},spec=o.spec||C.spec;const p=addT({r:2.3,label:'Talk',icon:'conversation',col:.42,ang:0,n:C.n,hide:!0,...o,use:o.use&&(()=>p.want&&about(p,o.use))});p.want=!!o.use;if(o.hgt)p.hgt=o.hgt;p.anim0=o.anim||C.idle||'Idle_A';p.path=null;
 const go=()=>{if(p.gone||G.level!==L)return;p.A=makeActor(spec);p.A.loop(p.anim0);L.group.add(p.A.root);p.hide=!p.want;p.place();if(o.arrive)puff(p)};
 p.place=()=>{if(p.A){p.A.root.position.set(p.x,L.height(p.x,p.z)+(p.y||0),p.z);p.A.root.rotation.y=p.ang}};
 const packs=[spec.rig&&spec.rig!=='rig_m'?spec.rig:'',...(o.pack?[].concat(o.pack):[]),...(C.pack||[])].filter(Boolean);const have=[].concat(spec.parts).every(q=>hasMesh(q)||hasMesh(q+'/Body'))&&packs.every(k=>!/^cr_|^rig_l/.test(k));if(have&&!packs.some(k=>/^cr_/.test(k)))Promise.resolve().then(go);else loadPacks(packs).then(go).catch(()=>{});
 const u=o.update;p.update=dt=>{if(!p.A)return;const P=G.P,d=dist(p,P);let mv=0;
  if(p.path){const q=p.path,g=Math.hypot(q.x-p.x,q.z-p.z);if(g<.35||(q.t-=dt)<0){p.path=null;q.cb&&q.cb(p)}else{let a=Math.atan2(q.x-p.x,q.z-p.z);const v={};if(q.flow&&L.flowDir(p.x,p.z,v))a=Math.atan2(v.x,v.z);p.ang=turn(p.ang,a,dt*8);const s=q.v*dt;p.x+=Math.sin(p.ang)*s;p.z+=Math.cos(p.ang)*s;if(!q.ghost)L.resolve(p,.35,p.colH);if(p.colH){p.colH.x=p.x;p.colH.z=p.z}mv=q.v}}
  else if(p.look!==0&&d<5&&p.want)p.ang=turn(p.ang,angTo(p,P),dt*5);
  if(mv)p.A.loop(mv>3.2?'Running_A':'Walking_A',.16,mv>3.2?mv/5.4:mv/1.9);else p.A.loop(p.anim0,.25);p.A.update(dt);p.place();if(u)u(p,dt);if(p.tick)p.tick(p,dt);
  const y=L.height(p.x,p.z)+(p.hgt||2.25);if(p.bang&&!p.hide)fx.label(p.x,y+.25+Math.sin(G.time*3)*.06,p.z,p.bang,30,p.bangC||0xffb04a,1,2);else if(p.n&&d<6.5)fx.label(p.x,y,p.z,p.n,13,0xffe2b8,clamp((6.5-d)/1.5,0,1),4)};
 p.shot=(a,q)=>p.A&&p.A.shot(a,q);
 p.freeCol=()=>{if(p.colH){L.rmCol(p.colH);p.colH=null}};
 p.walk=(x,z,cb,v=2)=>{p.freeCol();p.path={x,z,cb,v,t:14}};
 p.done=()=>{p.want=false;p.hide=true;p.bang=null};
 p.poof=(c=0x9a8a88)=>{puff(p,c);p.gone=1;crowd.delete(p);if(p.A){p.A.dispose();p.A=null}rmThing(p)};
 /* walk out of sight, then vanish */
 p.leave=(v=2.4,to)=>{p.done();const q=to||away(p,14);p.walk(q.x,q.z,()=>fade(p),v);p.path.t=6};
 crowd.add(p);if(o.id&&DL.stand)DL.stand(o.id,p);p.cast=o.id;return p}
const fade=p=>{let t=0;const up=()=>{if(!p.A||p.gone)return;t+=G.sdt||.016;p.A.mat.u.uGhost.value=Math.min(1,t);t<1?G.later(0,up):p.poof()};up()};
export const puff=(p,c=0x9a8a88)=>{fx.burst({x:p.x,y:.9,z:p.z,n:14,tex:TEX.smoke,c:[c,0x2a2228],s:[.6,1.6],life:[.4,.8],spd:[.6,2.4],up:[.4,1.8],rad:.4,add:0,a:.6});sfx('poof',p)};
/* a reachable point away from the player */
export const away=(p,d=12)=>{const L=G.level,a=angTo(G.P,p);for(let i=0;i<14;i++){const q=a+(i%2?1:-1)*i*.22;for(let k=d;k>4;k-=2){const x=p.x+Math.sin(q)*k,z=p.z+Math.cos(q)*k;if(L.D(x,z)>.6&&L.los(p.x,p.z,x,z,.3))return{x,z}}}return{x:p.x,z:p.z}};
/* how open the ground is towards the camera (south): people who talk should not stand behind a rock */
const ray=(x,z,a)=>{const L=G.level;let k=0;for(const d of[1,2,3,4.2,5.4]){const X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d;if(L.D(X,Z)<.15)break;const q={x:X,z:Z};if(d>1.1)L.resolve(q,.5);if(Math.hypot(q.x-X,q.z-Z)>.12)break;k++}return k};
export const view=(x,z)=>(ray(x,z,0)*2+ray(x,z,.45)+ray(x,z,-.45)+ray(x,z,.8)*.5+ray(x,z,-.8)*.5)/5;
/* free ground near a point */
/* a spot close to x,z with a clear line for the talking camera */
export const stand=(x,z,rad=2.8)=>{let b=near(x,z,1.1,.7),s=-9;for(let i=0;i<40;i++){const q=G.level.spot(Math.random,.7,x,z,rad);if(!q)continue;const v=view(q.x,q.z)*1.6-Math.hypot(q.x-x,q.z-z)*.5-(G.things.some(t=>!t.hide&&dist(t,q)<1.7)?4:0);if(v>s){s=v;b=q}}return b};
export const near=(x,z,rad=3,m=1)=>G.level.spot(Math.random,m,x,z,rad)||{x,z};
/* ---------- fights with an outcome ---------- */
ENC.l_fight={start(){},update(e,dt){if(e.tick)e.tick(dt);if(!e.foes.some(f=>f.alive)&&!e.hold){e.st='done';if(e.win)e.win()}}};
export function fight(at,foes,win,o={}){const e={room:{x:at.x,z:at.z,r:at.r||7,kind:'scene'},type:'l_fight',t:G.area.A?.foes||{},st:'on',foes,win,...o};(G.area.enc||(G.area.enc=[])).push(e);for(const f of foes)if(!o.sleep)f.wake();return e}
/* spawn n foes around a point. ids: id | [ids] | weights */
export function mob(at,ids,cnt,o={}){const l=[];const p=()=>typeof ids==='string'?ids:Array.isArray(ids)?pick(ids):pick(Object.keys(ids));for(let i=0;i<cnt;i++){const a=(i+R(0,.6))/cnt*TAU,d=(at.r||4)*R(.55,.95);let q={x:at.x+Math.sin(a)*d,z:at.z+Math.cos(a)*d};if(G.level.D(q.x,q.z)<.8)q=near(at.x,at.z,at.r||4);l.push(G.spawn(p(),q.x,q.z,{rise:o.rise??1,awake:o.awake??1,...o}))}return l}
/* stand within r of a point for t seconds: a bar fills. tick(k) while it does. leaving drains it slowly */
export const hold=(at,t,r,txt,done,tick)=>{let v=0;const L=G.level;const f=()=>{if(G.level!==L)return;const dt=G.sdt||.016,d=dist(G.P,at),near=d<r;v=clamp(v+(near?dt:-dt*.4),0,t);if(d<16){fx.im(at.x,L.height(at.x,at.z)+.08,at.z,r*2.15,TEX.ring,0xffc878,near?.8:.4,1,G.time*.3,1);fx.bar(at.x,L.height(at.x,at.z)+2.7,at.z,84,6,v/t,0xffb050);fx.label(at.x,L.height(at.x,at.z)+3.02,at.z,txt,14,0xffe2b8,1,9)}if(tick)tick(v/t,dt,near);if(v>=t){done();return}G.later(0,f)};f()};
/* one better: a random piece of worn gear gains a level */
export const upgrade=()=>{if(typeof ST.SG?.upgrade==='function')return ST.SG.upgrade();const l=Object.values(S.gear).filter(i=>i&&(i.up||0)<10);if(!l.length)return'';const i=pick(l);i.up=(i.up||0)+1;G.P.recalc();emit('gear');emit('toast',i.n+' is now +'+i.up,'#ffc86a');return i.n};
export const spts=(k=1)=>via('spts',k,()=>{S.spts+=k;emit('toast','+'+k+' skill point','#ffd27a');emit('skills')});
export const local=()=>Object.keys(G.area.A?.foes||{thornling:1}).filter(k=>true);     // foes that live here
/* ---------- small pieces ---------- */
export const pillar=(x,z,c,{r=1,h=8,t=1}={})=>{let q=0;const L=G.level;const up=()=>{if(G.level!==L)return;q+=G.sdt||.016;const k=q/t;if(k>=1)return;fx.pillar(x,z,c,h*(.6+.4*Math.min(1,k*4)),r*(1-k*.6),Math.min(1,k*8)*(1-k));G.later(0,up)};up();fx.ring({x,z,r:r*2.6,c,t:.5})};
export const glowAt=(x,y,z,c,s=1.6,a=.8)=>fx.im(x,G.level.height(x,z)+y,z,s*(1+.06*Math.sin(G.time*5+x)),TEX.glow,c,a);
export const flame=(x,y,z,dt,k=1,c=[0xffd060,0xff3a00])=>{if(Math.random()<dt*34*k)fx.burst({x,y,z,n:1,tex:[TEX.flame,TEX.fire],c,s:[.95*k,.15],life:[.35,.7],spd:[0,.4],up:[1,2.2],rad:.22*k,drag:.6,k:1.4})};
export const glint=(x,z,dt,c=[0xfff0b0,0xffb030],y=.8)=>{if(Math.random()<dt*3)fx.burst({x,y,z,n:1,tex:TEX.star,c,s:[.4,.05],life:[.5,.9],spd:[.1,.4],up:[.3,.9],rad:.6})};
/* group of props that goes away together; prop() with a collider: put(name,x,z,opt,colliderRadius) */
export function put(name,x,z,o={},c=0){if(!hasMesh(name))return null;const m=prop(name,x,z,o);if(c)m.colH=G.level.addCol(x,z,c);return m}
export const unput=m=>{if(!m)return;if(m.colH)G.level.rmCol(m.colH);m.removeFromParent()};
export {rmThing,prop,S,G,save};
