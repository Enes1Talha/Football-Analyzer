'use client'
import {useEffect,useRef,useState} from 'react'

type Slot={addService:(service:Service)=>void}
type Event={slot:Slot;isEmpty?:boolean;makeRewardedVisible?:()=>boolean}
type Handler=(e:Event)=>void
type Service={
 addEventListener:(type:string,handler:Handler)=>void
 removeEventListener:(type:string,handler:Handler)=>void
}
type GPT={
 cmd:{push:(fn:()=>void)=>unknown}
 defineOutOfPageSlot:(unit:string,format:unknown)=>Slot|null
 enums:{OutOfPageFormat:{REWARDED:unknown}}
 pubads:()=>Service
 enableServices:()=>void
 display:(slot:Slot)=>void
 destroySlots:(slots:Slot[])=>void
}
const unit=process.env.NEXT_PUBLIC_UZAT_REWARDED_UNIT
export function RewardAd({used,credit}:{used:boolean;credit:()=>void}){
 const [status,setStatus]=useState('')
 const stop=useRef<()=>void>(()=>{})
 useEffect(()=>()=>stop.current(),[])
 if(!unit||!/^\/\d+\//.test(unit))return null
 function request(){
  if(!unit||used||status==='loading')return
  setStatus('loading')
  const w=window as Window & {googletag?:GPT}
  const ads=w.googletag??(w.googletag={cmd:[]} as unknown as GPT)
  let closed=false,paid=false
  let slot:Slot|null=null
  const listeners:Record<string,Handler>={}
  const timeout=setTimeout(()=>finish('Reklam yüklenemedi.'),12000)
  function finish(message?:string){
   if(closed)return
   closed=true
   clearTimeout(timeout)
   if(slot){
    for(const key in listeners)ads.pubads().removeEventListener(key,listeners[key])
    ads.destroySlots([slot])
   }
   if(message!==undefined)setStatus(message)
  }
  stop.current=()=>finish()
  ads.cmd.push(()=>{
   if(closed)return
   try{
    slot=ads.defineOutOfPageSlot(unit,ads.enums.OutOfPageFormat.REWARDED)
    if(!slot)return finish('Bu cihazda reklam yok.')
    const service=ads.pubads()
    slot.addService(service)
    listeners.rewardedSlotReady=e=>{
     if(e.slot!==slot||closed)return
     if(!e.makeRewardedVisible?.())return finish('Reklam açılamadı.')
     clearTimeout(timeout)
    }
    listeners.rewardedSlotGranted=e=>{
     if(e.slot===slot&&!closed&&!paid){paid=true;credit()}
    }
    listeners.rewardedSlotClosed=e=>{if(e.slot===slot)finish(paid?'20 jeton kazandın.':'Ödül alınmadı.')}
    listeners.slotRenderEnded=e=>{if(e.slot===slot&&e.isEmpty)finish('Şu anda reklam yok.')}
    for(const key in listeners)service.addEventListener(key,listeners[key])
    ads.enableServices()
    ads.display(slot)
   }catch{finish('Reklam açılamadı.')}
  })
  if(!document.getElementById('uzat-reward-gpt')&&!ads.pubads){
   const script=document.createElement('script')
   script.id='uzat-reward-gpt'
   script.async=true
   script.crossOrigin='anonymous'
   script.src='https://securepubads.g.doubleclick.net/tag/js/gpt.js'
   script.onerror=()=>{script.remove();finish('Reklam yüklenemedi.')}
   document.head.appendChild(script)
  }
 }
 return <div><button disabled={used||status==='loading'} onClick={request} className="w-full text-neon-cyan">
  {used?'Bugünkü ödülü aldın':status==='loading'?'Reklam yükleniyor…':'İsteğe bağlı · Reklamı izle, 20 jeton kazan'}
 </button><small role="status">{status==='loading'?'':status} Günde bir kez. Ödül reklam onaylandığında verilir.</small></div>
}
