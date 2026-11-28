import type { ReactNode } from "react";

type GameKind = "clubs" | "anagram" | "career" | "more_less";

const symbols: Record<GameKind, ReactNode> = {
  clubs: <><circle cx="9" cy="12" r="6" /><circle cx="19" cy="12" r="6" /></>,
  anagram: <><rect x="2" y="3" width="13" height="17" rx="3" transform="rotate(-8 8.5 11.5)" /><rect x="13" y="8" width="13" height="17" rx="3" transform="rotate(8 19.5 16.5)" /><path d="m5 15 3-8 3 8M6 12h4M17 13h5l-5 7h5" /></>,
  career: <><circle cx="5" cy="22" r="2" /><circle cx="14" cy="13" r="2" /><circle cx="23" cy="4" r="2" /><path d="M5 18v-5h5m8 0h5V8M8 11l2 2-2 2m13-5 2-2 2 2" /></>,
  more_less: <><rect x="3" y="16" width="6" height="9" rx="1.5" /><rect x="13" y="10" width="6" height="15" rx="1.5" /><path d="M23 17V3m-4 4 4-4 4 4" /></>,
};

export default function GameIcon({ kind, selected = false }: { kind: GameKind; selected?: boolean }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={`game-icon h-7 w-7 shrink-0 ${selected ? "game-icon-selected" : ""}`}>{symbols[kind]}</svg>;
}
