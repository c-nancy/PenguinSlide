import {hasShape,shapeOverlap} from './shape-collision.js';
import {HEALTH} from './health.js';
import {restartCharge} from './physics.js';
export const SEAL_URLS=[new URL('../assets/scenery/seals/leopard-seal.png',import.meta.url).href,new URL('../assets/scenery/seals/fur-seal.png',import.meta.url).href,new URL('../assets/scenery/seals/animations/leopard-seal/open-mouth.png',import.meta.url).href,new URL('../assets/scenery/seals/animations/fur-seal/charge.png',import.meta.url).href,new URL('../assets/scenery/seals/animations/fur-seal/headbutt.png',import.meta.url).href,
 new URL('../assets/scenery/seals/animations/leopard-seal/swim.png',import.meta.url).href,
 new URL('../assets/scenery/seals/animations/leopard-seal/swim-02.png',import.meta.url).href,
 new URL('../assets/scenery/seals/animations/fur-seal/swim.png',import.meta.url).href,
 new URL('../assets/scenery/seals/animations/fur-seal/swim-02.png',import.meta.url).href,
 new URL('../assets/scenery/seals/animations/leopard-seal/dash.png',import.meta.url).href];
const behaviors={
 fur:{rest:2.4,swim:135,excursion:135,dip:20,notice:175,fast:360,linger:.30,warning:.40,rush:360,pass:.32},
 leopard:{rest:.95,swim:175,excursion:370,dip:36,notice:285,fast:480,linger:.42,warning:.60,rush:625,pass:.78}
};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export const createSeals=level=>(level.seals||[]).map(s=>({
 ...s,homeX:s.x,homeY:s.y,vx:0,vy:0,mode:'rest',timer:behaviors[s.species].rest,
 pressure:0,facing:s.heading??1,swimSide:s.heading??1
}));
const touches=(s,x,y,r=0)=>((x-s.x)/(95+r))**2+((y-s.y)/(30+r))**2<=1;
export {touches as sealTouches};
function sealBlocked(world,x,y,halfWidth=90,halfHeight=27){
 const box={left:x-halfWidth,right:x+halfWidth,top:y-halfHeight,bottom:y+halfHeight};
 return world.solids.some(o=>hasShape(o)?shapeOverlap(o,box):box.right>o.x1&&box.left<o.x2&&box.bottom>Math.min(o.y1,o.y2)&&box.top<o.bottom);
}
function openWaterBetween(world,s,p,distance){
 if(!p.wet||p.dead||p.finished||p.x<=s.left||p.x>=s.right)return false;
 const steps=Math.ceil(distance/16);
 for(let i=1;i<steps;i++){
  const t=i/steps;
  if(sealBlocked(world,s.x+(p.x-s.x)*t,s.y+(p.y-s.y)*t,2,2))return false;
 }
 return true;
}
function startRest(s,behavior){
 s.mode='rest';s.timer=behavior.rest;s.pressure=0;
}
function clearRestDepth(s,world){
 const bottom=Math.min(s.homeY+110,world.bottom-40);
 const home=clamp(s.homeY,world.waterY+48,world.bottom-40);
 for(let y=home;y<=bottom;y+=8){
  if(!sealBlocked(world,s.homeX,y))return y;
 }
 return home;
}
function moveSeal(s,world,dt,tx,ty){
 const ease=1-Math.exp(-dt*(s.species==='fur'?8:5));
 s.vx+=(tx-s.vx)*ease;s.vy+=(ty-s.vy)*ease;
 const x=clamp(s.x+s.vx*dt,s.left+95,s.right-95);
 const y=clamp(s.y+s.vy*dt,world.waterY+48,world.bottom-40);
 const steps=Math.max(1,Math.ceil(Math.hypot(x-s.x,y-s.y)/4));
 const dx=(x-s.x)/steps,dy=(y-s.y)/steps;
 for(let i=0;i<steps;i++){
  if(sealBlocked(world,s.x+dx,s.y+dy)){s.vx=0;s.vy=0;return false;}
  s.x+=dx;s.y+=dy;
 }
 if(Math.abs(s.vx)>12)s.facing=Math.sign(s.vx);
 return true;
}
function pushPenguin(s,p,world){
 const direction=Math.sign(p.x-s.x)||s.facing;
 const damage=Math.min(p.health,15);
 p.health-=damage;
 p.invulnerable=HEALTH.protection;
 p.hit={kind:'seal',damage,nx:direction,ny:-1};
 restartCharge(p,world);
 p.dead=p.health===0;
 if(p.dead){p.event='death';}
 p.vx=0;p.vy=0;
 p.hitStop=p.dead?0:HEALTH.hitStop;
 p.controlLock=p.dead?0:.20;
 p.pendingKnockback=p.dead?null:{vx:direction*150,vy:-160};
}
export function updateSeals(seals,p,world,dt){
 const biting=seals.find(s=>s.mode==='bite');
 if(biting){
  biting.timer-=dt;
  return biting.timer<=1e-9;
 }
 for(const s of seals){
  const behavior=behaviors[s.species];
  if(sealBlocked(world,s.x,s.y)){
   let escaped=false;
   escape:for(let d=1;d<=100;d++)for(const [dx,dy] of [[0,d],[-d,0],[d,0],[0,-d]]){
    const x=s.x+dx,y=s.y+dy;
    if(x<s.left+95||x>s.right-95||y<world.waterY+48||y>world.bottom-40)continue;
    if(!sealBlocked(world,x,y)){s.x=x;s.y=y;escaped=true;break escape;}
   }
   if(!escaped)continue;
   s.mode='retreat';s.timer=1;s.pressure=0;
  }
  s.timer=Math.max(0,s.timer-dt);
  const dx=p.x-s.x,dy=p.y-s.y,distance=Math.hypot(dx,dy);
  const near=distance<=behavior.notice&&openWaterBetween(world,s,p,distance);
  if(s.mode==='rest'||s.mode==='swim'){
   s.pressure=near?s.pressure+dt:0;
   const closingSpeed=-(p.vx*dx+p.vy*dy)/Math.max(1,distance);
   if(near&&(s.pressure>=behavior.linger||closingSpeed>=behavior.fast)){
    s.mode='alert';s.timer=behavior.warning;s.pressure=0;
   }
  }
  if(s.mode==='alert'){
   if(!near){s.mode='retreat';s.timer=1;}
   else if(s.timer<=1e-9){
    const angle=distance>1?Math.atan2(dy,dx):s.facing===1?0:Math.PI;
    s.approachX=Math.cos(angle);s.approachY=Math.sin(angle);
    s.mode='approach';s.timer=behavior.pass;
   }else{
    moveSeal(s,world,dt,0,0);
    if(Math.abs(dx)>10)s.facing=Math.sign(dx);
    continue;
   }
  }
  if(s.mode==='approach'){
   const clear=s.timer>0&&moveSeal(s,world,dt,s.approachX*behavior.rush,s.approachY*behavior.rush);
   const ahead=(p.x-s.x)*s.approachX+(p.y-s.y)*s.approachY;
   if(clear&&ahead>=-12&&touches(s,p.x,p.y,17)&&openWaterBetween(world,s,p,Math.hypot(p.x-s.x,p.y-s.y))){
    if(s.species==='leopard'){
     s.mode='bite';s.timer=.5;s.vx=0;s.vy=0;p.vx=0;p.vy=0;
     return false;
    }
    if(p.invulnerable<=0)pushPenguin(s,p,world);
    s.mode='headbutt';s.timer=.22;s.vx=0;s.vy=0;
   }else if(!clear){s.mode='retreat';s.timer=1.2;}
   continue;
  }
  if(s.mode==='headbutt'){
   if(s.timer===0){s.mode='retreat';s.timer=1.2;}
   continue;
  }
  if(s.mode==='retreat'){
   // A short downward arc clears the underside of moving ice.
   moveSeal(s,world,dt,s.facing*behavior.swim*.7,62);
   if(s.timer===0)s.mode='return';
   continue;
  }
  if(s.mode==='rest'&&s.timer<=1e-9){
   s.goalX=clamp(s.homeX+s.swimSide*behavior.excursion,s.left+95,s.right-95);
   s.swimSide*=-1;
   if(Math.abs(s.goalX-s.x)<30)s.goalX=clamp(s.homeX+s.swimSide*behavior.excursion,s.left+95,s.right-95);
   s.mode='swim';
  }
  const targetX=s.mode==='swim'?s.goalX:s.homeX;
  const remaining=targetX-s.x;
  const arc=clamp(1-Math.abs(remaining)/behavior.excursion,0,1);
  const restY=clearRestDepth(s,world);
  const targetY=s.mode==='swim'?restY+Math.sin(Math.PI*arc)*behavior.dip:restY;
  if(s.mode==='swim'&&Math.abs(remaining)<24)s.mode='return';
  else if(s.mode==='return'&&Math.hypot(remaining,targetY-s.y)<24)startRest(s,behavior);
  const waiting=s.mode==='rest';
  const tx=waiting?0:clamp(remaining*2,-behavior.swim,behavior.swim);
  if(!moveSeal(s,world,dt,tx,(targetY-s.y)*2)){
   s.facing=Math.abs(remaining)>10?-Math.sign(remaining):s.swimSide;
   s.mode='retreat';s.timer=.75;
  }
 }
 return false;
}
export function sealEffects(seals,rings,bubbles,time){
 for(const s of seals){
  for(const r of rings)if(r.broken===null&&touches(s,r.x,r.y,27))r.broken=0;
  for(const b of bubbles)if(b.phase==='idle'&&touches(s,b.x,b.y,b.radius)){b.phase='burst';b.born=time;b.burstX=b.x;b.burstY=b.y;}
 }
}
export function drawSeals(c,art,seals,cam,time){
 for(const s of seals||[]){
 const swimming=['swim','return','retreat'].includes(s.mode);
 const frame=Math.floor((time+(s.homeY||0)*.007)*1/.28)%2;
 const index=s.mode==='approach'?(s.species==='leopard'?9:3):s.mode==='headbutt'?4:s.mode==='bite'?2:swimming?(s.species==='leopard'?5:7)+frame:s.species==='leopard'?0:1;
 const im=art.images.get(SEAL_URLS[index]);if(!im)continue;
 const acting=['bite','approach','headbutt'].includes(s.mode);
 const width=s.species==='leopard'?350:185,height=width/2;
 c.save();c.translate(s.x-cam.x,s.y-cam.y+(acting?0:Math.sin(time*3)*2));c.scale(s.facing,1);
 if(s.mode==='alert')c.rotate(-.12);
 c.drawImage(im,-width/2,-height/2,width,height);c.restore();}
}
