/** The signed-in admin's session, kept in this browser. */
import { SUPABASE_URL, sb } from "../../backend/supabase";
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

const VERIFIER = "my3-admin-verifier";
const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** Sends the browser to Google. The one-time secret (PKCE) means only this browser can use the reply. */
export async function startGoogleSignIn() {
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
  sessionStorage.setItem(VERIFIER, verifier);
  const challenge = base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  const query = new URLSearchParams({ provider: "google", redirect_to: `${location.origin}/admin`, code_challenge: challenge, code_challenge_method: "s256" });
  location.assign(`${SUPABASE_URL}/auth/v1/authorize?${query}`);
}

let returning: Promise<void> | null = null;

/** Turns the reply in the address bar, after Google, into a session. Safe to call more than once. */
export function finishGoogleSignIn(): Promise<void> {
  return (returning ??= (async () => {
    const query = new URLSearchParams(location.search);
    const code = query.get("code");
    const problem = query.get("error_description") ?? new URLSearchParams(location.hash.slice(1)).get("error_description");
    if (!code && !problem) return;
    history.replaceState(history.state, "", "/admin");
    if (problem) throw new Error(/signups? not allowed/i.test(problem) ? "That Google account has not been added. Ask an admin." : problem);
    const s = await sb<Session>("/auth/v1/token?grant_type=pkce", { method: "POST", body: { auth_code: code, code_verifier: sessionStorage.getItem(VERIFIER) } });
    sessionStorage.removeItem(VERIFIER);
    setSession({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at });
  })());
}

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
