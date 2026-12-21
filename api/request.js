import {load,save,pub,deviceOf} from './_store.js';
export default async(req,res)=>{
  if(req.method!=='POST')return res.status(405).json({error:'method'});
  const s=await load(),b=req.body||{},dev=deviceOf(req,b),now=Date.now();
  if(!s.open)return res.status(403).json({error:'Pedidos fechados agora.'});
  const d=s.devices[dev]??={n:0,last:0};
  if(d.n>=3)return res.status(429).json({error:'Limite atingido: 3 pedidos. Agora vota.'});
  const wait=60-Math.floor((now-d.last)/1000);
  if(d.last&&wait>0)return res.status(429).json({error:`Espera ${wait}s. Sem spam, só festa.`,wait});
  let id=b.id;
  if(id===undefined||id===null){ // fora do catálogo
    const title=String(b.title||'').trim().slice(0,80);
    if(!title)return res.status(400).json({error:'Escreve o nome da música.'});
    id='c'+now;
    s.pool.push({id,votes:1,status:'fila',custom:true,title,artist:'por analisar',year:'',bpm:null,key:'',decade:90});
  }else{
    id=Number(id);
    const p=s.pool.find(p=>p.id==id);
    if(p){const vk=dev+':'+id; if(!s.voters[vk]){p.votes++;s.voters[vk]=1}}
    else s.pool.push({id,votes:1,status:'fila'});
    s.voters[dev+':'+id]=1;
  }
  d.n++;d.last=now;s.devices[dev]=d;
  await save(s);res.json({...pub(s),id,mine:d.n});
};
