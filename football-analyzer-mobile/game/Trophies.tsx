import {useEffect,useState} from "react";
import {AppState,Pressable,View} from "react-native";
import {trophies,type Progress} from "../../src/lib/achievements";
import {rpc} from "../account/api";
import {Txt,s} from "../ui";

export default function Trophies({small=false}:{small?:boolean}){
 const [stats,setStats]=useState<Progress>();
 const [open,setOpen]=useState(false);
 useEffect(()=>{
  let live=true;
  const load=()=>void rpc<Progress>("game_achievements",{p_details:!small}).then(p=>{
   if(live&&typeof p?.streak==="number")setStats(p);
  }).catch(()=>{});
  load();
  const sub=AppState.addEventListener("change",st=>{if(st==="active")load();});
  return ()=>{live=false;sub.remove();};
 },[small]);
 if(!stats)return null;
 if(small)return stats.streak>0?<Txt accessibilityLabel={stats.streak+" günlük seri"} style={{color:"#ffb65c",fontWeight:"700"}}>🔥 {stats.streak}</Txt>:null;
 const items=trophies(stats);
 return <View style={s.pill}>
  <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpen(!open)} style={{paddingVertical:8}}>
   <Txt style={s.bold}>🏆 Kupa dolabı · {items.filter(t=>t.earned).length}/6 {open?"▴":"▾"}</Txt>
  </Pressable>
  {open&&<View style={s.gap}>
   <Txt>🔥 {stats.streak} günlük seri · Rekor {stats.best} gün</Txt>
   <Txt style={s.small}>Serini sürdürmek için her gün bir günlük yarış tamamla.</Txt>
   <View style={s.row}>{items.map(t=><View key={t.label} style={[s.stat,{minWidth:"46%"},t.earned&&s.active]}>
    <Txt style={{fontSize:24,opacity:t.earned?1:0.5}}>{t.icon}</Txt>
    <Txt style={s.bold}>{t.label}</Txt>
    <Txt style={t.earned?s.glow:s.small}>{t.earned?"✓ Kazandın":t.value+" / "+t.target}</Txt>
   </View>)}</View>
   {stats.titles.length>0&&<Txt style={s.bold}>Lig şampiyonlukları · {stats.titles.length}</Txt>}
   {stats.titles.map((t,i)=><Txt key={i}>🏆 {t.name} · {t.week} haftası · {t.points} puan</Txt>)}
  </View>}
 </View>;
}
