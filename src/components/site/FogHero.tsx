import { useEffect, useRef, useState } from "react";
import { contact } from "@/content/site";

/**
 * What sits behind the glass. A still photo fills the hero; an animation is one AVIF strip of frames
 * (`cols` across) played in a seamless loop, centred at a size that keeps it sharp.
 */
type Scene =
  | { id: string; label: string; light: boolean; kind: "image"; src: string }
  | { id: string; label: string; light: boolean; kind: "frames"; src: string; frames: number; cols: number; fw: number; fh: number; fps: number };

const SCENES: Scene[] = [
  { id: "leaves", label: "Leaves", light: true, kind: "image", src: "/about/hero.avif" },
  { id: "particles", label: "Particles", light: false, kind: "frames", src: "/about/sphere.avif", frames: 44, cols: 11, fw: 380, fh: 384, fps: 30 },
  { id: "butterfly", label: "Butterfly", light: false, kind: "frames", src: "/about/butterfly.avif", frames: 53, cols: 9, fw: 375, fh: 441, fps: 30 },
];
const STORE = "my3-about-hero";

/**
 * About hero: renders the selected background scene (still photo or looping AVIF frame strip)
 * without any fog/condensation overlay.
 */
export function FogHero() {
  const box = useRef<HTMLElement>(null);
  const sharp = useRef<HTMLCanvasElement>(null);
  const [sceneId, setSceneId] = useState(SCENES[0]!.id);
  const scene = SCENES.find((s) => s.id === sceneId) ?? SCENES[0]!;

  // remember the visitor's pick (per browser)
  useEffect(() => {
    try { const v = localStorage.getItem(STORE); if (v && SCENES.some((s) => s.id === v)) setSceneId(v); } catch { /* storage blocked */ }
  }, []);
  const choose = (id: string) => { setSceneId(id); try { localStorage.setItem(STORE, id); } catch { /* storage blocked */ } };

  // the header turns light over the light photo (see Header in ui.tsx)
  useEffect(() => {
    const html = document.documentElement;
    if (scene.light) html.dataset["aboutHeroLight"] = "1"; else delete html.dataset["aboutHeroLight"];
    window.dispatchEvent(new Event("scroll"));
    return () => { delete html.dataset["aboutHeroLight"]; window.dispatchEvent(new Event("scroll")); };
  }, [scene.light]);

  useEffect(() => {
    const el = box.current, sc = sharp.current;
    if (!el || !sc) return;
    const sctx = sc.getContext("2d");
    if (!sctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0, dpr = 1, img: HTMLImageElement | null = null, shown = -1;
    let raf = 0, visible = true;

    // draw the picture (or frame `f` of the animation) into a w x h area
    const drawPicture = (ctx: CanvasRenderingContext2D, f: number, w: number, h: number) => {
      if (!img) return;
      if (scene.kind === "image") {
        const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
        ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
      } else {
        ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
        const ph = Math.min(h * 0.98, w * 1.05), pw = ph * (scene.fw / scene.fh);
        ctx.drawImage(img, (f % scene.cols) * scene.fw, Math.floor(f / scene.cols) * scene.fh, scene.fw, scene.fh, (w - pw) / 2, (h - ph) / 2 + h * 0.02, pw, ph);
      }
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
      const f = scene.kind === "frames" && !reduce ? Math.floor(t * scene.fps) % scene.frames : 0;
      if (f !== shown) { paintPicture(f); shown = f; }
      if (visible && scene.kind === "frames" && !reduce) raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };

    const image = new Image();
    image.decoding = "async";
    image.onload = () => { img = image; size(); wake(); };
    image.src = scene.src;
    size();

    const ro = new ResizeObserver(() => { size(); wake(); });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible) wake(); else { cancelAnimationFrame(raf); raf = 0; } });
    io.observe(el);
    return () => {
      ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf);
      image.onload = null;
    };
  }, [scene]);

  return (
    <section ref={box} className={`fog-hero ${scene.light ? "light" : ""}`}>
      <canvas ref={sharp} className="fog-layer" aria-hidden="true" />
      <div className="fog-ui">
        <h1 className="fog-title"><span>Built on a Different Perspective.</span> <span>Driven by a Bigger Vision.</span></h1>
        <div className="fog-cols">
          <ul><li>Websites</li><li>Branding</li><li>Marketing</li></ul>
          <ul><li>Performance</li><li>Technology</li><li>Automation</li></ul>
          <ul><li>Hyderabad</li><li>Bangalore</li><li><a href={`mailto:${contact.email}`}>{contact.email}</a></li></ul>
        </div>
        <p className="fog-foot fog-foot-l">© {new Date().getFullYear()} My3 Digital</p>
        <div className="fog-pick" role="group" aria-label="Background">
          {SCENES.map((s) => (
            <button key={s.id} type="button" onClick={() => choose(s.id)} aria-pressed={s.id === scene.id} className={s.id === scene.id ? "on" : ""}>{s.label}</button>
          ))}
        </div>
        <p className="fog-word" aria-hidden="true">My3 Digital</p>
      </div>
    </section>
  );
}
