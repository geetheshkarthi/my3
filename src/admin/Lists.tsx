/** Enquiries and Subscribers. */
import { useState } from "react";
import { api } from "./session";
import { button, card, danger, downloadCsv, Heading, input, message, Problem, useLoad, when } from "./ui";

type Enquiry = { id: number; name: string; email: string; phone: string; company: string; service: string; budget: string; message: string; status: string; created_at: string };

const STATUSES = [["all", "All"], ["new", "New"], ["contacted", "Contacted"], ["closed", "Closed"]] as const;

export function Enquiries() {
  const [filter, setFilter] = useState<(typeof STATUSES)[number][0]>("all");
  const { data, error, setError, reload } = useLoad(() => api<Enquiry[]>("/rest/v1/enquiries?select=*&order=created_at.desc&limit=1000"));
  const change = (id: number, method: "PATCH" | "DELETE", body?: unknown) =>
    api(`/rest/v1/enquiries?id=eq.${id}`, { method, body }).then(reload, (e) => setError(message(e)));
  const shown = data?.filter((q) => filter === "all" || q.status === filter);
  return (
    <>
      <Heading title="Contact enquiries">
        <button className={button} onClick={reload}>Refresh</button>
        <button className={button} onClick={() => downloadCsv("enquiries.csv", shown ?? [])}>Download CSV</button>
      </Heading>
      <Problem text={error} />
      <div className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map(([key, label]) => (
          <button key={key} onClick={() => setFilter(key)} aria-pressed={filter === key} className={`rounded-md border px-3 py-1.5 text-xs ${filter === key ? "border-primary bg-primary text-black" : "border-white/15 text-white/70 hover:border-primary"}`}>
            {label} ({data?.filter((q) => key === "all" || q.status === key).length ?? 0})
          </button>
        ))}
      </div>
      {shown?.length === 0 && <p className="text-white/60">{filter === "all" ? "No enquiries yet." : `No ${filter} enquiries.`}</p>}
      <div className="space-y-3">
        {shown?.map((q) => (
          <div key={q.id} className={card}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-xl">{q.name}{q.company && <span className="text-white/60"> · {q.company}</span>}</p>
              <div className="flex items-center gap-2">
                <select value={q.status} onChange={(e) => change(q.id, "PATCH", { status: e.target.value })} className={input}>
                  <option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option>
                </select>
                <button className={danger} onClick={() => confirm(`Delete the enquiry from ${q.name}?`) && change(q.id, "DELETE")}>Delete</button>
              </div>
            </div>
            <p className="mt-1 text-sm"><a className="text-primary" href={`mailto:${q.email}`}>{q.email}</a> · <a className="text-primary" href={`tel:${q.phone}`}>{q.phone}</a></p>
            <p className="mt-1 text-sm text-white/60">{[q.service, q.budget, when(q.created_at)].filter(Boolean).join(" · ")}</p>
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
