import { useEffect, useRef, useState, type ReactNode } from "react";
import { Image, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { client } from "./client";
import { rpc } from "./api";
import { Button, Feedback, Field, Txt, s, LoadingCard } from "../ui";
interface Details {
  username: string;
  display_name: string;
  bio: string;
  avatar: string;
}
export default function Profile({
  email,
  onSaved,
  children,
}: {
  email?: string;
  children?: ReactNode;
  onSaved?: () => void;
}) {
  const [draft, setDraft] = useState<Details | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [retry, setRetry] = useState(0);
  const pending = useRef(false);
  const [editing, setEditing] = useState(false);
  const [settings, setSettings] = useState(false);
  const saved = useRef<Details | null>(null);
  useEffect(() => {
    let active = true;
    void rpc<Details>("game_profile")
      .then((p) => {
        if (active) {
          saved.current = p;
          setDraft(
            p || { username: "", display_name: "", bio: "", avatar: "" },
          );
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [retry]);
  async function photo() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled) {
        const image = result.assets[0];
        if (image.fileSize && image.fileSize > 5 * 1024 * 1024)
          throw new Error("En fazla 5 MB fotoğraf seçebilirsin.");
        const size = Math.min(image.width, image.height);
        const resized = await ImageManipulator.manipulateAsync(
          image.uri,
          [
            {
              crop: {
                originX: Math.floor((image.width - size) / 2),
                originY: Math.floor((image.height - size) / 2),
                width: size,
                height: size,
              },
            },
            { resize: { width: 256, height: 256 } },
          ],
          {
            compress: 0.8,
            format: ImageManipulator.SaveFormat.JPEG,
            base64: true,
          },
        );
        if (!resized.base64 || resized.base64.length + 23 > 180000)
          throw new Error("Fotoğraf çok büyük. Başka bir fotoğraf seç.");
        setDraft(
          (p) =>
            p && { ...p, avatar: `data:image/jpeg;base64,${resized.base64}` },
        );
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function save() {
    if (!draft || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const p = await rpc<Details>("game_update_profile", {
        p_username: draft.username,
        p_display_name: draft.display_name,
        p_bio: draft.bio,
        p_avatar: draft.avatar,
      });
      saved.current = p;
      setDraft(p);
      setEditing(false);
      setNotice("Profilin kaydedildi.");
      onSaved?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <View style={s.gap}>
      <View style={s.card}>
        <Txt style={s.muted}>OYUNCU KARTIN</Txt>
        {!editing && draft && (
          <>
            <View style={s.row}>
              {!!draft.avatar && (
                <Image
                  source={{ uri: draft.avatar }}
                  style={{ width: 64, height: 64, borderRadius: 32 }}
                  accessibilityLabel="Profil fotoğrafın"
                />
              )}
              <View style={{ flex: 1, gap: 4 }}>
                <Txt style={s.title}>
                  {draft.display_name || draft.username}
                </Txt>
                <Txt style={s.glow}>@{draft.username}</Txt>
                {!!draft.bio && <Txt style={s.muted}>{draft.bio}</Txt>}
              </View>
            </View>
            <Button
              secondary
              title="✎ Profili düzenle"
              onPress={() => {
                setEditing(true);
                setSettings(false);
                setNotice("");
              }}
            />
          </>
        )}
        {editing && <Txt style={s.title}>Profili düzenle</Txt>}
        {editing && (
          <>
            {draft ? (
              <>
                {!!draft.avatar && (
                  <Image
                    source={{ uri: draft.avatar }}
                    accessibilityLabel="Profil fotoğrafın"
                    style={{ width: 88, height: 88, borderRadius: 44 }}
                  />
                )}
                <Button
                  secondary
                  disabled={busy}
                  title="Fotoğraf değiştir"
                  onPress={() => void photo()}
                />
                {!!draft.avatar && (
                  <Button
                    secondary
                    disabled={busy}
                    title="Fotoğrafı kaldır"
                    onPress={() => setDraft({ ...draft, avatar: "" })}
                  />
                )}
                <Txt>Görünen ad</Txt>
                <Field
                  value={draft.display_name}
                  editable={!busy}
                  maxLength={40}
                  onChangeText={(v) => setDraft({ ...draft, display_name: v })}
                />
                <Txt>Kullanıcı adı</Txt>
                <Field
                  autoCapitalize="none"
                  value={draft.username}
                  editable={!busy}
                  maxLength={20}
                  onChangeText={(v) =>
                    setDraft({ ...draft, username: v.toLowerCase() })
                  }
                />
                <Txt>Biyografi</Txt>
                <Field
                  multiline
                  value={draft.bio}
                  editable={!busy}
                  maxLength={160}
                  onChangeText={(v) => setDraft({ ...draft, bio: v })}
                />
                <Button
                  disabled={busy}
                  title={busy ? "Kaydediliyor…" : "Profili kaydet"}
                  onPress={() => void save()}
                />
              </>
            ) : (
              <Button
                secondary
                title="Profili yeniden yükle"
                onPress={() => setRetry((n) => n + 1)}
              />
            )}
            <Txt style={s.muted}>{email}</Txt>
            <Button
              secondary
              disabled={busy}
              title="Vazgeç · Oyuncu kartına dön"
              onPress={() => {
                setDraft(saved.current);
                setEditing(false);
                setError("");
              }}
            />
          </>
        )}
        {!!notice && <Feedback good text={notice} />}
        {!!error && <Feedback text={error} />}
        {!editing && draft && <Button secondary title={settings ? "Hesap ayarlarını kapat" : "⚙ Hesap ayarları"} onPress={() => setSettings(!settings)} />}
        {settings && !editing && (
          <>
          <Txt style={s.heading}>Hesap ayarları</Txt>
          <Txt style={s.muted}>{email}</Txt>
          <Button
            secondary
            disabled={busy}
            title="Bu cihazdan çıkış yap"
            onPress={() => {
              void client!.auth
                .signOut({ scope: "local" })
                .then(({ error: e }) => {
                  if (e) setError(e.message);
                }).catch(() => setError("Çıkış yapılamadı. Tekrar dene."));
            }}
          />
          </>
        )}
        {!draft && !error && <LoadingCard label="Profil yükleniyor…" />}
        {!draft && !!error && <Button secondary title="Profili yeniden yükle" onPress={() => {setError("");setRetry(n=>n+1);}} />}
      </View>
      {!editing && children}
    </View>
  );
}
