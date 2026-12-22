import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import {create,advance,apply} from '../domain.js'
const url=process.env.UPSTASH_REDIS_REST_URL
const event=process.env.EVENT_ID||'ensaio'
if(!/^[a-zA-Z0-9_-]{1,48}$/.test(event))throw Error('EVENT_ID inválido')
const file='.remember-'+event+'.local'
const key='remember:live:'+event
const listeners=new Set()
let current,fixture
export function rehearse(make){fixture=make;current=make()}
export function isRehearsal(){return !!fixture}
export function announce(rev,room=''){for(const notify of listeners)notify(rev,room)}
export function subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
async function redis(...command){
 const response=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+process.env.UPSTASH_REDIS_REST_TOKEN,'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(4000)})
 if(!response.ok)throw Error('Armazenamento indisponível.')
 const data=await response.json()
 if(data.error)throw Error('Erro de armazenamento.')
 return data.result
}
const cas="local v=redis.call('GET',KEYS[1]); if (v and cjson.decode(v).rev or 0)~=tonumber(ARGV[1]) then return 0 end; redis.call('SET',KEYS[1],ARGV[2]); return 1"
export async function transact(body,user,staff){
 if(!url&&process.env.VERCEL)throw Error('Configura o armazenamento.')
 for(let attempt=0;attempt<12;attempt++){
  if(!url)current??=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):create()
  const original=url?JSON.parse(await redis('GET',key))||create():current
  const time=Date.now()
  if(!body&&(!original.round||original.round.winner||original.round.end>time))return original
  const reset=fixture&&staff&&body?.op==='rehearse'
  const next=reset?fixture():structuredClone(original)
  advance(next,time)
  if(fixture&&staff&&body?.op==='crowd'){
   const available=next.tracks.filter(t=>!next.history.some(h=>h.id===t.id))
   if(!available.length)throw Error('Já tocaste todos os temas. Repõe o ensaio.')
   const pick=pool=>pool[Math.floor(Math.random()*pool.length)].id
   const target=next.queue.length&&Math.random()<.78?pick(next.queue.slice(0,8)):pick(available)
   apply(next,{op:'ask',id:target},randomUUID(),false,time)
  }else if(body&&!reset)apply(next,body,user,staff,time)
  next.rev=original.rev+1
  const raw=JSON.stringify(next)
  if(fixture)current=next
  else if(url){
   if(!await redis('EVAL',cas,1,key,original.rev,raw)){
    await new Promise(resolve=>setTimeout(resolve,Math.random()*40*(attempt+1)))
    continue
   }
  }else{
   fs.writeFileSync(file+'.tmp',raw,{mode:0o600,flush:true})
   fs.renameSync(file+'.tmp',file)
   current=next
  }
  announce(next.rev)
  return next
 }
 throw Error('A pista está cheia. Tenta novamente.')
}
