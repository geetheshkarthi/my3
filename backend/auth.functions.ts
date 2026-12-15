/**
 * Server functions: they run only on the server, where the service role key lives.
 * User management (admins only). Signing in is done with Google, see src/admin/session.ts.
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
      // A Google sign-in stays linked to the account it was added with, so the email is fixed.
      const [before] = await sb<Profile[]>(`/rest/v1/profiles?id=eq.${id}&select=email`, { key });
      if (before?.email !== profile.email) throw new Error("To change the email, delete this user and add them again.");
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
