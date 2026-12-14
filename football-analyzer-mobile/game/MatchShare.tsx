import {useRef,useState} from "react";
import {View} from "react-native";
import {SvgXml} from "react-native-svg";
import {captureRef,releaseCapture} from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import {matchPoster,type PosterProps} from "../../src/lib/match-poster";
import {Button,Txt,s} from "../ui";
import {rpc} from "../account/api";

export default function MatchShare(props:PosterProps) {
  const ref=useRef<React.ComponentRef<typeof View>>(null);
  const [user,setUser]=useState<string>();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function preview(){
    setError("");
    if(user!==undefined){setUser(undefined);return;}
    setBusy(true);
    try {
      const profile=await rpc<{username:string}>("game_profile");
      setUser(profile.username||"");
    }catch{setUser("");}
    finally{setBusy(false);}
  }
  async function share(){
    setBusy(true);
    setError("");
    let uri="";
    try {
      if(!await Sharing.isAvailableAsync())return setError("Bu cihazda paylaşım kullanılamıyor.");
      uri=await captureRef(ref,{format:"png",width:1080,height:1920});
      await Sharing.shareAsync(uri,{mimeType:"image/png",UTI:"public.png"});
    }catch{setError("Görsel paylaşılamadı. Tekrar dene.");}
    finally{if(uri)releaseCapture(uri);setBusy(false);}
  }
  return <>
    <Button secondary disabled={busy} title={user===undefined?"Maç sonucunu paylaş":"Önizlemeyi kapat"} onPress={preview}/>
    {user!==undefined&&<>
      <View collapsable={false} ref={ref} style={{alignSelf:"center",width:216,maxWidth:"100%",aspectRatio:9/16}}>
        <SvgXml xml={matchPoster(props,user)} width="100%" height="100%"/>
      </View>
      <Button disabled={busy} title="Görseli paylaş" onPress={share}/>
    </>}
    {!!error&&<Txt style={s.error}>{error}</Txt>}
  </>;
}
