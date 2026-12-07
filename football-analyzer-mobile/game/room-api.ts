import { rpc } from "../account/api";
import type { RoomState } from "../../src/lib/game-room-state";
export type { RoomState };
export async function roomAction(
  action: string,
  code = "",
  value = "",
  expected?: RoomState,
) {
  const sent = performance.now();
  const next = await rpc<RoomState>("game_session", {
    p_action: action,
    p_code: code,
    p_value: value,
    p_match: expected?.matchId || "",
    p_round: expected?.clubsMatch ? expected.round : null,
  });
  return { ...next, timing: { sent, received: performance.now() } };
}
