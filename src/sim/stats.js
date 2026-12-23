// Turns level, attributes, gear, passive tree, passives and buffs into one flat sheet: P.s
// Every source is {key:number}. Percent keys are plain percents (dmg:12 = +12% increased). `more_*` keys multiply.
// `mx:{id:n}` grants a mechanic (see mech.js). Anything unknown is still summed, so new keys just work.
import {S,SLOTS} from '../core/state.js';
import {clamp} from '../core/util.js';
export const POW=l=>Math.pow(1.082,l-1)*(1+(l-1)*.11);           // shared power curve: 1 at level 1, ~8 at 15, ~60 at 40
export const xpNeed=l=>Math.round(60*Math.pow(l,1.55)+Math.pow(1.11,l)*18);
/* Skills grow dearer with the hero, so the Mana pool always holds about the same number of casts */
export const mpScale=l=>1+.034*(l-1);
export const SRC=[];                                             // functions ()=>statObject|null, registered by items, tree, skills, souls, bonds
export const addSource=f=>{SRC.push(f)};
export const PRE=[];                                             // functions (s)=>void, run when everything is added up and nothing is derived yet
export const ORIGIN={soldier:{str:4,int:0,agi:1,vit:4},scholar:{str:0,int:6,agi:1,vit:2},thief:{str:1,int:1,agi:6,vit:1},ember:{str:3,int:0,agi:3,vit:3}};
ORIGIN.tinker={str:3,int:2,agi:1,vit:3};
ORIGIN.grave={str:1,int:4,agi:0,vit:4};
export const STAT={ammo:['more shots before you reload'], // key:[label, suffix, decimals]  used by tooltips and the character sheet
 hp:['Life'],mp:['Mana'],hpPct:['Life','%'],mpPct:['Mana','%'],armor:['Armour'],armorPct:['Armour','%'],hpRegen:['Life per second','',1],mpRegen:['Mana per second','',1],regenPct:['of Life regenerated per second','%',1],
 str:['Strength'],int:['Intellect'],agi:['Agility'],vit:['Vitality'],all:['all attributes'],
 wd:['Weapon damage'],dmg:['Damage','%'],phys:['Physical damage','%'],fire:['Fire damage','%'],frost:['Frost damage','%'],storm:['Storm damage','%'],shadow:['Shadow damage','%'],poison:['Poison damage','%'],elem:['Elemental damage','%'],
 attack:['Attack damage','%'],spell:['Spell damage','%'],melee:['Melee damage','%'],proj:['Projectile damage','%'],area:['Area damage','%'],dot:['Damage over time','%'],minion:['Ally damage','%'],boss:['Damage to elites and bosses','%'],charged:['Charged strike damage','%'],blazeT:['longer Blaze','%'],lowdmg:['Damage to enemies below half Life','%'],fulldmg:['Damage to enemies above 80% Life','%'],
 crit:['Critical chance','%',1],critMul:['Critical damage','%'],atkSpd:['Attack speed','%'],castSpd:['Cast speed','%'],moveSpd:['Movement speed','%'],cdr:['Cooldown recovery','%'],aoe:['Area size','%'],projN:['extra Projectiles'],pierce:['Pierce'],
 leech:['of damage leeched as Life','%',1],onKillHp:['Life per kill'],onKillMp:['Mana per kill'],thorns:['Thorns'],evade:['Evade chance','%'],block:['Block chance','%'],dr:['less damage taken','%'],resAll:['all resistances','%'],resFire:['Fire resistance','%'],resFrost:['Frost resistance','%'],resStorm:['Storm resistance','%'],resShadow:['Shadow resistance','%'],resPoison:['Poison resistance','%'],
 burnP:['Burn damage','%'],poisonP:['Poison strength','%'],bleedP:['Bleed damage','%'],freezeP:['Freeze build-up','%'],shockP:['Shock effect','%'],stagger:['Stagger','%'],
 dodgeN:['Dodge charge'],hunger:['Hunger gained','%'],formT:['Class power duration','%'],formD:['Damage while your class power burns','%'],devHeal:['Life from Devour','%'],falter:['chance for dying foes to Falter','%'],
 gold:['Gold found','%'],mf:['Item rarity','%'],xpPct:['Experience','%'],potP:['Potion strength','%'],mpCost:['Mana cost','%']};
export function calcStats(P){const s={mx:{}},more={};
 const add=o=>{if(!o)return;for(const k in o){if(k==='mx'){for(const m in o.mx)s.mx[m]=(s.mx[m]||0)+o.mx[m]}else if(k.startsWith('more_')){const q=k.slice(5);more[q]=(more[q]||1)*(1+o[k]/100)}else if(typeof o[k]==='number')s[k]=(s[k]||0)+o[k]}};
 const l=S.lv,O=ORIGIN[S.origin]||ORIGIN.soldier;add({str:5+O.str,int:5+O.int,agi:5+O.agi,vit:5+O.vit});add(S.attr);
 const g=l-1;add({str:g*(.5+O.str*.09),int:g*(.5+O.int*.09),agi:g*(.5+O.agi*.09),vit:g*(.6+O.vit*.09)});
 for(const f of SRC)add(f(P));if(P)for(const id in P.buffs){const b=P.buffs[id];if(b.s)add(typeof b.s==='function'?b.s(b):b.n>1?mul(b.s,b.n):b.s)}
 if(s.all)for(const a of['str','int','agi','vit'])s[a]+=s.all;for(const a of['str','int','agi','vit'])s[a]=Math.floor(s[a]);
 for(const f of PRE)f(s);
 const v=k=>s[k]||0;
 // attributes
 s.attack=v('attack')+s.str*1.1;s.spell=v('spell')+s.int*1.1;s.proj=v('proj')+s.agi*.35;s.crit=v('crit')+s.agi*.12;s.critMul=v('critMul')+s.agi*.4;s.atkSpd=v('atkSpd')+s.agi*.15;s.mpPct=v('mpPct')+s.int*.6;s.cdr=v('cdr')+s.int*.12;s.hpPct=v('hpPct')+s.vit*.8;s.armorPct=v('armorPct')+s.str*.5;
 s.maxHp=Math.round((92+l*13+l*l*.22+v('hp'))*(1+v('hpPct')/100)*(more.hp||1));s.maxMp=Math.round((46+l*2.6+v('mp'))*(1+v('mpPct')/100)*(more.mp||1));
 s.armorT=Math.round((v('armor')+4*POW(l))*(1+v('armorPct')/100)*(more.armor||1));s.mit=s.armorT/(s.armorT+46*POW(l));
 s.regen=v('hpRegen')+s.maxHp*(.4+v('regenPct'))/100;s.mreg=s.maxMp*.024+v('mpRegen')*.7;
 s.critC=clamp(5+v('crit'),0,100)/100;s.critM=1.5+v('critMul')/100;s.aspd=1+v('atkSpd')/100;s.cspd=1+v('castSpd')/100+v('atkSpd')/400;s.mspd=clamp(1+v('moveSpd')/100,.4,1.75);s.cd=1/(1+v('cdr')/100);s.aoeM=Math.sqrt(1+v('aoe')/100);
 s.evadeC=clamp(v('evade'),0,60)/100;s.blockC=clamp(v('block'),0,65)/100;s.res={phys:0};for(const e of['Fire','Frost','Storm','Shadow','Poison'])s.res[e.toLowerCase()]=clamp(v('res'+e)+v('resAll'),-60,75)/100;
 s.moreD=(more.dmg||1);s.more=more;s.moreTaken=more.taken||1;
 s.weapon=(v('wd')||7)*(1+v('wdPct')/100);s.spellB=(8+l*1.4)*Math.pow(1.055,l-1);
 return s}
const mul=(o,n)=>{const r={};for(const k in o)r[k]=k==='mx'?o[k]:o[k]*n;return r};
/* sum of increased damage for a hit with element el and tags */
export function incOf(s,el,tags){let i=(s.dmg||0)+(s[el]||0);if(el!=='phys')i+=s.elem||0;for(const t of tags)i+=s[t]||0;return i}
/* a single "Power" number for tooltips and comparisons */
export function power(s){const inc=1+((s.dmg||0)+Math.max(s.attack||0,s.spell||0)+Math.max(s.phys||0,s.fire||0,s.frost||0,s.storm||0,s.shadow||0,s.poison||0)+Math.max(s.melee||0,s.proj||0,s.area||0)*.7)/100;const off=Math.max(s.weapon*s.aspd,s.spellB*s.cspd)*inc*s.moreD*(1+s.critC*(s.critM-1)),def=s.maxHp/(1-s.mit)/(1-(s.dr||0)/100)*(1+s.evadeC*.6+s.blockC*.4);let mk=1;for(const k in s.mx)if(s.mx[k])mk+=k.startsWith('u_')?.12:k.startsWith('i_')?.04:0;return Math.round((off*2.2+def*.16)*mk)}
