import {useEffect,useState} from 'react';
import {AppState} from 'react-native';
import type {Session} from '@supabase/supabase-js';
import {client,message} from './client';
export function useSession(){
 const [session,setSession]=useState<Session|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{if(!client){setLoading(false);return;}let active=true,changed=false;
 const {data}=client.auth.onAuthStateChange((_event,next)=>{changed=true;if(active){setSession(next);setLoading(false);setError('');}});
 void client.auth.getSession().then(({data,error})=>{if(!active||changed)return;if(error)setError(message(error));setSession(data.session);setLoading(false);}).catch(e=>{if(active){setError(message(e));setLoading(false);}});
 const refresh=(state:string)=>{if(state==='active')client!.auth.startAutoRefresh();else client!.auth.stopAutoRefresh();};refresh(AppState.currentState??'active');
 const listener=AppState.addEventListener('change',refresh);
 return()=>{active=false;data.subscription.unsubscribe();listener.remove();client!.auth.stopAutoRefresh();};
 },[]);
 return {session,loading,error};
}
