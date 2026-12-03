import { createFileRoute } from "@tanstack/react-router";
import { values } from "@/content/site";
import { useEffect, useRef, type CSSProperties } from "react";
import { FogHero } from "@/components/site/FogHero";
import { glassCard, orangeH, PillButton, tilts } from "@/components/site/ui";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [
    { title: "About My3 Digital | Our Story, Team & Approach" },
    { name: "description", content: "The story, philosophy, mission, vision and values behind My3 Digital — a multidisciplinary digital agency in Hyderabad and Bangalore." },
    { property: "og:title", content: "About My3 Digital | Our Story, Team & Approach" },
    { property: "og:description", content: "We believe better digital experiences build better businesses." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: About,
});

/** What we do, one word at a time: "we" stays pinned while the words scroll past it, each lighting up in its own colour as it crosses the middle. */
const WORDS = ["strategise.", "innovate.", "build.", "scale.", "lead."];

function AboutWords() {
  const list = useRef<HTMLUListElement>(null);
  // browsers without scroll-driven animations: brighten the word nearest the middle of the screen with a scroll listener
  useEffect(() => {
    if (CSS.supports("(animation-timeline: view()) and (animation-range: 0% 100%)")) return;
    const ul = list.current; if (!ul) return;
    const items = Array.from(ul.children) as HTMLElement[];
    let raf = 0;
    const update = () => {
      raf = 0;
      const mid = window.innerHeight / 2;
      items.forEach((li, i) => {
        const r = li.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - mid) / r.height;
        let o = 0.2 + 0.8 * Math.max(0, 1 - d);
        if (i === 0 && r.top + r.height / 2 > mid) o = 1;                       // first word starts lit
        if (i === items.length - 1 && r.top + r.height / 2 < mid) o = 1;        // last word stays lit
        li.style.opacity = o.toFixed(3);
      });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div className="abw" data-blur-managed>
      <FogHero />
      <section className="abw-words">
        <h2><span aria-hidden="true">we&nbsp;</span><span className="sr-only">We strategise, innovate, build, scale and lead.</span></h2>
        <ul ref={list} aria-hidden="true" style={{ "--count": WORDS.length } as CSSProperties}>
          {WORDS.map((w, i) => <li key={w} style={{ "--i": i } as CSSProperties}>{w}</li>)}
        </ul>
      </section>
    </div>
  );
}

/** Full-bleed looping background video with a dark scrim for text contrast. */
function VideoBackdrop({ src, sticky = false }: { src: string; sticky?: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className={sticky ? "sticky top-0 h-[100svh] w-full overflow-hidden" : "relative h-full w-full overflow-hidden"}>
        <video
          src={src}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-black/55" />
      </div>
    </div>
  );
}

function About() {
  return (
    <main>
      <AboutWords />

      <section className="relative overflow-x-clip">
        <VideoBackdrop src="/about/drives-bg.mp4" sticky />
        <div className="relative z-10 flex min-h-[60svh] items-center justify-center px-6 py-20 text-center md:px-10 md:py-28">
          <h2 className="mx-auto flex flex-col items-center gap-2 text-center text-[clamp(1.25rem,4.6vw,4.5rem)] leading-[1.08] text-white md:gap-3">
            <span className="whitespace-nowrap">Creativity Gives Direction</span>
            <span className="whitespace-nowrap">Technology Gives Possibility</span>
            <span className="whitespace-nowrap">Strategy Gives It Purpose.</span>
          </h2>
        </div>

        <div className="relative z-10 grid gap-4 px-6 pb-20 pt-4 md:grid-cols-2 md:px-10 md:pb-32 md:pt-8">
          {[["Our Mission", "To empower businesses with exceptional digital experiences, meaningful brand identities and intelligent growth solutions that create lasting value."], ["Our Vision", "To become a trusted global digital partner recognised for creative excellence, technological innovation and the ability to turn ambitious ideas into meaningful outcomes."]].map(([t, d]) => (
            <article key={t} className={`flex min-h-[120px] md:min-h-[200px] md:min-h-[340px] flex-col justify-between p-6 md:p-8 ${glassCard}`}>
              <h3 className="text-[40px] leading-tight tracking-[-0.02em] text-primary">{t}</h3>
              <p className="ml-auto max-w-[420px] text-lg text-white/90">{d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative overflow-x-clip px-6 py-20 text-center md:px-10 md:py-28">
        <VideoBackdrop src="/about/values-bg.mp4" sticky />
        <div className="relative z-10">
          <div className="sticky top-24 z-0 flex flex-col items-center pt-4">
            <p className="font-label text-xs uppercase text-white/75">What We Stand For</p>
            <h2 className={`${orangeH} mt-4 text-[50px] md:text-[110px]`}>Our Values</h2>
          </div>
          <div className="relative z-10 mt-[20vh] flex flex-col items-center gap-[22vh] pb-[10vh] md:mt-[28vh] md:gap-[40vh] md:pb-[16vh]">
            {values.map(([title], i) => (
              <div
                key={title}
                style={{ top: `calc(44vh + ${i * 12}px)` }}
                className={`sticky w-full max-w-[700px] rounded-3xl border border-foreground/15 bg-black/50 px-10 py-10 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.16),0_16px_40px_-16px_rgba(0,0,0,0.5)] backdrop-blur-2xl backdrop-saturate-150 ${tilts[i % tilts.length]}`}
              >
                <h3 className="text-[36px] font-medium leading-[1] text-white md:text-[64px]">{title}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-x-clip">
        <VideoBackdrop src="/about/drives-bg.mp4" sticky />
        <div className="relative z-10 grid gap-12 px-6 py-20 md:grid-cols-2 md:px-10 md:py-32">
          <div>
            <h2 className={`${orangeH} text-[50px] md:text-[100px]`}>Different Minds. One Shared Direction.</h2>
          </div>
          <ul className="md:ml-auto md:w-[500px]">
            {["Strategic thinkers who understand business objectives.", "Designers who transform ideas into distinctive visual experiences.", "Developers who build functional, scalable digital solutions.", "Marketing professionals who understand audiences, platforms and performance.", "Creative professionals who bring brands to life through content and communication."].map((t, i) => (
              <li key={t} className="flex gap-3 border-b border-white/15 py-4 font-display text-xl text-white/90"><span className="text-xs">0{i + 1}</span>{t}</li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 px-6 pb-20 pt-8 text-center md:px-10 md:pb-36">
          <h2 className="mx-auto max-w-[1100px] text-[36px] leading-tight text-white md:text-[60px]">We Are Just Getting Started. Let's build what's next.</h2>
          <div className="mt-10"><PillButton to="/contact">Work With Us</PillButton></div>
        </div>
      </section>
    </main>
  );
}
