import test from 'node:test'
import assert from 'node:assert/strict'
import {create,apply,view} from './domain.js'
import {lisbonMidnight,countdownValue} from './live/countdown.js'
test('a meia-noite usa Lisboa mesmo fora de Portugal, incluindo hora de verão',()=>{
 assert.equal(lisbonMidnight('2026-12-31'),Date.parse('2027-01-01T00:00:00Z'))
 assert.equal(lisbonMidnight('2026-06-20'),Date.parse('2026-06-20T23:00:00Z'))
 assert.equal(lisbonMidnight('2026-02-31'),null)
})
test('relógio mostra valor autoritativo e não fica negativo',()=>{
 assert.deepEqual(countdownValue(10000,1),{done:false,text:'00:10'})
 assert.deepEqual(countdownValue(3600000,0),{done:false,text:'01:00:00'})
 assert.deepEqual(countdownValue(10000,11000),{done:true,text:'00:00'})
})
test('cues exigem staff, validam timestamp, persistem por evento e permitem cartaz seguro atómico',()=>{
 const s=create(),other=create()
 for(const b of [{op:'countdown',target:10000},{op:'safeScreen'},{op:'effects',value:false}])assert.throws(()=>apply(s,b,'guest',false,1))
 for(const target of [0,1.5,Infinity,'10000',400*86400000])assert.throws(()=>apply(s,{op:'countdown',target},'dj',true,1))
 apply(s,{op:'countdown',target:10000},'dj',true,1)
 assert.equal(view(s,'guest',false,2).countdown,10000)
 assert.equal(s.scene,'countdown')
 assert.equal(other.scene,'auto')
 apply(s,{op:'safeScreen'},'dj',true,100)
 assert.equal(s.scene,'poster')
 assert.equal(s.screenEffects,false)
 apply(s,{op:'effects',value:true},'dj',true,101)
 assert.equal(s.screenEffects,true)
 assert.equal(s.scene,'poster')
 assert.throws(()=>apply(s,{op:'effects',value:'true'},'dj',true,102))
})
test('emissão gera contagem e fallback com arte original sem depender do motor de efeitos',async()=>{
 globalThis.document={addEventListener(){}}
 try{
  const {stage,tickMidnight}=await import('./live/stage.js')
  const s={...create(),theme:'sea',scene:'countdown',countdown:Date.parse('2027-01-01T00:00:00Z'),origin:'http://127.0.0.1'}
  const c={s,clock:()=>s.countdown-10000,esc:String,label:()=>'',track:()=>null,queue:()=>[]}
  assert.match(stage(c),/sea-motion/)
  assert.match(stage(c),/ericeira-midnight.mp4/)
  globalThis.matchMedia=()=>({matches:true})
  assert.doesNotMatch(stage(c),/ericeira-(?:motion|midnight)\.mp4/)
  delete globalThis.matchMedia
  assert.match(stage(c),/00:10/)
  const num={textContent:'00:10',classList:{toggle(){}}},label={textContent:''},classList={toggle(k,v){assert.equal(k,'celebrate');assert.equal(v,true)}}
  const el={querySelector:q=>q==='[data-midnight-clock]'?num:label,classList}
  tickMidnight({querySelector:()=>el},s,s.countdown)
  assert.equal(num.textContent,'2027')
  assert.equal(label.textContent,'FELIZ ANO NOVO')
  apply(s,{op:'safeScreen'},'dj',true,s.countdown)
  const safe=stage(c)
  assert.match(safe,/scene-poster motion-off/)
  assert.match(safe,/ericeira.webp/)
  assert.doesNotMatch(safe,/data-midnight|ericeira-(?:motion|midnight)\.mp4/)
  assert.match(stage(null,'sea'),/ericeira.webp/)
  assert.match(stage(null,'sea',true),/Retomar emissão/)
 }finally{delete globalThis.document}
})
