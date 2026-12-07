import {useEffect,useState} from 'react';
import {ActivityIndicator,AppState,Pressable,Text,View} from 'react-native';
import {client,message} from './client';
import {ui} from './styles';
interface Group{code:string;name:string}
interface Row{id:string;username:string;rank:number;points:number;daily_points:number;match_points:number;played:number;wins:number;draws:number;losses:number}
interface Board{weekStart:string;weekEnd:string;board:Row[]}
export default function League({userId}:{userId:string}){
 const [groups,setGroups]=useState<Group[]>([]),[code,setCode]=useState(''),[previous,setPrevious]=useState(false),[board,setBoard]=useState<Board|null>(null),[expanded,setExpanded]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(true),[retry,setRetry]=useState(0);
 useEffect(()=>{let active=true;setLoading(true);setError('');void(async()=>{try{const result=await client!.rpc('game_group');if(result.error)throw result.error;if(active){setGroups(result.data.groups);setCode(old=>result.data.groups.some((g:Group)=>g.code===old)?old:result.data.groups[0]?.code||'');}}catch(e){if(active)setError(message(e));}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[retry]);
 useEffect(()=>{if(!code){setBoard(null);return;}let active=true,pending=false;setBoard(null);setError('');setExpanded('');
 async function refresh(){if(pending)return;pending=true;try{const result=await client!.rpc('game_league',{p_action:'board',p_code:code,p_kind:'all',p_previous:previous});if(result.error)throw result.error;if(active){setBoard(result.data);setError('');}}catch(e){if(active)setError(message(e));}finally{pending=false;}}
 void refresh();const timer=setInterval(()=>{if(AppState.currentState==='active')void refresh();},30000);const listener=AppState.addEventListener('change',state=>{if(state==='active')void refresh();});return()=>{active=false;clearInterval(timer);listener.remove();};
 },[code,previous,retry]);
 return <View style={ui.card}><Text style={ui.title}>Arkadaş ligi</Text>{loading?<ActivityIndicator color="#39ff14"/>:groups.length===0?<Text style={ui.muted}>Henüz bir lige katılmadın. Web sitesinde katıldığın ligler burada da görünür.</Text>:<>
 {groups.map(g=><Pressable key={g.code} accessibilityRole="button" accessibilityState={{selected:code===g.code}} style={ui.row} onPress={()=>setCode(g.code)}><Text style={code===g.code?ui.green:ui.text}>{g.name}</Text><Text style={ui.muted}>{code===g.code?'✓':''}</Text></Pressable>)}
 <View style={ui.row}>{[false,true].map(value=><Pressable key={String(value)} accessibilityRole="button" accessibilityState={{selected:previous===value}} onPress={()=>setPrevious(value)}><Text style={previous===value?ui.green:ui.muted}>{value?'Geçen hafta':'Bu hafta'}</Text></Pressable>)}</View>
 {board?<><Text style={ui.muted}>{board.weekStart} – {board.weekEnd} · Türkiye saati</Text>{board.board.map(p=><View key={p.id}><Pressable accessibilityRole="button" accessibilityState={{expanded:expanded===p.id}} style={ui.row} onPress={()=>setExpanded(old=>old===p.id?'':p.id)}><Text style={[ui.text,{flex:1},p.id===userId&&ui.green]}>#{p.rank} @{p.username}</Text><Text style={ui.green}>{p.points} puan ▾</Text></Pressable>{expanded===p.id&&<View style={ui.card}><Text style={ui.text}>Günlük yarış: {p.daily_points??p.points} puan</Text><Text style={ui.text}>Lig maçları: {p.match_points??0} puan · {p.played} maç</Text><Text style={ui.muted}>{p.wins} G · {p.draws??0} B · {p.losses} M</Text></View>}</View>)}<Text style={ui.muted}>Yalnızca lig içinden açılan maçlar puan verir. Mobil oda ekranı hazırlanıyor; maçları şimdilik web sitesinden oynayabilirsin.</Text></>:!error&&<ActivityIndicator color="#39ff14"/>}</>}
 {!!error&&<Text accessibilityRole="alert" style={ui.error}>{error}</Text>}<Pressable accessibilityRole="button" onPress={()=>setRetry(n=>n+1)}><Text style={ui.link}>Yenile</Text></Pressable></View>;
}
