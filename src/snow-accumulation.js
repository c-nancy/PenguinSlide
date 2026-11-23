import {surfaceAt} from './level.js';
export const SNOW_ACCUMULATION_URL=new URL('../assets/terrain/snow-caps/accumulation/v2/spritesheet.png',import.meta.url).href;
export const hasSnowCover=s=>s.snowCap!==false&&!['reef','weak-wall','gravel'].includes(s.kind)&&!s.wallSection&&!s.caveRoof;
// One horizontal penguin body length, matching the 69px swimming sprite.
export const SNOW_JOIN_DISTANCE=69;
const baseWorld=world=>world.snowBase||world;
function topAt(s,x){return surfaceAt(s,x);}
function patch(s,offset){
 const width=Math.min(180,s.x2-s.x1),x=s.x1+offset;
 const x1=Math.max(s.x1,Math.min(s.x2-width,x-width/2)),x2=x1+width;
 return {x1,x2,y1:surfaceAt(s,x1),y2:surfaceAt(s,x2)};
}
function sourceFor(pile,world){return world.solids[pile.sourceIndex];}
export function depositSnow(p,world,solid,ball,previous){
 const base=baseWorld(world),index=solid.generatedSnow?solid.snowSourceIndex:base.solids.indexOf(solid),s=base.solids[index];
 if(!s||s.kind!=='gravel'||solid.generatedSnow||s.caveRoof||(s.thin&&s.phase!=='intact')||ball.vy<0)return;
 // The gravel collider remains underneath its snow; reject hits anywhere in
 // the covered span, including the edges outside the pile's grouping radius.
 if(permanentSnowCaps(p,base).some(cap=>cap.snowSourceIndex===index&&ball.x>=cap.x1&&ball.x<=cap.x2))return;
 const top=solid.generatedSnow?surfaceAt(solid,ball.x):topAt(s,ball.x);
 if(!Number.isFinite(top)||previous.y+5.3>top+3||ball.y+5.3<top-1)return;
 const water=base.basinSurfaces?.find(b=>ball.x>=b.left&&ball.x<=b.right)?.waterY??base.waterY;
 if(base.waters?.some(([a,b])=>ball.x>=a&&ball.x<=b)&&top>=water)return;
 const local=ball.x-s.x1,shape=patch(s,local);if(!shape)return;
 const piles=p.snowPiles||[],at=piles.findIndex(v=>v.sourceIndex===index&&Math.abs(v.offset-local)<=Math.min(70,(shape.x2-shape.x1)/2));
 const old=at<0?null:piles[at];if(old?.count===5)return;
 const count=Math.min(5,(old?.count||0)+1);
 const next={sourceIndex:index,offset:old?.offset??local,count,life:count===5?Infinity:Math.max(1,count-1)*6};
 p.snowPiles=at<0?[...piles,next]:piles.map((v,i)=>i===at?next:v);
}
export function advanceSnowAccumulation(p,world,dt){
 const base=baseWorld(world);
 p.snowPiles=(p.snowPiles||[]).map(v=>({...v,life:v.life-dt})).filter(v=>{
  const s=sourceFor(v,base);return v.life>0&&s?.kind==='gravel'&&(!s.thin||s.phase==='intact');
 });
}
export function permanentSnowCaps(p,world){
 const base=baseWorld(world),caps=[];
 for(const [index,s] of base.solids.entries()){
  if(s.kind!=='gravel')continue;
  const patches=(p.snowPiles||[]).filter(v=>v.count===5&&v.sourceIndex===index).map(v=>patch(s,v.offset)).sort((a,b)=>a.x1-b.x1);
  const merged=[];
  for(const shape of patches){
   const last=merged.at(-1);
   if(last&&shape.x1-last.x2<=SNOW_JOIN_DISTANCE){last.x2=Math.max(last.x2,shape.x2);last.y2=surfaceAt(s,last.x2);}
   else merged.push({...shape});
  }
  for(const shape of merged){
   // Extend only across this supported gravel, never across an actual pit.
   for(const neighbor of base.solids){
    if(!hasSnowCover(neighbor)||neighbor===s)continue;
    if(Math.abs(neighbor.x2-s.x1)<.01&&shape.x1-s.x1<=SNOW_JOIN_DISTANCE&&Math.abs(neighbor.y2-s.y1)<1){shape.x1=s.x1;shape.y1=s.y1;}
    if(Math.abs(neighbor.x1-s.x2)<.01&&s.x2-shape.x2<=SNOW_JOIN_DISTANCE&&Math.abs(neighbor.y1-s.y2)<1){shape.x2=s.x2;shape.y2=s.y2;}
   }
   caps.push({...shape,id:`snow-cap-${index}-${shape.x1}`,bottom:Math.max(shape.y1,shape.y2)+4,generatedSnow:true,snowSourceIndex:index});
  }
 }
 // Adjacent gravel blocks can share snow too, but never bridge open water.
 for(const left of caps)for(const right of caps){
  if(left===right||left.snowSourceIndex===right.snowSourceIndex||right.x1<left.x2||right.x1-left.x2>SNOW_JOIN_DISTANCE)continue;
  const a=base.solids[left.snowSourceIndex],b=base.solids[right.snowSourceIndex];
  if(Math.abs(a.x2-b.x1)>.01||Math.abs(a.y2-b.y1)>=1)continue;
  left.x2=a.x2;left.y2=a.y2;right.x1=b.x1;right.y1=b.y1;
  left.bottom=Math.max(left.y1,left.y2)+4;right.bottom=Math.max(right.y1,right.y2)+4;
 }
 return caps;
}
export function snowWorld(p,world){
 const base=baseWorld(world),caps=permanentSnowCaps(p,base);
 return caps.length?{...base,snowBase:base,solids:[...base.solids,...caps]}:base;
}
export function drawSnowAccumulation(c,art,p,world,cam){
 const base=baseWorld(world),image=art.images.get(SNOW_ACCUMULATION_URL);
 for(const pile of p.snowPiles||[]){
  if(pile.count<2||pile.count===5)continue;
  const s=sourceFor(pile,base),shape=s&&patch(s,pile.offset);if(!shape)continue;
  const width=shape.x2-shape.x1;if(shape.x2<cam.x||shape.x1>cam.x+(cam.width||1440))continue;
  c.save();c.translate(shape.x1-cam.x,shape.y1-cam.y);c.transform(1,(shape.y2-shape.y1)/width,0,1,0,0);
  if(image){
   const fw=image.width/3,height=width*image.height/fw;
   c.globalAlpha=Math.min(1,pile.life/.6);
   // All supplied layers rest on source row 448; the shared crop starts at 25.
   // Seat the baseline inside the lowered gravel ridge, ignoring stray pixels.
   c.drawImage(image,(pile.count-2)*fw,0,fw,image.height,0,14-height*423/465,width,height);
  }
  c.restore();
 }
}
