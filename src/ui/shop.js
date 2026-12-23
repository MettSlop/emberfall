// Odo's shop: eight wares that change after every area, plain bases for the anvil, potions, a sealed chest, and what you sold him.
import {h,icon} from './dom.js';
import {SCREENS,sheet,btn,refreshGold} from './kit.js';
import {itemIcon,meshPic,matPic} from './icons3d.js';
import {itemHtml,costRow,deltaPower} from './item.js';
import {hold} from './hero.js';
import {showcase} from '../gfx/forge.js';
import {S,save} from '../core/state.js';
import {G} from '../sim/game.js';
import {genItem,itemVal,shopState,equip,sell,addMat,potMax,canHold,BAG} from '../sim/loot.js';
import {RAR,MATS} from '../data/items.js';
import {page} from '../data/skills.js';
import {trainerList,trainPassive} from '../data/passives.js';
import {WCLASS} from '../data/weapons.js';
import {emit,on,chance,pick,RI,fmt} from '../core/util.js';
import {sfx,buzz} from '../core/audio.js';
/* stock turns over once you have been out: any fighting area marks it stale */
on('area',A=>{if(A&&!A.town&&!G.safe){const s=shopState();s.old=1}});
const PRICE=[4,5,6,7,8];
export function restock(){const s=shopState(),lv=S.lv,l=[];const add=o=>l.push(genItem({lv:lv+RI(0,1),...o}));add({slot:'weapon',rar:chance(.35)?3:2});add({cls:pick(Object.keys(WCLASS).filter(c=>!['fist','claws',S.gear.weapon?.cls].includes(c))),rar:chance(.3)?3:2});const sl=['armour','helm','gloves','boots',pick(['ring','amulet']),!S.gear.weapon||canHold(S.gear.weapon)?'offhand':pick(['ring','amulet'])],top=pick(sl);for(const q of sl)add({slot:q,rar:q===top?(chance(.18)?4:3):chance(.6)?2:1});
 /* plain ones, blank for the anvil */add({slot:'weapon',rar:0});add({slot:pick(['armour','helm','gloves','boots']),rar:0});add({slot:pick(['ring','amulet']),rar:0});if(S.gear.weapon&&canHold(S.gear.weapon))add({slot:'offhand',rar:0});else add({slot:pick(['armour','helm']),rar:0});
 for(const i of l)i.nw=0;s.st=l.map(it=>({it,p:Math.round(itemVal(it)*PRICE[it.rar]),...(it.rar?{}:{bl:1})}));if(chance(.6)){const d=pick(s.st);d.was=d.p;d.p=Math.round(d.p*.6)}s.n=(s.n||0)+1;s.old=0;s.mt=pick([['iron',4],['iron',6],['bloodglass',2],['ash',10]]);save()}
/* a page with one skill point: each one bought makes the next dearer, a boss kill makes them cheaper again */
export const bookCost=()=>Math.round((160+S.lv*44)*Math.pow(1.7,Math.max(0,(S.flags.bkb||0)-(S.cleared||0))));
export const potUpCost=()=>Math.round(160*Math.pow(2.7,S.flags.potUp||0)),potCost=()=>Math.round(8+S.lv*3),boxCost=()=>Math.round(70+S.lv*26),POTMAX=5;
const matPrice=([k,n])=>Math.round(n*{ash:5,iron:18,bloodglass:80,starsteel:300}[k]*(1+S.lv*.06));
const LINES=['Everything here fell off something that no longer needs it.','No refunds. No questions either.','That one? Found it next to its owner. He was done with it.','Fresh stock. The road has been busy.','I had a sword that talks. Sold it. It would not stop.','Gold first, stories after.','Buy the potion. Trust me, I have seen you fight.'];
SCREENS.shop={n:"Odo's Wares",icon:'shop',studio:true,open(b){let F=null,shut=0,box=null,busy=0;const s=shopState();if(!s.st.length||s.old||s.lv0===undefined)restock(),s.lv0=S.lv;
 showcase({packs:['ch_town'],cast:[{id:'trader',x:-.55,z:-.9,ry:.22}],props:[['table_long',.2,.35,{s:.62,ry:Math.PI/2}],['chest_gold',1.75,-.35,{ry:-.45,s:1.05}],['crate_large',-2.5,-1.9,{ry:.3}],['barrel_large',2.7,-2,{}],['crate_small',-2.3,-.6,{ry:.7}],['lantern',-1.15,.35,{y:.62,s:.9}],['bottle_A_green',.62,.4,{y:.62,s:.8}],['bottle_B_brown',.85,.2,{y:.62,s:.8}],['coin_stack_small',.15,.5,{y:.62,s:.45}],['shield_D',-2.6,-1.1,{y:.7,rx:-.25,ry:.5}],['bow_A',2.5,-1.4,{y:.9,rx:1.2}]],light:{top:0x15101c,bot:0x3a2216,key:0xffd8a8,rim:0x7a86d8,rimI:2.2,keyI:1.7,fillI:1},lights:[{x:-1.1,y:1.3,z:.7,c:0xffa648,i:5,r:6},{x:2.2,y:1.5,z:.2,c:0xffb860,i:6,r:5}],cam:{x:.35,y:2.4,z:11,ty:1.25,fov:36},shift:.315,side:.29,at:[1.7,1.75,-.1],size:1}).then(f=>{if(shut)return;F=f;box=f.scene.children.filter(m=>m.isMesh).find(m=>Math.abs(m.position.x-1.75)<.01&&Math.abs(m.position.z+.35)<.01)});
 const line=h('p.quip'),body=h('div.wares');let q=pick(LINES);line.textContent=q;const talk=t=>{line.textContent=t;line.classList.remove('in');void line.offsetWidth;line.classList.add('in');const a=F&&F.by('trader');a&&a.shot('Interact',{speed:1.2})};
 const can=p=>S.gold>=p,full=()=>S.bag.length>=BAG;const pay=p=>{if(!can(p)){sfx('deny');talk('Come back when your purse is heavier.');return false}S.gold-=p;sfx('coin');refreshGold();return true};
 const price=(p,was)=>h('span.pr'+(can(p)?'':'.no'),was?h('s',was.toLocaleString('en')):'',icon('two-coins'),p.toLocaleString('en'));
 const look=(it,p,buy,label='Buy')=>{const c=sheet(itemHtml(it,S.gear[it.slot]||undefined),costRow({gold:p}),h('div.row',btn('Not now',()=>c(),'ghost'),btn(label,()=>{if(full()){emit('toast','Your bag is full');return}if(!pay(p))return;c();buy();save();draw()},can(p)?'':'off')),{cls:'item'})};
 const row=(pic,t,d,p,f,off)=>h('button.sup'+(off||!can(p)?'.dim':''),{tap:()=>{if(off){sfx('deny');return}f()}},h('span.pc',pic?h('img',{src:pic,alt:''}):''),h('span.tx',h('b',t),h('small',d)),off?h('span.pr.gone',off):price(p));
 const openBox=()=>{if(busy)return;if(full()){emit('toast','Your bag is full');return}if(!pay(boxCost()))return;busy=1;save();sfx('boxShake');if(F&&box)F.shake(box,1.1);talk('No peeking.');setTimeout(()=>{busy=0;const it=genItem({lv:S.lv+1,mf:170,min:chance(.6)?2:1});if(it.uq)S.uniqs[it.uq]=1;S.bag.push(it);save();if(shut)return;if(F){F.item(it);F.strike(it.rar>=3?3:1.6,RAR[it.rar].h)}buzz(30);sfx(it.rar>=4?'dropU':it.rar>=2?'dropR':'drop');talk(it.rar>=4?'You have got to be joking.':it.rar===3?'Oh. I should have kept that one.':it.rar===2?'Not bad. Not bad at all.':'Well. It has character.');draw();setTimeout(()=>{if(shut)return;const c=sheet(itemHtml(it,S.gear[it.slot]||undefined),h('div.row',btn('Keep it',()=>{c();F&&F.item(null)},'ghost'),btn('Wear',()=>{equip(it);sfx('equip');c();F&&F.item(null);draw()})),{cls:'item',onClose:()=>{F&&F.item(null)}})},750)},1100)};
 const lessons=()=>{const T=trainerList().filter(t=>!t.known);const ic=(n,t,d,p,f)=>{const e=row('',t,d,p,f);e.querySelector('.pc').append(icon(n));e.classList.add('les');return e};return h('div.sups.lesn',h('h3','Things worth knowing'),ic('scroll-unfurled','Forgotten page','One skill point. The next page costs more.',bookCost(),()=>{if(pay(bookCost())){S.flags.bkb=(S.flags.bkb||0)+1;page();talk('Read it somewhere that is not flammable. Oh. Well.');draw()}}),...T.map(t=>ic(t.icon,t.n,t.text.replace(/<[^>]+>/g,''),t.price,()=>{const c=sheet(h('h2',t.n),h('p.note','Passive skill. '+t.text.replace(/<[^>]+>/g,'')),costRow({gold:t.price}),h('div.row',btn('Not now',()=>c(),'ghost'),btn('Learn',()=>{c();if(!can(t.price)){pay(t.price);return}if(trainPassive(t.id)){sfx('learn');refreshGold();talk('An old soldier taught me that. I was never any good at it.');draw()}},can(t.price)?'':'off')))})))};
 const draw=()=>{refreshGold();const up=S.flags.potUp||0,wares=l=>h('div.grid8',l.map(w=>w.it?(()=>{const e=h('button.ware',{'aria-label':w.it.n},h('span.slot',itemIcon(w.it),deltaPower(w.it)>=1?h('i.upg'):''),price(w.p,w.was));return hold(e,()=>look(w.it,w.p,()=>{S.bag.push(w.it);w.it.nw=1;if(w.it.uq)S.uniqs[w.it.uq]=1;w.it=null;talk(pick(['Wear it well.','A fine choice. They are all fine choices.','It suits you. Probably.']))}),()=>{})})():h('div.ware.sold',h('span.slot.void'),h('span.pr','Sold')))),bl=s.st.filter(w=>w.bl);body.replaceChildren(wares(s.st.filter(w=>!w.bl)),
   bl.length?h('div.back.blk',h('h3','Plain work'),h('p.note','Nothing on them yet. Marta can awaken them at the anvil.'),wares(bl)):'',
   h('div.sups',row(meshPic('chest_gold',{ry:.5,rx:.3}),'Sealed chest','One item. Often Rare, sometimes far better.',boxCost(),openBox),
    row(meshPic('bottle_A_brown'),'Fill potions',`You carry ${S.pots} of ${potMax()}`,potCost()*Math.max(1,potMax()-S.pots),()=>{if(pay(potCost()*(potMax()-S.pots))){S.pots=potMax();emit('hud');sfx('potion0');save();draw()}},S.pots>=potMax()?'Full':''),
    row(meshPic('bottle_C_green'),'Bigger potion belt',up>=POTMAX?'It does not get bigger than this.':`Carry ${potMax()+1} potions, for good`,potUpCost(),()=>{if(pay(potUpCost())){S.flags.potUp=up+1;S.pots++;emit('hud');sfx('equip');talk('One more loop. Mind your hips.');save();draw()}},up>=POTMAX?'Done':''),
    s.mt?row(matPic(s.mt[0]),s.mt[1]+' '+MATS[s.mt[0]].n,'For the anvil',matPrice(s.mt),()=>{if(pay(matPrice(s.mt))){addMat(...s.mt);emit('mat',...s.mt);s.mt=null;save();draw()}}):''),
   lessons(),
   s.bb.length?h('div.back',h('h3','Buy back'),h('div.pickrow',s.bb.map(it=>hold(h('button.ware',{'aria-label':it.n},h('span.slot',itemIcon(it)),price(itemVal(it))),()=>look(it,itemVal(it),()=>{s.bb.splice(s.bb.indexOf(it),1);S.bag.push(it)},'Buy back'),()=>{})))):'',
   h('p.note.c','New wares after your next trip outside.'))};
 b.append(h('div.sceneroom.sr2',line),h('div.low.shop',body));draw();return{tick(dt){F&&F.tick(dt)},close(){shut=1;save()}}}};
