import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { InsightsContent, WorkContent } from "@/admin/Content";
import { Enquiries, Overview, Subscribers } from "@/admin/Lists";
import { Login } from "@/admin/Login";
import { api, getSession, setSession } from "@/admin/session";
import { button, card, message } from "@/admin/ui";
import { Users } from "@/admin/Users";
import type { Profile } from "../../backend/auth.functions";
import { configured } from "../../backend/supabase";

export const Route = createFileRoute("/admin")({
  ssr: false, // the session lives in the browser
  head: () => ({ meta: [{ title: "Admin | My3 Digital" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Admin,
});

type Tab = { key: string; label: string; group?: string; view: (me: Profile) => ReactNode };

const tabs: Tab[] = [
  { key: "overview", label: "Overview", view: () => <Overview /> },
  { key: "enquiries", label: "Enquiries", view: () => <Enquiries /> },
  { key: "insights", label: "Content", group: "Insights", view: () => <InsightsContent /> },
  { key: "subscribers", label: "Subscribers", group: "Insights", view: () => <Subscribers /> },
  { key: "work", label: "Our Work", view: () => <WorkContent /> },
  { key: "users", label: "User management", view: (me) => <Users meId={me.id} /> },
];

function Notice({ children }: { children: ReactNode }) {
  return <div className="flex min-h-screen items-center justify-center bg-background px-4 text-white"><div className={`max-w-md text-sm ${card}`}>{children}</div></div>;
}

function Admin() {
  const [me, setMe] = useState<Profile | null | undefined>(undefined); // undefined while checking
  const [tab, setTab] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!configured || !getSession()) return setMe(null);
    try {
      const user = await api<{ id: string }>("/auth/v1/user");
      const rows = await api<Profile[]>(`/rest/v1/profiles?id=eq.${user.id}&select=*`);
      if (!rows[0]?.active) throw new Error("This account is not allowed to sign in.");
      setMe(rows[0]);
    } catch (e) {
      setSession(null);
      setError(message(e));
      setMe(null);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (!configured) return <Notice>The admin panel is not connected to a database yet. Follow backend/README.md.</Notice>;
  if (me === undefined) return <Notice>Loading…</Notice>;
  if (me === null) return <div className="min-h-screen bg-background text-white">{error && <p className="p-4 text-center text-sm text-red-300">{error}</p>}<Login onDone={() => { setError(""); setMe(undefined); void load(); }} /></div>;

  const allowed = tabs.filter((t) => me.is_admin || (t.key !== "users" && me.permissions.includes(t.key)));
  const current = allowed.find((t) => t.key === tab) ?? allowed[0];

  return (
    <div className="min-h-screen bg-background text-white md:grid md:grid-cols-[230px_1fr]">
      <aside className="border-b border-white/10 p-4 md:min-h-screen md:border-b-0 md:border-r">
        <p className="font-display text-xl">My3 Admin</p>
        <p className="mb-4 text-xs text-white/50">{me.username} · {me.role}</p>
        <nav className="flex flex-wrap gap-1 md:flex-col">
          {allowed.map((t, i) => (
            <span key={t.key} className="contents">
              {t.group && allowed[i - 1]?.group !== t.group && <span className="hidden px-3 pt-2 text-xs uppercase text-white/40 md:block">{t.group}</span>}
              <button onClick={() => setTab(t.key)} aria-current={current?.key === t.key ? "page" : undefined} className={`rounded-lg px-3 py-2 text-left text-sm ${t.group ? "md:pl-6" : ""} ${current?.key === t.key ? "bg-primary text-black" : "hover:bg-white/10"}`}>{t.label}</button>
            </span>
          ))}
        </nav>
        <button className={`mt-4 ${button}`} onClick={() => { setSession(null); setMe(null); }}>Sign out</button>
      </aside>
      <main className="min-w-0 p-4 md:p-8">
        {current ? <div key={current.key}>{current.view(me)}</div> : <p className="text-white/60">Nothing has been shared with your account yet. Ask an admin.</p>}
      </main>
    </div>
  );
}
