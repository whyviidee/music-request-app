import {create,apply} from './domain.js'
import {randomUUID} from 'node:crypto'
process.env.HOST='127.0.0.1'
process.env.PORT=process.argv[2]||'8777'
for(const k of ['PUBLIC_URL','DJ_PIN','UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN','VERCEL'])delete process.env[k]
process.env.EVENT_ID='rehearsal'
process.env.REMEMBER_DATA_DIR='.remember-training.local'
const {rehearse}=await import('./api/_store.js')
function prepare(){
 const s=create()
 const time=Date.now()
 for(const [id,n] of [['2',13],['20',13],['1',11],['14',9],['7',6],['16',5],['9',3],['12',3]]){
  for(let i=0;i<n;i++)apply(s,{op:'ask',id},randomUUID(),false,time-105000+i)
 }
 apply(s,{op:'play',id:'17'},'dj',true,time-45000)
 s.scene='battle'
 return s
}
rehearse(prepare)
await import('./server.mjs')

