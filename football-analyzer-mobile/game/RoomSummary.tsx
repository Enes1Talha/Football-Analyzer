import { View } from 'react-native';
import type { RoomState } from './room-api';
import { Txt, s, colors } from '../ui';

export function roomResult(room: RoomState) {
  const draw = room.status === 'void' && room.reason === 'Berabere. Galibiyet ve mağlubiyet değişmedi.';
  const won = room.status === 'finished' && room.won === true;
  return { title: draw ? 'Berabere' : won ? 'Maçı kazandın!' : room.status === 'void' ? 'Maç kapandı' : 'Rakibin kazandı',
    points: won ? 100 : draw ? 50 : 0, won, draw };
}
export default function RoomSummary({ room }: { room: RoomState }) {
  const done = room.status === 'finished' || room.status === 'void';
  const ready = !!room.team || !!room.ready;
  return <View style={s.row}>
    {[
      {name:'Sen',initial:'S',score:room.myScore || 0,ready,mine:true},
      {name:room.opponent ? `@${room.opponent}` : 'Rakip bekleniyor',initial:room.opponent?.slice(0,1).toLocaleUpperCase('tr-TR') || '?',score:room.opponentScore || 0,ready:room.opponentReady,mine:false},
    ].map(p=><View key={p.mine?'me':'opponent'} style={[s.stat,{alignItems:'center',gap:6}]}>
      <View style={{width:36,height:36,borderRadius:18,backgroundColor:p.mine?'#39ff1415':'#00ffff15',alignItems:'center',justifyContent:'center'}}><Txt style={s.bold}>{p.initial}</Txt></View>
      <Txt numberOfLines={1} style={[s.bold,{textAlign:'center'}]}>{p.name}</Txt>
      {(room.clubsMatch || room.careerMatch) && <Txt style={[s.title,p.mine?s.glow:{color:colors.cyan}]}>{p.score}</Txt>}
      {!done && <Txt style={s.small}>{room.status==='playing'?'Sahada':p.ready?'✓ Hazır':'Hazırlanıyor'}</Txt>}
    </View>)}
  </View>;
}
