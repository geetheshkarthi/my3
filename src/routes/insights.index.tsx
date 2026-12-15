import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { articles, img } from "@/content/site";
import { ApiError, configured, sb } from "../../backend/supabase";
import { glassCard, orangeH, PageHero, RiseText, PillButton, VideoBackdrop } from "@/components/site/ui";

export const Route = createFileRoute("/insights/")({
  head: () => ({ meta: [
    { title: "My3 Insights | Web Design, Technology & Digital Marketing" },
    { name: "description", content: "Insights on digital experiences, emerging technologies, brand building and marketing strategies from My3 Digital." },
    { property: "og:title", content: "My3 Insights" },
    { property: "og:description", content: "Ideas that inform. Perspectives that move businesses forward." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Insights,
});

function Insights() {
  const [subscribed, setSubscribed] = useState(false);
  const [featured, ...rest] = articles;
  if (!featured) return null;
  return (
    <main className="theme-dark-scope relative overflow-x-clip text-foreground">
      <VideoBackdrop src="/about/drives-bg.mp4" sticky />
      <div className="relative z-10">
      <PageHero eyebrow="My3 Insights" title={<RiseText text="Ideas That Inform. Perspectives That Move Businesses Forward." />} />
      <section className="px-6 md:px-10">
        <Link to="/insights/$slug" params={{ slug: featured.slug }} className={`group grid items-center gap-10 overflow-hidden p-6 md:grid-cols-2 md:p-10 ${glassCard}`}>
          <img src={img(featured.image, 1000)} alt="" className="aspect-[4/3] w-full rounded-2xl object-cover" />
          <div>
            <p className="font-label text-xs uppercase text-primary">Featured Insight · {featured.category}</p>
            <h2 className="mt-4 text-[32px] leading-tight md:text-[48px] group-hover:text-primary">{featured.title}</h2>
            <p className="mt-4 text-muted-foreground">{featured.excerpt}</p>
            <p className="mt-6 font-label text-xs uppercase">Read the article →</p>
          </div>
        </Link>
      </section>
      <section className="px-6 py-20 md:py-40 md:px-10">
        <h2 className={`${orangeH} text-right text-[50px] md:text-[110px]`}>Explore Our Latest Thinking.</h2>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {rest.map((a) => (
            <Link key={a.slug} to="/insights/$slug" params={{ slug: a.slug }} className={`group flex h-full flex-col overflow-hidden ${glassCard}`}>
              <img src={img(a.image, 736)} alt="" loading="lazy" className="h-[300px] w-full object-cover" />
              <div className="p-5">
                <p className="font-label text-xs uppercase text-primary">{a.category}</p>
                <h3 className="mt-2 font-display text-lg font-normal tracking-normal transition-colors duration-300 ease-brand group-hover:text-primary">{a.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{a.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="px-6 pb-20 md:pb-40 text-center md:px-10">
        <h2 className="text-[36px] leading-tight md:text-[60px]">Stay Ahead of What's Next.</h2>
        <p className="mx-auto mt-4 max-w-[560px]">Thoughtful insights on technology, design and digital growth, delivered straight to your inbox.</p>
        <form onSubmit={async (e) => {
          e.preventDefault();
          const email = String(new FormData(e.currentTarget).get("email")).trim().toLowerCase();
          if (configured) {
            try {
              await sb("/rest/v1/subscribers", { method: "POST", body: { email }, headers: { Prefer: "return=minimal" } });
              return setSubscribed(true);
            } catch (err) {
              if (err instanceof ApiError && err.status === 409) return setSubscribed(true); // already on the list
              console.error(err);
            }
          }
          window.location.href = `mailto:info@my3digital.com?subject=Subscribe to My3 Insights&body=Please subscribe ${email}`;
        }} className="mx-auto mt-8 flex max-w-[540px] flex-wrap items-center justify-center gap-3">
          <input name="email" type="email" required placeholder="Your email address" className="min-w-[220px] flex-1 rounded-full border border-foreground/25 bg-foreground/[0.06] px-5 py-3 text-sm text-foreground backdrop-blur-md outline-none focus:border-primary/60" />
          <PillButton type="submit">{subscribed ? "Subscribed ✓" : "Subscribe to Insights"}</PillButton>
        </form>
        <p className="mt-3 text-xs text-muted-foreground">We respect your inbox. Only relevant insights and occasional updates.</p>
        <div className="mt-10"><PillButton to="/contact">Start a Project</PillButton></div>
      </section>
      </div>
    </main>
  );
}
