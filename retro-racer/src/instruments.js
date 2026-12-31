import { drawPixelSprite } from './scenery.js?v=trafico1';

const FONT = {
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],J:[7,2,2,2,18,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,21,19,17,17,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
 '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[30,1,1,14,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],'6':[14,16,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,1,14],
 '%':[24,25,2,4,8,19,3],':':[0,4,4,0,4,4,0],'.':[0,0,0,0,0,4,4],'/':[1,2,2,4,8,8,16],'-':[0,0,0,31,0,0,0],'+':[0,4,4,31,4,4,0]
};
export function pixelText(ctx, text, x, y, color = '#f8f8e8', scale = 1) {
  text = String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  ctx.fillStyle = color;
  for (let i = 0; i < text.length; i++) for (let row = 0; row < 7; row++) {
    const bits = (FONT[text[i]] || [])[row] || 0;
    for (let col = 0; col < 5; col++) if (bits & (1 << (4 - col))) ctx.fillRect(Math.round(x + (i * 6 + col) * scale), Math.round(y + row * scale), scale, scale);
  }
}

const ink='#0c1028', white='#fff7df';
const colors={ammo:'#ffce48',fuel:'#58ffc0',nitro:'#52dfff',warning:'#ff6274'};
const palette={
  d:ink,a:'#ff9135',g:'#ffd54b',b:'#aa4e22',w:'#fff5bf',s:'#f0ffff',
  e:'#08705b',l:'#12d992',h:'#7fffd1',c:'#57eaff',v:'#2275ed',
  r:'#ff405c',p:'#ffc8b8',m:'#ae254e',t:'#bad5eb',u:'#677894'
};
const sprites={
  blast:['..r..a...r.','..ar.ag.ga.','r.agrgwga..','.agwwwggaar','..gwsswwga.','ragwwswga..','..agwwggaar','.argagrga..','.r..a..r.a.'],
  ammo:[
    '...........dddd','.........ddprrd','........dsrrrmd',
    '.......dsswrmmd','......dssstudd.','.....dcssstud..',
    '..dddsvcstud...','.drrsssvtud....','dmmssstsvd.....',
    '.dddtsturd.....','..gwdturmd.....','.gwgadurd......',
    '.wgad.dmd......','agg....d.......','a..............'
  ],
  fuel:[
    '....ddddddd....','...dhhhhhhhdddd','...dlddddlddwsd',
    '..dhhllllllled.','.dhhlllllllleed','.dhlllllsllleed',
    '.dhllllsssllled','.dhllllsssllled','.dhlllssssslled',
    '.dhlllssssslled','.dhlllssssslled',
    '.dhllllsssllled','.dhllllllllleed','.deeeeeeeeeeeed','..dddddddddddd.'
  ],
  nitro:[
    '......dd...', '.....dscd..','....dscd...', '...dscd....','..dscdddd..',
    '.dscccccvd.','dccccccvd..','ddddccvd...', '...dcvd....','..dcvd.....','..dvd......','..dd.......'
  ],
  heart:['.rrr..rrr.','rppprrrrrr','rprrrrrrrr','rrrrrrrrrm','.rrrrrrrm.','..rrrrrm..','...rrrm...','....rm....']
};
function icon(ctx, kind, x, y, scale=1) {
  drawPixelSprite(ctx,sprites[kind],x,y,scale,palette);
}
export function drawMissileBadge(ctx) { icon(ctx,'ammo',0,0); }
const rocket = [
  '....d....','...drd...','..dprmd..','..drrmd..','..dsstd..',
  '..dstud..','..dcvvd..','..dstud..','.drsturd.','drmstudrd',
  'dmdduddrd','dd.gwg.dd','...gwg...','...aga...','....a....'
];
const farRocket = ['..r..','.rrr.','.swt.','.stu.','rrtrr','d.g.d','..a..'];
export function drawMissile(ctx, obj, p, time) {
  const rows=p.w<65?farRocket:rocket, scale=p.w>=155?2:1;
  const maxLift=Math.min(ctx.canvas.height*.24,68);
  const lift=maxLift*(1-Math.exp(-Math.max(0,obj.height-.6)*p.scale/maxLift));
  const x=Math.round(p.x), y=Math.round(p.y-.6*p.scale-lift);
  drawPixelSprite(ctx,rows,x-Math.floor(rows[0].length*scale/2),y-rows.length*scale,scale,palette);
  block(ctx,Math.floor(time*24)%2?'#ffda42':'#ff6435',x,y,scale,scale*(1+Math.floor(time*30)%3));
}
function block(ctx,color,x,y,w,h) {
  ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function centered(ctx,text,x,y,color=white,scale=1) {
  pixelText(ctx,text,Math.round(x-(text.length*6-1)*scale/2),y,color,scale);
}
function plaque(ctx,x,y,w,h,accent) {
  block(ctx,ink,x+2,y,w-4,h);
  block(ctx,ink,x,y+2,w,h-4);
  block(ctx,accent,x+2,y+1,w-4,1);
}

export function drawPickup(ctx, item, p, gap, time) {
  const color=colors[item.kind], x=Math.round(p.x), y=Math.round(p.y);
  const scale=Math.max(1,Math.min(3,Math.floor(p.w/53)));
  const size=17*scale, half=Math.floor(size/2);
  // The lane marker stays on the tarmac under the floating missile or can.
  block(ctx,ink,x-half,y-1,size,3);
  block(ctx,color,x-half+1,y,size-2,1);
  const base=y-6-Math.round(1.5*Math.sin(time*4));
  for(let i=0;i<4;i++)block(ctx,color,x-3+i,base+i,7-i*2,1);
  const top=base-size-2;
  plaque(ctx,x-half-1,top-1,size+2,size+2,color);
  block(ctx,color,x-half,top+size-1,size,1);
  icon(ctx,item.kind,x-7*scale,top+scale,scale);
  if(gap<185) {
    const label=item.kind==='fuel'?'GAS':'MISILES';
    const w=label.length*6+6;
    block(ctx,ink,x-w/2,top-12,w,12);
    centered(ctx,label,x,top-10,color);
  }
}

function gauge(ctx,kind,value,x,y,w,active) {
  const low=kind==='fuel'&&value<20;
  const color=low?colors.warning:colors[kind];
  const large=ctx.canvas.height>=270;
  const scale=large && w>=106 ? 2 : 1;
  const bigIcon=large && w>=120;
  const inset=bigIcon ? 35 : 20;
  if (large) y-=6;
  plaque(ctx,x,y,w,large?35:29,color);
  icon(ctx,kind,x+3,y+(bigIcon&&kind==='fuel'?3:6),bigIcon?2:1);
  pixelText(ctx,kind==='fuel'?'GAS':'NITRO',x+inset,y+(large?9:6),color);
  const amount=(value>0 ? Math.max(1,Math.floor(value+1e-8)) : 0)+'%';
  pixelText(ctx,amount,x+w-5-amount.length*6*scale,y+6,white,scale);
  if (large) y+=6;
  const span=w-inset-5;
  block(ctx,'#313852',x+inset,y+17,span,7);
  const filled=Math.ceil(value*span/100);
  block(ctx,color,x+inset,y+17,filled,7);
  block(ctx,active?white:'#b6f7f1',x+inset,y+17,filled,1);
  for(let i=1;i<10;i++)block(ctx,ink,x+inset+Math.round(span*i/10),y+17,1,7);
}
function distance(metres) { return (metres/1000).toFixed(2)+' KM'; }

export function drawInstruments(ctx,s) {
  const {width:w,height:h}=ctx.canvas;
  const mid=Math.floor(w/2), height=29;
  block(ctx,ink,0,0,w,height);
  block(ctx,'#626898',0,height-1,w,1);
  const speed=Math.round(s.speed*3.6).toString().padStart(3,'0');
  pixelText(ctx,speed,6,7,s.boosting?colors.nitro:white,2);
  pixelText(ctx,'KM/H',44,14,'#aab8d9');
  const km=distance(s.distance);
  const span=w-164;
  const distanceX=68+Math.round(span*.19);
  centered(ctx,km,distanceX,5,white);
  centered(ctx,'TRAMO '+(s.sector+1),distanceX,16,'#aab8d9');
  const livesX=68+Math.round(span*.51);
  centered(ctx,'VIDAS',livesX,4,'#ffb1b9');
  for(let i=0;i<3;i++){
    const x=livesX-18+i*13;
    if(i<s.lives)icon(ctx,'heart',x,15);
    else drawPixelSprite(ctx,sprites.heart,x,15,1,{p:'#4a4663',r:'#4a4663',m:'#2f314e'});
  }
  const hitsX=68+Math.round(span*.83), hits=String(s.hits).padStart(2,'0');
  centered(ctx,'BAJAS',hitsX,4,'#ffb56a');
  const groupLeft=hitsX-Math.round((14+hits.length*6)/2);
  icon(ctx,'blast',groupLeft,14);
  pixelText(ctx,hits,groupLeft+14,15,white);
  icon(ctx,'ammo',w-92,7);
  pixelText(ctx,'MISILES',w-74,10,colors.ammo);
  pixelText(ctx,String(s.ammo).padStart(2,'0'),w-28,7,s.ammo<=5?colors.warning:white,2);
  const size=Math.min(140,Math.floor(w*.335));
  gauge(ctx,'fuel',s.fuel,4,h-33,size);
  gauge(ctx,'nitro',s.nitroCharge,w-size-4,h-33,size,s.boosting);
  if(s.phase==='racing'){
    const warn=s.fuel<15 && Math.floor(s.elapsed*2)%2===0;
    const text=s.messageTime>0?s.message:warn?'POCA GASOLINA':'';
    if(text){
      const scale=h>300?2:1, size=text.length*6*scale+16;
      const color=colors[s.messageTime?s.messageKind:'warning']||white;
      plaque(ctx,mid-size/2,34,size,11+7*scale,color);
      centered(ctx,text,mid,40,color,scale);
    }
  }
}
function title(ctx,mid,y,scale) {
  const text='RETRO RACER', x=mid-Math.round(text.length*3*scale);
  const stripes=['#fffbe7','#fff3bc','#ffde63','#ffad3b','#ff654a','#ff435c','#ed2869'];
  for(const outline of [true,false]){
    for(let row=0;row<7;row++)for(let i=0;i<text.length;i++){
      const bits=FONT[text[i]]?.[row] || 0;
      for(let j=0;j<5;j++)if(bits & (1<<(4-j))){
        const left=x+(i*6+j)*scale+Math.floor((6-row)*scale*.38);
        if(outline)block(ctx,ink,left-1,y+row*scale-1,scale+2,scale+4);
        else block(ctx,stripes[row],left,y+row*scale,scale,scale);
      }
    }
  }
}
export function drawOverlay(ctx,s,best) {
  const {width:w,height:h}=ctx.canvas, mid=Math.floor(w/2);
  if(s.phase==='ready'){
    const scale=Math.max(2,Math.min(6,Math.floor(w/80),Math.floor(h/69)));
    const y=Math.max(34,Math.floor(h*.15));
    title(ctx,mid,y,scale);
    const line=y+scale*7+7, size=h>340?2:1;
    plaque(ctx,mid-55*size,line,110*size,10+7*size,colors.ammo);
    centered(ctx,'PULSA PARA JUGAR',mid,line+5,white,size);
    if(best>0 && h>=360)centered(ctx,'RECORD '+distance(best),mid,line+27,ink);
    return;
  }
  if(s.phase==='countdown'){
    centered(ctx,'LISTOS',mid,39,ink,2);
    return;
  }
  const over=s.phase==='over', top=Math.round(h*.46)-40;
  const line=over?(s.endReason==='fuel'?'SIN GASOLINA':'TRES CHOQUES'):'PAUSA';
  plaque(ctx,mid-114,top,228,84,over?colors.warning:colors.nitro);
  centered(ctx,line,mid,top+10,over?colors.warning:colors.nitro,2);
  centered(ctx,distance(s.distance)+' / '+s.hits+' BAJAS',mid,top+34);
  centered(ctx,over && s.placement ? 'TOP 10 / PUESTO '+s.placement+' / '+s.peakSpeed+' KM/H' : 'RECORD '+distance(best),mid,top+48,colors.ammo);
  centered(ctx,over?'PULSA PARA REINTENTAR':'PULSA PARA CONTINUAR',mid,top+65);
}
