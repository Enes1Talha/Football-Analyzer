import { useEffect, useRef, useState, type ReactNode } from "react";
import { View } from "react-native";
import { rpc } from "./api";
import { Button, Field, Feedback, Txt, s } from "../ui";
export default function AccountGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false),
    [loaded, setLoaded] = useState(false),
    [name, setName] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [retry, setRetry] = useState(0);
  const pending = useRef(false);
  useEffect(() => {
    let alive = true;
    setLoaded(false);
    void rpc<{ username: string } | null>("game_profile")
      .then((p) => {
        if (alive) {
          setReady(!!p?.username);
          setLoaded(true);
          setError("");
        }
      })
      .catch((e) => {
        if (alive) {
          setError(e.message);
          setLoaded(true);
        }
      });
    return () => {
      alive = false;
    };
  }, [retry]);
  async function claim() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await rpc("game_set_username", { p_username: name.trim().toLowerCase() });
      setReady(true);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  if (ready) return <>{children}</>;
  return (
    <View style={s.card}>
      <Txt style={s.heading}>
        {loaded ? "Kullanıcı adını tamamla" : "Hesabın yükleniyor…"}
      </Txt>
      {loaded && (
        <>
          <Txt style={s.muted}>3–20 karakter: a-z, rakam veya alt çizgi.</Txt>
          <Field
            autoCapitalize="none"
            value={name}
            maxLength={20}
            onChangeText={setName}
          />
          <Button
            disabled={busy || !/^[a-z0-9_]{3,20}$/.test(name)}
            title="Kullanıcı adımı kaydet"
            onPress={() => void claim()}
          />
        </>
      )}
      {!!error && (
        <>
          <Feedback text={error} />
          <Button
            secondary
            title="Tekrar yükle"
            onPress={() => setRetry((n) => n + 1)}
          />
        </>
      )}
    </View>
  );
}
