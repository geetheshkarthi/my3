import { useEffect, useRef } from "react";
import { contact } from "@/content/site";

const IMAGE = "/about/hero.avif";

type Pt = { x: number; y: number; t: number; w: number; gone?: number };
type Drip = { x: number; y: number; vy: number; len: number; run: number; pause: number; w: number; t: number; life: number; path: { x: number; y: number }[] };

/**
 * About hero: the picture sits behind a fogged-up window. Moving the cursor (or a finger) wipes the
 * condensation off, water runs down from the wiped streaks, rivulets trickle down the glass on their own,
 * and the fog slowly settles back over everything.
 */
export function FogHero() {
  const box = useRef<HTMLElement>(null);
  const sharp = useRef<HTMLCanvasElement>(null);
  const fogged = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = box.current, sc = sharp.current, fc = fogged.current;
    if (!el || !sc || !fc) return;
    const sctx = sc.getContext("2d")!, fctx = fc.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;

    const fog = document.createElement("canvas"), fgx = fog.getContext("2d")!;    // blurred, misted picture with droplets
    const mask = document.createElement("canvas"), mx = mask.getContext("2d")!;  // where the glass has been wiped (third resolution)
    let W = 0, H = 0, dpr = 1, img: HTMLImageElement | null = null;
    let pts: Pt[] = [];          // the wiping stroke, newest last; a gap in time starts a new stroke
    let drips: Drip[] = [];
    let raf = 0, visible = true, last = performance.now(), nextRivulet = 0;

    const HOLD = 1.7, FADE = 2.4;          // seconds a wipe stays clear, then how long the fog takes to come back
    const MIST = 0.55;                     // once a new wipe starts, the earlier one mists over this quickly
    const DRIP_LIFE = 6.5;                 // drip trails last longer than the wipe itself
    const now = () => performance.now() / 1000;

    // fit the picture like object-fit: cover; `bleed` grows it past the edges so a blur doesn't fade them out
    const cover = (ctx: CanvasRenderingContext2D, w: number, h: number, bleed = 0) => {
      if (!img) return;
      const s = Math.max((w + bleed * 2) / img.naturalWidth, (h + bleed * 2) / img.naturalHeight);
      const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
      ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
    };

    // paint the clear picture and the fogged copy (blur, milky haze, thousands of beads of condensation)
    const paint = () => {
      if (!img || !W) return;
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.filter = "contrast(1.06)";
      cover(sctx, W, H);
      sctx.filter = "none";

      fgx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fgx.clearRect(0, 0, W, H);
      const blur = Math.round(Math.max(W, H) / 70);
      fgx.filter = `blur(${blur}px) brightness(1.04) contrast(0.85)`;
      cover(fgx, W, H, blur * 3);
      fgx.filter = "none";
      fgx.fillStyle = "rgba(250, 248, 242, 0.3)";
      fgx.fillRect(0, 0, W, H);
      // beads: dark refracted body, bright rim on top, a pin of light
      const n = Math.round((W * H) / 260);
      for (let i = 0; i < n; i++) {
        const x = Math.random() * W, y = Math.random() * H;
        const r = Math.random() < 0.88 ? 0.5 + Math.random() * 1.6 : 1.8 + Math.random() * 2.6;
        fgx.beginPath(); fgx.ellipse(x, y, r, r * (0.8 + Math.random() * 0.3), 0, 0, Math.PI * 2);
        fgx.fillStyle = `rgba(40, 42, 38, ${0.16 + Math.random() * 0.16})`; fgx.fill();
        if (r > 1.1) {
          fgx.beginPath(); fgx.arc(x, y - r * 0.35, r * 0.55, Math.PI * 1.1, Math.PI * 1.9);
          fgx.strokeStyle = "rgba(255, 255, 255, 0.75)"; fgx.lineWidth = Math.max(0.6, r * 0.3); fgx.stroke();
        }
      }
    };

    const size = () => {
      const r = el.getBoundingClientRect();
      W = Math.round(r.width); H = Math.round(r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      for (const c of [sc, fc, fog]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      sc.style.width = fc.style.width = `${W}px`; sc.style.height = fc.style.height = `${H}px`;
      mask.width = Math.round(W / 3); mask.height = Math.round(H / 3);
      paint();
    };

    const brush = () => Math.min(95, Math.max(46, W * 0.05));

    const addDrip = (x: number, y: number, w: number, len: number, life: number) => {
      drips.push({ x, y, vy: 0, len, run: 0, pause: Math.random() * 0.4, w, t: now(), life, path: [{ x, y }] });
    };

    // a point on the wiping stroke; water gathers along its lower edge and runs down
    const wipe = (x: number, y: number) => {
      const t = now(), w = brush();
      const prev = pts[pts.length - 1];
      if (prev && t - prev.t < 0.12 && Math.hypot(x - prev.x, y - prev.y) < 3) return;
      // a fresh stroke: the glass mists straight back over the earlier wipes
      if (prev && t - prev.t >= 0.12) for (const p of pts) p.gone ??= t;
      pts.push({ x, y, t, w });
      if (!reduce && prev && t - prev.t < 0.12) {
        const d = Math.hypot(x - prev.x, y - prev.y);
        if (Math.random() < Math.min(0.55, d / 70)) {
          addDrip(x + (Math.random() - 0.5) * w * 0.8, y + w * (0.25 + Math.random() * 0.15), 1.4 + Math.random() * 1.8, 30 + Math.random() * 190, DRIP_LIFE);
        }
      }
      wake();
    };

    const alphaAt = (age: number, hold: number, fade: number) => (age < hold ? 1 : Math.max(0, 1 - (age - hold) / fade));
    const wiped = (p: Pt, t: number) => alphaAt(t - p.t, HOLD, FADE) * (p.gone == null ? 1 : Math.max(0, 1 - (t - p.gone) / MIST));

    const frame = () => {
      raf = 0;
      const t = now();
      const dt = Math.min(0.05, t - last / 1000); last = t * 1000;

      // ambient rivulets: a bead somewhere on the glass gets heavy and runs a long way down
      if (!reduce && t > nextRivulet) {
        nextRivulet = t + 0.9 + Math.random() * 1.6;
        addDrip(Math.random() * W, Math.random() * H * 0.55, 1.2 + Math.random() * 1.6, H * (0.25 + Math.random() * 0.6), 9 + Math.random() * 5);
      }

      // move drips: water runs, stalls on a bead, runs on, wandering a little
      for (const d of drips) {
        if (d.run >= d.len) continue;
        if (d.pause > 0) { d.pause -= dt; continue; }
        d.vy = Math.min(d.vy + 260 * dt, 70 + d.w * 22);
        const step = d.vy * dt;
        d.y += step; d.run += step;
        d.x += (Math.random() - 0.5) * 0.9;
        const lp = d.path[d.path.length - 1]!;
        if (Math.hypot(d.x - lp.x, d.y - lp.y) > 3) d.path.push({ x: d.x, y: d.y });
        if (Math.random() < dt * 1.6) { d.pause = 0.15 + Math.random() * 0.6; d.vy = 0; }
      }
      pts = pts.filter((p) => t - p.t < HOLD + FADE && (p.gone == null || t - p.gone < MIST));
      drips = drips.filter((d) => t - d.t < d.life + 1.5);

      // build the wipe mask (third resolution, so its edges come out soft when scaled up)
      mx.setTransform(1 / 3, 0, 0, 1 / 3, 0, 0);
      mx.clearRect(0, 0, W, H);
      mx.lineCap = "round"; mx.lineJoin = "round";
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]!, b = pts[i]!;
        if (b.t - a.t > 0.12) continue;
        mx.strokeStyle = `rgba(0,0,0,${wiped(b, t)})`;
        mx.lineWidth = b.w;
        mx.beginPath(); mx.moveTo(a.x, a.y); mx.lineTo(b.x, b.y); mx.stroke();
      }
      for (const p of pts) {   // single taps / the ends of strokes
        mx.fillStyle = `rgba(0,0,0,${wiped(p, t) * 0.9})`;
        mx.beginPath(); mx.arc(p.x, p.y, p.w / 2, 0, Math.PI * 2); mx.fill();
      }
      for (const d of drips) {
        const a = alphaAt(t - d.t, d.life * 0.55, d.life * 0.45);
        if (a <= 0 || d.path.length < 2) continue;
        mx.strokeStyle = `rgba(0,0,0,${a})`;
        mx.lineWidth = d.w * 2;
        mx.beginPath(); mx.moveTo(d.path[0]!.x, d.path[0]!.y);
        for (const p of d.path) mx.lineTo(p.x, p.y);
        mx.stroke();
        mx.fillStyle = `rgba(0,0,0,${a})`;  // the bead at the head of the run
        mx.beginPath(); mx.arc(d.x, d.y, d.w * 1.7, 0, Math.PI * 2); mx.fill();
      }

      // fogged glass with the wiped parts cut out, over the clear picture
      fctx.setTransform(1, 0, 0, 1, 0, 0);
      fctx.globalCompositeOperation = "source-over";
      fctx.clearRect(0, 0, fc.width, fc.height);
      fctx.drawImage(fog, 0, 0);
      fctx.globalCompositeOperation = "destination-out";
      fctx.imageSmoothingEnabled = true;
      fctx.drawImage(mask, 0, 0, fc.width, fc.height);
      fctx.globalCompositeOperation = "source-over";

      if (visible && (pts.length || drips.length || !reduce)) raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    const local = (cx: number, cy: number) => { const r = el.getBoundingClientRect(); return [cx - r.left, cy - r.top] as const; };
    const onPointer = (e: PointerEvent) => { if (e.pointerType === "touch") return; const [x, y] = local(e.clientX, e.clientY); wipe(x, y); };
    const onTouch = (e: TouchEvent) => { const tch = e.touches[0]; if (!tch) return; const [x, y] = local(tch.clientX, tch.clientY); wipe(x, y); };

    // on touch screens there is no hover, so the glass gets one wipe by itself to show what it does
    const demo = () => {
      if (fine || reduce) return;
      const a = [W * 0.18, H * 0.42], b = [W * 0.55, H * 0.62], c = [W * 0.86, H * 0.38];
      let k = 0; const N = 42;
      const id = window.setInterval(() => {
        const s = k / N;
        const x = s < 0.5 ? a[0]! + (b[0]! - a[0]!) * s * 2 : b[0]! + (c[0]! - b[0]!) * (s - 0.5) * 2;
        const y = s < 0.5 ? a[1]! + (b[1]! - a[1]!) * s * 2 : b[1]! + (c[1]! - b[1]!) * (s - 0.5) * 2;
        wipe(x, y);
        if (++k > N) window.clearInterval(id);
      }, 22);
      return id;
    };

    let demoId: number | undefined;
    const image = new Image();
    image.decoding = "async";
    image.onload = () => { img = image; size(); wake(); demoId = window.setTimeout(demo, 700); };
    image.src = IMAGE;
    size();

    const ro = new ResizeObserver(() => { size(); wake(); });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible) wake(); else { cancelAnimationFrame(raf); raf = 0; } });
    io.observe(el);
    el.addEventListener("pointermove", onPointer);
    el.addEventListener("touchstart", onTouch, { passive: true });
    el.addEventListener("touchmove", onTouch, { passive: true });
    return () => {
      ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); window.clearTimeout(demoId);
      el.removeEventListener("pointermove", onPointer);
      el.removeEventListener("touchstart", onTouch);
      el.removeEventListener("touchmove", onTouch);
    };
  }, []);

  return (
    <section ref={box} className="fog-hero">
      <canvas ref={sharp} className="fog-layer" aria-hidden="true" />
      <canvas ref={fogged} className="fog-layer" aria-hidden="true" />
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
