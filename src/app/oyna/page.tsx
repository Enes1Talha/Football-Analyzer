import Link from "next/link";
import BrandLogo from "@/components/game/BrandLogo";
import PlayModes from "@/components/game/PlayModes";
import GameMark from "@/components/game/GameMark";

export default function PlayPage() {
  return <main className="play-shell min-h-screen text-white">
    <header className="sticky top-0 z-30 border-b border-pitch-border bg-pitch-dark/95 backdrop-blur">
      <nav aria-label="Ana menü" className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" aria-label="UZAT ana sayfa" className="inline-flex items-center"><BrandLogo /></Link>
        <Link href="/oyna" aria-current="page" className="font-mono text-xs text-neon-green">Oyna</Link>
      </nav>
    </header>
    <div className="max-w-5xl mx-auto px-4 py-5 sm:px-6 sm:py-10 space-y-5">
      <div className="play-intro flex items-center gap-4 sm:gap-6">
        <GameMark className="h-16 w-[88px] sm:h-24 sm:w-32 shrink-0" />
        <div><p className="text-xs uppercase tracking-[0.2em] text-neon-cyan mb-2">Dört oyun. Tek tutku.</p><h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">Son düdük <span className="text-neon-green">senden.</span></h1></div>
      </div>
      <p className="play-intro text-zinc-400 text-sm">Tek başına rekorunu kır veya arkadaşına meydan oku.</p>
      <PlayModes />
    </div>
  </main>;
}
