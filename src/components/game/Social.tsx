"use client";
import {playEffect} from './Effects';
import {useEffect,useRef,useState} from 'react';
import {supabase} from '@/lib/supabase';
import {friendLists,challengeGames,discoveryText,discoveryHelp,initialView,socialController,type ChallengeKind} from '@/lib/game-social';
import type {RoomState} from '@/lib/game-room-state';

export function DiscoveryBadge({event='' }:{event?:string}) {
 const [label,setLabel]=useState('');
 useEffect(()=>{
  let current=true;
  setLabel('');
  void (async()=>{
   const {data,error}=await supabase.rpc('game_discovery',{p_event:event});
   if(current&&!error)setLabel(discoveryText(data));
  })().catch(()=>{});
  return ()=>{current=false;};
 },[event]);
 if(!label)return null;
 return event?<p className="text-neon-cyan text-sm font-bold" role="status">{label}</p>:
   <details className="text-sm"><summary className="cursor-pointer text-neon-cyan">{label}</summary><p className="mt-2 text-zinc-400">{discoveryHelp}</p></details>;
}

export default function Social({enter}:{enter:(room:RoomState)=>void}){
 const [view,update]=useState(initialView);
 const [kind,setKind]=useState<ChallengeKind>('clubs');
 const dialog=useRef<HTMLDialogElement>(null);
 const controller=useRef<ReturnType<typeof socialController>|null>(null);
 const onEnter=useRef(enter);
 onEnter.current=enter;
 useEffect(()=>{
  const c=socialController(async args=>{
    const {data,error}=await supabase.rpc('game_social',args);
    if(error)throw error;
    return data;
  },update,room=>onEnter.current(room));
  controller.current=c;
  const sync=()=>c.pause(document.hidden);
  document.addEventListener('visibilitychange',sync);
  const url=new URL(location.href);
  if(url.searchParams.has('friends')){
   url.searchParams.delete('friends');
   history.replaceState(history.state,'',url);
   c.open();
  }else if(document.hidden)sync();else void c.run();
  return ()=>{document.removeEventListener('visibilitychange',sync);c.stop();};
 },[]);
 useEffect(()=>{
  if(view.open)dialog.current?.showModal();else dialog.current?.close();
 },[view.open]);
 const {online,invite,visible,busy}=view;
 const incoming=invite&&!invite.mine?invite.id:null;
 useEffect(()=>{if(incoming)playEffect('invite');},[incoming]);
 const {received,sent,friends,others}=friendLists(view);
 const [username,setUsername]=useState('');
 const add=()=>{if(username.trim())void controller.current?.run('add_friend',undefined,undefined,username.trim().toLowerCase());};
 useEffect(()=>{if(view.note==='Arkadaşlık isteği gönderildi.')setUsername('');},[view.note,busy]);
 const primary="rounded-xl min-h-12 bg-neon-green text-black font-bold px-4 disabled:opacity-50";
 const secondary="rounded-xl min-h-12 border border-pitch-border px-4 text-zinc-200 disabled:opacity-50";
 return <>
  <button type="button" aria-label={'Çevrim içi arkadaşlar, '+online.length} className="ml-auto flex items-center px-2 sm:px-3 h-11 gap-1 sm:gap-2 rounded-full border border-neon-green/40 bg-neon-green/5" onClick={()=>controller.current?.open()}>
   <svg className="hidden sm:block" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2M16 4a4 4 0 0 1 0 8m2 2q4 1 4 7"/></svg>
   <span className="text-xs sm:text-sm font-bold">Arkadaşlarım</span>
   <span className="text-xs"><span className={visible?'text-neon-green':'text-zinc-500'}>● {visible?online.length:'Gizli'}</span></span>
   {!!received.length&&<span aria-label="Gelen arkadaşlık istekleri" className="rounded-full bg-neon-cyan text-black px-1.5 text-xs font-bold">{received.length}</span>}
  </button>
  <dialog ref={dialog} onCancel={e=>{e.preventDefault();controller.current?.close();}} aria-labelledby="social-title"
   className="bg-[#101111] text-white rounded-2xl border border-neon-green/30 p-5 w-[92vw] max-w-md max-h-[85dvh] overflow-auto m-auto backdrop:bg-black/80">
   <div className="space-y-4">
    <h2 id="social-title" className="text-2xl font-bold">{invite?(invite.mine?'Yanıt bekleniyor':'Maç daveti'):'Arkadaşlar'}</h2>
    {invite?<div className="space-y-4">
     <p className="text-neon-green text-xl font-bold break-all">@{invite.name}</p>
     <p>{challengeGames[invite.kind]}</p>
     <p className="text-sm text-zinc-400">Arkadaş maçı · {invite.seconds} sn kaldı</p>
     <div className="grid gap-2">
      {!invite.mine&&<button className={primary} disabled={busy} onClick={()=>controller.current?.run('accept',invite.id)}>Kabul et</button>}
      <button className={secondary} disabled={busy} onClick={()=>controller.current?.run(invite.mine?'cancel':'decline',invite.id)}>{invite.mine?'Daveti geri çek':'Reddet'}</button>
     </div>
    </div>:<>
     <label className="block text-neon-cyan font-bold" htmlFor="friend-username">Arkadaş ekle</label>
     <form className="flex gap-2" onSubmit={e=>{e.preventDefault();add();}}>
      <input id="friend-username" aria-label="Arkadaşının kullanıcı adı" placeholder="@kullanıcı_adı" className="min-w-0 flex-1 bg-black border border-pitch-border rounded-xl px-3" value={username} maxLength={21} autoCapitalize="none" autoComplete="off" onChange={e=>setUsername(e.target.value)}/>
      <button className={primary} disabled={busy||!username.trim()}>Ekle</button>
     </form>
     {view.note&&<p role="status" className="text-sm text-neon-cyan">{view.note}</p>}
     {!!received.length&&<h3 className="text-neon-cyan font-bold">Gelen istekler · {received.length}</h3>}
     {received.map(p=><div key={p.id} className="flex flex-wrap items-center gap-2">
      <strong className="mr-auto break-all">@{p.name}</strong>
      <button className={primary} disabled={busy} onClick={()=>controller.current?.run('accept_friend',p.id)}>Kabul et</button>
      <button className={secondary} disabled={busy} onClick={()=>controller.current?.run('reject_friend',p.id)}>Reddet</button>
     </div>)}
     {sent.map(p=><div key={p.id} className="flex flex-wrap items-center gap-2 text-sm">
      <span className="mr-auto break-all">@{p.name} · Bekliyor</span>
      <button className="text-neon-cyan min-h-11" disabled={busy} onClick={()=>controller.current?.run('withdraw_friend',p.id)}>Geri çek</button>
     </div>)}
     {visible&&online.length>0&&<><label className="block text-sm">Arkadaş maçı · Lig puanı vermez
      <select className="block w-full rounded-xl bg-black border border-pitch-border mt-2 p-3" value={kind} onChange={e=>setKind(e.target.value as ChallengeKind)}>
       {Object.entries(challengeGames).map(([id,name])=><option key={id} value={id}>{name}</option>)}
      </select></label>
     </>}
     <h3 className="font-bold">Arkadaşlarım · {friends.length}</h3>
     {!friends.length&&<p className="text-sm text-zinc-400">İsteğin kabul edilince arkadaşın burada görünecek.</p>}
     {friends.map(p=><div key={p.id} className="flex items-center gap-2">
      <div className="min-w-0 flex-1"><p className="truncate">@{p.name}</p>
       <span className={p.online?'text-xs text-neon-green':'text-xs text-zinc-400'}>{p.online?'● Çevrim içi':visible?'Çevrim dışı':'Durum gizli'}</span></div>
      {p.online&&<button className={primary} disabled={busy} onClick={()=>controller.current?.run('send',p.id,kind)}>Davet et</button>}
      <button aria-label={'@'+p.name+' arkadaşlıktan çıkar'} className="text-zinc-400 min-h-11 px-2 text-sm" disabled={busy} onClick={()=>{if(window.confirm('@'+p.name+' arkadaş listenden çıkarılsın mı?'))void controller.current?.run('remove_friend',p.id);}}>Çıkar</button>
     </div>)}
     {visible&&<>
      {!!others.length&&<h3 className="text-sm text-zinc-400">Lig arkadaşları ve eski rakipler</h3>}

      {others.map(p=><div key={p.id} className="flex justify-between gap-3 items-center"><span className="truncate"><span className="text-neon-green">●</span> @{p.name}</span>
       <button className={primary} disabled={busy} onClick={()=>controller.current?.run('send',p.id,kind)}>Davet et</button></div>)}</>}
     <p className="text-xs text-zinc-400">Arkadaşların, lig üyeleri ve eski rakiplerin {visible?'seni çevrim içi görebilir.':'seni göremez.'}</p>
     <div className="flex justify-between gap-2"><button className="text-neon-cyan text-sm" disabled={busy} onClick={()=>controller.current?.run(visible?'hide':'show')}>{visible?'Görünmez ol':'Çevrim içi ol'}</button>
     <button className={secondary} disabled={busy} onClick={()=>controller.current?.close()}>Kapat</button></div>
    </>}
    {invite&&view.note&&<p role="status" className="text-sm text-neon-cyan">{view.note}</p>}
   </div>
  </dialog>
 </>;
}
