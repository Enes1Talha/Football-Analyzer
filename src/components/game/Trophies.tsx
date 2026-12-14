'use client';
import {useState,useEffect} from 'react';
import {supabase} from '@/lib/supabase';
import {trophyShelf,type Progress} from '@/lib/achievements';

export default function Trophies({small=false}:{small?:boolean}){
 const [tier,setTier]=useState('Temel');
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
 const {groups,total,earned}=trophyShelf(stats);
 const tab=groups.find(g=>g.name===tier)??groups[0];
 return <details className="rounded-xl border border-pitch-border bg-black/25 p-3">
  <summary className="cursor-pointer font-bold">🏆 Kupa dolabı · {earned}/{total}</summary>
  <p className="mt-3 text-sm">🔥 {stats.streak} günlük seri · Rekor {stats.best} gün</p>
  <p className="text-xs text-zinc-400">Serini sürdürmek için her gün bir günlük yarış tamamla.</p>
  {groups.length>1&&<div role="group" aria-label="Kupa seviyesi" className="grid grid-cols-3 gap-2 my-3">
   {groups.map(g=><button type="button" key={g.name} aria-pressed={tab===g} onClick={()=>setTier(g.name)}
    className="min-h-12 rounded-xl border border-pitch-border text-sm text-zinc-400"
    style={tab===g?{color:g.color,borderColor:g.color,backgroundColor:g.color+'10'}:undefined}>
    <strong>{g.name}</strong><span className="block text-xs">{g.items.filter(t=>t.earned).length}/{g.items.length}</span>
   </button>)}
  </div>}
  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">{tab.items.map(t=>
   <div key={t.label} className="flex flex-col gap-1 rounded-xl p-3 border border-pitch-border text-sm"
     style={t.earned?{backgroundColor:tab.color+'0d',borderColor:tab.color+'66'}:undefined}>
    <span aria-hidden className={'text-2xl '+(t.earned?'':'grayscale opacity-60')}>{t.icon}</span>
    <p className="font-bold">{t.label}</p>
    <p className="text-xs text-zinc-400 mb-2">{t.goal}</p>
    <span className="mt-auto text-xs font-bold" style={{color:tab.color}}>{t.earned?'✓ Kazandın':t.value+' / '+t.target}</span>
    <div className="h-1 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full" style={{width:t.percent+'%',backgroundColor:tab.color}}/></div>
   </div>)}</div>
  {!!stats.titles.length&&<h4 className="font-bold mt-4">Lig şampiyonlukları · {stats.titles.length}</h4>}
  {stats.titles.map((t,i)=><p key={i} className="mt-2 text-sm">🏆 {t.name} · {t.week} haftası · {t.points} puan</p>)}
 </details>;
}
