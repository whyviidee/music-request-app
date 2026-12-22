import fs from 'node:fs'
import {randomBytes} from 'node:crypto'
import {create,apply,advance} from '../domain.js'

const folder=process.env.REMEMBER_DATA_DIR||'.remember-events.local'
const valid=/^[a-f0-9]{16}$/
const rooms=new Map()
function load(){
 if(!fs.existsSync(folder))return
 for(const file of fs.readdirSync(folder)){
  if(!file.endsWith('.json'))continue
  const code=file.slice(0,-5)
  if(valid.test(code))rooms.set(code,JSON.parse(fs.readFileSync(folder+'/'+file,'utf8')))
 }
}
load()
export const exists=code=>valid.test(code)&&rooms.has(code)
function save(s){
 const file=folder+'/'+s.code+'.json'
 fs.mkdirSync(folder,{recursive:true,mode:0o700})
 fs.writeFileSync(file+'.tmp',JSON.stringify(s),{mode:0o600,flush:true})
 fs.renameSync(file+'.tmp',file)
 rooms.set(s.code,s)
}
function summary(s){
 return {code:s.code,name:s.name,date:s.date,venue:s.venue,open:s.open,ended:s.ended,requests:s.queue.length,played:s.history.length,theme:s.theme}
}
export function manage(body){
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
