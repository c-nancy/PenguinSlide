export const GRAVEL_URL=new URL('../assets/terrain/gravel/gravel-ground-repeat.png',import.meta.url).href;
export const GRAVEL_WALL_URL=new URL('../assets/terrain/walls/soil-gravel-wall-repeat.png',import.meta.url).href;
export const GRAVEL_SURFACE={y:-2,wallStart:16};
export function drawGravelWall(c,art,s,cam,solids){
 if(s.kind!=='gravel')return false;
 const image=art.images.get(GRAVEL_WALL_URL);if(!image)return false;
 const joins=(x,y,left)=>solids.some(n=>n!==s&&n.kind==='gravel'&&n.bottom>=s.bottom&&
  Math.abs((left?n.x2:n.x1)-x)<.01&&Math.abs((left?n.y2:n.y1)-y)<.01);
 // Adjacent slopes share a world-aligned texture. A tiny overlap at internal
 // edges prevents independently antialiased clips from exposing the background.
 const left=s.x1-(joins(s.x1,s.y1,true)?.75:0),right=s.x2+(joins(s.x2,s.y2,false)?.75:0);
 const top=art.images.get(GRAVEL_URL)?GRAVEL_SURFACE.wallStart:0;
 c.save();c.beginPath();c.moveTo(left-cam.x,s.y1+top-cam.y);c.lineTo(right-cam.x,s.y2+top-cam.y);
 c.lineTo(right-cam.x,s.bottom-cam.y);c.lineTo(left-cam.x,s.bottom-cam.y);c.closePath();c.clip();
 const tile=320,x0=Math.floor(Math.max(left,cam.x)/tile)*tile;
 const y0=Math.floor(Math.max(Math.min(s.y1,s.y2)+top,cam.y)/tile)*tile;
 for(let x=x0;x<Math.min(right,cam.x+(cam.width||1440));x+=tile)
  for(let y=y0;y<s.bottom&&y<cam.y+(cam.height||900);y+=tile)
   c.drawImage(image,x-cam.x,y-cam.y,tile+.5,tile+.5);
 c.restore();return true;
}
export function drawGravel(c,art,s,cam,snowCaps=[]){
 const image=art.images.get(GRAVEL_URL);if(!image)return;
 const width=s.x2-s.x1,tile=360,height=tile*image.height/image.width;
 c.save();c.translate(s.x1-cam.x,s.y1-cam.y);c.transform(1,(s.y2-s.y1)/width,0,1,0,0);
 const covered=snowCaps.filter(cap=>cap.x2>s.x1&&cap.x1<s.x2).sort((a,b)=>a.x1-b.x1);
 c.beginPath();let cursor=0;
 for(const cap of covered){const left=Math.max(0,cap.x1-s.x1),right=Math.min(width,cap.x2-s.x1);if(left>cursor)c.rect(cursor,-18,left-cursor,height+18);cursor=Math.max(cursor,right);}
 if(cursor<width)c.rect(cursor,-18,width-cursor,height+18);c.clip();
 const start=Math.max(0,Math.floor((cam.x-s.x1)/tile)*tile);
 for(let x=start;x<width&&x<cam.x-s.x1+(cam.width||1440)+tile;x+=tile)c.drawImage(image,x,GRAVEL_SURFACE.y,tile+.5,height);
 c.restore();
}
