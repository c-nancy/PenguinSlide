const HEART_IMAGE=new URL('../assets/ui/health-heart.png',import.meta.url).href;

export function healthHeartFills(health){
  const value=Math.max(0,Math.min(100,Number.isFinite(health)?health:0));
  return Array.from({length:5},(_,index)=>Math.max(0,Math.min(1,(value-index*20)/20)));
}

export function createHealthHUD(meter){
  const hearts=Array.from({length:5},()=>{
    const slot=meter.ownerDocument.createElement('span');slot.className='health-heart';slot.setAttribute('aria-hidden','true');
    for(const name of ['heart-empty','heart-fill']){
      const heart=meter.ownerDocument.createElement('img');heart.className=name;heart.src=HEART_IMAGE;heart.alt='';heart.draggable=false;slot.append(heart);
    }
    meter.append(slot);return slot;
  });
  let previous;
  return health=>{
    const value=Math.max(0,Math.min(100,Number.isFinite(health)?health:0));
    if(value===previous)return;previous=value;
    healthHeartFills(value).forEach((fill,index)=>hearts[index].style.setProperty('--heart-fill',`${fill*100}%`));
    meter.setAttribute('aria-valuenow',String(value));
  };
}
