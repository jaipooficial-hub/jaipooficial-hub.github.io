'use strict';
(() => {
 const $=id=>document.getElementById(id), cfg={"salt":"+Glq+dz9JltRiLCDI3DlhlD/7PtcyDs6","iterations":1200000,"files":{"front":{"id":"f85c857b2251ac7c649c9f2f4bc26159","type":"image/png"},"scene":{"id":"9365ba996ed902cfda0b26be5ea48221","type":"video/mp4"},"poster":{"id":"33d8ccdca184d056afdadf616cf7fcfa","type":"image/png"},"atlas":{"id":"47ad643c64f06836de4925c837660b9e","type":"image/png"},"wave":{"id":"d9347e8f509581c8ba2971f77946fb61","type":"video/mp4"},"model":{"id":"d5ffbce76e2362150121abf22b309ff0","type":"application/gzip"}}};
 const pass=$('pass'), film=$('film'), hd=$('hydra'), low=$('low'), controls=$('toggle');
 const slots=[...document.querySelectorAll('.channel')];
 const atlas=new Image(), notes=new TextEncoder(), urls=new Map();
 const ctx=low.getContext('2d',{alpha:false});
 let key, session=0, turn=0, player, view, last=-1, timer, busy=false;
 let release3=null, package3=null;
 const model=$('model3'),bar=$('bar3');
 function closeModel(){
   release3?.();release3=null;
   model.replaceChildren();model.hidden=bar.hidden=true;
 }
 async function showModel(id){
   model.hidden=bar.hidden=false;
   tell('Cargando modelo 3D…');
   try{
     const [mod,blob]=await Promise.all([import('./modelo.js?v=lowpoly1'),package3||asset('model')]);
     if(id!==turn)return;
     package3=blob;
     const data=await mod.prepare(blob);
     if(id!==turn)return;
     release3=mod.mount(model,data,bar);
     tell();
   }catch(e){
     if(id!==turn)return;
     console.error('Vista 3D',e.message);
     package3=null;closeModel();
     tell(/webgl/i.test(e.message)?'Activa WebGL en tu navegador para ver el modelo.':'No se pudo abrir el modelo 3D.');
     $('retry').hidden=false;
   }
 }
 const tell=(msg='')=>{$('waiting').textContent=msg;$('waiting').hidden=!msg};
 function reveal(show) {
   pass.type=show?'text':'password';
   $('reveal').setAttribute('aria-pressed',String(show));
   $('reveal').setAttribute('aria-label',show?'Ocultar contraseña':'Mostrar contraseña');
 }
 $('reveal').onclick=()=>{reveal(pass.type==='password');pass.focus()};
 async function asset(name){
   if(urls.has(name))return urls.get(name);
   const {id,type}=cfg.files[name], token=session;
   const res=await fetch('./datos/'+id+'.bin?v=lowpoly1');
   if(!res.ok)throw Error('Recurso no disponible');
   const src=new Uint8Array(await res.arrayBuffer());
   if(token!==session)throw Error('Sesión cerrada');
   const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:src.subarray(0,12),additionalData:notes.encode(id)},key,src.subarray(12));
   if(token!==session)throw Error('Sesión cerrada');
   if(name==='model')return new Blob([data],{type});
   if(!urls.has(name))urls.set(name,URL.createObjectURL(new Blob([data],{type})));
   return urls.get(name);
 }
 $('access').onsubmit=async e=>{
   e.preventDefault();
   if(busy||!pass.value)return;
   busy=true;
   const token=++session;
   const bytes=notes.encode(pass.value);
   pass.value='';pass.disabled=true;reveal(false);$('enter').disabled=true;
   $('message').textContent='Abriendo…';
   try {
     const material=await crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveKey']);
     bytes.fill(0);
     const k=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:Uint8Array.from(atob(cfg.salt),c=>c.charCodeAt(0)),iterations:cfg.iterations},material,{name:'AES-GCM',length:256},false,['decrypt']);
     if(token!==session)return;
     key=k;
     const still=await asset('front');
     const [poster,strip]=await Promise.all([asset('poster'),asset('atlas')]);
     if(token!==session)return;
     $('thumbStill').src=$('thumbScene').src=$('still').src=film.poster=still;
     $('thumbHD').src=hd.poster=poster;
     atlas.src=strip;
     await atlas.decode();
     if(token!==session)return;
     $('thumbCRT').getContext('2d').drawImage(atlas,0,0,64,48,0,0,64,48);
     $('message').textContent='';
     $('gate').hidden=$('private').hidden=true;
     $('viewer').hidden=$('close').hidden=false;
     select('scene');
   } catch(err) {
     if(token!==session)return;
     key=null;
     $('message').textContent=err.name==='OperationError'?'Contraseña incorrecta. Vuelve a intentarlo.':'No se pudo abrir. Comprueba la conexión.';
   } finally {
     bytes.fill(0);pass.disabled=false;$('enter').disabled=false;busy=false;
     if(!$('gate').hidden)pass.focus();
   }
 };
 function exitBig(){
   if(document.fullscreenElement=== $('console'))document.exitFullscreen().catch(()=>{});
   $('console').classList.remove('big');resize();
 }
 function lock(){
   session++;turn++;cancelAnimationFrame(timer);exitBig();
   closeModel();package3=null;
   key=player=view=null;last=-1;
   for(const v of [film,hd]){v.pause();v.removeAttribute('poster');v.removeAttribute('src');v.load()}
   for(const img of [atlas,$('thumbHD'),$('thumbScene'),$('thumbStill'),$('still')])img.removeAttribute('src');
   for(const c of [low,$('thumbCRT')])c.getContext('2d').clearRect(0,0,64,48);
   for(const u of urls.values())URL.revokeObjectURL(u);
   urls.clear();$('viewer').hidden=$('close').hidden=true;$('gate').hidden=$('private').hidden=false;
   pass.value='';$('message').textContent='';reveal(false);
 }
 $('close').onclick=()=>{lock();pass.focus()};
 addEventListener('pagehide',lock);
 const time=t=>'0:'+String(Math.floor(t||0)).padStart(2,'0');
 function update() {
   if(!player)return;
   const t=player.currentTime||0;
   $('elapsed').textContent=time(t);
   $('progress').value=t;
   const n=Math.min(143,Math.floor(t*12+.00001));
   if(!low.hidden && n!==last && atlas.naturalWidth) {
     ctx.drawImage(atlas,n%12*64,Math.floor(n/12)*48,64,48,0,0,64,48);last=n;
   }
   controls.querySelector('use').setAttribute('href',player.paused?'#play':'#pause');
   controls.setAttribute('aria-label',player.paused?'Reproducir':'Pausar');
 }
 function tick(){
   cancelAnimationFrame(timer);update();
   if(player&&!player.paused)timer=requestAnimationFrame(tick);
 }
 function resize(){
   const area=$('display'),tube=$('tube');
   const pair=view==='pair';
   const wide=pair && area.clientWidth>area.clientHeight*1.25;
   tube.classList.toggle('pair',pair);tube.classList.toggle('wide',wide);
   const dpr=window.devicePixelRatio||1;
   const w=wide?(area.clientWidth-12)/2:area.clientWidth;
   const h=pair&&!wide?(area.clientHeight-20)/2:area.clientHeight;
   const mult=Math.max(1,Math.floor(Math.min(w/64,h/48)*dpr));
   low.style.width=(64*mult/dpr)+'px';low.style.height=(48*mult/dpr)+'px';
 }
 new ResizeObserver(resize).observe($('display'));
 addEventListener('resize',resize);
 function error(){
   tell('No se pudo cargar esta señal.');$('retry').hidden=false;
   controls.disabled=$('progress').disabled=true;
 }
 async function select(next) {
   const prev=player, id=++turn;
   closeModel();
   view=next;last=-1;
   player=next==='scene'?film:(next==='still'||next==='model')?null:hd;
   if(prev&&prev!==player)prev.pause();
   film.hidden=next!=='scene';hd.hidden=next!=='hd'&&next!=='pair';
   low.hidden=next!=='low'&&next!=='pair';$('still').hidden=next!=='still';
   for(const el of slots)el.setAttribute('aria-pressed',String(el.dataset.view===next));
   for(const n of ['elapsed','end','toggle','progress'])$(n).hidden=!player;
   $('photo').hidden=next!=='still';$('retry').hidden=true;tell();resize();tick();
   if(next==='model'){await showModel(id);return}
   if(!player)return;
   const v=player;
   if(!v.getAttribute('src')||v.error) {
     controls.disabled=$('progress').disabled=true;tell('Cargando señal…');
     try{
       const url=await asset(v===film?'scene':'wave');
       if(id!==turn)return;
       v.src=url;v.muted=true;
     }catch{if(id===turn)error();return}
   }
   if(id!==turn)return;
   controls.disabled=$('progress').disabled=false;tell();
   if(prev!==v||v.readyState<1)v.play().catch(()=>{if(id===turn)update()});
   tick();
 }
 function toggle(){
   if(!player||controls.disabled)return;
   if(player.paused)player.play().catch(update);else player.pause();
 }
 for(const el of slots)el.onclick=()=>{
   select(el.dataset.view);
   if($('console').getBoundingClientRect().top<0)$('console').scrollIntoView({block:'start'});
 };
 for(const v of [film,hd]){
   for(const evt of ['play','pause','seeked','loadeddata','timeupdate'])v.addEventListener(evt,()=>{if(player===v)tick()});
   v.addEventListener('error',()=>{if(player===v&&v.hasAttribute('src'))error()});
 }
 $('retry').onclick=()=>select(view);
 controls.onclick=toggle;$('tube').onclick=toggle;
 $('progress').oninput=()=>{if(player){player.currentTime=Number($('progress').value);update()}};
 $('expand').onclick=async()=>{
   const box=$('console');
   if(document.fullscreenElement||box.classList.contains('big'))exitBig();
   else try{await box.requestFullscreen()}catch{box.classList.add('big')}
   resize();
 };
 document.addEventListener('fullscreenchange',resize);
 document.addEventListener('keydown',e=>{
   if(!key||$('viewer').hidden||e.ctrlKey||e.altKey||e.metaKey)return;
   if(e.key==='Escape')exitBig();
   if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     if(player){e.preventDefault();player.currentTime=Math.min(11.999,Math.max(0,player.currentTime+(e.key==='ArrowLeft'?-1:1)/12));update()}
   }
 });
})();