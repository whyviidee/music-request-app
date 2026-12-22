import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {rmSync} from 'node:fs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const event='check-'+randomUUID()
const port=13000+Math.floor(Math.random()*2000)
const origin='http://127.0.0.1:'+port
const server=spawn(process.execPath,['server.mjs'],{env:{PATH:process.env.PATH,PORT:String(port),EVENT_ID:event,HOST:'127.0.0.1'}})
try{
 await once(server.stdout,'data')
 const post=async i=>{
  const start=performance.now()
  const res=await fetch(origin+'/api/state',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({op:'ask',id:i%3===0?'0':'12'})})
  assert.equal(res.status,200)
  await res.json()
  return Math.round(performance.now()-start)
 }
 const times=await Promise.all(Array.from({length:150},(_,i)=>post(i)))
 const result=await (await fetch(origin+'/api/state')).json()
 assert.deepEqual(result.decades,[50,100])
 assert.equal(result.rev,150)
 console.log('150 sessões locais. Totais',result.decades,'p95 HTTP (ms)',times.sort((a,b)=>a-b)[142])
}finally{
 server.kill()
 await once(server,'exit')
 rmSync('.remember-'+event+'.local',{force:true})
}
