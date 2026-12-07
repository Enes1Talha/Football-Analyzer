import { useRef, useState } from "react";
import { View } from "react-native";
import { client, message } from "./client";
import { Button, Field, Feedback, Txt, s } from "../ui";
export default function SignIn({
  recovery = false,
  onRecovered,
}: {
  recovery?: boolean;
  onRecovered?: () => void;
}) {
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const pending = useRef(false);
  async function submit() {
    if (!client || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (recovery) {
        const r = await client.auth.updateUser({ password });
        if (r.error) throw r.error;
        onRecovered?.();
      } else if (mode === "login") {
        const r = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (r.error) throw r.error;
      } else if (mode === "signup") {
        const r = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: "https://football-analyzer-chi.vercel.app/oyna",
          },
        });
        if (r.error) throw r.error;
        setNotice(
          "E-postandaki bağlantıyla doğrula; ardından buradan giriş yap.",
        );
      } else {
        const r = await client.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: "https://football-analyzer-chi.vercel.app/oyna",
        });
        if (r.error) throw r.error;
        setNotice(
          "Şifre yenileme bağlantısı gönderildi. E-postadaki sayfada şifreni değiştirip uygulamaya dönebilirsin.",
        );
      }
      setPassword("");
    } catch (e) {
      setError(message(e));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <View style={s.card}>
      <Txt style={s.title}>
        {recovery
          ? "Yeni şifren"
          : mode === "login"
            ? "Sahaya geri dön"
            : mode === "signup"
              ? "Hesap oluştur"
              : "Şifreni yenile"}
      </Txt>
      <Txt style={s.muted}>
        Web ve uygulama aynı hesabı, puanları ve ligleri kullanır.
      </Txt>
      {!recovery && (
        <>
          <Txt>E-posta</Txt>
          <Field
            value={email}
            editable={!busy}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
        </>
      )}
      {(recovery || mode !== "reset") && (
        <>
          <Txt>Şifre</Txt>
          <Field
            value={password}
            editable={!busy}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
          />
        </>
      )}
      <Button
        disabled={
          !client ||
          busy ||
          (!recovery && !email.trim()) ||
          (recovery || mode === "signup"
            ? password.length < 8
            : mode === "login" && !password)
        }
        title={
          busy
            ? "Bekle…"
            : recovery
              ? "Şifreyi kaydet"
              : mode === "login"
                ? "Giriş yap"
                : mode === "signup"
                  ? "Hesap oluştur"
                  : "Yenileme bağlantısı gönder"
        }
        onPress={() => void submit()}
      />
      {!recovery && (
        <View style={s.row}>
          {(["login", "signup", "reset"] as const)
            .filter((m) => m !== mode)
            .map((m) => (
              <Button
                key={m}
                secondary
                disabled={busy}
                title={
                  m === "login"
                    ? "Giriş yap"
                    : m === "signup"
                      ? "Hesap oluştur"
                      : "Şifremi unuttum"
                }
                onPress={() => {
                  setMode(m);
                  setError("");
                  setNotice("");
                }}
              />
            ))}
        </View>
      )}
      {!!error && <Feedback text={error} />}{" "}
      {!!notice && <Feedback good text={notice} />}
    </View>
  );
}
