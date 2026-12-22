import http from 'node:http'
import fs from 'node:fs'
import {subscribe,isRehearsal} from './api/_store.js'
import {exists,manage,roomState} from './api/events.js'
import state from './api/state.js'
const port=Number(process.env.PORT||8765)
const host=process.env.HOST||'127.0.0.1'
const local=host==='127.0.0.1'&&!process.env.PUBLIC_URL
if(!local&&(!process.env.PUBLIC_URL?.startsWith('https://')||!process.env.EVENT_ID||!(process.env.DJ_PIN?.length>=8)))throw Error('Define PUBLIC_URL HTTPS, EVENT_ID e DJ_PIN antes de abrir ao público.')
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
  for(const [res,key] of clients)if(code===key)res.write('data: '+batch.rev+'\n\n')
 },90)
})
setInterval(()=>{for(const res of clients.keys())res.write(': live\n\n')},15000).unref()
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
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.setHeader('Cache-Control','no-store')
  return res.end(fs.readFileSync(path==='/admin'?'live/admin.html':page[1]==='studio'?'live/studio.html':'index.html'))
 }
 if(local&&isRehearsal()&&path==='/studio'){
  res.setHeader('Content-Type','text/html');return res.end(fs.readFileSync('live/studio.html'))
 }
 if(path==='/stream'){
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','X-Accel-Buffering':'no'})
  res.write('retry: 1500\n\n')
  clients.set(res,code||'');res.on('close',()=>clients.delete(res));return
 }
 if(path==='/api/state'||path==='/api/events'){
  req.room=code
  req.roomState=roomState
  if(path==='/api/events')req.manage=manage
  let raw=''
  req.setEncoding('utf8')
  for await(const part of req){raw+=part;if(raw.length>250000){res.writeHead(413);return res.end()}}
  req.body=raw?JSON.parse(raw):null
  req.localPreview=local;req.liveServer=true
  return await state(req,res)
 }
 const file=path==='/'?'index.html':path.slice(1)
 if(!(file==='index.html'||/^live\/[\w.-]+\.(js|css|woff2|jpg|png|webp|mp4)$/.test(file))||!fs.existsSync(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',types[file.split('.').pop()])
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
 }catch{if(!res.headersSent)res.writeHead(400);res.end()}
}).listen(port,host,()=>console.log('REMEMBER http://'+host+':'+port))
