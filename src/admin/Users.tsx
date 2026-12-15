/** Admins create people, give them a role and choose what their dashboard shows. */
import { useState, type FormEvent } from "react";
import { deleteUser, saveUser, type Profile } from "../../backend/auth.functions";
import { api, token } from "./session";
import { button, card, danger, Heading, input, message, primary, Problem, useLoad } from "./ui";

export const SECTIONS = [["overview", "Overview"], ["enquiries", "Enquiries"], ["insights", "Insights content"], ["subscribers", "Subscribers"], ["work", "Our Work"]] as const;
type Section = (typeof SECTIONS)[number][0];
type Draft = Omit<Profile, "id"> & { id?: string };

const blank: Draft = { username: "", email: "", role: "Staff", is_admin: false, permissions: ["overview"], active: true };

export function Users({ meId }: { meId: string }) {
  const { data, error, setError, reload } = useLoad(() => api<Profile[]>("/rest/v1/profiles?select=*&order=created_at.asc"));
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (change: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...change } : d));

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    setError("");
    try {
      const { id, username, email, role, is_admin, permissions, active } = draft;
      await saveUser({ data: { token: await token(), ...(id ? { id } : {}), username, email, role, is_admin, permissions: permissions as Section[], active } });
      setDraft(null);
      await reload();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(u: Profile) {
    if (!confirm(`Delete the user "${u.username}"?`)) return;
    try {
      await deleteUser({ data: { token: await token(), id: u.id } });
      await reload();
    } catch (e) {
      setError(message(e));
    }
  }

  return (
    <>
      <Heading title="User management">{!draft && <button className={primary} onClick={() => setDraft(blank)}>Add user</button>}</Heading>
      <Problem text={error} />
      {draft && (
        <form onSubmit={save} className={`mb-6 grid gap-3 sm:grid-cols-2 ${card}`}>
          <label className="text-sm">Username *<input required minLength={2} value={draft.username} onChange={(e) => set({ username: e.target.value })} className={`${input} mt-1`} /></label>
          <label className="text-sm">Google account email *<input required type="email" disabled={!!draft.id} value={draft.email} onChange={(e) => set({ email: e.target.value })} className={`${input} mt-1`} /></label>
          <label className="text-sm">Role *<input required value={draft.role} onChange={(e) => set({ role: e.target.value })} className={`${input} mt-1`} /></label>
          <div className="space-y-1 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={draft.is_admin} onChange={(e) => set({ is_admin: e.target.checked })} /> Full admin (everything, including users)</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={draft.active} onChange={(e) => set({ active: e.target.checked })} /> Allowed to sign in</label>
          </div>
          <fieldset disabled={draft.is_admin} className="flex flex-wrap gap-4 text-sm disabled:opacity-40 sm:col-span-2">
            <legend className="mb-2 text-slate-600">What their dashboard shows</legend>
            {SECTIONS.map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <input type="checkbox" checked={draft.permissions.includes(key)} onChange={(e) => set({ permissions: e.target.checked ? [...draft.permissions, key] : draft.permissions.filter((p) => p !== key) })} /> {label}
              </label>
            ))}
          </fieldset>
          <div className="flex gap-2 sm:col-span-2">
            <button disabled={busy} className={primary}>{busy ? "Saving…" : "Save user"}</button>
            <button type="button" className={button} onClick={() => setDraft(null)}>Cancel</button>
          </div>
        </form>
      )}
      <div className="space-y-2">
        {data?.map((u) => (
          <div key={u.id} className={`flex flex-wrap items-center gap-3 ${card}`}>
            <div className="min-w-[200px] flex-1">
              <p className="font-medium">{u.username} <span className="text-sm text-slate-500">· {u.role}{!u.active && " · blocked"}</span></p>
              <p className="text-xs text-slate-500">{u.email} · {u.is_admin ? "Everything" : SECTIONS.filter(([k]) => u.permissions.includes(k)).map(([, l]) => l).join(", ") || "Nothing yet"}</p>
            </div>
            <button className={button} onClick={() => setDraft(u)}>Edit</button>
            {u.id !== meId && <button className={danger} onClick={() => remove(u)}>Delete</button>}
          </div>
        ))}
      </div>
    </>
  );
}
