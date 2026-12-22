import {randomBytes} from 'node:crypto'
import {create,apply,advance} from '../domain.js'
import {eventCode,readEvents,writeEvent} from '../scripts/ansa/event-storage.mjs'

const folder=process.env.REMEMBER_DATA_DIR||'.remember-events.local'
const rooms=new Map()
for(const {code,state} of readEvents(folder))rooms.set(code,state)
let storageFault=false
export const exists=code=>eventCode.test(code)&&rooms.has(code)
function ensureStorage(){
 if(storageFault)throw Error('Armazenamento de festas indisponível. Confirma os dados antes de reiniciar o servidor.')
}
function save(s){
 try{writeEvent(folder,s,rooms.get(s.code)||null)}
 catch(e){
  // If a write/rename/fsync fails, disk durability is uncertain. Refuse further
  // operations (including stale reads) rather than silently overwrite data.
  storageFault=true
  console.error('Armazenamento de festas bloqueado:',e.message)
  throw Error('Não foi possível guardar a festa. Operação interrompida.')
 }
 rooms.set(s.code,s)
}
function summary(s){
 return {code:s.code,name:s.name,date:s.date,venue:s.venue,open:s.open,ended:s.ended,requests:s.queue.length,played:s.history.length,theme:s.theme}
}
export function manage(body){
 ensureStorage()
 if(!body)return [...rooms.values()].map(summary).sort((a,b)=>b.date.localeCompare(a.date))
 if(body.op!=='create')throw Error('Operação inválida.')
 const name=String(body.name||'').trim(),venue=String(body.venue||'').trim(),date=String(body.date||'')
 if(!name||name.length>50||!venue||venue.length>70||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('Confirma o nome, o local e a data.')
 const s=create()
 if(body.copy){
  const original=rooms.get(body.copy)
  if(!original)throw Error('Festa de origem indisponível.')
  s.tracks=structuredClone(original.tracks)
  s.seq=original.seq
  s.theme=original.theme
 }
 let code
 do{code=randomBytes(8).toString('hex')}while(rooms.has(code))
 Object.assign(s,{code,name,venue,date,open:false,ended:false})
 save(s)
 return summary(s)
}
export function roomState(code,body,id,staff,notify){
 ensureStorage()
 const current=rooms.get(code)
 if(!current)throw Error('Festa não encontrada.')
 const time=Date.now()
 if(!body&&(!current.round||current.round.winner||current.round.end>time))return current
 if(current.ended&&body)throw Error('Esta festa já terminou.')
 const s=structuredClone(current)
 advance(s,time)
 if(body?.op==='finish'&&staff){
  s.ended=true
  s.open=false
  s.endedAt=time
  s.now=s.next=null
  s.scene='poster'
  s.round=null
 }else if(body)apply(s,body,id,staff,time)
 s.rev++
 save(s)
 notify(s.rev,code)
 return s
}
