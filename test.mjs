import test from 'node:test'
import assert from 'node:assert/strict'
import {create,apply,advance,view} from './domain.js'
test('o duelo agrega pedidos e apoios únicos, sem votação directa',()=>{
 const s=create(),score=()=>view(s,'a',false).decades
 assert.throws(()=>apply(s,{op:'start'},'dj',true,1))
 assert.deepEqual(score(),[0,0])
 apply(s,{op:'ask',id:'0'},'a',false,2)
 apply(s,{op:'ask',id:'12'},'b',false,3)
 for(let i=0;i<2;i++) apply(s,{op:'vote',id:'12',yes:true},'a',false,4)
 assert.deepEqual(score(),[1,2])
 apply(s,{op:'vote',id:'12',yes:false},'a',false,5)
 assert.deepEqual(score(),[1,1])
 apply(s,{op:'play',id:'0'},'dj',true,6)
 assert.deepEqual(score(),[1,1])
 apply(s,{op:'suggest',title:'Tema',artist:'X'},'c',false,7)
 assert.deepEqual(score(),[1,1])
 apply(s,{op:'review',id:s.inbox[0].id,decade:'00'},'dj',true,8)
 assert.deepEqual(score(),[1,2])
})
test('pedidos repetidos não gastam quota e sugestões são privadas',()=>{
 const s=create()
 for(let n=0;n<3;n++)apply(s,{op:'ask',id:'0'},'a',false,10)
 assert.equal(view(s,'a',false).used,1)
 apply(s,{op:'suggest',title:'Privado',artist:'X'},'a',false,70000)
 assert.ok(!JSON.stringify(view(s,'b',false)).includes('Privado'))
 assert.throws(()=>apply(s,{op:'play',id:'0'},'b',false,70001))
})
test('ronda de três temas só permite escolhas propostas',()=>{
 const s=create()
 apply(s,{op:'start',ids:['0','1','2']},'dj',true,1)
 assert.throws(()=>apply(s,{op:'choose',choice:'3',round:1},'b',false,2))
 apply(s,{op:'choose',choice:'0',round:1},'b',false,2)
 advance(s,70000)
 assert.equal(s.round.winner,'0')
 assert.equal(s.now,null)
})
