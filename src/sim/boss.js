// Boss arenas: build, intro, victory, soul. Boss foes live in data/bosses.js with rank:'boss', `phases` and a `title`.
import {G} from './game.js';
import {S,save} from '../core/state.js';
import {REG} from '../data/regions.js';
import {FOE} from '../data/foes.js';
import {BIOME,dress,layoutOf,moodOf} from '../world/biomes.js';
import {genPath,genHalls} from '../world/gen.js';
import {loadPacks} from '../gfx/assets.js';
import {stage} from '../gfx/stage.js';
import * as fx from '../gfx/fx.js';
import {TEX} from '../gfx/fx.js';
import {loadLevel,placePlayer,finishArea,THING,BASE_PACKS,packsFor,seal,unseal,addThing,rmThing,prop} from './area.js';
import {emit,on,dist,rng,TAU,R} from '../core/util.js';
import {sfx} from '../core/audio.js';
/* camera shot on a point for t seconds while the world waits; resolves after */
export const cine=(o,t=2.2)=>new Promise(r=>{G.scripted=true;stage.c.cine={in:.7,d:9,pitch:.35,...o};G.later(t,()=>{if(stage.c.cine)stage.c.cine.out=1;G.scripted=false;r()})});
export async function enterBoss(r,o={}){const reg=REG[r],id=reg.boss,b=BIOME[reg.bossBiome||reg.biome];emit('loading',1,reg.arenaN||reg.n);await loadPacks([...new Set([...BASE_PACKS,...b.packs,'k_dung',...packsFor([id,...(FOE[id].adds||[])])])]);const seed=(S.made%9973)*7+r;G.area={r,boss:1,reg,lv:reg.lv+6+(o.lvAdd||0),n:reg.arenaN||'Boss arena',sub:reg.n,kind:'boss',seed,enc:[]};G.mod=o.mod||{};G.safe=false;
 const ha=reg.bossGen==='halls';const L=loadLevel(()=>dress((ha?genHalls:genPath)(seed,{rooms:2,sides:0,r0:5,rEnd:12.5,islands:0,wobble:.12,gap:[4,6],...layoutOf(b,'boss',reg.arena)}),b,'boss'),reg.bossMood||moodOf(b,'boss'),b);S.area={r,boss:1};S.wp[r+'.b']=1;placePlayer(L.start.x,L.start.z);THING.brazier({x:L.start.x+2.4,z:L.start.z-.6});const X=L.exit;
 const B=G.spawn(id,X.x,X.z-(X.rz||X.r)*.35,{lv:G.area.lv,ang:0});B.home=null;B.invul=1;let st=0;
 G.area.tick=dt=>{if(st===0&&dist(G.P,X)<(X.rz||X.r)*.86){st=1;seal(X);fx.shake(.5);emit('bossIntro',B);G.later(2.6,()=>{B.invul=0});sfx('roar',B);const an=FOE[id].introA;if(an)B.A.shot(an,{dur:2});cine({x:B.x,y:B.height*.55,z:B.z,d:4.5+B.height*2.1,yaw:.35,spin:-.12},2.6).then(()=>{B.awake=true;B.invul=0;B.think=.6;emit('boss',B)})}
  if(st===1&&!B.alive){st=2;unseal();emit('boss',null);S.st.bosses++;G.slow(1.2,.25);fx.shake(1);for(const f of[...G.foes])f.die({devour:1});G.later(2.6,()=>soul(r,B,X))}};
 const gr=S.flags.gr?.[r]||0;if(gr>1){const n=Math.min(4,gr-1);G.P.buff('grudge',1e6,{more_dmg:8*n,hpPct:8*n},{icon:'burning-embers',name:'Grudge'});G.P.hp=G.P.maxHp;G.later(1.6,()=>emit('toast',`The ember remembers this fight: +${8*n}% damage and Life`,'#ffb060'))}
 finishArea();save();return B}
on('playerDied',()=>{const A=G.area;if(A?.kind==='boss'){const g=S.flags.gr||(S.flags.gr={});g[A.r]=(g[A.r]||0)+1}});on('bossDead',(B,r)=>{if(S.flags.gr)delete S.flags.gr[r];if(G.P.buffs.grudge)G.P.unbuff('grudge')});on('area',A=>{if(A.kind!=='boss'&&G.P?.buffs.grudge)G.P.unbuff('grudge')});
function soul(r,B,X){const x=B.x,z=B.z;emit('bossDead',B,r);if(S.seen['soul'+r]){return wayOut(r,X)}const t=addThing({x,z,r:2.6,label:'Claim the soul',icon:'soul-vessel',known:1,use(){rmThing(t);emit('soulChoice',r,()=>{S.seen['soul'+r]=1;S.cleared=Math.max(S.cleared,r+1);save();wayOut(r,X)})}});t.update=dt=>{const y=G.level.height(x,z)+1.5+Math.sin(G.time*2)*.15;fx.im(x,y,z,2.8,TEX.glow,0xff7a2a,.9,1.6);fx.im(x,y,z,1.6,TEX.magic2,0xffd08a,1,1.6,G.time);fx.im(x,y,z,.9,TEX.star,0xffffff,1,2,-G.time*2);if(Math.random()<dt*40){const a=R(0,TAU);fx.burst({x:x+Math.sin(a)*2,y:R(.2,2.6),z:z+Math.cos(a)*2,n:1,tex:TEX.glow,c:[0xffc060,0xff3a00],s:[.25,.03],life:[.4,.8],spd:[2,3],up:[0,.6],dir:a+Math.PI,arc:.2,k:2})}fx.pillar(x,z,0xff7a2a,9,.7,.8)}}
function wayOut(r,X){THING.gate({x:X.x,z:X.z-(X.rz||X.r)*.62,label:'Return to Cinderhold',go:()=>emit('go',{town:1})})}
