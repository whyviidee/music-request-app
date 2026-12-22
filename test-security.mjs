import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createServer,request} from 'node:http'
import {randomUUID} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

async function freePort(){
 const listener=createServer()
 listener.listen(0,'127.0.0.1')
 await once(listener,'listening')
 const {port}=listener.address()
 await new Promise((ok,fail)=>listener.close(e=>e?fail(e):ok()))
 return port
}

test('HTTP envelopes, finite stream capacity and independent login limits',async()=>{
 const port=await freePort(),origin='http://127.0.0.1:'+port
 const event='security-'+randomUUID().replaceAll('-',''),pin=randomUUID()
 const folder=mkdtempSync(join(tmpdir(),'ansa-security-'))
 const env={...process.env}
 for(const key of ['PUBLIC_URL','UPSTASH_REDIS_REST_TOKEN','UPSTASH_REDIS_REST_URL','VERCEL'])delete env[key]
 Object.assign(env,{HOST:'127.0.0.1',PORT:String(port),EVENT_ID:event,DJ_PIN:pin,REMEMBER_DATA_DIR:folder,MAX_STREAM_CLIENTS:'2'})
 const server=spawn(process.execPath,['server.mjs'],{env,stdio:['ignore','pipe','inherit']})
 let cookie='',streams=[]
 async function post(data,headers={}){
  return fetch(origin+'/api/state',{
   method:'POST',
   headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie,...headers},
   body:typeof data==='string'?data:JSON.stringify(data)
  })
 }
 async function error(res,status){
  assert.equal(res.status,status)
  assert.match(res.headers.get('content-type'),/^application\/json/)
  assert.equal(typeof (await res.json()).error,'string')
 }
 try{
  await Promise.race([
   once(server.stdout,'data'),
   once(server,'exit').then(([code])=>{throw Error('Servidor terminou: '+code)})
  ])
  const response=await fetch(origin+'/api/state')
  assert.equal(response.status,200)
  cookie=response.headers.get('set-cookie').split(';')[0]
  assert.equal((await response.json()).rev,0)
  await error(await post({op:'ask',id:'0'},{Origin:'https://example.invalid'}),403)
  await error(await post({op:'ask',id:'0'},{'Content-Type':'application/jsonp'}),403)
  await error(await post('{'),400)
  await error(await post([]),400)
  await error(await post({op:123}),400)
  const unsupported=await fetch(origin+'/api/state',{method:'PUT'})
  assert.equal(unsupported.headers.get('allow'),'GET, POST')
  await error(unsupported,405)
  // Bytes, not JavaScript UTF-16 character count (old limit could be bypassed).
  const oversize=JSON.stringify({op:'suggest',title:'é'.repeat(125000)})
  await error(await post(oversize),413)
  const chunked=await new Promise((ok,fail)=>{
   const req=request(origin+'/api/state',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'}},res=>{
    const chunks=[]
    res.on('data',x=>chunks.push(x))
    res.on('end',()=>ok({status:res.statusCode,body:Buffer.concat(chunks).toString()}))
   })
   req.on('error',fail)
   req.write(Buffer.alloc(125001,0x20))
   req.end(Buffer.alloc(125001,0x20))
  })
  assert.equal(chunked.status,413)
  assert.equal(typeof JSON.parse(chunked.body).error,'string')
  // Rejected envelopes have no effect on state.
  assert.equal((await (await fetch(origin+'/api/state',{headers:{Cookie:cookie}})).json()).rev,0)
  const first=await post({op:'ask',id:'0'})
  assert.equal(first.status,200)
  assert.equal((await first.json()).used,1)
  for(let i=0;i<19;i++){
   const repeated=await post({op:'ask',id:'0'})
   assert.equal(repeated.status,200)
   assert.equal((await repeated.json()).used,1)
  }
  await error(await post({op:'ask',id:'0'}),429)
  // Staff login is separate from the participant bucket.
  const login=await post({op:'login',pin},{'X-View':'dj'})
  assert.equal(login.status,200)
  assert.equal((await login.json()).staff,true)
  const staffCookie=login.headers.get('set-cookie').split(';')[0]
  // Ensure a normal authenticated request is still valid.
  const privileged=await fetch(origin+'/api/events',{headers:{Cookie:cookie+'; '+staffCookie,'X-View':'dj'}})
  assert.equal(privileged.status,200)
  assert.deepEqual((await privileged.json()).events,[])
  for(let i=0;i<7;i++)await error(await post({op:'login',pin:'wrong'},{'X-View':'dj'}),403)
  await error(await post({op:'login',pin},{'X-View':'dj'}),429)
  const invalidStream=await fetch(origin+'/stream',{method:'POST'})
  assert.equal(invalidStream.headers.get('allow'),'GET')
  await error(invalidStream,405)
  streams=await Promise.all([fetch(origin+'/stream'),fetch(origin+'/stream')])
  for(const res of streams){assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/text\/event-stream/)}
  const full=await fetch(origin+'/stream')
  assert.equal(full.headers.get('retry-after'),'5')
  await error(full,503)
  await streams[0].body.cancel()
  let replacement
  for(let i=0;i<30;i++){
   replacement=await fetch(origin+'/stream')
   if(replacement.status===200)break
   await replacement.arrayBuffer()
   await new Promise(ok=>setTimeout(ok,25))
  }
  assert.equal(replacement.status,200)
  streams.push(replacement)
 }finally{
  await Promise.allSettled(streams.map(res=>res.body?.cancel()))
  if(server.exitCode===null){server.kill();await once(server,'exit')}
  rmSync('.remember-'+event+'.local',{force:true})
  rmSync(folder,{recursive:true,force:true})
 }
})
