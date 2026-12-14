"use client";
import {playEffect,useTick} from './Effects';
import { useEffect, useRef, useState } from 'react';
import type { RoomState } from '@/lib/game-room-state';
import {roomEffect} from '@/lib/achievements';
import {clubStartsAt} from '@/lib/room-clock';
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
  const prev=useRef(state);
  useEffect(()=>{
    const cue=roomEffect(prev.current,state);
    prev.current=state;
    if(cue)playEffect(cue);
  },[state]);
  const deadline=clubStartsAt(state);
  useTick(running&&deadline&&!state.roundDone?Math.ceil((deadline-now)/1000):0);
  return now;
}
