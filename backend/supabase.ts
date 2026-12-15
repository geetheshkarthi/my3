/** Minimal Supabase REST client, shared by the website, the admin panel and the server functions. */
// Only the project address is wanted; a pasted "/rest/v1/" ending would break every request.
export const SUPABASE_URL: string = (import.meta.env["VITE_SUPABASE_URL"] ?? "").trim().replace(/\/(rest|auth)\/v1\/?$|\/+$/, "");
export const ANON_KEY: string = import.meta.env["VITE_SUPABASE_ANON_KEY"] ?? "";
export const configured = Boolean(SUPABASE_URL && ANON_KEY);

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

type Options = { method?: string; body?: unknown; key?: string; token?: string | undefined; headers?: Record<string, string>; signal?: AbortSignal };

export async function sb<T = unknown>(path: string, { method = "GET", body, key = ANON_KEY, token, headers = {}, signal }: Options = {}): Promise<T> {
  const isFile = typeof Blob !== "undefined" && body instanceof Blob;
  const init: RequestInit = {
    method,
    headers: {
      apikey: key,
      // new-style keys (sb_...) are not JWTs and must not be sent as a bearer token
      ...(token || key.startsWith("ey") ? { Authorization: `Bearer ${token ?? key}` } : {}),
      ...(body !== undefined && !isFile ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
  };
  if (body !== undefined) init.body = isFile ? (body as Blob) : JSON.stringify(body);
  if (signal) init.signal = signal;
  const res = await fetch(SUPABASE_URL + path, init);
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(data?.message ?? data?.msg ?? data?.error_description ?? res.statusText, res.status);
  return data as T;
}
