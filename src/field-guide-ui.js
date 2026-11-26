import {CREATURES,createGuideStore,encounteredCreatures} from './field-guide.js';
import {SEAL_URLS} from './seals.js';
import {JELLYFISH_URLS} from './jellyfish.js';
import {releaseImageURL,releaseImageSource} from './release-images.js';
export function createFieldGuide({storage,getArt,onOpen,onClose}){
 const $=id=>document.getElementById(id),book=$('field-guide-open'),modal=$('field-guide'),list=$('guide-list'),detail=$('guide-detail'),store=createGuideStore(storage);
 const paper=modal.querySelector('.guide-paper');
 const fitPaper=()=>{paper.style.width=`${modal.clientHeight}px`;paper.style.height=`${modal.clientWidth}px`;};
 new ResizeObserver(fitPaper).observe(modal);
 const pending=new Map();let selected=CREATURES[0].id,noticeTimer;
 async function image(url){
  const art=getArt();if(art.images.has(url))return art.images.get(url);
  if(!pending.has(url))pending.set(url,new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{try{const source=releaseImageSource(url,im);art.images.set(url,source);resolve(source);}catch(e){reject(e);}};im.onerror=()=>reject(Error('image'));im.src=releaseImageURL(url);}).catch(e=>{pending.delete(url);throw e;}));
  return pending.get(url);
 }
 async function paint(canvas,entry){
  const art=getArt();let url,rect;
  if(entry.id==='penguin'){
   const clip=art.character.animations.idle,f=clip.frames[0],[x,y,w,h]=f.contentBounds;url=art.CHARACTER+clip.spritesheet;rect=[f.x+x,y,w,h];
  }else if(entry.id==='leopard'||entry.id==='fur')url=SEAL_URLS[entry.id==='leopard'?0:1];
  else if(entry.id==='jellyfish')url=JELLYFISH_URLS[0];
  else{const sprite=art.sprites.get(entry.sprite);url=sprite.url||art.ENV+sprite.file;const r=sprite.rect;rect=[r.x,r.y,r.w,r.h];}
  try{
   const im=await image(url);if(!canvas.isConnected)return;
   rect??=[0,0,entry.id==='jellyfish'?im.width/3:im.width,im.height];
   const [x,y,w,h]=rect,scale=Math.min((canvas.width-16)/w,(canvas.height-16)/h);
   canvas.getContext('2d').drawImage(im,x,y,w,h,(canvas.width-w*scale)/2,(canvas.height-h*scale)/2,w*scale,h*scale);
  }catch{if(canvas.isConnected){canvas.setAttribute('aria-label','插画暂时未能载入');}}
 }
 function artwork(entry,large=false){const c=document.createElement('canvas');c.width=large?640:180;c.height=large?460:114;c.setAttribute('role','img');c.setAttribute('aria-label',store.seen.has(entry.id)?entry.name:'尚未收录的生物剪影');void paint(c,entry);return c;}
 function showDetail(){
  const entry=CREATURES.find(c=>c.id===selected),seen=store.seen.has(selected);detail.replaceChildren();detail.classList.toggle('locked',!seen);
  detail.append(artwork(entry,true));
  for(const [tag,text] of [['small',seen?entry.group:'等待相遇'],['h3',seen?entry.name:'尚未收录'],['p',seen?entry.text:'继续沿着海湾旅行，遇见它时，这一页就会亮起来。']]){const node=document.createElement(tag);node.textContent=text;detail.append(node);}
  for(const b of list.children)b.setAttribute('aria-pressed',String(b.dataset.id===selected));
 }
 function refresh(){
  $('guide-count').textContent=`已收录 ${store.seen.size} / ${CREATURES.length} 种生物`;
  list.replaceChildren();
  for(const entry of CREATURES){const seen=store.seen.has(entry.id),b=document.createElement('button');b.type='button';b.className='guide-entry'+(seen?'':' locked');b.dataset.id=entry.id;b.setAttribute('aria-label',seen?entry.name:'尚未收录的生物');b.append(artwork(entry));const name=document.createElement('span');name.textContent=seen?entry.name:'未相遇';b.append(name);b.onclick=()=>{selected=entry.id;showDetail();};list.append(b);}
  showDetail();
 }
 book.onclick=()=>{if(!getArt()||modal.open)return;onOpen();book.classList.remove('has-new');$('guide-notice').textContent='';clearTimeout(noticeTimer);refresh();modal.showModal();fitPaper();};
 $('guide-close').onclick=()=>modal.close();
 modal.addEventListener('close',()=>{onClose();book.focus({preventScroll:true});});
 return {observe(state,level){
  const added=store.discover(encounteredCreatures(state,level));if(!added.length)return;
  book.classList.add('has-new');$('guide-notice').textContent='手记新增：'+added.map(id=>CREATURES.find(c=>c.id===id).name).join('、');
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('guide-notice').textContent='',4000);
 }};
}
