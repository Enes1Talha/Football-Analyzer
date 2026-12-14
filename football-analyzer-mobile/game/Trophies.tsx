import {useEffect,useState} from "react";
import {AppState,Pressable,View} from "react-native";
import {trophyShelf,type Progress} from "../../src/lib/achievements";
import {rpc} from "../account/api";
import {Txt,s} from "../ui";

export default function Trophies({small=false}:{small?:boolean}){
 const [tier,setTier]=useState('Temel');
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
 const {groups,total,earned}=trophyShelf(stats);
 const tab=groups.find(g=>g.name===tier)??groups[0];
 return <View style={s.pill}>
  <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpen(!open)} style={{paddingVertical:8}}>
   <Txt style={s.bold}>🏆 Kupa dolabı · {earned}/{total} {open?"▴":"▾"}</Txt>
  </Pressable>
  {open&&<View style={s.gap}>
   <Txt>🔥 {stats.streak} günlük seri · Rekor {stats.best} gün</Txt>
   <Txt style={s.small}>Serini sürdürmek için her gün bir günlük yarış tamamla.</Txt>
   {groups.length>1&&<View style={{flexDirection:"row",gap:6}}>
    {groups.map(g=><Pressable key={g.name} accessibilityRole="button" accessibilityState={{selected:tab===g}} onPress={()=>setTier(g.name)}
     style={[s.pill,{flex:1,paddingHorizontal:2,alignItems:"center"},tab===g&&{backgroundColor:g.color+"10",borderColor:g.color}]}>
     <Txt style={[s.bold,{fontSize:13,color:tab===g?g.color:"#a1a1aa"}]}>{g.name}</Txt>
     <Txt style={s.small}>{g.items.filter(t=>t.earned).length}/{g.items.length}</Txt>
    </Pressable>)}
   </View>}
   <View style={[s.row,{alignItems:"stretch"}]}>{tab.items.map(t=><View key={t.label}
    style={[s.stat,{minWidth:"46%",borderWidth:1,borderColor:"#292929"},t.earned&&{borderColor:tab.color+"66",backgroundColor:tab.color+"0d"}]}>
    <Txt style={{fontSize:24,opacity:t.earned?1:0.5}}>{t.icon}</Txt>
    <Txt style={s.bold}>{t.label}</Txt>
    <Txt style={[s.small,{marginBottom:6}]}>{t.goal}</Txt>
    <Txt style={[s.small,{marginTop:"auto",color:tab.color}]}>{t.earned?"✓ Kazandın":t.value+" / "+t.target}</Txt>
    <View style={{height:4,borderRadius:2,backgroundColor:"#292929"}}>
     <View style={{height:4,borderRadius:2,width:`${t.percent}%`,backgroundColor:tab.color}}/>
    </View>
   </View>)}</View>
   {stats.titles.length>0&&<Txt style={s.bold}>Lig şampiyonlukları · {stats.titles.length}</Txt>}
   {stats.titles.map((t,i)=><Txt key={i}>🏆 {t.name} · {t.week} haftası · {t.points} puan</Txt>)}
  </View>}
 </View>;
}
