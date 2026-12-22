import {parseSecret,localSecret,sessions,secureEqual} from './session.js'
import {transact,announce} from './_store.js'
import {view} from '../domain.js'
import QRCode from 'qrcode'
const pin=process.env.DJ_PIN
const configuredSecret=parseSecret(process.env.SESSION_SECRET)
const instance=process.env.EVENT_ID||'ensaio'
const auth=sessions(configuredSecret||localSecret(pin,instance),instance)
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
export default async function state(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const send=(status,value)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value))}
 const local=req.localPreview===true
 const host=req.headers.host
 const origin=process.env.PUBLIC_URL?new URL(process.env.PUBLIC_URL).origin:(local?'http://':'https://')+host
 const secure=origin.startsWith('https:')?'; Secure':''
 const cookies=Object.fromEntries((req.headers.cookie||'').split(/; */).map(x=>x.split('=')))
 const guest=auth.guest(cookies.rmuser)
 const id=guest.id
 const headers=[]
 function cookie(name,value,age){headers.push(name+'='+value+'; Path=/; SameSite=Lax; HttpOnly; Max-Age='+age+secure);res.setHeader('Set-Cookie',headers)}
 if(guest.issued)cookie('rmuser',guest.token,86400)
 let grant=auth.staffGrant(id,cookies.rmteam)
 let role=auth.role(grant,req.room,req.headers['x-view'])
 const fail=(status,error)=>send(status,{error})
 try{
  if(!local&&(!pin||pin.length<8||!process.env.EVENT_ID||!process.env.PUBLIC_URL||!configuredSecret))return fail(503,'Configuração da festa incompleta.')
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
    const now=Date.now(),provided=typeof body.pin==='string'?body.pin:''
    if((local&&!pin)||pin&&secureEqual(provided,pin))grant={scope:'admin',expiry:now+43200000}
    else{
     const pass=auth.operatorGrant(provided,req.room,now)
     if(!pass)return fail(403,'Código inválido.')
     grant={scope:pass.scope,expiry:Math.min(pass.expiry,now+43200000)}
    }
    cookie('rmteam',auth.staff(id,grant.scope,grant.expiry),Math.ceil((grant.expiry-now)/1000))
    role=auth.role(grant,req.room,req.headers['x-view']);body=null
   }else if(body.op==='logout'){
    cookie('rmteam','',0);cookie('preview','',0);role='guest';body=null
   }else if(!limit(limits,id,20,5000,10000))return fail(429,'Espera um instante.')
  }else if(req.method!=='GET')return fail(405,'Método inválido.')
  const staff=role!=='guest'
  if(body?.op==='issueOperator'){
   if(role!=='admin'||!req.room||req.manage)return fail(403,'Só a administração pode emitir códigos DJ.')
   return send(200,{operatorCode:auth.operator(req.room),expiresIn:86400})
  }
  if(body?.op==='finish'&&role==='operator')return fail(403,'Só a administração pode terminar uma festa.')
  if(req.manage){
   if(role!=='admin')return send(401,{preview:local&&!pin,error:local&&!pin?'Ensaio neste computador.':'Entra na gestão de festas.'})
   return send(200,{events:req.manage(body),preview:local&&!pin})
  }
  const s=req.room?req.roomState(req.room,body,id,staff,announce):await transact(body,id,staff)
  send(200,{...view(s,id,staff),role,preview:local&&!pin,origin,stream:!!req.liveServer})
 }catch(e){fail(400,e.code||e instanceof TypeError?'Não foi possível guardar. Tenta de novo.':e.message)}
}
