// Armazenamento: Upstash Redis (grátis) em produção; memória local em dev.
const KEY='remember90vs00:state';
const seed=()=>({open:true,nowId:0,pool:[
 {id:0,votes:14,status:'tocar'},{id:2,votes:11,status:'fila'},{id:12,votes:9,status:'fila'},
 {id:19,votes:8,status:'fila'},{id:9,votes:6,status:'fila'}],devices:{},voters:{}});
async function redis(cmd){
  const r=await fetch(process.env.UPSTASH_REDIS_REST_URL,{method:'POST',
    headers:{Authorization:`Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,'Content-Type':'application/json'},
    body:JSON.stringify(cmd)});
  if(!r.ok)throw new Error('redis '+r.status);return (await r.json()).result;
}
export async function load(){
  if(process.env.UPSTASH_REDIS_REST_URL){
    const v=await redis(['GET',KEY]); if(v)return JSON.parse(v);
    const s=seed(); await redis(['SET',KEY,JSON.stringify(s)]); return s;
  }
  globalThis.__rememberState ??= seed(); return globalThis.__rememberState;
}
export async function save(s){
  if(process.env.UPSTASH_REDIS_REST_URL) await redis(['SET',KEY,JSON.stringify(s)]);
  else globalThis.__rememberState=s;
}
export const pub=s=>({open:s.open,nowId:s.nowId,pool:s.pool});
export function deviceOf(req,body){
  const ip=(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'').split(',')[0].trim();
  return String(body?.device||'anon').slice(0,64)+'|'+ip;
}
