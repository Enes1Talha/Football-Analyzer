'use client'
import {useState,useEffect,useRef} from 'react'
import {Check,Coins,Ticket,ShoppingBag,Flag,X} from 'lucide-react'
import {dayKey} from '@/lib/conquest'
import {venues,leagues,goods,walletFor,buyOrEquip,passCost,tiers,upgrade,adCredit,type Wallet} from '@/lib/pitch-shop'
import {RewardAd} from './RewardAd'
import s from './PitchShop.module.css'

export function useWallet(key:string,today:string){
 const [wallet,setWallet]=useState(()=>walletFor(today))
 const [warning,setWarning]=useState('')
 const memory=useRef({key:'',value:wallet})
 function read(){
  try{
   const raw=localStorage.getItem(key)
   return walletFor(dayKey(),raw?JSON.parse(raw):null)
  }catch{
   setWarning('Tarayıcı depolaması kapalı. İlerleme kalıcı olmayabilir.')
   return walletFor(dayKey(),memory.current.key===key?memory.current.value:null)
  }
 }
 useEffect(()=>{
  function sync(){
   const value=read()
   memory.current={key,value}
   setWallet(value)
  }
  sync()
  function onChange(e:StorageEvent){if(e.key===key)sync()}
  window.addEventListener('storage',onChange)
  return ()=>window.removeEventListener('storage',onChange)
 },[key,today])
 function update(apply:(w:Wallet)=>Wallet){
  const before=read()
  const value=apply(before)
  memory.current={key,value}
  setWallet(value)
  try{localStorage.setItem(key,JSON.stringify(value))}catch{setWarning('İlerleme bu tarayıcıda saklanamadı.')}
  return value.coins-before.coins
 }
 return {wallet,update,warning}
}
const tabs=['Stadyum','Sezon bileti','Mağaza']
const symbols=[Flag,Ticket,ShoppingBag]
export default function PitchShop({store,venue,select,panel,open}:{store:ReturnType<typeof useWallet>;venue:number;select:(id:number)=>void;panel:number;open:(tab:number)=>void}){
 const [league,setLeague]=useState(venues[venue].league)
 const [confirm,setConfirm]=useState('')
 const [note,setNote]=useState('')
 const {wallet:w,update,warning}=store
 const next=tiers.find(n=>n>w.xp)
 function switchTo(i:number){
  setConfirm('')
  setNote('')
  if(i===0)setLeague(venues[venue].league)
  open(i===panel?-1:i)
 }
 function spend(id:string){
  if(confirm!==id){setConfirm(id);return}
  const change=update(w=>id==='pass'?upgrade(w):buyOrEquip(w,id))
  setNote(change<0?id==='pass'?'Bilet aktif. Önceki kademeler de ödüllendirildi.':'Satın alındı ve takıldı.':'Bakiye ve seçim güncellendi.')
  setConfirm('')
 }
 const month=new Date(w.season+'-01T00:00:00Z').toLocaleDateString('tr-TR',{month:'long',year:'numeric',timeZone:'Europe/Istanbul'})
 return <div className={s.root}>
  <div className={s.tabs}>{tabs.map((name,i)=>{
   const Icon=symbols[i]
   return <button key={name} aria-expanded={panel===i} onClick={()=>switchTo(i)}><Icon size={16}/>{name}</button>
  })}</div>
  {panel>=0&&<section className={s.panel}>
   <header><b>{panel===0?'Stadyum seç':tabs[panel]}</b>
    <strong><Coins size={16}/>{w.coins} jeton</strong>
    <button aria-label="Paneli kapat" onClick={()=>switchTo(panel)}><X size={18}/></button>
   </header>
   {panel===0&&<>
    <nav className={s.countries}>{leagues.map(l=><button key={l} onClick={()=>setLeague(l)} aria-pressed={l===league}>{l}</button>)}</nav>
    {venues.map((v,i)=>v.league===league&&<button className={s.club} key={v.id} aria-pressed={i===venue} onClick={()=>{select(i);open(-1)}}>
     <i style={{background:'repeating-linear-gradient(120deg,'+v.color+' 0 8px,'+v.second+' 8px 16px)'}}/>
     <span>{v.name}<small>{v.club}</small></span>{i===venue&&<Check size={17}/>}
    </button>)}
    <small>Ücretsiz taraftar temaları. Kulüplerle resmî bağlantı yoktur.</small>
   </>}
   {panel===1&&<>
    <div className={s.pass}>
     <b>{month} · {w.xp} XP</b>
     <progress value={Math.min(w.xp,500)} max="500"/>
     <small>{next?next-w.xp+' XP sonra yeni ödül':'Sezon tamamlandı'} · Her ayın 1’inde yenilenir.</small>
    </div>
    <div className={s.row}><small>Kademe</small><small>Ücretsiz</small><small>Biletli ek ödül</small></div>
    {tiers.map(n=><div key={n} className={s.row}>
     <span>{n} XP</span><span>{w.xp>=n?'✓ ':''}15 jeton</span>
     <strong>{w.pass&&w.xp>=n?'✓ ':''}25 jeton{n===500&&<small>+ Kuyruklu yıldız</small>}</strong>
    </div>)}
    <button className={s.cta} disabled={w.pass||w.coins<passCost} onClick={()=>spend('pass')}>
     {w.pass?'Bilet aktif':confirm==='pass'?'150 jeton harcamayı onayla':'Bu ayın biletini aç · 150 jeton'}
    </button>
    <small>Ödüller otomatik verilir. Bileti geç açarsan ulaştığın kademelerin ek ödüllerini de alırsın. Jetonlar ve eşyalar sende kalır.</small>
   </>}
   {panel===2&&<>
    {goods.map(g=>{
     const active=w.equipped[g.slot]===g.id
     const owned=w.owned.includes(g.id)
     return <button key={g.id} className={s.club} aria-pressed={active} disabled={!owned&&g.price>w.coins}
      onClick={()=>{
       if(!owned&&!g.price){switchTo(1);return}
       if(!owned){spend(g.id);return}
       update(x=>buyOrEquip(x,g.id));setNote('');setConfirm('')
      }}>
      <i style={{color:g.tint}} data-type={g.slot}/><span>{g.title}<small>{g.slot==='trail'?'Şut izi':g.slot==='ball'?'Top rengi':'Kale rengi'}</small></span>
      <strong>{active?'Çıkar':owned?'Tak':!g.price?'Bilet →':confirm===g.id?'Onayla · '+g.price:g.price+' jeton'}</strong>
     </button>
    })}
   </>}
   {confirm&&<button className={s.cancel} onClick={()=>setConfirm('')}>Vazgeç</button>}
   {panel!==0&&<>
    <span role="status">{note}</span>
    <small>Serbest bot maçında galibiyet 20 jeton ve 50 XP, mağlubiyet 10 jeton ve 25 XP kazandırır. Başlangıçta 100 jeton hediye. Jetonlar gerçek para değildir. İlerleme sadece bu tarayıcıda saklanır.</small>
    <RewardAd used={w.adDay===dayKey()} credit={()=>update(x=>adCredit(x,dayKey()))}/>
   </>}
   {warning&&<small>{warning}</small>}
  </section>}
 </div>
}
