// The soul of a fallen king: hold to devour it or to release it. ceremony(region) -> 'd' | 'r'. Souls come from data/souls.js (SOULS[r]={d,r}).
import {h,icon,tap} from './dom.js';
import {showHud,releaseInput} from './hud.js';
import {person} from './dialogue.js';
import {mk,orb} from '../data/tale_sets.js';
import {SETS} from './dialogue.js';
import {diorama,studioOff} from '../gfx/studio.js';
import {stage} from '../gfx/stage.js';
import {T} from '../gfx/mat.js';
import {G} from '../sim/game.js';
import {S} from '../core/state.js';
import {REG} from '../data/regions.js';
import * as SL from '../data/souls.js';
import {sfx,buzz} from '../core/audio.js';
import {clamp,damp} from '../core/util.js';
/* used only while data/souls.js has nothing for a region */
const PLAIN=[['Crown of Greed','crown-of-thorns','Blessing of the Woods','holy-oak'],["Skadi's Hunger",'wolf-howl','Pack Bond','paw-print'],["Saint's Rib",'ribcage','Sanctified','holy-symbol'],["Morwen's Veil",'mirror-mirror','Clear Mirror','cracked-glass'],["Titan's Heart",'stone-sphere',"Orum's Oath",'stone-block'],['Crown of Ash','crowned-explosion','Heart of the Sun','barbed-sun']].map((q,i)=>({d:{id:'s_d'+i,n:q[0],icon:q[1],d:'Its power becomes yours, and Ember Form changes for good.',lore:''},r:{id:'s_r'+i,n:q[2],icon:q[3],d:'A blessing that never leaves you.',lore:''}}));
export const soulsOf=r=>(SL.SOULS&&SL.SOULS[r])||PLAIN[r];
export const takeSoul=(r,k)=>{if(SL.chooseSoul&&SL.SOULS?.[r])return SL.chooseSoul(r,k);const q=soulsOf(r)[k];if(!S.souls.includes(q.id))S.souls.push(q.id);if(G.P)G.P.recalc();return q};
const HUE=[[0xffb040,0xffe8a0],[0x8ad0ff,0xf0faff],[0xffd890,0xfff8e0],[0xb890ff,0xf4e8ff],[0xffc890,0xfff0d8],[0xff8a20,0xfff4c8]];
SETS.soul={ground:[30,24,34],em:0xffb060,light:{top:0x05040a,bot:0x1e1424,key:0xffb890,keyI:.6,rim:0x9ab0ff,rimI:2.4,fill:0x2a2438,fillI:.7,fog:0x0a0710,fogN:7,fogF:17}};
let cur=null;
export function ceremony(r,o={}){return new Promise(async res=>{const q=soulsOf(r),bid=REG[r].boss,B=person(bid),hue=HUE[r];releaseInput();showHud(false);const pp=G.paused;G.paused=true;let hold=null,k=0,done=0,t=0,D,ob,last=performance.now(),snd=0;
 const card=(id,v,verb,kind)=>{const c=h('button.cer-c.'+id,{'aria-label':verb+': '+v.n},h('span.cer-v',verb),icon(v.icon),h('b',v.n),h('p',v.d),v.lore?h('i',v.lore):'',h('small',kind),h('em',h('u')));c.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(done)return;hold=id;snd=0;c.classList.add('hd')});c.addEventListener('click',e=>{if(e.detail===0&&!done)end(id)});return c};
 const up=()=>{hold=null;root.querySelectorAll('.hd').forEach(x=>x.classList.remove('hd'))};
 const L=card('d',q.d,'Devour','Your hunger grows'),Rr=card('r',q.r,'Release','Your light grows');
 const root=h('div.cer',{on:{pointerup:up,pointercancel:up,pointerleave:up,contextmenu:e=>e.preventDefault()}},h('div.cer-t',h('small',REG[r].n),h('h1',o.title||B.n),o.watch?h('p',o.watch):''),h('div.cer-b',L,Rr),h('div.cer-h','Hold to choose'),h('div.cer-w'));document.body.append(root);
 const over=mk('soul',[{id:'hero',x:0,z:2.3,ry:Math.PI},bid!=='ashfather'?{id:bid,x:0,z:-3.6,ry:0,spec:B.spec,far:1}:{id:'aurel',x:0,z:-3.2,ry:0,far:1}])();
 const cam=over.cam={x:0,y:2.6,z:9.6,tx:0,ty:2.05,tz:0,fov:38};over.shift=.2;over.side=innerHeight<=560?.3:0;over.packs=B.pack||[];
 try{D=await diorama(over);const A=D.actors[1];if(A){A.mat.u.uGhost.value=.42;const c=new T.Color(hue[0]);A.mat.u.uTint.value.set(c.r*1.1,c.g*1.1,c.b*1.1,.8);A.mat.u.uGlow.value.set(c.r*.1,c.g*.1,c.b*.1);A.root.position.y=.1}D.actors[0].loop('Idle_B');ob=orb(D,{x:0,y:2.85,z:.2,r:.26,c:hue[0],hot:hue[1],i:12,light:9});
  const wl=new T.PointLight(0xff6a1a,0,8,1.4),cl=new T.PointLight(0x5ad8ff,0,8,1.4);wl.position.set(-2.2,1.6,1.6);cl.position.set(2.2,1.6,1.6);D.scene.add(wl,cl);D.lt=[wl,cl]}catch(e){console.error('ceremony '+e.stack)}
 root.classList.add('on');
 const end=id=>{if(done)return;done=1;cur=null;root.classList.add('end',id==='d'?'ed':'er');sfx(id==='d'?'bite':'choir');buzz(id==='d'?120:40);setTimeout(()=>{studioOff();G.paused=pp;root.remove();res(id)},900)};cur={end};
 const tick=n=>{if(!root.isConnected)return;requestAnimationFrame(tick);const dt=Math.min(.05,(n-last)/1000);last=n;t+=dt;const s=hold==='d'?-1:hold==='r'?1:0;if(done){k+=(k<0?-1:1)*dt*1.5}else if(s)k=k*s<0?k+s*dt*4:clamp(k+s*dt/1.15,-1,1);else k=damp(k,0,6,dt);
  L.style.setProperty('--k',clamp(-k,0,1));Rr.style.setProperty('--k',clamp(k,0,1));root.style.setProperty('--w',Math.min(1,Math.abs(k)));
  if(ob){const e=Math.abs(k),j=e*e;ob.k=1+j*.5;if(k<0){ob.g.position.set(Math.sin(t*31)*.05*e,2.85-j*1.1,.2+j*1.55);ob.k=done?Math.max(.01,1.5-(e-1)*3):ob.k}else ob.g.position.set(Math.sin(t*1.6)*.12*(1-e),2.85+(done?1+(e-1)*9:j),.2-j*.4);const A=D.actors[1];if(A&&A.mat)A.mat.u.uDis.value=clamp(e*.55+(done?(e-1)*1.4:0),0,1);D.lt[0].intensity=clamp(-k,0,1.6)*46;D.lt[1].intensity=clamp(k,0,1.6)*40;cam.z=9.6-j*1.4;cam.ty=2.05+(k>0?j*.35:0);cam.x=k<0?Math.sin(t*37)*.03*e:0}
  if(s&&!done){snd-=dt;if(snd<=0){snd=.16;sfx('hold',null,.3+Math.abs(k)*.5,.7+Math.abs(k)*.9);buzz(8)}if(Math.abs(k)>=1)end(hold)}};requestAnimationFrame(tick)})}
if(typeof window!=='undefined')window.CER={pick:k=>cur&&cur.end(k)};
