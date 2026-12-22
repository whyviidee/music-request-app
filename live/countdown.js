// The event's scheduled midnight is in Portugal, not the operator PC's time zone.
export function lisbonMidnight(date){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return null
 const day=Date.parse(date+'T00:00:00Z')
 if(!Number.isFinite(day)||new Date(day).toISOString().slice(0,10)!==date)return null
 const target=day+86400000
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Lisbon',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
 let instant=target
 for(let i=0;i<2;i++){
  const p=Object.fromEntries(fmt.formatToParts(instant).map(x=>[x.type,x.value]))
  instant+=target-Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second)
 }
 return instant
}
export function countdownValue(target,now){
 const sec=Math.max(0,Math.ceil((target-now)/1000))
 const pad=n=>String(n).padStart(2,'0')
 return {done:sec===0,text:sec>3599?pad(Math.floor(sec/3600))+':'+pad(Math.floor(sec/60)%60)+':'+pad(sec%60):pad(Math.floor(sec/60))+':'+pad(sec%60)}
}
