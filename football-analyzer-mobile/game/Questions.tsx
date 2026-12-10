import { View } from "react-native";
import { Button, Txt, s, colors, Source } from "../ui";
export interface ComparisonQuestion {
  id: string;
  prompt: string;
  playerA: string;
  playerB: string;
  period: string;
  unit: string;
  valueA?: number;
  valueB?: number;
  correctAnswer?: string;
  source?: string;
  sources?: string[];
}
export function Comparison({
  q,
  onSelect,
  disabled = false,
  reveal = false,
  choice,
}: {
  q: ComparisonQuestion;
  onSelect: (v: string) => void;
  disabled?: boolean;
  reveal?: boolean;
  choice?: string | null;
}) {
  return (
    <View style={s.gap}>
      <Txt style={{ color: colors.cyan }}>{q.period}</Txt>
      <Txt style={s.heading}>{q.prompt}</Txt>
      {(["A", "B", "equal"] as const).map((v) => (
        <View
          key={v}
          style={[
            s.card,
            reveal && q.correctAnswer === v && { borderColor: colors.green },
            choice === v && {
              borderColor:
                reveal && v !== q.correctAnswer ? colors.red : colors.cyan,
            },
          ]}
        >
          <Button
            secondary
            disabled={disabled}
            title={v === "A" ? q.playerA : v === "B" ? q.playerB : "Eşit"}
            onPress={() => onSelect(v)}
          />
          {reveal && v !== "equal" && (
            <Txt
              style={[
                s.large,
                choice === v && v !== q.correctAnswer ? s.error : s.glow,
              ]}
            >
              {v === "A" ? q.valueA : q.valueB} {q.unit}
            </Txt>
          )}
        </View>
      ))}
      {reveal &&
        (q.sources || [q.source]).map((url) => <Source key={url} url={url} />)}
    </View>
  );
}
export interface Stage {
  club: string;
  startYear: number;
  endYear: number | null;
  loan: boolean;
}
export function Route({ stages, total }: { stages: Stage[]; total: number }) {
  return (
    <View style={s.grid}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[s.choice, { minHeight: 78 }, i < stages.length && s.active]}
        >
          <Txt style={s.muted}>{i + 1}. kulüp dönemi</Txt>
          <Txt style={s.bold}>{stages[i]?.club || "?"}</Txt>
          {stages[i] && (
            <Txt style={s.muted}>
              {stages[i].startYear}–{stages[i].endYear ?? "devam"}
              {stages[i].loan ? " · Kiralık" : ""}
            </Txt>
          )}
        </View>
      ))}
    </View>
  );
}
