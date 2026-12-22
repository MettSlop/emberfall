// The story, part 1: prologue, Ashen Woods, Howling Pass, Bone Crypt.
// THE MYSTERY turns three times: marsh (you are cut from the Ashfather's fire: clue_child), steps (he swallowed the sun to hide it: truth), maw (he made you to take it back: made).
// Flags are listed at the top of data/story.js. Nodes: see ui/dialogue.js. Every line is 1-3 short sentences.
import {node} from '../ui/dialogue.js';
import {mk} from './tale_sets.js';
import {SG,place,fight,vanish} from '../sim/story.js';
import {champ} from './sable.js';
import {G} from '../sim/game.js';
import {S} from '../core/state.js';
import {after,talk} from '../ui/dialogue.js';
import {fx,poof,leaveScene} from './stagecraft.js';
export const F=SG.flag,H=SG.has;
const AN={str:'Strength',int:'Intellect',agi:'Agility',vit:'Vitality'};
/* a choice that needs an attribute */
export const A=(k,o)=>{o.req=()=>SG.attr(k)>=SG.need();Object.defineProperty(o,'rq',{enumerable:true,get:()=>AN[k]+' '+SG.need()+' (you have '+SG.attr(k)+')'});return o};
const hero=(x=-1.15,o={})=>({id:'hero',x,z:.2,ry:1.05,...o}),il=(x=1.2,o={})=>({id:'ilyra',x,z:.1,ry:-.95,...o});

/* ================= PROLOGUE ================= */
node({
 pro0:{set:mk('ash',[hero(-.9,{anim:'Lie_Idle',ry:1.4}),il(1.15,{z:-.2})]),title:'Ash',sub:'Forty years without a sun',
  p:['|You wake face down in warm ash.',
   '|You remember nothing. Not your mother, not your death.',
   ['ilyra','Oh good. You are not dead. I had a speech for both outcomes.',{do:[['hero','Lie_StandUp',{dur:2.2,hold:true}]]}],
   'ilyra|I am Ilyra, last flame of the old sun. Up you get.'],go:'pro0a'},
 pro0a:{set:mk('ash',[hero(-1.1),il(1.15)]),title:'Ash',sub:'Forty years without a sun',
  p:['ilyra|You, {name}, are a <em>Devourer</em>. Every soul you beat becomes part of you.','ilyra|There is no ceiling. Try not to let it go to your head.','|The <em>hunger</em> sits in your chest like a coal. It has been there longer than your name.'],
  c:[{l:'“What happened to the sun?”',s:'She explains. Sort of.',k:'ask',go:'pro0b'},
   {l:'“No ceiling? Show me.”',s:'She likes you greedy. +1 passive point',k:'fire',f:()=>{SG.pts(1);return'ilyra|Greedy. I like it. I will regret liking it. Come on, there is a road and it is full of things that bite.'}},
   {l:'“Do I know you?”',s:'Watch her face',k:'wit',f:()=>{F('asked');return['|She looks at you a moment too long.','ilyra|No. I would remember. Come on.']},go:'pro0b'}]},
 pro0b:{set:mk('sunfall',[hero(-1.1,{ry:2.9}),il(1.1,{ry:-2.7})]),title:'The Swallowed Sun',
  p:['ilyra|A dragon ate it. The <em>Ashfather</em>. He opened his jaws over Emberfall and swallowed the sun whole.',
   '|She says it like a line she has practised.',
   'ilyra|Grey skies since. Dead crops. Monsters wearing crowns. He used to be... never mind. I got out. Barely.'],
  c:[{l:'“He used to be what?”',s:'Press her',k:'ask',f:()=>{F('asked');return'ilyra|Bigger. Moving on!'}},
   {l:'“Then we take it back.”',s:'She likes that',k:'fight',f:()=>{SG.trust(1);return'ilyra|Say it again on the way. It helps.'}}]},
 /* the first time you walk into town */
 pro3:{set:mk('town',[hero(-1.5,{ry:.9}),il(1.4,{ry:-.7}),{id:'pell',x:3.1,z:-1.2,ry:-.9,far:1},{id:'smith',x:-3.3,z:-1.1,ry:.8,far:1,anim:'Idle_A',hold:{}}]),title:'Cinderhold',sub:'Two hundred people. One fire.',
  p:()=>['|A ring of walls around a single brazier. The last town in Emberfall. Nobody waves. A few of them count your teeth.',
   S.cleared?'ilyra|They heard about the King. This is them being warm.':'ilyra|Six monsters hold the road north. Beat them, eat them, get strong enough to rip the sun out of his belly.',
   ['ilyra','Funny thing. No Devourer has been born in forty years. Then you, out of the ash, fully grown.',{cam:'hero'}],
   'ilyra|Probably a good sign.'],
  c:[{l:'“Probably?”',s:'Watch her not answer',k:'ask',f:()=>'ilyra|I said what I said. Go and meet people. Smile less.'},{l:'Wave at them',s:'Somebody has to start',k:'good',f:()=>{SG.karma(1);return'|A boy with a turnip waves back. His brother pulls his arm down. He waves with the other one.'}}]}
});
/* ================= ASHEN WOODS ================= */
node({
 ch0:{set:mk('woods',[hero(-1.5),il(-2.9,{ry:1.1,z:.2}),{id:'bram',x:1.4,z:-.3,ry:-.8,anim:'Sit_Chair_Idle',y:.12}],{props:[['Wood_Log_A',1.4,-.45,{ry:1.2,s:1.3}]]}),title:'The Ashen Woods',
  p:['|The trees are black bones. At the treeline a huge man sits sharpening a hammer. Hammers do not need sharpening.',
   'bram|Bram. The <em>Hollow King</em> took my girl. Wren. Took a dozen children. He rides out at night with armour that has nobody in it.',
   'ilyra|He is going to ask. Big sad eyes. Brace yourself.'],
  c:[{l:'“I will bring them home.”',s:'A promise. He will hold you to it.',k:'vow',g:['mercy','honest'],f:()=>{F('promise');SG.karma(1);return'bram|Then I will keep the soup warm. I mean it. There is soup.'}},
   {l:'“Children cost extra.”',s:'120 gold, up front',k:'gold',g:['greed'],f:()=>{F('merc');SG.gold(120);SG.karma(-1);return'|He counts it out in small coins. It takes a while. He never looks up again.'}},
   A('agi',{l:'Read the hoofprints',s:'Find how the King comes and goes',k:'sneak',g:['clever'],f:()=>{F('trail');F('promise');return['|Heavy horse, no rider’s weight. They always turn left at the chapel wall. There is a <em>back way</em> to his throne.','bram|Six nights I looked at those. Six nights.']}})]},
 bram0:{who:'bram',p:()=>[H('kids')?'bram|She walked past me on the road. Held my thumb the whole way, like when she was three.':H('leftkids')?'bram|You were at the cage. I saw your tracks. Do not talk to me.':H('merc')?'bram|You have been paid. Go and earn it.':'bram|The chapel, past the scarecrow fields. That is where the wagons went.']},
 /* a crowned scarecrow in the fields */
 scare:{p:['|Someone has put a paper crown on a scarecrow. Around its neck hangs a slate: <em>HE EATS SO WE DO NOT HAVE TO.</em>','|Its chest is packed with teeth, coins and wedding rings. An offering. Something inside it is humming.','ilyra|Oh, I hate this. I hate this one specifically.'],
  c:[{l:'Burn it',s:'No more tithes. The King will feel it.',k:'fire',g:['brave'],f:()=>{F('burnt_tithe');SG.karma(1);SG.bossMod({hp:.9},0);SG.xp(30);after(()=>poof(G.act||G.P,'fire'));return'|It screams with a dozen voices, then with none. Far off, a horn stops mid-note. <em>The Hollow King will start weaker.</em>'}},
   {l:'Take the offerings',s:'Gold and a ring. They were not yours.',k:'gold',g:['greed','steal'],f:()=>{SG.gold(SG.price(90));SG.item(2,'charm');SG.karma(-1);return'ilyra|One of those rings was very small, {name}.'}},
   {l:'Put your ear to its chest',s:'Listen to the humming',k:'ask',g:['clever'],f:()=>{F('clue_father');SG.pts(1);return['coals|...the Father fed me one ember, and I have been hungry ever since...','|It is the King’s voice, a long way down. Ilyra’s flame goes very flat.','ilyra|Father of what? No idea. Lots of fathers about.']}}]},
 /* the wicker cage */
 mid0:{p:['|A cage of woven thorn. Small hands reach through the gaps. A dozen children, too scared to cry.','|A <em>Hollow Knight</em> walks slow circles around it. There is nothing in its armour but cold wind.','|Behind it, half buried: the King’s tithe chest, spilling silver.'],
  c:[{l:'Cut the knight down',s:'A hard fight. The children go free.',k:'fight',g:['brave','free'],f:()=>{after(()=>fight(champ('hknight'),{at:G.cage,rank:'elite',name:'The Cage Warden',mods:['swift'],win:()=>talk('mid0w')}))}},
   A('agi',{l:'Pick the lock while it turns',s:'Nobody has to know. +1 passive point',k:'sneak',g:['clever','free'],f:()=>{F('kids');SG.karma(1);SG.pts(1);SG.boon('hands');after(()=>leaveScene('kids'));return['|Eleven children slip into the trees without a sound. The twelfth stops.','wren|You are the ash person. Here. It is my best one.','|She presses a candle stub into your palm. It is still warm.']}}),
   {l:'Take the chest. Leave the cage.',s:'A rare item, a lot of silver, and this',k:'dark',g:['greed','cruel'],f:()=>{F('leftkids');SG.karma(-2);SG.gold(SG.price(180));SG.item(2);SG.boon('tithe');SG.trust(-1);after(()=>leaveScene('kids'));return'|Ilyra says nothing. That is worse.'}}]},
 mid0w:{on:()=>{F('kids')},p:['|The armour falls in on itself. The thorns let go.','wren|Is it dead? It was already dead. Is it <em>more</em> dead?','|A dozen children run for the road. The last one stops and puts a candle stub in your hand. It is her best one, she says.'],
  c:[{l:'“Your father has soup.”',s:'Send her home',k:'good',g:['mercy'],f:()=>{SG.karma(1);SG.boon('hands');SG.xp(40);after(()=>leaveScene('kids'));return'wren|He ALWAYS has soup.'}},
   {l:'Take the tithe chest too',s:'They will not miss the silver',k:'gold',g:['greed'],f:()=>{SG.gold(SG.price(140));SG.boon('hands');after(()=>leaveScene('kids'));return'wren|That is my mum’s ring in there. It is all right. You can have it.'}}]},
 pre0:{p:['hking|A Devourer. I know your kind. You take, and take. The Father fed me one ember and I have been hungry ever since.','ilyra|Rude. Accurate, maybe. But rude.'],
  c:[{l:'Strike from the back way',s:'He starts dazed and bleeding',k:'sneak',req:()=>H('trail'),rq:'read the hoofprints',f:()=>{SG.bossMod({daze:3,hp:.88})}},
   {l:'“Your cage is empty, King.”',s:'Shaken: he hits softer for a while',k:'good',req:()=>H('kids'),rq:'free the children',f:()=>{SG.bossMod({weak:24});return'hking|Empty? EMPTY? What will I...'}},
   {l:'“What Father?”',s:'He finds that funny',k:'ask',f:()=>{F('clue_father');SG.xp(40);return'hking|Yours, little coal. Ask your candle who taught him to eat.'}},
   {l:'“I am nothing like you.”',s:'He rages: harder fight, better loot',k:'fight',g:['brave'],f:()=>{SG.bossMod({rage:1})}}]},
 post0:{p:['|The Hollow King folds into a pile of empty armour. Above it hangs his soul, a greedy little flame.','ilyra|Here is the part they do not put in songs. <em>Devour</em> it and his power is yours. Or <em>release</em> it, and the woods get to heal.','|She does not say which she wants. She is watching to see which you want.']},
 after0d:{p:()=>['|It goes down like hot coin. Every purse in the world is suddenly a little too far away.',H('kids')&&'|On the road, Bram lifts Wren onto his shoulders. He sees your mouth glowing. He turns her face away and keeps walking.','coals|<em>Good. Eat.</em>','ilyra|Did you say something? No? Me neither.'],go:'wayon0'},
 after0r:{p:()=>['|It rises, unknots, and is gone. Green shoots break the ash around your boots.',
   H('kids')?'bram|You brought her back. Wren is with her aunt. I have a hammer and nothing to be home for until dark. Where you go, I go.':'|Somewhere behind you a bird tries a note, as if checking whether it still works.','coals|<em>Hm. Soft. Like her.</em>','ilyra|Did you hear... No. Wind.'],on:()=>{if(H('kids'))SG.recruit('bram')},go:'wayon0'},
 wayon0:{p:['ilyra|One down. North, then. The Howling Pass. It is exactly as nice as it sounds.','ilyra|Stop at Cinderhold first if you like. The gate knows the way. They will pretend they were not watching.']}
});
/* Bram waits up the road, after the first fight. His scene starts when you reach him */
place({r:0,a:0,at:'early',clear:1,build:c=>{c.npc('bram',0,-.4,{node:()=>S.seen.n_ch0?'bram0':'ch0',near:S.seen.n_ch0?0:7,idle:'Sit_Chair_Idle',y:.1});c.prop('Wood_Log_A',0,-.55,{ry:1.2,s:1.4});c.prop('Wood_Log_B',1.4,-1.6,{s:1});c.light(1,-.2,{y:2,c:0xffa04a,i:7,r:7})}},
 {r:0,a:1,at:'mid',when:()=>!S.seen.n_scare,build:c=>{c.prop('scarecrow',0,-.6,{s:1.55,col:.5});c.prop('candle_triple',-1.1,-.1,{});c.prop('candle_melted',1,.1,{});c.prop('pumpkin_orange_jackolantern',1.5,-.8,{s:.9});c.touch({dz:.2,r:2.4,label:'The crowned scarecrow',icon:'eye',node:'scare',glow:0xffb040,gy:2.4,once:1,near:3.4})}},
 {r:0,a:2,at:'late',clear:1,when:()=>!H('kids')&&!H('leftkids'),build:c=>{const n=8;for(let i=0;i<n;i++){const a=i/n*6.283;c.prop('fence',Math.sin(a)*2.1,Math.cos(a)*2.1-1.2,{ry:a,s:.95});}c.prop('post_skull',0,-3.6,{s:1.1});c.prop('chest_large_gold',2.9,-3.4,{s:1.2,ry:-.5,col:.8});c.L.addCol(c.x,c.z-1.2,2.35);G.cage={x:c.x,z:c.z+2.6};
  c.npc('wren',-.5,-.9,{scene:'kids',node:'mid0',y:0,r:.1,t:{use:null}});c.npc('child',.7,-1.2,{scene:'kids',r:.1,t:{use:null}});c.npc('child',-.1,-1.9,{scene:'kids',scale:.92,r:.1,t:{use:null}});
  c.light(0,-1.2,{y:2.6,c:0xffa04a,i:9,r:7});c.touch({dz:1.5,r:2.6,label:'The wicker cage',icon:'eye',node:'mid0',near:4.6,once:1})}});

/* ================= HOWLING PASS ================= */
node({
 ch1:{set:mk('pass',[hero(-1.3),il(-2.6,{z:-.8}),{id:'seren',x:1.5,z:-.2,ry:-.9}]),title:'The Howling Pass',
  p:['|Snow, wind, and wolves singing somewhere above.',['seren','That is far enough, coal.',{a:'2H_Aiming',hold:true}],'seren|I am the last ranger on this mountain. I had three scouts. Two came back <em>empty</em>. Not dead. Empty. Like someone drank them.','ilyra|That is not a wolf thing. Is it a you thing? Tell me it is not a you thing.'],
  c:[{l:'“I will find your third scout.”',s:'She has nobody left to ask',k:'vow',g:['mercy','honest'],f:()=>{F('patrol');SG.karma(1);return'seren|Halla. Raiders have a camp past the ravine. If she is alive she is being rude to them.'}},
   {l:'“What does a scout pay?”',s:'200 gold and her respect, in that order',k:'gold',g:['greed'],f:()=>{F('patrol');F('serenpaid');SG.gold(SG.price(110));return'seren|Of course. Here. It was going to be her wages.'}},
   A('int',{l:'“Show me the empty ones.”',s:'Learn what did this. +1 passive point',k:'wit',g:['clever'],f:()=>{F('patrol');F('sable_trace');SG.pts(1);return['|No wound. No frost. Around the lips, a thin grey ring of ash.','ilyra|Another Devourer? There is no other. There <em>was</em> no other.','seren|You know what did this. Good. Then go and stop it.']}})]},
 seren1:{who:'seren',p:()=>[H('halla')?'seren|Halla is asleep by my fire with a wolf pelt over her head. She snores. I had missed it.':H('pupkill')?'seren|I found the den. Do not come near my fire.':'seren|Through the ravine, then the raiders. Skadi is above all of it. She was a warden once, like me. That is the part I do not like.']},
 /* the den */
 mid1:{p:['|Behind a frozen fall, a den. White pups, <em>Skadi’s</em> children, asleep in a nest of bones.','|At the mouth lies a grown wolf. No wound, no blood. Its soul has been scooped out like a yolk. <em>Bare footprints</em> lead away through the snow.','ilyra|Barefoot. In this. Who does that?','ilyra|...They are just babies, {name}.'],
  c:[{l:'Leave them sleeping',s:'Walk away quietly. Skadi may hear of it.',k:'good',g:['mercy'],f:()=>{F('pups');F('sable_trace');SG.karma(2);SG.boon('pup');return'|You are twenty steps gone when something small starts following you. It is very bad at being quiet.'}},
   {l:'Take the pelts',s:'Epic armour, and a warmth you will feel forever',k:'dark',g:['cruel','greed'],f:()=>{F('pupkill');F('sable_trace');SG.karma(-3);SG.item(3,'armor');SG.boon('pelt');SG.trust(-1);after(()=>leaveScene('pups'));return'|The pelt is still warm. It stays warm. That is the trouble with it.'}},
   A('vit',{l:'Share your food and your heat',s:'+5 Vitality forever, and a friend',k:'heart',g:['mercy'],f:()=>{F('pups');F('sable_trace');SG.karma(1);SG.stat('vit',5);SG.boon('pup');return'|They sleep on your feet for an hour. You let them. Ilyra keeps the wind off and will deny it later.'}})]},
 /* the scout in the raider camp */
 mid1b:{p:['|A raider champion sits on a crate. The crate is swearing.','|“Toll,” he says, and holds out a hand the size of a shovel.','ilyra|That is ranger vocabulary. I would know it anywhere.'],
  c:[{l:'“Here is my toll.”',s:'Fight the Toll Keeper',k:'fight',g:['brave','free'],f:()=>{after(()=>fight(champ('raider','caveman'),{at:G.tollAt,rank:'elite',name:'The Toll Keeper',mods:['swift','volatile'],win:()=>talk('mid1w')}))}},
   {get l(){return'Pay '+SG.price(120)+' gold'},s:'Nobody bleeds',k:'gold',req:()=>SG.can(SG.price(120)),get rq(){return SG.price(120)+' gold'},f:()=>{SG.gold(-SG.price(120));after(()=>vanish1());return'|He counts it twice, gets two answers, and leaves happy with the bigger one.'},go:'mid1w'},
   A('int',{l:'“The mountain wants its toll back.”',s:'Talk him off the cliff, more or less',k:'wit',g:['clever'],f:()=>{SG.gold(SG.price(120));SG.xp(60);after(()=>vanish1());return'|You explain avalanches. You explain them <em>loudly</em>. He leaves his purse behind so he can run faster.'},go:'mid1w'})]},
 mid1w:{on:()=>{F('halla');after(()=>leaveScene('toll'))},p:['|You lift the lid. A woman with a broken nose and no fear at all looks up at you.','halla|Took you long enough, whoever you are.','halla|It was a woman. Bare feet, coat made of hides. She ate Tomas and Per. Then she looked at me and said <em>sorry</em>. And left. Why would she say sorry?'],
  c:[{l:'“Go home. Seren is waiting.”',s:'She will hear about this',k:'good',g:['mercy'],f:()=>{SG.karma(1);SG.xp(50);const n=SG.upgrade();return n?'halla|Hold still. Your '+n+' has a loose rivet. I fix things when I am upset.':'halla|I will tell her you were polite about it.'}},
   {l:'“Which way did she go?”',s:'You want to know what she knows',k:'ask',f:()=>{F('sable_trace');SG.ess(20);return'halla|Down. Everyone hungry goes down. There is a crypt under this mountain.'}}]},
 pre1:{p:()=>['skadi|Devourer. You smell of ash, and of my children.','skadi|One of your kind already took my mate. She <em>cried</em> while she ate. I would have preferred laughing.'],
  c:[{l:'“Your children live.”',s:'She fights, but not to kill',k:'good',req:()=>H('pups'),rq:'spare the pups',g:['mercy'],f:()=>{SG.bossMod({weak:24,atk:.85});SG.karma(1);return'skadi|I know. I can hear one of them in your coat. I swore an oath to this road, little coal. I still have to.'}},
   {l:'Throw the pelt at her feet',s:'She goes mad with it: dazed, then furious',k:'dark',req:()=>H('pupkill'),rq:'take the pelts',g:['cruel'],f:()=>{SG.bossMod({daze:4,rage:1})}},
   A('str',{l:'Break the ice under her',s:'She starts the fight wounded',k:'str',f:()=>{SG.bossMod({hp:.78})}}),
   {l:'Howl back',s:'She respects that. Better loot.',k:'fight',g:['brave'],f:()=>{SG.bossMod({rage:1});return'ilyra|Really? <em>Really?</em>'}}]},
 post1:{p:['|Skadi lies in the snow. For the first time in forty years, the Pass stops howling.','|Her soul paces above her like something caged. It looks at you and waits.']},
 after1d:{p:()=>['|Winter goes down your throat with its teeth still in. You feel her hunger. It does not feel foreign.',H('pups')&&'|The pup in your coat has gone very still. After a while it licks your hand anyway.','coals|<em>She tasted of snow, did she not? More.</em>'],go:'serenjoin'},
 after1r:{p:()=>['|She runs once around the lake, young again, and is gone.',H('pups')&&'|Her pups come down off the rocks and sit in a row. They are waiting for orders. You have no idea what orders.','ilyra|She was a warden. She only ever did her job. I think about that a lot. No reason.'],on:()=>{if(H('pups'))SG.pts(1)},go:'serenjoin'},
 serenjoin:{p:()=>H('halla')&&!H('pupkill')?['seren|Halla told me. And I saw the den. You could have, and you did not.','seren|The road is open, so I am out of work. Also there is a barefoot woman I would like to shoot. I am coming with you.']:H('pupkill')?['|On the ridge a ranger lowers her bow. She has been aiming at you for some time. Then she turns her back.']:['|From the ridge a ranger watches you go. She does not wave. She does not shoot, either.'],
  on:()=>{if(H('halla')&&!H('pupkill'))SG.recruit('seren')},go:'wayon1'},
 wayon1:{p:['ilyra|Next is the Bone Crypt. A saint lives there. He promised everyone eternal life and he was not lying, which is the horrible part.']}
});
const vanish1=()=>leaveScene('toll');
place({r:1,a:0,at:'start',build:c=>{c.npc('seren',-2.2,-1.8,{node:'seren1'});c.prop('crate_large',-3.3,-2.6,{s:1});c.prop('Wood_Log_Stack',-1.2,-3,{s:1})}},
 {r:1,a:1,at:'side',clear:1,when:()=>!H('pups')&&!H('pupkill'),build:c=>{for(const [x,z,s,ry]of[[-.7,-.6,.36,.6],[.5,-.9,.33,-1.1],[0,.1,.3,2.4]])c.npc('pup',x,z,{scene:'pups',scale:s/.34,r:.1,idle:'Idle_Headlow',fixed:1,ang:ry,t:{use:null}});c.prop('ribcage',1.8,-1,{ry:.6,s:1});c.prop('bone_A',-1.6,.3,{s:1.2});c.prop('bone_C',1.1,.8,{s:1.2,ry:1});c.prop('skull',-1.9,-1,{});c.touch({dz:1,r:2.7,label:'The den',icon:'paw-print',node:'mid1',near:3.8,once:1})}},
 {r:1,a:2,at:'mid',clear:1,when:()=>!H('halla'),build:c=>{c.prop('box_large',0,-1.3,{s:1.5,col:1});c.prop('barrel_large',1.7,-1.6,{col:.6});c.prop('torch_lit',-1.8,-1.4,{s:1.2});c.light(-1.8,-1.4,{y:2,c:0xff9a3a,i:8,r:6});G.tollAt={x:c.x,z:c.z-.2};c.npc('toll',0,.1,{scene:'toll',node:'mid1b',near:5,label:'The Toll Keeper',spec:tollSpec()})}});
function tollSpec(){return{parts:'caveman',scale:1.15,hold:{r:'axe_B'}}}

/* ================= BONE CRYPT ================= */
node({
 ch2:{set:mk('crypt',[hero(-1.3),il(-2.7,{z:.2}),{id:'priest',x:1.2,z:0,ry:-.8},{id:'refugee',x:2.4,z:-1.2,ry:-.6,anim:'Sit_Floor_Idle',far:1}]),title:'The Bone Crypt',
  p:['|People line the crypt road, coughing grey dust. The <em>Bone Saint</em> promised them eternal life. The crypt is eating them instead.','priest|Sister Wen. I have one lantern and thirty people who cannot walk. I am not asking you to be good. I am asking you to lift.','ilyra|That lantern is holy. Really holy. I have not seen that in years.'],
  c:[{l:'Carry them to the chapel',s:'It will cost you blood. She will remember.',k:'heart',g:['mercy'],f:()=>{F('wen');SG.hurt(.3);SG.karma(1);SG.hpPerm(.05);return['|Thirty trips. Your back screams. Around the twentieth it stops, and something in you sets harder.','priest|You are a strange sort of monster. Thank you.']}},
   {get l(){return'Buy them medicine for '+SG.price(90)+' gold'},s:'Fast and clean',k:'gold',g:['mercy','holy'],req:()=>SG.can(SG.price(90)),get rq(){return SG.price(90)+' gold'},f:()=>{F('wen');SG.gold(-SG.price(90));SG.karma(2);SG.potion(2);return'priest|Then I can stop choosing. Do you know what that is worth? No. Good.'}},
   A('agi',{l:'Lift the lantern while she kneels',s:'An epic relic. Thirty people in the dark.',k:'dark',g:['steal','cruel'],f:()=>{F('robwen');SG.item(3,'relic');SG.karma(-2);SG.trust(-1);return'|Behind you the coughing goes on. Then the light goes out, and it goes on more quietly.'}})]},
 wen2:{who:'priest',p:()=>[H('robwen')?'priest|I know what you took. I can see it on you. Keep walking.':H('wen')?'priest|Four of them ate something this morning. I counted twice because I liked the number.':'priest|If you are going down there, the Saint keeps his soul in a box, not in his chest. Everyone down here knows it. Nobody down here has hands.']},
 /* Vex in chains */
 vex0:{p:()=>[S.seen.n_vex0>0&&H('vexlater')?'vex|Oh, look. It came back. Tell me you have a key.':'|A witch hangs in chains of black water. Her hat is on straight. That seems to matter to her.',!H('vexlater')&&'vex|Name is Vex. I dug up one queen. <em>One.</em> Morwen took it personally and sold me to the Saint. Get me down and I will hex anyone you like.','ilyra|Morwen’s chains. Strong. Ugly. Very Morwen.'],
  c:()=>[A('str',{l:'Rip the chains out of the wall',s:'She comes with you',k:'str',g:['free','brave'],f:()=>{SG.karma(1);return'vex|Oh, I <em>like</em> you.'},go:'vexfree'}),
   A('int',{l:'Unpick the curse',s:'She comes with you. +1 passive point',k:'wit',g:['free','clever'],f:()=>{SG.karma(1);SG.pts(1);return'|The curse folds like paper once you find the corner.'},go:'vexfree'}),
   {l:'Use the iron key',s:'From the Quiet Choir',k:'good',g:['free','honest'],hide:()=>!H('vexlater'),req:()=>H('ironkey'),rq:'find a key in the Quiet Choir',f:()=>'vex|Took you long enough. My nose has itched since Tuesday.',go:'vexfree'},
   {l:'“I will come back with a key.”',s:'Look for it deeper in',k:'vow',hide:()=>H('vexlater'),f:()=>{F('vexlater');return'vex|Do not take your time.'}},
   {l:'Take her book and go',s:'A new skill, 30 essence, and her curses',k:'dark',g:['steal','cruel'],f:()=>{F('vexleft');SG.learnRandom('shadow');SG.ess(30);SG.karma(-2);after(()=>leaveScene('vex'));return'vex|I hope you get wet socks! For EVER!'}}]},
 vexfree:{on:()=>{F('vexfree');SG.recruit('vex');after(()=>leaveScene('vex'))},p:['vex|A Devourer who opens things instead of eating them. I have got to see how this ends.','ilyra|She smells of frogs. I like her. This is terrible.']},
 /* the reliquary */
 mid2:{p:['|A golden box beats like a heart. This is how the Saint cheats death. His soul is <em>here</em>, not in his body.','|Beside it, a font of black water. It smells of forever. And of mould.','|Somewhere further in, someone is <em>chewing</em>.'],
  c:[A('str',{l:'Smash the box',s:'The Saint starts with far less life',k:'str',g:['brave'],f:()=>{F('phyl');SG.bossMod({hp:.66},2);SG.xp(50);after(()=>poof(G.P,'holy'));return'|It bursts. Deep below, a man who has not screamed in three hundred years finds out he still can.'}}),
   A('int',{l:'Rewrite the runes on the lid',s:'The Saint starts wounded, and you learn a skill',k:'wit',g:['clever'],f:()=>{F('phyl');SG.bossMod({hp:.72},2);SG.learnRandom();return'|You change one word. <em>Forever</em> becomes <em>for now</em>.'}}),
   {l:'Drink from the black font',s:'Cheat death once per area. It will cost you now.',k:'dark',g:['dark'],f:()=>{F('undead');SG.boon('pulse');SG.hurt(.35);SG.karma(-1);SG.trust(-1);return['|Your heart slows. Then stops. Then, reluctantly, starts again, a little to the left.','ilyra|You were dead for nine seconds. Do not do that. Do not ever do that.']}},
   {l:'Take the iron key from the font',s:'It opens anything Morwen ever locked',k:'sneak',f:()=>{F('ironkey');SG.ess(25);return'|A drowned hand is holding it. The hand lets go. You decide not to think about that.'}}]},
 /* first meeting */
 sable0:{p:()=>['|A woman in a coat of stitched hides sits on the steps, licking her fingers. Around her lie the Saint’s knights, empty as dropped gloves. Her feet are <em>bare</em>.','sable|Sable. Devourer. Like you, only earlier.','sable|Fresh hunger is loud. Yours is <em>deafening</em>. I heard you from the mountain.','sable|Free advice. There is a voice in the coals. When it says eat, it is not talking to you. It is talking to what you will become.'],
  c:[{l:'“Who made you?”',s:'She enjoys the question',k:'ask',f:()=>{F('sable_met');F('clue_sable');return['sable|Same man who made you, little ember. Someone who loved the sun too much. I was his first try.','sable|I did not take. Or I took too well. We never did agree.']}},
   {l:'“Hunt with me.”',s:'She shares her meal. Experience and essence.',k:'soul',g:['dark','devour'],f:()=>{F('sable_met');F('sable_deal');SG.xp(120);SG.ess(30);SG.karma(-1);return'sable|Partners. Until one of us gets hungry.'}},
   {l:'“You ate two scouts. And said sorry.”',s:'She did not expect that',k:'good',req:()=>H('halla'),rq:'save Halla at the Pass',g:['honest'],f:()=>{F('sable_met');F('clue_sable');F('sable_seen');SG.pts(1);return['|The grin goes. Under it she is very tired.','sable|I was starving. That is not a reason. I know it is not a reason. You will know it too, some day.']}},
   {l:'“Stay out of my way.”',s:'She will remember that',k:'fight',g:['brave'],f:()=>{F('sable_met');F('sable_spurn');return'sable|Oh, I will be in your way, ember. It is the only place left to stand.'}}]},
 pre2:{p:['saint|Death is a door. I simply refuse to walk through it.','saint|Ah. One of the Father’s embers. He sent me the first one, too. She ate my choir.'],
  c:[{l:'“Your box is dust.”',s:'He is mortal, and only just finding out',k:'str',req:()=>H('phyl'),rq:'break the reliquary',f:()=>{SG.bossMod({daze:3});return'saint|You... no. No, I have not finished. I have not FINISHED...'}},
   {l:'Kneel, one deathless to another',s:'He leans in. That is a mistake.',k:'dark',req:()=>H('undead'),rq:'drink from the black font',g:['dark'],f:()=>{SG.bossMod({daze:4.5,hp:.9});SG.karma(-1)}},
   {l:'Raise Sister Wen’s light',s:'It hurts him to look at you',k:'good',req:()=>H('wen'),rq:'help Sister Wen',g:['holy'],f:()=>{SG.bossMod({weak:30})}},
   {l:'Let him finish his sermon',s:'It is long. You heal fully.',k:'ask',f:()=>{SG.heal(1);return'ilyra|...hm? What? I was listening.'}}]},
 post2:{p:['|The Saint comes apart. For a moment his soul looks almost relieved.','|All around you the dead lie down, one by one, like people who have finally been told they may.','ilyra|He called you the Father’s ember. As if it was a job.']},
 after2d:{p:['|Now <em>you</em> refuse to walk through the door.','coals|<em>Two. Then three. Then all of it.</em>','ilyra|You are humming, {name}. You never used to hum.'],go:'wayon2'},
 after2r:{p:()=>['|He goes through the door at last. You feel the draught as it closes.',H('wen')&&'priest|I heard them stop. All of them, at once. I am going to sit down now, if that is all right.','ilyra|That was kind. He did not deserve it. I think that is what makes it kind.'],go:'wayon2'},
 wayon2:{p:['ilyra|The Mirror Marsh next. Do not look at the water. If you do look, do not wave. If it waves first, run.']}
});
place({r:2,a:0,at:'start',build:c=>{c.npc('priest',-2.1,-1.6,{node:'wen2'});c.npc('refugee',-3.3,-.6,{idle:'Sit_Floor_Idle',r:.1,t:{use:null}});c.npc('refugee',2.4,-2.6,{idle:'Sit_Floor_Idle',r:.1,scale:.93,t:{use:null}})}},
 {r:2,a:1,at:'mid',clear:1,when:()=>!H('vexfree')&&!H('vexleft'),build:c=>{c.prop('pillar_decorated',0,-1.6,{s:.9,col:1});c.npc('vex',0,-.5,{scene:'vex',node:'vex0',near:4.4,y:.35,idle:'Idle_B',tick:chains});c.prop('candle_triple',-1.5,-.9,{});c.prop('candle_melted',1.4,-.6,{});c.light(0,.2,{y:2.4,c:0x7affc0,i:9,r:7})}},
 {r:2,a:2,at:'side',clear:1,when:()=>!S.seen.n_mid2,build:c=>{c.prop('shrine_candles',0,-1.2,{s:1.1,col:.9});c.prop('chest_large_gold',0,-1.2,{y:1.1,s:.7});c.prop('bucket_metal',1.5,-.8,{s:1.5});c.light(0,-.6,{y:2,c:0xffc050,i:12,r:7});c.touch({dz:.4,r:2.5,label:'The beating box',icon:'heart-beats',node:'mid2',glow:0xffc050,gy:1.6,near:3.6,once:1})}},
 {r:2,a:2,at:'late',clear:1,when:()=>!H('sable_met'),build:c=>{c.prop('stairs_narrow',0,-2,{s:.5,ry:Math.PI});for(const [x,z,a]of[[-1.9,-.6,.6],[1.8,-1,2.2],[2.2,.7,4]]){c.prop('skull',x,z,{ry:a,s:1.1});c.prop('ribcage',x+.5,z-.5,{ry:a,s:.9})}c.npc('sable',0,-.4,{scene:'sable',node:'sable0',near:5,idle:'Sit_Floor_Idle'})}});
function chains(t,dt){if(!t.A)return;const h=t.y+1.5;for(const s of[-1,1])fx.beamT(t,s,h)}
