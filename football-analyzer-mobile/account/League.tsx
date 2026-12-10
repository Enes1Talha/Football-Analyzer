import { useEffect, useRef, useState } from "react";
import { AppState, Share, View } from "react-native";
import { rpc } from "./api";
import { inviteMessage } from "../game/invite";
import { RoomLobby } from "../game/Rooms";
import type { RoomState } from "../game/room-api";
import { Button, Field, Feedback, Txt, s, names, type Kind, LoadingCard } from "../ui";
interface Group {
  code: string;
  name: string;
}
interface Row {
  id: string;
  username: string;
  rank: number;
  points: number;
  daily_points: number;
  daily_played: number;
  match_points: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  win_rate: number;
}
interface Board {
  weekStart: string;
  weekEnd: string;
  board: Row[];
}
export default function League({
  userId,
  onEnter,
  onDaily,
  initialCode = "",
}: {
  userId: string;
  onEnter: (r: RoomState) => void;
  onDaily: () => void;
  initialCode?: string;
}) {
  const [groups, setGroups] = useState<Group[]>([]),
    [code, setCode] = useState(""),
    [invite, setInvite] = useState(initialCode),
    [name, setName] = useState(""),
    [previous, setPrevious] = useState(false),
    [board, setBoard] = useState<Board | null>(null),
    [expanded, setExpanded] = useState(""),
    [parts, setParts] = useState<Partial<Record<Kind, Board>>>({}),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [busy, setBusy] = useState(false),
    [manage, setManage] = useState(!!initialCode),
    [switchLeague, setSwitchLeague] = useState(false),
    [section, setSection] = useState<"board" | "rooms">("board");
  const pending = useRef(false);
  const [loadingGroups, setLoadingGroups] = useState(true);
  useEffect(() => {
    let active = true;
    setLoadingGroups(true);
    void rpc<{ groups: Group[] }>("game_group")
      .then((d) => {
        if (active) {
          setGroups(d.groups);
          setCode((old) =>
            d.groups.some((g) => g.code === old)
              ? old
              : d.groups.some((g) => g.code === initialCode)
                ? initialCode
                : d.groups[0]?.code || "",
          );
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      }).finally(() => { if (active) setLoadingGroups(false); });
    return () => {
      active = false;
    };
  }, [retry, initialCode]);
  useEffect(() => {
    if (!code) return;
    let active = true,
      reading = false;
    setBoard(null);
    setExpanded("");
    setParts({});
    async function load() {
      if (reading) return;
      reading = true;
      try {
        const b = await rpc<Board>("game_league", {
          p_action: "board",
          p_code: code,
          p_kind: "all",
          p_previous: previous,
        });
        if (active) {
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
  }, [code, previous, retry]);
  useEffect(() => {
    if (!expanded) return;
    let active = true;
    void Promise.all(
      (Object.keys(names) as Kind[]).map(
        async (kind) =>
          [
            kind,
            await rpc<Board>("game_league", {
              p_action: "board",
              p_code: code,
              p_kind: kind,
              p_previous: previous,
            }),
          ] as const,
      ),
    )
      .then((rows) => {
        if (active) setParts(Object.fromEntries(rows));
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [expanded, code, previous, board]);
  async function act(action: "create" | "join") {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const d = await rpc<{ groups: Group[]; code: string }>("game_league", {
        p_action: action,
        p_code: invite.trim().toUpperCase(),
        p_value: name.trim(),
        p_kind: "all",
        p_previous: previous,
      });
      setGroups(d.groups);
      setCode(d.code);
      setManage(false);
      setSection("board");
      setInvite("");
      setName("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <View style={s.gap}>
      <Txt style={s.title}>Arkadaş ligi</Txt>
      {!!error && <Feedback text={error} />}
      {loadingGroups && !code && <LoadingCard label="Liglerin yükleniyor…" />}
      {!!code && (
        <View style={[s.card, s.active]}>
          <Txt style={s.muted}>🏆 AKTİF LİGİN</Txt>
          <Txt style={s.title}>
            {groups.find((g) => g.code === code)?.name || "Lig yükleniyor…"}
          </Txt>
          <Txt style={s.muted}>Lig kodu: {code} · Haftalık rekabet</Txt>
          <Button title={section === "rooms" ? "Sıralamayı gör" : "⚽ Lig maçı oyna"} onPress={() => setSection(section === "rooms" ? "board" : "rooms")} />
          <View style={s.row}>
            <Button
              secondary
              title="Lig değiştir ▾"
              onPress={() => setSwitchLeague(!switchLeague)}
            />
            <Button
              secondary
              title="Arkadaşını davet et"
              onPress={() =>
                void Share.share({ message: inviteMessage("group", code) }).catch(() => setError("Davet paylaşılamadı. Yukarıdaki lig kodunu arkadaşına iletebilirsin."))
              }
            />
          </View>
        </View>
      )}
      {switchLeague && (
        <View style={s.card}>
          <Txt style={s.heading}>Liglerin</Txt>
          {groups.map((g) => (
            <Button
              key={g.code}
              secondary={g.code !== code}
              title={`${g.code === code ? "✓ " : ""}${g.name}`}
              onPress={() => {
                setCode(g.code);
                setSwitchLeague(false);
                setSection("board");
              }}
            />
          ))}
        </View>
      )}
      <Button
        secondary
        title={manage ? "Lig işlemlerini kapat" : "＋ Lig kur / Kodla katıl"}
        onPress={() => setManage(!manage)}
      />
      {(manage || (!loadingGroups && !groups.length && !code)) && (
        <View style={s.card}>
          <Txt style={s.heading}>Yeni bir rekabete katıl</Txt>
          <Field
            placeholder="Yeni lig adı"
            maxLength={32}
            value={name}
            onChangeText={setName}
          />
          <Button
            disabled={busy || name.trim().length < 3}
            title="Lig kur"
            onPress={() => void act("create")}
          />
          <Field
            placeholder="8 karakterlik lig kodu"
            autoCapitalize="characters"
            maxLength={8}
            value={invite}
            onChangeText={setInvite}
          />
          <Button
            disabled={busy || invite.trim().length !== 8}
            secondary
            title="Lige katıl"
            onPress={() => void act("join")}
          />
        </View>
      )}
      {!!code && (
        <>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Button
                secondary={section !== "board"}
                title="🏆 Sıralama"
                onPress={() => setSection("board")}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                secondary={section !== "rooms"}
                title="⚽ Maç odaları"
                onPress={() => setSection("rooms")}
              />
            </View>
          </View>
          {section === "rooms" ? (
            <View style={s.card}>
              <Txt style={s.glow}>
                {groups.find((g) => g.code === code)?.name} · Lig odaları
              </Txt>
              <RoomLobby
                key={code}
                league={code}
                userId={userId}
                onEnter={onEnter}
              />
            </View>
          ) : (
            <>
              <Button
                secondary
                title="Günlük yarıştan puan kazan →"
                onPress={onDaily}
              />
              <View style={s.row}>
                <Button
                  secondary={previous}
                  title="Bu hafta"
                  onPress={() => setPrevious(false)}
                />
                <Button
                  secondary={!previous}
                  title="Geçen hafta"
                  onPress={() => setPrevious(true)}
                />
              </View>
              {!board && !error && <LoadingCard label="Lig sıralaması yükleniyor…" />}
              {board && (
                <View style={s.card}>
                  <Txt style={s.heading}>
                    {groups.find((g) => g.code === code)?.name} · Sıralama
                  </Txt>
                  <Txt style={s.muted}>
                    {board.weekStart} – {board.weekEnd} · Türkiye saati
                  </Txt>
                  <Txt>Günlük yarış + lig maçları · Tek haftalık toplam</Txt>
                  {board.board.find(p => p.id === userId) && <View style={[s.notice,s.active]}>
                    <Txt style={s.small}>{previous ? "Geçen haftaki yerin" : "Bu haftaki yerin"}</Txt>
                    <Txt style={[s.heading,s.glow]}>#{board.board.find(p=>p.id===userId)!.rank} · {board.board.find(p=>p.id===userId)!.points} puan</Txt>
                  </View>}
                  {!board.board.length && <Txt style={s.muted}>Henüz sonuç yok. İlk lig maçıyla haftayı başlat.</Txt>}
                  {board.board.map((p) => (
                    <View
                      key={p.id}
                      style={[s.card, p.id === userId && s.active]}
                    >
                      <Button
                        secondary
                        title={`#${p.rank} @${p.username} · ${p.points} puan ▾`}
                        onPress={() =>
                          setExpanded(expanded === p.id ? "" : p.id)
                        }
                      />
                      {expanded === p.id && (
                        <>
                          <Txt>
                            Günlük yarış: {p.daily_points} puan ·{" "}
                            {p.daily_played} oyun
                          </Txt>
                          <Txt>
                            Lig maçları: {p.match_points} puan · {p.played} maç
                          </Txt>
                          <Txt>
                            {p.wins} G · {p.draws} B · {p.losses} M · %
                            {p.win_rate} kazanma
                          </Txt>
                          {(Object.entries(names) as [Kind, string][]).map(
                            ([kind, label]) => (
                              <Txt key={kind}>
                                {label}:{" "}
                                {parts[kind]?.board.find((r) => r.id === p.id)
                                  ?.points ?? "…"}{" "}
                                puan
                              </Txt>
                            ),
                          )}
                        </>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </>
          )}
        </>
      )}
      <Button secondary title="Yenile" onPress={() => setRetry((n) => n + 1)} />
    </View>
  );
}
