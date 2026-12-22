import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createServer} from 'node:net'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'

// Synthetic loopback only; deliberately bounded. Never target a real event.
const total=Number(process.argv[2]||150)
assert(Number.isInteger(total)&&total>=20&&total<=500,'Use 20–500 synthetic sessions.')
const concurrency=Math.min(32,total),streamCount=16
const listener=createServer()
listener.listen(0,'127.0.0.1')
await once(listener,'listening')
const {port}=listener.address()
await new Promise(resolve=>listener.close(resolve))
const origin='http://127.0.0.1:'+port,folder=mkdtempSync(join(tmpdir(),'ansa-load-'))
const event='load-'+randomBytes(8).toString('hex'),pin=randomBytes(16).toString('hex'),env={...process.env}
for(const k of ['PUBLIC_URL','VERCEL','UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN'])delete env[k]
Object.assign(env,{HOST:'127.0.0.1',PORT:String(port),EVENT_ID:event,DJ_PIN:pin,SESSION_SECRET:randomBytes(32).toString('base64url'),REMEMBER_DATA_DIR:folder,MAX_STREAM_CLIENTS:'32'})
let server,streams=[]
async function start(){
 server=spawn(process.execPath,['server.mjs'],{env,stdio:['ignore','pipe','inherit']})
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('server exit '+code)})])
}
async function stop(){
 if(server?.exitCode===null){server.kill();await once(server,'exit')}
}
function client(){
 const cookies=new Map()
 return async(path,body,view='public')=>{
  const headers={'X-View':view,'Cookie':[...cookies].map(([k,v])=>k+'='+v).join('; ')}
  if(body){headers.Origin=origin;headers['Content-Type']='application/json'}
  const before=performance.now()
  const res=await fetch(origin+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)})
  for(const c of res.headers.getSetCookie()){
   const pair=c.split(';')[0],i=pair.indexOf('=')
   cookies.set(pair.slice(0,i),pair.slice(i+1))
  }
  const data=await res.json()
  assert.equal(res.status,200,JSON.stringify(data).slice(0,250))
  return {data,ms:performance.now()-before}
 }
}
const path=code=>'/api/state?event='+code
try{
 await start()
 const admin=client()
 await admin('/api/state',{op:'login',pin},'dj')
 const create=async venue=>(await admin('/api/events',{op:'create',name:'Synthetic test',venue,date:'2026-12-31'},'dj')).data.events.code
 const rooms=[await create('A'),await create('B')]
 for(const code of rooms)await admin(path(code),{op:'open',value:true},'dj')
 streams=await Promise.all(Array.from({length:streamCount},(_,i)=>fetch(origin+'/stream?event='+rooms[i%2],{signal:AbortSignal.timeout(15000)})))
 assert(streams.every(s=>s.ok))
 const readers=streams.map(s=>s.body.getReader())
 const decoder=new TextDecoder()
 async function notification(reader){
  let raw=''
  while(!/data: \d+/.test(raw)){
   const part=await reader.read()
   if(part.done)throw Error('SSE closed before notification')
   raw+=decoder.decode(part.value)
  }
  return true
 }
 const notified=Promise.all(readers.map(notification))
 const times=[]
 let next=0
 const started=performance.now()
 await Promise.all(Array.from({length:concurrency},async()=>{
  while(next<total){
   const i=next++,guest=client(),code=rooms[i%2],id=i%2?'12':'0'
   const first=await guest(path(code),{op:'ask',id})
   times.push(first.ms)
   const dup=await guest(path(code),{op:'ask',id})
   assert.equal(dup.data.queue.find(x=>x.id===id).voted,true)
  }
 }))
 await notified
 await Promise.all(readers.map(r=>r.cancel()))
 streams=[]
 const expected=[Math.ceil(total/2),Math.floor(total/2)]
 async function verify(){
  for(let i=0;i<2;i++){
   const {data:s}=await admin(path(rooms[i]),null,'dj')
   assert.equal(s.queue.length,1)
   assert.equal(s.queue[0].count,expected[i])
   assert.equal(s.rev,1+2*expected[i])
   assert.deepEqual(s.decades,i===0?[expected[0],0]:[0,expected[1]])
  }
 }
 await verify()
 await stop()
 await start()
 await verify()
 times.sort((a,b)=>a-b)
 const pct=p=>Math.round(times[Math.min(times.length-1,Math.ceil(times.length*p)-1)])
 console.log(JSON.stringify({sessions:total,requests:total*2,concurrency,streams:streamCount,elapsedMs:Math.round(performance.now()-started),firstAskP50Ms:pct(.5),firstAskP95Ms:pct(.95),firstAskMaxMs:pct(1),expectedVotes:expected,errors:0,persistedAfterRestart:true},null,2))
}finally{
 for(const res of streams){try{await res.body?.cancel()}catch{}}
 await stop()
 rmSync('.remember-'+event+'.local',{force:true})
 rmSync(folder,{recursive:true,force:true})
}
