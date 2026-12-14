"use client";
import {playEffect} from './Effects';
import {DiscoveryBadge} from "./Social";
import AnagramLetters from './AnagramLetters';
import {useCallback,useEffect,useRef,useState} from 'react';
import {supabase} from '@/lib/supabase';
import CareerPlayerPicker from './CareerPlayerPicker';
import CareerRoute from './CareerRoute';
import AnagramSuggestions from './AnagramSuggestions';
import AnswerFeedback from './AnswerFeedback';
import HowToPlay from './HowToPlay';
import type {CareerStage} from '@/lib/career';
const games={clubs:'İki Kulüp, Bir İsim',anagram:'Karışık Harfler',career:'Kariyer Rotası',more_less:'Hangisi Daha Fazla?'};
type Kind=keyof typeof games;
type Question={puzzle?:string;word?:string;playerName?:string;stages?:CareerStage[];total?:number;prompt?:string;playerA?:string;playerB?:string;valueA?:number;valueB?:number;unit?:string;correctAnswer?:string;source?:string;period?:string};
interface DailyState {day:string;started:boolean;completed:boolean;points:number;correct?:boolean;teams?:string[];answers?:{id:string;name:string}[];question?:Question;availablePoints?:number;endsAt?:number;serverMs:number}
interface Row {username:string;points:number;played:number;rank:number;me:boolean}
interface Board {from:string;until:string;rows:Row[];me:Row|null;participants:number}
const button='rounded-lg bg-neon-green px-5 py-3 font-bold text-black disabled:opacity-40';
export default function DailyChallenge({onLogin}:{onLogin:()=>void}) {
 const [kind,setKind]=useState<Kind>('clubs');
 const [period,setPeriod]=useState('week');
 const [daily,setDaily]=useState<DailyState|null>(null),[board,setBoard]=useState<Board|null>(null);
 const [logged,setLogged]=useState<boolean|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[boardError,setBoardError]=useState(''),[selected,setSelected]=useState(''),[query,setQuery]=useState('');
 const [seconds,setSeconds]=useState(0),[notice,setNotice]=useState('');
 const version=useRef(0),boardVersion=useRef(0),mutating=useRef(false),clock=useRef({server:0,local:0});
 const accept=useCallback((next:DailyState)=>{clock.current={server:next.serverMs,local:performance.now()};setDaily(next);setSeconds(Math.max(0,Math.ceil(((next.endsAt||0)-next.serverMs)/1000)));},[]);
 const loadBoard=useCallback(async()=>{
  const request=++boardVersion.current;
  try{const result=await supabase.rpc('game_solo_board',{p_kind:kind,p_period:period});if(request!==boardVersion.current)return;if(result.error)throw result.error;setBoard(result.data);setBoardError('');}
  catch(e){if(request===boardVersion.current)setBoardError((e as Error).message);}
 },[kind,period]);
 const load=useCallback(async()=>{
  if(mutating.current)return;
  const request=++version.current;
  try{const session=await supabase.auth.getSession();if(request!==version.current)return;setLogged(!!session.data.session);
   if(!session.data.session){setDaily(null);setBoard(null);return;}
   const result=await supabase.rpc('game_solo_daily',{p_kind:kind});if(request!==version.current)return;if(result.error)throw result.error;accept(result.data);setError('');
  }catch(e){if(request===version.current)setError((e as Error).message);}
 },[kind,accept]);
 useEffect(()=>{setDaily(null);setSelected('');setQuery('');setError('');void load();
  const timer=setInterval(()=>{if(document.visibilityState==='visible')void load();},30000);
  const listener=()=>{if(document.visibilityState==='visible')void load();};document.addEventListener('visibilitychange',listener);
  return()=>{version.current++;clearInterval(timer);document.removeEventListener('visibilitychange',listener);};},[load]);
 useEffect(()=>{setBoard(null);if(logged)void loadBoard();const timer=setInterval(()=>{if(logged&&document.visibilityState==='visible')void loadBoard();},30000);return()=>{boardVersion.current++;clearInterval(timer);};},[logged,loadBoard]);
 useEffect(()=>{setSelected('');setQuery('');setNotice('');},[daily?.day]);
 useEffect(()=>{
  if(!daily?.endsAt||daily.completed)return;
  let refreshed=false;
  const tick=()=>{const remaining=Math.max(0,Math.ceil((daily.endsAt!-clock.current.server-(performance.now()-clock.current.local))/1000));setSeconds(remaining);if(!remaining&&!refreshed){refreshed=true;void load();void loadBoard();}};
  const timer=setInterval(tick,100);return()=>clearInterval(timer);
 },[daily,load,loadBoard]);
 async function act(action:string,answer=selected){if(!daily||mutating.current)return;mutating.current=true;setBusy(true);setError('');++version.current;
  try{const result=await supabase.rpc('game_solo_daily',{p_kind:kind,p_action:action,p_day:daily.day,p_answer:answer});if(result.error)throw result.error;if(action==='answer'&&result.data.completed)playEffect((result.data.correct??result.data.points>0)?'good':'bad');accept(result.data);setSelected('');setQuery('');await loadBoard();}
  catch(e){setError((e as Error).message);}finally{mutating.current=false;setBusy(false);}
 }
 const q=daily?.question;
 const correct=daily?.correct??daily?.points===100;
 const locked=busy||(kind==='anagram'&&seconds===0);
 return <section className="card-glow p-5 sm:p-6 space-y-5">
  <div><h2 className="text-2xl font-bold">Günün yarışı</h2><p className="mt-1 text-sm text-zinc-400">Herkese aynı soru · Her oyunda günde bir hak</p></div>
  <div aria-label="Günlük yarış oyunu" className="grid grid-cols-2 gap-2">{Object.entries(games).map(([id,label])=><button key={id} disabled={busy} aria-pressed={kind===id} onClick={()=>setKind(id as Kind)} className={`rounded-lg border p-3 text-sm ${kind===id?'border-neon-green text-neon-green':'border-pitch-border text-zinc-400'}`}>{label}</button>)}</div>
  {!daily?.started&&<HowToPlay kind={kind} mode="daily"/>}
  {logged===null&&<p>Oturum kontrol ediliyor…</p>}
  {logged===false&&<><p className="text-sm text-zinc-400">Sonuçların hesabında saklanır ve diğer cihazında da görünür.</p><button className={button} onClick={onLogin}>Giriş yap / Hesap oluştur</button></>}
  {logged&& !daily&&!error&&<p role="status">Günlük yarış yükleniyor…</p>}
  {daily&&<>
   <p className="text-sm text-zinc-400">{daily.day} · Türkiye saati · {games[kind]}</p>
   <p className="text-sm">{kind==='career'?'İlk iki kulüp açık: 100 puan. Her ipucu 20 düşürür; tüm rota açıldığında 0 puan. Son cevabını bir kez kilitleyebilirsin.':kind==='anagram'?'Başlatınca 20 saniyen var. Bir cevap hakkı: doğru 100, yanlış veya süre aşımı 0 puan.':'Bir cevap hakkı: doğru 100, yanlış veya pas 0 puan. Süre sınırı yok.'}</p>
   {!daily.started&&<button className={`${button} w-full`} disabled={busy} onClick={()=>void act('start')}>{kind==='anagram'?'Hazırım · 20 saniyeyi başlat':'Bugünün sorusunu aç'}</button>}
   {daily.started&&<>
    {kind==='clubs'&&<div className="rounded-xl border border-neon-green/30 p-5 text-center text-xl font-bold">{daily.teams?.join(' × ')}</div>}
    {kind==='anagram'&&<div className="text-center space-y-3"><p className="text-neon-cyan" role="timer">{daily.completed?'Tur tamamlandı':`${seconds} saniye`}</p><AnagramLetters puzzle={q?.puzzle}/></div>}
    {kind==='career'&&q?.stages&&<><CareerRoute stages={q.stages} total={q.total||q.stages.length}/>{!daily.completed&&<p className="text-neon-green font-bold">Şimdi bilirsen +{daily.availablePoints} puan</p>}</>}
    {kind==='more_less'&&q&&<><p className="text-xs text-neon-cyan">{q.period}</p><h3 className="text-xl font-bold">{q.prompt}</h3><div className="grid grid-cols-2 gap-3">{(['A','B','equal'] as const).map(value=><button key={value} disabled={busy||daily.completed} aria-pressed={selected===value} onClick={()=>setSelected(value)} className={`rounded-xl border p-4 ${value==='equal'?'col-span-2':''} ${daily.completed&&q.correctAnswer===value?'border-neon-green text-neon-green':selected===value?'border-neon-cyan':'border-pitch-border'}`}>{value==='A'?q.playerA:value==='B'?q.playerB:'Eşit'}{daily.completed&&value!=='equal'&&<strong className="block mt-2">{value==='A'?q.valueA:q.valueB} {q.unit}</strong>}</button>)}</div></>}
    {!daily.completed&&<>
     {(kind==='clubs'||kind==='career')&&<CareerPlayerPicker key={`${kind}-${daily.day}`} id="daily-player" disabled={busy} confirmSelection onEdit={()=>setSelected('')} onSelect={setSelected}/>}
     {kind==='anagram'&&<div className="space-y-3"><label htmlFor="daily-anagram">Futbolcu adı</label><input id="daily-anagram" className="w-full rounded-lg border border-pitch-border bg-pitch-dark p-3" value={query} disabled={locked} autoComplete="off" onChange={e=>{setQuery(e.target.value);setSelected('');}}/>{!selected&&<AnagramSuggestions query={query} disabled={locked} onSelect={value=>{setQuery(value);setSelected(value);}}/>}{query.trim()&&!selected&&<button disabled={locked} onClick={()=>setSelected(query.trim())} className="text-neon-cyan text-sm">Yazdığım cevabı seç</button>}</div>}
     {selected&&selected!=='__pass__'&&<div className="rounded-lg border border-neon-cyan/30 p-4 space-y-3"><p className="text-sm">Onayladığında bugünkü hakkın kullanılır. Sonradan değiştiremezsin.</p><button className={button} disabled={locked} onClick={()=>void act('answer')}>Cevabımı kilitle</button><button disabled={busy} className="ml-4 text-sm" onClick={()=>setSelected('')}>Vazgeç</button></div>}
     {kind==='career'&&q?.stages&&q.total&&q.stages.length<q.total&&<button className="rounded-lg border border-pitch-border p-3" disabled={busy} onClick={()=>void act('hint')}>Sonraki kulübü aç · {q.stages.length+1===q.total?0:Math.max(0,(daily.availablePoints||0)-20)} puana düşer</button>}
     <button className="block text-sm text-zinc-400" disabled={locked} onClick={()=>setSelected('__pass__')}>Pas geçmek istiyorum</button>
     {selected==='__pass__'&&<div className="space-y-2"><p>Bugünü 0 puanla tamamlamak istiyor musun?</p><button className={button} disabled={locked} onClick={()=>void act('pass')}>Pas geç · Cevabı gör</button></div>}
    </>}
    {daily.completed&&<div className="space-y-3">{kind==='clubs'&&correct&&<DiscoveryBadge event={'daily/'+daily.day}/>}{correct?<h3 className="text-xl font-bold text-neon-green">Doğru cevap! +{daily.points} puan</h3>:<AnswerFeedback title="Günlük yarış tamamlandı · 0 puan" message="Bugünkü hakkın kullanıldı. Yarın yeni bir soruyla tekrar deneyebilirsin."/>}<p>{kind==='clubs'?daily.answers?.map(p=>p.name).join(' · '):kind==='more_less'?`Doğru cevap: ${q?.correctAnswer==='A'?q.playerA:q?.correctAnswer==='B'?q.playerB:'Eşit'}`:q?.playerName}</p>{q?.source&&<a href={q.source} target="_blank" rel="noreferrer" className="block text-sm text-zinc-400 underline">Cevabın kaynağı</a>}<p className="text-sm text-zinc-400">Sonucun kaydedildi. Tekrar açmak yeni puan kazandırmaz.</p><button className="text-neon-cyan text-sm" onClick={async()=>{try{await navigator.clipboard.writeText(`UZAT · ${daily.day} · ${games[kind]}\n${daily.points}/100 puan. Sen kaç alacaksın? ${location.origin}/oyna?daily=1`);setNotice('Sonucun kopyalandı.');}catch{setNotice('Sonuç kopyalanamadı.');}}}>Sonucumu paylaşmak için kopyala</button></div>}
   </>}
  </>}
  {logged&&<div className="border-t border-pitch-border pt-5 space-y-4"><h3 className="text-xl font-bold">{games[kind]} · Sıralama</h3><div className="flex flex-wrap gap-2">{[['day','Bugün'],['week','Bu hafta'],['previous','Geçen hafta']].map(([id,label])=><button key={id} aria-pressed={period===id} onClick={()=>setPeriod(id)} className={`rounded-lg border px-4 py-2 text-sm ${period===id?'border-neon-green text-neon-green':'border-pitch-border'}`}>{label}</button>)}</div>
   {board&&<><p className="text-xs text-zinc-400">{board.from} – {board.until} · {board.participants} yarışmacı · 30 saniyede yenilenir</p>{board.me?<p className="rounded-lg border border-neon-green/30 p-3 text-neon-green">Sen: #{board.me.rank} · {board.me.points} puan · {board.me.played} gün</p>:<p className="text-sm text-zinc-400">Bu dönem için henüz tamamlanmış sonucun yok.</p>}{board.rows.length?<div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="text-zinc-400"><tr><th className="p-2">Sıra</th><th className="p-2">Oyuncu</th><th className="p-2">Gün</th><th className="p-2 text-right">Puan</th></tr></thead><tbody>{board.rows.map(row=><tr key={row.username} className={row.me?'bg-neon-green/10 text-neon-green':'border-t border-pitch-border'}><td className="p-2">#{row.rank}</td><td className="p-2 break-all">@{row.username}{row.me?' (Sen)':''}</td><td className="p-2">{row.played}</td><td className="p-2 text-right font-bold">{row.points}</td></tr>)}</tbody></table></div>:<p>Henüz sonuç yok. İlk yarışmacı sen ol!</p>}</>}
   {!board&&!boardError&&<p role="status">Sıralama yükleniyor…</p>}{boardError&&<p role="alert" className="text-neon-yellow">{boardError} <button onClick={()=>void loadBoard()}>Yenile</button></p>}
   <details className="text-xs text-zinc-500"><summary className="cursor-pointer">Sıralama kuralları</summary><p className="mt-2">İlk 100 gösterilir; kendi sıran ayrıca görünür. Eşit puanlar aynı sıradadır. Hafta pazartesi 00.00’da, günlük haklar her gece 00.00’da Türkiye saatine göre yenilenir. Arkadaş maçları ve seviyeler bu puanlardan etkilenmez.</p></details>
  </div>}
  {notice&&<p role="status" className="text-sm text-neon-cyan">{notice}</p>}{error&&<div role="alert" className="text-sm text-neon-yellow"><p>{error}</p><button onClick={()=>void load()}>Yenile</button><button className="ml-4" onClick={onLogin}>Hesabımı aç</button></div>}
 </section>;
}
