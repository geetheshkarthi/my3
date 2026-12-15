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
    <aside className="border-b border-slate-200 bg-white md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-b-0 md:border-r">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <img src="/logo-mark.png" alt="" className="h-6 w-auto" />
            <span className="text-lg font-bold uppercase tracking-[0.12em] text-slate-900">My3 Digital</span>
          </div>
          <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-slate-400">Admin console</p>
        </div>
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu" className="rounded-md p-2 text-slate-500 hover:bg-slate-100 md:hidden"><Menu size={20} /></button>
      </div>

      <nav className={`${open ? "block" : "hidden"} flex-1 overflow-y-auto px-3 py-3 md:block`} data-lenis-prevent>
        {groups.map((g) =>
          !g.title ? (
            g.items.map((i) => (
              <button key={i.key} onClick={() => pick(i.key)} aria-current={current === i.key ? "page" : undefined} className={`mb-2 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium ${current === i.key ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"}`}>
                <g.icon size={16} /> {i.label}
              </button>
            ))
          ) : (
            <div key={g.title} className="mb-2">
              <button onClick={() => toggle(g.title!)} aria-expanded={!closed.includes(g.title)} className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400 hover:text-slate-600">
                <g.icon size={15} />
                <span className="flex-1">{g.title}</span>
                <ChevronDown size={14} className={`transition-transform ${closed.includes(g.title) ? "-rotate-90" : ""}`} />
              </button>
              {!closed.includes(g.title) && (
                <div className="ml-[19px] border-l border-slate-200 pl-3">
                  {g.items.map((i) => (
                    <button key={i.key} onClick={() => pick(i.key)} aria-current={current === i.key ? "page" : undefined} className={`block w-full rounded-md px-3 py-1.5 text-left text-sm ${current === i.key ? "bg-indigo-50 font-medium text-indigo-700" : "text-slate-600 hover:bg-slate-50"}`}>
                      {i.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ),
        )}
      </nav>

      <div className={`${open ? "block" : "hidden"} border-t border-slate-200 px-5 py-3 md:block`}>
        <p className="truncate text-xs text-slate-500">{user}</p>
        <button onClick={onSignOut} className="mt-1 flex items-center gap-2 text-sm text-slate-600 hover:text-indigo-700"><LogOut size={14} /> Sign out</button>
      </div>
    </aside>
  );
}
