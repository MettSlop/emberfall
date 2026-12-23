// The deciding stars of the night sky: dark stars (a gift with a price), hollow stars (sockets for fallen stars), and the blessings of the twelve constellations.
// Content only. The rules that use it are in tree.js, the mechanics of the blessings (c_*) at the end of tree_mech.js, the screen in ui/tree.js.
//  DARK[constellation]  = [x,y,'link link',name,icon,{stats},words]   (x, y and links are old: sky.js places them)
//  hollow stars stand where sky.js says (HOLLOWAT): each joins two or three constellations, a new way through the sky
//  BLESS[constellation] = three of {id,n,icon,d,fx}          light BLESS_N stars of a constellation, then choose one
//  fallen star (loot)   = {id,r:1..4,rad:0..2,m:[kind,stat,value],af:[[stat,value]],n:name}   see KINDS
import {S} from '../core/state.js';
import {R,RI,chance,pick} from '../core/util.js';
export const DARK={
 to:[-1110,-242,'to8 to7','Grave Weight','stone-tower',{armorPct:50,dr:10,moveSpd:-12},'Nothing moves you. That includes you.'],
 sw:[-1134,446,'sw10 sw12','Bare Chest','muscular-torso',{melee:48,armorPct:-40},'Armour is for people who expect to be hit.'],
 mw:[284,-654,'mw4 mw3','Starving','stomach',{hunger:70,formD:25,hpPct:-12},'It eats more. Some of it is you.'],
 cr:[200,-1986,'cr8 cr10','Golden Idol','gold-stack',{gold:80,mf:40,dmg:-12},'Rich people have others to hit things for them.'],
 wo:[-774,-1540,'wo3 wo2','Runt of the Pack','wolf-howl',{minion:75,dmg:-16},'Let them bite. You point.'],
 th:[562,-1156,'th4 th8','Overcharge','lightning-storm',{storm:45,castSpd:10,mpCost:35},'More of everything. Above all, more Mana.'],
 py:[826,-122,'py0 py14','Burning Blood','bleeding-heart',{fire:45,burnP:35,hpPct:-14},'You run hot. It shows on your skin.'],
 st:[778,230,'st13 st9','Frozen Heart','heart-stake',{frost:45,freezeP:35,atkSpd:-10,castSpd:-10},'Slow and certain, like the ice on a lake.'],
 ra:[-256,882,'ra4 ra5','Blind Luck','blindfold',{critMul:65,hpPct:-15},'Do not look. It only ruins it.'],
 ha:[1138,1456,'ha7 ha9','Never Still','wingfoot',{moveSpd:14,evade:10,armorPct:-40},'What cannot be caught needs no shell.'],
 se:[200,1290,'se0 se1','Slow Rot','dead-head',{dot:50,poisonP:30,atkSpd:-12},'Why hurry. They are already dying.'],
 bo:[-726,1372,'bo12 bo7','Glass Arrow','broken-arrow',{proj:42,ammo:1,hpPct:-14},'Sharp, clear, and no use at all up close.'],
 hd:[0,0,'','Grave Tithe','hasty-grave',{minion:55,raiseHp:40,hpPct:-16},'They get up. You feel a little of it each time.'],
 wh:[0,0,'','Loose Screw','ancient-screw',{area:32,rigP:40,dr:-10},'It holds. Mostly. Stand further back.'],
 hg:[0,0,'','Stolen Hours','time-trap',{cdr:32,castSpd:10,mpPct:-20},'Somebody else will be missing them.'],
 sc:[0,0,'','False Weight','kitchen-scale',{dmg:32,resAll:-20,armorPct:-20},'A thumb on the scale. Yours, for once.']};
/* ================= blessings ================= */
export const BLESS_N=12;
const b=(id,n,icon,d,fx={})=>({id,n,icon,d,fx}),bg=(id,n,icon,fx,...g)=>({id,n,icon,fx,g});   // bg: effect as rules (rules.js)
export const BLESS={
 hd:[bg('company','Never Alone','haunting',{minion:25},['per','ally',{dmg:4,dr:2},6]),bg('harvest','Harvest','scythe',{},['get','kill',{hp:2,mp:4}]),bg('restless','Restless Ground','graveyard',{},['every',5,'burst',{m:2.2,r:5,el:'shadow',st:'weak'}])],
 wh:[b('works','The Works','clockwork','Room for one more machine, and all of them hit harder.',{rigN:1,rigP:25}),bg('boiler','The Boiler','boiling-bubbles',{area:12},['burst','cast',{m:1.3,r:3.5,el:'fire',st:'burn',gap:2.5}]),bg('plate','Iron Hide','breastplate',{armorPct:25},['on','hurt',4,{dmg:6},5])],
 hg:[bg('highnoon','High Noon','sun',{},['every',10,'bolt',{n:5,m:2.2}]),bg('slowh','Slow Hours','snail',{},['put','cast','slow',3,6,1],['vs','slow',20]),bg('second2','Second Try','backward-time',{cdr:10},['get','perfect',{cd:3}])],
 sc:[bg('both','Both Hands','swords-emblem',{attack:15,spell:15},['on','cast',5,{attack:25}],['on','finish',5,{spell:25}]),bg('mirror','The Mirror','mirror-mirror',{armorPct:10},['conv','armorPct','spell',40],['conv','armorPct','attack',40]),bg('trade','A Fair Trade','shaking-hands',{hpPct:8},['get','hurt',{mp:12,cd:.6},.5])],
 to:[b('shell','Shellback','turtle','Every 8 seconds the next hit against you does nothing at all.'),b('slide','Landslide','falling-rocks','Every dodge ends in a quake: 200% damage within 3.5 metres.'),b('growth','Old Growth','oak','Stand still and you regain 2.5% of your Life a second.',{hpPct:18})],
 sw:[b('duel','Duellist','duel','While exactly one foe is within 7 metres you deal 30% more damage.'),b('rhythm','Red Rhythm','drum','Each kill makes your weapon strikes 5% faster for 6 seconds, up to 40%.'),b('second','Second Edge','spinning-sword','Every fourth weapon strike also cuts everything around you for 180% damage.')],
 mw:[b('feast','Fire Feast','burning-meteor','While your class power burns every kill bursts for 160% fire damage within 3 metres.',{formT:25}),b('stomach','Second Stomach','stomach','Devouring a foe also shields you for 30% of your Life.'),b('bite','Bite Back','sharp-lips','Whoever strikes you is bitten back for 110% damage and Bleeds. Devour heals you completely.')],
 cr:[b('wealth','Old Money','gold-bar','You deal 1% more damage for every 1,500 gold you carry, up to 30%.',{gold:25}),b('guard','Bodyguard','guards','No single hit can take more than a quarter of your Life.'),b('collect','Collector','chest','Slain elites have a 40% chance to leave a Rare item or better.')],
 wo:[b('litter','The Litter','wolf-head','Every kill calls a fighting wisp for 10 seconds, up to three.'),b('scent','Scent of Blood','bloody-stash','After a kill you deal 18% more damage and move 15% faster for 4 seconds.'),b('old','Old Wolf','wolf-trap','When your Life runs low, foes within 7 metres flee and you heal a quarter of your Life. Once every 45 seconds.')],
 th:[b('wings','Static Wings','feathered-wing','Every 9 metres you walk, lightning strikes the nearest foe for 170% damage.'),b('cast','Overcast','lightning-storm','Every third skill you use calls a great bolt: 260% storm damage within 2.5 metres.'),b('full','Full Clouds','raining','While your Mana is above 70% you deal 25% more damage.',{mpPct:15})],
 py:[b('draft','Backdraft','fire-ray','Burning foes explode when they die: 150% fire damage within 3 metres.'),b('first','First Spark','matchbox','Your first hit on every foe deals double damage and sets it Burning.'),b('falling','Falling Ash','meteor-impact','Every 5 seconds of battle a star falls on a foe near you: 240% fire damage.')],
 st:[b('step','Frost Step','boot-prints','Every dodge leaves a ring of cold: 90% frost damage and chill within 3.5 metres.'),b('hoar','Hoarfrost','frozen-body','Chilled and frozen foes take 22% more damage from you.'),b('lake','Still Lake','frozen-block','Hits that would take less than 5% of your Life do nothing.')],
 ra:[b('seventh','The Seventh','crystal-ball','Every seventh hit is critical and hits 70% harder.'),b('cloak','Feather Cloak','cape','Critical hits shield you for 3% of your Life. Twice a second at most.'),b('hours','Thief of Hours','hourglass','Critical hits take 0.4 seconds off all your cooldowns. Three times a second at most.')],
 ha:[b('spring','Coiled Spring','spring','Your next hit after a dodge deals 90% more damage.'),b('leap','One Leap More','jump-across','You can dodge one more time in a row.',{dodgeN:1,moveSpd:4}),b('breeze','Breeze','windy-stripes','While you run you take 22% less damage.')],
 se:[b('gland','Venom Glands','poison-gas','Poisoned foes take 20% more damage from your hits.'),b('shed','Shed Skin','snake-bite','Every 12 seconds you shake off everything harmful and heal 12% of your Life.'),b('tongue','Long Tongue','snake-tongue','Poisoned or Bleeding foes heal you for 5% of your Life when they die.')],
 bo:[b('quiver','Deep Quiver','quiver','Two more shots for every ranged weapon.',{ammo:2,attack:15}),b('long','Long Shot','bowman','Foes more than 6 metres away take 30% more damage from you.'),b('stray','Stray Arrow','target-arrows','Every kill looses an arrow that hunts for 130% damage.')]};
/* ================= fallen stars ================= */
export const REACH=[260,330,420],REACHN=['Small','Wide','Vast'];
export const FMAX=30;
/* what a fallen star can do to the stars around it. stats: value at level 40 and above, a fresh hero finds 60% of it */
const EACH={dmg:3,hpPct:2,armorPct:4,crit:1,critMul:5,fire:4.5,frost:4.5,storm:4.5,shadow:4.5,poison:4.5,minion:6,mpPct:3,cdr:1.4,atkSpd:1.4,castSpd:1.6,dot:4.5,spell:4,attack:4},DEC={crit:1,cdr:1,atkSpd:1,castSpd:1,leech:1,regenPct:1,dmg:1,hpPct:1};
const WORD={dmg:'Ruin',hpPct:'the Heart',armorPct:'Stone',crit:'the Eye',critMul:'the Knife',fire:'Embers',frost:'Winter',storm:'Thunder',shadow:'Night',poison:'Venom',minion:'the Pack',mpPct:'Deep Water',cdr:'Hours',atkSpd:'Haste',castSpd:'Whispers',dot:'Rot',spell:'Ink',attack:'Steel'};
/* there are many more stars in reach than there used to be */
export const SHRINK={add:.5,dark:.3,turn:.5,addN:.8};
export const KINDS={                                       // [weight, name, factor on EACH, words]
 add:[4,'Kindly',1,(l)=>`Every small star you lit in reach also gives ${l}`],
 addN:[3,'Proud',2.6,(l)=>`Every notable you lit in reach also gives ${l}`],
 turn:[3,'Jealous',4,(l)=>`Every small star in reach gives ${l} instead of its own gift`],
 dark:[3,'Lonely',.9,(l)=>`Every star in reach that you leave dark gives ${l}`],
 amp:[3,'Burning',0,(l,v)=>`Small stars in reach give ${v}% more`],
 free:[1,'Wandering',0,()=>'You may light any star in reach without a path to it'],
 black:[0,'',0,()=>'Small stars in reach give three times as much. Notables in reach give no stats']};
const AF={dmg:7,hpPct:6,mpPct:8,resAll:6,cdr:4,moveSpd:3,crit:3,critMul:11,evade:3,dr:2.5,hunger:12,area:9,atkSpd:4,castSpd:5,armorPct:10,leech:.5,regenPct:.4,gold:12,mf:9};
export const UNIQ={
 lode:{n:'The Lodestar',rad:2,m:['free'],af:[['all',6]],d:'Every road leads to it. Every road also starts there.'},
 black:{n:'The Black Sun',rad:1,m:['black'],af:[['hpPct',-8]],d:'It gives light only to those who asked for little.'},
 worm:{n:'Wormwood',rad:2,m:['dark','dmg',1],af:[['mpPct',-10]],d:'Leave the sky alone and it will love you for it.'},
 crown:{n:"The Old King's Eye",rad:1,m:['addN','all',7],af:[['dr',4]],d:'He counted his great deeds, never the small ones.'}};
const rnd=(v,k)=>{const p=DEC[k]?10:1;return Math.max(1/p,Math.round(v*p)/p)};
/* o: {lv, min rarity, uniq chance} */
export function genStar({lv=S.lv,min=1,uq=.02}={}){const id=(S.fsN=(S.fsN||0)+1);if(chance(uq)){const has=S.fs.map(q=>q.u),l=Object.keys(UNIQ).filter(k=>!has.includes(k));if(l.length){const k=pick(l),U=UNIQ[k];return{id,r:4,u:k,rad:U.rad,m:[...U.m],af:U.af.map(a=>[...a]),n:U.n}}}
 const x=Math.random(),r=Math.max(min,x<.56?1:x<.88?2:3),q=.6+.4*Math.min(1,lv/40),pool=[];for(const k in KINDS)for(let i=KINDS[k][0]*(k==='free'?r-1:1);i-->0;)pool.push(k);const kind=pick(pool),K=KINDS[kind],st=pick(Object.keys(EACH)),v=kind==='amp'?RI(45,75)+r*12:K[2]?Math.max(.1,Math.round(EACH[st]*K[2]*(SHRINK[kind]||1)*q*R(.85,1.15)*(1+.12*(r-1))*10)/10):0,af=[],ks=Object.keys(AF);
 for(let i=[0,1,2,3][r];i--;){const a=ks.splice(RI(0,ks.length-1),1)[0];af.push([a,rnd(AF[a]*q*R(.8,1.2),a)])}
 return{id,r,rad:kind==='free'?RI(0,1):RI(0,2),m:K[2]?[kind,st,v]:[kind,'',v],af,n:K[1]+' Star of '+(K[2]?WORD[st]:kind==='amp'?'Embers':'Roads')}}
/* words of a fallen star; line = statLine from ui/item.js */
export const starText=(q,line)=>[KINDS[q.m[0]][3](q.m[1]?line(q.m[1],q.m[2]):'',q.m[2]),...q.af.map(a=>line(...a))];
export const crushGold=q=>Math.round((30+S.lv*9)*[0,1,2.5,6,14][q.r]);
