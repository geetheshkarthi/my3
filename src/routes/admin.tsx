import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { InsightsContent, WorkContent } from "@/admin/Content";
import { Overview } from "@/admin/Analytics";
import { Enquiries, Subscribers } from "@/admin/Lists";
import { Login } from "@/admin/Login";
import { ICONS, Sidebar, type Group } from "@/admin/Sidebar";
import { api, finishGoogleSignIn, getSession, setSession } from "@/admin/session";
import { card, message } from "@/admin/ui";
import { Users } from "@/admin/Users";
import type { Profile } from "../../backend/auth.functions";
import { configured } from "../../backend/supabase";

export const Route = createFileRoute("/admin")({
  ssr: false, // the session lives in the browser
  head: () => ({ meta: [{ title: "Admin | My3 Digital" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Admin,
});

/** `need` is the permission a page requires; "users" is for full admins only. */
type Page = { key: string; label: string; need: string; view: (me: Profile) => ReactNode };
type Section = { title?: string; icon: Group["icon"]; pages: Page[] };

const menu: Section[] = [
  { icon: ICONS.dashboard, pages: [{ key: "overview", label: "Dashboard", need: "overview", view: () => <Overview /> }] },
  { title: "Analytics", icon: ICONS.analytics, pages: [
    { key: "pages", label: "Pages & Time", need: "overview", view: () => <Overview view="pages" /> },
    { key: "regions", label: "Geographic", need: "overview", view: () => <Overview view="regions" /> },
    { key: "referrers", label: "Traffic Sources", need: "overview", view: () => <Overview view="referrers" /> },
  ] },
  { title: "Inbox", icon: ICONS.inbox, pages: [{ key: "enquiries", label: "Contact Enquiries", need: "enquiries", view: () => <Enquiries /> }] },
  { title: "Insights", icon: ICONS.content, pages: [
    { key: "insights", label: "Content", need: "insights", view: () => <InsightsContent /> },
    { key: "subscribers", label: "Subscribers", need: "subscribers", view: () => <Subscribers /> },
  ] },
  { title: "Our Work", icon: ICONS.work, pages: [{ key: "work", label: "Projects", need: "work", view: () => <WorkContent /> }] },
  { title: "Administration", icon: ICONS.admin, pages: [{ key: "users", label: "User Management", need: "users", view: (me) => <Users meId={me.id} /> }] },
];

/** Dark theme for the panel, whatever the website around it uses. */
const theme = "min-h-screen bg-[#0a0a0c] text-white [--foreground:#fff] [color-scheme:dark]";

function Notice({ children }: { children: ReactNode }) {
  return <div className={`flex items-center justify-center px-4 ${theme}`}><div className={`max-w-md text-sm ${card}`}>{children}</div></div>;
}

function Admin() {
  const [me, setMe] = useState<Profile | null | undefined>(undefined); // undefined while checking
  const [tab, setTab] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!configured) return setMe(null);
    try {
      await finishGoogleSignIn();
      if (!getSession()) return setMe(null);
      const user = await api<{ id: string }>("/auth/v1/user");
      const rows = await api<Profile[]>(`/rest/v1/profiles?id=eq.${user.id}&select=*`);
      if (!rows[0]?.active) throw new Error("That Google account has not been added. Ask an admin.");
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
  if (me === null) return <div className={theme}><Login problem={error} /></div>;

  const allowed = menu
    .map((s) => ({ ...s, pages: s.pages.filter((p) => me.is_admin || (p.need !== "users" && me.permissions.includes(p.need))) }))
    .filter((s) => s.pages.length);
  const pages = allowed.flatMap((s) => s.pages);
  const current = pages.find((p) => p.key === tab) ?? pages[0];
  const groups: Group[] = allowed.map((s) => ({ ...(s.title ? { title: s.title } : {}), icon: s.icon, items: s.pages }));

  return (
    <div className={`md:grid md:grid-cols-[250px_1fr] ${theme}`}>
      <Sidebar groups={groups} current={current?.key ?? ""} onPick={setTab} onSignOut={() => { setSession(null); setError(""); setMe(null); }} user={`${me.username} · ${me.role}`} />
      <main className="min-w-0 p-4 md:p-8">
        {current ? <div key={current.key}>{current.view(me)}</div> : <p className="text-white/60">Nothing has been shared with your account yet. Ask an admin.</p>}
      </main>
    </div>
  );
}
