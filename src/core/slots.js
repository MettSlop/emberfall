// Three save slots on top of state.js: KEY holds the hero being played, KEY.0-2 hold a copy of each. S.slot says which.
import {S,setS,fresh,load,KEY,OLD} from './state.js';
const K=i=>KEY+'.'+i,rd=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
/* copy the active save into its slot */
export function stow(){try{const j=localStorage.getItem(KEY),o=j&&JSON.parse(j);if(o&&o.made)localStorage.setItem(K(o.slot||0),j)}catch(e){}}
export function heroes(){stow();return[0,1,2].map(i=>{let o=rd(K(i));if(!o&&S.made&&S.name&&(S.slot||0)===i)o=S;return o&&o.made?{i,o}:null})}
export function pickHero(i){if(S.made&&S.name&&(S.slot||0)===i)return true;try{const j=localStorage.getItem(K(i));if(!j)return false;localStorage.setItem(KEY,j);return load()}catch(e){return false}}
export function dropHero(i){try{localStorage.removeItem(K(i));const a=rd(KEY);if(a&&(a.slot||0)===i)localStorage.removeItem(KEY)}catch(e){}if((S.slot||0)===i){const o=S.opt,s=fresh();s.opt=o;setS(s)}}
/* the old turn-based hero is offered once */
export const oldSpent=()=>{try{return!!localStorage.getItem(OLD+'.told')}catch(e){return false}},spendOld=()=>{try{localStorage.setItem(OLD+'.told','1')}catch(e){}};

/* a hero as text, to carry from one copy of the game to another (the page and the installed app keep separate saves) */
const pipe=async(b,T)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer());
export async function heroCode(i){stow();const j=localStorage.getItem(K(i));if(!j)return'';const b=await pipe(new TextEncoder().encode(j),new CompressionStream('deflate-raw'));let t='';for(const c of b)t+=String.fromCharCode(c);return'EMBER1.'+btoa(t)}
/* returns the hero's name, or throws a sentence to show */
export async function takeCode(t){const m=String(t).replace(/\s+/g,'').match(/EMBER1\.([A-Za-z0-9+/=]+)/);let o=null;if(m)try{o=JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0)),new DecompressionStream('deflate-raw'))))}catch(e){}
 if(!o||!o.made||typeof o.name!=='string'||!(o.lv>0)||!o.gear)throw'That is not a whole hero code. Copy it again, all of it.';stow();const i=[0,1,2].find(i=>!rd(K(i)));if(i===undefined)throw'All three hearths are taken. Let one hero go first.';
 o.slot=i;o.opt=S.opt;try{localStorage.setItem(K(i),JSON.stringify(o))}catch(e){throw'This phone has no room left to save the hero.'}pickHero(i);return o.name}
