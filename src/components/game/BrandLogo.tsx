import GameMark from "./GameMark";

export default function BrandLogo() {
  return <span className="inline-flex items-center gap-2 text-white" aria-hidden="true">
    <GameMark className="h-9 w-[50px] shrink-0" />
    <span className="text-2xl font-black italic tracking-[-0.06em]">UZAT</span>
  </span>;
}
