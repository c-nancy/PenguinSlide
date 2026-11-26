import {clipIceBottom,drawIceBottom,drawCaveRoof} from './bottom-edge.js';
import {fishDrift} from './fish-motion.js';
import {drawReef} from './reefs.js';
import {drawBreakableWalls} from './ice-gates.js';
import {drawThin} from './thin-ice.js';
import {drawSeals} from './seals.js';
import {drawJellyfish} from './jellyfish.js';
import {drawRings} from './bubble-rings.js';
import {drawSnowAction,drawSnowballs} from './snowballs.js';
import {drawSnowAccumulation,permanentSnowCaps} from './snow-accumulation.js';
import {drawGravel,drawGravelWall,GRAVEL_URL,GRAVEL_WALL_URL,GRAVEL_SURFACE} from './gravel.js';
import {drawAmbientBubbles} from './ambient-bubbles.js';
import {drawDizzyEffect} from './dizzy-effect.js';
import {drawImpactEffects} from './impact-effects.js';
import {CONFIG,remainingCharge} from './physics.js';
import {surfaceAt} from './level.js';
import {buoySurfaceY} from './tides.js';
import {waterBackgroundFrame,visibleWaterRegions} from './water-background.js';
import {drawSprite,animationFrame,surfaceTransform} from './art.js';
import {characterMotion} from './character-state.js';
import {drawEnergyBubbles} from './energy-bubbles.js';
import {drawCurrents} from './current-art.js';
import {drawGroundedSprite} from './grounded-art.js';
import {drawCheckpointFamily} from './checkpoint-family.js';
import {SNOW_CAP} from './snow-cap.js';
import {drawWallPencilEdges} from './pencil-edge.js';
import {snowCapStrip} from './snow-cap-ends.js';
import {drawFloatingIce} from './floating-ice.js';
import {modularSlab} from './modular-slab.js';
import {drawWallCracks} from './wall-cracks.js';
import {drawTutorialKeys} from './tutorial-guidance.js';
import {rockBounds} from './rock-outline.js';
import {rockAppearance} from './stone-animation.js';
import {drawBirds} from './birds.js';
import {VIEW_WIDTH,VIEW_HEIGHT as H} from './camera.js';
export {resetPose} from './character-state.js';
function polygon(c,s,cam){c.beginPath();c.moveTo(s.x1-cam.x,s.y1-cam.y);c.lineTo(s.x2-cam.x,s.y2-cam.y);c.lineTo(s.x2-cam.x,s.bottom-cam.y);c.lineTo(s.x1-cam.x,s.bottom-cam.y);c.closePath();}
function terrain(c,art,s,cam,solids,seabed,snowCaps,createdSnow=[]){
  const W=cam.width??VIEW_WIDTH;
  if(s.kind==='weak-wall')return;
  if(s.kind==='reef'){
    drawReef(c,art,s,cam);
    // Only grounded reefs need their cropped foot buried in pebbles.
    // Suspended obstacles retain their open lower swimming passage.
    const seabedY=s.seabedY??s.bottom;
    if(seabedY<seabed-1)return;
    c.save();c.beginPath();c.rect(s.x1-cam.x,seabedY-cam.y-28,s.x2-s.x1,74);c.clip();
    const left=Math.max(s.x1,cam.x),right=Math.min(s.x2,cam.x+W);
    for(let x=Math.floor(left/240)*240;x<right;x+=240)
      drawSprite(c,art,'seabed',x-cam.x,seabedY-cam.y-28,252,74);
    c.restore();return;
  }
  if(s.wallSection){
    if(art.wallTexture)c.drawImage(art.wallTexture,s.x1-cam.x,s.y1-cam.y,s.x2-s.x1,s.bottom-s.y1);
    drawWallPencilEdges(c,art,{...s,y1:s.y1-SNOW_CAP.wallStart,y2:s.y2-SNOW_CAP.wallStart},solids,cam);return;
  }
  if(s.thin&&s.phase!=='intact')return;
  if(s.caveRoof&&drawCaveRoof(c,art,s,cam)){
    c.save();clipIceBottom(c,s,cam);drawWallCracks(c,art,s,cam);c.restore();return;
  }
  const t=surfaceTransform(s,cam),height=s.bottom-Math.min(s.y1,s.y2);
  if(s.kind==='floe'||s.kind==='tunnel'){
    // These sprites already contain their own irregular ice silhouette.
    // Leave transparent corners clear instead of backing them with a box.
    c.save();if(s.kind==='tunnel')clipIceBottom(c,s,cam);else{polygon(c,s,cam);c.clip();}
    const slab=s.kind==='tunnel'?modularSlab(art,t.width,s.bottom-s.y1):null;
    if(slab){c.save();c.transform(1,t.slope,0,1,t.x,t.y);c.drawImage(slab.canvas,0,slab.y,slab.width,slab.height);c.restore();drawWallCracks(c,art,s,cam);}
    else drawFloatingIce(c,art,s,cam);
    c.restore();if(s.kind==='tunnel')drawIceBottom(c,art,s,cam);return;
  }
  if(!drawGravelWall(c,art,s,cam,solids)){
  c.save();if(s.roughBottom)clipIceBottom(c,s,cam);else{polygon(c,s,cam);c.clip();}
  c.transform(1,t.slope,0,1,t.x,t.y);
  const source=art.sprites.get('ice-wall-repeat')||art.sprites.get('ice-cliff');
  const gravelWall=s.kind==='gravel'&&art.images.get(GRAVEL_WALL_URL);
  const image=gravelWall||art.wallTexture||art.images.get(source.url||art.ENV+source.file);
  const r=gravelWall||art.wallTexture?{x:0,y:0,w:image.width,h:image.height}:source.rect;
  const tile=320,start=Math.max(0,Math.floor((cam.x-s.x1)/tile)*tile);
  // Keep the wall behind the opaque gravel band so its transparent peaks
  // retain their natural outline instead of revealing a straight wall top.
  const wallStart=s.kind==='gravel'&&art.images.get(GRAVEL_URL)?GRAVEL_SURFACE.wallStart:s.snowCap===false?0:SNOW_CAP.wallStart;
  for(let x=start;x<t.width&&x<cam.x-s.x1+W+tile;x+=tile){
    for(let y=wallStart;y<height+tile;y+=tile){
      c.drawImage(image,r.x,r.y,r.w,r.h,x,y,tile+.5,tile+.5);
    }
  }
  c.restore();
  }
  if(s.kind!=='gravel'){c.save();if(s.roughBottom)clipIceBottom(c,s,cam);drawWallCracks(c,art,s,cam);c.restore();}
  drawWallPencilEdges(c,art,s,solids,cam);
  if(s.roughBottom)drawIceBottom(c,art,s,cam);
  if(s.kind==='gravel')drawGravel(c,art,s,cam,createdSnow.filter(cap=>solids[cap.snowSourceIndex]===s));
  else if(s.snowCap!==false)snowCaps.push(s);
}
function snowCap(c,art,s,cam,solids){
  const W=cam.width??VIEW_WIDTH,t=surfaceTransform(s,cam),tile=320;
  const start=Math.max(0,Math.floor((cam.x-s.x1)/tile)*tile);
  // Preserve the snow's top silhouette instead of clipping it to a straight
  // collision edge. Only the platform's horizontal extent limits this layer.
  const cap=art.snowCapTexture;
  if(cap){
    c.save();c.transform(1,t.slope,0,1,t.x,t.y);
    const strip=snowCapStrip(art,s,solids);
    if(strip)c.drawImage(strip.canvas,strip.x,strip.y,strip.width,strip.height);
    else{
      c.beginPath();c.rect(0,SNOW_CAP.y,t.width,SNOW_CAP.height);c.clip();
      for(let x=start;x<t.width&&x<cam.x-s.x1+W+tile;x+=SNOW_CAP.width)
        c.drawImage(cap,0,0,cap.width,cap.height,x,SNOW_CAP.y,SNOW_CAP.width+.5,SNOW_CAP.height);
    }
    c.restore();
  }
}
function penguin(c,art,p,cam,time,level,menu=false){
  if(!menu&&drawSnowAction(c,art,p,cam))return;
  const {pose,walkTime,landAge,facing,swimTilt}=characterMotion(p,time,menu);
  const clip=art.character.animations[pose];
  const frame=pose==='landing'?clip.frames[p.grounded?animationFrame(clip,.15+landAge):0]:clip.frames[animationFrame(clip,pose==='walk'?walkTime:time)];
  const scale=(pose==='slide'||pose==='swim'?69/clip.frames[0].contentBounds[2]:48/clip.frames[0].contentBounds[3])*(menu?3.25:1);
  const [bx,by,bw,bh]=frame.contentBounds,x=menu?(cam.width??VIEW_WIDTH)/2:p.x-cam.x,y=menu?445:p.y-cam.y+(p.grounded?3+(p.onGravel?6:0):0);
  let tilt=0;
  if(pose==='swim')tilt=swimTilt;
  else if(p.grounded){
    if(pose!=='idle'){
      const ground=level.solids.find(s=>p.x>=s.x1&&p.x<=s.x2&&Math.abs(surfaceAt(s,p.x)-p.y-CONFIG.halfHeight)<5);
      if(ground)tilt=Math.atan2(ground.y2-ground.y1,ground.x2-ground.x1);
    }
  }
  else if(!menu)tilt=Math.max(-.32,Math.min(.32,p.vy*.0003))*facing;
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(facing,1);
  const anchorY=menu?0:p.grounded?CONFIG.halfHeight:-bh*scale/2;
  c.drawImage(art.images.get(art.CHARACTER+clip.spritesheet),frame.x+bx,by,bw,bh,-bw*scale/2,anchorY-(p.grounded||menu?bh*scale:0),bw*scale,bh*scale);
  c.restore();
  if(!menu){
    const hx=bw*scale*(pose==='swim'||pose==='slide'?.36:.24)*facing;
    const hy=anchorY+bh*scale*(p.grounded?-.9:.12);
    drawDizzyEffect(c,art,p,x+hx*Math.cos(tilt)-hy*Math.sin(tilt),y+hx*Math.sin(tilt)+hy*Math.cos(tilt));
  }
}
const PROP_SIZE={cairn:[36,34],signpost:[73,66],rocks:[100,45],buoy:[42,66],footprints:[88,24],'cave-arch':[210,150],'ice-cracks':[100,82],envelope:[38,25],'home-lighthouse':[260,285],lighthouse:[100,155],checkpoint:[96,25.47]};
const GROUND_PROPS=new Set(['cairn','signpost','rocks','footprints','envelope','home-lighthouse','lighthouse','checkpoint']);
function decorations(c,art,level,cam,behind=false){
  const W=cam.width??VIEW_WIDTH;
  for(const item of level.decorations||[]){
    const layer=item.layer==='seabed'?'seabed':item.kind==='cave-arch';
    if(layer!==behind)continue;
    const [dw,dh]=PROP_SIZE[item.kind]||[60,60],w=item.w||dw,h=item.h||dh;
    if(item.x+w<cam.x||item.x-w>cam.x+W)continue;
    c.save();if(behind===true)c.globalAlpha=.42;
    if(GROUND_PROPS.has(item.kind))drawGroundedSprite(c,art,item.kind,level,cam,item.x,item.y,w,h);
    else drawSprite(c,art,item.kind,item.x-w/2-cam.x,(item.kind==='buoy'?buoySurfaceY(item,level):item.y)-h-cam.y+(item.kind==='buoy'?h*.4:0),w,h);
    c.restore();
  }
}
function landmarks(c,art,level,cam,p,mode){
  const W=cam.width??VIEW_WIDTH;
  for(const [index,cp] of (level.checkpoints||[]).entries()){
    const x=cp.x-cam.x,y=cp.y+CONFIG.halfHeight-cam.y;
    if(x< -170||x>W+100)continue;
    const nest=art.sprites.get('checkpoint'),w=96,h=w*nest.rect.h/nest.rect.w;
    drawGroundedSprite(c,art,'checkpoint',level,cam,cp.x,cp.y+CONFIG.halfHeight,w,h);
    drawCheckpointFamily(c,art,level,cam,cp,index,p);
  }
  const goal=level.goal;if(!goal)return;
  const x=goal.x-cam.x,y=goal.y-cam.y;
  if(x< -360||x>W+360)return;
  if(goal.kind==='lighthouse'){
    // Keep the porch over the goal, but ground the whole rock foundation.
    c.save();const glow=c.createRadialGradient(x,y-30,2,x,y-30,90);glow.addColorStop(0,'#d6b66a55');glow.addColorStop(1,'#d6b66a00');c.fillStyle=glow;c.fillRect(x-90,y-120,180,180);c.restore();
    drawGroundedSprite(c,art,'home-lighthouse',level,cam,goal.x,goal.y,290,310,.78);
  }else if(goal.kind==='beacon')drawGroundedSprite(c,art,'lighthouse',level,cam,goal.x,goal.y,104,158);
  else if(goal.kind==='shore')drawGroundedSprite(c,art,'finish-flag',level,cam,goal.x+50,goal.y,62,76);
  else if(goal.kind==='cave-exit')drawGroundedSprite(c,art,'finish-flag',level,cam,goal.x+45,goal.y,62,76);
}
function scenery(c,art,level,cam,sy){
  const W=cam.width??VIEW_WIDTH;
  const width=Math.max(1800,W+level.width*.07),height=width*1024/1536;
  const seaBlend=level.openSeaFrom===undefined?0:Math.max(0,Math.min(1,(cam.x+W*.45-level.openSeaFrom)/700));
  const backdrop=(theme,opacity)=>{
    if(opacity<=0)return;
    const url=art.backgrounds?.get(theme)||art.ENV+'coast-background.png';
    c.save();c.globalAlpha=opacity*(theme==='cave'?.72:1);
    const x=Math.min(0,-cam.x*.07);
    if(theme==='cave')c.drawImage(art.images.get(url),x,-120-cam.y*.12,width,960);
    else c.drawImage(art.images.get(url),x,sy-height*.72,width,height);
    c.restore();
  };
  const theme=level.theme||'coast';
  backdrop(theme,1-seaBlend);backdrop('home',seaBlend);
  if(level.goal?.kind==='lighthouse'&&(theme==='ridge'||theme==='home'||seaBlend>0)){
    const home=theme==='home'||seaBlend>0;
    const size=home?60:36,x=1040-cam.x*.025,y=sy+2;
    c.save();c.globalAlpha=home?.64*(seaBlend||1):.42;
    drawSprite(c,art,'home-lighthouse',x,y-size,size*.94,size);c.restore();
  }
}
export function render(c,state,level){
  const {p,cam,time,particles,mode,art}=state;
  const W=cam.width??VIEW_WIDTH;
  c.clearRect(0,0,W,H);c.fillStyle='#f2ecdf';c.fillRect(0,0,W,H);if(!art)return;
  const sy=level.waterY-cam.y,bed=level.bottom-cam.y;
  const waterBackground=waterBackgroundFrame(level,cam);
  scenery(c,art,level,cam,waterBackground.horizonY);
  if(level.tide){
    c.save();c.strokeStyle='#69685c';c.globalAlpha=.45;c.lineWidth=1;
    for(const [left,right] of level.waters)for(const x of [left+12,right-32])for(const y of [level.source.waterY-level.tide.amplitude,level.source.waterY+level.tide.amplitude]){
      c.beginPath();c.moveTo(x-cam.x,y-cam.y);c.lineTo(x+20-cam.x,y-cam.y);c.stroke();
    }
    c.restore();
  }
  const regions=visibleWaterRegions(level,cam,W);
  if(regions.some(r=>r.waterY-cam.y<H)){
    c.save();c.beginPath();for(const r of regions)c.rect(r.left-cam.x,Math.max(0,r.waterY-cam.y),r.right-r.left,H);c.clip();
    // The parallax image must still cover the screen at the far end of long levels.
    const underwaterX=Math.min(0,-cam.x*.045);
    const underwaterWidth=Math.max(1580,W+Math.max(0,level.width-W+120)*.045+16);
    c.drawImage(art.images.get(art.backgrounds?.get('underwater')||art.ENV+'underwater-background.png'),underwaterX,waterBackground.underwaterY,underwaterWidth,waterBackground.underwaterHeight);
    c.globalAlpha=.45;
    for(let i=0;i<12;i++){const bx=i*370+110,by=(level.source||level).waterY+150+(i*83%400),drift=fishDrift(bx,by,time,i),x=bx-cam.x+drift.x,y=by-cam.y+drift.y;if(x>-150&&x<W+100){
      const id=['fish','fish-school-02','fish-school-03'][i%3],sprite=art.sprites.get(id)||art.sprites.get('fish');
      const height=sprite?.rect?76*sprite.rect.h/sprite.rect.w:42;
      drawSprite(c,art,sprite?.id||'fish',x,y,76,height);
    }}
    c.restore();
  }
  if(mode!=='menu'){
    drawCurrents(c,art,level,cam,time);
    c.save();c.beginPath();for(const r of regions)c.rect(r.left-cam.x,r.waterY-cam.y,r.right-r.left,Math.max(0,level.bottom-r.waterY));c.clip();
    drawAmbientBubbles(c,art,state.ambientBubbles,cam,time);c.restore();
  }
  // Kelp includes its own rock base; bury that behind the continuous pebble
  // row rather than painting a second set of stone outlines on top of it.
  for(let x=Math.floor(cam.x/480)*480;x<cam.x+W+480;x+=480){
    const index=((x/480)%3+3)%3,id=['kelp','kelp-02','kelp-03'][index],sprite=art.sprites.get(id)||art.sprites.get('kelp');
    const ratio=sprite?.rect?sprite.rect.w/sprite.rect.h:65/94,height=Math.min(94,96/ratio),width=height*ratio;
    drawSprite(c,art,sprite?.id||'kelp',x+92-cam.x-width/2,bed+8-height,width,height);
  }
  decorations(c,art,level,cam,'seabed');
  // Camera limits keep the seabed lower edge at the viewport bottom.
  for(let x=Math.floor(cam.x/240)*240;x<cam.x+W+240;x+=240)
    drawSprite(c,art,'seabed',x-cam.x,bed-28,252,74);
  // Draw a continuous surface behind the terrain. Low receiving ramps start
  // underwater, so cutting the waves at the ramp's x1 leaves a visible seam.
  for(const region of regions){const surfaceY=region.waterY-cam.y;
    if(surfaceY<=-25||surfaceY>=H)continue;
    c.save();c.beginPath();c.rect(region.left-cam.x,surfaceY-7,region.right-region.left,28);c.clip();
    for(let x=Math.floor(cam.x/180)*180;x<cam.x+W;x+=180)drawSprite(c,art,'waterline',x-cam.x,surfaceY-6+Math.sin(time*2)*1.2,184,23);
    c.restore();
  }
  if(mode!=='menu'){
    for(const gate of level.gateActors||[])if(gate.open&&gate.fill<1){
      c.save();c.strokeStyle='#708a87';c.globalAlpha=.6;
      for(let i=0;i<5;i++){
        const x=gate.x1+40+(time*90+i*42)%360-cam.x,y=gate.y1+50+i*30-cam.y;
        c.beginPath();c.moveTo(x-15,y);c.lineTo(x,y);c.lineTo(x-5,y-4);c.stroke();
      }c.restore();
    }
    decorations(c,art,level,cam,true);
    const snowCaps=[],createdSnow=permanentSnowCaps(p,level);
    // Shore outlines stay in front of adjoining floes, including their
    // shaking and breaking frames which can extend across the shared edge.
    for(const s of level.solids)if(s.kind==='floe'&&s.x2>cam.x&&s.x1<cam.x+W)terrain(c,art,s,cam,level.solids,level.bottom,snowCaps);
    drawThin(c,art,level,cam);
    for(const s of level.solids)if(s.kind!=='floe'&&s.x2>cam.x&&s.x1<cam.x+W)terrain(c,art,s,cam,level.solids,level.bottom,snowCaps,createdSnow);
    drawBreakableWalls(c,art,level,cam);
    // Rounded snow ends overhang the platform. Paint them after every wall
    // so a taller neighbour cannot cut off that small foreground lip.
    const snowSurfaces=[...level.solids,...createdSnow];
    for(const s of [...snowCaps,...createdSnow])snowCap(c,art,s,cam,snowSurfaces);
    drawSnowAccumulation(c,art,p,level,cam);
    decorations(c,art,level,cam);
    for(const original of level.rocks||[]){
      const rock=rockAppearance(original,p);
      const bounds=rockBounds(rock);
      drawSprite(c,art,rock.sprite,bounds.left-cam.x,bounds.top-cam.y,rock.w,rock.h);
    }
    landmarks(c,art,level,cam,p,mode);
  }
  if(mode==='menu'){
    const wash=c.createLinearGradient(0,0,790,0);wash.addColorStop(0,'#f3ecdedf');wash.addColorStop(.7,'#f3ecdebc');wash.addColorStop(1,'#f3ecde00');c.fillStyle=wash;c.fillRect(0,0,790,H);
    drawSprite(c,art,art.sprites.has('floe-original-pointed')?'floe-original-pointed':'ice-floe',W/2-158,438,310,145);
  }
  for(const effect of state.waterEffects||[]){const age=time-effect.born;if(age>=0&&age<.6){c.save();c.globalAlpha=1-age/.6;drawSprite(c,art,effect.kind,effect.x-cam.x-42,sy-64-age*12,84,75);c.restore();}}
  if(mode!=='menu')drawSeals(c,art,state.seals,cam,time);
  if(mode!=='menu')drawJellyfish(c,art,level,p,cam);
  if(mode!=='menu')drawBirds(c,art,state.birds||[],cam);
  penguin(c,art,p,cam,time,level,mode==='menu');
  drawRings(c,art,state.rings,cam);
  if(mode!=='menu')drawSnowballs(c,art,p,cam);
  drawImpactEffects(c,art,state);
  if(p.wet&&mode==='playing'&&level.depthCharge!==false){
    drawEnergyBubbles(c,remainingCharge(p),p.x-cam.x,p.y-cam.y);
  }
  drawTutorialKeys(c,art,level,p,cam,mode);
  for(const a of particles){c.save();c.globalAlpha=Math.max(0,a.life/a.maxLife);if(a.kind==='bubble'){c.strokeStyle='#686b60';c.lineWidth=1;c.beginPath();c.arc(a.x-cam.x,a.y-cam.y,a.size,0,Math.PI*2);c.stroke();}else{c.fillStyle=a.kind==='hurt'?'#a7655a':a.kind==='gold'?'#a18a56':'#eee8da';c.fillRect(a.x-cam.x,a.y-cam.y,a.size,a.size);}c.restore();}
}
