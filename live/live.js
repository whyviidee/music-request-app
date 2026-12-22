import {findTracks} from './search.js'
import {logo,mascot,covers,meter,icon,mark,sleeve} from './art.js'
import {booth,control} from './booth.js'
import {stage,animate,updateStage,tickMidnight} from './stage.js'
const [,route,code]=location.pathname.split('/')
const eventQuery=code?'?event='+encodeURIComponent(code):''
const mode=code?(route==='f'?'pedir':route):new URLSearchParams(location.search).get('v')||'pedir'
const dj=mode==='dj',tv=mode==='qr'||mode==='tv'
document.body.className=dj?'dj':tv?'tv':'guest'
if(dj&&new URLSearchParams(location.search).has('studio')&&window.parent!==window)document.body.classList.add('studio')
const app=document.querySelector('#app'),modal=document.querySelector('#modal'),net=document.querySelector('#net')
let s,offset=0,tab=mode==='pool'?'pool':'pedir',filter='',query='',busy=false,freeze=false,pending=false,source,lastTick='',refreshing=false,again=false
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const norm=v=>v.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const clock=()=>Date.now()+offset
const track=id=>s.tracks.find(x=>x.id===id)
const queue=()=>[...s.queue].sort((a,b)=>b.count-a.count||a.at-b.at)
const label=id=>track(id)?.title
const ctx=()=>({s,current:()=>s,esc,track,queue,clock,send,toast,render,modal,label,norm})
let toastTimer,posterPreloaded=false,localSafe=false
function showFallback(){app.style.transform='none';app.innerHTML=stage(null,s?.theme,localSafe)}
function toast(message){
 const el=document.querySelector('#toast')
 el.textContent=message;el.hidden=false;clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>el.hidden=true,2900)
}
function accept(data){
 if(s&&data.rev<s.rev)return
 const changed=!s||s.rev!==data.rev||s.staff!==data.staff||s.role!==data.role
 offset=data.time-Date.now()
 s=data
 if(tv&&data.theme==='sea'&&!posterPreloaded){posterPreloaded=true;const poster=new Image();poster.src='/live/ericeira.webp'}
 if(!net.hidden){net.hidden=true;render()}
 if(changed||s.round&&!s.round.winner&&s.round.end-clock()<10500)render()
 if(data.stream&&!source){
  source=new EventSource('/stream'+eventQuery)
  source.onmessage=e=>{if(+e.data>s.rev)sync()}
  source.onopen=()=>sync()
  source.onerror=()=>{net.hidden=false;sync()}
 }
}
async function request(body){
 const res=await fetch('/api/state'+eventQuery,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-View':dj?'dj':'public'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(8000)})
 const data=await res.json()
 if(!res.ok)throw Error(data.error||'Falha de ligação.')
 accept(data)
}
async function sync(){
 if(refreshing){again=true;return}
 refreshing=true
 try{await request()}catch(e){net.hidden=false;if(!s)app.innerHTML='<h1>'+esc(e.message)+'</h1>';if(tv)showFallback()}
 finally{refreshing=false;if(again){again=false;sync()}}
}
async function send(body,message){
 if(busy){toast('A confirmar o pedido anterior…');return false}
 busy=true
 try{await request(body);if(message)toast(message);return true}
 catch(e){toast(e instanceof TypeError?'Sem confirmação. Verifica a ligação.':e.message);sync();return false}
 finally{busy=false}
}
function artwork(t){
 const cover=covers[t.id]
 return `<span class="art"><span>${t.decade}s</span>${cover?`<img loading="lazy" referrerpolicy="no-referrer" alt="" src="${esc(cover)}">`:''}</span>`
}
document.addEventListener('error',e=>{if(e.target.matches?.('.art img'))e.target.remove();if(e.target.matches?.('.ansa-motion-loop'))e.target.style.display='none'},true)
function row(t,i){
 const q=s.queue.find(x=>x.id===t.id),played=s.history.some(h=>h.id===t.id),active=t.id===s.now
 return `<article class="song" data-track="${t.id}">${tab==='pool'?`<em>${i+1}</em>`:''}${artwork(t)}
 <div class="songtext"><b>${esc(t.title)}</b><small>${esc(t.artist)} · ${t.year||t.decade+'s'}</small></div>
 ${played?`<small>${active?'A tocar':'Já tocou'}</small>`:q?`<button aria-label="${q.voted?'Retirar voto':'Votar'} · ${esc(t.title)}" class="support ${q.voted?'loved':''}" data-op="vote" data-id="${t.id}" ${s.open?'':'disabled'}>${icon('heart')} ${q.count}</button>`:`<button class="ask" aria-label="Pedir ${esc(t.title)}" data-op="ask" data-id="${t.id}" ${s.open&&s.used<3?'':'disabled'}><span>Pedir</span></button>`}</article>`
}
function list(){
 const pool=queue(),mine=[...new Set([...s.mine,...pool.filter(x=>x.voted).map(x=>x.id)])].map(track).filter(Boolean)
 const items=tab==='pool'?pool.map(q=>track(q.id)):tab==='mine'?mine:findTracks(s.tracks.filter(t=>!filter||t.decade===filter),query)
 const extra=tab==='mine'?s.inbox.map(v=>`<p>${esc(v.title)} · ${esc(v.status)}</p>`).join(''):''
 const free=tab==='pedir'&&s.free&&s.open&&s.used<3?'<button class="missing" data-op="missing">Falta aqui um clássico? Sugere um tema</button>':''
 return `<div class="listtitle"><h2>${tab==='pool'?'Top da pista':tab==='mine'?'Os meus pedidos':query.trim()?'Resultados':'Catálogo da noite'}</h2><small>${items.length} ${items.length===1?'tema':'temas'}</small></div>${items.length||extra?'':'<p class="empty">'+(tab==='pedir'?'Não encontrámos esse tema.':tab==='pool'?'A pista ainda está à espera do primeiro pedido.':'Ainda não escolheste nenhum tema.')+'</p>'}${items.map(row).join('')}${extra}${free}`
}
function battle(){
 if(!s.open)return ''
 const r=s.round
 if(!r)return ''
 if(r.winner)return `<aside class="winner">${r.winner==='none'?'Ronda encerrada':r.winner==='tie'?'Empate! O DJ decide.':'A pista escolheu · '+esc(label(r.winner))}</aside>`
 return `<section class="battle"><h2>Escolhe a música <span data-clock></span></h2><div>${r.options.map(v=>`<button data-op="choose" data-id="${v}" aria-pressed="${r.choice===v}">${esc(label(v))} ${r.choice===v?'✓':''}<small>${r.scores?(r.scores.find(x=>x.id===v).count===1?'1 voto':r.scores.find(x=>x.id===v).count+' votos'):''}</small></button>`).join('')}</div><small>${r.choice?'Voto registado. Podes mudar até ao fim.':'Escolhe antes de acabar o tempo.'}</small></section>`
}
function guest(){
 const now=track(s.now)
 return `<div class="phone ${s.theme==='sea'?'sea':''}"><header>
 ${s.theme==='sea'?`<div class="hero">${logo}<div class="headline">Discos<br>Pedidos</div>${mascot}</div>`:`<div class="posterhead">${mark}<b>DISCOS PEDIDOS</b></div>`}</header>
 <section class="content">${s.code?`<p class="editionName">${esc(s.name)} · ${esc(s.venue)}</p>`:''}${s.open?'':'<p role="status">Os pedidos estão fechados.</p>'}${meter(s)}<p class="explain">Cada voto numa música conta para a sua década.</p>${battle()}${now?`<div class="nowline">${sleeve(now)}<span><small>A TOCAR</small>${esc(now.title)} · ${esc(now.artist)}</span><i class="levels"><i></i><i></i><i></i><i></i></i></div>`:''}
 ${tab==='pedir'?`<label class="find">${icon('search')}<input id="query" type="search" value="${esc(query)}" placeholder="Procura uma música ou artista" aria-label="Pesquisar"></label>
 <div class="filters">${['','90','00'].map(v=>`<button data-filter="${v}" class="${v===filter?'on':''}">${v?v+'s':'Todas'}</button>`).join('')}<small>${s.used}/3 pedidos</small></div>`:''}
 <div id="songs">${list()}</div></section>
 <nav>${[['pedir','note','Pedir'],['pool','heart','Votar'],['mine','list','Os meus']].map(([key,i,title])=>`<button data-tab="${key}" class="${tab===key?'on':''}">${icon(i)} ${title}</button>`).join('')}</nav></div>`
}
function render(force=false){
 if(!s)return
 document.body.classList.toggle('seaside',s.theme==='sea')
 if(s.ended&&!dj){
  modal.close()
  app.innerHTML='<section class="goodnight">'+mark+'<h1>Até à próxima!</h1><p>'+esc(s.name)+' terminou.</p></section>'
  app.dataset.ready=''
  return
 }
 if(freeze&&!force){pending=true;return}
 const el=document.activeElement,focus=el?.id,selection=el?.selectionStart
 if(!force&&dj&&el?.matches('input:not(#search),select,textarea')){pending=true;return}
 const top=scrollY
 const scroll=app.querySelector('.deck')?.scrollTop||0
 const side=app.querySelector('aside')?.scrollTop||0
 const before=new Map([...app.querySelectorAll('[data-track]')].map(el=>[el.dataset.track,el.getBoundingClientRect().top]))
 const previous=app.querySelector('.nowline')?.textContent
 if(tv){if(localSafe||!net.hidden)showFallback();else updateStage(app,ctx())}
 else app.innerHTML=dj?booth(ctx()):guest()
 app.dataset.ready=''
 if(focus&&app.querySelector('#'+CSS.escape(focus))){
  const next=document.getElementById(focus)
  next.focus({preventScroll:true})
  if(selection!=null)next.setSelectionRange(selection,selection)
 }
 scrollTo(0,top)
 if(scroll&&app.querySelector('.deck'))app.querySelector('.deck').scrollTop=scroll
 if(side&&app.querySelector('aside'))app.querySelector('aside').scrollTop=side
 if(!force&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  for(const el of app.querySelectorAll('[data-track]')){
   const dy=before.get(el.dataset.track)-el.getBoundingClientRect().top
   if(dy&&Math.abs(dy)<450)el.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:380,easing:'cubic-bezier(.15,.82,.22,1)'})
  }
  const now=app.querySelector('.nowline')
  if(now&&previous!==now.textContent)now.animate([{opacity:.1,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:420})
 }
 tick()
}
function tick(){
 if(!s)return
 const r=s.round,sec=r?Math.ceil((r.end-clock())/1000):0
 document.querySelectorAll('[data-clock]').forEach(x=>x.textContent=Math.max(0,sec)+'s')
 const tickId=r?.id+':'+sec
 if(r&&!r.winner&&tickId!==lastTick&&(sec<=0||sec===10))sync()
 lastTick=tickId
 if(tv&&net.hidden&&!s.ended&&!localSafe){animate(ctx());tickMidnight(app,s,clock())}
}
function release(){freeze=false;if(pending){pending=false;render()}}
app.addEventListener('pointerdown',()=>freeze=true)
window.addEventListener('pointerup',()=>setTimeout(release,160))
window.addEventListener('pointercancel',release)
app.addEventListener('focusout',()=>{if(pending&&!freeze)setTimeout(release,80)})
app.oninput=e=>{
 if(e.target.id==='query'){query=e.target.value;document.querySelector('#songs').innerHTML=list()}
}
document.addEventListener('click',async e=>{
 const btn=e.target.closest('button')
 if(!btn)return
 const {tab:t,filter:f,op,id}=btn.dataset
 if(op==='close'){modal.close();return}
 if(tv){
  if(op==='full')document.documentElement.requestFullscreen().catch(()=>toast('Usa F11 para ecrã inteiro.'))
  if(op==='localSafe'){localSafe=!localSafe;if(localSafe||!s||!net.hidden)showFallback();else render(true)}
  return
 }
 if(dj){await control(ctx(),btn);return}
 if(t){tab=t;render(true);scrollTo(0,0)}
 if(f!==undefined){filter=f;render(true)}
 if(op==='ask')await send({op,id},'Chegou à cabine! +1 para os '+track(id).decade+'s')
 if(op==='vote'){
  const yes=!s.queue.find(q=>q.id===id)?.voted
  const rect=btn.getBoundingClientRect()
  if(await send({op,id,yes})&&yes&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const el=document.createElement('span')
   el.className='plusone'
   el.textContent='+1 · '+track(id).decade+'s'
   el.style.left=rect.left+'px';el.style.top=rect.top+'px'
   document.body.append(el);setTimeout(()=>el.remove(),1050)
  }
 }
 if(op==='choose')await send({op,round:s.round.id,choice:id},'Voto registado!')
 if(op==='missing'){
  modal.innerHTML=`<form id="suggest"><h2>Sugere um tema</h2><input name="title" placeholder="Música" value="${esc(query)}" required maxlength="80"><input name="artist" placeholder="Artista" required maxlength="80"><p>Segue para análise e conta como um pedido.</p><button>Enviar</button><button type="button" data-op="close">Cancelar</button></form>`
  modal.showModal()
 }
})
document.onsubmit=async e=>{
 e.preventDefault()
 const form=e.target
 if(await send({op:form.id,...Object.fromEntries(new FormData(form))},form.id==='suggest'?'Enviado para análise.':'')){
  modal.close();render(true)
 }
}
sync()
setInterval(tick,250)
setInterval(()=>{if(!source||source.readyState!==1||!net.hidden)sync()},1500)
setInterval(sync,20000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
window.addEventListener('online',sync)
if(tv){
 window.addEventListener('resize',()=>{if(s&&!s.ended&&!localSafe&&net.hidden)updateStage(app,ctx())})
 matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{if(s&&!s.ended&&!localSafe&&net.hidden)updateStage(app,ctx())})
}
document.addEventListener('filters',()=>render(true))
