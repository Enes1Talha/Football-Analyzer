import { client } from "./client";
export async function rpc<T>(
  name: string,
  args?: Record<string, unknown>,
): Promise<T> {
  if (!client) throw new Error("Bağlantı ayarları eksik.");
  const { data, error } = await client.rpc(name, args);
  if (error) throw error;
  return data as T;
}
