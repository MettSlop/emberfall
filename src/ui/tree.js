// The night sky: the passive tree as a map of constellations. One canvas, everything static is a cached sprite, a frame is ~600 cheap draws.
// Far away the stars are points of light, close up they turn into engraved medallions. Data and rules: data/tree.js.
import {h,$,icon,svg} from './dom.js';
import {SCREENS,sheet,btn,ask,refreshGold} from './kit.js';
import {statLine} from './item.js';
import {S} from '../core/state.js';
import {STAT} from '../sim/stats.js';
import {on,emit,clamp,lerp,smooth,sat,TAU,R,rng,fbm,pick} from '../core/util.js';
import {sfx,buzz} from '../core/audio.js';
import {T} from '../gfx/mat.js';
import {stage} from '../gfx/stage.js';
import {NODES,TREE,EDGES,FIGS,FIG,HUB,ASC,ASC_LV,startId,lit,reachable,pathTo,take,refund,refundAll,refundCost,canRefund,fxOf,treeStats,ascOf,ascPts,ascLit,ascReach,ascend,ascTake,ascReset,ascResetCost,sockets,within,nbOf,hangs,inSky,canEmpty,setStar,crushStar,litIn,blessed,blessOpen,blessCost,bless,touched} from '../data/tree.js';
import {REACH,REACHN,BLESS,BLESS_N,starText,crushGold} from '../data/stars.js';
import {RAR} from '../data/items.js';
const HEART=64;                                             // the size of a star is its r (sky.js)
const SI={str:'biceps',int:'brain',agi:'sprint',vit:'heart-beats',all:'star-formation',hpPct:'heart-plus',mpPct:'water-drop',armorPct:'breastplate',regenPct:'healing',dmg:'swords-emblem',phys:'sword-wound',attack:'crossed-swords',melee:'saber-slash',spell:'spell-book',fire:'flame',frost:'snowflake-1',storm:'lightning-arc',shadow:'evil-moon',poison:'poison-bottle',dot:'vile-fluid',area:'explosion-rays',proj:'arrow-flights',minion:'wolf-head',boss:'crowned-skull',lowdmg:'half-heart',fulldmg:'heart-tower',crit:'bullseye',critMul:'pierced-body',atkSpd:'fast-arrow',castSpd:'magic-swirl',moveSpd:'run',cdr:'stopwatch',aoe:'expand',leech:'bleeding-heart',thorns:'thorny-vine',evade:'dodging',block:'round-shield',dr:'stone-wall',resAll:'magic-shield',burnP:'small-fire',poisonP:'vile-fluid',bleedP:'bleeding-wound',freezeP:'ice-cube',shockP:'electric',stagger:'hammer-drop',hunger:'meat',formT:'fire-silhouette',formD:'claws',devHeal:'meat-hook',falter:'skull-crack',gold:'two-coins',mf:'gems',xpPct:'upgrade',potP:'health-potion'};
export const iconOf=n=>n.icon||SI[Object.keys(n.fx)[0]]||'star-formation';
const SIZE=['Tiny star','Star','Bright star'],KIND={s:'Star',n:'Notable',k:'Keystone',o:'Origin',a:'Ascendancy',d:'Dark star',h:'Hollow star'};
/* ================= colour and sprites ================= */
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const mix=(a,b,t)=>{a=rgb(a);b=rgb(b);return'#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const al=(c,a)=>{const [r,g,b]=rgb(c);return`rgba(${r},${g},${b},${a})`};
const mk=(w,hh=w)=>{const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(hh);return c};
const P2={};const paths=id=>P2[id]||(P2[id]=[...document.querySelectorAll('#i-'+id+' path')].map(p=>new Path2D(p.getAttribute('d'))));
const memo={};const cached=(k,f)=>memo[k]||(memo[k]=f());
const glow=c=>cached('g'+c,()=>{const s=mk(96),g=s.getContext('2d'),q=g.createRadialGradient(48,48,0,48,48,48);q.addColorStop(0,al(c,.95));q.addColorStop(.18,al(c,.55));q.addColorStop(.45,al(c,.17));q.addColorStop(1,al(c,0));g.fillStyle=q;g.fillRect(0,0,96,96);return s});
/* a star seen from afar: hot core, halo, four thin rays */
const starS=c=>cached('s'+c,()=>{const s=mk(128),g=s.getContext('2d');g.globalCompositeOperation='lighter';g.drawImage(glow(c),16,16);g.translate(64,64);for(const [l,w,a] of[[62,2.2,0],[62,2.2,Math.PI/2],[26,1.6,Math.PI/4],[26,1.6,-Math.PI/4]]){g.save();g.rotate(a);const q=g.createLinearGradient(-l,0,l,0);q.addColorStop(0,al(c,0));q.addColorStop(.5,'rgba(255,255,255,.95)');q.addColorStop(1,al(c,0));g.fillStyle=q;g.beginPath();g.ellipse(0,0,l,w,0,0,TAU);g.fill();g.restore()}const q=g.createRadialGradient(0,0,0,0,0,11);q.addColorStop(0,'#fff');q.addColorStop(.5,al(c,.9));q.addColorStop(1,al(c,0));g.fillStyle=q;g.beginPath();g.arc(0,0,11,0,TAU);g.fill();return s});
/* a hollow star seen from afar: only its rim is left */
const ringS=c=>cached('o'+c,()=>{const s=mk(96),g=s.getContext('2d');g.globalCompositeOperation='lighter';for(const [w,a] of[[9,.22],[4.5,.5],[1.8,1]]){g.strokeStyle=al(c,a);g.lineWidth=w;g.beginPath();g.arc(48,48,27,0,TAU);g.stroke()}return s});
const drawIcon=(g,id,x,y,s,fill)=>{g.save();g.translate(x-s/2,y-s/2);g.scale(s/512,s/512);g.fillStyle=fill;for(const p of paths(id))g.fill(p);g.restore()};
const BEAD={str:'#e0523c',agi:'#62c45c',int:'#5a8cf0',vit:'#d8a04a',all:'#e8dcc0'};
const EMB='#ff7a2a',BONE='#efe6d8',SOUL='#7fd8e8';
/* medallion of a node. st: 0 asleep, 1 within reach, 2 lit. k = pixels per world unit */
const medals=new Map();
function medal(n,st,k){const col=n.asc?n.asc.c:n.fig?n.fig.c:'#b9aec6',key=(n.t==='s'?'s'+n.z+col+Object.keys(n.fx)[0]:n.id)+st+(k>1.2?'h':'l');let c=medals.get(key);if(c){medals.delete(key);medals.set(key,c);return c}k=k>1.2?2.7:1;const r=n.r,pad=n.t==='s'?5:n.t==='a'?14:16,W=r+pad;c=mk(W*2*k);c.W=W;const g=c.getContext('2d');g.scale(k,k);g.translate(W,W);
 const on=st===2,rim=on?(n.asc?mix(n.asc.c,'#ffffff',.25):'#ffc070'):st?mix(col,BONE,.72):mix(col,'#4a4358',n.fig?.42:.28),rim2=on?(n.asc?mix(n.asc.c,'#301008',.35):'#c9500f'):mix(rim,'#1a1424',.55);
 const G=(a,b,rr)=>{const q=g.createLinearGradient(0,-rr,0,rr);q.addColorStop(0,a);q.addColorStop(1,b);return q};
 const face=rr=>{const q=g.createRadialGradient(0,-rr*.35,rr*.1,0,0,rr);if(on){const e=n.asc?mix(n.asc.c,'#200c06',.55):'#93401a';q.addColorStop(0,e);q.addColorStop(1,mix(e,'#120608',.78))}else{q.addColorStop(0,mix(col,'#231d30',st?.7:.84));q.addColorStop(1,'#0d0a15')}return q};
 g.lineJoin='round';
 if(n.z===0){/* a bead: its colour tells what it gives */const b=mix(BEAD[Object.keys(n.fx)[0]]||col,col,.25);g.fillStyle='rgba(6,4,12,.85)';g.beginPath();g.arc(0,0,r+2,0,TAU);g.fill();g.fillStyle=G(rim,rim2,r);g.beginPath();g.arc(0,0,r,0,TAU);g.fill();const q=g.createRadialGradient(-r*.25,-r*.35,.5,0,0,r-1.6);q.addColorStop(0,on?'#fff2d0':mix(b,'#ffffff',st?.5:.12));q.addColorStop(.45,on?'#ff9a3c':mix(b,'#15101f',st?.15:.45));q.addColorStop(1,on?'#8a2c08':mix(b,'#0a0712',st?.6:.78));g.fillStyle=q;g.beginPath();g.arc(0,0,r-2,0,TAU);g.fill();medals.set(key,c);return c}
 if(n.t==='s'){g.fillStyle='rgba(6,4,12,.8)';g.beginPath();g.arc(0,0,r+2.5,0,TAU);g.fill();g.fillStyle=G(rim,rim2,r);g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.fillStyle='#0b0812';g.beginPath();g.arc(0,0,r-1.9,0,TAU);g.fill();g.fillStyle=face(r-3);g.beginPath();g.arc(0,0,r-3,0,TAU);g.fill()}
 else if(n.t==='n'||n.t==='o'){const sp=n.t==='o'?12:4;g.fillStyle=G(rim,rim2,r+10);for(let i=0;i<sp;i++){g.save();g.rotate(i/sp*TAU);g.beginPath();g.moveTo(-4.2,-r+2);g.lineTo(0,-r-(sp>4?7:11));g.lineTo(4.2,-r+2);g.fill();g.restore()}
  g.fillStyle='rgba(6,4,12,.85)';g.beginPath();g.arc(0,0,r+1.5,0,TAU);g.fill();g.strokeStyle=G(rim,rim2,r);g.lineWidth=2.1;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();g.lineWidth=1;g.globalAlpha=.75;g.beginPath();g.arc(0,0,r-4.6,0,TAU);g.stroke();g.globalAlpha=1;g.fillStyle=face(r-6);g.beginPath();g.arc(0,0,r-6,0,TAU);g.fill();g.fillStyle=rim;for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;g.beginPath();g.arc(Math.sin(a)*(r-2.4),Math.cos(a)*(r-2.4),1.35,0,TAU);g.fill()}}
 else if(n.t==='k'){const pol=(a,b)=>{g.beginPath();for(let i=0;i<16;i++){const q=i/16*TAU,d=i%2?b:a;g.lineTo(Math.sin(q)*d,-Math.cos(q)*d)}g.closePath()};g.fillStyle='rgba(6,4,12,.85)';pol(r+11,r-3);g.fill();g.strokeStyle=G(rim,rim2,r);g.lineWidth=2.4;pol(r+9,r-4);g.stroke();g.lineWidth=1.1;g.globalAlpha=.7;pol(r+3.5,r-8);g.stroke();g.globalAlpha=1;g.fillStyle=G(rim,rim2,r-8);g.beginPath();g.arc(0,0,r-8.5,0,TAU);g.fill();g.fillStyle=face(r-10.5);g.beginPath();g.arc(0,0,r-10.5,0,TAU);g.fill()}
 else if(n.t==='d'){/* an eclipse: black disc, a crescent of light, thin rays */
  g.fillStyle=G(rim,rim2,r+12);for(let i=0;i<18;i++){g.save();g.rotate(i/18*TAU);g.globalAlpha=i%3?.55:1;g.beginPath();g.moveTo(-2.2,-r+2);g.lineTo(0,-r-(i%3?5:12));g.lineTo(2.2,-r+2);g.fill();g.restore()}
  g.fillStyle=G(on?'#ffe0a0':mix(rim,'#ffffff',.25),rim2,r);g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.fillStyle='#050308';g.beginPath();g.arc(0,r*.075,r*.92,0,TAU);g.fill();const q=g.createRadialGradient(0,r*.1,r*.2,0,0,r*.9);q.addColorStop(0,on?'#4a1220':mix(col,'#120a1c',st?.72:.86));q.addColorStop(1,'#050308');g.fillStyle=q;g.beginPath();g.arc(0,r*.075,r*.86,0,TAU);g.fill()}
 else if(n.t==='h'){/* an empty setting with eight claws */
  g.fillStyle='rgba(6,4,12,.78)';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.strokeStyle=G(rim,rim2,r);g.lineWidth=5;g.beginPath();g.arc(0,0,r-2.5,0,TAU);g.stroke();g.strokeStyle='rgba(8,5,14,.8)';g.lineWidth=1.2;g.beginPath();g.arc(0,0,r-2.5,0,TAU);g.stroke();g.fillStyle=G(rim,rim2,r);for(let i=0;i<8;i++){g.save();g.rotate(i/8*TAU);g.beginPath();g.moveTo(-5,-r+4);g.lineTo(0,-r+(i%2?11:15));g.lineTo(5,-r+4);g.fill();g.beginPath();g.moveTo(-3,-r+1);g.lineTo(0,-r-(i%2?4:10));g.lineTo(3,-r+1);g.fill();g.restore()}g.strokeStyle=al(rim,.35);g.lineWidth=1;g.setLineDash([2,4]);g.beginPath();g.arc(0,0,r-14,0,TAU);g.stroke();g.setLineDash([]);medals.set(key,c);return c}
 else{const dm=d=>{g.beginPath();g.moveTo(0,-d);g.quadraticCurveTo(d*.32,-d*.32,d,0);g.quadraticCurveTo(d*.32,d*.32,0,d);g.quadraticCurveTo(-d*.32,d*.32,-d,0);g.quadraticCurveTo(-d*.32,-d*.32,0,-d)};g.fillStyle=G(rim,rim2,r+12);dm(r+13);g.fill();g.fillStyle='#0a0711';g.beginPath();g.arc(0,0,r-2,0,TAU);g.fill();g.strokeStyle=G(rim,rim2,r);g.lineWidth=2;g.beginPath();g.arc(0,0,r-3,0,TAU);g.stroke();g.fillStyle=face(r-5);g.beginPath();g.arc(0,0,r-5,0,TAU);g.fill()}
 const is=n.t==='s'?r*1.16:{n:30,k:40,o:38,a:32,d:31}[n.t];g.shadowColor=on?(n.asc?n.asc.c:'#ff8a30'):'rgba(0,0,0,.9)';g.shadowBlur=on?7*k:2*k;const q=g.createLinearGradient(0,-256,0,768);q.addColorStop(0,on?'#fff6dc':st?'#fffaf0':mix(col,'#e4dcea',.62));q.addColorStop(1,on?(n.asc?mix(n.asc.c,'#ffffff',.35):'#ffb24e'):st?mix(col,BONE,.55):mix(col,'#8a8298',.45));drawIcon(g,iconOf(n),0,0,is,q);
 medals.set(key,c);if(medals.size>420)medals.delete(medals.keys().next().value);return c}
/* text as a sprite, crisp at the current pixel ratio */
let dpr=1;const text=(t,px,c,f='goth',wt=600,sp=0)=>cached('t'+t+px+c+dpr,()=>{const font=`${wt} ${px*dpr}px ${f==='goth'?'"Grenze Gotisch",serif':'"Alegreya Sans",sans-serif'}`;const m=mk(1).getContext('2d');m.font=font;if(sp)m.letterSpacing=sp*dpr+'px';const w=m.measureText(t).width+10*dpr,s=mk(w,px*1.5*dpr),g=s.getContext('2d');g.font=font;if(sp)g.letterSpacing=sp*dpr+'px';g.textBaseline='middle';g.textAlign='center';g.lineJoin='round';g.strokeStyle='rgba(6,4,12,.85)';g.lineWidth=3.4*dpr;g.strokeText(t,s.width/2,s.height/2);g.fillStyle=c;g.fillText(t,s.width/2,s.height/2);return s});
/* a constellation figure, engraved: hatching, outline, a breath of colour */
/* sharp ones (close up) are kept while they are on screen, up to ten others stay */
let frameN=0;const figs=new Map();const figure=(F,hot,big)=>{const key='f'+F.id+(hot?1:0)+(big?'b':'');if(big){figs.delete(key);figs.set(key,frameN);if(figs.size>10){const [k,f]=figs.entries().next().value;if(f<frameN-1){figs.delete(k);delete memo[k]}}}return cached(key,()=>{const FS=big?840:460,lw=big?.62:1;const s=mk(FS),g=s.getContext('2d'),c=hot?'#ff8a3c':mix(F.c,'#aab4e0',.3),k=FS/512;g.translate(FS/2,FS/2);g.rotate(F.rot*Math.PI/180);if(F.flip)g.scale(-1,1);g.scale(k,k);g.translate(-256,-256);const q=g.createRadialGradient(256,256,20,256,256,330);q.addColorStop(0,al(c,.34));q.addColorStop(1,al(c,.1));for(const p of paths(F.icon)){g.fillStyle=q;g.fill(p);g.save();g.clip(p);g.strokeStyle=al(c,.3);g.lineWidth=1.3*lw;g.beginPath();for(let i=-512;i<512;i+=11){g.moveTo(i,0);g.lineTo(i+512,512)}g.stroke();g.restore();g.strokeStyle=al(c,.75);g.lineWidth=2.4*lw;g.stroke(p)}return s})};
/* the sky: colour clouds over each constellation, dust lanes, painted once at low resolution */
const SKY=1.42,NW=3400,NH=5200,NX=120,NY=184;let neb=null;
function nebRows(n){if(!neb){const s=mk(NX,NY),g=s.getContext('2d');neb={s,g,im:g.createImageData(NX,NY),y:0,C:FIGS.map(F=>[F.x/SKY,F.y/SKY,rgb(mix(F.c,'#4a4a9a',.38))])}}
 const d=neb.im.data;for(;n-->0&&neb.y<NY;neb.y++){const y=neb.y,v=y/NY*208;for(let x=0;x<NX;x++){const u=x/NX*136,X=(x/NX-.5)*NW,Y=(y/NY-.5)*NH,n=fbm(u*.05+3,v*.05+9,4),m=fbm(u*.09+40,v*.09+7,3),band=Math.exp(-(((X*.72+Y*.34+(n-.5)*1500)/620)**2));let r=9+band*30*m,gg=8+band*25*m,b=20+band*48*m;for(const [cx,cy,c] of neb.C){const e=((X-cx)**2+(Y-cy)**2)/250000;if(e>5)continue;const q=Math.exp(-e)*(.12+n*n);r+=c[0]*q*.42;gg+=c[1]*q*.38;b+=c[2]*q*.44}const e=Math.exp(-(X*X+Y*Y)/160000)*(.3+n*.7);r+=e*92;gg+=e*34;b+=e*14;const du=smooth(.5,.72,fbm(u*.07+90,v*.07+31,3))*.55,o=(y*NX+x)*4;d[o]=r*(1-du);d[o+1]=gg*(1-du);d[o+2]=b*(1-du*.8);d[o+3]=255}}
 if(neb.y>=NY&&!neb.done){neb.g.putImageData(neb.im,0,0);neb.done=1}return neb}
const nebula=()=>(neb&&neb.done?neb:nebRows(NY)).s;
/* paint it in small slices while the player walks, so the first look up does not stutter */
{const idle=window.requestIdleCallback||(f=>setTimeout(f,60));const go=()=>{if(neb&&neb.done)return;nebRows(6);idle(go)};setTimeout(()=>idle(go),4000)}
const TILE=420;const stars=i=>cached('st'+i+dpr,()=>{const s=mk(TILE*dpr),g=s.getContext('2d'),r=rng(77+i*13);g.scale(dpr,dpr);const n=[190,80,26][i];for(let k=0;k<n;k++){const x=r()*TILE,y=r()*TILE,z=[.55,.9,1.35][i]*(.5+r()*.8),c=r.pick(['#ffffff','#cfdcff','#ffe6c8','#bfd0ff','#ffd8d0']);g.globalAlpha=[.5,.7,.9][i]*(.35+r()*.65);g.fillStyle=c;g.beginPath();g.arc(x,y,z,0,TAU);g.fill();if(i===2&&r()<.6){g.globalAlpha=.35;g.drawImage(glow(c),x-9,y-9,18,18)}}return s});
/* ================= the screen ================= */
let cam=null;                                              // kept between visits
const ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
const FULL=(()=>{const x=NODES.map(n=>n.x),y=NODES.map(n=>n.y),m=Math.max(...x.map(Math.abs))+70;return{x0:-m,x1:m,y0:Math.min(...y)-60,y1:Math.max(...y)+150}})();
SCREENS.tree={n:'Stars',icon:'star-formation',order:3,tab:true,badge:()=>S.pts>0||FIGS.some(blessOpen)||S.fs.some(q=>!inSky(q))&&S.tree.some(id=>id[0]==='h'&&TREE[id]?.t==='h'&&!S.sock[id])||ascPts()>0&&S.lv>=ASC_LV[0],open(body,arg){
 const cv=h('canvas.sky'),g=cv.getContext('2d',{alpha:false});let W=1,Hh=1,t=0,sel=null,path=null,fly=null,cardH=0,closed=false,q='',hits=null,hi=0,heartSel=false;
 const fresh=new Set(),fires=[],sparks=[],ligT={},trail=[];let litE=[],near=new Set(),shot=null,shotT=4,shakeT=0,flashN=[];
 /* ---- layout ---- */
 let TOP=116,navH=62,cardW=0;const BOT=()=>navH+6;
 const fitZ=()=>Math.min(W/(FULL.x1-FULL.x0),(Hh-TOP-BOT()-20)/(FULL.y1-FULL.y0));
 const size=()=>{const r=body.getBoundingClientRect();if(!r.width)return;W=r.width;Hh=r.height;const o=dpr;dpr=Math.min(devicePixelRatio||1,2);if(o!==dpr)for(const k in memo)if(/^(t|st)/.test(k))delete memo[k];cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr);TOP=W>Hh?66:116;navH=body.parentNode.querySelector('nav')?.offsetHeight||62;body.style.setProperty('--nav',navH+'px')};
 const midY=()=>TOP+(Hh-TOP-BOT())/2;
 const sx=x=>(x-cam.x)*cam.z+W/2,sy=y=>(y-cam.y)*cam.z+midY(),wx=x=>(x-W/2)/cam.z+cam.x,wy=y=>(y-midY())/cam.z+cam.y;
 const limit=()=>{cam.z=clamp(cam.z,fitZ()*.9,1.6);const mx=Math.max(0,(FULL.x1-FULL.x0)/2-W/cam.z*.3),my=Math.max(0,(FULL.y1-FULL.y0)/2-Hh/cam.z*.3);cam.x=clamp(cam.x,-mx,mx);cam.y=clamp(cam.y,-my,my)};
 const flyTo=(x,y,z,d=.6)=>{vel.x=vel.y=0;fly={a:{...cam},b:{x,y,z},t:0,d}};
 /* put a node where the card does not cover it */
 const show=(n,z)=>{const Z=z||clamp(cam.z,.6,1.1);const free=Hh-BOT()-cardH-TOP;flyTo(n.x-cardW/2/Z,n.y+(midY()-(TOP+free*.5))/Z,Z,.55)};
 /* put a whole path into view, above the card */
 const frame=ids=>{const l=ids.map(i=>TREE[i]);const f=hangs(ids[0]);if(f)l.push(TREE[f]);const x0=Math.min(...l.map(n=>n.x)),x1=Math.max(...l.map(n=>n.x)),y0=Math.min(...l.map(n=>n.y)),y1=Math.max(...l.map(n=>n.y)),free=Hh-BOT()-cardH-TOP,Z=clamp(Math.min((W-cardW-90)/(x1-x0+1),(free-110)/(y1-y0+1)),fitZ(),.8);flyTo((x0+x1)/2-cardW/2/Z,(y0+y1)/2+(midY()-(TOP+free*.5))/Z,Z,.6)};
 const offView=ids=>ids.some(i=>{const n=TREE[i],x=sx(n.x),y=sy(n.y);return x<16+cardW||x>W-16||y<TOP||y>Hh-BOT()-cardH-16});
 /* ---- what is lit ---- */
 const relink=()=>{const st=startId(),dep={[st]:0},qq=[st];while(qq.length){const c=qq.shift();for(const m of nbOf(c))if(!(m in dep)&&lit(m)){dep[m]=dep[c]+1;qq.push(m)}}litE=EDGES.filter(e=>e.a.id in dep&&e.b.id in dep).map(e=>dep[e.a.id]<=dep[e.b.id]?[e.a,e.b]:[e.b,e.a]);near=new Set(NODES.filter(reachable).map(n=>n.id));for(const F of FIGS)F.k=F.nodes.filter(n=>lit(n.id)).length/F.nodes.length;dots()};
 const burning=n=>(ligT[n.id]??-1)<=t;                      // false while the fire is still on its way
 /* ---- dom ---- */
 const pts=h('div.tpts'),found=h('b'),inp=h('input',{type:'search',placeholder:'Find a star',enterkeyhint:'search',autocomplete:'off',autocapitalize:'off',spellcheck:'false','aria-label':'Search the stars'});
 const nx=h('button.tnx',{tap:()=>next(),'aria-label':'Next match'},h('i.chev'));
 const card=h('div.tcard'),side=h('div.tside',h('button',{'aria-label':'Whole sky',tap:()=>{sfx('tab');if(cam.z<fitZ()*1.25)home();else{select(null,1);flyTo(0,20,fitZ(),.8)}}},icon('expand')),h('button',{'aria-label':'Your stars',tap:()=>{sfx('tab');sums()}},icon('scroll-unfurled')));
 const bar=h('div.ttop',pts,h('label.tfind',icon('magnifying-glass'),inp,found,nx));body.append(cv,h('div.tveil'),bar,side,card);
 const home=()=>{const n=TREE[S.tree[S.tree.length-1]]||TREE[startId()];show(n,.62)};
 const dots=()=>{const p=S.pts,a=ascPts();pts.replaceChildren(h('b',String(p)),h('span',p===1?'point':'points'),a>0&&S.lv>=ASC_LV[0]?h('i',a+' ascendant'):'');pts.classList.toggle('none',p<1);const d=document.querySelector('.menu nav .tb.on .dot');if(d&&p<1&&a<1)d.remove()};
 /* ---- search ---- */
 const words=n=>[n.n,n.d,KIND[n.t],n.fig?.n,...Object.entries(n.fx||{}).map(([k,v])=>statLine(k,v))].join(' ').toLowerCase();
 inp.addEventListener('input',()=>{q=inp.value.trim().toLowerCase();hits=q.length>1?new Set(NODES.filter(n=>{const w=n.w||(n.w=words(n));return q.split(/\s+/).every(x=>w.includes(x))}).map(n=>n.id)):null;hi=0;found.textContent=hits?String(hits.size):'';bar.classList.toggle('q',!!hits)});
 inp.addEventListener('keydown',e=>{if(e.key==='Enter'){inp.blur();next()}});inp.addEventListener('pointerdown',e=>e.stopPropagation());
 const next=()=>{if(!hits||!hits.size)return;const l=[...hits].map(i=>TREE[i]).sort((a,b)=>(pathTo(a.id)?.length??99)-(pathTo(b.id)?.length??99));select(l[hi++%l.length]);path&&path.length?frame(path):show(sel,.8);sfx('tab')};
 /* ---- card ---- */
 const lines=n=>{const f=fxOf(n);return Object.keys(f).map(k=>h('li',statLine(k,f[k])))};
 const starC=q=>RAR[q.r].c;
 const gold=v=>v.toLocaleString('en')+' gold';
 function select(n,quiet){sel=n;heartSel=false;path=n&&n.t!=='a'&&!lit(n.id)?pathTo(n.id):null;draw();if(n&&!quiet)buzz(6)}
 function draw(){if(heartSel)return heartCard();if(!sel){card.classList.remove('on');cardH=cardW=0;side.style.transform='';return}const n=sel,isA=n.t==='a',L=isA?ascLit(n.id):lit(n.id),c=isA?n.asc.c:n.fig?n.fig.c:'#ffc86a',own=n.id===startId();let foot='',note='';const A=ascOf();
  if(isA){if(L)note=h('p.tn','Burning in you');else if(!ascReach(n))note=h('p.tn','Light a neighbouring star first');else if(ascPts()<1){const l=ASC_LV[S.asc.n.length];note=h('p.tn',l?'Next ascendant point at level '+l:'All four ascendant points are spent')}else foot=h('div.row',btn('Allocate',()=>{if(ascTake(n)){ignite([n],1);draw()}}))}
  else if(own)note=h('p.tn','This is where you began');
  else if(L){const free=fresh.has(n.id),cost=free?0:refundCost(),ok=canRefund(n.id);foot=h('div.row',ok&&S.gold>=cost?btn(free?'Undo':'Refund for '+gold(cost),()=>{if(refund(n.id,free)){fresh.delete(n.id);delete ligT[n.id];sfx('starOff');ash(n);relink();refreshGold();select(n,1)}},'ghost'):h('p.tn',ok?'A refund costs '+gold(cost):'Other stars hang on this one'))}
  else if(path&&path.length){const c=path.length;if(S.pts>=c)foot=h('div.row',btn(c>1?`Allocate path: ${c} points`:'Allocate',()=>allocate(path)));else note=h('p.tn',c===1?'You have no points left. Every level brings more.':`${c} stars away, you have ${S.pts} ${S.pts===1?'point':'points'}`);if(c>1&&foot)note=h('p.tn.r',(c-1)+(c>2?' stars':' star')+' on the way')}
  if(n.t==='h')return hollowCard(n,L,note,foot);
  const F=n.fig&&n.t!=='o'?n.fig:null,B=F&&blessed(F),T=touched()[n.id],chip=F?h('button.tbl'+(blessOpen(F)?'.go':''),{tap:()=>{sfx('click');blessSheet(F)}},icon(B?B.icon:F.icon),B?B.n:blessOpen(F)?'Choose a blessing':`${litIn(F)} of ${BLESS_N} for a blessing`):'';
  const s=n.t==='s';card.className='tcard on k-'+n.t+(L?' lit':'');card.style.setProperty('--c',c);card.replaceChildren(h('div.th2',h('span.tm',{html:svg(iconOf(n))}),h('div',h('h2',s?statLine(...Object.entries(fxOf(n))[0]):n.n),h('p.tk',(isA?n.asc.n+', ascendancy':own?'Your origin':(n.t==='s'?SIZE[n.z]:KIND[n.t])+(n.fig?', '+n.fig.n:n.t==='o'?'':', the open sky'))))),n.d?h('p.td',n.d):'',s?'':h('ul',lines(n)),T?h('p.tn.r','Changed by '+T.by.join(', ')):'',note,chip,foot);
  measure()}
 /* ---- hollow stars and what is set in them ---- */
 const qOf=n=>S.fs.find(q=>q.id===S.sock[n.id]);
 /* what a fallen star would do in this place, counted */
 const does=(n,q)=>{const l=within(n,q.rad),[k,st,v]=q.m,c=k==='addN'?l.filter(x=>x.t==='n'&&lit(x.id)).length:k==='dark'?l.filter(x=>!lit(x.id)).length:k==='free'?l.length:l.filter(x=>x.t==='s'&&lit(x.id)).length,w=(c,a)=>c+' '+(c===1?a:a+'s');return k==='add'?`Here: ${w(c,'lit small star')}, ${statLine(st,Math.round(v*c*10)/10)}`:k==='addN'?`Here: ${w(c,'lit notable')}, ${statLine(st,Math.round(v*c*10)/10)}`:k==='dark'?`Here: ${w(c,'dark star')}, ${statLine(st,Math.round(v*c*10)/10)}`:k==='free'?`Here: ${w(c,'star')} within reach`:`Here: ${w(c,'lit small star')} changed`};
 const fsRow=(q,o={})=>{const at=inSky(q);return h('li.fsr'+(o.on?'.on':''),{style:{'--c':starC(q)},on:{click:o.tap||(()=>{})}},h('span.fsg'),h('div',h('b',q.n),h('em',`${RAR[q.r].n}, ${REACHN[q.rad].toLowerCase()} reach`+(at?', set in your sky':'')),...starText(q,statLine).map(x=>h('p',x)),o.at?h('p.fx',does(o.at,q)):''),o.crush&&!at?h('button.fsc',{'aria-label':'Crush for gold',tap:e=>{e.stopPropagation();o.crush(q)}},icon('two-coins'),String(crushGold(q))):'')};
 function hollowCard(n,L,note,foot){const q=qOf(n),free=S.fs.filter(q=>!inSky(q)).length;if(L)foot=[h('div.row',btn(q?'Change the star':S.fs.length?'Set a fallen star':'No fallen star yet',()=>pickStar(n),S.fs.length?'':'ghost off')),foot];card.className='tcard on k-h'+(L?' lit':'');card.style.setProperty('--c',q?starC(q):'#b9aec6');
  card.replaceChildren(h('div.th2',q?h('span.tm',h('span.fsg')):h('span.tm',{html:svg('star-swirl')}),h('div',h('h2',q?q.n:n.n),h('p.tk',q?`${RAR[q.r].n} fallen star, ${REACHN[q.rad].toLowerCase()} reach`:'Hollow star, the open sky'))),q?h('ul',starText(q,statLine).map(x=>h('li',x))):h('p.td',n.d),q?h('p.tn.r',does(n,q)):!L?h('p.tn',S.fs.length?`You carry ${free} fallen ${free===1?'star':'stars'}`:'Bosses, elites and rich chests drop fallen stars'):'',note,...[foot].flat());measure()}
 function pickStar(n){if(!S.fs.length)return emit('toast','Bosses, elites and rich chests drop fallen stars');const cur=qOf(n);let c;const put=q=>{if(!setStar(n.id,q)){sfx('deny');return emit('toast','Other stars hang on the one in there. Refund them first.')}c();relink();if(q){burst(n.x,n.y,starC(q),50);flashN.push({x:n.x,y:n.y,t:0,c:starC(q),r:REACH[q.rad]});sfx('starK');buzz(40)}else{ash(n);sfx('starOff')}select(n,1);show(n,q?Math.min(.62,(Math.min(W,Hh-TOP-BOT()-cardH)-10)/(REACH[q.rad]*2)):.62)};
  const list=h('ul.tlist.fsl'),fill=()=>list.replaceChildren(...[...S.fs].sort((a,b)=>b.r-a.r).map(q=>fsRow(q,{at:n,on:q===cur,tap:()=>q===cur?c():put(q),crush:x=>{crushStar(x);sfx('coin');refreshGold();fill()}})));fill();
  c=sheet(h('h2','Fallen stars'),h('p.as2','Which one goes into this hollow star?'),list,h('div.row',cur?btn('Take it out',()=>put(null),'ghost'):'',btn('Close',()=>c(),'ghost')),{cls:'tall'})}
 /* ---- blessings ---- */
 function blessSheet(F){const has=litIn(F)>=BLESS_N,cur=S.bless[F.id];let c;c=sheet(h('div.blh',{style:{'--c':F.c}},h('span',{html:svg(F.icon)}),h('div',h('h2',F.n),h('p',has?cur===undefined?'It has seen enough of you. Take one of its three blessings.':'Change your blessing for '+gold(blessCost()):`Light ${BLESS_N} of its stars to be blessed. You have ${litIn(F)}.`))),h('div.bll',{style:{'--c':F.c}},BLESS[F.id].map((B,i)=>h('button.bl'+(cur===i?'.on':'')+(has?'':'.no'),{tap:async()=>{if(!has||cur===i)return;if(cur!==undefined){if(S.gold<blessCost())return emit('toast','You need '+gold(blessCost()));if(!await ask(`Give up ${BLESS[F.id][cur].n} for ${B.n}? It costs ${gold(blessCost())}.`,{yes:'Change'}))return}if(!bless(F,i))return;c();refreshGold();relink();draw();sfx('form');buzz(60);flyTo(F.x,F.y,Math.max(fitZ(),Math.min(.5,W/760)),.6);for(const n of F.nodes)if(lit(n.id))burst(n.x,n.y,F.c,10);flashN.push({x:F.x,y:F.y,t:0,c:F.c,r:420});emit('toast',B.n+' is yours',F.c)}},h('span',{html:svg(B.icon)}),h('div',h('b',B.n),h('p',B.d),Object.keys(B.fx).length?h('p.fx',Object.entries(B.fx).map(e=>statLine(...e)).join(', ')):'')))),h('div.row',btn('Close',()=>c(),'ghost')),{cls:'tall'})}
 const measure=()=>{const l=W>Hh;cardH=l?0:card.offsetHeight+10;cardW=l?card.offsetWidth+16:0;side.style.transform=`translateY(${-cardH}px)`};
 function heartCard(){const A=ascOf(),c=A?A.c:EMB;card.className='tcard on k-h';card.style.setProperty('--c',c);const free=S.asc&&!S.asc.n.length;card.replaceChildren(h('div.th2',h('span.tm',{html:svg(A?A.icon:'burning-embers')}),h('div',h('h2',A?A.n:'The Ember Heart'),h('p.tk',A?'What the ember made of you':'Ascendancy'))),h('p.td',A?A.pitch:S.lv>=ASC_LV[0]?'It has waited long enough. Choose what it makes of you.':`At level ${ASC_LV[0]} the ember will ask what you want to become. Six answers are ready.`),
   h('div.row',A?btn(free?'Choose again':'Change for '+gold(ascResetCost()),async()=>{if(!free&&S.gold<ascResetCost())return emit('toast','Not enough gold');if(free||await ask(`Give up ${A.n} and its stars for ${gold(ascResetCost())}?`,{yes:'Give up'})){ascReset(free);refreshGold();relink();chooser();heartCard()}},'ghost'):btn(S.lv>=ASC_LV[0]?'Choose':'Look at the six',()=>chooser(),S.lv>=ASC_LV[0]?'':'ghost')));measure()}
 /* ---- the six ascendancies ---- */
 function chooser(){sfx('open');const ov=h('div.ascp');const shut=()=>{ov.classList.remove('on');setTimeout(()=>ov.remove(),260)};const all=()=>ov.replaceChildren(h('button.x',{'aria-label':'Back',tap:shut},icon('cancel')),h('h2','What will you become?'),h('p.as',S.lv>=ASC_LV[0]?'One of six. You can change your mind later, for gold.':'You choose at level '+ASC_LV[0]+'. Looking is free.'),h('div.ag',Object.values(ASC).map((A,i)=>h('button.am',{style:{'--c':A.c,'--i':i},tap:()=>{sfx('tab');one(A)}},h('span.em',{html:svg(A.icon)}),h('b',A.n)))));
  const one=A=>{ov.replaceChildren(h('button.x',{'aria-label':'Back',tap:()=>{sfx('tab');all()}},icon('cancel')),h('div.ad',{style:{'--c':A.c}},h('span.em.xl',{html:svg(A.icon)}),h('h2',A.n),h('p.pi',A.pitch),h('ul',A.nodes.map(n=>h('li',h('span',{html:svg(n.icon)}),h('div',h('b',n.n),h('p',n.d),Object.keys(n.fx).length?h('p.fx',Object.entries(n.fx).map(e=>statLine(...e)).join(', ')):''))))),h('div.row',S.lv>=ASC_LV[0]?btn('Become the '+A.n,()=>{ascend(A.id);shut();sfx('form');buzz(60);relink();burst(0,0,A.c,70);flashN.push({x:0,y:0,t:0,c:A.c,r:300});heartSel=false;sel=A.nodes[0];draw();show({x:0,y:0},Math.min(.85,(Hh-BOT()-cardH-TOP)/440))}):btn('Back',all,'ghost')));ov.scrollTop=0};
  all();body.append(ov);requestAnimationFrame(()=>ov.classList.add('on'))}
 /* ---- summary ---- */
 function sums(){const o=treeStats(),A=ascOf(),l=[...S.tree.map(i=>TREE[i]).filter(n=>n.t==='k'||n.t==='n'||n.t==='d'),...(A?A.nodes.filter(n=>ascLit(n.id)):[])].sort((a,b)=>'kadn'.indexOf(a.t)-'kadn'.indexOf(b.t)),cost=refundCost()*S.tree.length;let c;
  const bl=FIGS.map(F=>[F,blessed(F)]).filter(x=>x[1]),fsl=h('ul.tlist.fsl'),fill=()=>fsl.replaceChildren(...[...S.fs].sort((a,b)=>b.r-a.r).map(q=>fsRow(q,{tap:()=>{const at=inSky(q);if(at){c();select(TREE[at]);show(sel,.62)}else emit('toast','Tap a lit hollow star in the sky to set it')},crush:x=>{crushStar(x);sfx('coin');refreshGold();fill()}})));fill();
  c=sheet(h('h2',S.tree.length?`${S.tree.length} ${S.tree.length===1?'star burns':'stars burn'} for you`:'Your sky is still dark'),h('div.tsum',Object.keys(o).filter(k=>k!=='mx'&&STAT[k]).sort((a,b)=>o[b]-o[a]).map(k=>h('span',statLine(k,o[k])))),S.fs.length?h('h3.fsh',`Fallen stars, ${S.fs.length}`):'',S.fs.length?fsl:'',bl.length?h('h3.fsh','Blessings'):'',h('ul.tlist',bl.map(([F,B])=>h('li',{style:{'--c':F.c},on:{click:()=>{c();blessSheet(F)}}},h('span',{html:svg(B.icon)}),h('div',h('b',B.n),h('p',B.d))))),l.length?h('h3.fsh','Great stars'):'',h('ul.tlist',l.map(n=>h('li',{style:{'--c':n.asc?n.asc.c:n.fig?n.fig.c:'#ffc86a'},on:{click:()=>{c();select(n);show(n,.8)}}},h('span',{html:svg(iconOf(n))}),h('div',h('b',n.n),h('p',n.d))))),h('div.row',S.tree.length?btn('Refund all for '+gold(cost),async()=>{if(S.gold<cost)return emit('toast','You need '+gold(cost));if(await ask(`Take back all ${S.tree.length} points for ${gold(cost)}?`,{yes:'Take back'})){refundAll();fresh.clear();c();select(null);relink();refreshGold();sfx('starOff')}},'ghost'):'',btn('Close',()=>c())),{cls:'tall'})}
 /* ---- lighting stars ---- */
 function allocate(ids){const l=[...ids],from={},was=FIGS.filter(blessOpen);for(const id of l){const p=TREE[id].l.find(lit)||l[l.indexOf(id)-1];from[id]=TREE[id].l.find(m=>lit(m)||l.indexOf(m)>=0&&l.indexOf(m)<l.indexOf(id))||p||hangs(id)}
  let d=0;if(l.length>1&&offView(l)){frame(l);d=.45}take(l);const seq=[];for(const id of l){if(!lit(id))break;fresh.add(id);const a=TREE[from[id]],b=TREE[id],T0=.2+Math.hypot(a.x-b.x,a.y-b.y)*.0009;seq.push([b,d+T0]);fires.push({a,b,t:-d,d:T0});d+=T0*.8}
  ignite(seq.map(x=>x[0]),0,seq.map(x=>x[1]));relink();select(sel,1);const F=FIGS.find(F=>blessOpen(F)&&!was.includes(F));if(F)setTimeout(()=>closed||blessSheet(F),(d+.9)*1000)}
 function ignite(ns,now,at=[0]){ns.forEach((n,i)=>{ligT[n.id]=t+at[i];trail.push({n,t:t+at[i]})})}
 const arrive=n=>{const c=n.asc?n.asc.c:EMB,b=n.t==='k'||n.t==='a'?46:n.t==='n'?26:12;burst(n.x,n.y,c,b);flashN.push({x:n.x,y:n.y,t:0,c,r:n.t==='k'?230:n.t==='s'?80:140});sfx(n.t==='k'||n.t==='a'?'starK':n.t==='n'?'starN':'star');buzz(n.t==='s'?12:35);if(n.t==='k')shakeT=.5};
 const burst=(x,y,c,n)=>{for(let i=0;i<n&&sparks.length<260;i++){const a=R(0,TAU),v=R(20,170)*(n>30?1.7:1);sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-20,l:0,L:R(.5,1.3),s:R(5,15),c:pick([c,'#ffd98a',c])})}};
 const ash=n=>{for(let i=0;i<14;i++)sparks.push({x:n.x+R(-14,14),y:n.y+R(-14,14),vx:R(-14,14),vy:R(-50,-12),l:0,L:R(.6,1.3),s:R(5,10),c:'#8a8aa8'})};
 /* ---- touch ---- */
 const vel={x:0,y:0},pt=new Map();let moved=0,down=0,pin=null,last=[];
 const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 const pinch=()=>{const [a,b]=[...pt.values()];return{d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}};
 const zoomAt=(x,y,z)=>{const X=wx(x),Y=wy(y);cam.z=clamp(z,fitZ()*.9,1.6);cam.x=X-(x-W/2)/cam.z;cam.y=Y-(y-midY())/cam.z};
 cv.addEventListener('pointerdown',e=>{e.preventDefault();if(document.activeElement===inp)inp.blur();try{cv.setPointerCapture(e.pointerId)}catch(_){}pt.set(e.pointerId,xy(e));fly=null;vel.x=vel.y=0;last=[];if(pt.size===1){moved=0;down=performance.now()}else if(pt.size===2){pin=pinch();pin.z=cam.z;moved=99}});
 cv.addEventListener('pointermove',e=>{const o=pt.get(e.pointerId);if(!o)return;const p=xy(e);pt.set(e.pointerId,p);if(pt.size===1){const dx=p[0]-o[0],dy=p[1]-o[1];moved+=Math.abs(dx)+Math.abs(dy);if(moved>7){cam.x-=dx/cam.z;cam.y-=dy/cam.z;last.push([performance.now(),dx,dy]);if(last.length>6)last.shift()}}else if(pt.size===2&&pin){const n=pinch();zoomAt(pin.x,pin.y,pin.z*n.d/pin.d);cam.x-=(n.x-pin.x)/cam.z;cam.y-=(n.y-pin.y)/cam.z;pin.x=n.x;pin.y=n.y;pin.z=cam.z;pin.d=n.d}});
 const up=e=>{if(!pt.has(e.pointerId))return;const p=pt.get(e.pointerId);pt.delete(e.pointerId);pin=null;if(pt.size)return;const now=performance.now();if(moved<=9&&now-down<450&&e.type==='pointerup')return tapAt(p[0],p[1]);const l=last.filter(q=>now-q[0]<110);if(l.length>1){const d=Math.max(16,now-l[0][0])/1000;vel.x=clamp(l.reduce((a,q)=>a+q[1],0)/d,-2600,2600);vel.y=clamp(l.reduce((a,q)=>a+q[2],0)/d,-2600,2600)}};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('wheel',e=>{e.preventDefault();fly=null;const [x,y]=xy(e);zoomAt(x,y,cam.z*Math.exp(-e.deltaY*.0014))},{passive:false});cv.addEventListener('contextmenu',e=>e.preventDefault());
 let lastTap=0;
 function tapAt(x,y){const X=wx(x),Y=wy(y);if(cam.z>.2&&cam.z<.56){const F=FIGS.find(F=>Math.abs(sx(F.x)-x)<70&&Math.abs(sy(F.y+FIG*250)+24-y)<26);if(F){sfx('click');return blessSheet(F)}}if(cam.z<.3){if(Math.hypot(X,Y)<340){sfx('tab');flyTo(0,0,.44,.65);return}const near=NODES.reduce((b,n)=>{const d=Math.hypot(n.x-X,n.y-Y);return d<b[0]?[d,n]:b},[1e9]);sfx('tab');flyTo(lerp(X,near[1].x,.6),lerp(Y,near[1].y,.6),.7,.65);return}
  const A=ascOf(),L=A?[...NODES,...A.nodes]:NODES;let b=null,bd=1e9;for(const n of L){const d=Math.hypot(n.x-X,n.y-Y)*cam.z,m=Math.max(25,(n.r+8)*cam.z);if(d<m&&d<bd){bd=d;b=n}}
  /* a second tap on the chosen star lights it */
  if(b&&b===sel&&b.t!=='a'&&path&&path.length&&S.pts>=path.length)return allocate(path);
  if(b){sfx('click');select(b);const top=sy(b.y),lim=Hh-BOT()-cardH-b.r*cam.z-24;if(cam.z<.44)show(b,.66);else if(top>lim||top<TOP+30||sx(b.x)<30+cardW||sx(b.x)>W-30)show(b);return}
  if(Math.hypot(X,Y)<(A?HEART+14:190)){sfx('click');sel=null;path=null;heartSel=true;draw();show({x:0,y:0},clamp(cam.z,.6,.95));return}
  const now=performance.now();if(now-lastTap<320){flyTo(X,Y,Math.min(1.5,cam.z*1.9),.35);lastTap=0;return}lastTap=now;sel=null;heartSel=false;path=null;draw()}
 /* ================= drawing ================= */
 const spr=(s,x,y,r,a=1)=>{if(a<=.01)return;g.globalAlpha=a;g.drawImage(s,x-r,y-r,r*2,r*2)};
 const seg=(a,b,ga=0,gb=ga)=>{const x0=sx(a.x),y0=sy(a.y),x1=sx(b.x),y1=sy(b.y),L=Math.hypot(x1-x0,y1-y0)||1,p=((a.r||12)+ga)*cam.z/L,q=(b.r+gb)*cam.z/L;if(Math.max(x0,x1)<-20||Math.min(x0,x1)>W+20||Math.max(y0,y1)<-20||Math.min(y0,y1)>Hh+20)return;g.moveTo(x0+(x1-x0)*p,y0+(y1-y0)*p);g.lineTo(x1-(x1-x0)*q,y1-(y1-y0)*q)};
 function render(){frameN++;const z=cam.z,near01=smooth(.24,.46,z),far=1-near01;g.setTransform(dpr,0,0,dpr,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.imageSmoothingEnabled=true;g.fillStyle='#07060f';g.fillRect(0,0,W,Hh);
  let ox=0,oy=0;if(shakeT>0){ox=R(-1,1)*shakeT*12;oy=R(-1,1)*shakeT*12;g.translate(ox,oy)}
  // sky
  g.drawImage(nebula(),sx(-NW*SKY/2),sy(-NH*SKY/2),NW*SKY*z,NH*SKY*z);g.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const p=[.12,.26,.5][i],o=((-cam.x*z*p)%TILE+TILE)%TILE-TILE,o2=((-cam.y*z*p)%TILE+TILE)%TILE-TILE;g.globalAlpha=i===1?.8+.2*Math.sin(t*1.3):1;for(let x=o;x<W;x+=TILE)for(let y=o2;y<Hh;y+=TILE)g.drawImage(stars(i),x,y,TILE,TILE)}
  if(shot){const k=shot.t/shot.d,x=shot.x+shot.vx*k,y=shot.y+shot.vy*k,q=g.createLinearGradient(x,y,x-shot.vx*.22,y-shot.vy*.22);q.addColorStop(0,`rgba(230,240,255,${.8*Math.sin(k*Math.PI)})`);q.addColorStop(1,'rgba(230,240,255,0)');g.globalAlpha=1;g.strokeStyle=q;g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x-shot.vx*.22,y-shot.vy*.22);g.stroke()}
  // figures and their names
  const fs=512/1.024*FIG/2,fa=lerp(.62,.3,smooth(.35,1,z));for(const F of FIGS){const x=sx(F.x),y=sy(F.y),r=fs*z;if(x<-r||x>W+r||y<-r||y>Hh+r)continue;const dim=hits?.4:1,big=z>.7;spr(figure(F,0,big),x,y,r,fa*dim);if(F.k>0)spr(figure(F,1,big),x,y,r,Math.min(1,.25+F.k*.95)*fa*1.25*dim*(.93+.07*Math.sin(t*2+F.x)))}
  g.globalCompositeOperation='source-over';
  // heart rings
  const hx=sx(0),hy=sy(0),A=ascOf(),hc=A?A.c:EMB;g.strokeStyle='rgba(255,190,130,.16)';g.lineWidth=1;g.globalAlpha=1;for(const [r,d] of[[HUB,0],[212,1],[206,0]]){g.beginPath();if(d){g.setLineDash([2*z+1,9*z+1]);g.lineDashOffset=-t*3}g.arc(hx,hy,r*z,0,TAU);g.stroke();g.setLineDash([])}
  // lines asleep
  g.lineWidth=Math.max(.9,1.7*z);for(const F of FIGS){g.strokeStyle=al(mix(F.c,'#b8c0ec',.45),hits?.16:.52);g.beginPath();for(const e of F.e||(F.e=EDGES.filter(e=>e.a.fig===F&&e.b.fig===F)))seg(e.a,e.b,3);g.stroke()}
  g.strokeStyle=`rgba(190,184,220,${hits?.14:.52})`;g.setLineDash([Math.max(1.5,3*z),Math.max(3,7*z)]);g.beginPath();for(const e of ROADS)seg(e.a,e.b,3);g.stroke();g.setLineDash([]);
  // lines on fire
  g.globalCompositeOperation='lighter';g.lineCap='round';const LE=litE.filter(e=>burning(e[0])&&burning(e[1])),fire=(l,w,k=1)=>{for(const [c,ww] of[['rgba(255,92,20,.16)',w*6+4],['rgba(255,120,40,.42)',w*2.4+1.6],['rgba(255,190,110,.9)',w*.9+.5]]){g.strokeStyle=c;g.lineWidth=ww*k;g.beginPath();for(const e of l)seg(e[0],e[1],-1);g.stroke()}};
  if(LE.length){fire(LE,Math.max(.9,2.7*z),.94+.06*Math.sin(t*5));g.strokeStyle='rgba(255,240,205,.95)';g.lineWidth=Math.max(1,2.6*z);const u=Math.max(9,26*z);g.setLineDash([u*.32,u*1.6]);g.lineDashOffset=-t*Math.max(22,58*z);g.beginPath();for(const e of LE)seg(e[0],e[1],-1);g.stroke();g.setLineDash([])}
  // lines in the ascendancy
  if(A){g.lineCap='butt';for(const [i,j] of A.links){const a=A.nodes[i],b=A.nodes[j],on=ascLit(a.id)&&ascLit(b.id);g.strokeStyle=al(A.c,on?.85:.28);g.lineWidth=on?Math.max(1.2,3.4*z):Math.max(.8,1.5*z);g.beginPath();seg(a,b,2);g.stroke();if(on){g.strokeStyle=al(A.c,.22);g.lineWidth=12*z+2;g.stroke()}}g.lineCap='round'}
  // the way to the chosen star
  if(path&&path.length&&sel){const w=Math.max(1.4,3.4*z),l=[];let prev=hangs(path[0]);for(const id of path){l.push([TREE[prev],TREE[id]]);prev=id}g.strokeStyle='rgba(127,216,232,.25)';g.lineWidth=w*3;g.beginPath();for(const e of l)seg(e[0],e[1],0);g.stroke();g.strokeStyle='#bff4ff';g.lineWidth=w;const u=Math.max(7,17*z);g.setLineDash([u*.55,u]);g.lineDashOffset=-t*46;g.beginPath();for(const e of l)seg(e[0],e[1],0);g.stroke();g.setLineDash([]);for(const id of path){const n=TREE[id];spr(glow(SOUL),sx(n.x),sy(n.y),(n.r+22)*z+7,.5+.2*Math.sin(t*4))}}
  g.lineCap='butt';
  // heart
  const lk=S.lv>=ASC_LV[0],br=1+.05*Math.sin(t*1.7);spr(glow(hc),hx,hy,(A?230:270)*z*br+10,A?.5:lk?.75:.42);spr(glow('#ffd9a0'),hx,hy,HEART*1.25*z*br+5,.55);
  const pr=[];
  // stars
  const L=A?NODES.concat(A.nodes):NODES,mg=60;for(const n of L){const x=sx(n.x),y=sy(n.y);if(x<-mg||x>W+mg||y<-mg||y>Hh+mg)continue;const isA=n.t==='a',on=(isA?ascLit(n.id):lit(n.id))&&burning(n),rc=!on&&(isA?ascPts()>0&&ascReach(n):near.has(n.id)&&S.pts>0),c=isA?n.asc.c:n.fig?n.fig.c:'#c8bcd8',r=n.r*z,hit=!hits||hits.has(n.id),dim=hit?1:on?.55:.22,tw=.85+.15*Math.sin(t*(1.1+(n.x&7)*.2)+n.y);
   pr.push([n,x,y,on,rc,dim,hit]);
   if(on){const f=.86+.14*Math.sin(t*6.3+n.x)*Math.sin(t*3.7+n.y);spr(glow(isA?c:EMB),x,y,r*2.5+6,.72*f*dim)}
   if(far>.01){const sr=n.t==='s'?(on?1.6:1)*([11,15,21][n.z]*z*1.5+[1.1,1.7,2.9][n.z]):(on?1.35:1)*({n:36,k:58,o:44,a:34,d:40,h:38}[n.t]*z*1.5+({n:4.2,k:8.5,o:8,a:5,d:5,h:5})[n.t]);spr((n.t==='h'?ringS:starS)(on?(isA?c:'#ff9a48'):n.t==='s'?mix(c,'#ffffff',.35):n.t==='d'?mix(c,'#9a50ff',.55):c),x,y,sr*(rc?1.15+.12*Math.sin(t*4):1),far*dim*tw*(on?1:n.t==='s'?[.6,.75,.85][n.z]:.95))}}
  g.globalCompositeOperation='source-over';
  if(near01>.01){const k=z*dpr;for(const [n,x,y,on,rc,dim] of pr){const m=medal(n,on?2:rc?1:0,k),w=m.W*z;spr(m,x,y,w,near01*(dim<1&&!on?.3:1))}drawHeart(hx,hy,z,A,lk,near01)}
  g.globalCompositeOperation='lighter';
  // fallen stars in their settings, and how far they reach
  for(const {h:n,q,in:l} of sockets()){const x=sx(n.x),y=sy(n.y),r=REACH[q.rad]*z,c=starC(q);if(x<-r||x>W+r||y<-r||y>Hh+r)continue;const on=sel===n;spr(glow(c),x,y,r*1.05,on?.3:.13);g.globalAlpha=on?.8:.28;g.strokeStyle=c;g.lineWidth=on?1.6:1;g.setLineDash([5,7]);g.lineDashOffset=-t*8;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();g.setLineDash([]);const b=1+.07*Math.sin(t*2.6+n.x);spr(glow(c),x,y,(46*z+9)*b,.9);spr(starS(c),x,y,(50*z+10)*b,1);if(on)for(const m of l){g.globalAlpha=.75;g.strokeStyle=c;g.lineWidth=1.6;g.beginPath();g.arc(sx(m.x),sy(m.y),(m.r+6)*z+1,0,TAU);g.stroke()}}
  if(sel?.t==='h'&&!qOf(sel)){g.globalAlpha=.45;g.strokeStyle='#d8d0e8';g.lineWidth=1.2;g.setLineDash([4,8]);g.lineDashOffset=-t*8;g.beginPath();g.arc(sx(sel.x),sy(sel.y),REACH[1]*z,0,TAU);g.stroke();g.setLineDash([])}
  // within reach: a slow pulse
  for(const [n,x,y,on,rc,dim] of pr)if(rc&&dim>.5){const p=(t*.55+(n.x%5)*.13)%1,r=n.r*z;g.globalAlpha=(1-p)*.6*near01;g.strokeStyle=n.asc?n.asc.c:'#ffe2b8';g.lineWidth=1.6;g.beginPath();g.arc(x,y,r+3+p*13*z+p*3,0,TAU);g.stroke();spr(glow('#ffd8a0'),x,y,r*1.7+4,.22+.12*Math.sin(t*3.4+n.y))}
  // found
  if(hits)for(const [n,x,y,,,,hit] of pr)if(hit){const p=.5+.5*Math.sin(t*4.5),r=Math.max(9,(n.r+9)*z);spr(glow('#fff2c8'),x,y,r*1.9+6,.34+.3*p);g.globalAlpha=.95;g.strokeStyle='#fff2c8';g.lineWidth=1.8;g.beginPath();g.arc(x,y,r+p*2.5,0,TAU);g.stroke()}
  // chosen
  if(sel){const x=sx(sel.x),y=sy(sel.y),r=(sel.r+(sel.t==='s'?10:sel.t==='k'?20:17))*z+3;g.globalAlpha=1;g.strokeStyle='#fff4dc';g.lineWidth=2;for(let i=0;i<4;i++){const a=t*.7+i*TAU/4;g.beginPath();g.arc(x,y,r,a,a+.85);g.stroke()}spr(glow('#fff0d0'),x,y,r*1.6,.25)}
  // fire on its way
  for(const f of fires){const k=sat(f.t/f.d);if(f.t<=0)continue;const m={x:lerp(f.a.x,f.b.x,k),y:lerp(f.a.y,f.b.y,k),t:'s'};const x0=sx(f.a.x),y0=sy(f.a.y),x1=sx(m.x),y1=sy(m.y);for(const [c,w] of[['rgba(255,92,20,.3)',14*z+5],['rgba(255,170,80,.95)',4*z+1.4]]){g.globalAlpha=1;g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()}g.lineCap='butt';spr(starS('#ffc070'),x1,y1,52*z+12,1)}
  for(const f of flashN){const k=f.t/.7;g.globalAlpha=(1-k)**1.5;g.strokeStyle=f.c;g.lineWidth=(1-k)*8*z+1;g.beginPath();g.arc(sx(f.x),sy(f.y),f.r*z*(1-(1-k)**3),0,TAU);g.stroke();spr(glow('#ffe8b8'),sx(f.x),sy(f.y),f.r*z*.9,(1-k)**2)}
  for(const s of sparks){const k=s.l/s.L;spr(glow(s.c),sx(s.x),sy(s.y),(s.s*z+2)*(1-k*.6),(1-k)*.95)}
  g.globalCompositeOperation='source-over';
  // words
  const na=lerp(.95,.0,smooth(.44,.64,z));if(na>.02)for(const F of FIGS){const px=z<.24?17:z<.4?22:28,s=text(F.n,px,mix(F.k>=1?'#ffb060':F.c,'#fff4e4',.35),'goth',500,z<.24?0:1),x=sx(F.x),y=sy(F.y+FIG*250)+px*(z<.24?.55:.9);g.globalAlpha=na*(hits?.4:1);if(x>-120&&x<W+120&&y>-30&&y<Hh+30){g.drawImage(s,x-s.width/dpr/2,y-s.height/dpr/2,s.width/dpr,s.height/dpr);const c=litIn(F),B=blessed(F),o=blessOpen(F);if(c>0&&z>.2){if(o)g.globalAlpha*=.7+.3*Math.sin(t*4);const u=text(B?B.n:o?'Choose a blessing':c+' of '+BLESS_N,15,B?mix(F.c,'#ffffff',.55):o?'#ffd070':'#a89cb4','sans',700);g.drawImage(u,x-u.width/dpr/2,y+px*.42,u.width/dpr,u.height/dpr)}}}
  const tag=(n,x,y,on,px,a,s=n.t==='h'?qOf(n)?.n||n.n:n.n)=>{if(n===sel)y+=n.t==='o'?-8*z-4:n.t==='s'?9*z+3:8*z+4;const i=text(s,px,on?'#ffc988':n.asc?mix(n.asc.c,'#ffffff',.5):n.t==='s'?'#c4bccb':'#efe6d8',n.t==='s'?'sans':'goth',n.t==='s'?500:600),w=i.width/dpr,hh=i.height/dpr;g.globalAlpha=a;const r=n.r*z;if(n.t==='o')g.drawImage(i,x-w/2,y-r-9*z-hh,w,hh);else g.drawImage(i,x-w/2,y+r+(n.t==='k'?12:n.t==='s'?1:9)*z,w,hh)};
  for(const [n,x,y,on,rc,dim] of pr){if(dim<.5)continue;const a=n.t==='k'?smooth(.36,.46,z):n.t==='o'?smooth(.4,.5,z):n.t==='s'?(n.z>1?smooth(1.1,1.2,z):0):smooth(.66,.76,z);if(a>.02)tag(n,x,y,on,n.t==='s'?15:n.t==='k'?18:16.5,a,n.t==='s'?statLine(...Object.entries(n.fx)[0]):n.n)}
  g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1}
 function drawHeart(x,y,z,A,lk,a){const r=HEART*z,c=A?A.c:EMB;g.globalAlpha=a;const m=cached('heart'+(A?A.id:lk),()=>{const s=mk(360),q=s.getContext('2d');q.scale(2.5,2.5);q.translate(72,72);const R0=58;for(let i=0;i<24;i++){q.save();q.rotate(i/24*TAU);q.fillStyle=i%2?al(c,.55):al(c,.95);q.beginPath();q.moveTo(-3.4,-R0+1);q.lineTo(0,-R0-(i%2?6:12));q.lineTo(3.4,-R0+1);q.fill();q.restore()}q.fillStyle='#0c0710';q.beginPath();q.arc(0,0,R0,0,TAU);q.fill();q.strokeStyle=mix(c,'#ffffff',.3);q.lineWidth=2.2;q.stroke();q.lineWidth=.9;q.globalAlpha=.6;q.beginPath();q.arc(0,0,R0-5,0,TAU);q.stroke();q.globalAlpha=1;const f=q.createRadialGradient(0,-10,4,0,0,R0-7);f.addColorStop(0,mix(c,'#2a0c06',lk||A?.45:.72));f.addColorStop(1,'#12060a');q.fillStyle=f;q.beginPath();q.arc(0,0,R0-7,0,TAU);q.fill();q.shadowColor=c;q.shadowBlur=22;const l=q.createLinearGradient(0,-256,0,768);l.addColorStop(0,'#fff6dc');l.addColorStop(1,mix(c,'#ffe0b0',.2));drawIcon(q,A?A.icon:'burning-embers',0,0,66,lk||A?l:mix(c,'#6a5048',.4));return s});g.drawImage(m,x-r*1.24,y-r*1.24,r*2.48,r*2.48);
  if(!A&&z>.4){const i=text(lk?'Choose your ascendancy':'Ascend at level '+ASC_LV[0],17,lk?'#ffd29a':'#b9a89a');g.globalAlpha=a*(lk?.8+.2*Math.sin(t*3):.8);g.drawImage(i,x-i.width/dpr/2,y+r*1.28,i.width/dpr,i.height/dpr)}}
 const ROADS=EDGES.filter(e=>!(e.a.fig&&e.a.fig===e.b.fig));
 /* ================= time ================= */
 function tick(dt){t+=dt;if(fly){fly.t+=dt;const k=Math.min(1,fly.t/fly.d),e=ease(k);cam.z=Math.exp(lerp(Math.log(fly.a.z),Math.log(fly.b.z),e));const s=fly.a.z===fly.b.z?e:(1/fly.a.z-1/cam.z)/(1/fly.a.z-1/fly.b.z);const w=Number.isFinite(s)&&Math.abs(Math.log(fly.a.z/fly.b.z))>.05?sat(s):e;cam.x=lerp(fly.a.x,fly.b.x,w);cam.y=lerp(fly.a.y,fly.b.y,w);if(k>=1)fly=null}
  else if(!pt.size&&(vel.x||vel.y)){cam.x-=vel.x*dt/cam.z;cam.y-=vel.y*dt/cam.z;const f=Math.exp(-3.6*dt);vel.x*=f;vel.y*=f;if(Math.hypot(vel.x,vel.y)<8)vel.x=vel.y=0}
  if(!fly)limit();shakeT=Math.max(0,shakeT-dt);
  for(let i=fires.length;i--;){const f=fires[i];f.t+=dt;if(f.t>0&&f.t<f.d&&Math.random()<dt*40){const k=f.t/f.d;sparks.push({x:lerp(f.a.x,f.b.x,k),y:lerp(f.a.y,f.b.y,k),vx:R(-40,40),vy:R(-60,10),l:0,L:R(.3,.7),s:R(5,11),c:EMB})}if(f.t>=f.d+.05)fires.splice(i,1)}
  for(let i=trail.length;i--;)if(t>=trail[i].t){arrive(trail[i].n);trail.splice(i,1)}
  for(let i=flashN.length;i--;)if((flashN[i].t+=dt)>=.7)flashN.splice(i,1);
  for(let i=sparks.length;i--;){const s=sparks[i];s.l+=dt;if(s.l>=s.L){sparks.splice(i,1);continue}s.x+=s.vx*dt;s.y+=s.vy*dt;const f=Math.exp(-2.4*dt);s.vx*=f;s.vy=s.vy*f-26*dt}
  // embers rise from what burns
  if(cam.z>.3&&sparks.length<120&&Math.random()<dt*9){const l=S.tree.length&&Math.random()<.9?TREE[pick(S.tree)]:TREE[startId()];if(l&&burning(l)&&Math.abs(sx(l.x)-W/2)<W&&Math.abs(sy(l.y)-Hh/2)<Hh)sparks.push({x:l.x+R(-14,14),y:l.y+R(-12,8),vx:R(-8,8),vy:R(-34,-14),l:0,L:R(.9,1.9),s:R(4,8),c:pick([EMB,'#ffc070'])})}
  if(shot){if((shot.t+=dt)>=shot.d)shot=null}else if((shotT-=dt)<0){shotT=R(5,12);const a=R(.3,.9);shot={x:R(-40,W*.7),y:R(TOP,Hh*.5),vx:Math.cos(a)*R(220,420),vy:Math.sin(a)*R(160,320),t:0,d:R(.6,1)}}
  render()}
 /* ================= start ================= */
 const mine={scene:new T.Scene(),cam:new T.Camera()};if(!stage.studio)stage.studio=mine; // nothing to render behind an opaque menu
 size();const ro=new ResizeObserver(()=>{size();if(cam)limit()});ro.observe(body);const off=on('tree',()=>{relink()});
 if(!cam){cam={x:0,y:20,z:fitZ()};relink();const s=TREE[startId()];flyTo(s.x*.86,s.y*.86,.56,1.7)}else{relink();limit()}
 if(arg&&TREE[arg]){select(TREE[arg]);show(sel,.8)}
 if(S.flags.newSky){delete S.flags.newSky;const c=sheet(h('h2.ctr','The sky has grown'),h('p.dimp.ctr',`${NODES.length} stars now, small ones close together, and new clusters between the old figures. All your points are back: ${S.pts} to spend, two for every level. Fallen stars you own are still yours.`),h('p.dimp.ctr','Tap a star to read it, tap it again to light it.'),h('div.row',btn('Look up',()=>c())))}
 tick(0);
 return{tick,close(){ro.disconnect();off();if(stage.studio===mine)stage.studio=null;closed=true}}}};
