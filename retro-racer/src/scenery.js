import { HORIZON } from './config.js?v=controles1';

const PALETTE = {
  d:'#121d40', k:'#173458', g:'#126059', l:'#129274', h:'#64cd87',
  t:'#4e3053', b:'#ae6462', w:'#ffedc5', c:'#ffc2a6', p:'#f38893'
};
const TREE = [
  '........d........','.......dhd.......','.......dlg.......','......dhggd......',
  '......dlglk......','.....dhglgkd.....','....dlllggkkd....','......dgkkd......',
  '.....dhlggkd.....','....dhllgggkd....','...dlhlggglgkd...','..dhlglgklgkkkd..',
  '....dkgkkgkkd....','.....dlgkgkd.....','....dhllglgkd....','...dlhllglggkd...',
  '..dhlglggkgkkkd..','.dhlgllgkgkkkgkd.','dllglgkgkkkgkkkkd','..ddkgkkdkkkkdd..',
  '.....dddttdd.....','.......btd.......','.......btd.......','......dtttd......'
];
const SMALL_TREE = ['....d....','....l....','...dlg...','..dlggk..','...dgk...',
  '..dlggk..','.dhlggkk.','..dkggk..','.dhlggkk.','dlgggkkkd','..kdtdd..','....t....'];
const TINY_TREE = ['..g..','.glk.','.lgk.','lggkk','..t..'];

export function drawPixelSprite(ctx, rows, x, y, scale=1, palette=PALETTE) {
  scale = Math.max(1, Math.round(scale));
  x = Math.round(x); y = Math.round(y);
  for (let row=0; row<rows.length; row++) {
    for (let col=0; col<rows[row].length; col++) {
      const color = palette[rows[row][col]];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
      }
    }
  }
}

function paintSky(ctx, width, h) {
  const band = (color, x, y, w, height) => {
    ctx.fillStyle = color; ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(height));
  };
  // Dusk bands, a scanline sun and cloud banks outlined by the setting sun.
  const sky = ['#30296d','#443781','#594998','#7355ad','#955fb3','#b767b2',
    '#d772aa','#f98599','#ff9b88','#ffb780','#ffce89','#ffe3a1'];
  sky.forEach((color,i) => band(color,0,h*i/sky.length,width,Math.ceil(h/sky.length)+1));
  for (let i=0; i<width/9; i++) {
    const x = (i*73+i*i*29) % width, y = ((i*37+i*i*7) % 53)/100*h;
    band(i%3 ? '#e3b6d5' : '#fff4cc',x,y,1,1);
    if (i%9===1) {band('#ffedd9',x-1,y,3,1);band('#ffedd9',x,y-1,1,3);}
  }
  const radius = Math.round(Math.min(h*.222,width*.085));
  const sunX = Math.round(width*.66);
  for (let j=-radius; j<=radius; j++) {
    if (j>0 && (j%5===0 || (j>radius*.5 && j%5===1))) continue;
    const half = Math.round(Math.sqrt(radius*radius-j*j));
    band(j<0?'#fff9cf':'#ffe0a0',sunX-half,h*.68+j,half*2,1);
  }
  for (let i=0; i<width/65; i++) {
    const x = i*73-15, y = Math.round(h*(.42 + (i*7%11)*.027));
    const size = 1+Math.floor(h/170);
    for (const [dx,dy,w] of [[-2,2,9],[3,1,27],[9,0,17],[12,-1,7],[14,-2,4],[19,-1,4],[27,0,6],[28,1,13]]) {
      band('#ffbba2',x+dx*size,y+dy*size,w*size,size);
    }
    band('#ffddad',x+4*size,y+2*size,32*size,size);
    band('#ffddad',x+40*size,y+2*size,10*size,1);
  }
  // Irregular crags with two-tone faces and broken snow lines.
  for (let x=0;x<width;x++) {
    const t = x/Math.max(1,h/118);
    const fold = Math.abs((t+28)%81-40);
    const ridge = Math.round(h*(.68 + fold*.006 + .055*Math.sin(t*.045)) + 1.3*Math.sin(t*.73));
    const lit = (t+28)%81<40;
    band(lit?'#905899':'#674990',x,ridge,1,h-ridge);
    const snow = Math.round(h*.77 - ridge + Math.sin(t*.55)*2);
    if (snow>0) band(lit?'#ffd1b6':'#df86ad',x,ridge,1,snow);
    const outcrop = Math.round(h*(.86+.055*Math.sin(t*.089)+.026*Math.sin(t*.23)));
    band('#443d79',x,outcrop,1,h-outcrop);
    const base = Math.round(h*(.949+.026*Math.sin(t*.06)));
    band('#292d60',x,base-(x*17%5),1,h-base+6);
  }
  band('#156268',0,h,width,Math.ceil(h*.16));
  band('#47bcad',0,h+3,width,2);
}

let panorama, panoramaHeight;
export function drawLandscape(ctx, heading) {
  const {width,height}=ctx.canvas;
  const h=Math.round(height*HORIZON/240);
  if (!panorama || panorama.width!==width+96 || panoramaHeight!==h) {
    panorama=document.createElement('canvas');
    panorama.width=width+96; panorama.height=Math.ceil(h*1.16);
    panoramaHeight=h;
    paintSky(panorama.getContext('2d'),panorama.width,h);
  }
  ctx.fillStyle='#309c73';ctx.fillRect(0,h,width,height-h);
  ctx.drawImage(panorama,-48-Math.round(heading*83),0);
}

export function drawRoadsideTree(ctx, p) {
  const height = p.scale*4.7;
  const rows = height<10 ? TINY_TREE : height<23 ? SMALL_TREE : TREE;
  const scale = Math.max(1,Math.min(6,Math.round(height/rows.length)));
  const width = rows[0].length*scale;
  ctx.fillStyle='#16605b';
  ctx.fillRect(Math.round(p.x-width*.56),Math.round(p.y-1),Math.round(width*1.25),scale+1);
  drawPixelSprite(ctx,rows,p.x-width/2,p.y-rows.length*scale,scale);
}

export function drawGroundDetail(ctx, index, p) {
  if (p.scale < 1) return;
  for (let i=0;i<7;i++) {
    const side = i%2 ? 1 : -1;
    const x = Math.round(p.x + side*p.w*(1.22+i*.29+((index*13+i)%7)*.09));
    if (x<0 || x>=ctx.canvas.width) continue;
    const y=Math.round(p.y), size=p.scale>6?2:1;
    ctx.fillStyle=(index+i)%4?'#7cce7f':'#ffe385';
    ctx.fillRect(x,y-size,size,size);
    ctx.fillStyle='#17765d';ctx.fillRect(x-size,y,size*3,1);
  }
  if (p.scale>2) {
    ctx.fillStyle='#51536b';
    for (let i=0;i<3;i++) {
      const lane=(((index*17+i*31)%101)/100-.5)*1.7;
      ctx.fillRect(Math.round(p.x+p.w*lane),Math.round(p.y),p.scale>7?2:1,1);
    }
  }
}
