"use client";
import {useEffect,useRef,useState} from 'react';
import {supabase} from '@/lib/supabase';
import {gameError,roomAction,type RoomState} from '@/lib/game';
import GameIcon from './GameIcon';
import DifficultyPicker,{type GameDifficulty} from './DifficultyPicker';
import HowToPlay from './HowToPlay';
const games=[['clubs','İki Kulüp, Bir İsim'],['anagram','Karışık Harfler'],['career','Kariyer Rotası'],['more_less','Hangisi Daha Fazla?']] as const;
type Kind=typeof games[number][0];
interface LeagueRoom {code:string;host:string;kind:Kind;difficulty:string;mine:boolean;available:boolean;status:string}
export default function LeagueRooms({code,onEnter}:{code:string;onEnter:(room:RoomState)=>void}) {
 const [rooms,setRooms]=useState<LeagueRoom[]>([]),[kind,setKind]=useState<Kind>('clubs'),[difficulty,setDifficulty]=useState<GameDifficulty>('easy');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const pending=useRef(false);
 useEffect(()=>{let alive=true;let timer:ReturnType<typeof setTimeout>;
  async function refresh(){const {data,error}=await supabase.rpc('game_group_room',{p_group:code});if(!alive)return;
   if(error)setError(gameError(error));else{setRooms(data.rooms);setError('');}setLoading(false);
   timer=setTimeout(()=>{void refresh();},5000);
  }void refresh();return()=>{alive=false;clearTimeout(timer);};
 },[code]);
 async function enter(room?:LeagueRoom){if(pending.current)return;pending.current=true;setBusy(true);setError('');
  try {if(room){onEnter(await roomAction('join',room.code));}else{
   const sent=performance.now();const {data,error}=await supabase.rpc('game_group_room',{p_action:'create',p_group:code,p_kind:kind,p_difficulty:difficulty});
   if(error)throw error;onEnter({...data,timing:{sent,received:performance.now()}});
  }}catch(e){setError(gameError(e as Error));}finally{pending.current=false;setBusy(false);}
 }
 return <section className="rounded-2xl border border-neon-cyan/30 bg-neon-cyan/5 p-4 sm:p-5 space-y-4" aria-label="Lig maç odaları">
  <div><h3 className="text-lg font-bold">Lig maçı oyna</h3><p className="text-sm text-zinc-400 mt-1">Oda aç; lig arkadaşın listeden katılır.</p></div>
  <div className="grid grid-cols-2 gap-2">{games.map(([id,label])=><button disabled={busy} key={id} aria-pressed={kind===id} onClick={()=>setKind(id)} className={`flex items-center gap-2 rounded-xl border p-3 text-left text-sm ${kind===id?'border-neon-green bg-neon-green/10':'border-pitch-border bg-pitch-dark'}`}><GameIcon kind={id} selected={kind===id}/>{label}</button>)}</div>
  {kind==='anagram'&&<DifficultyPicker value={difficulty} onChange={setDifficulty}/>}
  <HowToPlay kind={kind} mode="friends"/>
  <button disabled={busy||loading} onClick={()=>void enter()} className="rounded-xl bg-neon-green px-5 py-3 text-black font-bold disabled:opacity-40">{busy?'Odaya giriliyor…':'Lig maçı için oda aç'}</button>
  <div className="space-y-2"><h4 className="text-sm font-bold">Lig odaları</h4>{loading?<p className="text-sm text-zinc-400">Odalar yükleniyor…</p>:!rooms.length?<p className="text-sm text-zinc-400">Henüz açık oda yok. İlk odayı sen aç.</p>:rooms.map(r=><div key={r.code} className="flex items-center justify-between gap-3 rounded-xl bg-pitch-dark p-3"><div className="min-w-0"><p className="font-bold break-words">@{r.host}</p><p className="text-xs text-zinc-400">{games.find(g=>g[0]===r.kind)?.[1]} · {r.available?'Rakip bekliyor':r.status==='finished'?'Maç bitti':'İki oyuncu odada'}</p></div><button disabled={busy||(!r.mine&&!r.available)} onClick={()=>void enter(r)} className="shrink-0 rounded-lg border border-neon-cyan/40 px-3 py-2 text-sm text-neon-cyan disabled:opacity-40">{r.mine?'Odama dön':r.available?'Katıl':'Dolu'}</button></div>)}</div>
  <p className="text-xs text-zinc-400">Odalar 5 saniyede yenilenir. Bu lig odalarında galibiyet 100, beraberlik 50 lig puanı. Maç sınırı yok; günlük yarışlar da haftalık toplama eklenir.</p>
  {error&&<p role="alert" className="text-neon-red text-sm">{error}</p>}
 </section>;
}
