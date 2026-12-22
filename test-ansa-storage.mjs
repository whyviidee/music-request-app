import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {create} from './domain.js'
import {readEvents,writeEvent,backupEvents,verifyBackup,restoreEvents} from './scripts/ansa/event-storage.mjs'

const a='0123456789abcdef',b='fedcba9876543210'
function fixture(code){
 return {...create(),code,name:'Festa de ensaio',venue:'Local fictício',date:'2026-12-31',open:false,ended:false}
}
function withTemp(fn){
 return async()=>{
  const root=fs.mkdtempSync(join(tmpdir(),'ansa-storage-'))
  try{await fn(root)}finally{fs.rmSync(root,{recursive:true,force:true})}
 }
}

test('event writes preserve bytes, revisions, distinct events and failed writes',withTemp(root=>{
 const folder=join(root,'new','events'),one=fixture(a),two=fixture(b)
 assert.deepEqual(readEvents(folder),[])
 writeEvent(folder,one);writeEvent(folder,two)
 assert.equal(readEvents(folder).length,2)
 const path=join(folder,a+'.json'),before=fs.readFileSync(path)
 assert.throws(()=>writeEvent(folder,one),/existe/)
 assert.deepEqual(fs.readFileSync(path),before)
 assert.throws(()=>writeEvent(folder,{...one,rev:2},one),/sequencial/)
 assert.throws(()=>writeEvent(folder,{...one,rev:1,queue:null},one),/pedidos/)
 assert.deepEqual(fs.readFileSync(path),before)
 const next={...one,rev:1,open:true,countdown:1798848000000,screenEffects:false}
 writeEvent(folder,next,one)
 assert.deepEqual(readEvents(folder).map(e=>e.state),[next,two])
 // Even external changes with an identical revision must not be overwritten.
 const external={...next,name:'Alteração externa'}
 fs.writeFileSync(path,JSON.stringify(external))
 assert.throws(()=>writeEvent(folder,{...next,rev:2},next),/fora deste processo/)
 assert.deepEqual(JSON.parse(fs.readFileSync(path,'utf8')),external)
 // A stale temporary file is not promoted or silently deleted.
 fs.writeFileSync(join(folder,a+'.json.tmp'),'partial')
 assert.equal(readEvents(folder).length,2)
 assert.equal(fs.readFileSync(join(folder,a+'.json.tmp'),'utf8'),'partial')
 assert.equal(fs.readdirSync(folder).length,3)
}))

test('read fails closed on malformed JSON, mismatched code or invalid state',withTemp(root=>{
 const file=join(root,a+'.json')
 fs.writeFileSync(file,'{"broken":')
 assert.throws(()=>readEvents(root),/JSON ilegível/)
 fs.writeFileSync(file,JSON.stringify(fixture(b)))
 assert.throws(()=>readEvents(root),/código/)
 fs.writeFileSync(file,JSON.stringify({...fixture(a),queue:[{id:'bogus'}]}))
 assert.throws(()=>readEvents(root),/pedidos/)
 // Failures never auto-reset, rename or delete original data.
 assert.equal(fs.readdirSync(root).length,1)
 if(process.platform!=='win32'){
  fs.unlinkSync(file)
  const target=join(root,'target')
  fs.writeFileSync(target,JSON.stringify(fixture(a)))
  fs.symlinkSync(target,file)
  assert.throws(()=>readEvents(root),/não regular/)
 }
}))

test('backup and restore preserve exact validated bytes and refuse existing destinations',withTemp(root=>{
 const source=join(root,'source'),backup=join(root,'backup'),restored=join(root,'restored')
 writeEvent(source,fixture(a));writeEvent(source,fixture(b))
 const manifest=backupEvents(source,backup)
 assert.equal(manifest.events.length,2)
 assert.equal(verifyBackup(backup).snapshots.length,2)
 assert.throws(()=>backupEvents(source,backup),/EEXIST/)
 assert.throws(()=>backupEvents(source,join(source,'nested')),/não aninhadas/)
 restoreEvents(backup,restored)
 assert.throws(()=>restoreEvents(backup,restored),/EEXIST/)
 for(const code of [a,b])assert.deepEqual(fs.readFileSync(join(restored,code+'.json')),fs.readFileSync(join(source,code+'.json')))
 // Corrupted but valid JSON must be caught by the checksums; detect before
 // creating any destination.
 const file=join(backup,a+'.json'),original=fs.readFileSync(file)
 fs.writeFileSync(file,JSON.stringify({...fixture(a),name:'Festa modificada'}))
 assert.throws(()=>verifyBackup(backup),/Integridade/)
 const rejected=join(root,'rejected')
 assert.throws(()=>restoreEvents(backup,rejected),/Integridade/)
 assert.equal(fs.existsSync(rejected),false)
 fs.writeFileSync(file,original)
 // Tampered manifest cannot select arbitrary filesystem paths.
 const manifestPath=join(backup,'manifest.json')
 const bad={...manifest,events:[{...manifest.events[0],file:'../outside.json'},manifest.events[1]]}
 fs.writeFileSync(manifestPath,JSON.stringify(bad))
 assert.throws(()=>verifyBackup(backup),/Entrada de manifesto/)
 fs.writeFileSync(manifestPath,JSON.stringify(manifest))
 fs.unlinkSync(join(backup,b+'.json'))
 assert.throws(()=>verifyBackup(backup),/em falta/)
}))

test('management persists across module restart, and fails closed if disk state changes',withTemp(async root=>{
 const envBefore=process.env.REMEMBER_DATA_DIR
 process.env.REMEMBER_DATA_DIR=root
 try{
  const first=await import('./api/events.js?storage-first')
  const event=first.manage({op:'create',name:'Noite de teste',venue:'Local de teste',date:'2026-12-31'})
  const notify=()=>{}
  first.roomState(event.code,{op:'open',value:true},'staff',true,notify)
  first.roomState(event.code,{op:'ask',id:'0'},'guest',false,notify)
  first.roomState(event.code,{op:'countdown',target:Date.now()+7200000},'staff',true,notify)
  const restarted=await import('./api/events.js?storage-restart')
  const state=restarted.roomState(event.code,null,'guest',false,notify)
  assert.equal(state.rev,3)
  assert.equal(state.queue.length,1)
  assert.equal(Object.keys(state.queue[0].votes).length,1)
  assert.equal(state.scene,'countdown')
  const file=join(root,event.code+'.json')
  const external={...state,name:'Não sobrescrever'}
  fs.writeFileSync(file,JSON.stringify(external))
  assert.throws(()=>restarted.roomState(event.code,{op:'open',value:false},'staff',true,notify),/guardar/)
  assert.throws(()=>restarted.roomState(event.code,null,'guest',false,notify),/indisponível/)
  assert.throws(()=>restarted.manage(null),/indisponível/)
  assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),external)
 }finally{
  if(envBefore===undefined)delete process.env.REMEMBER_DATA_DIR
  else process.env.REMEMBER_DATA_DIR=envBefore
 }
}))

test('offline CLI backup, verify and restore exit codes',withTemp(root=>{
 const source=join(root,'data'),backup=join(root,'backup'),restore=join(root,'restore')
 writeEvent(source,fixture(a))
 const run=(...args)=>spawnSync(process.execPath,['scripts/ansa/event-storage-cli.mjs',...args],{encoding:'utf8'})
 assert.equal(run('backup',source,backup).status,0)
 assert.equal(run('verify',backup).status,0)
 assert.equal(run('restore',backup,restore).status,0)
 assert.notEqual(run('restore',backup,restore).status,0)
 assert.notEqual(run('backup',join(root,'missing'),join(root,'bad')).status,0)
}))
