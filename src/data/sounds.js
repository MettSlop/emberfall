// The sound bank and the score. SFX is written by tools/audio/bank.py; the rest is kept by hand.
// New sound: add a recipe in tools/audio/sfx.py, or an ALIAS here. Unknown names still find something close (FALL).
// SFX: f files in assets/snd, g gain, gap min seconds between two, v pitch variance, r rate, k 1 = in D, follows the key of the music, duck 1|2 = music steps back, pr priority
/*BANK*/
export const SFX={
 swing:{f:['swing1','swing2','swing3'],g:.42,gap:.06,v:.2},swingBig:{f:['swingBig1','swingBig2','swingBig3'],g:.6,gap:.06,v:.14},
 swing_dagger:{f:['swing_dagger1','swing_dagger2','swing_dagger3'],g:.42,gap:.05,v:.2},swing_axe:{f:['swing_axe1','swing_axe2'],g:.52,gap:.06},
 swing_hammer:{f:['swing_hammer1','swing_hammer2'],g:.62,gap:.06},swing_spear:{f:['swing_spear1','swing_spear2'],g:.45,gap:.05},hit:{f:['hit1','hit2','hit3','hit4'],g:.62,gap:.035,v:.16},
 hit_sword:{f:['hit_sword1','hit_sword2','hit_sword3'],g:.62,gap:.035,v:.16},hit_axe:{f:['hit_axe1','hit_axe2'],g:.7,gap:.04},hit_hammer:{f:['hit_hammer1','hit_hammer2'],g:.75,gap:.04},
 hit_arrow:{f:['hit_arrow1','hit_arrow2'],g:.58,gap:.035},hit_blunt:{f:['hit_blunt1','hit_blunt2'],g:.66,gap:.035},hitBig:{f:['hitBig1','hitBig2'],g:.8,gap:.05},
 crit:{f:['crit1','crit2','crit3'],g:.8,gap:.05,v:.1,pr:2},hitSpell:{f:['hitSpell1','hitSpell2','hitSpell3'],g:.52,gap:.035,v:.18},hit_fire:{f:['hit_fire1','hit_fire2'],g:.58,gap:.035},
 hit_frost:{f:['hit_frost1','hit_frost2'],g:.52,gap:.035},hit_storm:{f:['hit_storm1','hit_storm2'],g:.5,gap:.035},hit_shadow:{f:['hit_shadow1','hit_shadow2'],g:.6,gap:.035},
 hit_poison:{f:['hit_poison1','hit_poison2'],g:.55,gap:.035},hit_holy:{f:['hit_holy1','hit_holy2'],g:.55,gap:.035},hit_blood:{f:['hit_blood1','hit_blood2'],g:.6,gap:.035},
 clang:{f:['clang1','clang2','clang3'],g:.55,gap:.06,v:.12},block:{f:['block1','block2'],g:.62,gap:.05,v:.12},parry:{f:['parry1','parry2'],g:.65,pr:2},bow:{f:['bow1','bow2'],g:.55,gap:.05},
 draw:{f:['draw'],g:.3},throw:{f:['throw1','throw2'],g:.45},windup:{f:['windup1','windup2'],g:.34,gap:.12},windupBig:{f:['windupBig'],g:.5,gap:.15},
 charge:{f:['charge1','charge2'],g:.55,gap:.2},dodge:{f:['dodge1','dodge2'],g:.42,gap:.1},perfect:{f:['perfect'],g:.6,gap:.4,v:0,k:1,pr:2},
 hurt:{f:['hurt1','hurt2','hurt3'],g:.72,gap:.12,v:.1,pr:2},break:{f:['break1','break2'],g:.72,gap:.1,pr:2},falter:{f:['falter'],g:.62,gap:.15,v:0,k:1,pr:2},stun:{f:['stun'],g:.45},
 cast:{f:['cast1','cast2'],g:.42,gap:.08},cast_fire:{f:['cast_fire1','cast_fire2','cast_fire3'],g:.56,gap:.08,v:.12},cast_ember:{f:['cast_ember1','cast_ember2'],g:.58,gap:.08},
 cast_frost:{f:['cast_frost1','cast_frost2','cast_frost3'],g:.48,gap:.08,v:.12},cast_storm:{f:['cast_storm1','cast_storm2','cast_storm3'],g:.5,gap:.08,v:.12},
 cast_shadow:{f:['cast_shadow1','cast_shadow2','cast_shadow3'],g:.56,gap:.08,v:.1},cast_poison:{f:['cast_poison1','cast_poison2'],g:.52,gap:.08},
 cast_holy:{f:['cast_holy1','cast_holy2'],g:.5,gap:.1,v:0,k:1},cast_blood:{f:['cast_blood1','cast_blood2'],g:.56,gap:.08},cast_phys:{f:['cast_phys1','cast_phys2'],g:.5,gap:.08},
 cast_nature:{f:['cast_nature1','cast_nature2'],g:.48,gap:.08},castBig:{f:['castBig'],g:.66,gap:.15,v:0,k:1,pr:2},zap:{f:['zap1','zap2','zap3'],g:.42,gap:.05,v:.2},
 thunder:{f:['thunder1','thunder2'],g:.75,gap:.12,pr:2},freeze:{f:['freeze1','freeze2'],g:.58,gap:.1,v:.1},shatter:{f:['shatter1','shatter2','shatter3'],g:.68,gap:.07,v:.12,pr:2},
 boom:{f:['boom1','boom2','boom3'],g:.74,gap:.07,v:.14,pr:2},boomBig:{f:['boomBig'],g:.9,gap:.15,duck:1,pr:3},slam:{f:['slam1','slam2','slam3'],g:.78,gap:.08,v:.12,pr:2},
 quake:{f:['quake'],g:.8,gap:.2,pr:2},summon:{f:['summon1','summon2'],g:.6,gap:.15,v:0,k:1},teleport:{f:['teleport1','teleport2'],g:.5},buff:{f:['buff'],g:.48,v:0,k:1},
 debuff:{f:['debuff'],g:.48,v:0,k:1},heal:{f:['heal'],g:.45,v:0,k:1},shield:{f:['shield'],g:.48,v:0,k:1},burn:{f:['burn'],g:.3,gap:.2},devour0:{f:['devour0'],g:.72,gap:.2,v:0,k:1,pr:3},
 devour:{f:['devour'],g:.95,gap:.2,v:0,k:1,duck:1,pr:3},form:{f:['form'],g:1,gap:1,v:0,k:1,duck:2,pr:3},formReady:{f:['formReady'],g:.62,v:0,k:1,pr:3},formEnd:{f:['formEnd'],g:.55,v:0,k:1},
 levelup:{f:['levelup'],g:.8,gap:.6,v:0,k:1,duck:1,pr:3},drop:{f:['drop1','drop2'],g:.36,gap:.06},dropR:{f:['dropR'],g:.5,gap:.08,v:0,k:1,pr:2},dropE:{f:['dropE'],g:.6,v:0,k:1,pr:3},
 dropU:{f:['dropU'],g:.92,v:0,k:1,duck:2,pr:3},coin:{f:['coin1','coin2','coin3','coin4'],g:.34,gap:.05,v:.16},coins:{f:['coins'],g:.42},gem:{f:['gem1','gem2'],g:.38,gap:.06,v:0,k:1},
 pickup:{f:['pickup1','pickup2'],g:.46,gap:.06,v:0,k:1},potion0:{f:['potion0'],g:.42},potion:{f:['potion'],g:.55,v:0,k:1,pr:2},chest:{f:['chest'],g:.62,v:0,k:1,pr:2},
 chestRich:{f:['chestRich'],g:.7,v:0,k:1,pr:3},crate:{f:['crate1','crate2','crate3'],g:.58,gap:.06},gate:{f:['gate'],g:.7,pr:2},gateOpen:{f:['gateOpen'],g:.7,v:0,k:1,pr:3},
 unseal:{f:['unseal'],g:.66,v:0,k:1,pr:2},seal:{f:['seal'],g:.72,pr:2},rest:{f:['rest'],g:.6,v:0,k:1,pr:2},lever:{f:['lever'],g:.5},door:{f:['door'],g:.5},
 portal:{f:['portal'],g:.55,v:0,k:1,pr:2},alert:{f:['alert1','alert2','alert3'],g:.42,gap:.2,v:.2},alert_wolf:{f:['alert_wolf1','alert_wolf2'],g:.45,gap:.2},
 alert_bone:{f:['alert_bone1','alert_bone2'],g:.42,gap:.2},alert_ghost:{f:['alert_ghost1','alert_ghost2'],g:.42,gap:.2},alert_human:{f:['alert_human1','alert_human2'],g:.42,gap:.2},
 alert_big:{f:['alert_big1','alert_big2'],g:.55,gap:.2},alert_bug:{f:['alert_bug1','alert_bug2'],g:.38,gap:.2},alert_slime:{f:['alert_slime1','alert_slime2'],g:.45,gap:.2},
 die_foe:{f:['die_foe1','die_foe2','die_foe3','die_foe4'],g:.52,gap:.06,v:.2},die_human:{f:['die_human1','die_human2','die_human3'],g:.5,gap:.08,v:.16},
 die_beast:{f:['die_beast1','die_beast2'],g:.5,gap:.06,v:.18},die_bone:{f:['die_bone1','die_bone2','die_bone3'],g:.56,gap:.06,v:.16},die_ghost:{f:['die_ghost1','die_ghost2'],g:.5,gap:.08},
 die_slime:{f:['die_slime1','die_slime2'],g:.55,gap:.06},die_stone:{f:['die_stone1','die_stone2'],g:.62,gap:.08},die_big:{f:['die_big1','die_big2'],g:.7,gap:.15,pr:2},
 roar:{f:['roar1','roar2'],g:.85,gap:.4,v:.08,duck:1,pr:3},roar_wolf:{f:['roar_wolf'],g:.8,gap:.4,duck:1,pr:3},roar_ghost:{f:['roar_ghost'],g:.75,gap:.4,duck:1,pr:3},
 roar_bone:{f:['roar_bone'],g:.8,gap:.4,duck:1,pr:3},roar_titan:{f:['roar_titan'],g:.9,gap:.4,duck:1,pr:3},roar_dragon:{f:['roar_dragon'],g:.9,gap:.4,duck:1,pr:3},
 grunt:{f:['grunt1','grunt2','grunt3'],g:.42,gap:.15,v:.2},laugh:{f:['laugh1','laugh2'],g:.5,gap:.5},bite:{f:['bite1','bite2'],g:.52,gap:.05},spit:{f:['spit1','spit2'],g:.45},
 ambush:{f:['ambush'],g:.78,v:0,k:1,duck:1,pr:3},cleared:{f:['cleared'],g:.55,gap:1.5,v:0,k:1,pr:3},quest:{f:['quest'],g:.5,v:0,k:1,pr:2},
 questDone:{f:['questDone'],g:.6,v:0,k:1,duck:1,pr:3},victory:{f:['victory'],g:.9,gap:5,v:0,k:1,duck:2,pr:3},die:{f:['die'],g:.85,gap:4,v:0,k:1,duck:2,pr:3},
 rise:{f:['rise'],g:.7,gap:2,v:0,k:1,duck:1,pr:3},soul:{f:['soul'],g:.6,gap:3,v:0,k:1,duck:1,pr:3},soulDevour:{f:['soulDevour'],g:.95,gap:4,v:0,k:1,duck:2,pr:3},
 soulRelease:{f:['soulRelease'],g:.75,gap:4,v:0,k:1,duck:2,pr:3},heart:{f:['heart'],g:.6},secret:{f:['secret'],g:.55,v:0,k:1,pr:2},revive:{f:['revive'],g:.6,v:0,k:1,pr:3},
 click:{f:['click1','click2'],g:.3,gap:.03,v:.08},tab:{f:['tab1','tab2'],g:.32,gap:.05,v:.1},open:{f:['open'],g:.38,v:0,k:1},close:{f:['close'],g:.36},back:{f:['back'],g:.3},
 confirm:{f:['confirm'],g:.38,v:0,k:1},select:{f:['select'],g:.28,v:0,k:1},deny:{f:['deny'],g:.42,gap:.12},equip:{f:['equip1','equip2','equip3'],g:.48,gap:.05},unequip:{f:['unequip'],g:.4},
 buy:{f:['buy'],g:.46},sell:{f:['sell'],g:.46},craft:{f:['craft1','craft2'],g:.55,pr:2},enchant:{f:['enchant'],g:.55,v:0,k:1,pr:2},salvage:{f:['salvage'],g:.5},
 node:{f:['node'],g:.52,v:0,k:1},keystone:{f:['keystone'],g:.68,v:0,k:1,pr:3},page:{f:['page1','page2'],g:.36},learn:{f:['learn'],g:.55,v:0,k:1,pr:2},unlock:{f:['unlock'],g:.5,v:0,k:1},
 toast:{f:['toast'],g:.28,gap:.2,v:0,k:1},type:{f:['type1','type2'],g:.16,gap:.03},step_dirt:{f:['step_dirt1','step_dirt2','step_dirt3','step_dirt4'],g:.3,gap:.12,v:.24},
 step_grass:{f:['step_grass1','step_grass2','step_grass3','step_grass4'],g:.3,gap:.12,v:.24},step_snow:{f:['step_snow1','step_snow2','step_snow3','step_snow4'],g:.3,gap:.12,v:.24},
 step_stone:{f:['step_stone1','step_stone2','step_stone3','step_stone4'],g:.3,gap:.12,v:.24},step_wood:{f:['step_wood1','step_wood2','step_wood3','step_wood4'],g:.3,gap:.12,v:.24},
 step_metal:{f:['step_metal1','step_metal2','step_metal3'],g:.26,gap:.12,v:.24},step_water:{f:['step_water1','step_water2','step_water3','step_water4'],g:.34,gap:.12,v:.24},
 step_mud:{f:['step_mud1','step_mud2','step_mud3','step_mud4'],g:.32,gap:.12,v:.24},step_ash:{f:['step_ash1','step_ash2','step_ash3','step_ash4'],g:.3,gap:.12,v:.24},
 step_bone:{f:['step_bone1','step_bone2','step_bone3'],g:.3,gap:.12,v:.24},step_big:{f:['step_big1','step_big2','step_big3'],g:.5,gap:.15},
 blip_low:{f:['blip_low1','blip_low2','blip_low3','blip_low4'],g:.26,gap:.055,v:.08},blip_man:{f:['blip_man1','blip_man2','blip_man3','blip_man4'],g:.26,gap:.055,v:.08},
 blip_old:{f:['blip_old1','blip_old2','blip_old3','blip_old4'],g:.26,gap:.055,v:.08},blip_woman:{f:['blip_woman1','blip_woman2','blip_woman3','blip_woman4'],g:.26,gap:.055,v:.08},
 blip_girl:{f:['blip_girl1','blip_girl2','blip_girl3','blip_girl4'],g:.26,gap:.055,v:.08},blip_ghost:{f:['blip_ghost1','blip_ghost2','blip_ghost3','blip_ghost4'],g:.26,gap:.055,v:.08},
 blip_beast:{f:['blip_beast1','blip_beast2','blip_beast3','blip_beast4'],g:.26,gap:.055,v:.08},howl:{f:['howl1','howl2'],g:.62,gap:.3,pr:2},
 growl:{f:['growl1','growl2','growl3'],g:.46,gap:.2,v:.18},bark:{f:['bark1','bark2'],g:.42},snort:{f:['snort1','snort2'],g:.48},hiss:{f:['hiss1','hiss2','hiss3'],g:.38,gap:.1},
 screech:{f:['screech1','screech2'],g:.42,gap:.2},crow:{f:['crow1','crow2','crow3'],g:.4,gap:.2},buzz:{f:['buzz1','buzz2'],g:.32,gap:.15},wail:{f:['wail1','wail2'],g:.5,gap:.25},
 choir:{f:['choir'],g:.55,gap:.3,v:0,k:1,pr:2},horn:{f:['horn'],g:.62,v:0,k:1,pr:2},bell:{f:['bell1','bell2'],g:.46,gap:.15,v:0,k:1},toll:{f:['toll'],g:.75,gap:.2,v:0,k:1,pr:3},
 tone:{f:['tone'],g:.5,v:0,k:1},note:{f:['note1','note2','note3'],g:.42,gap:.05,v:0,k:1},anvil:{f:['anvil1','anvil2'],g:.46,gap:.1},ward:{f:['ward1','ward2'],g:.44,gap:.1,v:0,k:1},
 fuse:{f:['fuse1','fuse2'],g:.3,gap:.15},ignite:{f:['ignite1','ignite2'],g:.5,gap:.06},dig:{f:['dig1','dig2'],g:.5,gap:.12},boneUp:{f:['boneUp1','boneUp2'],g:.5,gap:.12},
 boneDown:{f:['boneDown1','boneDown2'],g:.5,gap:.1},crumble:{f:['crumble1','crumble2'],g:.7,gap:.12,pr:2},crack:{f:['crack1','crack2'],g:.55,gap:.07},web:{f:['web1','web2'],g:.42,gap:.06},
 leech:{f:['leech'],g:.44,gap:.12},inhale:{f:['inhale'],g:.62,gap:.2,pr:2},fireBreath:{f:['fireBreath'],g:.72,gap:.2,pr:2},meteorFall:{f:['meteorFall'],g:.6,pr:2},
 timeStop:{f:['timeStop'],g:.72,v:0,k:1,duck:1,pr:3},sunbeam:{f:['sunbeam'],g:.6,v:0,k:1,pr:2},tide:{f:['tide'],g:.7,pr:2},splash:{f:['splash1','splash2'],g:.52,gap:.08},
 steam:{f:['steam1','steam2'],g:.42,gap:.12},hail:{f:['hail1','hail2','hail3'],g:.36,gap:.05,v:.2},machine:{f:['machine1','machine2'],g:.5,gap:.2},
 chain:{f:['chain1','chain2'],g:.46,gap:.08},ghostly:{f:['ghostly1','ghostly2'],g:.44,gap:.1},dread:{f:['dread'],g:.62,v:0,k:1,pr:2},hold:{f:['hold'],g:.22,gap:.05,v:0,k:1},
 ash:{f:['ash'],g:.36},wood:{f:['wood1','wood2'],g:.5,gap:.05},shake:{f:['shake'],g:.42},reveal:{f:['reveal'],g:.62,v:0,k:1,pr:3},chirp:{f:['chirp1','chirp2'],g:.32,gap:.1}};
/*END*/
/* other names for sounds in the bank: [base, rate, gain]. 'a+b' plays both */
export const ALIAS={
 // the body of the world
 step:['step_big'],land:['slam',1.35,.6],leap:['swingBig',.85],blink:['teleport',1.15,.8],vanish:['teleport',.9],appear:['teleport',.8],leave:['teleport',.95,.7],poof:['teleport',1.4,.5],crash:['crumble',1.1],fissure:['crack+quake',.85,.8],
 rumble:['quake'],roots:['quake+boneUp',1.15,.7],thorns:['boneUp',1.3,.7],dragonLand:['slam+roar_dragon',.75,1],dive:['splash',.9],surface:['splash',.8,1.2],drownedDown:['splash',.75],wingsUp:['swingBig',.6,1.3],totem:['slam',1.2,.7],shieldUp:['shield'],glass:['shatter',1.25,.6],net:['throw',.8,1.2],pop:['gem',1.4,.6],
 // blades and blows
 blade:['clang',1.15,.7],blades:['clang+swing_dagger',1.2,.7],bladeHit:['hit_sword',.9,1.1],knives:['swing_dagger',1.1,1.1],stab:['hit_sword',1.25,.8],sting:['swing_spear',1.3],scythe:['swing_axe',.8,1.2],scytheOut:['swing_axe',.8,1.2],scytheIn:['swing_axe',.95],reap:['swing_axe+ghostly',.85],
 slamBig:['slam+boom',.75],gore:['hit_blood',.85,1.2],execute:['crit',.85,1.1],riposte:['parry'],glint:['gem+parry',1.5,.8],hookHit:['hit_axe+chain',1.1],combo:['perfect',1.1],stillcut:['crit+timeStop',1.1,.8],chomp:['bite',.7,1.5],anvilHit:['anvil+boom',.75,1.2],bigDrop:['dropE'],bones:['boneUp'],agesHit:['boomBig',.85],belly:['die_slime',.8,1.1],
 // magic
 breath:['fireBreath'],dragonFire:['fireBreath',.85,1.1],strafe:['fireBreath',1.1],nova:['boom',1.1,.9],sunball:['cast_fire',.85,1.2],sunOut:['debuff+dread',.8],meteorHit:['boomBig'],starfall:['meteorFall',1.25,.8],eclipse:['dread',.9,1.1],still:['timeStop',1.2,.7],ages:['timeStop'],
 iceWall:['freeze',.85,1.1],prism:['gem+hit_frost',.8,1.1],zapDash:['zap+teleport',1,.9],ultCharge:['windupBig+buff',.85],poisonPop:['die_slime',1.2,.8],tideBreak:['boomBig+splash',.95],runes:['cast_shadow',.85],well:['cast_shadow',.7],curse:['debuff',.9,1.1],hex:['debuff',1.15],mark:['node',1.1,.7],
 hit_ember:['hit_fire',.9,1.1],hit_phys:['hit'],holy:['cast_holy',1,1.1],bless:['cast_holy+heal'],sanctify:['cast_holy+choir',.9],vow:['bell',.8,1.1],pray:['choir',1.1,.7],crown:['ward',.8],echo:['cast',1.2,.7],wisp:['cast',1.5,.6],ghost:['ghostly'],rage:['roar_wolf',1.25,.5],taunt:['roar',1.5,.45],
 mend:['heal',.9],life:['heal+revive'],orb:['gem'],refresh:['buff',1.3,.7],buffOn:['buff'],ledger:['coins'],fizzle:['steam',1.3,.7],mirrorIn:['teleport+shimmer',.7],mirrorBreak:['shatter',.8,1.2],shimmer:['gem',.7,.8],
 // voices when they notice you
 ashfather:['roar_dragon'],titan:['roar_titan'],morwen:['roar_ghost'],ashknight:['alert_human',.85],guard:['alert_human',.9],zealot:['alert_human',1.1],berserk:['alert_human',.78,1.2],pyrelord:['alert_big',.9],bogmaw:['alert_big',.85],stag:['alert_big',1.35],bull:['snort+grunt',.85],
 hound:['growl',1.25],wolf:['growl',.95],dog:['bark'],imp:['alert',1.4],bird:['screech',1.2,.8],drake:['screech',.6,1.1],drowned:['alert_ghost',.8],wraith:['alert_ghost'],mirror:['alert_ghost',1.15],witch:['laugh',1.2,.8],slime:['alert_slime'],spider:['alert_bug',.9],wasp:['buzz',1.1],nest:['hiss',.7],eel:['hiss',1.2],
 stone:['crack',.7,.9],box:['shake'],die_drake:['die_big',1.1],die_imp:['die_foe',1.35],die_machine:['salvage+die_stone',.85],die_wraith:['die_ghost'],stagDie:['die_beast',.8],slimeSplit:['die_slime',1.25,.8],bossFall:['die_big+crumble',.8,1.1],allyDown:['debuff',.9],
 // menus and story
 choose:['confirm'],choices:['page',1.1,.7],gain:['toast'],hint:['toast',1.2,.8],book:['learn'],skillUp:['node'],evo:['keystone'],bond:['questDone'],solve:['secret',1,1.2],hornUp:['horn',1.12,.7],boxShake:['shake',.9],starOff:['ash',1.1],travel:['portal'],soulEat:['soulDevour'],soulFree:['soulRelease'],ilyra_in:['reveal'],
 star:['node',1.12,.7],starN:['node',1,.9],starK:['keystone'],mimic:['bite+growl',.8,1.2],boo:['alert_ghost',1.3,1.1],cups:['shake',1.1],whoosh:['swingBig',1.1,.8],thud:['step_big+hit_blunt',.9,.8],hatch:['crack+chirp'],knock:['wood',1.1,.8],swordOut:['draw+clang',1,.7],bees:['buzz',1.25,1.1],wind:['cast',.6,.9],
 tone1:['tone',1],tone2:['tone',1.189],tone3:['tone',1.122],tone4:['tone',1.498],tone5:['tone',1.335]};
/* last resort, first match wins */
export const FALL=[[/^cast/,'cast'],[/^hit|hit$/i,'hit'],[/^die|die$|death/i,'die_foe'],[/^roar/,'roar'],[/^alert|^cry/,'alert'],[/^step/,'step_dirt'],[/^blip_page/,'type'],[/^blip/,'blip_man'],[/^swing|slash/,'swing'],[/^drop/,'drop'],[/^coin|gold/,'coin'],
 [/fire|flame|burn|ember/i,'cast_fire'],[/frost|ice|snow/i,'cast_frost'],[/storm|bolt|spark/i,'cast_storm'],[/thunder/i,'thunder'],[/shadow|dark|void/i,'cast_shadow'],[/poison|goo|venom|acid/i,'cast_poison'],[/holy|light|sun/i,'cast_holy'],[/blood/i,'cast_blood'],[/heal|life/i,'heal'],
 [/soul|spirit/i,'soul'],[/bone|skel/i,'boneDown'],[/wolf|howl/i,'howl'],[/ghost|wraith/i,'ghostly'],[/bell/i,'bell'],[/horn/i,'horn'],[/boom|blast|explo|nova|burst/i,'boom'],[/slam|smash|stomp|quake/i,'slam'],[/break|crack/i,'crack'],[/water|splash|tide/i,'splash'],[/gate|door/i,'gate'],[/chest|box/i,'chest'],
 [/open/i,'open'],[/close/i,'close'],[/deny|no$/i,'deny'],[/buy|sell/i,'coins'],[/forge|craft|anvil/i,'anvil'],[/page|book|read/i,'page'],[/quest|done|win/i,'questDone'],[/up$/i,'buff'],[/down$/i,'debuff'],[/^ui|tap|tab|sel|btn/i,'click']];
/* who murmurs how. the default is a man */
export const VOICE={ilyra:'woman',sable:'woman',seren:'woman',vex:'woman',smith:'woman',priest:'woman',halla:'woman',wren:'girl',child:'girl',kit:'girl',nan:'old',pell:'old',preacher:'old',kneeler:'old',hking:'old',coals:'ghost',morwen:'ghost',saint:'ghost',otheryou:'ghost',mirror:'ghost',haldis:'low',orum:'low',toll:'low',titan:'low',ashfather:'beast',skadi:'beast'};
export const ROAR={skadi:'roar_wolf',saint:'roar_bone',morwen:'roar_ghost',orum:'roar_titan',ashfather:'roar_dragon'};
/* what a foe sounds like, read from its id and pack */
export const KIN=[[/wolf|hound|dog|boar|bear/,'wolf','beast'],[/skel|bone|grave|crypt/,'bone','bone'],[/wraith|ghost|shade|spirit|specter/,'ghost','ghost'],[/slime|bog|ooze/,'slime','slime'],[/spider|wasp|bug|beetle/,'bug','slime'],[/golem|stone|titan|statue/,'big','stone'],[/ogre|troll|brute|giant|orc|minotaur/,'big','big'],[/knight|cult|bandit|zealot|raider|guard|sun|hunter|witch|mage|priest|barb/,'human','human']];

/* the score: len seconds of the loop (files carry .15 s of it before and after), c the combat layer's loop, k semitones from D for sounds in key, g gain */
/*SCORE*/
export const MUSIC={title:{len:87.280000,bpm:66,k:0},
 town:{len:90.000000,bpm:96,k:3},
 ashen:{len:80.000000,c:40.000000,bpm:72,k:-2},
 crypt:{len:80.000000,c:40.000000,bpm:60,k:0},
 marsh:{len:80.000000,c:40.000000,bpm:72,k:0},
 steps:{len:75.780000,c:37.890000,bpm:76,k:-4},
 maw:{len:68.580000,c:34.290000,bpm:84,k:-1},
 spire:{len:73.840000,c:36.920000,bpm:104,k:0},
 boss1:{len:68.580000,bpm:140,k:-2},
 boss2:{len:69.560000,bpm:138,k:3},
 final:{len:66.660000,bpm:144,k:0},
 sad:{len:66.200000,bpm:58,k:0},
 pass:{len:64.000000,c:32.000000,bpm:180,k:2}};
/*ENDSCORE*/
export const THEME=['ashen','pass','crypt','marsh','steps','maw'],BOSSMUS=['boss1','boss1','boss2','boss2','boss2','final'];
export const STORY={story:'sad',sad:'sad',boss:'boss1',spire:'spire',victory:'town'};
/* ambience beds: a_<name>, 24 s */
export const AMB={ashen:.7,pass:.75,crypt:.75,marsh:.6,steps:.75,maw:.75,town:.6,spire:.65};

// the Oculus line is the wording its licence asks for (CC BY 4.0): it must stay readable in the game's credits
export const CREDITS=[
 {n:'Music',by:'Original score for Emberfall, rendered from the samples below',lic:''},
 {n:'Oculus Audio Pack 01',by:'"Oculus Audio Pack 01" by Oculus VR, LLC (https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/), licensed under CC BY 4.0. Files renamed to the UCS naming convention; OGG previews transcoded from the original WAVs. Cut, layered and processed for this game',lic:'CC BY 4.0',url:'https://creativecommons.org/licenses/by/4.0/'},
 {n:'VSCO 2 Community Edition (orchestra)',by:'Versilian Studios: Sam Gossner, Simon Dalzell, with Elan Hickler (Soundemote); organ by Ivy Audio',lic:'CC0',url:'https://github.com/sgossner/VSCO-2-CE'},
 {n:'Meta Open Sound (piano, nylon guitar)',by:'Meta Platforms',lic:'CC0',url:'https://github.com/facebookincubator/Meta-open-sound'},
 {n:'Impact Sounds, RPG Audio, Interface Sounds, Sci-fi Sounds, Casino Audio',by:'Kenney',lic:'CC0',url:'https://kenney.nl'},
 {n:'RPG Sound Pack',by:'artisticdude',lic:'CC0',url:'https://opengameart.org/content/rpg-sound-pack'},
 {n:'Battle Sound Effects',by:'Ogrebane',lic:'CC0',url:'https://opengameart.org/content/battle-sound-effects'},
 {n:'Different steps',by:'TinyWorlds',lic:'CC0',url:'https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud'}];
