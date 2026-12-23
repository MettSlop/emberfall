// In-game HUD: joystick, action cluster, bars, minimap, toasts, prompts, boss bar, area title.
import {h,$,tap,svg,icon} from './dom.js';
import {G} from '../sim/game.js';
import {S} from '../core/state.js';
import {input,press,strikeTap} from '../core/input.js';
import {POTCD} from '../sim/player.js';
import {powerOf} from '../data/powers.js';
import {SK} from '../sim/skills.js';
import {xpNeed} from '../sim/stats.js';
import {on,emit,clamp,fmt,TAU,dist} from '../core/util.js';
import {STATUS} from '../sim/combat.js';
import {RAR,MATS} from '../data/items.js';
import {unlock,buzz} from '../core/audio.js';
import * as fx from '../gfx/fx.js';
let root,E={},joy=null;
const ring=(r,w,c)=>`<svg class="rg ${c}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" fill="none" stroke-width="${w}" class="bg"/><circle cx="50" cy="50" r="${r}" fill="none" stroke-width="${w}" class="fg" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 50 50)"/></svg>`;
export function initHud(){root=$('#hud');
 E.joyb=h('div.joyb',h('div.joyk'));E.pad=h('div.pad');
 E.top=h('div.vit',{tap:()=>emit('menu','hero')},h('div.pt',E.face=h('canvas',{width:104,height:104}),E.lv=h('b.lvl')),h('div.bars',h('div.br.hp',E.hpb=h('i.gh'),E.hp=h('i.fl'),E.sh=h('i.sh'),E.hpt=h('span')),h('div.br.mp',E.mp=h('i.fl')),h('div.br.xp',E.xp=h('i.fl')),E.bf=h('div.bf')));
 E.map=h('div.mm',{tap:()=>emit('menu','map')},E.mc=h('canvas',{width:176,height:176}));
 E.menu=h('button.mbtn',{'aria-label':'Menu',tap:()=>emit('menu')},icon('knapsack'),E.dot=h('i.dot'));
 E.q=h('div.qt');E.boss=h('div.boss',E.bn=h('div.bn'),h('div.bb',E.bg=h('i.gh'),E.bh=h('i.fl')),h('div.bs',E.bst=h('i.fl')));E.toasts=h('div.toasts');E.gold=h('div.gl');
 E.bz=h('div.blz',E.bzn=h('b'),E.bzt=h('span'),h('div.bzb',E.bzk=h('i')));E.title=h('div.atitle');E.cap=h('div.cap');
 const btn=(c,ic,k,extra)=>{const b=h('div.ab.'+c.replace(' ','.'),{'data-k':k,html:(extra||'')+`<span class="fc">${svg(ic)}</span>`});hold(b,k);return b};
 E.atk=btn('atk','broadsword','atk',ring(47,5,'hg'));E.dod=btn('dod','dodging','dodge',ring(46,6,'cd'));E.dn=h('b.n');E.dod.append(E.dn);E.am=h('div.am');E.atk.append(E.am);E.pot=btn('pot','health-potion','potion',ring(46,6,'cd'));E.pn=h('b.n');E.pot.append(E.pn);E.form=btn('form','fire-silhouette','form');E.act=btn('act','hand','act');E.actl=h('span.al');E.act.append(E.actl);
 E.sk=[0,1,2,3].map(i=>{const b=btn('sk s'+i,'fireball','s'+i,ring(46,7,'cd'));b.ct=h('b.ct');b.append(b.ct);return b});
 E.cl=h('div.cluster',...E.sk,E.atk,E.dod,E.pot,E.form);
 root.append(E.pad,E.joyb,E.bz,E.top,E.map,E.menu,E.q,E.boss,E.toasts,E.gold,E.title,E.cap,E.act,E.cl);pad();
 on('gear',()=>{faceT=0;slots()});on('skills',slots);on('state',slots);on('hud',()=>{});on('pickup',it=>toast(it.n,RAR[it.rar].c,it.rar>=3?'big':''));on('gold',n=>{gAcc+=n;gT=1.6});on('toast',(t,c)=>toast(t,c||'#efe6d8'));on('mat',(m,n)=>{matN[m]=(matN[m]||0)+n;matT=.5});on('bagFull',()=>toast('Your bag is full','#ff8a6a'));
 on('dry',()=>{E.atk.classList.remove('dry');void E.atk.offsetWidth;E.atk.classList.add('dry')});on('levelup',l=>banner('Level '+l,'A passive point and a skill point','lv'));on('area',A=>{mapFor=null;banner(A.n,A.sub||(A.reg?A.reg.n+' · level '+A.lv:''),'ar');slots()});on('boss',b=>{boss=b;E.bn.textContent=b?b.n:''});on('phase',()=>E.boss.classList.add('newph'));on('say',(f,t)=>say(f,t));on('bigDrop',it=>banner(it.n,RAR[it.rar].n+' '+'found','drop r'+it.rar));on('formReady',()=>{});on('blaze',b=>{if(b.n){E.bzn.textContent=b.n;E.bz.style.setProperty('--h',b.tier);kick(E.bz,'hit')}});on('blazeUp',(t,q)=>{E.bzt.textContent=q.n;kick(E.bz,'up')});on('blazeEnd',q=>{toast(q.n+' in one blaze  +'+fmt(q.gold)+' gold','#ffb45a','big')});on('hunter',f=>banner(f.n,'came for the light','ar hunt'));on('form',v=>{root.classList.toggle('burn',!!v&&!!G.P?.beast);faceT=0;slots()});slots()}
const kick=(e,c)=>{e.classList.remove(c);void e.offsetWidth;e.classList.add(c)};
let boss=null,gAcc=0,gT=0,faceT=0,mapFor=null,sayT=0;
function hold(b,k){const dn=e=>{e.preventDefault();e.stopPropagation();unlock();b.classList.add('dn');try{b.setPointerCapture(e.pointerId)}catch(_){}if(k==='atk')strikeTap();else if(k==='act'){if(G.act)G.act.use()}else{press(k);input.held[k]=1}buzz(8)},up=()=>{b.classList.remove('dn');if(k==='atk')input.atk=false;input.held[k]=0};b.addEventListener('pointerdown',dn);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);b.addEventListener('contextmenu',e=>e.preventDefault())}
function pad(){const p=E.pad,b=E.joyb,k=b.firstChild,RAD=52;const mv=e=>{if(!joy||e.pointerId!==joy.id)return;let dx=e.clientX-joy.x,dy=e.clientY-joy.y,l=Math.hypot(dx,dy);if(!joy.fix&&l>RAD*1.35){joy.x+=dx*(1-RAD*1.35/l);joy.y+=dy*(1-RAD*1.35/l);b.style.transform=`translate(${joy.x}px,${joy.y}px)`;dx=e.clientX-joy.x;dy=e.clientY-joy.y;l=Math.hypot(dx,dy)}const m=Math.min(1,l/RAD);k.style.transform=`translate(${dx/(l||1)*m*RAD}px,${dy/(l||1)*m*RAD}px)`;const q=l<7?0:Math.min(1,.35+m*.75);input.mx=dx/(l||1)*q;input.mz=dy/(l||1)*q};
 p.addEventListener('pointerdown',e=>{unlock();if(joy)return;e.preventDefault();if(S.opt.fixj){const r=b.getBoundingClientRect();if(Math.hypot(e.clientX-r.left,e.clientY-r.top)>150)return;joy={id:e.pointerId,x:r.left,y:r.top,fix:1}}else{joy={id:e.pointerId,x:e.clientX,y:e.clientY};b.style.transform=`translate(${joy.x}px,${joy.y}px)`}try{p.setPointerCapture(e.pointerId)}catch(_){}b.classList.add('on');k.style.transform='';mv(e)});p.addEventListener('pointermove',mv);const up=e=>{if(!joy||e.pointerId!==joy.id)return;joy=null;b.classList.remove('on');k.style.transform='';input.mx=input.mz=0};for(const n of['pointerup','pointercancel','lostpointercapture'])p.addEventListener(n,up);p.addEventListener('contextmenu',e=>e.preventDefault())}
export function releaseInput(){joy=null;if(E.joyb){E.joyb.classList.remove('on');E.joyb.firstChild.style.transform=''}input.mx=input.mz=0;input.atk=false;input.tap=0;input.held={};input.q.length=0}
function slots(){if(!E.sk)return;const fi=powerOf().icon;if(E.form._i!==fi){E.form._i=fi;E.form.querySelector('.fc').innerHTML=svg(fi)}E.sk.forEach((b,i)=>{const id=G.P?G.P.slot(i):S.slots[i],k=SK[id];b.classList.toggle('empty',!k);b.dataset.el=k?k.el:'';if(k)b.querySelector('.fc').innerHTML=svg(k.icon)})}
export function toast(t,c='#efe6d8',cls=''){const e=h('div.toast'+(cls?'.'+cls:''),{style:{color:c}},t);E.toasts.append(e);while(E.toasts.children.length>4)E.toasts.firstChild.remove();setTimeout(()=>e.classList.add('out'),2300);setTimeout(()=>e.remove(),2700)}
let bq=[],bOn=0;export function banner(a,b,c=''){bq.push([a,b,c]);if(!bOn)nextB()}
function nextB(){const q=bq.shift();if(!q){bOn=0;return}bOn=1;E.title.className='atitle on '+q[2];E.title.replaceChildren(h('b',q[0]),q[1]?h('span',q[1]):'');setTimeout(()=>{E.title.classList.remove('on');setTimeout(nextB,350)},q[2].startsWith('ar')?2600:1900)}
export function say(f,t,ms){E.cap.replaceChildren(h('b',typeof f==='string'?f:f.n),h('span',t));E.cap.classList.add('on');sayT=ms||Math.max(2.2,t.length*.055)}
const W=(e,k)=>{const v=clamp(k,0,1).toFixed(3);if(e._v!==v){e._v=v;e.style.transform=`scaleX(${v})`}},TX=(e,t)=>{if(e._t!==t){e._t=t;e.textContent=t}},CL=(e,c,v)=>{v=!!v;if(e['_'+c]!==v){e['_'+c]=v;e.classList.toggle(c,v)}},RG=(b,k)=>{const v=Math.round(clamp(k,0,1)*100);if(b._r!==v){b._r=v;b.querySelector('.fg').setAttribute('stroke-dasharray',v+' 100')}};
let ghp=1,bgh=1,mt=0;
let matN={},matT=0;
/* shots left in a ranged weapon: an arc of small bolts over the attack button */
let amN=-1;function ammo(P){const n=P.ammoMax;if(n!==amN){amN=n;CL(E.atk,'rng',n>0);E.am.replaceChildren(...Array.from({length:n},(_,i)=>h('i',{style:{'--a':(180-(i-(n-1)/2)*Math.min(26,150/n))+'deg'}})))}const l=E.am.children;for(let i=0;i<l.length;i++){const k=Math.round(clamp(P.ammo-i,0,1)*20)/20;if(l[i]._k!==k){l[i]._k=k;l[i].style.setProperty('--k',k);l[i].className=k>=1?'on':''}}}
export function tickHud(rt){const P=G.P;if(!P||!root)return;const s=P.s,k=P.hp/P.maxHp;ghp=ghp>k?Math.max(k,ghp-rt*.35):k;W(E.hp,k);W(E.hpb,ghp);W(E.sh,P.shield/P.maxHp);TX(E.hpt,Math.ceil(P.hp)+'');W(E.mp,P.mp/s.maxMp);W(E.xp,S.xp/xpNeed(S.lv));TX(E.lv,S.lv+'');CL(E.top,'dang',k<.35&&P.alive);
 // cluster
 const dv=P.devTgt();CL(E.atk,'dev',dv);RG(E.atk,P.form>0?P.form/(P.formT||10):P.hunger/100);CL(E.atk,'full',P.ready||P.form>0);const ic=dv?'fanged-skull':P.beast?'claws':S.gear.weapon?({sword:'broadsword',dagger:'daggers',axe:'battle-axe',hammer:'thor-hammer',spear:'spear-hook',bow:'pocket-bow',staff:'wizard-staff',wand:'fairy-wand',katana:'katana',scythe:'scythe',talon:'wolverine-claws',cross:'crossbow'})[S.gear.weapon.cls]:'fist';if(E.atk._i!==ic){E.atk._i=ic;E.atk.querySelector('.fc').innerHTML=svg(ic)}
 const cg=P.act&&P.act.k==='chg'?P.act:null;CL(E.atk,'chg',cg);CL(E.atk,'chf',cg&&cg.full);if(cg)RG(E.atk,cg.p);
 const Z=G.blaze;CL(E.bz,'on',Z.n>2);if(Z.n>2){W(E.bzk,Z.t/Z.T);CL(E.bz,'dim',Z.t<2)}else if(!Z.n&&E.bzt._z!==0)E.bzt.textContent='';
 CL(E.form,'on',P.ready||P.beast);CL(E.form,'back',P.beast);TX(E.dn,P.dodgeMax>1?P.dodges+'':'');RG(E.dod,P.dodges>=P.dodgeMax?0:1-P.dodgeT/1.7);CL(E.dod,'off',P.dodges<1);TX(E.pn,S.pots+'');RG(E.pot,(P.potCd||0)/POTCD);CL(E.pot,'cdg',P.potCd>0);ammo(P);CL(E.pot,'off',S.pots<1);CL(E.pot,'hot',k<.4&&S.pots>0);
 E.sk.forEach((b,i)=>{const id=P.slot(i);if(!id||!SK[id])return;const c=P.cds[id]||0,m=(P.cdm&&P.cdm[id])||1;RG(b,c>0?c/m:0);CL(b,'cdg',c>0);TX(b.ct,c>1?Math.ceil(c)+'':'');CL(b,'nomp',P.mp<P.cost(SK[id]))});
 /* a second tap does something now (data/skills5.js) */
 E.sk.forEach((b,i)=>CL(b,'again',(P.again?.[P.slot(i)]||0)>G.time));
 CL(root,'safe',G.safe);const a=G.act;CL(E.act,'on',a&&!G.scripted&&!(a.label==='Rest'&&k>.98&&!G.safe&&G.foes.some(f=>f.awake)));if(a&&E.act._l!==a){E.act._l=a;E.actl.textContent=a.label;E.act.querySelector('.fc').innerHTML=svg(a.icon||'hand')}
 // buffs
 let bs='';for(const id in P.buffs){const b=P.buffs[id];if(b.icon)bs+=`<i style="--k:${(b.t===Infinity?1:b.t/(b.T||1)).toFixed(2)}">${svg(b.icon)}${b.n>1?`<b>${b.n}</b>`:''}</i>`}for(const id in P.st)if(P.st[id].t>0)bs+=`<i class="db" style="color:#${STATUS[id].c.toString(16).padStart(6,'0')}">${svg(STATUS[id].icon)}</i>`;const sig=bs.replace(/--k:[\d.]+/g,'');if(E.bf._s!==sig){E.bf._s=sig;E.bf.innerHTML=bs}
 // boss
 const B=boss&&boss.alive?boss:null;CL(E.boss,'on',B);if(B){const q=B.hp/B.maxHp;bgh=bgh>q?Math.max(q,bgh-rt*.25):q;W(E.bh,q);W(E.bg,bgh);W(E.bst,B.broken>0?B.broken/4.5:1-(B.stag||0)/B.stagMax);CL(E.boss,'brk',B.broken>0)}else bgh=1;
 if(gT>0){gT-=rt;if(gT<=0)gAcc=0;TX(E.gold,gAcc?'+'+fmt(gAcc)+' gold':'')}CL(E.gold,'on',gT>0);if(matT>0){matT-=rt;if(matT<=0){for(const k in matN)toast('+'+matN[k]+' '+(MATS[k]?.n||k),MATS[k]?.c||'#cbbcae');matN={}}}if(sayT>0){sayT-=rt;if(sayT<=0)E.cap.classList.remove('on')}
 mt-=rt;if(mt<=0){mt=.12;minimap()}
 // world bars
 for(const f of G.foes){if(!f.alive||f.boss||f.bar||f.hidden||!f.awake&&f.hp>=f.maxHp)continue;const w=f.elite?62:f.rank==='magic'?46:36,y=f.y+f.height+.35+(f.fly||0);if(f.faltering>0)fx.label(f.x,y,f.z,'Devour',15,0xffa040,1,6);else if(f.hp<f.maxHp||f.elite||f.rank==='magic'){f.ghp=f.ghp===undefined?1:Math.max(f.hp/f.maxHp,f.ghp-rt*.6);fx.bar(f.x,y,f.z,w,f.elite?5:3.5,f.hp/f.maxHp,f.elite?0xff9a2a:0xe0402a,f.ghp);if(f.stagMax&&f.elite)fx.bar(f.x,y,f.z,w,2,f.broken>0?f.broken/3.5:1-(f.stag||0)/f.stagMax,f.broken>0?0xffe070:0xcfd8e8,0,-6);if(f.elite){fx.label(f.x,y,f.z,f.n,12,0xffc27a,1,8);if(f.mods.length)fx.label(f.x,y,f.z,f.mods.map(m=>FM[m]?.n||m).join('  '),10,0xc8b8a8,.9,21)}}}}
let FM={};export const setMods=m=>FM=m;
/* minimap: walkable cells revealed as you go */
let mask=null,mg=null,big=null;
export function mapCanvas(){return big}
function minimap(){const L=G.level,P=G.P,c=E.mc.getContext('2d'),N=176,Z=3.4;if(!L||G.safe&&!L.showMap){CL(E.map,'off',1);return}CL(E.map,'off',0);if(mapFor!==L){mapFor=L;big=document.createElement('canvas');big.width=L.w*2;big.height=L.h*2;mg=big.getContext('2d');mask=new Uint8Array(L.w*L.h)}
 const R=11,px=P.x|0,pz=P.z|0;mg.fillStyle='#d8c8b0';for(let z=pz-R;z<=pz+R;z++)for(let x=px-R;x<=px+R;x++){if(!L.in(x,z)||(x-px)**2+(z-pz)**2>R*R)continue;const i=z*L.w+x;if(mask[i])continue;mask[i]=1;if(L.walk[i]){const d=L.sd[i];mg.globalAlpha=d<1?.75:.3;mg.fillRect(x*2,z*2,2,2)}}mg.globalAlpha=1;
 c.clearRect(0,0,N,N);c.save();c.beginPath();c.arc(N/2,N/2,N/2-3,0,TAU);c.clip();c.fillStyle='rgba(12,8,16,.62)';c.fillRect(0,0,N,N);c.translate(N/2,N/2);c.scale(Z/2*1.7,Z/2*1.7);c.translate(-P.x*2,-P.z*2);c.imageSmoothingEnabled=true;c.drawImage(big,0,0);const dot=(x,z,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x*2,z*2,r,0,TAU);c.fill()};for(const t of G.things){if(t.hide||!t.use)continue;const i=(t.z|0)*L.w+(t.x|0);if(!mask[i]&&!t.known)continue;dot(t.x,t.z,3,t.icon==='gate'?'#ff8a3a':t.icon==='campfire'?'#ffc24a':t.icon==='chest'?'#ffe28a':'#8ad0ff')}for(const f of G.foes)if(f.awake)dot(f.x,f.z,f.elite||f.boss?3.4:2,'#ff4a3a');for(const d of G.drops)if(d.item)dot(d.x,d.z,2,RAR[d.item.rar].c);
 c.translate(P.x*2,P.z*2);c.rotate(-P.ang);c.fillStyle='#fff';c.beginPath();c.moveTo(0,5);c.lineTo(-3.4,-3);c.lineTo(0,-1.4);c.lineTo(3.4,-3);c.fill();c.restore()}
export const showHud=v=>root.classList.toggle('hide',!v);export const hudEl=E;export const faceStale=()=>{const o=faceT;faceT=1;return !o};
