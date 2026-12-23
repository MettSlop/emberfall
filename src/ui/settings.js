// Settings: the cog in every menu header, and a sheet on the title screen (settingsBody({title:1})). Everything lives in S.opt and applies at once.
import {h,icon} from './dom.js';
import {SCREENS,seg,btn,ask,sheet,closeScreen} from './kit.js';
import {S,save,wipe} from '../core/state.js';
import {dropHero,heroes,heroCode,takeCode} from '../core/slots.js';
import {stage,setQuality} from '../gfx/stage.js';
import {vol,sfx,buzz,music,musicNow} from '../core/audio.js';
import {on,emit} from '../core/util.js';
import {DIFF} from '../sim/game.js';
import {RAR} from '../data/items.js';
/* push S.opt into the parts that don't read it themselves */
export function applyOpts(){const o=S.opt;stage.shakeK=o.shake??1;vol();document.body.classList.toggle('lefty',!!o.lefty);document.body.classList.toggle('fixj',!!o.fixj);if(stage.r&&o.q>=0&&stage.q!==o.q)setQuality(o.q)}
on('state',applyOpts);on('area',applyOpts);
const row=(n,c,sub)=>h('div.sr',h('div',n,sub?h('small',sub):''),c);
function slider(k,f){const i=h('input.sl',{type:'range',min:0,max:100,value:Math.round((S.opt[k]??1)*100),'aria-label':k,on:{pointerdown:e=>e.stopPropagation(),input:()=>{S.opt[k]=i.value/100;i.style.setProperty('--v',i.value+'%');f&&f(0)},change:()=>{f&&f(1);save()}}});i.style.setProperty('--v',i.value+'%');return i}
const flip=(k,f,n=['Off','On'])=>seg({0:n[0],1:n[1]},S.opt[k]?1:0,v=>{S.opt[k]=+v;applyOpts();f&&f(+v);save()});
const CREDITS=[['Characters, towns, dungeons, weapons','KayKit by Kay Lousberg, CC0'],['Beasts and monsters','Quaternius, CC0'],['Effects and extra props','Kenney, CC0'],['Icons','game-icons.net by Lorc, Delapouite and contributors, CC BY 3.0'],['Lettering','Grenze Gotisch and Alegreya Sans, SIL Open Font License'],['3D engine','three.js, MIT']];
async function credits(){let snd=[];try{const m=await import('../data/sounds.js');const C=m.CREDITS;snd=(Array.isArray(C)?C:typeof C==='string'?[C]:C?Object.entries(C).map(([a,b])=>[a,b]):[]).map(c=>Array.isArray(c)?[c[0],c.slice(1).join(', ')]:typeof c==='object'?[c.n||c.name||c.what||'Sound',[c.by||c.author,c.lic||c.license].filter(Boolean).join(', ')]:['Sound and music',String(c)])}catch(e){}
 const c=sheet(h('h2','Made with'),h('dl.cred',[...CREDITS,...snd].map(([a,b])=>[h('dt',a),h('dd',b)])),h('p.dimp','Everything else, from the Hollow King to the turnips, was made for Emberfall.'),h('div.row',btn('Close',()=>c())),{cls:'tall'})}
/* move a hero between the page and the installed app */
function carry(){const L=heroes().filter(Boolean),out=h('p.dimp',{role:'status'}),say=(t,bad)=>{out.textContent=t;out.style.color=bad?'#ff8a72':'#ffd9a4'},tx=h('textarea.code',{rows:3,placeholder:'Paste a hero code here','aria-label':'Hero code',autocomplete:'off',spellcheck:'false'});
 const copy=async q=>{let t='';try{t=await heroCode(q.i)}catch(e){}if(!t)return say('This browser cannot make a hero code.',1);let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){tx.value=t;tx.focus();tx.select();try{ok=document.execCommand('copy')}catch(e){}if(ok)tx.value=''}say(ok?`${q.o.name} is copied. Open the other game, come to this same place and paste.`:'Copy the text below by hand, all of it.',!ok)};
 const c=sheet(h('h2','Move a hero'),h('p.dimp','The page in Claude and the installed app keep separate saves. A code carries a hero across. The hero here stays.'),L.map(q=>btn(`Copy ${q.o.name}, level ${q.o.lv}`,()=>copy(q),'ghost wide')),tx,out,h('div.row',btn('Close',()=>c(),'ghost'),btn('Bring in',async()=>{try{const n=await takeCode(tx.value);sfx('bigDrop');for(const v of document.querySelectorAll('.veil'))v.remove();const m=await import('./title.js');m.toTitle(n)}catch(e){say(typeof e==='string'?e:'That did not work.',1)}})),{cls:'tall'})}
export function settingsBody({title}={}){const o=S.opt;return[
 h('h3','Sound'),row('Music',slider('mus',()=>vol())),row('Effects',slider('sfx',d=>{vol();if(d)sfx('coin')})),row('Vibration',flip('vib',v=>v&&buzz(30))),
 h('h3','Picture'),row('Quality',seg({'-1':'Auto',0:'Low',1:'Mid',2:'High'},o.q,v=>{o.q=+v;setQuality(o.q<0?1:o.q);save()}),'Auto follows your phone'),row('Screen shake',slider('shake',()=>{stage.shakeK=S.opt.shake})),row('Damage numbers',flip('num')),
 h('h3','Play'),title?'':row('The world is',seg(Object.fromEntries(DIFF.map((d,i)=>[i,d.n])),S.diff??1,v=>{S.diff=+v;save();emit('toast',['Foes are weaker. Less gold and experience.','The world as it is meant to be.','Foes are far stronger. More gold, experience and rare finds.'][v])}),'Counts for foes you meet from now on'),row('Speed',seg({0:'Calm',1:'Normal',2:'Fast'},o.pace??1,v=>{o.pace=+v;save()}),'How quickly everything moves'),row('Move stick',flip('fixj',0,['Floating','Fixed']),'Floating appears where you touch'),row('Buttons',flip('lefty',0,['Right hand','Left hand'])),
 row('Pick up',seg({0:'All',1:RAR[1]?.n||'Fine',2:RAR[2]?.n||'Rare'},o.filter||0,v=>{o.filter=+v;save()}),'And better. The rest turns to gold'),
 title?'':h('div.row',btn('Save and go to title',async()=>{const m=await import('./title.js');closeScreen();m.toTitle()},'ghost')),
 h('div.tmin',h('button.lnk',{tap:credits},icon('quill-ink'),'Credits'),title?h('button.lnk',{tap:carry},icon('journey'),'Move a hero'):h('button.lnk.red',{tap:async()=>{if(await ask(`Let ${S.name||'this hero'} go cold? Level ${S.lv}, everything they carry, gone for good.`,{yes:'Let go',no:'Keep'})){const m=await import('./title.js');closeScreen();const i=S.slot||0;dropHero(i);m.toTitle()}}},icon('trash-can'),'Delete this hero'))]}
SCREENS.settings={n:'Settings',icon:'big-gear',order:99,tab:false,open(b){b.append(h('div.setb',settingsBody()));return{close(){save()}}}};
