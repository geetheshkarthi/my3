/** Insights articles and Our Work projects: add, edit every field, publish, feature, order. */
import { useState, type FormEvent } from "react";
import { articleSources } from "@/content/articles";
import { divisions, websites } from "@/content/site";
import { INSIGHT_ORDER, type InsightRow, type WorkRow } from "../../backend/content";
import { SUPABASE_URL } from "../../backend/supabase";
import { api } from "./session";
import { button, card, danger, Heading, input, message, primary, Problem, useLoad } from "./ui";

type Field = { key: string; label: string; type?: "textarea" | "list" | "image" | "video" | "select"; required?: boolean; hint?: string; options?: [string, string][] };
type Item = Record<string, unknown> & { id?: number; slug: string; title: string; published: boolean; position: number };

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

async function upload(file: File): Promise<string> {
  if (file.size > 50 * 1024 * 1024) throw new Error("That file is over 50 MB. Please compress it first.");
  const name = `${Date.now()}-${file.name.replace(/[^\w.-]+/g, "-")}`;
  await api(`/storage/v1/object/media/${name}`, { method: "POST", body: file, headers: { "Content-Type": file.type } });
  return `${SUPABASE_URL}/storage/v1/object/public/media/${name}`;
}

function Editor({ item, fields, onSave, onClose }: { item: Item; fields: Field[]; onSave: (i: Item) => Promise<void>; onClose: () => void }) {
  const [draft, setDraft] = useState<Item>(item);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const set = (key: string, value: unknown) => setDraft((d) => ({ ...d, [key]: value }));

  async function pick(key: string, file: File | undefined) {
    if (!file) return;
    setBusy("Uploading…");
    setError("");
    try {
      set(key, await upload(file));
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy("");
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy("Saving…");
    setError("");
    try {
      const slug = slugify(draft.slug || draft.title);
      const lines = Object.fromEntries(fields.filter((f) => f.type === "list").map((f) => [f.key, (draft[f.key] as string[]).map((x) => x.trim()).filter(Boolean)]));
      await onSave({ ...draft, ...lines, slug });
    } catch (err) {
      setError(message(err));
      setBusy("");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Heading title={item.id ? "Edit" : "Add new"}>
        <button type="button" className={button} onClick={onClose}>Cancel</button>
        <button disabled={!!busy} className={primary}>{busy || "Save"}</button>
      </Heading>
      <Problem text={error} />
      {fields.map((f) => {
        const value = draft[f.key];
        const text = String(value ?? "");
        return (
          <label key={f.key} className="block text-sm">
            <span className="text-slate-600">{f.label}{f.required && " *"}</span>
            {f.hint && <span className="ml-2 text-xs text-slate-400">{f.hint}</span>}
            {f.type === "textarea" ? (
              <textarea required={f.required} rows={f.key === "content" ? 22 : 3} value={text} onChange={(e) => set(f.key, e.target.value)} className={`${input} mt-1`} />
            ) : f.type === "list" ? (
              <textarea rows={5} value={(value as string[]).join("\n")} onChange={(e) => set(f.key, e.target.value.split("\n"))} className={`${input} mt-1`} />
            ) : f.type === "select" ? (
              <select value={text} onChange={(e) => set(f.key, e.target.value)} className={`${input} mt-1`}>
                <option value="">None</option>
                {f.options?.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            ) : (
              <input required={f.required} value={text} onChange={(e) => set(f.key, e.target.value)} className={`${input} mt-1`} />
            )}
            {(f.type === "image" || f.type === "video") && (
              <span className="mt-2 flex flex-wrap items-center gap-3">
                <input type="file" accept={f.type === "image" ? "image/*" : "video/mp4,video/webm"} onChange={(e) => pick(f.key, e.target.files?.[0])} className="text-xs" />
                {text && (f.type === "image" ? <img src={text} alt="" className="h-20 rounded" /> : <video src={text} muted controls className="h-28 rounded" />)}
              </span>
            )}
          </label>
        );
      })}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.published} onChange={(e) => set("published", e.target.checked)} /> Show on the website</label>
      <button disabled={!!busy} className={primary}>{busy || "Save"}</button>
    </form>
  );
}

type Config = {
  title: string; table: "insights" | "works"; order: string; fields: Field[]; thumb: string;
  blank: (position: number) => Item;
  current: () => Record<string, unknown>[];
};

const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const insightConfig: Config = {
  title: "Insights content", table: "insights", order: INSIGHT_ORDER, thumb: "image",
  fields: [
    { key: "title", label: "Title", required: true },
    { key: "slug", label: "Web address", hint: "leave empty to make it from the title" },
    { key: "category", label: "Category", required: true },
    { key: "excerpt", label: "Short summary", type: "textarea", required: true },
    { key: "image", label: "Cover image", type: "image", required: true, hint: "upload a file or paste an address" },
    { key: "date", label: "Date shown" },
    { key: "service", label: "Related service", type: "select", options: divisions.map((d) => [d.slug, d.short]) },
    { key: "cta", label: "Button text under the article" },
    { key: "content", label: "Article", type: "textarea", required: true, hint: "start each section with ## Heading; blank line between paragraphs; • for bullet points" },
  ],
  blank: () => ({ slug: "", title: "", category: "", excerpt: "", image: "", date: today(), service: "", cta: "", content: "## Introduction\n", featured: false, published: true, position: 0 }),
  current: () => articleSources.map((a, i) => ({ ...a, featured: i === 0, published: true, position: i + 1 })),
};

const workConfig: Config = {
  title: "Our Work", table: "works", order: "position.asc,id.asc", thumb: "image",
  fields: [
    { key: "title", label: "Project name", required: true },
    { key: "slug", label: "Web address", hint: "leave empty to make it from the name" },
    { key: "category", label: "Category", required: true },
    { key: "url", label: "Live website link", required: true },
    { key: "image", label: "Project image", type: "image", required: true },
    { key: "video", label: "Project video", type: "video", required: true, hint: "MP4 or WebM, 50 MB at most" },
    { key: "poster", label: "Video still image", type: "image", hint: "shown before the video plays" },
    { key: "about", label: "Introduction", type: "textarea", required: true },
    { key: "brief", label: "Challenge", type: "textarea" },
    { key: "did", label: "Solution", type: "list", hint: "one point per line" },
    { key: "overview", label: "Overview", type: "textarea" },
    { key: "design", label: "Design", type: "textarea" },
    { key: "tech", label: "Technology", type: "textarea" },
    { key: "outcome", label: "Outcome", type: "textarea" },
  ],
  blank: (position) => ({ slug: "", title: "", category: "", url: "", image: "", video: "", poster: "", about: "", brief: "", did: [], overview: "", design: "", tech: "", outcome: "", published: true, position }),
  current: () => websites.map((w, i) => ({ ...w, published: true, position: i + 1 })),
};

function ContentSection({ config }: { config: Config }) {
  const path = `/rest/v1/${config.table}`;
  const { data, error, setError, reload } = useLoad(() => api<(Item & Partial<InsightRow & WorkRow>)[]>(`${path}?select=*&order=${config.order}`), [config.table]);
  const [editing, setEditing] = useState<Item | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<unknown>) {
    setBusy(true);
    try {
      await task();
      await reload();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  const patch = (filter: string, body: unknown) => api(`${path}?${filter}`, { method: "PATCH", body });

  async function save(item: Item) {
    const { id, created_at: _created, ...body } = item;
    await api(id ? `${path}?id=eq.${id}` : path, { method: id ? "PATCH" : "POST", body });
    setEditing(null);
    await reload();
  }

  const move = (from: number, to: number) =>
    run(async () => {
      const list = [...data!];
      list.splice(to, 0, ...list.splice(from, 1));
      await Promise.all(list.map((item, i) => (item.position === i + 1 ? null : patch(`id=eq.${item.id}`, { position: i + 1 }))));
    });

  if (editing) return <Editor item={editing} fields={config.fields} onSave={save} onClose={() => setEditing(null)} />;

  return (
    <>
      <Heading title={config.title}>
        {!!data?.length && <button className={primary} onClick={() => setEditing(config.blank(Math.max(0, ...data.map((d) => d.position)) + 1))}>Add new</button>}
      </Heading>
      <Problem text={error} />
      {data?.length === 0 && (
        <div className={card}>
          <p className="mb-3 text-sm">The website is still showing its built-in content. Bring it in here once, then you can edit it and add more.</p>
          <button disabled={busy} className={primary} onClick={() => run(() => api(path, { method: "POST", body: config.current() }))}>{busy ? "Importing…" : "Import current website content"}</button>
        </div>
      )}
      <div className="space-y-2">
        {data?.map((item, i) => (
          <div key={item.id} className={`flex flex-wrap items-center gap-3 ${card}`}>
            <img src={String(item[config.thumb] ?? "")} alt="" className="h-14 w-20 rounded object-cover" />
            <div className="min-w-[180px] flex-1">
              <p className="font-medium">{item.title}</p>
              <p className="text-xs text-slate-500">{config.table === "works" && `${i + 1}. `}{String(item["category"])}{!item.published && " · hidden"}{item.featured && " · ★ featured"}</p>
            </div>
            {config.table === "works" ? (
              <span className="flex gap-1">
                <button className={button} disabled={busy || i === 0} onClick={() => move(i, i - 1)} aria-label="Move up">↑</button>
                <button className={button} disabled={busy || i === data.length - 1} onClick={() => move(i, i + 1)} aria-label="Move down">↓</button>
                <button className={button} disabled={busy || i === 0} onClick={() => move(i, 0)}>To top</button>
              </span>
            ) : (
              <button className={button} disabled={busy || item.featured} onClick={() => run(async () => { await patch("featured=is.true", { featured: false }); await patch(`id=eq.${item.id}`, { featured: true, published: true }); })}>Make featured</button>
            )}
            <button className={button} onClick={() => setEditing(item)}>Edit</button>
            <button className={button} disabled={busy} onClick={() => run(() => patch(`id=eq.${item.id}`, { published: !item.published }))}>{item.published ? "Hide" : "Show"}</button>
            <button className={danger} disabled={busy} onClick={() => confirm(`Delete "${item.title}" for good?`) && run(() => api(`${path}?id=eq.${item.id}`, { method: "DELETE" }))}>Delete</button>
          </div>
        ))}
      </div>
    </>
  );
}

export const InsightsContent = () => <ContentSection key="insights" config={insightConfig} />;
export const WorkContent = () => <ContentSection key="works" config={workConfig} />;
