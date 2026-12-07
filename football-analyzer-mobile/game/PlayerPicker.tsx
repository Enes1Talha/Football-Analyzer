import { useState } from "react";
import { Keyboard, Pressable, ScrollView, View } from "react-native";
import { searchPlayers } from "./data";
import { searchAnagramPlayers } from "../../src/lib/anagram-player-search";
import { Button, Field, Txt, s } from "../ui";
export default function PlayerPicker({
  onSelect,
  disabled = false,
  anagram = false,
  feedback = "",
  onEdit,
}: {
  onSelect: (id: string, name: string) => void;
  disabled?: boolean;
  anagram?: boolean;
  feedback?: string;
  onEdit?: () => void;
}) {
  const [query, setQuery] = useState(""),
    [dismissed, setDismissed] = useState(false);
  const results = anagram
    ? searchAnagramPlayers(query).map((p) => ({ id: p.answer, name: p.name }))
    : searchPlayers(query);
  function send(id: string, name: string) {
    if (disabled) return;
    setQuery(name);
    setDismissed(true);
    Keyboard.dismiss();
    onSelect(id, name);
  }
  return (
    <View style={s.gap}>
      <Field
        accessibilityLabel="Futbolcu ara"
        placeholder="En az iki harf yaz…"
        value={query}
        editable={!disabled}
        onChangeText={(q) => {
          setQuery(q);
          setDismissed(false);
          onEdit?.();
        }}
      />
      {!dismissed && !feedback && results.length > 0 && <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{maxHeight:224}}>
        {results.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            disabled={disabled}
            style={s.option}
            onPress={() => send(p.id, p.name)}
          >
            <Txt>{p.name}</Txt>
          </Pressable>
        ))}</ScrollView>}
      {!dismissed &&
        !feedback &&
        query.trim().length >= 2 &&
        !results.length && <Txt style={s.muted}>Oyuncu bulunamadı.</Txt>}
      {anagram && !dismissed && !!query.trim() && (
        <Button
          secondary
          disabled={disabled}
          title="Yazdığım cevabı gönder"
          onPress={() => send(query, query)}
        />
      )}
    </View>
  );
}
