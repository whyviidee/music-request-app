// Servidor local de teste: estáticos + as mesmas funções /api da Vercel.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import state from './api/state.js';import request from './api/request.js';
import vote from './api/vote.js';import dj from './api/dj.js';
const routes={'/api/state':state,'/api/request':request,'/api/vote':vote,'/api/dj':dj};
const types={'.html':'text/html','.jpg':'image/jpeg','.png':'image/png','.js':'text/javascript','.json':'application/json'};
http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://x');
  res.json=o=>{res.writeHead(res.statusCode||200,{'Content-Type':'application/json'});res.end(JSON.stringify(o))};
  res.status=c=>{res.statusCode=c;return res};
  if(routes[url.pathname]){
    let body='';for await(const c of req)body+=c;
    try{req.body=body?JSON.parse(body):{}}catch{req.body={}}
    return routes[url.pathname](req,res);
  }
  let f=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);
  if(!f.startsWith(process.cwd())||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('404')}
  res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});
  fs.createReadStream(f).pipe(res);
}).listen(process.env.PORT||8765,()=>console.log('http://localhost:'+(process.env.PORT||8765)));
