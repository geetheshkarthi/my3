/**
 * Insights and Our Work: database rows replace the content built into the site.
 * If Supabase is not set up, unreachable or still empty, the built-in content stays.
 */
import { articles, toArticle, websites } from "../src/content/site";
import type { ArticleSource } from "../src/content/articles";
import { configured, sb } from "./supabase";

export type InsightRow = ArticleSource & { id: number; featured: boolean; published: boolean; position: number };
export type WorkRow = {
  id: number; slug: string; title: string; category: string; url: string; about: string; brief: string; did: string[];
  overview: string; design: string; tech: string; outcome: string; video: string; poster: string; image: string; published: boolean; position: number;
};
export type SiteContent = { insights: InsightRow[]; works: WorkRow[] };

/** Featured first, then the newest. */
export const INSIGHT_ORDER = "featured.desc,position.asc,created_at.desc";

export async function loadContent(): Promise<SiteContent> {
  if (!configured) return { insights: [], works: [] };
  const get = <T,>(path: string) =>
    sb<T[]>(path, { signal: AbortSignal.timeout(3000) }).catch((e) => {
      console.error("Content not loaded from the database:", e);
      return [] as T[];
    });
  const [insights, works] = await Promise.all([
    get<InsightRow>(`/rest/v1/insights?published=is.true&order=${INSIGHT_ORDER}&select=*`),
    get<WorkRow>("/rest/v1/works?published=is.true&order=position.asc,id.asc&select=*"),
  ]);
  return { insights, works };
}

/** The pages read `articles` and `websites` directly, so swap their contents in place. */
export function applyContent({ insights, works }: SiteContent) {
  if (insights.length) articles.splice(0, articles.length, ...insights.map(toArticle));
  if (works.length) websites.splice(0, websites.length, ...works);
}
