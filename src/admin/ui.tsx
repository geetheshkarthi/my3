/** Small shared pieces of the admin panel. */
import { useCallback, useEffect, useState, type ReactNode } from "react";

export const input = "w-full rounded-lg border border-white/20 bg-[#121214] px-3 py-2 text-sm text-white placeholder:text-white/40 outline-none focus:border-primary";
export const button = "rounded-lg border border-white/20 px-3 py-2 text-sm text-white hover:border-primary disabled:opacity-40";
export const primary = "rounded-lg bg-primary px-4 py-2 text-sm font-medium text-black hover:opacity-90 disabled:opacity-40";
export const danger = "rounded-lg border border-red-400/40 px-3 py-2 text-sm text-red-300 hover:border-red-400";
export const card = "rounded-xl border border-white/10 bg-white/[0.03] p-4";

export const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Loads data when a section opens, and again on reload(). */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(() => load().then((d) => { setData(d); setError(""); }, (e) => setError(message(e))), deps);
  useEffect(() => { void reload(); }, [reload]);
  return { data, error, setError, reload };
}

export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-display text-3xl">{title}</h2>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export const Problem = ({ text }: { text: string }) => (text ? <p role="alert" className="mb-4 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{text}</p> : null);

export function downloadCsv(name: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]!);
  // a leading = + - @ would run as a formula in Excel, and these values were typed by the public
  const cell = (v: unknown) => `"${String(v ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
