import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { VideoBackdrop } from "@/components/site/ui";
import { servicesIntro } from "@/content/site";
import { colorStackDivisions } from "./colorStackData";

/** Top of the Services page: a poster section with changing photos, then the giant service list. */
export function ServiceIndex() {
  const { top, middle, bottom, photos, names, cta } = servicesIntro;
  const [photo, setPhoto] = useState(0);
  const [seen, setSeen] = useState(false);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setPhoto((p) => (p + 1) % photos.length), 500);
    return () => clearInterval(t);
  }, [photos.length]);

  // the names rise into place when the list scrolls into view
  useEffect(() => {
    const el = list.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <section className="svs-sheet svs-hero" style={{ zIndex: 1 }}>
        <div className="svs-body nk-poster">
          <h1 className="sr-only">One Partner. Every Possibility in Digital.</h1>
          {photos.map((src, i) => <img key={src} src={src} alt="" className={i === photo ? "on" : ""} />)}
          <div className="nk-words" aria-hidden="true">
            <p className="nk-big">{top.map((l) => <span key={l}>{l}</span>)}</p>
            <p className="nk-small">{middle.map((l) => <span key={l}>{l}</span>)}</p>
            <p className="nk-big">{bottom.map((l) => <span key={l}>{l}</span>)}</p>
          </div>
        </div>
        <div className="svs-shade" />
      </section>

      <section className="svs-sheet svs-hero" style={{ zIndex: 2 }}>
        <VideoBackdrop src="/about/drives-bg.mp4" />
        <div className="svs-body nk-index">
          <div className="nk-glow" aria-hidden="true" />
          <ul ref={list} className={`nk-list ${seen ? "in" : ""}`}>
            {colorStackDivisions.map((d, i) => (
              <li key={d.slug} style={{ "--i": i } as CSSProperties}>
                <Link to="/services/$slug" params={{ slug: d.slug }}>
                  <span className="nk-name">{names[i]}<sup>{d.items.length}</sup></span>
                  <span className="nk-note">{d.eyebrow}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link to="/contact" className="nk-cta">{cta}</Link>
        </div>
        <div className="svs-shade" />
      </section>
    </>
  );
}
