// Web edition only (added by tools/web.mjs, not part of the artifact): offline copy, install button, and a back gesture that opens the menu instead of leaving mid-fight.
const $=q=>document.querySelector(q),app=()=>matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches||navigator.standalone;
/* ---- offline copy and updates: a new version waits, and takes over on the title screen or at the next start ---- */
if('serviceWorker' in navigator)addEventListener('load',async()=>{try{const had=!!navigator.serviceWorker.controller,r=await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});let swap=0;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(swap)location.reload()});
 if(had)setInterval(()=>{if(!swap&&r.waiting&&$('.front.title:not(.bye)')&&!$('.veil')){swap=1;r.waiting.postMessage('skip')}},500);
 const sw=await navigator.serviceWorker.ready;setTimeout(()=>sw.active&&sw.active.postMessage('all'),had?4000:15000);   // the rest of the world, once the first area had the line to itself
 if(had)r.update().catch(()=>{});   // registering again does not look for a new version by itself
 navigator.storage?.persist?.().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})}catch(e){console.warn('offline copy',e.message)}});
/* ---- install button on the title screen ---- */
let ask=null;const put=()=>{const m=$('.front.title .menuc'),o=$('.inst');if(!ask||app()){o&&o.remove();return}if(!m||o)return;const b=document.createElement('button');b.className='btn ghost inst';b.textContent='Install on this phone';b.addEventListener('click',async()=>{const a=ask;ask=null;b.remove();a.prompt();await a.userChoice.catch(()=>{})});m.insertBefore(b,m.querySelector('.tmin'))};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;put()});addEventListener('appinstalled',()=>{ask=null;put()});setInterval(put,700);
/* ---- back: closes what is open, else opens the menu; twice in a row leaves ---- */
let armed=0;addEventListener('pointerdown',()=>{if(!armed){armed=1;history.pushState({ef:1},'')}},true);
addEventListener('popstate',()=>{armed=0;const v=[...document.querySelectorAll('.veil.on')].pop();if(v)return v.click();if($('#ui.on'))return window.closeScreen();if(window.G?.level&&!G.scripted&&!G.paused&&!$('.front')&&!$('.dlg')&&!$('.dead'))window.openScreen('settings')});
