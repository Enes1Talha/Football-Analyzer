import {useEffect,useState} from "react";
import {AppState,Pressable,Switch,View} from "react-native";
import {createAudioPlayer,setAudioModeAsync} from "expo-audio";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {defaults,effects,preferences,settingsKey,type Effect} from "../../src/lib/achievements";
import {Txt,s,colors} from "../ui";

const assets={
 tick:require("../../public/uzat-sounds/tick.wav"),
 good:require("../../public/uzat-sounds/good.wav"),
 bad:require("../../public/uzat-sounds/bad.wav"),
 win:require("../../public/uzat-sounds/win.wav"),
 invite:require("../../public/uzat-sounds/invite.wav")
};
let config=defaults;
const players=new Map<Effect,ReturnType<typeof createAudioPlayer>>();
const ready=AsyncStorage.getItem(settingsKey).then(raw=>{config=preferences(raw);}).catch(()=>{});
export function useEffects(){
 useEffect(()=>{
  void setAudioModeAsync({playsInSilentMode:false,interruptionMode:"mixWithOthers"}).catch(()=>{});
  for(const key of effects){
   try{players.set(key,createAudioPlayer(assets[key]));}catch{}
  }
  return ()=>{for(const player of players.values())player.remove();players.clear();};
 },[]);
}
function vibrate(){void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(()=>{});}
export function playEffect(key:Effect){
 void ready.then(async()=>{
  if(AppState.currentState!=="active")return;
  if(key==="bad"&&config.vibration)vibrate();
  const player=players.get(key);
  if(!config.sound||!player)return;
  await player.seekTo(0);
  if(config.sound&&AppState.currentState==="active")player.play();
 }).catch(()=>{});
}
export function useTick(n:number){
 useEffect(()=>{if(n>=1&&n<=3)playEffect("tick");},[n]);
}
export function EffectsSettings(){
 const [current,setCurrent]=useState(config);
 const [open,setOpen]=useState(false);
 useEffect(()=>{void ready.then(()=>setCurrent(config));},[]);
 function toggle(field:keyof typeof config){
  config={...config,[field]:!config[field]};
  setCurrent(config);
  void AsyncStorage.setItem(settingsKey,JSON.stringify(config)).catch(()=>{});
  if(field==="sound"&&config.sound)playEffect("good");
  if(field==="vibration"&&config.vibration)vibrate();
 }
 return <View>
  <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpen(!open)} style={{paddingVertical:12}}>
   <Txt style={s.muted}>Ses ve titreşim {open?"▴":"▾"}</Txt>
  </Pressable>
  {open&&(["sound","vibration"] as const).map(k=>{
   const label=k==="sound"?"Oyun sesleri":"Yanlış cevapta titreşim";
   return <View key={k} style={[s.row,{justifyContent:"space-between",minHeight:48}]}>
    <Txt>{label}</Txt><Switch accessibilityLabel={label} trackColor={{true:colors.green}} value={current[k]} onValueChange={()=>toggle(k)}/>
   </View>;
  })}
 </View>;
}
