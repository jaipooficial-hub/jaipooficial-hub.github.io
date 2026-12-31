import * as T from './three-crt.js';

function bytes(str) {
  const raw=atob(str), data=new Uint8Array(raw.length);
  for(let i=0;i<data.length;i++)data[i]=raw.charCodeAt(i);
  return data;
}

async function texture(source, type='image/png') {
  const url=URL.createObjectURL(new Blob([bytes(source)],{type}));
  try {
    const img=new Image(); img.src=url;await img.decode();
    const map=new T.Texture(img);
    map.colorSpace=T.SRGBColorSpace;
    map.magFilter=map.minFilter=T.NearestFilter;
    map.generateMipmaps=false; map.needsUpdate=true;
    return map;
  } finally { URL.revokeObjectURL(url); }
}

export async function prepare(blob) {
  const src=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).json();
  const [wood,screens,floor]=await Promise.all([texture(src.wood),texture(src.screens),texture(src.floor,'image/webp')]);
  return {parts:src.parts,wood,screens,floor};
}

export function mount(host,{parts,wood,screens,floor},bar) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  const el=renderer.domElement, scene=new T.Scene(), camera=new T.PerspectiveCamera(35,1,.035,55);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.23;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  el.tabIndex=0;
  el.setAttribute('aria-label','Modelo 3D. Arrastra para girar. Usa la rueda o dos dedos para acercar. Flechas para girar y tecla R para centrar.');
  host.replaceChildren(el);
  wood.wrapS=wood.wrapT=T.RepeatWrapping;
  screens.repeat.set(1/12,1/12);
  screens.offset.set(0,11/12);
  const solid=(settings)=>new T.MeshStandardMaterial({side:T.DoubleSide, ...settings});
  const glow=(settings)=>new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false,...settings});
  const materials={
    case:solid({vertexColors:true,roughness:.42,metalness:.23}),
    cord:solid({vertexColors:true,roughness:.36,metalness:.10}),
    metal:solid({color:0x394456,roughness:.39,metalness:.42}),
    wood:solid({map:wood,color:0xad764d,roughness:.49}),
    led:glow({vertexColors:true,color:new T.Color(2.6,2.6,2.6)}),
    screens:glow({map:screens,color:new T.Color(2.04,2.43,2.83)})
  };
  for(const [name,[v,i]] of Object.entries(parts)){
    const vertices=new T.InterleavedBuffer(new Float32Array(bytes(v).buffer),11);
    const g=new T.BufferGeometry();
    for(const [field,count,start] of [['position',3,0],['normal',3,3],['color',3,6],['uv',2,9]]){
      g.setAttribute(field,new T.InterleavedBufferAttribute(vertices,count,start));
    }
    g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(i).buffer),1));
    const obj=new T.Mesh(g,materials[name]);
    obj.name=name;obj.castShadow=obj.receiveShadow=!['led','screens'].includes(name);
    scene.add(obj);
  }
  // La base conserva el encuadre ortográfico del pase de suelo de Cycles.
  const base=new T.Group(), shape=new T.Shape();
  const points=[[-2.3,-1.6],[-2.175,-1.725],[2.175,-1.725],[2.3,-1.6],[2.3,.95],[1.525,1.725],[-1.525,1.725],[-2.3,.95]];
  for(const [i,pt] of points.entries())i?shape.lineTo(...pt):shape.moveTo(...pt);
  shape.closePath();
  const surface=new T.ShapeGeometry(shape);
  const p=surface.attributes.position;
  for(let i=0;i<p.count;i++)surface.attributes.uv.setXY(i,p.getX(i)/4.6+.5,p.getY(i)/3.45+.5);
  base.add(new T.Mesh(surface,glow({map:floor})));
  const bevel=new T.ExtrudeGeometry(shape,{steps:1,depth:.095,bevelThickness:.012,bevelSize:.012,bevelSegments:1});
  const bottom=new T.Mesh(bevel,solid({color:0x443243,metalness:.32,roughness:.47}));
  bottom.position.z=-.109;base.add(bottom);
  base.rotation.x=-Math.PI/2;base.position.set(.1,-.003,.81);scene.add(base);

  scene.add(new T.HemisphereLight(0xdde9ff,0x947e92,1.35));
  const sun=(color,intensity,x,y,z)=>{
    const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);return l;
  };
  const key=sun(0xffc788,2.55,-3.1,4.6,3.3);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-3,right:3,bottom:-3,top:3,near:.3,far:14});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.00024;key.shadow.normalBias=.003;
  sun(0x80baff,1.5,3.8,2.9,2);
  sun(0x70ccff,2.85,1.5,3.6,-3.2);
  sun(0xc49de8,.8,-3,1,-3.5);
  const point=(x,y,z,tint,energy,reach)=>{
    const light=new T.PointLight(tint,energy,reach,2);
    light.position.set(x,y,z);scene.add(light);
  };
  point(.54,.47,.74,0x8b48ff,.46,1.18);
  point(-.8,.6,.85,0x88ddff,.26,1.17);
  point(-1.71,1.61,2.13,0xffa54e,2.05,2.2);
  point(1.78,1.41,1.63,0x74bfff,.97,1.62);
  point(-1.46,2.18,1.1,0xffbe78,2.3,2.8);
  point(.32,2.95,-.87,0x56caff,2.8,2.65);

  const btn=id=>bar.querySelector('#'+id);
  const eventGroup=new AbortController(), options={signal:eventGroup.signal};
  const on=(target,evt,fn)=>target.addEventListener(evt,fn,options);
  const target=new T.Vector3(-.035,.945,.78),home=target.clone(), direction=new T.Vector3();
  let yaw=.35,pitch=.27,zoom=1,fit=7.8,spin=false,alive=true,dirty=true;
  let last=performance.now(),start=last,prev=-1,request=0,visible=true;
  function rotation(active) {
    spin=active;
    btn('auto3').setAttribute('aria-pressed',String(spin));
  }
  function reset(){
    target.copy(home);yaw=.35;pitch=.27;zoom=1;rotation(false);dirty=true;
  }
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2,1750/Math.max(w,h)));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    fit=Math.max(7.69,9.89/camera.aspect);
    dirty=true;
  }
  const ro=new ResizeObserver(resize);ro.observe(host);resize();
  function draw(t){
    if(!alive)return;
    request=requestAnimationFrame(draw);
    const dt=Math.min(.075,(t-last)/1000);
    last=t;
    if(!visible||document.hidden)return;
    if(spin){yaw+=dt*.35;dirty=true}
    const frame=Math.floor((t-start)*.012)%144;
    if(frame!==prev){
      screens.offset.set((frame%12)/12,(11-Math.floor(frame/12))/12);
      prev=frame;dirty=true;
    }
    if(!dirty)return;
    dirty=false;
    direction.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    const extra=2.55*Math.min(1,Math.max(0,Math.abs(pitch)-.27));
    camera.position.copy(target).addScaledVector(direction,(fit+extra)*zoom);
    camera.lookAt(target);
    renderer.render(scene,camera);
  }
  const io=new IntersectionObserver(items=>{visible=items[0].isIntersecting;dirty=true});
  io.observe(host);
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  const orbit=(dx,dy)=>{rotation(false);yaw-=dx;pitch=clamp(pitch+dy,-1.52,1.52);dirty=true};
  const scale=factor=>{zoom=clamp(zoom*factor,.105,2.15);dirty=true};
  function pan(x,y){
    const step=2*fit*zoom*Math.tan(camera.fov*Math.PI/360)/host.clientHeight;
    target.addScaledVector(new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0),-x*step);
    target.addScaledVector(new T.Vector3().setFromMatrixColumn(camera.matrixWorld,1),y*step);
    target.sub(home).clampLength(0,2.6).add(home);
    dirty=true;
  }
  const pointers=new Map();
  on(el,'contextmenu',e=>e.preventDefault());
  on(el,'pointerdown',e=>{
    el.focus({preventScroll:true});
    el.setPointerCapture(e.pointerId);rotation(false);
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
  });
  on(el,'pointermove',e=>{
    const old=pointers.get(e.pointerId);
    if(!old)return;
    const x=e.clientX,y=e.clientY,dx=x-old[0],dy=y-old[1];
    if(pointers.size===2){
      const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1];
      const d0=Math.hypot(old[0]-other[0],old[1]-other[1]);
      const d1=Math.hypot(x-other[0],y-other[1]);
      if(d0>4&&d1>4)scale(d0/d1);
      pan(dx/2,dy/2);
    }else if(e.shiftKey||e.buttons===2||e.buttons===4)pan(dx,dy);
    else orbit(dx*5/host.clientWidth,dy*3.4/host.clientHeight);
    pointers.set(e.pointerId,[x,y]);
  });
  for(const event of ['pointercancel','pointerup','lostpointercapture'])on(el,event,e=>pointers.delete(e.pointerId));
  el.addEventListener('wheel',e=>{e.preventDefault();scale(Math.exp(clamp(e.deltaY*(e.deltaMode?15:1)*.0011,-.4,.4)))},{...options,passive:false});
  on(el,'dblclick',reset);
  on(el,'keydown',e=>{
    const f={ArrowRight:()=>orbit(.15,0),ArrowLeft:()=>orbit(-.15,0),ArrowUp:()=>orbit(0,.12),ArrowDown:()=>orbit(0,-.12),
      '+':()=>scale(.85),'=':()=>scale(.85),'-':()=>scale(1/.85),r:reset,R:reset,Home:reset};
    if(Object.hasOwn(f,e.key)){e.preventDefault();f[e.key]()}
  });
  on(btn('in3'),'click',()=>scale(.82));
  on(btn('out3'),'click',()=>scale(1/.82));
  on(btn('home3'),'click',reset);
  on(btn('auto3'),'click',()=>rotation(!spin));
  on(btn('floor3'),'click',()=>{
    base.visible=!base.visible;btn('floor3').setAttribute('aria-pressed',String(base.visible));dirty=true;
  });
  btn('floor3').setAttribute('aria-pressed','true');
  reset();draw(last);
  return function dispose(){
    alive=false;cancelAnimationFrame(request);ro.disconnect();io.disconnect();eventGroup.abort();
    scene.traverse(node=>{node.geometry?.dispose();node.material?.dispose()});
    key.shadow.dispose();
    for(const tex of [floor,wood,screens])tex.dispose();
    renderer.dispose();renderer.forceContextLoss();el.remove();
  };
}
