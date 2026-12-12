import GameMark from "./GameMark";

export default function BrandLogo({ small = false }: { small?: boolean }) {
  return <span className="inline-flex items-center gap-2 text-white" aria-hidden="true">
    <GameMark className={small ? "h-7 w-[39px] shrink-0" : "h-9 w-[50px] shrink-0"} />
    <span className={`${small ? "text-xl" : "text-2xl"} font-black italic tracking-[-0.06em]`}>UZAT</span>
  </span>;
}
