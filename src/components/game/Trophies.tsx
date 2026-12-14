'use client';
import {useState,useEffect} from 'react';
import {supabase} from '@/lib/supabase';
import {trophies,type Progress} from '@/lib/achievements';

export default function Trophies({small=false}:{small?:boolean}){
 const [stats,setStats]=useState<Progress>();
 useEffect(()=>{
  let live=true;
  const load=async()=>{
   if(document.hidden)return;
   const {data,error}=await supabase.rpc('game_achievements',{p_details:!small});
   if(live&&!error&&data)setStats(data);
  };
  const sync=()=>void load().catch(()=>{});
  sync();
  document.addEventListener('visibilitychange',sync);
  return ()=>{live=false;document.removeEventListener('visibilitychange',sync);};
 },[small]);
 if(!stats)return null;
 if(small)return stats.streak>0?<span className="shrink-0 rounded-full bg-orange-400/10 px-2 py-1 text-sm font-bold text-orange-300" aria-label={stats.streak+' günlük seri'}>🔥 {stats.streak}</span>:null;
 const items=trophies(stats);
 return <details className="rounded-xl border border-pitch-border bg-black/25 p-3">
  <summary className="cursor-pointer font-bold">🏆 Kupa dolabı · {items.filter(t=>t.earned).length}/6</summary>
  <p className="mt-3 text-sm">🔥 {stats.streak} günlük seri · Rekor {stats.best} gün</p>
  <p className="text-xs text-zinc-400">Serini sürdürmek için her gün bir günlük yarış tamamla.</p>
  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">{items.map(t=>
   <div key={t.label} className={'rounded-xl p-3 border text-sm '+(t.earned?'bg-neon-green/5 border-neon-green/40':'border-pitch-border text-zinc-400')}>
    <span aria-hidden className={'text-2xl '+(t.earned?'':'grayscale')}>{t.icon}</span>
    <p className="font-bold my-1">{t.label}</p>
    {t.earned?<span className="text-neon-green">✓ Kazandın</span>:t.value+' / '+t.target}
   </div>)}</div>
  {!!stats.titles.length&&<h4 className="font-bold mt-4">Lig şampiyonlukları · {stats.titles.length}</h4>}
  {stats.titles.map((t,i)=><p key={i} className="mt-2 text-sm">🏆 {t.name} · {t.week} haftası · {t.points} puan</p>)}
 </details>;
}
