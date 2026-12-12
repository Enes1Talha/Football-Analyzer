"use client";
import {useEffect,useRef,useState} from 'react';
import {roomAction,type RoomState} from '@/lib/game';
import GameIcon from './GameIcon';
const games=[['clubs','İki Kulüp, Bir İsim'],['anagram','Karışık Harfler'],['career','Kariyer Rotası'],['more_less','Hangisi Daha Fazla?']] as const;
export default function RoomGames({initial,onNext,onState}:{initial:RoomState;onNext:(room:RoomState)=>void;onState?:(room:RoomState)=>void}){
 const [state,setState]=useState(initial),[error,setError]=useState(''),[busy,setBusy]=useState(false),[expanded,setExpanded]=useState(false),[difficulty,setDifficulty]=useState('medium');
 const pending=useRef(false);
 const stateCallback=useRef(onState);stateCallback.current=onState;
 const callback=useRef(onNext);callback.current=onNext;
 useEffect(()=>{let alive=true;let timer:ReturnType<typeof setTimeout>;
  async function poll(){try{const next=await roomAction('state',initial.code);if(alive){if(next.matchId!==initial.matchId){callback.current(next);return;}setState(old=>(next.serverMs||0)<(old.serverMs||0)?old:next);stateCallback.current?.(next);setError('');}}catch(e){if(alive)setError((e as Error).message);}if(alive)timer=setTimeout(poll,1000);}
  void poll();return()=>{alive=false;clearTimeout(timer);};
 },[initial.code,initial.matchId]);
 const finished=state.status==='finished'||state.status==='void';
 const available=!!state.opponent&&(finished||(state.status==='waiting'&&!state.ready&&!state.opponentReady&&!state.team&&!state.myScore&&!state.opponentScore));
 async function act(action:string,value=''){if(pending.current)return;pending.current=true;setBusy(true);setError('');try{const next=await roomAction(action,state.code,value,state);if(next.matchId!==initial.matchId)callback.current(next);else setState(old=>(next.serverMs||0)<(old.serverMs||0)?old:next);}catch(e){setError((e as Error).message);}finally{pending.current=false;setBusy(false);}}
 const proposal=state.proposal;
 const dialog=useRef<HTMLDialogElement>(null);
 const incoming=proposal&&!proposal.mine?proposal.id:null;
 useEffect(()=>{
  const el=dialog.current;
  if(!incoming||!el)return;
  el.showModal();
  return ()=>el.close();
 },[incoming]);
 const label=proposal && <strong>{games.find(g=>g[0]===proposal.kind)?.[1]}{proposal.kind==='anagram'?` · ${({easy:'Kolay',medium:'Orta',hard:'Zor'})[proposal.difficulty]}`:''}</strong>;
 return <section className="rounded-xl border border-pitch-border p-4 space-y-3" aria-label="Oda oyunları"><div className="flex items-center justify-between gap-3"><span className="text-xs text-zinc-400">Oda <strong className="text-neon-cyan">{initial.code}</strong> · Aynı rakiple devam</span>{available&&!proposal&&<button className="text-sm text-neon-green" onClick={()=>setExpanded(!expanded)}>Oyun değiştir</button>}</div>
 {proposal ? proposal.mine ? (
  <div className="space-y-3" role="status">
   <p>Önerin gönderildi · {label}</p>
   <p className="text-xs text-zinc-400">Rakibinin onayı bekleniyor.</p>
   <button disabled={busy} className="text-sm text-zinc-400" onClick={()=>void act('cancel_game',proposal.id)}>Öneriyi iptal et</button>
  </div>
 ) : (
  <dialog ref={dialog} aria-labelledby="invite-title" className="m-auto w-[90%] max-w-sm rounded-2xl border border-neon-green/50 bg-pitch-dark p-6 text-white backdrop:bg-black/80"
   onCancel={e=>{e.preventDefault();void act('cancel_game',proposal.id)}}>
   <div className="space-y-4">
    <div className="text-neon-green"><GameIcon kind={proposal.kind}/></div>
    <h2 id="invite-title" className="text-xl font-bold break-words">{state.opponent?'@'+state.opponent:'Rakibin'} {finished&&proposal.kind===(state.gameKind||'clubs')?'rövanş istiyor':'oyun öneriyor'}</h2>
    <p className="text-neon-cyan">{label}</p>
    {error&&<p role="alert">{error}</p>}
    <div className="grid grid-cols-2 gap-3">
     <button disabled={busy} className="rounded-xl bg-neon-green py-3 text-black font-bold" onClick={()=>void act('accept_game',proposal.id)}>Kabul et</button>
     <button disabled={busy} className="rounded-xl border border-pitch-border py-3" onClick={()=>void act('cancel_game',proposal.id)}>Reddet</button>
    </div>
   </div>
  </dialog>
 ):expanded&&available?<><div className="grid grid-cols-2 gap-2">{games.map(([id,name])=><button disabled={busy} key={id} className="flex items-center gap-2 rounded-lg border border-pitch-border p-3 text-left text-sm" onClick={()=>void act('propose_game',id+':'+difficulty)}><GameIcon kind={id}/>{name}</button>)}</div><label className="block text-sm text-zinc-400">Karışık Harfler zorluğu<select className="ml-2 rounded bg-pitch-dark p-2" value={difficulty} onChange={e=>setDifficulty(e.target.value)}><option value="easy">Kolay · 5 sn</option><option value="medium">Orta · 10 sn</option><option value="hard">Zor · 20 sn</option></select></label></>:!available&&<p className="text-xs text-zinc-500">Oyun değişikliği, ikiniz odadayken hazır olmadan veya maç sonunda yapılır.</p>}
 {error&&<p role="alert" className="text-sm text-neon-yellow">{error}</p>}</section>;
}
