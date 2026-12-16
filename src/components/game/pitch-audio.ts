// One short-lived stadium mix per mounted match screen. All sounds are synthesized locally.
type Cue='kickoff'|'select'|'danger'|'tick'|'miss'|'block'|'strike'|'goal'|'win'|'loss'|'preview'
export class PitchAudio {
 private ctx?:AudioContext
 private master?:GainNode
 private noise?:AudioBuffer
 private bed?:AudioBufferSourceNode
 private ambient?:GainNode
 private enabled=false

 unlock(enabled:boolean){
  if(!enabled){this.close();return}
  if(!window.AudioContext)return
  try{
   if(!this.ctx){
    const c=this.ctx=new AudioContext()
    const gain=this.master=c.createGain()
    gain.gain.value=.52
    const comp=c.createDynamicsCompressor()
    comp.threshold.value=-16
    gain.connect(comp).connect(c.destination)
    const noise=this.noise=c.createBuffer(2,c.sampleRate*3,c.sampleRate)
    for(let channel=0;channel<2;channel++){
     const data=noise.getChannelData(channel)
     for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    }
   }
   this.enabled=true
   if(this.ctx.state!=='running')void this.ctx.resume().catch(()=>{})
  }catch{this.close()}
 }
 close(){
  this.enabled=false
  this.bed=undefined
  this.ambient=undefined
  if(this.ctx)void this.ctx.close().catch(()=>{})
  this.ctx=undefined
  this.master=undefined
  this.noise=undefined
 }
 crowd(play:boolean){
  const c=this.ctx
  if(!c||!this.master||!this.enabled)return
  if(!play){
   if(this.bed)this.bed.stop()
   this.bed=undefined
   this.ambient=undefined
   return
  }
  if(this.bed)return
  const bed=this.bed=c.createBufferSource()
  bed.buffer=this.noise!
  bed.loop=true
  const filter=c.createBiquadFilter()
  filter.type='bandpass'
  filter.frequency.value=580
  filter.Q.value=.8
  const g=this.ambient=c.createGain()
  g.gain.value=0
  g.gain.setTargetAtTime(.09,c.currentTime,.6)
  bed.connect(filter).connect(g).connect(this.master)
  bed.start()
 }
 play(cue:Cue){
  const c=this.ctx,out=this.master
  if(!this.enabled||!c||!out||document.hidden)return
  const time=c.currentTime+.015
  const envelope=(start:number,duration:number,volume:number,attack=.009)=>{
   const g=c.createGain()
   g.gain.setValueAtTime(0,start)
   g.gain.linearRampToValueAtTime(volume,start+attack)
   g.gain.exponentialRampToValueAtTime(.0001,start+duration)
   g.connect(out)
   return g
  }
  function tone(at:number,hz:number,end:number,len:number,volume:number,type:OscillatorType='sine'){
   const o=c!.createOscillator()
   o.type=type
   o.frequency.setValueAtTime(hz,time+at)
   o.frequency.exponentialRampToValueAtTime(end,time+at+len)
   o.connect(envelope(time+at,len,volume))
   o.start(time+at)
   o.stop(time+at+len)
  }
  const noise=(at:number,hz:number,end:number,len:number,volume:number,attack=.01)=>{
   const src=c.createBufferSource()
   src.buffer=this.noise!
   const f=c.createBiquadFilter()
   f.type='bandpass'
   f.frequency.setValueAtTime(hz,time+at)
   f.frequency.exponentialRampToValueAtTime(end,time+at+len)
   src.connect(f).connect(envelope(time+at,len,volume,attack))
   src.start(time+at)
   src.stop(time+at+len)
  }
  function chord(notes:number[],at=0){
   notes.forEach((hz,i)=>{
    tone(at+i*.105,hz,hz,.55,.19,'triangle')
    tone(at+i*.105+.09,hz*2,hz*2,.38,.045)
   })
  }
  if(cue==='tick')tone(0,1020,740,.085,.15)
  if(cue==='select'){tone(0,260,540,.17,.28);noise(0,2500,500,.1,.18)}
  if(cue==='danger'){tone(0,143,69,.35,.42);tone(.27,143,69,.35,.42)}
  if(cue==='miss')tone(0,240,73,.28,.3,'triangle')
  if(cue==='block'){noise(0,1550,220,.33,.4);tone(.06,116,49,.3,.42)}
  if(cue==='kickoff'){
   for(const f of [2030,2130]){
    tone(0,f,f*1.12,.35,.052)
    tone(.19,f,f*1.09,.44,.042)
   }
   noise(.05,560,870,1.5,.29,.26)
  }
  if(cue==='strike'||cue==='goal'||cue==='preview'){
   tone(0,188,47,.27,.72)
   noise(0,1000,160,.17,.66)
   noise(.08,450,3100,.53,.24,.29)
   tone(.55,125,42,.36,.55)
   noise(.55,3200,760,.32,.42)
   noise(.56,640,1200,1.85,.5,.24)
   chord(cue==='goal'?[392,494,587,784]:[523,659,784],.63)
  }
  if(cue==='win'){
   chord([392,494,587,784,988,1175],1.02)
   noise(.95,530,950,2.7,.73,.45)
  }
  if(cue==='loss')chord([330,294,220,165],.78)
 }
}