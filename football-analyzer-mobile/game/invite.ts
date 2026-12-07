import { createURL } from "expo-linking";
export function inviteMessage(type: "room" | "group", code: string) {
  const label = type === "room" ? "Oda" : "Lig";
  return `UZAT · ${label} kodu: ${code}\nWeb: https://football-analyzer-chi.vercel.app/oyna?${type}=${encodeURIComponent(code)}\nUygulamada aç: ${createURL("oyna", { queryParams: { [type]: code } })}`;
}
