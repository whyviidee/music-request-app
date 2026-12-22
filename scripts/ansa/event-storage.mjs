import fs from 'node:fs'
import path from 'node:path'
import {createHash,randomBytes} from 'node:crypto'

export const eventCode=/^[a-f0-9]{16}$/
const filePattern=/^([a-f0-9]{16})\.json$/
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const integer=v=>Number.isSafeInteger(v)&&v>=0
const strings=v=>Array.isArray(v)&&v.every(x=>typeof x==='string')
const text=v=>typeof v==='string'&&v.length>0
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')

function requireValue(ok,field){
 if(!ok)throw Error('Estado de festa inválido: '+field+'.')
}

// Validate the domain's persisted shape, keeping unknown/new optional fields intact.
export function validateEvent(s,code){
 requireValue(object(s)&&eventCode.test(code)&&s.code===code,'código')
 requireValue(integer(s.rev)&&integer(s.seq),'revisão')
 requireValue(text(s.name)&&text(s.venue)&&typeof s.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s.date)&&Number.isFinite(Date.parse(s.date))&&new Date(s.date).toISOString().slice(0,10)===s.date,'identificação')
 requireValue(['open','ended','free'].every(k=>typeof s[k]==='boolean'),'estado')
 requireValue(text(s.theme)&&text(s.scene),'tema/cena')
 requireValue(Array.isArray(s.tracks)&&s.tracks.every(t=>object(t)&&text(t.id)&&text(t.title)&&text(t.artist)&&text(t.decade)),'catálogo')
 const ids=new Set(s.tracks.map(t=>t.id))
 requireValue(ids.size===s.tracks.length,'IDs do catálogo')
 requireValue(Array.isArray(s.queue)&&s.queue.every(q=>object(q)&&ids.has(q.id)&&integer(q.at)&&object(q.votes)&&Object.values(q.votes).every(integer))&&new Set(s.queue.map(q=>q.id)).size===s.queue.length,'pedidos/votos')
 requireValue(object(s.people)&&Object.values(s.people).every(p=>object(p)&&strings(p.ids)&&integer(p.last)),'participantes')
 requireValue(Array.isArray(s.inbox)&&s.inbox.every(i=>object(i)&&text(i.id)&&text(i.user)&&text(i.title)&&text(i.artist)&&text(i.status)),'sugestões')
 for(const field of ['history','archive']){
  requireValue(Array.isArray(s[field])&&s[field].every(r=>object(r)&&ids.has(r.id)&&integer(r.at)&&integer(r.count)),field)
 }
 requireValue(strings(s.pins)&&s.pins.every(id=>ids.has(id))&&[s.now,s.next].every(id=>id===null||ids.has(id)),'seleção')
 requireValue(Array.isArray(s.results)&&s.results.every(object),'resultados')
 if(s.round!==null){
  const r=s.round
  requireValue(object(r)&&integer(r.id)&&strings(r.options)&&r.options.length===3&&new Set(r.options).size===3&&r.options.every(id=>ids.has(id))&&integer(r.end)&&typeof r.extra==='boolean'&&text(r.type)&&object(r.ballots)&&Object.values(r.ballots).every(id=>r.options.includes(id))&&object(r.added)&&Object.values(r.added).every(v=>typeof v==='boolean')&&(r.winner===null||r.options.includes(r.winner)||['none','tie'].includes(r.winner)),'ronda')
 }
 if(s.layout!==undefined)requireValue(object(s.layout)&&['x','y','size','qrX','qrY','qrSize'].every(k=>Number.isFinite(s.layout[k])),'enquadramento')
 if(s.countdown!==undefined)requireValue(integer(s.countdown),'contagem')
 if(s.screenEffects!==undefined)requireValue(typeof s.screenEffects==='boolean','efeitos')
 return s
}

function readRegular(file){
 if(!fs.lstatSync(file).isFile())throw Error('Ficheiro não regular: '+path.basename(file))
 const fd=fs.openSync(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0))
 try{
  if(!fs.fstatSync(fd).isFile())throw Error('Ficheiro não regular: '+path.basename(file))
  return fs.readFileSync(fd)
 }finally{fs.closeSync(fd)}
}

function decode(bytes,code){
 try{return validateEvent(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),code)}
 catch(e){throw Error('Festa '+code+' inválida: '+(e instanceof SyntaxError||e instanceof TypeError?'JSON ilegível.':e.message))}
}

function readSnapshot(folder,file){
 const code=filePattern.exec(file)?.[1]
 if(!code)throw Error('Nome de ficheiro inválido.')
 const bytes=readRegular(path.join(folder,file))
 return {code,file,bytes,state:decode(bytes,code),sha256:hash(bytes)}
}

export function readEvents(folder){
 let names
 try{names=fs.readdirSync(folder)}catch(e){if(e.code==='ENOENT')return [];throw e}
 return names.filter(name=>filePattern.test(name)).sort().map(file=>readSnapshot(folder,file))
}

function syncDirectory(directory){
 let fd
 try{fd=fs.openSync(directory,'r');fs.fsyncSync(fd)}
 catch(e){
  // Windows does not provide portable directory fsync to Node. File fsync
  // still happens; document this durability limitation rather than fake it.
  if(process.platform!=='win32'||!['EISDIR','EPERM','EACCES','EINVAL','ENOTSUP','EBADF'].includes(e.code))throw e
 }finally{if(fd!==undefined)fs.closeSync(fd)}
}

function writeExclusive(file,bytes,onCreate=()=>{}){
 const fd=fs.openSync(file,'wx',0o600)
 try{onCreate();fs.writeFileSync(fd,bytes);fs.fsyncSync(fd)}
 finally{fs.closeSync(fd)}
}

function ensureEventFolder(folder){
 const first=fs.mkdirSync(folder,{recursive:true,mode:0o700})
 if(first){
  const stop=path.resolve(path.dirname(first))
  let directory=path.resolve(folder)
  while(directory!==stop){syncDirectory(directory);directory=path.dirname(directory)}
  syncDirectory(stop)
 }
}

// Single-process writer. The prior snapshot check detects external changes,
// including same-revision changes, but is not a multi-process locking protocol.
export function writeEvent(folder,state,previous=null){
 validateEvent(state,state.code)
 ensureEventFolder(folder)
 const file=path.join(folder,state.code+'.json')
 if(previous===null){
  // Exclusive path check: do not replace a different/newly restored event.
  try{fs.lstatSync(file);throw Error('Já existe um ficheiro para esta festa.')}
  catch(e){if(e.code!=='ENOENT')throw e}
 }else{
  const onDisk=readSnapshot(folder,state.code+'.json').state
  if(JSON.stringify(onDisk)!==JSON.stringify(previous))throw Error('A festa no disco mudou fora deste processo.')
  requireValue(state.rev===previous.rev+1,'revisão sequencial')
 }
 const temp=path.join(folder,'.'+state.code+'.'+randomBytes(8).toString('hex')+'.tmp')
 let owned=false
 try{
  writeExclusive(temp,Buffer.from(JSON.stringify(state),'utf8'),()=>{owned=true})
  if(previous===null){
   // Publishing by hard link is atomic and refuses an existing destination.
   fs.linkSync(temp,file)
   fs.unlinkSync(temp)
  }else fs.renameSync(temp,file)
  owned=false
  syncDirectory(folder)
 }finally{
  if(owned){
   try{fs.unlinkSync(temp)}catch(e){if(e.code!=='ENOENT')throw e}
  }
 }
}

function sameSnapshot(a,b){
 return a.length===b.length&&a.every((x,i)=>x.file===b[i].file&&x.sha256===b[i].sha256)
}

function separatePaths(source,dest){
 const a=fs.realpathSync(source),parent=fs.realpathSync(path.dirname(path.resolve(dest)))
 const b=path.join(parent,path.basename(path.resolve(dest)))
 const within=(root,candidate)=>{const rel=path.relative(root,candidate);return rel===''||(!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel))}
 if(within(a,b)||within(b,a))throw Error('Origem e destino devem ser pastas distintas e não aninhadas.')
 return b
}

export function backupEvents(source,destination){
 const dest=separatePaths(source,destination)
 const first=readEvents(source)
 if(!first.length)throw Error('A origem não contém festas. Confirma a pasta de dados.')
 // A second read detects most accidental live writes, but the operator still
 // must stop the writer before taking an offline backup.
 if(!sameSnapshot(first,readEvents(source)))throw Error('Os dados mudaram durante a leitura. Para o servidor.')
 const manifest={
  format:'ansa-event-storage-v1',createdAt:new Date().toISOString(),
  events:first.map(({code,file,state,bytes,sha256})=>({code,file,revision:state.rev,bytes:bytes.length,sha256}))
 }
 fs.mkdirSync(dest,{mode:0o700}) // refuses every pre-existing destination
 for(const entry of first)writeExclusive(path.join(dest,entry.file),entry.bytes)
 writeExclusive(path.join(dest,'manifest.json'),Buffer.from(JSON.stringify(manifest,null,2)+'\n'))
 syncDirectory(dest);syncDirectory(path.dirname(dest))
 verifyBackup(dest)
 return manifest
}

export function verifyBackup(folder){
 const manifest=JSON.parse(readRegular(path.join(folder,'manifest.json')).toString('utf8'))
 if(!object(manifest)||manifest.format!=='ansa-event-storage-v1'||!Array.isArray(manifest.events)||!manifest.events.length)throw Error('Manifesto de backup inválido.')
 const snapshots=readEvents(folder)
 const expected=new Map()
 for(const entry of manifest.events){
  if(!object(entry)||typeof entry.code!=='string'||!eventCode.test(entry.code)||entry.file!==entry.code+'.json'||!integer(entry.revision)||!integer(entry.bytes)||typeof entry.sha256!=='string'||!/^[a-f0-9]{64}$/.test(entry.sha256)||expected.has(entry.file))throw Error('Entrada de manifesto inválida.')
  expected.set(entry.file,entry)
 }
 const names=fs.readdirSync(folder)
 if(names.length!==expected.size+1||names.some(name=>name!=='manifest.json'&&!expected.has(name))||snapshots.length!==expected.size)throw Error('O backup tem ficheiros adicionais ou em falta.')
 for(const snapshot of snapshots){
  const entry=expected.get(snapshot.file)
  if(!entry||entry.sha256!==snapshot.sha256||entry.bytes!==snapshot.bytes.length||entry.revision!==snapshot.state.rev)throw Error('Integridade do backup falhou: '+snapshot.file)
 }
 return {manifest,snapshots}
}

export function restoreEvents(source,destination){
 const dest=separatePaths(source,destination)
 const {manifest,snapshots}=verifyBackup(source)
 fs.mkdirSync(dest,{mode:0o700}) // no merge, no in-place restore
 for(const entry of snapshots)writeExclusive(path.join(dest,entry.file),entry.bytes)
 syncDirectory(dest);syncDirectory(path.dirname(dest))
 if(!sameSnapshot(snapshots,readEvents(dest)))throw Error('A verificação do restauro falhou.')
 return manifest
}
