// Areas: builds a level, fills it with encounters and things to touch, and runs the area's logic.
// Registries other files can extend: ENC (encounter types), THING (interactable builders), ONAREA (functions called after an area is built).
import {G} from './game.js';
import {S,save} from '../core/state.js';
import {Foe} from './foe.js';
import {Player} from './player.js';
import {FOE,FOEMOD} from '../data/foes.js';
import {REG} from '../data/regions.js';
import {BIOME,dress,layoutOf,moodOf} from '../world/biomes.js';
import {genPath,genHalls} from '../world/gen.js';
import {loadPacks,geo,hasMesh} from '../gfx/assets.js';
import {stage,setMood,addLight,dropLight} from '../gfx/stage.js';
import {propMat,T} from '../gfx/mat.js';
import * as fx from '../gfx/fx.js';
import {TEX} from '../gfx/fx.js';
import {drop,genItem,chestLoot} from './loot.js';
import {rng,dist,R,RI,chance,pick,wpick,emit,TAU,clamp,angTo,shuffle} from '../core/util.js';
import {sfx,setEar} from '../core/audio.js';
import {hook} from './mech.js';
let pm;export const prop=(n,x,z,o={})=>{const m=new T.Mesh(geo(n,o.paint?.key||'',o.paint?.fn),pm||(pm=propMat({fade:0})));m.position.set(x,G.level.height(x,z)+(o.y||0),z);m.rotation.set(o.rx||0,o.ry||0,o.rz||0);typeof o.s==='object'?m.scale.set(...o.s):m.scale.setScalar(o.s||1);m.castShadow=o.cast!==false;m.receiveShadow=true;G.level.group.add(m);return m};
export const packsFor=ids=>[...new Set(ids.flatMap(id=>{const f=FOE[id];return f?[f.pack,...(f.packs||[])].filter(Boolean):[]}))];
export const BASE_PACKS=['rig_m','rig_l','ch_hero','k_weap','k_prop','k_forest','k_grave'];
/* ---- spawning ---- */
G.spawn=(id,x,z,o={})=>{const f=new Foe(id,o.lv||G.area.lv,o);f.owner=o.owner;f.noLoot=o.noLoot;if(o.rise&&G.area?.kind==='area'&&(G.area.risen=(G.area.risen||0)+1)>70)f.noLoot=1;f.ang=o.ang??R(0,TAU);f.home={x,z};f.at(x,z);G.foes.push(f);if(!f.elite&&!f.boss&&!f.band)f.A.root.traverse(m=>{if(m.isMesh&&m!==f.A.mesh)m.castShadow=false});   // weapons in hand cast none
 if(o.rise){f.lockT=.9;f.think=R(.6,1.2);const u=f.A.mat.u;let t=0;const T0=.7;f.A.shot(f.A.has('Spawn_Ground')?'Spawn_Ground':f.idleN,{dur:.9});const up=()=>{t+=G.sdt||.016;u.uDis.value=Math.max(0,1-t/T0);if(t<T0&&f.alive)G.later(0,up)};up();fx.ring({x,z,r:1.8,c:0xff6a2a,t:.5});fx.burst({x,y:.2,z,n:10,tex:[TEX.smoke,TEX.dirt],c:[0x7a5a50,0x201818],s:[.5,1.1],life:[.4,.8],spd:[.5,2.5],up:[.5,2],add:0,a:.6})}return f};
const freeSpot=(m,rad)=>G.level.spot(Math.random,1,m.x,m.z,(m.rx?Math.min(m.rx,m.rz):m.r)*rad);
export function spawnPack(room,table,n,o={}){const id=o.id||wpick(table),l=[];for(let i=0;i<n;i++){const k=o.mix&&i&&chance(.45)?wpick(table):id;const s=freeSpot(room,o.rad||.7);const magic=o.magic&&i===0;l.push(G.spawn(k,s.x,s.z,{grp:o.grp??room.i,rank:magic?'magic':undefined,mods:magic?[pick(Object.keys(FOEMOD))]:[],...o.f}))}return l}
export const elite=(room,id,o={})=>{const n=G.area.lv>=22?3:G.area.lv>=8?2:1;const s=o.at||freeSpot(room,.3);return G.spawn(id,s.x,s.z,{rank:'elite',mods:shuffle(Object.keys(FOEMOD)).slice(0,n),grp:room.i,...o})};
/* ---- encounters: ENC.id={start(e), update(e,dt), done?} e={room,type,st:'idle'|'on'|'done',foes:[]} ---- */
export const ENC={
 pack:{start(e){e.foes=spawnPack(e.room,e.t,RI(3,G.area.lv>7?5:4),{mix:1,magic:chance(.35)});e.st='on'},update(e){if(!e.foes.some(f=>f.alive))e.st='done'}},
 ambush:{start(){},update(e){if(e.st==='idle'&&dist(G.P,e.room)<e.room.r*.55){e.st='on';e.wave=0;e.max=G.area.lv>10?3:2;seal(e.room);emit('ambush');sfx('ambush');next(e)}else if(e.st==='on'){if(!e.wait&&e.foes.filter(f=>f.alive).length<=(e.wave<e.max?1:0)){if(e.wave<e.max){e.wait=1;G.later(.7,()=>{e.wait=0;next(e)})}else if(!e.foes.some(f=>f.alive)){e.st='done';unseal();reward(e.room)}}}}},
 guard:{start(e){e.foes=[elite(e.room,pick(e.el)),...spawnPack(e.room,e.t,RI(2,3),{mix:1})];e.st='on'},update(e){if(!e.foes.some(f=>f.alive))e.st='done'}}};
function next(e){e.wave++;const n=RI(3,4);emit('surge',e,n+1);   // data/swarms.js adds the crowd
 for(let i=0;i<n;i++)G.later(i*.12,()=>{const s=freeSpot(e.room,.75);if(dist(s,G.P)<2.5){s.x+=3}const last=e.wave===e.max&&i===0;e.foes.push(G.spawn(wpick(e.t),s.x,s.z,{awake:1,rise:1,rank:last?'magic':undefined,mods:last?[pick(Object.keys(FOEMOD))]:[]}))})}
/* thorn walls that close a room */
let wall=null;
export function seal(room){unseal();const L=G.level,r=(room.rx?Math.max(room.rx,room.rz):room.r)*1.12,l=[],n=Math.round(r*TAU/1.1);for(let i=0;i<n;i++){const a=i/n*TAU,x=room.x+Math.sin(a)*r,z=room.z+Math.cos(a)*r;if(L.D(x,z)<-.2)continue;const m=prop(G.biome.wallProp||'Rock_3_'+'ABCDEFGH'[i%8],x,z,{s:.01,ry:i*2.1,y:-.2});const c=L.addCol(x,z,.75);l.push({m,c,s:R(1.1,1.7),x,z})}wall={l,t:0,room,li:addLight({x:room.x,z:room.z,y:3,c:0xff3a1a,i:3.5,r:room.r*1.6})};fx.shake(.4)}
export function unseal(){if(!wall)return;const w=wall;wall=null;dropLight(w.li);for(const q of w.l){G.level.rmCol(q.c);q.m.removeFromParent();if(chance(.5))fx.burst({x:q.x,y:.4,z:q.z,n:3,tex:TEX.dirt,c:[0x8a7a70,0x302a28],s:[.5,.9],life:[.4,.7],spd:[1,3],up:[1,3],grav:9,add:0})}sfx('unseal');fx.shake(.3)}
const reward=room=>{const s=freeSpot(room,.2);THING.chest({x:s.x,z:s.z,rich:1,fall:1})};
/* ---- things: {x,z,r,label,use(),auto,update(dt),hide} ---- */
export const addThing=o=>{const t={r:1.9,...o};G.things.push(t);if(o.col)t.colH=G.level.addCol(o.x,o.z,o.col);return t};
export const rmThing=t=>{if(G.act===t){G.act=null;emit('act',null)}const i=G.things.indexOf(t);if(i>=0)G.things.splice(i,1);if(t.colH)G.level.rmCol(t.colH);if(t.m)t.m.removeFromParent();if(t.li)dropLight(t.li)};
export const THING={
 chest({x,z,rich,key,fall}){if(key&&S.seen[key])return;const m=prop(rich?'chest_gold':'chest',x,z,{s:1.25,ry:R(-.4,.4)});const t=addThing({x,z,m,col:.7,label:'Open',icon:'chest',use(){rmThing(t);if(key)S.seen[key]=1;sfx('chest',t);fx.boom(x,z,1.6,'holy',{sh:.2,sc:0});const lv=G.area.lv;for(let i=0;i<RI(4,7);i++)drop({x,z,gold:Math.round((6+lv*2.4)*R(.8,1.5))});chestLoot(x,z,rich);if(chance(.5))drop({x,z,pot:1});emit('chest',rich)}});t.update=()=>{if(chance(.05))fx.burst({x,y:1,z,n:1,tex:TEX.star,c:[0xfff0b0,0xffb030],s:[.35,.05],life:[.5,.9],spd:[.1,.5],up:[.3,1],rad:.6})};if(fall){let y=7,v=0;const up=()=>{v+=24*(G.sdt||.016);y-=v*(G.sdt||.016);if(y<=0){m.position.y=G.level.height(x,z);fx.boom(x,z,2,'holy',{sh:.4,sc:0});sfx('slam',t)}else{m.position.y=G.level.height(x,z)+y;G.later(0,up)}};up()}return t},
 brazier({x,z}){prop('pillar',x,z,{s:[.9,.45,.9]});const t=addThing({x,z,col:.8,r:2.3,label:'Rest',icon:'campfire',use(){const P=G.P;P.hp=P.maxHp;P.mp=P.s.maxMp;S.pots=Math.max(S.pots,3+(S.flags.potUp||0));P.levelFx&&sfx('rest');fx.ring({x,z,r:5,c:0xff8a2a,t:.7});emit('rest',t);save()}});t.li=addLight({x,z,y:2.4,c:0xff8a2a,i:11,r:9,pri:.5});t.update=dt=>{if(Math.random()<dt*34)fx.burst({x,y:1.5,z,n:1,tex:[TEX.flame,TEX.fire],c:[0xffd060,0xff3a00],s:[.95,.15],life:[.4,.8],spd:[0,.4],up:[1,2.4],rad:.25,drag:.6,k:1.4});if(Math.random()<dt*6)fx.burst({x,y:1.8,z,n:1,tex:TEX.glow,c:[0xffc060,0xff4000],s:[.12,.02],life:[1,1.9],spd:[.2,.8],up:[1.2,2.6],k:2.4,drag:.4})};return t},
 gate({x,z,label='Onward',go,locked}){const m=prop(G.biome.gate||'arch',x,z,{s:1.7});const t=addThing({x,z:z+.2,r:2.1,label,icon:'gate',locked,use(){if(t.locked)return emit('toast',t.locked);sfx('gate');go()}});G.level.addCol(x-1.9,z,.6);G.level.addCol(x+1.9,z,.6);t.li=addLight({x,z,y:1.8,c:0xff8a3a,i:0,r:9});let a=0;t.update=dt=>{a+=((t.locked?0:1)-a)*dt*2;t.li.i=9*a;const y=G.level.height(x,z);if(a>.02){fx.im(x,y+1.7,z,3.4,TEX.twirl2,0xff6a1a,a*.9,1.2,-G.time*1.4);fx.im(x,y+1.7,z,3,TEX.magic,0xffc060,a*.5,1,G.time*.5);if(Math.random()<dt*20*a)fx.burst({x:x+R(-1,1),y:R(.5,2.6),z,n:1,tex:TEX.glow,c:[0xffd080,0xff5010],s:[.2,.02],life:[.5,1],spd:[.2,.8],up:[.3,1.2],k:2})}};return t}};
/* ---- area life cycle ---- */
export const ONAREA=[],ONTICK=[];                               // ONTICK: fn(dt), every step while a level is up
export const areaKey=(r,a)=>r+'.'+a;
let busy=null;
export function loadLevel(build,mood,biome){if(G.level)G.level.dispose();G.clear();fx.clearFx();G.biome=biome;const L=build();G.level=L;stage.scene.add(L.group);setMood(mood||biome.mood);fx.setGround((x,z)=>L.height(x,z));return L}
export async function enterArea(r,a,o={}){const reg=REG[r],A=reg.areas[a],b=BIOME[A.biome||reg.biome];emit('loading',1,A.n);await loadPacks([...new Set([...BASE_PACKS,...b.packs,'k_dung',...packsFor([...Object.keys(A.foes||{}),...(A.elite||reg.elite||[]),...(A.extra||[]),...Object.keys(A.swarm||{})])])]);
 const seed=o.seed??((S.made%99991)*31+r*977+a*131);G.area={r,a,reg,A,lv:Math.round(reg.lv+a*2+(o.lvAdd||0)),n:A.n,kind:'area',seed,enc:[]};G.mod=o.mod||{};G.safe=false;
 const L=loadLevel(()=>dress((A.gen==='halls'?genHalls:genPath)(seed,layoutOf(b,a,A.o)),b,a),A.mood||moodOf(b,a),b);S.area={r,a};S.wp[areaKey(r,a)]=1;placePlayer(L.start.x,L.start.z);
 THING.brazier({x:L.start.x+2.6,z:L.start.z-1.2});const rnd=rng(seed+5),els=A.elite||reg.elite;let fi=0;const fights=L.rooms.filter(m=>m.kind==='fight');
 for(const m of L.rooms){if(m.kind==='fight'){const ty=A.enc?wpick(A.enc,rnd):(fi++%3===1?'ambush':'pack');G.area.enc.push({room:m,type:ty,t:A.foes,el:els,st:'idle',foes:[]})}else if(m.kind==='exit')G.area.enc.push(G.area.exit={room:m,type:'guard',t:A.foes,el:els,st:'idle',foes:[]});else if(m.kind==='side'){const k='c'+r+'.'+a+'.'+m.i;if(chance(.5))spawnPack(m,A.foes,RI(2,3));THING.chest({x:m.x,z:m.z,key:k,rich:rnd()<.3})}}
 for(const e of G.area.enc)ENC[e.type].start(e);
 // breakables
 for(const m of L.rooms)for(let i=rnd.RI(1,3);i--;){const s=L.spot(rnd,.7,m.x,m.z,m.r);if(L.D(s.x,s.z)<1.6&&L.D(s.x,s.z)>.7)crate(s.x,s.z,rnd)}
 const X=L.exit,last=a===reg.areas.length-1;const g=G.area.gate=THING.gate({x:X.x,z:X.z-X.r*.62,label:last?'Face the '+(reg.bossT||'boss'):'Onward',locked:'Something still guards this gate',go:()=>emit('go',last?{r,boss:1}:{r,a:a+1})});
 for(const f of ONAREA)f(G.area,L,rnd);finishArea();save()}
export function placePlayer(x,z){const P=G.P;if(!P||!P.A)G.P=new Player();else stage.scene.add(P.A.root);G.P.act=G.P.rush=null;G.P.fly=0;G.P.at(x,z);G.P.ang=Math.PI;stage.c.snap=1;setEar(G.P)}
export function finishArea(){G.level.cull(G.P.x,G.P.z);hook('enter',G.P);emit('area',G.area);emit('loading',0)}
/* ---- crates and pots ---- */
const crates=new Set();
export function crate(x,z,rnd=Math.random){const n=pick(G.biome.crates||['barrel_small','crate_small','box_small','barrel_large']);const c={x,z,m:prop(n,x,z,{s:1.05,ry:R(0,TAU)}),h:G.level.addCol(x,z,.55)};crates.add(c)}
G.smash=o=>{if(!crates.size)return;for(const c of crates){if(!c.m.parent){crates.delete(c);continue}const dx=c.x-o.x,dz=c.z-o.z,d=Math.hypot(dx,dz);if(o.shape==='line'?(()=>{const s=Math.sin(o.ang),k=Math.cos(o.ang),f=dx*s+dz*k;return f>0&&f<o.len&&Math.abs(dx*k-dz*s)<o.w/2+.5})():d<(o.r||0)+.5){crates.delete(c);c.m.removeFromParent();G.level.rmCol(c.h);fx.burst({x:c.x,y:.6,z:c.z,n:9,tex:[TEX.square,TEX.dirt],c:[0xb0805a,0x4a3020],s:[.4,.15],life:[.4,.8],spd:[2,6],up:[2,5],grav:15,add:0,spin:9});sfx('crate',c);if(chance(.45))drop({x:c.x,z:c.z,gold:Math.round((3+G.area.lv)*R(.6,1.6))});else if(chance(.07))drop({x:c.x,z:c.z,pot:1});else if(chance(.025))drop({x:c.x,z:c.z,item:genItem({lv:G.area.lv})})}}};
/* ---- per step ---- */
export function tickArea(dt){const P=G.P,A=G.area;G.level.cull(P.x,P.z);if(wall){wall.t+=dt;const k=Math.min(1,wall.t/.35),e=1-(1-k)**3;for(const q of wall.l)q.m.scale.setScalar(Math.max(.01,q.s*e))}
 for(const e of A.enc||[])if(e.st!=='done'){ENC[e.type].update(e,dt);if(e.st==='done'){emit('cleared',e);if(e===A.exit&&A.gate){A.gate.locked=null;sfx('gateOpen',A.gate);emit('toast','The way is open')}}}
 let n=null,nd=1e9;for(const t of G.things){if(t.update&&Math.abs(t.x-P.x)<22&&Math.abs(t.z-P.z)<30)t.update(dt);if(t.hide||!t.use)continue;const d=dist(t,P);if(d<t.r&&d<nd){nd=d;n=t}}if(G.act!==n){G.act=n;emit('act',n)}
 if(G.biome?.amb&&!G.safe)G.biome.amb(P,dt);if(A.tick)A.tick(dt);for(const f of ONTICK)f(dt)}
