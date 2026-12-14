import Trophies from "../game/Trophies";
import {EffectsSettings} from "../game/Effects";
import {DiscoveryBadge} from "../game/Social";
import {formSummary} from "../../src/lib/player-summary";
import { useEffect, useState } from "react";
import { AppState, View } from "react-native";
import { rpc } from "./api";
import { Button, Feedback, Txt, s, names, type Kind, LoadingCard } from "../ui";
interface Player {
  id: string;
  username: string;
  wins: number;
  losses: number;
  rank: number;
}
interface Dashboard {
  profile: Player | null;
  streak: number;
  byGame?: { kind: Kind; wins: number; losses: number }[];
  leaderboard: Player[];
  rivals: { opponent_id: string; opponent: string }[];
  rivalsByGame?: {
    opponent_id: string;
    kind: Kind;
    wins: number;
    losses: number;
  }[];
  history: {
    code: string;
    opponent: string;
    won: boolean | null;
    kind?: Kind;
    reason: string;
    answer: string | null;
    finished_at: string;
  }[];
}
const thresholds = [0, 1, 3, 5, 10, 20, 35, 50, 75, 100];
export default function DashboardView({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [data, setData] = useState<Dashboard | null>(null),
    [tab, setTab] = useState("stats"),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true,
      pending = false;
    async function load() {
      if (pending) return;
      pending = true;
      try {
        const d = await rpc<Dashboard>("game_dashboard");
        if (active) {
          setData(d);
          setError("");
        }
      } catch (e) {
        if (active) setError((e as Error).message);
      } finally {
        pending = false;
      }
    }
    void load();
    const sub = AppState.addEventListener("change", (st) => {
      if (st === "active") void load();
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, [retry]);
  const recent = formSummary(data?.history ?? []);
  const p = data?.profile,
    level = p ? thresholds.filter((v) => p.wins >= v).length : 1;
  return (
    <View style={s.card}>
      {p && (
        <>
          <Txt style={s.heading}>
            @{p.username} · Seviye {level}
          </Txt>
          <View style={s.row}>
            {[
              ["Galibiyet", p.wins],
              ["Mağlubiyet", p.losses],
              ["Rekabet puanı", p.wins * 3],
            ].map(([label, v]) => (
              <View key={label} style={s.stat}>
                <Txt style={[s.heading, s.glow]}>{v}</Txt>
                <Txt style={s.muted}>{label}</Txt>
              </View>
            ))}
          </View>
          <DiscoveryBadge/>
          {!compact&&<><Trophies/><EffectsSettings/></>}
          {recent && <View style={s.row}>
            <Txt style={s.small}>{recent.label}</Txt>
            <View accessibilityLabel="Son maçlar, en yeni sağda" style={{flexDirection:"row",gap:4}}>
              {recent.form.map((v,i)=><Txt key={i} style={{fontWeight:"700",padding:5,backgroundColor:"#080808",color:v==="G"?"#39ff14":v==="B"?"#00ffff":"#ff5867"}}>{v}</Txt>)}
            </View>
          </View>}
          <Txt style={s.muted}>
            Genel sıralama #{p.rank} · {data?.streak} maçlık galibiyet serisi
          </Txt>
          <View
            style={{ height: 6, backgroundColor: "#252525", borderRadius: 3 }}
          >
            <View
              style={{
                height: 6,
                borderRadius: 3,
                backgroundColor: "#39ff14",
                width: `${level === 10 ? 100 : Math.min(100, (100 * (p.wins - thresholds[level - 1])) / (thresholds[level] - thresholds[level - 1]))}%`,
              }}
            />
          </View>
          <Txt style={s.muted}>
            {level === 10
              ? "En yüksek seviyedesin!"
              : `Seviye ${level + 1} için ${thresholds[level] - p.wins} galibiyet daha.`}
          </Txt>
        </>
      )}
      {!compact && data && (
        <>
          <View style={s.row}>
            {[
              ["stats", "İstatistikler"],
              ["rivals", "Arkadaş rekabeti"],
              ["board", "Sıralama"],
              ["history", "Geçmiş"],
            ].map(([id, label]) => (
              <Button
                key={id}
                secondary={tab !== id}
                title={label}
                onPress={() => setTab(id)}
              />
            ))}
          </View>
          {tab === "stats" &&
            (Object.entries(names) as [Kind, string][]).map(([kind, name]) => {
              const row = data.byGame?.find((r) => r.kind === kind);
              return (
                <Txt key={kind}>
                  {name}: {row?.wins || 0} G · {row?.losses || 0} M
                </Txt>
              );
            })}
          {tab === "rivals" && (
            <>
              {!data.rivals.length && (
                <Txt>İlk maçından sonra rekabet burada görünür.</Txt>
              )}
              {data.rivals.map((r) => (
                <View key={r.opponent_id} style={s.card}>
                  <Txt style={s.heading}>@{r.opponent}</Txt>
                  {(Object.entries(names) as [Kind, string][]).map(
                    ([kind, name]) => {
                      const row = data.rivalsByGame?.find(
                        (v) =>
                          v.opponent_id === r.opponent_id && v.kind === kind,
                      );
                      return (
                        <Txt key={kind}>
                          {name}: {row?.wins || 0} G · {row?.losses || 0} M
                        </Txt>
                      );
                    },
                  )}
                </View>
              ))}
            </>
          )}
          {tab === "board" &&
            data.leaderboard.map((row) => (
              <Txt key={row.id} style={row.id === p?.id ? s.glow : undefined}>
                #{row.rank} @{row.username} · {row.wins} G / {row.losses} M ·{" "}
                {row.wins * 3} puan
              </Txt>
            ))}
          {tab === "history" && (
            <>
              {!data.history.length && <Txt>Henüz tamamlanan maçın yok.</Txt>}
              {data.history.map((h) => (
                <View key={h.code} style={s.card}>
                  <Txt style={h.won ? s.glow : s.muted}>
                    @{h.opponent} ·{" "}
                    {h.won === null
                      ? "Berabere"
                      : h.won
                        ? "Galibiyet"
                        : "Mağlubiyet"}
                  </Txt>
                  <Txt>{h.kind ? names[h.kind] : h.reason}</Txt>
                  <Txt>{h.answer || h.reason}</Txt>
                  <Txt style={s.muted}>
                    {new Date(h.finished_at).toLocaleString("tr-TR")}
                  </Txt>
                </View>
              ))}
            </>
          )}
        </>
      )}
      {!data && !error && <LoadingCard label="İstatistikler yükleniyor…" />}
      {!!error && <Feedback text={error} />}
      <Button
        secondary
        title="İstatistikleri yenile"
        onPress={() => setRetry((n) => n + 1)}
      />
    </View>
  );
}
