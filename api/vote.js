import {load,save,pub,deviceOf} from './_store.js';
export default async(req,res)=>{
  if(req.method!=='POST')return res.status(405).json({error:'method'});
  const s=await load(),b=req.body||{},dev=deviceOf(req,b),id=b.id;
  const p=s.pool.find(p=>String(p.id)===String(id));
  if(!p)return res.status(404).json({error:'Música já não está na pool.'});
  const vk=dev+':'+id;
  if(s.voters[vk]){delete s.voters[vk];p.votes=Math.max(0,p.votes-1)}
  else{s.voters[vk]=1;p.votes++}
  await save(s);res.json({...pub(s),voted:!!s.voters[vk]});
};
