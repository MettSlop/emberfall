// The story engine's content hub: when scenes play, the soul ceremony, the HUD quest line, what the townsfolk say, and the chronicle for the journal.
// Scenes: data/tale1.js (prologue to crypt), data/tale2.js (marsh to the endings). Sets: data/tale_sets.js. Sable and the boons: data/sable.js.
// Main story scenes start by themselves only in real play. With ?dev they stay quiet (bots!); add &story to play them.
// FLAGS (S.flags): promise merc trail | burnt_tithe clue_father | kids leftkids | patrol serenpaid halla | pups pupkill | wen robwen | vexfree vexlater vexleft ironkey | phyl undead
//  kit kitdebt kitsold | clue_grave lullaby robgrave nantown | pact mirrorbroke otherwon otherate | ember pressed ilyrahurt | climb runes bowed | forged forgerob haldis
//  vow sister hunger | cult freed ateall diary | sable_trace sable_met sable_deal sable_spurn sable_seen sable_kind sable_fed sable_beat sable_saved sable_eaten sable_gone
//  clue_child truth made (the three turns) | trust (number) | soul0..5 'd'|'r' | comp_<id> | boon_<id> | bm<r> boss modifiers | ending hunger|ash|keep|light|dawn, spireOpen
import {talk,talking,TALK,NODES,bark,after} from '../ui/dialogue.js';
import {ceremony,takeSoul,soulsOf} from '../ui/ceremony.js';
import {SG,BOON,AUTO,npc} from '../sim/story.js';
import {A,F,H} from './tale1.js';
import {hostile,friend,hungry} from './tale2.js';
import {dawn} from './sable.js';
import {REG} from './regions.js';
import {FOE} from './foes.js';
import {G} from '../sim/game.js';
import {S,save} from '../core/state.js';
import {hudEl} from '../ui/hud.js';
import {on,emit,pick} from '../core/util.js';
import {isOpen} from '../ui/kit.js';
const Q=typeof location==='undefined'?'':location.search;
const seen=n=>S.seen['n_'+n];
/* ---------- when scenes play ---------- */
let wait=0;
/* Bram's scene (ch0) waits for you on the road; every other region opens with its own */
const arrive=A=>{if(!AUTO||talking()||A!==G.area||A.kind!=='area'||A.a!==(A.r?0:1)||seen('ch'+A.r))return;S.story='ch'+A.r;return talk('ch'+A.r).then(()=>save())};
async function begin(){if(!AUTO||talking()||seen('pro0a')||G.safe)return;wait=0;S.story='pro0';await talk(S.flags.met||S.slot!==undefined?'pro0a':'pro0');F('met');save()}
on('newGame',()=>begin());
on('area',A=>{line();if(!AUTO)return;if(A.kind==='town'){if(seen('pro0a')&&!seen('pro3'))setTimeout(()=>{if(G.area===A&&!talking()&&!isOpen())talk('pro3')},1300);return}if(A.kind==='area'&&A.r===0&&A.a===0&&!seen('pro0a')){if(/[?&]dev/.test(Q))begin();else{wait=1;setTimeout(()=>{if(wait&&A===G.area)begin()},3500)}return}arrive(A)});
on('bossIntro',B=>{const r=G.area.r,n='pre'+r;if(!AUTO||seen(n)||!NODES[n])return;G.later(.9,()=>{if(B.alive)talk(n,{at:B,id:B.id})})});
/* ---------- after a king falls: his last words, the choice, what it costs ---------- */
const WATCH=[()=>H('kids')?'Bram is watching from the road.':'',()=>H('pups')?'Something small in your coat is watching.':'',()=>H('wen')?'Sister Wen is watching. She does not judge out loud.':'',()=>'Ilyra is watching.',()=>H('haldis')||H('forged')?'Below, the hammer has stopped. Haldis is listening.':'',()=>'Everyone is watching.'];
let choosing=0;
on('soulChoice',async(r,done)=>{if(choosing)return;choosing=1;try{if(NODES['post'+r])await talk('post'+r);const k=await ceremony(r,{watch:WATCH[r]()});F('soul'+r,k);S.k+=k==='d'?-2:2;SG.trust(k==='d'?0:1,1);takeSoul(r,k);
  if(r===5){dawnOn();await talk(k==='d'?'sund':'sunr')}else await talk('after'+r+k);S.story='after'+r}catch(e){console.error('soulChoice '+e.stack)}choosing=0;done();line();save()});
const dawnOn=()=>{if(S.flags.boon_dawn)G.later(.5,dawn)};on('bossDead',dawnOn);
/* ---------- the goal under the health bar ---------- */
const WAY=[
 ['Follow the burnt road north',()=>seen('scare')?'Find the way to the chapel':'Something hums in the fields',()=>H('kids')||H('leftkids')?'Find the gate to his throne':'Find the children'],
 ['Climb the frozen stair',()=>H('pups')||H('pupkill')?'Get through the ravine':'Follow the barefoot tracks',()=>H('halla')?'Find the gate to the Moot':'Find Halla in the raider camp'],
 ['Go down the pilgrim steps',()=>H('vexfree')||H('vexleft')?'Find the way down':H('vexlater')?'Look for the witch’s key':'Somebody is rattling chains',()=>H('phyl')||H('undead')||H('ironkey')?'Find the gate to the Ossuary':'Find the box with his soul in it'],
 ['Cross the shallows',()=>seen('grave3')?'Find the way to Glasswater':'Look for a small grave',()=>seen('mid3')?'Find the black mirror’s gate':'Something is wearing your face'],
 ['Climb',()=>H('forged')?'Climb on':'Follow the sound of a hammer',()=>H('sable_beat')||H('sable_kind')||H('sable_fed')||H('sable_eaten')?'Climb to the Titan':'Something is chewing on the Titan'],
 ['Cross the cinder field',()=>H('freed')||H('cult')||H('ateall')||H('sable_gone')?'Climb to the Throat':'Stop the Sun-Eaters',()=>H('made')?'Face him':'Somebody lived here. Find his room']];
const val=v=>typeof v==='function'?v():v;
const BOSS=['Beat the Hollow King','Beat Skadi','Beat the Bone Saint','Beat Morwen','Beat Orum','Take back the sun'];
export function goal(){const A=G.area;if(!A)return null;if(A.kind==='town'){const r=S.cleared;return r>=6?['Cinderhold',H('spireOpen')?'The Spire is waiting. So is supper':'Rest']:['Cinderhold','North gate: the '+REG[r].n]}
 if(A.boss){const r=A.r,B=G.foes.find(f=>f.boss);return[A.n,B?BOSS[r]:S.seen['soul'+r]?'Go home':'Claim the soul']}
 if(A.kind!=='area'||!WAY[A.r])return null;if(A.gate&&!A.gate.locked)return[A.n,'The gate is open'];return[A.n,val(WAY[A.r][A.a])]}
let last='';function line(){const q=hudEl.q;if(!q)return;const g=goal(),t=g?'<b>'+g[0]+'</b>'+g[1]:'';if(t!==last||q.innerHTML==='' ){last=t;q.innerHTML=t}}
for(const e of['cleared','bossDead','boss','talkEnd','soul','quest','menuClosed'])on(e,()=>setTimeout(line,60));
on('rest',()=>{if(!AUTO||!G.area||G.area.kind!=='area'||talking()||S.flags.restT===G.area.r+'.'+G.area.a)return;S.flags.restT=G.area.r+'.'+G.area.a;const l=REST[G.area.r];if(l)G.later(.8,()=>bark('ilyra',pick(l)))});
const REST=[['Sit. Fires like company. I would know.','You snore, you know. Even awake.'],['Closer. No, closer. I am not made of... well. I am.','My brother used to hate the cold. Anyway. How are your feet?'],['Everyone down here was promised forever. Look at them. Forever is mostly dust.','I do not sleep. I just get quieter.'],['Do not look at the water while you sit. It gets ideas.','She had a yellow ribbon. The girl. I just remembered that.'],['You can see all of Emberfall from here. It used to be green. I keep saying that.','He is just over that ridge. I can feel him being warm.'],['Not long now. Tell me something ordinary. What do you want for supper?','If I go out in there, it was good. This. Walking about with you.']];
/* ---------- the town ---------- */
const once=(k,l)=>{if(S.flags['say_'+k])return null;S.flags['say_'+k]=1;return l};
/* first line that has not been said yet, else small talk */
const lines=(id,fresh,idle)=>{for(let i=0;i<fresh.length;i++){const [c,...l]=fresh[i];if(!c()||S.flags['say_'+id+i])continue;S.flags['say_'+id+i]=1;return l.flat()}return[pick(idle.filter(Boolean))]};
const nd=(id,p,c)=>({p:p.map(t=>/^\w*\|/.test(t)?t:id+'|'+t),c});
const C=n=>S.cleared>=n;
const ASK=[
 {c:()=>1,l:'“What were you, before?”',t:1,a:['ilyra|A lamp. Officially. The Lamp of the Morning. There was a hat.','ilyra|Mostly I got up early and made everyone else get up early. I was very unpopular.']},
 {c:()=>C(1),l:'“You heard the voice too.”',t:0,a:['ilyra|What voice?','|Her flame leans away from the coals, very slightly.','ilyra|There is no voice, {name}. And if there was, I would not talk to it.']},
 {c:()=>H('sable_trace')||H('sable_met'),l:'“Are there others like me?”',t:0,a:['ilyra|There was one. A long time ago. She was very small and very hungry and I was told she had not lived.','ilyra|I was told a lot of things.']},
 {c:()=>H('clue_child'),l:'“Do you see him when you look at me?”',t:1,a:['|She thinks about it. You like that she thinks about it.','ilyra|The hands. And you both chew with your mouth open.','ilyra|He was good, {name}. I need you to know that before we get there. He was the good one.']},
 {c:()=>H('truth'),l:'“Why did you run?”',t:1,a:['ilyra|He said, one of us has to eat it, and one of us has to remember it. And I said, I will go and get help.','ilyra|There was no help. I knew there was no help. I just wanted to be somewhere else while it happened.','|You sit with her for a while. It is the only thing you can think of to do.']},
 {c:()=>H('ending')==='light'||H('ending')==='dawn',l:'“How does morning feel?”',t:1,a:['ilyra|Loud. Yellow. Someone has already complained about it.','ilyra|I have never been so happy in my whole ridiculous life.']}];
const say=(id,f)=>{TALK[id]=TALK[id]||f};
say('ilyra',()=>{const e=H('ending');if(e==='hunger')return nd('',['|There is a warm spot on the ground where she used to stand.']);
 const p=lines('ilyra',[
  [()=>!C(1),'This is the last fire anyone can agree on. Go on, warm your hands. They are used to it by now.','The Hollow King is in the Ashen Woods. He has a crown and no head. It suits him.'],
  [()=>C(6)&&e==='ash','You have his shadow now. I am still here. Somebody has to be. Do not eat the tavern.'],
  [()=>C(6)&&e==='keep','How is it? Is it hot? Do you have hiccups yet? He had hiccups.'],
  [()=>C(6),'Look at it. LOOK at it. It is just... up there. In front of everyone.'],
  [()=>C(5),'The Maw is next. I am going to be very brave about it, starting tomorrow.'],
  [()=>C(4)&&H('truth'),'So. Now you know. He is not a thief. I would like to be shouted at now, please, and then I would like to go and get him.'],
  [()=>C(3)&&H('ilyrahurt'),'I know you are angry. You can be angry and warm. Sit.'],
  [()=>C(3),'You have been quiet since the marsh. That is my trick. Stop using my trick.'],
  [()=>C(2),'Two saints, one king, a wolf. We are becoming a story. I have heard three versions. In one of them I am a horse.'],
  [()=>C(1)&&H('soul0')==='d','You ate him. It is fine. That is what you are for. It is fine.'],
  [()=>C(1),'You let him go. I did not think you would. I had a whole speech.']],
  ['Still burning? Good. Me too.','North, ember. It is always north.','I dreamed of noon. It was loud and yellow.','Pell asked if I need anything. I said a hat.',S.k<=-6&&'You have started looking at people the way they look at bread.',S.k>=6&&'A child asked me if you are nice. I said yes. Then I had to sit down.']);
 const q=ASK.map((a,i)=>({...a,i})).filter(a=>a.c()&&!S.flags['ask'+a.i]).slice(-3);
 return nd('ilyra',p,q.length?[...q.map(a=>({l:a.l,k:'ask',s:a.t?'She might answer':'She might not',f:()=>{F('ask'+a.i);if(a.t)SG.trust(1);return a.a}})),{l:'“Later.”',k:'go',s:'Leave her to the fire'}]:null)});
/* Pell reads what you find. Six pages, one reward */
const PAGES=[[6,()=>{SG.pts(1)},'He reads them twice, moving his lips. “This one is a recipe,” he says. “I am keeping this one.”'],[12,()=>{SG.spts(1);SG.ess(30)},'“These were in the same hand,” he says. “All these years apart. The same hand.” He does not say whose.'],[18,()=>{SG.pts(2)},'He has started binding them. The cover is a very old altar cloth. There is a sun on it.'],[24,()=>{SG.uniq();SG.pts(1)},'“That is all of it,” Pell says. “That is everybody.” Then he goes up and rings the bell, once, and nobody asks him why.']];
/* his first six pages also make up his mind: he comes along to write the rest down himself */
const pagesFor=()=>{const n=S.lore.length,k=S.flags.pellN||0,d=PAGES[k];return d&&n>=d[0]?nd('pell',['You have pages. I can smell them. Give, give.'],[{l:'Hand him what you found',s:n+' pages. He pays in what he knows.',k:'gift',g:['honest'],f:()=>{F('pellN',k+1);d[1]();const o=['|'+d[2]];if(!S.comps.pell&&!S.flags.pellNo){o.push('pell|You know what is wrong with all of these? They stop. Somebody should be there when it happens. With a pen.');SG.recruit('pell')}return o}},{l:'“Not yet.”',k:'go'}]):null};
say('pell',()=>{const n=S.lore.length,q=pagesFor();if(q)return q;
 return nd('pell',lines('pell',[
  [()=>!C(1),'Pell. I keep the bell. There were nine of us, one for each hour of light. Then there were no hours.','If you find old pages out there, bring them to me. Someone should know how it went.'],
  [()=>H('clue_grave'),'Morwen. Yes. I rang for her. Her father asked me to ring it twice, in case she had not heard.'],
  [()=>H('truth'),'Hidden. Not stolen. Hidden. ...I have been ringing the wrong note for forty years.'],
  [()=>C(6)&&(H('ending')==='light'||H('ending')==='dawn'),'I rang the first hour this morning. My hand knew how. I cried on the rope. It is a very wet rope.'],
  [()=>C(3),'Three crowns. In the old book that is where the page is torn.'],
  [()=>C(1),'The King is dead? The bell moved by itself that night. A little. As if it was clearing its throat.']],
  ['Eight bells, and the wall still stands.',n?'You have found '+n+' of twenty-four pages. I am not counting. I am counting.':'Look in the side paths. People always hid things in the side paths.','Forty years I have been the youngest person who remembers.']))});
/* once he walks with you the companion module answers for him, but pages come first */
setTimeout(()=>{const p=TALK.pell;TALK.pell=c=>pagesFor()||p(c)},0);
/* until then he stands by his bell in Cinderhold */
on('area',A=>{if(A.kind==='town'&&!S.comps.pell)npc('pell',33.9,39.4,{ang:2.8,label:'Pell',node:()=>TALK.pell()})});
say('smith',()=>nd('smith',lines('smith',[
  [()=>!C(1),'Marta. I fix what you break. If you break yourself, that is Wen.','Steel remembers. Put it on the anvil and tell it what you want.'],
  [()=>C(4)&&H('haldis'),'You met Haldis? THE Haldis? What did her hands look like? No. Do not tell me. Tell me.'],
  [()=>C(4)&&H('forgerob'),'Somebody robbed the Giant’s Forge. I heard it in the metal this morning. All of it. It would not take an edge.'],
  [()=>C(6)&&!H('spireOpen'),'I have never seen my own shop in daylight. It is filthy.'],
  [()=>C(2),'You are swinging harder. The grip on that is crying. Come here.']],
  ['Hit things with the sharp end. You would be amazed.','Hot. Hit. Cold. Repeat. That is the whole secret.','My mother made nails. Ask me what holds this town together. Nails.'])));
say('trader',()=>{const r=S.cleared,rum=RUMOUR[Math.min(5,r)],cost=20+r*45;return nd('trader',lines('trader',[
  [()=>!C(1),'Odo. Everything here fell off a cart. Not mine.'],
  [()=>H('wen')||H('nangift'),'I hear you have been giving things away. Out loud. In public. Think of the prices.'],
  [()=>H('nantown'),'You sent Nan here. With the CATS. One of them is in the flour. I am selling it as a feature.'],
  [()=>C(6),'Sun is up and nobody wants lanterns. I had four hundred lanterns.']],
  ['Gold is warm. Funny, that.','I do not haggle. I sigh. It costs me more.','No refunds. No returns. No, that one was already cursed.']),
  rum&&!S.flags['rum'+r]?[{l:'Buy a rumour: '+cost+' gold',s:'About the road ahead',k:'gold',req:()=>S.gold>=cost,rq:cost+' gold',f:()=>{F('rum'+r);SG.gold(-cost);rum[1]&&rum[1]();return'trader|'+rum[0]}},{l:'“Keep it.”',k:'go'}]:null)});
const RUMOUR=[['There is a scarecrow out there with a better income than me. People leave it rings. I would not. But I would <em>look</em>.'],['Wolves up there have been going missing. The wolves! From something with bare feet. In that snow. I would find out where the pups are before it does.'],['The Saint keeps his heart in a box. Everyone thinks that is a saying. It is not a saying.'],['Morwen’s name is on a grave no bigger than a table. Leave a light on it. Ask me how I know. Do not ask me how I know.'],['A blind smith up on the Steps. She pays more for a kind word than I pay for gold. Terrible business sense.'],['There is a room, deep in. A man’s room. Bed, stool, the lot. The cult will not go in. They say you can hear him <em>counting</em>.']];
say('priest',()=>H('robwen')?nd('priest',['I know whose light that is on your neck. I will still bind your wounds. I want you to think about why.'],[{l:'Give the light back',s:'Costs 200 gold in oil and all of your pride',k:'heart',req:()=>S.gold>=200,rq:'200 gold',f:()=>{SG.gold(-200);delete S.flags.robwen;F('wen');SG.karma(2);return'|She takes it without a word. Then she lights it, and hands you the other end of a stretcher.'}},{l:'Say nothing',k:'go'}])
 :nd('priest',lines('priest',[
  [()=>!C(1),'Sister Wen. Sit. Bleed quietly. I will be with you.'],
  [()=>H('wen'),'Two of the ones you carried are helping in the kitchen. One of them can cook. I am trying not to have a favourite.'],
  [()=>H('undead'),'Your pulse is on the wrong side. I am not going to ask. I am going to have a drink, and then I am going to ask.'],
  [()=>C(6),'Forty years I told people it would come back. I want you to know I did not believe it either.']],
  ['The fire took the sun. It has not taken manners.','Drink water. No, water.','I pray in the mornings. I decide when morning is.'])));
say('farmer',()=>nd('farmer',lines('farmer',[[()=>!C(1),'Tam. Turnips. In the dark, forty years. Ask me how.','...Nobody ever asks me how.'],[()=>C(2),'One came up green yesterday. I have not told anyone. I have not told Joss. I put a bucket over it.'],[()=>H('ending')==='light'||H('ending')==='dawn','They are SCREAMING, they are so happy. Not out loud. You have to know turnips.']],['It is the ash. Ash is good for them. It is good for something.','A turnip has never once disappointed me.'])));
say('farmhand',()=>nd('farmhand',lines('farmhand',[[()=>!C(1),'You are the one who eats people. Joss. Hello. Please do not.'],[()=>H('kids'),'My cousin was in that cage. She says you smell like toast. That is a compliment. She loves toast.'],[()=>H('leftkids'),'My cousin was in that cage.'],[()=>C(3),'Tam has a bucket he will not let me look under.']],['Tam talks to the turnips. They answer him.','I am going to be a hero as well, when my back is better.'])));
/* people you walk with, in town. The companion module may bring its own */
const COMPANY={bram:[[()=>1,'Wren wants to know what you eat for breakfast. I said porridge.'],['I hold the door. You go through it. Good arrangement.','Soup later. If there is a later. There had better be.']],seren:[[()=>1,'I counted the exits. There is one. I do not like that.'],['The snow is quieter than people. I like it here anyway.','Halla says hello. She says it as a threat. That is just her voice.']],vex:[[()=>1,'The lamplighter crossed himself when I walked in. I crossed him back.'],['Your bones are very loud today.','Do they sell frogs here? What do you mean, <em>why</em>?']],kit:[[()=>1,'I put four purses back today. FOUR. I feel sick.'],['I was never near your purse.','My brother is learning letters. He wrote “bum” on the church. I have never been so proud.']],orum:[[()=>1,'Everything here is very small and very busy. I am trying not to breathe on it.'],['Small town. Good stones.','They have given me a chair. I am holding it.']]};
for(const id in COMPANY)say(id,()=>nd(id,lines(id,[COMPANY[id][0]],COMPANY[id][1])));
say('sable',()=>nd('sable',['Do not look at me like that. I am off duty.']));
/* ---------- the chronicle: what the journal writes down ---------- */
export const CHRON=[
 {n:'Ash',on:()=>seen('pro0a'),l:()=>['You woke in the ash beside Cinderhold with a name, a hunger and a girl made of fire.',H('asked')&&'You asked her what the Ashfather used to be. She changed the subject.']},
 {n:'The Ashen Woods',r:0,on:()=>seen('ch0'),l:()=>[H('merc')?'Bram asked you to save his daughter. You sent him a bill.':H('promise')&&'You promised Bram you would bring the children home.',H('trail')&&'You found the King’s back way.',H('burnt_tithe')&&'You burned the crowned scarecrow and the tithe inside it.',H('kids')?'You opened the wicker cage. A girl gave you her best candle.':H('leftkids')&&'You took the silver and left the cage shut.']},
 {n:'The Howling Pass',r:1,on:()=>seen('ch1'),l:()=>[H('patrol')&&'Seren asked you to find her last scout.',H('pups')?'You let Skadi’s pups live. One of them disagrees that you left.':H('pupkill')&&'You took the pelts. They are still warm.',H('halla')&&'You found Halla in a box, swearing.',H('sable_trace')&&'Someone barefoot has been drinking souls in the snow.']},
 {n:'The Bone Crypt',r:2,on:()=>seen('ch2'),l:()=>[H('wen')?'You helped Sister Wen carry the sick.':H('robwen')&&'You stole Sister Wen’s lantern.',H('vexfree')?'You took a witch down off a wall.':H('vexleft')&&'You left a witch on a wall and took her book.',H('phyl')&&'You broke the box that held the Saint’s soul.',H('undead')&&'You drank from the black font. Your heart is a little to the left now.',H('sable_met')&&'You met Sable: a Devourer, like you, only earlier.']},
 {n:'The Mirror Marsh',r:3,on:()=>seen('ch3'),l:()=>[H('kit')?'Kit picked your pocket and stayed.':H('kitsold')&&'You robbed a pickpocket.',H('lullaby')?'You left a light on Morwen’s grave.':H('robgrave')&&'You dug up a child’s grave.',H('pact')?'You let your reflection in.':H('otherwon')?'You beat yourself and offered a hand.':H('otherate')?'You beat yourself and had seconds.':H('mirrorbroke')&&'You broke the mirror before it could finish its sentence.']},
 {n:'The Titan Steps',r:4,on:()=>seen('ch4'),l:()=>[H('forgerob')?'You robbed a blind smith.':H('haldis')?'You asked Haldis about her father.':H('forged')&&'Haldis forged for you.',H('sable_kind')?'You talked Sable down off the Titan’s chain.':H('sable_fed')?'You let Sable feed.':H('sable_beat')&&'You beat Sable and let her run.']},
 {n:"The Dragon's Maw",r:5,on:()=>seen('ch5'),l:()=>[H('vow')?'You promised Ilyra you would not become him.':H('sister')?'Ilyra lent you her fire.':H('hunger')?'You told Ilyra the world might need a new Ashfather.':H('ilyrahurt')&&'You told Ilyra she had lied to you. She said yes.',H('cult')?'You took the mark of the Sun-Eaters.':H('ateall')?'The Sun-Eaters are gone. So is everyone who was in the room.':H('freed')&&'You opened the cages. They sang.',H('diary')&&'You read Aurel’s diary to his sister.']},
 {n:{hunger:'The Open Mouth',ash:'The New Ashfather',keep:'The Keeper',light:'Dawn',dawn:'The Twin Dawn'},on:()=>H('ending'),l:()=>[{hunger:'You ate the sun, and then the light around it.',ash:'You ate the sun and took his place.',keep:'You swallowed the sun to hide it, and the long watch began.',light:'You opened your hands, and it was morning.',dawn:'You gave Ilyra her half. There are two suns now.'}[H('ending')]]}];
for(const c of CHRON)if(c.r!==undefined){const f=c.l;c.l=()=>{const k=H('soul'+c.r);return[...f(),k&&(k==='d'?'You devoured ':'You released ')+(soulsOf(c.r)[k].n?KING[c.r]:'')+'.']}}
const KING=['the Hollow King','Skadi','the Saint','Morwen','Orum','the sun'];
/* promises and loose ends, listed under Quests. {n,icon,on,done,d}: done() 1 = kept, 2 = broken */
export const THREADS=[
 {n:'The children of Cinderhold',icon:'candle-light',on:()=>seen('ch0'),done:()=>H('kids')?1:H('leftkids')?2:0,d:s=>s===1?'They are home. One of them bit you.':s===2?'You left the cage shut.':'Riders took them to the chapel in the Ashen Woods.'},
 {n:"Seren's last scout",icon:'animal-hide',on:()=>seen('ch1'),done:()=>H('halla')?1:C(2)?2:0,d:s=>s===1?'Halla is back at the fire, complaining.':s===2?'Nobody came for Halla.':'Halla went into the Howling Pass and did not come out.'},
 {n:'A key for the witch',icon:'evil-eyes',on:()=>H('vexlater')||H('vexfree')||H('vexleft'),done:()=>H('vexfree')?1:H('vexleft')?2:C(3)?2:0,d:s=>s===1?'Vex is off the wall. She says her arms are longer now.':s===2?'She is still on that wall. You can feel it in your socks.':H('ironkey')?'You have the key. She is on the wall in the crypt, being patient at you.':'Something deep in the Bone Crypt opens Morwen’s chains.'},
 {n:'The one with bare feet',icon:'footprint',on:()=>H('sable_trace')||H('sable_met'),done:()=>H('sable_saved')?1:H('sable_eaten')||H('sable_gone')?2:0,d:s=>s===1?'Sable is not alone any more. She hates how much she likes it.':s===2?'It ended. It did not have to end like that.':H('sable_met')?'Sable. A Devourer, like you. You will meet again.':'Another Devourer is somewhere ahead of you.'},
 {n:'Pages for Pell',icon:'scroll-quill',on:()=>S.lore.length||S.flags.say_pell0,done:()=>(S.flags.pellN||0)>=PAGES.length?1:0,d:s=>s?'He has all of it now.':`Bring Pell what people left behind. ${S.lore.length} found, he pays at ${PAGES[S.flags.pellN||0][0]}.`}];
export const CLUES=[['clue_father','The Father’s ember','Someone called the Father fed the Hollow King an ember. He has been hungry ever since.'],['sable_trace','Bare feet','Another Devourer walks ahead of you. Ilyra says that is impossible.'],['clue_grave','A small grave','Morwen, seven summers. Her father kept the light.'],['clue_aurel','Aurel','The Ashfather was a priest. He had terrible singing and lovely hands.'],['clue_child','His fire','You were cut from the Ashfather’s fire. So was Sable.'],['truth','The hiding place','He did not steal the sun. Something above the sky was eating it. He swallowed it to hide it.'],['clue_claw','Claw marks','They are on the outside of the sky.'],['made','Why you are here','He made you on purpose, so that somebody could take the sun back when he could no longer hold it.']];
export {SG,BOON,AUTO};
/* a journal or page may ask what the hero looks like to people */
export const FEEL={ilyra:()=>{const t=H('trust');return H('ending')==='hunger'?'Gone.':t>=5?'She would burn for you. She says it as a joke.':t>=3?'She trusts you.':t>=1?'She is starting to trust you.':t<=-3?'She is afraid of you.':t<0?'She watches you when you sleep.':'She is keeping an eye on you.'},
 bram:()=>S.comps.bram?'He walks with you.':H('soul0')==='d'&&H('kids')?'He covered his daughter’s eyes.':H('kids')?'He owes you everything, and does not know how to say it.':H('leftkids')?'He knows.':H('promise')?'He is keeping the soup warm.':'He paid you.',
 seren:()=>S.comps.seren?'She walks with you.':H('pupkill')?'She is saving an arrow for you.':'She has not decided about you.',
 vex:()=>S.comps.vex?'She walks with you. She hums.':H('vexleft')?'Your socks are wet. They are always wet now.':'She is hanging on.',
 kit:()=>S.comps.kit?'She walks with you. Count your spoons.':H('kitsold')?'She hopes the water waves at you.':'She owes you, and hates it.',
 orum:()=>S.comps.orum?'He walks with you, softly.':H('soul4')==='d'?'You are carrying him.':'He holds up the sky.',
 sable:()=>H('sable_eaten')?'You are carrying her.':H('sable_saved')?'She calls you sibling when she thinks you are asleep.':H('sable_gone')?'Gone, up toward the crack in the sky.':H('sable_kind')?'She is thinking about something you said.':H('sable_deal')?'Partners, until one of you gets hungry.':'She will be in your way. It is the only place left to stand.',
 aurel:()=>H('ending')?'At rest.':'He is so tired.',haldis:()=>H('forgerob')?'She heard every step.':H('haldis')?'She is glad somebody asked.':'She forges for anyone who pays.',halla:()=>'She fixed your gear and called you polite.',wren:()=>'She gave you her best one.',nan:()=>H('nantown')?'She lives in Cinderhold now. With eleven cats.':'She thinks you are too thin.',
 priest:()=>H('robwen')?'She will still bind your wounds.':H('wen')?'She thinks you are a strange sort of monster.':'She has seen worse.',pell:()=>'He is not counting your pages. He is counting.',smith:()=>'She worries about your grip.',trader:()=>'He likes your gold.',farmer:()=>'He would like you to ask how.',farmhand:()=>'He hopes you will not eat him.'};
export const MET=['ilyra','bram','seren','vex','kit','orum','sable','wren','halla','haldis','nan','aurel','pell','smith','trader','priest','farmer','farmhand'];
export const met=id=>({ilyra:seen('pro0a')||1,bram:seen('ch0'),wren:H('kids'),seren:seen('ch1'),halla:H('halla'),priest:seen('ch2')||S.flags.say_priest0,vex:seen('vex0'),sable:H('sable_met'),kit:seen('ch3'),nan:H('nangift')||seen('nan3'),haldis:H('forged'),orum:seen('pre4')||S.comps.orum,aurel:H('made'),pell:S.flags.say_pell0,smith:S.flags.say_smith0,trader:S.flags.say_trader0,farmer:S.flags.say_farmer0,farmhand:S.flags.say_farmhand0}[id]);
