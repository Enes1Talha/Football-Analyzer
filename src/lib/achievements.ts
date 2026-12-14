import type {RoomState} from './game-room-state';

export interface Progress {streak:number;best:number;wins:number;played:number;run:number;gems:number;titles:{name:string;week:string;points:number}[]}
export function trophies(p:Progress){
 return [
  {icon:'⚽',label:'İlk galibiyet',value:p.wins,target:1},
  {icon:'🔥',label:'7 günlük seri',value:p.best,target:7},
  {icon:'⚡',label:'Üst üste 5 galibiyet',value:p.run,target:5},
  {icon:'💎',label:'10 nadir cevap',value:p.gems,target:10},
  {icon:'🏆',label:'Lig şampiyonu',value:p.titles.length,target:1},
  {icon:'🏟️',label:'100 maç',value:p.played,target:100}
 ].map(t=>({...t,earned:t.value>=t.target}));
}

export type Effect='tick'|'win'|'good'|'bad'|'invite';
export const effects:Effect[]=['tick','win','good','bad','invite'];
export const settingsKey='uzat-effects-v1';
export const defaults={sound:true,vibration:true};
export function preferences(raw:string|null){
 try{
  const v=JSON.parse(raw||'{}');
  return {sound:v.sound!==false,vibration:v.vibration!==false};
 }catch{return defaults;}
}
export function roomEffect(prev:RoomState,next:RoomState):Effect|null {
 if((prev.matchId||prev.code)!==(next.matchId||next.code)||prev.status==='finished'||prev.status==='void')return null;
 if(next.status==='finished'&&next.won)return 'win';
 if(next.gameKind==='more_less'&&next.question?.correctAnswer&&next.myChoice&&!prev.question?.correctAnswer)
   return next.myChoice===next.question.correctAnswer?'good':'bad';
 if(next.roundDone&&!prev.roundDone&&next.roundWon)return 'good';
 return null;
}
