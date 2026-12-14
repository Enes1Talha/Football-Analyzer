import {useEffects} from "./game/Effects";
import Social from "./game/Social";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Keyboard,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { Inter_800ExtraBold } from "@expo-google-fonts/inter/800ExtraBold";
import Brand from "./Brand";
import BootScreen from "./BootScreen";
import { FocusScroll, type FocusedInput } from "./FocusScroll";
import SignIn from "./account/SignIn";
import AccountGate from "./account/AccountGate";
import Profile from "./account/Profile";
import Dashboard from "./account/Dashboard";
import League from "./account/League";
import { useSession } from "./account/useSession";
import { client } from "./account/client";
import Solo from "./game/Solo";
import Daily from "./game/Daily";
import Room, { RoomLobby } from "./game/Rooms";
import Home, { ModePicker, ProfileChip } from "./game/Home";
import type { RoomState } from "./game/room-api";
import {
  Button,
  Choices,
  Difficulties,
  Feedback,
  HowToPlay,
  Txt,
  s,
  colors,
  names,
  type Kind,
  type Difficulty,
  ContextLabel,
  LoadingCard,
} from "./ui";
export default function App() {
  useEffects();
  const [fonts, fontError] = useFonts({
    Inter_400Regular,
    Inter_700Bold,
    Inter_800ExtraBold,
  });
  const [bootDone, setBootDone] = useState(false);
  const ready = !!fonts || !!fontError;
  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: colors.black }}>
        {ready && <MobileApp />}
        {!bootDone && (
          <BootScreen ready={ready} onDone={() => setBootDone(true)} />
        )}
      </View>
    </SafeAreaProvider>
  );
}

function MobileApp() {
  const { session, loading, error: authError } = useSession();
  const [tab, setTab] = useState("play"),
    [mode, setMode] = useState<"solo" | "friends">("solo"),
    [screen, setScreen] = useState<"home" | "mode" | "select">("home"),
    [kind, setKind] = useState<Kind>("clubs"),
    [difficulty, setDifficulty] = useState<Difficulty>("easy"),
    [playing, setPlaying] = useState(false),
    [exitRequest, setExitRequest] = useState(0),
    [daily, setDaily] = useState(false),
    [room, setRoom] = useState<RoomState | null>(null),
    [roomCode, setRoomCode] = useState(""),
    [groupCode, setGroupCode] = useState(""),
    [linkError, setLinkError] = useState(""),
    [recovery, setRecovery] = useState(false),
    [refresh, setRefresh] = useState(0);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollOffset = useRef(0);
  const focusedInput = useRef<FocusedInput | null>(null);
  const focusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function revealInput() {
    if (focusTimer.current) clearTimeout(focusTimer.current);
    focusTimer.current = setTimeout(() => {
      const input = focusedInput.current;
      if (!input) return;
      scroll.current?.measureInWindow((_sx, sy, _sw, sh) => {
        input.measureInWindow((_x, y, _w, h) => {
          if (focusedInput.current !== input) return;
          // Leave space for the first suggestions or the nearby error message.
          const overflow = y + h + 100 - (sy + sh);
          if (overflow > 0) scroll.current?.scrollTo({y:scrollOffset.current + overflow,animated:true});
        });
      });
    }, 180);
  }
  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidShow", revealInput);
    return () => { sub.remove(); if (focusTimer.current) clearTimeout(focusTimer.current); };
  }, []);
  const activeRoom = useRef(room);
  activeRoom.current = room;
  function enter(r: RoomState) {
    setRoom(r);
    scroll.current?.scrollTo({ y: 0 });
  }
  function leaveSolo() {
    setExitRequest((n) => n + 1);
  }
  useEffect(() => {
    if (!session) {
      setRoom(null);
      setRecovery(false);
    }
  }, [session?.user.id]);
  useEffect(() => {
    async function handle(url: string | null | undefined) {
      if (!url) return;
      try {
        const u = new URL(url);
        if (!["uzat:", "exp:", "exps:", "https:"].includes(u.protocol)) return;
        if (
          u.protocol === "https:" &&
          u.hostname !== "football-analyzer-chi.vercel.app"
        )
          return;
        const p = u.searchParams;
        const r = p.get("room"),
          g = p.get("group");
        if (activeRoom.current && (r || g)) {
          setLinkError("Önce mevcut odadan çık; ardından daveti yeniden aç.");
          return;
        }
        if (r) {
          setRoomCode(r.toUpperCase());
          setTab("play");
          setMode("friends");
          setScreen("select");
          setPlaying(false);
          setDaily(false);
        } else if (g) {
          setGroupCode(g.toUpperCase());
          setTab("league");
        } else if (p.has("daily")) {
          setDaily(true);
          setTab("play");
        }
        const hash = new URLSearchParams(u.hash.slice(1));
        if (client && hash.get("access_token") && hash.get("refresh_token")) {
          const result = await client.auth.setSession({
            access_token: hash.get("access_token")!,
            refresh_token: hash.get("refresh_token")!,
          });
          if (result.error) throw result.error;
          if (hash.get("type") === "recovery") setRecovery(true);
        } else if (client && p.get("code")) {
          const result = await client.auth.exchangeCodeForSession(
            p.get("code")!,
          );
          if (result.error) throw result.error;
        }
      } catch {
        setLinkError(
          "Davet veya giriş bağlantısı açılamadı. Kodla katılmayı deneyebilirsin.",
        );
      }
    }
    void Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener(
      "url",
      (event) => void handle(event.url),
    );
    return () => sub.remove();
  }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (room) {
        Alert.alert(
          "Odadasın",
          "Maçı bırakmak için odanın içindeki çıkış düğmesini kullan.",
        );
        return true;
      }
      if (playing) {
        leaveSolo();
        return true;
      }
      if (daily) {
        setDaily(false);
        return true;
      }
      if (tab !== "play") {
        setTab("play");
        return true;
      }
      if (screen !== "home") {
        setScreen(screen === "select" ? "mode" : "home");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [room, playing, daily, tab, screen]);
  const protectedView = (content: React.ReactNode) =>
    loading ? (
      <LoadingCard label="Oturum kontrol ediliyor…" />
    ) : !session ? (
      <SignIn />
    ) : (
      <AccountGate key={session.user.id}>{content}</AccountGate>
    );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.black }}>
      <StatusBar style="light" />
      <View
        style={{
          paddingHorizontal: 16,
          paddingVertical: 8,
          borderBottomWidth: 1,
          borderColor: colors.border,
        }}
      >
        <View style={[s.row, { justifyContent: "space-between", flexWrap: "nowrap" }]}>
          <Brand />
          {session&&!room&&!playing&&!recovery&&!daily&&<Social key={session.user.id} enter={enter}/>}
          {!room && !playing && !recovery && (
            <ProfileChip key={refresh} signedIn={!!session} onPress={() => { setTab("profile"); scroll.current?.scrollTo({ y: 0 }); }} />
          )}
        </View>
        {(room || playing || daily) && <ContextLabel text={room ? (room.league ? `${room.league.name} · Lig maçı` : "Arkadaş maçı") : playing ? "Tek başına · Antrenman" : "Günlük yarış · Tek cevap hakkı"} />}
      </View>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <FocusScroll.Provider value={input => { focusedInput.current=input; if(input) revealInput(); }}>
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={false}
          onScroll={e => { scrollOffset.current=e.nativeEvent.contentOffset.y; }}
          scrollEventThrottle={16}
          contentContainerStyle={{
            padding: 16,
            gap: 16,
            width: "100%",
            maxWidth: 720,
            alignSelf: "center",
            paddingBottom: 28,
          }}
        >
          {!!linkError && <Feedback text={linkError} />}
          {!!authError && <Feedback text={authError} />}
          {recovery ? (
            <SignIn recovery onRecovered={() => setRecovery(false)} />
          ) : room ? (
            <Room
              key={room.code}
              initial={room}
              onState={setRoom}
              onExit={() => {
                setRoom(null);
                setRefresh((n) => n + 1);
              }}
            />
          ) : playing ? (
            <>
              <Button secondary title="‹ Oyunlara dön" onPress={leaveSolo} />
              <Txt style={s.heading}>{names[kind]}</Txt>
              <Solo
                key={`${kind}:${difficulty}`}
                kind={kind}
                difficulty={difficulty}
                exitRequest={exitRequest}
                onExit={() => setPlaying(false)}
              />
            </>
          ) : tab === "league" ? (
            protectedView(
              <League
                key={`${session?.user.id}:${groupCode}`}
                userId={session?.user.id || ""}
                initialCode={groupCode}
                onEnter={enter}
                onDaily={() => {
                  setTab("play");
                  setDaily(true);
                }}
              />,
            )
          ) : tab === "profile" ? (
            protectedView(
              <>
                <Profile
                  email={session?.user.email}
                  onSaved={() => setRefresh((n) => n + 1)}
                >
                  <Dashboard key={refresh} />
                </Profile>
              </>,
            )
          ) : daily ? (
            <>
              <Button
                secondary
                title="‹ Ana ekran"
                onPress={() => setDaily(false)}
              />
              {protectedView(<Daily />)}
            </>
          ) : screen === "home" ? (
            <Home
              onProfile={() => { setTab("profile"); scroll.current?.scrollTo({ y: 0 }); }}
              userId={session?.user.id}
              onPlay={() => setScreen("mode")}
              onDaily={() => setDaily(true)}
              onLeague={() => setTab("league")}
            />
          ) : screen === "mode" ? (
            <>
              <Button secondary title="‹ Geri" onPress={() => setScreen("home")} />
              <ModePicker onPick={(m) => { setMode(m); setScreen("select"); }} />
            </>
          ) : (
            <>
              <Button secondary title="‹ Geri" onPress={() => setScreen("mode")} />
              {mode === "solo" ? (
                <View style={s.card}>
                  <Txt style={s.heading}>Oyun seç</Txt>
                  <Choices value={kind} onChange={setKind} />
                  {kind === "anagram" && (
                    <Difficulties value={difficulty} onChange={setDifficulty} />
                  )}
                  <HowToPlay kind={kind} mode="solo" />
                  <Button
                    title="Oyuna gir"
                    onPress={() => {
                      setExitRequest(0);
                      setPlaying(true);
                      scroll.current?.scrollTo({ y: 0 });
                    }}
                  />
                  <Txt style={s.small}>Antrenman · Rekorların bu cihazda saklanır.</Txt>
                </View>
              ) : (
                protectedView(
                  <>
                    <RoomLobby
                      key={roomCode}
                      initialCode={roomCode}
                      userId={session?.user.id || ""}
                      onEnter={enter}
                    />
                    <Dashboard key={refresh} compact />
                  </>,
                )
              )}
            </>
          )}
        </ScrollView>
        </FocusScroll.Provider>
      </KeyboardAvoidingView>
      {!room && !playing && !recovery && (
        <View
          accessibilityRole="tablist"
          style={{
            flexDirection: "row",
            gap: 8,
            padding: 10,
            borderTopWidth: 1,
            borderColor: colors.border,
          }}
        >
          {[
            ["play", "Ana sayfa"],
            ["league", "Ligim"],
            ["profile", "Profilim"],
          ].map(([id, label]) => (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === id }}
              onPress={() => {
                if (id === "play") { setScreen("home"); setDaily(false); }
                setTab(id);
                scroll.current?.scrollTo({ y: 0 });
              }}
              style={[
                s.pill,
                { flex: 1, alignItems: "center" },
                tab === id && s.active,
              ]}
            >
              <Txt style={tab === id ? s.glow : s.muted}>{label}</Txt>
            </Pressable>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}
