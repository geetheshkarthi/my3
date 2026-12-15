/** Small shared pieces of the admin panel. */
import { useCallback, useEffect, useState, type ReactNode } from "react";

export const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-500";
export const button = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:border-indigo-500 hover:text-indigo-700 disabled:opacity-40";
export const primary = "rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-40";
export const danger = "rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-red-600 hover:border-red-500";
export const card = "rounded-xl border border-slate-200 bg-white p-4 shadow-sm";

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
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-slate-900">
      <h2 className="text-2xl font-semibold tracking-normal">{title}</h2>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export const Problem = ({ text }: { text: string }) => (text ? <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{text}</p> : null);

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
