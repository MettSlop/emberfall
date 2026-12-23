// Skills screen: four skills and the passives you carry on top, below them the six paths as small trees where every skill is bought with points. Rules: data/skills.js, data/passives.js, data/souls.js.
import {h,icon} from './dom.js';
import {SCREENS,sheet,btn,ask,refreshGold} from './kit.js';
import {S,save} from '../core/state.js';
import {G} from '../sim/game.js';
import {SK,skBase,skLv,skillText} from '../sim/skills.js';
import {incOf} from '../sim/stats.js';
import {PATHS,pathSkills,learnCost,learnBar,canLearn,buySkill} from '../data/skills.js';
import {PSK,PMAX,pslotN,pcost,rankPassive,slotPassive,passiveHint} from '../data/passives.js';
import {SOULS,soulOf} from '../data/souls.js';
import {POWER,powerOf} from '../data/powers.js';
import {fmt,emit} from '../core/util.js';
import {sfx} from '../core/audio.js';
const TAGN={spell:'Spell',attack:'Attack',melee:'Melee',proj:'Projectile',area:'Area',chain:'Chain',trap:'Trap'},ELN={fire:'Fire',frost:'Frost',shadow:'Shadow',storm:'Storm',poison:'Poison',phys:'Physical'};
const rmax=10;
/* damage of one hit of a skill at a rank, without critical hits */
export function skillDmg(sk,k,lv){const s=G.P.s,b=sk.ally?s.spellB*1.15*(1+((s.minion||0)+(s.dmg||0)*.5)/100):(sk.tags.includes('spell')?s.spellB:s.weapon)*(1+incOf(s,sk.el,sk.tags)/100);return b*sk.m*k*(1+.11*(lv-1))*s.moreD}
const disc=(sk,c='')=>h('span.disc.e-'+sk.el+(sk.ult?'.ult':'')+(c?'.'+c:''),icon(sk.icon));
const pips=(n,max=rmax)=>h('span.rpips.n'+max,Array.from({length:max},(_,i)=>h('i'+(i<n?'.on':'')+(max===rmax&&(i===4||i===9)?'.k':''))));
const evos=sk=>[[5,sk.evo5],[10,sk.evo10]];
const evOpen=sk=>evos(sk).some(([r,l])=>skBase(sk.id)>=r&&l&&!l.some(e=>S.skills[sk.id].ev.includes(e.id)));
const canUp=sk=>S.spts>0&&skBase(sk.id)>0&&skBase(sk.id)<rmax;
let tab=null;
SCREENS.skills={n:'Skills',icon:'spell-book',order:2,tab:true,badge:()=>Object.values(SK).some(k=>S.skills[k.id]&&evOpen(k))||S.spts>0&&(Object.keys(S.skills).some(id=>SK[id]&&skBase(id)<rmax)||Object.values(SK).some(k=>k.path&&canLearn(k))),
 open(b){tab=tab||S.path||'flame';const top=h('div.load'),tabs=h('div.paths'),list=h('div.plist');const T=[...Object.keys(PATHS),'passive'];
  const foot=()=>{list.scrollTop=tab==='passive'?0:9999};                    // a path starts at its roots
  const redraw=()=>{drawTop();drawTabs();drawList();refreshGold()};
  const drawTop=()=>top.replaceChildren(h('button.cpw',{tap:powerSheet},h('span.disc.e-fire',icon(powerOf().icon)),h('span',h('b',powerOf().n),h('small',powerOf().s)),icon('plain-arrow','go')),
    h('div.lrow',S.slots.map((id,i)=>{const sk=SK[id];return h('button.lsl',{'aria-label':'Skill slot '+(i+1),tap:()=>pickSkill(i)},sk?disc(sk):h('span.disc.none',icon('plain-circle')),h('span',sk?sk.n:'Empty'))})),
    h('div.prow',Array.from({length:4},(_,i)=>{const id=S.pslots[i],p=PSK[id],lock=i>=pslotN();return h('button.psl'+(p?'':'.none')+(lock?'.sklock':''),{'aria-label':'Passive slot '+(i+1),tap:()=>lock?emit('toast','The fourth passive slot opens at level 25'):p?passiveSheet(p):pickPassive(i)},lock?h('b','25'):icon(p?p.icon:'plain-circle'))}),
     h('div.pts',h('b.'+(S.spts?'has':'no'),S.spts),h('span',S.spts===1?'skill point':'skill points'))));
  const drawTabs=()=>tabs.replaceChildren(...T.map(k=>{const p=PATHS[k];return h('button.pth'+(p?'.e-'+p.el:'.e-soul')+(k===tab?'.on':''),{'aria-label':p?p.n:'Passives',tap:()=>go(k)},icon(p?p.icon:'burning-eye'),p&&pathSkills(k).some(evOpen)?h('i.new'):'')}));
  const go=(k,d)=>{const a=T.indexOf(tab),z=T.indexOf(k);if(a===z)return;tab=k;sfx('tab');drawTabs();drawList();foot();list.classList.remove('l','r');void list.offsetWidth;list.classList.add(z>a?'l':'r')};
  /* a path as a tree: two ways in at the bottom, the ultimate on top. The diamonds beside a skill are its evolutions, left for rank 5, right for rank 10 */
  const ROW={1:[25,3],2:[75,3],5:[50,2],11:[50,1],20:[50,0]},Yy=r=>50+r*126;
  const drawList=()=>{if(tab==='passive')return drawPassives();const p=PATHS[tab],own=tab===S.path,l=pathSkills(tab),at=k=>ROW[k.lvl],kn=k=>!!S.skills[k.id];
   const ln=(a,b)=>{const [x0,r0]=at(a),[x1,r1]=at(b),y0=Yy(r0),y1=Yy(r1);return`<path d="M${x0} ${y0}C${x0} ${(y0+y1)/2} ${x1} ${(y0+y1)/2} ${x1} ${y1}" class="${kn(a)?kn(b)?'on':'hot':''}"/>`},by=n=>l.find(k=>k.lvl===n),pairs=[[1,5],[2,5],[5,11],[11,20]].map(q=>q.map(by)).filter(q=>q[0]&&q[1]);
   const node=k=>{const lv=skBase(k.id),[x,r]=at(k),bar=lv?'':learnBar(k),c=learnCost(k),ok=!lv&&canLearn(k),ev=S.skills[k.id]?.ev||[];
    const gems=(i,rk,side)=>(i||[]).length?h('span.gems.'+side,i.map(e=>h('i'+(ev.includes(e.id)?'.on':lv>=rk&&!i.some(q=>ev.includes(q.id))?'.open':'')))):'';
    return h('button.pn'+(lv?'.kn':ok?'.ok':bar?'.shut':'.poor')+(k.ult?'.u':''),{style:{left:x+'%',top:Yy(r)+'px'},'aria-label':k.n,tap:()=>skillSheet(k)},h('span.pdisc',gems(k.evo5,5,'lf'),disc(k,lv?S.slots.includes(k.id)?'in':'':ok?'':'off'),gems(k.evo10,10,'rt'),lv?h('b.lv',lv):''),h('b.nm',k.n),h('em',lv?evOpen(k)?'Choose an evolution':canUp(k)?'Rank up':'':bar||c+(c>1?' points':' point')))};
   list.className='plist e-'+p.el;list.replaceChildren(h('div.ph',h('h2',p.n),h('p',own?'Your path, one point cheaper. '+p.d:p.d)),h('div.pmap',{style:{height:Yy(3)+86+'px'}},h('span.bgi',icon(p.icon)),h('span.lns',{html:`<svg viewBox="0 0 100 ${Yy(3)+86}" preserveAspectRatio="none">${pairs.map(q=>ln(...q)).join('')}</svg>`}),...l.map(node)))};
  const drawPassives=()=>{const all=Object.values(PSK),kn=all.filter(p=>S.psk[p.id]),un=all.filter(p=>!S.psk[p.id]).map(p=>[p,passiveHint(p)]).sort((a,b)=>b[1].k-a[1].k);const so=SOULS.map((q,i)=>[i,soulOf(i)]);
   const row=(p,x)=>h('button.skr.skpr'+(S.psk[p.id]?'':'.sklock'),{tap:()=>passiveSheet(p)},h('span.psl.big'+(S.pslots.includes(p.id)?'.in':''),icon(p.icon)),h('span.tx',h('b',p.n),x));
   list.className='plist e-soul';list.replaceChildren(h('div.ph',h('h2','Passives'),h('p','Rules you carry. Most are taken from the foes you devour.')),...kn.map(p=>row(p,[h('span.s',p.d(S.psk[p.id])),h('span.rk',pips(S.psk[p.id],PMAX),h('em',S.pslots.includes(p.id)?'Carried':'Rank '+S.psk[p.id]))])),
    so.some(q=>q[1])?h('h3.sec','Souls'):'',...so.filter(q=>q[1]).map(([i,q])=>h('button.skr.skpr',{tap:()=>sheet(h('div.sh',h('span.psl.big.in',icon(q.icon)),h('div',h('h2',q.n),h('p.ty',q.kind==='d'?'Soul devoured. Changes your class power.':'Soul released. Always with you.'))),h('p.dsc',q.d),h('p.lore',q.lore))},h('span.psl.big.in',icon(q.icon)),h('span.tx',h('b',q.n),h('span.s',q.d)))),
    un.length?h('h3.sec','Still out there'):'',...un.map(([p,x])=>row(p,[h('span.how',x.t),x.of>1?h('span.gauge',{style:{'--k':x.k}},h('i'),h('em',x.n+' / '+x.of)):''])),
    h('button.unspend',{tap:resetAll},'Take back all skill points'))};
  /* ---- sheets ---- */
  const powerSheet=()=>{const p=powerOf(),c=sheet(h('div.skd.e-fire',h('div.sh',h('span.disc.xl.e-fire',icon(p.icon)),h('div',h('h2',p.n),h('p.ty','Class power. Hunger pays for it'))),h('p.dsc',p.d),(p.claws||[]).length?h('h3.sec','Its four skills'):'',...(p.claws||[]).map(id=>{const k=SK[id],r=(k.rows||[]);return h('div.skr.clw',disc(k),h('span.tx',h('b',k.n),h('span.s',skillText(id)),h('em',(k.burn?`Burns ${k.burn} Hunger, `:'')+`${k.cd} s, `+r.map(([n,m])=>(r.length>1?n.toLowerCase()+' ':'')+fmt(skillDmg(k,m,skLv(id)))).join(', ')+' damage')))}),h('p.dimp','Kills and Devouring fill your Hunger, elites and bosses the most.')),h('div.row',btn('Close',()=>c(),'ghost')),{cls:'tall.skh'})};
  const pickSkill=i=>{const l=Object.values(SK).filter(k=>S.skills[k.id]);if(!l.length)return emit('toast','No skills learned yet');const c=sheet(h('h2','Slot '+(i+1)),h('div.pick',l.map(k=>h('button.lsl',{tap:()=>{put(k.id,i);c()}},disc(k,S.slots[i]===k.id?'in':''),h('span',k.n)))),h('div.row',S.slots[i]?btn('Leave empty',()=>{S.slots[i]=null;changed();c()},'ghost'):'',S.slots[i]?btn('Details',()=>{c();skillSheet(SK[S.slots[i]])}):btn('Close',()=>c(),'ghost')),{cls:'tall'})};
  const put=(id,i)=>{const j=S.slots.indexOf(id);if(j>=0)S.slots[j]=S.slots[i];S.slots[i]=id;sfx('equip');changed()};
  const changed=()=>{emit('skills');save();redraw()};
  const pickPassive=i=>{const l=Object.values(PSK).filter(p=>S.psk[p.id]&&!S.pslots.includes(p.id));if(!l.length)return emit('toast','Nothing to carry yet. Devour foes to learn passives');const c=sheet(h('h2','Carry a passive'),h('div.prl',l.map(p=>h('button.skr.skpr',{tap:()=>{slotPassive(p.id,i);sfx('equip');redraw();c()}},h('span.psl.big',icon(p.icon)),h('span.tx',h('b',p.n),h('span.s',p.d(S.psk[p.id])))))),{cls:'tall'})};
  const skillSheet=sk=>{const box=h('div.skd.e-'+sk.el);let c;const draw=()=>{const rk=S.skills[sk.id],lv=skBase(sk.id),eff=skLv(sk.id)||1,P=G.P,s=P.s,up=canUp(sk),on=S.slots.indexOf(sk.id),ev=rk?.ev||[];
    const rows=(sk.rows||[['Damage',1]]).filter(r=>!r[2]||ev.includes(r[2])).map(([n,k])=>h('div.dr',h('span',n),h('b',fmt(skillDmg(sk,k,eff))),up?h('em',fmt(skillDmg(sk,k,eff+1))):''));
    box.replaceChildren(h('div.sh',disc(sk,'xl'),h('div',h('h2',sk.n),h('p.ty',[ELN[sk.el],...sk.tags.map(t=>TAGN[t]).filter(Boolean)].join(', ')),lv?h('span.rk',pips(lv),h('em',eff>lv?`Rank ${lv} +${eff-lv}`:'Rank '+lv)):h('span.how',learnBar(sk)?icon('padlock'):'',learnBar(sk)||`Costs ${learnCost(sk)} of your ${S.spts} skill points`))),
     h('p.dsc',skillText(sk.id,eff)),h('div.trio',h('span',h('b.mp',P.cost(sk)||'Free'),'Mana'),h('span',h('b',(sk.cd*s.cd).toFixed(1).replace('.0','')+' s'),'Cooldown'),h('span',h('b',((sk.castT||0)/s.cspd).toFixed(2)+' s'),(sk.castT||0)>1.4?'Lasts':'Cast time')),h('div.drs',rows),
     ...evos(sk).map(([r,l])=>l?h('div.evo'+(lv>=r?'':'.shut'),h('h3',lv<r?`At rank ${r}`:ev.some(e=>l.some(q=>q.id===e))?'Evolution':'Choose an evolution'),h('div.cards',l.map(e=>h('button.card'+(ev.includes(e.id)?'.on':''),{'aria-pressed':ev.includes(e.id)?'true':'false',tap:()=>{if(lv<r)return emit('toast',`Opens at rank ${r}`);if(ev.includes(e.id))return;rk.ev=ev.filter(q=>!l.some(z=>z.id===q)).concat(e.id);sfx('evo');emit('skills');save();draw();redraw();flash(e.id)}},h('b',e.n),h('span',e.d))))):''),
     lv?h('div.put',h('span','Slot'),S.slots.map((id,i)=>h('button.ms'+(on===i?'.on':''),{'aria-label':'Put in slot '+(i+1),tap:()=>{put(sk.id,i);draw()}},SK[id]?disc(SK[id]):h('span.disc.none',String(i+1))))):'',
     h('div.row.stick',btn('Close',()=>c(),'ghost'),lv?lv<rmax?h('button.btn'+(S.spts?'':'.off'),{tap:()=>{if(!canUp(sk))return;S.spts--;rk.lv++;sfx('skillUp');emit('skills');save();draw();redraw();box.classList.remove('pop');void box.offsetWidth;box.classList.add('pop')}},S.spts?'Rank up':'No points'):h('button.btn.off','Highest rank'):h('button.btn'+(canLearn(sk)?'':'.off'),{tap:()=>{if(!buySkill(sk.id))return;sfx('learn');draw();redraw();box.classList.remove('pop');void box.offsetWidth;box.classList.add('pop')}},learnBar(sk)?'Not yet':S.spts<learnCost(sk)?`Needs ${learnCost(sk)} points`:`Learn, ${learnCost(sk)} ${learnCost(sk)>1?'points':'point'}`)))};
    const flash=id=>{const q=[...box.querySelectorAll('.card.on')].pop();q&&q.classList.add('new')};draw();c=sheet(box,{cls:'tall.skh',onClose:redraw})};
  const passiveSheet=p=>{const box=h('div.skd.e-soul');let c;const draw=()=>{const r=S.psk[p.id]||0,i=S.pslots.indexOf(p.id),H=r?null:passiveHint(p);
    box.replaceChildren(h('div.sh',h('span.psl.xl'+(i>=0?'.in':''),icon(p.icon)),h('div',h('h2',p.n),h('p.ty',r?i>=0?'Carried':'Known, not carried':'Passive, not known yet'),r?h('span.rk',pips(r,PMAX),h('em','Rank '+r)):'')),h('p.dsc',p.d(r||1)),r&&r<PMAX?h("p.nx",h("b",`Rank ${r+1}, ${pcost(r)} points: `),p.d(r+1)):'',H?h('div.hint',h('b',H.t),H.of>1?h('span.gauge',{style:{'--k':H.k}},h('i'),h('em',H.n+' / '+H.of)):''):'',
     r?h('div.put',h('span','Slot'),Array.from({length:pslotN()},(_,j)=>{const q=PSK[S.pslots[j]];return h('button.ms'+(i===j?'.on':''),{'aria-label':'Passive slot '+(j+1),tap:()=>{slotPassive(p.id,j);sfx('equip');draw();redraw()}},h('span.psl'+(q?'':'.none'),q?icon(q.icon):h('b',j+1)))})):'',
     h('div.row.stick',i>=0?btn('Put away',()=>{slotPassive(null,i);c()},'ghost'):btn('Close',()=>c(),'ghost'),r&&r<PMAX?h('button.btn'+(S.spts>=pcost(r)?'':'.off'),{tap:()=>{if(rankPassive(p.id)){sfx('skillUp');draw();redraw();box.classList.remove('pop');void box.offsetWidth;box.classList.add('pop')}}},`Rank up (${pcost(r)})`):i>=0?btn('Close',()=>c()):''))};draw();c=sheet(box,{cls:'tall.skh',onClose:redraw})};
  const resetAll=async()=>{const n=Object.values(S.skills).reduce((a,k)=>a+k.lv-1,0)+Object.values(S.psk).reduce((a,r)=>a+(r>1?2:0)+(r>2?3:0),0),g=30+S.lv*12;if(!n)return emit('toast','No points spent yet');if(S.gold<g)return emit('toast',`That costs ${g} gold`);if(await ask(`Take back ${n} skill points for ${g} gold? Every skill returns to rank 1.`,{yes:'Take back',no:'Keep'})){for(const k of Object.values(S.skills)){k.lv=1;k.ev=[]}for(const k in S.psk)S.psk[k]=1;S.spts+=n;S.gold-=g;sfx('coin');G.P.recalc();changed()}};
  /* swipe between paths */
  let sx=null,sy=0;list.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY});const end=e=>{if(sx===null)return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;if(Math.abs(dx)>56&&Math.abs(dy)<44){const i=T.indexOf(tab)+(dx<0?1:-1);if(T[i])go(T[i]);const st=ev=>{ev.stopPropagation();ev.preventDefault()};list.addEventListener('click',st,{capture:true,once:true});setTimeout(()=>list.removeEventListener('click',st,true),60)}};list.addEventListener('pointerup',end);list.addEventListener('pointercancel',()=>sx=null);
  b.append(top,tabs,list);redraw();requestAnimationFrame(foot);return{}}};
