import {load,save,pub} from './_store.js';
export default async(req,res)=>{
  if(req.method!=='POST')return res.status(405).json({error:'method'});
  const pin=process.env.DJ_PIN||'9090';
  if(String(req.body?.pin||'')!==pin)return res.status(401).json({error:'PIN errado.'});
  const s=await load(),{action,id}=req.body;
  if(action==='open')s.open=!s.open;
  else if(action==='reset'){s.pool=s.pool.filter(p=>p.status==='tocar');s.devices={};s.voters={}}
  else{
    const p=s.pool.find(p=>String(p.id)===String(id));
    if(action==='recusar')s.pool=s.pool.filter(p=>String(p.id)!==String(id));
    else if(p){if(action==='tocar'){s.pool.forEach(x=>{if(x.status==='tocar')x.status='tocou'});s.nowId=p.id}p.status=action}
  }
  await save(s);res.json(pub(s));
};
