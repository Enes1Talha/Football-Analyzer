import { useEffect, useRef, useState } from "react";
import { Alert, AppState, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  makeRound,
  isCorrect,
  durations,
  emptyRecord,
  validRecord,
  recordResult,
  type SoloRound,
  type SoloRecord,
} from "../../src/lib/solo-game";
import {
  pickCareer,
  careerPoints,
  type CareerTrail,
} from "../../src/lib/career";
import questions from "../../src/lib/more-less-questions.json";
import { answersFor, players, normalizeName } from "./data";
import {
  Button,
  Txt,
  Feedback,
  Source,
  s,
  type Kind,
  type Difficulty,
} from "../ui";
import PlayerPicker from "./PlayerPicker";
import { Comparison, Route, type ComparisonQuestion } from "./Questions";
type PracticeRecord = SoloRecord & { points: number; bestClues: number };
const initial: PracticeRecord = { ...emptyRecord, points: 0, bestClues: 0 };
type Round = {
  basic?: SoloRound;
  career?: CareerTrail;
  comparison?: ComparisonQuestion;
};
export default function Solo({
  kind,
  difficulty,
  exitRequest = 0,
  onExit,
}: {
  kind: Kind;
  difficulty: Difficulty;
  exitRequest?: number;
  onExit?: () => void;
}) {
  const [round, setRound] = useState<Round | null>(null),
    [revealed, setRevealed] = useState(2),
    [result, setResult] = useState<boolean | null>(null),
    [feedback, setFeedback] = useState(""),
    [error, setError] = useState(""),
    [choice, setChoice] = useState(""),
    [record, setRecord] = useState<PracticeRecord>({ ...initial }),
    [now, setNow] = useState(0),
    [loaded, setLoaded] = useState(false);
  const ref = useRef(record),
    start = useRef(0),
    end = useRef(Infinity),
    finished = useRef(true),
    seen = useRef<string[]>([]),
    saveQueue = useRef(Promise.resolve());
  useEffect(() => {
    if (!exitRequest) return;
    if (finished.current) {
      onExit?.();
      return;
    }
    Alert.alert("Antrenmandan çık?", "Turu bırakmak serini sıfırlar.", [
      { text: "Devam et", style: "cancel" },
      {
        text: "Turu bırak",
        onPress: () => {
          finish(false);
          onExit?.();
        },
      },
    ]);
  }, [exitRequest]);
  const key = `uzat-practice-v2:${kind}:${kind === "anagram" ? difficulty : "untimed"}`;
  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(key)
      .then((raw) => {
        if (alive) {
          const parsed = raw ? JSON.parse(raw) : null;
          const next: PracticeRecord = {
            ...validRecord(parsed),
            points:
              Number.isSafeInteger(parsed?.points) && parsed.points >= 0
                ? parsed.points
                : 0,
            bestClues:
              Number.isSafeInteger(parsed?.bestClues) && parsed.bestClues >= 0
                ? parsed.bestClues
                : 0,
          };
          ref.current = next;
          setRecord(next);
        }
      })
      .catch(() => setError("Önceki rekor okunamadı."))
      .finally(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [key]);
  function finish(won: boolean) {
    if (finished.current) return;
    finished.current = true;
    setResult(won);
    const next: PracticeRecord = {
      ...recordResult(
        ref.current,
        won,
        Math.max(0, performance.now() - start.current),
      ),
      points:
        ref.current.points +
        (won && round?.career
          ? careerPoints(round.career.stages.length, revealed)
          : 0),
      bestClues:
        won && round?.career
          ? Math.min(ref.current.bestClues || Infinity, revealed)
          : ref.current.bestClues,
    };
    ref.current = next;
    setRecord(next);
    saveQueue.current = saveQueue.current
      .then(() => AsyncStorage.setItem(key, JSON.stringify(next)))
      .catch(() => setError("Rekor bu cihazda kaydedilemedi."));
  }
  function begin() {
    let next: Round;
    if (kind === "career") next = { career: pickCareer(round?.career?.id) };
    else if (kind === "more_less") {
      let pool = questions.filter((q) => !seen.current.includes(q.id));
      if (!pool.length) {
        seen.current = [];
        pool = questions.filter((q) => q.id !== round?.comparison?.id);
      }
      const q = pool[Math.floor(Math.random() * pool.length)];
      seen.current.push(q.id);
      next = { comparison: q };
    } else next = { basic: makeRound(kind, difficulty, round?.basic?.key) };
    setRound(next);
    setRevealed(2);
    setResult(null);
    setFeedback("");
    setChoice("");
    finished.current = false;
    start.current = performance.now() + (kind !== "more_less" ? 3000 : 0);
    end.current =
      kind === "anagram"
        ? start.current + durations[difficulty] * 1000
        : Infinity;
    setNow(performance.now());
  }
  useEffect(() => {
    if (!round || result !== null) return;
    const tick = () => {
      setNow(performance.now());
      if (performance.now() >= end.current) {
        setFeedback("Süre doldu.");
        finish(false);
      }
    };
    const timer = setInterval(tick, 100);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") tick();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [round, result]);
  function answer(id: string, name: string) {
    if (finished.current || performance.now() < start.current) return;
    if (performance.now() >= end.current) {
      finish(false);
      return;
    }
    let won = false;
    if (round?.career) won = id === round.career.id;
    else if (round?.comparison) {
      setChoice(id);
      won = id === round.comparison.correctAnswer;
    } else if (round?.basic)
      won = isCorrect(
        round.basic,
        kind === "clubs" ? players.find((p) => p.id === id)?.name || name : id,
      );
    if (won) {
      setFeedback("");
      finish(true);
    } else if (kind === "more_less") {
      setFeedback("Yanlış cevap.");
      finish(false);
    } else setFeedback(`${name} doğru cevap değil. Tekrar dene.`);
  }
  const countdown = Math.max(0, Math.ceil((start.current - now) / 1000));
  const seconds = Math.max(0, Math.ceil((end.current - now) / 1000));
  const points = round?.career
    ? careerPoints(round.career.stages.length, revealed)
    : 0;
  return (
    <View style={[s.stage, s.gap]}>
      <Txt style={s.glow}>TEK BAŞINA · SAHADASIN</Txt>
      <View style={s.row}>
        {[
          ["Seri", record.streak],
          ["En iyi", record.bestStreak],
          [
            "En hızlı",
            record.bestMs === null
              ? "—"
              : `${(record.bestMs / 1000).toFixed(1)} sn`,
          ],
        ].map(([label, value]) => (
          <View key={label} style={s.stat}>
            <Txt style={[s.heading, s.glow]}>{value}</Txt>
            <Txt style={s.muted}>{label}</Txt>
          </View>
        ))}
      </View>
      <Txt style={s.muted}>
        {record.correct} doğru / {record.played} tur · Antrenman lig puanını
        etkilemez.
      </Txt>
      {kind === "career" && (
        <Txt style={s.glow}>
          {record.points} antrenman puanı · En az ipucu:{" "}
          {record.bestClues || "—"}
        </Txt>
      )}
      {!round ? (
        <Button disabled={!loaded} title="Oyunu başlat" onPress={begin} />
      ) : countdown > 0 ? (
        <Txt style={[s.large, s.glow]}>{countdown}</Txt>
      ) : (
        <>
          {round.basic?.pair && (
            <Txt style={[s.title, { textAlign: "center" }]}>
              {round.basic.pair.join(" × ")}
            </Txt>
          )}
          {round.basic?.puzzle && (
            <>
              <Txt style={s.muted}>
                {result === null ? `${seconds} saniye` : "Tur tamamlandı"}
              </Txt>
              <Txt style={[s.large, s.glow]}>
                {round.basic.puzzle.split("").join(" ")}
              </Txt>
            </>
          )}
          {round.career && (
            <>
              <Route
                stages={round.career.stages.slice(
                  0,
                  result === null ? revealed : undefined,
                )}
                total={round.career.stages.length}
              />
              {result === null && (
                <Txt style={s.glow}>Şimdi bilirsen +{points} puan</Txt>
              )}
            </>
          )}
          {round.comparison && (
            <Comparison
              q={round.comparison}
              disabled={result !== null}
              reveal={result !== null}
              choice={choice}
              onSelect={(v) => answer(v, v)}
            />
          )}
          {!!feedback && <Feedback text={feedback} />}
          {result === null ? (
            <>
              {kind !== "more_less" && (
                <PlayerPicker
                  key={`${round.basic?.key || round.career?.id}`}
                  anagram={kind === "anagram"}
                  feedback={feedback}
                  onEdit={() => setFeedback("")}
                  onSelect={answer}
                />
              )}
              {round.career && revealed < round.career.stages.length && (
                <Button
                  secondary
                  title={`Sonraki kulübü aç · ${careerPoints(round.career.stages.length, revealed + 1)} puan`}
                  onPress={() => setRevealed((n) => n + 1)}
                />
              )}
              <Button
                secondary
                title="Pas geç · Cevabı gör"
                onPress={() => {
                  setFeedback("Pas geçtin.");
                  finish(false);
                }}
              />
            </>
          ) : (
            <>
              <Feedback
                good={result}
                text={
                  result
                    ? round.career
                      ? `Doğru cevap! +${points} puan`
                      : "Doğru bildin!"
                    : "Tur tamamlandı."
                }
              />
              <Txt style={s.heading}>
                {round.career?.playerName ||
                  round.basic?.playerName ||
                  (round.basic?.pair
                    ? answersFor(round.basic.pair)
                        .map((p) => p.name)
                        .join(" · ")
                    : "")}
              </Txt>
              <Source url={round.career?.source} />
              <Button title="Sonraki tur" onPress={begin} />
            </>
          )}
        </>
      )}
      {!!error && <Feedback text={error} />}
    </View>
  );
}
