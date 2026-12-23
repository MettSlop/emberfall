// The passive tree: a night sky of twelve constellations around the Ember Heart, plus six ascendancies in its centre.
// Content only: stars, their stats and texts, the layout, and the allocation rules. Mechanics (t_*, k_*, a_*) live in tree_mech.js.
//  small star  {fx}: one stat.   notable (N below) and keystone (K below): {n,icon,d:text,fx:stats,mx:mechanics (default {t_id:1} / {k_id:1})}
//  constellation: fig(id,name,colour,figure icon,[x,y],{rot,flip},stars,lines). Star coordinates sit on the figure, 0..500.
//  dark stars (t:'d'), hollow stars (t:'h', sockets for fallen stars) and the constellations' blessings: content in stars.js, rules here.
//  S.tree = ids of lit stars. S.asc = {id,n:[ids]}. S.fs = fallen stars you own, S.sock = {hollow id: fallen star id}, S.bless = {constellation: 0..2}.
import {S,save} from '../core/state.js';
import {addSource,STAT,POW} from '../sim/stats.js';
import {G} from '../sim/game.js';
import {on,emit} from '../core/util.js';
import {DARK,HOLLOW,BLESS,BLESS_N,REACH,genStar,crushGold} from './stars.js';
STAT.pen??=['of enemy resistance ignored','%'];STAT.chain??=['bounce for your projectiles'];STAT.regenPct=['of Life regenerated per second','%',1];
export const ASC_LV=[12,25,35,45];
/* ================= notables ================= */
const N={
 // The Sword
 third:{n:'Third Strike',icon:'crossed-slashes',d:'The last blow of every combo lands a second time for 70% damage.'},
 toll:{n:"Breaker's Toll",icon:'hammer-break',fx:{stagger:20},d:'Breaking an elite or boss sends out a shockwave: 250% damage to everything within 6 metres, stunning it for 1.5 seconds.'},
 exec:{n:'The Short Way',icon:'decapitation',d:'Your hits kill foes outright below 15% Life. Elites below 8%. Bosses are too proud for it.'},
 wake:{n:'Red Wake',icon:'bloody-sword',d:'A melee kill makes your next swing hit 60% harder.'},
 grudge:{n:'Grudge',icon:'angry-eyes',d:'Every weapon strike on the same foe adds 6% damage to the next one, up to 60%. It never forgets, and neither do you.'},
 // The Tortoise
 briar:{n:'Briar Skin',icon:'thorny-vine',d:'When you are struck, thorns burst from you: 120% damage and Bleeding to everything within 3 metres. Twice a second at most.'},
 wall:{n:'Shield Wall',icon:'shield-echoes',fx:{block:8},d:'Every blocked hit grants a shield worth 8% of your Life.'},
 riposte:{n:'Riposte',icon:'sword-clash',fx:{block:4},d:'After a block or a perfect dodge, your next hit within 3 seconds is critical and deals double damage.'},
 rampart:{n:'Last Rampart',icon:'stone-wall',d:'Falling below 35% Life throws foes back and raises a shield worth 40% of your Life. Once every 40 seconds.'},
 slow:{n:'Slow to Fall',icon:'tortoise',d:'You take only 60% of a hit at once. The rest bleeds out of you over 4 seconds.'},
 // The Maw
 messy:{n:'Messy Eater',icon:'crowned-explosion',d:'Devouring a foe bursts it: 300% fire damage within 5 metres, and everything there Burns.'},
 dread:{n:'Dread Feast',icon:'terror',d:'Those who watch you Devour flee in terror for 2.5 seconds and stay Weakened for 5.'},
 left:{n:'Second Helping',icon:'meat-hook',d:'Devouring a foe makes all your skills ready again.'},
 fuse:{n:'Long Fuse',icon:'unlit-bomb',d:'Each kill while your class power burns makes it last 1 second longer, up to half its length in all.'},
 glut:{n:'Gluttony',icon:'gluttony',d:'Feast lasts 20 seconds, and each stack also grants 3% attack speed and 2% movement speed.'},
 // The Crown
 coin:{n:'Loose Change',icon:'coinflip',d:'Every pile of gold you pick up flings a coin at the nearest foe for 70% damage.'},
 shake:{n:'Shakedown',icon:'coins-pile',d:'Critical hits have a 15% chance to knock gold out of whoever you hit.'},
 purse:{n:'Deep Pockets',icon:'shiny-purse',d:'Every digit of the gold you carry adds 5% damage. Ten thousand gold is five digits.'},
 finder:{n:'Finders Keepers',icon:'open-treasure-chest',fx:{mf:10},d:'Elites always drop one more item.'},
 // The Wolf
 lantern:{n:'Grave Lantern',icon:'lantern-flame',d:'An ember wisp circles you and spits fire at foes for 60% ally damage.'},
 proc:{n:'Night Procession',icon:'candles',d:'Each kill lights another wisp for 10 seconds, up to four at once.'},
 pack:{n:'Pack Hunter',icon:'wolf-trap',d:'A foe struck by an ally takes 25% more from you for 3 seconds. A foe struck by you takes 25% more from allies.'},
 shared:{n:'Shared Blood',icon:'hearts',d:'Every hit by an ally or wisp heals you for 0.6% of your Life.'},
 howl:{n:'The Howl',icon:'wolf-howl',d:'When an elite or boss breaks or dies you howl: 25% damage, 20% attack speed and 50% ally damage for 10 seconds.'},
 // The Thunderbird
 fork:{n:'Forked Tongue',icon:'chain-lightning',mx:{arcN:2,t_fork:1},d:'Storm hits on Shocked foes arc to 2 more enemies, and each storm hit returns 1 Mana.'},
 sky:{n:"The Sky's Answer",icon:'lightning-storm',d:'Every fourth skill you cast calls a bolt down on your target: 350% storm damage within 2.5 metres.'},
 stat:{n:'Static',icon:'electric',d:'Running charges you. After 15 metres your next hit leaps through 5 foes for 200% storm damage each.'},
 live:{n:'Live Wire',icon:'lightning-tree',d:'Where you dodge from, the ground crackles for 3 seconds: 70% storm damage a second, and Shock.'},
 cond:{n:'Conduit',icon:'lightning-arc',d:'When a Shocked foe dies its charge jumps to 3 others and returns 8 Mana to you.'},
 // The Pyre
 kindle:{n:'Kindling',icon:'burning-skull',d:'Burning foes explode when they die: 180% fire damage within 3 metres, and it spreads.'},
 back:{n:'Backdraft',icon:'smoke-bomb',d:'Striking a Burning foe with anything but fire or frost snuffs the flame and deals all it had left at once, plus half.'},
 walk:{n:'Firewalker',icon:'fire-dash',d:'While foes are near, the ground burns where you run: 50% fire damage a second.'},
 star:{n:'Falling Star',icon:'burning-meteor',d:'Every twentieth hit brings a star down on your target: 350% fire damage within 3.5 metres.'},
 cloak:{n:'Cloak of Ash',icon:'fire-ring',d:'Foes within 3.5 metres of you Burn. You need not even be angry.'},
 // The Winter Stag
 deep:{n:'Deep Winter',icon:'frozen-orb',mx:{shatterK:2,t_deep:1},d:'Shatter hits 50% harder and chills everything within 4 metres to the edge of freezing.'},
 comf:{n:'Cold Comfort',icon:'ice-shield',d:'Freezing a foe grants a shield worth 6% of your Life.'},
 reply:{n:'Cold Reply',icon:'frozen-body',d:'A perfect dodge freezes the one who swung.'},
 night:{n:'Long Night',icon:'moon-orbit',d:'Foes stay frozen 70% longer. Chilled foes deal 20% less damage to you.'},
 icicle:{n:'Icicles',icon:'stalactites',d:'Each skill grows an icicle beside you, up to five. Your next weapon strike throws them all: 70% frost damage each.'},
 // The Raven
 behind:{n:'From Behind',icon:'backstab',d:'+40% critical chance against foes who are not facing you.'},
 cut:{n:'Opening Cut',icon:'quick-slash',d:'Your first hit on every foe is critical.'},
 omen:{n:'Omen',icon:'death-note',d:'Critical hits Doom a foe: after 3 seconds it suffers 30% of everything it took once more, and so does whoever stands close.'},
 crows:{n:'A Murder of Crows',icon:'crow-dive',d:'Critical hits loose a crow made of shadow that finds its own target: 60% shadow damage.'},
 van:{n:'Gone',icon:'invisible',d:'Killing with a critical hit makes you untouchable for 0.9 seconds and 30% faster for 2. Once every 3 seconds.'},
 // The Hare
 slip:{n:'Slipstream',icon:'fast-forward-button',d:'After a dodge you attack and cast 25% faster for 3 seconds.'},
 twice:{n:'Twice Shy',icon:'jump-across',fx:{dodgeN:1,cdr:6},mx:{},d:'You can dodge twice in a row.'},
 gift:{n:'Parting Gift',icon:'diving-dagger',d:'Dodging cuts everything along your path for 160% damage and leaves it Bleeding.'},
 blur:{n:'Blur',icon:'time-trap',d:'A perfect dodge slows every foe within 8 metres by 60% for 2 seconds and gives you the dodge back.'},
 wind:{n:'Second Wind',icon:'wind-slap',d:'Every hit you evade or dodge heals 2% of your Life and adds 6% damage and 3% attack speed for 6 seconds, up to 6 times.'},
 // The Serpent
 venom:{n:'Wet Blades',icon:'poison-bottle',d:'Your weapon strikes always Poison.'},
 wound:{n:'Open Wounds',icon:'bleeding-wound',d:'The last blow of a combo opens a deep Bleed. Striking a Bleeding foe heals 1% of your Life.'},
 contag:{n:'Contagion',icon:'poison-cloud',d:'Poisoned foes die in a cloud that lingers 3 seconds and passes half their Poison to everyone near.'},
 rot:{n:'Deep Rot',icon:'half-dead',mx:{stack_poison:8,t_rot:1},d:'Poison stacks 8 more times. Foes with 8 or more are Weakened and slowed.'},
 leech:{n:'Garden of Rot',icon:'mushrooms-cluster',d:'You heal 0.7% of your Life a second for every foe nearby that Bleeds, Burns or is Poisoned, up to five.'},
 // The Bow
 twin:{n:'Twin Nock',icon:'arrow-cluster',fx:{projN:1},mx:{},d:'Your skills and combo finishers fire one more projectile.'},
 rico:{n:'Ricochet',icon:'shield-bounces',fx:{chain:1},mx:{},d:'Your projectiles bounce to one more foe.'},
 far:{n:'Far Sight',icon:'arrow-scope',d:'The farther the foe, the harder you hit: 6% more damage per metre beyond 2, up to 50%.'},
 needle:{n:"Needle's Eye",icon:'broadhead-arrow',fx:{pierce:2,pen:20},mx:{},d:'Your projectiles pass through two more foes and ignore a fifth of any resistance.'},
 volley:{n:'Parting Volley',icon:'arrows-shield',d:'Every dodge looses six bolts around you for 70% damage each.'},
 // between the constellations
 toast:{n:'Strong Stuff',icon:'beer-stein',fx:{potP:15},d:'Potions also grant 30% damage, 15% attack speed and 15% movement speed for 8 seconds.'},
 meal:{n:'Shared Meal',icon:'dog-bowl',d:'Devouring a foe lights a wisp for 15 seconds and heals your allies for a quarter of their Life.'},
 alch:{n:'Alchemist',icon:'cauldron',d:'Every reaction (Shatter, Melt, Combust, Rupture) returns 8 Mana and takes 1 second off your cooldowns.'},
 weave:{n:'Word and Blade',icon:'rune-sword',d:'After a skill, your next weapon strike deals 60% more. After a strike, your next skill deals 25% more.'},
 ground:{n:'Held Ground',icon:'surrounded-shield',d:'With three or more foes within 5 metres you deal 20% more damage and take 20% less.'},
 quick:{n:'Quick Venom',icon:'snake-bite',d:'Whoever misses you is bitten: perfect dodges and evades leave 4 stacks of Poison.'},
 barb:{n:'Barbed',icon:'barbed-arrow',d:'Critical hits with projectiles stay in the wound: a double Bleed.'},
 heart:{n:'Cinderheart',icon:'fire-gem',d:'Every 4 Hunger you hold adds 1% damage. While your class power burns it counts as full.'}};
/* ================= keystones ================= */
const K={
 titan:{n:'The Heavy Hand',icon:'gauntlet',d:'You cannot land critical hits. Every hit deals 35% more damage and staggers twice as hard.'},
 thicket:{n:'Living Thicket',icon:'heavy-thorny-triskelion',fx:{thorns:6},d:'Your Thorns deal triple damage and strike everything within 3 metres when you are hit. Your own hits deal 40% less.'},
 mount:{n:'The Mountain',icon:'mountains',d:'You no longer dodge. The dodge button braces you instead: for 1.2 seconds you take 80% less damage and stun whoever strikes you.'},
 ravenous:{n:'Ravenous',icon:'carnivore-mouth',d:'Foes Falter at 35% Life, elites at 20%. Regeneration, leech and potions no longer heal you. Devour does.'},
 ever:{n:'Everburning',icon:'burning-eye',fx:{formT:-40},d:'Your Hunger fills by itself, 4 a second, in battle and out of it. Kills and Devouring no longer feed it, and your class power lasts 40% shorter.'},
 merc:{n:'Paid in Full',icon:'crown-coin',d:'Half of every hit you take is paid in gold. If you cannot pay, it hurts 40% more.'},
 lone:{n:'Lone Wolf',icon:'direwolf',d:'While nobody fights beside you, you deal 35% more damage and take 15% less. With company, you deal 20% less.'},
 light:{n:'Lord of Lanterns',icon:'asian-lantern',d:'Four more wisps circle you, and all wisps attack twice as fast. Your own hits deal 30% less.'},
 blade:{n:'Spellblade',icon:'lightning-saber',d:'Each weapon strike costs 5% of your Mana and hits with your spell power, 15% harder. Without the Mana it hits 40% weaker.'},
 eye:{n:'Eye of the Storm',icon:'lightning-dome',d:'Every second lightning strikes a foe near you for 140% storm damage and returns 4 Mana. Your Mana no longer returns by itself.'},
 candle:{n:'The Unsnuffed Candle',icon:'candle-flame',d:'Your Burns never go out. Your hits deal 30% less damage.'},
 mind:{n:'Mind over Flesh',icon:'third-eye',d:'Your Life becomes 1. Four fifths of what you lose is added to your Mana, and Mana takes all damage for you.'},
 all:{n:'All or Nothing',icon:'duality-mask',fx:{crit:10},d:'Critical hits deal 40% more damage. Every other hit deals half.'},
 feather:{n:'Featherweight',icon:'feather',d:'Your Armour is 0. Every 1% of movement speed also grants 2% damage.'},
 rest:{n:'Restless',icon:'running-ninja',d:'Dodging needs no rest, but every dodge costs 7% of your Life.'},
 blood:{n:'Blood Price',icon:'bloody-stash',d:'Skills cost Life instead of Mana: 4% for every 10 Mana. They deal 30% more damage.'},
 rotk:{n:'Slow Death',icon:'plague-doctor-profile',d:'Your Burn, Bleed and Poison deal 120% more damage. Your hits deal half.'},
 splin:{n:'Storm of Splinters',icon:'striking-splinter',fx:{projN:3},mx:{projAll:1,k_splin:1},d:'Every shot looses 3 more projectiles. Each deals 45% less damage.'},
 flurry:{n:'One Long Breath',icon:'spinning-blades',d:'Hold the attack button or a skill and it repeats by itself. Weapon strikes come 60% faster, skills cast and recover 40% faster, but your hits deal 35% less damage.'},
 patient:{n:'The Patient Hand',icon:'sands-of-time',d:'After a full second without striking, your next weapon strike is a combo finisher and deals double damage. Every other strike deals 40% less.'},
 still:{n:'Still as Stone',icon:'meditation',d:'Stand still for half a second and you deal 45% more damage and take 20% less. While you move you deal 25% less.'}};
/* ================= constellations =================
 star: [x,y,{stat:value}] small, [x,y,'id'] notable, [x,y,'!id'] keystone. lines: 'a-b a-b' */
export const FIG=1.42;                                     // world units per figure unit
export const FIGS=[],NODES=[],TREE={},EDGES=[];
const node=o=>{o.l=[];NODES.push(o);TREE[o.id]=o;return o};
const link=(a,b,k)=>{a=TREE[a];b=TREE[b];a.l.push(b.id);b.l.push(a.id);EDGES.push({a,b,k})};
const star=(id,x,y,v,fig)=>{const kind=typeof v==='string'?(v[0]==='!'?'k':'n'):'s';let o={fx:v};if(kind!=='s'){const q=v.replace('!',''),D=(kind==='k'?K:N)[q];if(!D)throw Error('no star '+q);o={...D,mx:D.mx||{[(kind==='k'?'k_':'t_')+q]:1}};D.used=1}return node({...o,id,x:Math.round(x),y:Math.round(y),t:kind,fig})};
function fig(id,n,c,icon,[cx,cy],{rot=0,flip=0}={},stars,lines){const F={id,n,c,icon,x:cx,y:cy,rot,flip,nodes:[]};FIGS.push(F);const a=rot*Math.PI/180;
 stars.forEach(([x,y,v],i)=>{x=(x-250)*FIG*(flip?-1:1);y=(y-250)*FIG;F.nodes.push(star(id+i,cx+x*Math.cos(a)-y*Math.sin(a),cy+x*Math.sin(a)+y*Math.cos(a),v,F))});
 for(const e of lines.split(' ')){const [p,q]=e.split('-');link(id+p,id+q,'f')}}
const X=830;
fig('to','The Tortoise','#93b07c','turtle',[-X,-410],{},[
 [455,232,{hpPct:7}],[345,205,{armorPct:12}],[368,300,{vit:10}],[322,388,{block:5}],[385,455,'riposte'],[252,440,{thorns:3.5}],[182,388,{hpPct:7}],[118,455,'briar'],[136,300,{dr:3}],[160,205,{armorPct:12}],[45,232,'wall'],[252,165,{hpPct:7}],[252,42,'!mount'],[252,300,'!thicket'],[310,262,'slow'],[194,262,'rampart']],
 '0-1 1-2 2-3 3-5 5-6 6-8 8-9 9-11 11-1 3-4 6-7 9-10 11-12 2-14 14-13 8-15 15-13');
fig('sw','The Sword','#d8b48e','broadsword',[-X,410],{rot:180},[
 [60,442,{attack:12}],[118,384,{str:10}],[177,325,'wake'],[128,272,{phys:14}],[88,214,'grudge'],[232,378,{melee:12}],[290,418,'toll'],[218,222,{phys:14}],[279,285,{stagger:20}],[298,142,{atkSpd:5}],[361,204,{lowdmg:14}],[380,58,'third'],[446,120,'exec'],[484,18,'!titan']],
 '0-1 1-2 2-3 3-4 2-5 5-6 2-7 2-8 7-9 8-10 9-11 10-12 11-13 12-13');
fig('mw','The Maw','#e0604a','dragon-head',[0,-870],{},[
 [255,414,{hunger:15}],[166,424,{devHeal:25}],[78,408,'left'],[338,398,{hunger:15}],[384,318,{formT:15}],[474,232,'fuse'],[398,215,{formD:12}],[446,126,'glut'],[336,132,{hpPct:7}],[352,44,'!ravenous'],[254,138,{falter:5}],[258,228,'!ever'],[184,206,{formD:12}],[44,306,'dread'],[112,262,{hunger:15}],[226,326,'messy']],
 '0-1 1-2 0-3 3-4 4-6 6-5 6-7 6-8 8-9 8-10 10-12 12-14 14-13 2-13 4-15 15-11');
fig('cr','The Crown','#e6c35c','queen-crown',[0,-1650],{},[
 [252,398,{gold:20}],[120,392,{mf:12}],[385,392,{gold:20}],[82,280,{potP:20}],[54,106,'coin'],[142,238,{xpPct:5}],[186,92,'shake'],[252,232,{all:5}],[318,92,'purse'],[364,238,{mf:12}],[448,106,'finder'],[423,280,{gold:20}],[252,318,'!merc']],
 '0-1 0-2 1-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-11 11-2 7-12');
fig('wo','The Wolf','#a3b8dc','wolf-head',[-X,-1240],{},[
 [440,275,{minion:18}],[478,140,'pack'],[332,138,{agi:10}],[232,128,{minion:18}],[172,44,'!lone'],[142,184,{hpPct:7}],[38,152,'shared'],[108,258,{minion:18}],[24,268,'howl'],[28,370,'proc'],[128,346,{moveSpd:4}],[92,458,'lantern'],[225,322,{all:4}],[204,456,'!light'],[330,292,{atkSpd:5}]],
 '0-1 1-2 2-3 3-4 3-5 5-6 5-7 7-8 7-10 10-9 10-11 10-12 11-13 12-14 14-0');
fig('th','The Thunderbird','#ded57e','eagle-emblem',[X,-1240],{},[
 [257,472,{storm:14}],[257,360,{int:10}],[156,418,'live'],[358,418,'stat'],[166,292,{castSpd:6}],[350,292,{shockP:20}],[108,196,{storm:14}],[408,196,{cdr:7}],[36,204,'fork'],[480,204,'cond'],[108,100,{spell:12}],[36,28,'!blade'],[408,100,{storm:14}],[480,28,'!eye'],[248,158,'sky'],[257,258,{mpPct:10}]],
 '0-1 1-2 1-3 1-4 1-5 4-6 5-7 6-8 7-9 6-10 7-12 10-11 12-13 1-15 15-14');
fig('py','The Pyre','#ee9054','flame',[X,-410],{},[
 [142,476,{fire:14}],[62,388,{spell:12}],[36,258,'walk'],[116,298,{burnP:20}],[150,152,'kindle'],[204,226,{fire:14}],[242,22,'!candle'],[312,112,{int:10}],[366,214,{area:12}],[438,164,'cloak'],[442,284,{fire:14}],[486,364,'star'],[400,466,{aoe:10}],[236,344,'back'],[326,378,{dmg:9}]],
 '0-1 1-2 2-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-11 11-12 5-13 13-14 14-12');
fig('st','The Winter Stag','#92cdea','deer-head',[X,410],{},[
 [52,248,{frost:14}],[168,258,{freezeP:20}],[336,258,{int:10}],[452,248,{armorPct:12}],[172,360,{frost:14}],[332,360,{resAll:7}],[252,460,'reply'],[112,165,{mpPct:10}],[46,70,'comf'],[158,30,'icicle'],[392,165,{frost:14}],[458,70,'deep'],[346,30,'!mind'],[252,222,{castSpd:6}],[252,338,'night']],
 '0-1 1-13 13-2 2-3 1-4 4-6 6-5 5-2 1-7 7-8 7-9 2-10 10-11 10-12 13-14');
fig('ra','The Raven','#ab92ea','raven',[0,870],{},[
 [318,24,{crit:4}],[482,94,'cut'],[372,132,{critMul:16}],[214,76,'behind'],[150,190,{agi:10}],[164,316,{shadow:14}],[118,454,'van'],[212,476,{critMul:16}],[306,460,'omen'],[278,352,{crit:4}],[352,238,{shadow:14}],[374,376,'crows'],[250,226,'!all']],
 '0-1 1-2 0-2 0-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-2 9-11 5-12');
fig('ha','The Hare','#86d8b8','rabbit',[X,1240],{flip:1},[
 [476,205,{moveSpd:4}],[388,108,{evade:4}],[236,28,'slip'],[166,88,'twice'],[304,138,{agi:10}],[304,222,{cdr:7}],[176,214,{moveSpd:4}],[80,308,{atkSpd:5}],[30,206,'gift'],[132,446,{evade:4}],[288,452,'wind'],[236,338,'!feather'],[412,288,'blur'],[388,392,{moveSpd:4}],[462,454,'!rest']],
 '0-1 1-4 4-2 4-3 4-5 0-5 5-6 6-7 7-8 7-9 9-10 10-11 5-12 12-13 13-14 10-13');
fig('se','The Serpent','#93c862','snake',[0,1650],{},[
 [290,36,{poison:14}],[458,84,'quick'],[396,168,'!blood'],[170,70,{poisonP:20}],[150,162,'venom'],[240,215,{dot:14}],[346,240,{agi:10}],[430,318,'wound'],[412,412,{bleedP:20}],[310,464,{dot:14}],[200,454,'rot'],[102,396,{poison:14}],[52,310,'leech'],[128,276,{hpPct:7}],[300,346,'!rotk'],[210,342,'contag']],
 '0-1 1-2 0-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-11 11-12 12-13 13-15 15-14');
fig('bo','The Bow','#dba08e','high-shot',[-X,1240],{},[
 [478,24,{proj:12}],[348,158,{atkSpd:5}],[232,92,'twin'],[122,70,{proj:12}],[26,26,'!splin'],[54,196,{agi:10}],[70,346,'needle'],[412,276,{proj:12}],[438,382,'rico'],[482,482,{moveSpd:4}],[322,454,{fulldmg:14}],[182,442,'volley'],[236,282,'far'],[132,394,{attack:12}],[38,472,'!still']],
 '0-1 1-2 2-3 3-4 4-5 5-6 6-13 1-7 7-8 8-9 9-10 10-11 11-13 1-12 12-13 13-14');
/* ================= the hub: four origins on a ring around the Ember Heart ================= */
export const HUB=345;
const at=(deg,r=HUB)=>[Math.cos(deg*Math.PI/180)*r,Math.sin(deg*Math.PI/180)*r];
const O={ember:[270,'Emberborn','fire-silhouette',{str:6,agi:6}],soldier:[188,'Soldier','visored-helm',{str:6,vit:6}],scholar:[-8,'Scholar','spell-book',{int:12}],thief:[90,'Thief','robber-mask',{agi:12}]};
for(const k in O){const [a,n,icon,fx]=O[k],[x,y]=at(a);node({id:k,x:Math.round(x),y:Math.round(y),t:'o',n:"The "+n+"'s Star",icon,fx,d:''})}
const ring=(id,a,v)=>{const [x,y]=at(a);star(id,x,y,v)};
ring('r0',229,{hpPct:6});ring('r2',311,{mpPct:10});ring('r3',155,{attack:12});ring('r4',122,{hpPct:6});ring('r5',58,{cdr:7});ring('r6',25,{spell:12});
for(const e of'soldier-r0 r0-ember ember-r2 r2-scholar soldier-r3 r3-r4 r4-thief thief-r5 r5-r6 r6-scholar'.split(' '))link(...e.split('-'),'r');
/* two ways to use a button, close to every origin: hold it, or wait for it */
for(const [id,a,k,v] of[['q0',229,'r0','!patient'],['q1',311,'r2','!flurry']]){const [x,y]=at(a,500);star(id,x,y,v);link(k,id,'r')}
/* roads between constellations: road(from,to,[stars],bow) spreads the stars evenly, bent sideways by `bow` */
let rn=0;const road=(a,b,l,bow=0)=>{const A=TREE[a],B=TREE[b],i=rn++,dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy);let p=a;l.forEach((v,j)=>{const k=(j+1)/(l.length+1),o=Math.sin(k*Math.PI)*bow,id='x'+i+'abcd'[j];star(id,A.x+dx*k-dy/L*o,A.y+dy*k+dx/L*o,v);link(p,id,'r');p=id});link(p,b,'r')};
road('soldier','to0',[{vit:10},{armorPct:12}],-26);road('soldier','sw0',[{str:10}],14);road('scholar','py0',[{int:10},{fire:14}],22);road('scholar','st0',[{int:10},{frost:14}],-34);road('thief','ra0',[{agi:10}],10);
road('ember','mw0',[{hunger:15},{hpPct:7}],16);road('sw4','bo0',[{agi:10},{attack:12}],-24);road('to5','sw6',['ground'],30);road('to10','wo11',[{hpPct:7},{minion:18},{armorPct:12}],-44);
road('wo1','cr1',[{all:4},{gold:20}],-24);road('wo0','mw13',[{minion:18},'meal'],-34);road('cr0','mw10',[{potP:20},'toast'],20);road('cr2','th8',[{castSpd:6},{mf:12}],-24);road('th2','mw7',[{storm:14},{formT:15}],-28);
road('th0','py4',[{castSpd:6},{int:10}],30);road('mw5','py2',['heart',{fire:14}],-30);road('mw2','to0',[{hunger:15},{hpPct:7}],22);road('py12','st11',['alch'],-30);road('st6','ha2',[{evade:4}],16);
road('st0','ra1',['weave',{crit:4}],24);road('ra7','se0',[{dot:14}],14);road('bo9','se12',['barb'],-16);road('ha13','se1',[{agi:10},{poison:14}],26);road('r4','bo0',[{proj:12},{agi:10},{atkSpd:5}],36);road('ra11','ha0',[{critMul:16},{evade:4}],20);
/* stars with a price, one beside each constellation, and the hollow ones between them */
for(const F of FIGS){const [x,y,l,n,icon,fx,d]=DARK[F.id],o=node({id:'d'+F.id,x,y,t:'d',n,icon,fx,d,fig:F});F.nodes.push(o);for(const k of l.split(' '))link(o.id,k,'f')}
HOLLOW.forEach(([x,y,l],i)=>{node({id:'h'+i,x,y,t:'h',n:'Hollow Star',icon:'star-swirl',fx:{},d:'It went out long ago. Set a fallen star into it and it changes every star in its reach.'});for(const k of l.split(' '))link('h'+i,k,'r')});
/* ================= ascendancies: six stars in the Ember Heart. Six nodes, four points (levels 12, 25, 35, 45) ================= */
const asc=(n,c,icon,pitch,nodes)=>({n,c,icon,pitch,nodes});
export const ASC={
 pyrelord:asc('Pyrelord','#ff7a34','burning-embers','You stopped fearing the fire. Now it asks you what to eat.',[
  ['pyre','Heart of the Pyre','fire-axe','Your weapon strikes become fire and set foes Burning.'],
  ['orbit','Crown of Cinders','fire-spell-cast','Three embers circle you and sear everything within 3 metres: 140% fire damage a second.'],
  ['smoke','Rolling Smoke','dust-cloud','Burning foes deal 25% less damage to you.'],
  ['wild','Wildfire','wildfires','Every second, Burning foes set fire to everyone within 3.5 metres of them.'],
  ['phoen','Phoenix','fire-tail','Death instead leaves you at half Life with your class power burning. Once every 90 seconds.'],
  ['noon','Noonfall','sun-radiations','While your class power burns a star falls on a foe every second: 350% fire damage within 3 metres.']]),
 winterborn:asc('Winterborn','#7fd2ff','snowflake-2','Your blood went cold a while ago. It suits you.',[
  ['cold','Cold Blood','ice-spear','Every hit you land chills.'],
  ['spike','Glacial Spikes','ice-iris','Freezing a foe drives spikes out of the ground: 180% frost damage and chill within 3 metres.'],
  ['rime','Rime Plate','frozen-block','After 4 seconds without being hurt, ice covers you: a shield worth 20% of your Life.'],
  ['brit','Brittle Bones','broken-bone','Frozen foes take 40% more damage. Shatter sends out three shards that hunt: 90% frost damage each.'],
  ['numb','Numb','brain-freeze',"You cannot be chilled, slowed, frozen or stunned. Chilled foes deal 25% less damage to you.",{im_chill:1,im_slow:1,im_freeze:1,im_stun:1}],
  ['bliz','The Long Winter','snowing','Every 10 seconds of battle a blizzard follows you for 6: 60% frost damage a second and constant chill.']]),
 nightblade:asc('Nightblade','#a874ff','cloak-dagger','People remember the moonlight. Never the knife.',[
  ['shade','Afterimage','two-shadows','Each skill leaves a shade that steps to your target and strikes for 180% shadow damage. Once a second.'],
  ['unseen','Unseen','hidden','+30% critical chance for 3 seconds after a dodge.'],
  ['drink','Drink the Dark','evil-moon','Critical hits return 3 Mana and heal 1% of your Life.'],
  ['door',"Death's Door",'death-zone','Foes below 30% Life are always hit critically.'],
  ['dusk','Dusk Step','shadow-follower','A perfect dodge answers by itself: 300% shadow damage to the attacker.'],
  ['ecl','Eclipse','eclipse','Every 15 critical hits the sun goes out: for 5 seconds every hit is critical, and foes striking blind deal 40% less damage to you.']]),
 stormherald:asc('Stormherald','#ffe25a','thunder-struck','You learned to run from an old thunderstorm. It still visits.',[
  ['charge','Charged Blood','lightning-slashes','Your weapon strikes become storm and Shock foes.'],
  ['fleet','Fleet Thunder','lightning-trio','Every Shocked foe nearby makes you attack and cast 5% faster, up to 30%.'],
  ['rod','Grounding Rod','lightning-shield','When you are struck the charge leaves you: 220% storm damage within 4 metres and a short stun. Once every 3 seconds.'],
  ['bolt','Skybreaker','lightning-helix','The last blow of every combo calls a bolt down: 200% storm damage within 2.5 metres.'],
  ['chain','Chain of Heaven','lightning-branches','Storm hits on Shocked foes arc to 3 more enemies, and your Shock is 15% stronger.',{arcN:3,a_chain:1}],
  ['temp','Tempest','thunderball','A storm walks with you: lightning strikes two foes near you every 0.8 seconds for 80% damage.']]),
 plaguebringer:asc('Plaguebringer','#97e052','gas-mask','You never get sick. Everyone you meet does.',[
  ['carry','Carrier','poison-gas','Foes within 4.5 metres of you are Poisoned every second.'],
  ['host','Good Host','leeching-worm','Every Poisoned foe nearby makes you take 4% less damage, up to 32%.'],
  ['fang','Fangs','snake-tongue','Weapon strikes on Poisoned foes also deal 1.5 seconds of their Poison at once.'],
  ['with','Withering','dead-head','Poisoned foes are Weakened and a quarter slower.'],
  ['boil','Boils','goo-explosion','Poisoned foes burst when they die: 170% poison damage within 3 metres and a lasting cloud.'],
  ['zero','Patient Zero','bubbling-flask','Every 6 seconds all Poison near you erupts for everything it has left, and stays.']]),
 warlord:asc('Warlord','#f0b468','warlord-helmet','No army followed you here. The ground does its best.',[
  ['banner','The Standard','knight-banner','The last blow of a combo plants your standard for 8 seconds. Near it you deal 30% more and take 20% less. Once every 10 seconds.'],
  ['conc','Concussion','knocked-out-stars','You stagger 50% harder and combo finishers stun for 0.8 seconds.',{a_conc:1},{stagger:50}],
  ['comm','Old Comrades','team-upgrade','Two war spirits fight beside you. Allies deal 60% more damage, and you deal 8% more for each of them.',null,{minion:60}],
  ['fiss','Ground Breaker','earth-crack','Combo finishers split the earth ahead of you: 200% damage along 9 metres.'],
  ['unb','Unbowed','shield-reflect','Below half Life you take 35% less damage.'],
  ['cry','Warcry','shouting','When an elite falls or breaks, or four foes surround you, you roar: they are stunned for 1.5 seconds and you deal 40% more for 6. Once every 12 seconds.']])};
const HX=[-90,-30,-150,30,150,90];
for(const id in ASC){const A=ASC[id];A.id=id;A.nodes=A.nodes.map(([k,n,icon,d,mx,fx],i)=>({id:'a_'+k,t:'a',n,icon,d,fx:fx||{},mx:mx?{...mx,['a_'+k]:1}:{['a_'+k]:1},asc:A,x:Math.round(Math.cos(HX[i]*Math.PI/180)*150),y:Math.round(Math.sin(HX[i]*Math.PI/180)*150),i,l:[]}));for(const [a,b] of A.links=[[0,1],[0,2],[1,3],[2,4],[3,5],[4,5]]){A.nodes[a].l.push(A.nodes[b].id);A.nodes[b].l.push(A.nodes[a].id)}}
/* ================= rules ================= */
export const startId=()=>O[S.origin]?S.origin:'soldier';
export const lit=id=>id===startId()||S.tree.includes(id);
/* fallen stars at work: [{h: hollow star, q: fallen star, in: stars within reach}] */
let sk=null;export const sockets=()=>sk||(sk=S.tree.filter(id=>TREE[id]?.t==='h'&&S.sock?.[id]).map(id=>({h:TREE[id],q:S.fs.find(q=>q.id===S.sock[id])})).filter(o=>o.q).map(o=>({...o,in:within(o.h,o.q.rad)})));
export const within=(h,rad)=>NODES.filter(n=>n!==h&&n.t!=='h'&&n.t!=='o'&&Math.hypot(n.x-h.x,n.y-h.y)<=REACH[rad]);
/* neighbours of a lit star; a Wandering star opens everything in its reach */
const nb=id=>{if(TREE[id].t!=='h')return TREE[id].l;const o=sockets().find(o=>o.h.id===id&&o.q.m[0]==='free');return o?[...TREE[id].l,...o.in.map(n=>n.id)]:TREE[id].l};
export const nbOf=nb;
/* the lit star a star hangs on */
export const hangs=id=>TREE[id].l.find(lit)||sockets().find(o=>o.q.m[0]==='free'&&o.in.some(n=>n.id===id))?.h.id;
export const reachable=n=>!lit(n.id)&&!!hangs(n.id);
/* shortest road from the lit sky to a star: [ids], the star last. Keystones are not used as stepping stones. */
export function pathTo(id){if(lit(id))return[];const from={},q=[];for(const n of NODES)if(lit(n.id)){from[n.id]=null;q.push(n.id)}for(let i=0;i<q.length;i++){const c=q[i];if(c===id)break;if(i&&TREE[c].t==='k'&&!lit(c))continue;for(const m of lit(c)?nb(c):TREE[c].l)if(!(m in from)){from[m]=c;q.push(m)}}if(!(id in from))return null;const p=[];let c=id;while(c&&!lit(c)){p.unshift(c);c=from[c]}return p}
export const refundCost=()=>Math.round(10*S.lv*(1+.04*S.lv));
/* everything stays connected without it? */
const holds=skip=>{const seen=new Set([startId()]),q=[startId()];while(q.length)for(const m of nb(q.pop()))if(m!==skip&&!seen.has(m)&&lit(m)){seen.add(m);q.push(m)}return seen};
export const canRefund=id=>S.tree.includes(id)&&holds(id).size===S.tree.length;
let cache=null;const changed=()=>{cache=sk=tch=null;if(G.P)G.P.recalc();save();emit('tree')};
/* the look of an ascendancy: undone before another is chosen (tree_mech.js sets both every tick) */
const plain=()=>{const P=G.P;if(!P)return;P.wel=undefined;if(P.A)P.A.mat.u.uGlow.value.set(0,0,0)};
export function take(ids){for(const id of ids){if(S.pts<1||!reachable(TREE[id]))break;S.pts--;S.tree.push(id)}changed()}
export function refund(id,free){const c=free?0:refundCost();if(S.gold<c||!canRefund(id))return false;S.gold-=c;S.tree.splice(S.tree.indexOf(id),1);S.pts++;delete S.sock[id];changed();return true}
/* ---- fallen stars ---- */
export const inSky=q=>Object.keys(S.sock).find(h=>S.sock[h]===q.id);
/* could this hollow star be emptied without leaving others hanging in the air? */
export function canEmpty(h){const v=S.sock[h];if(!v)return true;S.sock[h]=0;sk=null;const ok=holds().size===S.tree.length+1;S.sock[h]=v;sk=null;return ok}
export function setStar(h,q){if(!canEmpty(h)||q&&inSky(q)&&!canEmpty(inSky(q)))return false;if(q){const o=inSky(q);if(o)delete S.sock[o]}if(q)S.sock[h]=q.id;else delete S.sock[h];changed();return true}
export function crushStar(q){if(inSky(q))return 0;const v=crushGold(q);S.fs.splice(S.fs.indexOf(q),1);S.gold+=v;save();return v}
/* ---- blessings ---- */
export const litIn=F=>F.nodes.filter(n=>lit(n.id)).length;
export const blessed=F=>litIn(F)>=BLESS_N&&S.bless[F.id]!==undefined?BLESS[F.id][S.bless[F.id]]:null;
export const blessOpen=F=>litIn(F)>=BLESS_N&&S.bless[F.id]===undefined;
export const blessCost=()=>refundCost()*3;
export function bless(F,i){if(litIn(F)<BLESS_N||S.bless[F.id]===i)return false;if(S.bless[F.id]!==undefined){const c=blessCost();if(S.gold<c)return false;S.gold-=c}S.bless[F.id]=i;changed();return true}
export function refundAll(){const c=refundCost()*S.tree.length;if(S.gold<c||!S.tree.length)return false;S.gold-=c;S.pts+=S.tree.length;S.tree=[];S.sock={};changed();return true}
/* ascendancy */
export const ascOf=()=>S.asc&&S.asc.id?ASC[S.asc.id]:null;
export const ascPts=()=>ASC_LV.filter(l=>S.lv>=l).length-(S.asc?S.asc.n.length:0);
export const ascLit=id=>!!S.asc&&S.asc.n.includes(id);
export const ascReach=n=>!ascLit(n.id)&&(n.i===0||n.l.some(ascLit));
export function ascend(id){if(S.asc||!ASC[id]||S.lv<ASC_LV[0])return false;S.asc={id,n:[]};changed();return true}
export function ascTake(n){if(ascPts()<1||!ascReach(n))return false;S.asc.n.push(n.id);changed();return true}
export function ascReset(free){const c=free?0:refundCost()*4;if(S.gold<c)return false;S.gold-=c;S.asc=null;plain();changed();return true}
export const ascResetCost=()=>refundCost()*4;
/* ================= stats ================= */
const SCALED={thorns:l=>POW(l)};                          // flat stats that must keep up with the level
/* what the fallen stars do to single stars: {star id: {k: factor, turn:[stat,value], by:[names]}} */
let tch=null;export const touched=()=>{if(tch)return tch;tch={};for(const {q,in:l} of sockets()){const [k,st,v]=q.m;if(k!=='amp'&&k!=='turn'&&k!=='black')continue;for(const n of l){const s=n.t==='s';if(!s&&!(k==='black'&&(n.t==='n'||n.t==='d')))continue;const o=tch[n.id]||(tch[n.id]={k:1,by:[]});o.by.push(q.n);if(k==='turn')o.turn=[st,v];else o.k*=k==='amp'?1+v/100:s?3:0}}return tch};
export const fxOf=n=>{const o={},T=touched()[n.id],f=T?.turn?{[T.turn[0]]:T.turn[1]}:n.fx;for(const k in f){let v=SCALED[k]?f[k]*SCALED[k](S.lv):f[k];if(T)v*=T.k;if(v)o[k]=SCALED[k]||T&&T.k!==1?Math.round(v*10)/10:v}return o};
export function treeStats(){sk=tch=null;const o={mx:{}},add=n=>{const f=fxOf(n);for(const k in f)o[k]=(o[k]||0)+f[k];for(const m in n.mx||{})o.mx[m]=(o.mx[m]||0)+n.mx[m]};add(TREE[startId()]);for(const id of S.tree)if(TREE[id])add(TREE[id]);const A=ascOf();if(A){o.mx['a_'+A.id]=1;for(const n of A.nodes)if(ascLit(n.id))add(n)}
 const plus=(k,v)=>{o[k]=(o[k]||0)+v};for(const {q,in:l} of sockets()){const [k,st,v]=q.m,c=k==='add'?l.filter(n=>n.t==='s'&&lit(n.id)).length:k==='addN'?l.filter(n=>n.t==='n'&&lit(n.id)).length:k==='dark'?l.filter(n=>!lit(n.id)).length:0;if(c)plus(st,v*c);for(const a of q.af)plus(...a)}
 for(const F of FIGS){const B=blessed(F);if(B)add({fx:B.fx,mx:{['c_'+B.id]:1}})}
 return o}
let key='';addSource(()=>{const k=S.lv+S.origin;if(!cache||key!==k){key=k;cache=treeStats()}return cache});
/* loaded saves: drop stars that no longer exist or hang in the air, and give their points back */
function heal(){cache=sk=tch=null;if(!Array.isArray(S.tree))S.tree=[];S.tree=S.tree.map(id=>id==='r1'?'ember':id);if(!S.flags.tree2){S.flags.tree2=1;S.pts+=Math.floor(S.lv/3)}for(const k in S.sock)if(!S.tree.includes(k)||!S.fs.some(q=>q.id===S.sock[k]))delete S.sock[k];const n=S.tree.length;S.tree=[...new Set(S.tree.filter(id=>TREE[id]&&id!==startId()))];const ok=holds();S.tree=S.tree.filter(id=>ok.has(id));S.pts+=n-S.tree.length;if(S.asc&&!ASC[S.asc.id])S.asc=null;if(S.asc)S.asc.n=(S.asc.n||[]).filter(i=>ASC[S.asc.id].nodes.some(n=>n.id===i)).slice(0,ASC_LV.length);told=earned()}
/* say it when the ember has something to offer */
const earned=()=>ASC_LV.filter(l=>S.lv>=l).length;let told=99;
on('levelup',()=>{const n=earned();if(n>told)emit('toast',n===1?'The ember asks what you want to become':'An ascendant point is yours');told=n});
on('state',heal);
export const UNUSED=()=>[...Object.entries(N),...Object.entries(K)].filter(([,v])=>!v.used).map(([k])=>k);
