/** Visitor statistics: the dashboard and the Pages, Geographic and Traffic pages. */
import { useState } from "react";
import { api } from "./session";
import { card, Heading, input, Problem, useLoad } from "./ui";

export type View = "all" | "pages" | "regions" | "referrers";
const TITLES: Record<View, string> = { all: "Dashboard", pages: "Pages & Time", regions: "Geographic", referrers: "Traffic Sources" };

type Row = { label: string; visits: number };
type Page = { path: string; visits: number; seconds: number; scroll: number | null; quick: number };
type Stats = {
  visitors: number; visits: number; avgSeconds: number; avgScroll: number | null; pages: Page[];
  referrers: Row[]; devices: Row[]; countries: Row[]; places: Row[]; hours: Row[]; daily: Row[];
};

const time = (s: number) => (s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`);
const percent = (n: number | null) => (n === null ? "–" : `${n}%`);

/** yyyy-mm-dd in local time, as date boxes want it. */
const inputDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// ---- date ranges ------------------------------------------------------------
const day = (offset = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + offset); return d; };
const month = (offset: number, months = 0) => { const d = day(); return new Date(d.getFullYear(), months + offset, 1); };
const quarter = (offset: number) => month(offset * 3, Math.floor(new Date().getMonth() / 3) * 3);
const year = (offset: number) => new Date(new Date().getFullYear() + offset, 0, 1);

const RANGES: [string, () => [Date, Date]][] = [
  ["Today", () => [day(), day(1)]],
  ["Yesterday", () => [day(-1), day()]],
  ["Last 7 Days", () => [day(-6), day(1)]],
  ["Last 30 Days", () => [day(-29), day(1)]],
  ["Last 90 Days", () => [day(-89), day(1)]],
  ["This Month", () => [month(0, new Date().getMonth()), day(1)]],
  ["Last Month", () => [month(-1, new Date().getMonth()), month(0, new Date().getMonth())]],
  ["This Quarter", () => [quarter(0), day(1)]],
  ["Last Quarter", () => [quarter(-1), quarter(0)]],
  ["This Year", () => [year(0), day(1)]],
  ["Last Year", () => [year(-1), year(0)]],
];

const pageType = (path: string) =>
  path === "/" ? "Homepage"
  : /^\/work\/./.test(path) ? "Project pages"
  : /^\/insights\/./.test(path) ? "Articles"
  : /^\/services\/./.test(path) ? "Service pages"
  : /^\/webinars\/./.test(path) ? "Webinar pages"
  : "Main pages";

// ---- readable names -----------------------------------------------------------
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
/** "IN" -> "India". Cloudflare also sends XX (unknown) and T1 (Tor network). */
function country(code: string): string {
  if (code === "T1") return "Tor network";
  if (!/^[A-Z]{2}$/.test(code) || code === "XX") return "Unknown";
  return regionNames.of(code) ?? code;
}
/** "Hyderabad, Telangana, IN" -> "Hyderabad, Telangana, India". */
const place = (label: string) => label.replace(/(^|, )([A-Z]{2}|T1)$/, (_, comma: string, code: string) => comma + country(code));
const DEVICES: Record<string, string> = { desktop: "Laptop / Desktop", mobile: "Mobile", tablet: "Tablet", Unknown: "Not recorded (older visits)" };
const named = (rows: Row[], name: (label: string) => string) => rows.map((r) => ({ ...r, label: name(r.label) }));

// ---- pieces -------------------------------------------------------------------
function Tiles({ items }: { items: [string, string | number, string?][] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {items.map(([title, value, note]) => (
        <div key={title} className={card}>
          <p className="text-xs uppercase tracking-wide text-white/50">{title}</p>
          <p className="mt-2 text-2xl font-semibold">{value}</p>
          {note && <p className="mt-1 text-xs text-white/40">{note}</p>}
        </div>
      ))}
    </div>
  );
}

function Bars({ title, rows }: { title: string; rows: { label: string; value: number; note: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className={card}>
      <h3 className="mb-3 text-sm font-semibold tracking-normal">{title}</h3>
      {rows.length === 0 && <p className="text-sm text-white/50">Nothing recorded in these dates.</p>}
      {rows.map((r) => (
        <div key={r.label} className="mb-2.5">
          <div className="flex justify-between gap-3 text-sm"><span className="truncate">{r.label}</span><span className="shrink-0 text-white/50">{r.note}</span></div>
          <div className="mt-1 h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-primary" style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

const counted = (rows: Row[]) => rows.map((r) => ({ label: r.label, value: r.visits, note: `${r.visits} visits` }));

function Pages({ data }: { data: Stats }) {
  // group the pages by kind, weighting each page's scroll depth by its visits
  const types = new Map<string, { visits: number; seconds: number; scroll: number; scrolled: number }>();
  for (const p of data.pages) {
    const t = types.get(pageType(p.path)) ?? { visits: 0, seconds: 0, scroll: 0, scrolled: 0 };
    t.visits += p.visits;
    t.seconds += p.seconds;
    if (p.scroll !== null) { t.scroll += p.scroll * p.visits; t.scrolled += p.visits; }
    types.set(pageType(p.path), t);
  }
  const rows = [...types].map(([label, t]) => ({ label, ...t, avg: Math.round(t.seconds / t.visits) }));
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <Bars title="Where visitors spend the most time (total)" rows={[...rows].sort((a, b) => b.seconds - a.seconds).map((r) => ({ label: r.label, value: r.seconds, note: `${time(r.seconds)} · ${r.visits} visits` }))} />
        <Bars title="Average time per visit" rows={[...rows].sort((a, b) => b.avg - a.avg).map((r) => ({ label: r.label, value: r.avg, note: `${time(r.avg)} · scroll ${percent(r.scrolled ? Math.round(r.scroll / r.scrolled) : null)}` }))} />
      </div>
      <div className={`overflow-x-auto ${card}`}>
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-white/50">
              {["Page", "Type", "Visits", "Avg time", "Avg scroll", "Left within 10s"].map((h, i) => <th key={h} className={`border-b border-white/10 py-2 font-medium ${i > 1 ? "text-right" : ""}`}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.pages.map((p) => (
              <tr key={p.path} className="border-b border-white/5">
                <td className="py-2 pr-3">{p.path}</td>
                <td className="pr-3 text-white/50">{pageType(p.path)}</td>
                <td className="text-right">{p.visits}</td>
                <td className="text-right">{time(Math.round(p.seconds / p.visits))}</td>
                <td className="text-right">{percent(p.scroll)}</td>
                <td className="text-right">{p.quick} ({Math.round((p.quick / p.visits) * 100)}%)</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.pages.length === 0 && <p className="py-3 text-sm text-white/50">Nothing recorded in these dates.</p>}
      </div>
    </>
  );
}

export function Overview({ view = "all" }: { view?: View }) {
  const [range, setRange] = useState("Last 30 Days");
  const [custom, setCustom] = useState(() => ({ from: inputDate(day(-30)), to: inputDate(day()) }));
  const [since, until] = range === "Custom"
    ? [custom.from ? new Date(`${custom.from}T00:00`) : day(-29), custom.to ? new Date(new Date(`${custom.to}T00:00`).getTime() + 86_400_000) : day(1)]
    : RANGES.find(([name]) => name === range)![1]();
  const { data, error } = useLoad(
    () => api<Stats>("/rest/v1/rpc/visit_stats", { method: "POST", body: { since: since.toISOString(), until: until.toISOString() } }),
    [since.getTime(), until.getTime()],
  );

  return (
    <>
      <Heading title={TITLES[view]} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {[...RANGES.map(([name]) => name), "Custom"].map((name) => (
          <button key={name} onClick={() => setRange(name)} aria-pressed={range === name} className={`rounded-md border px-3 py-1.5 text-xs ${range === name ? "border-primary bg-primary text-black" : "border-white/15 text-white/70 hover:border-primary"}`}>{name}</button>
        ))}
        {range === "Custom" && (
          <div className="flex w-full flex-wrap items-center gap-2 text-sm">
            <input type="date" aria-label="From" value={custom.from} max={custom.to} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className={`!w-auto ${input}`} />
            <span className="text-white/50">to</span>
            <input type="date" aria-label="To" value={custom.to} min={custom.from} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className={`!w-auto ${input}`} />
          </div>
        )}
      </div>
      <Problem text={error.includes("visit_stats") ? "One database step is missing: run backend/update-analytics.sql in Supabase > SQL Editor." : error} />
      {data && (
        <div className="space-y-4">
          {view === "all" && <Tiles items={[["Visitors", data.visitors], ["Page visits", data.visits], ["Pages per visitor", data.visitors ? (data.visits / data.visitors).toFixed(1) : 0], ["Avg time per page", time(data.avgSeconds)], ["Avg scroll depth", percent(data.avgScroll), "How far down the page"]]} />}
          {view === "pages" && (
            <>
              <Tiles items={[["Page visits", data.visits], ["Avg time per page", time(data.avgSeconds)], ["Avg scroll depth", percent(data.avgScroll), "How far down the page"]]} />
              <Pages data={data} />
            </>
          )}
          {view !== "pages" && (
            <div className="grid gap-4 lg:grid-cols-2">
              {view !== "regions" && <Bars title="Where visitors come from" rows={counted(data.referrers)} />}
              {view !== "regions" && <Bars title="Devices" rows={counted(named(data.devices, (d) => DEVICES[d] ?? d))} />}
              {view !== "referrers" && <Bars title="Countries" rows={counted(named(data.countries, country))} />}
              {view === "regions" && <Bars title="Cities and regions" rows={counted(named(data.places, place))} />}
              {view !== "regions" && <Bars title="Busiest hours (India time)" rows={counted(data.hours)} />}
            </div>
          )}
          {view === "all" && <Bars title="Visits per day" rows={counted(data.daily)} />}
        </div>
      )}
    </>
  );
}
