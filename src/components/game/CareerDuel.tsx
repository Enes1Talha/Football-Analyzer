"use client";
import {playEffect} from './Effects';
import {useEffect,useRef,useState} from 'react';
import {roomAction,type RoomState} from '@/lib/game';
import CareerRoute from './CareerRoute';
import CareerPlayerPicker from './CareerPlayerPicker';
import useRoomClock from './useRoomClock';
const primary='rounded-lg bg-neon-green px-5 py-3 font-bold text-black disabled:opacity-40';
export default function CareerDuel({initial,onExit,onNext}:{initial:RoomState;onExit:()=>void;onNext:(room:RoomState)=>void}) {
 const [state,setState]=useState(initial),[error,setError]=useState(''),[busy,setBusy]=useState(false),[leave,setLeave]=useState(false);
 const [connectionError,setConnectionError]=useState('');
 const pending=useRef(false);
 const [answerFeedback,setAnswerFeedback]=useState('');
 const latest=useRef(initial.serverMs||0);
 const finished=state.status==='finished'||state.status==='void';
 const now=useRoomClock(state,!finished);
 const waiting=state.status==='waiting'||!!state.roundDone;
 const open=!finished&&!waiting&&!!state.career?.length;
 const seconds=Math.max(0,Math.ceil(((state.endsAt||now)-now)/1000));
 function accept(next:RoomState){if(next.matchId!==initial.matchId){onNext(next);return;}
  if((next.serverMs||0)<latest.current)return;
  latest.current=next.serverMs||0;
  setState(old=>old.status==='finished'||old.status==='void'?old:next);
 }
 useEffect(()=>{if(finished)return;let active=true;let timer:ReturnType<typeof setTimeout>;
  async function poll(){try{const next=await roomAction('state',initial.code);if(active){accept(next);setConnectionError('');}}catch(e){if(active)setConnectionError('Bağlantı bekleniyor. Oda kodun korundu; otomatik yeniden deneniyor.');}if(active)timer=setTimeout(poll,250);}
  void poll();
  return()=>{active=false;clearTimeout(timer);};
 },[initial.code,finished]);
 useEffect(()=>{setError('');setAnswerFeedback('');},[state.round]);
 async function act(action:string,value=''){if(pending.current)return;pending.current=true;
  setBusy(true);setError('');setAnswerFeedback('');try{const next=await roomAction(action,state.code,value,state);if(action==='rematch'){onNext(next);return;}accept(next);if(next.incorrect)playEffect('bad');if(next.incorrect)setAnswerFeedback('Başka bir oyuncu seç. Tur devam ediyor.');}
  catch(e){setError((e as Error).message);}finally{pending.current=false;setBusy(false);}
 }
 return <section className="card-glow p-5 sm:p-8 space-y-5">
  <div className="flex justify-between gap-4"><h2 className="text-xl font-bold">Kariyer Rotası</h2><button className="text-sm text-zinc-400" onClick={()=>finished?onExit():setLeave(true)}>Odadan çık</button></div>
  <div className="rounded-xl border border-neon-cyan/30 p-4 text-center" aria-live="polite"><p className="text-xs text-zinc-400">Hedef 300 · Tur {state.round||1}</p><p className="mt-2 text-2xl font-bold"><span className="text-neon-green">Sen {state.myScore||0}</span> — <span className="text-neon-cyan">{state.opponentScore||0} {state.opponent?`@${state.opponent}`:'Rakip'}</span></p></div>
  {!state.opponent&&!finished&&<div className="text-center space-y-2"><p className="text-sm text-zinc-400">Arkadaşına oda kodunu gönder</p><p className="font-mono text-3xl text-neon-cyan tracking-widest">{state.code}</p><button onClick={async()=>{try{await navigator.clipboard.writeText(state.code);}catch{setError('Kodu ekrandan kopyalayabilirsin.');}}}>Kodu kopyala</button></div>}
  {state.status==='waiting'&&<p className="text-sm text-zinc-400">İlk iki kulüple bilirsen 100 puan. Her 8 saniyede yeni kulüp açılır ve 20 puan düşer: 100, 80, 60, 40, 20, 0. Son kulüp açılınca kalan puan da sıfırlanır. Puan kalmasa da cevap verebilirsin. İlk doğru cevap turu bitirir; ilk 300 puana ulaşan maçı kazanır.</p>}
  {!finished&&!waiting&&!open&&<div role="status" className="text-center py-8"><p>Yeni rota açılıyor</p><p className="text-6xl text-neon-green font-black">{Math.max(0,Math.ceil(((state.startsAt||now)-now)/1000))||'…'}</p></div>}
  {open&&<>
   <div className="flex justify-between items-center gap-3"><p className="text-neon-green font-bold">{state.roundPoints===0?'Puan kalmadı · Oyuncuyu bulmaya devam et':`Şimdi bilirsen +${state.roundPoints} puan`}</p><span role="timer" className="font-mono text-neon-cyan shrink-0">{seconds} sn</span></div>
   <CareerRoute stages={state.career||[]} total={state.totalClues||0}/>
   <p className="text-xs text-zinc-400">{state.nextClueAt?`Sonraki kulüp ${Math.max(0,Math.ceil((state.nextClueAt-now)/1000))} saniye sonra açılır.${state.career?.length===(state.totalClues||0)-1?' Son kulüp açılınca puan sıfırlanır.':''}`:'Tüm kulüpler açık · Bu tur artık 0 puan.'}</p>
   <CareerPlayerPicker key={state.round} id="career-duel-answer" feedback={answerFeedback} onEdit={()=>setAnswerFeedback('')} disabled={busy||seconds===0} onSelect={playerId=>void act('career_pick',JSON.stringify({round:state.round,playerId}))}/>
  </>}
  {(state.roundDone||finished)&&<div className="space-y-4" aria-live="polite">
   <h3 className="text-2xl font-bold text-neon-green">{finished?(state.status==='void'?'Maç puansız kapandı':state.won?'Maçı kazandın!':'Rakibin maçı kazandı'):state.lastRoundPoints?`${state.roundWon?'Sen':'Rakibin'} +${state.lastRoundPoints} puan`:'Tur bitti · 0 puan'}</h3>
   {state.answer&&<p className="text-xl font-bold">{state.answer}</p>}
   {!!state.career?.length&&<CareerRoute stages={state.career} total={state.career.length}/>}
   {state.careerSource&&<a href={state.careerSource} target="_blank" rel="noreferrer" className="text-xs text-zinc-500 underline">Kariyer kaynağı</a>}
   <p className="text-sm text-zinc-400">{finished?state.reason:'Puanlar korundu. İkiniz de hazır olduğunuzda sıradaki tur başlar.'}</p>
   {finished&&state.status==='finished'&&<p className="text-sm text-zinc-400">Arkadaş rekabetine bir maç sonucu yazıldı. Tur puanı ile sıralama puanı ayrıdır.</p>}
  </div>}
  {!finished&&waiting&&<div className="space-y-2"><button className={primary} disabled={busy||state.ready} onClick={()=>void act('career_ready',String(state.round||0))}>{state.ready?'Hazırsın':state.roundDone?'Sonraki tura hazırım':'Hazırım'}</button><p className="text-xs text-zinc-400">{state.opponentReady?'Rakibin hazır.':'Rakibinin hazır olması bekleniyor.'}</p></div>}
  {finished&&<div className="flex flex-wrap gap-4">{state.opponent&&<button className={primary} disabled={busy} onClick={()=>void act('rematch')}>Yeni maç · Skorlar sıfırlanır</button>}<button onClick={onExit}>Lobiye dön</button></div>}
  {leave&&!finished&&<div className="space-y-3 border border-neon-yellow/30 rounded-lg p-4"><p className="text-sm">Başlamış maçı bırakmak, tur arasında da olsan mağlubiyet sayılır.</p><button className="text-neon-yellow mr-4" disabled={busy} onClick={()=>void act('leave')}>Maçı bırak</button><button onClick={()=>setLeave(false)}>Devam et</button></div>}
  {error&&<p role="alert" className="text-sm text-neon-yellow">{error}</p>}
 {connectionError&&<p role="status" className="text-sm text-neon-yellow">{connectionError}</p>}</section>;
}
