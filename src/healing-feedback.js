import {VIEW_WIDTH} from './camera.js';
const HEART_IMAGE=new URL('../assets/ui/health-heart.png',import.meta.url).href;
export function shouldShowHealingHeart(before,player){
  return player.event==='checkpoint'&&player.health>before;
}

export function healingFlight(player,cam,canvas,meter){
  const scaleX=canvas.width/(cam.width??VIEW_WIDTH);
  const width=Math.min(44,44*scaleX),height=width*298/320;
  const start={x:canvas.left+(player.x-cam.x)*scaleX,
    y:canvas.top+(player.y-cam.y-43)*canvas.height/720};
  const end={x:meter.left+meter.width/2,y:meter.top+meter.height/2};
  const transform=(point,scale)=>`translate(${point.x-width/2}px, ${point.y-height/2}px) scale(${scale})`;
  return {start,end,width,height,frames:[
    {offset:0,transform:transform(start,.85),opacity:0},
    {offset:.16,transform:transform({x:start.x,y:start.y-8},1.1),opacity:1},
    {offset:.85,transform:transform(end,.35),opacity:1},
    {offset:1,transform:transform(end,.15),opacity:0}
  ]};
}

export function createHealingFeedback(canvas,meter,reducedMotion=()=>false){
  let active=null;
  function clear(){
    if(!active)return;
    const previous=active;active=null;previous.animation.cancel();previous.heart.remove();
  }
  return {clear,play(player,cam,beforeHealth){
    clear();
    if(!Number.isFinite(beforeHealth)||!shouldShowHealingHeart(beforeHealth,player))return;
    const canvasRect=canvas.getBoundingClientRect(),meterRect=meter.getBoundingClientRect();
    if(canvasRect.width<=0||meterRect.width<=0)return;
    const flight=healingFlight(player,cam,canvasRect,meterRect),document=canvas.ownerDocument;
    const heart=document.createElement('img');heart.className='healing-heart-flight';heart.src=HEART_IMAGE;heart.alt='';heart.draggable=false;heart.setAttribute('aria-hidden','true');heart.style.width=`${flight.width}px`;heart.style.height=`${flight.height}px`;
    const reduced=reducedMotion(),frames=reduced?[
      {transform:flight.frames.at(-1).transform,opacity:1},
      {transform:flight.frames.at(-1).transform,opacity:0}
    ]:flight.frames;
    document.body.append(heart);
    const animation=heart.animate(frames,{duration:reduced?180:900,easing:'ease-in-out',fill:'both'});
    active={heart,animation};
    const cleanup=()=>{heart.remove();if(active?.heart===heart)active=null;};
    animation.finished.then(cleanup,cleanup);
  }};
}
