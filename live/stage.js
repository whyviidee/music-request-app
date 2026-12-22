import {logo,mascot,meter,mark,sleeve,icon} from './art.js'
import {countdownValue} from './countdown.js'
let last='',clip,shown=''
const yearInLisbon=new Intl.DateTimeFormat('pt-PT',{timeZone:'Europe/Lisbon',year:'numeric'})
function scene({s,clock,queue}){
 const r=s.round
 if(s.scene==='video'&&!clip)return 'poster'
 if(s.scene==='poster')return 'poster'
 if(s.scene==='countdown'&&!Number.isSafeInteger(s.countdown))return 'poster'
 if(s.scene==='auto'){
  if(!s.open)return 'poster'
  if(r&&!r.winner)return 'special'
  if(r&&clock()-r.end<8500)return 'result'
  if(s.now&&clock()-s.history[0]?.at<12000)return 'now'
 }
 if(s.scene!=='auto')return s.scene
 const order=['qr','poster','battle']
 if(clip)order.push('video')
 if(queue().length)order.push('top')
 if(s.now)order.push('now')
 if(s.next)order.push('next')
 return order[Math.floor(clock()/21000)%order.length]
}
export function stage(c,fallbackTheme,localSafe=false){
 if(!c){
  shown='';last=''
  const controls=localSafe?'<div class="tvtools"><button data-op="localSafe">Retomar emissão</button><button data-op="full">Ecrã inteiro</button></div>':''
  const art=fallbackTheme==='sea'?'<img class="official" alt="Passagem de Ano · Ericeira" src="/live/ericeira.webp">':logo
  return `<div class="wall posterbg scene-poster motion-off">${art}${controls}</div>`
 }

 const {s,clock,esc,label,track,queue}=c
 const mode=scene(c),r=s.round
 const motion=s.theme==='sea'&&s.screenEffects!==false&&!['poster','video'].includes(mode)&&!(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)
 const motionAsset=['countdown','result'].includes(mode)?'ericeira-midnight':'ericeira-motion'
 const loop=motion?`<video class="ansa-motion-loop ${motionAsset==='ericeira-midnight'?'midnight-loop':''}" muted autoplay loop playsinline aria-hidden="true" tabindex="-1" src="/live/${motionAsset}.mp4" poster="/live/${motionAsset}-preview.webp"></video>`:''
 shown=mode
 const qr=`<div class="qr"><img src="/api/state?qr=1${s.code?'&amp;event='+s.code:''}" alt="QR para entrar"><b>${s.preview?'ENSAIO LOCAL':esc(s.origin.replace(/^https?:\/\//,''))}</b></div>`
 let html=''
 if(mode==='video'&&clip)html=`<video muted autoplay loop playsinline src="${clip}"></video>`
 else if(mode==='countdown'){
  const value=countdownValue(s.countdown,clock()),year=yearInLisbon.format(s.countdown)
  html=`<div class="midnight ${value.done?'celebrate':''}" data-midnight><div class="midnight-ring" aria-hidden="true"></div><p data-midnight-label>${value.done?'FELIZ ANO NOVO':'CONTAGEM DECRESCENTE'}</p><strong data-midnight-clock class="${value.text.length>5?'long':''}">${value.done?esc(year):value.text}</strong><small>${esc(s.name)}</small></div>`
 }else if(mode==='battle'){
  const [a,b]=s.decades,n=a+b,p=n?Math.round(a*100/n):50
  html=`<div class="arena"><h1>Duelo da pista</h1><div class="contest"><article><h2>90s</h2><strong>${n?p+'%':'—'}</strong></article><em>VS</em><article><h2>00s</h2><strong>${n?100-p+'%':'—'}</strong></article></div>${meter(s)}<p>Vota nas músicas para puxar pela tua década.</p></div>${qr}`
 }else if(mode==='special'){
  const total=r.scores?.reduce((a,v)=>a+v.count,0)
  html=`<div class="arena"><h1>Escolhe a música <span data-clock></span></h1><div class="contest">${r.options.map((id,i)=>{
   const count=r.scores?.find(x=>x.id===id).count||0
   return `<article>${sleeve(track(id))}<h2>${esc(label(id))}</h2><strong>${r.end-clock()<=10000?'?':total?Math.round(count*100/total)+'%':'—'}</strong></article>`
  }).join('')}</div></div>${qr}`
 }else if(mode==='result')html=`<div class="reveal"><h2>${r.winner==='none'?'Ronda encerrada':r.winner==='tie'?'Empate · O DJ decide':'A pista escolheu'}</h2><h1>${['tie','none'].includes(r.winner)?'REMEMBER':esc(label(r.winner))}</h1></div>`
 else if(mode==='top'&&s.queue.length)html=`<div class="ranking"><h2>As mais votadas</h2>${queue().slice(0,3).map((q,i)=>`<div><em>0${i+1}</em>${sleeve(track(q.id))}<span>${esc(track(q.id).title)}<small>${esc(track(q.id).artist)}</small></span><b>${icon("heart")} ${q.count}</b></div>`).join('')}</div>${qr}`
 else if((mode==='next'||mode==='now')&&s[mode]){
 const t=track(s[mode])
 html=`<div class="feature"><h2>${mode==='next'?'A seguir':'Agora a tocar'}</h2><h1>${esc(t.title)}</h1><p>${esc(t.artist)}</p></div>${sleeve(t)?`<div class="record"><div class="vinyl"></div>${sleeve(t)}<b>${t.year||t.decade+'s'}</b></div>`:s.theme==='sea'?mascot:logo}`
 }else if(mode==='qr')html=`<div class="invite"><div class="lineup"></div><h1>${s.open?'Pede o teu som':'Entra na pista'}</h1></div>${qr}`
 else html=s.theme==='sea'?'<img class="official" alt="Passagem de Ano 26/27 · You and the Sea · Ericeira" src="/live/ericeira.webp">':`<div class="billboard"><div class="lineup"></div>${mark}<b>90s vs 00s</b></div>`
 return `<div class="wall posterbg scene-${mode} ${s.screenEffects===false?'motion-off':s.theme==='sea'?'sea-motion':''}"><header>${mark}<b>${esc(s.name)}</b><span><i></i> ${s.preview?'ENSAIO':'AO VIVO'}</span></header>${loop}<div class="glints" aria-hidden="true">✦<i>✦</i><b>✦</b></div>${html}<div class="tvtools"><label>Vídeo local<input type="file" id="clip" accept="video/*"></label><button data-op="localSafe">Cartaz seguro local</button><button data-op="full">Ecrã inteiro</button></div></div>`
}
document.addEventListener('change',e=>{
 if(e.target.id!=='clip'||!e.target.files[0])return
 if(clip)URL.revokeObjectURL(clip)
 clip=URL.createObjectURL(e.target.files[0])
 shown=''
})
import {position} from './layout.js'
export function updateStage(app,c){
 app.dataset.scene=scene(c)
 draw(app,c)
 position(app,c.s.layout)
}
function draw(app,c){
 const mode=scene(c)
 if(mode==='video'&&shown===mode&&app.querySelector('video'))return
 const fresh=stage(c)
 if(fresh===last&&app.querySelector('.scene-'+mode))return
 last=fresh
 const previous=app.querySelector('.qr'),previousMotion=app.querySelector('.ansa-motion-loop')
 const template=document.createElement('template')
 template.innerHTML=fresh
 
 const wall=app.querySelector('.scene-'+mode)
 if(wall&&wall.className===template.content.querySelector('.wall')?.className&&!!previousMotion===!!template.content.querySelector('.ansa-motion-loop')){
  const area=wall.querySelector('.arena,.ranking')
  const target=template.content.querySelector('.arena,.ranking')
  if(area&&target&&area.className===target.className){
   if(mode==='battle'){
    const pct=target.querySelector('.rail i').style.width
    wall.querySelector('.rail i').style.width=pct
    const copy=target.querySelectorAll('strong,.meter b,.meter em')
    area.querySelectorAll('strong,.meter b,.meter em').forEach((el,i)=>el.innerHTML=copy[i].innerHTML)
   }else area.replaceWith(target)

   wall.querySelector('header').replaceWith(template.content.querySelector('header'))
   return
  }
 }
 if(previous)template.content.querySelector('.qr')?.replaceWith(previous)
 const nextMotion=template.content.querySelector('.ansa-motion-loop')
 if(previousMotion&&nextMotion&&previousMotion.getAttribute('src')===nextMotion.getAttribute('src'))nextMotion.replaceWith(previousMotion)
 app.replaceChildren(template.content)
}
export function tickMidnight(app,s,now){
 const el=app.querySelector('[data-midnight]')
 if(!el||!Number.isSafeInteger(s.countdown))return
 const value=countdownValue(s.countdown,now)
 const number=el.querySelector('[data-midnight-clock]')
 const label=el.querySelector('[data-midnight-label]')
 const text=value.done?yearInLisbon.format(s.countdown):value.text,caption=value.done?'FELIZ ANO NOVO':'CONTAGEM DECRESCENTE'
 if(number.textContent!==text)number.textContent=text
 number.classList.toggle('long',!value.done&&value.text.length>5)
 if(label.textContent!==caption)label.textContent=caption
 el.classList.toggle('celebrate',value.done)
}
export function animate(c){
 const next=scene(c)
 if(shown!==next)updateStage(document.querySelector('#app'),c)
}

