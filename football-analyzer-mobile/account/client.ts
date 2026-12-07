import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {createClient,processLock} from '@supabase/supabase-js';
const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
const key=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const configured=!!url&&!!key;
export const client=configured?createClient(url!,key!,{auth:{storage:AsyncStorage,storageKey:'uzat-mobile-auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,lock:processLock}}):null;
export function message(error:unknown){const e=error as {code?:string;message?:string};if(e.code==='invalid_credentials')return 'E-posta veya şifre hatalı.';if(e.code==='email_not_confirmed')return 'Önce e-postandaki bağlantıyla hesabını doğrula.';return e.message||'Bağlantı kurulamadı. Tekrar dene.';}
