import type { RoomState } from './game-room-state';

// Keep live rounds responsive. Waiting rooms and finished matches need fewer reads.
export function roomPollDelay(room: RoomState): number {
  if (room.proposal) return 350;
  if (room.status === 'finished' || room.status === 'void') return 1500;
  if (room.status === 'playing' || room.remaining != null) return 350;
  return 1000;
}

export function createRoomPoller(options: {
  read: () => Promise<RoomState>;
  state: () => RoomState;
  active: () => boolean;
  onValue: (value: RoomState) => void;
  onError: () => void;
}) {
  let stopped = false;
  let reading = false;
  let refreshRequested = false;
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function cancelTimer() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  }
  async function refresh() {
    cancelTimer();
    if (stopped || !options.active()) return;
    if (reading) { refreshRequested = true; return; }
    reading = true;
    try {
      const value = await options.read();
      if (!stopped && options.active()) {
        options.onValue(value);
        failures = 0;
      }
    } catch {
      failures = Math.min(failures + 1, 5);
      if (!stopped && options.active()) options.onError();
    } finally {
      reading = false;
      if (!stopped && options.active()) {
        const delay = refreshRequested ? 0 : failures
          ? Math.min(1000 * 2 ** (failures - 1), 10000)
          : roomPollDelay(options.state());
        timer = setTimeout(() => void refresh(), delay);
      }
      refreshRequested = false;
    }
  }
  return {
    refresh,
    pause() { cancelTimer(); refreshRequested = false; },
    stop() { stopped = true; cancelTimer(); refreshRequested = false; },
  };
}
