/** The left menu: collapsible groups of pages, each group with an icon. */
import { useState } from "react";
import { BarChart3, ChevronDown, FileText, FolderKanban, Inbox, LayoutGrid, LogOut, Menu, Shield, type LucideIcon } from "lucide-react";

export type Item = { key: string; label: string };
export type Group = { title?: string; icon: LucideIcon; items: Item[] };

export const ICONS = { dashboard: LayoutGrid, analytics: BarChart3, inbox: Inbox, content: FileText, work: FolderKanban, admin: Shield };

type Props = { groups: Group[]; current: string; onPick: (key: string) => void; onSignOut: () => void; user: string };

export function Sidebar({ groups, current, onPick, onSignOut, user }: Props) {
  const [closed, setClosed] = useState<string[]>([]);
  const [open, setOpen] = useState(false); // the whole menu, on phones
  const toggle = (t: string) => setClosed((c) => (c.includes(t) ? c.filter((x) => x !== t) : [...c, t]));
  const pick = (key: string) => { onPick(key); setOpen(false); };

  return (
    <aside className="border-b border-white/10 bg-[#111114] md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-b-0 md:border-r">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <img src="/logo-mark.png" alt="" className="h-6 w-auto" />
            <span className="text-lg font-bold uppercase tracking-[0.12em] text-white">My3 Digital</span>
          </div>
          <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-white/40">Admin console</p>
        </div>
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu" className="rounded-md p-2 text-white/50 hover:bg-white/10 md:hidden"><Menu size={20} /></button>
      </div>

      <nav className={`${open ? "block" : "hidden"} flex-1 overflow-y-auto px-3 py-3 md:block`} data-lenis-prevent>
        {groups.map((g) =>
          !g.title ? (
            g.items.map((i) => (
              <button key={i.key} onClick={() => pick(i.key)} aria-current={current === i.key ? "page" : undefined} className={`mb-2 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium ${current === i.key ? "bg-primary/15 text-primary" : "text-white/70 hover:bg-white/5"}`}>
                <g.icon size={16} /> {i.label}
              </button>
            ))
          ) : (
            <div key={g.title} className="mb-2">
              <button onClick={() => toggle(g.title!)} aria-expanded={!closed.includes(g.title)} className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-white/40 hover:text-white/70">
                <g.icon size={15} />
                <span className="flex-1">{g.title}</span>
                <ChevronDown size={14} className={`transition-transform ${closed.includes(g.title) ? "-rotate-90" : ""}`} />
              </button>
              {!closed.includes(g.title) && (
                <div className="ml-[19px] border-l border-white/10 pl-3">
                  {g.items.map((i) => (
                    <button key={i.key} onClick={() => pick(i.key)} aria-current={current === i.key ? "page" : undefined} className={`block w-full rounded-md px-3 py-1.5 text-left text-sm ${current === i.key ? "bg-primary/15 font-medium text-primary" : "text-white/70 hover:bg-white/5"}`}>
                      {i.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ),
        )}
      </nav>

      <div className={`${open ? "block" : "hidden"} border-t border-white/10 px-5 py-3 md:block`}>
        <p className="truncate text-xs text-white/50">{user}</p>
        <button onClick={onSignOut} className="mt-1 flex items-center gap-2 text-sm text-white/70 hover:text-primary"><LogOut size={14} /> Sign out</button>
      </div>
    </aside>
  );
}
