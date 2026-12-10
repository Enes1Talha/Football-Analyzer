"use client";
import {searchAnagramPlayers} from '@/lib/anagram-player-search';

export default function AnagramSuggestions({query,disabled=false,onSelect}:{query:string;disabled?:boolean;onSelect:(answer:string)=>void}) {
 const suggestions=searchAnagramPlayers(query);
 if(!suggestions.length)return null;
 return <ul aria-label="Oyuncu önerileri" className="max-h-40 overflow-y-auto rounded-lg border border-pitch-border bg-pitch-dark">
  {suggestions.map(p=><li key={p.name}><button type="button" disabled={disabled} onClick={()=>onSelect(p.answer)} className="w-full px-4 py-3 text-left text-sm hover:bg-white/5 focus-visible:bg-white/10 disabled:opacity-40">{p.name}</button></li>)}
 </ul>;
}
