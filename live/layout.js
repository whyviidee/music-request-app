const defaults={x:0,y:0,size:1,qrX:.955,qrY:.57,qrSize:1}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function position(app,layout){
 const v=app.previewLayout||layout||defaults
 const {x,y,size,qrX,qrY,qrSize}=v
 app.style.transformOrigin='0 0'
 app.style.transform='translate('+x*100+'vw,'+y*100+'vh) scale('+size+')'
 const qr=app.querySelector('.qr')
 if(!qr)return
 const w=app.clientWidth,h=app.clientHeight
 const scale=Math.min(qrSize,(h-w*.05)/qr.offsetHeight)
 const left=clamp(w*qrX-qr.offsetWidth*scale,w*.015,w*.985-qr.offsetWidth*scale)
 const top=clamp(h*qrY-qr.offsetHeight*scale/2,w*.03*scale,h*.98-qr.offsetHeight*scale)
 qr.style.transformOrigin='0 0'
 qr.style.transform='translate('+(left-qr.offsetLeft)+'px,'+(top-qr.offsetTop)+'px) scale('+scale+')'
 qr.style.zIndex=3
}
export function editor({modal,s,current,send,toast},scenes){
 const draft={...defaults,...s.layout}
 const path=s.code?'/tv/'+s.code:'/?v=tv'
 modal.classList.add('director')
 modal.innerHTML=`<div class="dirhead"><h2>Controlar TV</h2><button data-op="close">Fechar</button></div>
 <div class="cues">${Object.entries(scenes).map(([id,title])=>'<button data-cue="'+id+'">'+title+'</button>').join('')}</div>
 <div class="canvas"><iframe title="Prévia da emissão" src="${path}" tabindex="-1"></iframe><div class="bounds"><span></span></div></div>
 <div class="dirfoot"><button data-layer="wall">Emissão</button><button data-layer="qr">Posição do QR</button>
 <input aria-label="Tamanho" type="range"><output></output><button id="resetView">Repor</button><button id="take">Aplicar na TV</button></div>
 <p class="hint" role="status"></p>`
 modal.showModal()
 const $=sel=>modal.querySelector(sel)
 const canvas=$('.canvas'),box=$('.bounds'),frame=$('iframe'),range=$('input'),hint=$('.hint')
 let qr=false,drag,dirty=false
 function paint(){
  const ratio=canvas.clientWidth/1280
  frame.style.transform='scale('+ratio+')'
  const app=frame.contentDocument?.querySelector('#app')
  if(!app?.dataset.scene)return
  app.previewLayout=draft
  position(app,draft)
  const target=qr?app.querySelector('.qr'):app.querySelector('.wall')
  box.hidden=!target
  for(const b of modal.querySelectorAll('[data-cue]'))b.classList.toggle('active',b.dataset.cue===current().scene)
  for(const b of modal.querySelectorAll('[data-layer]'))b.classList.toggle('active',(b.dataset.layer==='qr')===qr)
  const value=qr?draft.qrSize:draft.size
  range.min=qr?45:25;range.max=qr?165:100;range.value=Math.round(value*100)
  $('output').textContent=range.value+'%'
  hint.textContent=!target?'Escolhe a cena QR para ajustar o código.':current().scene==='video'?'O vídeo local só está disponível no PC da TV.':dirty?'Prévia por aplicar. As mudanças de cena são imediatas.':'Arrasta a área ou o canto. As mudanças de cena são imediatas.'
  if(!target)return
  const rect=target.getBoundingClientRect()
  Object.assign(box.style,{left:rect.left*ratio+'px',top:rect.top*ratio+'px',width:rect.width*ratio+'px',height:rect.height*ratio+'px'})
 }
 function resize(value){
  if(qr)draft.qrSize=clamp(value,.45,1.65)
  else{
   draft.size=clamp(value,.25,1)
   draft.x=Math.min(draft.x,1-draft.size)
   draft.y=Math.min(draft.y,1-draft.size)
  }
  dirty=true;paint()
 }
 box.onpointerdown=e=>{
  e.preventDefault()
  box.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,v:{...draft},resize:e.target.tagName==='SPAN'}
 }
 box.onpointermove=e=>{
  if(!drag)return
  const dx=(e.clientX-drag.x)/canvas.clientWidth,dy=(e.clientY-drag.y)/canvas.clientHeight,v=drag.v
  if(drag.resize)return resize(qr?v.qrSize+dx/(v.size*.23):v.size+(Math.abs(dx)>Math.abs(dy)?dx:dy))
  if(qr){
   draft.qrX=clamp(v.qrX+dx/v.size,.23*v.qrSize+.015,.985)
   draft.qrY=clamp(v.qrY+dy/v.size,0,1)
  }else{
   draft.x=clamp(v.x+dx,0,1-v.size)
   draft.y=clamp(v.y+dy,0,1-v.size)
  }
  dirty=true;paint()
 }
 box.onlostpointercapture=()=>drag=null
 range.oninput=()=>resize(+range.value/100)
 for(const b of modal.querySelectorAll('[data-layer]'))b.onclick=()=>{qr=b.dataset.layer==='qr';paint()}
 for(const b of modal.querySelectorAll('[data-cue]'))b.onclick=async()=>{await send({op:'scene',value:b.dataset.cue});paint()}
 $('#resetView').onclick=()=>{Object.assign(draft,defaults);dirty=true;paint()}
 $('#take').onclick=async()=>{
  if(await send({op:'layout',...draft})){dirty=false;paint();hint.textContent='Enquadramento guardado.';toast('Emissão atualizada.')}
 }
 const timer=setInterval(()=>{if(!drag)paint()},350)
 const onResize=()=>paint()
 window.addEventListener('resize',onResize)
 modal.addEventListener('close',()=>{clearInterval(timer);window.removeEventListener('resize',onResize);frame.remove();modal.classList.remove('director')},{once:true})
 paint()
}
