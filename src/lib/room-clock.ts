import type { RoomState } from './game-room-state';

// Use the fastest recent response to estimate transit time. Slow responses must
// not repeatedly push the countdown backwards. Device wall-clock time is unused.
export class RoomClock {
  private offset: number | null = null;
  private bestRtt = Infinity;
  private sampledAt = -Infinity;
  private latestServer = -Infinity;
  private lastNow = -Infinity;

  observe(state: RoomState, local: number) {
    if (!Number.isFinite(state.serverMs) || state.serverMs! < this.latestServer) return;
    this.latestServer = state.serverMs!;
    const timing = state.timing;
    const rtt = timing ? Math.max(0, timing.received - timing.sent) : Infinity;
    if (this.offset === null || rtt <= this.bestRtt || local - this.sampledAt > 60_000) {
      this.offset = state.serverMs! + (timing ? rtt / 2 : 0) - (timing?.received ?? local);
      this.bestRtt = rtt;
      this.sampledAt = local;
    }
  }

  now(local: number) {
    this.lastNow = Math.max(this.lastNow, local + (this.offset ?? 0));
    return this.lastNow;
  }
}

export function countdownSeconds(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function clubStartsAt(state: RoomState): number | null {
  if (state.startsAt != null) return state.startsAt;
  // Compatibility with a server that has not yet received the timing migration.
  if (state.remaining == null || state.serverMs == null) return null;
  return state.serverMs + state.remaining * 1000;
}
