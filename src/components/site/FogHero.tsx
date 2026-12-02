import { useEffect, useRef } from "react";
import { contact } from "@/content/site";

/** Butterfly AVIF sprite sheet (cols across, played in a seamless loop). */
const BUTTERFLY = { src: "/about/butterfly.avif", frames: 53, cols: 9, fw: 375, fh: 441, fps: 30 } as const;

/**
 * About hero: renders the looping butterfly animation behind the hero typography.
 */
export function FogHero() {
  const box = useRef<HTMLElement>(null);
  const sharp = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = box.current, sc = sharp.current;
    if (!el || !sc) return;
    const sctx = sc.getContext("2d");
    if (!sctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0, dpr = 1, img: HTMLImageElement | null = null, shown = -1;
    let raf = 0, visible = true;

    // draw frame `f` of the butterfly animation centred in the hero
    const drawPicture = (ctx: CanvasRenderingContext2D, f: number, w: number, h: number) => {
      if (!img) return;
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
      const ph = Math.min(h * 0.98, w * 1.05), pw = ph * (BUTTERFLY.fw / BUTTERFLY.fh);
      ctx.drawImage(
        img,
        (f % BUTTERFLY.cols) * BUTTERFLY.fw,
        Math.floor(f / BUTTERFLY.cols) * BUTTERFLY.fh,
        BUTTERFLY.fw,
        BUTTERFLY.fh,
        (w - pw) / 2,
        (h - ph) / 2 + h * 0.02,
        pw,
        ph,
      );
    };

    const paintPicture = (f: number) => {
      if (!img || !W) return;
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawPicture(sctx, f, W, H);
    };

    const size = () => {
      const r = el.getBoundingClientRect();
      W = Math.round(r.width); H = Math.round(r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      sc.width = Math.round(W * dpr); sc.height = Math.round(H * dpr);
      sc.style.width = `${W}px`; sc.style.height = `${H}px`;
      shown = -1;
    };

    const frame = () => {
      raf = 0;
      const t = performance.now() / 1000;
      const f = !reduce ? Math.floor(t * BUTTERFLY.fps) % BUTTERFLY.frames : 0;
      if (f !== shown) { paintPicture(f); shown = f; }
      if (visible && !reduce) raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };

    const image = new Image();
    image.decoding = "async";
    image.onload = () => { img = image; size(); wake(); };
    image.src = BUTTERFLY.src;
    size();

    const ro = new ResizeObserver(() => { size(); wake(); });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible) wake(); else { cancelAnimationFrame(raf); raf = 0; } });
    io.observe(el);
    return () => {
      ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf);
      image.onload = null;
    };
  }, []);

  return (
    <section ref={box} className="fog-hero">
      <canvas ref={sharp} className="fog-layer" aria-hidden="true" />
      <div className="fog-ui">
        <h1 className="fog-title"><span>Built on a Different Perspective.</span> <span>Driven by a Bigger Vision.</span></h1>
        <div className="fog-cols">
          <ul><li>Websites</li><li>Branding</li><li>Marketing</li></ul>
          <ul><li>Performance</li><li>Technology</li><li>Automation</li></ul>
          <ul><li>Hyderabad</li><li>Bangalore</li><li><a href={`mailto:${contact.email}`}>{contact.email}</a></li></ul>
        </div>
        <p className="fog-foot fog-foot-l">© {new Date().getFullYear()} My3 Digital</p>
        <p className="fog-word" aria-hidden="true">My3 Digital</p>
      </div>
    </section>
  );
}
