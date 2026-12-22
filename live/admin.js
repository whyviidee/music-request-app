const $=id=>document.getElementById(id)
const info=$('info')
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
async function api(url,body){
 const res=await fetch(url,{method:body?'POST':'GET',headers:{'X-View':'dj','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(8000)})
 const data=await res.json()
 if(res.status===401){
  $('dashboard').hidden=$('leave').hidden=true
  $('login').hidden=false
  $('login').elements.pin.required=!data.preview
  if(data.preview)$('login').querySelector('label').hidden=true
 }
 if(!res.ok)throw Error(data.error||'Erro na ligação.')
 return data
}
async function load(){
 const {events,preview}=await api('/api/events')
 $('dashboard').hidden=$('leave').hidden=false
 $('login').hidden=true
 info.textContent=preview?'Ensaio local · Os QR só funcionam neste computador.':'Cada festa tem o seu próprio QR. Abre os pedidos quando a pista estiver pronta.'
 const select=$('create').elements.copy,old=select.value
 select.innerHTML='<option value="">Originais</option>'+events.map(e=>'<option value="'+e.code+'">'+esc(e.venue)+' · '+e.date+'</option>').join('')
 select.value=old
 $('events').innerHTML=events.map(e=>{
  const id=e.code,qr='/api/state?qr=1&amp;event='+id
  return `<article data-code="${id}"><div><small>${e.ended?'TERMINADA':e.open?'PEDIDOS ABERTOS':'PEDIDOS FECHADOS'} · ${e.date.split('-').reverse().join('/')}</small>
  <h2>${esc(e.name)}</h2><p>${esc(e.venue)} · ${e.requests} em fila · ${e.played} tocadas</p>
  <nav><a href="/studio/${id}" target="_blank" class="primary">Três ecrãs</a>
  <a href="/f/${id}" target="_blank">Pista</a><a href="/dj/${id}" target="_blank">Cabine</a><a href="/tv/${id}" target="_blank">TV</a>
  <a href="${qr}" download="REMEMBER-${id}.svg">Guardar QR</a></nav>
  <nav>${e.ended?'':'<button data-action="open" data-value="'+(!e.open)+'">'+(e.open?'Fechar pedidos':'Abrir pedidos')+'</button><button data-action="finish">Terminar festa</button>'}
  ${e.ended?'':'<button data-action="operator">Código DJ</button>'}<button data-action="copy">Duplicar</button><button data-action="url">Copiar ligação</button></nav>
  </div><img src="${qr}" alt="QR para entrar em ${esc(e.name)}"></article>`
 }).join('')||'<p>Cria a primeira festa para gerar o QR da pista.</p>'
}
function fail(e){info.textContent=e.name==='TypeError'?'Sem ligação. Volta a tentar.':e.message;info.scrollIntoView()}
document.onsubmit=async e=>{
 e.preventDefault()
 const form=e.target
 if(form.busy)return
 form.busy=true
 try{
  const data=Object.fromEntries(new FormData(form))
  if(form.id==='login')await api('/api/state',{op:'login',...data})
  else await api('/api/events',{op:'create',...data})
  form.reset()
  await load()
 }catch(err){fail(err)}finally{form.busy=false}
}
$('leave').onclick=async()=>{try{await api('/api/state',{op:'logout'});location.reload()}catch(e){fail(e)}}
$('events').onclick=async e=>{
 const {action,value}=e.target.dataset
 if(!action)return
 const row=e.target.closest('article'),code=row.dataset.code
 try{
  if(action==='operator'){
   const data=await api('/api/state?event='+code,{op:'issueOperator'})
   if(!data.operatorCode)throw Error('Não foi possível gerar o código.')
   $('operator-code').value=data.operatorCode
   $('operator-status').textContent=''
   $('operator-dialog').showModal()
   $('operator-code').select()
   return
  }
  if(action==='copy'){
   const f=$('create').elements
   f.copy.value=code;f.name.value=row.querySelector('h2').textContent;f.venue.value='';f.date.value='';f.venue.focus();return
  }
  if(action==='url'){await navigator.clipboard.writeText(location.origin+'/f/'+code);e.target.textContent='Copiada';return}
  if(action==='finish'&&!confirm('Terminar definitivamente esta festa? O QR deixa de aceitar votos e os resultados ficam guardados.'))return
  await api('/api/state?event='+code,{op:action,value:value==='true'})
  await load()
 }catch(err){fail(err)}
}
window.addEventListener('focus',()=>load().catch(fail))
load().catch(fail)

$('operator-copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('operator-code').value);$('operator-status').textContent='Copiado.'}
 catch{$('operator-code').select();$('operator-status').textContent='Copia o código selecionado.'}
}
$('operator-close').onclick=()=>$('operator-dialog').close()
$('operator-dialog').addEventListener('close',()=>{$('operator-code').value='';$('operator-status').textContent=''})
