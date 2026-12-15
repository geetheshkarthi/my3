import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { configured, sb } from "../../backend/supabase";

const view = z.object({
  visitor: z.string().max(64),
  path: z.string().startsWith("/").max(300),
  seconds: z.number().int().min(0).max(3600),
  referrer: z.string().max(200),
  scroll: z.number().int().min(0).max(100).optional(),
});

/** Records one page view. Location comes from Cloudflare; the IP address is never stored. */
export const Route = createFileRoute("/api/track")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = view.safeParse(await request.json().catch(() => null));
        const agent = request.headers.get("user-agent") ?? "";
        const bot = /bot|crawl|spider|headless|lighthouse/i.test(agent);
        const device = /ipad|tablet|android(?!.*mobile)/i.test(agent) ? "tablet" : /mobi|iphone|android/i.test(agent) ? "mobile" : "desktop";
        if (configured && parsed.success && !bot) {
          const cf = (request as unknown as { cf?: Record<string, string> }).cf ?? {};
          const h = (name: string) => request.headers.get(name) ?? "";
          await sb("/rest/v1/page_views", {
            method: "POST",
            headers: { Prefer: "return=minimal" },
            body: {
              ...parsed.data,
              device,
              country: (cf["country"] ?? h("cf-ipcountry")).slice(0, 8),
              region: (cf["region"] ?? h("cf-region")).slice(0, 100),
              city: (cf["city"] ?? h("cf-ipcity")).slice(0, 100),
            },
          }).catch((e) => console.error(e));
        }
        return new Response(null, { status: 204 });
      },
    },
  },
});
