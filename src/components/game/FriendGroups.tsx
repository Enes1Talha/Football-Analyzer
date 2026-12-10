"use client";
import {useEffect,useRef,useState} from 'react';
import LeagueRooms from './LeagueRooms';
import type {RoomState} from '@/lib/game';
import {supabase} from '@/lib/supabase';
const games=[['clubs','İki Kulüp'],['anagram','Karışık Harfler'],['career','Kariyer Rotası'],['more_less','Hangisi Daha Fazla?']] as const;
type Game=typeof games[number][0];
interface Group {code:string;name:string}
interface Board {breakdown?:Partial<Record<Game,Board>>;unified:boolean;groups:Group[];code:string;name:string;weekStart:string;weekEnd:string;board:{id:string;username:string;rank:number;points:number;played:number;wins:number;losses:number;draws?:number;daily_points?:number;daily_played?:number;match_points?:number;win_rate?:number}[]}
const button='rounded-lg bg-neon-green px-4 py-3 font-bold text-black disabled:opacity-40';
const input='w-full rounded-lg border border-pitch-border bg-pitch-dark p-3';
export default function FriendGroups({userId,onEnter}:{userId:string;onEnter:(room:RoomState)=>void}){
 const [groups,setGroups]=useState<Group[]>([]),[code,setCode]=useState(''),[invite,setInvite]=useState(''),[name,setName]=useState(''),[previous,setPrevious]=useState(false),[board,setBoard]=useState<Board|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const request=useRef(0);
 const [section,setSection]=useState<'board'|'rooms'>('board');
 async function loadBoard(groupCode:string):Promise<Board>{
  const result=await supabase.rpc('game_league',{p_action:'board',p_code:groupCode,p_kind:'all',p_previous:previous});
  if(result.error)throw result.error;
  const base=result.data as Board;
  const parts=await Promise.all(games.map(async([game])=>{
   if(!base.unified&&game==='clubs')return [game,base] as const;
   const part=await supabase.rpc('game_league',{p_action:'board',p_code:groupCode,p_kind:base.unified?game:'daily',p_game:game,p_previous:previous});
   if(part.error)throw part.error;
   return [game,part.data as Board] as const;
  }));
  const breakdown=Object.fromEntries(parts);
  if(base.unified)return {...base,breakdown};
  // Keep the old daily scores unchanged; show their four-game total together.
  const rows=base.board.map(player=>{
   const entries=parts.map(([,part])=>part.board.find(row=>row.id===player.id));
   const points=entries.reduce((sum,row)=>sum+(row?.points??0),0);
   return {...player,points,daily_points:points,daily_played:entries.reduce((sum,row)=>sum+(row?.played??0),0)};
  }).sort((a,b)=>b.points-a.points||a.username.localeCompare(b.username,'tr'));
  let rank=0;
  return {...base,breakdown,board:rows.map((row,index)=>{if(index===0||row.points!==rows[index-1].points)rank=index+1;return {...row,rank};})};
 }
 useEffect(()=>{const shared=new URLSearchParams(location.search).get('group');if(shared)setInvite(shared.toUpperCase());let active=true;
  void supabase.rpc('game_group').then(({data,error})=>{if(!active)return;if(error)setError(error.message);else{setGroups(data.groups);if(data.groups.length)setCode(data.groups.some((g:Group)=>g.code===shared?.toUpperCase())?shared!.toUpperCase():data.groups[0].code);}});return()=>{active=false;};},[]);
 useEffect(()=>{if(!code){setBoard(null);return;}let active=true;
  async function refresh(){const id=++request.current;try{const data=await loadBoard(code);if(!active||id!==request.current)return;setBoard(data);setGroups(data.groups);setError('');}catch(e){if(active&&id===request.current)setError((e as Error).message);}}
  setBoard(null);void refresh();const timer=setInterval(()=>{if(document.visibilityState==='visible')void refresh();},30000);
  return()=>{active=false;clearInterval(timer);};
 },[code,previous]);
 async function act(action:'create'|'join'){setBusy(true);setError('');try{const result=await supabase.rpc('game_league',{p_action:action,p_code:invite,p_value:name,p_kind:'all',p_previous:previous});if(result.error)throw result.error;setGroups(result.data.groups);setCode(result.data.code);setBoard(await loadBoard(result.data.code));setName('');setInvite('');}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 return <section className="card-glow p-5 space-y-5">
  <div><h2 className="text-xl font-bold">Arkadaş ligi</h2><p className="mt-2 text-sm text-zinc-400">Grubunu kur, kodu arkadaşlarına gönder. Her pazartesi yeni hafta başlar; geçen haftanın tablosu da burada kalır.</p></div>
  <details open={!groups.length || !!invite}><summary className="cursor-pointer text-sm text-zinc-400 mb-3">＋ Lig kur / Kodla katıl</summary><div className="grid sm:grid-cols-2 gap-4"><form className="space-y-2" onSubmit={e=>{e.preventDefault();void act('create');}}><label htmlFor="group-name" className="text-sm">Yeni grup</label><input id="group-name" className={input} minLength={3} maxLength={32} required value={name} onChange={e=>setName(e.target.value)} placeholder="Örn. Halı Saha Ekibi"/><button className={button} disabled={busy}>Grup kur</button></form><form className="space-y-2" onSubmit={e=>{e.preventDefault();void act('join');}}><label htmlFor="group-invite" className="text-sm">Grup koduyla katıl</label><input id="group-invite" className={`${input} uppercase`} maxLength={8} pattern="[A-Za-z0-9]{8}" required value={invite} onChange={e=>setInvite(e.target.value.toUpperCase())} placeholder="8 karakterlik kod"/><button className={button} disabled={busy}>Gruba katıl</button></form></div></details>
  {!!groups.length&&<><div className="rounded-xl border border-neon-green/40 bg-neon-green/5 p-4"><p className="text-xs text-neon-cyan">🏆 AKTİF LİGİN</p><h3 className="text-xl font-bold mt-1">{groups.find(g=>g.code===code)?.name}</h3></div><label htmlFor="selected-group" className="block text-sm">Lig değiştir</label><select id="selected-group" className={input} value={code} onChange={e=>setCode(e.target.value)}>{groups.map(g=><option key={g.code} value={g.code}>{g.name}</option>)}</select><div className="flex flex-wrap gap-3 items-center"><span className="font-mono text-neon-cyan">Grup kodu: {code}</span><button className="text-sm text-neon-cyan" onClick={async()=>{try{await navigator.clipboard.writeText(`${location.origin}/oyna?group=${code}`);setNotice('Davet bağlantısı kopyalandı.');}catch{setNotice('Kodu ekrandan kopyalayabilirsin.');}}}>Davet bağlantısını kopyala</button></div>
   <div className="flex gap-3"><button aria-pressed={section==='rooms'} className={section==='rooms'?button:'rounded-lg border border-neon-cyan/40 px-4 py-3 text-neon-cyan'} onClick={()=>setSection('rooms')}>⚽ Lig maçı oyna</button><button aria-pressed={section==='board'} className={section==='board'?button:'rounded-lg border border-neon-cyan/40 px-4 py-3 text-neon-cyan'} onClick={()=>setSection('board')}>🏆 Sıralama</button></div>
   {section==='rooms'&&<LeagueRooms key={code} code={code} onEnter={onEnter}/>}
   {section==='board'&&<>

   <h3 className="text-lg font-bold">Lig sıralaması</h3>
   <a href="/oyna?daily=1" className="inline-block text-sm text-neon-cyan">Günlük yarışa git →</a>
   <div className="flex gap-4 text-sm"><button aria-pressed={!previous} className={!previous?'text-neon-cyan':'text-zinc-400'} onClick={()=>setPrevious(false)}>Bu hafta</button><button aria-pressed={previous} className={previous?'text-neon-cyan':'text-zinc-400'} onClick={()=>setPrevious(true)}>Geçen hafta</button></div>
   {board?<>{board.board.filter(p=>p.id===userId).map(p=><div key={p.id} className="rounded-xl border border-neon-green/40 p-4"><p className="text-xs text-zinc-400">{previous?'Geçen haftaki yerin':'Bu haftaki yerin'}</p><p className="text-neon-green text-xl font-bold">#{p.rank} · {p.points} puan</p></div>)}<p className="text-xs text-zinc-400">{board.weekStart} – {board.weekEnd} · Türkiye saati · 30 saniyede yenilenir</p>
    {<div className="space-y-2">{board.board.map(p=><details key={p.id} className={`rounded-xl border p-3 ${p.id===userId?'border-neon-green/40 bg-neon-green/5':'border-pitch-border bg-pitch-dark'}`}><summary className="cursor-pointer flex items-center gap-3"><span className="text-zinc-400 w-7 shrink-0">#{p.rank}</span><span className="min-w-0 flex-1 break-words font-bold">@{p.username}</span><span className="shrink-0 text-right"><strong className="text-neon-green text-xl">{p.points}</strong><span className="block text-xs text-zinc-400">Lig puanı · Detay ▾</span></span></summary><div className="mt-3 border-t border-pitch-border pt-3 text-sm text-zinc-400 space-y-2"><p>Günlük yarış: <strong className="text-white">{p.daily_points} puan</strong> · {p.daily_played} oyun</p>{board.unified&&<><p>Lig maçları: <strong className="text-white">{p.match_points} puan</strong> · {p.played} maç</p><p>{p.wins} galibiyet · {p.draws} beraberlik · {p.losses} mağlubiyet</p><p>Kazanma oranı: %{p.win_rate}</p></>}<div className="pt-2 space-y-2" aria-label="Oyunlara göre puanlar">{games.map(([game,label])=>{const detail=board.breakdown?.[game]?.board.find(row=>row.id===p.id);return <div key={game} className="flex justify-between gap-3"><span>{label}</span><strong className="text-white">{detail?.points??0} puan</strong></div>;})}</div></div></details>)}</div>}

    <p className="text-xs text-zinc-500">{board.unified?'Lig puanı = günlük yarış puanları + maç galibiyetleri × 100 + beraberlikler × 50. Mağlubiyet 0 puan. Günde veya aynı rakibe karşı oynanan puanlı maç sayısında sınır yok; aynı arkadaşınla 10 maç oynarsan 10’u da sayılır. Kariyer ve İki Kulüp’te tur değil tamamlanan maç sayılır. Serbest antrenman lig puanı vermez.':'Bu haftanın lig toplamı dört günlük oyunun puanlarının toplamıdır. Doğru cevap en fazla 100 puan; Kariyer ipuçları puanı düşürür. Bu dönem eski günlük yarış kurallarıyla tamamlandı.'} Günlük yarışta her oyun için günde bir sonuç kaydedilir. Günlük sonuç için önce lige katılmalısın; yalnızca bu lig içinden açılan maçlar bu lige puan verir. Normal arkadaş odaları lig puanını etkilemez. Eşit puanlar aynı sırayı paylaşır.</p>
   </>:<p className="text-sm text-zinc-400">Tablo yükleniyor…</p>}</>}

  </>}
  {notice&&<p role="status" className="text-sm text-neon-cyan">{notice}</p>}{error&&<p role="alert" className="text-sm text-neon-yellow">{error}</p>}
 </section>;
}
