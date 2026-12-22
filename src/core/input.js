// One input state for touch, keyboard and bots. HUD writes here; the player reads it.
// tap: seconds a tap on the attack button is still remembered: one tap is one strike. atk/held: buttons that are down right now; holding only repeats with the keystone k_flurry.
export const input={mx:0,mz:0,atk:false,tap:0,held:{},q:[],aim:null}; // q: queued presses: 'dodge','devour','form','potion','s0'..'s3','act'
export const press=k=>{if(input.q.length<4)input.q.push(k)};
export const strikeTap=()=>{input.atk=true;input.tap=.45};
export const take=k=>{const i=input.q.indexOf(k);if(i>=0){input.q.splice(i,1);return true}return false};
const K={};const map={' ':'dodge',Shift:'dodge',q:'potion',f:'form',e:'act',1:'s0',2:'s1',3:'s2',4:'s3'};
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(!K[k]){if(map[k]){press(map[k]);input.held[map[k]]=1}if(k==='j')strikeTap()}K[k]=1;if(/^Arrow| /.test(k))e.preventDefault()});
addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;K[k]=0;if(map[k])input.held[map[k]]=0;if(k==='j')input.atk=false});
addEventListener('blur',()=>{for(const k in K)K[k]=0;input.atk=false;input.held={}});
export function keys(){const x=(K.d||K.ArrowRight?1:0)-(K.a||K.ArrowLeft?1:0),z=(K.s||K.ArrowDown?1:0)-(K.w||K.ArrowUp?1:0);if(x||z){const l=Math.hypot(x,z);input.mx=x/l;input.mz=z/l;input.kb=1}else if(input.kb){input.mx=input.mz=0;input.kb=0}}
