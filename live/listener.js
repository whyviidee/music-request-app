import {confirmed} from './recognition.js'
import {words} from './search.js'
let active,opening=false,status='Reconhecer som',worker,db,guard=0
const link=t=>[t.artist,t.title,t.version||''].map(words).join('|')
export function listening(){return !!active}
export function audioStatus(){return status}
function message(text){
 status=text
 document.querySelectorAll('[data-listener]').forEach(el=>{el.textContent=text;el.classList.toggle('heard',!!active)})
}
async function database(){
 if(db)return db
 db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open('remember-sound',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('library',{keyPath:'key'})
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 return db
}
async function store(method,...args){
 const base=await database()
 return new Promise((resolve,reject)=>{
  const transaction=base.transaction('library',method==='getAll'?'readonly':'readwrite')
  const req=transaction.objectStore('library')[method](...args)
  transaction.oncomplete=()=>resolve(req.result)
  transaction.onabort=()=>reject(transaction.error)
 })
}
function makeWorker(){return new Worker('/live/listener-worker.js',{type:'module'})}
async function mono(buffer){
 const context=new OfflineAudioContext(1,Math.round(buffer.duration*11025),11025)
 const source=context.createBufferSource()
 source.buffer=buffer;source.connect(context.destination);source.start()
 return (await context.startRendering()).getChannelData(0)
}
async function indexTrack(file,track){
 if(file.size>120000000)throw Error('Ficheiro demasiado grande.')
 const decoder=new OfflineAudioContext(1,1,11025)
 const audio=await decoder.decodeAudioData(await file.arrayBuffer())
 if(audio.duration<12||audio.duration>900)throw Error('Usa uma faixa de 12 segundos a 15 minutos.')
 const pcm=await mono(audio)
 const thread=makeWorker()
 try{
  const data=await new Promise((resolve,reject)=>{
   thread.onmessage=e=>resolve(e.data.buffer)
   thread.onerror=()=>reject(Error('Não foi possível analisar o ficheiro.'))
   thread.postMessage({index:true,pcm},[pcm.buffer])
  })
  await store('put',{key:link(track),data})
 }finally{thread.terminate()}
}
export function stopListening(reason='Reconhecer som'){
 guard++
 active?.stream.getTracks().forEach(t=>t.stop())
 active?.context.close().catch(()=>{})
 worker?.terminate()
 active=null;worker=null;opening=false;message(reason)
}
async function begin(c,library,source){
 if(active||opening)return
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Usa HTTPS ou localhost para activar o som.')
 if(!library.length)throw Error('Prepara primeiro os ficheiros desta noite.')
 opening=true
 const generation=++guard
 const context=new AudioContext()
 let stream
 try{
  await context.resume()
  stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,...(source?{deviceId:{exact:source}}:{})}})
  await context.audioWorklet.addModule('/live/listener-worklet.js')
  if(generation!==guard)throw Error('Escuta cancelada.')
  active={context,stream}
  const node=new AudioWorkletNode(context,'remember-input',{channelCount:1,channelCountMode:'explicit'})
  const input=context.createMediaStreamSource(stream)
  const mute=context.createGain()
  mute.gain.value=0
  input.connect(node).connect(mute).connect(context.destination)
  let previous=null,seq=0,last=0,mismatches=0,automatic=null
  worker=makeWorker()
  worker.postMessage({library})
  worker.onerror=()=>stopListening('Erro na escuta')
  worker.onmessage=async({data:{match,seq}})=>{
   if(generation!==guard)return
   const stable=last===seq-1&&confirmed(previous,match)
   previous=match;last=seq
   const state=c.current()
   if(!state.staff){stopListening();return}
   if(!match){
    message('A ouvir…')
    if(++mismatches>=5&&automatic&&state.now===automatic){
     if(await c.send({op:'stop',expected:automatic}))automatic=null
    }
    return
   }
   mismatches=0
   const item=library.find(t=>t.id===match.id)
   const song=state.tracks.find(t=>t.id===match.id)
   if(!song||link(song)!==item.key){message('Revê o catálogo');return}
   if(!stable){message('A confirmar…');return}
   if(state.now!==song.id){
    if(!await c.send({op:'play',id:song.id,expected:state.now,detected:true}))return
    automatic=song.id
   }
   if(generation===guard)message('Som identificado')
  }
  node.port.onmessage=async({data})=>{
   const n=++seq
   try{
    const audio=context.createBuffer(1,data.length,context.sampleRate)
    audio.copyToChannel(data,0)
    const pcm=await mono(audio)
    if(generation===guard)worker.postMessage({pcm,seq:n},[pcm.buffer])
   }catch{if(generation===guard)stopListening('Entrada indisponível')}
  }
  stream.getAudioTracks()[0].onended=()=>{if(generation===guard)stopListening('Entrada desligada')}
  if(!await c.send({op:'scene',value:'auto'}))throw Error('Não foi possível activar a emissão automática.')
  if(generation!==guard)throw Error('Escuta cancelada.')
  message('A ouvir…')
 }catch(e){
  stream?.getTracks().forEach(t=>t.stop())
  if(context.state!=='closed')await context.close()
  if(generation===guard)stopListening()
  throw e
 }finally{opening=false}
}
export async function setupAudio(c){
 const {modal,esc,s}=c
 if(active){stopListening();c.render(true);return}
 const options=s.tracks.map(t=>`<option value="${t.id}">${esc(t.artist)} · ${esc(t.title)} ${esc(t.version)}</option>`).join('')
 modal.innerHTML=`<h2>Reconhecimento local</h2><p>Prepara as versões que vais tocar. O som e as impressões de áudio ficam neste navegador.</p>
 <label>Faixa do catálogo<select id="songRef">${options}</select></label>
 <label>Ficheiros da noite<input id="audioFiles" type="file" disabled accept="audio/*" multiple></label>
 <small>Um ficheiro usa a faixa seleccionada. Para vários, inclui o artista e o título no nome.</small>
 <p id="indexStatus" role="status">A preparar…</p>
 <label>Entrada de áudio<select id="device"><option value="">Entrada predefinida</option></select></label>
 <p>Prefere o sinal da mesa. Duas leituras de 5 s confirmam o tema e activam a TV automática. Para parar, toca no indicador da cabine.</p>
 <button type="button" id="listen" disabled>Activar escuta</button><button type="button" data-op="close">Fechar</button>`
 modal.showModal()
 modal.addEventListener('close',()=>{if(opening)stopListening()},{once:true})
 const get=id=>modal.querySelector('#'+id)
 const info=get('indexStatus'),start=get('listen'),devices=get('device'),files=get('audioFiles')
 let library=[]
 async function refresh(){
  const data=new Map((await store('getAll')).map(row=>[row.key,row.data]))
  library=s.tracks.filter(t=>data.has(link(t))).map(t=>({id:t.id,key:link(t),data:data.get(link(t))}))
  start.disabled=!library.length
  info.textContent=library.length+' de '+s.tracks.length+' temas preparados.'
 }
 try{
  await refresh()
  for(const d of await navigator.mediaDevices.enumerateDevices())if(d.kind==='audioinput'&&d.deviceId&&d.deviceId!=='default')devices.add(new Option(d.label||'Entrada '+devices.length,d.deviceId))
 }catch{info.textContent='Verifica o armazenamento e o acesso ao som.'}
 files.disabled=false
 files.onchange=async()=>{
  const selected=[...files.files]
  start.disabled=files.disabled=true
  let skipped=0,i=0
  for(const file of selected){
   const name=words(file.name)
   const matches=selected.length===1?s.tracks.filter(t=>t.id===get('songRef')?.value):s.tracks.filter(t=>name.includes(words(t.artist))&&name.includes(words(t.title)))
   info.textContent='A analisar '+(++i)+' / '+selected.length
   if(matches.length!==1){skipped++;continue}
   try{await indexTrack(file,matches[0])}catch(error){info.textContent=error.message;skipped++}
  }
  files.disabled=false
  await refresh()
  if(skipped)info.textContent+=' Por associar ou ler: '+skipped+'.'
 }
 start.onclick=async()=>{
  start.disabled=true
  try{await begin(c,library,devices.value);modal.close();c.render(true)}
  catch(e){info.textContent=e.name==='NotAllowedError'?'Autoriza a entrada de som no navegador.':e.message;start.disabled=false}
 }
}
window.addEventListener('pagehide',()=>stopListening())
