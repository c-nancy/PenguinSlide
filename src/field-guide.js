import {jellyfishPose} from './jellyfish.js';
import {fishDrift} from './fish-motion.js';
import {visibleWaterRegions} from './water-background.js';
import {surfaceAt} from './level.js';
import {iceBottomAt} from './bottom-edge.js';
import {hasShape,shapeOverlap} from './shape-collision.js';
export const GUIDE_KEY='little-penguin.field-guide.v1';
export const CREATURES=[
 ['penguin','旅行的小企鹅','旅伴','penguin','在冰面上滑行，潜入深水积蓄力量，再跃向高处。雪面上还可以捡雪、投掷雪球。'],
 ['emperor','帝企鹅一家','岸上的邻居','checkpoint-family-standing','在企鹅巢旁等待旅人。抵达巢穴可以恢复状态，并从这里继续旅程。'],
 ['petrel','海燕','海鸟','bird-petrel-standing','停在岸边和浮冰上，企鹅靠近或雪球飞来时会惊飞。'],
 ['skua','贼鸥','海鸟','bird-skua-standing','留意海岸上的身影。靠近时，它会离开落脚处飞向远方。'],
 ['albatross','信天翁','海鸟','bird-albatross-standing','起飞时振翅两次，随后展开双翼滑翔。雪球也能将它惊飞。'],
 ['leopard','豹海豹','水中生物','leopard','会在水中巡游，警觉后快速追赶企鹅。经过它的活动区域时，留出迂回空间。'],
 ['fur','海狗','水中生物','fur','在水中巡视，发现靠近的企鹅后可能冲撞。观察它的动向，再选择通过时机。'],
 ['jellyfish','水母','水中生物','jellyfish','张开时轻轻漂浮，收缩时推进。气泡环可以驱赶它；碰到伞盖会弹开，要避开触须。'],
 ['fish','鱼群','水中生物','fish-school-02','在水下缓缓游动，为旅程作伴。它们是场景中的生物，不会阻挡企鹅。'],
 ['kelp','海藻','海底植物','kelp','扎根在海底卵石间。沿途能见到几种不同的枝叶形态，企鹅可以自由游过。'],
 ['giant-kelp','巨藻','海底植物','giant-kelp','在回潮冰室的左侧水域，从海底向上伸展。细长的枝叶间留着自由游动的空间。']
].map(([id,name,group,sprite,text])=>({id,name,group,sprite,text}));
const known=new Set(CREATURES.map(c=>c.id));
export function createGuideStore(storage){
 let ids=[];try{const data=JSON.parse(storage?.getItem(GUIDE_KEY)||'null');if(data?.version===1&&Array.isArray(data.seen))ids=data.seen.filter(id=>known.has(id));}catch{}
 const seen=new Set(ids);
 return {seen,discover(ids){const added=ids.filter(id=>known.has(id)&&!seen.has(id));for(const id of added)seen.add(id);
 if(added.length)try{storage?.setItem(GUIDE_KEY,JSON.stringify({version:1,seen:[...seen]}));}catch{}
 return [...new Set(added)];}};
}
export function encounteredCreatures(state,level){
 if(state.mode!=='playing')return [];
 const {cam,p}=state,w=cam.width||1440,ids=new Set();
 const visible=(x,y,width,height)=>x+width>cam.x&&x<cam.x+w&&y+height>cam.y&&y<cam.y+720;
 const add=(id,x,y,width,height)=>{if(visible(x,y,width,height))ids.add(id);};
 add('penguin',p.x-22,p.y-30,44,60);
 for(const cp of level.checkpoints||[])add('emperor',cp.x+57,cp.y-84,160,106);
 for(const b of state.birds||[])if(b.phase!=='gone')add(b.species,b.x-25,b.y-45,50,55);
 for(const s of state.seals||[]){const width=s.species==='leopard'?350:185;add(s.species,s.x-width/2,s.y-width/4,width,width/2);}
 for(const [i,j] of (level.jellyfish||[]).entries()){const s=jellyfishPose(j,p.jellyTime||0,p.jellyRepels?.[i],level);add('jellyfish',s.x-s.w/2,s.y-s.h/2,s.w,s.h);}
 const regions=visibleWaterRegions(level,cam,w);
 const clear=(x,y)=>!(level.solids||[]).some(s=>hasShape(s)?shapeOverlap(s,{left:x-1,right:x+1,top:y-1,bottom:y+1}):x>s.x1&&x<s.x2&&y>surfaceAt(s,x)&&y<iceBottomAt(s,x));
 for(let i=0;i<12;i++){
  const bx=i*370+110,by=(level.source||level).waterY+150+i*83%400,d=fishDrift(bx,by,state.time,i),x=bx+d.x,y=by+d.y;
  if(regions.some(r=>x+38>=r.left&&x+38<=r.right&&y+20>r.waterY)&&clear(x+38,y+20))add('fish',x,y,76,42);
 }
 for(let x=Math.floor(cam.x/480)*480;x<cam.x+w+480;x+=480)if(clear(x+92,level.bottom-50))add('kelp',x+44,level.bottom-86,96,65);
 for(const d of level.decorations||[])if(d.kind==='giant-kelp')add('giant-kelp',d.x-d.w/2,d.y-d.h,d.w,d.h);
 return [...ids];
}
