import {createHash,createHmac,randomBytes,randomUUID,timingSafeEqual} from 'node:crypto'

const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/
const roomPattern=/^[a-f0-9]{16}$/
const DAY=86400000,HOUR=3600000
export const secureEqual=(a,b)=>typeof a==='string'&&typeof b==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
export function parseSecret(value){
 if(typeof value!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(value))return null
 const bytes=Buffer.from(value,'base64url')
 return bytes.length===32&&bytes.toString('base64url')===value?bytes:null
}
export function localSecret(pin,instance){
 return pin?createHash('sha256').update('local-preview-only\0'+instance+'\0'+pin).digest():randomBytes(32)
}
export function sessions(secret,instance){
 if(!Buffer.isBuffer(secret)||secret.length!==32)throw Error('SESSION_SECRET inválido.')
 const mac=(type,...fields)=>createHmac('sha256',secret).update(JSON.stringify([instance,type,...fields])).digest('base64url')
 const validExpiry=(v,now,max)=>/^\d{10,16}$/.test(v)&&Number.isSafeInteger(+v)&&+v>now&&+v<=now+max
 function guest(token,now=Date.now()){
  const [v,id,until,tag,...rest]=String(token||'').split('.')
  if(!rest.length&&v==='g1'&&uuid.test(id)&&validExpiry(until,now,DAY)&&secureEqual(mac('guest',id,until),tag))return {id,token,issued:false}
  const next=randomUUID(),expiry=String(now+DAY)
  return {id:next,token:['g1',next,expiry,mac('guest',next,expiry)].join('.'),issued:true}
 }
 function staff(id,scope,until){
  if(!uuid.test(id)||!(scope==='admin'||roomPattern.test(scope))||!Number.isSafeInteger(until))throw Error('Sessão inválida.')
  const expiry=String(until)
  return ['s1',scope,expiry,mac('staff',id,scope,expiry)].join('.')
 }
 function staffGrant(id,token,now=Date.now()){
  const [v,scope,expiry,tag,...rest]=String(token||'').split('.')
  if(rest.length||v!=='s1'||!(scope==='admin'||roomPattern.test(scope))||!validExpiry(expiry,now,12*HOUR)||!secureEqual(mac('staff',id,scope,expiry),tag))return null
  return {scope,expiry:+expiry}
 }
 function operator(room,now=Date.now()){
  if(!roomPattern.test(room))throw Error('Festa inválida.')
  const expiry=String(now+DAY),nonce=randomBytes(12).toString('base64url')
  return ['o1',room,expiry,nonce,mac('operator',room,expiry,nonce)].join('.')
 }
 function operatorGrant(token,room,now=Date.now()){
  const [v,scope,expiry,nonce,tag,...rest]=String(token||'').split('.')
  if(rest.length||v!=='o1'||!roomPattern.test(room)||scope!==room||!validExpiry(expiry,now,DAY)||! /^[A-Za-z0-9_-]{16}$/.test(nonce)||!secureEqual(mac('operator',scope,expiry,nonce),tag))return null
  return {scope,expiry:+expiry}
 }
 function role(grant,room,view){
  if(view!=='dj'||!grant)return 'guest'
  if(grant.scope==='admin')return 'admin'
  return room&&grant.scope===room?'operator':'guest'
 }
 return {guest,staff,staffGrant,operator,operatorGrant,role}
}
