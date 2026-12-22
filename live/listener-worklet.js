class Listener extends AudioWorkletProcessor{
 constructor(){super();this.chunk=new Float32Array(sampleRate*5);this.position=0}
 process(inputs){
  const samples=inputs[0]?.[0]
  if(samples)for(const v of samples){
   this.chunk[this.position++]=v
   if(this.position===this.chunk.length){
    this.port.postMessage(this.chunk,[this.chunk.buffer])
    this.chunk=new Float32Array(sampleRate*5)
    this.position=0
   }
  }
  return true
 }
}
registerProcessor('remember-input',Listener)
