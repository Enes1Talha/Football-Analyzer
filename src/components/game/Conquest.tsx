'use client'
import {useEffect,useRef,useState} from 'react'
import {fieldLayout,matchRandom,dayKey,turnSide,isGoalTaken,initial,rounds,zones,fronts,resolve,chooseBotTarget,score,type Side} from '@/lib/conquest'
import {questionFor,kinds,levels,blankRecord,complete,awards,type Question} from '@/lib/conquest-quiz'
import PitchShop,{useWallet} from './PitchShop'
import {earn,venues} from '@/lib/pitch-shop'
import {PitchAudio} from './pitch-audio'
import {settingsKey,preferences} from '@/lib/achievements'
import {Volume2,VolumeX,Sparkles,Trophy,Route,BarChart3,Shuffle,ChevronLeft,ChevronRight,Users,Star,CalendarDays,Share2,Shield,HelpCircle} from 'lucide-react'
import {Bot,UserRound} from 'lucide-react'
import type {AccountInfo} from './GameLobby'
import {PosterShare} from './MatchShare'
import {pitchPoster} from '@/lib/match-poster'
import ProfileAvatar from './ProfileAvatar'
import s from './Conquest.module.css'

const icons=[Shuffle,BarChart3,Route]
const colors=['','#39ff14','#00ffff']
const action='w-full rounded-xl py-3 font-bold bg-neon-green text-black'


function Quiz({q,bot,done,audio,level,seed}:{seed:string;audio:PitchAudio;level:number;q:Question;bot:boolean;done:(side:Side|null)=>void}) {
 const [seconds,setSeconds]=useState(10)
 const [miss,setMiss]=useState(0)
 const lock=useRef(false)
 const missed=useRef(0)
 const deadline=useRef(0)
 const {options,correct}=q
 useEffect(()=>{if(seconds<=3)audio.play('tick')},[seconds,audio])
 function finish(side:Side|null){
  if(lock.current)return
  lock.current=true
  done(side)
 }
 function answer(side:Side,i:number){
  if(lock.current||missed.current===side)return
  if(Date.now()>=deadline.current)return finish(null)
  if(i===correct)return finish(side)
  if(side===1||!bot)audio.play('miss')
  if(missed.current)return finish(null)
  missed.current=side
  setMiss(side)
 }
 useEffect(()=>{
  const random=seed?matchRandom(seed):Math.random
  deadline.current=Date.now()+10000
  const tick=setInterval(()=>{
   const left=deadline.current-Date.now()
   if(left<=0)finish(null)
   else setSeconds(Math.ceil(left/1000))
  },150)
  const difficulty=levels[level]
  const wrong=(correct+1+Math.floor(random()*2))%3
  const timer=bot?setTimeout(()=>answer(2,random()<difficulty.chance?correct:wrong),difficulty.delay+random()*2100):undefined
  function key(e:KeyboardEvent){
   if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
   const i='asdjkl'.indexOf(e.key.toLowerCase())
   if(i>=0 && (i<3||!bot))answer(i<3?1:2,i%3)
  }
  window.addEventListener('keydown',key)
  return ()=>{clearInterval(tick);clearTimeout(timer);window.removeEventListener('keydown',key)}
 },[])
 return <div className={s.quiz}>
  <div className={s.meter} aria-hidden="true"><div style={{width:seconds*10+'%',background:seconds<=3?'#ff4962':undefined}}/></div>
  <div className="flex gap-2 items-start"><h2 className="flex-1 font-bold text-sm sm:text-base">{q.kind===0?'Harfleri çöz':q.kind===2?'Bu rota kimin?':null}{q.kind!==1&&<br/>}{q.prompt}</h2><strong style={{color:seconds<=3?'#ff5065':colors[2]}}>{seconds} sn</strong></div>
  <div className="grid gap-2" style={{gridTemplateColumns:bot?'1fr':'1fr 1fr'}}>
   {([1,2] as const).slice(0,bot?1:2).map(side=><div key={side} className="grid gap-1" style={{color:colors[side]}}>
    {!bot&&<b className="text-xs">{side}. oyuncu</b>}
    {options.map((name,i)=><button key={i} disabled={miss===side} className={s.answer} onClick={()=>answer(side,i)}>
     <small className="hidden sm:inline opacity-60">{'ASDJKL'[(side-1)*3+i]} · </small>{name}
    </button>)}
   </div>)}
  </div>
  {!!miss&&<p role="status" className="text-sm text-red-400">{bot?(miss===1?'Yanlış! Botun cevabı bekleniyor.':'Bot yanıldı. Sıra sende!'):miss+'. oyuncu yanıldı!'}</p>}
 </div>
}

function Goal({right}:{right:boolean}){
 const id=right?'away':'home'
 return <svg className={s.goal} viewBox="0 0 154 100" aria-hidden="true">
  <defs>
   <pattern id={id+'Mesh'} width="13" height="15" patternUnits="userSpaceOnUse" patternTransform="skewY(-12)">
    <path d="M0 0L6.5 3.75V11.25L0 15M13 0L6.5 3.75M6.5 11.25L13 15" fill="none" stroke="#dafcff" strokeWidth="1.6"/>
   </pattern>
   <linearGradient id={id+'Depth'} x2="0" y2="1">
    <stop stopColor="#071925"/><stop offset="1" stopColor="#35616c"/>
   </linearGradient>
   <linearGradient id={id+'Post'} x2="0.25" y2="1">
    <stop stopColor="white"/><stop offset="1" stopColor="#cce2e7"/>
   </linearGradient>
  </defs>
  <g transform={right?'translate(154 0) scale(-1 1)':undefined} strokeLinejoin="round">
   <path d="M2 72L96 43L148 62L38 96Z" fill="#00190e" opacity=".55"/>
   <path d="M6 67L107 42L140 57L39 88Z" fill="#147747"/>
   <g className={s.net}>
    <path d="M6 67V21L107 4V42Z" fill={`url(#${id}Depth)`}/>
    <path d="M6 67V21L107 4V42Z" fill={`url(#${id}Mesh)`}/>
    <path d="M6 21L107 4L140 15L39 35Z" fill="#8caebb"/>
    <path d="M39 35L6 21V67L39 88ZM107 4L140 15V57L107 42Z" fill="#193743"/>
    <g stroke="#e4ffff" strokeWidth="1.55" fill="none">
     {Array.from({length:9},(_,i)=><path key={i} d={`M${6+i*12.625} ${21-i*2.125}l33 ${14-i*.375}`}/>)}
     {Array.from({length:6},(_,i)=><path key={i} d={`M6 ${21+i*9.2}L39 ${35+i*10.6}M107 ${4+i*7.6}L140 ${15+i*8.4}`}/>)}
     <path d="M17 74V26L118 8V47M28 81V30L129 11V52"/>
    </g>
    <path d="M39 88L6 67V21L107 4V42L140 57M6 67L107 42M6 21L39 35M107 4L140 15" stroke="#d2e4eb" strokeWidth="2.6" fill="none"/>
   </g>
   <path d="M31 91L149 54" stroke="#d5ffe5" strokeWidth="2.5"/>
   <path d="M39 89V35L140 15V58" fill="none" stroke="#0b2431" strokeWidth="11"/>
   <path d="M39 89V35L140 15V58" fill="none" stroke={`url(#${id}Post)`} strokeWidth="8"/>
   <path d="M37 88V33L139 13V57" fill="none" stroke="white" strokeWidth="3"/>
   <ellipse cx="111" cy="91" rx="22" ry="4" fill="#001b10" opacity=".55"/>
   <g transform="translate(96 59) scale(.84)">
    <Football/>
   </g>
  </g>
 </svg>
}

function Football(){
 return <>
<circle cx="20" cy="20" r="19" fill="#fff" stroke="#071815" strokeWidth="2"/>
    <g fill="#071815" stroke="#071815" strokeWidth="1.4">
     <path d="M20 12L28 18L25 27H15L12 18Z"/>
     <path d="M20 12V6M12 18L5 15M15 27L11 33M25 27L29 33M28 18L35 15"/>
     <path d="M13 3Q20 0 27 3L20 7ZM2 12L6 15L2 23ZM38 12L34 15L38 23ZM6 32L12 32L16 38ZM34 32L28 32L24 38Z"/>
    </g>
 </>
}

function Strike({target,direction,team}:{target:number;direction:number;team:Side}){
 const from=target-direction
 return <div className={s.flight} aria-hidden="true" style={{color:colors[team],
  left:(from%5*20+10)+'%',top:((Math.floor(from/5)+.5)*100/3)+'%',
  '--dx':((target%5)-(from%5))*100+'%',
  '--dy':(Math.floor(target/5)-Math.floor(from/5))*100+'%'
 } as React.CSSProperties}>
  <span className={s.arc}>
   <svg viewBox="0 0 40 40" className={s.ball}>
    <Football/>
   </svg>
  </span>
 </div>
}
function Flag(){
 return <svg className={s.flag} viewBox="0 0 40 40" aria-hidden="true">
  <ellipse cx="16" cy="35" rx="11" ry="2.3" fill="#001510" opacity=".6"/>
  <path d="M12 35V5" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
  <path d="M13 7C21 2 26 11 35 6L32 14L35 20C26 25 21 16 13 21Z" fill="currentColor" stroke="#fff" strokeWidth="1.3"/>
 </svg>
}
export default function Conquest({onActive,account}:{account:AccountInfo|null;onActive:(v:boolean)=>void}){
 const [bot,setBot]=useState(true)
 const [audio]=useState(()=>new PitchAudio())
 const [sound,setSound]=useState(false)
 const [venue,setVenue]=useState(0)
 const [panel,open]=useState(-1)
 const [bonus,setBonus]=useState('')
 const ground=venues[venue]
 const [level,setLevel]=useState(1)
 const [book,setBook]=useState(blankRecord)
 const [earned,setEarned]=useState<string[]>([])

 const [stats,setStats]=useState([0,0])
 const [showAwards,setShowAwards]=useState(false)
 const recordKey='uzat-conquest-record-v1:'+(account?.username||'guest')
 const milestones=awards(book)
 const unlocked=milestones.map(m=>m.count>=m.needed)
 useEffect(()=>{
  try{
   const value=JSON.parse(localStorage.getItem(recordKey)||'{}')
   const record={...blankRecord}
   for(const key of Object.keys(record) as (keyof typeof record)[]){
    if(Number.isSafeInteger(value[key])&&value[key]>=0)record[key]=value[key]
   }
   setBook(record)
  }catch{setBook(blankRecord)}
 },[recordKey])
 useEffect(()=>{
  try{
   setSound(preferences(localStorage.getItem(settingsKey)).sound&&localStorage.getItem('saha-sound')!=='off')
   const saved=Number(localStorage.getItem('saha-venue'))
   if(venues[saved])setVenue(saved)
  }catch{}
  return ()=>audio.close()
 },[audio])
 function audioToggle(){
  audio.unlock(!sound)
  if(!sound){audio.play('preview');audio.crowd(!menu&&!champ)}
  try{localStorage.setItem('saha-sound',sound?'off':'on')}catch{}
  setSound(!sound)
 }
 function venueChange(delta:number){
  const i=(venue+delta+venues.length)%venues.length
  setVenue(i)
  audio.unlock(sound)
  audio.play('select')
  try{localStorage.setItem('saha-venue',String(i))}catch{}
 }

 const [day,setDay]=useState('')
 const [today,setToday]=useState(dayKey)
 const [shared,setShared]=useState('')
 const [starter,setStarter]=useState<Side>(1)
 const [layout,setLayout]=useState(()=>fieldLayout(matchRandom('preview')))
 const [series,setSeries]=useState([0,0])
 const [daily,setDaily]=useState(false)
 const [dailyResult,setDailyResult]=useState('')
 const [showHelp,setShowHelp]=useState(false)
 const [trail,setTrail]=useState<number[]>([])
 const [pendingExit,setPendingExit]=useState(false)
 const store=useWallet(recordKey+':store',today)
 const kit=store.wallet.equipped
 const dailyKey=recordKey+':day'
 useEffect(()=>{
  setDaily(new URLSearchParams(location.search).has('gunlukSaha'))
  const t=setInterval(()=>setToday(dayKey()),15000)
  return ()=>clearInterval(t)
 },[])
 useEffect(()=>{
  try{
   const entry=JSON.parse(localStorage.getItem(dailyKey)||'null')
   setDailyResult(entry?.day===today&&typeof entry.result==='string'?entry.result:'')
  }catch{setDailyResult('')}
 },[dailyKey,today])
 const [board,setBoard]=useState(initial)
 const [round,setRound]=useState(0)
 const [target,setTarget]=useState(-1)
 const [q,setQ]=useState<Question>()
 const [phase,setPhase]=useState<'menu'|'select'|'aim'|'quiz'|'review'>('menu')
 const [first,setFirst]=useState<Side|null>(null)
 const [champ,setChamp]=useState<Side|null>(null)
 const [old,setOld]=useState(0)
 const seen=useRef<string[]>([])
 const names=['',account?.displayName||account?.username||(bot?'Sen':'Yeşil'),bot?'Bot':'Misafir']
 const side=turnSide(round,starter)
 const difficulty=day?1:level
 const map=daily&&!round?fieldLayout(matchRandom(today)):layout
 const cpu=bot&&side===2
 const menu=phase==='menu'
 const golden=round>rounds
 const choosing=phase==='select'
 const edges=fronts(board,side)
 const choices=choosing?Array.from(edges.keys()):[]
 const drag=useRef<number|null>(null)
 const [hover,setHover]=useState(-1)
 const [origin,setOrigin]=useState(-1)
 const [motion,setMotion]=useState(false)
 useEffect(()=>{
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  try{
   const preference=localStorage.getItem('uzat-pitch-motion')
   setMotion(preference===null?!reduced:preference==='on')
  }catch{setMotion(!reduced)}
 },[])
 function toggleMotion(){
  setMotion(!motion)
  try{localStorage.setItem('uzat-pitch-motion',motion?'off':'on')}catch{}
 }
 const [celebrating,setCelebrating]=useState(false)
 useEffect(()=>{
  if(!celebrating)return
  const timer=setTimeout(()=>setCelebrating(false),1450)
  return ()=>clearTimeout(timer)
 },[celebrating])
 const [direction,setDirection]=useState(0)
 function dragged(e:React.PointerEvent){
  const tile=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-tile]')
  const i=Number(tile?.getAttribute('data-tile')??-1)
  return drag.current!==null&&edges.get(i)?.includes(drag.current)?i:-1
 }
 useEffect(()=>{
  function visibility(){
   if(document.hidden)audio.crowd(false)
   else if(!menu&&!champ&&sound)audio.crowd(true)
  }
  document.addEventListener('visibilitychange',visibility)
  return ()=>document.removeEventListener('visibilitychange',visibility)
 },[menu,champ,sound,audio])
 function begin(cpuMode:boolean,rematch=false){
  const seed=daily&&cpuMode?dayKey():''
  setToday(dayKey())
  setDay(seed)
  setStarter(rematch&&!seed?(starter===1?2:1):1)
  setShared('')
  setTrail([])
  setPendingExit(false)
  if(!rematch)setSeries([0,0])
  setLayout(fieldLayout(seed?matchRandom(seed):Math.random))
  audio.unlock(sound)
  audio.crowd(true)
  audio.play('kickoff')
  open(-1)
  setBonus('')
  setEarned([])
  setStats([0,0])

  setShowAwards(false)
  onActive(true)
  setBoard(initial)
  setBot(cpuMode)
  seen.current=[]
  setRound(1)
  setChamp(null)
  setTarget(-1)
  setPhase('select')
 }
 function aim(i:number,from=-1){
  setOrigin(from)
  setOld(board[i]||0)
  setTarget(i)
  audio.play(initial[i]||i===-1?'danger':'select')
  const random=day?matchRandom(day+':quiz:'+seen.current.length+':'+i):Math.random
  const hard=i===-1||!!initial[i]
  const kind=hard?Math.floor(random()*3):layout[i]
  setQ(questionFor(i,seen.current,kind,random,hard))
  setPhase('aim')
 }
 useEffect(()=>{
  if(choosing&&cpu){
   const timer=setTimeout(()=>aim(chooseBotTarget(board,difficulty,day?matchRandom(day+':target:'+round):Math.random)),1100)
   return ()=>clearTimeout(timer)
  }
  if(phase==='aim'){
   const timer=setTimeout(()=>setPhase('quiz'),1200)
   return ()=>clearTimeout(timer)
  }
 },[phase,cpu,board])
 useEffect(()=>{window.scrollTo(0,0)},[phase,round])
 function finish(who:Side|null){
  const {next,winner}=resolve(board,round,target,who,starter)
  setTrail(t=>[...t,who??0])
  if(who)setStats(prev=>prev.map((n,i)=>n+Number(i===who-1)))
  const takes=who&&next[target]===who&&old!==who
  if(takes){
   audio.play(initial[target]?'goal':'strike')
   const from=who===side&&origin>=0?origin:fronts(board,who).get(target)?.[0]
   setCelebrating(motion)
   setDirection(target-(from??target))
  }
  if(!takes)audio.play('block')
  if(winner){
   audio.crowd(false)
   audio.play(winner===1||!bot?'win':'loss')
   setSeries(prev=>prev.map((n,i)=>n+Number(winner===i+1)))
   if(day&&!dailyResult){
    const result=(winner===1?'Kazandın':'Kaybettin')+' · '+score(next,1)+'–'+score(next,2)+' · '+round+' tur'
    setDailyResult(result)
    try{localStorage.setItem(dailyKey,JSON.stringify({day,result}))}catch{}
   }
   if(bot&&!day){
    const coins=store.update(w=>earn(w,winner===1))
    setBonus("+"+coins+" jeton · +"+(winner===1?50:25)+" XP")
    const updated=complete(book,winner===1,isGoalTaken(next),level)
    setBook(updated)
    setEarned(awards(updated).filter((m,i)=>!unlocked[i]&&m.count>=m.needed).map(m=>m.prize))
    try{localStorage.setItem(recordKey,JSON.stringify(updated))}catch{}
   }
  }
  setBoard(next)
  setFirst(who)
  setChamp(winner)
  setPhase('review')
 }
 function advance(){
  setRound(round+1)
  if(round>=rounds)aim(-1)
  else {setTarget(-1);setPhase('select')}
 }
 async function challenge(){
  const url=new URL('/oyna?saha=1&gunlukSaha=1',location.origin)
  const message='90+ UZAT · Günün Sahası · '+day+'\n'+(champ===1?'Kazandım':'Kaybettim')+' · '+score(board,1)+'–'+score(board,2)+' · '+reason+'\nAynı sahada beni geçebilir misin?'
  try{
   if(navigator.share)await navigator.share({text:message,url:url.href})
   else{await navigator.clipboard.writeText(message+'\n'+url.href);setShared('Davet kopyalandı')}
  }catch(e){if((e as Error).name!=='AbortError')setShared('Davet kopyalanamadı')}
 }
 function exit(){
  audio.close()
  setCelebrating(false)
  setPendingExit(false)
  setBoard(initial)
  setPhase('menu')
  setRound(0)
  setTarget(-1)
  setDay('')
  onActive(false)
 }
 const label=golden?'Altın soru':zones[target]
 const goal=!!initial[target]
 const captured=isGoalTaken(board)
 const reason=captured?'Kale fethi':golden?'Altın soru':'Bölge üstünlüğü'
 const canStrike=choices.some(i=>initial[i])
 const threat=choosing&&fronts(board,side===1?2:1).has(side===1?5:9)
 const attackFrom=target>=0?(origin>=0?origin:edges.get(target)?.[0]):undefined
 const chart=choosing&&hover>=0?[drag.current,hover]:phase==='aim'&&attackFrom!==undefined?[attackFrom,target]:null
 const outcome=goal?(captured?'Kale düştü!':'Kale korundu!'):
  first&&!golden&&!board[target]?(bot&&first===1?'Atağı durdurdun!':names[first]+' atağı durdurdu!'):
  !first?'Kimse bilemedi':bot&&first===1?
  (golden?'İlk doğru cevap senin!':old===1?'Bölgeni korudun!':old?'Rakibin bölgesini aldın!':'Bölge senin!'):
  names[first]+(golden?' bildi!':old===first?' bölgesini korudu':' bölgeyi aldı')
 return <section className={s.game} style={{'--home':ground.color,'--away':ground.second} as React.CSSProperties} data-club={venue>=3} data-ball={kit.ball} data-post={kit.goal} data-trail={kit.trail} data-venue={ground.id} data-live={motion} data-gold={unlocked[2]} data-fire={unlocked[1]} data-legend={unlocked[3]}>
  <div className="flex items-center justify-between">
   <h1 className="font-black text-xl">Sahayı Fethet</h1>
   <div className="flex gap-1 items-center">
   <button aria-label="Maç sesi" title="Maç sesi" aria-pressed={sound} className={s.toggle} onClick={audioToggle}>{sound?<Volume2 size={19}/>:<VolumeX size={19}/>}</button>
   {menu&&<button title="Animasyon" aria-label="Animasyon" aria-pressed={motion} className={s.toggle} onClick={toggleMotion}><Sparkles size={18}/></button>}
   {!menu&&<button className="text-sm text-zinc-400" onClick={()=>champ?exit():setPendingExit(!pendingExit)}>{champ?'Menü':'Maçtan çık'}</button>}
   </div>
  </div>
  {pendingExit&&!champ&&<div className={s.confirm}>Maçtan çıkılsın mı?<button onClick={()=>setPendingExit(false)}>Devam</button><button onClick={exit}>Çık</button></div>}
  {menu&&<div className={s.selector}>
   <button aria-label="Önceki stadyum" onClick={()=>venueChange(-1)}><ChevronLeft/></button>
   <button className={s.venueName} aria-label="Stadyum seç" onClick={()=>open(panel===0?-1:0)}><small>{venue>=3?ground.club:'STADYUM'} · {venue+1}/{venues.length}</small><b>{ground.name} ▾</b></button>
   <button aria-label="Sonraki stadyum" onClick={()=>venueChange(1)}><ChevronRight/></button>
  </div>}
  {!menu&&<div className={s.score}>
   <div className={s.player}><ProfileAvatar small photo={account?.avatar}/><strong>{names[1]}</strong><b>{score(board,1)}</b></div>
   <small>{golden?'ALTIN SORU':'TUR '+round+' / '+rounds}</small>
   <div className={s.player}><span className={s.rival}>{bot?<Bot size={23}/>:<UserRound size={20}/>}</span><strong>{names[2]}</strong><b>{score(board,2)}</b></div>
  </div>}
  {!menu&&<div className={s.ribbon}>
   <span>{day?'Günün Sahası':bot?levels[level].label:'Düello'}</span>
   <div aria-label="İlk doğru cevaplar">{Array.from({length:rounds},(_,i)=><i key={i} style={{background:colors[trail[i]]||(trail[i]===0?'#9b9b9b':undefined)}} data-active={i===round-1}/>)}</div>
   <span>Seri {series.join('–')}</span>
  </div>}
  <div className={s.stadium}>
  <div className={s.stands} aria-hidden="true"><span/>{venue>=3?ground.club.toLocaleUpperCase("tr-TR"):"90+ UZAT"}<span/></div>
  <div className={s.pitch} data-motion={motion} aria-label="Futbol sahası"
   onPointerMove={e=>{if(drag.current!==null)setHover(dragged(e))}}
   onPointerCancel={()=>{drag.current=null;setHover(-1)}}
   onPointerUp={e=>{
    const i=dragged(e)
    if(i>=0&&drag.current!==null&&choosing&&!cpu)aim(i,drag.current)
    drag.current=null;setHover(-1)
   }}>
   <svg viewBox="0 0 500 300" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="white" strokeWidth="2">
    <path d="M250 0V300 M0 51H95V249H0 M0 107H36V193H0 M500 51H405V249H500 M500 107H464V193H500"/>
    <circle cx="250" cy="150" r="57"/><circle cx="250" cy="150" r="4" fill="white"/>
    <path d="M95 108Q137 150 95 192 M405 108Q363 150 405 192"/>
   </svg>
   {board.map((owner,i)=>{
    const Icon=icons[map[i]]||Shield
    const pick=choices.includes(i)&&!cpu
    const selected=target===i
    const source=choosing&&!cpu&&Array.from(edges.values()).some(list=>list.includes(i))
    const won=selected&&phase==='review'&&owner!==old
    return <button key={i} disabled={!pick&&!source} onClick={()=>{if(pick)aim(i)}}
     onPointerDown={e=>{
      if(!source||!e.isPrimary||e.button!==0)return
      drag.current=i
      e.currentTarget.setPointerCapture(e.pointerId)
     }}
     aria-label={zones[i]+', '+(initial[i]?'Zor soru':kinds[map[i]])+', '+(names[owner]||'boş')+(pick?owner?', hücum et':', seç':source?', sürükle':'')}
     data-home={initial[i]} data-tile={i} data-source={source} data-team={owner} data-pick={pick?side:0} data-selected={selected||hover===i}
     data-sweep={won?direction:0}>
     <span className={s.paint}/>
     {!initial[i]&&!owner&&!pick&&!selected&&<Icon className={s.symbol} aria-hidden="true" size={17}/>}
     {pick&&!initial[i]&&<Icon className={s.badge} aria-hidden="true" size={14}/>}
     {unlocked[0]&&owner===1&&!initial[i]&&!pick&&<Star size={12} fill="currentColor" className={s.badge}/>}
     {selected&&phase==='review'&&goal&&captured&&<strong className={s.goalText}>GOL!</strong>}
     {initial[i]?<Goal right={i===9}/>:owner&&!pick&&(!selected||phase==='review')?<Flag/>:null}
     {pick||selected&&phase!=='review'?<span className={s.marker}>{selected?'◎':owner?'⚔':'+'}</span>:null}
     {won&&!goal&&<span className={s.reward} aria-hidden="true">+1</span>}

    </button>
   })}
   {chart&&chart[0]!==null&&chart[1]!==null&&<svg viewBox="0 0 500 300" preserveAspectRatio="none" className={s.arrow} aria-hidden="true">
    <defs><marker id="tip" viewBox="0 0 12 12" markerWidth="3.5" markerHeight="3.5" refX="10" refY="6" orient="auto"><path d="M0 0L12 6L0 12L3 6Z" fill={colors[side]}/></marker></defs>
    <path d={'M'+((chart[0]%5+.5)*100)+' '+((Math.floor(chart[0]/5)+.5)*100)+' l'+((chart[1]%5-chart[0]%5)*72)+' '+((Math.floor(chart[1]/5)-Math.floor(chart[0]/5))*72)} strokeWidth="6" stroke={colors[side]} markerEnd="url(#tip)"/>
   </svg>}
   {phase==='review'&&first&&target>=0&&board[target]!==old&&<Strike target={target} direction={direction} team={first}/>}
  </div>
  {venue===1&&<div className={s.flurries} aria-hidden="true"/>}
  {champ&&<div className={s.confetti} aria-hidden="true">{Array.from({length:26},(_,i)=><i key={i} style={{left:(i*37)%99+'%',animationDelay:(i%7)*.097+.5+'s',background:i%3?colors[champ]:'#fff'}}/>)}</div>}
  </div>
  {(menu||choosing)&&<div className={s.legend}>{icons.map((Icon,i)=><span key={i}><Icon size={14}/>{['Harfler','İstatistik','Rota'][i]}</span>)}</div>}
  {menu&&<PitchShop key={venue} venue={venue} select={i=>venueChange(i-venue)} panel={panel} open={open} store={store}/>}
  {menu?<div className={s.setup} hidden={panel>=0}>
   <div className={s.modes}>
    <button aria-pressed={!daily} onClick={()=>setDaily(false)}>Serbest maç</button>
    <button aria-pressed={daily} onClick={()=>setDaily(true)}><CalendarDays size={16}/> Günün Sahası</button>
   </div>
   {daily?<div className={s.daily}>
    <b>{dailyResult?'İlk sonuç · '+dailyResult:'Bugün herkese aynı saha'}</b>
    <small>Pro bot · İlk sonuç bu cihazda saklanır. Lig puanı vermez.</small>
   </div>:<div aria-label="Bot zorluğu" className={s.levels}>{levels.map((l,i)=><button key={l.label} aria-pressed={level===i} onClick={()=>{setLevel(i);audio.unlock(sound);audio.play('select')}}>{l.label}</button>)}</div>}
   <button className={action} onClick={()=>begin(true)}>{daily?dailyResult?'Tekrar dene':'Günün maçına başla':'Bota karşı oyna'}</button>
   {!daily&&<button className={s.secondary} onClick={()=>begin(false)}><Users size={17}/> Aynı cihazda iki kişi</button>}
   <button className={s.collection} aria-expanded={showHelp} onClick={()=>setShowHelp(!showHelp)}><HelpCircle size={18}/> Nasıl oynanır? <span>{showHelp?'−':'+'}</span></button>
   {showHelp&&<ol className={s.tips}>
    <li>Kalenden komşu bir kareye sürükle veya + üzerine dokun. Simgeler soru türünü gösterir.</li>
    <li>İlk doğruyu veren, kendi kalesine bağlıysa bölgeyi alır. Ulaşamıyorsa rakibin atağını keser.</li>
    <li>⚔ ile rakip alanına saldır. Kaleye komşu olunca zor soruyu ilk sen bil ve maçı bitir.</li>
    <li>15 turda kale düşmezse bölge sayısı belirler. Eşitlikte altın soru oynanır.</li>
   </ol>}
   <button className={s.collection} aria-expanded={showAwards} onClick={()=>setShowAwards(!showAwards)}><Trophy size={18}/> Saha ödülleri <span>{unlocked.filter(Boolean).length}/4 {showAwards?'−':'+'}</span></button>
   {showAwards&&<div className={s.prizes}>
    <strong>{book.wins} galibiyet · En iyi seri {book.best}</strong>
    {milestones.map((m,i)=><div key={m.name}><Star size={18} fill={unlocked[i]?'currentColor':'none'}/><span>{m.prize}<small>{['Botu yen','Kaleyi fethet','Üst üste kazan','Efsane botu yen'][i]}</small></span><b>{unlocked[i]?'Açıldı':m.count+' / '+m.needed}</b></div>)}
    <small>Bot maçlarında kazanılır. Bu cihazda saklanır ve otomatik uygulanır.</small>
   </div>}
  </div>:<div aria-live="polite" className="text-center">
   {choosing&&<>
    <h2 style={{color:colors[side]}}>{cpu?'Bot bölge seçiyor…':bot?'Sıra sende':names[side]+' seçiyor'}</h2>
    {threat&&!cpu&&<b className={s.alarm}><Shield size={16}/> Kalen tehlikede! Rakibin yolunu kes.</b>}
    {!cpu&&<p>{canStrike?'⚔ Rakip kaleye saldırabilirsin. İlk sen bilirsen maç senin!':round===1?'Komşu bir + seç. Rakip kaleyi alırsan maç senin!':'Komşu alanı seç. + boş alan, ⚔ rakip alanı.'}</p>}
   </>}
   {(phase==='aim'||phase==='quiz')&&<h2 className={s.kind}>{golden?'Altın soru':goal?(bot&&cpu?'Kaleni savun!':label+' · Kale hücumu'):kinds[q?.kind??1]+' · '+label}</h2>}
   {phase==='aim'&&<p>{golden?'İlk doğru maçı kazanır!':goal?'Zor soru · Kale düşerse maç biter!':old?'İlk doğruyla bölgeyi al ya da savun.':'İlk doğruyla ilerle ya da rakibi durdur.'}</p>}
   {phase==='review'&&q&&<>
    {!champ&&<><h2 style={{color:first?colors[first]:'#ff6677'}}>{outcome}</h2>
    <p>{q.detail}</p></>}
    {champ&&<div className={s.summary}>
     <div className={s.victory} style={{color:colors[champ]}}><Trophy size={28}/><h2>{bot&&champ===1?'Maçı kazandın!':names[champ]+' kazandı!'}</h2></div>
     <small>{reason} · {round} tur</small>
     <div>Son cevap <b>{q.detail}</b></div>
     <div>İlk doğru <b>{stats[0]} – {stats[1]}</b></div>

     {day&&<button className={s.secondary} onClick={challenge}><Share2 size={16}/>{shared||'Arkadaşına meydan oku'}</button>}
     {bot&&!day&&<div>Galibiyet serisi <b>{book.streak}</b></div>}
     {bonus&&<strong>{bonus}</strong>}
     {earned.map(name=><strong key={name}>★ {name} açıldı!</strong>)}
     <section><PosterShare svg={pitchPoster(board,names,champ,reason,(venue>=3?ground.club+" · ":"")+ground.name,round)}/></section>
    </div>}
    <button disabled={celebrating} className={action+' mt-3 disabled:opacity-50'} onClick={()=>champ?begin(bot,true):advance()}>{champ?day?'Tekrar dene':'Rövanş':round>=rounds?'Altın soruya geç':'Sonraki tur →'}</button>
   </>}
  </div>}
  {phase==='quiz'&&q&&<Quiz level={difficulty} audio={audio} seed={day?day+':bot:'+round:''} key={round} q={q} bot={bot} done={finish}/>}
 </section>
}