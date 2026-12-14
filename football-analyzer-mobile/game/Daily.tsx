import {playEffect} from "./Effects";
import {DiscoveryBadge} from "../game/Social";
import AnagramLetters from './AnagramLetters';
import { useEffect, useRef, useState } from "react";
import { AppState, Share, View } from "react-native";
import { rpc } from "../account/api";
import { Button, Choices, Feedback, HowToPlay, Txt, s, names, type Kind, LoadingCard } from "../ui";
import PlayerPicker from "./PlayerPicker";
import {
  Comparison,
  Route,
  type Stage,
  type ComparisonQuestion,
} from "./Questions";
interface State {
  day: string;
  started: boolean;
  completed: boolean;
  points: number;
  correct?: boolean;
  teams?: string[];
  answers?: { id: string; name: string }[];
  question?: Partial<ComparisonQuestion> & {
    puzzle?: string;
    playerName?: string;
    stages?: Stage[];
    total?: number;
  };
  availablePoints?: number;
  endsAt?: number;
  serverMs: number;
}
interface Board {
  from: string;
  until: string;
  participants: number;
  me: { rank: number; points: number } | null;
  rows: {
    username: string;
    points: number;
    played: number;
    rank: number;
    me: boolean;
  }[];
}
export default function Daily() {
  const [kind, setKind] = useState<Kind>("clubs"),
    [state, setState] = useState<State | null>(null),
    [board, setBoard] = useState<Board | null>(null),
    [period, setPeriod] = useState("week"),
    [retry,setRetry] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [selected, setSelected] = useState<{ id: string; name: string } | null>(
      null,
    ),
    [seconds, setSeconds] = useState(0);
  const version = useRef(0),
    pending = useRef(false),
    mutationVersion = useRef(0),
    clock = useRef({ server: 0, local: 0 });
  function accept(next: State) {
    clock.current = { server: next.serverMs, local: performance.now() };
    setState(next);
    setSeconds(
      Math.max(0, Math.ceil(((next.endsAt || 0) - next.serverMs) / 1000)),
    );
  }
  useEffect(() => {
    const v = ++version.current;
    let active = true,
      reading = false;
    setState(null);
    setBoard(null);
    setSelected(null);
    setError("");
    async function load() {
      if (reading || pending.current) return;
      reading = true;
      const mutation = mutationVersion.current;
      try {
        const [next, b] = await Promise.all([
          rpc<State>("game_solo_daily", { p_kind: kind }),
          rpc<Board>("game_solo_board", { p_kind: kind, p_period: period }),
        ]);
        if (
          active &&
          v === version.current &&
          !pending.current &&
          mutation === mutationVersion.current
        ) {
          accept(next);
          setBoard(b);
          setError("");
        }
      } catch (e) {
        if (active) setError((e as Error).message);
      } finally {
        reading = false;
      }
    }
    void load();
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void load();
    }, 30000);
    const sub = AppState.addEventListener("change", (st) => {
      if (st === "active") void load();
    });
    return () => {
      active = false;
      clearInterval(timer);
      sub.remove();
    };
  }, [kind, period,retry]);
  async function act(action: string, answer = "") {
    if (!state || pending.current) return;
    pending.current = true;
    mutationVersion.current++;
    setBusy(true);
    setError("");
    try {
      const next=await rpc<State>("game_solo_daily", {
          p_kind: kind,
          p_action: action,
          p_day: state.day,
          p_answer: answer,
        });
      if(action==="answer"&&next.completed)playEffect((next.correct??next.points>0)?"good":"bad");
      accept(next);
      setSelected(null);
      setBoard(
        await rpc<Board>("game_solo_board", { p_kind: kind, p_period: period }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!state?.endsAt || state.completed) return;
    let sent = false;
    const timer = setInterval(() => {
      const left = Math.max(
        0,
        Math.ceil(
          (state.endsAt! -
            clock.current.server -
            (performance.now() - clock.current.local)) /
            1000,
        ),
      );
      setSeconds(left);
      if (left === 0 && !sent && !pending.current) {
        sent = true;
        void act("state");
      }
    }, 100);
    return () => clearInterval(timer);
  }, [state]);
  const q = state?.question,
    locked = busy || (kind === "anagram" && seconds === 0);
  return (
    <View style={s.gap}>
      <Txt style={s.title}>Günün yarışı</Txt>
      <Txt style={s.small}>Herkese aynı soru · Her oyunda günde bir hak</Txt>
      <Choices value={kind} disabled={busy} onChange={setKind} />
      {!state?.started && <HowToPlay kind={kind} mode="daily" />}
      {!state && !error && <LoadingCard label="Bugünün sorusu hazırlanıyor…" />}
      {state && (
        <View style={s.card}>
          <Txt>
            {state.day} · {names[kind]}
          </Txt>
          {!state.started ? (
            <Button
              disabled={busy}
              title={
                kind === "anagram"
                  ? "Hazırım · 20 saniyeyi başlat"
                  : "Bugünün sorusunu aç"
              }
              onPress={() => void act("start")}
            />
          ) : (
            <>
              {kind === "clubs" && (
                <Txt style={s.title}>{state.teams?.join(" × ")}</Txt>
              )}
              {kind === "anagram" && (
                <>
                  <Txt>
                    {state.completed ? "Tur tamamlandı" : `${seconds} saniye`}
                  </Txt>
                  <AnagramLetters puzzle={q?.puzzle} />
                </>
              )}
              {kind === "career" && q?.stages && (
                <>
                  <Route stages={q.stages} total={q.total || q.stages.length} />
                  {!state.completed && (
                    <Txt style={s.glow}>
                      Şimdi bilirsen +{state.availablePoints} puan
                    </Txt>
                  )}
                </>
              )}
              {kind === "more_less" && q && (
                <Comparison
                  q={q as ComparisonQuestion}
                  disabled={busy || state.completed}
                  reveal={state.completed}
                  choice={selected?.id}
                  onSelect={(v) =>
                    setSelected({
                      id: v,
                      name:
                        v === "A"
                          ? q.playerA!
                          : v === "B"
                            ? q.playerB!
                            : "Eşit",
                    })
                  }
                />
              )}
              {!state.completed ? (
                <>
                  {kind !== "more_less" && (
                    <PlayerPicker
                      key={`${kind}:${state.day}`}
                      anagram={kind === "anagram"}
                      disabled={locked}
                      onEdit={() => setSelected(null)}
                      onSelect={(id, name) => setSelected({ id, name })}
                    />
                  )}
                  <Txt style={s.muted}>
                    Bir cevap hakkın var. Doğru cevap puan kazandırır; yanlış
                    veya pas 0 puan.
                  </Txt>
                  {selected && selected.id !== "__pass__" && (
                    <>
                      <Txt>{selected.name} — Son cevabın mı?</Txt>
                      <Button
                        disabled={locked}
                        title="Cevabımı kilitle"
                        onPress={() => void act("answer", selected.id)}
                      />
                    </>
                  )}
                  {kind === "career" &&
                    q?.stages &&
                    q.total &&
                    q.stages.length < q.total && (
                      <Button
                        secondary
                        disabled={busy}
                        title={`Sonraki kulüp · ${q.stages.length + 1 === q.total ? 0 : Math.max(0, (state.availablePoints || 0) - 20)} puan`}
                        onPress={() => void act("hint")}
                      />
                    )}
                  <Button
                    secondary
                    disabled={locked}
                    title="Pas geçmek istiyorum"
                    onPress={() =>
                      setSelected({ id: "__pass__", name: "Pas geç · 0 puan" })
                    }
                  />
                  {selected?.id === "__pass__" && (
                    <Button
                      disabled={locked}
                      title="Pas geçmeyi onayla"
                      onPress={() => void act("pass")}
                    />
                  )}
                </>
              ) : (
                <>
                  {kind==="clubs"&&state.points>0&&<DiscoveryBadge event={"daily/"+state.day}/>}
                  <Feedback
                    good={state.correct ?? state.points > 0}
                    text={`Günlük yarış tamamlandı · ${state.points} puan`}
                  />
                  <Txt>
                    {state.answers?.map((a) => a.name).join(" · ") ||
                      q?.playerName}
                  </Txt>
                  <Button
                    secondary
                    title="Sonucumu paylaş"
                    onPress={() => {
                      void Share.share({
                        message: `UZAT · ${state.day} · ${names[kind]}: ${state.points}/100 puan. https://football-analyzer-chi.vercel.app/oyna?daily=1`,
                      });
                    }}
                  />
                </>
              )}
            </>
          )}
        </View>
      )}
      {!!error && <><Feedback text={error} /><Button secondary disabled={busy} title="Tekrar dene" onPress={()=>setRetry(n=>n+1)}/></>}
      <View style={s.row}>
        {[
          ["day", "Bugün"],
          ["week", "Bu hafta"],
          ["previous", "Geçen hafta"],
        ].map(([id, label]) => (
          <Button
            key={id}
            secondary={period !== id}
            disabled={busy}
            title={label}
            onPress={() => setPeriod(id)}
          />
        ))}
      </View>
      {board && (
        <View style={s.card}>
          <Txt style={s.heading}>Tek kişilik sıralama</Txt>
          <Txt style={s.muted}>
            {board.from} – {board.until} · {board.participants} oyuncu
          </Txt>
          {board.me && (
            <Txt style={s.glow}>
              Sen: #{board.me.rank} · {board.me.points} puan
            </Txt>
          )}
          {board.rows.map((row) => (
            <View key={row.username} style={s.row}>
              <Txt style={[{ flex: 1 }, row.me && s.glow]}>
                #{row.rank} @{row.username}
              </Txt>
              <Txt style={s.glow}>{row.points} puan</Txt>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
