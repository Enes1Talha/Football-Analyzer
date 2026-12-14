import {EffectsSettings} from "./Effects";
import Trophies from "./Trophies";
import {leagueGap} from "../../src/lib/player-summary";
import { useEffect, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { rpc } from "../account/api";
import { Txt, s, colors } from "../ui";

const bigText = { color: colors.black, fontFamily: "Inter_800ExtraBold", fontSize: 40, lineHeight: 48 };

/** Simple start screen: big Play, today's race and (for league members) a small league line. */
export default function Home({ userId, onPlay, onDaily, onLeague, onProfile }: {
  userId?: string; onPlay: () => void; onDaily: () => void; onLeague: () => void; onProfile?: () => void;
}) {
  return (
    <View style={s.gap}>
      <ProfileChip key={userId || 'guest'} signedIn={!!userId} expanded onPress={onProfile || (()=>{})} />
      <Pressable accessibilityRole="button" accessibilityLabel="Oyna" onPress={onPlay}
        style={({ pressed }) => [{ minHeight: 56, borderRadius: 12, backgroundColor: colors.green, flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center" }, pressed && { opacity: 0.7 }]}>
        <Txt style={{ color: colors.black, fontSize: 16 }}>▶</Txt><Txt style={{ color: colors.black, fontFamily: "Inter_700Bold", fontSize: 20 }}>Oyna</Txt>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Günün yarışı" onPress={onDaily}
        style={({ pressed }) => [s.card, { borderColor: "#00ffff40", flexDirection: "row", alignItems: "center" }, pressed && { opacity: 0.7 }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt style={[s.heading, { color: colors.cyan }]}>Günün yarışı</Txt>
          {userId ? <DailyProgress key={userId}/> : <Txt style={s.small}>Dört oyun · Her oyunda tek hak</Txt>}
        </View>
        <Txt style={{ color: colors.cyan, fontSize: 22, lineHeight: 28 }}>→</Txt>
      </Pressable>
      {!userId&&<EffectsSettings/>}
      {!!userId && <LeagueStatus userId={userId} onPress={onLeague} />}
    </View>
  );
}

export function ModePicker({ onPick }: { onPick: (mode: "solo" | "friends") => void }) {
  return (
    <View style={s.gap}>
      <Txt style={s.heading}>Nasıl oynayalım?</Txt>
      <View style={s.row}>
        {([["solo", "Tek başına", "Rekorunu kır", colors.green], ["friends", "Arkadaşınla", "Oda aç, meydan oku", colors.cyan]] as const).map(([id, title, sub, color]) => (
          <Pressable key={id} accessibilityRole="button" accessibilityLabel={title} onPress={() => onPick(id)}
            style={({ pressed }) => [s.card, { flex: 1, minHeight: 112, borderColor: color + "80", backgroundColor: color + "0c", gap: 4 }, pressed && { opacity: 0.7 }]}>
            <Txt style={{ color, fontFamily: "Inter_800ExtraBold", fontSize: 20, lineHeight: 26 }}>{title}</Txt>
            <Txt style={s.small}>{sub}</Txt>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function DailyProgress() {
  const [n,setN]=useState<number>();
  useEffect(()=>{
    let alive=true;
    void rpc<number>("game_daily_progress").then(value=>{
      if(alive && typeof value==="number") setN(value);
    }).catch(()=>{});
    return ()=>{alive=false;};
  },[]);
  if(n===undefined) return <Txt style={s.small}>Dört oyun · Her oyunda tek hak</Txt>;
  return <View style={s.row}><Txt style={s.small}>{n}/4 tamamlandı</Txt>
    <View style={{flexDirection:"row",gap:4,alignSelf:"center"}}>{[1,2,3,4].map(i=>
      <View key={i} style={{height:5,width:14,borderRadius:3,backgroundColor:i<=n?colors.green:"#454545"}}/>
    )}</View>
  </View>;
}
interface Status { gap?: string; name: string; count: number; rank?: number; points?: number }
export function LeagueStatus({ userId, onPress }: { userId: string; onPress: () => void }) {
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => {
    let alive = true;
    setStatus(null);
    void (async () => {
      try {
        const g = await rpc<{ groups: { code: string; name: string }[] }>("game_group");
        if (!alive || !g?.groups?.length) return;
        const base = { name: g.groups[0].name, count: g.groups.length };
        setStatus(base);
        const b = await rpc<{ board: { id: string; rank: number; points: number }[] }>("game_league", {
          p_action: "board", p_code: g.groups[0].code, p_kind: "all", p_previous: false,
        });
        const row = b?.board?.find((r) => r.id === userId);
        if (alive && row) setStatus({ ...base, gap: leagueGap(b.board,row.points), rank: row.rank, points: row.points });
      } catch { /* Home stays usable without the league line. */ }
    })();
    return () => { alive = false; };
  }, [userId]);
  if (!status) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Lig: ${status.name}`} onPress={onPress}
      style={[s.pill, { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.dark }]}>
      <View style={{flex:1}}><Txt numberOfLines={1}>🏆 <Txt style={s.bold}>{status.name}</Txt>{status.count > 1 ? <Txt style={s.muted}> +{status.count - 1}</Txt> : null}</Txt>
      {!!status.gap && <Txt style={s.small}>{status.gap}</Txt>}</View>
      <Txt style={s.glow}>{status.rank ? `#${status.rank} · ${status.points} puan` : "Lige git →"}</Txt>
    </Pressable>
  );
}

export function ProfileChip({ signedIn, onPress, expanded = false }: { signedIn: boolean; onPress: () => void; expanded?: boolean }) {
  const [p, setP] = useState<{ username?: string; display_name?: string; avatar?: string } | null>(null);
  useEffect(() => {
    if (!signedIn) { setP(null); return; }
    let alive = true;
    rpc<typeof p>("game_profile").then((d) => { if (alive) setP(d); }).catch(() => {});
    return () => { alive = false; };
  }, [signedIn]);
  const initial = (p?.display_name || p?.username || "").charAt(0).toLocaleUpperCase("tr-TR");
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={signedIn ? "Profilim" : "Giriş yap"} onPress={onPress} hitSlop={8} style={expanded ? [s.card, {flexDirection: "row", alignItems: "center", gap: 14}] : undefined}>
      {!signedIn ? (
        <View style={[s.pill, { minHeight: 36, paddingVertical: 6 }]}><Txt style={s.muted}>Giriş yap</Txt></View>
      ) : p?.avatar ? (
        <Image source={{ uri: p.avatar }} style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: "#39ff1466" }} />
      ) : (
        <View style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: "#39ff1466", backgroundColor: "#39ff140c", alignItems: "center", justifyContent: "center" }}>
          <Txt style={s.glow}>{initial || "☺"}</Txt>
        </View>
      )}
      {expanded && <View style={{flex: 1, gap: 3}}>{signedIn ? <><Txt style={s.heading}>{p?.display_name || p?.username || "Profilim"}</Txt>{!!p?.username && <Txt style={s.small}>@{p.username}</Txt>}</> : <Txt style={s.small}>Kendi adınla sahaya çık.</Txt>}</View>}
      {expanded&&signedIn&&<Trophies small/>}
      {expanded && <Txt style={{color: colors.cyan}}>→</Txt>}
    </Pressable>
  );
}
