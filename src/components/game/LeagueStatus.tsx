"use client";
import {useEffect,useState} from 'react';
import {supabase} from '@/lib/supabase';

interface Status {name:string;rank?:number;points?:number;count:number}
// Read-only summary of the player's first league for the home screen.
export default function LeagueStatus({onOpen}:{onOpen:()=>void}) {
 const [status,setStatus]=useState<Status|null>(null);
 useEffect(()=>{let alive=true;
  void (async()=>{try{
   const {data:session}=await supabase.auth.getSession();const me=session.session?.user.id;
   const groups=await supabase.rpc('game_group');if(groups.error||!groups.data?.groups?.length||!alive)return;
   const first=groups.data.groups[0] as {code:string;name:string};
   const base:Status={name:first.name,count:groups.data.groups.length};setStatus(base);
   const board=await supabase.rpc('game_league',{p_action:'board',p_code:first.code,p_kind:'all',p_previous:false});
   if(board.error||!alive||!board.data?.unified)return;
   const row=(board.data.board as {id:string;rank:number;points:number}[]).find(r=>r.id===me);
   if(row)setStatus({...base,rank:row.rank,points:row.points});
  }catch{/* Home stays usable without the league summary. */}})();
  return()=>{alive=false;};
 },[]);
 if(!status)return null;
 return <button onClick={onOpen} className="w-full rounded-xl border border-pitch-border bg-pitch-dark px-4 py-3 text-left text-sm">
  <span className="flex items-center justify-between gap-3"><span className="min-w-0 truncate"><span aria-hidden="true">🏆 </span><strong>{status.name}</strong>{status.count>1&&<span className="text-zinc-500"> +{status.count-1}</span>}</span><span className="shrink-0 text-neon-green font-bold">{status.rank?`#${status.rank} · ${status.points} puan`:'Lige git →'}</span></span>
 </button>;
}
