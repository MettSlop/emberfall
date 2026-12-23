// Persistent state. `S` is the only thing that gets saved. Add new fields to fresh(); load() fills gaps in old saves.
import {emit} from './util.js';
export const KEY='emberfall4', OLD='emberfall3';
export const SLOTS=['weapon','offhand','helm','armour','gloves','boots','amulet','ring'];
export const fresh=()=>({v:4,made:0,name:'',lv:1,xp:0,gold:0,ess:0,pots:3,mat:{},
 origin:'soldier',path:'reaver',look:{head:'rogue/Head',hair:0,cape:0,skin:0,build:0},
 attr:{str:0,int:0,agi:0,vit:0},          // permanent story/quest bonuses on top of level + gear + tree
 gear:{},bag:[],stash:[],tree:[],pts:0,asc:null,   // pts = unspent passive points
 fs:[],sock:{},bless:{},named:{},turn:'',                  // fallen stars, which hollow star holds which, chosen blessings (data/tree.js)
 skills:{},slots:[null,null,null,null],psk:{},pslots:[null,null,null],spts:0, // spts = unspent skill points
 host:[],                                 // the Gravecaller's risen dead: {k kind, v foes seen falling, n name} (sim/host.js)
 souls:[],k:0,flags:{},story:'pro0',seen:{},cleared:0,area:null,town:1,wp:{},  // cleared = regions beaten
 diff:1,                                  // 0 Kind, 1 Grim, 2 Merciless (sim/foe.js DIFF)
 comp:null,comps:{},bond:{},quests:{},lore:[],spire:{best:0},codex:{},uniqs:{},
 st:{kills:0,devour:0,deaths:0,time:0,crit:0,gold:0,dodge:0,bosses:0},
 opt:{q:-1,mus:.6,sfx:.9,shake:1,num:1,auto:0,lefty:0,filter:0,vib:1,tut:{}}});
export let S=fresh();
export const setS=s=>{S=s;emit('state')};
let t=0;
export function save(now){if(!S.made)return;clearTimeout(t);const f=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};if(now)f();else t=setTimeout(f,400)}
const fill=(a,b)=>{for(const k in b)if(a[k]===undefined||a[k]===null&&b[k]!==null)a[k]=b[k];else if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&typeof a[k]==='object')fill(a[k],b[k]);return a};
export function load(){try{const j=localStorage.getItem(KEY);if(j){const o=JSON.parse(j);if(o&&o.made){setS(fill(o,fresh()));return true}}}catch(e){}return false}
/* a save from the turn-based version: keep who they are, start the new journey stronger */
export function oldHero(){try{const o=JSON.parse(localStorage.getItem(OLD)||'null');if(o&&o.lv&&o.name)return{name:o.name,lv:o.lv,gold:Math.floor(o.gold||0),origin:o.origin,path:o.path}}catch(e){}return null}
export const wipe=()=>{try{localStorage.removeItem(KEY)}catch(e){}setS(fresh())};
addEventListener('pagehide',()=>save(1));document.addEventListener('visibilitychange',()=>{if(document.hidden)save(1)});
