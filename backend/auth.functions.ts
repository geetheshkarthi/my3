/**
 * Server functions: they run only on the server, where the service role key lives.
 * Login by username + emailed code, and user management (admins only).
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { sb } from "./supabase";

export type Session = { access_token: string; refresh_token: string; expires_at: number };
export type Profile = { id: string; username: string; email: string; role: string; is_admin: boolean; permissions: string[]; active: boolean };

function serviceKey(): string {
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!key) throw new Error("The server is missing SUPABASE_SERVICE_ROLE_KEY.");
  return key;
}

const clean = (username: string) => username.trim().toLowerCase();

async function findByUsername(username: string): Promise<Profile | undefined> {
  const rows = await sb<Profile[]>(`/rest/v1/profiles?username=eq.${encodeURIComponent(clean(username))}&active=is.true&select=*`, { key: serviceKey() });
  return rows[0];
}

export const requestCode = createServerFn({ method: "POST" })
  .validator(z.object({ username: z.string().min(1).max(100) }))
  .handler(async ({ data }) => {
    const user = await findByUsername(data.username);
    // Same answer for unknown usernames, so the form does not reveal who has an account.
    if (user) {
      try {
        await sb("/auth/v1/otp", { method: "POST", body: { email: user.email, create_user: false } });
      } catch (e) {
        console.error(e);
        throw new Error("The code could not be sent. Wait a minute and try again.");
      }
    }
    return { ok: true };
  });

export const verifyCode = createServerFn({ method: "POST" })
  .validator(z.object({ username: z.string().min(1).max(100), code: z.string().regex(/^\d{6,10}$/) }))
  .handler(async ({ data }): Promise<Session> => {
    const user = await findByUsername(data.username);
    if (!user) throw new Error("That code is not right or has expired.");
    try {
      const s = await sb<Session>("/auth/v1/verify", { method: "POST", body: { type: "email", email: user.email, token: data.code } });
      return { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at };
    } catch {
      throw new Error("That code is not right or has expired.");
    }
  });

/** Throws unless the caller's token belongs to an active admin. Returns the admin's id. */
async function requireAdmin(token: string): Promise<string> {
  const me = await sb<{ id: string }>("/auth/v1/user", { token });
  const rows = await sb<Profile[]>(`/rest/v1/profiles?id=eq.${me.id}&select=*`, { key: serviceKey() });
  if (!rows[0]?.active || !rows[0].is_admin) throw new Error("Only an admin can manage users.");
  return me.id;
}

const userFields = z.object({
  token: z.string(),
  id: z.string().uuid().optional(),
  username: z.string().min(2).max(100),
  email: z.string().email(),
  role: z.string().min(1).max(60),
  is_admin: z.boolean(),
  permissions: z.array(z.enum(["overview", "enquiries", "insights", "subscribers", "work"])),
  active: z.boolean(),
});

export const saveUser = createServerFn({ method: "POST" })
  .validator(userFields)
  .handler(async ({ data }) => {
    const adminId = await requireAdmin(data.token);
    const key = serviceKey();
    const { token: _token, id, ...fields } = data;
    const profile = { ...fields, username: clean(fields.username), email: fields.email.trim().toLowerCase() };

    if (id) {
      if (id === adminId && (!profile.is_admin || !profile.active)) throw new Error("You cannot remove your own admin access.");
      await sb(`/auth/v1/admin/users/${id}`, { method: "PUT", key, body: { email: profile.email, email_confirm: true } });
      await sb(`/rest/v1/profiles?id=eq.${id}`, { method: "PATCH", key, body: profile });
    } else {
      const created = await sb<{ id: string }>("/auth/v1/admin/users", { method: "POST", key, body: { email: profile.email, email_confirm: true } });
      try {
        await sb("/rest/v1/profiles", { method: "POST", key, body: { id: created.id, ...profile } });
      } catch (e) {
        await sb(`/auth/v1/admin/users/${created.id}`, { method: "DELETE", key });
        throw e;
      }
    }
    return { ok: true };
  });

export const deleteUser = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string(), id: z.string().uuid() }))
  .handler(async ({ data }) => {
    const adminId = await requireAdmin(data.token);
    if (data.id === adminId) throw new Error("You cannot delete your own account.");
    await sb(`/auth/v1/admin/users/${data.id}`, { method: "DELETE", key: serviceKey() }); // the profile goes with it
    return { ok: true };
  });
