import {useEffect,useState} from 'react';
import {ActivityIndicator,Image,Pressable,Text,View} from 'react-native';
import {client,message} from './client';
import {ui} from './styles';
interface Profile{username:string;display_name:string;bio:string;avatar:string}
export default function Profile({email}:{email?:string}){
 const [profile,setProfile]=useState<Profile|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0),[busy,setBusy]=useState(false);
 useEffect(()=>{let active=true;setLoading(true);setError('');void (async()=>{try{const result=await client!.rpc('game_profile');if(result.error)throw result.error;if(active)setProfile(result.data);}catch(e){if(active)setError(message(e));}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[retry]);
 async function logout(){setBusy(true);setError('');try{const {error}=await client!.auth.signOut({scope:'local'});if(error)throw error;}catch(e){setError(message(e));}finally{setBusy(false);}}
 return <View style={ui.card}><Text style={ui.title}>Profilim</Text>{loading?<ActivityIndicator color="#39ff14"/>:profile?<>{!!profile.avatar&&<Image source={{uri:profile.avatar}} style={ui.avatar} accessibilityLabel="Profil fotoğrafın"/>}<Text style={ui.title}>{profile.display_name||profile.username}</Text><Text style={ui.green}>@{profile.username}</Text>{!!profile.bio&&<Text style={ui.text}>{profile.bio}</Text>}</>:!error&&<Text style={ui.muted}>Önce web sitesinde kullanıcı adını tamamla.</Text>}<Text style={ui.muted}>{email}</Text>{!!error&&<><Text style={ui.error}>{error}</Text><Pressable accessibilityRole="button" onPress={()=>setRetry(n=>n+1)}><Text style={ui.link}>Tekrar dene</Text></Pressable></>}<Pressable accessibilityRole="button" disabled={busy} style={[ui.button,busy&&ui.disabled]} onPress={()=>void logout()}><Text style={ui.buttonText}>{busy?'Çıkılıyor…':'Bu cihazdan çıkış yap'}</Text></Pressable></View>;
}
