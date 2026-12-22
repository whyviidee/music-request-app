import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {sessions,parseSecret,localSecret} from './api/session.js'
const key=randomBytes(32),room='0123456789abcdef',other='abcdef0123456789',now=Date.now()
test('guest identity is signed, tampering and instance/key changes cannot impersonate it',()=>{
 const a=sessions(key,'pilot')
 const g=a.guest(null,now)
 assert.equal(a.guest(g.token,now+1).id,g.id)
 assert.equal(a.guest(g.token,now+1).issued,false)
 for(const token of [g.id,g.token.replace(g.id,'00000000-0000-0000-0000-000000000000'),g.token+'.x',g.token.slice(0,-1)+'!']){
  const n=a.guest(token,now+1)
  assert.equal(n.issued,true)
  assert.notEqual(n.id,g.id)
 }
 assert.notEqual(a.guest(g.token,now+86400000).id,g.id)
 assert.notEqual(sessions(key,'other').guest(g.token,now+1).id,g.id)
 assert.notEqual(sessions(randomBytes(32),'pilot').guest(g.token,now+1).id,g.id)
})
test('staff cookie is tied to participant, scope and deadline; public view has no staff privileges',()=>{
 const a=sessions(key,'pilot'),g=a.guest(null,now),h=a.guest(null,now)
 const expiry=now+3600000
 const token=a.staff(g.id,room,expiry)
 const grant=a.staffGrant(g.id,token,now)
 assert.deepEqual(grant,{scope:room,expiry})
 assert.equal(a.staffGrant(h.id,token,now),null)
 assert.equal(a.staffGrant(g.id,token.replace(room,other),now),null)
 assert.equal(a.staffGrant(g.id,token,expiry),null)
 assert.equal(a.role(grant,room,'dj'),'operator')
 assert.equal(a.role(grant,other,'dj'),'guest')
 assert.equal(a.role(grant,null,'dj'),'guest')
 assert.equal(a.role(grant,room,'public'),'guest')
 const admin=a.staffGrant(g.id,a.staff(g.id,'admin',expiry),now)
 assert.equal(a.role(admin,other,'dj'),'admin')
})
test('operator codes are signed, scoped to one room and expire',()=>{
 const a=sessions(key,'pilot'),token=a.operator(room,now)
 assert.notEqual(a.operator(room,now),token)
 assert.equal(a.operatorGrant(token,room,now).scope,room)
 assert.equal(a.operatorGrant(token,other,now),null)
 assert.equal(a.operatorGrant(token,null,now),null)
 assert.equal(a.operatorGrant(token.replace(room,other),other,now),null)
 assert.equal(a.operatorGrant(token,room,now+86400000),null)
 assert.equal(a.operatorGrant(token+'.extra',room,now),null)
})
test('configured secret is exactly 32 random bytes, local pinned sessions survive restart',()=>{
 assert.deepEqual(parseSecret(key.toString('base64url')),key)
 for(const invalid of ['password','a'.repeat(44),'!',null,undefined])assert.equal(parseSecret(invalid),null)
 assert.deepEqual(localSecret('preview-pin','pilot'),localSecret('preview-pin','pilot'))
 assert.notDeepEqual(localSecret('preview-pin','pilot'),localSecret('preview-pin','other'))
})
