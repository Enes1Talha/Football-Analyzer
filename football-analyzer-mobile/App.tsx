import { useEffect, useRef, useState } from "react";
import {
  Alert,
  BackHandler,
  KeyboardAvoidingView,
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
import Svg, { G, Path } from "react-native-svg";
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
import type { RoomState } from "./game/room-api";
import {
  Button,
  Choices,
  Difficulties,
  Feedback,
  Txt,
  s,
  colors,
  names,
  type Kind,
  type Difficulty,
} from "./ui";
function Brand() {
  return (
    <View style={[s.row, { gap: 6 }]}>
      <Svg width={52} height={36} viewBox="0 0 136 88">
        <G transform="translate(14 0) skewX(-12)" fill="#fff">
          <Path
            fillRule="evenodd"
            d="M10 17H43V69H7V56H29V47H10L4 41V23L10 17ZM18 29V36H29V29H18Z"
          />
          <Path
            fillRule="evenodd"
            d="M56 17H83L89 23V63L83 69H56L50 63V23L56 17ZM64 30V56H75V30H64Z"
          />
          <Path
            fill={colors.green}
            d="M96 4H107V15H118V26H107V37H96V26H85V15H96V4ZM4 76H88L82 84H4V76Z"
          />
        </G>
      </Svg>
      <Txt style={[s.heading, { fontStyle: "italic" }]}>UZAT</Txt>
    </View>
  );
}
export default function App() {
  const [fonts, fontError] = useFonts({
    Inter_400Regular,
    Inter_700Bold,
    Inter_800ExtraBold,
  });
  if (!fonts && !fontError)
    return <View style={{ flex: 1, backgroundColor: colors.black }} />;
  return (
    <SafeAreaProvider>
      <MobileApp />
    </SafeAreaProvider>
  );
}
function MobileApp() {
  const { session, loading, error: authError } = useSession();
  const [tab, setTab] = useState("play"),
    [mode, setMode] = useState<"solo" | "friends">("solo"),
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
      return false;
    });
    return () => sub.remove();
  }, [room, playing, daily, tab]);
  const protectedView = (content: React.ReactNode) =>
    loading ? (
      <Txt>Oturum kontrol ediliyor…</Txt>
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
        <Brand />
      </View>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{
            padding: 16,
            gap: 16,
            width: "100%",
            maxWidth: 720,
            alignSelf: "center",
            paddingBottom: 28,
          }}
        >
          {!!linkError && <Feedback text={linkError} />}{" "}
          {!!authError && <Feedback text={authError} />}{" "}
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
                <Dashboard key={refresh} />
                <Profile
                  email={session?.user.email}
                  onSaved={() => setRefresh((n) => n + 1)}
                />
              </>,
            )
          ) : daily ? (
            <>
              <Button
                secondary
                title="‹ Oyunlara dön"
                onPress={() => setDaily(false)}
              />
              {protectedView(<Daily />)}
            </>
          ) : (
            <>
              <Txt style={s.title}>
                Son düdük <Txt style={[s.title, s.glow]}>senden.</Txt>
              </Txt>
              <Txt style={s.muted}>Dört oyun. Tek tutku.</Txt>
              <View style={s.row}>
                <View style={{ flex: 1 }}>
                  <Button
                    secondary={mode !== "solo"}
                    title="Tek başına"
                    onPress={() => setMode("solo")}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    secondary={mode !== "friends"}
                    title="Arkadaşınla"
                    onPress={() => setMode("friends")}
                  />
                </View>
              </View>
              <Button
                secondary
                title="Günlük yarış ve sıralama →"
                onPress={() => setDaily(true)}
              />
              {mode === "solo" ? (
                <View style={s.card}>
                  <Txt style={s.heading}>Kendi rekorunu geç</Txt>
                  <Choices value={kind} onChange={setKind} />
                  {kind === "anagram" && (
                    <Difficulties value={difficulty} onChange={setDifficulty} />
                  )}
                  <Txt style={s.muted}>
                    Serbest antrenman. Rekorların bu cihazda saklanır; lig
                    puanını etkilemez.
                  </Txt>
                  <Button
                    title="Oyuna gir"
                    onPress={() => {
                      setExitRequest(0);
                      setPlaying(true);
                      scroll.current?.scrollTo({ y: 0 });
                    }}
                  />
                </View>
              ) : (
                protectedView(
                  <>
                    <Dashboard key={refresh} compact />
                    <RoomLobby
                      key={roomCode}
                      initialCode={roomCode}
                      userId={session?.user.id || ""}
                      onEnter={enter}
                    />
                  </>,
                )
              )}
            </>
          )}
        </ScrollView>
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
            ["play", "Oyna"],
            ["league", "Ligim"],
            ["profile", "Profilim"],
          ].map(([id, label]) => (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === id }}
              onPress={() => {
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
