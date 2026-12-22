// Four spectral peaks per 46 ms frame at 11025 Hz. Fingerprints contain no PCM.
const size=1024,hop=512,peaks=4
const cosine=Float32Array.from({length:size},(_,i)=>Math.cos(2*Math.PI*i/size))
const sine=Float32Array.from({length:size},(_,i)=>Math.sin(2*Math.PI*i/size))
const reversed=Uint16Array.from({length:size},(_,i)=>parseInt(i.toString(2).padStart(10,'0').split('').reverse().join(''),2))
export function signature(samples){
 const count=Math.max(0,1+Math.floor((samples.length-size)/hop))
 const data=new Uint16Array(count*peaks)
 const re=new Float32Array(size),im=new Float32Array(size),power=new Float32Array(peaks)
 for(let frame=0;frame<count;frame++){
  im.fill(0)
  for(let i=0;i<size;i++)re[reversed[i]]=samples[frame*hop+i]*(1-cosine[i])*.5
  for(let half=1;half<size;half*=2){
   const stride=size/(2*half)
   for(let i=0;i<size;i+=half*2){
    for(let j=0;j<half;j++){
     const a=i+j,b=a+half,c=cosine[j*stride],s=sine[j*stride]
     const r=c*re[b]+s*im[b],k=c*im[b]-s*re[b]
     re[b]=re[a]-r;im[b]=im[a]-k
     re[a]+=r;im[a]+=k
    }
   }
  }
  for(let i=0;i<=420;i++)re[i]=(re[i]**2+im[i]**2)*Math.sqrt(i)
  power.fill(.005)
  const base=frame*peaks
  for(let i=10;i<420;i++){
   const p=re[i]
   if(p<=re[i-1]||p<re[i+1]||p<=power[peaks-1])continue
   let j=peaks-1
   while(j>0&&p>power[j-1]){
    power[j]=power[j-1];data[base+j]=data[base+j-1];j--
   }
   power[j]=p;data[base+j]=i
  }
  for(let j=1;j<peaks;j++)if(power[j]<power[0]*.002)data[base+j]=0
 }
 return data
}
function match(a,i,b,k){
 let hits=0,all=0
 for(let j=0;j<peaks;j++){
  const bin=a[i+j]
  if(!bin)continue
  all++
  for(let x=k;x<k+peaks;x++)if(Math.abs(bin-b[x])<=1){hits++;break}
 }
 return all>=2?hits/all:0
}
export function identify(query,library){
 if(query.length<peaks*65)return null
 const variety=new Set()
 for(let i=0;i<query.length;i+=peaks)variety.add(query[i])
 if(variety.size<6)return null
 let best=null,other=0
 for(const {id,data} of library){
  let score=0,offset=0
  for(let start=0;start<=data.length-query.length;start+=peaks){
   let total=0
   for(let i=0;i<query.length;i+=peaks*13)total+=match(query,i,data,start+i)
   if(total<query.length/(peaks*13)*.38)continue
   total=0
   for(let i=0;i<query.length;i+=peaks)total+=match(query,i,data,start+i)
   const result=total*peaks/query.length
   if(result>score){score=result;offset=start/peaks}
  }
  if(score>(best?.score||0)){other=best?.score||0;best={id,score,offset}}
  else other=Math.max(other,score)
 }
 if(!best||best.score<.62||best.score-other<.1)return null
 return best
}
export function confirmed(previous,next){
 return !!previous&&!!next&&previous.id===next.id&&Math.abs(next.offset-previous.offset-55125/hop)<5
}
