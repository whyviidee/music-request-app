import {identify,signature} from './recognition.js'
let library=[]
onmessage=({data})=>{
 if(data.library){library=data.library;return}
 const buffer=signature(data.pcm)
 if(data.index)postMessage({index:data.index,buffer},[buffer.buffer])
 else postMessage({match:identify(buffer,library),seq:data.seq})
}
