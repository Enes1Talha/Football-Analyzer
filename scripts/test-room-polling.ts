import assert from 'node:assert/strict';
import { createRoomPoller, roomPollDelay } from '../src/lib/room-polling';
import type { RoomState } from '../src/lib/game-room-state';

async function main() {
  const originalSet = globalThis.setTimeout, originalClear = globalThis.clearTimeout;
  let id = 0;
  const timers = new Map<number, { fn: () => void; delay: number }>();
  globalThis.setTimeout = ((fn: () => void, delay: number) => {
    timers.set(++id, {fn, delay}); return id;
  }) as unknown as typeof setTimeout;
  globalThis.clearTimeout = ((key: number) => timers.delete(key)) as unknown as typeof clearTimeout;
  try {
    let state = {code:'ABC123',status:'waiting',remaining:null} as RoomState;
    assert.equal(roomPollDelay(state), 1000);
    assert.equal(roomPollDelay({...state,status:'playing'}), 350);
    assert.equal(roomPollDelay({...state,remaining:3}), 350);
    assert.equal(roomPollDelay({...state,status:'finished',remaining:0}), 1500);
    assert.equal(roomPollDelay({...state,status:'void'}), 1500);
    assert.equal(roomPollDelay({...state,proposal:{id:'p'} as RoomState['proposal']}), 350);
    let active = true, reads = 0, applied = 0, errors = 0;
    let resolve!: (value: RoomState) => void;
    let reject!: (error: Error) => void;
    const poller = createRoomPoller({
      read: () => { reads++; return new Promise<RoomState>((yes,no)=>{resolve=yes;reject=no;}); },
      state: () => state, active: () => active,
      onValue: value => {state=value;applied++;}, onError:()=>{errors++;},
    });
    const delay = () => { assert.equal(timers.size,1); return Array.from(timers.values())[0].delay; };
    let request = poller.refresh();
    await poller.refresh(); assert.equal(reads,1,'no overlapping requests');
    resolve(state); await request; assert.equal(delay(),0,'coalesced refresh');
    request = poller.refresh(); resolve(state); await request; assert.equal(delay(),1000);
    for (const expected of [1000,2000,4000,8000,10000,10000]) {
      request=poller.refresh();reject(new Error('offline'));await request;assert.equal(delay(),expected);
    }
    assert.equal(errors,6);
    request=poller.refresh();resolve({...state,status:'playing'});await request;assert.equal(delay(),350,'recovery resets backoff');
    active=false;poller.pause();assert.equal(timers.size,0);
    const before=reads;await poller.refresh();assert.equal(reads,before,'background does not read');
    active=true;request=poller.refresh();assert.equal(reads,before+1,'foreground refresh is immediate');
    active=false;poller.pause();const beforeApply=applied;resolve(state);await request;
    assert.equal(applied,beforeApply,'background reply ignored');assert.equal(timers.size,0);
    active=true;request=poller.refresh();poller.stop();resolve(state);await request;
    assert.equal(applied,beforeApply,'unmounted reply ignored');assert.equal(timers.size,0);
    await poller.refresh();assert.equal(timers.size,0);
    console.log('PASS: adaptive room polling, no overlapping reads, capped retry backoff, foreground recovery, background pause and unmount isolation.');
  } finally { globalThis.setTimeout=originalSet;globalThis.clearTimeout=originalClear; }
}
void main().catch(error=>{console.error(error);process.exitCode=1;});
