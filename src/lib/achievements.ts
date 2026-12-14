import type {RoomState} from './game-room-state';

export interface Progress {
 streak:number;best:number;wins:number;played:number;run:number;gems:number;
 titles:{name:string;week:string;points:number}[];
 byGame?:Record<'clubs'|'anagram'|'career'|'more_less',number>;
 opponents?:number;sweeps?:number;perfect?:number;
}

function cup(icon:string,label:string,goal:string,value:number,target:number){
 return {icon,label,goal,value,target,earned:value>=target,percent:Math.min(100,Math.floor(value*100/target))};
}

export function trophyShelf(p:Progress){
 const groups=[{name:'Temel',color:'#39ff14',items:[
  cup('⚽','İlk galibiyet','Bir maç kazan',p.wins,1),
  cup('🔥','7 günlük seri','7 gün üst üste günlük yarış tamamla',p.best,7),
  cup('⚡','Seri galibi','Üst üste 5 maç kazan',p.run,5),
  cup('💎','Kaşif','10 nadir cevap bul',p.gems,10),
  cup('🏆','Lig şampiyonu','Haftayı ligde birinci bitir',p.titles.length,1),
  cup('🏟️','Tecrübeli','100 maç tamamla',p.played,100)
 ]}];
 const wins=p.byGame;
 if(wins){
  groups.push({name:'Usta',color:'#00e6ed',items:[
   cup('🔗','Transfer uzmanı','İki Kulüp’te 10 maç kazan',wins.clubs,10),
   cup('🔤','Şifre çözücü','Karışık Harfler’de 10 maç kazan',wins.anagram,10),
   cup('🧭','İz sürücü','Kariyer Rotası’nda 10 maç kazan',wins.career,10),
   cup('📊','İstatistikçi','Hangisi Daha Fazla’da 10 maç kazan',wins.more_less,10),
   cup('🥅','Gol yemeden','İki Kulüp’te 5 maçı 3–0 kazan',p.sweeps??0,5),
   cup('🤝','Deplasman fatihi','10 farklı rakibi yen',p.opponents??0,10)
  ]});
  const least=Math.min(wins.clubs,wins.anagram,wins.career,wins.more_less);
  groups.push({name:'Efsane',color:'#ffcb61',items:[
   cup('🌋','Alev alev','30 gün üst üste günlük yarış tamamla',p.best,30),
   cup('🛡️','Yenilmez','Üst üste 15 maç kazan',p.run,15),
   cup('🔮','Cevher avcısı','50 nadir cevap bul',p.gems,50),
   cup('👑','Hanedan','5 lig şampiyonluğu kazan',p.titles.length,5),
   cup('🎯','Kusursuz gün','7 farklı gün 400 günlük yarış puanı al',p.perfect??0,7),
   cup('🌟','Dört dörtlük','Her oyunda 25 maç kazan. En düşük galibiyet sayın gösterilir.',least,25)
  ]});
 }
 const all=groups.flatMap(group=>group.items);
 return {groups,total:all.length,earned:all.filter(t=>t.earned).length};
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
