import { useEffect, useRef } from "react";

const TOTAL = 60;
const src = (i: number) => `/hero-frames/frame_${String(i + 1).padStart(3, "0")}.webp`;

/** Scroll-scrubbed crystal cube-to-particles frame player driven by the parent section's scroll progress. */
export function HeroCanvas({ sectionRef, scrubEnd = 1 }: { sectionRef: React.RefObject<HTMLElement | null>; scrubEnd?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const frames: HTMLImageElement[] = Array.from({ length: TOTAL }, (_, i) => {
      const im = new Image();
      im.src = src(i);
      return im;
    });
    let target = 0, current = 0, mx = 0, my = 0, tx = 0, ty = 0, raf = 0;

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
      const p = Math.min(1, raw / Math.max(0.01, scrubEnd));
      target = p * (TOTAL - 1);
    };
    const onMove = (e: MouseEvent) => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
    };
    const draw = () => {
      current += (target - current) * 0.08;
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;
      const img = frames[Math.min(TOTAL - 1, Math.max(0, Math.round(current)))];
      if (img?.complete && img.naturalWidth) {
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
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("mousemove", onMove);
    };
  }, [sectionRef, scrubEnd]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}
