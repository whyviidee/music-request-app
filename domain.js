import {tracks} from './catalog.js'

const check=(condition,message='Acção indisponível.')=>{if(!condition)throw Error(message)}
const clean=(v,n=80)=>String(v??'').trim().slice(0,n)
const norm=v=>v.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase()
export function create(){
 return {rev:0,theme:'remember',name:'REMEMBER 90vs00',tracks:structuredClone(tracks),open:true,free:true,queue:[],people:{},inbox:[],now:null,next:null,pins:[],history:[],archive:[],results:[],scene:'auto',round:null,seq:0}
}
function tally(r){
 return r.options.map(id=>({id,count:Object.values(r.ballots).filter(v=>v===id).length})).sort((a,b)=>b.count-a.count)
}
export function advance(s,time){
 const r=s.round
 if(!r||r.winner||time<r.end)return false
 const [a,b]=tally(r)
 if(a.count&&a.count===b.count&&!r.extra){
  r.extra=true
  r.end+=15000
  if(time<r.end)return true
 }
 r.winner=!a.count?'none':a.count===b.count?'tie':a.id
 s.results.push({id:r.id,options:tally(r),winner:r.winner,end:r.end,type:r.type})
 return true
}
function support(s,track,user,yes,time){
 let q=s.queue.find(x=>x.id===track.id)
 if(!q){
  check(yes)
  q={id:track.id,at:time,votes:{}}
  s.queue.push(q)
 }
 if(!yes)delete q.votes[user]
 else q.votes[user]??=time
}
export function apply(s,b,user,staff,time){
 const {op,id}=b
 const t=s.tracks.find(x=>x.id===id)
 const person=s.people[user]||{ids:[],last:0}
 const charge=id=>{
  check(person.ids.length<3,'Já fizeste os três pedidos. Continua a votar!')
  check(!person.last||time-person.last>=60000,'Espera um minuto entre pedidos.')
  person.ids.push(id)
  person.last=time
  s.people[user]=person
 }
 if(op==='choose'){
  check(s.open,'Os pedidos estão fechados.')
  const r=s.round
  check(r&&!r.winner&&r.end>time&&b.round===r.id&&r.options.includes(b.choice),'A ronda já terminou ou mudou.')
  const previous=r.ballots[user]
  if(previous===b.choice)return
  if(previous&&r.added[user])support(s,s.tracks.find(x=>x.id===previous),user,false,time)
  r.added[user]=!s.queue.find(q=>q.id===b.choice)?.votes[user]
  support(s,s.tracks.find(x=>x.id===b.choice),user,true,time)
  r.ballots[user]=b.choice
  return
 }
 if(op==='ask'||op==='vote'){
  check(s.open,'Os pedidos estão fechados.')
  check(t&&!s.history.some(h=>h.id===id),'Este tema já tocou.')
  if(s.round&&!s.round.winner&&s.round.ballots[user]===id&&op==='vote'&&!b.yes)delete s.round.ballots[user]
  if(!s.queue.some(x=>x.id===id)){check(op==='ask');charge(id)}
  support(s,t,user,op==='ask'||b.yes===true,time)
  return
 }
 if(op==='suggest'){
  check(s.open&&s.free)
  const title=clean(b.title),artist=clean(b.artist)
  check(title&&artist,'Falta o título ou o artista.')
  check(!s.inbox.some(x=>x.user===user&&x.title===title&&x.artist===artist),'Já enviaste esta sugestão.')
  const ref='s'+(++s.seq)
  charge(ref)
  s.inbox.push({title,artist,user,id:ref,status:'pendente'})
  return
 }
 check(staff,'Acesso reservado à cabine.')
 const remove=key=>{
  s.queue=s.queue.filter(q=>q.id!==key)
  s.pins=s.pins.filter(i=>i!==key)
  if(s.next===key)s.next=null
 }
 switch(op){
 case 'start':{
  check(s.open,'Abre os pedidos antes de começar uma ronda.')
  check(!s.round||s.round.winner,'Já há uma ronda a decorrer.')
  const options=b.ids
  check(Array.isArray(options)&&options.length===3&&new Set(options).size===3&&options.every(v=>s.tracks.some(x=>x.id===v)&&!s.history.some(h=>h.id===v)),'Escolhe três temas diferentes por tocar.')
  s.round={id:s.results.length+1,options,type:'songs',added:{},end:time+60000,ballots:{},extra:false,winner:null}
  s.scene='auto'
  break
 }
 case 'play':
  check(b.expected===undefined||b.expected===s.now,'A música mudou entretanto.')
  check(s.round?.winner||!s.round?.options.includes(id),'Espera pelo fim da ronda deste tema.')
  check(t&&id!==s.now)
  s.now=id
  s.history.unshift({id,detected:b.detected===true,decade:t.decade,at:time,count:Object.keys(s.queue.find(q=>q.id===id)?.votes||{}).length})
  remove(id)
  break
 case 'stop':check(b.expected===undefined||b.expected===s.now);s.now=null;break
 case 'archive':check(t&&(s.round?.winner||!s.round?.options.includes(id)));s.archive.push({id,at:time,count:Object.keys(s.queue.find(q=>q.id===id)?.votes||{}).length});remove(id);break
 case 'pin':
  check(t)
  s.pins=s.pins.filter(x=>x!==id)
  if(b.yes){check(s.pins.length<3,'Já tens três temas fixos.');s.pins.push(id)}
  break
 case 'next':check(id===null||t&&id!==s.now);s.next=id;break
 case 'layout':{
  const {x,y,size,qrX,qrY,qrSize}=b
  check([x,y,size,qrX,qrY,qrSize].every(Number.isFinite)&&size>=.25&&size<=1&&x>=0&&y>=0&&x+size<=1.00001&&y+size<=1.00001&&qrSize>=.45&&qrSize<=1.65&&qrX>=0&&qrX<=1&&qrY>=0&&qrY<=1,'Enquadramento inválido.')
  s.layout={x,y,size,qrX,qrY,qrSize}
  break
 }
 case 'countdown':{
  check(Number.isSafeInteger(b.target)&&b.target>time&&b.target-time<=366*86400000,'Define uma hora futura válida.')
  s.countdown=b.target
  s.scene='countdown'
  break
 }
 case 'effects':check(typeof b.value==='boolean');s.screenEffects=b.value;break
 case 'safeScreen':s.screenEffects=false;s.scene='poster';break
 case 'scene':
  check(['auto','poster','qr','top','now','next','battle','video'].includes(b.value))
  s.scene=b.value
  break
 case 'open':case 'free':s[op]=b.value===true;break
 case 'theme':check(['sea','remember'].includes(b.value));s.theme=b.value;break
 case 'name':check(clean(b.value));s.name=clean(b.value,50);break
 case 'review':{
  const x=s.inbox.find(x=>x.id===id&&x.status==='pendente')
  check(x)
  if(b.reject){x.status='arquivada';break}
  let song=s.tracks.find(v=>v.id===b.match)
  if(!song){
   check(['90','00'].includes(b.decade))
   song={id,title:x.title,artist:x.artist,decade:b.decade,bpm:null,key:'',year:null}
   s.tracks.push(song)
  }
  check(!s.history.some(h=>h.id===song.id),'Este tema já tocou.')
  support(s,song,x.user,true,time)
  x.status='aceite'
  x.song=song.id
  break
 }
 case 'import':{
  check(Array.isArray(b.rows)&&b.rows.length>0&&b.rows.length<=500,'Importa entre 1 e 500 linhas.')
  for(const row of b.rows){
   const year=Number(row.year),bpm=Number(row.bpm)||null,title=clean(row.title),artist=clean(row.artist)
   check(title&&artist&&Number.isInteger(year)&&year>=1990&&year<=2009&&(!bpm||bpm>=40&&bpm<=250),'Revê título, artista, ano e BPM.')
   let song=s.tracks.find(x=>norm(x.artist)===norm(artist)&&norm(x.title)===norm(title))
   if(!song){song={id:'i'+(++s.seq),title,artist};s.tracks.push(song)}
   const version={version:clean(row.version,40),key:clean(row.key,10),bpm,moment:clean(row.moment,30),verified:true}
   song.versions??=[]
   song.versions=song.versions.filter(x=>x.version!==version.version)
   song.versions.push(version)
   Object.assign(song,version,{year,decade:year<2000?'90':'00'})
  }
  break
 }
 case 'version':check(t?.versions?.[b.index]);Object.assign(t,t.versions[b.index]);break
 default:throw Error('Acção desconhecida.')
 }
}
export function view(s,user,staff,time=Date.now()){
 const {people,archive,inbox,queue,round:r,history,pins,results,tracks,seq,...base}=s
 const p=people[user]
 const hidden=r&&!r.winner&&r.end-time<=10000&&!staff
 const decades=[0,0]
 const byId=new Map(tracks.map(t=>[t.id,t.decade]))
 for(const row of [...queue,...history]){
  const era=row.decade||byId.get(row.id)
  if(era==='90'||era==='00')decades[era==='90'?0:1]+=row.count??Object.keys(row.votes).length
 }
 return {...base,decades,archive:staff?archive:[],staff,time,tracks:staff?tracks:tracks.map(({id,title,artist,decade,year})=>({id,title,artist,decade,year})),
  queue:queue.map(({id,at,votes})=>({id,at,count:Object.keys(votes).length,voted:!!votes[user],recent:Object.values(votes).filter(v=>time-v<60000).length})),
  round:r&&{id:r.id,type:r.type,options:r.options,end:r.end,extra:r.extra,winner:r.winner,choice:r.ballots[user],scores:hidden?null:tally(r)},
  history,used:p?.ids.length||0,last:p?.last||0,mine:p?.ids||[],pins:staff?pins:[],results:staff?results:[],
  inbox:inbox.filter(x=>staff||x.user===user).map(({user,...v})=>v)}
}
