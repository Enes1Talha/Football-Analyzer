"use client";
import {playEffect} from './Effects';
import AnswerFeedback from "./AnswerFeedback";
import { useEffect, useRef, useState } from "react";
import { players, searchPlayers, resolveClub, duelClubs as clubs, matchingClubs } from "../../../football-analyzer-mobile/game/data";
import { roomAction, RoomState } from "@/lib/game";
import { mergeRoomState } from "@/lib/game-room-state";
import { clubStartsAt, countdownSeconds } from "@/lib/room-clock";
import useRoomClock from "./useRoomClock";

const button = "rounded-lg bg-neon-green px-5 py-3 font-mono text-sm font-bold text-black disabled:opacity-40";
const input = "w-full rounded-lg border border-pitch-border bg-pitch-dark p-4 text-white focus:outline-none focus:ring-1 focus:ring-neon-green";

export default function RankedDuel({ initial, onExit, onNext }: { initial: RoomState; onExit: () => void; onNext:(room:RoomState)=>void }) {
  const [state, setState] = useState(initial);
 const [connectionError,setConnectionError]=useState('');
 const pending=useRef(false);
  const [clubList, setClubList] = useState<'all'|'search'|null>(null);
  const [team, setTeam] = useState(initial.team || "");
  const [query, setQuery] = useState("");
  const [dismissed,setDismissed]=useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const finished = state.status === "finished" || state.status === "void";
  const now = useRoomClock(state, !finished);
  const deadline = useRef<{ round?: number; at: number | null }>({ round: state.round, at: clubStartsAt(state) });
  if (deadline.current.round !== state.round || state.remaining === null) deadline.current = { round: state.round, at: clubStartsAt(state) };
  else if (state.startsAt != null) deadline.current.at = state.startsAt;
  else if (deadline.current.at === null) deadline.current.at = clubStartsAt(state);
  const remaining = deadline.current.at === null ? state.remaining : countdownSeconds(deadline.current.at, now);
  function accept(next: RoomState) {
    if(next.matchId!==initial.matchId){onNext(next);return;}
    setState((previous) => mergeRoomState(previous, next));
  }
  useEffect(() => {
    if (finished) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try { const next = await roomAction("state", initial.code); if (active) { accept(next); setConnectionError(""); } }
      catch (e) { if (active) setConnectionError('Bağlantı bekleniyor. Oda kodun korundu; otomatik yeniden deneniyor.'); }
      if (active) timer = setTimeout(poll, 250);
    }
    void poll();
    return () => { active = false; clearTimeout(timer); };
  }, [initial.code, finished]);
  useEffect(()=>{setClubList(null);setTeam("");setQuery("");setDismissed(false);setFeedback("");setConfirmLeave(false);},[state.round]);
  async function act(action: string, value = "") {
    if(pending.current)return; pending.current=true;
    setBusy(true); setError("");
    try {
      const next = await roomAction(action, state.code, value, state);
      if(action==='rematch'){onNext(next);return;}
      if(next.incorrect)playEffect('bad');if (next.incorrect) setFeedback("Bu eşleşme için başka bir futbolcu dene.");
      else { accept(next); setFeedback(""); }
    } catch (e) { setError((e as Error).message); }
    finally { pending.current=false; setBusy(false); }
  }
  const suggestions = dismissed?[]:searchPlayers(query);
  const options = clubList === "search" ? matchingClubs(team) : clubs;
  const open = Boolean(state.opponentTeam) && (remaining === 0 || state.remaining === 0);
  return <section className="card-glow p-5 sm:p-8 space-y-6">
    <div className="flex justify-between gap-4 font-mono text-xs text-zinc-400">
      <span>{state.opponent ? `RAKİP: @${state.opponent}` : "RAKİBİN BEKLENİYOR"}</span>
      <button onClick={() => finished ? onExit() : setConfirmLeave(true)}>Odadan çık</button>
    </div>
    {confirmLeave && !finished && <div className="rounded-lg border border-neon-yellow/30 p-4 space-y-3">
      <p className="text-sm">Maç başladıktan sonra veya turlar arasında çıkmak mağlubiyet sayılır. İlk tur başlamadan çıkarsan puan değişmez.</p>
      <div className="flex gap-4"><button disabled={busy} onClick={() => void act("leave")} className="text-neon-yellow">Çıkışı onayla</button><button onClick={() => setConfirmLeave(false)}>Vazgeç</button></div>
    </div>}
    {state.clubsMatch&&<div className="text-center space-y-2"><p className="text-sm text-zinc-400">Tur {state.round||1}/3</p><p className="text-2xl font-bold"><span className="text-neon-green">Sen {state.myScore||0}</span> – <span className="text-neon-cyan">{state.opponentScore||0} Rakip</span></p></div>}
    {!finished && !state.opponent && <div className="rounded-xl border border-neon-cyan/30 p-5 text-center space-y-3">
      <p className="font-mono text-xs text-zinc-400">ODA KODU</p>
      <p className="font-mono text-3xl font-bold tracking-widest text-neon-cyan">{state.code}</p>
      <button className="text-neon-cyan text-sm" onClick={async () => {
        try { await navigator.clipboard.writeText(state.code); setCopied(true); }
        catch { setError("Kod kopyalanamadı. Ekrandaki kodu arkadaşına iletebilirsin."); }
      }}>{copied ? "Kod kopyalandı" : "Kodu kopyala"}</button>
    </div>}
    {!finished && !state.roundDone && state.remaining === null && <>
      <h2 className="text-xl font-black">Takımını gizli seç</h2>
      <p className="font-mono text-sm text-zinc-400">İkiniz de hazır olduğunuzda 3 saniyelik geri sayım başlayacak.</p>
      <div className="min-w-0 space-y-2" onKeyDown={e=>{if(e.key==='Escape')setClubList(null);}}>
        <label htmlFor="club" className="block text-sm">Senin takımın</label>
        <input id="club" autoComplete="off" disabled={!!state.team || busy} className={input} value={state.team || team}
          onChange={e=>{setTeam(e.target.value);setClubList('search');setError('');}} placeholder="Takım adı yaz" />
        {!state.team && <>
          <button type="button" disabled={busy} aria-expanded={!!clubList} aria-controls="duel-clubs"
            className="flex min-h-12 w-full items-center justify-between rounded-lg border border-neon-green/50 bg-neon-green/5 px-4 py-3 font-bold text-neon-green"
            onClick={()=>setClubList(clubList==='all'?null:'all')}>
            {clubList==='all'?'Listeyi kapat':'Tüm takımları göster'}<span aria-hidden="true">{clubList==='all'?'▴':'▾'}</span>
          </button>
          <div id="duel-clubs" hidden={!clubList} key={clubList+team} className="max-h-56 overflow-y-auto overscroll-contain rounded-lg border border-pitch-border bg-pitch-dark">
            {clubList && options.map(club=><button type="button" key={club} disabled={busy}
              className="block min-h-12 w-full border-b border-pitch-border px-4 py-3 text-left last:border-0 hover:bg-white/10 focus:bg-white/10"
              onClick={()=>{setTeam(club);setClubList(null);setError('');}}>{club}</button>)}
            {!options.length && <p className="p-3 text-sm text-zinc-400">Takım bulunamadı.</p>}
          </div>
        </>}
      </div>
      <button disabled={!!state.team || busy} className={button} onClick={() => {
        const canonical = resolveClub(team);
        if (!canonical) { setError("Listeden bir takım seç."); return; }
        void act("ready", canonical);
      }}>{state.team ? "Seçimin kilitlendi" : "Hazırım"}</button>
      <p className="text-sm text-zinc-400">{state.opponentReady ? "Rakibin hazır · Takımı gizli" : "Rakibin seçimi bekleniyor · Takımı gizli"}</p>
      <p className="text-xs text-zinc-500">{clubs.length} kulüp · {players.length} futbolcu. Cevapsız veya aynı takım eşleşmeleri tur sayılmaz; yeniden takım seçersiniz.</p>
    </>}
    {!finished && state.remaining !== null && !open && <div aria-live="polite" className="py-12 text-center"><p className="font-mono text-neon-cyan">TAKIMLAR AÇILIYOR</p><p className="text-8xl font-black neon-text-green mt-6">{remaining || "…"}</p>{remaining === 0 && <p className="mt-3 text-sm text-zinc-400">Sunucuyla eşitleniyor…</p>}</div>}
    {open && <div className="text-center space-y-3"><h2 className="text-2xl font-black">{state.team}</h2><p className="text-neon-cyan">×</p><h2 className="text-2xl font-black">{state.opponentTeam}</h2></div>}
    {open && !finished && !state.roundDone && <>
      <label htmlFor="answer" className="block text-sm">İki takımda da oynamış futbolcuyu ilk sen bul</label>
      <input id="answer" aria-invalid={!!feedback} aria-describedby={feedback?"clubs-feedback":undefined} className={`${input} ${feedback?"answer-wrong":""}`} value={query} onChange={(e) => { setQuery(e.target.value); setFeedback("");setDismissed(false); }} placeholder="Futbolcu adı" />
      {feedback&&<AnswerFeedback id="clubs-feedback" message={feedback} disabled={busy} onRetry={()=>{setQuery("");setFeedback("");setDismissed(false);document.getElementById("answer")?.focus();}}/>}
      {suggestions.map((player) => <button key={player.id} disabled={busy} className="block w-full text-left rounded-lg bg-pitch-muted p-3 disabled:opacity-40" onClick={() => {setQuery(player.name);setDismissed(true);void act("answer", player.id);}}>{player.name}</button>)}
      {!dismissed && query.length >= 2 && suggestions.length === 0 && <p className="text-zinc-400">Bu isim henüz oyuncu havuzunda yok.</p>}

      <button onClick={() => setConfirmLeave(true)} className="text-sm text-zinc-400">Pes et</button>
    </>}
    {state.roundDone&&!finished&&<div className="rounded-xl border border-neon-cyan/30 p-5 space-y-3 text-center"><h2 className="text-xl font-bold text-neon-green">{state.roundWon?"Turu kazandın!":"Rakibin turu kazandı"}</h2><p>{state.answer}</p><button className={button} disabled={busy||state.ready} onClick={()=>void act("next_round",String(state.round))}>{state.ready?"Rakibin bekleniyor…":"Sonraki tur"}</button><p className="text-xs text-zinc-400">İkiniz de devam edince yeni takımlar seçilir.</p></div>}
    {!finished&&state.reason&&!state.roundDone&&<p role="status" className="text-sm text-neon-yellow">{state.reason}</p>}
    {finished && <div aria-live="polite" className="rounded-xl border border-pitch-border p-5 text-center space-y-3">
      <h2 className={`text-3xl font-black ${state.won ? "text-neon-green" : "text-neon-cyan"}`}>{state.status === "void" ? "Puan değişmedi" : state.won ? "Kazandın!" : "Bu kez rakibin kazandı"}</h2>
      <p className="text-sm text-zinc-400">{state.reason}{state.answer ? ` · ${state.answer}` : ""}</p>
      {state.status === "finished" && <p className="text-sm">Sonuç iki hesabın geçmişine kaydedildi.</p>}
      {state.opponent&&<button className={button} disabled={busy} onClick={()=>void act('rematch')}>Rövanş · Aynı rakiple tekrar oyna</button>}
      <button className="block mx-auto text-sm text-zinc-400" onClick={onExit}>Lobiye dön</button>
    </div>}
    {!!error && <p role="alert" className="text-neon-yellow text-sm">{error}</p>}
  {connectionError&&<p role="status" className="text-sm text-neon-yellow">{connectionError}</p>}</section>;
}
