'use strict'
const $ = id => document.getElementById(id)
const video = $('video')
const home = $('inicio')
const viewer = $('sala')
const quality = $('quality')
const sections = {
  '1': [
    ['00','Montaje completo','Composición 3',11,60],
    ['01','Pasada rápida','Cámara fija',3,30],
    ['02','Rueda trasera','Detalle lateral',10,30],
    ['03','Cierre del reel','Frontal con título',6,60],
    ['04','Frente limpio','Sin título',10,30],
    ['05','Cenital fija','Desde arriba',3.9,30],
    ['06','Seguimiento aéreo','Desde arriba',10,30],
    ['07','Plano lejano','Cámara fija',10,30],
    ['08','Seguimiento abierto','En movimiento',10,30],
    ['09','Frente con título','Logotipo',10,30]
  ],
  '2': [
    ['86','Visualizer completo','Auroras · v86',24,60],
    ['87','Avance del V16','B13 R51 · v87',5,60]
  ]
}
const caps={1:'Prefiero Olvidar 1',2:'Prefiero Olvidar 2',modelo:'Modelo del auto'}
const model='../v16-def2-r68/?vista=auto&ed=1'
let section='', pos=0, size=matchMedia('(max-width: 740px)').matches || navigator.connection?.saveData ? 720 : 1080
let seq=0, progressTimer
const publicFile = (id,w) => 'videos/'+id+'-'+w+'.mp4'
const timeText = seconds => '0:'+seconds.toLocaleString('es-CL',{minimumIntegerDigits:2,maximumFractionDigits:1})
const prefix=(key,id)=>'p'+key+'-'+id
const picture=id=>'arte/'+id+'.webp'
function stopClip(){
 seq++
 clearTimeout(progressTimer)
 video.onloadedmetadata=video.onwaiting=video.onplaying=video.onpause=video.onplay=video.onerror=video.oncanplay=null
 video.pause()
 video.removeAttribute('src')
 video.removeAttribute('poster')
 video.load()
 $('error').hidden=$('loading').hidden=$('start').hidden=true
}
function exit(){
 stopClip()
 if($('car').hasAttribute('src')) $('car').removeAttribute('src')
 $('car').hidden=$('media').hidden=true
 $('playlist').replaceChildren()
}
function setQuality(){
 for(const el of quality.querySelectorAll('button'))el.setAttribute('aria-pressed',String(Number(el.dataset.q)===size))
}
function urls(){
 const hash=section+'/' +sections[section][pos][0]
 $('separate').href='#'+hash
 history.replaceState(null,'','#'+hash)
}
function waiting(){
 clearTimeout(progressTimer)
 progressTimer=setTimeout(()=>{if($('error').hidden)$('loading').hidden=false},550)
}
function ready(){
 clearTimeout(progressTimer)
 $('loading').hidden=true
}
function fail(){
 ready()
 $('start').hidden=true
 $('error-text').textContent=size===1080?'No se pudo abrir el video. Prueba en 720p.':'No se pudo abrir el video. Revisa la conexión.'
 $('error').hidden=false
}
function startPlay(token){
 if(token!==seq||!video.getAttribute('src'))return
 $('start').hidden=true
 video.play().catch(error=>{
  if(token!==seq||error.name==='AbortError')return
  ready()
  if(error.name==='NotAllowedError') $('start').hidden=false
  else fail()
 })
}
async function openClip(at=0,play=true){
 stopClip()
 const token=seq
 const [num,label]=sections[section][pos],id=prefix(section,num)
 setQuality()
 $('now').textContent=label
 $('counter').textContent=String(pos+1).padStart(2,'0')+' / '+String(sections[section].length).padStart(2,'0')
 video.setAttribute('aria-label',caps[section]+' · '+label)
 video.poster=picture(id)
 const list=$('playlist')
 for(const [j,row] of [...list.children].entries()){
  row.setAttribute('aria-current',String(j===pos))
  if(j===pos){
   const r=row.getBoundingClientRect(),l=list.getBoundingClientRect()
   if(r.top<l.top)list.scrollTop+=r.top-l.top-6
   else if(r.bottom>l.bottom)list.scrollTop+=r.bottom-l.bottom+6
  }
 }
 video.onloadedmetadata=()=>{
  if(at>0&&video.duration>0)video.currentTime=Math.min(at,Math.max(0,video.duration-.05))
 }
 video.onwaiting=waiting
 video.onplaying=()=>{ready();$('start').hidden=true}
 video.onplay=()=>{$('start').hidden=true}
 video.onpause=()=>{if(!video.ended)ready()}
 video.oncanplay=ready
 video.onerror=fail
 waiting()
 try{
  const url=publicFile(id,size)
  if(token!==seq)return
  video.preload='auto'
  video.muted=true
  video.src=url
  if(play) startPlay(token)
  else $('start').hidden=false
 }catch(e){if(token===seq&&e.name!=='AbortError')fail()}
}
function choose(k){
 if(!sections[section])return
 const n=sections[section].length
 pos=(k+n)%n
 urls()
 openClip()
}
function playlist(){
 const list=$('playlist')
 list.replaceChildren()
 for(const [j,[key,title,subtitle,duration,fps]] of sections[section].entries()){
  const button=document.createElement('button')
  button.type='button'
  button.className='row'
  button.dataset.clip=key
  button.innerHTML='<span class="num">'+key+'</span><i><img alt="" src="'+picture(prefix(section,key))+'"></i><strong><b>'+title+'</b><small>'+subtitle+' · '+fps+' fps</small></strong><span class="runtime">'+timeText(duration)+'</span>'
  button.onclick=()=>choose(j)
  list.append(button)
 }
 list.scrollTop=0
}
function render(){
 const [key,num]=location.hash.slice(1).split('/')
 const previous=section
 exit()
 section=Object.hasOwn(caps,key)?key:''
 home.hidden=!!section
 viewer.hidden=!section
 document.title=(caps[section]||'Prefiero Olvidar')+' · AxByZ OS'
 if(!section){
  if(previous) document.querySelector('a[href="#'+previous+'"]')?.focus({preventScroll:true})
  return
 }
 window.scrollTo(0,0)
 $('heading').textContent=caps[section]
 $('heading').focus({preventScroll:true})
 if(section==='modelo'){
  $('car').hidden=false
  $('car').src=model
  $('separate').href=model
  return
 }
 $('media').hidden=false
 pos=Math.max(0,sections[section].findIndex(row=>row[0]===num))
 $('separate').href='#'+section+'/'+sections[section][pos][0]
 playlist()
 openClip()
}
$('start').onclick=()=>startPlay(seq)
$('retry').onclick=()=>openClip()
$('before').onclick=()=>choose(pos-1)
$('after').onclick=()=>choose(pos+1)
$('loop').onclick=()=>{
 video.loop=!video.loop
 $('loop').setAttribute('aria-pressed',String(video.loop))
}
quality.onclick=e=>{
 const w=Number(e.target.closest('[data-q]')?.dataset.q)
 if(![720,1080].includes(w)||w===size)return
 const resume=video.currentTime||0,go=!video.paused||!$('error').hidden||video.readyState===0
 size=w
 openClip(resume,go)
}
window.addEventListener('keydown',e=>{
 if(!section||e.ctrlKey||e.metaKey||e.altKey||document.fullscreenElement)return
 if(e.key==='Escape'){location.hash='inicio';return}
 if(e.target===video||!sections[section])return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();choose(pos+(e.key==='ArrowLeft'?-1:1))}
})
window.addEventListener('hashchange',render)
window.addEventListener('pagehide',()=>video.pause())
render()
