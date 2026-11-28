import assert from "node:assert/strict";
import { mergeRoomState, type RoomState } from "../src/lib/game-room-state";
const waiting: RoomState = { code:"1234ABCD", status:"waiting",host:true,opponent:null,team:null,opponentTeam:null,opponentReady:false,remaining:null,won:null,answer:null,reason:null };
const locked = {...waiting,team:"Arsenal",opponent:"rival",opponentReady:true};
assert.deepEqual(mergeRoomState(locked,waiting),locked);
const playing: RoomState = {...locked,status:"playing",remaining:1};
assert.deepEqual(mergeRoomState(playing,waiting),playing);
assert.equal(mergeRoomState(playing,{...playing,remaining:3}).remaining,1);
const finished: RoomState = {...playing,status:"finished",won:true,remaining:0,answer:"Petr Čech"};
assert.deepEqual(mergeRoomState(finished,playing),finished);
// A pre-start cancellation must win even if its countdown is older.
const cancelled: RoomState = {...playing,status:"void",remaining:2,reason:"Cancelled"};
assert.deepEqual(mergeRoomState(playing,cancelled),cancelled);
assert.deepEqual(mergeRoomState(waiting,{...locked,code:"OTHER123"}),waiting);
console.log("PASS: stale waiting states, countdown order, locked choices, final results, cancellation and room isolation.");

const firstRound:RoomState={...playing,clubsMatch:true,matchId:'MATCH1',round:1,roundDone:true,serverMs:100};
const secondRound:RoomState={...waiting,clubsMatch:true,matchId:'MATCH1',round:2,serverMs:200};
assert.deepEqual(mergeRoomState(firstRound,secondRound),secondRound);
assert.deepEqual(mergeRoomState(secondRound,firstRound),secondRound);
assert.deepEqual(mergeRoomState(secondRound,{...secondRound,matchId:'OTHER'}),secondRound);
console.log('PASS: club round reset, old response rejection and match isolation.');
