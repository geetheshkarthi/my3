import { useEffect, useRef } from "react";

const TOTAL = 60;
const src = (i: number, ext = "avif") => `/hero-frames/frame_${String(i + 1).padStart(3, "0")}.${ext}`;
/** A frame is fetched as AVIF (about half the size of WebP); a browser that cannot show AVIF gets the WebP instead. */
function load(im: HTMLImageElement, i: number) {
  im.onerror = () => { im.onerror = null; im.src = src(i, "webp"); };
  im.src = src(i);
}

/**
 * Scroll-scrubbed crystal cube <-> particles frame player driven by the parent section's scroll progress p (0..1).
 * Plain mode: frames play forwards over p = 0..scrubEnd (cube bursts into particles).
 * `gather`: [gatherEnd, holdEnd, breakEnd] plays it as scattered particles that gather into the cube (frames backwards,
 * p = 0..gatherEnd), the cube holds (..holdEnd), then bursts into particles again (frames forwards, ..breakEnd).
 */
export function HeroCanvas({ sectionRef, scrubEnd = 1, gather }: { sectionRef: React.RefObject<HTMLElement | null>; scrubEnd?: number; gather?: readonly [number, number, number] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    // The frame seen first loads right away; the others follow once the page is ready,
    // and until a frame arrives the nearest loaded one is drawn.
    const frames: HTMLImageElement[] = Array.from({ length: TOTAL }, () => new Image());
    const first = gather ? TOTAL - 1 : 0;
    load(frames[first]!, first);
    const loadRest = () => frames.forEach((im, i) => { if (i !== first) load(im, i); });
    if (document.readyState === "complete") loadRest();
    else window.addEventListener("load", loadRest, { once: true });
    const ready = (im?: HTMLImageElement) => !!im?.complete && im.naturalWidth > 0;
    const nearest = (n: number) => {
      for (let d = 0; d < TOTAL; d++) {
        if (ready(frames[n - d])) return frames[n - d];
        if (ready(frames[n + d])) return frames[n + d];
      }
      return undefined;
    };
    let target = gather ? TOTAL - 1 : 0, current = target, mx = 0, my = 0, tx = 0, ty = 0, raf = 0;
    // `gather` mode: however fast the page is scrolled, the cube must finish forming and stay formed for a beat
    // before the particles fly apart again. `assembled` latches once it has; `holdUntil` is that beat.
    let progress = 0, assembled = false, holdUntil = 0, lastT = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
    };
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const raw = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      progress = raw;
      if (gather) {
        const [g, h, b] = gather;
        const q = raw < g ? 1 - raw / g : raw < h ? 0 : Math.min(1, (raw - h) / Math.max(0.01, b - h));
        target = q * (TOTAL - 1);
        return;
      }
      const p = Math.min(1, raw / Math.max(0.01, scrubEnd));
      target = p * (TOTAL - 1);
    };
    const onMove = (e: MouseEvent) => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
    };
    const draw = () => {
      const now = performance.now();
      const dt = Math.min(3, (now - lastT) / 16.67); // same speed on 60 Hz and 120 Hz screens
      lastT = now;
      let goal = target;
      if (gather) {
        if (progress >= gather[0]) {
          if (!assembled) {
            goal = 0; // reached the cube's place on the page: finish forming it first
            if (current < 0.4) { assembled = true; holdUntil = now + 260; }
          } else if (now < holdUntil) goal = 0;
        } else assembled = false;
      }
      // eases out like before, but never slower than ~0.4 of a frame per tick, so it always arrives
      const dist = goal - current;
      const step = Math.max(Math.abs(dist) * 0.1 * dt, 0.4 * dt);
      current = Math.abs(dist) <= step ? goal : current + Math.sign(dist) * step;
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;
      const img = nearest(Math.min(TOTAL - 1, Math.max(0, Math.round(current))));
      if (img) {
        const cw = canvas.width, ch = canvas.height;
        const s = cw > ch
          ? (ch / img.naturalHeight) * 1.08
          : Math.max(cw / img.naturalWidth, ch / img.naturalHeight) * 1.05;
        const w = img.naturalWidth * s, h = img.naturalHeight * s;
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, cw, ch);
        const x = (cw - w) / 2 + mx * 28, y = (ch - h) / 2 + my * 28;
        ctx.drawImage(img, x, y, w, h);
        // On widescreen viewports where the portrait frame is narrower than the canvas,
        // softly feather the left and right edges into #000 so flying shards never show a hard cut.
        if (w < cw) {
          const edge = w * 0.16;
          const leftFade = ctx.createLinearGradient(x, 0, x + edge, 0);
          leftFade.addColorStop(0, "rgba(0,0,0,1)");
          leftFade.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = leftFade;
          ctx.fillRect(x, y, edge, h);

          const rightFade = ctx.createLinearGradient(x + w - edge, 0, x + w, 0);
          rightFade.addColorStop(0, "rgba(0,0,0,0)");
          rightFade.addColorStop(1, "rgba(0,0,0,1)");
          ctx.fillStyle = rightFade;
          ctx.fillRect(x + w - edge, y, edge, h);
        }
      }
      raf = requestAnimationFrame(draw);
    };

    resize(); onScroll();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("mousemove", onMove);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("load", loadRest);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("mousemove", onMove);
    };
  }, [sectionRef, scrubEnd, gather]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}
