// Twenty-four pages, four per region, hidden in side rooms. LORE.id={n,r,a (first area it can be found in),h:'hand' who wrote it,t}. S.lore holds the found ids.
// The pages marked neat are all in one hand: Aurel's. He counts the days. Pell notices.
import {ONAREA,rmThing} from '../sim/area.js';
import {touch,calm,roomAt,SG} from '../sim/story.js';
import {T} from '../gfx/mat.js';
import {S} from '../core/state.js';
import {G} from '../sim/game.js';
import {emit} from '../core/util.js';
import {sfx} from '../core/audio.js';
export const LORE={
 pact:{r:0,a:0,n:"The Woodcutters' Pact",h:'Nailed to a stump',t:'These woods were sold to the Crown for a song and a promise: no tree cut without one planted. The Crown kept half of the promise. The woods kept count.'},
 slate:{r:0,a:0,n:"A Child's Slate",h:'Chalk, big letters',t:'MY DAD SAYS THE SUN HAS A HART AND THE DRAGON WANTS IT.\n\nUnder it, larger: GO TO SLEEP.'},
 tithe:{r:0,a:1,n:"The King's Tithe",h:'A clerk with cold hands',t:'One ring, silver. One tooth, gold. One goat, lame.\n\nSame goat, returned by the King, with a note. The note says NO.'},
 day9:{r:0,a:2,n:'Day 9',h:'A small, neat hand',neat:1,t:'It hums when I breathe in. I told the trees I was sorry. Nobody else is talking to me, which is fair.'},
 oath:{r:1,a:0,n:"Skadi's Oath",h:'Cut into a shield',t:'She swore to let no army through the Pass. Then the winter came, and it was not an army, and nobody had thought to write anything down about winter.'},
 ledger:{r:1,a:0,n:'Caravan Ledger',h:'Water stained',t:'Salt, 40 barrels. Sun-embers, 12 crates, for the beacon at Cinderhold.\n\nCrossed out. Below: DO NOT SEND. THE PRIEST SAYS IT IS LISTENING.'},
 notes:{r:1,a:1,n:"Ranger's Notes",h:'Pencil, in mittens',t:'The wolves will not cross the barefoot tracks. Neither will I. Halla says I am a coward. Halla is also not crossing them.'},
 day411:{r:1,a:2,n:'Day 411',h:'A small, neat hand',neat:1,t:'A wolf came and sat with me. I had nothing for her, so I gave her a little of the light, the way you give a dog your crust. She looked so grateful. I should not have done that.'},
 velle:{r:2,a:0,n:'Sermon of Velle',h:'Printed, badly',t:'“Fire is not owned. It is passed from hand to hand, and every hand is burned a little.”\n\nShe was the first sun-priest. They say her hands were all scar.'},
 rates:{r:2,a:0,n:"Gravedigger's Rates",h:'Painted on a board',t:'Grown, two silver. Child, no charge. Noble, ten silver, and I sing.\n\nThose who get up again: full price, twice.'},
 second:{r:2,a:1,n:'The Second Saint',h:'Scratched out, written again',t:'When Velle died, her deacon would not. He asked for one more year, then a hundred. He called it faith. The dark called it rent.'},
 day2900:{r:2,a:2,n:'Day 2,900',h:'A small, neat hand',neat:1,t:'The deacon came. He was so frightened of dying that he shook. I gave him a crumb of it, to make him stop. I keep doing this. I keep thinking, only a crumb.'},
 bell:{r:3,a:0,n:'The Drowned Bell',h:'Cast in bronze',t:'RUNG FOR WEDDINGS, FUNERALS AND FIRES.\n\nSomebody has added, in mud: AND WHEN SHE WAVES.'},
 ferry:{r:3,a:0,n:'Note to the Ferryman',h:'Pinned to an oar',t:'Two across, one back. Do not ask.\n\nIf the one who comes back waves with the wrong hand, keep rowing.'},
 fever:{r:3,a:1,n:"The Doctor's Book",h:'A tired hand',t:'Morwen, seven. Fever. Asked me if the sun gets tired. Her father answered before I could. He said, not while you are awake.\n\nShe stayed awake a long time.'},
 day7300:{r:3,a:2,n:'Day 7,300',h:'A small, neat hand',neat:1,t:'I asked the mirror if she was happy. It said what I wanted to hear. That is what mirrors are for. I miss her handwriting. All her sevens were backwards.'},
 burden:{r:4,a:0,n:"Orum's Burden",h:'Carved, very large',t:'When the sky cracked, he knelt and put his back to it. He asked for one thing: that someone, someday, would come and tell him he could stop.'},
 onions:{r:4,a:0,n:"Pilgrim's List",h:'On the back of a prayer',t:'Rope. Onions. Better boots. Ask the smith if gods rust.\n\nAsked. She laughed for a while. Then she did not.'},
 forge:{r:4,a:1,n:'The Forge Below',h:"Haldis's father",t:'We were asked to make a lid for the sky. Nobody said what was on the other side. I put my ear to the metal while it cooled. I am going to stop asking questions now.'},
 day11k:{r:4,a:2,n:'Day 11,000',h:'A small, neat hand',neat:1,t:'The first one ran away. She was so hungry, and I had nothing to give her that was not poison. If you meet her, please be kind. It was my mistake. It was never hers.'},
 rota:{r:5,a:0,n:"The Sun-Eaters' Rota",h:'Red ink',t:'First night: chanting. Second night: chanting. Third night: finding out WHO KEEPS OPENING THE CAGES. Fourth night: chanting, but quietly.'},
 taught:{r:5,a:0,n:'As Taught to Children',h:'A schoolbook',t:'Q. Who took the sun?\nA. The Ashfather took the sun.\nQ. Why did he take it?\nA. Because he was greedy.\n\nIn the margin, very small: no.'},
 child:{r:5,a:1,n:'The Ember Child',h:'A tablet, still warm',t:'I cut a spark from it while I still could, and hid it in somebody who was not using their life any more. It will eat what it must. It will become what it chooses.'},
 day14610:{r:5,a:2,n:'Day 14,610',h:'A small, neat hand',neat:1,t:'I can hear feet on the stair. Two sets, and one of them is arguing.\n\nOh, I hope it is her. I hope they are hungry. I hope they are nothing like me.'}
};
export const PAGES=Object.keys(LORE);
let tex=null;const sheetTex=()=>{if(tex)return tex;const c=document.createElement('canvas');c.width=96;c.height=128;const g=c.getContext('2d');g.fillStyle='#f3dfb4';g.beginPath();g.moveTo(4,6);for(let x=4;x<=92;x+=11)g.lineTo(x,4+Math.random()*6);for(let y=6;y<=122;y+=13)g.lineTo(90+Math.random()*4,y);for(let x=92;x>=4;x-=11)g.lineTo(x,120+Math.random()*6);for(let y=122;y>=6;y-=13)g.lineTo(3+Math.random()*4,y);g.fill();g.strokeStyle='#7a4a24';g.lineWidth=3;for(let y=22;y<108;y+=11){g.beginPath();g.moveTo(16,y);let x=16;const e=y>90?50:78;while(x<e){x+=5;g.lineTo(x,y+(Math.random()-.5)*4)}g.stroke()}tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex};
/* a page turns slowly in the air until somebody reads it */
function float(L,id,x,z){const m=new T.Mesh(new T.PlaneGeometry(.62,.82),new T.MeshBasicMaterial({map:sheetTex(),transparent:true,side:T.DoubleSide,color:new T.Color(1.25,1.05,.8)}));const y=L.height(x,z);m.position.set(x,y+1.15,z);L.group.add(m);let k=0,gone=0;const q=LORE[id];
 const t=touch({x,z,label:'Read',icon:'scroll-quill',glow:q.neat?0x7fd8e8:0xffc060,gy:1.15,page:id,r:2.1,update(t,dt){k+=dt;m.rotation.y=Math.sin(k*.9)*.9;m.rotation.z=Math.sin(k*1.3)*.08;m.position.y=y+1.15+Math.sin(k*1.7)*.09},use(t){if(gone)return;gone=1;rmThing(t);m.removeFromParent();m.geometry.dispose();m.material.dispose();if(!S.lore.includes(id))S.lore.push(id);sfx('page');emit('lore',id)}});return t}
ONAREA.push((A,L)=>{if(A.kind!=='area'||A.r<0||A.r>5)return;const l=PAGES.filter(id=>LORE[id].r===A.r&&LORE[id].a<=A.a&&!S.lore.includes(id)).sort((p,q)=>LORE[q].a-LORE[p].a).slice(0,2);const f=L.rooms.filter(m=>m.kind==='fight'),spots=[...L.rooms.filter(m=>m.kind==='side'),...f.slice(1).reverse()].filter(Boolean);l.forEach((id,i)=>{const m=spots[i]||roomAt(L,'mid');if(!m)return;const p=calm(L,m,{ox:i?1.8:-1.8,oz:.8});float(L,id,p.x,p.z)})});
