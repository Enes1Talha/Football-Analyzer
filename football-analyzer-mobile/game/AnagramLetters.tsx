import {View} from 'react-native';
import {Txt,s} from '../ui';

export default function AnagramLetters({puzzle}:{puzzle?:string|null}) {
  return <View style={{gap:6,alignItems:'center'}}>
    {puzzle?.split('/').map((part,i) =>
      <Txt key={i} style={[s.large,s.glow,{letterSpacing:4,textAlign:'center',width:'100%'}]}
        numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.35}>{part}</Txt>
    )}
  </View>;
}
