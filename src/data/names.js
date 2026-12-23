// What the player decides about the sky beyond the way through it. Pure data, effects as rules (rules.js).
//  NAMES[constellation or ''] = names a nameless star (t:'m', one behind the notable of every cluster) can be given. Every name only once in the whole sky.
//     A star of a constellation offers the names of its constellation and the common ones (''); a star of the open sky those of the two nearest constellations and the common ones.
//  PAIRS = notables that answer each other: with both lit, the bond burns too. a, b = refs of the notables in tree.js / clusters in sky.js.
const n=(id,name,icon,fx={},...g)=>({id,n:name,icon,fx,g});
export const NAMES={
 to:[n('stubborn','Stubborn','goat',{dr:4},['on','hurt',6,{armorPct:6},6]),n('walker','The Wall That Walks','walking-turret',{armorPct:10},['conv','armorPct','dmg',20]),n('thorned','Thorned','rose',{thorns:4},['burst','block',{m:1.1,r:3,el:'phys',st:'bleed',gap:.5}]),n('evergreen','Evergreen','pine-tree',{regenPct:.6},['if','still',{regenPct:2}]),n('olddebt','Old Debts','scroll-unfurled',{},['on','hurt',8,{dmg:5},5])],
 sw:[n('blood2','Second Blood','bloody-sword',{bleedP:15},['st','bleed',25,'melee'],['vs','bleed',10]),n('longswing','The Long Swing','saber-slash',{aoe:12,melee:8}),n('finisher','Last Word','quick-slash',{},['burst','finish',{m:1,r:3,el:'phys'}]),n('bone','To the Bone','broken-bone',{lowdmg:20,stagger:15}),n('redtempo','Red Tempo','drum',{},['on','kill',5,{atkSpd:4},5])],
 mw:[n('neverfull','Never Full','stomach',{hunger:18},['conv','hunger','dmg',20]),n('leftover','Leftovers','chicken-leg',{},['get','devour',{cd:4,mp:30}]),n('hotbreath','Hot Breath','dragon-breath',{},['burst','devour',{m:3,r:5,el:'fire',st:'burn'}]),n('share','The Lion\'s Share','lion',{hpPct:6},['on','devour',12,{dmg:12,dr:6},3]),n('brightly','Burning Brightly','burning-eye',{},['if','form',{crit:8,critMul:30}])],
 cr:[n('goldhand','Golden Hand','hand-of-god',{gold:30},['conv','gold','dmg',12]),n('penny','Lucky Penny','coinflip',{mf:20},['vs','big',10]),n('physician','Court Physician','health-potion',{potP:30},['get','potion',{cd:6,mp:30}]),n('jack','Jack of All','card-jack-hearts',{all:9}),n('royal','Royal Guard','guards',{resAll:6},['on','elite',15,{dr:12,dmg:12}])],
 wo:[n('leader','Pack Leader','wolf-head',{minion:16},['per','ally',{atkSpd:3,moveSpd:2},5]),n('moonhowl','Moon Howl','wolf-howl',{},['put','kill','weak',3,5,1]),n('lean','Lean Winter','direwolf',{},['if','alone',{dmg:18}]),n('nighthunt','Night Hunter','paw-print',{moveSpd:4},['on','kill',5,{moveSpd:6,crit:4},3]),n('milkteeth','Milk Teeth','fangs',{},['shot','kill',{n:1,m:1,el:'phys',st:'bleed'}])],
 th:[n('overch','Too Much of It','lightning-storm',{storm:12},['every',5,'bolt',{n:2,m:1.3}]),n('field','Prickling Air','electric',{},['st','shock',30,'any']),n('quickst','Quick Study','brain',{int:10},['on','cast',5,{castSpd:6},4]),n('rain','Rain Collector','raining',{mpPct:12},['get','kill',{mp:4}]),n('follows','Thunder Follows','thunder-struck',{},['bolt','dash',{n:1,m:1.8}])],
 py:[n('arson','Arson','molotov',{fire:12},['st','burn',30,'any']),n('ashcloud','Ash Cloud','dust-cloud',{},['burst','kill',{m:.8,r:3,el:'fire',st:'burn',gap:.3}]),n('white','White Heat','burning-embers',{burnP:25},['vs','burn',12]),n('fireproof','Fireproof','fire-shield',{resFire:20,dr:3},['if','blaze',{dr:8}]),n('bigbang','The Big One','burning-meteor',{aoe:15,area:10})],
 st:[n('deepw','Deep Winter','snowing',{frost:12},['vs','chill',14]),n('frostarm','Coat of Ice','ice-shield',{},['get','hurt',{sh:6},1],['put','hurt','chill',3,4]),n('icewater','Ice Water','water-drop',{cdr:7},['conv','frost','spell',25]),n('thaw','Slow Thaw','melting-ice-cube',{freezeP:20},['st','chill',35,'any']),n('clear','Clear Mind','brain-freeze',{mpPct:10},['if','mana',{cdr:15}])],
 ra:[n('murder','A Murder','raven',{crit:4},['shot','crit',{n:1,m:.7,el:'shadow',gap:.4}]),n('blackf','Black Feather','feather',{},['on','dodge',3,{crit:15}]),n('badnews','Bad News','scroll-quill',{shadow:12},['put','crit','weak',3,2,.5]),n('pickings','Pickings','vulture',{},['vs','low',30]),n('illwind','Ill Wind','wind-slap',{critMul:25},['on','crit',4,{atkSpd:4},4])],
 ha:[n('lightfeet','Light Feet','wingfoot',{moveSpd:5},['conv','moveSpd','dmg',60]),n('gone','Already Gone','hidden',{evade:4},['on','evade',3,{crit:12}]),n('zigzag','Zigzag','lightning-bow',{},['get','dodge',{cd:.7}]),n('nettle','Nettle Tea','teapot',{atkSpd:5,castSpd:5}),n('hareheart','Heart of a Hare','rabbit',{hpPct:5},['if','low',{moveSpd:20,evade:15}])],
 se:[n('double','Double Dose','bubbling-flask',{poisonP:25},['st','poison',30,'any']),n('longill','Long Illness','vile-fluid',{dot:22}),n('bitten','Bites Back','snake-bite',{},['put','hurt','poison',4,3,.5]),n('coldbl','Cold-blooded','snake-totem',{dr:3},['vs','poison',14]),n('feedon','Feeds on It','leeching-worm',{leech:.3},['get','kill',{hp:2}])],
 bo:[n('longshot','The Long Shot','target-arrows',{},['vs','far',24]),n('quiver','Extra Arrow','quiver',{projN:1}),n('bodkin','Bodkin','arrowhead',{pierce:1,proj:12}),n('drawbr','Draw Breath','bow-arrow',{charged:25},['on','charged',4,{proj:20}]),n('returning','Return to Sender','boomerang',{},['shot','finish',{n:2,m:.8,el:'phys'}])],
 hd:[n('pallid','Pallid','skeleton',{raiseHp:25,minion:12}),n('onemore','One More','raise-zombie',{raiseN:1}),n('goods','Grave Goods','grave-flowers',{},['get','elite',{hp:20,cd:5}]),n('bonedust','Bone Dust','crossed-bones',{shadow:12},['put','kill','weak',3,4,1]),n('vigil','Vigil','candles',{},['per','ally',{dr:2,regenPct:.2},6])],
 wh:[n('sparehand','Spare Hand','metal-hand',{rigN:1}),n('grease','Grease','oil-can',{rigT:20,cdr:6}),n('pressure','Under Pressure','thermometer-hot',{area:12},['burst','charged',{m:1.6,r:3.5,el:'fire'}]),n('ironclad','Ironclad','metal-scales',{armorPct:14,stagger:14}),n('overtuned','Overtuned','cog',{rigP:24})],
 hg:[n('haste','In a Hurry','fast-forward-button',{cdr:12}),n('longday','A Long Day','sun',{formT:18,blazeT:18}),n('eleventh','Eleventh Hour','heavy-timer',{},['if','low',{cdr:50,dmg:20}]),n('again','Again','clockwise-rotation',{},['get','finish',{cd:.6}]),n('slowworld','Slow World','snail',{},['put','crit','slow',3,2.5,.5],['vs','slow',12])],
 sc:[n('fairshare','Fair Share','shaking-hands',{},['conv','attack','spell',30],['conv','spell','attack',30]),n('evenly','Evenly','weight-scale',{all:8}),n('heavyp','Heavy Purse','shiny-purse',{hpPct:4},['conv','mpPct','hpPct',60]),n('thick','Thick and Thin','two-shadows',{},['if','full',{dmg:16}],['if','low',{dr:12}]),n('tradew','Trade Wind','windsock',{moveSpd:2},['conv','moveSpd','atkSpd',70])],
 '':[n('courage','Courage','swords-emblem',{dmg:9}),n('comfort','Comfort','heart-plus',{hpPct:9}),n('calm','Calm','meditation',{cdr:8}),n('spite','Spite','angry-eyes',{},['vs','near',16]),n('mercy','Mercy','healing',{regenPct:.8}),n('hurry','Hurry','sprint',{moveSpd:6,atkSpd:4}),n('hope','Hope','sunrise',{},['get','low',{hp:25},30]),n('wrath','Wrath','flame',{},['if','blaze',{dmg:18}]),n('envy','Envy','heart-tower',{},['vs','full',35]),n('thrift','Thrift','piggy-bank',{mpCost:-12}),n('cunning','Cunning','fox-head',{crit:4}),n('wonder','Wonder','spyglass',{xpPct:8,mf:12})]};
export const NAME={};for(const k in NAMES)for(const o of NAMES[k])NAME[o.id]=o;
const p=(id,a,b,name,icon,fx={},...g)=>({id,a,b,n:name,icon,fx,g});
export const PAIRS=[
 p('storm3','third','sky','Third Time the Storm','lightning-branches',{},['bolt','finish',{n:1,m:1.8}]),
 p('fever','kindle','contag','Burning Fever','thermometer-hot',{},['vs','burn',16],['vs','poison',16]),
 p('roses','briar','wound','Rose Garden','rose',{bleedP:20},['burst','hurt',{m:1.5,r:3.5,el:'phys',st:'bleed',gap:1}]),
 p('hail','icicle','volley','Hail','ice-spear',{},['shot','dodge',{n:4,m:.9,el:'frost',st:'chill'}]),
 p('kiss','omen','finger','Kiss of Death','death-skull',{crit:5,minion:30}),
 p('gap','slip','wake','Through the Gap','running-ninja',{},['on','dash',3,{attack:50}]),
 p('scorched','live','walk','Scorched Sky','fire-tail',{},['if','run',{fire:28,storm:28}]),
 p('proc2','proc','candles','Procession of Lights','candle-light',{},['every',3,'shot',{n:3,m:.8,el:'fire',st:'burn'}]),
 p('compound','purse','interest','Compound Interest','gold-stack',{hpPct:8,gold:25},['conv','gold','dmg',18]),
 p('nottoday','rampart','rewind','Not Today','shield-reflect',{dr:4},['get','low',{sh:40},30]),
 p('firstlast','exec','cut','First and Last','duality-mask',{},['vs','full',32],['vs','low',32]),
 p('watch','far','lateh','The Long Watch','watchtower',{charged:25},['vs','far',18]),
 p('frozenl','deep','stat','Frozen Lightning','lightning-frequency',{},['vs','chill',16],['vs','shock',16]),
 p('powderfl','powder','star','Powder and Flame','bright-explosion',{},['burst','kill',{m:1.4,r:3.5,el:'fire',st:'burn',gap:.6}]),
 p('crowd','gift','crows','A Knife in the Crowd','daggers',{},['shot','dodge',{n:4,m:.9,el:'shadow'}]),
 p('badmeat','messy','venom','Bad Meat','meat-hook',{},['burst','devour',{m:4,r:6,el:'poison',st:'poison'}]),
 p('timing','riposte','early','Perfect Timing','stopwatch',{},['get','counter',{cd:2,sh:12}],['on','counter',5,{dmg:30}]),
 p('loose','coin','spares','Loose Parts','screw',{mf:25,rigP:25},['get','elite',{cd:4,sh:15}]),
 p('current2','fork','reply','Cold Current','frozen-orb',{cdr:8},['get','cast',{mp:6}]),
 p('deadwolf','pack','grip','Dead Wolves','animal-skull',{minion:32,raiseN:1}),
 p('hailnails','flywheel','needle','A Hail of Nails','coiled-nail',{atkSpd:10,pierce:1,proj:15}),
 p('nightmare','dread','van','Nightmare','terror',{},['put','kill','fear',1.5,5,3],['put','kill','weak',4,5,3]),
 p('sharedbl','leech','shared','Shared Blood','heart-drop',{leech:.8},['per','ally',{regenPct:.35,dmg:3},5]),
 p('perpet','axle','blur','Never Stops','clockwork',{},['if','run',{cdr:26,atkSpd:12}]),
 p('evening','overtime','fuse','Endless Evening','sunset',{formT:35},['if','form',{dmg:18}]),
 p('steel','measure','back','Spell and Steel','spell-book',{},['on','cast',5,{attack:32}],['on','charged',5,{spell:32}]),
 p('straw','tip','toll','The Last Straw','cracked-shield',{stagger:35},['on','broke',8,{dmg:32}]),
 p('stonecl','slow','stillness','The Stone Clock','stone-tower',{},['if','still',{dmg:24,dr:12}]),
 p('robber','finder','ferry','Grave Robber','robber-hand',{mf:30,gold:40},['get','elite',{hp:18}]),
 p('court','crown','meal','A Full House','team-upgrade',{},['per','ally',{dmg:5,atkSpd:3},6])];
