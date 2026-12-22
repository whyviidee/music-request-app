import {randomUUID,createHmac,timingSafeEqual} from 'node:crypto'
import {transact,announce} from './_store.js'
import {view} from '../domain.js'
import QRCode from 'qrcode'
const pin=process.env.DJ_PIN
// Keep independent, bounded buckets: a flood of participant IDs must not
// exhaust memory or consume the operator's login-rate budget.
const limits=new Map(),loginLimits=new Map()
const lastSweep=new WeakMap()
function limit(bucket,key,max,ms,capacity){
 const now=Date.now()
 if(now-(lastSweep.get(bucket)||0)>=1000){
  for(const [k,v] of bucket)if(v.until<=now)bucket.delete(k)
  lastSweep.set(bucket,now)
 }
 let slot=bucket.get(key)
 if(!slot||slot.until<=now){
  if(!slot&&bucket.size>=capacity)return false
  slot={n:0,until:now+ms};bucket.set(key,slot)
 }
 return ++slot.n<=max
}
export const isJSON=value=>typeof value==='string'&&/^application\/json(?:\s*;|\s*$)/i.test(value)
const signature=(id,deadline)=>createHmac('sha256',pin).update(process.env.EVENT_ID+':'+id+':'+deadline).digest('hex')
const equal=(a,b)=>Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
export default async function state(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const send=(status,value)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value))}
 const local=req.localPreview===true
 const host=req.headers.host
 const origin=process.env.PUBLIC_URL?new URL(process.env.PUBLIC_URL).origin:(local?'http://':'https://')+host
 const secure=origin.startsWith('https:')?'; Secure':''
 const cookies=Object.fromEntries((req.headers.cookie||'').split(/; */).map(x=>x.split('=')))
 const id=/^[a-f0-9-]{36}$/.test(cookies.rmuser)?cookies.rmuser:randomUUID()
 const headers=[]
 function cookie(name,value,age){headers.push(name+'='+value+'; Path=/; SameSite=Lax; HttpOnly; Max-Age='+age+secure);res.setHeader('Set-Cookie',headers)}
 if(id!==cookies.rmuser)cookie('rmuser',id,86400)
 const [until,mac='']=(cookies.rmteam||'').split('.')
 let staff=!!pin&&Number(until)>Date.now()&&equal(signature(id,until),mac)
 const fail=(status,error)=>send(status,{error})
 try{
  if(!local&&(!pin||pin.length<8||!process.env.EVENT_ID||!process.env.PUBLIC_URL))return fail(503,'Configuração da festa incompleta.')
  if(req.method==='GET'&&new URL(req.url,origin).searchParams.has('qr')){
   const svg=await QRCode.toString(origin+(req.room?'/f/'+req.room:'/'),{type:'svg',margin:4,errorCorrectionLevel:'M'})
   res.setHeader('Content-Type','image/svg+xml');return res.end(svg)
  }
  let body=null
  if(req.method==='POST'){
   if(req.headers.origin!==origin||!isJSON(req.headers['content-type']))return fail(403,'Origem inválida.')
   body=req.body
   if(!body||typeof body!=='object'||Array.isArray(body)||typeof body.op!=='string'||!body.op||body.op.length>32)return fail(400,'Pedido incompleto.')
   if(body.op==='login'){
    const ip=process.env.VERCEL?req.headers['x-real-ip']:req.socket.remoteAddress
    if(!limit(loginLimits,ip||'unknown',8,60000,2000))return fail(429,'Espera um minuto.')
    if(local&&!pin){cookie('preview','yes',43200)}
    else{
     if(!pin||!equal(String(body.pin||''),pin))return fail(403,'Código inválido.')
     const expiry=Date.now()+43200000
     cookie('rmteam',expiry+'.'+signature(id,expiry),43200)
    }
    staff=true;body=null
   }else if(body.op==='logout'){
    cookie('rmteam','',0);cookie('preview','',0);staff=false;body=null
   }else if(!limit(limits,id,20,5000,10000))return fail(429,'Espera um instante.')
  }else if(req.method!=='GET')return fail(405,'Método inválido.')
  if(local&&!pin&&cookies.preview==='yes'&&req.body?.op!=='logout')staff=true
  if(req.headers['x-view']!=='dj')staff=false
  if(req.manage){
   if(!staff)return send(401,{preview:local&&!pin,error:local&&!pin?'Ensaio neste computador.':'Entra na gestão de festas.'})
   return send(200,{events:req.manage(body),preview:local&&!pin})
  }
  const s=req.room?req.roomState(req.room,body,id,staff,announce):await transact(body,id,staff)
  send(200,{...view(s,id,staff),preview:local&&!pin,origin,stream:!!req.liveServer})
 }catch(e){fail(400,e.code||e instanceof TypeError?'Não foi possível guardar. Tenta de novo.':e.message)}
}
