"use client";
import { useEffect, useRef, useState } from 'react';
import type { RoomState } from '@/lib/game-room-state';
import { RoomClock } from '@/lib/room-clock';

export default function useRoomClock(state: RoomState, running: boolean) {
  const clock = useRef<RoomClock>();
  if (!clock.current) {
    clock.current = new RoomClock();
    clock.current.observe(state, performance.now());
  }
  const [now, setNow] = useState(() => clock.current!.now(performance.now()));
  useEffect(() => {
    clock.current!.observe(state, performance.now());
    setNow(clock.current!.now(performance.now()));
  }, [state.serverMs, state.timing]);
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(clock.current!.now(performance.now()));
    const timer = setInterval(tick, 100);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [running]);
  return now;
}
