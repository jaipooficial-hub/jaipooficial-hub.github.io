import { SEGMENT_LENGTH, DRAW_DISTANCE, LANES, TRAFFIC_COLORS } from './config.js?v=nitro2';
import { createRoadSegments, createProjection, roadAt } from './road.js?v=nitro2';
import { drawShape } from './canvas-view.js?v=nitro2';
import { loadCarSheet, drawCarSprite, playerSprite } from './car-sprites.js?v=nitro2';
import { drawLandscape, drawRoadsideTree, drawGroundDetail, drawPixelSprite } from './scenery.js?v=nitro2';
import { drawInstruments, drawOverlay, drawPickup } from './instruments.js?v=nitro2';

const segments = createRoadSegments();
let sprites = { player:{}, traffic:[], baseWidth:1 };
export async function loadCarSprites() { sprites = await loadCarSheet(); }

function quad(ctx,color,far,near,left,right) {
  drawShape(ctx,{x1:near.x+near.w*left,y1:near.y,x2:near.x+near.w*right,y2:near.y,
    x3:far.x+far.w*right,y3:far.y,x4:far.x+far.w*left,y4:far.y,color});
}
function clipAt(ctx, bottom) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0,0,ctx.canvas.width,Math.round(bottom));
  ctx.clip();
}
function drawRoad(ctx,s,project) {
  const base=Math.floor(s.distance/SEGMENT_LENGTH);
  const visible=[], occlusion=new Map();
  let clip=ctx.canvas.height;
  // Lead into the bottom edge of the frame, then hide the back of each crest.
  for(let n=base-3;n<=base+DRAW_DISTANCE;n++){
    const near=project(n*SEGMENT_LENGTH), far=project((n+1)*SEGMENT_LENGTH);
    occlusion.set(n,clip);
    if(far.y>=clip || near.y<=far.y) continue;
    visible.push({n,near,far,clip});
    clip=far.y;
  }
  for(let i=visible.length-1;i>=0;i--){
    const {n,near,far,clip}=visible[i];
    const seg=segments[(n+segments.length)%segments.length];
    clipAt(ctx,clip);
    ctx.fillStyle=seg.grassColor;
    ctx.fillRect(0,Math.round(far.y),ctx.canvas.width,Math.round(near.y)-Math.round(far.y));
    quad(ctx,'#1d6762',far,near,-1.16,1.16);
    quad(ctx,'#f5b677',far,near,-1.135,1.135);
    quad(ctx,'#222943',far,near,-1.10,1.10);
    quad(ctx,seg.rumbleColor,far,near,-1.084,1.084);
    quad(ctx,'#fff0cc',far,near,-1.015,1.015);
    quad(ctx,seg.roadColor,far,near,-.995,.995);
    if(seg.showLaneStripe)for(let lane=1;lane<LANES;lane++){
      const edge=lane*2/LANES-1;
      quad(ctx,'#f9eed8',far,near,edge-.011,edge+.011);
    }
    drawGroundDetail(ctx,n,project(n*SEGMENT_LENGTH+2));
    ctx.restore();
  }
  return occlusion;
}
function drawPost(ctx,p) {
  const w=Math.max(2,Math.round(p.w*.028)),h=Math.max(4,Math.round(p.w*.145));
  const x=Math.round(p.x-w/2),y=Math.round(p.y-h);
  ctx.fillStyle='#19233b';ctx.fillRect(x-1,y-1,w+2,h+1);
  ctx.fillStyle='#fff3d2';ctx.fillRect(x,y,w,h);
  ctx.fillStyle='#ff4755';ctx.fillRect(x,y+1,w,Math.ceil(h*.33));
}
function drawExplosion(ctx,p,life){
  const progress=1-life/.45;
  const size=Math.max(3,Math.round(p.w*.24*(1+progress)));
  const x=Math.round(p.x),y=Math.round(p.y-size*.55);
  for(let i=0;i<12;i++){
    const radius=Math.round(size*(.18+progress)*(.55+(i%3)*.3));
    const side=Math.ceil(size*(1-progress)*.62);
    ctx.fillStyle=['#f64444','#ff9432','#ffe862'][i%3];
    ctx.fillRect(x+Math.round(Math.cos(i*2.4)*radius-side/2),y+Math.round(Math.sin(i*2.4)*radius-side/2),side,side);
  }
}
// At range, a full-size sprite loses the roof and lamps when sampled down.
// Native silhouettes keep both lamps and the lane colour visible at all times.
const tinyCar=['..ddd..','.dsssd.','dbbbbbd','drdbdrd','ddwwwdd','.d...d.'];
const farCar=['...ddddddd...','..dbbbbbbbd..','..dscccccsd..','.dbdddddddbd.',
  'dbbbbbbbbbbbd','drrddwwwddrrd','dbbbbbbbbbbbd','dddkkkkkkkddd','.dd.......dd.'];
const paints=TRAFFIC_COLORS.map(rgb=>({
  d:'#13142a',b:'rgb('+rgb.join(',')+')',r:'#ff423c',w:'#fff6cc',k:'#272539',s:'#a1edff',c:'#464d81'
}));
function drawTraffic(ctx,obj,p) {
  const w=Math.max(7,Math.round(p.w*.35));
  ctx.fillStyle='#242138';
  ctx.fillRect(Math.round(p.x-w/2),Math.round(p.y)-1,w,2);
  if(w<18){
    const rows=w<10?tinyCar:farCar;
    drawPixelSprite(ctx,rows,p.x-rows[0].length/2,p.y-rows.length,1,paints[obj.color]);
  } else drawCarSprite(ctx,sprites.traffic[obj.color],p.x,p.y,w,sprites.baseWidth);
}
function drawObjects(ctx,s,project,occlusion) {
  const {width,height}=ctx.canvas;
  const objects=[];
  for(let n=1;n<=14;n++){
    const z=(Math.floor(s.distance/25)+n)*25;
    objects.push({z,x:-1.18,post:true},{z,x:1.18,post:true});
    const treeZ=z-(((z/25)%2)*8);
    objects.push({z:treeZ,x:-1.58-((z/25)%3)*.39,tree:true});
    objects.push({z:z+12,x:1.66+((z/25)%2)*.48,tree:true});
  }
  for(const car of s.traffic)if(!car.destroyed&&car.z>s.distance-3&&car.z<s.distance+350)objects.push(car);
  for(const item of s.pickups)if(item.z>s.distance-2&&item.z<s.distance+300)objects.push(item);
  for(const bullet of s.bullets)objects.push({...bullet,bullet:true});
  for(const effect of s.effects)if(effect.z>s.distance-2)objects.push({...effect,effect:true});
  objects.sort((a,b)=>b.z-a.z);
  for(const obj of objects) {
    const p=project(obj.z,obj.x),gap=obj.z-s.distance;
    if(!p||p.x<-120||p.x>width+120||p.y>height+100)continue;
    const limit=occlusion.get(Math.floor(obj.z/SEGMENT_LENGTH))??height;
    if(obj.kind && p.y>limit+1)continue;
    clipAt(ctx,limit);
    if(obj.tree)drawRoadsideTree(ctx,p);
    else if(obj.post)drawPost(ctx,p);
    else if(obj.kind)drawPickup(ctx,obj,p,gap,s.elapsed);
    else if(obj.bullet){
      const w=Math.max(2,Math.round(p.w*.027)),h=Math.max(4,Math.round(p.w*.1));
      const x=Math.round(p.x-w/2),y=Math.round(p.y-p.scale*obj.height-h);
      ctx.fillStyle='#ff6b23';ctx.fillRect(x-1,y-1,w+2,h+2);
      ctx.fillStyle='#fff87d';ctx.fillRect(x,y,w,h);
    } else if(obj.effect)drawExplosion(ctx,p,obj.life);
    else drawTraffic(ctx,obj,p);
    ctx.restore();
  }
}
function drawPlayer(ctx,s,p){
  const w=Math.round(p.w*.36), x=Math.round(p.x);
  const maxLift=Math.min(ctx.canvas.height*.24,68);
  const lift=maxLift*(1-Math.exp(-s.airHeight*p.scale/maxLift));
  const y=Math.round(p.y-lift), shadow=Math.round(w/(1+s.airHeight*.1));
  ctx.fillStyle='#212037';ctx.fillRect(x-Math.floor(shadow/2),Math.round(p.y)-2,shadow,4);
  if(s.phase==='racing'&&s.flash>0&&Math.floor(s.flash*16)%2)return;
  drawCarSprite(ctx,playerSprite(sprites.player,s),x,y,w,sprites.baseWidth);
  if(s.boosting)for(const dir of [-1,1]){
    const dx=x+dir*Math.round(w*.28);
    const h=8+Math.floor(s.elapsed*40)%4;
    ctx.fillStyle='#236eff';ctx.fillRect(dx-3,y-3,7,h);ctx.fillRect(dx-2,y+h-3,5,3);
    ctx.fillStyle='#42faff';ctx.fillRect(dx-2,y-3,5,h-2);
    ctx.fillStyle='#fff';ctx.fillRect(dx-1,y-3,3,5);
  }
}
export function drawRace(ctx,s,best=0) {
  ctx.imageSmoothingEnabled=false;
  const {width,height}=ctx.canvas;
  const project=createProjection(s.x,s.distance,width,height);
  drawLandscape(ctx,roadAt(s.distance).heading);
  const occlusion=drawRoad(ctx,s,project);
  drawObjects(ctx,s,project,occlusion);
  drawPlayer(ctx,s,project(s.distance,s.x));
  drawInstruments(ctx,s);
  if(s.phase!=='racing')drawOverlay(ctx,s,best);
}
