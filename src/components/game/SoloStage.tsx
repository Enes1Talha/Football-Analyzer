"use client";
import type {ReactNode} from 'react';
import GameIcon from './GameIcon';

const titles={anagram:'Karışık Harfler',clubs:'İki Kulüp, Bir İsim',career:'Kariyer Rotası',more_less:'Hangisi Daha Fazla?'};
const mottos={anagram:'Harfleri çöz. Zamana meydan oku.',clubs:'İki kulüp. Aradaki isim sensin.',career:'İzleri takip et. Futbolcuyu bul.',more_less:'Bilgine güven. Seçimini yap.'};
export default function SoloStage({active,kind,children}:{active:boolean;kind:keyof typeof titles;children:ReactNode}) {
 return <div className={active?'solo-stage space-y-4':undefined}>
  {active&&<header className="solo-stage-banner">
   <div className="flex items-center justify-between gap-3"><span className="text-xs font-bold uppercase tracking-[0.16em] text-neon-green">Tek başına · Antrenman</span><span className="solo-stage-badge">Sahadasın</span></div>
   <div className="mt-4 flex items-center gap-3"><span className="solo-stage-symbol"><GameIcon kind={kind} selected/></span><div><h2 className="text-xl sm:text-2xl font-black">{titles[kind]}</h2><p className="mt-1 text-xs sm:text-sm text-zinc-400">{mottos[kind]}</p></div></div>
  </header>}
  {children}
 </div>;
}
