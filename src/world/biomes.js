// Biomes: lighting mood, terrain shape and colours, decoration, weather. dress(level,biome,areaIndex|'boss') builds everything visible.
// To add one: BIOME.x={
//  n, packs:[model packs], mood:{fog,near,far,sky,ground,hemi,sun,sunI,sunDir,rim,emberI,grade} (moods:[per area] optional overrides),
//  gen:[{layout options per area},..], bossGen:{..}   (see gen.js; merged under the options in data/regions.js by layoutOf()),
//  mat:{..}|(L)=>({..})  ground.js terrainMat options,   hf(x,z,d,L) height added to L.lift; d = signed distance to the edge, >0 walkable,
//  plan(L) notes things paint needs to know (floors, pools..),
//  paint(L)->(x,z,d,h,slope)->[r,g,b,glow,path,cover,wet],   surf(L) liquids,   deco(L,rnd),   arena(L,X,rnd) dresses the boss room X,
//  wallProp, crates:[..], gate, step (footstep surface: dirt|snow|stone|water|ash), amb(P,dt) weather particles, called every step }
// Helpers for deco: put/scatter/edgeList/tall/free/ring/onWays below, sprites in surf.js (lamp, fire, halo, pool, shaft, mist), shapes in props.js.
import {fbm,noise,clamp,lerp,sat,smooth,TAU,R} from '../core/util.js';
import {hsl} from '../gfx/assets.js';
import * as fx from '../gfx/fx.js';
import {TEX} from '../gfx/fx.js';
import {U} from '../gfx/mat.js';
import {terrain,terrainMat} from './ground.js';
import {use,isShape} from './shapes.js';
import {airDone,lamp,fire,halo,pool,shaft,mist} from './surf.js';
import './props.js';
const PI=Math.PI,hyp=(a,b)=>Math.sqrt(a*a+b*b);
export const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3]||0,b[3]||0,t)];
/* recolour by kind: foliage (green), trunk (orange-brown), rock (grey) each mapped to a dark->light ramp. keeps glow */
export const flora=(key,leaf,bark,rock)=>({key,fn:(r,g,b)=>{const M=Math.max(r,g,b),m=Math.min(r,g,b),l=(r*.35+g*.5+b*.15)/255;const q=M-m<34?rock?mix(rock[0],rock[1],sat((l-.3)/.4)):null:g>=r?mix(leaf[0],leaf[1],sat((l-.25)/.4)):mix(bark[0],bark[1],sat((l-.2)/.35));return q&&q.slice(0,3)}});
/* recolour everything by brightness. keeps glow */
export const ramp=(key,a,b,lo=.1,hi=.75)=>({key,fn:(r,g,bb)=>mix(a,b,sat(((r*.35+g*.5+bb*.15)/255-lo)/(hi-lo))).slice(0,3)});
/* ramp for grey stone only; coloured parts are multiplied by m */
export const stone=(key,a,b,m=[1,1,1],lo=.12,hi=.68)=>({key,fn:(r,g,bb)=>Math.max(r,g,bb)-Math.min(r,g,bb)<30?mix(a,b,sat(((r*.35+g*.5+bb*.15)/255-lo)/(hi-lo))).slice(0,3):[Math.min(255,r*m[0]),Math.min(255,g*m[1]),Math.min(255,bb*m[2])]});
export const tone=(rnd,a,b)=>{const v=rnd.R(a,b);return[v,v*rnd.R(.94,1.06),v*rnd.R(.94,1.06)]};
/* jittered grid scatter. o:{step,min,max} on signed distance; cb(x,z,d,q 0..1,tall). tall=false: something this side of the camera would hide walkable ground, so only place low things there */
export function scatter(L,rnd,o,cb){const pad=o.pad??8;for(let z=-pad;z<L.h+pad;z+=o.step)for(let x=-pad;x<L.w+pad;x+=o.step){const X=x+rnd()*o.step,Z=z+rnd()*o.step,d=L.D(X,Z);if(d<o.min||d>o.max)continue;if(d<-9.5&&!L.in(X,Z))continue;if(d<.3&&L.bridges?.length&&L.gorge(X,Z)>.12)continue;cb(X,Z,d,rnd(),d>0||!hides(L,X,Z))}}
export const hides=(L,x,z,h=6)=>{for(let k=1;k<=h;k++)if(L.D(x,z-k)>.2)return true;return false};
/* true when something h metres tall and 2w wide standing here covers no walkable ground */
export const tall=(L,x,z,h,w=1)=>{h+=Math.max(0,L.height(x,z)-L.lift(x,z))*.8;const n=Math.ceil(h*.74);for(let k=0;k<=n;k++)if(L.D(x,z-k)>.1||L.D(x-w,z-k)>.1||L.D(x+w,z-k)>.1)return false;return true};
/* places that must stay open: start fire, chests, gates, the middle of the way */
export const free=(L,x,z,r=1,path=1.6)=>{if(L.D(x,z)<r)return false;if(path&&L.pathD(x,z)<path+r*.6)return false;for(const k of L.keep)if((k.x-x)**2+(k.z-z)**2<(k.r+r)**2)return false;return true};
export const keep=(L,x,z,r)=>L.keep.push({x,z,r});
/* points along the edge, `step` apart: {x,z,nx,nz (outward), a (heading of the inward side: a prop with its front at +z faces the room), south (towards the camera), east, room} */
export function edgeList(L,step=2,off=.4){const G=new Map(),out=[],k=(x,z)=>(x/step|0)*4096+(z/step|0);for(let z=1;z<L.h-1;z++)for(let x=1;x<L.w-1;x++){const X=x+.5,Z=z+.5,d=L.sd[z*L.w+x];if(d<=0||d>1.1)continue;let gx=L.D(X+.7,Z)-L.D(X-.7,Z),gz=L.D(X,Z+.7)-L.D(X,Z-.7);const l=Math.hypot(gx,gz);if(l<.3)continue;gx/=-l;gz/=-l;const px=X+gx*(d+off),pz=Z+gz*(d+off);let ok=true;for(let i=-1;i<=1&&ok;i++)for(let j=-1;j<=1&&ok;j++){const q=G.get(k(px+i*step,pz+j*step));if(q)for(const e of q)if((e.x-px)**2+(e.z-pz)**2<step*step*.8){ok=false;break}}if(!ok)continue;if(L.bridges?.length&&L.gorge(px,pz)>.15)continue;const e={x:px,z:pz,nx:gx,nz:gz,a:Math.atan2(-gx,-gz),south:gz>.3,side:Math.abs(gz)<=.45};const c=k(px,pz);(G.get(c)||G.set(c,[]).get(c)).push(e);out.push(e)}return out}
/* n props on a circle; cb(x,z,angle facing the centre,i) */
export const ring=(x,z,r,n,cb,a0=0,arc=TAU)=>{for(let i=0;i<n;i++){const a=a0+i/(arc===TAU?n:n-1)*arc;cb(x+Math.sin(a)*r,z+Math.cos(a)*r,a+PI,i)}};
/* walk every way (or the main route) every `gap` metres: cb(x,z,heading,sideX,sideZ,i,way) */
export const onWays=(L,gap,cb,main=true)=>{let i=0;for(const w of L.ways){if(main&&!w.main)continue;for(let k=Math.round(gap);k<w.P.length;k+=Math.max(1,Math.round(gap*2))){const p=w.P[k];cb(p.x,p.z,p.a,Math.cos(p.a),-Math.sin(p.a),i++,w)}}};
/* a course of blocks per metre wherever a way climbs: name is a 1 m wide piece with its front at +z */
export const isle=(L,i,name,paint,h=1)=>L.put(name,i.x,i.z,{s:[i.r*.92,i.r*.8*h,i.r*.92],ry:i.x*7,y:-.12,paint});
export function stairs(L,name,paint,{min=.035,t=[.86,1.12]}={}){for(const q of L.ways)for(let i=2;i<q.P.length-2;i+=2){const p=q.P[i],A=q.P[i-1],B=q.P[i+1],k=L.lift(B.x,B.z)-L.lift(A.x,A.z);if(Math.abs(k)<min*2||L.gorge(p.x,p.z)>.2)continue;const up=k>0?p.a+PI:p.a,c=Math.cos(p.a),s=-Math.sin(p.a),w=q.w*2+.5,y=L.lift(p.x,p.z);for(let o=-w/2,n=0;o<w/2-.1;n++){let l=n||i%4?.85+noise(p.x*5.1+n*3.7,p.z*4.7+n)*.7:.5;if(w/2-o-l<.5)l=w/2-o;const x=p.x+c*(o+l/2),z=p.z+s*(o+l/2),v=lerp(t[0],t[1],noise(x*3.3,z*3.1));o+=l;if(L.D(x,z)>-.7)L.put(name,x,z,{abs:1,ry:up,s:[l*.985,1,1],y:y-.4+Math.abs(k)*.18+(noise(x*7,z*5)-.5)*.05,rz:(noise(x*9,z*9)-.5)*.03,paint,c:[v,v,v],cast:false})}}}
/* planks across every bridge */
export function spans(L,paint,{piece='x_bridge',rail='x_rail',len=2,side=1.15}={}){for(const b of L.bridges){const s=Math.sin(b.a),c=Math.cos(b.a),n=Math.ceil((b.len+1.6)/len);for(let i=0;i<n;i++){const t=(i-(n-1)/2)*len,x=b.x+s*t,z=b.z+c*t,k=b.w/1.12;L.put(piece,x,z,{ry:b.a,s:[k,1,1.02],y:.04,paint});if(rail)for(const q of[-1,1])L.put(rail,x+c*side*b.w*.86*q,z-s*side*b.w*.86*q,{ry:b.a,paint,cast:false})}}}
/* layout options: the region's own win over the biome's */
export const layoutOf=(b,a,o={})=>({...(a==='boss'?b.bossGen:b.gen?.[a])||{},...o});
/* L.nd(x,z): metres south of the nearest walkable ground (20 when there is none to the north). Ground may only rise this side of the camera as fast as that allows */
const northDist=L=>{const {w,h}=L,P=12,W=w+P*2,H=h+P*2,A=new Float32Array(W*H);for(let x=0;x<W;x++){let n=20;for(let z=0;z<H;z++){const X=x-P,Z=z-P;if(X>=0&&Z>=0&&X<w&&Z<h&&L.walk[Z*w+X])n=0;else n=Math.min(20,n+1);A[z*W+x]=n}}
 for(let k=0;k<2;k++){const B=A.slice();for(let z=0;z<H;z++)for(let x=2;x<W-2;x++){const i=z*W+x;A[i]=k?(B[i-1]+B[i]*2+B[i+1])/4:Math.min(B[i-2]+.5,B[i-1],B[i],B[i+1],B[i+2]+.5)}}
 return(x,z)=>{x=clamp(x+P,0,W-1.01);z=clamp(z+P,0,H-1.01);const X=x|0,Z=z|0,u=x-X,v=z-Z,i=Z*W+X;return(A[i]*(1-u)+A[i+1]*u)*(1-v)+(A[i+W]*(1-u)+A[i+W+1]*u)*v}};
/* the middle of every way stays walkable: drop solid props that ended up on it */
const clearWays=L=>{const kill=new Set();for(const q of L.ways)for(const p of q.P)for(let i=(p.x>>2)-1;i<=(p.x>>2)+1;i++)for(let j=(p.z>>2)-1;j<=(p.z>>2)+1;j++){const l=L.col.get(i+','+j);if(l)for(const c of l)if((c.x-p.x)**2+(c.z-p.z)**2<(c.r+.75)**2)kill.add(c)}
 for(const c of kill){L.rmCol(c);for(const b of L.pf.values())for(let i=b.list.length;i--;){const q=b.list[i];if(Math.abs(q.x-c.x)<.02&&Math.abs(q.z-c.z)<.02)b.list.splice(i,1)}}};
/* ground height of a biome under the bridges is a gorge; everything stands on L.hf, the terrain is drawn with L.hm */
export function dress(L,b,a=0){L.biome=b;L.boss=a==='boss';L.areaI=L.boss?3:a|0;L.lift||(L.lift=()=>0);L.gorge||(L.gorge=()=>0);L.bridges||(L.bridges=[]);L.ways||(L.ways=[]);L.nd=northDist(L);
 const X=L.exit,S=L.start,f=(x,z,d)=>L.lift(x,z)+b.hf(x,z,d,L);L.keep=[{x:S.x+2.6,z:S.z-1.2,r:2.2},{x:S.x,z:S.z,r:2},{x:X.x,z:X.z-(X.rz||X.r)*.62,r:3}];for(const m of L.rooms)if(m.kind==='side')L.keep.push({x:m.x,z:m.z,r:1.5});
 L.hf=L.bridges.length?(x,z,d)=>{const g=L.gorge(x,z);return g>0?lerp(f(x,z,d),L.lift(x,z),g):f(x,z,d)}:f;const deep=b.deep??5;L.hm=L.bridges.length?(x,z,d)=>{const g=L.gorge(x,z);return g>0?lerp(f(x,z,d),L.lift(x,z)-deep+noise(x*.4,z*.4)*1.6,smooth(.1,.75,g)):f(x,z,d)}:f;
 if(b.plan)b.plan(L);if(b.mat){const m={...(typeof b.mat==='function'?b.mat(L):b.mat)};terrain(L,b.paint(L),terrainMat(m),{hf:L.hm,pad:b.pad??10})}else L.buildGround(b.paint(L),b.ground);
 if(b.surf)b.surf(L);if(L.boss&&b.arena)b.arena(L,X,L.rnd);b.deco(L,L.rnd);clearWays(L);L.solid=new Uint8Array(L.w*L.h);for(const l of L.col.values())for(const c of l){const q=c.r+.3;for(let z=Math.max(0,c.z-q|0);z<=Math.min(L.h-1,c.z+q);z++)for(let x=Math.max(0,c.x-q|0);x<=Math.min(L.w-1,c.x+q);x++)if((x+.5-c.x)**2+(z+.5-c.z)**2<q*q)L.solid[z*L.w+x]=1}
 for(const v of(L.pf||new Map()).values())use(v.name);for(const n of[b.wallProp,b.gate,...(b.crates||[])])if(isShape(n))use(n);L.finishProps();airDone(L);return L}
export const moodOf=(b,a)=>b.moods&&b.moods[a==='boss'?3:a]?{...b.mood,...b.moods[a==='boss'?3:a],grade:{...b.mood.grade,...(b.moods[a==='boss'?3:a].grade||{})}}:b.mood;
/* weather helper: spawn particles in the visible box around the player at `rate` per second */
let acc=0;export const drizzle=(P,dt,rate,f)=>{acc+=dt*rate;while(acc>1){acc--;f(P.x+R(-9,9),P.z+R(-17,9))}};
export {lamp,fire,halo,pool,shaft,mist};
export const BIOME={};

/* =====================================================  ASHEN WOODS  ===================================================== */
const RK=[[52,46,60],[138,124,136]],BK=[[26,20,26],[88,68,68]];
const dark=flora('ashT',[[60,26,30],[176,84,42]],[[30,22,28],[74,54,56]],RK),dead=flora('ashD',[[70,40,40],[150,90,60]],BK,RK),grass=flora('ashG',[[86,56,52],[196,132,86]],[[60,40,40],[110,76,62]],RK),straw=flora('ashS',[[112,84,54],[206,166,98]],[[96,66,48],[196,150,92]],RK),moss=flora('ashM',[[48,56,50],[112,122,92]],[[40,32,34],[92,74,66]],RK),
 ston=ramp('ashR',[46,42,54],[140,128,138],.1,.62),wood=ramp('ashW',[38,28,32],[128,94,74],.1,.6),iron=ramp('ashI',[24,22,30],[84,80,96],.1,.7),shroom=flora('ashSh',[[120,60,50],[230,150,96]],[[150,104,84],[236,208,170]],[[150,130,120],[220,206,190]]),cloth=ramp('ashC',[52,26,34],[156,62,52],.1,.62);
const wheat=ramp('ashWh',[104,74,50],[222,180,108],.08,.6),shrub=ramp('ashSb',[46,30,36],[170,92,52],.08,.55),shrubM=ramp('ashSm',[36,42,42],[104,112,84],.08,.55);
const BARE=['Tree_Bare_1_A','Tree_Bare_1_B','Tree_Bare_1_C','Tree_Bare_2_B'],TREES=['x_tree1','x_tree2','x_tree3'],ROCK=n=>'Rock_3_'+n,ROCKS='AEGH',GR=['Grass_1_D_Singlesided','Grass_2_D_Singlesided'];
/* a post with its lamp hanging towards heading a */
export const lampPost=(L,x,z,a,o={})=>{const s=o.s||1.3;L.put(o.n||'post_lantern',x,z,{s,ry:a,col:.3,paint:o.paint});lamp(L,x+Math.sin(a)*s,z+Math.cos(a)*s,{y:1.75*s,c:0xff9a3c,i:9,r:8,...o,gy:L.height(x,z)})};
const ASH=[{A:[104,90,84],B:[70,60,64],P:[158,130,104],E:[54,44,50],O:[150,84,48],cov:0x584a4c,cv:.6},{A:[112,96,78],B:[82,70,64],P:[160,138,108],E:[58,48,48],O:[150,114,72],cov:0x6a5644,cv:.55},{A:[86,84,86],B:[58,58,66],P:[142,130,124],E:[44,44,54],O:[92,96,76],cov:0x545c46,cv:.7},{A:[86,82,90],B:[60,54,64],P:[136,124,128],E:[44,38,48],O:[120,70,52],cov:0x5a4a4e,cv:.5}];
BIOME.ashen={n:'Ashen Woods',packs:['k_forest','k_grave','k_town','k_wild','k_dung'],step:'dirt',wallProp:'x_char3',gate:'x_g_ash',crates:['barrel_small','crate_small','box_small','pumpkin_orange'],
 mood:{fog:0x2a2030,near:24,far:52,sky:0x9896b4,ground:0x5e3c30,hemi:1.6,sun:0xd2ccec,sunI:2.5,sunDir:[-.55,1,.3],rim:0x7f8fd8,emberI:5,grade:{lo:[.97,.95,1.08],hi:[1.06,1,.92],sat:1.06,con:1.1,exp:1.2,vig:.48,bloom:.6}},
 moods:[null,{fog:0x30242e,sun:0xecccb0,sunI:2.3,sky:0x9690b4,sunDir:[-.8,.8,.25],grade:{hi:[1.06,1,.9],sat:1}},{fog:0x20202e,sun:0xbcc6ee,sky:0x9094b4,ground:0x443840,grade:{lo:[.94,.96,1.1],sat:1}},{fog:0x241a28,near:26,far:56,sunI:2.4,emberI:5.5}],
 gen:[{forks:1,land:'ring',rise:[-.2,.5]},{forks:1,land:'square',rise:[-.25,.25],shapes:{square:3,round:2,oval:2,twin:1},cw:[2.6,3.6]},{forks:1,land:'square',rise:[.0,.6],shapes:{round:2,square:2.5,oval:1.5,twin:1.5,ring:1}}],bossGen:{endShape:'round',rise:[.2,.6]},
 mat:L=>({a:'soil',b:L.areaI>1?'flag':'cobble',sa:.21,sb:L.areaI>1?.17:.34,ta:.62,tb:.6,ga:.42,gb:.7,ka:.55,kb:1,path:[0x86746a,0x8a7862,0x7c7680,0x7a7280][L.areaI],cov:ASH[L.areaI].cov,covK:.5,soft:.1,glow:0xff5410,wet:0x4a5070}),
 hf:(x,z,d,L)=>fbm(x*.09,z*.09,2)*.6-.3+(d<0?Math.min(L.nd(x,z)*.35,smooth(0,7,-d)*2.4+fbm(x*.17+9,z*.17,2)*Math.min(1.6,-d*.3)):0),
 paint(L){const Q=ASH[L.areaI],{A,B,P,E,O}=Q,I=L.areaI,pk=[.62,.5,.86,.5][I],X=L.exit;return(x,z,d,h,s)=>{const n=fbm(x*.16+31,z*.16,3),n2=noise(x*.55,z*.55);let c=mix(B,A,smooth(.3,.65,n));const p=L.pathD(x,z);if(p<4)c=mix(c,P,(1-smooth(1.1,2.7,p+n2*1.1))*.9);if(n>.54&&n2>.5)c=mix(c,O,.4*smooth(.54,.66,n));if(d<1.2)c=mix(c,E,.8*(1-smooth(-1.5,1.2,d)));const v=.9+n2*.2;let path=(1-smooth(.5,2.5,p+(n2-.5)*1.4))*pk*(d>0?1:0),cv=Q.cv*smooth(1.6,3.4,p)*smooth(.38,.62,noise(x*.23+7,z*.23+3))+(d<.6?.25:0);
   for(const f of L.floors||[]){const k=1-smooth(-.6,.6,Math.max(Math.abs(x-f.x)-f.w,Math.abs(z-f.z)-f.h)+(n2-.5)*2);if(k>0){path=Math.max(path,k*(.72+n*.4));cv*=1-k*.7}}
   if(L.boss){const r=Math.hypot(x-X.x,z-X.z);path=Math.max(path,(1-smooth(8.5,11.5,r+n2*2))*(.8+n*.3));cv*=smooth(7,11,r)}
   let em=0;for(const e of L.embers||[]){const r=Math.hypot(x-e.x,z-e.z);if(r<e.r)em=Math.max(em,(1-r/e.r)**2*.5*smooth(.35,.7,n2+.2))}
   return[c[0]*v,c[1]*v,c[2]*v,em,path,cv,0]}},
 plan(L){L.floors=[];L.embers=[];for(const m of L.rooms){if(L.areaI===2&&m.land)L.floors.push({x:m.x,z:m.z-m.r*.12,w:m.r*.62+1.6,h:m.r*.86});if(L.areaI===0&&(m.hub||m.kind==='fight'))L.embers.push({x:m.x+(m.hub?0:Math.sin(m.i*2.4)*m.r*.7),z:m.z+(m.hub?0:Math.cos(m.i*2.4)*m.r*.7),r:m.hub?4.6:2.6})}},
 deco(L,rnd){const I=L.areaI;
  // ---- the forest around
  const bush=['x_shrub1','x_shrub2'],bp=I===2?shrubM:shrub;
  scatter(L,rnd,{step:2,min:-12,max:-.6},(x,z,d,q,ok)=>{const e=-d;
   if(!ok){if(q<.3)L.put(rnd.pick(bush),x,z,{s:rnd.R(.8,1.2),ry:rnd()*TAU,paint:bp,wind:1});else if(q<.5)L.put(ROCK(rnd.pick(ROCKS)),x,z,{s:rnd.R(.6,1.1),ry:rnd()*TAU,paint:dead});else if(q<.62)L.put(rnd.pick(['w_stump_old','w_log']),x,z,{s:rnd.R(1.8,2.6),ry:rnd()*TAU,paint:dead});else if(q<.8)L.put(rnd.pick(GR),x,z,{s:rnd.R(1,1.5),ry:rnd()*TAU,paint:grass,wind:2,cast:false});return}
   if(e<2.4){if(q<.26){const n=I===0&&rnd()<.5?'x_char'+rnd.RI(1,3):rnd.pick(BARE);if(tall(L,x,z,5))L.put(n,x,z,{s:rnd.R(.95,1.45),ry:rnd()*TAU,rz:rnd.R(-.08,.08),paint:n[0]==='x'?undefined:dead,wind:n[0]==='x'?0:1})}else if(q<.46)L.put(ROCK(rnd.pick(ROCKS)),x,z,{s:rnd.R(.8,1.7),ry:rnd()*TAU,paint:dead});else if(q<.62)L.put(rnd.pick(bush),x,z,{s:rnd.R(1,1.6),ry:rnd()*TAU,paint:bp,wind:1});else if(q<.7)L.put('Rock_4_'+rnd.pick('EFGH'),x,z,{s:rnd.R(.8,1.2),ry:rnd()*TAU,paint:dead})}
   else if(q<.56){const s=rnd.R(1.05,1.7);if(tall(L,x,z,5*s,1.4))L.put(q<(I===0?.3:.2)?rnd.pick(BARE):rnd.pick(TREES),x,z,{s,ry:rnd()*TAU,paint:rnd()<(I===0?.6:.3)?dead:dark,wind:1})}});
  // ---- small life on the ground
  scatter(L,rnd,{step:1.15,min:.15,max:99},(x,z,d,q)=>{const p=L.pathD(x,z),n=noise(x*.22+5,z*.22);if(L.boss&&d>1.5&&q<.97)return;
   if(p>1.7&&n>.47&&q<.42)L.put(rnd.pick(GR),x,z,{s:rnd.R(.75,1.3),ry:rnd()*TAU,paint:I===1?straw:I===2?moss:grass,wind:2,cast:false,c:tone(rnd,.75,1.15)});
   else if(p>1.2&&q<.52&&q>.45)L.put('x_leaves'+rnd.RI(1,2),x,z,{ry:rnd()*TAU,s:rnd.R(.8,1.3),cast:false});
   else if(q>.988&&free(L,x,z,1.4))L.put(ROCK(rnd.pick('JK')),x,z,{s:rnd.R(.4,.65),ry:rnd()*TAU,paint:dead,col:.5});
   else if(q>.976)L.put(rnd.pick(['bone_A','skull','ribcage']),x,z,{s:rnd.R(.45,.7),ry:rnd()*TAU,y:.02,cast:false});
   else if(q>.962&&p>1.4)L.put('x_twigs',x,z,{ry:rnd()*TAU,s:1.1,cast:false});
   else if(q>.945&&d<2.4)L.put('w_mushroom_tanGroup',x,z,{s:rnd.R(1.7,2.7),ry:rnd()*TAU,paint:shroom,cast:false});
   else if(q>.935&&d<2&&free(L,x,z,.8))L.put(rnd.pick(['w_stump_squareDetailedWide','w_stump_old']),x,z,{s:rnd.R(2,2.8),ry:rnd()*TAU,paint:dead,col:.5})});
  for(const i of L.isles){isle(L,i,'x_isle',ston);if(rnd()<.5)L.put(I===0?'x_char1':'Tree_Bare_1_'+rnd.pick('ABC'),i.x+i.r*.4,i.z-.3,{s:1.1,ry:rnd()*TAU,paint:I===0?undefined:dead,wind:I===0?0:1})}
  // ---- lamps along the road
  let k=0;onWays(L,9,(x,z,a,sx,sz)=>{if(L.boss&&hyp(x-L.exit.x,z-L.exit.z)<L.exit.r+2)return;const s=k++%2?1:-1,X=x+sx*s*2.7,Z=z+sz*s*2.7;if(L.D(X,Z)>.4&&!L.keep.some(q=>Math.hypot(q.x-X,q.z-Z)<2.4))lampPost(L,X,Z,Math.atan2(-sx*s,-sz*s+.35))});
  spans(L,wood);stairs(L,'x_tread',ston);
  // ---- fences follow the edges near the road
  if(I<2&&!L.boss)for(const e of edgeList(L,2.9,-.5)){const p=L.pathD(e.x,e.z);if(p<5.5&&p>1.7&&noise(e.x*.12,e.z*.12)>.5&&!L.keep.some(q=>Math.hypot(q.x-e.x,q.z-e.z)<2.5))L.put(rnd()<.7?'x_fence':'x_fence_b',e.x,e.z,{ry:e.a,paint:wood,col:.3})}
  if(I===2)for(const e of edgeList(L,3.9,-.2)){if(noise(e.x*.09,e.z*.09)>.42&&L.pathD(e.x,e.z)>1.9)L.put(rnd()<.6?'fence':'fence_broken',e.x,e.z,{ry:e.a,s:[.98,.95,1],paint:ston,col:.4})}
  if(!L.boss)ASHROOM[I](L,rnd)},
 arena(L,X,rnd){const R0=X.r;L.keep.push({x:X.x,z:X.z,r:R0*.8});
  // The Empty Throne: a drowned-in-leaves hall with no roof. Columns, banners, braziers, and the seat nobody sits in.
  const tx=X.x,tz=X.z-R0-1.6;L.put('x_dais',tx,tz+1.5,{s:[1.05,1.2,.8],paint:ston,y:-.1});L.put('x_throne',tx,tz-.1,{s:1.25,paint:ston,y:.8});lamp(L,tx,tz+2.6,{y:3.4,c:0xff6a24,i:12,r:9,hs:5,h:.7});shaft(L,tx,L.height(tx,tz),tz+1,4,11,0xaab4ff,.2,-.1);
  ring(X.x,X.z,R0-.4,12,(x,z,a,i)=>{const sth=z>X.z+3;if(Math.abs(x-tx)<3.4&&!sth)return;if(sth&&Math.abs(x-L.start.x)<3.2)return;const n=sth?(i%2?'x_col_b':'x_drum'):i%3===1?'x_col_b':'x_col';L.put(n,x,z,{ry:a+(n==='x_drum'?1.2:0),s:1.12,paint:ston,col:.85});if(!sth&&i%2===0){L.put('x_banner2',x+(X.x-x)*.09,z+(X.z-z)*.09+.4,{ry:a+PI*0,s:1.05,paint:cloth})}},PI/12);
  for(const s of[-1,1]){const x=X.x+s*4.6,z=X.z-R0*.78;L.put('x_brazier',x,z,{s:1.25,paint:ston,col:.6});fire(L,x,L.height(x,z)+1.5,z,1.3,0xff7a20);lamp(L,x,z,{y:2.6,c:0xff7a2a,i:11,r:9,h:.8,hs:3.4})}
  for(let i=0;i<9;i++){const a=rnd()*TAU,r=R0*rnd.R(.86,1.02),x=X.x+Math.sin(a)*r,z=X.z+Math.cos(a)*r;L.put(rnd.pick(['x_rubble','x_block_b','x_rubble']),x,z,{s:rnd.R(.6,.9),ry:rnd()*TAU,paint:ston})}},
 amb(P,dt){drizzle(P,dt,7,(x,z)=>{const q=Math.random();if(q<.5)fx.burst({x,y:R(3,6),z,n:1,tex:TEX.leaf,c:[0xb0582a,0x5a2a1c],s:[.2,.16],life:[2.5,4],spd:[.3,1],up:[-1.5,-.8],dir:1.1,arc:.8,drag:.1,spin:R(-3,3),add:0,a:.9});else if(q<.86)fx.burst({x,y:R(.1,2.4),z,n:1,tex:TEX.glow,c:[0xffa040,0xff3a00],s:[.09,.02],life:[1.6,3.2],spd:[.1,.6],up:[.3,1.1],drag:.2,k:2.4});else fx.burst({x,y:.5,z,n:1,tex:TEX.smoke2,c:[0x6a5a78,0x2a2030],s:[4,6.5],life:[5,8],spd:[.2,.5],up:[0,.05],drag:0,add:0,a:.1,flat:1})})}};
/* what stands in each area's rooms */
const ASHROOM=[
 // The Burnt Road: carts that didn't make it, trees still smouldering
 (L,rnd)=>{for(const m of L.rooms){const H=m.hub;
   if(H){L.put('x_char2',H.x,H.z,{s:2.5,ry:1});ring(H.x,H.z,1.9,7,(x,z,a,i)=>L.put(ROCK('EFGH'[i%4]),x,z,{s:rnd.R(.9,1.3),ry:rnd()*TAU,paint:dead}));const y=L.height(H.x,H.z);fire(L,H.x+.6,y+3.4,H.z+.5,1.6,0xff7420);fire(L,H.x-.7,y+5.2,H.z+.2,1.3,0xff7420);fire(L,H.x-.2,y+.5,H.z+1,1.7,0xff7420);lamp(L,H.x,H.z+1.6,{y:3.2,c:0xff7a28,i:16,r:12,hs:7,h:.8})}
   else if(m.kind==='side'){const z=m.z-m.r*.62;if(m.i%2){L.put('w_tent_smallClosed',m.x-1.6,z,{s:3.6,ry:.5,paint:cloth,col:1});L.put('x_firepit',m.x+1.5,z+1,{paint:ston,s:.9,col:.7});fire(L,m.x+1.5,L.height(m.x+1.5,z+1)+.2,z+1,1.1);lamp(L,m.x+1.5,z+1,{y:1.4,c:0xff8a34,i:10,r:8});L.put('w_bedroll',m.x+2.8,z+1.8,{s:2.8,ry:.9,paint:cloth})}else{L.put('shrine_candles',m.x,z,{s:1.25,col:.9});lamp(L,m.x,z+.3,{y:1.7,c:0xffa24a,i:8,r:7})}}
   else if(m.kind==='start'){L.put('w_signpost',m.x-1.9,m.z-1.6,{s:4.2,ry:.3,paint:wood,col:.25});L.put('wagon',m.x-m.r*.72,m.z+.6,{ry:.5,rz:.1,paint:wood,col:1.3})}
   else if(m.kind==='exit'){for(const s of[-1,1]){const x=m.x+s*3.6,z=m.z-m.r*.62;L.put('x_brazier',x,z,{s:1.1,paint:ston,col:.6});fire(L,x,L.height(x,z)+1.35,z,1.15);lamp(L,x,z,{y:2.3,c:0xff7a2a,i:9,r:8})}}
   if(m.kind==='fight'||m.kind==='exit'){for(let t=0,c=0;t<14&&c<2;t++){const a=rnd()*TAU,x=m.x+Math.sin(a)*m.r*.74,z=m.z+Math.cos(a)*m.r*.74;if(!free(L,x,z,1.3,1.5))continue;const n=rnd.pick(['wagon','w_cart_high','x_log','x_char3','gravemarker_A']);L.put(n,x,z,{s:n==='wagon'?1:n==='w_cart_high'?3:n==='x_log'?1:1.2,ry:rnd()*TAU,rz:n==='wagon'?.32:n==='w_cart_high'?.4:0,y:n==='wagon'?.2:0,paint:n[0]==='x'?undefined:wood,col:n==='wagon'?1.3:.7});L.keep.push({x,z,r:1.6});c++;if(n==='wagon'){for(let i=0;i<3;i++)L.put(rnd.pick(['barrel_small','box_small','w_wheel','crate_small']),x+rnd.R(-2.4,2.4),z+rnd.R(-1,2.2),{s:rnd.R(.8,1),ry:rnd()*TAU,rz:rnd.R(-.3,.3)});}}}}},
 // Scarecrow Fields: furrows, dead corn, straw men that are not all straw
 (L,rnd)=>{const plot=(x,z,w,h,crop)=>{const nx=Math.round(w),nz=Math.round(h/2);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const X=x+i-(nx-1)/2,Z=z+(j-(nz-1)/2)*2;if(L.D(X,Z)<-1.6||L.pathD(X,Z)<1.9)continue;L.put('x_furrow',X,Z,{s:[1.05,1,1],cast:false,c:tone(rnd,.85,1.1)});for(let k=0;k<2;k++)if(rnd()<.62)L.put(crop,X+rnd.R(-.15,.15),Z-.5+k,{s:crop==='w_crops_wheatStageB'?rnd.R(1.7,2.2):rnd.R(1.3,1.7),ry:rnd()*TAU,paint:crop==='w_crops_wheatStageB'?wheat:straw,wind:crop==='w_crops_wheatStageB'?2:1,cast:crop!=='w_crops_wheatStageB',c:tone(rnd,.8,1.1)})}};
  for(const m of L.rooms){if(m.kind==='start'){L.put('w_signpost',m.x-1.9,m.z-1.6,{s:4.2,ry:.3,paint:wood,col:.25});L.put('haybale',m.x+m.r*.6,m.z+1,{ry:.4,s:1.1,col:.7,paint:straw});continue}
   if(m.land){const x=m.x,z=m.z-m.r-2.6;L.put('windmill',x+2.2,z,{s:6.4,ry:.1,paint:ramp('ashMl',[40,30,34],[146,116,96],.1,.75)});L.put('x_house',x-4.8,z-.6,{s:1,ry:.12});lamp(L,x-4.8,z+3.2,{y:1.8,c:0xff9a3c,i:8,r:8});lamp(L,x+2.2,z+3.4,{y:1.4,c:0xff9a3c,i:7,r:7});plot(m.x-m.r*.55,m.z+m.r*.25,4,8,'w_crops_wheatStageB');plot(m.x+m.r*.6,m.z-m.r*.05,4,8,'w_crops_wheatStageB');const sx=m.x+m.r*.2,sz=m.z-m.r*.35;L.put('wagon_hay',m.x-m.r*.5,m.z-m.r*.55,{ry:1.2,paint:straw,col:1.5});L.put('scarecrow',sx,sz,{s:1.35,col:.4,ry:.1});continue}
   if(m.kind==='side'){L.put('scarecrow',m.x-1.6,m.z-m.r*.6,{s:1.3,col:.4,ry:.2});L.put('pumpkin_orange_jackolantern',m.x+1.2,m.z-m.r*.62,{s:.9,ry:.1,col:.5});lamp(L,m.x+1.2,m.z-m.r*.62+.5,{y:.9,c:0xffa030,i:7,r:6,hs:1.6});for(let i=0;i<4;i++)L.put(rnd.pick(['pumpkin_orange','pumpkin_orange_small','pumpkin_yellow']),m.x+rnd.R(-3,3),m.z-m.r*rnd.R(.5,.75),{s:rnd.R(.8,1.1),ry:rnd()*TAU});continue}
   const s=rnd()<.5?1:-1;plot(m.x+s*m.r*.62,m.z+rnd.R(-1,1),4,rnd.RI(3,4)*2,rnd()<.7?'w_crops_wheatStageB':'w_crops_cornStageD');if(rnd()<.6)plot(m.x-s*m.r*.7,m.z-m.r*.3,3,6,'w_crops_wheatStageB');
   for(let t=0,c=0;t<16&&c<3;t++){const a=rnd()*TAU,x=m.x+Math.sin(a)*m.r*.72,z=m.z+Math.cos(a)*m.r*.72;if(!free(L,x,z,1,1.3))continue;const n=['scarecrow','haybale','pumpkin_orange','w_cart'][c===0?0:rnd.RI(1,3)];L.put(n,x,z,{s:n==='w_cart'?3:n==='scarecrow'?1.3:1.05,ry:n==='scarecrow'?rnd.R(-.5,.5):rnd()*TAU,paint:n==='haybale'?straw:n==='w_cart'?wood:undefined,col:.5});L.keep.push({x,z,r:1.2});if(n==='haybale'&&rnd()<.5)L.put('pitchfork',x+.9,z,{y:1.2,rz:.25,paint:wood});c++}}
  scatter(L,rnd,{step:1.5,min:-5,max:-.4},(x,z,d,q,ok)=>{if(q<.4&&noise(x*.1+3,z*.1)>.45&&(ok||q<.12))L.put('w_crops_cornStageD',x,z,{s:ok?rnd.R(1.5,2):1,ry:rnd()*TAU,paint:straw,wind:1,c:tone(rnd,.7,1)})})},
 // The Hollow Chapel: graves in rows, a nave without a roof
 (L,rnd)=>{const GV=['grave_A','grave_A_destroyed','grave_B','gravestone','gravemarker_B'];for(const m of L.rooms){
   if(m.land){const w=m.r*.62,x=m.x,z=m.z,n=3;for(let i=-1;i<=1;i++)L.put(i===0?'x_gothic':'x_gothic'+(rnd()<.5?'_b':''),x+i*4,z-m.r*.93,{paint:ston,s:[1,1.25,1],col:1.7});for(const s of[-1,1])for(let i=0;i<4;i++){const Z=z-m.r*.72+i*4;L.put(i<2&&rnd()<.6?'x_gothic':i<3?'x_gothic_b':'x_wall_low',x+s*(w+1.6),Z+1.6,{ry:-s*PI/2,paint:ston,col:.8});if(L.D(x+s*(w+1.6),Z+1.6)>0)for(const o of[-1.2,1.2])L.addCol(x+s*(w+1.6),Z+1.6+o,.7)}
    for(const s of[-1,1])for(let i=0;i<3;i++){const X=x+s*3.3,Z=z-m.r*.3+i*2.3;if(L.pathD(X,Z)>1.5)L.put(rnd()<.6?'x_pew':'x_pew_b',X,Z,{paint:wood,ry:PI+rnd.R(-.12,.12),col:.7})}L.put('w_altar_stone',x,z-m.r*.66,{s:2.4,paint:ston,col:1.2});for(const s of[-1,1]){L.put('x_candles',x+s*2.1,z-m.r*.66,{s:1.3});lamp(L,x+s*2.1,z-m.r*.64,{y:1.2,c:0xffb050,i:8,r:7})}shaft(L,x,L.height(x,z-m.r*.6),z-m.r*.55,3.6,10,0xa8b8ff,.3,-.18);L.keep.push({x,z:z-m.r*.66,r:2});continue}
   const row=m.kind==='side'?2:rnd.RI(2,3),s=rnd()<.5?1:-1;if(m.kind==='side'){L.put('crypt',m.x,m.z-m.r-2.2,{s:.8,paint:ston});lamp(L,m.x,m.z-m.r*.62,{y:1.6,c:0xffa24a,i:8,r:7});L.put('plaque_candles',m.x+1.8,m.z-m.r*.55,{s:.9,paint:undefined,col:.7})}
   if(m.kind==='start'){L.put('fence_gate',m.x-3.4,m.z+m.r*.5,{ry:.6,paint:ston});continue}
   for(let j=0;j<row;j++)for(let i=0;i<4;i++){const X=m.x+s*(m.r*.38+j*2.3),Z=m.z-m.r*.45+i*2.2+rnd.R(-.2,.2);if(!free(L,X,Z,.9,1.5)||rnd()<.18)continue;L.put(rnd.pick(GV),X,Z,{s:rnd.R(.85,1.05),ry:rnd.R(-.25,.25),rz:rnd.R(-.09,.09),paint:ston,col:.5});if(rnd()<.18){L.put('candle_melted',X+.7,Z+.6,{s:.7});halo(L,X+.7,L.height(X,Z)+.6,Z+.6,1.1,0xffa040,.5)}}
   if(m.kind==='exit'||rnd()<.5){const x=m.x-s*m.r*.66,z=m.z-m.r*.2;if(free(L,x,z,1)){L.put(rnd.pick(['post_skull','w_cross_column','x_sarc_open']),x,z,{s:1.2,ry:.2,paint:ston,col:.6})}}}
  scatter(L,rnd,{step:5,min:-1,max:4},(x,z,d,q)=>{if(q<.5)mist(L,x,L.height(x,z)+.5,z,rnd.R(6,10),0x707aa8,.2)})}];
