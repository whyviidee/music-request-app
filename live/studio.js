const fit=()=>document.documentElement.style.setProperty('--fit',Math.min(innerWidth/1920,innerHeight/1080))
fit()
window.addEventListener('resize',fit)
const signal=document.querySelector('#signal')
async function command(op){
 const response=await fetch('/api/state',{method:'POST',headers:{'Content-Type':'application/json','X-View':'dj'},body:JSON.stringify({op})})
 if(!response.ok)throw Error('Ensaio indisponível')
}
const code=location.pathname.split('/')[2]
if(!code){
 await command('login')
 const simulate=document.createElement('button')
 simulate.textContent='Simular pista'
 signal.after(simulate)
 let timer,count=0
 function stop(){
  clearInterval(timer);timer=null
  simulate.textContent='Simular pista'
 }
 simulate.onclick=()=>{
  if(timer)return stop()
  count=0
  simulate.textContent='Parar simulação'
  timer=setInterval(async()=>{
   try{await command('crowd');if(++count>=120)stop()}
   catch{stop();simulate.textContent='Simulação em pausa'}
  },1200)
 }
 window.addEventListener('pagehide',stop)
}
else{
 document.querySelector('small').textContent='Festa · '+code
 const back=document.querySelector('#restart')
 back.textContent='Festas'
 back.onclick=()=>location.assign('/admin')
}
const panels=[...document.querySelectorAll('iframe')]
panels.forEach((frame,i)=>{
 const path=code?['/f/'+code,'/dj/'+code,'/tv/'+code][i]:['/','/?v=dj','/?v=tv'][i]
 frame.previousElementSibling.href=path
 frame.src=path+(i===1?(code?'?':'&')+'studio=1':'')
})
setInterval(()=>{
 const ready=panels.filter(f=>f.contentDocument?.querySelector('[data-ready]')&&f.contentDocument.querySelector('#net')?.hidden)
 signal.textContent=ready.length===3?'3 ecrãs ligados':'A ligar · '+ready.length+'/3'
},350)
if(!code)document.querySelector('#restart').onclick=async()=>{
 await command('rehearse')
 location.reload()
}
