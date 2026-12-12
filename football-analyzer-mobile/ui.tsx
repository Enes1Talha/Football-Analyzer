import { useContext, useRef, useState } from "react";
import { FocusScroll, type FocusedInput } from "./FocusScroll";
import {
  Text,
  View,
  Pressable,
  TextInput,
  StyleSheet,
  Linking,
  Alert,
  type TextProps,
  type TextInputProps,
} from "react-native";
import Svg, { Path, Line, Circle, Rect } from "react-native-svg";
import { howToPlay, type HowMode } from "../src/lib/how-to-play";
export const colors = {
  black: "#050505",
  card: "#111111",
  dark: "#0d0d0d",
  border: "#1e1e1e",
  green: "#39ff14",
  cyan: "#00ffff",
  red: "#ff416b",
  muted: "#a1a1aa",
};
export const names = {
  clubs: "İki Kulüp, Bir İsim",
  anagram: "Karışık Harfler",
  career: "Kariyer Rotası",
  more_less: "Hangisi Daha Fazla?",
};
export const descriptions = {
  clubs: "İki takımın ortak futbolcusunu bul.",
  anagram: "Harfleri çöz, süreyi yen.",
  career: "Kulüpleri aç, futbolcuyu tanı.",
  more_less: "İki futbolcunun sayılarını karşılaştır.",
};
export function ContextLabel({ text }: { text: string }) {
  return <View style={s.context}><Txt style={s.caption}>{text}</Txt></View>;
}
export function LoadingCard({ label = "Yükleniyor…" }: { label?: string }) {
  return <View accessibilityRole="progressbar" accessibilityLabel={label} style={s.card}>
    <Txt style={s.muted}>{label}</Txt>
    {["70%", "100%", "85%"].map((width, i) => <View key={i} style={{height:12,borderRadius:6,backgroundColor:"#252525",width:width as `${number}%`}} />)}
  </View>;
}
export type Kind = keyof typeof names;
export type Difficulty = "easy" | "medium" | "hard";
export function Txt({ style, ...props }: TextProps) {
  return <Text {...props} style={[s.text, style]} />;
}
export function Button({
  title,
  onPress,
  disabled = false,
  secondary = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        secondary && s.secondary,
        (disabled || pressed) && { opacity: 0.5 },
      ]}
    >
      <Txt style={[s.buttonText, secondary && { color: colors.cyan }]}>
        {title}
      </Txt>
    </Pressable>
  );
}
export function Field(props: TextInputProps) {
  const input = useRef<FocusedInput>(null);
  const focusScroll = useContext(FocusScroll);
  return (
    <TextInput
      ref={input}
      placeholderTextColor={colors.muted}
      autoCorrect={false}
      {...props}
      onFocus={event => { focusScroll(input.current); props.onFocus?.(event); }}
      onBlur={event => { focusScroll(null); props.onBlur?.(event); }}
      style={[s.input, props.style]}
    />
  );
}
export function Feedback({
  text,
  good = false,
}: {
  text: string;
  good?: boolean;
}) {
  return (
    <View
      accessibilityRole="alert"
      style={[
        s.notice,
        {
          borderColor: good ? colors.green : colors.red,
          backgroundColor: good ? "#39ff140c" : "#ff004412",
        },
      ]}
    >
      <Txt style={good ? s.glow : s.error}>
        {good ? "✓" : "✕"} {text}
      </Txt>
    </View>
  );
}
export function GameIcon({ kind }: { kind: Kind }) {
  return (
    <Svg
      width={30}
      height={30}
      viewBox="0 0 32 32"
      fill="none"
      stroke={colors.green}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === "clubs" ? (
        <>
          <Path d="M4 10h24l-6-6M28 22H4l6 6" />
          <Circle cx={16} cy={16} r={3} />
        </>
      ) : kind === "anagram" ? (
        <>
          <Rect x={2} y={3} width={12} height={12} rx={3} />
          <Rect x={18} y={17} width={12} height={12} rx={3} />
          <Path d="M6 12l2-6 2 6M6 10h4M22 21h4l-4 4h4M21 5h7v7M28 5l-9 9" />
        </>
      ) : kind === "career" ? (
        <>
          <Circle cx={5} cy={7} r={3} />
          <Circle cx={26} cy={25} r={3} />
          <Path d="M8 7h12a5 5 0 0 1 0 10H12a4 4 0 0 0 0 8h11" />
        </>
      ) : (
        <>
          <Path d="M9 27V5l-6 6M9 5l6 6M23 5v22l-6-6M23 27l6-6" />
        </>
      )}
    </Svg>
  );
}
export function Choices({
  value,
  onChange,
  disabled = false,
}: {
  value: Kind;
  onChange: (kind: Kind) => void;
  disabled?: boolean;
}) {
  return (
    <View style={s.grid}>
      {(Object.entries(names) as [Kind, string][]).map(([kind, name]) => (
        <Pressable
          key={kind}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityState={{ selected: kind === value }}
          onPress={() => onChange(kind)}
          style={[s.choice, kind === value && s.active]}
        >
          <GameIcon kind={kind} />
          <Txt style={s.bold}>{name}</Txt>
          <Txt style={s.small}>{descriptions[kind]}</Txt>
        </Pressable>
      ))}
    </View>
  );
}
/** Collapsible "Nasıl oynanır?" with 2–3 short steps and one example. */
export function HowToPlay({ kind, mode }: { kind: Kind; mode: HowMode }) {
  const [open, setOpen] = useState(false);
  const guide = howToPlay[mode][kind];
  return (
    <View style={[s.pill, { backgroundColor: colors.dark, gap: 8 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Nasıl oynanır?" accessibilityState={{ expanded: open }} onPress={() => setOpen((v) => !v)} style={{ minHeight: 44, justifyContent: "center" }}>
        <Txt style={{ color: colors.cyan }}>ⓘ Nasıl oynanır? {open ? "▴" : "▾"}</Txt>
      </Pressable>
      {open && (
        <View style={{ gap: 4, paddingBottom: 4 }}>
          {guide.steps.map((step, i) => <Txt key={step}>{i + 1}. {step}</Txt>)}
          <Txt style={s.small}><Txt style={[s.small, { color: colors.green }]}>Örnek:</Txt> {guide.example}</Txt>
        </View>
      )}
    </View>
  );
}
export function Difficulties({
  value,
  onChange,
  disabled = false,
}: {
  value: Difficulty;
  onChange: (d: Difficulty) => void;
  disabled?: boolean;
}) {
  return (
    <View style={s.row}>
      {(["easy", "medium", "hard"] as const).map((d, i) => (
        <Pressable
          key={d}
          disabled={disabled}
          onPress={() => onChange(d)}
          style={[s.pill, value === d && s.active]}
        >
          <Txt>{["Kolay · 5 sn", "Orta · 10 sn", "Zor · 20 sn"][i]}</Txt>
        </Pressable>
      ))}
    </View>
  );
}
export function Source({ url }: { url?: string }) {
  return url ? (
    <Button
      secondary
      title="Kaynağı gör"
      onPress={() => {
        void Linking.openURL(url).catch(() => Alert.alert("Bağlantı açılamadı", "Kaynağı açmak için internet bağlantını kontrol edip tekrar dene."));
      }}
    />
  ) : null;
}
export const s = StyleSheet.create({
  text: {
    color: "#fff",
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 21,
  },
  bold: { fontFamily: "Inter_700Bold" },
  title: {
    color: "#fff",
    fontFamily: "Inter_800ExtraBold",
    fontSize: 25,
    lineHeight: 32,
  },
  heading: { fontFamily: "Inter_700Bold", fontSize: 18, lineHeight: 25 },
  muted: { color: colors.muted },
  small: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  caption: { color: colors.cyan, fontSize: 11, lineHeight: 16, fontFamily: "Inter_700Bold" },
  context: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: "#00ffff0c", borderWidth: 1, borderColor: "#00ffff30" },
  glow: {
    color: colors.green,
    fontFamily: "Inter_700Bold",
    textShadowColor: "#39ff1499",
    textShadowRadius: 9,
    textShadowOffset: { width: 0, height: 0 },
  },
  error: {
    color: colors.red,
    textShadowColor: "#ff0044",
    textShadowRadius: 7,
    textShadowOffset: { width: 0, height: 0 },
  },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 16,
    gap: 14,
  },
  gap: { gap: 14 },
  row: { flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: {
    width: "48%",
    flexGrow: 1,
    minHeight: 92,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    backgroundColor: colors.dark,
  },
  active: { borderColor: colors.green, backgroundColor: "#39ff140c" },
  pill: {
    padding: 10,
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    justifyContent: "center",
  },
  button: {
    minHeight: 46,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: "#050505", fontFamily: "Inter_700Bold" },
  secondary: {
    backgroundColor: colors.dark,
    borderWidth: 1,
    borderColor: "#00ffff40",
  },
  input: {
    minHeight: 48,
    color: "#fff",
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#333",
    backgroundColor: colors.dark,
  },
  notice: { padding: 14, borderWidth: 1, borderRadius: 12 },
  stage: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#39ff1460",
    padding: 14,
    gap: 16,
    backgroundColor: "#0a140a",
  },
  room: { borderColor: "#00ffff60", backgroundColor: "#071313" },
  stat: {
    flex: 1,
    minWidth: 70,
    padding: 10,
    backgroundColor: colors.dark,
    borderRadius: 10,
    gap: 4,
  },
  large: {
    fontFamily: "Inter_800ExtraBold",
    fontSize: 36,
    lineHeight: 46,
    textAlign: "center",
  },
  option: {
    padding: 14,
    minHeight: 48,
    borderBottomWidth: 1,
    borderColor: "#252525",
    backgroundColor: colors.dark,
  },
});
