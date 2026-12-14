import {playEffect,useTick} from "./Effects";
import {DiscoveryBadge} from "../game/Social";
import {roomEffect} from "../../src/lib/achievements";
import MatchShare from "./MatchShare";
import {displayWord} from '../../src/lib/anagram-display';
import AnagramLetters from './AnagramLetters';
import { useEffect, useRef, useState } from "react";
import { Alert, AppState, Keyboard, Modal, ScrollView, Share, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { rpc } from "../account/api";
import { inviteMessage } from "./invite";
import { roomAction, type RoomState } from "./room-api";
import { createRoomPoller } from "../../src/lib/room-polling";
import {
  RoomClock,
  countdownSeconds,
  clubStartsAt,
} from "../../src/lib/room-clock";
import { resolveClub, matchingClubs, duelClubs } from "./data";
import {
  Button,
  Choices,
  Difficulties,
  Field,
  Feedback,
  HowToPlay,
  LoadingCard,
  Txt,
  s,
  names,
  type Kind,
  type Difficulty,
} from "../ui";
import PlayerPicker from "./PlayerPicker";
import { Comparison, Route } from "./Questions";
import RoomSummary, { roomResult } from "./RoomSummary";

export function RoomLobby({
  onEnter,
  league,
  initialCode = "",
  userId,
}: {
  onEnter: (r: RoomState) => void;
  league?: string;
  initialCode?: string;
  userId: string;
}) {
  const [kind, setKind] = useState<Kind>("clubs"),
    [difficulty, setDifficulty] = useState<Difficulty>("easy"),
    [code, setCode] = useState(initialCode),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [resume, setResume] = useState("");
  const [rooms, setRooms] = useState<
    {
      code: string;
      host: string;
      kind: Kind;
      available: boolean;
      mine: boolean;
    }[]
  >([]);
  const pending = useRef(false);
  const [loadingRooms, setLoadingRooms] = useState(!!league);
  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(`uzat-room:${userId}`).then((v) => {
      if (alive) setResume(v || "");
    });
    return () => {
      alive = false;
    };
  }, [userId]);
  useEffect(() => {
    if (!league) return;
    let alive = true,
      reading = false;
    async function load() {
      if (reading) return;
      reading = true;
      try {
        const r = await rpc<{ rooms: typeof rooms }>("game_group_room", {
          p_group: league,
        });
        if (alive) {
          setRooms(r.rooms);
          setError("");
        }
      } catch (e) {
        if (alive) setError((e as Error).message);
      } finally {
        reading = false;
        if (alive) setLoadingRooms(false);
      }
    }
    void load();
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void load();
    }, 5000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [league]);
  async function enter(join?: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      let next: RoomState;
      if (join) next = await roomAction("join", join.trim().toUpperCase());
      else if (league) {
        const sent = performance.now();
        next = await rpc<RoomState>("game_group_room", {
          p_action: "create",
          p_group: league,
          p_kind: kind,
          p_difficulty: difficulty,
        });
        next.timing = { sent, received: performance.now() };
      } else
        next = await roomAction(
          kind === "clubs"
            ? "create"
            : kind === "anagram"
              ? "create_anagram"
              : kind === "career"
                ? "create_career_match"
                : "create_more_less",
          "",
          kind === "anagram" ? difficulty : "",
        );
      await AsyncStorage.setItem(`uzat-room:${userId}`, next.code);
      onEnter(next);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <View style={s.gap}>
      <Txt style={s.heading}>{league ? "Lig maçı oyna" : "Oyun seç"}</Txt>
      <Txt style={s.small}>
        {league
          ? "Lig maçı · Galibiyet 100, beraberlik 50 puan"
          : "Arkadaş maçı · Lig puanı vermez"}
      </Txt>
      <Choices value={kind} onChange={setKind} disabled={busy} />
      {kind === "anagram" && (
        <Difficulties
          value={difficulty}
          onChange={setDifficulty}
          disabled={busy}
        />
      )}
      <HowToPlay kind={kind} mode="friends" />
      <Button
        disabled={busy}
        title={league ? "Lig maçı için oda aç" : "Oda aç"}
        onPress={() => void enter()}
      />
      {!league && (
        <>
          <Field
            placeholder="Oda kodu"
            autoCapitalize="characters"
            value={code}
            onChangeText={setCode}
          />
          <Button
            secondary
            disabled={busy || !code.trim()}
            title="Odaya katıl"
            onPress={() => void enter(code)}
          />
          {!!resume && (
            <Button
              secondary
              disabled={busy}
              title={`Son odama dön · ${resume}`}
              onPress={() => void enter(resume)}
            />
          )}
        </>
      )}
      {league &&
        rooms.map((r) => (
          <View key={r.code} style={s.card}>
            <Txt>
              @{r.host} · {names[r.kind]}
            </Txt>
            <Button
              secondary
              disabled={busy || (!r.available && !r.mine)}
              title={r.mine ? "Odama dön" : r.available ? "Katıl" : "Dolu"}
              onPress={() => void enter(r.code)}
            />
          </View>
        ))}
      {league && loadingRooms && <LoadingCard label="Lig odaları yükleniyor…" />}
      {league && !loadingRooms && !rooms.length && !error && <Txt style={s.muted}>Açık oda yok. İlk odayı sen kur, arkadaşını davet et.</Txt>}
      {!!error && <Feedback text={error} />}
    </View>
  );
}
export default function Room({
  initial,
  onExit,
  onState,
}: {
  initial: RoomState;
  onExit: () => void;
  onState: (r: RoomState) => void;
}) {
  const [state, setState] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [feedback, setFeedback] = useState(""),
    [connection, setConnection] = useState(""),
    [clubList, setClubList] = useState<'all'|'search'|null>(null),
    [team, setTeam] = useState(""),
    [now, setNow] = useState(0),
    [switching, setSwitching] = useState(false),
    [kind, setKind] = useState<Kind>("clubs"),
    [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const current = useRef(initial),
    pending = useRef(false),
    clock = useRef(new RoomClock()),
    mounted = useRef(true);
  const done = state.status === "finished" || state.status === "void";
  const options = clubList === "search" ? matchingClubs(team) : duelClubs;
  const game = state.gameKind || "clubs";
  function accept(next: RoomState) {
    if (next.code !== current.current.code) return;
    if ((next.serverMs || 0) < (current.current.serverMs || 0)) return;
    const changed =
      next.matchId !== current.current.matchId ||
      next.round !== current.current.round;
    if (changed) {
      setFeedback("");
      setClubList(null);
      setTeam("");
      setSwitching(false);
    }
    clock.current.observe(next, performance.now());
    const cue=roomEffect(current.current,next);
    if(cue)playEffect(cue);
    current.current = next;
    setState(next);
    onState(next);
  }
  useEffect(() => {
    mounted.current = true;
    const poller = createRoomPoller({
      read: () => roomAction("state", initial.code),
      state: () => current.current,
      active: () => AppState.currentState === "active",
      onValue: (next) => { accept(next); setConnection(""); },
      onError: () => setConnection(
        "Bağlantı bekleniyor. Oda kodun korundu; yeniden deneniyor.",
      ),
    });
    void poller.refresh();
    const ticks = setInterval(
      () => {
        if (AppState.currentState === "active")
          setNow(clock.current.now(performance.now()));
      },
      100,
    );
    const sub = AppState.addEventListener("change", (st) => {
      if (st === "active") void poller.refresh();
      else poller.pause();
    });
    return () => {
      mounted.current = false;
      poller.stop();
      clearInterval(ticks);
      sub.remove();
    };
  }, [initial.code]);
  async function act(action: string, value = "") {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const next = await roomAction(
        action,
        current.current.code,
        value,
        current.current,
      );
      if (mounted.current) {
        if(next.incorrect)playEffect("bad");
        if (next.incorrect) setFeedback("Yanlış cevap. Başka bir oyuncu dene.");
        else {
          setFeedback("");
          accept(next);
        }
      }
    } catch (e) {
      if (mounted.current) setError((e as Error).message);
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  const waiting = state.status === "waiting" || !!state.roundDone;
  const remaining = countdownSeconds(
    clubStartsAt(state) || state.startsAt || now,
    now,
  );
  useTick(!waiting&&!done?remaining:0);
  const seconds = countdownSeconds(state.endsAt || now, now);
  const open =
    !done &&
    !waiting &&
    (game === "clubs"
      ? !!state.opponentTeam && remaining === 0
      : game === "career"
        ? !!state.career?.length
        : game === "anagram"
          ? !!state.puzzle
          : !!state.question);
  const canSwitch =
    !!state.opponent &&
    (done ||
      (state.status === "waiting" &&
        !state.ready &&
        !state.opponentReady &&
        !state.team &&
        !state.myScore &&
        !state.opponentScore));
  function exit() {
    if (done) {
      onExit();
      return;
    }
    Alert.alert(
      "Odadan çık?",
      "Maç başladıysa veya turlar arasındaysan çıkmak mağlubiyet sayılır.",
      [
        { text: "Devam et", style: "cancel" },
        {
          text: "Maçı bırak",
          style: "destructive",
          onPress: () => void act("leave"),
        },
      ],
    );
  }
  const result = roomResult(state);
  return (
    <View style={[s.stage, s.room]}>
      <Txt style={s.heading}>{names[game]}</Txt>
      <Txt style={{ color: "#00ffff" }}>
        {state.league
          ? `LİG MAÇI · ${state.league.name}`
          : "NORMAL ARKADAŞ MAÇI"}{" "}
        · Oda {state.code}
      </Txt>
      {!!connection && <View accessibilityRole="alert" style={s.notice}><Txt style={{color:"#00ffff"}}>↻ Yeniden bağlanılıyor</Txt><Txt style={s.small}>{connection}</Txt></View>}
      {!!error && <Feedback text={error} />}
      <RoomSummary room={state} />
      {state.clubsMatch&&state.roundDone&&state.matchId&&<DiscoveryBadge event={"match/"+state.matchId+"/"+state.round}/>}
      {done && <View style={[s.card, result.won && s.active]}>
        <Txt style={[s.title, result.won ? s.glow : result.draw ? {color:"#00ffff"} : s.error]}>{result.title}</Txt>
        {state.league ? <><Txt style={s.heading}>+{result.points} lig puanı</Txt><Txt style={s.muted}>{state.league.name} · Bu haftanın sıralamasına</Txt></> : <Txt style={s.muted}>Arkadaş maçı · Lig puanı verilmez.</Txt>}
        {!!state.opponent && <Button disabled={busy} title="Rövanş · Aynı rakiple" onPress={() => void act("rematch")} />}
        {!!state.opponent && (state.status==="finished"||result.draw) && <MatchShare room={state} game={names[game]} won={result.won} draw={result.draw}/> }
        {canSwitch && <Button secondary title="Oyun değiştir" onPress={() => setSwitching(!switching)} />}
      </View>}
      {(state.clubsMatch || state.careerMatch) && (
        <Txt>
          Tur {state.round || 1}
          {state.clubsMatch ? "/3" : " · Hedef 300 puan"}
        </Txt>
      )}
      {!done && waiting && <Button
        secondary
        title={`Davet et · ${state.code}`}
        onPress={() => {
          void Share.share({ message: inviteMessage("room", state.code) }).catch(() => setError("Davet paylaşılamadı. Oda kodunu arkadaşına iletebilirsin."));
        }}
      />}
      {!done && waiting && !state.roundDone && game === "clubs" && (
        <>
          <Txt>
            Takımını gizli seç. İkiniz hazır olunca 3 saniye geri sayım başlar.
          </Txt>
          <Field
            value={state.team || team}
            editable={!state.team && !busy}
            onChangeText={value => { setTeam(value); setClubList("search"); setError(""); }}
            placeholder="Takım adı"
          />
          {!state.team && <>
            <Button secondary disabled={busy}
              title={clubList === "all" ? "Listeyi kapat ▴" : "Tüm takımları göster ▾"}
              onPress={() => { Keyboard.dismiss(); setClubList(clubList === "all" ? null : "all"); }} />
            {clubList && <ScrollView key={clubList+team} nestedScrollEnabled keyboardShouldPersistTaps="handled"
              style={{maxHeight:220}} contentContainerStyle={{gap:6}}>
              {options.map(c => <Button key={c} title={c} secondary disabled={busy}
                onPress={() => { Keyboard.dismiss(); setTeam(c); setClubList(null); setError(""); }} />)}
              {!options.length && <Txt style={s.muted}>Takım bulunamadı.</Txt>}
            </ScrollView>}
          </>}
          <Button
            disabled={busy || !!state.team || !resolveClub(team)}
            title={state.team ? "Seçimin kilitlendi" : "Hazırım"}
            onPress={() => void act("ready", resolveClub(team) || "")}
          />
          <Txt style={s.muted}>
            {state.opponentReady
              ? "Rakibin hazır · Takımı gizli"
              : "Rakibinin seçimi bekleniyor · Takımı gizli"}
          </Txt>
        </>
      )}
      {!done && waiting && game === "more_less" && <Txt style={s.muted}>İlk doğru cevap kazanır. İkiniz de bilemezseniz berabere.</Txt>}
      {!done && waiting && (game !== "clubs" || state.roundDone) && (
        <>
          <Button
            disabled={busy || state.ready}
            title={
              state.ready
                ? "Rakibin bekleniyor…"
                : state.roundDone
                  ? "Sonraki tura hazırım"
                  : "Hazırım"
            }
            onPress={() =>
              void act(
                game === "career"
                  ? "career_ready"
                  : state.clubsMatch && state.roundDone
                    ? "next_round"
                    : "ready",
                String(state.round || 0),
              )
            }
          />
          <Txt style={s.muted}>
            {state.opponentReady ? "Rakibin hazır" : "Rakibin bekleniyor"}
          </Txt>
        </>
      )}
      {!done && !waiting && !open && (
        <>
          <Txt>Birlikte başlıyoruz</Txt>
          <Txt style={[s.large, s.glow]}>{remaining || "…"}</Txt>
        </>
      )}
      {open && (
        <>
          {game === "clubs" && (
            <Txt style={[s.title, { textAlign: "center" }]}>
              {state.team} × {state.opponentTeam}
            </Txt>
          )}
          {game !== "clubs" && <Txt>{seconds} saniye</Txt>}
          {game === "anagram" && (
            <AnagramLetters puzzle={state.puzzle} />
          )}
          {game === "career" && (
            <>
              <Txt style={s.glow}>
                Şimdi bilirsen +{state.roundPoints || 0} puan
              </Txt>
              <Route
                stages={state.career || []}
                total={state.totalClues || 0}
              />
              {state.nextClueAt && (
                <Txt>
                  Sonraki kulüp {countdownSeconds(state.nextClueAt, now)} saniye
                  sonra
                </Txt>
              )}
            </>
          )}
          {game === "more_less" && state.question ? (
            <>
              <Comparison
                q={state.question}
                choice={state.myChoice}
                disabled={busy || !!state.myChoice || seconds === 0}
                onSelect={(v) => void act("more_less_answer", v)}
              />
              {state.myChoice && (
                <Txt>Cevabın kilitlendi. Rakibin bekleniyor.</Txt>
              )}
            </>
          ) : (
            <>
              {!!feedback && <Feedback text={feedback} />}
              <PlayerPicker
                key={`${state.matchId}:${state.round}`}
                disabled={busy || (game !== "clubs" && seconds === 0)}
                anagram={game === "anagram"}
                feedback={feedback}
                onEdit={() => setFeedback("")}
                onSelect={(id) =>
                  void act(
                    game === "career" ? "career_pick" : "answer",
                    game === "career"
                      ? JSON.stringify({ round: state.round, playerId: id })
                      : id,
                  )
                }
              />
            </>
          )}
        </>
      )}
      {(done || state.roundDone) && (
        <>
          {!done && <Feedback
            good={done ? state.won === true : state.roundWon === true}
            text={
              done
                ? state.status === "void"
                  ? "Puan değişmedi"
                  : state.won === null
                    ? "Berabere"
                    : state.won
                      ? "Maçı kazandın!"
                      : "Rakibin kazandı"
                : state.roundWon
                  ? "Turu kazandın!"
                  : "Tur tamamlandı"
            }
          />}
          <Txt>{game === "anagram" && state.answer ? displayWord(state.answer) : state.answer}</Txt>
          <Txt style={s.muted}>{state.reason}</Txt>
          {game === "career" && (
            <Route
              stages={state.career || []}
              total={state.career?.length || 0}
            />
          )}
          {done && state.question && (
            <Comparison
              q={state.question}
              reveal
              disabled
              choice={state.myChoice}
              onSelect={() => {}}
            />
          )}
        </>
      )}
      {state.proposal ? state.proposal.mine ? (
        <View style={s.card}>
          <Txt>Önerin gönderildi · {names[state.proposal.kind]}</Txt>
          <Button secondary disabled={busy} title="Öneriyi iptal et"
            onPress={() => void act("cancel_game", state.proposal!.id)} />
        </View>
      ) : (
        <Modal transparent animationType="fade" visible
          onRequestClose={() => { if (!busy) void act("cancel_game", state.proposal!.id); }}>
          <View style={{flex:1, justifyContent:"center", alignItems:"center", padding:20, backgroundColor:"rgba(0,0,0,0.8)"}}>
            <View accessibilityViewIsModal style={[s.card,{width:"100%",maxWidth:400,borderColor:"#39ff14"}]}>
              <Txt style={s.title}>{state.opponent ? "@"+state.opponent : "Rakibin"} {done && state.proposal.kind===game ? "rövanş istiyor" : "oyun öneriyor"}</Txt>
              <Txt style={s.glow}>{names[state.proposal.kind]}{state.proposal.kind==="anagram" ? " · "+({easy:"Kolay",medium:"Orta",hard:"Zor"})[state.proposal.difficulty] : ""}</Txt>
              {!!error && <Feedback text={error} />}
              <Button disabled={busy} title="Kabul et" onPress={() => void act("accept_game", state.proposal!.id)} />
              <Button secondary disabled={busy} title="Reddet" onPress={() => void act("cancel_game", state.proposal!.id)} />
            </View>
          </View>
        </Modal>
      ) : (
        canSwitch && (
          <>
            {!done && <Button
              secondary
              title="Odadan çıkmadan oyun değiştir"
              onPress={() => setSwitching(!switching)}
            />}
            {switching && (
              <>
                <Choices value={kind} onChange={setKind} />
                {kind === "anagram" && (
                  <Difficulties value={difficulty} onChange={setDifficulty} />
                )}
                <Button
                  disabled={busy}
                  title="Rakibime öner"
                  onPress={() =>
                    void act("propose_game", `${kind}:${difficulty}`)
                  }
                />
              </>
            )}
          </>
        )
      )}
      <Button
        secondary
        disabled={busy}
        title={done ? "Lobiye dön" : "Odadan çık"}
        onPress={exit}
      />
    </View>
  );
}
