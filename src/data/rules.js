// Effects written in plain data. One rule makes both the text (here) and the mechanic (tree_mech.js, `build`), so they always agree. Used by clusters (sky.js), names and pairs (names.js), blessings (stars.js).
//  ['vs',cond,%]                          more damage to foes that ...            ['st',status,chance,tag]       hits have a chance to cause a status
//  ['if',cond,{stats}]                    stats while ...                         ['per',what,{stats},max]       stats for every ...
//  ['on',event,seconds,{stats},max]       stats after ..., stacking               ['conv',stat,stat,%]           part of one stat counts as another too
//  ['get',event,{hp,mp,sh,cd,hunger},gap] gives something back
//  ['burst',event,{m,r,el,st,gap}]        a blast (m 1 = 100%)                    ['shot',event,{n,m,el,st,gap}] homing sparks
//  ['bolt',event,{n,m,gap}]               lightning                               ['every',seconds,'burst'|'shot'|'bolt',{...}]  the same every few seconds of battle
//  ['put',event,status,seconds,radius,gap] a status on every foe around
import {STAT} from '../sim/stats.js';
const COND={burn:'Burning',chill:'Chilled',shock:'Shocked',poison:'Poisoned',bleed:'Bleeding',stun:'Stunned or Frozen',slow:'Slowed',weak:'Weakened'},VS={low:'foes below 35% Life',full:'foes at full Life',big:'elites and bosses',far:'foes more than 6 metres away',near:'foes within 3 metres'};
const IF={low:'Below half Life',full:'Above 90% Life',mana:'Above 70% Mana',still:'While you stand still',run:'While you run',crowd:'With three or more foes within 5 metres',alone:'With exactly one foe within 8 metres',ally:'While an ally fights beside you',shield:'While a shield protects you',form:'While your class power burns',hungry:'Above 70 Hunger',calm:'With no foe within 12 metres',blaze:'While you are ablaze'};
const ON={kill:'a kill',crit:'a critical hit',dodge:'a dodge',perfect:'a perfect dodge',block:'a block',evade:'an evaded hit',hurt:'being struck',cast:'using a skill',potion:'a potion',devour:'a Devour',broke:'breaking a foe',elite:'slaying an elite or boss',counter:'a counter',charged:'a charged strike',dash:'a strike out of a dodge',blaze:'your Blaze grows brighter',finish:'the last blow of a combo',form:'unleashing your class power',low:'falling below 35% Life'};
/* the event as subject: words, singular? */
const EACH={kill:['Kills'],crit:['Critical hits'],dodge:['Dodges'],perfect:['Perfect dodges'],block:['Blocks'],evade:['Evaded hits'],hurt:['Being struck',1],cast:['Skills'],potion:['Potions'],devour:['Devouring a foe',1],broke:['Breaking a foe',1],elite:['Slain elites and bosses'],counter:['Counters'],charged:['Charged strikes'],dash:['Strikes out of a dodge'],blaze:['A Blaze that grows brighter',1],finish:['The last blow of every combo',1],form:['Unleashing your class power',1],low:['Falling below 35% Life',1]};
const BY={melee:'Melee hits',attack:'Weapon attacks',proj:'Projectiles',any:'Your hits'},CAUSE={bleed:'cause Bleeding',poison:'Poison',shock:'Shock',chill:'Chill',burn:'cause Burning'};
const PER={burn:'Burning foe near you',poison:'Poisoned foe near you',chill:'Chilled foe near you',shock:'Shocked foe near you',bleed:'Bleeding foe near you',foe:'foe within 6 metres',ally:'ally at your side',cd:'skill that is recovering',miss:'tenth of your Life that is missing',blaze:'step of your Blaze',leg:'Legendary you wear'};
const ELW={fire:'fire',frost:'frost',storm:'storm',shadow:'shadow',poison:'poison',phys:'physical'},BIT={fire:'spark',storm:'spark',frost:'shard of ice',shadow:'shadow',poison:'dart',phys:'blade'};
const VERB={stun:['stun','stuns'],slow:['Slow','Slows'],weak:['Weaken','Weakens'],chill:['Chill','Chills'],fear:['frighten','frightens'],poison:['Poison','Poisons']};
const low=k=>{const [l,u]=STAT[k]||[k];return[(u||''),/^(Life|Mana|Strength|Intellect|Agility|Vitality|Armour)\b/.test(l)?l:l[0].toLowerCase()+l.slice(1)]},list=l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l.at(-1):l[0];
export const statWords=o=>list(Object.entries(o).map(([k,v])=>(v<0||k==='dr'||k==='leech'||k==='regenPct'?'':'+')+v+low(k)[0]+' '+low(k)[1]));
const pct=m=>Math.round(m*100)+'%',num=['no','one','two','three','four','five','six','seven','eight'],gapT=g=>!g||g<.9?'':g===1?' Once a second at most.':` Once every ${g} seconds at most.`;
const blast=o=>`${pct(o.m)} ${ELW[o.el]} damage within ${o.r} metres`+(o.st?`, leaving foes ${COND[o.st]}`:''),bits=o=>`${num[o.n]} ${o.n>1?BIT[o.el].replace(/^(\w+)/,'$1s'):BIT[o.el]}`,MORE={burn:'and Burning',bleed:'and Bleeding',poison:'and Poison',chill:'and Chill',shock:'and Shock'};
const attr=k=>k==='str'||k==='int'||k==='agi'||k==='vit',of=k=>(attr(k)?'':'bonus ')+low(k)[1];
const say=g=>{const [t,a,b,c,d,e]=g,E=EACH[a],s=E&&E[1];
 if(t==='vs')return`You deal ${b}% more damage to ${COND[a]?COND[a]+' foes':VS[a]}.`;
 if(t==='if')return`${IF[a]}: ${statWords(b)}.`;
 if(t==='on')return`${statWords(c)} for ${b} seconds after ${ON[a]}${d?`, stacking up to ${d} times`:''}.`;
 if(t==='st')return`${BY[c]} have a ${b}% chance to ${CAUSE[a]}.`;
 if(t==='per')return`${statWords(b)} for every ${PER[a]}, up to ${c} times.`;
 if(t==='conv')return`${c}% of your ${of(a)} also counts as ${of(b)}.`;
 if(t==='burst')return`${E[0]} ${s?'sets':'set'} off a blast: ${blast(b)}.`+gapT(b.gap);
 if(t==='shot')return`${E[0]} ${s?'sends':'send'} out ${bits(b)}: ${pct(b.m)} ${ELW[b.el]} damage${b.n>1?' each':''}${b.st?', '+MORE[b.st]:''}.`+gapT(b.gap);
 if(t==='bolt')return`${E[0]} ${s?'calls':'call'} down ${b.n>1?num[b.n]+' bolts':'a bolt'} of lightning: ${pct(b.m)} storm damage${b.n>1?' each':''}.`+gapT(b.gap);
 if(t==='every')return`Every ${a} seconds of battle `+(b==='burst'?`a blast goes off around you: ${blast(c)}.`:b==='shot'?`${bits(c)} ${c.n>1?'fly':'flies'} at your foes: ${pct(c.m)} ${ELW[c.el]} damage${c.n>1?' each':''}${c.st?', '+MORE[c.st]:''}.`:`lightning strikes ${c.n>1?num[c.n]+' foes':'a foe'} near you: ${pct(c.m)} storm damage${c.n>1?' each':''}.`);
 if(t==='put')return`${E[0]} ${VERB[b][s?1:0]} foes within ${d} metres for ${c} seconds.`+gapT(e);
 return`${E[0]} ${s?'gives':'give'} back ${list(Object.entries(b).map(([k,v])=>k==='hp'?v+'% of your Life':k==='mp'?v+' Mana':k==='sh'?`a shield worth ${v}% of your Life`:k==='cd'?v+' seconds of every cooldown':v+' Hunger'))}.`+gapT(c)};
export const said=g=>(g||[]).map(say).map(s=>s[0].toUpperCase()+s.slice(1)).join(' ');
