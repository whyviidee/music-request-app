export const logo='<img class="brand" src="/live/remember.jpg" alt="REMEMBER 90s vs 00s">'
export const mark='<span class="imprint" role="img" aria-label="REMEMBER"><span></span></span>'
export const sleeve=t=>t&&covers[t.id]?'<img class="sleeve" src="'+covers[t.id]+'" alt="">':''
export const mascot='<div class="mascot" role="img" aria-label="Mascote da passagem de ano na Ericeira"></div>'
export const covers=Array.from({length:120},(_,i)=>'/live/cover-'+i+'.jpg')
export function meter(s){
 const [a,b]=s.decades,n=a+b,p=n?Math.round(a*100/n):50
 const votes=k=>k+(k===1?' voto':' votos')
 return `<section class="meter" aria-label="Votos por década"><div><b>90s <small>${votes(a)}</small></b><em>${!n?'À espera de votos':a===b?'Empate':p+'% × '+(100-p)+'%'}</em><b><small>${votes(b)}</small> 00s</b></div><div class="rail"><i style="width:${p}%"></i></div></section>`
}
const paths={search:'M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',heart:'M12 21 3 12C-2 5 7 0 12 6 17 0 26 5 21 12Z',note:'M9 17V5l12-2v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',list:'M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2',play:'M6 3v18l15-9Z',plus:'M12 4v16M4 12h16',check:'m4 12 5 5L20 6',bolt:'M14 2 3 14h8l-1 8 11-13h-8Z'}
export const icon=n=>`<svg viewBox="0 0 24 24" class="icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]}"/></svg>`
