/** The signed-in admin's session, kept in this browser. */
import { sb } from "../../backend/supabase";
import type { Session } from "../../backend/auth.functions";

const KEY = "my3-admin-session";

export function getSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}
export const setSession = (s: Session | null) => (s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY));

let refreshing: Promise<Session> | null = null;

/** A valid access token, refreshed shortly before it expires. */
export async function token(): Promise<string> {
  let s = getSession();
  if (!s) throw new Error("Please sign in again.");
  if (s.expires_at * 1000 < Date.now() + 60_000) {
    refreshing ??= sb<Session>("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: s.refresh_token } }).finally(() => (refreshing = null));
    try {
      s = await refreshing;
    } catch {
      setSession(null);
      location.reload();
      throw new Error("Please sign in again.");
    }
    setSession({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at });
  }
  return s.access_token;
}

/** A database request as the signed-in person (the database checks what they may do). */
export async function api<T = unknown>(path: string, options: Parameters<typeof sb>[1] = {}): Promise<T> {
  return sb<T>(path, { ...options, token: await token() });
}
