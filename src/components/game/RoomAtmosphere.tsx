"use client";
import {useState} from 'react';
import type {RoomState} from '@/lib/game';
import {DiscoveryBadge} from "./Social";
import MatchShare from './MatchShare';
import GameIcon from './GameIcon';
const names={clubs:'İki Kulüp, Bir İsim',anagram:'Karışık Harfler',career:'Kariyer Rotası',more_less:'Hangisi Daha Fazla?'};
export default function RoomAtmosphere({room,username}:{room:RoomState;username:string}) {
 const [notice,setNotice]=useState('');
 const kind=room.gameKind||'clubs';
 const done=room.status==='finished'||room.status==='void';
 const draw=room.status==='void'&&room.reason==='Berabere. Galibiyet ve mağlubiyet değişmedi.';
 const won=room.status==='finished'&&room.won===true;
 const status=room.status==='finished'?'Maç tamamlandı':room.status==='void'?'Maç kapandı':!room.opponent?'Rakip bekleniyor':room.status==='playing'?'Maç başladı':'Maça hazırlanılıyor';
 return <header className="room-banner space-y-4">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-neon-cyan">{room.league?`${room.league.name} · Lig maçı`:'Normal arkadaş maçı'}</p><h2 className="flex items-center gap-2 text-lg sm:text-2xl font-bold mt-2"><GameIcon kind={kind} selected/>{names[kind]}</h2></div><div className="rounded-full border border-neon-cyan/30 bg-black/30 px-3 py-2 text-xs text-neon-cyan" role="status">{status}</div></div>
  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4"><div className="room-player room-player-self"><span className="text-xs text-zinc-400">Sen · {room.host?'Oda sahibi':'Misafir'}</span><p className="font-bold text-neon-green break-words mt-1">@{username}</p></div><span className="text-sm font-black text-zinc-500">VS</span><div className={`room-player ${!room.opponent?'border-dashed':''}`}><span className="text-xs text-zinc-400">Rakip</span><p className="font-bold break-words mt-1">{room.opponent?'@'+room.opponent:'Bu yer arkadaşının'}</p></div></div>
  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3"><p className="text-xs text-zinc-400">ODA KODU <strong className="ml-2 font-mono tracking-widest text-white">{room.code}</strong></p><button className="text-sm text-neon-cyan" onClick={async()=>{try{await navigator.clipboard.writeText(`${location.origin}/oyna?room=${room.code}`);setNotice('Oda bağlantısı kopyalandı.');}catch{setNotice(`Oda kodunu paylaş: ${room.code}`);}}}>{room.league?'Lig arkadaşını davet et':'Arkadaşını davet et'}</button></div>
  {room.league&&<p className="text-xs text-zinc-400">Bu oda yalnızca lig üyelerine açık. Maç sonunda aynı odada rövanş veya başka oyun seçebilirsiniz. Her galibiyet 100, beraberlik 50 lig puanı; maç sınırı yok.</p>}
  {!room.league&&<p className="text-xs text-zinc-400">Bu normal arkadaş maçı lig sıralamasına puan vermez. Lig puanı için Arkadaş ligi içinden oda aç.</p>}
  {notice&&<p role="status" className="text-xs text-neon-cyan">{notice}</p>}
  {(room.clubsMatch||room.careerMatch)&&<div className="text-center"><p className="text-xs text-zinc-400">Tur {room.round||1}{room.clubsMatch?'/3':' · Hedef 300 puan'}</p><p className="text-3xl font-black"><span className="text-neon-green">{room.myScore||0}</span> <span className="text-zinc-500">–</span> <span className="text-neon-cyan">{room.opponentScore||0}</span></p></div>}
  {!done&&<p className="text-center text-xs text-zinc-400">{room.status==='playing'?'İkiniz de sahadasınız':`${room.team||room.ready?'Sen hazırsın':'Seçimin bekleniyor'} · ${room.opponentReady?'Rakibin hazır':'Rakibin bekleniyor'}`}</p>}
  {done&&<div role="status" className="rounded-xl border border-white/10 bg-black/30 p-4 space-y-2"><h3 className={`text-2xl font-black ${won?'text-neon-green':draw?'text-neon-cyan':'text-neon-red'}`}>{won?'Maçı kazandın!':draw?'Berabere':room.status==='void'?'Maç kapandı':'Rakibin kazandı'}</h3>{room.league?<><p className="font-bold">+{won?100:draw?50:0} lig puanı</p><p className="text-sm text-zinc-400">{room.league.name} · Bu haftanın sıralamasına</p></>:<p className="text-sm text-zinc-400">Arkadaş maçı · Lig puanı verilmez.</p>}</div>}
  {room.clubsMatch&&room.roundDone&&room.matchId&&<DiscoveryBadge event={'match/'+room.matchId+'/'+room.round}/>}
  {room.opponent&&(room.status==='finished'||draw)&&<MatchShare room={room} game={names[kind]} username={username} won={won} draw={draw}/>}
 </header>;
}
