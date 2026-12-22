// Items: generation, stats, names, value, drops on the ground and pickup. Pacing and pity live here too.
import {S,save} from '../core/state.js';
import {G,diff} from './game.js';
import {addSource,calcStats,power} from './stats.js';
import {BASE,AFX,UNIQ,RAR,ELST,MATS,NAMEA,NAMEB} from '../data/items.js';
import {WCLASS} from '../data/weapons.js';
import {genStar,FMAX} from '../data/stars.js';
import {SK} from './skills.js';
import {geo,hasMesh} from '../gfx/assets.js';
import {gearGeos,matGeo} from '../gfx/gear.js';
import {propMat,T} from '../gfx/mat.js';
import * as fx from '../gfx/fx.js';
import {TEX} from '../gfx/fx.js';
import {stage} from '../gfx/stage.js';
import {R,RI,chance,pick,wpick,clamp,emit,on,dist,TAU,angTo} from '../core/util.js';
import {sfx} from '../core/audio.js';
const SC={weapon:'w',offhand:'o',helm:'h',armour:'a',gloves:'g',boots:'b',amulet:'n',ring:'r'};
export const wdAt=l=>(8+l*1.55)*Math.pow(1.052,l-1);
const iv=(v,l)=>Array.isArray(v)?v[0]+v[1]*l:v;
let uid=Date.now()%1e9;
/* what the hero fights with, so that loot can lean towards it */
const ELS=new Set(['phys','fire','frost','storm','shadow','poison']);
export function leaning(){const w=S.gear.weapon,cls=w?.cls||'sword',els=new Set([w?.el||'phys']);let sp=0,at=0;for(const id of S.slots){const k=SK[id];if(!k)continue;els.add(k.el);k.tags.includes('spell')?sp++:at++}const wand=cls==='staff'||cls==='wand',caster=wand||sp>at+2;return{cls,els,caster,ranged:!!WCLASS[cls]?.ranged,arch:wand?'int':['dagger','katana','talon','bow','cross'].includes(cls)?'agi':'str'}}
/* genItem({lv,rar,slot,cls,base,uq,mf,min:lowest rarity}). Without slot, class or base it picks what the hero can use. */
export function genItem(o={}){const lv=Math.max(1,Math.round(o.lv||S.lv));if(o.uq){const u=UNIQ[o.uq],b=BASE[u.base];return finish({id:uid++,uq:o.uq,base:u.base,slot:b.slot,cls:b.cls,rar:4,lv,n:u.n,el:u.el||(b.el&&!u.vis?b.el:undefined),af:[]})}
 const c=leaning(),base=o.base||pickBase(o,lv,c)||pickBase(o,99,c)&&Object.keys(BASE).filter(k=>BASE[k].slot===o.slot).sort((a,b)=>BASE[a].lv-BASE[b].lv)[0]||'sword1',b=BASE[base];let rar=o.rar;if(rar===undefined)rar=rollRar(o.mf);if(o.min)rar=Math.max(rar,o.min);
 if(rar===4){const u=pickUniq(b.slot,b.slot==='weapon'?c:null);if(u)return genItem({lv,uq:u});rar=3}
 const it={id:uid++,base,slot:b.slot,cls:b.cls,rar,lv,af:[]};rollAf(it,[0,2,2,2,0][rar],0);rollAf(it,[0,0,1,2,0][rar],1);if(b.slot==='weapon'){it.el=b.el||(o.el||(chance(rar>1?.42:.2)?pick([...c.els].filter(e=>e!=='phys').concat('fire','frost','storm','shadow','poison')):undefined))}else if(['armour','helm','gloves','boots'].includes(b.slot)&&!b.vis.paint&&chance(.55))it.hu=RI(1,5);return finish(it)}
const softMf=m=>1+(m||0)/(100+(m||0)*.4);
const rollRar=mf=>{const m=softMf(mf);return+wpick({1:52,2:36*m,3:9*m,4:1.4*m})};
const pickUniq=(slot,c)=>{const w={};for(const k in UNIQ){const u=UNIQ[k],b=BASE[u.base];if(u.src||b.slot!==slot)continue;w[k]=(S.uniqs[k]?.35:1)*(c?b.cls===c.cls?5:(!!WCLASS[b.cls].ranged===c.ranged?1:.4):1)}return Object.keys(w).length?wpick(w):null};
function pickBase(o,lv,c){const L=S.loot||{};let sl=o.slot||(o.cls?'weapon':null);
 if(!sl){const w={};for(const s in SC){const g=S.gear[s];w[s]=(g?1+clamp((lv-g.lv)/6,0,1.6)+(g.rar<2?.5:0):lv>2?2:1.4)*(s==='weapon'?1.4:s==='amulet'||s==='ring'?.85:1)*(L.ls===s?.25:1)}if(S.gear.weapon&&!canHold(S.gear.weapon))w.offhand=.08;for(const s in SC)if(!Object.values(BASE).some(b=>b.slot===s&&b.lv<=lv+1))w[s]=0;sl=wpick(w)}
 const l=Object.keys(BASE).filter(k=>{const b=BASE[k];return b.slot===sl&&b.lv<=lv+1&&(!o.cls||b.cls===o.cls)});let q=l;
 if(sl==='weapon'){let cls=o.cls||(S.gear.weapon&&chance(.7)?c.cls:null);if(!cls){const w={};for(const k of l)w[BASE[k].cls]=!!WCLASS[BASE[k].cls].ranged===c.ranged?1.3:1;cls=wpick(w)}q=l.filter(k=>BASE[k].cls===cls);if(!q.length)q=l;const m={};for(const k of q)m[k]=1/(1+Math.max(0,lv-BASE[k].lv)*.35)**2;return wpick(m)}
 if(sl==='offhand'&&S.gear.weapon){const f=l.filter(k=>canPair(S.gear.weapon,{base:k}));if(f.length)q=f}
 const m={};for(const k of q){const b=BASE[k];m[k]=(b.t===c.arch?3:b.t?1:2)/(1+Math.max(0,lv-b.lv)*.12)}return wpick(m)}
/* affixes: never dead ones. Elements, spells and class powers follow the hero */
const fits=(a,it,c)=>!a.cls||(it.slot==='weapon'?a.cls.includes(it.cls):it.slot==='offhand'?a.cls.includes(it.base.startsWith('quiver')?'bow':/^(tome|skull|lantern)/.test(it.base)?'staff':'-'):a.cls.includes(c.cls));
export function affixPool(it,mech){const c=leaning(),s=SC[it.slot],w={};for(const k in AFX){const a=AFX[k];if(!!a.mx!==!!mech||!a.sl.includes(s)||it.af.some(x=>x.k===k)||!fits(a,it,c))continue;let q=a.w||1;const el=a.el||(ELS.has(a.t)?a.t:null);if(el)q*=(it.el===el||c.els.has(el))?1.3:.06;if(a.t==='attack')q*=c.caster?.4:1.5;if(a.t==='spell'||a.t==='castSpd'||a.t==='mp')q*=c.caster?1.6:.35;if(a.mx)for(const g in S.gear)if(g!==it.slot&&S.gear[g]?.af.some(x=>x.k===k))q*=.25;w[k]=q}return w}
export function rollAf(it,n,mech){for(let i=0;i<n;i++){const w=affixPool(it,mech);if(!Object.keys(w).length)return;it.af.push({k:wpick(w),q:+(Math.random()**1.1).toFixed(2)})}}
export function nameOf(it){const b=BASE[it.base],s=it.af.filter(a=>!AFX[a.k].mx),m=it.af.filter(a=>AFX[a.k].mx);return it.rar>=3?pick(NAMEA)+pick(NAMEB[it.slot]||['relic']):(m[0]&&AFX[m[0].k].pre?AFX[m[0].k].pre+' ':'')+b.n+(s[0]&&!(m[0]&&b.n.length>12)?' '+(AFX[s[0].k].suf||''):'')}
function finish(it){if(!it.uq)it.n=nameOf(it);if(it.slot==='weapon'){if(it.el)it.st=ELST[it.el];else delete it.el}it.nw=1;return it}
/* value of one affix: quality 0..1 spreads 80%..130%, Temper adds 6% a step */
export const afVal=(it,a)=>{const A=AFX[a.k];if(A.fix)return A.v(it.lv);if(A.inv)return Math.max(3,Math.round(A.v(it.lv)*(1.2-.4*a.q)/(1+(it.up||0)*.04)));const v=A.v(it.lv)*(.8+.5*a.q)*(1+(it.up||0)*.06);return A.int?Math.max(1,Math.round(v)):v>=10?Math.round(v):Math.round(v*10)/10};
export function itemStats(it){const b=BASE[it.base],o={mx:{}},u=it.uq&&UNIQ[it.uq];const up=1+(it.up||0)*.06,add=(k,v)=>{o[k]=(o[k]||0)+v},mx=m=>{for(const k in m||{})o.mx[k]=(o.mx[k]||0)+m[k]};if(b.slot==='weapon')add('wd',Math.round(wdAt(it.lv)*(b.wd||1)*(u?.wd||1)*[.94,1,1.04,1.08,1.1][it.rar]*up*10)/10);
 for(const k in b.imp)add(k,Math.round(iv(b.imp[k],it.lv)*10)/10);if(!u)mx(b.mx);if(u){for(const k in u.s||{})add(k,uStat(it,k));mx(u.mx)}const im=it.imp&&UNIQ[it.imp];if(im){mx(im.mx);for(const k in im.s||{})if(!im.s[k][1])add(k,im.s[k][0])}for(const a of it.af){const A=AFX[a.k];if(!A)continue;const v=afVal(it,a);if(A.mx)o.mx[A.mx]=(o.mx[A.mx]||0)+v;if(A.t)add(A.t,v)}return o}
/* a legendary's own numbers. Flat costs (0 per level) do not grow with Temper */
export const uStat=(it,k)=>{const v=UNIQ[it.uq].s[k],x=iv(v,it.lv);return Math.round(x*(v[1]?1+(it.up||0)*.06:1)*10)/10};
addSource(()=>{const r={mx:{}};for(const k in S.gear){const it=S.gear[k];if(!it||!BASE[it.base])continue;const o=itemStats(it);for(const q in o)if(q==='mx')for(const m in o.mx)r.mx[m]=(r.mx[m]||0)+o.mx[m];else r[q]=(r[q]||0)+o[q]}return r});
export const itemVal=it=>Math.round((6+it.lv*3.2)*Math.pow(1.018,it.lv)*[1,2.2,5,11,24][it.rar]*(1+(it.up||0)*.12));
export const canHold=w=>{const c=WCLASS[w.cls];return !(c.hand===2||c.dual)||w.cls==='bow'||w.cls==='cross'};
export const canPair=(w,o)=>{if(!w||!o)return true;const q=o.base.startsWith('quiver');return w.cls==='bow'||w.cls==='cross'?q:!q&&canHold(w)};
export function equip(it,quiet){const o=S.gear[it.slot];const i=S.bag.indexOf(it);if(i>=0)S.bag.splice(i,1);S.gear[it.slot]=it;it.nw=0;if(o)S.bag.push(o);if(it.slot==='weapon'&&!canPair(it,S.gear.offhand)){S.bag.push(S.gear.offhand);delete S.gear.offhand}if(it.slot==='offhand'&&!canPair(S.gear.weapon,it)){S.bag.push(S.gear.weapon);delete S.gear.weapon}if(G.P){G.P.recalc();if(!(G.P.form>0))G.P.dress()}save();emit('gear')}
export function unequip(sl){const it=S.gear[sl];if(!it)return;delete S.gear[sl];S.bag.push(it);if(G.P){G.P.recalc();G.P.dress()}save();emit('gear')}
/* runs f as if `it` were worn (and whatever cannot be held with it were not) */
export function tryOn(it,f){const g=S.gear,o={...g};g[it.slot]=it;if(it.slot==='weapon'&&!canPair(it,g.offhand))delete g.offhand;if(it.slot==='offhand'&&!canPair(g.weapon,it))delete g.weapon;try{return f()}finally{for(const k in g)delete g[k];Object.assign(g,o)}}
/* change in Power if equipped */
export const deltaPower=it=>{const b=tryOn(it,()=>power(calcStats(G.P)));return b-power(calcStats(G.P))};
/* saves from earlier versions may hold bases or properties that no longer exist */
on('state',()=>{const s=S,ok=i=>i&&BASE[i.base]&&(!i.uq||UNIQ[i.uq]);for(const k in s.gear)if(!ok(s.gear[k]))delete s.gear[k];s.bag=s.bag.filter(ok);for(const i of[...Object.values(s.gear),...s.bag])i.af=(i.af||[]).filter(a=>AFX[a.k])});
export const BAG=40;
/* ---------- selling and salvage. Locked items (it.lk) are never touched ---------- */
export const shopState=()=>S.shop||(S.shop={st:[],bb:[],n:0});
export function sell(l){l=[].concat(l).filter(i=>!i.lk&&S.bag.includes(i));let g=0;const sh=shopState();for(const it of l){S.bag.splice(S.bag.indexOf(it),1);const v=itemVal(it);g+=v;it.nw=0;sh.bb.unshift(it)}sh.bb.length=Math.min(sh.bb.length,8);S.gold+=g;save();return g}
export const salvageOf=it=>{const r=it.rar,o=r<2?{ash:r+1}:r===2?{ash:2,iron:2}:r===3?{iron:2,bloodglass:2}:{bloodglass:2,starsteel:2};if(it.up)o.iron=(o.iron||0)+Math.ceil(it.up/2);return o};
export const addMat=(k,n)=>{S.mat[k]=(S.mat[k]||0)+n};
export function salvage(l){l=[].concat(l).filter(i=>!i.lk&&S.bag.includes(i));const t={};for(const it of l){S.bag.splice(S.bag.indexOf(it),1);const o=salvageOf(it);for(const k in o)t[k]=(t[k]||0)+o[k]}for(const k in t){addMat(k,t[k]);emit('mat',k,t[k])}save();return t}
/* ---------- drops ---------- */
let pm;const mt=()=>pm||(pm=propMat({fade:0}));
function model(gs,s,lay){const g=new T.Group(),b=new T.Box3();for(const q of gs){q.boundingBox||q.computeBoundingBox();b.union(q.boundingBox)}const c=b.getCenter(new T.Vector3());for(const q of gs){const m=new T.Mesh(q,mt());m.castShadow=true;m.position.set(-c.x,lay?-c.y:-b.min.y,-c.z);g.add(m)}g.scale.setScalar(s);stage.scene.add(g);return g}
const SIZE={weapon:.9,offhand:.9,helm:.75,armour:.85,gloves:1.7,boots:1.5,amulet:.75,ring:.6};
export function drop(o){const a=Math.random()*TAU,d={t:0,vx:Math.sin(a)*R(1,3),vz:Math.cos(a)*R(1,3),y:1,vy:R(5,7),...o};const box=n=>[geo(n)];
 if(d.item){const lay=d.item.slot==='weapon';let g=[];try{g=gearGeos(d.item)}catch(e){}d.m=g.length?model(g,SIZE[d.item.slot],lay):model(box('chest_gold'),.42);d.flat=lay&&g.length;d.c=RAR[d.item.rar].h}else if(d.gold){d.m=model(box(d.gold>40+S.lv*8?'coin_stack_small':'coin'),d.gold>40+S.lv*8?.8:1.5);d.c=0xffc24a}else if(d.mat){d.m=model([matGeo(d.mat)],d.mat==='bloodglass'?.9:.8);d.c=MATS[d.mat].h}else if(d.pot){d.m=model(box('bottle_A_brown'),1.6);d.c=0x60ff80}else if(d.fs)d.c=RAR[d.fs.r].h;else if(d.mote)d.c=0x4aa8ff;d.ry=Math.random()*TAU;G.drops.push(d);return d}
/* pity and pace: S.loot={n:items found, t:play time of the last one, r:since a Rare, e:since an Epic, l:since a Legendary, ls:last slot, bk:{boss:kills}} */
const L=()=>S.loot||(S.loot={n:0,t:-50,r:0,e:0,l:0,bk:{}});
export function lootItem(o={}){const q=L();let rar=o.rar;if(rar===undefined){const m=softMf((G.P?.s.mf||0)+(o.mf||0)+diff().mf),w={1:q.r>=3||o.min>1?0:50,2:o.min>2?0:36*m,3:9*m*(1+Math.max(0,q.e-5)*.35),4:1.2*m*(1+Math.max(0,q.l-10)*.14)};rar=q.l>=42?4:q.e>=13?3:q.n===1?2:+wpick(w)}
 const it=genItem({...o,rar});q.n++;q.t=S.st.time;q.ls=it.slot;q.r=it.rar>=2?0:q.r+1;q.e=it.rar>=3?0:q.e+1;q.l=it.rar>=4?0:q.l+1;return it}
/* seconds of play since the last item, turned into a chance per kill: about one item every 50 s, never a long drought */
const due=()=>{const q=L(),early=q.n<9;return clamp((S.st.time-q.t-(early?12:22))/(early?40:80),0,1)};   // the first pieces come quickly: most slots are still empty
export function dropFrom(f){const P=G.P,k={normal:0,magic:1,elite:2,champ:3,boss:4}[f.rank],s=P.s,gm=(1+(s.gold||0)/100)*(G.mod.loot||1)*diff().loot,g=(4+f.lv*1.5)*Math.pow(1.03,f.lv),at={x:f.x,z:f.z},lv=clamp(f.lv+RI(-1,1),1,100);
 if(chance([.3,.7,1,1,1][k])){const n=[1,2,5,7,14][k];for(let i=0;i<n;i++)drop({...at,gold:Math.max(1,Math.round(g*R(.7,1.4)*(k>1?1.6:1)*gm))})}
 if(k<2){const d=due();if(chance(d*d*(k?.7:.3)))drop({...at,item:lootItem({lv,mf:k*25})})}else if(k<4){for(let i=0;i<k-1;i++)drop({...at,item:lootItem({lv,mf:70*k,min:chance(k>2?.8:.45)?2:0})})}
 else{const q=L(),n=q.bk[f.id]=(q.bk[f.id]||0)+1,own=Object.keys(UNIQ).filter(u=>UNIQ[u].src===f.id);if(own.length&&(n===1||chance(.45))){const w={};for(const u of own)w[u]=S.uniqs[u]?.3:1;const it=genItem({lv,uq:wpick(w)});q.l=0;q.t=S.st.time;drop({...at,item:it})}else drop({...at,item:lootItem({lv,mf:260,min:3})});drop({...at,item:lootItem({lv,mf:160,min:2})})}
 const mats=[chance(.05)&&{ash:1},chance(.2)&&{iron:1},{iron:RI(1,2),...(chance(.3)?{bloodglass:1}:{})},{iron:2,bloodglass:1},{bloodglass:2,starsteel:2}][k];for(const m in mats||{})drop({...at,mat:m,n:mats[m]});
 for(let i=[+chance(.4),1,3,4,6][k];i--;)drop({...at,mote:1});
 if(chance([.02,.07,.3,.5,1][k]))drop({...at,pot:1});
 if(k>1&&f.lv>=5&&S.fs.length<FMAX){const first=k===4&&!S.flags['fs'+f.id];if(first)S.flags['fs'+f.id]=1;if(first||chance([0,0,.055,.16,.4][k]*(1+(s.mf||0)/250)*diff().mf))drop({...at,fs:genStar({lv:f.lv,min:first?2:1,uq:k===4?.12:.03})})}emit('loot',f,k,at)}
/* chests: a guarded one always holds something worth wearing, a hidden one holds gear or materials */
export function chestLoot(x,z,rich){const lv=G.area.lv,at={x,z};if(rich||due()>.3||chance(.3))drop({...at,item:lootItem({lv,mf:rich?90:30,min:rich&&chance(.75)?2:0})});else drop({...at,mat:'iron',n:RI(2,3)});drop({...at,mat:rich?'bloodglass':'ash',n:rich?1:RI(2,4)});if(rich&&lv>=5&&S.fs.length<FMAX&&chance(.14))drop({...at,fs:genStar({lv})})}
export function tickDrops(dt){const P=G.P;for(let i=G.drops.length-1;i>=0;i--){const d=G.drops[i];d.t+=dt;if(d.y>0||d.vy>0){d.vy-=20*dt;d.y+=d.vy*dt;d.x+=d.vx*dt;d.z+=d.vz*dt;G.level.resolve(d,.3);if(d.y<=0){d.y=0;d.vy=d.vy<-5?-d.vy*.35:0;if(!d.land){d.land=1;if(d.item)landed(d)}}}
  const gy=G.level.height(d.x,d.z),q=dist(d,P),mag=d.item?0:3.4;if(d.t>.45&&P.alive&&q<mag&&wants(d)){const a=angTo(d,P),v=Math.min(16,4+d.t*9)*dt;d.x+=Math.sin(a)*v;d.z+=Math.cos(a)*v;d.y=Math.max(d.y,.3)}
  const hov=d.item&&d.land?.35+Math.sin(d.t*2.4)*.08:.06;if(d.m){d.m.position.set(d.x,gy+d.y+(d.flat?.5+hov*.6:hov),d.z);if(d.flat){d.m.rotation.set(0,d.ry+=dt*1.3,-.5,'YXZ')}else d.m.rotation.y=d.ry+=dt*(d.gold?3:1.3)}
  if(d.item&&d.land){const r=d.item.rar;if(r>0)fx.pillar(d.x,d.z,d.c,[0,1.6,3.2,5,9][r],[0,.16,.28,.4,.6][r],Math.min(1,(d.t-.3)*2)*[0,.25,.55,.8,1][r]);if(r>=3&&chance(dt*(r>3?22:9)))fx.burst({x:d.x,y:.2,z:d.z,n:1,tex:r>3?[TEX.flame,TEX.glow]:TEX.star,c:[0xffffff,d.c],s:[.35,.04],life:[.6,1.2],spd:[.1,.5],up:[1.2,2.8],rad:.5,k:1.6});if(q<9)fx.label(d.x,gy+.4,d.z,d.item.n,r>=3?14:12,d.c,clamp((9-q)/3,0,1),14)}else if(!d.item&&d.land){if(d.mote){const k=clamp((16-d.t)/3,0,1),y=gy+.55+Math.sin(d.t*3+d.ry)*.12;if(k<=0){G.drops.splice(i,1);continue}fx.im(d.x,y,d.z,1.25,TEX.glow,0x2a7cff,.75*k);fx.im(d.x,y,d.z,.5,TEX.star,0xd0ecff,k,2,d.t*2);if(chance(dt*5))fx.burst({x:d.x,y:.6,z:d.z,n:1,tex:TEX.glow,c:[0xbfe0ff,0x2a6cff],s:[.16,.02],life:[.4,.8],spd:[.1,.4],up:[.5,1.3],k:1.6})}else if(d.fs){const y=gy+.9+Math.sin(d.t*2.2)*.14;fx.pillar(d.x,d.z,d.c,4.5,.2,Math.min(1,d.t-.3)*.6);fx.im(d.x,y,d.z,2,TEX.glow,d.c,.8);fx.im(d.x,y,d.z,1.05,TEX.star,0xfff6e0,1,2,d.t*1.3);fx.im(d.x,y,d.z,1.7,TEX.star,d.c,.8,2,-d.t*.8);if(chance(dt*14))fx.burst({x:d.x,y:1,z:d.z,n:1,tex:TEX.star,c:[0xffffff,d.c],s:[.3,.03],life:[.6,1.2],spd:[.2,.8],up:[.5,2],k:1.6});if(q<9)fx.label(d.x,gy+.4,d.z,d.fs.n,13,d.c,clamp((9-q)/3,0,1),14)}else fx.im(d.x,gy+.25,d.z,.9,TEX.glow,d.c,d.mat?.6:.35)}
  if(d.t>.5&&P.alive&&q<(d.item?1.15:.8)&&wants(d)){if(d.item&&S.bag.length>=BAG){if(!d.full){d.full=1;emit('bagFull')}continue}take(d);d.m&&d.m.removeFromParent();G.drops.splice(i,1)}else if(d.item&&q>3)d.full=0}}
function landed(d){const r=d.item.rar;sfx(r>=4?'dropU':r>=2?'dropR':'drop',d);if(r>=2)fx.ring({x:d.x,z:d.z,r:r+.5,c:d.c,t:.5});if(r>=3){fx.shake(.2);emit('bigDrop',d.item)}if(r>=4){G.slow(.55,.3);fx.shake(.4);fx.flash(d.x,d.z,0xff7a2a,34,16,.9);fx.ring({x:d.x,z:d.z,r:7,c:0xffc070,t:.8});fx.burst({x:d.x,y:.3,z:d.z,n:30,tex:[TEX.star,TEX.flame],c:[0xffe0a0,0xff4a10],s:[.7,.05],life:[.7,1.5],spd:[2,7],up:[4,10],grav:7,k:1.8})}}
const wants=d=>d.pot?S.pots<potMax():d.mote?G.P.mp<G.P.s.maxMp*.97:true;   // full pockets leave it lying; motes of Mana fade after 16 seconds
export const potMax=()=>3+(S.flags.potUp||0);
function take(d){const P=G.P;if(d.fs){S.fs.push(d.fs);save();sfx('starN');fx.ring({x:P.x,z:P.z,r:3,c:d.c,t:.5});emit('toast','Fallen star: '+d.fs.n+(S.flags.fsHint?'':'. Set it into a hollow star in your sky'),RAR[d.fs.r].c);S.flags.fsHint=1}else if(d.mote){P.gain(P.s.maxMp*.1);sfx('gem',P,.45);fx.burst({x:P.x,y:1.1,z:P.z,n:7,tex:TEX.glow,c:[0xd0ecff,0x2a6cff],s:[.24,.03],life:[.3,.6],spd:[1,3],up:[.5,2],k:1.8})}else if(d.gold){S.gold+=d.gold;S.st.gold+=d.gold;sfx('coin',P,.7);G.gAcc=(G.gAcc||0)+d.gold;emit('gold',d.gold)}else if(d.pot){S.pots++;sfx('potion0',P);emit('hud')}else if(d.mat){addMat(d.mat,d.n||1);sfx('gem',P);emit('mat',d.mat,d.n||1)}else if(d.item)takeItem(d.item);if(d.item)save()}
/* into the bag: worn at once if that slot is empty, sold at once if the filter says so */
export function takeItem(it){const P=G.P;if(it.uq)S.uniqs[it.uq]=1;if(!S.gear[it.slot]&&canPair(it.slot==='weapon'?it:S.gear.weapon,it.slot==='offhand'?it:S.gear.offhand)){equip(it);sfx('equip',P);emit('pickup',it);emit('toast','Put on right away');return}
 if(it.rar<S.opt.filter&&!it.uq&&deltaPower(it)<=0){if(S.opt.salv){const o=salvageOf(it);for(const k in o){addMat(k,o[k]);emit('mat',k,o[k])}sfx('gem',P)}else{const g=itemVal(it);S.gold+=g;emit('gold',g);sfx('coin',P)}return}S.bag.push(it);sfx('pickup',P);emit('pickup',it)}
G.souls=(f,n)=>{for(let i=0;i<n;i++){const rb=fx.ribbon({c:0xff8a2a,w:.22,n:16,k:2.2});let x=f.x+R(-.4,.4),y=R(.6,1.8),z=f.z+R(-.4,.4),t=0;const a=R(0,TAU),v=R(4,8);let vx=Math.sin(a)*v,vz=Math.cos(a)*v,vy=R(2,6);const up=()=>{const P=G.P,dt=G.sdt||.016;t+=dt;const k=Math.min(1,t*2.2);vx+=(P.x-x)*k*60*dt;vz+=(P.z-z)*k*60*dt;vy+=(1.1-y)*k*60*dt;const f2=Math.exp(-5*dt);vx*=f2;vz*=f2;vy*=f2;x+=vx*dt;y+=vy*dt;z+=vz*dt;rb.push(x,G.level.height(x,z)+y,z);fx.im(x,G.level.height(x,z)+y,z,.5,TEX.glow,0xffc060,1,2);if(t<1.4&&Math.hypot(P.x-x,P.z-z)>.5||t<.3)G.later(0,up);else rb.end()};up()}};
