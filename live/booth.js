import {setupAudio,stopListening,listening,audioStatus} from './listener.js'
import {findTracks} from './search.js'
import {editor} from './layout.js'
import {lisbonMidnight} from './countdown.js'
let backstage=false,more=false
import {logo,icon,meter,sleeve,mark} from './art.js'
let taps=[],lastAudio=0
let sort='votes',direction=1,ref=null,windowBpm=0,era='',panel='queue',search='',importRows=[]
const button=(op,title,id='',active=false)=>`<button data-op="${op}" data-id="${id}" class="${active?'active':''}">${title}</button>`
const scenes={auto:'Automático',poster:'Cartaz',qr:'QR',top:'Top 3',now:'A tocar',next:'A seguir',battle:'Décadas',video:'Vídeo'}
function value(t){return t?.bpm||'—'}
function rows({s,track,esc,queue,norm}){
 const base=ref||track(s.now)?.bpm
 const delta=t=>t.bpm&&base?t.bpm-base:null
 const items=panel==='library'?s.tracks.map(t=>({id:t.id,count:s.queue.find(q=>q.id===t.id)?.count||0})):panel==='past'?s.history:queue()
 const matches=new Set(findTracks(s.tracks,search).map(t=>t.id))
 const filtered=items.map(q=>({...q,t:track(q.id)})).filter(({t})=>(!era||t.decade===era)&&matches.has(t.id)&&(!windowBpm||!base||delta(t)!==null&&Math.abs(delta(t))<=windowBpm))
 const weight=q=>sort==='bpm'?(q.t.bpm?q.t.bpm*direction:Infinity):sort==='near'?Math.abs(delta(q.t)??Infinity):sort==='recent'?-q.recent:sort==='new'?-q.at:-q.count
 if(panel!=='past')filtered.sort((a,b)=>weight(a)-weight(b)||b.count-a.count||a.at-b.at)
 return filtered.map(({t,count,recent,at})=>{
 const d=delta(t),id=t.id,pinned=s.pins.includes(id)
 return `<div class="trackrow ${base&&Math.abs(d??Infinity)<=4?'fits':''}" data-track="${id}"><strong>${count||0}<small>${recent?'+'+recent+' / min':''}</small></strong><div class="trackinfo">${sleeve(t)}<b>${esc(t.title)}</b><small>${esc(t.artist)} · ${t.decade}s ${esc(t.version)} ${panel==='past'?new Date(at).toLocaleTimeString('pt-PT'):''}</small></div>
 <div>${value(t)}<small>${d==null?'':(d>0?'+':'')+Math.round(d*10)/10} ${t.bpm&&!t.verified?'*':''}</small></div><div>${esc(t.key||'—')}<small>${t.energy?t.energy+'/10':''}</small></div>
 <div class="actions">${id===s.now?'A tocar':button('play',icon('play')+' A tocar',id)}${button('detail','•••',id,pinned)}</div></div>`
 }).join('')||'<div class="quiet"><h2>Sem temas nesta vista</h2><p>Os pedidos aparecem aqui em directo.</p>'+button('panel','Abrir catálogo','library')+'</div>'
}
export function booth(c){
 const {s,track,esc,label,queue}=c
 if(listening()&&!s.staff)stopListening()
 if(!s.staff)return `<form id="login">${logo}<h2>Cabine DJ</h2>${s.preview?'<p>Ensaio local · Apenas neste computador</p>':'<input type="password" name="pin" placeholder="Código de acesso DJ" autocomplete="current-password" required>'}<button>Entrar na cabine</button></form>`
 if(s.history[0]?.detected&&listening()&&lastAudio!==s.history[0].at){ref=null;lastAudio=s.history[0].at}
 const now=track(s.now),base=ref||now?.bpm,r=s.round
 const suggestions=base?queue().map(q=>track(q.id)).filter(t=>t?.bpm&&Math.abs(t.bpm-base)<=(windowBpm||4)&&(!era||t.decade===era)).sort((a,b)=>Math.abs(a.bpm-base)-Math.abs(b.bpm-base)).slice(0,3):[]
 const inbox=s.inbox.filter(x=>x.status==='pendente')
 return `<div id="desk" class="${backstage?'expanded':''} ${more?'details':''}"><div class="bar">${mark}<b>${s.code?esc(s.venue):'Cabine DJ'}</b><small>${s.ended?'TERMINADA':!s.open?'EM PAUSA':s.preview?'ENSAIO':'EM DIRETO'}</small><button data-listener class="${listening()?'heard':''}" data-op="listen">${audioStatus()}</button>${button('backstage',backstage?'Ocultar painel':'Painel','',backstage)}${button('layout','Controlar TV')}${button('safeScreen','Cartaz seguro','',s.scene==='poster'&&s.screenEffects===false)}${button('settings','Gestão')}</div>
 <div class="mix"><div>${sleeve(now)}<small>A TOCAR</small><h2>${esc(now?.title||'Escolhe um tema')}</h2>${esc(now?.artist||'Marca o que está a tocar nos decks')}</div>
 <div><small>BPM DE REFERÊNCIA</small><div>${button('ref',(base||'Definir')+(base?' BPM':''))}</div></div>
 <div class="nextpick"><small>${s.next?'A SEGUIR · ANUNCIADO':'SUGESTÃO PRIVADA'}</small><h2>${esc(track(s.next)?.title||suggestions[0]?.title||'—')}</h2>${s.next?button('clearNext','Retirar'):suggestions[0]?esc(suggestions[0].artist)+' · '+suggestions[0].bpm+' BPM':'À espera de pedidos'}</div></div>
 <div class="work"><section class="deck"><div class="switches">${Object.entries({queue:'Pedidos '+s.queue.length,library:'Catálogo',past:'Histórico',inbox:'Sugestões '+inbox.length}).map(([k,v])=>button('panel',v,k,panel===k)).join('')}${button('more',more?'Fechar filtros':'Filtros','',more)}</div>
 ${panel==='inbox'?inbox.map(v=>`<p>${esc(v.title)} · ${esc(v.artist)} ${button('review','Rever',v.id)}</p>`).join('')||'<p class="quiet">Sem sugestões pendentes.</p>':`<div class="tools sortbar">${Object.entries({votes:'Votos',bpm:'BPM '+(direction===1?'↑':'↓'),near:'Proximidade',recent:'A subir',new:'Novos'}).map(([k,v])=>`<button data-sort="${k}" class="${sort===k?'active':''}">${v}</button>`).join('')}</div>
 <div class="tools advanced"><input type="search" id="search" placeholder="Pesquisar na lista" value="${esc(search)}"><select id="era" aria-label="Década">${['','90','00'].map(k=>`<option value="${k}" ${era===k?'selected':''}>${k?k+'s':'Décadas'}</option>`).join('')}</select><select id="window" aria-label="Margem de BPM">${[0,2,4,8].map(v=>`<option value="${v}" ${v===windowBpm?'selected':''}>${v?'±'+v+' BPM':'Todos os BPM'}</option>`).join('')}</select></div>
 <div class="trackrow labels"><span>Votos</span><span>Tema / Artista</span><span>BPM</span><span>Tom</span><span>Acções</span></div><div id="rows">${rows(c)}</div><small>* BPM por confirmar na tua versão</small>`}</section>
 <aside><section class="scorecard"><h3>Duelo da pista</h3>${meter(s)}<h3>Escolha entre três ${r&&!r.winner?'<span data-clock></span>':''}</h3>
 ${r?r.options.map(id=>`<p>${esc(label(id))} · ${r.scores.find(x=>x.id===id).count}</p>`).join(''):''}
 ${r?.winner?`<b>${r.winner==='tie'?'Empate · DJ decide':r.winner==='none'?'Sem votos':'Venceu · '+esc(label(r.winner))}</b>`:''}
 ${s.open&&(!r||r.winner)?button('special','Abrir ronda de músicas'):''}</section>
 ${suggestions.length?`<section class="near-list"><h3>Perto de ${base} BPM</h3>${suggestions.map(t=>button('detail',esc(t.title)+' · '+t.bpm,t.id)).join('')}</section>`:''}
 <section class="pinned"><h3>Fixados · ${s.pins.length}/3</h3>${s.pins.map(i=>button('detail',esc(track(i).title),i)).join('')||'<p>Usa ••• para preparar a mistura em privado.</p>'}</section>
 <section class="remote"><h3>Emissão TV</h3>${Object.entries(scenes).map(([k,v])=>button('scene',v,k,s.scene===k)).join('')}${button('countdownSetup','Meia-noite','',s.scene==='countdown')}${button('effects',s.screenEffects===false?'Efeitos: OFF':'Efeitos: ON','',s.screenEffects!==false)}</section></aside></div></div>`
}
export async function control(c,btn){
 const {s,send,esc,track,modal,render,toast}=c
 const {op,id,sort:mode}=btn.dataset
 const popup=html=>{modal.innerHTML=html+button('close','Fechar');modal.showModal()}
 const options=s.tracks.filter(t=>!s.history.some(h=>h.id===t.id)).map(t=>`<option value="${t.id}">${esc(t.title)} · ${esc(t.artist)}</option>`).join('')
 if(op==='layout')return editor(c,scenes)
 if(mode){
  if(mode==='near'&&!(ref||track(s.now)?.bpm))return toast('Define o BPM de referência.')
  if(mode==='bpm')direction=sort==='bpm'?-direction:1
  sort=mode;render(true);return
 }
 const t=track(id)
 switch(op){
 case 'listen':await setupAudio(c);return
 case 'backstage':backstage=!backstage;break
 case 'more':more=!more;break
 case 'panel':panel=id;more=panel==='library';search='';era='';windowBpm=0;break
 case 'open':case 'free':await send({op,value:!s[op]});modal.close();break

 case 'play':if(await send({op,id})){stopListening();ref=null;modal.close()}break
 case 'stop':case 'logout':stopListening();await send({op});modal.close();break
 case 'theme':await send({op,value:s.theme==='sea'?'remember':'sea'});modal.close();break
 case 'scene':await send({op,value:id});break
 case 'safeScreen':await send({op});break
 case 'effects':await send({op,value:s.screenEffects===false});break
 case 'countdownSetup':{
  const target=lisbonMidnight(s.date)
  const date=target?new Intl.DateTimeFormat('pt-PT',{timeZone:'Europe/Lisbon',dateStyle:'long',timeStyle:'short'}).format(target):''
  popup('<h2>Contagem decrescente</h2><p>'+ (date?'Meia-noite em Lisboa: '+esc(date):'Define a data da festa para programar a meia-noite.')+'</p><p>O relógio é sincronizado pelo servidor. A cena passa imediatamente para a TV.</p>'+ (target>c.clock()?button('startMidnight','Emitir contagem até à meia-noite'):'')+button('testCountdown','Ensaiar 10 segundos na TV'))
  return
 }
 case 'startMidnight':case 'testCountdown':{
  const target=op==='startMidnight'?lisbonMidnight(s.date):Math.ceil(c.clock()+10000)
  if(await send({op:'countdown',target}))modal.close()
  break
 }
 case 'clearNext':await send({op:'next',id:null});break
 case 'special':popup('<h2>Escolhe três temas</h2>'+[0,1,2].map(n=>'<select class="pick">'+options+'</select>').join('')+button('launch','Abrir votação'));modal.querySelectorAll('.pick').forEach((el,i)=>el.selectedIndex=i);return
 case 'launch':if(await send({op:'start',ids:[...modal.querySelectorAll('.pick')].map(e=>e.value)}))modal.close();break
 case 'detail':popup(`<h2>${esc(t.title)}</h2><p>${esc(t.artist)} · ${value(t)} BPM · ${esc(t.moment)}</p>${(t.versions||[]).map((v,i)=>button('ver',esc(v.version||'Original')+' · '+value(v),t.id+':'+i)).join('')}${button('pin',s.pins.includes(id)?'Desafixar':'Fixar em privado',id)}${button('next','Anunciar a seguir',id)}${s.queue.some(x=>x.id===id)?button('archive','Arquivar pedido',id):''}`);return
 case 'ver':if(await send({op:'version',id:id.split(':')[0],index:+id.split(':')[1]}))modal.close();break
 case 'pin':case 'next':case 'archive':if(await send({op,id,yes:!s.pins.includes(id)}))modal.close();break
 case 'review':{
  const x=s.inbox.find(v=>v.id===id)
  popup(`<h2>${esc(x.title)}</h2><p>${esc(x.artist)}</p><select id="match"><option value="">Novo tema</option>${options}</select><select id="decade"><option value="90">Anos 90</option><option value="00">Anos 00</option></select>${button('approve','Aprovar',id)}${button('reject','Arquivar',id)}`);return
 }
 case 'approve':case 'reject':if(await send({op:'review',id,reject:op==='reject',match:modal.querySelector('#match').value,decade:modal.querySelector('#decade').value}))modal.close();break
 case 'tap':{
  const time=performance.now()
  if(time-taps.at(-1)>1600)taps=[]
  taps=[...taps,time].slice(-8)
  if(taps.length<3){toast('Marca mais '+(3-taps.length)+' batidas');return}
  const tempo=Math.round(60000*(taps.length-1)/(time-taps[0]))
  if(tempo>=40&&tempo<=250)ref=tempo
  if(document.querySelector('#tempo'))document.querySelector('#tempo').value=ref||''
  break
 }
 case 'minus':case 'plus':
  if(!ref&&!track(s.now)?.bpm)return toast('Define o andamento ou usa Tap.')
  ref=Math.min(250,Math.max(40,(ref||track(s.now)?.bpm)+(op==='plus'?1:-1)))
  if(document.querySelector('#tempo'))document.querySelector('#tempo').value=ref
  break
 case 'ref':popup('<h2>BPM actual</h2><div class="tapbar">'+button('minus','−')+button('tap','Tap BPM')+button('plus','+')+'</div><input id="tempo" type="number" min="40" max="250" placeholder="BPM" value="'+(ref||track(s.now)?.bpm||'')+'">'+button('setRef','Confirmar')+button('autoRef','Usar BPM do tema'));return
 case 'autoRef':ref=null;modal.close();break
 case 'setRef':{const v=+document.querySelector('#tempo').value;if(v<40||v>250)return;ref=v;modal.close();break}
 case 'settings':
  popup(`<h2>Gestão da noite</h2>${button('open',s.open?'Fechar pedidos':'Abrir pedidos')}<a target="_blank" href="${s.code?'/tv/'+s.code:'/?v=tv'}">Abrir TV</a>${s.role==='admin'?'<a href="/admin" target="_blank">Festas</a>':''}<form id="name"><input name="value" value="${esc(s.name)}" required><button>Guardar nome</button></form>${button('theme',s.theme==='sea'?'Usar identidade REMEMBER':'Usar cartaz da Ericeira')}${button('free',s.free?'Pausar sugestões livres':'Abrir sugestões livres')}${button('stop','Retirar música actual')}<label>Library DJ · CSV<input id="csv" type="file" accept=".csv"></label><p id="report"></p>${button('upload','Importar temas')}${button('export','Exportar relatório')}${button('logout','Sair da cabine')}`)
  importRows=[]
  document.querySelector('#csv').onchange=async e=>{
   if(!window.Papa)await new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='/live/papa.js'
    script.onload=resolve
    script.onerror=reject
    document.head.append(script)
   })
   const file=e.target.files[0]
   if(!file)return
   if(file.size>5000000){document.querySelector('#report').textContent='Ficheiro demasiado grande. Exporta uma selecção menor.';return}
   const data=window.Papa.parse(await file.text(),{header:true,skipEmptyLines:'greedy'}).data
   importRows=data.filter(x=>x.Artist&&x.Title&&+x.Year>=1990&&+x.Year<=2009).map(x=>({title:x.Title,artist:x.Artist,year:x.Year,bpm:x.BPM,key:x.Key,moment:x.Moment,version:x.Remixer}))
   document.querySelector('#report').textContent=importRows.length+(importRows.length===1?' tema válido · ':' temas válidos · ')+(data.length-importRows.length)+' excluídos. Temas iguais actualizam a versão.'
  };return
 case 'upload':if(await send({op:'import',rows:importRows},'Catálogo actualizado.'))modal.close();break
 case 'export':{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({evento:s.name,decadas:s.decades,temas:s.tracks,pedidos:s.queue,tocados:s.history,arquivados:s.archive,rondas:s.results,sugestoes:s.inbox},null,2)],{type:'application/json'}));a.download='remember.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return
 }
 default:return
 }
 render(true)
}
document.addEventListener('change',e=>{
 if(e.target.id==='era')era=e.target.value
 else if(e.target.id==='window')windowBpm=+e.target.value
 else return
 document.dispatchEvent(new Event('filters'))
})
document.addEventListener('input',e=>{if(e.target.id==='search'){search=e.target.value;document.dispatchEvent(new Event('filters'))}})
