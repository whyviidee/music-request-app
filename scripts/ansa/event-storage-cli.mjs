import {backupEvents,restoreEvents,verifyBackup} from './event-storage.mjs'

const [command,source,destination,...extra]=process.argv.slice(2)
try{
 if(!source||extra.length)throw Error('Uso: backup ORIGEM DESTINO | verify BACKUP | restore BACKUP NOVO_DESTINO')
 let result
 if(command==='backup'&&destination)result=backupEvents(source,destination)
 else if(command==='verify'&&!destination)result=verifyBackup(source).manifest
 else if(command==='restore'&&destination)result=restoreEvents(source,destination)
 else throw Error('Uso: backup ORIGEM DESTINO | verify BACKUP | restore BACKUP NOVO_DESTINO')
 console.log(command+' concluído: '+result.events.length+' festa(s) verificadas.')
}catch(e){
 console.error(e.message)
 process.exitCode=1
}
