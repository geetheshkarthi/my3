/** Enquiries and Subscribers. */
import { useState } from "react";
import { CheckCircle2, Clock, Eye, Mail, Sparkles } from "lucide-react";
import { api } from "./session";
import { button, card, danger, downloadCsv, Heading, input, message, Problem, useLoad, when } from "./ui";

type Enquiry = { id: number; name: string; email: string; phone: string; company: string; service: string; budget: string; message: string; status: string; created_at: string };

const STATUSES = [["all", "All"], ["new", "New"], ["contacted", "Contacted"], ["closed", "Closed"]] as const;
const BADGES: Record<string, { label: string; icon: typeof Clock; style: string }> = {
  new: { label: "New", icon: Sparkles, style: "bg-primary/15 text-primary" },
  contacted: { label: "Contacted", icon: Clock, style: "bg-amber-400/15 text-amber-300" },
  closed: { label: "Closed", icon: CheckCircle2, style: "bg-white/10 text-white/60" },
};

const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
/** wa.me wants digits with the country code; a bare 10-digit number is taken to be Indian. */
const whatsapp = (phone: string) => { const d = phone.replace(/\D/g, ""); return d.length === 10 ? `91${d}` : d; };
const reply = (q: Enquiry) => `mailto:${q.email}?subject=${encodeURIComponent("Your enquiry to My3 Digital")}&body=${encodeURIComponent(`Hi ${q.name},\n\nThank you for getting in touch.\n\n`)}`;

function Column({ title, value, note, className = "" }: { title: string; value: string; note?: string; className?: string }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <p className="text-[11px] uppercase tracking-[0.16em] text-white/45">{title}</p>
      <p className="mt-1 break-all text-[15px]">{value || "Not given"}</p>
      {note !== undefined && <p className="break-all text-sm text-white/50">{note}</p>}
    </div>
  );
}

export function Enquiries() {
  const [filter, setFilter] = useState<(typeof STATUSES)[number][0]>("all");
  const [open, setOpen] = useState<number | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const { data, error, setError, reload } = useLoad(() => api<Enquiry[]>("/rest/v1/enquiries?select=*&order=created_at.desc&limit=1000"));
  const change = (ids: number[], method: "PATCH" | "DELETE", body?: unknown) =>
    api(`/rest/v1/enquiries?id=in.(${ids.join(",")})`, { method, body }).then(() => { setPicked([]); return reload(); }, (e) => setError(message(e)));

  const shown = data?.filter((q) => filter === "all" || q.status === filter) ?? [];
  const selected = shown.filter((q) => picked.includes(q.id)).map((q) => q.id);
  return (
    <>
      <Heading title="Contact enquiries">
        <button className={button} onClick={reload}>Refresh</button>
        <button className={button} onClick={() => downloadCsv("enquiries.csv", selected.length ? shown.filter((q) => selected.includes(q.id)) : shown)}>Download CSV</button>
      </Heading>
      <Problem text={error} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {STATUSES.map(([key, label]) => (
          <button key={key} onClick={() => { setFilter(key); setPicked([]); }} aria-pressed={filter === key} className={`rounded-md border px-3 py-1.5 text-xs ${filter === key ? "border-primary bg-primary text-black" : "border-white/15 text-white/70 hover:border-primary"}`}>
            {label} ({data?.filter((q) => key === "all" || q.status === key).length ?? 0})
          </button>
        ))}
      </div>
      {shown.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 text-sm text-white/60">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="h-4 w-4 accent-primary" checked={selected.length === shown.length} onChange={(e) => setPicked(e.target.checked ? shown.map((q) => q.id) : [])} />
            {selected.length ? `${selected.length} selected` : "Select all"}
          </label>
          {selected.length > 0 && (
            <>
              <button className={button} onClick={() => change(selected, "PATCH", { status: "contacted" })}>Mark contacted</button>
              <button className={button} onClick={() => change(selected, "PATCH", { status: "closed" })}>Mark closed</button>
              <button className={danger} onClick={() => confirm(`Delete ${selected.length} enquiries for good?`) && change(selected, "DELETE")}>Delete</button>
            </>
          )}
        </div>
      )}
      {data && shown.length === 0 && <p className="text-white/60">{filter === "all" ? "No enquiries yet." : `No ${filter} enquiries.`}</p>}
      <div className="space-y-4">
        {shown.map((q) => {
          const badge = BADGES[q.status] ?? BADGES["new"]!;
          const Icon = badge.icon;
          return (
            <article key={q.id} className={card}>
              <div className="flex flex-wrap items-center gap-4">
                <input type="checkbox" className="h-4 w-4 accent-primary" aria-label={`Select ${q.name}`} checked={picked.includes(q.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, q.id] : picked.filter((x) => x !== q.id))} />
                <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-black">{q.name.trim().charAt(0).toUpperCase()}</span>
                <div className="min-w-[160px] flex-1">
                  <p className="text-lg font-medium">{q.name}</p>
                  <p className="text-sm text-white/50">Enquired on {date(q.created_at)}</p>
                </div>
                <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm ${badge.style}`}><Icon size={14} /> {badge.label}</span>
                <div className="flex gap-2">
                  <button className={`flex items-center gap-2 ${button}`} aria-expanded={open === q.id} onClick={() => setOpen(open === q.id ? null : q.id)}><Eye size={15} /> {open === q.id ? "Hide Details" : "View Details"}</button>
                  <a className={`flex items-center gap-2 ${button}`} href={reply(q)}><Mail size={15} /> Message</a>
                </div>
              </div>
              <div className="mt-4 grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-2 lg:grid-cols-[2fr_1.3fr_1.3fr_1.2fr_1fr]">
                <Column title="Contact" value={q.email} note={q.phone || "No phone"} />
                <Column title="Company" value={q.company} />
                <Column title="Looking for" value={q.service} />
                <Column title="Budget" value={q.budget} />
                <Column title="Received" value={date(q.created_at)} note={clock(q.created_at)} className="lg:text-right" />
              </div>
              {open === q.id && (
                <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-white/45">Their message</p>
                    <p className="mt-1 whitespace-pre-wrap break-words">{q.message || "No message was written."}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-2 text-sm text-white/60">Status
                      <select value={q.status} onChange={(e) => change([q.id], "PATCH", { status: e.target.value })} className={`!w-auto ${input}`}>
                        <option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option>
                      </select>
                    </label>
                    {q.phone && <a className={button} href={`tel:${q.phone}`}>Call</a>}
                    {q.phone && <a className={button} href={`https://wa.me/${whatsapp(q.phone)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
                    <button className={danger} onClick={() => confirm(`Delete the enquiry from ${q.name}?`) && change([q.id], "DELETE")}>Delete</button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}

export function Subscribers() {
  const { data, error, setError, reload } = useLoad(() => api<{ id: number; email: string; created_at: string }[]>("/rest/v1/subscribers?select=*&order=created_at.desc&limit=1000"));
  return (
    <>
      <Heading title={`Subscribers${data ? ` (${data.length})` : ""}`}>
        <button className={button} onClick={reload}>Refresh</button>
        <button className={button} onClick={() => downloadCsv("subscribers.csv", data ?? [])}>Download CSV</button>
      </Heading>
      <Problem text={error} />
      {data?.length === 0 && <p className="text-white/60">No subscribers yet.</p>}
      {data?.map((s) => (
        <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 py-2 text-sm">
          <span>{s.email}</span>
          <span className="flex items-center gap-3 text-white/60">{when(s.created_at)}
            <button className={danger} onClick={() => confirm(`Remove ${s.email}?`) && api(`/rest/v1/subscribers?id=eq.${s.id}`, { method: "DELETE" }).then(reload, (e) => setError(message(e)))}>Remove</button>
          </span>
        </div>
      ))}
    </>
  );
}
