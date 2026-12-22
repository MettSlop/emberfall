// The journal: the story so far, quests, people, pages and beasts. Also shows a page when one is found (emit('lore',id)).
import {h,icon,tap} from './dom.js';
import {SCREENS,seg,sheet,isOpen} from './kit.js';
import {releaseInput,showHud} from './hud.js';
import {faceOf} from './icons3d.js';
import {loadPacks} from '../gfx/assets.js';
import {G} from '../sim/game.js';
import {S} from '../core/state.js';
import {FOE} from '../data/foes.js';
import {REG} from '../data/regions.js';
import {EL} from '../gfx/fx.js';
import * as QM from '../data/quests.js';
import {CHRON,CLUES,FEEL,MET,met,goal,BOON,THREADS} from '../data/story.js';
import {LORE,PAGES} from '../data/lore.js';
import {soulsOf} from './ceremony.js';
import {person,figure} from './dialogue.js';
import {SG} from '../sim/story.js';
import {on,emit,clamp} from '../core/util.js';
import {sfx} from '../core/audio.js';
const val=v=>typeof v==='function'?v():v,ROMAN=['I','II','III','IV','V','VI'];
let tab='story',fresh=0;
/* ---------- pages ---------- */
const paras=t=>t.split('\n').filter(Boolean).map(x=>h('p',x));
export function showPage(id,found){const q=LORE[id];if(!q)return;const pp=G.paused;if(found){releaseInput();G.paused=true}
 const close=sheet(h('div.pg'+(q.neat?'.neat':''),h('h2',q.n),paras(q.t),h('small',q.h)),h('div.pgf',found?h('span',`${S.lore.length} of ${PAGES.length} pages`):h('span',REG[q.r].n),h('button.btn.sm',{tap:()=>{sfx('click');close()}},found?'Keep it':'Close')),{cls:'pgs',onClose:()=>{if(found){G.paused=pp;SG.xp(16);fresh=1}}})}
on('lore',id=>showPage(id,1));
/* ---------- pictures, drawn when they scroll into view ---------- */
const PIC={},Q=[];let busy=0,live=0;
async function pump(){if(busy)return;busy=1;while(Q.length&&live){const j=Q.shift();if(!j.cv.isConnected)continue;try{await loadPacks(['rig_m','rig_l',...j.packs]);if(!live)break;j.draw(j.cv);j.cv.classList.add('ok')}catch(e){console.warn('pic',e.message)}await new Promise(r=>setTimeout(r,16))}busy=0}
let io=null;const later=(cv,packs,draw)=>{cv._j={cv,packs,draw};requestAnimationFrame(()=>{if(!io)io=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting&&e.target._j){Q.push(e.target._j);e.target._j=null;io.unobserve(e.target)}pump()},{rootMargin:'120px'});io.observe(cv)});return cv};
function portrait(id,sz=144){const P=person(id),cv=h('canvas',{width:sz,height:sz});return later(cv,P.pack||[],c=>faceOf(id,c))}
/* whole body, fitted: beasts come in every shape */
function body(id,cv){if(PIC[id]){const i=new Image();i.onload=()=>cv.getContext('2d').drawImage(i,0,0,cv.width,cv.height);i.src=PIC[id];return}const F=FOE[id];figure(F.model,cv,{idle:F.anim?.idle});PIC[id]=cv.toDataURL()}
const beast=(id,sz=168)=>{const F=FOE[id];return later(h('canvas',{width:sz,height:sz}),[F.pack,...(F.packs||[])].filter(Boolean),c=>body(id,c))};
/* ---------- tabs ---------- */
const empty=t=>h('p.jnone',t);
const TABS={
 story(){const k=clamp(S.k/12,-1,1),l=CHRON.filter(c=>c.on());const out=[h('div.jbal',{style:{'--k':k}},icon('evil-eyes'),h('div',h('i')),icon('dove'),h('p',S.k<=-6?'Hungry. People step back when you smile.':S.k<0?'A little hungry.':S.k===0?'Even, so far.':S.k<6?'A little bright.':'Bright. Children wave at you.'))];
  out.push(h('div.jch',l.map((c,i)=>{const so=c.r!==undefined&&S.flags['soul'+c.r],q=so&&soulsOf(c.r)[so];return h('section'+(i===l.length-1?'.now':''),h('h2',val(c.n)),c.l().filter(Boolean).map(t=>h('p',t)),q?h('div.jso.'+so,icon(q.icon),h('b',q.n)):'')})));
  const cl=CLUES.filter(c=>S.flags[c[0]]);if(cl.length)out.push(h('h3.jh','What you know'),h('div.jcl',cl.map(c=>h('div',h('b',c[1]),h('p',c[2])))),h('p.jmore',cl.length<CLUES.length?`${CLUES.length-cl.length} thing${CLUES.length-cl.length>1?'s':''} still do not add up.`:'That is all of it. That is the whole sad thing.'));
  const bo=Object.keys(BOON).filter(b=>S.flags['boon_'+b]);if(bo.length)out.push(h('h3.jh','What it made of you'),h('div.jbo',bo.map(b=>h('div',icon(BOON[b].icon),h('span',h('b',BOON[b].n),h('p',BOON[b].d))))));return out},
 quests(){const g=goal(),R=QM.QUESTS||{},own=Object.keys(S.quests||{}).filter(q=>R[q]),done=q=>{const s=S.quests[q],r=R[q];return s==='done'||s?.done===true||s?.done===1||(typeof r.done==='function'?r.done(s):false)},row=q=>{const r=R[q],s=S.quests[q];return h('div.jq'+(done(q)?'.done':''),icon(done(q)?'candle-light':r.icon||'scroll-quill'),h('span',h('b',val(r.n)),h('p',typeof r.d==='function'?r.d(s):r.d||'')))};
  const main=g?h('div.jq.main',icon('burning-embers'),h('span',h('b',g[0]),h('p',g[1]))):'';const th=THREADS.filter(t=>t.on()),tr=t=>{const s=t.done();return h('div.jq'+(s?'.done':''),icon(t.icon),h('span',h('b',t.n),h('p',t.d(s))))},a=own.filter(q=>!done(q)),d=own.filter(done);return[main,...a.map(row),...th.filter(t=>!t.done()).map(tr),!a.length&&!th.some(t=>!t.done())?empty('Nobody else has asked you for anything. It is almost peaceful.'):'',d.length||th.some(t=>t.done())?h('h3.jh','Behind you'):'',...th.filter(t=>t.done()).map(tr),...d.map(row)]},
 people(){const l=MET.filter(met);return[h('div.jpe',l.map(id=>{const P=person(id),b=S.bond?.[id];return h('div.jp',portrait(id),h('span',h('b',{style:{color:P.c}},P.n),h('small',P.t||''),h('p',FEEL[id]?FEEL[id]():'')),b>0?h('em',icon('heart-inside'),String(b)):'')})),l.length<MET.length?h('p.jmore','There are others out there. Some of them are even friendly.'):'']},
 pages(){const n=S.lore.length;return[h('p.jmore.top',n?n>=PAGES.length?'Every page. Pell will need a chair.':`${n} of ${PAGES.length} found. Pell in town will want to see them.`:'People left notes on their way out. Look in the side paths, off the main road.'),...REG.slice(0,6).map((R,r)=>{const l=PAGES.filter(p=>LORE[p].r===r),k=l.filter(p=>S.lore.includes(p)).length;if(!k&&r>S.cleared)return'';return[h('h3.jh',R.n,h('i',k+'/'+l.length)),h('div.jpg',l.map(p=>S.lore.includes(p)?h('button'+(LORE[p].neat?'.neat':''),{tap:()=>{sfx('page');showPage(p)}},LORE[p].n):h('div')))]})]},
 beasts(){const all=Object.keys(FOE).filter(f=>FOE[f].model&&!FOE[f].hidden),l=all.filter(f=>S.codex[f]);if(!l.length)return[empty('Nothing in here yet. Go and hit something.')];
  return[h('p.jmore.top',`${l.length} kinds beaten. Ten of a kind and you know what hurts it.`),h('div.jbe',l.sort((a,b)=>(FOE[b].boss?1:0)-(FOE[a].boss?1:0)||S.codex[b]-S.codex[a]).map(id=>{const F=FOE[id],n=S.codex[id];return h('button'+(F.boss?'.king':''),{tap:()=>beastSheet(id)},beast(id),h('b',F.n),h('small',F.boss?'Fallen':'×'+n))}))]}};
function beastSheet(id){sfx('click');const F=FOE[id],n=S.codex[id],know=n>=10||F.boss,r=Object.entries(F.res||{}),w=r.filter(x=>x[1]<0).map(x=>x[0]),s=r.filter(x=>x[1]>0).map(x=>x[0]),el=l=>l.map((e,i)=>[i?', ':'',h('span.'+e,e==='phys'?'steel':e==='poison'?'poison':e)]);
 const c=sheet(h('div.jbs',beast(id,300),h('h2',F.n),F.title?h('p.ty',F.title):'',h('p',F.boss?'You beat it once. Once was plenty.':`Beaten ${n} time${n>1?'s':''}.`),know?[h('p',w.length?['Hates ',...el(w)]:'Nothing hurts it more than anything else.'),s.length?h('p',['Shrugs at ',...el(s)]):'']:h('p.ty',`${10-n} more and you will know what hurts it.`)),h('div.row',h('button.btn.ghost',{tap:()=>{sfx('click');c()}},'Close')),{cls:''})}
SCREENS.journal={n:'Journal',icon:'open-book',order:5,tab:true,badge:()=>!!fresh,open(b,arg){if(arg&&TABS[arg])tab=arg;live=1;const w=h('div.jbody');const show=t=>{tab=t;if(t==='pages')fresh=0;Q.length=0;w.replaceChildren(...[].concat(...TABS[t]().flat(3)).filter(Boolean));w.className='jbody j-'+t;b.scrollTop=0};b.append(h('div.jtabs',seg({story:'Story',quests:'Quests',people:'People',pages:'Pages',beasts:'Beasts'},tab,show)),w);show(tab);return{close(){live=0;Q.length=0;if(io){io.disconnect();io=null}}}}};
