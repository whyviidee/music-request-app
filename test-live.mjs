import assert from 'node:assert/strict'
import test from 'node:test'
import {tracks} from './catalog.js'
import {findTracks} from './live/search.js'
import {identify,signature,confirmed} from './live/recognition.js'
test('catálogo com duas décadas equilibradas e faixas distintas',()=>{
 assert.equal(new Set(tracks.map(t=>t.id)).size,120)
 assert.equal(new Set(tracks.map(t=>t.artist+'|'+t.title)).size,120)
 for(const decade of ['90','00'])assert.equal(tracks.filter(t=>t.decade===decade).length,60)
 assert.equal(findTracks(tracks,'lady gga poker')[0]?.title,'Poker Face')
})
test('pesquisa por erros, acentos, ano, abreviaturas e ordem livre',()=>{
 for(const [q,id] of [['beyonce crzy','14'],['ma dona hung','17'],['hipss shakra','12'],['da ba dee','2'],['50cent','23'],['b spears','8'],['eifel 65','2'],['SNAP! 1992','1']]){
  assert.equal(findTracks(tracks,q)[0]?.id,id,q)
 }
 assert.deepEqual(findTracks(tracks,'abcdefghijk'),[])
})
test('o áudio reconhece um excerto deslocado com ruído e ignora os desconhecidos',()=>{
 function audio(seed){
  const samples=new Float32Array(11025*26)
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<samples.length;){
   const f=110+rand()*1300,g=340+rand()*2000
   for(let j=0;j<3900&&i<samples.length;j++,i++)samples[i]=.6*Math.sin(f*i*.00057)+.3*Math.sin(g*i*.00057)+.12*Math.sin(f*2*i*.00057)
  }
  return samples
 }
 const a=audio(7),b=audio(17),db=[{id:'a',data:signature(a)},{id:'b',data:signature(b)}]
 const sample=(data,offset)=>identify(signature(data.slice(offset,offset+55125).map((v,i)=>v*.8+Math.sin(i*i)*.05)),db)
 const v=sample(a,60717),w=sample(a,60717+55125)
 assert.equal(v?.id,'a');assert.ok(confirmed(v,w))
 assert.equal(sample(audio(29),13000),null)
 assert.equal(sample(new Float32Array(100000),0),null)
 assert.equal(sample(b,24000)?.id,'b')
 assert.ok(!confirmed(w,sample(b,24000)))
 assert.ok(!confirmed(v,v))
 assert.equal(identify(db[0].data.slice(0,600),[...db,{id:'copy',data:db[0].data}]),null)
})
