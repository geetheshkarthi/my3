import { useEffect, useRef, useState } from "react";
import { values } from "@/content/site";
import { ensureGsapRegistered } from "@/components/services/gsapMotion";
import { glassCard, orangeH, VideoBackdrop } from "@/components/site/ui";

/**
 * Editorial "Our Values" section:
 * - Sticky left column displays the section title and a giant outlined index numeral
 *   (echoing the Our Work panel typography) that transitions smoothly as you scroll.
 * - Right column renders clean frosted glass cards (matching Mission & Vision) that
 *   sharpen from soft focus into crisp clarity as each value crosses the middle of the screen.
 */
export function OurValuesShowcase() {
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const numeralRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  useEffect(() => {
    const gsap = ensureGsapRegistered();
    if (!gsap) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;

    const update = () => {
      raf = 0;
      const mid = window.innerHeight * 0.52;
      let bestIdx = 0;
      let bestDist = Infinity;

      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const center = r.top + r.height / 2;
        const dist = Math.abs(center - mid);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }

        if (reduceMotion) {
          gsap.set(el, { opacity: 1, scale: 1, filter: "blur(0px)" });
          return;
        }

        const norm = Math.min(1, dist / (window.innerHeight * 0.55));
        const opacity = 1 - norm * 0.62;
        const scale = 1 - norm * 0.04;
        const blur = norm * 3.5;

        gsap.to(el, {
          opacity,
          scale,
          filter: blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : "blur(0px)",
          duration: 0.45,
          ease: "power3.out",
          overwrite: "auto",
        });
      });

      if (bestIdx !== activeRef.current) {
        activeRef.current = bestIdx;
        setActive(bestIdx);
        if (numeralRef.current && !reduceMotion) {
          gsap.fromTo(
            numeralRef.current,
            { y: 24, opacity: 0.25 },
            { y: 0, opacity: 1, duration: 0.5, ease: "power3.out", overwrite: "auto" },
          );
        }
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section className="relative overflow-x-clip px-6 py-24 md:px-10 md:py-40" aria-labelledby="values-heading">
      <VideoBackdrop src="/about/values-bg.mp4" sticky />

      <div className="relative z-10 grid gap-12 md:grid-cols-[0.85fr_1.15fr] md:gap-16">
        <div className="md:sticky md:top-28 md:flex md:h-[calc(100svh-9rem)] md:flex-col md:justify-between md:self-start">
          <div>
            <p className="font-label text-xs uppercase text-white/75">What We Stand For</p>
            <h2 id="values-heading" className={`${orangeH} mt-4 text-[50px] md:text-[104px]`}>Our Values</h2>
          </div>

          <span
            ref={numeralRef}
            aria-hidden="true"
            className="hidden select-none font-display text-[170px] font-normal leading-[0.82] tracking-[-0.05em] text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.22)] md:block lg:text-[230px]"
          >
            0{active + 1}
          </span>
        </div>

        <div className="flex flex-col gap-5 md:gap-7 md:py-16">
          {values.map(([title], i) => {
            const isActive = i === active;
            return (
              <article
                key={title}
                ref={(el) => { cardRefs.current[i] = el; }}
                className={`flex min-h-[140px] items-center p-7 transition-colors duration-500 md:min-h-[200px] md:p-10 ${glassCard} ${isActive ? "border-primary/45" : ""}`}
              >
                <h3 className="text-[28px] font-normal leading-[1.06] tracking-[-0.03em] text-white md:text-[44px]">
                  {title}
                </h3>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
