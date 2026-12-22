import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createServer} from 'node:net'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

test('guest sessions and room operator permissions through real HTTP routes',async()=>{
 const listener=createServer()
 listener.listen(0,'127.0.0.1')
 await once(listener,'listening')
 const {port}=listener.address()
 await new Promise(resolve=>listener.close(resolve))
 const origin='http://127.0.0.1:'+port,folder=mkdtempSync(join(tmpdir(),'ansa-role-'))
 const event='roles-'+randomBytes(8).toString('hex'),pin=randomBytes(16).toString('hex'),env={...process.env}
 for(const k of ['PUBLIC_URL','VERCEL','UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN'])delete env[k]
 Object.assign(env,{HOST:'127.0.0.1',PORT:String(port),EVENT_ID:event,DJ_PIN:pin,SESSION_SECRET:randomBytes(32).toString('base64url'),REMEMBER_DATA_DIR:folder})
 const server=spawn(process.execPath,['server.mjs'],{env,stdio:['ignore','pipe','inherit']})
 function client(){
  const cookies=new Map()
  return async(path,body,view='dj',override)=>{
   const headers={'X-View':view,'Cookie':override??[...cookies].map(([k,v])=>k+'='+v).join('; ')}
   if(body){headers.Origin=origin;headers['Content-Type']='application/json'}
   const res=await fetch(origin+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined})
   for(const c of res.headers.getSetCookie()){
    const pair=c.split(';')[0],i=pair.indexOf('=')
    cookies.set(pair.slice(0,i),pair.slice(i+1))
   }
   return {status:res.status,data:await res.json(),cookies}
  }
 }
 try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('server exit '+code)})])
  const admin=client(),operator=client(),guest=client(),attacker=client()
  const auth=await admin('/api/state',{op:'login',pin})
  assert.equal(auth.data.role,'admin')
  const create=async venue=>(await admin('/api/events',{op:'create',name:'Pilot',venue,date:'2026-12-31'})).data.events.code
  const a=await create('A'),b=await create('B')
  assert.match(a,/^[a-f0-9]{16}$/);assert.notEqual(a,b)
  const path=code=>'/api/state?event='+code
  for(const code of [a,b])assert.equal((await admin(path(code),{op:'open',value:true})).status,200)
  const pass=(await admin(path(a),{op:'issueOperator'})).data.operatorCode
  assert.ok(pass)
  assert.equal((await operator(path(b),{op:'login',pin:pass})).status,403)
  const op=await operator(path(a),{op:'login',pin:pass})
  assert.equal(op.data.role,'operator')
  assert.equal((await operator(path(a))).data.staff,true)
  assert.equal((await operator(path(b))).data.staff,false)
  assert.equal((await operator('/api/events')).status,401)
  assert.equal((await operator(path(a),{op:'issueOperator'})).status,403)
  assert.equal((await operator(path(a),{op:'finish'})).status,403)
  assert.equal((await operator(path(b),{op:'open',value:false})).status,400)
  assert.equal((await operator(path(a),{op:'scene',value:'qr'})).status,200)
  assert.equal((await admin(path(b))).data.scene,'auto')
  const g=await guest(path(a),{op:'suggest',title:'Private Canary',artist:'Test'},'public')
  assert.equal(g.data.used,1)
  const rawId=g.cookies.get('rmuser').split('.')[1]
  assert.equal((await attacker(path(a),null,'public','rmuser='+rawId)).data.used,0)
  assert.equal((await attacker(path(a),null,'public')).data.inbox.length,0)
  assert.equal((await guest(path(a),null,'public')).data.inbox[0].title,'Private Canary')
  assert.equal((await operator(path(a),null,'public')).data.staff,false)
  assert.equal((await admin(path(a),{op:'finish'})).status,200)
  assert.equal((await admin(path(b))).data.open,true)
 }finally{
  if(server.exitCode===null){server.kill();await once(server,'exit')}
  rmSync('.remember-'+event+'.local',{force:true})
  rmSync(folder,{recursive:true,force:true})
 }
})
