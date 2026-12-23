// The Endless Spire: a tower of small floors that never ends. Pick a card, clear the floor, climb or leave with the spoils.
//   emit('spire')                          opens the entry sheet (continue / from the bottom / from a checkpoint)
//   emit('go',{fn:()=>enterSpire(1)})      starts a run on that floor straight away
// Tells the world: 'spireFloor'(n) 'spireClear'(n) 'spireEnd'({floor,died}). Best floor cleared: S.spire.best. A run in progress is kept in S.spire.run.
// G.area.kind is 'spire' and G.area.r is -1, so listeners of 'area' that look up a region should check kind first.
import {G} from './game.js';
import {S,save} from '../core/state.js';
import {REG} from '../data/regions.js';
import {FOE,FOEMOD} from '../data/foes.js';
import {CARD,SHAPE,orbit} from '../data/spire.js';
import {BIOME,dress,layoutOf,moodOf} from '../world/biomes.js';
import {Level} from '../world/level.js';
import {genPath,genHalls} from '../world/gen.js';
import {loadPacks} from '../gfx/assets.js';
import {stage} from '../gfx/stage.js';
import * as fx from '../gfx/fx.js';
import {TEX} from '../gfx/fx.js';
import {ENC,THING,BASE_PACKS,packsFor,loadLevel,placePlayer,finishArea,elite,seal,unseal} from './area.js';
import {cine} from './boss.js';
import {genItem,potMax} from './loot.js';
import {chooseCard,runOver,entry} from '../ui/spire.js';
import {emit,on,dist,rng,R,RI,TAU,chance,pick,wpick,clamp,fbm,smooth,lerp,shuffle} from '../core/util.js';
import {sfx} from '../core/audio.js';
let run=null,busy=false;
/* ---- what a floor is made of ---- */
export const spireLv=f=>Math.round((S.cleared>=6?42:Math.max(1,S.lv-2))+f*1.2);
export const isBoss=f=>f%5===0;
const known=o=>Object.fromEntries(Object.entries(o||{}).filter(([k])=>FOE[k]));
const REGS=()=>REG.map((g,r)=>({g,r,areas:g.areas.map(a=>known(a.foes)).filter(t=>Object.keys(t).length)})).filter(o=>o.areas.length);
/* a floor hangs over nothing: past the rim the ground falls away and only what stands on the rim is kept */
const hang=(b,a)=>({...b,arena:null,surf:null,mood:{...moodOf(b,a),fog:0x0c0a16,near:21,far:50},moods:null,plan(L){b.plan&&b.plan(L);if(L.pools)L.pools=[]},   // no water or lava planes: they would float in the void
 hf:(x,z,d,L)=>{const h=b.hf?b.hf(x,z,Math.max(d,0),L):0;return d<-1?h-smooth(1,3,-d)*12-Math.max(0,-d-3)*1.4:h},
 paint(L){const p=b.paint(L);return(x,z,d,h,s)=>{const c=p(x,z,Math.max(d,-.4),h,s);if(d>-.9)return c;const k=smooth(.9,5.5,-d);return[lerp(c[0]*.8,5,k),lerp(c[1]*.76,4,k),lerp(c[2]*.86,9,k),(c[3]||0)*(1-k)]}},
 deco(L,rnd){b.deco(L,rnd);for(const f of (L.pf||new Map()).values())f.list=f.list.filter(i=>L.D(i.x,i.z)>-1.1);L.lights=L.lights.filter(l=>L.D(l.x,l.z)>-1.1||(stage.lights.delete(l),false))}});
function floorLevel(seed,s){const rnd=rng(seed),W=48,H=56,L=new Level(W,H),cx=W/2,cz=H/2,sx=rnd()*99;L.rnd=rnd;
 for(let z=6;z<H-6;z++)for(let x=6;x<W-6;x++){const X=x+.5-cx,Z=z+.5-cz;if(s.f(X,Z,(fbm(x*.15+sx,z*.15,3)-.5)*2))L.walk[z*W+x]=1}
 L.finish();const room={x:cx,z:cz,r:s.r,kind:'exit',i:0,main:1,shape:'round',a:0,y:0};L.rooms=[room];L.isles=[];L.bridges=[];L.gorge=()=>0;L.lift=()=>0;L.gen='path';let a=6,b=H-6;while(L.D(cx,a)<1.9&&a<cz)a+=.5;while(L.D(cx,b)<2.2&&b>cz)b-=.5;L.start={x:cx,z:b};L.gateAt={x:cx,z:a};L.exit=room;
 L.path=[];for(let t=0;t<=1;t+=.04)L.path.push({x:cx,z:lerp(b,a,t),a:Math.PI,w:2,t,seg:0});L.ways=[{a:room,b:room,P:L.path,w:2,main:1}];L.pathD=(x,z)=>Math.abs(x-cx)+Math.max(0,a-z,z-b);return L}
/* ---- cards ---- */
function applyCards(){const P=G.P;strip();let loot=0;for(const id in run.cards){const c=CARD[id],n=run.cards[id];if(!c)continue;P.buffs['sp_'+id]={t:Infinity,T:1,n,s:{...(c.s||{}),...(c.mx?{mx:c.mx}:{})}};if(c.loot)loot+=c.loot*n}
 const k=Object.values(run.cards).reduce((a,b)=>a+b,0);run.loot=loot;if(loot)P.buffs.sp_loot={t:Infinity,T:1,n:1,s:{mf:loot*2}};if(k)P.buffs.sp_all={t:Infinity,T:1,n:k,icon:'stone-tower'};P.recalc()}
const strip=()=>{const P=G.P;if(!P)return;for(const k in P.buffs)if(k.startsWith('sp_'))delete P.buffs[k];P.recalc()};
function offer(){const free=Object.keys(CARD).filter(k=>(run.cards[k]||0)<(CARD[k].max||1)&&!(run.last||[]).includes(k)),b=shuffle(free.filter(k=>!CARD[k].loot)),p=shuffle(free.filter(k=>CARD[k].loot));const l=b.slice(0,3);if(p.length&&chance(run.floor<2?.35:.75))l[2]=p[0];run.last=l;return l.filter(Boolean)}
async function draft(times){for(let i=0;i<times;i++){const id=await chooseCard(run,offer(),i===0&&run.gold>0?()=>leave():null,times>1?times-i:0);if(!id||!run)return;run.cards[id]=(run.cards[id]||0)+1;applyCards();modFloor()}
 run.picked=run.floor;save();begin()}
function modFloor(){const m=G.mod;m.loot=1+run.loot/100;for(const id in run.cards)CARD[id].mod?.(m,run.cards[id])}
/* ---- a floor ---- */
export async function enterSpire(floor=1,o={}){if(busy)return;busy=true;try{return await build1(floor,o)}finally{busy=false}}
async function build1(floor,o){floor=Math.max(1,floor|0);if(!run||o.fresh||floor!==run.floor+1&&!o.keep){run=o.run||{floor,cards:{},gold:0,items:0,loot:0,from:floor}}run.floor=floor;S.spire.run=run;
 const boss=isBoss(floor),rs=REGS(),rnd=rng(floor*7919+(S.made%9973)+RI(0,1e6)),A={r:-1,a:floor,kind:'spire',lv:spireLv(floor),n:'Floor '+floor,run,enc:[],redo:()=>end(true),reg:{n:'The Endless Spire'},seed:rnd.RI(1,1e6)};
 let b,build,ids,bossId,mood;if(boss){const l=REG.map((g,r)=>({g,r})).filter(q=>FOE[q.g.boss]&&BIOME[q.g.bossBiome||q.g.biome]),q=l[(floor/5-1)%l.length],g=q.g;bossId=g.boss;b=BIOME[g.bossBiome||g.biome];mood=g.bossMood;ids=[bossId,...(FOE[bossId].adds||[])];A.sub=g.arenaN||g.n;build=()=>dress((g.bossGen==='halls'?genHalls:genPath)(A.seed,{rooms:2,sides:0,r0:5,rEnd:12.5,islands:0,wobble:.12,gap:[4,6],...layoutOf(b,'boss',g.arena)}),b,'boss');mood=mood||moodOf(b,'boss')}
 else{const l=rs.filter(q=>q.r!==run.reg),q=pick(l.length?l:rs),q2=pick(rs);run.reg=q.r;b=BIOME[q.g.biome]||BIOME.ashen;A.foes={...pick(q.areas)};if(floor>2&&q2!==q)for(const [k,v] of Object.entries(pick(q2.areas)))A.foes[k]=(A.foes[k]||0)+v*.5;A.elite=q.g.elite.filter(k=>FOE[k]);if(!A.elite.length)A.elite=['hknight'];ids=[...Object.keys(A.foes),...A.elite,...[...Object.keys(A.foes),...A.elite].flatMap(k=>FOE[k].adds||[])];
  const sh=pick(Object.keys(SHAPE).filter(k=>k!==run.shape));run.shape=sh;A.sub=pick(['The tower remembers ','A piece of ','What is left of '])+(q.g.n.replace(/^The /,'the '));const halls=q.g.bossGen==='halls'&&b!==BIOME.ashen;const ai=RI(0,2),hb=halls?b:hang(b,ai);mood=halls?moodOf(b,ai):hb.mood;build=()=>halls?dress(genHalls(A.seed,{...layoutOf(b,ai),rooms:2,sides:0,forks:0,r0:6,rEnd:12}),b,ai):dress(floorLevel(A.seed,SHAPE[sh]),hb,ai)}
 emit('loading',1,'Floor '+floor);await loadPacks([...new Set([...BASE_PACKS,...(b.packs||[]),'k_dung',...packsFor(ids)])]);G.area=A;G.mod={};G.safe=false;
 const L=loadLevel(build,mood,b),g=L.gateAt||{x:L.exit.x,z:L.exit.z-(L.exit.rz||L.exit.r)*.62};placePlayer(L.start.x,L.start.z);applyCards();modFloor();const P=G.P;if(P.form>0)P.endForm();P.stun=0;P.st={};if(run.cards.well){P.hp=P.maxHp;P.mp=P.s.maxMp;S.pots=Math.max(S.pots,potMax())}else if(floor>run.from){P.hp=Math.min(P.maxHp,P.hp+P.maxHp*.25)}
 const climb=(x,z,locked)=>A.gate=THING.gate({x,z,label:'Climb to floor '+(floor+1),locked,go:()=>emit('go',{fn:()=>enterSpire(floor+1)})});
 A.open=()=>{const X=L.exit;let z=X.z-(X.rz||X.r)*.62;while(L.D(X.x,z)<2&&z<X.z)z+=.5;climb(X.x,z)};if(!boss)climb(g.x,g.z,'This floor is not finished');
 const e=A.exit={type:'spire',room:L.exit,foes:[],st:'wait',boss:bossId};A.enc.push(e);if(boss){THING.brazier({x:L.start.x+2.4,z:L.start.z-.6});e.B=G.spawn(bossId,L.exit.x,L.exit.z-(L.exit.rz||L.exit.r)*.35,{lv:A.lv,ang:0});e.B.home=null;e.B.invul=1;e.B.maxHp=e.B.hp*=.6/(FOE[bossId].hp||1)}
 A.tick=dt=>{orbit(dt);if(Math.random()<dt*16){const a=R(0,TAU),d=R(6,15),x=P.x+Math.sin(a)*d,z=P.z-3+Math.cos(a)*d;if(L.D(x,z)<-1.5)fx.burst({x,y:R(3,9),z,n:1,tex:TEX.glow,c:[0xffa050,0x6a2030],s:[.16,.02],life:[2,3.6],spd:[.1,.5],up:[1,2.4],rad:.5})}};
 finishArea();emit('spireFloor',floor);save();if(run.picked===floor)begin();else draft(run.picked?1:Math.min(4,1+Math.floor((floor-1)/5)));return A}
const begin=()=>{const e=G.area?.exit;if(e&&e.st==='wait')e.st='idle'};
/* ---- the fight ---- */
const spot=()=>{const L=G.level,P=G.P;let s;for(let i=0;i<60;i++){s=L.spot(Math.random,1.3);const d=dist(s,P);if(d>4.2&&d<15)return s}return s};
function wave(e){const A=G.area,f=A.a,last=e.wave===e.max-1;e.wave++;const n=Math.min(9,RI(3,4)+Math.floor(f/6)+(run.cards.crowd||0)*2),id=chance(.3)?wpick(A.foes):null,l=[];for(let i=0;i<n;i++)l.push([id&&chance(.6)?id:wpick(A.foes),{}]);if(l.length&&chance(.25+f*.02))l[0][1]={rank:'magic',mods:[pick(Object.keys(FOEMOD))]};
 let k=last?(f%5===4?1:0)+(run.cards.toll||0)+(f>10&&chance(.4)?1:0):0;e.due=l.length+k;const put=fn=>{if(e.st==='done'||!run)return;fn();e.due--};l.forEach(([id,o],i)=>G.later(.12*i,()=>put(()=>{const s=spot();e.foes.push(G.spawn(id,s.x,s.z,{awake:1,rise:1,grp:0,...o}))})));for(let i=0;i<k;i++)G.later(.4+i*.5,()=>put(()=>e.foes.push(elite(e.room,pick(A.elite),{at:spot(),awake:1,rise:1}))));sfx('ambush');fx.shake(.25)}
ENC.spire={start(){},update(e,dt){if(e.st==='wait')return;const P=G.P,A=G.area;
 if(e.boss){const B=e.B,X=e.room;if(e.st==='idle'&&dist(P,X)<(X.rz||X.r)*.86){e.st='on';seal(X);fx.shake(.5);emit('bossIntro',B);sfx('roar',B);const an=FOE[e.boss].introA;if(an)B.A.shot(an,{dur:1.6});cine({x:B.x,y:B.height*.55,z:B.z,d:4.5+B.height*2.1,yaw:.35,spin:-.12},1.7).then(()=>{B.awake=true;B.invul=0;B.think=.5;emit('boss',B)})}
  else if(e.st==='on'&&!B.alive){unseal();emit('boss',null);S.st.bosses++;G.slow(1,.25);fx.shake(1);for(const f of[...G.foes])f.die({devour:1});clear(e)}return}
 if(e.st==='idle'){e.st='on';e.wave=0;e.t=.7;e.max=1+(A.a%5>1)+(A.a%5===3)+(A.a>12&&chance(.5));return}
 if(e.t>0){e.t-=dt;if(e.t<=0)wave(e);return}
 if(e.due>0)return;const n=e.foes.filter(f=>f.alive).length;if(e.wave<e.max){if(n<=1+(A.a>10))e.t=.6}else if(!n)clear(e)}};
function clear(e){e.st='done';const A=G.area,f=A.a,P=G.P,L=G.level,k=1+run.loot/100;run.gold=Math.round(run.gold+(60+A.lv*9)*(isBoss(f)?4:1)*(1+f*.06)*k);if(isBoss(f)||chance(.12*k))run.items++;if(e.boss)A.open();S.spire.best=Math.max(S.spire.best||0,f);if(S.pots<potMax()&&chance(.6))S.pots++;
 const g=A.gate,s=L.D(g.x,g.z+4.5)>1?{x:g.x,z:g.z+4.5}:L.spot(Math.random,1.5,P.x,P.z,4);G.later(e.boss?2.4:.5,()=>{THING.chest({x:s.x,z:s.z,rich:isBoss(f)||f%5===4||chance(.25*k),fall:1});fx.ring({x:s.x,z:s.z,r:6,c:0xffc86a,t:.8});const w=[[-5.6,.8],[5.6,.8],[-6,4],[6,4],[-5,7],[5,7],[-6,10],[6,10],[-4.6,13],[4.6,13]].map(([a,b])=>({x:g.x+a,z:g.z+b})).find(q=>L.D(q.x,q.z)>1.5);if(w)THING.gate({x:w.x,z:w.z,label:'Leave with the spoils',go:()=>leave()})});
 emit('spireClear',f);emit('toast','Spoils so far: '+run.gold.toLocaleString('en')+' gold'+(run.items?', '+run.items+(run.items>1?' treasures':' treasure'):''),'#ffc86a');save()}
/* ---- the end of a run ---- */
function pay(r,died){const gold=Math.round(r.gold*(died?.5:1)),items=[];S.gold+=gold;if(!died)for(let i=0;i<r.items&&S.bag.length<40;i++){const it=genItem({lv:Math.min(100,spireLv(r.floor)),mf:260+r.floor*12+r.loot*2,rar:i===0&&r.floor>=5&&chance(Math.min(.8,.2+r.floor*.02))?4:undefined});S.bag.push(it);items.push(it)}return{gold,items}}
function end(died){const r=run;if(!r)return emit('go',{town:1});run=null;S.spire.run=null;strip();const p=pay(r,died);save();emit('spireEnd',{floor:r.floor,died:!!died});runOver(r,{died,...p,best:S.spire.best||0},()=>emit('go',{town:1}))}
const leave=()=>{sfx('gateOpen',G.P);end(false)};
/* walking out some other way (map, menu) counts as leaving */
on('area',A=>{if(run&&A.kind!=='spire'){const r=run;run=null;S.spire.run=null;strip();const p=pay(r,false);emit('spireEnd',{floor:r.floor});emit('toast','You left the Spire with '+p.gold.toLocaleString('en')+' gold','#ffc86a');save()}});
/* ---- the door ---- */
export const checkpoint=()=>Math.floor((S.spire.best||0)/5)*5+1;
export function openSpire(){const go=(f,o)=>emit('go',{fn:()=>enterSpire(f,o)});entry({best:S.spire.best||0,run:S.spire.run,from:checkpoint(),lv:spireLv},{resume(){const r=S.spire.run;run=null;go(r.floor,{run:r,fresh:1})},start(f){run=null;go(f,{fresh:1})}})}
on('spire',f=>typeof f==='number'?emit('go',{fn:()=>enterSpire(f,{fresh:1})}):openSpire());
