/** Overview (visitor statistics), Enquiries and Subscribers. */
import { useState } from "react";
import { api } from "./session";
import { button, card, danger, downloadCsv, Heading, input, message, Problem, useLoad, when } from "./ui";

type Row = { label: string; views: number; seconds?: number };
type Stats = { visitors: number; views: number; avgSeconds: number; pages: Row[]; regions: Row[]; referrers: Row[]; daily: Row[] };

const time = (s: number) => (s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`);

function Bars({ title, rows, value, note }: { title: string; rows: Row[]; value: (r: Row) => number; note: (r: Row) => string }) {
  const max = Math.max(1, ...rows.map(value));
  return (
    <div className={card}>
      <h3 className="mb-3 font-semibold tracking-normal text-lg">{title}</h3>
      {rows.length === 0 && <p className="text-sm text-slate-500">No visits recorded yet.</p>}
      {rows.map((r) => (
        <div key={r.label} className="mb-2">
          <div className="flex justify-between gap-3 text-sm"><span className="truncate">{r.label}</span><span className="shrink-0 text-slate-500">{note(r)}</span></div>
          <div className="mt-1 h-1.5 rounded bg-slate-100"><div className="h-full rounded bg-indigo-600" style={{ width: `${(value(r) / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

export type View = "all" | "pages" | "regions" | "referrers";
const TITLES: Record<View, string> = { all: "Dashboard", pages: "Pages & Time", regions: "Geographic", referrers: "Traffic Sources" };

export function Overview({ view = "all" }: { view?: View }) {
  const [days, setDays] = useState(30);
  const { data, error } = useLoad(() => api<Stats>("/rest/v1/rpc/overview_stats", { method: "POST", body: { days } }), [days]);
  return (
    <>
      <Heading title={TITLES[view]}>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} className={input}>
          {[1, 7, 30, 90, 365].map((d) => <option key={d} value={d}>{d === 1 ? "Last 24 hours" : `Last ${d} days`}</option>)}
        </select>
      </Heading>
      <Problem text={error} />
      {data && (
        <div className="space-y-4">
          {view === "all" && <div className="grid gap-4 sm:grid-cols-3">
            {[["Visitors", data.visitors], ["Page views", data.views], ["Average time on a page", time(data.avgSeconds)]].map(([t, v]) => (
              <div key={t} className={card}><p className="text-sm text-slate-500">{t}</p><p className="mt-1 font-semibold tracking-normal text-4xl">{v}</p></div>
            ))}
          </div>}
          <div className={`grid gap-4 ${view === "all" ? "lg:grid-cols-2" : ""}`}>
            {(view === "all" || view === "pages") && <Bars title="Where they spend time" rows={data.pages} value={(r) => r.seconds ?? 0} note={(r) => `${time(r.seconds ?? 0)} · ${r.views} views`} />}
            {(view === "all" || view === "regions") && <Bars title="Where they visit from" rows={data.regions} value={(r) => r.views} note={(r) => `${r.views} visitors`} />}
            {(view === "all" || view === "referrers") && <Bars title="How they found you" rows={data.referrers} value={(r) => r.views} note={(r) => `${r.views} visitors`} />}
            {view === "all" && <Bars title="Visitors per day" rows={data.daily} value={(r) => r.views} note={(r) => String(r.views)} />}
          </div>
        </div>
      )}
    </>
  );
}

type Enquiry = { id: number; name: string; email: string; phone: string; company: string; service: string; budget: string; message: string; status: string; created_at: string };

export function Enquiries() {
  const { data, error, setError, reload } = useLoad(() => api<Enquiry[]>("/rest/v1/enquiries?select=*&order=created_at.desc&limit=1000"));
  const change = (id: number, method: "PATCH" | "DELETE", body?: unknown) =>
    api(`/rest/v1/enquiries?id=eq.${id}`, { method, body }).then(reload, (e) => setError(message(e)));
  return (
    <>
      <Heading title="Contact enquiries">
        <button className={button} onClick={reload}>Refresh</button>
        <button className={button} onClick={() => downloadCsv("enquiries.csv", data ?? [])}>Download CSV</button>
      </Heading>
      <Problem text={error} />
      {data?.length === 0 && <p className="text-slate-500">No enquiries yet.</p>}
      <div className="space-y-3">
        {data?.map((q) => (
          <div key={q.id} className={card}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold tracking-normal text-xl">{q.name}{q.company && <span className="text-slate-500"> · {q.company}</span>}</p>
              <div className="flex items-center gap-2">
                <select value={q.status} onChange={(e) => change(q.id, "PATCH", { status: e.target.value })} className={input}>
                  <option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option>
                </select>
                <button className={danger} onClick={() => confirm(`Delete the enquiry from ${q.name}?`) && change(q.id, "DELETE")}>Delete</button>
              </div>
            </div>
            <p className="mt-1 text-sm"><a className="text-indigo-600" href={`mailto:${q.email}`}>{q.email}</a> · <a className="text-indigo-600" href={`tel:${q.phone}`}>{q.phone}</a></p>
            <p className="mt-1 text-sm text-slate-500">{[q.service, q.budget, when(q.created_at)].filter(Boolean).join(" · ")}</p>
            {q.message && <p className="mt-2 whitespace-pre-wrap text-sm">{q.message}</p>}
          </div>
        ))}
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
      {data?.length === 0 && <p className="text-slate-500">No subscribers yet.</p>}
      {data?.map((s) => (
        <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 py-2 text-sm">
          <span>{s.email}</span>
          <span className="flex items-center gap-3 text-slate-500">{when(s.created_at)}
            <button className={danger} onClick={() => confirm(`Remove ${s.email}?`) && api(`/rest/v1/subscribers?id=eq.${s.id}`, { method: "DELETE" }).then(reload, (e) => setError(message(e)))}>Remove</button>
          </span>
        </div>
      ))}
    </>
  );
}
