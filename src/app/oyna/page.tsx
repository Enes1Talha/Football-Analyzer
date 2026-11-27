import Link from "next/link";
import { Activity } from "lucide-react";
import PlayModes from "@/components/game/PlayModes";
import GameMark from "@/components/game/GameMark";

export default function PlayPage() {
  return <main className="play-shell min-h-screen text-white">
    <header className="sticky top-0 z-30 border-b border-pitch-border bg-pitch-dark/95 backdrop-blur">
      <nav aria-label="Ana menü" className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 text-sm font-bold tracking-tight"><Activity className="text-neon-green" size={20} /><span>Football<span className="neon-text-green">Analyzer</span></span></Link>
        <div className="flex gap-5 font-mono text-xs"><Link href="/analiz" className="text-zinc-400 hover:text-white">Karşılaştır</Link><Link href="/oyna" aria-current="page" className="text-neon-green">Oyna</Link></div>
      </nav>
    </header>
    <div className="max-w-5xl mx-auto px-4 py-5 sm:px-6 sm:py-10 space-y-5">
      <div className="flex items-center gap-4 sm:gap-6">
        <GameMark className="h-16 w-14 sm:h-24 sm:w-[89px] shrink-0 drop-shadow-[0_0_16px_rgba(57,255,20,0.18)]" />
        <div><p className="text-xs uppercase tracking-[0.2em] text-neon-cyan mb-2">Futbol bilgin sahaya çıksın</p><h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">Dört oyun.<br className="sm:hidden" /> <span className="text-neon-green">Tek tutku.</span></h1></div>
      </div>
      <p className="text-zinc-400 text-sm">Tek başına rekorunu kır veya arkadaşına meydan oku.</p>
      <PlayModes />
    </div>
  </main>;
}
