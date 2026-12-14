import {playEffect} from "./Effects";
import {useEffect,useRef,useState} from "react";
import {Alert,TextInput,AppState,Modal,Pressable,ScrollView,View} from "react-native";
import {rpc} from "../account/api";
import {Button,Txt,s,colors} from "../ui";
import {friendLists,challengeGames,discoveryText,discoveryHelp,initialView,socialController,type ChallengeKind,type Discovery,type SocialData} from "../../src/lib/game-social";
import type {RoomState} from "./room-api";

export function DiscoveryBadge({event=""}:{event?:string}){
 const [label,setLabel]=useState("");
 const [show,setShow]=useState(false);
 useEffect(()=>{
  let alive=true;
  setLabel("");
  void rpc<Discovery>("game_discovery",{p_event:event}).then(d=>{
   if(alive)setLabel(discoveryText(d));
  }).catch(()=>{});
  return ()=>{alive=false;};
 },[event]);
 if(!label)return null;
 if(event)return <Txt style={{color:colors.cyan}}>{label}</Txt>;
 return <Pressable accessibilityRole="button" accessibilityState={{expanded:show}} onPress={()=>setShow(!show)} style={{paddingVertical:10}}>
  <Txt style={{color:colors.cyan}}>{label} {show?"▴":"▾"}</Txt>
  {show&&<Txt style={s.small}>{discoveryHelp}</Txt>}
 </Pressable>;
}

export default function Social({enter}:{enter:(room:RoomState)=>void}){
 const [view,update]=useState(initialView);
 const [kind,setKind]=useState<ChallengeKind>("clubs");
 const controller=useRef<ReturnType<typeof socialController>|null>(null);
 const onEnter=useRef(enter);
 onEnter.current=enter;
 useEffect(()=>{
  const c=socialController(args=>rpc<SocialData>("game_social",args),update,r=>onEnter.current(r));
  controller.current=c;
  const sub=AppState.addEventListener("change",state=>c.pause(state!=="active"));
  if(AppState.currentState==="background")c.pause(true);else void c.run();
  return ()=>{sub.remove();c.stop();};
 },[]);
 const {online,invite,visible,busy}=view;
 const incoming=invite&&!invite.mine?invite.id:null;
 useEffect(()=>{if(incoming)playEffect('invite');},[incoming]);
 const {received,sent,friends,others}=friendLists(view);
 const [username,setUsername]=useState('');
 const add=()=>{if(username.trim())void controller.current?.run('add_friend',undefined,undefined,username.trim().toLowerCase());};
 useEffect(()=>{if(view.note==='Arkadaşlık isteği gönderildi.')setUsername('');},[view.note,busy]);
 return <>
  <Pressable accessibilityRole="button" accessibilityLabel={"Çevrim içi arkadaşlar, "+online.length} onPress={()=>controller.current?.open()}
    style={{marginLeft:"auto",flexShrink:1,minHeight:44,borderWidth:1,borderColor:"#39ff1466",borderRadius:22,flexDirection:"row",alignItems:"center",gap:6,paddingHorizontal:8}}>
   <Txt numberOfLines={1} adjustsFontSizeToFit style={{fontSize:13,fontWeight:"700",flexShrink:1}}>Arkadaşlarım</Txt>
   <Txt style={visible?s.glow:s.muted}>● {visible?online.length:"Gizli"}</Txt>
   {!!received.length&&<Txt style={{color:colors.black,backgroundColor:colors.cyan,borderRadius:9,paddingHorizontal:5,fontSize:12,overflow:"hidden"}}>{received.length}</Txt>}
  </Pressable>
  <Modal transparent visible={view.open} animationType="fade" onRequestClose={()=>controller.current?.close()}>
   <View style={{flex:1,justifyContent:"center",padding:18,backgroundColor:"#000c"}}>
    <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets style={{flexGrow:0,maxHeight:"82%",borderRadius:18,backgroundColor:colors.card,borderWidth:1,borderColor:"#39ff1450"}} contentContainerStyle={{padding:18,gap:14}}>
     <Txt style={s.title}>{invite?(invite.mine?"Yanıt bekleniyor":"Maç daveti"):"Arkadaşlar"}</Txt>
     {invite?<><Txt style={[s.heading,s.glow]}>@{invite.name}</Txt>
      <Txt>{challengeGames[invite.kind]}</Txt>
      <Txt style={s.small}>Arkadaş maçı · {invite.seconds} sn kaldı</Txt>
      {!invite.mine&&<Button title="Kabul et" disabled={busy} onPress={()=>void controller.current?.run("accept",invite.id)}/>}
      <Button secondary title={invite.mine?"Daveti geri çek":"Reddet"} disabled={busy} onPress={()=>void controller.current?.run(invite.mine?"cancel":"decline",invite.id)}/>
     </>:<>
      <Txt style={[s.bold,{color:colors.cyan}]}>Arkadaş ekle</Txt>
      <View style={{flexDirection:"row",gap:8,alignItems:"center"}}>
       <TextInput accessibilityLabel="Arkadaşının kullanıcı adı" placeholder="@kullanıcı_adı" placeholderTextColor={colors.muted} style={[s.input,{flex:1}]} value={username} maxLength={21} autoCorrect={false} autoCapitalize="none" onChangeText={setUsername} onSubmitEditing={add}/>
       <View><Button title="Ekle" disabled={busy||!username.trim()} onPress={add}/></View>
      </View>
      {!!view.note&&<Txt style={{color:colors.cyan}}>{view.note}</Txt>}
      {!!received.length&&<Txt style={s.heading}>Gelen istekler · {received.length}</Txt>}
      {received.map(p=><View key={p.id} style={s.gap}>
       <Txt>@{p.name}</Txt>
       <View style={s.row}>
        <View><Button title="Kabul et" disabled={busy} onPress={()=>void controller.current?.run("accept_friend",p.id)}/></View>
        <View><Button secondary title="Reddet" disabled={busy} onPress={()=>void controller.current?.run("reject_friend",p.id)}/></View>
       </View>
      </View>)}
      {sent.map(p=><View key={p.id} style={s.row}>
       <Txt style={s.small}>@{p.name} · Bekliyor</Txt>
       <Pressable disabled={busy} onPress={()=>void controller.current?.run("withdraw_friend",p.id)} style={{paddingVertical:12}}><Txt style={{color:colors.cyan}}>Geri çek</Txt></Pressable>
      </View>)}
      {visible&&online.length>0&&<>
       <Txt style={s.small}>Arkadaş maçı · Lig puanı vermez</Txt>
       <View style={s.row}>{(Object.keys(challengeGames) as ChallengeKind[]).map(k=>
        <Pressable key={k} accessibilityRole="button" accessibilityState={{selected:k===kind}} style={[s.pill,k===kind&&s.active]} onPress={()=>setKind(k)}>
         <Txt style={kind===k?s.glow:s.small}>{challengeGames[k]}</Txt>
        </Pressable>)}</View>
      </>}
      <Txt style={s.heading}>Arkadaşlarım · {friends.length}</Txt>
      {!friends.length&&<Txt style={s.small}>İsteğin kabul edilince arkadaşın burada görünecek.</Txt>}
      {friends.map(p=><View key={p.id} style={{flexDirection:"row",alignItems:"center",gap:8}}>
       <View style={{flex:1}}><Txt numberOfLines={1}>@{p.name}</Txt>
        <Txt style={[s.small,p.online&&{color:colors.green}]}>{p.online?"● Çevrim içi":visible?"Çevrim dışı":"Durum gizli"}</Txt></View>
       {p.online&&<View><Button title="Davet et" disabled={busy} onPress={()=>void controller.current?.run("send",p.id,kind)}/></View>}
       <Pressable accessibilityRole="button" accessibilityLabel={"@"+p.name+" arkadaşlıktan çıkar"} disabled={busy} style={{paddingVertical:14}} onPress={()=>Alert.alert("Arkadaşlıktan çıkar","@"+p.name+" arkadaş listenden çıkarılsın mı?",[{text:"Vazgeç",style:"cancel"},{text:"Çıkar",style:"destructive",onPress:()=>void controller.current?.run("remove_friend",p.id)}])}>
        <Txt style={s.small}>Çıkar</Txt>
       </Pressable>
      </View>)}
      {visible&&<>
       {!!others.length&&<Txt style={s.small}>Lig arkadaşları ve eski rakipler</Txt>}
       {others.map(p=><View key={p.id} style={{flexDirection:"row",alignItems:"center",gap:8}}>
        <Txt numberOfLines={1} style={{flex:1}}>● @{p.name}</Txt>
        <View><Button title="Davet et" disabled={busy} onPress={()=>void controller.current?.run("send",p.id,kind)}/></View>
       </View>)}
      </>}
      <Txt style={s.small}>Arkadaşların, lig üyeleri ve eski rakiplerin {visible?"seni çevrim içi görebilir.":"seni göremez."}</Txt>
      <Button secondary title={visible?"Görünmez ol":"Çevrim içi ol"} disabled={busy} onPress={()=>void controller.current?.run(visible?"hide":"show")}/>
      <Button secondary title="Kapat" disabled={busy} onPress={()=>controller.current?.close()}/>
     </>}
     {!!invite&&!!view.note&&<Txt style={{color:colors.cyan}}>{view.note}</Txt>}
    </ScrollView>
   </View>
  </Modal>
 </>;
}
