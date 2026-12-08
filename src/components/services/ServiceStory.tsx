import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { VideoBackdrop } from "@/components/site/ui";
import { intro } from "./ServiceIndex";
import { divisions, serviceStories, servicesIntro, type Division } from "@/content/site";

/** The four page designs that the sub-services take turns using. */
const LAYOUTS = ["overlap", "muse", "upright", "lookbook"] as const;
const two = (n: number) => String(n).padStart(2, "0");

const Img = ({ src, className, eager = false }: { src: string; className: string; eager?: boolean }) => (
  <figure className={`ed-img ${className}`}><img src={src} alt="" loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} /></figure>
);
const Enquire = ({ label = "Enquire now" }: { label?: string }) => <Link to="/contact" className="ed-more">{label}</Link>;

/** A service told as sideways editorial pages: scrolling down slides to the next page. */
export function ServiceStory({ service }: { service: Division }) {
  const at = divisions.findIndex((d) => d.slug === service.slug);
  const name = servicesIntro.names[at]!;
  const next = divisions[(at + 1) % divisions.length]!;
  const { cover, photos } = serviceStories[service.slug]!;
  const photo = (i: number) => photos[i % photos.length]!;
  const total = service.items.length + 3; // cover, about, one per sub-service, closing

  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);

  useEffect(() => { intro.skip = true; }, []);

  useEffect(() => {
    const sec = root.current, row = track.current;
    if (!sec || !row) return;
    const pages = Array.from(row.children) as HTMLElement[];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const update = () => {
      raf = 0;
      const view = row.parentElement!;
      if (!view) return; // already removed from the page
      const run = sec.offsetHeight - view.offsetHeight;
      const x = Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / Math.max(1, run))) * (row.scrollWidth - view.clientWidth);
      row.style.transform = `translate3d(${-x}px,0,0)`;
      const w = view.clientWidth;
      pages.forEach((p) => {
        // how far this page is from centre: shapes and pictures drift at their own speeds
        const off = p.offsetLeft - x;
        p.style.setProperty("--off", `${still || Math.abs(off) > w * 1.5 ? 0 : off.toFixed(1)}px`);
        if (off < w * 0.6) p.classList.add("seen");
      });
      setPage(Math.min(pages.length - 1, Math.round(x / Math.max(1, w))));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, [total]);

  const go = (i: number) => {
    const sec = root.current; if (!sec) return;
    const view = track.current!.parentElement!;
    const top = sec.getBoundingClientRect().top + window.scrollY;
    const y = top + ((sec.offsetHeight - view.offsetHeight) * Math.min(total - 1, Math.max(0, i))) / (total - 1);
    const lenis = (window as Window & { __my3Lenis?: { scrollTo: (y: number) => void } }).__my3Lenis;
    if (lenis) lenis.scrollTo(y); else window.scrollTo({ top: y, behavior: "smooth" });
  };

  return (
    <main ref={root} data-blur-managed="true" className="ed" style={{ height: `calc(${total - 1} * max(100vw, 100svh) + 100svh)` }}>
      <div className="ed-view">
        <VideoBackdrop src="/about/drives-bg.mp4" />
        <div ref={track} className="ed-track">
          <section className="ed-page ed-cover seen">
            <Img src={cover} className="ed-a" eager />
            <i className="ed-dot ed-s1" />
            <div className="ed-b">
              <p className="ed-kicker">{service.eyebrow.split(" · ")[0]}</p>
              <h1 className="ed-serif">{name}</h1>
              <button type="button" className="ed-more" onClick={() => go(1)}>Find yours</button>
            </div>
            <p className="ed-seal">{service.items.length}<br />services</p>
          </section>

          <section className="ed-page ed-about">
            <i className="ed-rect ed-s1" />
            <div className="ed-b">
              <h3>{service.eyebrow}</h3>
              <h2 className="ed-wide">{service.heading}</h2>
              {service.intro.map((t) => <p key={t}>{t}</p>)}
            </div>
            <p className="ed-serif ed-up" aria-hidden="true">{name}</p>
            <Img src={cover} className="ed-c" />
          </section>

          {service.items.map(([title, text], i) => {
            const layout = LAYOUTS[i % LAYOUTS.length]!;
            return (
              <section key={title} className={`ed-page ed-${layout}`}>
                <i className={`${layout === "upright" ? "ed-rect" : "ed-dot"} ed-s1`} />
                <h2 className={`ed-serif ed-title ${layout === "upright" ? "ed-up" : ""}`}>{title}</h2>
                <Img src={photo(i + 1)} className="ed-a" />
                {layout === "lookbook" && <Img src={photo(i + 4)} className="ed-c" />}
                <div className="ed-b">
                  {layout !== "muse" && <h3>{name} · {two(i + 1)}</h3>}
                  <p>{text}</p>
                  <Enquire />
                </div>
                {layout === "muse" && (
                  <>
                    <p className="ed-side">{service.heading}</p>
                    <Link to="/contact" className="ed-ring" aria-label={service.cta}>
                      <svg viewBox="0 0 200 200" aria-hidden="true">
                        <path id={`ring-${i}`} d="M100 100m-78 0a78 78 0 1 1 156 0a78 78 0 1 1-156 0" fill="none" />
                        <text><textPath href={`#ring-${i}`} textLength="486">LET'S TALK ABOUT IT ★ LET'S TALK ABOUT IT ★ </textPath></text>
                      </svg>
                      <span>✚</span>
                    </Link>
                  </>
                )}
              </section>
            );
          })}

          <section className="ed-page ed-end">
            <div className="ed-panel">
              <button type="button" className="ed-rewind" onClick={() => go(0)}>Rewind</button>
              <h2 className="ed-wide">{service.cta}</h2>
              <p>{service.heading}</p>
              {service.extra && <p className="ed-extra"><strong>Technology &amp; Platforms</strong><br />{service.extra}</p>}
              <div className="ed-actions">
                <Link to="/contact" className="ed-send">Send enquiry</Link>
                <Link to="/services/$slug" params={{ slug: next.slug }} className="ed-more">Next: {next.short}</Link>
              </div>
            </div>
          </section>
        </div>

        <Link to="/services" className="ed-back">All services</Link>
        <div className={`ed-count ${page === total - 1 ? "off" : ""}`}>
          <button type="button" onClick={() => go(page - 1)} aria-label="Previous page" disabled={page === 0}>‹</button>
          <button type="button" onClick={() => go(page + 1)} aria-label="Next page">›</button>
          <span>*{two(page + 1)}</span>
        </div>
      </div>
    </main>
  );
}
