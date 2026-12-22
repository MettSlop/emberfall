// Tiny DOM helpers for the UI. h('div.card#id',{on:{click},...attrs},children...)
export const $=(q,r=document)=>r.querySelector(q);
export function h(t,a,...c){if(a===null||typeof a!=='object'||a.nodeType||Array.isArray(a)){c.unshift(a);a={}}const m=t.match(/^([\w-]*)(.*)$/),e=document.createElement(m[1]||'div');for(const p of m[2].match(/[.#][\w-]+/g)||[])p[0]==='.'?e.classList.add(p.slice(1)):e.id=p.slice(1);for(const k in a){const v=a[k];if(v===null||v===undefined||v===false)continue;if(k==='on')for(const n in v)e.addEventListener(n,v[n]);else if(k==='html')e.innerHTML=v;else if(k==='style'&&typeof v==='object')for(const s in v)s.startsWith('--')?e.style.setProperty(s,v[s]):e.style[s]=v[s];else if(k==='tap')tap(e,v);else e.setAttribute(k,v===true?'':v)}add(e,c);return e}
const add=(e,c)=>{for(const x of c)if(Array.isArray(x))add(e,x);else if(x!==null&&x!==undefined&&x!==false)e.append(x.nodeType?x:String(x))};
/* tap: click with press feedback; stops the game from seeing the touch */
export function tap(e,f){e.classList.add('tap');e.addEventListener('click',ev=>{ev.stopPropagation();f(ev)});e.addEventListener('pointerdown',ev=>ev.stopPropagation());return e}
export const svg=(id,c='')=>`<svg class="ic ${c}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
export const icon=(id,c='')=>{const s=document.createElement('span');s.className='icw '+c;s.innerHTML=svg(id);return s};
