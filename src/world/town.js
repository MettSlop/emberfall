// Cinderhold: the last lit town, built by hand. enterTown() loads it. It heals as S.cleared grows: ruins become houses, dead lamps burn, banners go up, people come home.
// Other files: FOLK.id = the walking/standing person (Actor) while in town; setMark(id=>'!'|'?'|null) puts a mark over someone's head; TOWNHOOK functions run once the town is built.
import {Level} from './level.js';
import {scatter,flora,tone,mix} from './biomes.js';
import {G} from '../sim/game.js';
import {S,save} from '../core/state.js';
import {loadLevel,placePlayer,finishArea,addThing,prop,BASE_PACKS} from '../sim/area.js';
import {Actor} from '../sim/actor.js';
import {foe} from '../data/foes.js';
import {CAST} from '../data/cast.js';
import {REG} from '../data/regions.js';
import {dyePaint} from '../sim/look.js';
import {loadPacks,geo,makeActor,hasMesh} from '../gfx/assets.js';
import {stage,addLight} from '../gfx/stage.js';
import {T,propMat} from '../gfx/mat.js';
import * as fx from '../gfx/fx.js';
import {TEX} from '../gfx/fx.js';
import {fbm,noise,rng,lerp,sat,smooth,TAU,R,pick,chance,dist,angTo,emit,on,fmt} from '../core/util.js';
import {sfx,music} from '../core/audio.js';
import {say} from '../ui/hud.js';
export const FOLK={},TOWNHOOK=[];let markF=()=>null;export const setMark=f=>{markF=f};
const CX=30,CZ=31,W=60,H=56;
const MOOD={fog:0x121a36,near:36,far:84,sky:0x8a9ccc,ground:0x40343e,hemi:1.5,sun:0xb4c4f4,sunI:1.7,sunDir:[-.55,1,.55],rim:0x7f9be8,emberI:3.2,grade:{lo:[.94,.97,1.12],hi:[1.06,1,.92],sat:1.04,con:1.08,exp:1.16,vig:.42,bloom:.72}};
/* ---------- paint ---------- */
const ROOF={slate:[[28,38,64],[98,120,160]],moss:[[28,46,42],[96,128,96]],wine:[[56,20,34],[150,62,66]],plum:[[42,32,58],[112,92,136]],rust:[[66,30,22],[176,96,56]],teal:[[18,46,56],[80,136,140]]};
const hsh=(x,y,z)=>{const h=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return h-Math.floor(h)};
/* roofs take a colour, windows light up (lit = share of them), wood and stone go cooler for the night */
const house=(roof,lit,seed=1,wall=[1,.95,.86])=>({key:'th'+roof+lit+'.'+seed+wall,fn:(r,g,b,x,y,z)=>{const M=Math.max(r,g,b),m=Math.min(r,g,b),l=(r*.3+g*.6+b*.1)/255;
 if(r>g&&g>b&&r-b>6&&r-b<30&&r<178&&r>96)return hsh(Math.round(x*7+z*5)+seed,Math.round(y*4),Math.round(z*5))<lit?[255,168,78,210]:[34,40,62,0];
 if(r>140&&g<80&&b<90&&r-g>84){const q=ROOF[roof],k=sat((r-120)/110+(g-30)/160);return[...mix(q[0],q[1],k).slice(0,3),0]}
 if(r>205&&g>104&&b<92&&r-b>120)return[r,g,b,/smith/.test(roof)?200:0];
 if(M-m<34)return M>178?[r*wall[0]*.8,g*wall[1]*.8,b*wall[2]*.8,0]:[r*.76,g*.8,b*.96,0];
 return timber(r,g,b)}});
const smithy={key:'thsmith',fn:(r,g,b,x,y,z)=>{const q=house('slate',.9,3).fn(r,g,b,x,y,z);return r>190&&g>84&&b<110&&r-b>100?[255,140,40,240]:q}};
const iron={key:'tiron',fn:(r,g,b)=>{const l=(r+g+b)/765;return[40+l*70,38+l*66,48+l*78]}};
/* the kit's oxblood wood becomes weathered brown; stone keeps its grey */
const timber=(r,g,b)=>{const l=Math.min(1,(r*.3+g*.6+b*.1)/170),q=r-b>34?mix([30,23,25],[152,120,94],l**.9):[r*.7,g*.72,b*.84];return[q[0],q[1],q[2],0]};
const wood={key:'twood',fn:(r,g,b)=>r-b>120&&g>110?[r*.72,g*.68,b*.7,0]:g>r+20||b>r+20?[r*.6,g*.6,b*.66,0]:timber(r,g,b)};
const stone={key:'tstone',fn:(r,g,b)=>{const l=(r+g+b)/765;return[36+l*110,40+l*114,58+l*126,0]}};
const straw={key:'tstraw',fn:(r,g,b)=>[r*.8,g*.74,b*.66,0]};
const dead={key:'tdeadl',fn:(r,g,b)=>r>180&&g>110&&b<140?[70,66,76,0]:timber(r,g,b)};
const lampP={key:'tlamp',fn:(r,g,b)=>r>180&&g>110&&b<140?[255,186,92,235]:timber(r,g,b)};
/* ---------- the plan ---------- */
/* x,z: metres; s: scale of the model (about 7 puts doors at 2.4 m); ry: facing, 0 looks south to the camera */
const HOUSES=[
 {m:'townhall',x:22.2,z:15.4,s:6.5,ry:.06,p:()=>house('plum',.95,5),smoke:1},
 {m:'tavern',x:39.6,z:16.6,s:7,ry:-.12,p:()=>house('rust',.95,2)},
 {m:'blacksmith',x:13.6,z:26.6,s:7.2,ry:.62,p:()=>smithy,smoke:2},
 {m:'market',x:47.3,z:26.4,s:6.2,ry:-.62,p:()=>house('teal',.9,4)},
 {m:'church',x:12.4,z:40.6,s:7,ry:.95,p:()=>house('teal',.95,6)},
 // these heal over time: [bosses beaten, model, share of lit windows]
 {x:12,z:13.8,s:6.6,ry:.42,st:[[0,'b_destroyed',0],[1,'b_scaffolding',0],[2,'home_B',.9]],r:'slate',smoke:1},
 {x:50.6,z:13.6,s:6.8,ry:-.4,st:[[0,'home_B',.35],[3,'home_B',1]],r:'moss',smoke:1},
 {x:5.6,z:33.5,s:6.6,ry:.9,st:[[0,'b_destroyed',0],[2,'b_stage_C',0],[3,'home_A',1]],r:'wine',smoke:1},
 {x:54.6,z:36.4,s:6.6,ry:-.9,st:[[0,'home_A',.3],[1,'home_A',1]],r:'rust',smoke:1},
 {x:4.8,z:21.5,s:7,ry:.7,st:[[0,'home_A',0],[4,'home_B',.9]],r:'plum'},
 {x:55.6,z:23.5,s:6.4,ry:-.7,st:[[0,'b_destroyed',0],[4,'b_scaffolding',0],[5,'windmill',.9]],r:'plum'}];
const stageOf=h=>h.st.filter(s=>s[0]<=S.cleared).pop();
/* lamps in the order they are lit again */
const LAMPS=[[24.4,36.6],[36.4,25.4],[27.1,18.6],[37.4,37.6],[20.4,24.2],[41.4,24.6],[34.2,16.4],[18.6,34.2],[33,45],[45.6,33.2],[22.6,42.2],[37.9,43]];
const litLamps=()=>Math.min(LAMPS.length,4+Math.round(S.cleared*1.5));
/* walking graph */
const ring=i=>[CX+Math.sin(i*TAU/8)*5.9,CZ+Math.cos(i*TAU/8)*5.9];
const NODE={f0:ring(0),f1:ring(1),f2:ring(2),f3:ring(3),f4:ring(4),f5:ring(5),f6:ring(6),f7:ring(7),s1:[20.6,30.6],m1:[39.7,30.2],h1:[23.6,23.2],t1:[37.8,22.6],g1:[30.8,15.6],w1:[21.2,37.4],y1:[38.6,36],b1:[30,42],c1:[25.6,42.6]};
const EDGE='f0f1 f1f2 f2f3 f3f4 f4f5 f5f6 f6f7 f7f0 s1f6 s1f5 m1f2 m1f1 h1f5 h1f4 t1f3 t1f4 g1f4 w1f7 w1s1 y1f1 b1f0 c1f0 c1f7 b1c1'.split(' ').map(e=>[e.slice(0,2),e.slice(2)]);
/* things to do: at node n, walk to x,z, face a, play an animation for a while */
const SPOT=[{n:'f1',x:32.7,z:33.2,a:-2.3,an:'Idle_B',w:2},{n:'f7',x:27.2,z:33.1,a:2.4,an:'Idle_A',w:2},{n:'f3',x:32.6,z:28.4,a:-.8,an:'Idle_B',w:2},{n:'f5',x:27.5,z:28.3,a:.8,an:'Idle_A',w:2},
 {n:'m1',x:41.6,z:29.4,a:2.4,an:'Idle_B',w:2},{n:'m1',x:42.6,z:31.6,a:1.9,an:'Interact',w:1.4},{n:'s1',x:19.8,z:31.7,a:-2.2,an:'Idle_A',w:1},{n:'h1',x:23.5,z:21.7,a:3.1,an:'Interact',w:1},{n:'t1',x:38.6,z:21.6,a:3.1,an:'Interact',w:1.2},{n:'w1',x:18.7,z:38.2,a:-1.9,an:'Idle_B',w:1.4},
 {n:'c1',x:24.6,z:41.3,a:-2.6,an:'Working_A',w:1.4},{n:'b1',x:32.4,z:43.2,a:0,an:'Idle_A',w:1},{n:'y1',x:39.6,z:36.8,a:.9,an:'Cheering',w:.8},{n:'g1',x:29,z:15.2,a:.4,an:'Idle_B',w:.8}];
const BARK=[['Cold night.','Mind the ash.','You smell of smoke.','Is it dawn yet?','Wood is short again.','They say the king walks.','You came back!'],['The road is open!','Two lamps lit today.','My roof holds!','Sit by the fire, ember.','Marta sings now. Loudly.'],['I saw a star.','My sister came home.','Bread! Actual bread!','The bell rang by itself.','You look taller.']];
const FALL={smith:['Steel remembers. So do I. Put it on the anvil.','Hit things with the sharp end. You would be amazed.'],trader:['Everything here fell off a cart. Not mine.','Gold is warm. Funny, that.'],priest:['Sit. Bleed quietly. I will be with you.','The fire took the sun. It has not taken manners.'],ilyra:['Still burning? Good. Me too.','North, ember. It is always north.','I dreamed of noon. It was loud and yellow.'],farmer:['Forty years of turnips. In the dark. Ask me how.'],farmhand:['Tam talks to the turnips. They answer him.'],bram:['I hold the door. You go through it. Good arrangement.'],seren:['The snow is quieter than people. I like it here anyway.'],vex:['Your bones are very loud today.'],kit:['I was never near your purse.'],orum:['Small town. Good stones.'],pell:['Eight bells, and the wall still stands.']};
/* ---------- build ---------- */
function build(){const L=new Level(W,H),rnd=rng(77),w=L.walk;L.rnd=rnd;L.rooms=[];L.path=[];
 const circ=[[CX,CZ,10.3],[30,39.6,6.6],[20,30.2,5.2],[40.8,30.2,5.6],[19.8,37.4,4.9],[40.8,38,5.4],[25,42,3.4],[23.7,22.6,4.2],[37.5,22,4]],bx=[[27.6,13.6,34.4,25]];
 for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++){const X=x+.5,Z=z+.5,n=(fbm(X*.3,Z*.3,2)-.5)*1.1;if(circ.some(c=>Math.hypot(X-c[0],Z-c[1])<c[2]+n)||bx.some(b=>X>b[0]+n*.4&&X<b[2]+n*.4&&Z>b[1]&&Z<b[3]))w[z*W+x]=1}
 // houses stand on ground nobody can walk
 const list=HOUSES.map(h=>{const s=h.st&&stageOf(h);return{...h,m:h.m||s[1],p:h.p?h.p():/^b_/.test(s[1])?wood:house(h.r,s[2],h.x|0)}});
 for(const h of list){const b=geo(h.m).boundingBox||(geo(h.m).computeBoundingBox(),geo(h.m).boundingBox),c=Math.cos(h.ry),q=Math.sin(h.ry),pd=.25/h.s;for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++){const dx=(x+.5-h.x)/h.s,dz=(z+.5-h.z)/h.s,lx=dx*c-dz*q,lz=dx*q+dz*c;if(lx>b.min.x-pd&&lx<b.max.x+pd&&lz>b.min.z-pd&&lz<b.max.z+pd)w[z*W+x]=0}}
 L.finish();const far=(x,z)=>Math.hypot((x-CX)/29,(z-28)/25);
 L.hf=(x,z,d)=>{const k=smooth(.92,1.5,far(x,z));return k*(5+fbm(x*.09,z*.09,3)*9)+(d<0?fbm(x*.2,z*.2,2)*.25*Math.min(1,-d*.4):0)};
 // paths from the fire to every door
 const seg=[[CX,CZ,30.9,12],[CX,CZ,17.8,29.4],[CX,CZ,43.4,29.6],[CX,CZ,17.2,38.6],[CX,CZ,42.5,38.6],[26,26,23.4,20.6],[34,26,38.6,20.4],[CX,CZ,30,45]];
 L.pathD=(x,z)=>{let d=1e9;for(const [a,b,c,e]of seg){const dx=c-a,dz=e-b,t=sat(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)),q=Math.hypot(x-a-dx*t,z-b-dz*t);if(q<d)d=q}return d};
 const COB=[96,98,112],CO2=[70,73,90],WARM=[138,120,106],MUD=[60,54,62],GR=[44,60,64],GR2=[62,84,74];
 L.buildGround((x,z,d)=>{const r=Math.hypot(x-CX,z-CZ),n=fbm(x*.22+4,z*.22,3),n2=noise(x*.9,z*.9),p=L.pathD(x,z)+(n-.5)*1.6;let c=mix(CO2,COB,smooth(.3,.7,n));c=mix(c,WARM,(1-smooth(1,2.3,p))*.5);
  if(r<12){const q=r+(n2-.5)*.3,k=Math.abs(q-3.3)<.45||Math.abs(q-8.2)<.4?1:0;c=mix(c,k?[128,120,130]:c,.75);c=mix(c,[70,46,44],(1-smooth(1.4,3,r))*.8)}
  const town=1-smooth(.62,.86,far(x,z)+(n-.5)*.2),edge=1-smooth(-1.4,.9,d+(n-.5)*2.4);c=mix(c,MUD,edge*.8);c=mix(c,mix(GR,GR2,n2),Math.max(1-town,edge*smooth(.45,.62,n)*.8));const v=.9+n2*.2;return[c[0]*v,c[1]*v,c[2]*v,0]},{grain:.5,crack:.85,scale:.26});
 const TINY=/bottle|coin|candle|stool|bucket|journal|Iron_Bar$|Gem|banner|sign|bench|target/;const put=(n,x,z,o={})=>L.put(n,x,z,{paint:wood,nofade:0,cast:!TINY.test(n),...o});
 L.smoke=[];for(const h of list){L.put(h.m,h.x,h.z,{s:h.s,ry:h.ry,paint:h.p});if(h.smoke&&!/^b_/.test(h.m)){const g=geo(h.m).attributes.position;let ty=0,X=0,Z=0,n=0;const lx=h.m==='blacksmith'?0:-9;for(let i=0;i<g.count;i++)if(g.getX(i)>=lx&&g.getY(i)>ty&&!(h.m==='townhall'&&g.getX(i)>.1))ty=g.getY(i);for(let i=0;i<g.count;i++)if(g.getY(i)>ty-.03&&g.getX(i)>=lx&&!(h.m==='townhall'&&g.getX(i)>.1)){X+=g.getX(i);Z+=g.getZ(i);n++}X/=n;Z/=n;const c=Math.cos(h.ry),q=Math.sin(h.ry);L.smoke.push({x:h.x+(X*c+Z*q)*h.s,z:h.z+(-X*q+Z*c)*h.s,y:ty*h.s,k:h.smoke})}}
 // north wall and its gate
 for(let i=-4;i<=4;i++){if(!i)continue;L.put('wall_straight',CX+.9+i*8.3,9.6,{s:4.2,paint:stone})}L.put('wall_straight_gate',CX+.9,9.6,{s:4.6,paint:house('wine',0,1)});for(const s of[-1,1])L.put('tower_base',CX+.9+s*5.4,9.2,{s:4.4,paint:house('slate',1,3)});
 // mountains of dark pine beyond
 const pine=flora('tpine',[[16,28,40],[46,74,84]],[[24,20,30],[54,44,52]],[[40,46,66],[96,106,132]]),gras=flora('tgr',[[34,52,56],[84,112,94]],[[40,36,44],[70,60,60]]);
 for(let z=-8;z<H+8;z+=3)for(let x=-8;x<W+8;x+=3){const X=x+rnd()*2.4,Z=z+rnd()*2.4,f=far(X,Z);if(f<.99||Z>44&&Math.abs(X-CX)<17||list.some(h=>Math.hypot(h.x-X,h.z-Z)<6.4)||Z<13.5&&Z>6)continue;if(rnd()<.6)L.put(rnd.pick(['Tree_4_A','Tree_4_B','Tree_5_A','Tree_5_B','Tree_5_C','Tree_4_C']),X,Z,{s:rnd.R(.95,1.5),ry:rnd()*TAU,paint:pine,wind:1,cast:false});else L.put('Rock_4_'+rnd.pick('ABCDEF'),X,Z,{s:rnd.R(1.2,2.4),ry:rnd()*TAU,paint:pine,cast:false})}
 // low green at the edges
 scatter(L,rnd,{step:1.1,min:-5,max:.55,pad:0},(x,z,d,q)=>{if(z<13.5||list.some(h=>Math.hypot(h.x-x,h.z-z)<h.s*.62))return;if(q<.34)L.put(rnd.pick(['Grass_1_C_Singlesided','Grass_2_C_Singlesided','Grass_1_D_Singlesided','Grass_2_D_Singlesided']),x,z,{s:rnd.R(.8,1.3),ry:rnd()*TAU,paint:gras,wind:2,cast:false,c:tone(rnd,.75,1.15)});else if(q<.4&&d<-.4)L.put('Bush_'+rnd.pick(['1_E','1_F','4_D','4_E']),x,z,{s:rnd.R(.6,1),ry:rnd()*TAU,paint:pine,wind:1})});
 // the south edge: a low wall and the dark valley below it
 for(let i=0;i<7;i++){const x=18.6+i*3.85;if(i===3)continue;L.put('barrier_half',x,46.6+Math.abs(i-3)*-.55,{s:1.7,ry:(i-3)*.14,paint:stone})}
 /* --- furniture --- */
 const col=(x,z,r)=>L.addCol(x,z,r);
 // smithy yard
 put('grindstone',16.4,33.2,{s:.95,ry:2.2,col:.9,paint:iron});put('barrel_small_stack',22.7,26,{s:.9,ry:.5,col:.9});put('Iron_Bars',15.6,31.6,{s:1,ry:.3,col:.6,paint:iron});put('bucket_metal',20.8,27.4,{s:.7,col:.4,paint:iron});put('Wood_Log_Stack',23.2,27.7,{s:.9,ry:1.2,col:.8});
 // market stall
 put('table_long_tablecloth',42.4,28.2,{s:1.05,ry:.96,paint:{key:'tcl',fn:(r,g,b)=>r>150&&g<90?[126,48,54,0]:[r*.74,g*.68,b*.72,0]}});col(41.7,28.7,.75);col(43.2,27.6,.75);col(42.4,28.2,.8);
 for(const [n,x,z,s] of [['bottle_A_green',41.6,28.9,.75],['bottle_C_brown',42.1,28.3,.7],['coin_stack_small',42.8,28,.45],['Gem_Medium',43.4,27.5,.8],['journal_closed',42.6,28.6,.6]])L.put(n,x,z,{s,y:1.05+(n==='journal_closed'?.2:n[0]==='G'?.2:0),ry:x*9,paint:n[0]==='b'||n[0]==='j'?wood:undefined});
 put('crates_stacked',46.6,31.8,{s:.85,ry:.5,col:1.1});put('barrel_small',44.7,32.6,{s:1,col:.55});put('box_small_decorated',45.6,33.9,{s:.75,ry:.9,col:.6});put('Gems_Sack',44.2,26.2,{s:.6,ry:.4});
 // shrine of Sister Wen
 for(const [x,z,s] of [[16.6,37.2,1.1],[17.6,41.1,1.1]])L.put('shrine_candles',x,z,{s,ry:1.2,col:.6,paint:stone});for(const [x,z] of [[15.9,36.4],[18.4,41.5],[16.5,42.3]])L.put('candle_triple',x,z,{s:.8,ry:x});for(const [n,x,z] of [['gravestone',20.8,42.7],['gravemarker_A',19.2,43.4],['gravemarker_B',17.6,34.2]])L.put(n,x,z,{s:.9,ry:x*3%.8-.4,paint:stone});
 // training yard
 for(const [x,z,a] of [[38.9,42.6,.55],[42.6,43.7,0],[46,41.6,-1],[46.6,37.8,Math.PI/2]]){put('fence_seperate',x,z,{s:.82,ry:a});for(const k of[-1.2,0,1.2])col(x+Math.cos(a)*k,z-Math.sin(a)*k,.5)}put('weaponrack',45.4,35.6,{s:7,ry:-1.1,col:.6});put('target',46.2,40,{s:6,ry:-1.2});put('haybale',39.2,41,{s:1,ry:.4,col:.9,paint:straw});
 // tavern tables, well, notice board, cart
 put('table_round_medium',42.6,22.8,{s:.85,col:.85});put('stool_round',41.4,23.5,{s:.9});put('stool_round',43.8,22.2,{s:.9});for(const [x,z] of [[42.4,22.6],[42.9,23.1]])put('bottle_B_brown',x,z,{s:.55,y:.86});put('keg',36,20.2,{s:.7,ry:.4,col:.8});put('barrel_large',34.9,21.2,{s:.65,col:.7});
 L.put('well',24.8,39.6,{s:3.1,ry:.5,paint:house('slate',0),col:1.05});put('wagon_hay',34.8,43.9,{s:.62,ry:1.2,paint:straw});col(34,44.2,1);col(35.6,43.6,1);put('bucket',26.3,40.8,{s:.5});
 for(const [x,z,a] of [[25.6,29.2,1.2],[33.9,34.3,-2.2]]){put('bench',x,z,{s:1.05,ry:a});col(x,z,.55)}
 put('sign_both',27.3,14.9,{s:1.1,ry:.2,col:.35});
 // lamps
 L.lamps=LAMPS.map(([x,z],i)=>{const on=i<litLamps(),a=Math.atan2(CX-x,CZ-z)+Math.PI/2;L.put('post_lantern',x,z,{s:1.2,ry:a,paint:on?lampP:dead,col:.3});const dx=Math.cos(a)*-.9,dz=Math.sin(a)*.9;const l={x:x+dx,z:z+dz,y:2.75,on};if(on)l.l=addLight({x:l.x,z:l.z,y:2.9,c:0xffa04a,i:9.5,r:8.5,flick:.12});return l});L.lights.push(...L.lamps.filter(l=>l.l).map(l=>l.l));
 // six poles round the square: one banner for every crown brought down
 const BN=['brown','white','yellow','green','blue','red'];L.poles=REG.map((r,i)=>{const a=[2.05,2.62,-2.62,-2.05,-1.25,1.25][i],x=CX+Math.sin(a)*9.4,z=CZ+Math.cos(a)*9.4;if(i<S.cleared)put('post',x,z,{s:[.8,1.25,.8],col:.3});if(i<S.cleared)L.put('banner_shield_'+BN[i],x,z+.12,{s:1.15,y:.55,wind:0});return{x,z,r:i}});
 // strings of lanterns once the town dares to celebrate
 if(S.cleared>=3)L.strings=[[0,1],[1,2],[2,3]].slice(0,S.cleared-2).map(([a,b])=>string(L,L.poles[a],L.poles[b]));
 brazier(L);L.finishProps();L.start={x:CX,z:CZ+4.9};L.exit={x:CX+.9,z:13};return L}
/* a sagging rope with small lights */
function string(L,a,b){const pt=[],n=14,l=[];for(let i=0;i<=n;i++){const t=i/n;pt.push(new T.Vector3(lerp(a.x,b.x,t),4.7-Math.sin(t*Math.PI)*1.1,lerp(a.z,b.z,t)));if(i%2)l.push(pt[i])}const g=new T.TubeGeometry(new T.CatmullRomCurve3(pt),24,.03,4),c=new Float32Array(g.attributes.position.count*4);for(let i=0;i<c.length;i+=4)c.set([.16,.14,.18,0],i);g.setAttribute('color',new T.BufferAttribute(c,4));L.group.add(new T.Mesh(g,pmat()));return l}
let pm;const pmat=()=>pm||(pm=propMat({fade:0}));
const turned=(pts,col,seg=16)=>{const g=new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),seg).toNonIndexed();g.computeVertexNormals();const n=g.attributes.position.count,c=new Float32Array(n*4);for(let i=0;i<n;i++){const t=(i/3|0),k=.82+.3*hsh(t,1,2);c.set([col[0]/255*k,col[1]/255*k,col[2]/255*k,0],i*4)}g.setAttribute('color',new T.BufferAttribute(c,4));const m=new T.Mesh(g,pmat());m.castShadow=m.receiveShadow=true;return m};
function brazier(L){const g=new T.Group();g.position.set(CX,0,CZ);const st=turned([[0,.36],[2.05,.36],[2.15,.3],[2.15,0]],[92,96,120],10),s2=turned([[0,.74],[1.45,.74],[1.55,.68],[1.6,.36]],[108,108,130],10),bowl=turned([[0,1.5],[.55,1.52],[1,1.72],[1.3,2.12],[1.42,2.16],[1.44,2.06],[1.15,1.56],[.6,1.22],[.42,.98],[.62,.74]],[58,54,66],12);const coal=turned([[0,2.16],[.7,2.08],[1.24,1.96]],[60,30,26],9);const cg=coal.geometry.attributes.color;for(let i=0;i<cg.count;i++){const h=hsh(i/3|0,5,1);cg.setXYZW(i,h>.45?1:.2,h>.45?.36:.09,.08,h>.45?.95:.1)}g.add(st,s2,bowl,coal);for(let i=0;i<4;i++){const a=i*TAU/4+.785,f=new T.Mesh(geo('pillar',stone.key,stone.fn),pmat());f.scale.set(.42,.32,.42);f.position.set(Math.sin(a)*1.9,.1,Math.cos(a)*1.9);f.castShadow=true;g.add(f)}L.group.add(g);L.addCol(CX,CZ,2.2)}
/* ---------- people ---------- */
const adj={};for(const [a,b] of EDGE){(adj[a]||(adj[a]=[])).push(b);(adj[b]||(adj[b]=[])).push(a)}
const route=(a,b)=>{const q=[[a]],seen=new Set([a]);while(q.length){const p=q.shift(),e=p[p.length-1];if(e===b)return p;for(const n of adj[e])if(!seen.has(n)){seen.add(n);q.push([...p,n])}}return[b]};
class Folk extends Actor{
 constructor(id,spec,o={}){super({team:'t',r:.42,hgt:2.1*(spec.scale||1),id,npc:1,...o});this.A=makeActor(spec);G.level.group.add(this.A.root);this.A.root.scale.setScalar(spec.scale||1);this.t0=R(0,9)}
 stand(x,z,a,an='Idle_A'){this.at(x,z);this.ang=this.home=a;this.place();this.idleN=an;this.A.loop(an,0);this.A.mixer.update(R(0,2));return this}
 seen(){const P=G.P,b=P.z-this.z;return b>-10&&b<25&&Math.abs(this.x-P.x)<7.5+Math.max(0,b)*.22}
 update(dt){this.t+=dt;const P=G.P,vis=this.seen();this.A.root.visible=vis;if(vis){const c=dist(this,P)<7.5;if(c!==this.sh){this.sh=c;this.A.root.traverse(o=>{if(o.isMesh)o.castShadow=c&&this.id!=='ilyra'})}}this.walk?this.roam(dt,P):this.look(dt,P);if(vis){this.place();this.A.update(dt);if(this.text){this.tt-=dt;const a=Math.min(1,this.tt*2);if(this.tt<=0)this.text=null;else fx.label(this.x,this.y+this.hgt+.5,this.z,this.text,15,0xf2e6d2,a)}const m=markF(this.id);if(m&&!this.text)fx.label(this.x,this.y+this.hgt+.35+Math.sin(G.time*3)*.08,this.z,m,34,0xffc24a,1,0,m==='!'?'g':'')}}
 look(dt,P){const d=dist(this,P),near=d<4.2&&this.eye!==0;this.face(near?angTo(this,P):this.home,dt,near?6:3);if(this.tickF&&vis2(this))this.tickF(dt)}
 roam(dt,P){let v=0;const d=dist(this,P);if(d<1.25&&P.alive){const a=d>.05?angTo(P,this):this.ang+1.5;this.step(dt,Math.sin(a)*1.8,Math.cos(a)*1.8)}if(d<2.6&&!this.kid){this.face(angTo(this,P),dt,8);if((!this.hey||G.time-this.hey>25)&&G.time-barkT>5){this.hey=barkT=G.time;this.speak(pick(BARK[Math.min(2,Math.floor(chance(.6)?S.cleared/2:0))]));if(chance(.4))this.A.shot('Waving@up',{dur:1.6})}this.loco(0);return}
  if(this.busy>0){this.busy-=dt;this.face(this.spot.a,dt,5);this.loco2(this.spot.an);if(this.busy<=0){this.node=this.spot.n;this.next()}return}
  const g=this.path[0];if(!g){this.busy=R(5,13);return}const a=Math.atan2(g[0]-this.x,g[1]-this.z),l=Math.hypot(g[0]-this.x,g[1]-this.z);if(l<.35){this.path.shift();return}v=this.spd;this.face(a,dt,6);let vx=Math.sin(a)*v,vz=Math.cos(a)*v;for(const f of crowd)if(f!==this){const dx=this.x-f.x,dz=this.z-f.z,q=dx*dx+dz*dz;if(q<1.1&&q>1e-4){const s=Math.sqrt(q);vx+=dx/s*(1.05-s)*3+dz/s*.5;vz+=dz/s*(1.05-s)*3-dx/s*.5}}this.step(dt,vx,vz);this.loco2(this.kid?'Running_A':this.wk||'Walking_A',this.kid?.8:v/1.5)}
 loco2(n,ts=1){this.A.loop(n,.25,ts)}
 next(){const w=SPOT.filter(s=>!s.by&&s!==this.spot);if(this.spot)this.spot.by=null;let t=w.reduce((a,s)=>a+s.w,0)*Math.random(),s=w[0];for(const q of w){t-=q.w;if(t<0){s=q;break}}s.by=this;this.spot=s;this.path=[...route(this.node,s.n).map(n=>[NODE[n][0]+R(-.6,.6),NODE[n][1]+R(-.6,.6)]),[s.x,s.z]];if(this.kid)this.busy=0}
 speak(s,t=2.8){this.text=s;this.tt=t}
}
const vis2=f=>f.A.root.visible;
let crowd=[],barkT=-9;
/* everyday clothes: any body, any head, dyed */
const PPL=[['farmer_a','farmer_b/Head','farmer_a/Hat'],['druid','barbarian/Head'],['farmer_b','witch/Head'],['cleric','lorekeeper/Head'],['lorekeeper','ranger/Head'],['farmer_a','paladin/Head'],['witch','engineer/Head'],['druid','rogue/Head'],['farmer_b','mage/Head','farmer_b/Hat'],['engineer','knight/Head']];
const limbs=n=>['Body','ArmLeft','ArmRight','LegLeft','LegRight'].map(p=>n+'/'+p);
function person(i,rnd,scale){const [b,h,hat]=PPL[i%PPL.length],look={head:h,hair:rnd.RI(0,5),skin:rnd.RI(0,5),dye:rnd.RI(1,9)};if(/paladin/.test(h))look.skin=rnd.RI(3,5);return{parts:[...limbs(b),h,...(hat?[hat]:[])],paint:dyePaint(look),scale:scale||rnd.R(.86,.98),rim:.9}}
function people(L){crowd=[];for(const k in FOLK)delete FOLK[k];const add=f=>{crowd.push(f);if(f.id)FOLK[f.id]=f;return f};
 const talk=(id,x,z,a,o={})=>{const C=CAST[id];if(!C)return;const hold=Object.fromEntries(Object.entries(C.spec.hold||{}).filter(([k,h])=>hasMesh(h.m||h)));const f=add(new Folk(id,{...C.spec,hold,...(id==='ilyra'&&!C.spec.paint?{tint:[1,.5,.16,.62],rim:2.6}:{})}).stand(x,z,a,o.an||(C.idle==='Hammering'?'Idle_A':C.idle)||'Idle_A'));f.n=C.n;L.addCol(x,z,.5);f.thing=addThing({x,z,r:o.r||1.9,label:C.n,icon:'talk',id,folk:f,use(){f.A.shot('Waving@up',{dur:1.4});emit('talk',id);fallback(id)}});return f};
 const il=talk('ilyra',CX+2.55,CZ+2.1,.35,{r:1.75});il.A.mat.u.uGlow.value.set(.4,.11,.0);il.tickF=dt=>{il.fly=.12+Math.sin(G.time*1.7)*.07;if(chance(dt*16))fx.burst({x:il.x,y:R(.3,1.9),z:il.z,n:1,tex:TEX.flame,c:[0xffb84a,0xff3a00],s:[.55,.06],life:[.35,.7],spd:[0,.3],up:[.7,1.6],rad:.35,k:1.1});if(chance(dt*4))fx.burst({x:il.x,y:1.6,z:il.z,n:1,tex:TEX.glow,c:[0xffd080,0xff5010],s:[.12,.02],life:[.9,1.7],spd:[.1,.5],up:[.7,1.6],rad:.4,k:2.6});fx.im(il.x,il.y+1.1,il.z,3.4,TEX.glow,0xff7a2a,.28)};
 // Marta works the anvil: a blow, sparks, a breath
 const ma=talk('smith',18.1,29.1,.95,{r:1.7});L.anvil={x:19.25,z:29.75};L.put2;ma.eye=0;ma.hit=0;ma.A.loop('Hammering',0);ma.idleN='Hammering';const HD=ma.A.dur('Hammering')||1;ma.tickF=dt=>{const d=dist(ma,G.P);if(d<2.1){ma.face(angTo(ma,G.P),dt,7);ma.A.loop('Idle_A',.25);return}ma.A.loop('Hammering',.25);ma.hit+=dt;if(ma.hit>HD){ma.hit-=HD;const v={x:19.2,y:1,z:29.7};fx.burst({...v,n:9,tex:TEX.spark2,c:[0xffffff,0xff8a20],s:[.34,.06],life:[.18,.45],spd:[1.5,5],up:[1.5,4.5],grav:13,k:2.2});fx.flash(v.x,v.z,0xffa040,7,4,.16);sfx('anvil',ma,.5)}};
 const od=talk('trader',43.9,29.3,-1.05);const we=talk('priest',18.5,39.2,1.1);talk('farmer',23,42.9,2.2,{an:'Idle_B'});if(S.cleared>=1)talk('farmhand',36.8,42.3,-2.4);else talk('farmhand',36.6,42.2,-2.4,{an:'Sit_Floor_Idle'});
 // friends you have met keep to the tavern side
 const pl=[[36.3,24.6,-.5],[40.7,24.9,-1],[34.6,18.6,-.2],[25.3,24.8,.7],[26.4,20.6,.4],[33.9,39.6,2.8]];let i=0;for(const id of['bram','seren','vex','kit','orum','pell'])if(S.comps&&S.comps[id]&&S.comp!==id&&CAST[id]){const p=pl[i++];talk(id,...p)}
 // the watch at the gate
 const guard=(x,z,a)=>{const f=add(new Folk(null,{parts:[...limbs('knight'),'knight/Head','knight/Helmet'],hold:{r:'halberd'},paint:dyePaint({head:'knight/Head',dye:6,skin:(x|0)&3}),scale:.98,rim:.9}).stand(x,z,a));L.addCol(x,z,.5);return f};guard(27.9,13.4,.25);if(S.cleared>=2)guard(33.9,13.4,-.25);
 // two at the tavern table
 const sit=(k,x,z,a)=>{const f=add(new Folk(null,person(k,rng(k*7+3),.92)).stand(x,z,a,'Sit_Chair_Idle'));f.fly=-.02;f.eye=0;f.tickF=dt=>{if(chance(dt*.06))f.A.shot(chance(.5)?'Cheering@up':'Waving@up',{dur:1.8})};return f};sit(1,43.75,22.25,-1.15);if(S.cleared>=1)sit(9,41.45,23.5,1.95);
 // walkers, and a child who never walks
 const rnd=rng(S.made%997+3),n=Math.min(8,3+S.cleared),ns=Object.keys(NODE);for(let k=0;k<n;k++){const f=add(new Folk(null,person(k+2,rnd)));f.walk=1;f.spd=rnd.R(1.15,1.6);f.wk=rnd.pick(['Walking_A','Walking_B','Walking_C']);f.node=ns[k*3%ns.length];f.at(...NODE[f.node]);f.next();if(chance(.6)){f.at(f.spot.x,f.spot.z);f.path=[];f.busy=R(1,9)}}
 if(S.cleared>=1||1){const k=add(new Folk(null,person(0,rnd,.66)));k.walk=k.kid=1;k.spd=3.6;k.node='f2';k.at(...NODE.f2);k.next();
  const dg=add(new Folk('dog',{rig:'cr_wolf',parts:'wolf',scale:.34,tint:[.62,.44,.3,.62],rim:.8}));dg.hgt=.8;dg.at(CX+3,CZ+6);dg.A.loop('Idle',0);let lead=k,paus=0;dg.update=dt=>{dg.t+=dt;const P=G.P;dg.A.root.visible=dg.seen();dg.love=Math.max(0,(dg.love||0)-dt);const T0=dg.love>0?P:lead,d=dist(dg,T0),want=dg.love>0?1.6:1.3;paus-=dt;if(paus>0){dg.A.loop('Idle_2_HeadLow',.3)}else if(d>want){const v=d>4?5:d>2.4?3.4:1.5,a=angTo(dg,T0);dg.face(a,dt,9);dg.step(dt,Math.sin(dg.ang)*v,Math.cos(dg.ang)*v);dg.A.loop(v>3?'Gallop':'Walk',.18,v>3?1:1.1)}else{dg.A.loop('Idle',.25);if(chance(dt*.08))paus=R(1.5,4)}dg.place();if(dg.A.root.visible)dg.A.update(dt);dg.thing.x=dg.x;dg.thing.z=dg.z};
  dg.thing=addThing({x:dg.x,z:dg.z,r:1.5,label:'Pet Soot',icon:'paw-heart',use(){dg.love=22;paus=0;S.flags.petted=(S.flags.petted||0)+1;G.P.A.shot('PickUp',{dur:.9});fx.burst({x:dg.x,y:.9,z:dg.z,n:8,tex:TEX.glow,c:[0xffc070,0xff5a20],s:[.25,.03],life:[.6,1.1],spd:[.2,.8],up:[.8,1.8],k:1.8});sfx('dog',dg);say('Soot',pick(['A warm nose. A slow tail.','He leans on you with his whole weight.','He has decided you are his.','He smells the ash on you and forgives it.']),2.4)}})}
 return{od,we}}
function fallback(id){setTimeout(()=>{if(G.paused||G.scripted||G.area?.kind!=='town'||document.querySelector('.dlg'))return;say(CAST[id],pick(FALL[id]||['...']))},120)}
/* ---------- things and life ---------- */
foe({dummy:{n:'Straw Man',model:{parts:[...limbs('farmer_a')],attach:[{b:'head',m:'pumpkin_orange_jackolantern',scale:.6,pos:[0,.05,0]}],tint:[.95,.66,.36,.3],scale:.95},pack:'ch_town',h:2,r:.5,hp:1,spd:0,still:1,noFalter:1,mass:40,atk:[{a:'none',wind:9e9,max:-99,cd:9e9}]}});
/* it stands, sways when hit, mends itself and counts */
function strawman(f){f.at(f.x,f.z);const x=f.x,z=f.z;f.wob=0;f.update=dt=>{f.t+=dt;f.x=x;f.z=z;f.kx=f.kz=0;f.cur=null;f.faltering=f.broken=0;f.alive=true;f.st={};if(f.hp<f.maxHp){yard.dmg+=f.maxHp-f.hp;yard.t=0;f.hp=f.maxHp;f.wob=Math.min(.6,f.wob+.4)}f.wob=Math.max(0,f.wob-dt);f.ang=f.fa;f.place();const r=f.A.root.rotation;r.z=Math.sin(f.wob*34)*f.wob*.4;r.x=-f.wob*.45;f.anim(dt)}}
const yard={dmg:0,t:9,T:0};
function things(L){const P0={x:CX,z:CZ};
 addThing({...P0,r:3.2,label:'Rest',icon:'campfire',use(){const P=G.P;P.hp=P.maxHp;P.mp=P.s.maxMp;S.pots=Math.max(S.pots,3+(S.flags.potUp||0));sfx('rest');fx.ring({...P0,r:9,c:0xff8a2a,t:.9});L.flare=1;emit('rest',{...P0,town:1});emit('toast','Rested. Potions filled.','#ffc86a');save()}});
 prop('anvil',L.anvil.x,L.anvil.z,{s:1.05,ry:2.4,paint:iron});prop('Iron_Bar',L.anvil.x,L.anvil.z,{y:.84,s:.8,ry:.8,paint:{key:'hot',fn:()=>[255,120,30,230]}});L.addCol(L.anvil.x,L.anvil.z,.7);
 addThing({x:L.anvil.x+.5,z:L.anvil.z+.4,r:1.85,label:'Anvil',icon:'anvil',use(){sfx('anvil',G.P);emit('menu','anvil')}});addThing({x:41.7,z:29.4,r:2,label:'Trade',icon:'shop',use(){emit('menu','shop')}});
 addThing({x:CX+.9,z:13.6,r:2.9,label:'World map',icon:'treasure-map',known:1,use(){sfx('gate');emit('menu','map')}});
 for(const [x,z,a] of [[42.9,38.2,-.9],[42.2,41,-.5],[44.6,40.2,-1.1]]){const f=G.spawn('dummy',x,z,{lv:Math.max(1,S.lv),ang:a,awake:1,noLoot:1});f.fa=a;f.maxHp=f.hp=1e7;strawman(f);L.addCol(x,z,.3)}}
function life(L){const P0={x:CX,y:2.1,z:CZ};let k=.78+Math.min(1,S.cleared*.06);L.fire=addLight({x:CX,z:CZ,y:3.6,c:0xff8a30,i:30+S.cleared*3,r:17,flick:.16,pri:9});L.lights.push(L.fire);L.forge=addLight({x:15.6,z:30,y:1.6,c:0xff6a1a,i:15,r:7,flick:.3,pri:.2});L.lights.push(L.forge);const cand=addLight({x:16.6,z:39.4,y:1.8,c:0xffb060,i:9,r:7,flick:.2});L.lights.push(cand);L.flare=0;let sm=0;
 return dt=>{const P=G.P,near=dist(P,P0)<26;for(const f of crowd)f.update(dt);L.flare=Math.max(0,L.flare-dt*.8);
  if(near){const s=k*(1+L.flare*.8);if(chance(dt*46))fx.burst({...P0,y:2.2,n:1,tex:[TEX.flame,TEX.fire],c:[0xffd060,0xff3000],s:[2.2*s,.3],life:[.45,.95],spd:[0,.5],up:[1.6,3.6*s],rad:.75,drag:.5,k:1.35,rot:R(-.5,.5)});if(chance(dt*9))fx.burst({...P0,y:2.6,n:1,tex:TEX.glow,c:[0xffc870,0xff4000],s:[.16,.03],life:[2,4.4],spd:[.3,1.3],up:[1.4,3],rad:.8,k:2.8,drag:.12});fx.im(CX,3.1,CZ,7.6*s,TEX.glow,0xff7a26,.34+.03*Math.sin(G.time*9));fx.im(CX,.12,CZ,15,TEX.glow,0xff6a1c,.2,1,0,1);if(chance(dt*3))fx.burst({...P0,y:4.6,n:1,tex:TEX.smoke,c:[0x4a4250,0x14121c],s:[1.2,3.4],life:[2.2,3.6],spd:[.1,.5],up:[1.4,2.2],add:0,a:.22,drag:.1})}
  for(const l of L.lamps){if(!l.on||Math.abs(l.x-P.x)>13||l.z-P.z>10||P.z-l.z>30)continue;fx.im(l.x,l.y,l.z,2.3,TEX.glow,0xffa03c,.62,1.1);fx.im(l.x,.1,l.z,6.5,TEX.glow,0xff8a34,.16,1,0,1);const t=G.time*1.6+l.x*7;for(let i=0;i<2;i++){const q=t*(1+i*.37)+i*2.4;fx.im(l.x+Math.sin(q*2.1)*.55,l.y+.1+Math.sin(q*3.3)*.35,l.z+Math.cos(q*1.7)*.5,.13,TEX.glow,0xfff0c8,.9,1.6)}}
  for(const s of L.strings||[])for(let i=0;i<s.length;i++){const q=s[i];fx.im(q.x,q.y-.12,q.z,.9,TEX.glow,i%3===1?0xff6a3a:0xffb45a,.8+.12*Math.sin(G.time*2+i*2),1.3)}
  for(const [x,z] of [[16.6,37.2],[17.6,41.1],[15.9,36.4],[18.4,41.5],[14.6,39.6]])fx.im(x,1.5,z,1.5,TEX.glow,0xffb45a,.4+.05*Math.sin(G.time*8+x*5));
  sm-=dt;if(sm<=0){sm=.42;for(const s of L.smoke)if(Math.abs(s.x-P.x)<16)fx.burst({x:s.x,y:s.y,z:s.z,n:1,tex:[TEX.smoke,TEX.smoke2],c:s.k===2?[0x8a5a48,0x1c1a28]:[0x6a708c,0x1c2038],s:[.7,3.2],life:[2.8,4.4],spd:[.15,.5],up:[1,1.7],add:0,a:s.k===2?.4:.3,drag:.06,dir:1.2,arc:1,spin:.3});if(chance(.5))fx.burst({x:P.x+R(-9,9),y:R(1,5),z:P.z+R(-14,5),n:1,tex:TEX.glow,c:[0xffa050,0xff4a10],s:[.09,.02],life:[2.5,4],spd:[.2,.6],up:[-.35,.2],k:2,drag:0})}
  // the yard: weapons free, and a tally
  const inY=dist(P,{x:42.6,z:39.2})<5;if(inY!==L.inY){L.inY=inY;G.safe=!inY}if(!inY){yard.dmg=0;yard.T=0}else if(yard.dmg>0){yard.T+=dt;yard.t+=dt;if(yard.t>3.5){yard.dmg=0;yard.T=0}else fx.label(43.2,3.6,39.6,fmt(yard.dmg/Math.max(1,yard.T))+' a second',17,0xffd27a)}
  G.level.showMap=0;if(!P.beast&&stage.c.zt===1)stage.c.zt=1.22}}
/* ---------- go ---------- */
const SUB=['The last lit town','The road north is open','Two crowns down','Lanterns in the square','The bell rings again','Bread, and singing','They leave the doors unlocked'];
export async function enterTown(o={}){emit('loading',1,'Cinderhold');await loadPacks([...new Set([...BASE_PACKS,'k_town','k_dung','ch_town','cr_wolf',...Object.keys(S.comps||{}).flatMap(id=>CAST[id]?.pack||[])])]);
 G.area={kind:'town',town:1,n:'Cinderhold',sub:SUB[Math.min(6,S.cleared)],lv:S.lv,enc:[],r:-1,a:-1};G.mod={};G.safe=true;for(const s of SPOT)s.by=null;
 const L=loadLevel(build,MOOD,{step:'stone',packs:[]});S.area=null;S.town=1;placePlayer(L.start.x,L.start.z);G.P.ang=Math.PI;G.P.place();if(G.P.form>0)G.P.endForm();{G.P.hp=G.P.maxHp;G.P.mp=G.P.s.maxMp}
 L.anvil={x:19.25,z:29.75};people(L);things(L);G.area.tick=life(L);const d=L.dispose.bind(L);L.dispose=()=>{for(const f of crowd)f.A&&f.A.dispose();crowd=[];for(const k in FOLK)delete FOLK[k];d()};
 stage.c.pitch=.66;stage.c.zt=stage.c.zoom=1.22;document.body.classList.add('intown');barkT=G.time;music('town');for(const f of TOWNHOOK)f(L);finishArea();save()}
on('area',A=>{if(A.kind!=='town'){document.body.classList.remove('intown');if(stage.c.pitch!==.93){stage.c.pitch=.93;stage.c.zt=stage.c.zoom=1}}});
