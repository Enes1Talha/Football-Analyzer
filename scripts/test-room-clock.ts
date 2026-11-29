import assert from 'node:assert/strict';
import { RoomClock, countdownSeconds, clubStartsAt } from '../src/lib/room-clock';
import type { RoomState } from '../src/lib/game-room-state';
const sample = (serverMs:number,sent:number,received:number) => ({serverMs,timing:{sent,received}} as RoomState);
const clock = new RoomClock();
clock.observe(sample(10_000,0,100),100);
const start=13_000;
// Ticks continue without network replies: 3, 2, 1, 0.
assert.deepEqual([100,1100,2100,3100].map(t=>countdownSeconds(start,clock.now(t))),[3,2,1,0]);
// A delayed response cannot reset the clock to its old server timestamp.
clock.observe(sample(11_000,1000,3300),3300);
assert.equal(clock.now(3300),13_250);
clock.observe(sample(9000,3400,3450),3450);
assert.equal(clock.now(3450),13_400);
// Better calibration must never make the visible clock run backwards.
clock.observe(sample(12_000,3500,3520),3520);
assert.equal(clock.now(3520),13_400);
// Devices with different local clocks and latency share the same server time.
const ios=new RoomClock(),android=new RoomClock();
ios.observe(sample(50_050,100,200),200);
android.observe(sample(50_200,9000,9400),9400);
assert.equal(ios.now(600),android.now(9500));
assert.equal(countdownSeconds(53_000,ios.now(600)),countdownSeconds(53_000,android.now(9500)));
// Returning from a throttled/background tab catches up instead of replaying ticks.
assert.equal(countdownSeconds(53_000,android.now(20_000)),0);
assert.equal(clubStartsAt({serverMs:1000,startsAt:3456,remaining:3} as RoomState),3456);
assert.equal(clubStartsAt({serverMs:1000,remaining:3} as RoomState),4000);
assert.equal(clubStartsAt({remaining:null} as RoomState),null);
console.log('PASS: continuous countdown, jitter, stale replies, monotonic time, different device clocks, background resume and legacy fallback.');
