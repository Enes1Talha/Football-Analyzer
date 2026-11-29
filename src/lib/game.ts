import { supabase } from "./supabase";
import type { RoomState } from "./game-room-state";
export type { RoomState } from "./game-room-state";
export const levelWins = [0, 1, 3, 5, 10, 20, 35, 50, 75, 100];
export function levelFor(wins: number) { return Math.min(10, levelWins.filter((n) => wins >= n).length); }
export interface GameProfile { id: string; username: string; wins: number; losses: number; rank: number }
export interface PlayerDetails { username: string; display_name: string; bio: string; avatar: string; created_at: string }
export interface GameDashboard {
  rivalsByGame?: { opponent_id:string; opponent:string; kind:'clubs'|'anagram'|'career'|'more_less'; wins:number; losses:number }[];
  byGame?: { kind: "clubs" | "anagram" | "career" | "more_less"; wins: number; losses: number }[];
  profile: GameProfile | null; streak: number; leaderboard: GameProfile[];
  rivals: { opponent_id: string; opponent: string; wins: number; losses: number }[];
  history: { kind?:string; code: string; opponent: string; won: boolean|null; finished_at: string; host_team: string; guest_team: string; answer: string | null; reason: string }[];
}
export function gameError(error: { message?: string; code?: string }) {
  if (error.code === "PGRST202" || error.code === "42P01") return "Hesap ve oyun kayıt sistemi henüz etkinleştirilmedi. Lütfen daha sonra tekrar dene.";
  if (error.message?.includes("Failed to fetch")) return "Bağlantı kurulamadı. Tekrar dene.";
  return error.message || "İşlem tamamlanamadı. Tekrar dene.";
}
const pendingStates = new Map<string, Promise<RoomState>>();
export function roomAction(action: string, code = "", value = "", expected?: RoomState): Promise<RoomState> {
  // The duel and room-switch panel share only in-flight reads, never mutations.
  if (action !== "state") return requestRoom(action, code, value, expected);
  const pending = pendingStates.get(code);
  if (pending) return pending;
  const request = requestRoom(action, code, value, expected).finally(() => pendingStates.delete(code));
  pendingStates.set(code, request);
  return request;
}
async function requestRoom(action: string, code: string, value: string, expected?: RoomState): Promise<RoomState> {
  const sent = performance.now();
  const { data, error } = await supabase.rpc("game_session", { p_action: action, p_code: code, p_value: value, p_match: expected?.matchId || "", p_round: expected?.clubsMatch ? expected.round : null });
  if (error) throw new Error(gameError(error));
  return { ...data, timing: { sent, received: performance.now() } } as RoomState;
}
