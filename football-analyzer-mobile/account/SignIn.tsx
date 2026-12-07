import {useRef,useState} from 'react';
import {ActivityIndicator,Linking,Pressable,Text,TextInput,View} from 'react-native';
import {client,message} from './client';
import {ui} from './styles';
export default function SignIn(){
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');const pending=useRef(false);
 async function login(){if(!client||pending.current)return;pending.current=true;setBusy(true);setError('');try{const result=await client.auth.signInWithPassword({email:email.trim(),password});if(result.error)throw result.error;setPassword('');}catch(e){setError(message(e));}finally{pending.current=false;setBusy(false);}}
 return <View style={ui.card}><Text style={ui.title}>Sahaya geri dön</Text><Text style={ui.muted}>Web sitesinde kullandığın e-posta ve şifreyle giriş yap. Puanların ve liglerin aynı hesapta.</Text>
 {!client?<Text style={ui.error}>Mobil bağlantı ayarları eksik. Geliştirme ayarlarının tamamlanması gerekiyor.</Text>:<>
 <Text style={ui.text}>E-posta</Text><TextInput accessibilityLabel="E-posta" style={ui.input} value={email} onChangeText={setEmail} editable={!busy} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress"/>
 <Text style={ui.text}>Şifre</Text><TextInput accessibilityLabel="Şifre" style={ui.input} value={password} onChangeText={setPassword} editable={!busy} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={()=>{if(email.trim()&&password)void login();}}/>
 <Pressable accessibilityRole="button" disabled={busy||!email.trim()||!password} style={[ui.button,(busy||!email.trim()||!password)&&ui.disabled]} onPress={()=>void login()}>{busy?<ActivityIndicator color="#080a08"/>:<Text style={ui.buttonText}>Giriş yap</Text>}</Pressable>
 <Pressable accessibilityRole="link" onPress={()=>void Linking.openURL('https://football-analyzer-chi.vercel.app/oyna').catch(e=>setError(message(e)))}><Text style={ui.link}>Kayıt veya şifre yenileme için web sitesini aç</Text></Pressable></>}
 {!!error&&<Text accessibilityRole="alert" style={ui.error}>{error}</Text>}</View>;
}
