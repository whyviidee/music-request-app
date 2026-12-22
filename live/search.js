export const words=v=>String(v??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
function near(a,b,context=false){
 if(a.length<(context?3:4)||Math.abs(a.length-b.length)>1)return false
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 if(a.length!==b.length)return a.slice(i+(a.length>b.length?1:0))===b.slice(i+(b.length>a.length?1:0))
 return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
function rank(t,q,parts){
 const title=words(t.title),artist=words(t.artist)
 if(q===title)return 1000
 if(q===artist)return 950
 const text=[title,artist,t.year,t.decade+'s',words(t.version)].join(' ')
 if(text.includes(q))return title.startsWith(q)?920:900
 if(text.replaceAll(' ','').includes(q.replaceAll(' ','')))return 850
 const tokens=text.split(' ')
 let score=0
 for(const part of parts){
  if(tokens.includes(part))score+=10
  else if(tokens.some(w=>w.startsWith(part)))score+=7
  else if(tokens.some(w=>near(part,w,parts.length>1&&w.length===4)||near(part,w.slice(-part.length-1))))score+=4
  else return 0
 }
 return score
}
export function findTracks(tracks,query){
 const q=words(query).slice(0,100)
 if(!q)return tracks
 const parts=q.split(' ')
 return tracks.map(t=>({t,score:rank(t,q,parts)})).filter(x=>x.score).sort((a,b)=>b.score-a.score).map(x=>x.t)
}
