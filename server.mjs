import http from 'node:http'
import fs from 'node:fs'
import {subscribe,isRehearsal} from './api/_store.js'
import {exists,manage,roomState} from './api/events.js'
import state,{isJSON} from './api/state.js'
import {parseSecret} from './api/session.js'
const port=Number(process.env.PORT||8765)
const host=process.env.HOST||'127.0.0.1'
const local=host==='127.0.0.1'&&!process.env.PUBLIC_URL
const origin=local?'http://'+host+':'+port:process.env.PUBLIC_URL
let publicURL
try{publicURL=new URL(origin)}catch{}
if(!local&&(!publicURL||publicURL.protocol!=='https:'||publicURL.username||publicURL.password||publicURL.pathname!=='/'||publicURL.search||publicURL.hash||!process.env.EVENT_ID||!(process.env.DJ_PIN?.length>=8)||!parseSecret(process.env.SESSION_SECRET)))throw Error('Define PUBLIC_URL HTTPS sem caminho, EVENT_ID, DJ_PIN e SESSION_SECRET antes de abrir ao público.')
const maxStreams=Number(process.env.MAX_STREAM_CLIENTS||1024)
if(!Number.isSafeInteger(maxStreams)||maxStreams<1||maxStreams>10000)throw Error('MAX_STREAM_CLIENTS deve estar entre 1 e 10000.')
const maxBodyBytes=250000
function apiError(res,status,error,close=false){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...(close?{'Connection':'close'}:{})})
 res.end(JSON.stringify({error}))
}
function streamWrite(res,value){
 // EventSource has a polling fallback: disconnect stalled receivers rather
 // than accumulating unbounded pending writes for them.
 if(!res.write(value)){clients.delete(res);res.destroy()}
}
const types={html:'text/html',css:'text/css',js:'text/javascript',woff2:'font/woff2',jpg:'image/jpeg',png:'image/png',mp4:'video/mp4',webp:'image/webp'}
const clients=new Map()
const timers=new Map()
subscribe((rev,code)=>{
 const previous=timers.get(code)
 if(previous){previous.rev=rev;return}
 const batch={rev}
 timers.set(code,batch)
 setTimeout(()=>{
  timers.delete(code)
  for(const [res,key] of clients)if(code===key)streamWrite(res,'data: '+batch.rev+'\n\n')
 },90)
})
setInterval(()=>{for(const res of clients.keys())streamWrite(res,': live\n\n')},15000).unref()
http.createServer(async(req,res)=>{
 try{
 if(local&&!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)){res.writeHead(403);return res.end()}
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Frame-Options','SAMEORIGIN')
 const url=new URL(req.url,'http://local')
 const path=url.pathname
 const page=path.match(/^\/(f|dj|tv|studio)\/([a-f0-9]{16})$/)
 const code=page?.[2]??url.searchParams.get('event')
 if(code!==null&&!exists(code)){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});return res.end('Festa não encontrada. Lê o QR da TV.')}
 if(path==='/admin'||page){
  if(req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');res.writeHead(405);return res.end()}
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.setHeader('Cache-Control','no-store')
  return res.end(fs.readFileSync(path==='/admin'?'live/admin.html':page[1]==='studio'?'live/studio.html':'index.html'))
 }
 if(local&&isRehearsal()&&path==='/studio'){
  res.setHeader('Content-Type','text/html');return res.end(fs.readFileSync('live/studio.html'))
 }
 if(path==='/stream'){
  if(req.method!=='GET'){res.setHeader('Allow','GET');return apiError(res,405,'Método inválido.')}
  if(clients.size>=maxStreams){res.setHeader('Retry-After','5');return apiError(res,503,'A emissão está cheia. Tenta novamente.')}
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','X-Accel-Buffering':'no'})
  res.write('retry: 1500\n\n')
  clients.set(res,code||'');res.on('close',()=>clients.delete(res));return
 }
 if(path==='/api/state'||path==='/api/events'){
  req.room=code
  req.roomState=roomState
  if(path==='/api/events')req.manage=manage
  if(req.method!=='GET'&&req.method!=='POST'){res.setHeader('Allow','GET, POST');return apiError(res,405,'Método inválido.')}
  req.body=null
  if(req.method==='POST'){
   const allowedOrigin=local?'http://'+req.headers.host:publicURL.origin
   if(req.headers.origin!==allowedOrigin||!isJSON(req.headers['content-type'])){
    req.resume();return apiError(res,403,'Origem inválida.',true)
   }
   if(Number(req.headers['content-length']||0)>maxBodyBytes){
    req.resume();return apiError(res,413,'Pedido demasiado grande.',true)
   }
   const parts=[];let size=0
   for await(const part of req.iterator({destroyOnReturn:false})){
    size+=part.length
    if(size>maxBodyBytes){req.resume();return apiError(res,413,'Pedido demasiado grande.',true)}
    parts.push(part)
   }
   try{req.body=JSON.parse(Buffer.concat(parts,size).toString('utf8'))}
   catch{return apiError(res,400,'JSON inválido.')}
  }
  req.localPreview=local;req.liveServer=true
  return await state(req,res)
 }
 if(req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');res.writeHead(405);return res.end()}
 const file=path==='/'?'index.html':path.slice(1)
 if(!(file==='index.html'||/^live\/[\w.-]+\.(js|css|woff2|jpg|png|webp|mp4)$/.test(file))||!fs.existsSync(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',types[file.split('.').pop()])
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
 }catch{if(!res.headersSent)res.writeHead(400);res.end()}
}).listen(port,host,()=>console.log('REMEMBER http://'+host+':'+port))
