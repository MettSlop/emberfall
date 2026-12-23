// Things in fight rooms that go off when struck: two per region. Whatever beats like an ember will blow; red ground shows where.
// They hurt everyone, foes far more. Strikes, skills, shots, heavy foe attacks, charging beasts, thrown bodies and other hazards all set them off.
// haz({id:{n, r: how close a blow must land, col: [collider radius,..] (0 = none), mesh, make(h), lit(h) it was struck, idle(h,dt), aim: metres of the preview arrow (it goes away from the blow),
//   rest: seconds until it can go off again (without it: once), warm:[[shape,material]] effects to compile early, place(room,put,rnd) sets one group into a room}})
// jolt(x,z,r,from) sets off whatever stands there; from = {x,z} the blow came from, or an angle, or nothing (the player). Returns how many.
// emit('hazard',{id,x,z,chain,hits,kills}) whenever one hits foes; chain = how many have gone off in this string so far.
import {T,propMat} from '../gfx/mat.js';
import {geo} from '../gfx/assets.js';
import {G,diff} from '../sim/game.js';
import {S} from '../core/state.js';
import {ONAREA,BASE_PACKS,addThing,rmThing} from '../sim/area.js';
import {hit,foeHit,inShape,addStatus,zone} from '../sim/combat.js';
import {foeDmg} from '../sim/foe.js';
import {SK} from '../sim/skills.js';
import {stage,addLight} from '../gfx/stage.js';
import * as fx from '../gfx/fx.js';
import {TEX,put,play,chips,licks,out,back,arc3,crawl,splat,slabs,hands} from '../gfx/fx.js';
import {MAT} from '../gfx/spells3d.js';
import {HINT} from '../ui/tutorial.js';
import {hudEl} from '../ui/hud.js';
import {R,TAU,clamp,lerp,dist,angTo,angDiff,chance,on,emit,sat,shuffle} from '../core/util.js';
import {sfx} from '../core/audio.js';
const X3=T;let blown=0;export const HAZ={};export const haz=o=>{for(const k in o)HAZ[k]={id:k,r:.7,...o[k]}};
BASE_PACKS.push('hz');
const RED=0xff3018,EMBER=0xffa040,dir=(p,a,d)=>({x:p.x+Math.sin(a)*d,z:p.z+Math.cos(a)*d}),H=(x,z)=>G.level.height(x,z);
MAT.powder={...MAT.smoke,c:[0xffffff,0xdcebff,0x8fb2e6,0x46608f].map(c=>new T.Color(c)),k:.8,amp:.36,fq:1.5,al:.9};
MAT.earth={...MAT.powder,c:[0xd8b89a,0x9a7a64,0x5a443c,0x2a1e1e].map(c=>new T.Color(c)),al:.95};
/* ===================== the ember look: vertex alpha below .5 = cracks that beat, above = the surface glows ===================== */
function hotMat(){const m=propMat({fade:1}),f=m.onBeforeCompile;m.u={uHeat:{value:1}};
 m.onBeforeCompile=s=>{f(s);s.uniforms.uHeat=m.u.uHeat;s.fragmentShader=s.fragmentShader.replace('uniform vec3 uFocus;','uniform vec3 uFocus;uniform float uHeat;').replace('vColor.rgb*(1.-.85*vColor.a)','vColor.rgb*(1.-.85*smoothstep(.49,.56,vColor.a))')
  .replace('totalEmissiveRadiance+=vColor.rgb*vColor.a*uEmisK;',`{float sg=smoothstep(.49,.56,vColor.a),cm=(1.-sg)*min(1.,vColor.a*2.1);totalEmissiveRadiance+=vColor.rgb*vColor.a*uEmisK*sg*(.35+.65*uHeat);
   if(cm>.02){vec3 q=vSP*2.3;q+=.35*n3(q*2.3);float a=abs(n3(q)-.5),b=abs(n3(q*2.2+7.)-.5),w=(.03+.04*min(uHeat,1.6))*(.35+.65*cm);float k=smoothstep(w,w*.25,a)+.55*smoothstep(w,.0,b)*smoothstep(.2,.04,a);k*=smoothstep(.0,.25,cm);
    totalEmissiveRadiance+=mix(vec3(1.,.2,.02),vec3(1.,.62,.22),min(1.,k*k*.7*uHeat))*min(k,1.2)*uHeat*1.7;}}`)};
 m.customProgramCacheKey=()=>'haz';return m}
/* two quick beats and a pause: nothing else in the game glows in this rhythm */
const beat=t=>{const q=t%1.5,b=(c,w)=>Math.exp(-(((q-c)/w)**2));return b(.12,.09)+.65*b(.42,.11)};
const piece=(h,n,o={})=>{const m=new T.Mesh(geo(n),h.mat);m.position.set(o.x??h.x,H(o.x??h.x,o.z??h.z)+(o.y||0),o.z??h.z);m.rotation.order='YXZ';m.rotation.y=o.ry??h.ry;m.scale.setScalar(o.s||1);m.castShadow=o.cast!==false;m.receiveShadow=true;G.level.group.add(m);h.parts.push(m);return m};
const lose=(h,m)=>{m.removeFromParent();const i=h.parts.indexOf(m);if(i>=0)h.parts.splice(i,1)};
/* ===================== the world of them ===================== */
let L=[],home=null;const mine=()=>home===G.level?L:[];
/* simulation steps for t seconds; pictures use fx.play instead, which runs once per frame */
const run=(t,fn,end)=>zone({x:0,z:0,r:.1,t,every:1e9,decal:0,light:0,team:'f',fx:(z,dt)=>fn(Math.min(1,z.age/t),z.age,dt,z),onEnd:end});
export function stand(id,x,z,o={}){if(home!==G.level){for(const h of L)h.mat.dispose();const my=home=G.level,l=L=[];fx.track({up:dt=>{if(my!==G.level)return true;for(const h of l)draw(h,dt)}})}
 const d=HAZ[id],h={id,d,x,z,ry:R(0,TAU),st:'idle',t:0,heat:.5,ph:R(0,1.5),parts:[],cols:[],ch:null,off:0,jig:0,...o};h.mat=hotMat();if(d.make)d.make(h);else h.m=piece(h,d.mesh);
 if(d.col!==0)for(const c of h.colAt||[[0,0,d.col||.55]])h.cols.push(G.level.addCol(x+c[0],z+c[1],c[2]));h.th=addThing({x,z,hz:h,update:dt=>tick(h,dt)});L.push(h);for(const [a,b]of d.warm||[])put(a,b,x,H(x,z)-40,z,.01);return h}
const uncol=h=>{for(const c of h.cols)G.level.rmCol(c);h.cols=[]};
const gone=(h,t=0)=>{uncol(h);h.st='gone';const f=()=>{for(const m of h.parts)m.removeFromParent();h.parts=[];h.mat.dispose();const i=L.indexOf(h);if(i>=0)L.splice(i,1);rmThing(h.th)};t?G.later(t,f):f()};
/* it has gone off and cools down until it can do so again */
const cool=h=>{h.st='rest';h.t=0};
function tick(h,dt){h.t+=dt;if(h.st==='rest'&&h.t>=h.d.rest){h.st='idle';fx.ring({x:h.x,z:h.z,r:1.6,c:EMBER,t:.5});sfx('ignite',h,.5)}
 if(h.d.idle)h.d.idle(h,dt);if(h.st!=='idle')return;
 for(const f of G.foes)if(f.alive&&f.cur&&f.cur.go&&f.cur.go.hit&&dist(f,h)<f.r+h.d.r+.35){set(h,f.cur.ang);return}}   // a charging beast runs right into it
function draw(h,dt){const near=dist(h,G.P);if(near>24)return;const b=beat(G.time+h.ph),lit=h.st==='lit',want=lit?(h.d.hot||1.75)+.55*Math.sin(G.time*38):h.st==='idle'?.55+.95*b:h.st==='rest'?.12+.3*sat(h.t/h.d.rest):.25;h.heat+=(want-h.heat)*Math.min(1,dt*(lit?9:14));h.mat.u.uHeat.value=h.heat;
 if(h.d.draw)h.d.draw(h,dt);if(h.jig!==0&&h.m&&!h.d.free){h.jig=Math.max(0,h.jig-dt*2.5);const j=lit?.05:h.jig*.05;h.m.position.x=h.x+R(-j,j);h.m.position.z=h.z+R(-j,j)}if(h.st!=='idle')return;
 const p=h.at||h,y=H(p.x,p.z),s=(h.d.ring||2.5)*(1+.1*b);fx.im(p.x,y+.07,p.z,s,TEX.ring,EMBER,.22+.5*b,1.25,0,1,1,0);fx.im(p.x,y+.06,p.z,s*1.5,TEX.glow,0xff7a20,.12+.26*b,1,0,1);if(Math.random()<dt*3.4)fx.burst({x:p.x,y:.4,z:p.z,n:1,tex:TEX.glow,c:[0xffd080,0xff4a10],s:[.13,.02],life:[.9,1.7],spd:[.1,.4],up:[.9,1.9],rad:.7,k:2.2,drag:.5});
 // you stand beside it and foes are near: show where a blow would send it
 if(h.d.aim&&near<3.1&&near>.3&&G.foes.some(f=>f.alive&&f.awake&&dist(f,h)<13)){const a=angTo(G.P,h),n=5;for(let i=0;i<n;i++){const k=((i/n+G.time*.55)%1),q=dir(h,a,1.1+k*(h.d.aim-1.1));fx.im(q.x,H(q.x,q.z)+.12,q.z,1.9,TEX.slash,0xffc860,.95*Math.sin(k*Math.PI),1.7,Math.PI-a,1,.8,0)}}}
/* ===================== setting them off ===================== */
const FAIR=()=>G.mod?.wind||1;
export function set(h,from,ch){if(h.st!=='idle')return false;const P=G.P,s=typeof from==='number'?null:from||P;h.ang=s?angTo(dist(s,h)<.4?P:s,h):from;h.st='lit';h.t=0;h.jig=1;blown=1;h.ch=ch||{n:0,kills:0,hits:0,t:G.time};h.no=++h.ch.n;h.quick=h.no>1?.6:1;
 if(h.no>1)fx.num(h.x,3.1,h.z,'Chain '+h.no,{c:0xffc860,size:20+Math.min(12,h.no*2),t:.9});h.d.lit(h);return true}
export function jolt(x,z,r=1,from,ch){let n=0;for(const h of [...mine()])if(h.st==='idle'&&dist(h.at||h,{x,z})<r+h.d.r&&set(h,from,ch))n++;return n}
/* everything the player breaks crates with comes through here */
const smash0=G.smash;G.smash=o=>{smash0(o);const l=mine();if(!l.length||G.safe)return;for(const h of [...l])if(h.st==='idle'){const p=h.at||h;if(Math.abs(p.x-o.x)<20&&inShape({...o,r:o.r||0},{x:p.x,z:p.z,r:h.d.r}))set(h,o.shape==='line'?o.ang:dist(o,G.P)<3.4||(o.r||0)<.9?G.P:o)}};
/* heavy blows of foes (combat.js foeHit calls this) */
G.struck=(src,o)=>{if(o.hz||!src||o.kb===0||o.shape==='direct'||!mine().length)return;if(!(o.heavy||o.leap||src.elite||src.boss||o.r>=2.4))return;for(const h of [...L])if(h.st==='idle'){const p=h.at||h;if(inShape(o,{x:p.x,z:p.z,r:h.d.r*.7}))set(h,o.shape==='line'?o.ang:src)}};
/* skills that deal their blows one by one never ask G.smash: whatever you unleash right in front of one counts */
on('cast',id=>{const sk=SK[id],P=G.P;if(!sk||!sk.tags||!mine().length||!sk.tags.some(t=>/melee|area|proj|chain/.test(t)))return;G.later(.22,()=>{for(const h of [...mine()])if(h.st==='idle'&&dist(h.at||h,P)<2.3+h.d.r&&Math.abs(angDiff(P.ang,angTo(P,h.at||h)))<1.1)set(h,P)})});
/* ===================== what they do to you and to them =====================
 blast(h,{shape as for area(), k: share of an ordinary foe's Life, d: harm to you in plain foe blows, el, st:{id:strength} on you, kb, stun, lift: metres into the air, seen, skip, on(f)}) */
const RANK={normal:1,magic:.72,elite:.27,champ:.2,boss:.04};
export function blast(h,o){const el=o.el||'phys';let hits=0,kills=0;const ch=h.ch||{n:1,kills:0,hits:0};
 for(const f of [...G.foes]){if(!f.alive||f.invul||f===o.skip||o.seen&&o.seen.has(f)||!inShape(o,f))continue;o.seen&&o.seen.add(f);hits++;const a=o.dirA??(o.shape==='line'||o.arc?o.ang:Math.atan2(f.x-o.x,f.z-o.z)),res=clamp(f.res?.[el]||0,0,.7);
  if(!f.boss&&f.cur&&o.k>.1)f.cancel();if(f.shell>0&&o.k>=.3)for(let i=0;i<3&&f.shell>0;i++)f.onHit({m:2,ang:a});hit(f,{m:0,flat:f.maxHp*o.k*(RANK[f.rank]??1)*R(.93,1.07)/(1-res*.8),el,tags:['area'],proc:1,crit:false,kb:o.kb??2.4,stag:(o.stag??8*Math.min(1,o.k*2))/.3,ang:a,src:{x:o.x,z:o.z},quiet:o.quiet});
  if(!f.alive){kills++;f.dk=Math.max(f.dk||0,(o.fling??11)/f.mass);if(o.lift)f.fly=Math.max(f.fly||0,o.lift*.8)}else if(!f.boss&&!(f.faltering>0)){f.stun=Math.max(f.stun,(o.stun??.55)*(f.elite?.45:1));if(o.lift&&!f.fly)toss(f,o.lift*(f.elite?.4:1))}if(o.on)o.on(f,a)}
 if(o.d){let tg;if(o.seen){tg=[G.P,...G.allies].filter(p=>p.alive&&!o.seen.has(p)&&inShape(o,p)&&!(p.iframe>0));for(const p of tg)o.seen.add(p)}foeHit(null,{...o,hz:1,cap:Math.min(.3,.13+.12*o.d),dmg:foeDmg(G.area.lv)*2.3*diff().dmg*(G.mod?.foeDmg||1)*o.d,el,kb:o.kb??2.4},tg)}
 ch.kills+=kills;ch.hits+=hits;if(ch.kills>=3&&!ch.slow){ch.slow=1;G.slow(.45,.28);fx.shake(.3)}else if(kills)G.hitstop(.05);
 smash0({x:o.x,z:o.z,r:o.r||1,shape:o.shape,ang:o.ang,len:o.len,w:o.w});if(o.jolt!==0)for(const q of [...mine()])if(q!==h&&q.st==='idle'){const p=q.at||q;if(inShape(o,{x:p.x,z:p.z,r:q.d.r}))G.later(.04+dist(p,o)*.018,()=>set(q,o.dirA??(o.shape==='line'||o.arc?o.ang:{x:o.x,z:o.z}),ch))}
 if(hits)emit('hazard',{id:h.id,x:o.x,z:o.z,chain:ch.n,hits,kills});return hits}
const toss=(f,h,t=.62)=>{const b=f.d.fly||0;f.stun=Math.max(f.stun,t+.25);run(t,k=>{if(f.alive&&f.A){f.fly=b+4*h*k*(1-k)}},()=>{if(f.alive){f.fly=b;fx.burst({x:f.x,y:.1,z:f.z,n:5,tex:TEX.smoke,c:[0x9a8a80,0x302828],s:[.4,1],life:[.3,.6],spd:[1,2.5],up:[.2,.8],add:0,a:.45})}})};
/* the red warning; lasts as long as the fuse */
const warn=(h,t,o)=>h.tl=fx.tele({x:h.x,z:h.z,t,c:RED,...o});
const M4=new T.Matrix4(),Q=new X3.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),V3=new X3.Vector3(),S3=new X3.Vector3();
const smoke=(x,z,n,r,c=[0x4a3c38,0x120c0c],o={})=>fx.burst({x,y:.5,z,n,tex:[TEX.smoke,TEX.smoke2],c,s:[r*.4,r*1.1],life:[.8,1.7],spd:[r*.3,r*.9],up:[.8,2.4],add:0,a:.45,spin:.5,...o});
const sparks=(x,y,z,n,o={})=>fx.burst({x,y,z,n,tex:TEX.glow,c:[0xffe0a0,0xff4a10],s:[.17,.02],life:[.5,1.3],spd:[2,8],up:[2,9],grav:9,drag:1.6,k:2.6,stretch:1,bounce:.4,...o});
/* ===================== where they may stand ===================== */
const clear=(x,z,m=1.5,gap=3)=>{const l=G.level;if(l.D(x,z)<m)return false;const p={x,z};if(l.resolve(p,.95)&&Math.hypot(p.x-x,p.z-z)>.03)return false;if(Math.hypot(x-l.start.x,z-l.start.z)<7)return false;for(const t of G.things)if(Math.hypot(t.x-x,t.z-z)<(t.hz?gap:2.6))return false;return true};
const rad=m=>m.rx?Math.min(m.rx,m.rz):m.r;
/* the best of many tries around (x,z), between a and b metres away: open, off the road, not at a wall */
function spot(rnd,m,a,b,o={}){let q=null,qs=-1e9;for(let i=0;i<70;i++){const g=o.at?rnd()*TAU:o.g!==undefined?o.g+rnd.R(-.5,.5):rnd()*TAU,d=rnd.R(a,b),c=o.at||m,x=c.x+Math.sin(g)*d,z=c.z+Math.cos(g)*d;if(!clear(x,z,o.m||1.5,o.gap||3))continue;if(o.los&&!G.level.los(c.x,c.z,x,z,.5))continue;if(Math.hypot(x-m.x,z-m.z)>rad(m)*1.05)continue;const s=Math.min(1.6,G.level.pathD(x,z))*(o.road??1)+rnd()*.8;if(s>qs){qs=s;q={x,z}}}return q}
/* a place at the rim, looking across the room; mostly on the far side, where it faces the camera */
function rim(rnd,m,w,inset){let q=null,qs=-1e9;const l=G.level;for(let i=0;i<40;i++){const g=rnd()*TAU;if(Math.cos(g)>.35)continue;let d=1.5;while(d<20&&l.D(m.x+Math.sin(g)*d,m.z+Math.cos(g)*d)>inset)d+=.25;const x=m.x+Math.sin(g)*d,z=m.z+Math.cos(g)*d;if(d<4||l.pathD(x,z)<w*.5+1.2||!clear(x,z,inset*.8,4))continue;const a=angTo({x,z},m);let ok=true;for(const s of[-1,1])if(l.D(x+Math.cos(a)*s*w*.5+Math.sin(a)*1.2,z-Math.sin(a)*s*w*.5+Math.cos(a)*1.2)<.3)ok=false;if(!ok)continue;const s=-Math.cos(g)*1.2+d*.1+rnd()*1.4;if(s>qs){qs=s;q={x,z,a}}}return q}
/* open ground ahead, in metres */
const reach=(x,z,a,max)=>{let d=1;while(d<max&&G.level.D(x+Math.sin(a)*d,z+Math.cos(a)*d)>-.4)d+=.5;return d};
/* ===================== 1 Ashen Woods ===================== */
haz({
 // a stump full of burning sap. They grow in strings, and one lights the next
 gall:{n:'Sap gall',mesh:'hz_gall',col:.6,r:.75,warm:[['fx_blast','fire'],['fx_crown','fire'],['gl_chip','fire']],
  place(m,put,rnd){let p=spot(rnd,m,rad(m)*.25,rad(m)*.7);if(!p)return;put(p);let g=rnd()*TAU;for(let i=0;i<(rad(m)>8.5?4:3);i++){let q=null;for(let k=0;k<26&&!q;k++){const a=g+rnd.R(-1.1,1.1)*(1+k*.1),d=rnd.R(3,3.7),c=dir(p,a,d);if(clear(c.x,c.z,1.2,2.9)&&Math.hypot(c.x-m.x,c.z-m.z)<rad(m)*1.1){q=c;g=a}}if(!q)break;put(q);p=q}},
  draw(h){const k=h.st==='lit'?sat(h.t/h.T):0;h.m.scale.set(1+k*.35,1+k*.22+(h.st==='lit'?.05*Math.sin(h.t*50):.02*beat(G.time+h.ph)),1+k*.35)},
  lit(h){const T=h.T=(h.no>1?.42:.85)*FAIR(),r=3.1;warn(h,T,{r});sfx('fuse',h);sfx('hiss',h,.8,1.2);run(T,(k,a,dt)=>{if(Math.random()<dt*50)sparks(h.x,1.2,h.z,1,{spd:[1,4],up:[2,6],life:[.3,.6]})},()=>{const {x,z}=h;gone(h);
    fx.boom(x,z,r,'fire',{sh:.5});sfx('boomBig',h);chips('gl_chip','fire',x,z,{n:9,s:[.16,.32],spd:[3,8],up:[4,9],al:1,g:17,life:[.6,1.1],heat:.6});sparks(x,.8,z,14);blast(h,{x,z,r,k:.62,d:1.15,el:'fire',kb:3,st:{burn:1}});
    const n=R(0,TAU);licks(7,2.4,i=>{const q=dir({x,z},n+i*2.4,R(.2,1.7));return q},{h:[.4,.95]});let c=0;run(2.4,(k,a,dt)=>{c+=dt;if(c>.5){c=0;blast(h,{x,z,r:1.8,k:.05,d:.12,el:'fire',kb:0,quiet:1,stun:0,jolt:0})}})})}},
 // burnt nearly through: it falls away from the blow, and takes the next one with it
 widow:{n:'Burnt pine',mesh:'hz_tree',col:.5,r:.7,aim:7,ring:2.8,free:1,warm:[['rk_slab0','rock'],['fx_blast','earth']],
  place(m,put,rnd){const p=spot(rnd,m,rad(m)*.2,rad(m)*.75,{m:1.7});if(!p)return;put(p);const q=spot(rnd,m,3.4,5.6,{at:p,m:1.7});if(q)put(q)},
  draw(h){if(h.st==='idle'){const w=.012*Math.sin(G.time*1.1+h.ph*4);h.m.rotation.set(w,h.ry,w*.7)}},
  lit(h){const T=(h.no>1?.72:.95)*FAIR(),len=7.2,w=2.3,a=h.ang,q0=new X3.Quaternion().setFromEuler(h.m.rotation),ax=new X3.Vector3(Math.cos(a),0,-Math.sin(a)),q=new X3.Quaternion();warn(h,T,{shape:'line',ang:a,len,w});sfx('wood',h,1.2,.7);sfx('crack',h,1.1,.7);sparks(h.x,.5,h.z,10,{spd:[1,4],up:[1,5]});smoke(h.x,h.z,3,1);
   run(T,(k,t)=>{h.m.quaternion.setFromAxisAngle(ax,1.5*(.06*Math.min(1,k*4)+.94*k**3.2)).multiply(q0);if(k>.45&&!h.cr){h.cr=1;sfx('wood',h,1.3,.55)}},()=>{uncol(h);h.st='spent';h.jig=0;h.m.position.y+=.12;piece(h,'hz_stump',{ry:h.ry});
    blast(h,{x:h.x,z:h.z,shape:'line',ang:a,len,w,k:1.05,d:1.8,kb:2,stun:1.1,stag:11,fling:7});fx.shake(.85);G.hitstop(.07);sfx('slam',h,1.3,.8);sfx('crash',h);sfx('boom',dir(h,a,4),.6,.7);
    for(let i=1;i<=6;i++){const p=dir(h,a,i*1.15);fx.burst({x:p.x,y:.2,z:p.z,n:5,tex:[TEX.smoke,TEX.dirt],c:[0x8a7466,0x2a2020],s:[.5,1.5],life:[.5,1.1],spd:[1.5,4.5],up:[.4,2],add:0,a:.55,dir:a+(i&1?1.57:-1.57),arc:1.4});sparks(p.x,.4,p.z,5,{spd:[1,6],up:[2,7]});if(i%2)fx.ring({x:p.x,z:p.z,r:2.2,c:0xff9a50,t:.4})}
    {const o={x:h.x,z:h.z},l=Array.from({length:9},(_,i)=>({...dir(o,a,.8+i*.72),s:R(0,1),r:R(.75,1.15),w:R(-1,1),d:i*.012}));play(1.05,(k,t)=>{for(const p of l){const u=out(sat((t-p.d)*3));if(u<=0)continue;for(const q of[-1,1])put('fx_blast','earth',p.x+Math.cos(a)*q*u*1.5,H(p.x,p.z)+.35+u*.5,p.z-Math.sin(a)*q*u*1.5,p.r*(.5+u),p.r*(.4+u*.6),p.r*(.5+u),p.w*t,p.s*6,0,.12+k**.8*.88,p.s+q*.2,0)}})}
    fx.decal({x:dir(h,a,3.6).x,z:dir(h,a,3.6).z,r:3.4,tex:TEX.scorch,c:0x040203,a:.55,t:7});chips('rk_slab*','rock',dir(h,a,4).x,dir(h,a,4).z,{n:10,s:[.12,.26],spd:[2,6],up:[3,7],rad:2,heat:.4});const f=dir(h,a,6);fx.flash(f.x,f.z,0xff8a3a,10,9,.5);licks(9,3.4,i=>{const p=dir(h,a,1+i*.62);return{x:p.x+R(-.25,.25),z:p.z+R(-.25,.25)}},{h:[.4,1]});
    G.later(4.2,()=>{const y=h.m.position.y;run(1.6,k=>{h.m.position.y=y-k*1.1},()=>lose(h,h.m))})})}}
});
/* ===================== 2 Howling Pass ===================== */
haz({
 // ice grown around an ember: bursts in a fan away from the blow and freezes what it finds
 fang:{n:'Ember ice',mesh:'hz_fang',col:.75,r:.85,aim:6,ring:3,warm:[['ic_clus0','ice'],['ic_clus1','ice'],['ic_clus2','ice'],['ic_shard','ice'],['ic_splash','ice'],['dome','shell_ice']],
  place(m,put,rnd){for(let i=0;i<(rad(m)>8.5?3:2);i++){const p=spot(rnd,m,rad(m)*.3,rad(m)*.75,{gap:5});if(p)put(p)}},
  lit(h){const T=(h.no>1?.4:.6)*FAIR(),r=6.6,arc=1.25,a=h.ang;warn(h,T,{shape:'cone',ang:a,r,arc});sfx('crack',h,1,1.2);sfx('ignite',h,.8);G.later(T,()=>{const {x,z}=h;gone(h);
    blast(h,{x,z,r,arc,ang:a,k:.42,d:1.2,el:'frost',kb:2.6,stun:.4,st:{chill:1},on:f=>{if(f.alive&&!f.boss)addStatus(f,'freeze',f.elite?1.2:2.4,0,G.P)}});
    sfx('shatter',h,1.2,.8);sfx('freeze',h,1.2,.7);sfx('boom',h,.6,1.3);fx.shake(.55);fx.flash(x,z,0x9fdcff,14,9,.4);fx.flash(dir(h,a,3).x,dir(h,a,3).z,0x7fc4ff,10,9,.5);fx.ring({x,z,r:2.6,c:0x9fe0ff,t:.35});sparks(x,1,z,12);
    chips('ic_shard','ice',x,z,{n:22,s:[.22,.6],spd:[7,17],up:[1.5,6],dir:a,arc:arc*1.05,y:.9,al:1,life:[.6,1.1],g:13,heat:.5});
    const l=[];for(let d=1.2,i=0;d<r-.2;d+=1.25)for(let k=-1;k<=1;k+=2/Math.max(1,Math.round(d*.52)))l.push({...dir({x,z},a+k*arc*.43+R(-.05,.05),d+R(-.2,.2)),w:d*.022,h:(.5+d*.16)*R(.8,1.2),a:a+R(-.3,.3),i:i++%3,s:R(0,1)});
    play(2.3,(k,t)=>{const e=clamp((t-1.6)/.6,0,1);for(const p of l){if(t<p.w)continue;const g=back((t-p.w)/.12);put('ic_clus'+p.i,'ice',p.x,H(p.x,p.z)-.1,p.z,p.h*1.55*g,p.h*2.3*g,p.h*1.55*g,.55,p.a,0,e,p.s,.7*(1-out(t*3)))}});play(.3,k=>put('dome','shell_ice',x,H(x,z),z,2.6*out(k),1.8*out(k),2.6*out(k),0,a,0,k*k,.3));
    fx.burst({x,y:.6,z,n:16,tex:[TEX.smoke,TEX.smoke2],c:[0xe8f6ff,0x6a94c0],s:[.7,2],life:[.5,1.2],spd:[4,11],up:[.3,1.6],dir:a,arc,add:0,a:.4})})}},
 // a snowfield on a few logs. Everything in its way is carried along
 dam:{n:'Snow dam',col:1,r:1.5,ring:4.2,warm:[['fx_blast','powder'],['fx_wave','powder'],['ic_clus0','ice']],
  make(h){h.ry=h.a;h.m=piece(h,'hz_dam');h.at=dir(h,h.a,.5);const c=Math.cos(h.a),s=Math.sin(h.a);h.colAt=[-1.7,-.6,.6,1.7].map(k=>[c*k-s*.4,-s*k-c*.4,.85])},
  place(m,put,rnd){const p=rim(rnd,m,5,1.2);if(p)put(p,{a:p.a})},
  lit(h){const a=h.a,T=1.15*FAIR(),w=5.4,len=reach(h.x,h.z,a,17),v=12.5,s=Math.sin(a),c=Math.cos(a);warn(h,T+.1,{shape:'line',ang:a,len,w,x:h.at.x,z:h.at.z});sfx('quake',h);sfx('wood',h,1.3,.6);sfx('crack',h,1.2,.6);fx.shake(.35);
   run(T,(k,t,dt)=>{fx.shake(dt*1.6);if(Math.random()<dt*26){const q=R(-2.3,2.3);fx.burst({x:h.x+c*q,y:R(.6,2),z:h.z-s*q,n:1,tex:TEX.smoke,c:[0xffffff,0x9ab4dc],s:[.4,1.2],life:[.4,.8],spd:[1,3],up:[0,1],dir:a,arc:1,add:0,a:.6})}},()=>{
    const o={x:h.x,z:h.z};uncol(h);h.st='spent';lose(h,h.m);h.m=null;sfx('tide',h,1.3,.75);sfx('boomBig',h,.9,.7);sfx('crash',h);chips('hz_log','metal',h.at.x,h.at.z,{n:12,s:[.7,1.15],spd:[4,10],up:[3,7],dir:a,arc:1.6,life:[.8,1.4]});
    const seen=new Set(),end=new Set(),ps=Array.from({length:9},(_,i)=>({u:(i/8-.5)*w,i,r:R(.95,1.35),s:R(0,1),l:R(-.35,.35),w:R(3,6)}));const T2=len/v;let q=0,g=0;
    run(T2,(k,t,dt)=>{q=t*v;const x=o.x+s*q,z=o.z+c*q;fx.shake(dt*2.6);blast(h,{x:o.x+s*Math.max(0,q-1.6),z:o.z+c*Math.max(0,q-1.6),shape:'line',ang:a,len:2.6,w,k:.5,d:1.35,el:'frost',kb:4,st:{chill:1},seen,stun:.9,quiet:1});g+=dt;
      for(const f of G.foes)if(seen.has(f)&&f.alive&&!f.boss&&!end.has(f)){const d=(f.x-o.x)*s+(f.z-o.z)*c;if(d<q+.6){const m=(q+.5-d)*(f.elite?.35:1);f.x+=s*m;f.z+=c*m;f.stun=Math.max(f.stun,.35);if(G.level.D(f.x,f.z)<f.r){end.add(f);G.level.resolve(f,f.r);wall(h,f,a)}}}
      if(g>.05){g=0;fx.burst({x,y:.8,z,n:5,tex:[TEX.smoke,TEX.smoke2],c:[0xffffff,0x8aa6d4],s:[1,2.8],life:[.6,1.3],spd:[1,4],up:[1.4,4],rad:w*.5,add:0,a:.6});chips('ic_clus0','powder',x,z,{n:2,s:[.2,.45],spd:[3,8],up:[4,8],dir:a,arc:1.4,rad:w*.4,life:[.6,1]})}},
     ()=>{const p={x:o.x+s*len,z:o.z+c*len};fx.shake(.6);sfx('slam',p,1.2,.7);fx.burst({x:p.x,y:.8,z:p.z,n:26,tex:[TEX.smoke,TEX.smoke2],c:[0xffffff,0x8aa6d4],s:[1,3.4],life:[.7,1.8],spd:[2,7],up:[2,7],rad:w*.4,add:0,a:.6});for(const f of G.foes)if(seen.has(f)&&f.alive)addStatus(f,'chill',4,0,G.P)});
    play(T2+.9,(k,t)=>{const q=Math.min(t,T2)*v,e=clamp((t-T2)/.9,0,1);for(const b of ps){const d=q+b.l-Math.abs(b.u)*.22,x=o.x+s*d+c*b.u,z=o.z+c*d-s*b.u,y=H(x,z),g=Math.min(1,.4+t*4)*b.r;put('fx_blast','powder',x,y+.95*g,z,1.5*g,1.75*g,1.4*g,t*b.w,a,0,e**.7,b.s,.1);const d2=d-1.7;if(d2>0&&b.i%2)put('fx_blast','powder',o.x+s*d2+c*b.u,y+.6*g,o.z+c*d2-s*b.u,1.7*g,1.25*g,1.6*g,t*b.w*.7,a,0,.25+e*.75,b.s+.4,0)}});
    for(let d=1.5;d<len;d+=2.6)G.later(d/v,()=>{const p=dir(o,a,d);fx.decal({x:p.x,z:p.z,r:3,tex:TEX.smoke,c:0xdcebff,a:.55,t:7})})})}}
});
const wall=(h,f,a)=>{const k=f.elite?.1:.34;hit(f,{m:0,flat:f.maxHp*k,el:'phys',tags:['area'],proc:1,crit:false,kb:0,stag:18,ang:a+Math.PI,src:{x:h.x,z:h.z}});if(f.alive)f.stun=Math.max(f.stun,f.elite?.6:1.3);fx.burst({x:f.x,y:.9,z:f.z,n:8,tex:TEX.dirt,c:[0xb0a8a0,0x3a3434],s:[.5,.2],life:[.3,.7],spd:[2,6],up:[1,5],grav:12,add:0});sfx('hitBig',f)};
/* ===================== 3 Bone Crypt ===================== */
haz({
 // it stuns with sound; right beneath it all is still. Every bell in earshot answers, and the third stroke breaks it
 bell:{n:'Grave bell',col:0,r:1,ring:3.4,rest:2.6,free:1,warm:[['dome','shell_storm'],['fx_blast','dust']],
  make(h){h.ry=(h.a??0)+R(-.25,.25);piece(h,'hz_bellf');h.m=piece(h,'hz_bell',{y:2.62});h.left=3;h.sw=0;h.sv=0;const c=Math.cos(h.ry),s=Math.sin(h.ry);h.colAt=[[c*1.05,-s*1.05,.4],[-c*1.05,s*1.05,.4]]},
  place(m,put,rnd){const p=spot(rnd,m,rad(m)*.35,rad(m)*.75,{m:1.6});if(!p)return;put(p);let b=null,bs=0;for(let i=0;i<14;i++){const q=spot(rnd,m,rad(m)*.2,rad(m)*.8,{m:1.6,gap:5});if(q&&dist(p,q)>bs&&dist(p,q)<12){bs=dist(p,q);b=q}}if(b)put(b)},
  draw(h,dt){if(!h.m||h.fall)return;h.sv+=(-h.sw*26-h.sv*1.1)*dt;h.sw+=h.sv*dt;h.m.rotation.x=h.sw},
  lit(h){const T=(h.no>1?.6:.7)*FAIR(),r0=2,r=5.8;h.sv=7.5*(chance(.5)?1:-1);h.left--;const last=h.left<=0;warn(h,T,{shape:'ring',r,r0});sfx('wood',h,.6,.8);
   G.later(T,()=>{const {x,z}=h,y=H(x,z);sfx('toll',h,1.1,last?.8:1);sfx('bell',h,.8,.7);fx.shake(.4);fx.flash(x,z,0xffd890,12,10,.6,2.4);for(let i=0;i<3;i++)G.later(i*.11,()=>fx.ring({x,z,r:r+.4,c:i?0xffb860:0xfff0c0,t:.75}));play(.5,k=>put('dome','shell_storm',x,y,z,r*out(k,2),r*.42*out(k,2),r*out(k,2),0,0,0,.15+k*k*.85,.4));
    const seen=new Set(),v=11;let j=0;run((r-r0)/v,(k,t)=>{const q=r0+t*v;blast(h,{x,z,shape:'ring',r:q+.5,r0:Math.max(r0,q-.9),k:.3,d:.65,el:'holy',kb:2.2,stun:1.7,seen,jolt:0});for(const n of [...mine()])if(n!==h&&n.id!=='bell'&&n.st==='idle'&&Math.abs(dist(n,h)-q)<.8)set(n,{x,z},h.ch);
      const n=22;for(let i=0;i<n;i++){const a=i/n*TAU+k,p=dir(h,a,q);if(G.level.D(p.x,p.z)>-.5)fx.im(p.x,H(p.x,p.z)+.15,p.z,1.9,TEX.glow,0xffd070,.55*(1-k*.6),1.3,-a,1,.4)}});
    for(const n of [...mine()])if(n!==h&&n.id==='bell'&&n.st==='idle'&&dist(n,h)<15)G.later(.42,()=>set(n,{x,z},h.ch));
    if(!last)return cool(h);h.fall=1;h.st='spent';fx.num(x,3.6,z,'It breaks',{c:0xffc870,size:19});warn(h,.8,{r:2.6});const y0=h.m.position.y;run(.8,(k,t)=>{h.m.rotation.z=Math.sin(t*40)*.06;if(k>.55)h.m.position.y=y0-(k-.55)/.45*((k-.55)/.45)*1.5},()=>{lose(h,h.m);h.m=null;uncol(h);const f=h.parts[0];blast(h,{x,z,r:2.8,k:.75,d:1.5,kb:4,stun:1});fx.boom(x,z,2.8,'phys',{sh:.7});fx.boom(x,z,2,'holy',{sh:0,sc:0});sfx('anvilHit',h);sfx('crash',h);sfx('toll',h,.8,.55);sparks(x,.6,z,16);chips('rk_slab*','mgold',x,z,{n:12,s:[.2,.45],spd:[3,8],up:[3,8]});
     if(f){const q=chance(.5)?1:-1,y=f.position.y;h.at=null;run(.7,k=>{f.rotation.x=q*1.5*k*k},()=>{fx.shake(.3);sfx('slam',h,.7);smoke(x,z,5,1,[0x8a7e78,0x2a2422]);G.later(3,()=>run(1.4,k=>{f.position.y=y-k*.9},()=>gone(h)))})}})})}},
 // a dead thing's ribcage, laid open on the floor. Strike the heart and get out: it closes
 ribs:{n:'Rib trap',col:.55,r:.9,ring:5.6,warm:[['hz_rib','metal'],['fx_blast','dust']],
  make(h){h.m=piece(h,'hz_heart');const n=h.N=11,im=h.im=new T.InstancedMesh(geo('hz_rib'),h.mat,n);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;h.k=0;h.sd=Array.from({length:n},()=>[R(-.08,.08),R(.88,1.1),R(-.1,.1)]);G.level.group.add(im);h.parts.push(im);h.pose=()=>{for(let i=0;i<n;i++){const a=h.ry+i/n*TAU+h.sd[i][0],p=dir(h,a,2.55),e=-1.12*(1-h.k)+.1*h.k+(h.k<.5?h.sd[i][2]:0);E.set(e,a+Math.PI,h.k*h.sd[i][2]);im.setMatrixAt(i,M4.compose(V3.set(p.x,H(p.x,p.z)+.02-(h.sink||0),p.z),Q.setFromEuler(E),S3.setScalar(h.sd[i][1]*(h.sc||1))))}im.instanceMatrix.needsUpdate=true};h.pose()},
  place(m,put,rnd){for(let i=0;i<30;i++){const p=spot(rnd,m,0,rad(m)*.55,{m:3.4,road:.3});if(!p)return;let ok=true;for(let k=0;k<10&&ok;k++){const q=dir(p,k/10*TAU,2.7),u={...q};if(G.level.D(q.x,q.z)<.8||G.level.resolve(u,.4)&&dist(u,q)>.05)ok=false}if(ok)return put(p)}},
  lit(h){const T=(h.no>1?.7:.9)*FAIR(),r=2.75;warn(h,T,{r});sfx('boneUp',h,1,.7);sfx('growl',h,.7,.6);run(T,(k,t)=>{h.k=-.05*Math.sin(t*46)*(.4+k)-(k>.7?(k-.7)*.35:0);h.pose()},()=>{const {x,z}=h;let q=0;const got=[];run(.11,k=>{h.k=k;h.pose()},()=>{h.k=1.06;h.pose();G.later(.05,()=>{if(h.im){h.k=1;h.pose()}});
     blast(h,{x,z,r,k:.55,d:1.6,kb:0,stun:2.5,stag:12,on:f=>{if(f.alive&&!f.boss&&!f.elite)got.push(f)}});sfx('bite',h,1.4,.6);sfx('clang',h,1,.6);sfx('slam',h,1,.9);fx.shake(.7);G.hitstop(.09);fx.flash(x,z,0xffb060,12,7,.35);
     for(let i=0;i<h.N;i++){const p=dir(h,h.ry+i/h.N*TAU,2.5);fx.burst({x:p.x,y:.2,z:p.z,n:3,tex:[TEX.smoke,TEX.dirt],c:[0xb0a48e,0x2c2622],s:[.4,1.1],life:[.4,.8],spd:[1,3],up:[.5,2],add:0,a:.55})}fx.slash({x,z,y:1.6,ang:0,r:2.6,arc:6,c:0xffe0b0,c2:0xffffff,t:.2});h.st='spent';
     run(2.3,(k,t,dt)=>{for(const f of got)if(f.alive){const d=dist(f,h);if(d>1.7){const a=angTo(h,f);f.x=x+Math.sin(a)*1.7;f.z=z+Math.cos(a)*1.7}}if(k>.8){h.k=1+.04*Math.sin(t*50);h.pose()}},()=>{h.sc=.001;h.pose();gone(h);blast(h,{x,z,r:3.3,k:.22,d:0,kb:3});sfx('crumble',h);sfx('boneDown',h);fx.shake(.35);chips('hz_rib','metal',x,z,{n:15,s:[.2,.5],spd:[2,7],up:[4,9],rad:2,y:1,life:[.9,1.5]});smoke(x,z,9,1.6,[0xb8ac98,0x2c2622]);sparks(x,.8,z,12)})})})}}
});
/* ===================== 4 Mirror Marsh ===================== */
const gas=(h,x,z)=>{const c={x,z,on:1};let g=0;const s=R(0,1),l=Array.from({length:5},(_,i)=>({...dir({x,z},i*2.4,i?1.3:0),s:R(0,1),r:R(1,1.5)}));play(3.6,(k,t)=>{if(!c.on)return;for(const p of l)put('fx_blast','fog',p.x+Math.sin(t+p.s*9)*.3,H(p.x,p.z)+.7,p.z,p.r*Math.min(1,.3+t*3),.75*p.r,p.r*Math.min(1,.3+t*3),0,p.s*6+t*.3,0,.3+k*.6,p.s)});run(3.6,(k,t,dt)=>{g+=dt;if(g>.5&&c.on){g=0;blast(h,{x,z,r:2.3,k:.025,d:.1,el:'poison',kb:0,stun:0,quiet:1,jolt:0})}})};
haz({
 // a bladder of marsh gas. A blow sends it off, and it bursts on whatever it meets
 pod:{n:'Gas pod',mesh:'hz_pod',col:.35,r:.8,aim:5.5,ring:2.2,free:1,warm:[['fx_blast','poison'],['fx_blast','fog'],['gl_splat','goo'],['gl_chip','goo'],['fx_crown','poison']],
  place(m,put,rnd){for(let i=0;i<(rad(m)>8?4:3);i++){const p=spot(rnd,m,rad(m)*.2,rad(m)*.8,{gap:4});if(p)put(p)}},
  draw(h){if(h.st==='idle'){const t=G.time+h.ph*3;h.m.rotation.x=.05*Math.sin(t*1.3);h.m.rotation.z=.05*Math.sin(t*1.7+1)}},
  lit(h){h.m.material=h.mat;const stalk=h.m;uncol(h);lose(h,stalk);h.m=piece(h,'hz_podb',{y:1.3});const r=3.2,big=h.no>1;let a=h.ang,v=big?5.5:10.5,x=h.x,z=h.z,over=0;sfx('swingBig',h,.8,1.3);sfx('die_slime',h,.7,1.4);splat(x,z,.6,{n:5,y:1.2,sheet:0});const T=1.9*FAIR();
   const t0=fx.tele({x,z,r,t:T,c:RED});const li=addLight({x,z,y:1.4,c:0xffa040,i:8,r:5,pri:1});
   const pop=()=>{if(over)return;over=1;t0.end();stage.lights.delete(li);gone(h);const p={x,z};fx.boom(x,z,r,'poison',{sh:.45});fx.boom(x,z,r*.6,'fire',{sh:.1,sc:0});sfx('boomBig',p,.9,1.1);sfx('poisonPop',p);blast(h,{x,z,r,k:.55,d:1.1,el:'poison',kb:3.4,st:{poison:1},on:f=>{if(f.alive)addStatus(f,'poison',5,f.maxHp*(f.boss?.0004:f.elite?.002:.007),G.P,3)}});licks(6,1.5,i=>dir(p,i*2.4,R(.3,2)),{mt:'poison',h:[.6,1.2]});gas(h,x,z)};
   run(T+.6,(k,t,dt)=>{if(over)return;v=Math.max(2.2,v*Math.exp(-1.5*dt));x+=Math.sin(a)*v*dt;z+=Math.cos(a)*v*dt;const p={x,z};if(G.level.resolve(p,.5)){const dx=p.x-x,dz=p.z-z,l=Math.hypot(dx,dz);x=p.x;z=p.z;if(l>1e-4){const nx=dx/l,nz=dz/l,vx=Math.sin(a),vz=Math.cos(a),d=vx*nx+vz*nz;if(d<0){a=Math.atan2(vx-2*d*nx,vz-2*d*nz);v*=.8;sfx('step_mud',p,1.5)}}}
     h.x=x;h.z=z;li.x=x;li.z=z;t0.set(x,z,0);const y=H(x,z)+1.25+.12*Math.sin(t*9),sq=1+.1*Math.sin(t*22)*Math.exp(-t);if(h.m){h.m.position.set(x,y,z);h.m.scale.set(sq*(1+k*.25),(2-sq)*(1+k*.25),sq*(1+k*.25));h.m.rotation.y+=dt*3}
     if(Math.random()<dt*30)fx.burst({x,y:1.2,z,n:1,tex:TEX.smoke,c:[0xa8d860,0x204018],s:[.3,.9],life:[.4,.8],spd:[.1,.5],up:[.2,.8],add:0,a:.5});if(t>.12&&G.foes.some(f=>f.alive&&!f.hidden&&dist(f,p)<f.r+.55)||t>=T-.02||t>.3&&mine().some(q=>q!==h&&q.st==='idle'&&dist(q.at||q,p)<q.d.r+.5))pop()},pop)}},
 // a splinter of the black mirror. Break it and something beneath pulls everyone down, then the glass comes up
 mirror:{n:'Black mirror',mesh:'hz_mirror',col:.8,r:.95,ring:3.2,warm:[['sh_vortex','dark'],['sh_hand','dark'],['ic_clus0','dice'],['ic_clus1','dice'],['ic_clus2','dice'],['ic_shard','dice'],['ic_splash','dice'],['dome','shell_dark']],
  make(h){h.ry=R(-.5,.5);h.m=piece(h,'hz_mirror')},place(m,put,rnd){const p=spot(rnd,m,rad(m)*.1,rad(m)*.55,{m:2.2,road:.5});if(p)put(p)},
  lit(h){const {x,z}=h,r=6.2,T=1.9*FAIR(),R2=2.9;gone(h);sfx('glass',h,1.4,.7);sfx('dread',h);sfx('inhale',h,.8,.7);fx.shake(.4);chips('ic_shard','dice',x,z,{n:16,s:[.2,.55],spd:[2,7],up:[3,8],y:1});fx.ring({x,z,r,c:0x9a5aff,t:.6});fx.decal({x,z,r:r*.8,tex:TEX.disc,c:0x04020a,a:.85,t:T+.7,fadeIn:.3});fx.decal({x,z,r:r*.95,tex:TEX.twirl2,c:0x7a3aff,add:1,a:.5,t:T+.3,spin:-5,fadeIn:.2});
   play(T+.1,(k,t)=>{const g=Math.min(1,t*4),y=H(x,z);put('sh_vortex','dark',x,y+.12,z,r*.62*g*(1-k*.35),1.4*g,r*.62*g*(1-k*.35),0,-t*4,0,.1+.3*k,.2)});hands(9,T*.8,i=>{const a=i*2.4,d=R(1.2,r*.8);return{...dir({x,z},a,d),a:a+Math.PI,wait:R(0,T*.35)}},{h:[1.1,1.9]});G.later(Math.max(0,T-1),()=>fx.tele({x,z,r:R2,t:Math.min(1,T),c:RED}));
   run(T,(k,t,dt)=>{const f0=(.35+.65*k);for(const f of G.foes)if(f.alive&&!f.boss){const d=dist(f,h);if(d<r+.6&&d>.5){const a=angTo(f,h),m=Math.min(d-.4,(4.6*f0+1.2)*dt*(f.elite?.45:1)*(d<R2?.7:1));f.x+=Math.sin(a)*m;f.z+=Math.cos(a)*m;G.level.resolve(f,f.r);if(!f.elite)f.stun=Math.max(f.stun,.12)}}
     const P=G.P,d=dist(P,h);if(d<r&&d>.4&&!(P.iframe>0)){const a=angTo(P,h),m=2.6*f0*dt;P.x+=Math.sin(a)*m;P.z+=Math.cos(a)*m;G.level.resolve(P,P.r)}for(const q of [...mine()])if(q.st==='idle'&&q.id==='pod'&&dist(q,h)<r)set(q,angTo(q,h),h.ch);
     if(Math.random()<dt*46){const a=R(0,TAU),q=dir(h,a,r*R(.7,1));fx.burst({x:q.x,y:R(.2,1),z:q.z,n:1,tex:TEX.glow,c:[0xd9b0ff,0x5a1aff],s:[.3,.04],life:[.4,.6],spd:[7,10],up:[0,.4],dir:a+Math.PI,arc:.3,drag:.2,k:1.6,stretch:1})}},()=>{
     blast(h,{x,z,r:R2+.3,k:.7,d:1.5,el:'shadow',kb:4.5,lift:1.6,stun:.8});fx.boom(x,z,R2,'shadow',{sh:.6});sfx('shatter',h,1.3,.6);sfx('boomBig',h,1,.8);fx.flash(x,z,0xb080ff,16,10,.45);const l=Array.from({length:17},(_,i)=>{const a=i*2.4,d=R2*Math.sqrt((i+.3)/17);return{...dir({x,z},a,d),a,l:d/R2,h:R(1.5,2.3)*(1.25-d/R2*.7),w:d*.03,i:i%3,s:R(0,1)}});
     play(1.7,(k,t)=>{const e=clamp((t-1.05)/.6,0,1);for(const p of l){if(t<p.w)continue;const g=back((t-p.w)/.12);put('ic_clus'+p.i,'dice',p.x,H(p.x,p.z)-.1,p.z,p.h*.6*g,p.h*1.25*g,p.h*.6*g,p.l*.7,p.a,0,e,p.s,.8*(1-out(t*3)))}});chips('ic_shard','dice',x,z,{n:18,s:[.2,.5],spd:[3,10],up:[5,11]})})}}
});
/* ===================== 5 Titan Steps ===================== */
haz({
 // three of them share one storm: strike one, and lightning stands between them all
 pylon:{n:'Storm pylon',mesh:'hz_pylon',col:.62,r:.85,ring:2.6,rest:9,warm:[['st_bolt0','bolt_frost'],['st_bolt1','bolt_frost'],['st_bolt2','bolt_frost']],
  make(h){h.ry=(h.a||0);h.m=piece(h,'hz_pylon')},
  place(m,put,rnd){const g=rnd()*TAU;let l=[];for(let t=0;t<14&&l.length<3;t++){l=[];for(let i=0;i<3;i++){let q=null;for(let k=0;k<10&&!q;k++){const p=dir(m,g+t*.5+i*TAU/3+rnd.R(-.3,.3),rad(m)*rnd.R(.5,.8));if(clear(p.x,p.z,1.2,3)&&l.every(o=>G.level.los(o.x,o.z,p.x,p.z,.3)&&dist(o,p)>4.5&&dist(o,p)<13.5))q=p}if(q)l.push(q)}}if(l.length>1)for(const p of l)put(p,{a:rnd()*TAU})},
  lit(h){const T=(h.no>1?.6:.8)*FAIR(),l=[h],w=1.3;for(let i=0;i<l.length;i++)for(const q of mine())if(q.id==='pylon'&&q.st==='idle'&&!l.includes(q)&&dist(q,l[i])<14&&G.level.los(q.x,q.z,l[i].x,l[i].z,.1)){q.st='lit';q.t=0;q.ch=h.ch;l.push(q)}
   const E=[];for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++)if(dist(l[i],l[j])<14)E.push([l[i],l[j],angTo(l[i],l[j]),dist(l[i],l[j])]);sfx('windupBig',h,.8,1.2);sfx('zap',h);const top=q=>H(q.x,q.z)+3.05;
   for(const [a,b,g,d]of E)fx.tele({shape:'line',x:a.x,z:a.z,ang:g,len:d,w,t:T,c:RED});if(!E.length)warn(h,T,{r:3.4});play(T,(k,t)=>{for(const [a,b]of E)if(Math.sin(t*50)>.2)arc3(a.x,top(a),a.z,lerp(a.x,b.x,k),lerp(top(a),1.2+H(b.x,b.z),k),lerp(a.z,b.z,k),{mt:'bolt_frost',th:.012,s:.3,e:.4});for(const q of l)fx.im(q.x,top(q),q.z,.8+k*1.6,TEX.flare,0x9fe8ff,.9,1.5,t*6)});
   G.later(T,()=>{const D=2.7;fx.shake(.55);for(const q of l){fx.flash(q.x,q.z,0x7fd8ff,12,8,.5,3);crawl(q.x,q.z,1.9,5,.4,{mt:'bolt_frost'});q.st='lit'}sfx('thunder',h,1.1);if(!E.length){blast(h,{x:h.x,z:h.z,r:3.4,k:.5,d:1.1,el:'storm',stun:1});crawl(h.x,h.z,3.6,9,.5,{mt:'bolt_frost'});return cool(h)}
    play(D,(k,t)=>{for(const [i,[a,b]]of E.entries()){const e=k>.85?(k-.85)*5:0;arc3(a.x,top(a)-.2,a.z,b.x,top(b)-.2,b.z,{mt:'bolt_frost',th:.055,s:i*.31,e,sp:.7});arc3(a.x,H(a.x,a.z)+.9,a.z,b.x,H(b.x,b.z)+.9,b.z,{mt:'bolt_frost',th:.035,s:i*.31+.5,e,sp:1.1});const q=R(0,1),x=lerp(a.x,b.x,q),z=lerp(a.z,b.z,q);if(Math.random()<.5)fx.burst({x,y:.2,z,n:2,tex:TEX.glow,c:[0xffffff,0x3aa0ff],s:[.2,.02],life:[.2,.5],spd:[1,4],up:[1,5],grav:9,k:2.2,stretch:1})}});
    for(const [a,b,g]of E)for(let i=0;i<4;i++)fx.decal({x:lerp(a.x,b.x,(i+.5)/4),z:lerp(a.z,b.z,(i+.5)/4),r:1.5,tex:TEX.scorch,c:0x040308,a:.5,t:5});let c=9,n=0;
    run(D,(k,t,dt)=>{c+=dt;if(c<.45)return;c=0;n++;sfx('zap',h,.9);const seen=new Set();for(const [a,,g,d]of E)blast(h,{shape:'line',x:a.x,z:a.z,ang:g,len:d,w,dirA:g+(chance(.5)?1.57:-1.57),k:n===1?.4:.11,d:n===1?1:.3,el:'storm',kb:n===1?2:.8,stun:n===1?.7:.3,seen,st:{shock:1},jolt:n===1?1:0,on:f=>{if(f.alive)addStatus(f,'shock',4,.05,G.P)}})},()=>{for(const q of l)cool(q)})})}},
 // a titan's bowling stone: rolls off away from the blow, comes back from the walls, and can be struck again on its way
 stone:{n:'Rolling stone',hot:1.15,col:1.05,r:1.25,aim:7,ring:3.6,free:1,warm:[['fx_blast','dust'],['rk_slab0','rock'],['rk_slab1','rock'],['rk_slab2','rock']],
  make(h){piece(h,'hz_plinth');h.m=piece(h,'hz_stone',{y:1.15})},place(m,put,rnd){const p=spot(rnd,m,rad(m)*.25,rad(m)*.65,{m:2.2});if(p)put(p)},
  lit(h){uncol(h);const rr=1.05,pre=.45*FAIR();let a=h.ang,v=0,x=h.x,z=h.z,bn=0,seen=new Set([G.P]),dead=0,life=6.2,pt=0;const tl=fx.tele({shape:'line',x,z,ang:a,len:7,w:2.2,t:9,c:RED});sfx('crack',h,1.2,.6);sfx('rumble',h,.8);const ax=new X3.Vector3(),q=new X3.Quaternion();h.m.rotation.set(0,h.ry,0);const S0=h.m.quaternion.clone();
   const ball={x,z,r:rr,hitBy(p){a=angTo(p,ball);v=Math.max(v,10.5);seen.clear();bn=Math.max(0,bn-1);sfx('slam',ball);fx.shake(.25)}};h.ball=ball;
   const end=()=>{if(dead)return;dead=1;tl.end();h.ball=null;const p={x,z};lose(h,h.m);fx.boom(x,z,3,'phys',{sh:.6});fx.boom(x,z,1.9,'fire',{sh:0,sc:0});slabs(x,z,1.8,1.2);chips('rk_slab*','rock',x,z,{n:16,s:[.25,.6],spd:[3,9],up:[4,9],heat:.7});sfx('crash',p,1.2);sfx('boom',p);blast(h,{x,z,r:3.2,k:.5,d:1.2,kb:4,stun:.8});gone(h)};
   run(life+pre,(k,t,dt)=>{if(dead)return;if(t<pre){tl.set(x,z,a);h.m.position.set(x+R(-.04,.04),H(h.x,h.z)+1.15,z+R(-.04,.04));return}v=t<pre+1?Math.min(11.5,v+dt*24):v-dt*1.1;const n=v*dt;x+=Math.sin(a)*n;z+=Math.cos(a)*n;const D=G.level.D(x,z);let nx=0,nz=0;if(D<rr*.9){const e=.5;nx=G.level.D(x+e,z)-G.level.D(x-e,z);nz=G.level.D(x,z+e)-G.level.D(x,z-e)}else{const p={x,z};if(t>pre+.25&&G.level.resolve(p,rr*.8)&&Math.hypot(p.x-x,p.z-z)>.02){nx=p.x-x;nz=p.z-z}}
     const l=Math.hypot(nx,nz);if(l>1e-4){nx/=l;nz/=l;const vx=Math.sin(a),vz=Math.cos(a),d=vx*nx+vz*nz;if(d<0){a=Math.atan2(vx-2*d*nx,vz-2*d*nz);x+=nx*.15;z+=nz*.15;v*=.93;bn++;seen=new Set();fx.shake(.45);sfx('slam',ball,1.1,.8);sfx('crack',ball);fx.burst({x:x-nx*rr,y:1,z:z-nz*rr,n:12,tex:[TEX.dirt,TEX.smoke],c:[0xc0ab98,0x3a302c],s:[.5,1.3],life:[.4,.9],spd:[2,6],up:[1,5],add:0,a:.6});chips('rk_slab*','rock',x-nx,z-nz,{n:5,s:[.15,.3],spd:[2,6],up:[3,6]});if(bn>=4)return end()}}
     ball.x=x;ball.z=z;h.x=x;h.z=z;ax.set(Math.cos(a),0,-Math.sin(a));q.setFromAxisAngle(ax,n/rr);h.m.quaternion.premultiply(q);h.m.position.set(x,H(x,z)+rr*.97+Math.abs(Math.sin(t*9))*.05,z);tl.set(x,z,a);fx.shake(dt*.9);pt+=dt;if(pt>.05){pt=0;fx.burst({x:x-Math.sin(a)*.7,y:.2,z:z-Math.cos(a)*.7,n:3,tex:TEX.smoke,c:[0xbca894,0x3a302c],s:[.5,1.5],life:[.4,.9],spd:[.4,1.6],up:[.4,1.4],add:0,a:.5})}
     const had=seen.size;blast(h,{x,z,r:rr*1.05,dirA:a+R(-.5,.5),k:.62,d:1.4,kb:6,stun:.9,seen,fling:15,lift:.9,stag:9});if(seen.size>had){sfx('hitBig',ball);fx.shake(.25);v=Math.max(6,v*.96)}if(v<3.2&&t>pre+1)end()},end)}}
});
/* strike a stone that is already rolling and it goes where you send it */
const smash1=G.smash;G.smash=o=>{for(const h of mine())if(h.ball&&h.t>.8&&!(G.time-h.sT<.35)&&(o.r||0)>=.9&&inShape({...o,r:o.r||0},h.ball)){h.sT=G.time;h.ball.hitBy(dist(o,G.P)<3.4?G.P:o)}smash1(o)};
/* ===================== 6 Dragon's Maw ===================== */
haz({
 // blisters along one fault: the eruption runs down the line, from the one you strike to the last
 vent:{n:'Fire blister',mesh:'hz_vent',col:.6,r:1,ring:3,rest:8,warm:[['fx_cone','fire'],['fx_lick0','fire'],['fx_lick1','fire'],['fx_lick2','fire'],['gl_chip','fire'],['fx_crown','fire']],
  place(m,put,rnd){let best=[];for(let t=0;t<24;t++){let g=rnd()*TAU,p=dir(m,g+Math.PI,rad(m)*rnd.R(.5,.75)),l=[];for(let i=0;i<5;i++){if(clear(p.x,p.z,1.25,3)&&Math.hypot(p.x-m.x,p.z-m.z)<rad(m))l.push(p);else if(l.length)break;g+=rnd.R(-.35,.35);p=dir(p,g,rnd.R(3.1,3.5))}if(l.length>best.length)best=l;if(best.length>=(rad(m)>8.5?5:4))break}if(best.length<2)return;const f=best.map((p,i)=>put(p));f.forEach((h,i)=>{if(h){h.fault=f;h.fi=i}});
   for(let i=1;i<best.length;i++)for(let k=1;k<4;k++){const q=k/4;fx.decal({x:lerp(best[i-1].x,best[i].x,q)+rnd.R(-.15,.15),z:lerp(best[i-1].z,best[i].z,q),r:.62,tex:TEX.scratch,c:0xff5a14,add:1,a:.5,t:1e9,rot:angTo(best[i-1],best[i])+.75})}},
  lit(h){const T=(h.no>1?.5:.8)*FAIR(),r=2.25,{x,z}=h;warn(h,T,{r});sfx('rumble',h,.7,1.3);const next=()=>{if(h.fault)for(const d of[-1,1]){const q=h.fault[h.fi+d];if(q&&q.st==='idle')set(q,{x,z},h.ch)}};G.later(Math.max(.05,T-.26),next);run(T,(k,t,dt)=>{fx.shake(dt*.8);if(Math.random()<dt*40)sparks(x,.7,z,1,{spd:[.5,2],up:[3,7]})},()=>{const y=H(x,z),s=R(0,1);cool(h);h.m.scale.set(1.12,.72,1.12);G.later(.35,()=>{if(h.m)h.m.scale.set(1,1,1)});
    blast(h,{x,z,r,k:.68,d:1.35,el:'fire',kb:1.6,lift:2.7,stun:.7,st:{burn:1}});fx.shake(.5);sfx('boom',h,1.1,.8);sfx('cast_fire',h,1,.7);sfx('ignite',h);fx.flash(x,z,0xffa040,18,10,.7,2.5);fx.ring({x,z,r:r*1.4,c:0xff7a2a,t:.4});
    play(1.05,(k,t)=>{const u=out(t*5,2),e=k<.45?0:(k-.45)/.55;for(let i=0;i<3;i++)put('fx_lick'+i,'fire',x,y+.25,z,(2.1-i*.35)*(.7+.3*u)*(1-e*.4),(4.6+i*1.1)*u,(2.1-i*.35)*(.7+.3*u)*(1-e*.4),0,i*2.1+t*3,0,e**1.3*.95,s+i*.3,.75*(1-k));put('fx_crown','fire',x,y,z,r*.75*out(k*2),1.5*out(k*3),r*.75*out(k*2),0,s*6,0,.05+k*.95,s,.5);fx.im(x,y+2.4*u,z,4.2*(1-k*.5),TEX.glow,0xff7a20,.5*(1-k),1.2,0,0,1.5)});
    chips('gl_chip','fire',x,z,{n:15,s:[.16,.36],spd:[1.5,5.5],up:[9,16],al:1,g:17,y:1.4,life:[1.1,1.8],heat:.8});sparks(x,1.6,z,16,{up:[6,15],spd:[1,5],life:[.8,1.6]});smoke(x,z,6,1.4,[0x3a2622,0x0c0808],{y:2.5,up:[2,4]});fx.decal({x,z,r:2,tex:TEX.scorch,c:0x060202,a:.7,t:6})})}},
 // the old dragon's head still has one breath in it, again and again
 skull:{n:'Dragon skull',hot:1.35,col:1,r:1.6,ring:4,rest:9,free:1,warm:[['fx_cone','fire'],['fx_lick0','fire'],['fx_lick1','fire'],['fx_lick2','fire']],
  make(h){h.ry=h.a;h.m=piece(h,'hz_skull',{s:1.25,y:-.12});h.jaw=piece(h,'hz_jaw',{s:1.25,y:.66,x:h.x-Math.sin(h.a)*.25,z:h.z-Math.cos(h.a)*.25});h.at=dir(h,h.a,.4);h.op=.1;const s=Math.sin(h.a),c=Math.cos(h.a);h.colAt=[[-s*.7,-c*.7,1.05],[s*.45,c*.45,.8],[s*1.4,c*1.4,.6]]},
  place(m,put,rnd){const p=rim(rnd,m,2.6,2.1);if(p)put(p,{a:p.a})},
  draw(h,dt){const w=h.st==='lit'?(h.br?.62+.05*Math.sin(G.time*40):.35):.1+.03*Math.sin(G.time*1.2);h.op+=(w-h.op)*Math.min(1,dt*9);h.jaw.rotation.x=h.op;h.m.rotation.x=-h.op*.42+(h.br?.02*Math.sin(G.time*44):0)},
  lit(h){const T=1.05*FAIR(),r=9.2,arc=.8,a=h.a,o=dir(h,a,1.6),D=1.7;warn(h,T+.1,{shape:'cone',ang:a,r,arc,x:o.x,z:o.z});sfx('inhale',h);sfx('growl',h,1,.5);fx.shake(.25);run(T,(k,t,dt)=>{if(Math.random()<dt*70){const g=a+R(-.6,.6),d=R(1.5,4),q=dir(o,g,d);fx.burst({x:q.x,y:R(.5,1.6),z:q.z,n:1,tex:TEX.glow,c:[0xffe0a0,0xff4a10],s:[.22,.04],life:[.25,.4],spd:[7,10],up:[0,.3],dir:g+Math.PI,arc:.2,drag:.1,k:2,stretch:1})}},()=>{
     h.br=1;sfx('fireBreath',h,1.3,.85);sfx('roar_dragon',h,.7,.8);fx.shake(.7);const s=R(0,1);let c=9,n=0;const li=addLight({x:o.x+Math.sin(a)*3,z:o.z+Math.cos(a)*3,y:2,c:0xff7a20,i:15,r:11,flick:.4,pri:2});
     play(D+.25,(k,t)=>{const u=Math.min(1,t*4),e=t>D?(t-D)/.25:0,y=H(o.x,o.z)+.95;for(let i=0;i<3;i++){const g=a+Math.sin(t*7+i*2)*.05,w=(3.5-i*.8)*u;put('fx_cone','fire',o.x,y,o.z,w,w*.42,(r+.5-i*1.4)*u,.05,g,0,.08+e*.9,s+i*.31,.4-i*.1)}});
     run(D,(k,t,dt)=>{fx.shake(dt*2.2);for(let i=0;i<2;i++)if(Math.random()<dt*34){const g=a+R(-.36,.36);fx.burst({x:o.x,y:.9,z:o.z,n:1,tex:[TEX.flame,TEX.fire],c:[0xffd060,0xff2a00],s:[.6,1.7],life:[.3,.5],spd:[13,19],up:[-.4,1.2],dir:g,arc:.1,drag:.9,k:.7})}c+=dt;if(c<.28)return;c=0;n++;blast(h,{x:o.x,z:o.z,r,arc,ang:a,k:n===1?.28:.11,d:n===1?.8:.3,el:'fire',kb:1.5,stun:.4,st:{burn:1},quiet:n>1,jolt:n===1?1:0,fling:9})},()=>{h.br=0;stage.lights.delete(li);cool(h);licks(16,2.2,i=>{const q=dir(o,a+R(-.36,.36),R(1.5,r-.5));return G.level.D(q.x,q.z)>0?q:null},{h:[.4,1.1]});smoke(o.x,o.z,6,1.2)})})}}
});
/* ===================== who lives where ===================== */
export const BYREG=[['gall','widow'],['fang','dam'],['bell','ribs'],['pod','mirror'],['pylon','stone'],['vent','skull']];
function furnish(m,ids,rnd){for(const id of ids)HAZ[id].place(m,(p,o)=>stand(id,p.x,p.z,o),rnd)}
ONAREA.push((A,L_,rnd)=>{const ids=BYREG[A.r];if(A.kind!=='area'||!ids)return;let i=0;
 // first room: the simple one. Then the other. After that both together, now and then only one of them
 for(const e of A.enc){const m=e.room;if(!m||rad(m)<5.5)continue;const n=i++;furnish(m,n===0?[ids[0]]:n===1?[ids[1]]:rad(m)>7.4&&rnd()<.72?[ids[1],ids[0]]:[ids[n&1]],rnd)}});
on('spireFloor',()=>{const A=G.area,ids=A&&A.run&&BYREG[A.run.reg],m=A&&A.exit&&A.exit.room;if(!ids||!m||A.exit.boss)return;const f=Math.random;const rnd=()=>f();rnd.R=(a,b)=>a+f()*(b-a);furnish(m,chance(.5)?[ids[1],ids[0]]:[ids[+chance(.5)]],rnd)});
G.jolt=jolt;
/* what the room does for you feeds your Blaze's clock, long chains most of all */
on('hazard',q=>{if(G.blaze?.n)G.blaze.t=Math.min(G.blaze.T,G.blaze.t+.4+Math.min(1.6,q.hits*.15)+(q.chain>1?.4:0))});
HINT.hazard={t:'What beats like an ember will blow. Strike it, then stand clear.',art:'tap',on:()=>hudEl.atk,when:()=>S.opt.tut?.attack&&!G.safe&&G.foes.some(f=>f.alive&&f.awake&&dist(f,G.P)<9)&&mine().some(h=>h.st==='idle'&&dist(h,G.P)<4.5),keep:2.6,show(){blown=0},done:()=>blown};

