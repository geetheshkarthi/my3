import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { IndustryStrip } from "@/components/site/IndustryStrip";
import { CapabilityReel } from "@/components/site/CapabilityReel";
import { WebsiteCard } from "@/components/site/WebsiteCard";
import { HeroCanvas } from "@/components/site/HeroCanvas";
import { approach, articles, capabilities, hero, img, industries, industryImages, process, stats, websites } from "@/content/site";
import { BlurHeading, glassCard, orangeH, PillButton, tilts, VideoBackdrop } from "@/components/site/ui";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "My3 Digital | Premium Web Development & Digital Marketing Agency" },
      { name: "description", content: "My3 Digital is a digital agency specialising in premium website development, e-commerce, branding, performance marketing, SEO and intelligent automation. Build your digital future with us." },
      { property: "og:title", content: "My3 Digital — Digital Excellence. Engineered for Growth." },
      { property: "og:description", content: "Premium websites, distinctive brands and intelligent growth strategies for ambitious businesses." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});


// Cards rise from the bottom in a repeating middle -> left -> right order
const portPos = ["mx-auto", "mx-auto md:mx-0 md:mr-auto", "mx-auto md:mx-0 md:ml-auto"];

/** hero scroll phases (fractions of the hero): cube formed at 0.26, holds until 0.34, particles dispersed again by 0.66 */
const HERO_PHASES = [0.26, 0.34, 0.66] as const;

function Index() {
  const heroRef = useRef<HTMLElement>(null);
  const restRef = useRef<HTMLDivElement>(null);
  const afterHeroRef = useRef<HTMLDivElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);

  // The 400svh hero: scattered particles gather into the cube while "Not for the Ordinary" sits in the middle (p 0..0.26);
  // once the cube is aligned "Let's Build Together" rises at the top and the cube holds a moment (..0.34); then the cube
  // breaks into particles again (..0.66); the next section starts sliding up over the hero just before that finishes (p >= 0.5).
  useEffect(() => {
    const update = () => {
      const heroEl = heroRef.current, rest = restRef.current, afterEl = afterHeroRef.current, openEl = openingRef.current;
      if (!heroEl || !rest) return;
      const p = Math.min(1, Math.max(0, -heroEl.getBoundingClientRect().top / Math.max(1, heroEl.offsetHeight - window.innerHeight)));
      rest.style.backgroundColor = `color-mix(in oklab, var(--background) ${Math.round(Math.min(1, Math.max(0, (p - 0.5) / 0.38)) * 100)}%, transparent)`;
      if (openEl) openEl.style.opacity = String(1 - Math.min(1, Math.max(0, (p - 0.14) / 0.1)));
      if (afterEl) {
        const enter = Math.min(1, Math.max(0, (p - 0.24) / 0.1));
        const y = (1 - enter) * 28;
        const scale = 0.94 + enter * 0.06;
        afterEl.style.opacity = String(enter);
        afterEl.style.transform = `translate3d(0, ${y}px, 0) scale(${scale})`;
      }
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);
  return (
    <main>
      {/* Hero */}
      <section ref={heroRef} className="theme-dark-scope relative h-[400svh]">
        <div className="sticky top-0 h-[100svh] min-h-[640px] overflow-hidden px-6 md:px-10">
          <HeroCanvas sectionRef={heroRef} gather={HERO_PHASES} />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/50 via-black/10 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-background to-transparent" />
          <div
            ref={afterHeroRef}
            style={{ opacity: 0, transform: "translate3d(0, 28px, 0) scale(0.94)" }}
            className="pointer-events-none absolute inset-x-6 top-0 z-10 flex h-[100svh] min-h-[640px] flex-col items-center justify-start pt-[21svh] md:inset-x-10 md:pt-[22svh]"
          >
            <p
              style={{ fontFamily: "'Playfair Display', serif" }}
              className="text-center text-[8.8vw] font-medium italic leading-[0.95] tracking-[-0.02em] text-foreground drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] md:text-[5.2vw]"
            >
              {hero.afterTitle}
            </p>
          </div>
          <div ref={openingRef} className="pointer-events-none absolute inset-x-6 top-0 z-10 flex h-[100svh] min-h-[640px] flex-col items-center justify-center pb-[10svh] md:inset-x-10">
            <h1
              style={{ animationDelay: "0.15s", fontFamily: "'Playfair Display', serif" }}
              className="hero-rise relative top-[1cm] text-center text-[8.8vw] font-medium italic leading-[0.95] tracking-[-0.02em] text-foreground md:text-[5.2vw]"
            >
              {hero.title}
            </h1>
          </div>
        </div>
      </section>

      <div ref={restRef} className="relative z-20 -mt-[150svh] pt-1" style={{ backgroundColor: "transparent" }}>
      {/* Numbers */}
      <section className="mx-6 mt-16 grid gap-3 rounded-[28px] border border-foreground/15 bg-foreground/[0.04] p-3 backdrop-blur-md md:mx-10 md:grid-cols-5">
        {stats.map(([l, v, s, span]) => (
          <div key={l} className={`rounded-2xl border border-foreground/15 bg-foreground/[0.06] p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.16)] backdrop-blur-md ${span}`}>
            <p className="border-b border-border pb-3 text-sm">{l}</p>
            <div className="mt-4 font-display text-[64px] font-normal leading-none tracking-[-0.04em] text-strong md:text-[100px]">{v}<span className="text-primary">{s}</span></div>
          </div>
        ))}
      </section>

      {/* Who we are -> Final CTA share the sticky drives-bg video backdrop */}
      <div className="relative overflow-x-clip">
        <VideoBackdrop src="/about/drives-bg.mp4" sticky />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-0 h-24 bg-gradient-to-b from-background to-transparent" />
        <div className="relative">
      {/* Who we are */}
      <section className="px-6 pt-20 md:pt-40 md:px-10">
        <h2 className={`${orangeH} text-[50px] md:text-[100px]`}>Who We Are…</h2>
        <p className="max-w-[1360px] text-[24px] leading-tight md:text-[40px]">A global creative and digital growth agency building brands, experiences and impact.</p>
        <div className="mt-6"><PillButton to="/about">Discover My3 Digital</PillButton></div>
      </section>

      {/* Looping flower animation: its black melts into the backdrop */}
      <section aria-hidden="true" className="home-flower flex justify-center px-6 pt-4 pb-0 md:pt-6">
        <div className="w-full max-w-[min(86vw,700px)] overflow-hidden" style={{ aspectRatio: "500 / 395" }}>
          <img src="/home/flower.webp" alt="" width={500} height={500} loading="lazy" decoding="async" draggable={false} className="block w-full select-none" style={{ marginTop: "-11%" }} />
        </div>
      </section>

      {/* Capabilities */}
      <div className="-mt-10 md:-mt-16"><CapabilityReel /></div>

      {/* Work */}
      <section id="work" className="px-6 pt-[25vh] md:pt-[40vh] md:px-10">
        <BlurHeading>Our Work</BlurHeading>
        <div className="relative z-10 mt-[20vh] md:mt-[35vh] flex flex-col gap-16 md:gap-32">
          {websites.slice(0, 6).map((w, i) => <WebsiteCard key={w.title} site={w} className={portPos[i % portPos.length] ?? ""} />)}
        </div>
        <div className="mt-12 md:mt-24 text-center"><Link to="/work" className="inline-flex items-center gap-3 rounded-full bg-panel py-2 pl-2 pr-6 font-mono text-xs uppercase leading-tight ring-1 ring-border"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">+</span>Explore our<br />portfolio</Link></div>
      </section>

      {/* Approach: heading pins, cards rise from the bottom and pile up */}
      <section className="px-6 text-center md:px-10">
        <div>
        <div className="sticky top-16 z-0 flex flex-col items-center pt-8">
          <h2 className="mt-6 text-[50px] leading-[0.95] md:text-[120px]">We Think Beyond Deliverables.</h2>
        </div>
        <div className="relative z-10 mt-[30vh] md:mt-[45vh] flex flex-col items-center gap-[30vh] md:gap-[45vh] pb-[10vh]">
          {approach.map(([t, d], i) => (
            <blockquote key={t} style={{ top: `calc(54vh + ${i * 14}px)` }} className={`sticky w-full max-w-[700px] rounded-3xl border border-foreground/25 bg-background/70 px-10 py-8 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22),0_20px_50px_-12px_rgba(0,0,0,0.65)] backdrop-blur-xl backdrop-saturate-150 ${tilts[i]}`}>
              <p className="font-display text-[28px] font-medium leading-[1.05] tracking-[-0.04em] md:text-[48px]">“{t}”</p>
              <p className="mt-4">{d}</p>
            </blockquote>
          ))}
        </div>
        </div>
        <div className="relative z-10 pb-20 md:pb-40"><PillButton to="/contact">Start a Conversation</PillButton></div>
      </section>

      {/* Industries + gallery */}
      <section className="text-center">
        <span className="inline-flex items-center gap-2 rounded-md bg-secondary px-3 py-1.5 text-xs text-secondary-foreground">◎ Industries</span>
        <h2 className="mx-auto mt-6 max-w-[1300px] px-6 font-display text-[34px] leading-tight tracking-[-0.02em] text-primary md:text-[64px]">Different Industries. Distinct Digital Needs.</h2>
        <p className="mx-auto mt-5 max-w-[1100px] px-6 font-display text-base text-muted-foreground md:text-lg">{industries.join(" · ")}</p>
        <IndustryStrip />
        <div className="mt-10"><PillButton to="/work">View Our Work</PillButton></div>
      </section>

      {/* Process */}
      <section className="grid gap-12 px-6 py-20 md:py-40 md:grid-cols-[1fr_33vw] md:px-10">
        <div className="md:sticky md:top-24 md:self-start">
          <p className="font-display text-2xl">How We Work</p>
          <h2 className={`${orangeH} text-[60px] md:text-[120px]`}>A Thoughtful Process.</h2>
          <p className="mt-6 font-display text-2xl">Exceptional Execution.</p>
        </div>
        <div>
          {process.map(([t, d], i) => (
            <div key={t} className="border-b border-border py-6">
              <div className="flex items-center gap-3"><span className="text-xs">0{i + 1}</span><span className="flex-1 font-display text-2xl">{t}</span></div>
              <p className="mt-2 pl-7 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="px-6 text-center md:px-10">
        <h2 className={`${orangeH} mx-auto max-w-[1300px] text-[40px] md:text-[66px]`}>Built on Trust. Strengthened by Partnerships.</h2>
        <div className="mt-8"><PillButton to="/contact">Discuss Your Project</PillButton></div>
      </section>

      {/* Insights */}
      <section id="blogs" className="px-6 md:px-10">
        <p className="font-display text-lg">The thinking behind the work — perspectives on digital, design &amp; growth.</p>
        <h2 className={`${orangeH} text-center text-[60px] md:text-[120px]`}>My3 Insights</h2>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {articles.slice(0, 3).map((a) => (
            <Link key={a.slug} to="/insights/$slug" params={{ slug: a.slug }} className={`group flex h-full flex-col overflow-hidden ${glassCard}`}>
              <img src={img(a.image, 736)} alt="" loading="lazy" className="h-[300px] w-full object-cover" />
              <h3 className="flex flex-1 items-center justify-center p-5 text-center font-display text-sm font-normal tracking-normal transition-colors duration-300 ease-brand group-hover:text-primary">{a.title}</h3>
            </Link>
          ))}
        </div>
        <div className="mt-8 text-right"><PillButton to="/insights">Explore All Insights</PillButton></div>
      </section>

      {/* Final CTA */}
      <section className="px-6 py-24 text-center md:px-10 md:py-40">
        <h2 className="mx-auto max-w-[1100px] text-[36px] leading-tight md:text-[60px]">Your Next Big Move Starts Here. Let's create something that moves your business forward.</h2>
        <div className="mt-10 flex justify-center gap-4"><PillButton to="/contact">Start a Conversation</PillButton></div>
      </section>
        </div>
      </div>

      </div>
    </main>
  );
}
