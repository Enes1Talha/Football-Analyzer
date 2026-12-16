"use client";
import {useEffects,EffectsSettings} from './Effects';
import {useEffect,useState} from 'react';
import Social from './Social';
import type {RoomState} from '@/lib/game-room-state';
import Trophies from './Trophies';
import GameLobby,{type AccountInfo,type LobbyTab} from './GameLobby';
import SoloGame from './SoloGame';
import Conquest from './Conquest';
import DailyChallenge from './DailyChallenge';
import BrandLogo from './BrandLogo';
import ProfileAvatar from './ProfileAvatar';
import LeagueStatus,{DailyProgress} from './LeagueStatus';
import {supabase} from '@/lib/supabase';

type Screen='home'|'mode'|'solo'|'friends'|'daily'|'pitch';
const back:Record<Screen,Screen>={home:'home',mode:'home',solo:'mode',friends:'mode',daily:'home',pitch:'mode'};

export default function PlayModes() {
 useEffects();
 const [screen,setScreen]=useState<Screen>('home');
 const [invited,setInvited]=useState<RoomState|null>(null);
 const [active,setActive]=useState(false);
 const [lobbyTab,setLobbyTab]=useState<LobbyTab>('play');
 const [account,setAccount]=useState<AccountInfo|null>(null);
 const [tabRequest,setTabRequest]=useState<{tab:LobbyTab;n:number}|null>(null);
 const [friendsBack,setFriendsBack]=useState<Screen>('mode');
 useEffect(()=>{
  const params=new URLSearchParams(location.search);
  if(params.has('saha'))setScreen('pitch');
  if(params.has('daily'))setScreen('daily');
  if(params.has('friends') || params.has('room') || params.has('group') || location.hash.includes('access_token') || params.has('code')){setFriendsBack('home');setScreen('friends');}
  const {data}=supabase.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY'){setFriendsBack('home');setScreen('friends');setActive(false);}});
  return ()=>data.subscription.unsubscribe();
 },[]);
 function go(next:Screen){setScreen(next);window.scrollTo?.({top:0});}
 function openFriends(tab:LobbyTab,from:Screen){setLobbyTab(tab);setTabRequest(r=>({tab,n:(r?.n||0)+1}));setFriendsBack(from==='friends'?'home':from);go('friends');}
 const backTarget=screen==='friends'?friendsBack:back[screen];
 return <>
  <header className="sticky top-0 z-30 border-b border-pitch-border bg-pitch-dark/95 backdrop-blur">
   <nav aria-label="Ana menü" className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
    {active?<span className="inline-flex items-center"><BrandLogo small/></span>:<button onClick={()=>go('home')} aria-label="UZAT ana ekran" className="inline-flex items-center rounded-lg"><BrandLogo small/></button>}
    {account&&!active&&screen!=='daily'&&<Social key={account.username} enter={room=>{setInvited(room);openFriends('play','home');}}/>}
    {!active&&(account?<button onClick={()=>openFriends('profile',screen)} aria-label="Profilim" className="inline-flex items-center gap-2 rounded-full text-sm text-zinc-300"><span className="hidden sm:inline max-w-[10rem] truncate">{account.displayName||`@${account.username}`}</span><ProfileAvatar photo={account.avatar} small/></button>
     :<button onClick={()=>openFriends('play',screen)} className="rounded-lg border border-pitch-border px-3 text-sm text-zinc-300">Giriş yap</button>)}
   </nav>
  </header>
  <div className="max-w-5xl mx-auto px-4 pt-4 pb-28 sm:px-6 sm:pt-8 space-y-4">
   {!active&&screen!=='home'&&<button onClick={()=>go(backTarget)} className="text-sm text-zinc-400">‹ Geri</button>}
   {screen==='home'&&<section aria-label="Ana ekran" className="mx-auto max-w-xl space-y-4 pt-6 sm:pt-12">
    <button onClick={()=>openFriends(account?'profile':'play','home')} className="w-full flex items-center gap-4 rounded-2xl border border-pitch-border bg-pitch-dark p-5 text-left">
     <ProfileAvatar photo={account?.avatar}/>
     <span className="min-w-0 flex-1">{account?<><span className="block truncate text-xl font-bold">{account.displayName||account.username}</span><span className="block text-sm text-zinc-400">@{account.username}</span></>:<><span className="block text-xl font-bold">Giriş yap</span><span className="block mt-1 text-sm text-zinc-400">Kendi adınla sahaya çık.</span></>}</span>
     {account&&<Trophies small key={account.username}/>}
     <span aria-hidden="true" className="text-neon-cyan">→</span>
    </button>
    <button onClick={()=>go('mode')} className="w-full flex items-center justify-center gap-3 rounded-xl bg-neon-green px-5 py-4 text-xl font-bold text-black"><span aria-hidden="true" className="text-base">▶</span> Oyna</button>
    <button onClick={()=>go('daily')} className="w-full rounded-2xl border border-neon-cyan/40 bg-pitch-dark p-5 text-left">
     <span className="flex items-center justify-between gap-3"><span><span className="block text-lg font-bold text-neon-cyan">Günün yarışı</span><span className="block mt-1 text-sm text-zinc-400">{account?<DailyProgress key={account.username}/>:'Dört oyun · Her oyunda tek hak'}</span></span><span aria-hidden="true" className="text-2xl text-neon-cyan">→</span></span>
    </button>
    {!account&&<EffectsSettings/>}
    {account&&<LeagueStatus key={account.username} onOpen={()=>openFriends('groups','home')}/>}
   </section>}
   {screen==='mode'&&<section aria-label="Oynama biçimi" className="space-y-3">
    <h1 className="text-xl font-bold">Nasıl oynayalım?</h1>
    <button onClick={()=>go('pitch')} className="w-full text-left rounded-2xl border border-neon-green/60 bg-gradient-to-r from-neon-green/10 to-neon-cyan/10 p-5">
     <span className="text-xs font-bold tracking-widest text-neon-cyan">YENİ · SAHA DÜELLOSU</span>
     <span className="block text-2xl font-black">Sahayı Fethet →</span>
     <span className="text-sm text-zinc-300">Bota karşı veya aynı cihazda iki kişi</span>
    </button>
    <div className="grid grid-cols-2 gap-3">
     <button onClick={()=>go('solo')} className="rounded-2xl border border-neon-green/50 bg-neon-green/5 p-5 sm:p-8 text-left"><span className="block text-lg sm:text-2xl font-black text-neon-green">Tek başına</span><span className="block mt-1 text-xs sm:text-sm text-zinc-400">Rekorunu kır</span></button>
     <button onClick={()=>openFriends('play','mode')} className="rounded-2xl border border-neon-cyan/50 bg-neon-cyan/5 p-5 sm:p-8 text-left"><span className="block text-lg sm:text-2xl font-black text-neon-cyan">Arkadaşınla</span><span className="block mt-1 text-xs sm:text-sm text-zinc-400">Oda aç, meydan oku</span></button>
    </div>
   </section>}
   {screen==='pitch'&&<Conquest account={account} onActive={setActive}/>}
   {screen==='solo'&&<SoloGame onActive={setActive}/>}
   {screen==='daily'&&<DailyChallenge onLogin={()=>openFriends('play','daily')}/>}
   <div hidden={screen!=='friends'}><GameLobby invited={invited} onActive={setActive} onAccount={setAccount} tabRequest={tabRequest} onTabChange={setLobbyTab}/></div>
  </div>
  {!active&&<nav aria-label="Alt menü" className="fixed bottom-0 inset-x-0 z-30 border-t border-pitch-border bg-pitch-dark/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"><div className="mx-auto max-w-xl grid grid-cols-3 gap-2 p-3">{([['home','Ana sayfa'],['groups','Ligim'],['profile','Profilim']] as const).map(([id,label])=>{const selected=id==='home'?screen!=='friends'||lobbyTab==='play':screen==='friends'&&(id==='groups'?lobbyTab==='groups':['profile','rivals','leaderboard','history'].includes(lobbyTab));return <button key={id} aria-current={selected?'page':undefined} onClick={()=>id==='home'?go('home'):openFriends(id,'home')} className={`min-h-12 rounded-xl text-sm font-bold ${selected?'border border-neon-green/50 bg-neon-green/5 text-neon-green':'text-zinc-400'}`}>{label}</button>;})}</div></nav>}
 </>;
}
